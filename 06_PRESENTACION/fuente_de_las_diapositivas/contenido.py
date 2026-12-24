# ===== CONTENIDO: TurnoYa =====
import base64, os
IMG = os.environ.get('CAPTURAS', 'capturas')
N = 28
G = 620
X = lambda i, x=0: 1280 * i + x
S = lambda i, x: (1280 * i + x, G)          # punto de la cinta en el suelo

# ---------- cinta: un solo camino, se arma con puntos en ángulo recto ----------
pts = [(84, G)]
def sube(i, *p):
    for x, y in p:
        pts.append((X(i, x), y))
def camino(P, r=48):
    d = f'M{P[0][0]} {P[0][1]}'
    for k in range(1, len(P) - 1):
        (ax, ay), (bx, by), (cx, cy) = P[k-1], P[k], P[k+1]
        def hacia(px, py):
            L = abs(px - bx) + abs(py - by); q = min(r, L / 2)
            return bx + (px > bx) * q - (px < bx) * q, by + (py > by) * q - (py < by) * q
        e, s = hacia(ax, ay), hacia(cx, cy)
        d += f'L{e[0]:g} {e[1]:g}Q{bx} {by} {s[0]:g} {s[1]:g}'
    return d + f'L{P[-1][0]} {P[-1][1]}'
def arco(i, x1, x2, y):
    sube(i, (x1, G), (x1, y), (x2, y), (x2, G))
ESC = [(90, 550), (350, 470), (620, 390), (890, 310)]
arco(8, 120, 1160, 232)
y0 = G
for x, y in ESC:
    sube(9, (x, y0), (x, y)); y0 = y
sube(9, (1200, y0), (1200, G))
arco(10, 90, 1190, 215)
arco(11, 430, 850, 420)
arco(13, 90, 1190, 215)
arco(17, 90, 1190, 215)
pts.append((X(27, 1140), G))
RUTA = camino(pts)
COL = [MENTA, LAVANDA, CORAL, LIMA, LILA]
TRAMOS = [(COL[0], (84, G))] + [(COL[i % 5], S(i, 330 if i not in (8, 9, 10, 13, 17) else 50)) for i in range(1, N)]
est = 'M1000 140C1080 60 1180 60 1200 120'
for i in range(1, N):
    a = X(i)
    est += f'S{a+150} 120 {a+300} 150S{a+560} 158 {a+640} 158S{a+960} 160 {a+1040} 140S{a+1160} 70 {a+1205} 112'
DE = {}
cinta(RUTA, TRAMOS, estela=est, paradas=[(1200, 120)] + [(X(i, 1205), 112) for i in range(1, N)],
      extra=anim(circ(84, G, 19) + circ(84, G, 9, CORAL), 'pop', (84, G)))

# ---------- piezas ----------
def t(x, y, s, tam=18, peso=800, ancla='middle'):
    return f'<text x="{x}" y="{y}" font-size="{tam}" font-weight="{peso}" text-anchor="{ancla}" fill="#000" stroke="none">{s}</text>'
def lienzo(i, cuerpo, etiqueta=None):
    svg(X(i), 0, 1280, 720, f'<g transform="translate({X(i)} 0)">{cuerpo}</g>', etiqueta)
def ficha(i, x, y, w, h, color, titulo, texto, en, d=0, fx='wipe', tam=17, tt=19):
    caja(X(i, x), y, w, h, 'border:1.5px solid #000;border-radius:20px;background:#fff;overflow:hidden;display:flex;flex-direction:column',
         f'<div style="background:{color};border-bottom:1.5px solid #000;padding:7px 14px;font-size:{tt}px;line-height:1.2;font-weight:800">{titulo}</div>'
         f'<div style="flex:1;display:flex;align-items:center;padding:4px 14px;font-size:{tam}px;line-height:1.28;font-weight:600"><div>{texto}</div></div>', attrs(fx, en, d, .55))
def nota(i, x, y, w, h, texto, en, d=0, color=BLANCO, tam=18, peso=700, fx='pop', borde='dashed'):
    caja(X(i, x), y, w, h, f'border:1.5px {borde} #000;border-radius:{min(24, h/2)}px;background:{color};display:flex;justify-content:center;align-items:center;'
         f'text-align:center;padding:4px 16px;font-size:{tam}px;line-height:1.28;font-weight:{peso}', f'<div>{texto}</div>', attrs(fx, en, d, .5))
def pil(i, x, y, w, h, color, texto, en, d=0, tam=18):
    pildora(X(i, x), y, w, h, color, texto, attrs('pop', en, d, .45), tam)
def foto(i, archivo, x, y, w, h, en, d=0, alto='top', etiqueta='', marco=10):
    b = base64.b64encode(open(f'{IMG}/{archivo}', 'rb').read()).decode()
    caja(X(i, x), y, w, h, f'border:1.5px solid #000;border-radius:18px;background:#fff;padding:{marco}px',
         f'<img alt="{etiqueta}" src="data:image/jpeg;base64,{b}" style="display:block;width:100%;height:100%;object-fit:cover;object-position:{alto};border:1.5px solid #000;border-radius:10px">', attrs('rise', en, d, .6))
OK = '<path d="M-9 0L-3 7L10 -8" stroke-width="3.5"/>'
NO = '<path d="M-7 -7L7 7M7 -7L-7 7" stroke-width="3.5"/>'
def marca(x, y, c, cual=OK, r=15):
    return circ(x, y, r, c) + f'<g transform="translate({x} {y}) scale({r/17})">{cual}</g>'
I_RELOJ = circ(0, 0, 20) + '<path d="M0 -12V0L9 6" stroke-width="3"/>'
I_TIJERA = '<path d="M-12 12L14 -16M12 12L-14 -16" stroke-width="3.5"/>' + circ(-14, 16, 7) + circ(14, 16, 7)
I_TEL = f'<rect x="-13" y="-22" width="26" height="44" rx="6" fill="#fff"/><path d="M-4 16H4M-13 -14H13M-13 10H13"/>'
I_LISTA = '<rect x="-17" y="-20" width="34" height="40" rx="4" fill="#fff"/><path d="M-9 -9H9M-9 0H9M-9 9H3" stroke-width="2.5"/>'
I_SOL = circ(0, 0, 20) + t(0, 7, 'S/', 18, 900)
I_GRAF = '<path d="M-18 18H20" stroke-width="2.5"/><rect x="-14" y="2" width="9" height="16" fill="#fff"/><rect x="-1" y="-8" width="9" height="26" fill="#fff"/><rect x="12" y="-18" width="9" height="36" fill="#fff"/>'
I_RAYO = '<path d="M4 -22L-12 4H0L-4 22L13 -5H1Z" fill="#fff"/>'
I_BD = '<path d="M-17 -13V13C-17 24 17 24 17 13V-13" fill="#fff"/><ellipse cx="0" cy="-13" rx="17" ry="7" fill="#fff"/><path d="M-17 0C-17 9 17 9 17 0"/>'
I_ESC = '<path d="M0 -21L17 -14V2C17 13 8 19 0 22C-8 19 -17 13 -17 2V-14Z" fill="#fff"/><path d="M-7 0L-1 7L8 -6" stroke-width="3"/>'
I_COD = '<path d="M-9 -12L-20 0L-9 12M9 -12L20 0L9 12M4 -17L-4 17" stroke-width="3"/>'
I_PERS = circ(0, -9, 9) + '<path d="M-17 19C-17 0 17 0 17 19Z" fill="#fff"/>'
I_ENG = circ(0, 0, 13) + circ(0, 0, 5) + ''.join(f'<path d="M0 -13V-21" stroke-width="5" transform="rotate({k*45})"/>' for k in range(8))

