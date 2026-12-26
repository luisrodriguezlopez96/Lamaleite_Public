# Procedencia y cambios de generalización

Este repositorio se construyó a partir de un proyecto privado de una sola instalación, con historial Git nuevo.

## Cambios

- Se eliminaron los comentarios del código y se añadió una cabecera genérica a cada paquete.
- Elementos personalizados, clases e identificadores únicos renombrados con prefijo `ha-energy` / `ha_energy_`.
- Entidades de fabricante sustituidas por identificadores ilustrativos.
- Textos de interfaz con marcas de equipos o nombres de lugares sustituidos por términos genéricos («inversor», «estación», «vehículo»).
- Quitadas de los ejemplos las opciones propias de una instalación: imágenes, posiciones, potencia instalada, altitud, cámara y periodos históricos.
- Meteorología: la descarga de un proveedor regional y los avisos oficiales se sustituyeron por un adaptador `sensor.raw_*`. La lluvia diaria sale ahora de un `utility_meter` (lógica nueva, probada solo con plantillas).
- Identificación del coche: sustituida por una regla de un solo vehículo (lógica nueva).
- Nuevo ayudante `input_number.ev_capacidad_bateria`.
- Pruebas: se retiraron las que comprobaban comportamiento anterior a correcciones históricas; se añadieron las de referencias, lluvia y coche.

## Lo que no está incluido y cuánto costaría

| Pieza | Reutilizable | Habría que desarrollar de nuevo |
|---|---|---|
| Tarjeta del vehículo | Diseño de estado, batería, mandos y mantenimiento | Modelo de datos independiente del fabricante |
| Integración de viajes y costes | Ideas de almacén, conciliación de cargas y facturas | Capa de entrada: dependía del formato de sesiones de un fabricante |
| Automatizaciones de mantenimiento y viajes | Estructura de avisos | Fuentes de odómetro y revisiones |
| Proveedor meteorológico regional | Nada fuera de su zona | Un conector para tu proveedor |
