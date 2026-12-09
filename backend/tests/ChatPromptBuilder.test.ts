import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildChatMessages, buildSystemPrompt, ChatPromptContext } from '../src/services/ChatPromptBuilder';
import { CatalogPart } from '../src/services/CatalogRetrieval';

const brakePads: CatalogPart = {
  id: 1,
  sku: 'BRM-HILUX-04465',
  oem_number: '04465-0K360',
  name: 'Juego Pastillas de Freno Delanteras Cerámicas Brembo',
  description: 'Compuesto cerámico de alto rendimiento.',
  condition_type: 'NEW_AFTERMARKET',
  brand: 'Brembo',
  price: 68,
  discount_percent: 10,
  final_price: 61.2,
  stock: 14,
  warranty_months: 12,
  category_name: 'Frenos',
  shop_name: 'Repuestos ProMotor',
  verified_seller: true,
  image_url: '',
  compatible_vehicles: [
    {
      vehicle_id: 1,
      make: 'Toyota',
      model: 'Hilux',
      year_from: 2016,
      year_to: 2024,
      engine: '2.8L Turbo Diesel',
      notes: 'Calce directo cáliper 4 pistones'
    }
  ]
};

const baseContext: ChatPromptContext = {
  catalogAvailable: true,
  relevantParts: [],
  catalogIndex: [],
  categories: ['Frenos', 'Motor y Distribución'],
  garage: [],
  settings: { tax_rate: 19, base_shipping_cost: 15, support_email: 'soporte@autoparts.test' }
};

test('incluye la ficha completa de las piezas relevantes', () => {
  const prompt = buildSystemPrompt({ ...baseContext, relevantParts: [brakePads] });

  assert.match(prompt, /Juego Pastillas de Freno Delanteras Cerámicas Brembo/);
  assert.match(prompt, /04465-0K360/);
  assert.match(prompt, /\$61\.20/);
  assert.match(prompt, /10% dcto/);
  assert.match(prompt, /14 unidades/);
  assert.match(prompt, /Toyota Hilux \(2016-2024\) 2\.8L Turbo Diesel/);
  assert.match(prompt, /Calce directo cáliper 4 pistones/);
  assert.match(prompt, /\[ID 1\]/);
});

test('entrega el precio con IVA ya calculado para que el modelo no haga aritmética', () => {
  const prompt = buildSystemPrompt({ ...baseContext, relevantParts: [brakePads] });
  assert.match(prompt, /Precio con IVA \(19%\): \$72\.83/);
});

test('omite el precio con IVA si no hay condiciones comerciales', () => {
  const prompt = buildSystemPrompt({ ...baseContext, settings: null, relevantParts: [brakePads] });
  assert.doesNotMatch(prompt, /Precio con IVA \(/);
});

test('exige copiar precio y stock y no desglosar packs en piezas sueltas', () => {
  const prompt = buildSystemPrompt(baseContext);
  assert.match(prompt, /Copia precios y stock EXACTAMENTE/);
  assert.match(prompt, /se vende únicamente como pack/);
});

test('marca en la ficha las piezas que se venden como conjunto', () => {
  for (const name of ['Pack Filtros', 'Kit de Embrague', 'Juego Pastillas', 'Set 4 Bujías', 'Par Discos']) {
    const prompt = buildSystemPrompt({ ...baseContext, relevantParts: [{ ...brakePads, name }] });
    assert.match(prompt, /Venta: SOLO conjunto completo/, name);
  }
});

test('no marca como conjunto una pieza individual', () => {
  for (const name of ['Alternador Denso con Polea', 'Parachoques Delantero', 'Amortiguador (Unidad)']) {
    const prompt = buildSystemPrompt({ ...baseContext, relevantParts: [{ ...brakePads, name }] });
    assert.doesNotMatch(prompt, /Venta: SOLO conjunto completo/, name);
  }
});

test('etiqueta el precio neto como "sin IVA" para que no se confunda con el total', () => {
  const prompt = buildSystemPrompt({ ...baseContext, relevantParts: [brakePads] });
  assert.match(prompt, /Precio sin IVA \$61\.20/);
  assert.doesNotMatch(prompt, /Precio final/);
});

test('marca las piezas sin stock', () => {
  const prompt = buildSystemPrompt({ ...baseContext, relevantParts: [{ ...brakePads, stock: 0 }] });
  assert.match(prompt, /SIN STOCK/);
});

test('usa el índice resumido cuando no hay piezas relevantes', () => {
  const prompt = buildSystemPrompt({ ...baseContext, catalogIndex: [brakePads] });
  assert.match(prompt, /ÍNDICE/);
  assert.match(prompt, /04465-0K360/);
  assert.doesNotMatch(prompt, /Calce directo cáliper 4 pistones/);
});

test('incluye el garaje del usuario cuando existe', () => {
  const prompt = buildSystemPrompt({
    ...baseContext,
    garage: [{ vehicle_id: 1, nickname: 'Mi Hilux', display_name: 'Toyota Hilux (2016-2024)', is_primary: true }]
  });

  assert.match(prompt, /GARAJE DEL USUARIO/);
  assert.match(prompt, /Mi Hilux: Toyota Hilux \(2016-2024\) \(principal\)/);
});

test('omite la sección de garaje si el usuario no tiene vehículos', () => {
  assert.doesNotMatch(buildSystemPrompt(baseContext), /GARAJE DEL USUARIO/);
});

test('incluye las condiciones comerciales de la plataforma', () => {
  const prompt = buildSystemPrompt(baseContext);
  assert.match(prompt, /IVA: 19%/);
  assert.match(prompt, /\$15\.00/);
  assert.match(prompt, /soporte@autoparts\.test/);
});

test('omite el correo de soporte si no está configurado', () => {
  const prompt = buildSystemPrompt({ ...baseContext, settings: { tax_rate: 19, base_shipping_cost: 15, support_email: '' } });
  assert.match(prompt, /IVA: 19%/);
  assert.doesNotMatch(prompt, /Soporte/);
});

test('indica cuando una pieza no tiene compatibilidades registradas', () => {
  const prompt = buildSystemPrompt({ ...baseContext, relevantParts: [{ ...brakePads, compatible_vehicles: [] }] });
  assert.match(prompt, /Compatible con: Sin compatibilidades registradas/);
});

test('avisa cuando no hay piezas relacionadas ni índice', () => {
  assert.match(buildSystemPrompt(baseContext), /no se encontraron piezas relacionadas/);
});

test('buildChatMessages antepone el prompt de sistema a la conversación', () => {
  const conversation = [{ role: 'user' as const, content: 'Hola' }];
  const messages = buildChatMessages(baseContext, conversation);

  assert.equal(messages.length, 2);
  assert.equal(messages[0].role, 'system');
  assert.equal(messages[0].content, buildSystemPrompt(baseContext));
  assert.deepEqual(messages[1], conversation[0]);
});

test('avisa al modelo cuando el catálogo no está disponible', () => {
  const prompt = buildSystemPrompt({ ...baseContext, catalogAvailable: false, settings: null, categories: [] });
  assert.match(prompt, /catálogo no está disponible/i);
});
