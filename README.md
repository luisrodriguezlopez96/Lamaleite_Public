# Lamaleite

**La casa carga el coche con el sol que le sobra.**

Tarjetas, paneles y automatizaciones de Home Assistant para placas solares, cargador de coche eléctrico y meteorología. En español, sin HACS ni librerías externas.

**[Abrir la demo](https://luisrodriguezlopez96.github.io/Lamaleite_Public/examples/demo/demo.html?board=overview)** · [Web del proyecto](https://luisrodriguezlopez96.github.io/Lamaleite_Public/site/) · [Instalación](docs/installation.md)

![Vista general: la casa con los datos de sol, consumo, red, cargador y coche encima](site/assets/casa.webp)

> [!IMPORTANT]
> La instalación original funciona en una casa real. Este repositorio contiene una **versión generalizada que todavía no se ha probado en un Home Assistant real**, y su gestor de carga envía órdenes a un equipo físico. Empieza en [modo de observación](#antes-de-activar-la-carga-automática).

## Qué lo hace distinto

- **Te dice por qué.** El gestor calcula el excedente, ajusta la intensidad del cargador y muestra el motivo de cada decisión.
- **Cuatro modos de carga.** Excedente solar, solar + red, carga rápida y manual.
- **Observa antes de actuar.** Puede pasar días mostrando lo que haría, sin regular el cargador.
- **Un dato que falta no es un cero.** Si una lectura falta o es antigua, la regulación solar se detiene.
- **Cada cifra, con su procedencia.** El panel solar distingue lo medido, lo calculado y lo estimado.
- **Para cualquiera en casa.** La vista móvil usa letra grande y explica cada modo antes de elegirlo.
- **Avisos directos al móvil.** Cuándo empieza o se para la carga y por qué, si sobra sol, si falla el inversor o si viene una helada. Requiere la app de Home Assistant y el paquete `notifications.yaml`; los avisos de carga están en `ev_charging.yaml`.
- **Accesible desde cualquier lugar.** En la instalación original, el móvil se conecta a Home Assistant por VPN con Tailscale, sin abrir puertos en el router. Tailscale se configura aparte y no forma parte de este repositorio.

![Panel del cargador: modos de carga, flujo de energía entre sol, red, casa y coche, y motivo de la decisión del gestor](site/assets/cargador.webp)

![Panel solar: flujo en directo, producción del día, compra y venta a la red, y autosuficiencia](site/assets/solar-ahora.webp)

<p align="center">
  <img src="site/assets/sencillo-cargador.webp" alt="Vista móvil del cargador: cargando con energía solar" width="300">
  &nbsp;&nbsp;
  <img src="site/assets/sencillo-energia.webp" alt="Vista móvil de la energía: producción, consumo y resumen del día" width="300">
</p>

<sub>Imágenes incluidas solo para mostrar la interfaz. La casa de la portada está creada con IA. En la versión pública, las marcas y los nombres de equipos son genéricos. La demo usa datos ficticios.</sub>

## Inicio rápido: una tarjeta

Para probar la vista general con tus sensores, sin instalar ningún paquete:

1. Copia [`www/cards/ha-energy-overview-card.js`](www/cards/ha-energy-overview-card.js) a `/config/www/ha-energy/`. Si acabas de crear la carpeta `www`, reinicia Home Assistant.
2. En **Ajustes → Paneles → Recursos**, añade `/local/ha-energy/ha-energy-overview-card.js` como *Módulo JavaScript*.
3. Añade una tarjeta **Manual** a un panel y cambia las entidades por las tuyas:

   ```yaml
   type: custom:ha-energy-overview-card
   entities:
     solar: sensor.solar_power
     consumo: sensor.home_consumption
     solar_hoy: sensor.solar_energy_today
     consumo_hoy: sensor.home_energy_today
   ```

Con estas cuatro entidades, la red aparece «Sin datos». Para completarla, añade `red_importando` y `red_exportando`; el paquete `energy.yaml` crea esos sensores. Consulta [todas las claves](docs/entities/overview.md).

Para instalar el resto, sigue la [guía de instalación](docs/installation.md).

## Qué incluye

| Área | Tarjeta (`www/cards/`) | Panel (`dashboards/`) | Paquete (`packages/`) |
|---|---|---|---|
| Vista general | `ha-energy-overview-card.js` | `overview.yaml` | — |
| Energía | `ha-energy-solar-card.js` | `energy.yaml` | `energy.yaml` |
| Recarga | `ha-energy-ev-charger-card.js` | `ev-charging.yaml` | `ev_charging.yaml` |
| Meteorología | `ha-energy-weather-card.js` | `weather.yaml` | `weather.yaml` |
| Móvil | `ha-energy-simple-card.js` | `mobile.yaml` | — |
| Sistema | — | `system.yaml` | `system.yaml` |
| Notificaciones | — | — | `notifications.yaml` |

También hay un [tema](themes/ha-energy.yaml) claro y oscuro. El panel del vehículo de la instalación original [no está incluido](docs/provenance.md), porque depende de los datos de un fabricante.

**Requisitos**

- **Tarjetas:** solo necesitan tus entidades.
- **Paquetes de energía y meteorología:** Home Assistant 2025.9 o posterior.
- **Paquete de notificaciones:** Home Assistant 2026.8 o posterior, por el aviso de copias de seguridad. En versiones anteriores, quita ese disparador.
- **Recarga automática:** integración Wallbox. Con otro cargador hay que [adaptar la lógica](docs/adapting.md) y volver a probarla.

Las versiones mínimas se han deducido del código de Home Assistant. Algunos paquetes dependen de otros: revisa las [dependencias](docs/installation.md#dependencias) antes de copiarlos.

## Antes de activar la carga automática

1. Deja `input_boolean.cargador_ordenes` **apagado** al menos unos días soleados y compara lo que haría el gestor con lo que esperas. Los scripts manuales sí actúan aunque esté apagado.
2. Ajusta la corriente máxima a lo que admite tu instalación eléctrica.
3. Confirma si tu instalación es monofásica o trifásica.

El software no sustituye a las protecciones eléctricas ni a un instalador. Lee la [guía de seguridad](docs/security.md) completa antes de permitir órdenes.

## Documentación

- [Instalación paso a paso](docs/installation.md)
- [Entidades necesarias](docs/entities/README.md)
- [Adaptación a tus equipos](docs/adapting.md)
- [Configuración de las tarjetas](docs/configuration.md)
- [Seguridad y privacidad](docs/security.md)
- [Problemas frecuentes](docs/troubleshooting.md)
- [Procedencia y cambios respecto al original](docs/provenance.md)
- [Pruebas y demo en local](tests/README.md)

## Contribuir

Lo más útil ahora es probarlo en instalaciones reales. [Abre una incidencia](https://github.com/luisrodriguezlopez96/Lamaleite_Public/issues) con tu versión de Home Assistant, tus equipos y los pasos para reproducir el problema. No incluyas credenciales, direcciones, matrículas ni números de serie.

Si cambias la lógica de recarga, añade pruebas y explica cómo la has validado.

## Autor y licencia

Lamaleite es el paraje donde está la casa de mis padres, donde nací y me crié. Soy Luis Rodríguez López, ingeniero en Electrónica Industrial y Automática: [LinkedIn](https://www.linkedin.com/in/luisrodriguezlopez96/) · [GitHub](https://github.com/luisrodriguezlopez96).

Licencia [MIT](LICENSE). Proyecto personal, sin relación comercial con las marcas que aparecen.
