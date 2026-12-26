# Entidades: Energía

Tarjetas: `custom:ha-energy-solar-card` · archivo `www/cards/ha-energy-solar-card.js`.

Los identificadores son **ilustrativos**. «Obligatoria: sí» significa que la tarjeta no arranca sin esa clave. Las demás son opcionales: quita la línea si no tienes la entidad; el bloque correspondiente se oculta o muestra «—».

| Clave en `entities` | Entidad de ejemplo | Obligatoria | Origen |
|---|---|---|---|
| `fv` | `sensor.solar_power` | sí | tu instalación |
| `cargas` | `sensor.home_consumption` | no | tu instalación |
| `red_compra` | `sensor.red_importando` | no | paquete |
| `red_venta` | `sensor.red_exportando` | no | paquete |
| `red_signo` | `sensor.grid_power` | no | tu instalación |
| `excedente` | `sensor.solar_excedente` | no | paquete |
| `ac` | `sensor.inverter_active_power` | no | tu instalación |
| `fv_dc` | `sensor.solar_string_power` | no | tu instalación |
| `temp` | `sensor.inverter_temperature` | no | tu instalación |
| `coche` | `sensor.ev_charger_power` | no | tu instalación |
| `coche_efectiva` | `sensor.cargador_potencia_wallbox_efectiva` | no | paquete |
| `coche_solar` | `sensor.cargador_coche_solar` | no | paquete |
| `coche_red` | `sensor.cargador_coche_red` | no | paquete |
| `gestor` | `sensor.cargador_estado` | no | paquete |
| `coche_solar_hoy` | `sensor.cargador_solar_hoy` | no | paquete |
| `coche_red_hoy` | `sensor.cargador_red_hoy` | no | paquete |
| `coche_solar_total` | `sensor.cargador_energia_solar_al_coche` | no | paquete |
| `coche_red_total` | `sensor.cargador_energia_de_red_al_coche` | no | paquete |
| `coche_wallbox_total` | `sensor.ev_charger_session_energy` | no | tu instalación |
| `fv_hoy` | `sensor.energia_fv_hoy` | no | paquete |
| `imp_hoy` | `sensor.energia_red_importada_hoy` | no | paquete |
| `exp_hoy` | `sensor.energia_red_exportada_hoy` | no | paquete |
| `autosuficiencia` | `sensor.solar_autosuficiencia_hoy` | no | paquete |
| `autoconsumo` | `sensor.solar_autoconsumo_hoy` | no | paquete |
| `monedero` | `input_number.energy_credit_balance` | no | paquete |
| `precio` | `input_number.cargador_precio_red` | no | paquete |
| `radiacion` | `sensor.weather_station_solar_radiation` | no | paquete |
| `estado` | `sensor.inverter_status` | no | tu instalación |
| `conexion` | `sensor.inverter_grid_connection` | no | tu instalación |
| `comunicacion` | `binary_sensor.inverter_online` | no | paquete |
| `ems` | `sensor.inverter_mode` | no | tu instalación |
| `fv_diaria` | `sensor.solar_energy_today` | no | tu instalación |
| `cargas_diaria` | `sensor.home_energy_today` | no | tu instalación |
| `imp_diaria` | `sensor.grid_import_energy_day` | no | tu instalación |
| `exp_diaria` | `sensor.grid_export_energy_day` | no | tu instalación |
| `fv_total` | `sensor.solar_energy_total` | no | tu instalación |
| `imp_total` | `sensor.grid_import_energy_total` | no | tu instalación |
| `exp_total` | `sensor.grid_export_energy_total` | no | tu instalación |
| `cargas_total` | `sensor.home_energy_total` | no | tu instalación |
| `fv_1min` | `sensor.solar_power_1_min` | no | paquete |
| `compra_1min` | `sensor.red_importando_1_min` | no | paquete |
| `venta_1min` | `sensor.red_exportando_1_min` | no | paquete |
| `cargas_1min` | `sensor.home_consumption_1_min` | no | paquete |
| `ac_1min` | `sensor.inverter_active_power_1_min` | no | paquete |
| `temp_1min` | `sensor.inversor_temperatura_1_min` | no | paquete |

Opciones usadas en el ejemplo: `cabecera`, `cargador_path`, `grid_options`, `vista`. Ver [configuración](../configuration.md).
