# Entidades: Meteorología

Tarjetas: `custom:ha-energy-weather-card` · archivo `www/cards/ha-energy-weather-card.js`.

Los identificadores son **ilustrativos**. «Obligatoria: sí» significa que la tarjeta no arranca sin esa clave. Las demás son opcionales: quita la línea si no tienes la entidad; el bloque correspondiente se oculta o muestra «—».

| Clave en `entities` | Entidad de ejemplo | Obligatoria | Origen |
|---|---|---|---|
| `tiempo` | `weather.home` | no | tu instalación |
| `sol` | `sun.sun` | no | tu instalación |
| `temperatura` | `sensor.weather_station_temperature` | no | paquete |
| `humedad` | `sensor.weather_station_humidity` | no | paquete |
| `viento` | `sensor.weather_station_wind_speed` | no | paquete |
| `racha` | `sensor.weather_station_wind_gust` | no | paquete |
| `rocio` | `sensor.weather_station_dew_point` | no | paquete |
| `lluvia_10min` | `sensor.weather_station_rain_10min` | no | paquete |
| `lluvia_hoy` | `sensor.lluvia_hoy` | no | paquete |
| `radiacion` | `sensor.weather_station_solar_radiation` | no | paquete |
| `suelo_temperatura` | `sensor.weather_station_soil_temperature` | no | paquete |
| `suelo_humedad` | `sensor.weather_station_soil_moisture` | no | paquete |
| `minima_prevista` | `sensor.minima_prevista_24_h` | no | paquete |
| `avisos` | `binary_sensor.weather_alerts` | no | tu instalación |
| `fv` | `sensor.solar_power` | no | tu instalación |
| `fv_1min` | `sensor.solar_power_1_min` | no | paquete |
| `fv_hoy` | `sensor.energia_fv_hoy` | no | paquete |
| `lluvia_ayer` | `sensor.lluvia_ayer` | no | paquete |
| `lluvia_7` | `sensor.lluvia_7_dias` | no | paquete |
| `lluvia_30` | `sensor.lluvia_30_dias` | no | paquete |
| `lluvia_mes` | `sensor.lluvia_este_mes` | no | paquete |
| `lluvia_mes_ayer` | `sensor.lluvia_mes_hasta_ayer` | no | paquete |
| `lluvia_hidro` | `sensor.lluvia_ano_hidrologico` | no | paquete |
| `lluvia_hidro_ayer` | `sensor.lluvia_ano_hidrologico_hasta_ayer` | no | paquete |
| `dias_lluvia` | `sensor.dias_de_lluvia_30_dias` | no | paquete |
| `fv_total` | `sensor.solar_energy_total` | no | tu instalación |

Opciones usadas en el ejemplo: `dias`, `grid_options`, `horas`, `solar_path`, `vista`. Ver [configuración](../configuration.md).
