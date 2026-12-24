# Para cambiar las diapositivas: edita contenido.py o integrantes.txt y ejecuta "python3 armar.py" en esta carpeta.
import json, re, base64, sys
R = {r['id']: r['detalle'] for r in json.load(open('../../05_EVIDENCIAS/Pruebas/resultados_validacion_e2e.json', encoding='utf8'))['resultados']}
LAT_MED, LAT_MAX = re.search(r'mediana (\d+) ms, máximo (\d+)', R['EV-22']).groups()
P95 = re.search(r'p95 ([\d.]+)', R['EV-26']).group(1)
INTEGRANTES = open('integrantes.txt', encoding='utf8').read().strip().replace('\n', '<br>')
exec(open('ayudantes.py', encoding='utf8').read())
exec(open('contenido.py', encoding='utf8').read())
m = open('motor.html', encoding='utf8').read()
exec(open('acelerar.py', encoding='utf8').read())
m = acelerar(m)
NOM = ['Portada', 'El problema', 'Nueve problemas', 'Árbol de problemas', 'Usuarios', 'Objetivos', 'Alcance', 'Requisitos', 'Reglas del negocio', 'Proceso incremental', 'Nuevo recorrido', 'Estados del turno', 'Arquitectura', 'Tiempo real', 'Cálculo de la espera', 'Base de datos', 'Tecnologías', 'Demostración en vivo', 'Vista del cliente', 'Vista del barbero', 'Vista del dueño', 'Verificación', 'Revisión del código', 'Validación', 'Resultados', 'Mejoras futuras', 'Conclusiones', 'Cierre']
assert len(NOM) == N
def c(a, b):
    global m
    assert m.count(a) == 1, a
    m = m.replace(a, b)
c("['Idea','Proceso']", json.dumps(NOM, ensure_ascii=False)); c('DUR=[3,5]', 'DUR=' + json.dumps([3] + [4.6] * (N - 1)))
c('<title>Título de la presentación</title>', '<title>TurnoYa · Sustentación del proyecto integrador</title>')
m = re.sub(r'content="Presentación interactiva[^"]*"', 'content="Sustentación del proyecto TurnoYa: 28 láminas unidas por una cinta continua sobre un sistema web de turnos para barberías. Cada clic o flecha avanza sin cortes. Problema, requisitos, arquitectura, demostración, pruebas y resultados."', m)
# fuente incrustada: funciona sin internet
F = 'fuentes_nunito/nunito-latin-%d-normal.woff2'
css = ''.join("@font-face{font-family:Nunito;font-weight:%d;src:url(data:font/woff2;base64,%s) format('woff2')}" % (w, base64.b64encode(open(F % w, 'rb').read()).decode()) for w in (600, 700, 800, 900))
m = re.sub(r'<link rel="stylesheet"[^>]*>\n', '', m)
c('<style>\n', '<style>\n' + css + '\n')
# 28 puntos: botones mas angostos para que la barra quepa
c('</style>', '#bar .dot{width:24px}#bar .dot i{width:11px;height:11px}#bar [aria-current=true] i{width:20px}\n</style>')
open('../Diapositivas_interactivas.html', 'w', encoding='utf8').write(m.replace('<!--MUNDO-->', '\n'.join(out)))
print('ok', len(m) + sum(map(len, out)))
