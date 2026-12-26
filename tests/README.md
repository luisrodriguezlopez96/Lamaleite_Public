# Pruebas

Usan datos ficticios y no se conectan a Home Assistant. Que pasen no demuestra que funcione en tu instalación.

- `check_references.py`: toda entidad referenciada la crea un paquete o está en `examples/external-entities.yaml`.
- `weather/`: plantillas de lluvia, rango diario e identificación del coche.
- `ev_charging/`: simulador del gestor de carga.
- `cards/smoke.mjs`: abre la demo en Chromium y falla si una tarjeta lanza errores. Requiere `npm i playwright-core`, un Chrome (`CHROME=/ruta`) y `python3 -m http.server 8000` en la raíz.
