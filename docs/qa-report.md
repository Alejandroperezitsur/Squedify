# QA report — Squedify (fase de ingeniería)

Fecha: 2026-12-29 · Método: Playwright (Chromium) + axe-core con reglas WCAG 2.1 A/AA sobre el build de producción en `vite preview`, en 1440×900 y 390×844, con la demo `?demo=1`.

## Resultado

| Verificación | Desktop 1440 | Mobile 390 |
| --- | --- | --- |
| axe-core (wcag2a/aa, 21a/aa) | 0 violaciones | 0 violaciones |
| Errores de consola / `pageerror` | 0 | 0 |
| Peticiones fallidas | 0 | 0 |
| Imágenes rotas | 0 | 0 |

Flujos observados: carga de la agenda de demo, selección de días de la franja semanal, navegación entre pantallas (dashboard, agenda, servicios, clientes, ajustes) y render correcto de 24 botones interactivos.

## Correcciones aplicadas en esta fase

1. **Contraste de navegación:** las etiquetas de la barra inferior pasaron de `text-gray-400` (2.53:1) y `text-teal-600` (3.74:1) a `text-gray-600` y `text-teal-700`; el texto pequeño secundario de las páginas pasó de `text-gray-400` a `text-gray-500` (≥4.5:1 sobre blanco).
2. **Nombre accesible de los días:** los botones de la franja semanal usaban un `aria-label` con el día completo que no incluía el texto visible (abreviatura + número + contador). Se retiró el `aria-label`, el contador se marcó `aria-hidden` y se añadió un texto `sr-only` con mes, estado y número de citas.
3. **Poda de dependencias:** se eliminaron 33 dependencias sin uso (28 paquetes Radix, recharts, react-hook-form, etc.) y 47 componentes `src/components/ui` no referenciados; 201 paquetes menos en `node_modules` y bundle JS principal en ~530 KB.

## Límites

- La auditoría se ejecutó contra el build local de producción; no hay aún un job de CI que ejecute Playwright/axe en cada push (candidato a la siguiente fase).
- No se cubren flujos de escritura complejos (crear/reprogramar/cancelar cita) con automatización E2E; hoy se validan con las pruebas unitarias de `src/lib/scheduling.test.ts`, `src/db/database.test.ts` y la prueba manual de la demo.