def persona(x, y, ropa, izq, der, pelo='corto', delantal=None, pant=LAVANDA, boca='u', e=1):
    """Pies en (x, y). izq/der: posición de cada mano respecto de los pies."""
    b = tubo(f'M-17 -112V-10', 22, pant) + tubo('M17 -112V-10', 22, pant)
    b += '<path d="M-34 0C-34 -13 -8 -13 -7 0ZM7 0C8 -13 34 -13 34 0Z" fill="#000"/>'
    b += tubo('M0 -226V-210', 16, BLANCO)
    b += f'<path d="M-42 -102V-184C-42 -206 -26 -214 0 -214S42 -206 42 -184V-102Z" fill="{ropa}"/>'
    if delantal:
        b += f'<path d="M-26 -186H26V-84H-26ZM-26 -186L-18 -213M26 -186L18 -213M-14 -140H14V-118H-14Z" fill="{delantal}"/>'
    for s, (hx, hy) in ((-1, izq), (1, der)):
        cx, cy = s * 60, (hy - 190) / 2 + 16
        b += tubo(f'M{s*36} -190Q{cx} {cy} {hx} {hy}', 17, ropa) + circ(hx, hy, 11)
    b += circ(0, -258, 36)
    if pelo == 'corto':
        b += '<path d="M-37 -256C-42 -304 42 -304 37 -256C30 -272 18 -278 0 -278S-30 -272 -37 -256Z" fill="#000"/>'
    elif pelo == 'largo':
        b += '<path d="M-38 -220C-52 -330 52 -330 38 -220C35 -262 26 -276 0 -276S-35 -262 -38 -220Z" fill="#000"/>'
    else:
        b += '<path d="M-36 -266C-34 -306 34 -306 36 -266L52 -262H-36Z" fill="#000"/>'
    b += '<circle cx="-12" cy="-256" r="3" fill="#000"/><circle cx="12" cy="-256" r="3" fill="#000"/>'
    b += {'u': '<path d="M-9 -242Q0 -233 9 -242"/>', 'n': '<path d="M-9 -238Q0 -246 9 -238"/>', 'o': circ(0, -239, 4)}[boca]
    b += f'<g stroke="none" fill="{CORAL}"><circle cx="-23" cy="-246" r="5"/><circle cx="23" cy="-246" r="5"/></g>'
    return f'<g transform="translate({x} {y}) scale({e})">{b}</g>'
def poste(x, y):
    b = f'<rect x="-15" y="-200" width="30" height="150" fill="#fff"/><g stroke="none">' + ''.join(
        f'<path d="M-14 {-60-k*30}L14 {-78-k*30}V{-66-k*30}L-14 {-48-k*30}Z" fill="{[CORAL, LAVANDA][k % 2]}"/>' for k in range(4)) + '</g>'
    b += '<rect x="-15" y="-200" width="30" height="150"/><rect x="-20" y="-52" width="40" height="14" rx="5" fill="#000"/><rect x="-20" y="-212" width="40" height="14" rx="5" fill="#000"/>' + circ(0, -222, 12, LIMA) + tubo('M0 -38V-4', 8, BLANCO) + '<path d="M-24 0C-24 -10 24 -10 24 0Z" fill="#000"/>'
    return f'<g transform="translate({x} {y})">{b}</g>'
def silla(x, y, c=CORAL):
    b = tubo('M0 -70V-8', 14, BLANCO) + '<path d="M-44 0C-44 -14 44 -14 44 0Z" fill="#000"/>'
    b += f'<rect x="-56" y="-98" width="106" height="30" rx="13" fill="{c}"/><rect x="26" y="-212" width="28" height="140" rx="13" fill="{c}"/><rect x="30" y="-246" width="24" height="30" rx="10" fill="{c}"/>'
    b += tubo('M-44 -126H16', 11, BLANCO) + tubo('M-52 -40H-84', 9, BLANCO)
    return f'<g transform="translate({x} {y})">{b}</g>'
def globo(x, y, w, h, s, cola, tam=18):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{h/2}" fill="#fff"/><path d="M{cola-9} {y+h-1}L{cola} {y+h+15}L{cola+9} {y+h-1}" fill="#fff"/>' + t(x + w / 2, y + h / 2 + tam * .35, s, tam)
CEL = '<rect x="-11" y="-19" width="22" height="38" rx="5" fill="#fff"/><path d="M-3 14H3"/>'
def con_mano(x, y, cosa, r=0):
    return f'<g transform="translate({x} {y}) rotate({r})">{cosa}</g>'
P = 609   # pies sobre la cinta

# ================= 0 PORTADA =================
lienzo(0, anim(poste(120, P), 'rise', S(0, 110))
       + anim(silla(300, P), 'rise', S(0, 230), 0)
       + anim(persona(430, P, MENTA, (-72, -150), (66, -178), delantal=BLANCO) + con_mano(496, P - 196, I_TIJERA, 20), 'rise', S(0, 330))
       + anim(estrella(205, 250, 18, LIMA) + estrella(560, 300, 13, LILA) + estrella(60, 330, 11, LAVANDA), 'pop', S(0, 420), .2), 'Barbero junto a su silla y al poste de la barbería')
nota(0, 240, 44, 800, 44, 'Universidad Nacional del Altiplano · Ingeniería de Sistemas', S(0, 200), 0, tam=19)
caja(610, 132, 610, 126, 'display:flex;align-items:center;font-size:124px;line-height:1;font-weight:900;letter-spacing:-3px', '<h1 style="margin:0;font:inherit">TurnoYa</h1>', attrs('rise', S(0, 380)))
pildora(610, 270, 330, 46, LIMA, 'Córtate sin hacer cola', attrs('pop', S(0, 480), 0, .45), 22)
caja(612, 328, 590, 60, 'font-size:22px;line-height:1.35;font-weight:700', 'Sistema web de gestión de turnos en tiempo real para barberías y PYMES de servicios', attrs('wipe', S(0, 560)))
caja(610, 406, 600, 180, 'border:1.5px solid #000;border-radius:20px;background:#fff;padding:0 24px;display:flex;align-items:center;font-size:18px;line-height:1.5;font-weight:600',
     f'<div><b style="font-size:20px;font-weight:800">{INTEGRANTES}</b><br>Ingeniería de Software (SIS307) · 2026-II<br>Docente: M.Sc. Edwin Edgar Mestas Yucra</div>', attrs('wipe', S(0, 700)))

# ================= 1 PROBLEMA =================
i = 1
encabezado(i, 'Una tarde cualquiera en la barbería', '01 · El problema', S(i, 60))
lienzo(i, anim(persona(140, P, LILA, (-44, -112), (58, -168), 'largo', boca='n') + con_mano(198, P - 186, CEL, 8), 'rise', S(i, 110))
       + anim(persona(290, P, LIMA, (-52, -108), (52, -108), 'gorra', pant=CORAL, boca='n'), 'rise', S(i, 240))
       + anim(persona(430, P, LAVANDA, (-46, -118), (30, -218), 'corto', pant=MENTA, boca='o'), 'rise', S(i, 370))
       + anim(globo(60, 236, 170, 42, '¿Cuánto falta?', 140), 'pop', S(i, 180), .3)
       + anim(globo(330, 190, 190, 42, '¡Yo llegué primero!', 425, 17), 'pop', S(i, 430), .2), 'Tres clientes esperando sin saber su turno')
