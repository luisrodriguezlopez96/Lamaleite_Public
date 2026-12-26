# Configuración de las tarjetas

Todas reciben un mapa `entities` (clave → `entity_id`). Las claves están en las tablas de [entidades](entities/README.md). La configuración mínima es `type` más `entities`.

| Tarjeta | Opciones principales |
|---|---|
| `custom:ha-energy-overview-card` | `imagen_dia`, `imagen_noche`, `imagen_movil`, `posiciones` (`solar`, `casa`, `red`, `wallbox`, `coche` como `[x %, y %]`), `precio_compra_kwh`, `iva_pct`, `navegacion` |
| `custom:ha-energy-solar-card` | `vista`, `kwp` (potencia instalada), `periodos_estimados` |
| `custom:ha-energy-ev-charger-card`, `-graficas-card`, `-ajustes-card` | `estados_carga` (solo la primera), `dias_historial` (gráficas) |
| `custom:ha-energy-weather-card` | `vista` (`ahora`, `solar`, `historico`, `webcam`), `altitud`, `ubicacion`, `imagen` (webcam) |
| `custom:ha-energy-simple-card` | `navegacion`, `scripts`, `estados_carga` |

`estados_carga` traduce los códigos de estado de carga de tu vehículo, si los da en números: `estados_carga: {0: Cargando, 1: Carga finalizada}`. Sin él se muestra el valor de la entidad.

El botón «Ajustes» de la tarjeta del cargador abre la vista con `path: ajustes` de ese mismo panel.

Los paneles de ejemplo de `dashboards/` son el mejor punto de partida: ya usan cada tarjeta con sus vistas.

**Privacidad:** todo lo que pongas en `/config/www` se sirve sin autenticación en `/local/`. No guardes ahí fotos ni datos que no quieras exponer.
