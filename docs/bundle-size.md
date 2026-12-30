# Presupuesto de bundle — Squedify

Límite del chunk principal (`index`): **400 KB** (minificado, sin compresión).

## Medición actual

| Chunk | Tamaño | Gzip | Contenido |
|-------|--------|------|-----------|
| `index` | 154.5 KB | 49.1 KB | Código de la aplicación (agenda, clientes, servicios, citas) |
| `react-vendor` | 231.5 KB | 75.1 KB | React, React DOM |
| `react-router` | 33.6 KB | 12.4 KB | React Router |
| `date-fns` | 47.5 KB | 12.4 KB | Utilidades de fecha |
| `sonner` | 32.6 KB | — | Notificaciones |
| `ui-utils` | 25.5 KB | — | clsx, tailwind-merge, class-variance-authority |
| `zustand` | 2.3 KB | — | Gestión de estado |

## Cómo se mide

`npm run build` genera los chunks en `dist/assets/`. El tamaño del chunk principal (`index-*.js`) se mide sin compresión y no debe exceder los 400 KB.

## Decisiones de partición

- `react-vendor`: React y React DOM (separados por ser la librería más grande).
- `react-router`: Enrutamiento (separado por ser independiente del core de React).
- `zustand`, `sonner`, `date-fns`, `lucide`: librerías medianas que se cargan en múltiples rutas.
- `radix-ui`: componentes de UI accesibles (accesible en múltiples pantallas).
- `ui-utils`: utilidades pequeñas compartidas (clsx, tailwind-merge, class-variance-authority).
