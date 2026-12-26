# Home Assistant Energy Dashboard

<p align="center">
  <strong>Una colección de paneles y tarjetas para entender mejor tu energía.</strong><br>
  Fotovoltaica · Red eléctrica · Recarga del vehículo · Meteorología · Sistema
</p>

<p align="center">
  <a href="https://luisrodriguezlopez96.github.io/Lamaleite_Public/examples/demo/demo.html?board=overview"><strong>▶ Abrir demo interactiva</strong></a>
  &nbsp;·&nbsp;
  <a href="https://luisrodriguezlopez96.github.io/Lamaleite_Public/site/">Web del proyecto</a>
  &nbsp;·&nbsp;
  <a href="docs/installation.md">Instalación</a>
</p>

<p align="center">
  <img alt="Licencia MIT" src="https://img.shields.io/github/license/luisrodriguezlopez96/Lamaleite_Public?style=flat-square">
  <img alt="Último commit" src="https://img.shields.io/github/last-commit/luisrodriguezlopez96/Lamaleite_Public?style=flat-square">
  <img alt="Home Assistant" src="https://img.shields.io/badge/Home%20Assistant-Lovelace-18BCF2?style=flat-square&logo=homeassistant&logoColor=white">
  <img alt="JavaScript y YAML" src="https://img.shields.io/badge/JavaScript%20%2B%20YAML-dashboards-F7DF1E?style=flat-square&logo=javascript&logoColor=222">
</p>

<p align="center">
  <img src="docs/images/demo-energy.png" alt="Vista de demostración del panel de energía con datos ficticios" width="900">
</p>

**Home Assistant Energy Dashboard** reúne tarjetas personalizadas, paneles Lovelace y paquetes YAML de ejemplo para visualizar la producción fotovoltaica, el consumo, los intercambios con la red, la recarga de un vehículo eléctrico y la meteorología.

La idea es ofrecer una base reutilizable y adaptable a distintas instalaciones, sin depender de una configuración doméstica concreta.

> [!IMPORTANT]
> **Estado del proyecto: versión generalizada en desarrollo.** El código procede de una instalación particular y se ha adaptado para publicarlo de forma genérica. Todavía no se ha validado el conjunto en una instalación real de Home Assistant. Las pruebas disponibles son externas a HA y la demo del navegador utiliza datos ficticios.

---

## ✨ Qué encontrarás

| Área | Qué aporta |
|---|---|
| ☀️ **Energía** | Flujos entre fotovoltaica, vivienda, vehículo y red; potencia instantánea, energía diaria e históricos. |
| 🚗 **Recarga VE** | Interfaz para consultar y gestionar modos de carga, potencia, sesiones y reparto solar/red. La lógica está desarrollada para la integración Wallbox de Home Assistant. |
| 🌦️ **Meteorología** | Vistas de condiciones actuales, datos de estación e históricos, según las entidades disponibles. |
| 📱 **Vista móvil** | Una vista compacta para consultar información clave desde el teléfono. |
| 🖥️ **Sistema** | Ejemplos de monitorización de base de datos, equipo y copias de seguridad. |

### Una muestra de las interfaces

<p align="center">
  <img src="docs/images/demo-energy.png" alt="Panel de energía" width="49%">
  <img src="docs/images/demo-ev-charging.png" alt="Panel de recarga del vehículo eléctrico" width="49%">
</p>
<p align="center">
  <img src="docs/images/demo-mobile.png" alt="Vista móvil" width="300">
</p>

*Todas las imágenes anteriores muestran una demostración con valores inventados. No son capturas de una instalación real.*

---

## 🚀 Prueba la demo

Puedes explorar los paneles desde el navegador, sin instalar Home Assistant:

