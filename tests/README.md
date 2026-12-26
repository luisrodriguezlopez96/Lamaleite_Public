# Pruebas

Usan datos ficticios y no se conectan a Home Assistant. Que pasen no demuestra que funcione en tu instalación.

- `check_references.py`: toda entidad referenciada la crea un paquete o está en `examples/external-entities.yaml`.
- `weather/`: plantillas de lluvia, rango diario e identificación del coche.
- `ev_charging/`: simulador del gestor de carga.
- `demo/`: coherencia del modelo de la demo (balance, integrales, escenarios). Requiere `playwright` y Microsoft Edge (`CANAL=chrome` para Chrome).
- `cards/smoke.mjs`: abre la demo en Chromium y falla si una tarjeta lanza errores. Requiere `npm i playwright-core`, un Chrome (`CHROME=/ruta`) y `python3 -m http.server 8000` en la raíz.

## Ejecutarlas

Desde la raíz del repositorio. La suite de recarga tarda varios minutos.

```bash
pip install pyyaml jinja2
python3 tests/check_references.py
python3 -m unittest discover -s tests/weather
python3 -m unittest discover -s tests/ev_charging
python3 -m unittest discover -s tests/demo
```

## Demo en local

```bash
python3 -m http.server 8000
```

Abre <http://localhost:8000/examples/demo/demo.html?board=overview>.
