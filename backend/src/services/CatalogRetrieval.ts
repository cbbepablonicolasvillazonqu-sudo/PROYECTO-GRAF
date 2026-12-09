import { ChatTurn } from './ChatRequestValidator';

export interface CatalogVehicle {
  vehicle_id: number;
  make: string;
  model: string;
  year_from: number;
  year_to: number;
  engine: string;
  notes: string;
}

export interface CatalogPart {
  id: number;
  sku: string;
  oem_number: string;
  name: string;
  description: string;
  condition_type: 'NEW_OEM' | 'NEW_AFTERMARKET' | 'USED';
  brand: string;
  price: number;
  discount_percent: number;
  final_price: number;
  stock: number;
  warranty_months: number;
  category_name: string | null;
  shop_name: string;
  verified_seller: boolean;
  image_url: string;
  compatible_vehicles: CatalogVehicle[];
}

export interface RankOptions {
  preferredVehicleIds?: number[];
  limit?: number;
}

const STOPWORDS = new Set([
  'que', 'cual', 'cuales', 'como', 'donde', 'cuando', 'cuanto', 'cuanta', 'cuantos', 'quien',
  'para', 'por', 'con', 'sin', 'del', 'los', 'las', 'una', 'uno', 'unos', 'unas', 'mis', 'tus', 'sus',
  'este', 'esta', 'esto', 'ese', 'esa', 'eso', 'hay', 'tiene', 'tienen', 'tienes', 'tengo', 'son', 'estan',
  'sirve', 'sirven', 'necesito', 'quiero', 'busco', 'buscando', 'puedo', 'puede', 'hola', 'gracias', 'favor',
  'estas', 'bien', 'mas', 'muy', 'algo', 'alguno', 'alguna', 'ver', 'dame', 'dime', 'recomienda', 'recomiendas',
  'repuesto', 'repuestos', 'pieza', 'piezas', 'auto', 'autos', 'carro', 'coche', 'vehiculo', 'vehiculos',
  'precio', 'precios', 'cuesta', 'cuestan', 'vale', 'valor', 'stock', 'disponible', 'catalogo'
]);

const MIN_KEYWORD_LENGTH = 3;
/** Palabras de hasta este largo no se reducen a singular ("gas", "kit"). */
const MAX_UNSTEMMED_LENGTH = 3;
/** Solo se quita "-es" a palabras más largas que esto ("motores" → "motor", pero "luces" → "luce"). */
const MIN_LENGTH_FOR_ES_PLURAL = 6;
/** Cuántas consultas recientes del usuario alimentan la búsqueda (permite preguntas de seguimiento). */
const RETRIEVAL_TURNS = 2;
const DEFAULT_LIMIT = 6;
/** Una pieza se descarta si su puntaje es menor a esta fracción del mejor puntaje. */
const MIN_RELATIVE_SCORE = 0.5;

const WEIGHTS = {
  code: 6,
  name: 3,
  vehicle: 2,
  category: 2,
  brand: 2,
  description: 1
} as const;

export const normalizeText = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\-\s]/g, ' ');

/** Solo los términos con dígitos se comparan contra OEM/SKU ("hilux" no debe puntuar por aparecer en un SKU). */
const looksLikePartCode = (keyword: string): boolean => /\d/.test(keyword);

/** Reduce plurales simples ("pastillas" → "pastilla", "amortiguadores" → "amortiguador"). */
const toStem = (word: string): string => {
  if (word.length <= MAX_UNSTEMMED_LENGTH || looksLikePartCode(word)) return word;
  if (word.endsWith('es') && word.length > MIN_LENGTH_FOR_ES_PLURAL) return word.slice(0, -2);
  if (word.endsWith('s')) return word.slice(0, -1);
  return word;
};

/** Texto de búsqueda: las últimas consultas del usuario, para que "¿y tienen stock?" mantenga el tema. */
export function buildRetrievalQuery(conversation: ChatTurn[]): string {
  return conversation
    .filter((turn) => turn.role === 'user')
    .slice(-RETRIEVAL_TURNS)
    .map((turn) => turn.content)
    .join(' ');
}

export function extractKeywords(text: string): string[] {
  const words = normalizeText(text)
    .split(/\s+/)
    .map((word) => word.replace(/^-+|-+$/g, ''))
    .filter((word) => word.length >= MIN_KEYWORD_LENGTH && !STOPWORDS.has(word));

  return Array.from(new Set(words.map(toStem)));
}

interface SearchablePart {
  part: CatalogPart;
  codesText: string;
  nameWords: string[];
  vehicleWords: string[];
  categoryWords: string[];
  brandWords: string[];
  descriptionWords: string[];
}

const toWords = (text: string): string[] => normalizeText(text).split(/[\s-]+/).filter(Boolean);

