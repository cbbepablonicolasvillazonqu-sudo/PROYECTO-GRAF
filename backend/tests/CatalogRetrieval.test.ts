import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRetrievalQuery,
  extractKeywords,
  rankParts,
  CatalogPart,
  CatalogVehicle
} from '../src/services/CatalogRetrieval';

const hilux: CatalogVehicle = {
  vehicle_id: 1,
  make: 'Toyota',
  model: 'Hilux',
  year_from: 2016,
  year_to: 2024,
  engine: '2.8L 1GD-FTV Turbo Diesel',
  notes: 'Calce directo'
};

const corolla: CatalogVehicle = {
  vehicle_id: 2,
  make: 'Toyota',
  model: 'Corolla',
  year_from: 2018,
  year_to: 2024,
  engine: '1.8L 2ZR-FE',
  notes: 'Calce original'
};

const buildPart = (overrides: Partial<CatalogPart>): CatalogPart => ({
  id: 0,
  sku: 'SKU',
  oem_number: 'OEM',
  name: 'Repuesto',
  description: '',
  condition_type: 'NEW_OEM',
  brand: 'Marca',
  price: 100,
  discount_percent: 0,
  final_price: 100,
  stock: 5,
  warranty_months: 12,
  category_name: null,
  shop_name: 'Tienda',
  verified_seller: true,
  image_url: '',
  compatible_vehicles: [],
  ...overrides
});

const brakePads = buildPart({
  id: 1,
  sku: 'BRM-HILUX-04465',
  oem_number: '04465-0K360',
  name: 'Juego Pastillas de Freno Delanteras Cerámicas Brembo',
  brand: 'Brembo',
  category_name: 'Frenos',
  compatible_vehicles: [hilux]
});

const brakeDiscs = buildPart({
  id: 2,
  oem_number: '43512-0K120',
  name: 'Par Discos de Freno Ventilados Bosch',
  brand: 'Bosch',
  category_name: 'Frenos',
  compatible_vehicles: [hilux]
});

const sparkPlugs = buildPart({
  id: 5,
  oem_number: '90919-01275',
  name: 'Set 4 Bujías Iridium NGK',
  brand: 'NGK',
  category_name: 'Sistema Eléctrico',
  compatible_vehicles: [corolla]
});

const catalog = [brakePads, brakeDiscs, sparkPlugs];

test('extrae palabras clave sin tildes, signos ni palabras vacías', () => {
  const keywords = extractKeywords('¿Qué pastillas de freno sirven para mi Hilux?');

  assert.ok(keywords.includes('pastilla'));
  assert.ok(keywords.includes('freno'));
  assert.ok(keywords.includes('hilux'));
  for (const stopword of ['que', 'de', 'para', 'mi', 'sirven']) {
    assert.ok(!keywords.includes(stopword), `no debería incluir "${stopword}"`);
  }
});

test('conserva códigos OEM completos y elimina duplicados', () => {
  const keywords = extractKeywords('¿Tienes el 04465-0K360? Necesito el 04465-0K360');
  assert.deepEqual(
    keywords.filter((k) => k === '04465-0k360'),
    ['04465-0k360']
  );
});

test('prioriza la pieza que coincide en nombre y vehículo', () => {
  const ranked = rankParts(catalog, extractKeywords('pastillas de freno para Hilux'));

  assert.equal(ranked[0].id, brakePads.id);
  assert.ok(!ranked.some((p) => p.id === sparkPlugs.id));
});

test('un código OEM exacto pone esa pieza primero', () => {
  const ranked = rankParts(catalog, extractKeywords('busco el 90919-01275'));
  assert.equal(ranked[0].id, sparkPlugs.id);
});

test('una consulta solo por vehículo devuelve las piezas compatibles con él', () => {
  const ranked = rankParts(catalog, extractKeywords('repuestos para corolla'));
  assert.deepEqual(
    ranked.map((p) => p.id),
    [sparkPlugs.id]
  );
});

test('descarta piezas que solo coinciden de forma marginal frente a la mejor', () => {
  // Coincide por tipo de pieza (descripción) pero con 1 punto frente a los 10 de las pastillas.
  const brakeCleaner = buildPart({ id: 30, name: 'Limpiador en aerosol', description: 'Limpiador para frenos y embragues' });

  const ranked = rankParts([...catalog, brakeCleaner], extractKeywords('pastillas de freno para mi Hilux'));

  // Los discos solo repiten "freno", que las pastillas ya cubren junto con "pastilla": quedan descartados.
  assert.deepEqual(
    ranked.map((p) => p.id),
    [brakePads.id]
  );
});

