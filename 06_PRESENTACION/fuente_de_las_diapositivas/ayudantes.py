MENTA, CORAL, LAVANDA, LIMA, LILA, NEGRO = '#96D4C2', '#DF7E7A', '#B7B8DF', '#D6EC9A', '#E7A6D1', '#000000'
BLANCO = '#FFFFFF'
out = []


def attrs(fx, en, d=0, dur=.6):
    return f' data-fx="{fx}" data-en="{en[0]},{en[1]}" data-d="{d}" data-u="{dur}"'


def anim(cuerpo, fx, en, d=0, dur=.6):
    """Agrupa SVG y lo anima cuando la cinta pasa por el punto `en`."""
    return f'<g{attrs(fx, en, d, dur)}>{cuerpo}</g>'


def svg(x, y, w, h, cuerpo, etiqueta=None, a=''):
    """SVG en coordenadas globales. `a` = attrs(...) para animarlo entero."""
    acc = f'role="img" aria-label="{etiqueta}"' if etiqueta else 'aria-hidden="true"'
    out.append(
        f'<svg {acc}{a} viewBox="{x} {y} {w} {h}" style="position:absolute;left:{x}px;top:{y}px;'
        f'width:{w}px;height:{h}px;overflow:visible" fill="none" stroke="{NEGRO}" stroke-width="1.5" '
        f'stroke-linecap="round" stroke-linejoin="round">{cuerpo}</svg>')


def caja(x, y, w, h, estilo, contenido, a=''):
    out.append(
        f'<div{a} style="position:absolute;left:{x}px;top:{y}px;width:{w}px;height:{h}px;'
        f'box-sizing:border-box;{estilo}">{contenido}</div>')


def circ(x, y, r, f=BLANCO):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}"/>'


def tubo(d, w, c):
    """Extremidad o barra con contorno: trazo negro debajo, color encima."""
    return f'<path d="{d}" stroke-width="{w + 3}"/><path d="{d}" stroke="{c}" stroke-width="{w}"/>'


def linea(d, en, dl=0, dur=.5):
    return f'<path{attrs("draw", en, dl, dur)} pathLength="1" d="{d}"/>'


def punteada(d, en, fx='wipe', dl=0, dur=.5):
    return f'<path{attrs(fx, en, dl, dur)} d="{d}" stroke-width="3" stroke-dasharray="1 8"/>'


def estrella(x, y, s, f):
    q = s * .28
    return (f'<path fill="{f}" d="M{x} {y-s}L{x+q} {y-q}L{x+s} {y}L{x+q} {y+q}'
            f'L{x} {y+s}L{x-q} {y+q}L{x-s} {y}L{x-q} {y-q}Z"/>')


def encabezado(i, titulo, subtitulo, en):
    x = 1280 * i
    h = 'h1' if i == 0 else 'h2'
    a = attrs('rise', en)
    caja(x + 140, 30, 1000, 54, 'display:flex;justify-content:center;align-items:center',
         f'<{h} style="margin:0;font-size:44px;line-height:1.1;font-weight:900;white-space:nowrap">{titulo}</{h}>', a)
    caja(x + 440, 96, 400, 40,
         'border:1.5px dashed #000;border-radius:20px;background:#fff;display:flex;justify-content:center;'
         'align-items:center;font-size:18px;font-weight:700;white-space:nowrap', subtitulo, a)


def pildora(x, y, w, h, color, texto, a='', tam=18):
    caja(x, y, w, h,
         f'border:1.5px solid #000;border-radius:{h/2}px;background:{color};display:flex;justify-content:center;'
         f'align-items:center;text-align:center;font-size:{tam}px;line-height:1.2;font-weight:800', texto, a)


def numero(n, x, y, a=''):
    caja(x - 27, y - 27, 54, 54,
         'border:1.5px solid #000;border-radius:27px;background:#fff;display:flex;justify-content:center;'
         'align-items:center;font-size:26px;font-weight:900', str(n), a)


def tarjeta(x, y, color, titulo, desc, icono, en, d=0):
    """Tarjeta de 616x98. `icono` = SVG centrado en 0,0, de unos 44x44."""
    out.append(f'<div{attrs("wipe", en, d, .7)} style="position:absolute;left:{x}px;top:{y}px;width:616px;height:98px">'
               f'<div style="position:absolute;left:{-x}px;top:{-y}px">')
    caja(x, y, 616, 98, 'border:1.5px solid #000;border-radius:49px;background:#fff', '')
    caja(x + 112, y + 13, 320, 40,
         f'border:1.5px solid #000;border-radius:20px;background:{color};display:flex;align-items:center;'
         'padding:0 20px;font-size:20px;font-weight:800;white-space:nowrap', titulo)
    caja(x + 132, y + 58, 450, 28, 'font-size:18px;line-height:28px;font-weight:600;white-space:nowrap', desc)
    svg(x + 11, y + 11, 76, 76, circ(x + 49, y + 49, 37, color) + f'<g transform="translate({x+49} {y+49})">{icono}</g>')
    out.append('</div></div>')


def ramas(x0, ys=(225, 339, 453)):
    """Tronco desde la cinta (x0, 620) y una rama en L por tarjeta."""
    en = (x0, 620)
    b = linea(f'M{x0} 620V{ys[0]+16}Q{x0} {ys[0]} {x0+16} {ys[0]}H{x0+60}', en, 0, .6)
    for y in ys[1:]:
        b += linea(f'M{x0} {y+16}Q{x0} {y} {x0+16} {y}H{x0+60}', en, .25, .3)
    return b + anim(circ(x0, 620, 15) + circ(x0, 620, 6, NEGRO), 'pop', en, 0, .4)


def cinta(ruta, tramos, estela=None, paradas=(), extra=''):
    """ruta: un solo path. tramos: [(color, (x, y) donde empieza)].
    estela: path del avión; paradas: un punto (x, y) por lámina."""
    b = f'<path id="rib" d="{ruta}" stroke-width="23" stroke-linecap="butt"/>'
    for color, p in tramos:
        b += (f'<path class="seg" data-en="{p[0]},{p[1]}" d="{ruta}" stroke="{color}" '
              'stroke-width="20" stroke-linecap="butt"/>')
    b += f'<path id="mid" d="{ruta}" stroke-linecap="butt"/>'
    b += '<g id="tip">' + circ(0, 0, 15) + circ(0, 0, 6, CORAL) + '</g>' + extra
    if estela:
        pts = ' '.join(f'{x},{y}' for x, y in paradas)
        b += f'<path id="trail" data-paradas="{pts}" d="{estela}"/>'
        b += (f'<g id="plane"><path d="M-24 -9L27 0L-24 9L-15 0Z" fill="#fff"/>'
              f'<path d="M27 0L-15 0L-19 18L-7 7Z" fill="{LILA}"/></g>')
    svg(0, 0, N * 1280, 720, b, 'Cinta continua que une las láminas')


