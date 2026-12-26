# Adaptar a tus equipos

[`examples/external-entities.yaml`](../examples/external-entities.yaml) enumera todo lo que debe aportar tu instalación.

Dos formas de mapearlo:

- **Buscar y reemplazar** en `packages/` y `dashboards/`. Directo, pero hay que repetirlo al actualizar.
- **Sensores plantilla** con los identificadores ilustrativos, apuntando a los tuyos. Solo sirve para entidades de lectura; `number`, `switch`, `lock` y `select` del cargador hay que reemplazarlas.

```yaml
template:
  - sensor:
      - name: Solar power
        default_entity_id: sensor.solar_power
        unit_of_measurement: kW
        device_class: power
        state_class: measurement
        availability: "{{ states('sensor.mi_inversor_potencia') | is_number }}"
        state: "{{ states('sensor.mi_inversor_potencia') }}"
```

## Unidades y signos

- Potencias en **kW**. Si tu sensor entrega W, divide entre 1000.
- `sensor.grid_power`: positivo al comprar, negativo al vender. Si es al revés, `signo = -1` en `energy.yaml`.
- Los contadores `*_total` deben ser acumulados crecientes en kWh.
- `sensor.raw_rain_total` es la lluvia acumulada creciente en mm. Si tu estación solo da la lluvia del día, sustituye el `utility_meter`.

## Otro cargador

`ev_charging.yaml` espera: un estado de texto con los valores de la integración Wallbox, un `number` de corriente máxima, un `switch` de pausa, un `lock` y un `select` de modo solar. Con otro equipo hay que revisar cada condición que compara estados y volver a probar en modo observación.

## Sin algunas piezas

- Sin estación: borra los bloques del adaptador en `weather.yaml` y las claves `station_*` de los paneles.
- Sin vehículo conectado a HA: omite las claves `coche_*`. `binary_sensor.ev_en_casa` es opcional.
- Un solo vehículo: `sensor.cargador_coche` asume que lo conectado es tu coche, salvo que `ev_en_casa` diga lo contrario.