const clutchKit = buildPart({
  id: 6,
  name: 'Kit de Embrague Reforzado 3 Piezas Valeo (Prensa + Disco + Rodamiento)',
  brand: 'Valeo',
  category_name: 'Transmisión y Embrague'
});

test('"disco de embrague" trae el kit de embrague y no los discos de freno', () => {
  const ranked = rankParts([...catalog, clutchKit], extractKeywords('Necesito solo el disco de embrague, cuanto sale?'));
  assert.deepEqual(
    ranked.map((p) => p.id),
    [clutchKit.id]
  );
});

test('"disco de freno" sigue trayendo los discos de freno', () => {
  const ranked = rankParts([...catalog, clutchKit], extractKeywords('discos de freno para hilux'));
  assert.equal(ranked[0].id, brakeDiscs.id);
  assert.ok(!ranked.some((p) => p.id === clutchKit.id));
});

test('una consulta con dos temas distintos conserva las piezas de ambos', () => {
  const ranked = rankParts([...catalog, clutchKit], extractKeywords('freno y bujias'));
  assert.deepEqual(
    ranked.map((p) => p.id).sort(),
    [brakePads.id, brakeDiscs.id, sparkPlugs.id].sort()
  );
});

test('reconoce plurales terminados en "-es"', () => {
  const shockAbsorber = buildPart({ id: 4, name: 'Amortiguador Delantero KYB' });
  assert.deepEqual(
    rankParts([...catalog, shockAbsorber], extractKeywords('amortiguadores')).map((p) => p.id),
    [shockAbsorber.id]
  );
});

test('descarta piezas que solo coinciden por vehículo o marca si otras coinciden por tipo de pieza', () => {
  const headlight = buildPart({
    id: 10,
    name: 'Foco Óptico Delantero Derecho LED',
    brand: 'Koito OEM Toyota',
    compatible_vehicles: [hilux]
  });

  const ranked = rankParts([...catalog, headlight], extractKeywords('¿Qué pastillas de freno sirven para mi Toyota Hilux?'));

  // El foco solo coincide por vehículo; los discos solo repiten "freno" que las pastillas ya cubren.
  assert.deepEqual(
    ranked.map((p) => p.id),
    [brakePads.id]
  );
});

test('una palabra corta no coincide en medio de otra palabra', () => {
  const filters = buildPart({ id: 9, name: 'Pack Filtros Bosch', description: 'Kit para mantención preventiva' });
  assert.deepEqual(rankParts([filters], extractKeywords('¿Cuánto sale con IVA?')), []);
});

test('un código parcial coincide dentro del número OEM', () => {
  const ranked = rankParts(catalog, extractKeywords('el código termina en 0K360'));
  assert.equal(ranked[0]?.id, brakePads.id);
});

test('sin palabras clave no devuelve piezas', () => {
  assert.deepEqual(rankParts(catalog, extractKeywords('hola, ¿cómo estás?')), []);
});

test('respeta el límite de resultados', () => {
  const ranked = rankParts(catalog, extractKeywords('freno hilux'), { limit: 1 });
  assert.equal(ranked.length, 1);
});

test('a igual puntaje prefiere piezas compatibles con el garaje del usuario', () => {
  const oilFilterForHilux = buildPart({ id: 20, name: 'Filtro de aceite', compatible_vehicles: [hilux] });
  const oilFilterForCorolla = buildPart({ id: 21, name: 'Filtro de aceite', compatible_vehicles: [corolla] });

  const ranked = rankParts([oilFilterForHilux, oilFilterForCorolla], extractKeywords('filtro de aceite'), {
    preferredVehicleIds: [corolla.vehicle_id]
  });

  assert.equal(ranked[0].id, oilFilterForCorolla.id);
});

test('buildRetrievalQuery usa las dos últimas consultas del usuario para las preguntas de seguimiento', () => {
  const query = buildRetrievalQuery([
    { role: 'user', content: 'Busco bujías' },
    { role: 'assistant', content: 'Tenemos NGK Iridium' },
    { role: 'user', content: 'pastillas de freno para Hilux' },
    { role: 'assistant', content: 'Te recomiendo Brembo' },
    { role: 'user', content: '¿y tienen stock?' }
  ]);

  assert.equal(query, 'pastillas de freno para Hilux ¿y tienen stock?');
});
