# Casos de uso de Squedify

## UC-1 — Preparar la agenda de un negocio (onboarding)

1. El usuario abre la app por primera vez.
2. Crea el perfil del negocio (nombre, días abiertos, horario, duración de turnos).
3. Registra servicios (duración y precio) y clientes con sus datos de contacto.
4. El negocio queda listo para agendar.

## UC-2 — Agendar una cita con verificación de disponibilidad

1. El usuario toca el botón flotante de nueva cita (desde cualquier pantalla).
2. Selecciona cliente, servicio y fecha/hora.
3. El sistema valida contra `src/lib/scheduling.ts`: que el día esté abierto, que la cita caiga dentro del horario, que termine antes del cierre y que no se solape con citas existentes.
4. La cita se guarda en la tabla `appointments` de IndexedDB con su `revision`.

## UC-3 — Reprogramar o cancelar una cita

1. Desde la agenda, el usuario toca una cita existente.
2. **Reprogramar:** cambia fecha/hora; se vuelve a validar disponibilidad y se compara la `revision` con la guardada. Si otra pestaña ya la modificó, la app muestra "La cita cambió en otra pestaña" y recarga.
3. **Cancelar:** la cita pasa a estado `cancelled`; el hueco queda disponible en la agenda sin perder el historial.

## UC-4 — Cerrar y revisar el día

1. En el dashboard de la fecha se ven métricas del día (minutos ocupados, citas atendidas, huecos detectados).
2. El usuario revisa las citas y notas de cada cita.
3. Al cerrar la app o recargar, la agenda se recarga desde IndexedDB sin conexión.

## UC-5 — Trabajar sin conexión

1. El usuario ya cargó la app al menos una vez (el service worker tiene el shell).
2. Sin internet, la app abre, muestra la agenda y permite crear, reprogramar y cancelar citas.
3. Los datos siguen en el dispositivo; no se envía nada a un servidor.

## UC-6 — Probar sin tocar datos reales

1. El usuario abre `?demo=1` (enlace del portafolio o demo pública).
2. Se carga `SquedifyDemo`, una base aislada con datos de muestra.
3. Todos los flujos son funcionales, pero la agenda real del usuario queda intacta.

## Límites

- No hay cuentas ni sincronización: la agenda no viaja entre dispositivos.
- No hay cobros en línea ni recordatorios por SMS/correo; el negocio revisa su agenda en la app.
- La demo usa datos de muestra aislados, no refleja producción ni contiene datos personales reales.
