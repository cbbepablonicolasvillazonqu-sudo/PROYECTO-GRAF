import { Request, Response } from 'express';
import { CatalogModel } from '../models/CatalogModel';
import { PartModel } from '../models/PartModel';

export class CatalogController {
  static async getCategories(req: Request, res: Response): Promise<void> {
    try {
      const includeInactive = req.query.include_inactive === 'true';
      const categories = await CatalogModel.getCategories(includeInactive);
      res.json(categories);
    } catch (error: any) {
      console.error('[CatalogController.getCategories]', error);
      res.status(500).json({ message: 'Error al obtener categorías.', details: error.message });
    }
  }

  static async getVehicles(req: Request, res: Response): Promise<void> {
    try {
      const { make, model, year } = req.query;
      const vehicles = await CatalogModel.getVehicles({
        make: make ? String(make) : undefined,
        model: model ? String(model) : undefined,
        year: year ? Number(year) : undefined
      });
      res.json(vehicles);
    } catch (error: any) {
      console.error('[CatalogController.getVehicles]', error);
      res.status(500).json({ message: 'Error al obtener el catálogo maestro de vehículos.', details: error.message });
    }
  }

  static async getParts(req: Request, res: Response): Promise<void> {
    try {
      const {
        search,
        category_id,
        condition_type,
        vehicle_id,
        make,
        model,
        year,
        min_price,
        max_price,
        brand
      } = req.query;

      const parts = await PartModel.searchParts({
        search: search ? String(search) : undefined,
        category_id: category_id ? Number(category_id) : undefined,
        condition_type: condition_type ? String(condition_type) : undefined,
        vehicle_id: vehicle_id ? Number(vehicle_id) : undefined,
        make: make ? String(make) : undefined,
        model: model ? String(model) : undefined,
        year: year ? Number(year) : undefined,
        min_price: min_price !== undefined && min_price !== '' ? Number(min_price) : undefined,
        max_price: max_price !== undefined && max_price !== '' ? Number(max_price) : undefined,
        brand: brand ? String(brand) : undefined
      });

      res.json(parts);
    } catch (error: any) {
      console.error('[CatalogController.getParts]', error);
      res.status(500).json({ message: 'Error al buscar repuestos en el catálogo.', details: error.message });
    }
  }

  static async getPartById(req: Request, res: Response): Promise<void> {
    try {
      const partId = Number(req.params.id);
      if (isNaN(partId)) {
        res.status(400).json({ message: 'ID de repuesto inválido.' });
        return;
      }

      const part = await PartModel.findByIdDetailed(partId);
      if (!part) {
        res.status(404).json({ message: 'Repuesto no encontrado.' });
        return;
      }

      res.json({
        ...part,
        part
      });
    } catch (error: any) {
      console.error('[CatalogController.getPartById]', error);
      res.status(500).json({ message: 'Error al obtener el detalle del repuesto.', details: error.message });
    }
  }
}
