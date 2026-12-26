# Instalación

Instala por partes. Las tarjetas funcionan sin los paquetes si ya tienes las entidades.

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
2. Copia `www/cards/*.js` y `www/images/home-demo.svg` a `/config/www/ha-energy/`.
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
7. Crea los paneles copiando el contenido de `dashboards/*.yaml` en un panel nuevo (editor de configuración sin procesar) o regístralos en modo YAML.

Si sirves un `.js` nuevo, cambia el recurso a `...card.js?v=2` para evitar la caché del navegador.