const toSearchable = (part: CatalogPart): SearchablePart => ({
  part,
  codesText: normalizeText(`${part.oem_number} ${part.sku}`),
  nameWords: toWords(part.name),
  vehicleWords: toWords(part.compatible_vehicles.map((v) => `${v.make} ${v.model}`).join(' ')),
  categoryWords: toWords(part.category_name || ''),
  brandWords: toWords(part.brand),
  descriptionWords: toWords(part.description)
});

/** Coincide al inicio de palabra: "freno" encuentra "frenos", pero "iva" no encuentra "preventiva". */
const hasWordStartingWith = (words: string[], keyword: string): boolean => words.some((word) => word.startsWith(keyword));

/** Coincidencias que dicen QUÉ pieza es: código, nombre, categoría o descripción. */
const scoreProductMatch = (searchable: SearchablePart, keyword: string): number => {
  let score = 0;
  if (looksLikePartCode(keyword) && searchable.codesText.includes(keyword)) score += WEIGHTS.code;
  if (hasWordStartingWith(searchable.nameWords, keyword)) score += WEIGHTS.name;
  if (hasWordStartingWith(searchable.categoryWords, keyword)) score += WEIGHTS.category;
  if (hasWordStartingWith(searchable.descriptionWords, keyword)) score += WEIGHTS.description;
  return score;
};

/** Coincidencias de contexto: para qué vehículo es o de qué marca. */
const scoreContextMatch = (searchable: SearchablePart, keyword: string): number => {
  let score = 0;
  if (hasWordStartingWith(searchable.vehicleWords, keyword)) score += WEIGHTS.vehicle;
  if (hasWordStartingWith(searchable.brandWords, keyword)) score += WEIGHTS.brand;
  return score;
};

const fitsPreferredVehicle = (part: CatalogPart, preferredVehicleIds: number[]): boolean =>
  part.compatible_vehicles.some((v) => preferredVehicleIds.includes(v.vehicle_id));

interface ScoredPart {
  part: CatalogPart;
  productScore: number;
  /** Palabras de la consulta que dicen qué pieza es y que esta ficha cubre. */
  productKeywords: Set<string>;
  totalScore: number;
  preferred: boolean;
}

const scorePart = (searchable: SearchablePart, keywords: string[], preferredVehicleIds: number[]): ScoredPart => {
  const productKeywords = new Set(keywords.filter((keyword) => scoreProductMatch(searchable, keyword) > 0));
  const productScore = keywords.reduce((total, keyword) => total + scoreProductMatch(searchable, keyword), 0);
  const contextScore = keywords.reduce((total, keyword) => total + scoreContextMatch(searchable, keyword), 0);
  return {
    part: searchable.part,
    productScore,
    productKeywords,
    totalScore: productScore + contextScore,
    preferred: fitsPreferredVehicle(searchable.part, preferredVehicleIds)
  };
};

const isStrictSubset = (small: Set<string>, big: Set<string>): boolean =>
  small.size < big.size && [...small].every((keyword) => big.has(keyword));

/**
 * Descarta las piezas dominadas: si otra pieza coincide con las mismas palabras y con alguna más, la primera
 * no aporta nada ('disco de embrague': el kit de embrague cubre disco+embrague, los discos de freno solo disco).
 * Piezas que cubren palabras distintas se conservan ('alternador y pastillas' trae ambas).
 */
const dropDominated = (entries: ScoredPart[]): ScoredPart[] =>
  entries.filter(
    (entry) => !entries.some((other) => other !== entry && isStrictSubset(entry.productKeywords, other.productKeywords))
  );

/**
 * Ordena las piezas por relevancia frente a las palabras clave.
 * - Si alguna pieza coincide por tipo de pieza, se descartan las que solo coinciden por vehículo o marca
 *   ("pastillas para Hilux" no debe traer un foco de Hilux).
 * - Se descartan las piezas que solo repiten lo que otra pieza ya cubre mejor (ver dropDominated).
 * - A igual puntaje gana la pieza compatible con un vehículo preferido (garaje del usuario).
 */
export function rankParts(parts: CatalogPart[], keywords: string[], options: RankOptions = {}): CatalogPart[] {
  if (!keywords.length) return [];

  const preferredVehicleIds = options.preferredVehicleIds || [];
  const scored = parts
    .map(toSearchable)
    .map((searchable) => scorePart(searchable, keywords, preferredVehicleIds))
    .filter((entry) => entry.totalScore > 0);

  const someMatchByProduct = scored.some((entry) => entry.productScore > 0);
  const candidates = someMatchByProduct ? dropDominated(scored.filter((entry) => entry.productScore > 0)) : scored;
  candidates.sort((a, b) => b.totalScore - a.totalScore || Number(b.preferred) - Number(a.preferred));

  const minScore = (candidates[0]?.totalScore ?? 0) * MIN_RELATIVE_SCORE;
  return candidates
    .filter((entry) => entry.totalScore >= minScore)
    .slice(0, options.limit ?? DEFAULT_LIMIT)
    .map((entry) => entry.part);
}
