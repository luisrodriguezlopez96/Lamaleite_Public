# Instalación

Instala por partes. Las tarjetas funcionan sin los paquetes si ya tienes las entidades.

## Versión de Home Assistant

- `default_entity_id` (`energy.yaml`, `weather.yaml`) requiere **2025.9** o posterior.
- El disparador `event.received` (`notifications.yaml`) requiere **2026.8** o posterior. En versiones anteriores, borra ese disparador del aviso de copias de seguridad.

Son mínimos deducidos del código de Home Assistant; los paquetes no se han probado en una instalación real.

## Dependencias

| Pieza | Necesita |
|---|---|
| Tarjetas | Ninguna librería externa ni HACS |
| `packages/energy.yaml` | Sensores de potencia (kW) y contadores totales de energía |
| `packages/ev_charging.yaml` | `energy.yaml`, `notifications.yaml` (usa `script.ha_energy_notify`) y la integración Wallbox |
| `packages/weather.yaml` | Una entidad `weather.*` y, para medidas locales, sensores de estación |
| `packages/system.yaml` | `energy.yaml`, integración SQL y Recorder con SQLite |
| `packages/notifications.yaml` | `weather.yaml`, `ev_charging.yaml` y la app móvil para `notify` |
| Panel Sistema | Integraciones System Monitor y Backup (opcionales) |

`ev_charging`, `notifications` y `weather` se referencian entre sí. Instálalos juntos o elimina las automatizaciones que no apliquen.

## Pasos

1. Haz una copia de seguridad de Home Assistant.
2. Copia `www/cards/*.js` y `www/images/home-demo.svg` a `/config/www/ha-energy/`, y `themes/ha-energy.yaml` a `/config/themes/`.
3. Añade cada tarjeta que uses en **Ajustes → Paneles → Recursos** como *Módulo JavaScript*: `/local/ha-energy/ha-energy-overview-card.js`, etc.
4. Copia los paquetes que quieras a `/config/packages/` y activa los paquetes:

   ```yaml
   homeassistant:
     packages: !include_dir_named packages
   frontend:
     themes: !include_dir_merge_named themes
   ```

5. Sustituye las entidades ilustrativas por las tuyas ([cómo](adapting.md)).
6. **Herramientas para desarrolladores → YAML → Comprobar configuración** y reinicia.
7. Crea los paneles copiando el contenido de `dashboards/*.yaml` en un panel nuevo (editor de configuración sin procesar) o regístralos en modo YAML. Usa estas URL, porque los enlaces entre paneles y los avisos dependen de ellas:

   | Archivo | URL del panel |
   |---|---|
   | `energy.yaml` | `ha-energy-solar` |
   | `ev-charging.yaml` | `ha-energy-ev` |
   | `weather.yaml` | `ha-energy-weather` |
   | `system.yaml` | `ha-energy-system` |
   | `overview.yaml`, `mobile.yaml` | la que quieras |

8. Elige el tema «HA Energy» en tu perfil de usuario (opcional).
9. **Da valor a los ayudantes antes de usar el cargador.** No traen valor inicial y Home Assistant los crea en su mínimo:
   - `input_number.cargador_corriente_maxima`: lo que admita tu línea.
   - `input_number.cargador_compra_maxima_red`: nace en 1 kW, menos de lo que piden 6 A (1,38 kW en monofásica, 4,14 kW en trifásica), y así «Carga rápida» puede no arrancar.
   - `input_number.cargador_precio_red`: con 0 los costes y ahorros salen a 0.
   - `input_number.ev_capacidad_bateria`: capacidad útil en kWh.
   - Revisa también reserva, histéresis, estabilización y los dos umbrales de «Solar + red».
   - `input_select.cargador_fases`. Lee antes [Seguridad](security.md).

Si sirves un `.js` nuevo, cambia el recurso a `...card.js?v=2` para evitar la caché del navegador.
