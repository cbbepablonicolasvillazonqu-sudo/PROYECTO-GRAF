import { RowDataPacket } from 'mysql2/promise';
import { query } from '../config/database';
import { PartModel } from './PartModel';
import { CatalogModel } from './CatalogModel';
import { BuyerModel } from './BuyerModel';
import { CatalogPart } from '../services/CatalogRetrieval';
import { CatalogData, UNAVAILABLE_CONTEXT, assembleChatContext } from '../services/ChatContextAssembler';
import { ChatPromptContext, GarageVehicle, PlatformSettings } from '../services/ChatPromptBuilder';
import { ChatTurn } from '../services/ChatRequestValidator';

export class ChatModel {
  /**
   * Reúne los datos del catálogo que el asistente necesita para responder la conversación.
   * Si la base de datos no responde, devuelve un contexto "no disponible" para que el asistente
   * siga orientando sin inventar precios ni stock.
   */
  static async buildContext(conversation: ChatTurn[], userId?: number): Promise<ChatPromptContext> {
    let data: CatalogData;
    try {
      data = await ChatModel.loadCatalogData(userId);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      console.warn(`[ChatModel] Catálogo no disponible para el asistente: ${reason}`);
      return UNAVAILABLE_CONTEXT;
    }
    return assembleChatContext(data, conversation);
  }

  private static async loadCatalogData(userId?: number): Promise<CatalogData> {
    const [parts, categories, settings, garage] = await Promise.all([
      ChatModel.getActiveParts(),
      ChatModel.getCategoryNames(),
      ChatModel.getPlatformSettings(),
      userId ? ChatModel.getGarage(userId) : Promise.resolve<GarageVehicle[]>([])
    ]);
    return { parts, categories, settings, garage };
  }

  private static async getActiveParts(): Promise<CatalogPart[]> {
    return PartModel.searchParts({});
  }

  private static async getCategoryNames(): Promise<string[]> {
    const categories = await CatalogModel.getCategories();
    return categories.map((category) => String(category.name));
  }

  private static async getPlatformSettings(): Promise<PlatformSettings | null> {
    const rows = await query<RowDataPacket[]>(
      'SELECT tax_rate, base_shipping_cost, support_email FROM platform_settings ORDER BY id ASC LIMIT 1'
    );
    const row = rows[0];
    if (!row) return null;

    return {
      tax_rate: Number(row.tax_rate),
      base_shipping_cost: Number(row.base_shipping_cost),
      support_email: row.support_email ? String(row.support_email) : ''
    };
  }

  private static async getGarage(userId: number): Promise<GarageVehicle[]> {
    const garage = await BuyerModel.getGarage(userId);
    return garage.map((vehicle) => ({
      vehicle_id: Number(vehicle.vehicle_id),
      nickname: String(vehicle.nickname),
      display_name: String(vehicle.display_name),
      is_primary: Boolean(vehicle.is_primary)
    }));
  }
}
