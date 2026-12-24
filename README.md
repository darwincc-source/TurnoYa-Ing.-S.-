# TurnoYa · Proyecto Integrador (SIS307, 2026-II)

Integrantes:

- Junior Emerson Rojas Apaza
- Darwin Yhowy Castillo Callo
- Boris Yeltsin Quispe Quispe

| Carpeta | Contenido |
|---|---|
| `01_INFORME_FINAL` | Informe técnico final (PDF y versión editable) |
| `02_CODIGO_FUENTE` | Aplicación completa, con su propio README |
| `03_BASE_DE_DATOS` | Scripts SQL, consultas y respaldo |
| `04_DOCUMENTACION` | Manual de usuario y documentación técnica |
| `05_EVIDENCIAS` | Capturas, diagramas y resultados de las pruebas |
| `06_PRESENTACION` | Diapositivas en PDF y en versión interactiva |

## Ejecutar la aplicación

Requiere Node.js 22.5 o superior. No hay que instalar dependencias.

```bash
cd 02_CODIGO_FUENTE/Archivos_del_proyecto
npm run db:reset   # datos de demostración con horas actuales
npm start          # abrir http://127.0.0.1:3000
npm test           # 15 pruebas
```

PIN de demostración: barbero 1234, dueño 2026.

## Diapositivas interactivas

Abrir `06_PRESENTACION/Diapositivas_interactivas.html` en un navegador (funciona sin internet).
Clic, flecha derecha o espacio avanza; flecha izquierda retrocede; `F` activa pantalla completa.
