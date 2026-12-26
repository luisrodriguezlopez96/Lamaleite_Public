# Entidades: Vista general

Tarjetas: `custom:ha-energy-overview-card` · archivo `www/cards/ha-energy-overview-card.js`.

Los identificadores son **ilustrativos**. «Obligatoria: sí» significa que la tarjeta no arranca sin esa clave. Las demás son opcionales: quita la línea si no tienes la entidad; el bloque correspondiente se oculta o muestra «—».

| Clave en `entities` | Entidad de ejemplo | Obligatoria | Origen |
|---|---|---|---|
| `solar` | `sensor.solar_power` | no | tu instalación |
| `excedente` | `sensor.solar_excedente` | no | paquete |
| `consumo` | `sensor.home_consumption` | no | tu instalación |
| `red_importando` | `sensor.red_importando` | no | paquete |
| `red_exportando` | `sensor.red_exportando` | no | paquete |
| `solar_hoy` | `sensor.solar_energy_today` | no | tu instalación |
| `consumo_hoy` | `sensor.home_energy_today` | no | tu instalación |
| `autosuficiencia` | `sensor.solar_autosuficiencia_hoy` | no | paquete |
| `autoconsumo` | `sensor.solar_autoconsumo_hoy` | no | paquete |
| `red_importada_hoy` | `sensor.energia_red_importada_hoy` | no | paquete |
| `red_exportada_hoy` | `sensor.energia_red_exportada_hoy` | no | paquete |
| `wallbox_potencia` | `sensor.ev_charger_power` | no | tu instalación |
| `wallbox_estado` | `sensor.ev_charger_status` | no | tu instalación |
| `wallbox_efectiva` | `sensor.cargador_potencia_wallbox_efectiva` | no | paquete |
| `coche_soc` | `sensor.ev_battery_level` | no | tu instalación |
| `coche_autonomia` | `sensor.ev_range` | no | tu instalación |
| `coche_carga_activa` | `binary_sensor.ev_charging_active` | no | tu instalación |
| `coche_potencia_carga` | `sensor.ev_charging_power` | no | tu instalación |
| `coche_fin_carga` | `sensor.ev_end_of_charge` | no | tu instalación |
| `coche_cierre` | `lock.ev_lock` | no | tu instalación |
| `coche_ventanas` | `binary_sensor.ev_windows_closed` | no | tu instalación |
| `coche_ubicacion` | `device_tracker.ev_device_tracker` | no | tu instalación |
| `coche_en_marcha` | `binary_sensor.ev_en_marcha` | no | tu instalación |
| `coche_info` | `sensor.ev_car` | no | tu instalación |
| `cargador_estado` | `sensor.cargador_estado` | no | paquete |
| `cargador_modo` | `input_select.cargador_modo` | no | paquete |
| `cargador_diagnostico` | `sensor.cargador_diagnostico` | no | paquete |
| `cargador_fases` | `input_select.cargador_fases` | no | paquete |
| `cargador_coche` | `sensor.cargador_coche` | no | paquete |
| `cargador_proxima_accion` | `sensor.cargador_proxima_accion` | no | paquete |
| `sesion_solar` | `sensor.cargador_sesion_solar` | no | paquete |
| `sesion_red` | `sensor.cargador_sesion_red` | no | paquete |
| `sesion_coste` | `sensor.cargador_sesion_coste` | no | paquete |
| `coche_solar_hoy` | `sensor.cargador_solar_hoy` | no | paquete |
| `tiempo` | `weather.home` | no | tu instalación |
| `lluvia_hoy` | `sensor.lluvia_hoy` | no | paquete |
| `station_temperatura` | `sensor.weather_station_temperature` | no | paquete |
| `station_viento` | `sensor.weather_station_wind_speed` | no | paquete |
| `station_humedad` | `sensor.weather_station_humidity` | no | paquete |
| `station_radiacion` | `sensor.weather_station_solar_radiation` | no | paquete |
| `aviso_oficial` | `binary_sensor.weather_alerts` | no | tu instalación |
| `minima_prevista` | `sensor.minima_prevista_24_h` | no | paquete |
| `riesgo_helada` | `sensor.riesgo_de_helada` | no | paquete |
| `planta_estado` | `sensor.inverter_status` | no | tu instalación |
| `red_conexion` | `sensor.inverter_grid_connection` | no | tu instalación |
| `internet` | `binary_sensor.router_estado_wan` | no | tu instalación |
| `monedero` | `input_number.energy_credit_balance` | no | paquete |

Opciones usadas en el ejemplo: `imagen_dia`, `imagen_movil`, `imagen_noche`, `iva_pct`, `navegacion`, `posiciones`, `precio_compra_kwh`. Ver [configuración](../configuration.md).
