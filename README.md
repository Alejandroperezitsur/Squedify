# Squedify — Agenda y turnos

> Desarrollo de la aplicación por **[Alejandro Pérez Vázquez](https://github.com/Alejandroperezitsur)**.

PWA offline-first para negocios de servicios (barberías, uñas, consultorios): agenda diaria, clientes, servicios, creación/reprogramación/cancelación de citas y cierre de día. Funciona sin conexión una vez cargada.

- **Demo:** <https://alejandroperezitsur.github.io/Squedify/?demo=1> (agenda de muestra; no modifica datos reales)
- **Código:** <https://github.com/Alejandroperezitsur/Squedify>

## Funcionalidades

- **Agenda diaria** con huecos, citas y cierre/reconciliación del día.
- **Citas:** crear, reprogramar, cancelar y registrar notas; el FAB abre una cita nueva desde cualquier pantalla.
- **Servicios y clientes** con historial y búsqueda.
- **Ajustes del negocio:** horario, duración de turnos y datos del perfil.
- **Offline real:** IndexedDB para datos y service worker con precache del shell (`sw.js` generado en build con hash de versión).
- **Demo segura:** `?demo=1` carga datos de ejemplo y no toca la información local del usuario.
- **PWA instalable:** manifest, iconos y `display: standalone`.

## Stack

React 19, TypeScript, Vite, Tailwind CSS, componentes shadcn/Radix (solo los usados), Zustand, Dexie/IndexedDB y service worker propio. El motor de agenda (`src/lib/scheduling.ts`) y la persistencia tienen pruebas con Vitest y fake-indexeddb; el resto de dependencias sin uso fue retirado en la fase de ingenier?a.

## Uso local

```bash
npm install
npm run dev      # desarrollo
npm run lint     # ESLint
npm run build    # build de producción
npm run preview  # probar el build
```

El deploy se publica automáticamente en GitHub Pages al hacer push a `main` mediante `.github/workflows/pages.yml`.

## Estructura

- `src/pages`: Agenda, Nueva cita, Servicios, Clientes, Ajustes, Onboarding y Dashboard.
- `src/store`: estados de negocio, servicios, clientes, citas y UI (Zustand + persistencia local).
- `src/demo.ts`, `src/demoMode.ts`: datos y modo de muestra.
- `public/sw.js`: plantilla del service worker; `vite.config.ts` inyecta la lista de assets y el hash de versión.

## Releases

- Releases permanentes y paquetes ZIP con checksums: <https://github.com/Alejandroperezitsur/Squedify/releases>
- `main` despliega en GitHub Pages continuamente; un tag anotado `vX.Y.Z` verifica `package.json`, vuelve a desplegar Pages y crea el GitHub Release.
- Proceso completo: [`docs/release-process.md`](docs/release-process.md). Historial: [`CHANGELOG.md`](CHANGELOG.md).

## Capturas

Las capturas de la demo viven en el portafolio: <https://alejandroperezdev.com/#proyectos>.