svg(X(i), 0, 1280, 720, ramas(X(i, 540)))
for k, (c, a, b, ic) in enumerate([(LILA, 'El cliente', 'Espera de pie sin saber cuánto falta', I_RELOJ), (MENTA, 'El barbero', 'Deja de cortar para organizar la cola', I_TIJERA), (LIMA, 'El dueño', 'Cierra el día sin saber cuánto vendió', I_SOL)]):
    tarjeta(X(i, 600), 176 + 114 * k, c, a, b, ic, S(i, 560), .3 + .2 * k)
nota(i, 640, 520, 540, 60, 'El orden depende de la memoria, y la memoria falla', S(i, 900), 0, LIMA, 20, 800, borde='solid')

# ================= 2 NUEVE PROBLEMAS =================
i = 2
encabezado(i, 'Nueve problemas observados', '01 · Diagnóstico de la Unidad I', S(i, 60))
PR = [('P1', 'Espera a ciegas', 'Nadie sabe cuánto falta ni quién atenderá'), ('P2', 'Orden de memoria', 'Surgen conflictos por quién llegó primero'), ('P3', 'Hay que ir para saber', 'Solo en el local se ve si hay espacio'),
      ('P4', 'Trabajo interrumpido', 'El barbero corta y organiza a la vez'), ('P5', 'Carga invisible', 'Un barbero saturado y otro libre'), ('P6', 'Cobro sin registrar', 'Falta sencillo y la venta no se anota'),
      ('P7', 'Sin historial', 'El dueño decide a ojo'), ('P8', 'Demoras ocultas', 'La cola se atrasa sin que nadie avise'), ('P9', '¿Está mi barbero?', 'El cliente fiel viaja en vano')]
for k, (c, a, b) in enumerate(PR):
    col, fil = k % 3, k // 3
    ficha(i, 64 + 392 * col, 182 + 138 * fil, 368, 118, [LILA, LAVANDA, MENTA][col], f'{c} · {a}', b, S(i, 160 + 330 * col), .12 * fil, tam=18)

# ================= 3 ÁRBOL =================
i = 3
encabezado(i, 'El fondo del problema es la falta de información', '01 · Árbol de problemas', S(i, 60))
b = ''
for k, x in enumerate([172, 406, 640, 874, 1108]):
    b += linea(f'M{X(0, x)} 610V566', S(i, x), 0, .25) if False else ''
    b += linea(f'M{x} 484V446' + ('' if x == 640 else f'Q{x} 430 {x + (16 if x < 640 else -16)} 430H640') + ('V412' if x == 640 else ''), S(i, x), .25, .4)
for k, x in enumerate([202, 494, 786, 1078]):
    b += linea(f'M640 326V292Q640 288 {640 + (4 if x > 640 else -4)} 288H{x}V262', S(i, 900 + 40 * k), .1, .4)
lienzo(i, b)
for k, (a, x) in enumerate(zip(['No hay registro de llegada', 'Duración y carga desconocidas', 'La información solo está en el local', 'Ventas sin anotar', 'No se sabe quién está disponible'], [64, 298, 532, 766, 1000])):
    caja(X(i, x), 484, 216, 82, f'border:1.5px solid #000;border-radius:18px;background:{LAVANDA};display:flex;align-items:center;justify-content:center;text-align:center;padding:4px 10px;font-size:17px;line-height:1.25;font-weight:700', a, attrs('rise', S(i, x + 90), 0, .5))
caja(X(i, 340), 328, 600, 84, f'border:1.5px solid #000;border-radius:42px;background:{CORAL};display:flex;align-items:center;justify-content:center;text-align:center;font-size:24px;line-height:1.2;font-weight:900;padding:0 24px', 'La atención no tiene orden visible ni información', attrs('pop', S(i, 760), 0, .5))
for k, (a, x) in enumerate(zip(['Clientes que se van', 'Conflictos por el orden', 'Cortes más lentos', 'Decisiones sin datos'], [64, 356, 648, 940])):
    nota(i, x, 196, 276, 64, a, S(i, 980 + 50 * k), .1, BLANCO, 18, 800, borde='solid')
caja(X(i, 64), 574, 300, 26, 'font-size:16px;font-weight:700;display:flex;align-items:center', 'Cinco causas, abajo · Efectos, arriba', attrs('wipe', S(i, 300)))

# ================= 4 USUARIOS =================
i = 4
encabezado(i, 'Tres personas, tres necesidades', '01 · Usuarios de la solución', S(i, 60))
lienzo(i, anim(persona(230, P, LILA, (-48, -112), (54, -176), 'largo') + con_mano(284, P - 195, CEL, 8), 'rise', S(i, 200))
       + anim(persona(640, P, MENTA, (-50, -112), (62, -172), 'corto', BLANCO, pant=CORAL) + con_mano(702, P - 190, I_TIJERA, 15), 'rise', S(i, 610))
       + anim(persona(1050, P, LIMA, (-48, -112), (50, -150), 'gorra') + con_mano(1104, P - 162, I_LISTA, -6), 'rise', S(i, 1020)), 'Cliente con celular, barbero con tijeras y dueño con lista')
for x, c, a, b, e in [(54, LILA, 'Cliente', 'Saber cuánto falta y asegurar su lugar sin quedarse en el local', 230), (464, MENTA, 'Barbero', 'Atender a quien le toca sin dejar de cortar para organizar', 640), (874, LIMA, 'Dueño', 'Conocer ventas, tiempos y demoras mientras ocurren', 1050)]:
    ficha(i, x, 178, 352, 116, c, a, b, S(i, e), .25, tam=17, tt=20)

# ================= 5 OBJETIVOS =================
i = 5
encabezado(i, 'Qué nos propusimos', '02 · Objetivos', S(i, 60))
caja(X(i, 64), 180, 1152, 100, f'border:1.5px solid #000;border-radius:26px;background:{LIMA};display:flex;align-items:center;justify-content:center;text-align:center;padding:0 60px;font-size:22px;line-height:1.35;font-weight:800',
     'Registrar, ordenar y mostrar en tiempo real los turnos de una barbería: transparente para el cliente, simple para el barbero y medible para el dueño', attrs('wipe', S(i, 120), 0, .7))