| Vista | Abrir |
|---|---|
| Vista general | [Abrir demo](https://luisrodriguezlopez96.github.io/Lamaleite_Public/examples/demo/demo.html?board=overview) |
| Energía | [Abrir demo](https://luisrodriguezlopez96.github.io/Lamaleite_Public/examples/demo/demo.html?board=energy) |
| Recarga | [Abrir demo](https://luisrodriguezlopez96.github.io/Lamaleite_Public/examples/demo/demo.html?board=ev-charging) |
| Meteorología | [Abrir demo](https://luisrodriguezlopez96.github.io/Lamaleite_Public/examples/demo/demo.html?board=weather) |
| Móvil | [Abrir demo](https://luisrodriguezlopez96.github.io/Lamaleite_Public/examples/demo/demo.html?board=mobile) |

La demo se ejecuta con un conjunto de estados simulado en el navegador:

- No necesita una instancia de Home Assistant.
- No consulta dispositivos ni servicios externos de tu instalación.
- Los valores son ficticios y las acciones no controlan un cargador real.

---

## 🧩 Qué incluye el repositorio

### Tarjetas personalizadas

Los recursos JavaScript están en `www/cards/`:

| Recurso | Uso |
|---|---|
| `ha-energy-overview-card.js` | Vista general y flujos energéticos. |
| `ha-energy-solar-card.js` | Producción, consumo, red e información fotovoltaica. |
| `ha-energy-ev-charger-card.js` | Interfaz de gestión de la recarga. |
| `ha-energy-weather-card.js` | Información meteorológica y vistas relacionadas. |
| `ha-energy-simple-card.js` | Vista compacta para información de energía y recarga. |

Las tarjetas se cargan como **recursos JavaScript de Lovelace**. No necesitan HACS ni una librería JavaScript adicional.

### Paneles Lovelace

En `dashboards/` encontrarás ejemplos YAML para:

- `overview.yaml` — vista general.
- `energy.yaml` — energía.
- `ev-charging.yaml` — recarga del vehículo.
- `weather.yaml` — meteorología.
- `mobile.yaml` — vista móvil.
- `system.yaml` — sistema.

### Paquetes Home Assistant

La carpeta `packages/` contiene ejemplos para:

- `energy.yaml` — sensores y cálculos de energía.
- `ev_charging.yaml` — lógica y automatizaciones de recarga.
- `weather.yaml` — sensores y estadísticas meteorológicas.
- `notifications.yaml` — notificaciones.
- `system.yaml` — monitorización y estadísticas del sistema.

Los paquetes tienen dependencias entre sí y con integraciones externas. **No es necesario instalarlos todos:** revisa primero la tabla de dependencias de la [guía de instalación](docs/installation.md).

---

## 📦 Instalación

La instalación se hace por componentes. Puedes utilizar las tarjetas con tus propias entidades sin adoptar todos los paquetes.

1. Haz una copia de seguridad de Home Assistant.
2. Copia los recursos de `www/cards/` y, cuando corresponda, `www/images/` a la carpeta `/config/www/ha-energy/`.
3. Registra las tarjetas que vayas a utilizar en **Ajustes → Paneles → Recursos**, como módulos JavaScript.
4. Adapta los identificadores de entidad de los ejemplos a los de tu instalación.
5. Comprueba la configuración YAML y reinicia Home Assistant cuando proceda.

Guías detalladas:

- [Instalación paso a paso](docs/installation.md)
- [Entidades necesarias](docs/entities/README.md)
- [Adaptación a tus equipos](docs/adapting.md)
- [Configuración de tarjetas](docs/configuration.md)

### Antes de activar la recarga automática

La lógica de recarga puede enviar órdenes a un equipo físico. Mantén desactivado el control automático mientras compruebas sensores, fases, límites de corriente y comportamiento. Lee la [guía de seguridad](docs/security.md) antes de habilitarlo.

**Compatibilidad:** la lógica de recarga se ha desarrollado para la integración **Wallbox** de Home Assistant. No se garantiza que funcione con otros fabricantes sin adaptar y probar las entidades y condiciones correspondientes.

> [!WARNING]
> El ejemplo `dashboards/ev-charging.yaml` contiene referencias a recursos adicionales de gráficas y ajustes que todavía no están incluidos en `www/cards/`. No lo importes tal cual: consulta la configuración y adapta esas referencias antes de usar ese panel.

---

## 🛠️ Desarrollo y pruebas

Las pruebas incluidas utilizan datos ficticios y no se conectan a una instalación de Home Assistant. Sirven para revisar referencias, plantillas y parte de la lógica; **no certifican la compatibilidad con tu instalación**.

Instala las dependencias de las pruebas Python:

```bash
pip install pyyaml jinja2
```

Ejecuta los chequeos:

```bash
python3 tests/check_references.py
python3 -m unittest discover -s tests/weather
python3 -m unittest discover -s tests/ev_charging
```

La prueba de humo de tarjetas está en `tests/cards/smoke.mjs`. Requiere `playwright-core`, Chromium/Chrome y un servidor local; consulta [tests/README.md](tests/README.md).

Para servir la demo localmente desde la raíz del repositorio:

```bash
python3 -m http.server 8000
```

Después abre:

```text
http://localhost:8000/examples/demo/demo.html?board=overview
```

---

## 🗂️ Estructura

```text
.
├── dashboards/       # Ejemplos de paneles Lovelace
├── docs/             # Instalación, entidades, adaptación y seguridad
├── examples/         # Entidades externas, secretos de ejemplo y demo
├── packages/         # Paquetes YAML
├── tests/            # Pruebas y simuladores
├── themes/           # Tema para Home Assistant
└── www/
    ├── cards/        # Tarjetas JavaScript
    └── images/       # Recursos gráficos
```

---

## 🔐 Privacidad y seguridad

- Los identificadores de entidad incluidos son ejemplos: cámbialos por los tuyos.
- No publiques `secrets.yaml`, bases de datos, registros, copias de seguridad ni información de ubicación o dispositivos.
- Los recursos colocados en `/config/www/` se sirven mediante `/local/` y no deben considerarse privados.
- Revisa las automatizaciones que puedan actuar sobre equipos físicos antes de habilitarlas.

Más información en [docs/security.md](docs/security.md).

---

## 🤝 Contribuir

Las mejoras, correcciones y adaptaciones genéricas son bienvenidas. Para mantener el proyecto útil para la comunidad:

1. Describe tu instalación y las versiones relevantes de Home Assistant.
2. Incluye pasos para reproducir el problema.
3. No adjuntes credenciales, direcciones, matrículas, números de serie ni capturas con datos personales.
4. Cuando propongas cambios en la lógica de recarga, añade pruebas y explica cómo se han validado.

---

## 📄 Licencia

Este proyecto se distribuye bajo licencia [MIT](LICENSE).

<p align="center">
  <sub>Hecho para la comunidad de Home Assistant · Interfaz y documentación en español</sub>
</p>
