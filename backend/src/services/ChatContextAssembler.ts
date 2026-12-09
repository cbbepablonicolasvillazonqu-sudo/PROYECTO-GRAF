import { CatalogPart, buildRetrievalQuery, extractKeywords, rankParts } from './CatalogRetrieval';
import { ChatPromptContext, GarageVehicle, PlatformSettings } from './ChatPromptBuilder';
import { ChatTurn } from './ChatRequestValidator';

/** Datos del catálogo ya cargados desde la base de datos. */
export interface CatalogData {
  parts: CatalogPart[];
  categories: string[];
  settings: PlatformSettings | null;
  garage: GarageVehicle[];
}

/** Máximo de piezas del índice resumido que se envía cuando la consulta no coincide con ninguna. */
export const CATALOG_INDEX_LIMIT = 20;

export const UNAVAILABLE_CONTEXT: ChatPromptContext = {
  catalogAvailable: false,
  relevantParts: [],
  catalogIndex: [],
  categories: [],
  garage: [],
  settings: null
};

/** Elige las piezas relevantes para la conversación y arma el contexto del prompt. */
export function assembleChatContext(data: CatalogData, conversation: ChatTurn[]): ChatPromptContext {
  const relevantParts = rankParts(data.parts, extractKeywords(buildRetrievalQuery(conversation)), {
    preferredVehicleIds: data.garage.map((vehicle) => vehicle.vehicle_id)
  });

  return {
    catalogAvailable: true,
    relevantParts,
    catalogIndex: relevantParts.length ? [] : data.parts.slice(0, CATALOG_INDEX_LIMIT),
    categories: data.categories,
    garage: data.garage,
    settings: data.settings
  };
}
