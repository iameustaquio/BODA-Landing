/* =================================================================
   LA CORREA DE BIMBO
   -----------------------------------------------------------------
   Una correa dibujada a mano que sale del collar de Bimbo (portada),
   baja serpenteando por toda la página y termina en el asa, junto a
   la firma. Se va dibujando con el scroll (solo es decoración: el
   contenido aparece por su cuenta, ver js/main.js, apartado 3).

   - Un <svg> por sección, detrás del contenido (nunca tapa textos ni
     botones). En cada fotograma solo cambia el stroke-dashoffset del
     tramo que se está dibujando; los demás no se tocan.
   - El trazado se calcula con la posición real de cada sección: baja
     ondulando por un margen lateral (como una correa suelta que cae)
     y cruza de lado a lado con una S amplia en el hueco ENTRE
     secciones (en el móvil, también en algún hueco grande dentro de
     una sección; en pantallas anchas nunca cruza la columna de texto).
   - Solo se recalcula al cambiar el ancho de la ventana o el alto del
     contenido (con retardo), nunca durante el scroll.
   - El largo dibujado sigue al scroll con un suavizado propio, sin
     rebote: en cada fotograma, actual += (objetivo − actual) × 0,12.
     La punta va al 72 % de la altura de la pantalla.
   - Termina justo a la izquierda de "Firmado:" (<span id="firmado">)
     en el asa: un lazo cerrado, como el final de una correa de verdad.

   AJUSTE DEL PUNTO DE INICIO EN EL COLLAR
   En css/estilos.css, al principio (:root):
     --correa-collar-x  → posición horizontal dentro de la ilustración
                          de la portada (0 = borde izquierdo, 1 = derecho)
     --correa-collar-y  → posición vertical (0 = arriba, 1 = abajo)
   ================================================================= */

