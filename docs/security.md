# Seguridad

## Carga del vehículo

`ev_charging.yaml` envía órdenes a un equipo físico. Un error puede importar energía de la red, dejar el coche sin cargar o saturar la API de la nube del fabricante.

1. Deja `input_boolean.cargador_ordenes` **apagado** al menos unos días soleados. El gestor calcula y muestra lo que haría sin actuar. Los scripts manuales sí actúan.
2. Comprueba `input_number.cargador_corriente_maxima` contra tu instalación eléctrica. El software no sustituye a las protecciones ni a un instalador.
3. Confirma las fases en `input_select.cargador_fases`. Con «Sin confirmar» no hay regulación solar ni límite por compra de red, **pero «Carga rápida» y Manual sí pueden cargar**: con las órdenes permitidas, «Carga rápida» arranca a 6 A aunque falten las fases o los datos de red.
4. Si se pierde la comunicación, el cargador conserva la última consigna y puede seguir importando de la red.

Diseño que conviene no romper al modificarlo: un dato ausente nunca se trata como 0, los datos antiguos bloquean la regulación solar y no se envía una consigna inferior a 6 A en los modos automáticos.

Las cifras de reparto solar/red, coste y ahorro son **cálculos**, no mediciones.

## Secretos y publicación

- No subas `secrets.yaml`, `.storage/`, bases de datos, registros ni copias de seguridad. El `.gitignore` los excluye, pero revisa `git status` antes de cada commit.
- Antes de compartir capturas, oculta direcciones, ubicación, matrículas y números de serie. Muchos `entity_id` de fabricantes los llevan incrustados.
- `/local/` no requiere autenticación.
