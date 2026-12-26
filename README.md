# home-assistant-energy-dashboard

> Reusable Home Assistant dashboards, custom cards and automation examples for energy management, EV charging and home monitoring. Card UI and documentation are in Spanish.

Paneles, tarjetas personalizadas y paquetes YAML de ejemplo para Home Assistant: fotovoltaica y red, carga del vehículo eléctrico con excedente solar, meteorología y salud del sistema.

![Demostración con datos ficticios: panel de energía](docs/images/demo-energy.png)

*Demostración generada con `examples/demo/` y datos inventados. No es una instalación real.*

## Estado y límites (léelo primero)

- El proyecto procede de una instalación particular y se ha generalizado. **La versión generalizada no se ha ejecutado todavía en un Home Assistant real.** Está comprobada con pruebas fuera de HA y con una demo en navegador.
- La lógica de carga se desarrolló sobre la integración **Wallbox** de Home Assistant (nombres de estado en inglés como `Charging` o `Paused`, entidades `number`, `switch`, `lock` y `select`). No se afirma compatibilidad con ningún otro cargador.
- La interfaz y los identificadores de ayudantes (`cargador_*`, `lluvia_*`) están en español. No hay traducciones.
- No incluye tarjeta específica de vehículo ni registro de viajes: dependían del formato de datos de un fabricante. Ver [procedencia](docs/provenance.md).
- **Sin licencia todavía.** Hasta que el propietario publique una, se aplican todos los derechos reservados.

## Contenido

| Carpeta | Qué hay |
|---|---|
| `www/cards/` | 5 tarjetas en JavaScript sin dependencias: vista general, energía, recarga, meteorología y vista móvil |
| `www/images/` | Ilustración de ejemplo para la vista general |
| `dashboards/` | 6 paneles YAML de ejemplo |
| `packages/` | `energy`, `ev_charging`, `weather`, `system`, `notifications` |
| `themes/` | Tema claro y oscuro |
| `examples/` | Lista de entidades que debes aportar, secretos de ejemplo y demo |
| `docs/` | Instalación, entidades, configuración, adaptación, seguridad y problemas |
| `tests/` | Pruebas con datos ficticios |

## Empezar

1. [Instalación](docs/installation.md)
2. [Entidades que necesitas](docs/entities/README.md)
3. [Adaptar a tus equipos](docs/adapting.md)
4. [Seguridad](docs/security.md), obligatorio antes de activar la carga automática

Para verlo sin Home Assistant: `python3 -m http.server` en la raíz y abre `http://localhost:8000/examples/demo/demo.html`.

## Pruebas

```sh
pip install pyyaml jinja2
python3 tests/check_references.py
python3 -m unittest discover -s tests/weather
python3 -m unittest discover -s tests/ev_charging   # tarda varios minutos
```
