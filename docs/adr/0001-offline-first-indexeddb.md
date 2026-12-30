# ADR 0001 — Offline-first con IndexedDB y agenda aislada en demo

- **Estado:** aceptado
- **Contexto:** Squedify debe funcionar en negocios de servicios con conectividad intermitente, sin backend ni cuenta. El demo público debe permitir probar el flujo completo sin tocar ni leer los datos reales del usuario.
- **Decisión:**
  - Los datos viven en IndexedDB mediante Dexie (`SquedifyDB`); el service worker precachea el shell y el build inyecta `sw.js` con hash de versión para actualizar assets sin caché vieja.
  - La lógica de agenda (huecos, solapamientos, días abiertos, métricas del día) vive en `src/lib/scheduling.ts` como módulo puro con date-fns, sin acceso a DOM ni a IndexedDB; `src/lib/scheduling.test.ts` la cubre con Vitest (5 pruebas).
  - Las escrituras de citas ocurren dentro de transacciones de Dexie y verifican horario, solapamiento y `revision` de la cita, de modo que dos pestañas simultáneas detectan el conflicto en lugar de sobrescribir silenciosamente.
  - El modo demo (`?demo=1`) cambia el nombre de la base de datos a `SquedifyDemo`, aislando por completo los datos de muestra del dispositivo del usuario.
  - La disponibilidad se calcula al crear/actualizar cita (servidor ausente) y se consulta en la UI al cargar la agenda.
- **Consecuencias:**
  - No hay sincronización multi-dispositivo ni cuentas: cada navegador tiene su propia agenda y hay que migrar datos manualmente.
  - La cuota del navegador limita el tamaño de la biblioteca de citas; la retención del almacenamiento la decide el navegador.
  - La demo aislada garantiza que probar el flujo no modifique la agenda real.
  - Si en el futuro se añade backend, `src/lib/scheduling.ts` es el candidato natural para reutilizar como validación compartida.
