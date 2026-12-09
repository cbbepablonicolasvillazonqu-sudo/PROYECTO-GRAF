import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  VisibleAreaTracker,
  launcherBottomGap,
  launcherPositionStyle,
  panelFrameStyle,
  readVisibleArea
} from '../src/app/components/chatbot/visible-area';

class FakeViewport extends EventTarget {
  offsetLeft = 0;
  offsetTop = 0;
  width = 390;
  height = 844;
}

const fakeWindow = (viewport, isMobile = true) => ({
  visualViewport: viewport,
  matchMedia: () => ({ matches: isMobile })
});

test('readVisibleArea solo calcula la zona visible en móvil', () => {
  const viewport = { offsetLeft: 0.4, offsetTop: 286.6, width: 390.2, height: 843.7 };

  assert.deepEqual(readVisibleArea(viewport, true), { left: 0, top: 287, width: 390, height: 844 });
  assert.equal(readVisibleArea(viewport, false), null);
  assert.equal(readVisibleArea(null, true), null);
});

test('panelFrameStyle ajusta el panel a la zona visible y no aplica en escritorio', () => {
  assert.deepEqual(panelFrameStyle({ left: 0, top: 10, width: 390, height: 800 }), {
    left: '0px',
    top: '10px',
    width: '390px',
    height: '800px',
    right: 'auto',
    bottom: 'auto'
  });
  assert.equal(panelFrameStyle(null), null);
});

test('launcherBottomGap deja espacio para la barra de cotejo cuando está visible', () => {
  assert.equal(launcherBottomGap(false), 16);
  assert.equal(launcherBottomGap(true), 96);
});

test('launcherPositionStyle usa la esquina inferior derecha de la ventana en escritorio', () => {
  assert.deepEqual(launcherPositionStyle(null, 96), { right: '16px', bottom: '96px' });
});

test('launcherPositionStyle ancla el lanzador a la esquina de la zona visible en móvil', () => {
  assert.deepEqual(launcherPositionStyle({ left: 0, top: 0, width: 390, height: 844 }, 16), {
    left: '374px',
    top: '828px',
    right: 'auto',
    bottom: 'auto',
    transform: 'translate(-100%, -100%)'
  });
});

test('VisibleAreaTracker notifica al iniciar y en cada cambio del viewport, hasta detenerse', () => {
  const viewport = new FakeViewport();
  const areas = [];
  const tracker = new VisibleAreaTracker(fakeWindow(viewport), (area) => areas.push(area));

  tracker.start();
  viewport.offsetTop = 120;
  viewport.dispatchEvent(new Event('scroll'));
  tracker.stop();
  viewport.dispatchEvent(new Event('resize'));

  assert.deepEqual(areas, [
    { left: 0, top: 0, width: 390, height: 844 },
    { left: 0, top: 120, width: 390, height: 844 }
  ]);
});

test('VisibleAreaTracker informa null en escritorio', () => {
  const areas = [];
  new VisibleAreaTracker(fakeWindow(new FakeViewport(), false), (area) => areas.push(area)).start();
  assert.deepEqual(areas, [null]);
});
