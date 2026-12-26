# Entidades: Sistema

| Entidad de ejemplo | Origen |
|---|---|
| `sensor.bd_tamano`, `sensor.bd_filas_totales`, `sensor.bd_filas_ultima_hora` | `packages/system.yaml` (SQL sobre la base SQLite del Recorder) |
| `sensor.system_monitor_*` | Integración System Monitor (los identificadores varían según la instalación) |
| `sensor.backup_*` | Integración Backup de Home Assistant |

Las consultas SQL asumen el Recorder con SQLite; con MariaDB o PostgreSQL hay que reescribirlas.