(function () {
  'use strict';

  var main = document.querySelector('main');
  if (!main) return;

  var NS = 'http://www.w3.org/2000/svg';
  var reducir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ANIMAR = !reducir;
  var PUNTA = 0.72;        // altura de la punta (fracción de la pantalla)
  var SUAVIZADO = 0.12;    // cuánto se acerca al objetivo en cada fotograma
  var ANCHA = 768;         // a partir de aquí, sin cruces dentro de las secciones

  /* ---------------------------------------------------------------
     Utilidades
     --------------------------------------------------------------- */

  // Posición de un elemento respecto a <main>, sin contar las
  // animaciones (transform) que tenga en ese momento
  function posicion(el) {
    var x = 0, y = 0, nodo = el;
    while (nodo && nodo !== main) {
      x += nodo.offsetLeft;
      y += nodo.offsetTop;
      nodo = nodo.offsetParent;
    }
    return { x: x, y: y, w: el.offsetWidth, h: el.offsetHeight };
  }

  // Números "aleatorios" pero siempre los mismos (el temblor no cambia)
  var semilla = 7;
  function azar() {
    semilla = (semilla * 16807) % 2147483647;
    return (semilla / 2147483647) * 2 - 1; // entre -1 y 1
  }

  function variable(nombre, porDefecto) {
    var v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(nombre));
    return isNaN(v) ? porDefecto : v;
  }

  function r1(n) { return Math.round(n * 10) / 10; }

  // Curva suave (Catmull-Rom → Bézier) que pasa por todos los puntos,
  // como lista de tramos cúbicos { a, c1, c2, b }
  function tramosSuaves(puntos) {
    var tramos = [];
    for (var i = 0; i < puntos.length - 1; i++) {
      var p0 = puntos[i - 1] || puntos[i];
      var p1 = puntos[i];
      var p2 = puntos[i + 1];
      var p3 = puntos[i + 2] || p2;
      tramos.push({
        a: p1,
        c1: { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 },
        c2: { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 },
        b: p2
      });
    }
    return tramos;
  }

  function pt(p) { return r1(p.x) + ',' + r1(p.y); }

  /* ---------------------------------------------------------------
     La onda de las bajadas: como una correa suelta que cae.
     Medias ondas de longitud y amplitud algo distintas (con la
     semilla fija, siempre igual) para que no parezca una sinusoide
     de ordenador.
     --------------------------------------------------------------- */
  function crearOnda(centro, amplitud, desde, signo) {
    var tramos = [];      // medias ondas: { y0, y1, a, s }
    var y = desde, s = signo;
    function ampliar(hasta) {
      while (y < hasta) {
        var lambda = 270 + azar() * 50;          // 220-320 px
        var a = amplitud * (0.85 + azar() * 0.15); // 70-100 %
        tramos.push({ y0: y, y1: y + lambda / 2, a: a, s: s });
        y += lambda / 2;
        s = -s;
      }
    }
    return function (yy) {
      ampliar(yy + 1);
      for (var i = 0; i < tramos.length; i++) {
        var t = tramos[i];
        if (yy <= t.y1) {
          var f = (yy - t.y0) / (t.y1 - t.y0);
          return centro + t.s * t.a * Math.sin(Math.PI * f);
        }
      }
      return centro;
    };
  }

  // Bajada ondulante desde la altura "desde" hasta "hasta": un punto
  // cada ~50 px
  function bajar(puntos, onda, desde, hasta) {
    var n = Math.max(1, Math.round((hasta - desde) / 50));
    for (var i = 1; i <= n; i++) {
      var y = desde + (hasta - desde) * (i / n);
      puntos.push({ x: onda(y), y: y });
    }
  }

  // Cruce de un lado a otro: una S amplia y relajada que se pasa un poco
  // del lado de destino ("rebote") antes de volver a su sitio
  function cruzar(puntos, x1, xs, yA, yB, rebote) {
    var dx = xs - x1, h = yB - yA;
    var o = dx === 0 ? 0 : rebote / Math.abs(dx);
    [[0.15, 0.03], [0.35, 0.25], [0.55, 0.66], [0.72, 0.97], [0.86, 1 + o]]
      .forEach(function (k) {
        puntos.push({ x: x1 + dx * k[1], y: yA + h * k[0] + azar() * 2 });
      });
    puntos.push({ x: xs, y: yB });
  }

  // Huecos libres dentro de una sección (entre bloques de contenido)
  function huecoInterior(seccion, minimo) {
    var cont = seccion.querySelector('.contenido');
    var bloques = Array.prototype.filter.call(cont.children, function (el) {
      return el.offsetHeight > 0 && !el.hidden;
    }).map(posicion).sort(function (p, q) { return p.y - q.y; });
    var mejor = null, fondo = -Infinity;
    for (var i = 0; i < bloques.length; i++) {
      if (i > 0) {
        var hueco = bloques[i].y - fondo;
        if (hueco >= minimo && (!mejor || hueco > mejor.yB - mejor.yA)) {
          mejor = { yA: fondo, yB: bloques[i].y };
        }
      }
      fondo = Math.max(fondo, bloques[i].y + bloques[i].h);
    }
    if (!mejor) return null;
    var margenH = Math.min(16, (mejor.yB - mejor.yA) * 0.2);
    return { yA: mejor.yA + margenH, yB: mejor.yB - margenH, interior: true };
  }

  /* ---------------------------------------------------------------
     El asa: el lazo del final de la correa (una lágrima alargada,
     ~34 × 22 px), con el trazo que entra, da la vuelta y se cierra
     sobre sí mismo, como cuando la correa se dobla y se cose.
     P es el punto donde la correa se dobla; el lazo se abre en la
     dirección "angulo" (0 = hacia la derecha).
     --------------------------------------------------------------- */
  function tramosAsa(P, angulo) {
    var co = Math.cos(angulo), se = Math.sin(angulo);
    function q(u, v) { return { x: P.x + u * co - v * se, y: P.y + u * se + v * co }; }
    var c = [[5, -6], [12, -11], [20, -11], [28, -11], [34, -7], [34, 0], [34, 7], [28, 11], [20, 11],
      [12, 11], [5, 5], [0.5, 1.6], [-3, 1.8], [-6, 1.8], [-9, 1.6]];
    var tramos = [], a = P;
    for (var i = 0; i < c.length; i += 3) {
      var b = q(c[i + 2][0], c[i + 2][1]);
      tramos.push({ a: a, c1: q(c[i][0], c[i][1]), c2: q(c[i + 1][0], c[i + 1][1]), b: b, asa: true });
      a = b;
    }
    return tramos;
  }

  /* ---------------------------------------------------------------
     Construcción del trazado
     --------------------------------------------------------------- */
  var piezas = [];        // un <svg> por sección: { svg, trazos, desde, largo, dibujado }
  var total = 0;          // longitud total de la correa
  var tablaY = [];        // tabla longitud → altura, para seguir el scroll
  var tablaL = [];
  var finCorrea = 0;      // longitud antes del asa
  var yMinimo = 0;        // al abrir, la correa ya asoma por detrás de Bimbo
  var contador = 0;

  function quitarPiezas() {
    piezas.forEach(function (p) { if (p.svg.parentNode) p.svg.parentNode.removeChild(p.svg); });
    piezas = [];
  }

  // Un <svg> para un grupo de tramos (coordenadas de toda la página:
  // el viewBox empieza en la altura del primer tramo)
  function crearPieza(tramos, ancho, vinos) {
    var y0 = Infinity, y1 = -Infinity;
    tramos.forEach(function (t) {
      [t.a, t.c1, t.c2, t.b].forEach(function (p) { y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
    });
    y0 = Math.floor(y0 - 8); y1 = Math.ceil(y1 + 8);
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'correa');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('width', ancho);
    svg.setAttribute('height', y1 - y0);
    svg.setAttribute('viewBox', '0 ' + y0 + ' ' + ancho + ' ' + (y1 - y0));
    svg.style.top = y0 + 'px';

    var d = 'M' + pt(tramos[0].a);
    tramos.forEach(function (t, i) {
      if (i > 0 && (t.a.x !== tramos[i - 1].b.x || t.a.y !== tramos[i - 1].b.y)) d += ' M' + pt(t.a);
      d += ' C' + pt(t.c1) + ' ' + pt(t.c2) + ' ' + pt(t.b);
    });

    function trazo(clase) {
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('class', clase);
      p.setAttribute('d', d);
      return p;
    }
    var trazos = [trazo('correa__fuera'), trazo('correa__dentro')];
    trazos.forEach(function (t) { svg.appendChild(t); });

    // En los bloques vino (preboda y cierre): una copia en crema,
    // recortada a ellos
    var tocadas = vinos.filter(function (v) { return v.y < y1 && v.y + v.h > y0; });
    if (tocadas.length) {
      var id = 'correa-recorte-' + (++contador);
      var defs = document.createElementNS(NS, 'defs');
      var clip = document.createElementNS(NS, 'clipPath');
      clip.setAttribute('id', id);
      tocadas.forEach(function (v) {
        var forma = document.createElementNS(NS, 'path');
        var y2 = v.y + v.h;
        if (v.rasgado) {
          // el mismo borde rasgado que el papel vino (ver js/papel.js)
          var orilla = v.rasgado.arriba.map(function (p) { return p[0] + ' ' + (v.y + p[1]); });
          orilla = orilla.concat(v.rasgado.abajo.map(function (p) { return p[0] + ' ' + (y2 - p[1]); }).reverse());
          forma.setAttribute('d', 'M' + orilla.join('L') + 'Z');
        } else {
          forma.setAttribute('d', 'M0 ' + v.y + 'H' + ancho + 'V' + y2 + 'H0Z');
        }
        clip.appendChild(forma);
      });
      defs.appendChild(clip);
      svg.insertBefore(defs, svg.firstChild);
      var g = document.createElementNS(NS, 'g');
      g.setAttribute('clip-path', 'url(#' + id + ')');
      var crema = [trazo('correa__fuera correa--crema'), trazo('correa__dentro correa--crema')];
      crema.forEach(function (t) { g.appendChild(t); });
      svg.appendChild(g);
      trazos = trazos.concat(crema);
    }
    main.insertBefore(svg, main.firstChild);
    var largo = trazos[0].getTotalLength();
    trazos.forEach(function (t) {
      t.style.strokeDasharray = ANIMAR ? (largo + 1) + ' ' + (largo + 1) : 'none';
      if (ANIMAR) t.style.strokeDashoffset = largo + 1;
    });
    return { svg: svg, trazos: trazos, tramos: tramos, largo: largo, dibujado: ANIMAR ? 0 : largo };
  }

  // Longitud y alturas de unos tramos, muestreando las curvas
  function muestrear(tramos, escala, desde, ls, ys, maxY) {
    var L = 0;
    tramos.forEach(function (t) {
      var px = t.a.x, py = t.a.y;
      for (var k = 1; k <= 12; k++) {
        var u = k / 12, v = 1 - u;
        var x = v * v * v * t.a.x + 3 * v * v * u * t.c1.x + 3 * v * u * u * t.c2.x + u * u * u * t.b.x;
        var y = v * v * v * t.a.y + 3 * v * v * u * t.c1.y + 3 * v * u * u * t.c2.y + u * u * u * t.b.y;
        L += Math.sqrt((x - px) * (x - px) + (y - py) * (y - py));
        px = x; py = y;
        maxY.v = Math.max(maxY.v, y);
        ls.push(L); ys.push(maxY.v);
      }
    });
    // Ajuste fino para que coincida con la longitud que mide el navegador
    var f = L > 0 ? escala / L : 1;
    for (var i = ls.length - 12 * tramos.length; i < ls.length; i++) ls[i] = desde + ls[i] * f;
  }

  function construir() {
    semilla = 7;
    quitarPiezas();
    var ancho = main.clientWidth;

    var secciones = Array.prototype.filter.call(
      document.querySelectorAll('main > .seccion'),
      function (s) { return !s.hidden; }
    );
    if (!secciones.length) return;

    var cajas = secciones.map(function (s) { return posicion(s.querySelector('.contenido')); });

    // Franjas laterales por donde baja la correa, fuera del texto.
    // La onda ocupa toda la franja: en el móvil ~10 px de amplitud,
    // en pantallas anchas hasta ~55 px.
    var contIzq = Math.min.apply(null, cajas.map(function (c) { return c.x; }));
    var contDer = Math.max.apply(null, cajas.map(function (c) { return c.x + c.w; }));
    var separacion = 4;   // distancia mínima al texto
    var deseada = Math.min(55, 14 + Math.max(0, contIzq - 28) * 0.25);
    var amplitud = Math.max(3, Math.min(deseada, (contIzq - separacion - 2) / 2));
    var xIzq = contIzq - separacion - amplitud;
    var xDer = contDer + separacion + amplitud;
    var ancha = window.innerWidth >= ANCHA;

    // Cruces: siempre entre secciones y, en el móvil, como mucho uno
    // por sección en un hueco libre grande dentro de ella (ni en la
    // portada ni en el DJ, que cambia de alto al buscar y al abrir la
    // lista). En pantallas anchas nunca dentro: no cruza la columna.
    var cruces = [];
    for (var i = 0; i < secciones.length; i++) {
      var id = secciones[i].id;
      if (!ancha && i > 0 && id !== 'musica') {
        var hi = huecoInterior(secciones[i], 64);
        if (hi) { hi.seccion = i; cruces.push(hi); }
      }
      if (i < secciones.length - 1) {
        var yA = cajas[i].y + cajas[i].h + 28;
        var yB = cajas[i + 1].y - 28;
        if (yB - yA < 60) { var m = (yA + yB) / 2; yA = m - 30; yB = m + 30; }
        cruces.push({ yA: yA, yB: yB, seccion: i });
      }
    }
    // El final (el asa junto a la firma) siempre por la izquierda:
    // se elige el lado de salida según el número de cruces
    var yFin = cajas[cajas.length - 1].y + cajas[cajas.length - 1].h;
    var empiezaIzq = cruces.filter(function (c) { return c.yB <= yFin; }).length % 2 === 0;

    var puntos = [];

    // 1) Inicio: el collar de Bimbo en la ilustración de la portada
    var fig = secciones[0].querySelector('.ilustracion');
    var cx, cy;
    if (fig && !fig.hidden) {
      var f = posicion(fig);
      cx = f.x + f.w * variable('--correa-collar-x', 0.47);
      cy = f.y + f.h * variable('--correa-collar-y', 0.55);
    } else {
      cx = ancho / 2;
      cy = cajas[0].y;
    }
    var izq = empiezaIzq;
    var x0 = izq ? xIzq : xDer;
    var dir = x0 < cx ? -1 : 1;
    puntos.push({ x: cx, y: cy });
    yMinimo = cy + 150;
    // Sale de lado por detrás del perro y busca el margen
    puntos.push({ x: cx + dir * (Math.abs(x0 - cx) * 0.55), y: cy + 34 });
    puntos.push({ x: x0, y: cy + 110 });

    // 2) Bajadas ondulantes y cruces (de lado a lado)
    var yActual = cy + 110;
    var onda = crearOnda(x0, amplitud, yActual, izq ? 1 : -1);
    cruces.sort(function (p, q) { return p.yA - q.yA; });
    cruces.forEach(function (cr) {
      if (cr.yA <= yActual + 20) return;
      bajar(puntos, onda, yActual, cr.yA);
      var xs = izq ? xDer : xIzq;
      cruzar(puntos, puntos[puntos.length - 1].x, xs, cr.yA, cr.yB, amplitud * 0.7);
      izq = !izq;
      yActual = cr.yB;
      // tras el rebote, la onda sigue hacia dentro
      onda = crearOnda(xs, amplitud, yActual, izq ? 1 : -1);
    });

    // 3) Final: la correa llega justo a la izquierda de "Firmado:" y
    // termina en el asa, como si Bimbo la sujetara con su firma
    var ultima = secciones[secciones.length - 1];
    var firmado = ultima.querySelector('#firmado') || ultima.querySelector('.firma') ||
      ultima.querySelector('.contenido');
    var fr = posicion(firmado);
    var yLinea = fr.y + fr.h / 2;
    var P, angulo;
    var cabeIzq = izq && (fr.x - 8 - 34 - 6 > xIzq + amplitud + 4);
    if (cabeIzq) {
      // El lazo, horizontal, a la izquierda de la palabra
      P = { x: fr.x - 8 - 34, y: yLinea };
      angulo = 0;
      bajar(puntos, onda, yActual, yLinea - 56);
      var xb = puntos[puntos.length - 1].x;
      puntos.push({ x: xb + (P.x - xb) * 0.3, y: yLinea - 14 });
      puntos.push({ x: P.x - 12, y: yLinea - 1 });
      puntos.push(P);
    } else {
      // Si no cabe: justo encima de "Firmado:", ligeramente inclinada
      P = { x: fr.x + fr.w * 0.5 - 17, y: fr.y - 14 };
      angulo = -0.2;
      bajar(puntos, onda, yActual, fr.y - 52);
      var xb2 = puntos[puntos.length - 1].x;
      puntos.push({ x: xb2 + (P.x - xb2) * 0.5, y: fr.y - 22 });
      puntos.push({ x: P.x - 12, y: P.y + 2 });
      puntos.push(P);
    }

    // Que nunca se salga de la pantalla
    puntos.forEach(function (p) { p.x = Math.min(ancho - 4, Math.max(4, p.x)); });

    var tramos = tramosSuaves(puntos).concat(tramosAsa(P, angulo));

    // Reparto por secciones: cada tramo va al <svg> de la sección en la
    // que empieza
    var limites = secciones.map(function (s) { return posicion(s).y; });
    var grupos = [];
    tramos.forEach(function (t) {
      var k = 0;
      while (k + 1 < limites.length && t.a.y >= limites[k + 1]) k++;
      var ultimo = grupos[grupos.length - 1];
      if (ultimo && ultimo.k === k) ultimo.tramos.push(t);
      else grupos.push({ k: k, tramos: [t] });
    });

    var vinos = secciones.filter(function (s) {
      return s.classList.contains('seccion--invertida');
    }).map(function (s) {
      var v = posicion(s);
      if (window.rasgarPapel) v.rasgado = window.rasgarPapel(s, ancho);
      return v;
    });

    // Piezas, longitudes y tabla longitud → altura
    tablaL = [0]; tablaY = [puntos[0].y];
    var maxY = { v: puntos[0].y };
    total = 0; finCorrea = 0;
    grupos.forEach(function (g) {
      var pieza = crearPieza(g.tramos, ancho, vinos);
      pieza.desde = total;
      var sinAsa = g.tramos.filter(function (t) { return !t.asa; });
      if (sinAsa.length) {
        // (el asa no cuenta para la tabla: se dibuja al final)
        var proporcion = sinAsa.length === g.tramos.length ? 1 : null;
        if (proporcion === 1) {
          muestrear(sinAsa, pieza.largo, total, tablaL, tablaY, maxY);
          finCorrea = total + pieza.largo;
        } else {
          // pieza con el asa: medimos la parte sin asa aparte
          var prueba = document.createElementNS(NS, 'path');
          var d = 'M' + pt(sinAsa[0].a);
          sinAsa.forEach(function (t) { d += ' C' + pt(t.c1) + ' ' + pt(t.c2) + ' ' + pt(t.b); });
          prueba.setAttribute('d', d);
          pieza.svg.appendChild(prueba);
          var l = prueba.getTotalLength();
          pieza.svg.removeChild(prueba);
          muestrear(sinAsa, l, total, tablaL, tablaY, maxY);
          finCorrea = total + l;
        }
      }
      total += pieza.largo;
      piezas.push(pieza);
    });
  }

  // Longitud de correa a la que se llega a una altura dada
  function longitudEnAltura(y) {
    if (!tablaY.length) return 0;
    if (y <= tablaY[0]) return 0;
    if (y >= tablaY[tablaY.length - 1]) return finCorrea;
    var lo = 0, hi = tablaY.length - 1;
    while (hi - lo > 1) {
      var mid = (lo + hi) >> 1;
      if (tablaY[mid] < y) lo = mid; else hi = mid;
    }
    return tablaL[hi];
  }

  /* ---------------------------------------------------------------
     Dibujo según el scroll
     --------------------------------------------------------------- */
  var actual = 0;         // largo dibujado ahora
  var meta = 0;           // largo al que quiere llegar
  var enMarcha = false;
  var completa = false;   // ya se llegó al final: se queda dibujada
  var activa = false;     // ¿ya puede asomar? (con el sobre, al abrirlo)

  // Solo se toca el tramo que cambia (los demás, completos o vacíos)
  function pintar(largo) {
    for (var i = 0; i < piezas.length; i++) {
      var p = piezas[i];
      var d = Math.max(0, Math.min(p.largo, largo - p.desde));
      if (Math.abs(d - p.dibujado) < 0.05) continue;
      p.dibujado = d;
      var off = p.largo + 1 - d;
      for (var k = 0; k < p.trazos.length; k++) p.trazos[k].style.strokeDashoffset = off;
    }
  }

  // Objetivo: la punta va al 72 % de la altura de la pantalla
  function objetivo() {
    if (completa) return total;
    var arriba = window.pageYOffset - posicion(main).y;
    var y = Math.max(yMinimo, arriba + window.innerHeight * PUNTA);
    // Al llegar al final de la página, la correa se completa (con el
    // asa) y ya no se recoge aunque el invitado vuelva a subir
    completa = window.pageYOffset + window.innerHeight >= document.documentElement.scrollHeight - 60;
    return completa ? total : longitudEnAltura(y);
  }

  // Con la correa ya entera, Bimbo estampa su huella bajo la firma
  function estampar() {
    var huella = document.getElementById('huella');
    if (huella) huella.classList.add('huella--puesta');
  }

  function fotograma() {
    var diferencia = meta - actual;
    if (Math.abs(diferencia) < 0.5) {
      actual = meta;
      pintar(actual);
      enMarcha = false;
      if (completa) estampar();
      return;
    }
    actual += diferencia * SUAVIZADO;
    pintar(actual);
    requestAnimationFrame(fotograma);
  }

  function seguir() {
    if (!activa) return;
    meta = objetivo();
    if (!enMarcha) { enMarcha = true; requestAnimationFrame(fotograma); }
  }

  function iniciar() {
    construir();
    if (!ANIMAR) return;   // sin animación: la correa completa desde el principio
    pintar(0);
    function empezar() {
      activa = true;
      seguir();
      window.addEventListener('scroll', seguir, { passive: true });
    }
    // Con el sobre cerrado, la correa espera a que se abra para asomar
    if (window.SOBRE_CERRADO) {
      document.addEventListener('sobre:abierto', empezar, { once: true });
    } else {
      empezar();
    }
  }

  // Recalcular solo si cambia el ancho de la pantalla o el alto del
  // contenido (con un pequeño retardo para no repetirlo de más)
  var temporizador;
  window.recalcularCorrea = function () {
    clearTimeout(temporizador);
    temporizador = setTimeout(function () {
      var proporcion = total ? actual / total : 0;
      construir();
      if (!ANIMAR) return;
      // se mantiene lo ya dibujado y se sigue desde ahí
      actual = completa ? total : Math.min(total, proporcion * total);
      pintar(actual);
      seguir();
    }, 200);
  };

  var anchoAnterior = window.innerWidth;
  window.addEventListener('resize', function () {
    // En el móvil, al esconderse la barra del navegador solo cambia el
    // alto: no hace falta recalcular
    if (window.innerWidth === anchoAnterior) return;
    anchoAnterior = window.innerWidth;
    window.recalcularCorrea();
  });

  var altoAnterior = 0;
  if ('ResizeObserver' in window) {
    new ResizeObserver(function () {
      var alto = main.offsetHeight;
      if (Math.abs(alto - altoAnterior) < 2) return;
      altoAnterior = alto;
      window.recalcularCorrea();
    }).observe(main);
  }

  try {
    iniciar();
  } catch (e) {
    // Si algo falla, que no quede media correa: fuera
    quitarPiezas();
    estampar();
  }

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(window.recalcularCorrea);
})();
