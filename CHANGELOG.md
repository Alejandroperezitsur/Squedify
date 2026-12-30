# Changelog

Todas las versiones públicas de Squedify se documentan aquí.

El formato se basa en Keep a Changelog y el proyecto usa versionado SemVer.

## [Unreleased]

- En preparación: evidencias E2E Playwright y ADR de despliegue por release.

## [1.0.0] - 2026-12-30

### Agregado
- PWA offline con agenda diaria, clientes, servicios y citas.
- Base IndexedDB con detección de huecos y solapamientos.
- 5 pruebas Vitest de agenda y 2 pruebas de persistencia Dexie/fake-indexeddb.
- Auditoría Playwright + axe WCAG 2.1 A/AA en escritorio y móvil.

### Cambiado
- Poda de 33 dependencias y 47 componentes `src/components/ui` sin uso.
- Accesible: contraste de navegación corregido y nombres visibles en los botones de día.

### Entrega
- CI con lint, pruebas y build.
- Despliegue en GitHub Pages y release con paquete ZIP y checksums SHA-256.
