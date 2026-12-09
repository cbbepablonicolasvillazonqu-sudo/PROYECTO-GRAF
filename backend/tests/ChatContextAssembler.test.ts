import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assembleChatContext, CATALOG_INDEX_LIMIT, CatalogData } from '../src/services/ChatContextAssembler';
import { CatalogPart } from '../src/services/CatalogRetrieval';

const buildPart = (id: number, name: string, vehicleIds: number[] = []): CatalogPart => ({
  id,
  sku: `SKU-${id}`,
  oem_number: `OEM-${id}`,
  name,
  description: '',
  condition_type: 'NEW_OEM',
  brand: 'Marca',
  price: 10,
  discount_percent: 0,
  final_price: 10,
  stock: 1,
  warranty_months: 12,
  category_name: null,
  shop_name: 'Tienda',
  verified_seller: true,
  image_url: '',
  compatible_vehicles: vehicleIds.map((vehicle_id) => ({
    vehicle_id,
    make: 'Toyota',
    model: vehicle_id === 1 ? 'Hilux' : 'Corolla',
    year_from: 2016,
    year_to: 2024,
    engine: 'Motor',
    notes: ''
  }))
});

const data = (overrides: Partial<CatalogData> = {}): CatalogData => ({
  parts: [buildPart(1, 'Pastillas de freno'), buildPart(2, 'Bujías Iridium')],
  categories: ['Frenos'],
  settings: { tax_rate: 19, base_shipping_cost: 15, support_email: 'soporte@autoparts.test' },
  garage: [],
  ...overrides
});

test('incluye las piezas relevantes y omite el índice cuando hay coincidencias', () => {
  const context = assembleChatContext(data(), [{ role: 'user', content: 'pastillas de freno' }]);

  assert.equal(context.catalogAvailable, true);
  assert.deepEqual(
    context.relevantParts.map((p) => p.id),
    [1]
  );
  assert.deepEqual(context.catalogIndex, []);
});

test('entrega un índice resumido y acotado cuando no hay coincidencias', () => {
  const manyParts = Array.from({ length: CATALOG_INDEX_LIMIT + 5 }, (_, i) => buildPart(i + 1, `Pieza ${i + 1}`));

  const context = assembleChatContext(data({ parts: manyParts }), [{ role: 'user', content: 'hola' }]);

  assert.deepEqual(context.relevantParts, []);
  assert.equal(context.catalogIndex.length, CATALOG_INDEX_LIMIT);
});

test('busca también con la consulta anterior para responder preguntas de seguimiento', () => {
  const context = assembleChatContext(data(), [
    { role: 'user', content: 'Busco bujías' },
    { role: 'assistant', content: 'Tenemos NGK' },
    { role: 'user', content: '¿cuánto cuestan?' }
  ]);

  assert.deepEqual(
    context.relevantParts.map((p) => p.id),
    [2]
  );
});

test('prefiere las piezas compatibles con el garaje del usuario', () => {
  const parts = [buildPart(10, 'Filtro de aceite', [1]), buildPart(11, 'Filtro de aceite', [2])];
  const garage = [{ vehicle_id: 2, nickname: 'Corolla', display_name: 'Toyota Corolla', is_primary: true }];

  const context = assembleChatContext(data({ parts, garage }), [{ role: 'user', content: 'filtro de aceite' }]);

  assert.equal(context.relevantParts[0].id, 11);
  assert.deepEqual(context.garage, garage);
});
