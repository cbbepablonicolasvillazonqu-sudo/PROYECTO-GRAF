// Permite que los módulos .ts del frontend se importen entre sí sin extensión (como los resuelve Angular)
// también al ejecutarlos con el runner nativo de Node, que exige la extensión en los imports relativos.
import { registerHooks } from 'node:module';

const RELATIVE_WITHOUT_EXTENSION = /^\.{1,2}\/(?!.*\.[cm]?[jt]s$)/;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (RELATIVE_WITHOUT_EXTENSION.test(specifier)) {
      return nextResolve(`${specifier}.ts`, context);
    }
    return nextResolve(specifier, context);
  }
});
