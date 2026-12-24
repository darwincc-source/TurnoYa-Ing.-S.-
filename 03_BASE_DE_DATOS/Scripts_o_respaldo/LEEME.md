# Base de datos de TurnoYa (SQLite)

| Archivo | Contenido |
|---|---|
| `01_schema.sql` | Crea las 4 tablas, sus restricciones y sus índices |
| `02_seed_ejemplo.sql` | Servicios, barberos y 3 turnos de ejemplo |
| `03_consultas_verificacion.sql` | Cola activa, ventas por método, servicios más pedidos y llamados pendientes |
| `respaldo_turnoya.sql` | Respaldo completo: estructura y datos (5 servicios, 3 barberos, 13 turnos) |
| `respaldo_turnoya.db` | El mismo respaldo como archivo SQLite listo para abrir |

**No hace falta instalar nada a mano.** Al ejecutar `npm start` por primera vez, la aplicación crea
`turnoya.db` y carga los datos de demostración con horas recientes.

Para restaurar el respaldo en lugar de los datos de demostración, desde esta carpeta:

```bash
sqlite3 ../../02_CODIGO_FUENTE/Archivos_del_proyecto/turnoya.db < respaldo_turnoya.sql
```

Las horas del respaldo son del 17/12/2026. Si se restaura otro día, las esperas y demoras saldrán muy
altas; los datos de demostración (`npm run db:reset`) usan siempre horas actuales.
