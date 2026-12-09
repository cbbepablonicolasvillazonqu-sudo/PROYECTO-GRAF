import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderChatMarkdown } from '../src/app/components/chatbot/chat-markdown';

test('escapa HTML del texto del modelo', () => {
  const html = renderChatMarkdown('<script>alert("x")</script> <img src=x onerror=alert(1)>');
  assert.doesNotMatch(html, /<script|<img/);
  assert.match(html, /&lt;script&gt;/);
});

test('convierte negritas y código en línea', () => {
  assert.equal(renderChatMarkdown('**OEM:** `04465-0K360`'), '<p><strong>OEM:</strong> <code>04465-0K360</code></p>');
});

test('convierte cursivas sin confundirlas con viñetas ni negritas', () => {
  assert.equal(renderChatMarkdown('Es *muy* recomendable'), '<p>Es <em>muy</em> recomendable</p>');
});

test('agrupa viñetas con * o - en una lista, incluso con varios espacios', () => {
  assert.equal(
    renderChatMarkdown('*   **Stock:** 14 unidades\n- Garantía 12 meses'),
    '<ul><li><strong>Stock:</strong> 14 unidades</li><li>Garantía 12 meses</li></ul>'
  );
});

test('convierte listas numeradas', () => {
  assert.equal(renderChatMarkdown('1. Revisa el VIN\n2. Compara el OEM'), '<ol><li>Revisa el VIN</li><li>Compara el OEM</li></ol>');
});

test('cierra la lista y abre otra cuando cambia de viñetas a numeración', () => {
  assert.equal(renderChatMarkdown('- Pastillas\n1. Revisa el VIN'), '<ul><li>Pastillas</li></ul><ol><li>Revisa el VIN</li></ol>');
});

test('cierra la lista abierta cuando sigue un párrafo', () => {
  assert.equal(renderChatMarkdown('- Pastillas\nTexto final'), '<ul><li>Pastillas</li></ul><p>Texto final</p>');
});

test('acepta saltos de línea de Windows', () => {
  assert.equal(renderChatMarkdown('Hola\r\nmundo'), '<p>Hola<br>mundo</p>');
});

test('separa párrafos por línea en blanco y respeta saltos simples', () => {
  assert.equal(renderChatMarkdown('Hola\nmundo\n\nAdiós'), '<p>Hola<br>mundo</p><p>Adiós</p>');
});

test('convierte encabezados en texto destacado', () => {
  assert.equal(renderChatMarkdown('### Recomendación'), '<p><strong>Recomendación</strong></p>');
});

test('deja intacta una negrita sin cerrar mientras llega el streaming', () => {
  assert.equal(renderChatMarkdown('Precio **61.'), '<p>Precio **61.</p>');
});

test('devuelve cadena vacía para texto vacío', () => {
  assert.equal(renderChatMarkdown('   '), '');
});