OE = [('1 · Registrar', 'Cada atención con código y posición'), ('2 · Estimar', 'La espera según la carga de cada barbero'), ('3 · Acercar', 'Turno y seguimiento desde el celular'), ('4 · Medir', 'Pagos e indicadores del día'), ('5 · Avisar', 'Disponibilidad y demoras a la vista'), ('6 · Comprobar', 'Pruebas que se puedan repetir')]
for k, (a, b) in enumerate(OE):
    ficha(i, 64 + 392 * (k % 3), 304 + 148 * (k // 3), 368, 126, COL[k % 5], a, b, S(i, 260 + 330 * (k % 3)), .15 * (k // 3), tam=19, tt=21)

# ================= 6 ALCANCE =================
i = 6
encabezado(i, 'Hasta dónde llega esta versión', '02 · Alcance', S(i, 60))
def panel(i, x, color, titulo, cosas, simbolo, e):
    caja(X(i, x), 180, 560, 412, 'border:1.5px solid #000;border-radius:26px;background:#fff', '', attrs('rise', S(i, e)))
    pildora(X(i, x + 24), 200, 300, 44, color, titulo, attrs('pop', S(i, e), .2, .45), 21)
    m = ''
    for k, s in enumerate(cosas):
        y = 282 + 46 * k
        m += anim(marca(x + 46, y, color, simbolo) + t(x + 76, y + 6, s, 19, 700, 'start'), 'wipe', S(i, e + 40 + 30 * k), .2, .4)
    lienzo(i, m)
panel(i, 64, MENTA, 'Ya funciona', ['Turno a distancia y presencial', 'Espera estimada y sugerencia de barbero', 'Ticket en vivo, cancelación y llamados', 'Tablero del barbero y registro de pagos', 'Panel, alertas, historial y reporte CSV', 'Gestión de barberos y tarifas', 'Acceso del personal con PIN'], OK, 110)
panel(i, 656, LILA, 'Todavía no incluye', ['Cobro automático con Yape o Plin', 'Aviso con la página cerrada', 'Cierre de jornada', 'Protección de la API con sesión', 'Imagen del código QR', 'Traspaso de la cola a otro barbero'], NO, 700)

# ================= 7 REQUISITOS =================
i = 7
encabezado(i, '21 requisitos funcionales y 8 no funcionales', '03 · Requisitos principales', S(i, 60))
b = ''
for k, (n, c, a) in enumerate([(14, CORAL, 'Alta'), (6, LAVANDA, 'Media'), (1, LIMA, 'Baja')]):
    x = 84 + 130 * k; h = n * 21
    b += f'<rect{attrs("bar", S(i, x + 40), 0, .6)} x="{x}" y="{568 - h}" width="96" height="{h}" fill="{c}"/>'
    b += anim(t(x + 48, 568 - h - 12, str(n), 26, 900) + t(x + 48, 594, a, 18, 800), 'pop', S(i, x + 60), .3, .4)
b += linea('M70 568H466', S(i, 70), 0, .5)
lienzo(i, b + anim(t(268, 214, 'Funcionales por prioridad', 19, 800), 'pop', S(i, 90)), 'Barras: 14 de prioridad alta, 6 media y 1 baja')
svg(X(i), 0, 1280, 720, ramas(X(i, 540)))
for k, (c, a, b, ic) in enumerate([(LILA, 'Cliente · RF-01 a RF-09', 'Ver espera, separar, seguir, cancelar y pagar', I_TEL), (MENTA, 'Barbero · RF-10 a RF-14', 'Atender la cola, turno presencial y demoras', I_TIJERA), (LIMA, 'Dueño · RF-15 a RF-21', 'Indicadores, historial, reporte y gestión', I_GRAF)]):
    tarjeta(X(i, 600), 176 + 114 * k, c, a, b, ic, S(i, 560), .3 + .2 * k)
for k, a in enumerate(['Tiempo real', 'Desde 360 px', 'Persistencia', 'Sin dependencias']):
    pil(i, 600 + [0, 146, 300, 448][k], 524, [136, 144, 138, 168][k], 44, [LAVANDA, LILA, CORAL, MENTA][k], a, S(i, 800 + 90 * k), 0, 17)

# ================= 8 REGLAS =================
i = 8
encabezado(i, 'Siete reglas que decide el negocio', '03 · Reglas de la Unidad I', S(i, 40))
RG = [('Orden justo', 'Se atiende por número de turno', 'Cumple'), ('Tolerancia', 'Si no llega, la cola avanza', 'Parcial'), ('Otra opción', 'Sobre 30 min se sugiere otro barbero', 'Cumple'), ('Un turno', 'Uno activo por celular', 'Cumple'), ('Demora', 'Alerta al pasar el promedio', 'Ajustada'), ('Cierre', 'Termina con el cobro registrado', 'Parcial'), ('Ausencia', 'El barbero en pausa no recibe turnos', 'Parcial')]
CE = {'Cumple': MENTA, 'Parcial': LIMA, 'Ajustada': LAVANDA}
lienzo(i, ''.join(punteada(f'M{218+141*k} 262V300', (X(i, 218 + 141 * k), 232), 'down', .15, .3) for k in range(7)))
for k, (a, b, c) in enumerate(RG):
    x = 218 + 141 * k; en = (X(i, x), 232)
    numero(f'R{k+1}', X(i, x), 232, attrs('pop', en, 0, .45))
    caja(X(i, x - 65), 302, 130, 210, 'border:1.5px solid #000;border-radius:18px;background:#fff;padding:14px 9px;text-align:center;font-size:16px;line-height:1.3;font-weight:600',
         f'<div style="font-weight:900;font-size:18px;margin-bottom:8px">{a}</div>{b}', attrs('rise', en, .15, .5))
    pildora(X(i, x - 54), 462, 108, 36, CE[c], c, attrs('pop', en, .4, .4), 16)
nota(i, 290, 540, 700, 46, 'La regla R4 se agregó en la versión final, al compararla con la Unidad I', (X(i, 1160), 400), .1, tam=18)

# ================= 9 INCREMENTOS =================
i = 9
encabezado(i, 'Un sistema que creció por versiones', '04 · Proceso incremental', S(i, 40))
INC = [('Unidad I', 'Diagnóstico, alternativas y reglas', LILA), ('Prototipo web', 'Tres vistas con datos en el navegador', LAVANDA), ('Versión 2.0.0', 'Servidor, API, SQLite, tiempo real y 11 pruebas', MENTA), ('Versión 2.1.0', '9 correcciones, 4 pruebas nuevas y 27 escenarios', CORAL)]
for k, ((x, y), (a, b, c)) in enumerate(zip(ESC, INC)):
    en = (X(i, x + 120), y)
    ficha(i, x + 26, y - 138, 222, 116, c, a, b, en, .05, 'rise', 16, 18)
    numero(k + 1, X(i, x + 226), y, attrs('pop', en, .2, .45))
lienzo(i, anim(persona(1060, P, MENTA, (-52, -112), (40, -218), 'corto', pant=CORAL, e=.86), 'rise', (X(i, 1200), 480)) + anim(estrella(1140, 375, 15, LIMA) + estrella(985, 372, 11, LILA), 'pop', (X(i, 1200), 500), .2))
nota(i, 560, 500, 400, 74, 'Cada versión funciona y se revisa antes de empezar la siguiente', (X(i, 1200), 450), 0, tam=18)

# ================= 10 PROCESO NUEVO =================
i = 10
encabezado(i, 'Cómo se atiende con TurnoYa', '04 · El nuevo recorrido', S(i, 40))
PA = [('Separa turno', 'en casa o en el local', 'Cliente', LILA), ('Ve su espera', 'posición y minutos', 'Cliente', LILA), ('Empezar', 'un toque', 'Barbero', MENTA), ('¡Te toca!', 'el ticket cambia solo', 'Sistema', LAVANDA), ('Marcar listo', 'otro toque', 'Barbero', MENTA), ('Cobro', 'queda registrado', 'Barbero', MENTA)]
for k, (a, b, q, c) in enumerate(PA):
    x = 190 + 180 * k; en = (X(i, x), 215)
    numero(k + 1, X(i, x), 215, attrs('pop', en, 0, .45))
    caja(X(i, x - 84), 250, 168, 58, 'text-align:center;font-size:16px;line-height:1.3;font-weight:600', f'<b style="font-size:19px;font-weight:900">{a}</b><br>{b}', attrs('rise', en, .1, .45))
    pildora(X(i, x - 50), 314, 100, 32, c, q, attrs('pop', en, .25, .4), 15)
for x, c, a, L, e, simb in [(140, CORAL, 'Antes', ['Esperar de pie y preguntar', 'Discutir por el orden', 'Buscar sencillo y no anotar'], 940, NO), (664, LIMA, 'Ahora', ['Seguir el turno desde el celular', 'El orden lo fija el registro', 'Pago anotado con su método'], 1130, OK)]:
    en = (X(i, e), 215)
    caja(X(i, x), 372, 476, 218, 'border:1.5px solid #000;border-radius:24px;background:#fff', '', attrs('rise', en, .1, .5))
    pildora(X(i, x + 22), 388, 130, 40, c, a, attrs('pop', en, .3, .4), 20)
    lienzo(i, ''.join(anim(marca(x + 42, 462 + 44 * k, c, simb, 14) + t(x + 70, 468 + 44 * k, s, 19, 700, 'start'), 'wipe', en, .35 + .12 * k, .4) for k, s in enumerate(L)))

# ================= 11 ESTADOS =================
i = 11
encabezado(i, 'La vida de un turno', '04 · Diagrama de estados', S(i, 60))
lienzo(i, linea('M230 590V356', S(i, 230), .3, .5) + anim('<path d="M222 372L230 354L238 372" stroke-width="3"/>', 'pop', S(i, 240), .7, .3)
       + anim(t(246, 470, 'Cancelar o', 17, 700, 'start') + t(246, 492, '«No llegó»', 17, 700, 'start'), 'pop', S(i, 260), .5))
def estado(x, y, w, c, a, en, d=0):
    pildora(X(i, x - w / 2), y - 31, w, 62, c, a, attrs('pop', en, d, .5), 23)
estado(230, G, 200, LAVANDA, 'Pendiente', S(i, 230)); estado(640, 420, 220, LIMA, 'En proceso', (X(i, 640), 420)); estado(1050, G, 180, MENTA, 'Listo', S(i, 1050)); estado(230, 322, 200, CORAL, 'Cancelado', S(i, 300), .5)
nota(i, 64, 186, 332, 84, 'Guarda el motivo<br>y libera el lugar', S(i, 320), .6, tam=17)
nota(i, 470, 230, 340, 134, 'Un solo cliente en proceso por barbero.<br>Si supera el tiempo promedio, se pone en rojo', (X(i, 640), 420), .3, tam=18)
nota(i, 540, 480, 200, 96, 'Se guarda la hora de inicio', (X(i, 700), 420), .3, tam=17)
nota(i, 890, 330, 326, 150, 'Se guarda la hora de fin.<br>El pago se registra una sola vez, con Yape, Plin, tarjeta o efectivo', S(i, 1000), .2, tam=18)
lienzo(i, punteada('M1050 580V486', S(i, 1050), 'down', .2, .4))

# ================= 12 ARQUITECTURA =================
i = 12
encabezado(i, 'Cuatro capas, cada una con su tarea', '05 · Arquitectura', S(i, 60))
CA = [(LILA, 'Presentación', 'Tres vistas en el navegador', 'app.js · api.js', I_TEL), (LAVANDA, 'Servicios', 'API REST y avisos en tiempo real', 'server.js · routes/api.js', I_RAYO), (LIMA, 'Dominio', 'Reglas, esperas e indicadores', 'domain/turnos.js', I_ENG), (MENTA, 'Datos', 'Consultas y transacciones', 'db/database.js · SQLite', I_BD)]
b = linea('M390 620V241Q390 225 406 225H440', S(i, 390), 0, .7)
for k in range(1, 4):
    b += linea(f'M390 {225+104*k+16}Q390 {225+104*k} 406 {225+104*k}H440', S(i, 390), .3, .3)
lienzo(i, b + anim(circ(390, G, 15) + circ(390, G, 6, NEGRO), 'pop', S(i, 390), 0, .4))
for k, (c, a, d, f, ic) in enumerate(CA):
    y = 182 + 104 * k
    caja(X(i, 440), y, 776, 86, f'border:1.5px solid #000;border-radius:43px;background:{c}', '', attrs('wipe', S(i, 430), .2 + .15 * k, .6))
    lienzo(i, anim(circ(486, y + 43, 33) + f'<g transform="translate(486 {y+43}) scale(.95)">{ic}</g>', 'pop', S(i, 480), .3 + .15 * k, .4)
           + anim(t(536, y + 36, a, 23, 900, 'start') + t(536, y + 63, d, 18, 700, 'start') + t(1186, y + 50, f, 17, 700, 'end'), 'wipe', S(i, 520), .3 + .15 * k, .5))
def pantalla(x, y, w, h, c, a):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="#fff"/><path d="M{x} {y+24}H{x+w}"/><rect x="{x+12}" y="{y+38}" width="{w-24}" height="{h-52}" rx="6" fill="{c}"/>' + t(x + w / 2, y + 17, a, 15, 800)
lienzo(i, anim(pantalla(70, 186, 90, 150, LILA, 'Cliente'), 'rise', S(i, 100)) + anim(pantalla(184, 214, 160, 122, MENTA, 'Barbero'), 'rise', S(i, 190)) + anim(pantalla(70, 362, 274, 150, LIMA, 'Dueño'), 'rise', S(i, 280))
       + anim(''.join(f'<rect x="{96+34*k}" y="{490-h}" width="20" height="{h}" fill="#fff"/>' for k, h in enumerate([30, 52, 40, 66, 24, 48, 58])), 'pop', S(i, 320), .3))
nota(i, 64, 530, 288, 58, 'El dominio es el mismo archivo en servidor y navegador', S(i, 340), .2, tam=16)

# ================= 13 TIEMPO REAL =================
i = 13
encabezado(i, 'Un toque y todas las pantallas cambian', '05 · Tiempo real', S(i, 40))
for k, (a, b, c) in enumerate([('El barbero toca «Empezar»', 'petición a la API', MENTA), ('El servidor valida y guarda', 'reglas y SQLite', LAVANDA), ('Emite un aviso', 'evento SSE a todos', CORAL), ('Cada pantalla se actualiza', 'pide el estado nuevo', LILA)]):
    x = 235 + 270 * k; en = (X(i, x), 215)
    numero(k + 1, X(i, x), 215, attrs('pop', en, 0, .45))
    caja(X(i, x - 126), 252, 252, 60, 'text-align:center;font-size:17px;line-height:1.35;font-weight:600', f'<b style="font-size:19px;font-weight:900">{a}</b><br>{b}', attrs('rise', en, .1, .45))
foto(i, '07_cliente_ticket.jpg', 160, 336, 184, 258, (X(i, 700), 215), .1, 'top', 'Ticket en cola')
foto(i, '12_cliente_te_toca.jpg', 462, 336, 200, 258, (X(i, 1040), 215), .1, 'top', 'Ticket con el aviso Te toca')
lienzo(i, punteada('M364 465H436', (X(i, 1000), 215), 'wipe', .1) + anim('<path d="M434 454L454 465L434 476" stroke-width="3"/>', 'pop', (X(i, 1020), 215), .3))
en = (X(i, 1190), 330)
caja(X(i, 716), 336, 430, 258, f'border:1.5px solid #000;border-radius:26px;background:{LIMA};text-align:center;padding:22px 20px;font-size:19px;line-height:1.35;font-weight:700',
     f'<div style="font-size:78px;line-height:1;font-weight:900">{LAT_MED} ms</div>tiempo mediano hasta que el cambio<br>se ve en otra pantalla<div style="margin-top:14px;font-size:17px;font-weight:600">Máximo: {LAT_MAX} ms en 21 cambios, medidos en una sola computadora</div>', attrs('pop', en, 0, .5))

# ================= 14 ESPERA =================
i = 14
encabezado(i, '¿De dónde sale la espera que ve el cliente?', '05 · Cálculo de la espera', S(i, 60))
nota(i, 190, 178, 900, 48, 'Lo que falta del corte actual + la duración promedio de quienes esperan', S(i, 120), 0, LIMA, 20, 800, borde='solid')
F = [('Juan', [(12, 'Faltan 12', LAVANDA), (15, 'Barba 15', MENTA)], '27 min'), ('Pedro', [(30, 'Degradado 30', CORAL), (35, 'Corte + barba 35', LILA)], '65 min'), ('Luis', [], '0 min')]
b = linea('M270 540H990', S(i, 220), 0, .6)
for m in range(0, 71, 10):
    b += anim(f'<path d="M{270+10*m} 540V548"/>' + t(270 + 10 * m, 568, str(m), 15, 700), 'pop', S(i, 230 + 8 * m), 0, .3)
b += anim(t(992, 568, 'min', 15, 700, 'start'), 'pop', S(i, 820))
for f, (n, seg, tot) in enumerate(F):
    y = 256 + 94 * f; xx = 270
    b += anim(circ(112, y + 32, 34, [LAVANDA, CORAL, LIMA][f]) + t(112, y + 39, n, 18, 900), 'pop', S(i, 110 + 40 * f), .1)
    for k, (m, a, c) in enumerate(seg):
        b += anim(f'<rect x="{xx}" y="{y+4}" width="{10*m}" height="56" rx="8" fill="{c}"/>' + t(xx + 5 * m, y + 38, a, 17, 800), 'wipe', S(i, 300 + 170 * f), .15 * k, .45)
        xx += 10 * m
    b += anim(t(160, y + 41, tot, 26, 900, 'start'), 'pop', S(i, 420 + 170 * f), .2)
b += punteada('M570 240V540', S(i, 860), 'down', 0, .5)
lienzo(i, b, 'Espera de Juan 27, Pedro 65 y Luis 0 minutos')
nota(i, 946, 250, 270, 262, 'Sobre <b>30 minutos</b> el sistema sugiere otro barbero.<br><br>Quien elige a Pedro ve: «Luis te atiende en 0 min». El cliente decide', S(i, 940), .1, tam=19)
nota(i, 284, 452, 180, 46, 'Libre ahora', S(i, 780), .1, MENTA, 19, 800, borde='solid')
caja(X(i, 740), 574, 300, 26, 'font-size:15px;font-weight:600', 'Con los datos de demostración', attrs('wipe', S(i, 1000)))

# ================= 15 BASE DE DATOS =================
i = 15
encabezado(i, 'Cuatro tablas guardan toda la jornada', '05 · Base de datos', S(i, 60))
def tablita(x, y, w, h, c, a, campos, e, d=0):
    caja(X(i, x), y, w, h, 'border:1.5px solid #000;border-radius:18px;background:#fff;overflow:hidden', f'<div style="background:{c};border-bottom:1.5px solid #000;padding:8px 16px;font-size:21px;font-weight:900">{a}</div><div style="padding:8px 16px;font-size:17px;line-height:1.5;font-weight:600">{campos}</div>', attrs('rise', S(i, e), d, .5))
lienzo(i, linea('M340 262H470', S(i, 330), .3) + linea('M340 482H470', S(i, 360), .3) + linea('M810 380H920', S(i, 850), .2)
       + ''.join(anim(t(x, y, s, 17, 900), 'pop', S(i, e), .5) for x, y, s, e in [(356, 252, '1', 340), (452, 252, 'N', 345), (356, 472, '1', 370), (452, 472, 'N', 375), (824, 370, '1', 860), (902, 370, 'N', 870)]))
tablita(64, 184, 276, 180, LILA, 'servicios', 'nombre<br>precio<br>minutos_promedio<br>activo', 150)
tablita(64, 410, 276, 156, MENTA, 'barberos', 'nombre<br>especialidad<br>activo', 260)
tablita(470, 184, 340, 398, LAVANDA, 'turnos', '<b>numero · codigo</b><br>cliente · celular<br>servicio_id · barbero_id<br>estado · origen<br>hora_llegada<br>hora_inicio<br>hora_fin<br>pagado · metodo_pago<br>motivo_cancelacion', 560)
tablita(920, 260, 296, 182, LIMA, 'llamados_personal', 'turno_numero<br>mensaje<br>atendido<br>creado_en · atendido_en', 960)
nota(i, 870, 476, 346, 106, 'La propia base rechaza precios negativos, estados inexistentes y códigos repetidos', S(i, 1060), .1, tam=18)

# ================= 16 TECNOLOGÍAS =================
i = 16
encabezado(i, 'Pocas piezas y ninguna dependencia', '06 · Tecnologías y herramientas', S(i, 60))
TE = [('Node.js 22', 'Servidor, pruebas y SQLite incluidos', MENTA, I_ENG), ('SQLite', 'Base de datos en un solo archivo', LAVANDA, I_BD), ('HTML, CSS y JavaScript', 'Interfaz sin framework', LILA, I_COD), ('Server-Sent Events', 'Avisos en vivo sobre HTTP', CORAL, I_RAYO), ('node:test y Playwright', 'Pruebas de código y de navegador', LIMA, I_ESC), ('VS Code y PlantUML', 'Edición del código y diagramas', MENTA, I_LISTA)]
for k, (a, b, c, ic) in enumerate(TE):
    x, y = 64 + 588 * (k % 2), 184 + 112 * (k // 2); e = S(i, 160 + 500 * (k % 2) + 60 * (k // 2))
    caja(X(i, x), y, 564, 94, 'border:1.5px solid #000;border-radius:47px;background:#fff', '', attrs('wipe', e, .1, .6))
    lienzo(i, anim(circ(x + 48, y + 47, 35, c) + f'<g transform="translate({x+48} {y+47})">{ic}</g>', 'pop', e, .2, .4) + anim(t(x + 102, y + 41, a, 22, 900, 'start') + t(x + 102, y + 68, b, 18, 600, 'start'), 'wipe', e, .3, .5))
nota(i, 64, 530, 1152, 56, 'Se ejecuta copiando la carpeta y escribiendo <b>npm start</b>. Asistencia de IA (Claude) en revisión, pruebas y documentación', S(i, 1000), .1, LIMA, 18, 700, borde='solid')

# ================= 17 GUION DE LA DEMOSTRACIÓN =================
i = 17
encabezado(i, 'Demostración en vivo', '07 · Funcionamiento del software', S(i, 40))
DM = [('Ver la cola', 'Pedro tiene 65 min', LILA), ('Separar turno', 'Carlos acepta a Luis', LILA), ('Ver el ticket', 'código A-14', LILA), ('Empezar', '¡Te toca! sin recargar', MENTA), ('Listo y cobro', 'S/ 20 con Yape', MENTA), ('Panel', 'suben las ventas', LIMA)]
for k, (a, b, c) in enumerate(DM):
    x = 190 + 180 * k; en = (X(i, x), 215)
    numero(k + 1, X(i, x), 215, attrs('pop', en, 0, .45))
    caja(X(i, x - 84), 252, 168, 92, f'border:1.5px solid #000;border-radius:18px;background:{c};text-align:center;padding:12px 6px;font-size:16px;line-height:1.3;font-weight:600', f'<b style="font-size:19px;font-weight:900">{a}</b><br>{b}', attrs('rise', en, .1, .45))
lienzo(i, anim(persona(300, 596, LILA, (-46, -112), (56, -176), 'largo', e=.78) + con_mano(343, 444, CEL, 8), 'rise', (X(i, 730), 215))
       + anim(persona(640, 596, MENTA, (-48, -112), (62, -172), 'corto', BLANCO, pant=CORAL, e=.78) + con_mano(689, 448, I_TIJERA, 15), 'rise', (X(i, 910), 215))
       + anim(persona(980, 596, LIMA, (-46, -112), (48, -150), 'gorra', e=.78) + con_mano(1020, 470, I_LISTA, -6), 'rise', (X(i, 1090), 215))
       + punteada('M372 520H566', (X(i, 910), 215), 'wipe', .2) + punteada('M716 520H906', (X(i, 1090), 215), 'wipe', .2))
pil(i, 420, 540, 110, 36, LAVANDA, '#cliente', (X(i, 910), 215), .3, 16); pil(i, 756, 540, 120, 36, LAVANDA, '#barbero', (X(i, 1090), 215), .3, 16); pil(i, 1060, 540, 110, 36, LAVANDA, '#dueno', (X(i, 1190), 300), .1, 16)

# ================= 18 CLIENTE =================
i = 18
encabezado(i, 'Vista del cliente', '07 · Desde el celular', S(i, 60))
for k, (f, a) in enumerate([('01_cliente_inicio_movil.jpg', 'top'), ('05b_formulario.jpg', 'bottom'), ('07b_ticket_alto.jpg', 'center')]):
    foto(i, f, 64 + 236 * k, 178, 214, 420, S(i, 130 + 200 * k), 0, a, ['Inicio', 'Formulario con sugerencia', 'Ticket'][k], 9)
for k, (a, b, c) in enumerate([('Compara', 'Ve los minutos de espera de cada barbero', LILA), ('Decide', 'Con Pedro son 65 min; el sistema propone a Luis', LAVANDA), ('Sigue su turno', 'Posición, espera y estado en vivo, sin crear cuenta', MENTA)]):
    ficha(i, 806, 184 + 138 * k, 410, 120, c, f'{k+1} · {a}', b, S(i, 780 + 110 * k), .1, tam=19, tt=21)

# ================= 19 BARBERO =================
i = 19
encabezado(i, 'Vista del barbero', '07 · Su cola de trabajo', S(i, 60))
foto(i, '11_barbero_tablero_demora.jpg', 64, 180, 672, 416, S(i, 260), 0, 'top', 'Tablero con una demora en rojo')
for k, (a, b, c) in enumerate([('Dos toques por cliente', '«Empezar» y «Marcar listo»', MENTA), ('La demora salta a la vista', 'A-10 lleva 31 de 20 minutos: tarjeta roja y aviso al dueño', CORAL), ('Una sola cola', 'Quien llega sin turno entra a la misma lista', LIMA)]):
    ficha(i, 766, 184 + 138 * k, 450, 120, c, a, b, S(i, 780 + 110 * k), .1, tam=19, tt=21)

# ================= 20 DUEÑO =================
i = 20
encabezado(i, 'Vista del dueño', '07 · El día en cifras', S(i, 60))
for k, (a, b, c) in enumerate([('Ventas por método', 'S/ 157 entre Yape, Plin, tarjeta y efectivo', LIMA), ('Alertas al momento', 'Demoras y llamados de clientes', CORAL), ('Control del local', 'Pausa barberos, cambia tarifas y exporta el CSV', LAVANDA)]):
    ficha(i, 64, 184 + 138 * k, 450, 120, c, a, b, S(i, 130 + 110 * k), .1, tam=19, tt=21)
foto(i, '16_dueno_panel.jpg', 544, 180, 672, 416, S(i, 720), 0, 'top', 'Panel del dueño')

# ================= 21 VERIFICACIÓN =================
i = 21
encabezado(i, '15 pruebas automáticas, todas pasan', '08 · Verificación', S(i, 60))
for k, (n, a, b, c) in enumerate([('6', 'Unitarias', 'Esperas, sugerencia, validación, demoras e indicadores', LILA), ('9', 'De integración', 'Servidor real, base temporal y peticiones HTTP', MENTA), ('5', 'Datos incoherentes', 'La base de datos rechazó los cinco intentos', LIMA)]):
    y = 184 + 138 * k; e = S(i, 120 + 90 * k)
    caja(X(i, 64), y, 470, 120, 'border:1.5px solid #000;border-radius:26px;background:#fff', '', attrs('wipe', e, .05, .5))
    lienzo(i, anim(circ(130, y + 60, 44, c) + t(130, y + 75, n, 42, 900), 'pop', e, .2, .4))
    caja(X(i, 190), y + 12, 334, 98, 'display:flex;align-items:center;font-size:17px;line-height:1.3;font-weight:600', f'<div><b style="font-size:21px;font-weight:900">{a}</b><br>{b}</div>', attrs('wipe', e, .25, .45))
b = linea('M600 550H1216', S(i, 600), 0, .6) + anim(t(908, 206, 'Líneas de código cubiertas por las pruebas', 19, 800), 'pop', S(i, 640))
for k, (n, a, c) in enumerate([(96.88, 'turnos.js', LIMA), (91.72, 'seed.js', LAVANDA), (89.01, 'database.js', MENTA), (86.12, 'api.js', LILA), (72.15, 'server.js', CORAL), (88.86, 'Total', BLANCO)]):
    x = 616 + 102 * k; h = n * 2.9
    b += f'<rect{attrs("bar", S(i, x + 40), 0, .6)} x="{x}" y="{550-h:g}" width="78" height="{h:g}" fill="{c}"/>' + anim(t(x + 39, 550 - h - 10, f'{n:.0f} %', 19, 900) + t(x + 39, 574, a, 15, 800), 'pop', S(i, x + 50), .3, .4)
lienzo(i, b, 'Cobertura de líneas por archivo; total 89 %')

# ================= 22 DEFECTOS =================
i = 22
encabezado(i, 'Las pruebas pasaban y aun así había errores', '08 · Revisión del código', S(i, 60))
b = ''
for k, (n, a, c) in enumerate([(1, 'Crítico', CORAL), (5, 'Altos', LILA), (3, 'Medios', LAVANDA)]):
    y = 214 + 122 * k
    b += anim(circ(120, y + 36, 46, c) + t(120, y + 51, str(n), 42, 900) + t(184, y + 44, a, 24, 900, 'start'), 'pop', S(i, 110 + 60 * k), .1, .45)
lienzo(i, b)
for k, (a, b, c) in enumerate([('Servidor caído', 'Una dirección malformada apagaba todo. Ahora responde 400', CORAL), ('Cambios perdidos', 'Dos avisos seguidos dejaban una pantalla atrasada', LILA), ('Selección borrada', 'El servicio elegido cambiaba si otro sacaba turno', LILA), ('«Libre ahora» falso', 'Un barbero ocupado y demorado figuraba libre', LILA), ('Celular repetido', 'Una persona podía ocupar varios lugares (R4)', LILA), ('Tarifa borrada', 'El precio se perdía mientras el dueño escribía', LAVANDA)]):
    ficha(i, 330 + 450 * (k % 2), 184 + 116 * (k // 2), 430, 102, c, a, b, S(i, 380 + 400 * (k % 2) + 40 * (k // 2)), .1, tam=17, tt=18)
nota(i, 330, 540, 880, 50, 'Cada caso se reprodujo en la versión 2.0.0 y se repitió en la 2.1.0: los nueve pasan', S(i, 1040), .1, LIMA, 19, 800, borde='solid')

# ================= 23 VALIDACIÓN =================
i = 23
encabezado(i, '27 de 27 escenarios cumplidos', '08 · Validación', S(i, 60))
b = ''
for k in range(27):
    x, y = 96 + 52 * (k % 9), 214 + 60 * (k // 9)
    b += anim(marca(x, y, COL[k // 9], OK, 20), 'pop', S(i, 100 + 16 * k), 0, .35)
lienzo(i, b, '27 marcas de verificación')
nota(i, 64, 384, 476, 92, 'Cliente, barbero y dueño conectados a la vez en un navegador real', S(i, 420), .1, tam=20)
nota(i, 64, 496, 476, 94, '<b>Siguiente etapa:</b> piloto con usuarios reales en una barbería', S(i, 520), .1, LIMA, 18, 600, borde='solid')
for k, (a, b, c, ic) in enumerate([('Los números cuadran', 'El panel coincide con la base de datos', MENTA, I_GRAF), ('Nada se pierde', 'Los turnos siguen tras reiniciar el servidor', LAVANDA, I_BD), ('Rápido con 317 turnos', f'El 95 % de las consultas en {P95} ms o menos', CORAL, I_RAYO), ('Se adapta', 'Las tres vistas funcionan desde 360 px', LILA, I_TEL)]):
    tarjeta(X(i, 600), 176 + 106 * k, c, a, b, ic, S(i, 640 + 90 * k), .1)

# ================= 24 RESULTADOS =================
i = 24
encabezado(i, 'Lo que se logró', '09 · Resultados', S(i, 60))
for k, (n, a, c) in enumerate([('21/21', 'requisitos funcionales', MENTA), ('8/8', 'requisitos no funcionales', LAVANDA), ('6/6', 'objetivos específicos', LIMA)]):
    caja(X(i, 64 + 392 * k), 182, 368, 128, f'border:1.5px solid #000;border-radius:26px;background:{c};text-align:center;padding-top:14px;font-size:19px;font-weight:700', f'<div style="font-size:58px;line-height:1.1;font-weight:900">{n}</div>{a}', attrs('pop', S(i, 160 + 180 * k), 0, .5))
lienzo(i, ''.join(anim(marca(92, 356 + 48 * k, c, OK) + t(122, 363 + 48 * k, s, 20, 700, 'start'), 'wipe', S(i, 200 + 80 * k), .3, .45) for k, (s, c) in enumerate([('Cada turno tiene código, posición y estado', LILA), ('La espera se calcula por barbero y por ticket', LAVANDA), ('El turno se sigue en vivo desde el celular', MENTA), ('Pagos e indicadores salen del mismo registro', LIMA), ('Las demoras se ven mientras ocurren', CORAL)])))
caja(X(i, 700), 334, 516, 256, 'border:1.5px solid #000;border-radius:26px;background:#fff', '', attrs('rise', S(i, 760)))
b = anim(t(958, 372, 'Las siete reglas de la Unidad I', 20, 900), 'pop', S(i, 780), .2)
for k, (n, a, c) in enumerate([(3, 'se cumplen por completo', MENTA), (3, 'se cumplen en parte', LIMA), (1, 'se ajustó: avisa antes', LAVANDA)]):
    y = 412 + 58 * k
    b += ''.join(anim(circ(738 + 40 * j, y, 16, c), 'pop', S(i, 820 + 40 * k + 14 * j), .1, .35) for j in range(n)) + anim(t(870, y + 7, f'{n} {a}', 20, 700, 'start'), 'wipe', S(i, 860 + 40 * k), .1, .4)
lienzo(i, b)

# ================= 25 MEJORAS =================
i = 25
encabezado(i, 'Qué falta y cómo seguir', '09 · Mejoras futuras', S(i, 60))
ME = [('El PIN protege las pantallas, no la API', 'Exigir sesión en cada operación', CORAL), ('Los indicadores suman todos los días', 'Cierre de jornada con archivo', LILA), ('El aviso solo se ve con la página abierta', 'Notificación 5 minutos antes', LAVANDA), ('El pago se registra, no se cobra', 'Conectar una pasarela de pago', MENTA), ('Sin medición en un local real', 'Piloto de una semana', LIMA)]
b = ''
for k, (a, m, c) in enumerate(ME):
    y = 184 + 82 * k; e = S(i, 140 + 150 * k)
    caja(X(i, 64), y, 520, 64, 'border:1.5px solid #000;border-radius:32px;background:#fff;display:flex;align-items:center;padding:0 26px;font-size:19px;font-weight:700', a, attrs('wipe', e, 0, .45))
    caja(X(i, 696), y, 520, 64, f'border:1.5px solid #000;border-radius:32px;background:{c};display:flex;align-items:center;padding:0 26px;font-size:20px;font-weight:800', f'{k+1} · {m}', attrs('wipe', e, .4, .45))
    b += punteada(f'M598 {y+32}H664', e, 'wipe', .25, .3) + anim(f'<path d="M662 {y+22}L680 {y+32}L662 {y+42}" stroke-width="3"/>', 'pop', e, .4, .3)
lienzo(i, b)

# ================= 26 CONCLUSIONES =================
i = 26
encabezado(i, 'Tres ideas para llevarse', '09 · Conclusiones', S(i, 60))
lienzo(i, anim(silla(150, P, LAVANDA), 'rise', S(i, 120)) + anim(persona(300, P, MENTA, (-56, -112), (44, -226), 'corto', BLANCO), 'rise', S(i, 250))
       + anim(persona(430, P, LILA, (-44, -112), (52, -176), 'largo', pant=CORAL) + con_mano(482, P - 195, CEL, 8), 'rise', S(i, 380))
       + anim(estrella(390, 250, 15, LIMA) + estrella(210, 300, 12, CORAL) + estrella(90, 280, 10, LILA), 'pop', S(i, 430), .2))
svg(X(i), 0, 1280, 720, ramas(X(i, 540)))
for k, (c, a, b, ic) in enumerate([(MENTA, 'Primero el problema', 'La cola necesitaba orden e información visible', I_PERS), (LAVANDA, 'Un registro, tres vistas', 'Cliente, barbero y dueño ven los mismos datos', I_RAYO), (CORAL, 'Probar en conjunto', 'Varios errores solo salen con más personas', I_ESC)]):
    tarjeta(X(i, 600), 176 + 114 * k, c, a, b, ic, S(i, 560), .3 + .2 * k)
nota(i, 640, 520, 540, 66, 'El efecto en la espera real se medirá con el piloto', S(i, 900), 0, LIMA, 20, 800, borde='solid')

# ================= 27 CIERRE =================
i = 27
lienzo(i, anim(poste(120, P), 'rise', S(i, 120)) + anim(persona(250, P, LILA, (-46, -112), (40, -232), 'largo', pant=CORAL), 'rise', S(i, 260))
       + anim(persona(950, P, MENTA, (-40, -232), (46, -112), 'corto', BLANCO), 'rise', S(i, 880)) + anim(persona(380, P, LIMA, (-46, -112), (44, -228), 'gorra'), 'rise', S(i, 360))
       + ''.join(anim(f'<g transform="translate({x} {y}) rotate({r})"><rect x="-8" y="-4" width="16" height="8" rx="2" fill="{COL[k%5]}"/></g>', 'pop', S(i, 1000 + 12 * k), .1, .4) for k, (x, y, r) in enumerate([(120, 200, 20), (240, 150, 70), (380, 210, 130), (540, 160, 40), (1100, 220, 100), (1180, 330, 15), (900, 180, 60), (1060, 400, 140), (1210, 180, 80), (60, 300, 50), (820, 130, 10), (1130, 480, 35)])), 'El equipo celebra')
caja(X(i, 345), 196, 600, 120, 'display:flex;align-items:center;justify-content:center;font-size:104px;line-height:1;font-weight:900', '<h2 style="margin:0;font:inherit">¡Gracias!</h2>', attrs('rise', S(i, 480)))
pil(i, 475, 330, 340, 50, LIMA, '¿Preguntas?', S(i, 620), 0, 24)
nota(i, 460, 404, 370, 54, 'La tecnología es el medio, no el fin', S(i, 740), 0, tam=19)
lienzo(i, anim(circ(1140, 608, 54, LIMA) + '<path d="M1116 608L1134 628L1166 588" stroke-width="7"/>', 'pop', S(i, 1130), 0, .6))
