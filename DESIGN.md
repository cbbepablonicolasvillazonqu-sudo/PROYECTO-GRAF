# Sistema de Diseño: AutoParts Pro — "OEM Microfiche & Precision Workshop"

Generado aplicando las skills `frontend-design`, `design-system`, `theme-factory`, `angular-developer` y `a11y-audit`.

## 1. Dirección Estética y Racional de Dominio

Los catálogos reales de repuestos automotrices (como **McMaster-Carr**, **Porsche Classic Technical Catalogs**, **Bosch Automotive Aftermarket** y los manuales de taller **Haynes**) priorizan la **densidad informativa legible**, la **geometría de plano mecánico** y la **exactitud tabular** por encima de los adornos decorativos de las plantillas SaaS.

### Patrones "AI Slop" Eliminados (Auditoría Mode 3)
- Eliminados los degradados decorativos (`bg-gradient-to-br`), sombras difusas genéricas y esquinas hiper-redondeadas (`rounded-2xl`) en contenedores de datos.
- Eliminadas las píldoras flotantes ("eyebrow pills" en mayúsculas con iconos decorativos sobre cada título).
- Eliminados los titulares con palabras pintadas de otro color a mitad de frase.
- Eliminada la numeración artificial (`1.`, `2.`, `3.`) en pestañas de navegación que no representan pasos secuenciales.

---

## 2. Paleta de Colores (Tokens Semánticos con Contraste WCAG 2.2 AA/AAA)

| Token CSS | Hex | Rol en la Interfaz | Ratio Contraste |
| :--- | :--- | :--- | :--- |
| `--workshop-paper` | `#F2EFE9` | Fondo base (papel técnico de manual de taller / aluminio mate) | Base |
| `--workshop-surface` | `#FAF8F5` | Superficie principal de fichas técnicas, tablas y órdenes | Base |
| `--workshop-panel` | `#E6E2D8` | Panel secundario, cabeceras de tabla y bloques de especificación | Base |
| `--workshop-ink` | `#141413` | Tinta principal, bordes estructurales de plano y titulares | **16.8:1** (AAA) |
| `--workshop-muted` | `#52504A` | Texto técnico secundario y etiquetas de campo | **7.4:1** (AAA) |
| `--workshop-rule` | `#C8C3B8` | Líneas divisorias de celda (`1px solid`) | Estructural |
| `--brembo-red` | `#C82020` | Acción primaria, alertas críticas y acento mecánico Brembo/Bosch | **5.9:1** con blanco (AA) |
| `--fitment-green` | `#146C32` | Confirmación de calce mecánico exacto por VIN / OEM | **6.4:1** con blanco (AA) |
| `--oem-navy` | `#1B365D` | Distintivo de pieza genuina OEM y enlaces técnicos | **10.9:1** con blanco (AAA) |
| `--warning-ochre` | `#9A4B06` | Advertencia de stock crítico y estados en tránsito | **5.6:1** con blanco (AA) |

---

## 3. Tipografía y Escala

1. **Titulares y Secciones (`--font-display`: `'Space Grotesk'`)**:
   - Geométrica de ingeniería con terminaciones rectas. Pesos `600` y `700`, `letter-spacing: -0.02em`.
2. **Cuerpo y Controles (`--font-sans`: `'Plus Jakarta Sans'`)**:
   - Alta legibilidad en formularios, descripciones técnicas y criterios de garantía.
3. **Números de Parte, VIN, SKUs y Precios (`--font-mono`: `'IBM Plex Mono'`)**:
   - Con `font-variant-numeric: tabular-nums` obligatorio en códigos OEM, SKUs, precios, stock y dimensiones.

---

## 4. Componentes Distintivos del Dominio

- **Placa de Chasis / VIN Fitment Console**: Selector de compatibilidad modelado como una placa metálica remachada de identificación vehicular con código de grupo mecánico (`GRP-01` a `GRP-06`).
- **Ficha de Despiece OEM (Part Spec Sheet)**: Cada repuesto se presenta como una etiqueta técnica de inventario con barra superior de referencia (`OEM REF` | `SKU`), imagen enmarcada sobre retícula milimetrada y tabla de especificaciones en celdas con bordes de `1px`.
- **Orden de Trabajo / Factura Troquelada**: Tablas de compras, despachos y disputas con estética de hoja de servicio técnico.
