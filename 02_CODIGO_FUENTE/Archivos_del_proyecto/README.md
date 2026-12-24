# TurnoYa 2.1.0

Sistema web de gestión de turnos en tiempo real para barberías y otras PYMES de servicios.
Proyecto Integrador de Ingeniería de Software (SIS307) · Universidad Nacional del Altiplano, Puno.

Integrantes:

- Junior Emerson Rojas Apaza
- Darwin Yhowy Castillo Callo
- Boris Yeltsin Quispe Quispe

## Requisitos

- Node.js 22.5 o superior (incluye SQLite; no hay que instalar dependencias)
- Un navegador actual

En Arch Linux / EndeavourOS: `sudo pacman -S nodejs npm`

## Ejecutar

```bash
npm start
```

Abrir <http://127.0.0.1:3000>. La base `turnoya.db` se crea sola con datos de demostración.

Para que los celulares entren desde la misma red wifi:

```bash
HOST=0.0.0.0 npm start
```

y abrir `http://IP-DE-LA-PC:3000` (la IP se ve con `ip -4 addr`).

| Vista | Dirección | PIN de demostración |
|---|---|---|
| Cliente | `/#cliente` | no pide |
| Barbero | `/#barbero` | 1234 |
| Dueño | `/#dueno` | 2026 |

## Variables de entorno

| Variable | Por defecto | Uso |
|---|---|---|
| `PORT` | 3000 | Puerto |
| `HOST` | 127.0.0.1 | Interfaz de red |
| `TURNOYA_DB_PATH` | `./turnoya.db` | Archivo de la base |
| `PIN_BARBERO` / `PIN_DUENO` | 1234 / 2026 | PIN de cada rol |

## Pruebas y datos

```bash
npm test                  # 15 pruebas: 6 unitarias y 9 de integración
npm run test:unit
npm run test:integration
npm run db:reset          # vuelve a los datos de demostración con horas actuales
```

## Estructura

```
server.js            servidor HTTP, archivos estáticos y canal SSE
src/config.js        puerto, rutas y PIN
src/domain/turnos.js reglas del negocio (las usan el servidor y el navegador)
src/routes/api.js    API REST
src/db/              esquema, datos de demostración y repositorio SQLite
public/              interfaz: HTML, CSS y JavaScript
tests/               pruebas unitarias y de integración
```

## Recursos de terceros

Node.js (MIT), SQLite (dominio público) y las tipografías Libre Caslon Condensed, Playfair Display e
Instrument Sans de Google Fonts (SIL Open Font License).
