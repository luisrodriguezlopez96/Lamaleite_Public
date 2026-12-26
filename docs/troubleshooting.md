# Problemas frecuentes

| Síntoma | Qué mirar |
|---|---|
| «Custom element doesn't exist» | El recurso no está dado de alta como módulo JavaScript, o la ruta no existe. Recarga sin caché |
| La tarjeta muestra «—» | La entidad no existe o está `unavailable`. Compruébala en Herramientas para desarrolladores → Estados |
| La tarjeta da error al cargar | Falta una clave obligatoria; ver la tabla de entidades |
| Compra y venta invertidas | Signo de `sensor.grid_power` |
| El gestor no regula | `sensor.cargador_diagnostico` indica la causa: fases sin confirmar o datos antiguos (red y FV 120 s, cargador 300 s) |
| Un sensor de energía del día no avanza | El contador `*_total` de origen no es creciente o está en otra unidad |
| «Lluvia ayer» sin dato | Se rellena a las 00:05 y solo si el contador se cerró a medianoche. Si HA estaba apagado, ese día se pierde |
| Las gráficas salen vacías | Las claves `*_1min` apuntan a copias creadas por `system.yaml`; instálalo o apunta a tus sensores |
| Consultas SQL fallan | Solo SQLite |
