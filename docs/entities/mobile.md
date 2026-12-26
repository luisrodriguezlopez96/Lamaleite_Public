# Entidades: Vista sencilla

Tarjetas: `custom:ha-energy-simple-card` · archivo `www/cards/ha-energy-simple-card.js`.

Los identificadores son **ilustrativos**. «Obligatoria: sí» significa que la tarjeta no arranca sin esa clave. Las demás son opcionales: quita la línea si no tienes la entidad; el bloque correspondiente se oculta o muestra «—».

| Clave en `entities` | Entidad de ejemplo | Obligatoria | Origen |
|---|---|---|---|
| `modo` | `input_select.cargador_modo` | no | paquete |
| `ordenes` | `input_boolean.cargador_ordenes` | no | paquete |
| `estado_wallbox` | `sensor.ev_charger_status` | no | tu instalación |
| `potencia` | `sensor.ev_charger_power` | no | tu instalación |
| `conectado` | `binary_sensor.cargador_coche_conectado` | no | paquete |
| `diagnostico` | `sensor.cargador_diagnostico` | no | paquete |
| `proxima` | `sensor.cargador_proxima_accion` | no | paquete |
| `coche_solar` | `sensor.cargador_coche_solar` | no | paquete |
| `coche_red` | `sensor.cargador_coche_red` | no | paquete |
| `ev_bateria` | `sensor.ev_battery_level` | no | tu instalación |
| `ev_autonomia` | `sensor.ev_range` | no | tu instalación |
| `ev_info` | `sensor.ev_car` | no | tu instalación |
| `ev_conector` | `sensor.ev_charge_inlet_coupler` | no | tu instalación |
| `ev_carga_activa` | `binary_sensor.ev_charging_active` | no | tu instalación |
| `ev_estado_carga` | `sensor.ev_charging_status` | no | tu instalación |
| `fv` | `sensor.solar_power` | no | tu instalación |
| `consumo` | `sensor.home_consumption` | no | tu instalación |
| `red_compra` | `sensor.red_importando` | no | paquete |
| `red_venta` | `sensor.red_exportando` | no | paquete |
| `fv_hoy` | `sensor.solar_energy_today` | no | tu instalación |
| `consumo_hoy` | `sensor.home_energy_today` | no | tu instalación |
| `compra_hoy` | `sensor.energia_red_importada_hoy` | no | paquete |
| `venta_hoy` | `sensor.energia_red_exportada_hoy` | no | paquete |
| `coche_solar_hoy` | `sensor.cargador_solar_hoy` | no | paquete |
| `temperatura` | `sensor.weather_station_temperature` | no | paquete |
| `tiempo` | `weather.home` | no | tu instalación |
| `minima_24h` | `sensor.minima_prevista_24_h` | no | paquete |
| `aviso_oficial` | `binary_sensor.weather_alerts` | no | tu instalación |
| `internet` | `binary_sensor.router_estado_wan` | no | tu instalación |
| `red_conexion` | `sensor.inverter_grid_connection` | no | tu instalación |

Opciones usadas en el ejemplo: `navegacion`, `scripts`. Ver [configuración](../configuration.md).
