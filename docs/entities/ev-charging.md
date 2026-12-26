# Entidades: Recarga del vehículo eléctrico

Tarjetas: `custom:ha-energy-ev-charger-ajustes-card`, `custom:ha-energy-ev-charger-card`, `custom:ha-energy-ev-charger-graficas-card` · archivo `www/cards/ha-energy-ev-charger-card.js`.

Los identificadores son **ilustrativos**. «Obligatoria: sí» significa que la tarjeta no arranca sin esa clave. Las demás son opcionales: quita la línea si no tienes la entidad; el bloque correspondiente se oculta o muestra «—».

| Clave en `entities` | Entidad de ejemplo | Obligatoria | Origen |
|---|---|---|---|
| `modo` | `input_select.cargador_modo` | sí | paquete |
| `ordenes` | `input_boolean.cargador_ordenes` | no | paquete |
| `corriente_manual` | `input_number.cargador_corriente_manual` | no | paquete |
| `precio` | `input_number.cargador_precio_red` | no | paquete |
| `estado_wallbox` | `sensor.ev_charger_status` | no | tu instalación |
| `potencia` | `sensor.ev_charger_power` | no | tu instalación |
| `coche_efectiva` | `sensor.cargador_potencia_wallbox_efectiva` | no | paquete |
| `consigna` | `number.ev_charger_max_current` | no | tu instalación |
| `energia_anadida` | `sensor.ev_charger_session_energy` | no | tu instalación |
| `energia_red_wallbox` | `sensor.ev_charger_session_grid_energy` | no | tu instalación |
| `coste_wallbox` | `sensor.ev_charger_session_cost` | no | tu instalación |
| `conectado` | `binary_sensor.cargador_coche_conectado` | no | paquete |
| `coche` | `sensor.cargador_coche` | no | paquete |
| `estado` | `sensor.cargador_estado` | no | paquete |
| `diagnostico` | `sensor.cargador_diagnostico` | no | paquete |
| `decision` | `sensor.cargador_decision` | no | paquete |
| `proxima` | `sensor.cargador_proxima_accion` | no | paquete |
| `objetivo` | `sensor.cargador_corriente_objetivo` | no | paquete |
| `ultima_orden` | `sensor.cargador_ultima_orden` | no | paquete |
| `fv` | `sensor.solar_power` | no | tu instalación |
| `red_compra` | `sensor.red_importando` | no | paquete |
| `red_venta` | `sensor.red_exportando` | no | paquete |
| `excedente_medio` | `sensor.cargador_excedente_medio` | no | paquete |
| `estabilizacion` | `input_number.cargador_estabilizacion` | no | paquete |
| `excedente_suficiente` | `binary_sensor.cargador_excedente_suficiente` | no | paquete |
| `excedente_mixto` | `binary_sensor.cargador_excedente_mixto` | no | paquete |
| `coche_solar` | `sensor.cargador_coche_solar` | no | paquete |
| `coche_red` | `sensor.cargador_coche_red` | no | paquete |
| `sesion_solar` | `sensor.cargador_sesion_solar` | no | paquete |
| `sesion_red` | `sensor.cargador_sesion_red` | no | paquete |
| `sesion_coste` | `sensor.cargador_sesion_coste` | no | paquete |
| `sesion_ahorro` | `sensor.cargador_sesion_ahorro_solar` | no | paquete |
| `sesion_inicio` | `sensor.cargador_sesion_inicio` | no | paquete |
| `solar_hoy` | `sensor.cargador_solar_hoy` | no | paquete |
| `red_hoy` | `sensor.cargador_red_hoy` | no | paquete |
| `solar_mes` | `sensor.cargador_solar_mes` | no | paquete |
| `red_mes` | `sensor.cargador_red_mes` | no | paquete |
| `historial` | `sensor.cargador_historial_de_cargas` | no | paquete |
| `ev_bateria` | `sensor.ev_battery_level` | no | tu instalación |
| `ev_autonomia` | `sensor.ev_range` | no | tu instalación |
| `ev_estado_carga` | `sensor.ev_charging_status` | no | tu instalación |
| `red_compra_1min` | `sensor.red_importando_1_min` | no | paquete |
| `red_venta_1min` | `sensor.red_exportando_1_min` | no | paquete |
| `excedente_1min` | `sensor.cargador_excedente_medio_1_min` | no | paquete |
| `cerradura` | `lock.ev_charger` | no | tu instalación |
| `sc_carga_rapida` | `script.cargador_carga_rapida` | no | paquete |
| `sc_preparar_solar` | `script.cargador_preparar_solar` | no | paquete |
| `sc_aplicar_manual` | `script.cargador_aplicar_manual` | no | paquete |
| `sc_pausar` | `script.cargador_pausar` | no | paquete |
| `sc_reanudar` | `script.cargador_reanudar` | no | paquete |
| `fases` | `input_select.cargador_fases` | no | paquete |
| `corriente_maxima` | `input_number.cargador_corriente_maxima` | no | paquete |
| `compra_maxima` | `input_number.cargador_compra_maxima_red` | no | paquete |
| `red_excedida` | `binary_sensor.cargador_red_excedida` | no | paquete |
| `potencia_maxima_wallbox` | `sensor.ev_charger_max_available` | no | tu instalación |
| `reserva` | `input_number.cargador_reserva` | no | paquete |
| `histeresis` | `input_number.cargador_histeresis` | no | paquete |
| `umbral_mixto` | `input_number.cargador_umbral_mixto` | no | paquete |
| `umbral_mixto_parada` | `input_number.cargador_umbral_mixto_parada` | no | paquete |
| `aut_regulador` | `automation.cargador_regular_la_corriente_con_el_excedente` | no | paquete |
| `aut_modo` | `automation.cargador_aplicar_el_modo_elegido` | no | paquete |
| `aut_gestor` | `automation.cargador_arrancar_parar_y_bloquear` | no | paquete |
| `aut_fuentes` | `automation.cargador_aviso_de_fuente_sin_datos` | no | paquete |
| `aut_avisos` | `automation.cargador_avisos_al_movil` | no | paquete |
| `silenciar` | `input_boolean.cargador_avisos_silenciar` | no | paquete |
| `energia_solar_total` | `sensor.cargador_energia_solar_al_coche` | no | paquete |
| `energia_red_total` | `sensor.cargador_energia_de_red_al_coche` | no | paquete |
| `eco_smart` | `select.ev_charger_solar_mode` | no | tu instalación |
| `wb_potencia` | `sensor.ev_charger_power` | no | tu instalación |
| `sig_red` | `sensor.grid_power` | no | tu instalación |
| `sig_fv` | `sensor.solar_power` | no | tu instalación |

Opciones usadas en el ejemplo: `dias_historial`, `grid_options`, `scripts`. Ver [configuración](../configuration.md).
