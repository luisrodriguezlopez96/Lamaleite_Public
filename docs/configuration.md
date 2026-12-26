# Configuración de las tarjetas

Todas reciben un mapa `entities` (clave → `entity_id`). Las claves están en las tablas de [entidades](entities/README.md). La configuración mínima es `type` más `entities`.

| Tarjeta | Opciones principales |
|---|---|
| `custom:ha-energy-overview-card` | `imagen_dia`, `imagen_noche`, `imagen_movil`, `posiciones` (`solar`, `casa`, `red`, `wallbox`, `coche` como `[x %, y %]`), `precio_compra_kwh`, `iva_pct`, `navegacion` |
| `custom:ha-energy-solar-card` | `vista`, `kwp` (potencia instalada), `periodos_estimados` |
| `custom:ha-energy-ev-charger-card`, `-graficas-card`, `-ajustes-card` | rutas de navegación y `entities` |
| `custom:ha-energy-weather-card` | `vista` (`ahora`, `historico`, `agronomia`, `webcam`), `altitud`, `ubicacion`, `imagen` (webcam) |
| `custom:ha-energy-simple-card` | `entities` |

Los paneles de ejemplo de `dashboards/` son el mejor punto de partida: ya usan cada tarjeta con sus vistas.

**Privacidad:** todo lo que pongas en `/config/www` se sirve sin autenticación en `/local/`. No guardes ahí fotos ni datos que no quieras exponer.
