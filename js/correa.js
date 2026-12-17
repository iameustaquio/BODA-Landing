/* =================================================================
   LA CORREA DE BIMBO
   -----------------------------------------------------------------
   Una correa dibujada a mano que sale del collar de Bimbo (portada),
   baja serpenteando por toda la página y termina en el asa, junto a
   la firma. Se va dibujando con el scroll y, cuando su punta llega a
   una sección, esa sección aparece.

   - Un único <svg> detrás del contenido (nunca tapa textos ni botones).
   - El trazado se calcula con la posición real de cada sección: baja
     ondulando por un margen lateral (como una correa suelta que cae)
     y cruza de lado a lado con una S amplia en el hueco ENTRE
     secciones, y también en algún hueco grande dentro de una sección.
   - Termina justo a la izquierda de "Firmado:" (<span id="firmado">)
     en el asa: un lazo cerrado, como el final de una correa de verdad.
   - En EL PLAN baja por la izquierda de la lista y cada hora queda
     colgada de una anilla: hace de línea del tiempo.
   - En cada fotograma solo cambia el stroke-dashoffset (va fluido).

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
  var ANIMAR = !!window.ANIMAR && !!window.gsap;

  /* ---------------------------------------------------------------
     Elementos SVG: la correa es un doble trazo fino (dos líneas
     paralelas muy juntas): un trazo de 3,2px en tinta con otro de
     1,2px del color del papel encima. En la preboda, una copia
     recortada en crema sobre el vino.
     --------------------------------------------------------------- */
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'correa');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');

  var defs = document.createElementNS(NS, 'defs');
  var clip = document.createElementNS(NS, 'clipPath');
  clip.setAttribute('id', 'correa-recorte-preboda');
  var clipRect = document.createElementNS(NS, 'rect');
  clip.appendChild(clipRect);
  defs.appendChild(clip);
  svg.appendChild(defs);

  function crearTrazo(clase) {
    var p = document.createElementNS(NS, 'path');
    p.setAttribute('class', clase);
    return p;
  }

  var grupoTinta = document.createElementNS(NS, 'g');
  var grupoPreboda = document.createElementNS(NS, 'g');
  grupoPreboda.setAttribute('clip-path', 'url(#correa-recorte-preboda)');

  var trazos = [
    crearTrazo('correa__fuera'), crearTrazo('correa__dentro'),
    crearTrazo('correa__fuera correa--crema'), crearTrazo('correa__dentro correa--crema')
  ];
  grupoTinta.appendChild(trazos[0]);
  grupoTinta.appendChild(trazos[1]);
  grupoPreboda.appendChild(trazos[2]);
  grupoPreboda.appendChild(trazos[3]);

  var grupoAnillas = document.createElementNS(NS, 'g');

  svg.appendChild(grupoTinta);
  svg.appendChild(grupoPreboda);
  svg.appendChild(grupoAnillas);
  main.insertBefore(svg, main.firstChild);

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

  // Curva suave (Catmull-Rom → Bézier) que pasa por todos los puntos
  function curvaSuave(puntos) {
    var d = '';
    for (var i = 0; i < puntos.length - 1; i++) {
      var p0 = puntos[i - 1] || puntos[i];
      var p1 = puntos[i];
      var p2 = puntos[i + 1];
      var p3 = puntos[i + 2] || p2;
      var c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
      var c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
      d += ' C' + r1(c1x) + ',' + r1(c1y) + ' ' + r1(c2x) + ',' + r1(c2y) + ' ' + r1(p2.x) + ',' + r1(p2.y);
    }
    return 'M' + r1(puntos[0].x) + ',' + r1(puntos[0].y) + d;
  }

  // Tabla longitud → altura calculada a mano sobre las mismas curvas
  // (mucho más rápido que preguntar al SVG punto a punto)
  function tablaDeAlturas(puntos, largoReal) {
    var ls = [0], ys = [puntos[0].y];
    var L = 0, px = puntos[0].x, py = puntos[0].y, maxY = py;
    for (var i = 0; i < puntos.length - 1; i++) {
      var p0 = puntos[i - 1] || puntos[i], p1 = puntos[i], p2 = puntos[i + 1], p3 = puntos[i + 2] || p2;
      var c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
      var c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
      for (var k = 1; k <= 12; k++) {
        var t = k / 12, u = 1 - t;
        var x = u * u * u * p1.x + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * p2.x;
        var y = u * u * u * p1.y + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * p2.y;
        L += Math.sqrt((x - px) * (x - px) + (y - py) * (y - py));
        px = x; py = y;
        maxY = Math.max(maxY, y);
        ls.push(L); ys.push(maxY);
      }
    }
    // Ajuste fino para que coincida con la longitud que mide el navegador
    var f = L > 0 ? largoReal / L : 1;
    for (var j = 0; j < ls.length; j++) ls[j] *= f;
    return { l: ls, y: ys };
  }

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
    return function (yy, suavidad) {
      ampliar(yy + 1);
      for (var i = 0; i < tramos.length; i++) {
        var t = tramos[i];
        if (yy <= t.y1) {
          var f = (yy - t.y0) / (t.y1 - t.y0);
          return centro + t.s * t.a * (suavidad || 1) * Math.sin(Math.PI * f);
        }
      }
      return centro;
    };
  }

  // Bajada ondulante desde la altura "desde" hasta "hasta": un punto
  // cada ~50 px (más los puntos obligatorios, p. ej. las anillas)
  function bajar(puntos, onda, desde, hasta, extras, suavidad) {
    var ys = [];
    var n = Math.max(1, Math.round((hasta - desde) / 50));
    for (var i = 1; i <= n; i++) ys.push(desde + (hasta - desde) * (i / n));
    (extras || []).forEach(function (e) {
      if (e > desde && e < hasta) {
        // quita los puntos regulares demasiado cercanos
        ys = ys.filter(function (y) { return Math.abs(y - e) > 18; });
        ys.push(e);
      }
    });
    ys.sort(function (p, q) { return p - q; });
    if (ys[ys.length - 1] !== hasta) ys.push(hasta);
    ys.forEach(function (y) { puntos.push({ x: onda(y, suavidad ? suavidad(y) : 1), y: y }); });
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
  function asa(P, angulo) {
    var co = Math.cos(angulo), se = Math.sin(angulo);
    function q(u, v) { return r1(P.x + u * co - v * se) + ',' + r1(P.y + u * se + v * co); }
    return ' C' + q(5, -6) + ' ' + q(12, -11) + ' ' + q(20, -11) +
      ' C' + q(28, -11) + ' ' + q(34, -7) + ' ' + q(34, 0) +
      ' C' + q(34, 7) + ' ' + q(28, 11) + ' ' + q(20, 11) +
      ' C' + q(12, 11) + ' ' + q(5, 5) + ' ' + q(0.5, 1.6) +
      ' C' + q(-3, 1.8) + ' ' + q(-6, 1.8) + ' ' + q(-9, 1.6);
  }

  /* ---------------------------------------------------------------
     Construcción del trazado
     --------------------------------------------------------------- */
  var total = 0;          // longitud total de la correa
  var tablaY = [];        // tabla longitud → altura, para seguir el scroll
  var tablaL = [];
  var revelados = [];     // { seccion, en: longitud a la que aparece }
  var anillas = [];       // { el, en }
  var finCorrea = 0;      // longitud antes del asa
  var yMinimo = 0;        // al abrir, la correa ya asoma por detrás de Bimbo

  function construir() {
    semilla = 7;
    anillas = [];
    var ancho = main.clientWidth;
    var alto = main.offsetHeight;

    svg.setAttribute('width', ancho);
    svg.setAttribute('height', alto);
    svg.setAttribute('viewBox', '0 0 ' + ancho + ' ' + alto);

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

    // Cruces: siempre entre secciones y, como mucho uno por sección,
    // en un hueco libre grande dentro de ella (ni en la portada ni en
    // EL PLAN, donde la correa hace de línea del tiempo, ni en el DJ,
    // que cambia de alto al buscar y al abrir la lista)
    var iPlan = secciones.findIndex(function (s) { return s.id === 'programa'; });
    var cruces = [];
    for (var i = 0; i < secciones.length; i++) {
      var id = secciones[i].id;
      if (i > 0 && id !== 'programa' && id !== 'musica') {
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
    // EL PLAN siempre a la izquierda y el final (la firma) también:
    // si hace falta, se quita un cruce interior después de EL PLAN
    function crucesEntre(y0, y1) {
      return cruces.filter(function (c) { return c.yB > y0 && c.yB <= y1; }).length;
    }
    var yPlan = iPlan >= 0 ? cajas[iPlan].y : 0;
    var yFin = cajas[cajas.length - 1].y + cajas[cajas.length - 1].h;
    if (crucesEntre(yPlan, yFin) % 2 === 1) {
      for (var c = cruces.length - 1; c >= 0; c--) {
        if (cruces[c].interior && cruces[c].yB > yPlan) { cruces.splice(c, 1); break; }
      }
    }
    var empiezaIzq = crucesEntre(-Infinity, yPlan) % 2 === 0;

    var puntos = [];

    // 1) Inicio: el collar de Bimbo en la ilustración de la portada
    var fig = secciones[0].querySelector('.ilustracion');
    var cx, cy;
    if (fig) {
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

    // Anillas de EL PLAN: una por hora, colgadas de la correa
    var horas = [];
    if (iPlan >= 0) {
      secciones[iPlan].querySelectorAll('.programa li .caps').forEach(function (hora) {
        var h = posicion(hora);
        horas.push(h.y + h.h / 2);
      });
    }
    var planDesde = iPlan >= 0 ? cajas[iPlan].y - 40 : 0;
    var planHasta = iPlan >= 0 ? cajas[iPlan].y + cajas[iPlan].h + 20 : 0;
    // En EL PLAN la onda se calma para que las horas queden alineadas
    function suavidad(y) {
      if (iPlan < 0) return 1;
      var dentro = Math.min(y - planDesde, planHasta - y);
      if (dentro <= 0) return 1;
      return Math.max(0.22, 1 - dentro / 60);
    }

    // 2) Bajadas ondulantes y cruces (de lado a lado)
    var yActual = cy + 110;
    var onda = crearOnda(x0, amplitud, yActual, izq ? 1 : -1);
    cruces.sort(function (p, q) { return p.yA - q.yA; });
    cruces.forEach(function (cr) {
      if (cr.yA <= yActual + 20) return;
      bajar(puntos, onda, yActual, cr.yA, horas, suavidad);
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
      bajar(puntos, onda, yActual, yLinea - 56, [], suavidad);
      var xb = puntos[puntos.length - 1].x;
      puntos.push({ x: xb + (P.x - xb) * 0.3, y: yLinea - 14 });
      puntos.push({ x: P.x - 12, y: yLinea - 1 });
      puntos.push(P);
    } else {
      // Si no cabe: justo encima de "Firmado:", ligeramente inclinada
      P = { x: fr.x + fr.w * 0.5 - 17, y: fr.y + 2 };
      angulo = -0.2;
      bajar(puntos, onda, yActual, fr.y - 40, [], suavidad);
      var xb2 = puntos[puntos.length - 1].x;
      puntos.push({ x: xb2 + (P.x - xb2) * 0.5, y: fr.y - 8 });
      puntos.push({ x: P.x - 12, y: P.y + 2 });
      puntos.push(P);
    }

    // Anillas: exactamente sobre la correa, a la altura de cada hora
    anillas = horas.map(function (y) {
      var pt = puntos.reduce(function (a, b) { return Math.abs(b.y - y) < Math.abs(a.y - y) ? b : a; });
      return { x: pt.x, y: y };
    });

    // Que nunca se salga de la pantalla
    puntos.forEach(function (p) { p.x = Math.min(ancho - 4, Math.max(4, p.x)); });

    var d = curvaSuave(puntos);

    // Medimos la longitud ANTES del asa
    trazos[0].setAttribute('d', d);
    finCorrea = trazos[0].getTotalLength();

    d += asa(P, angulo);

    trazos.forEach(function (t) { t.setAttribute('d', d); });
    total = trazos[0].getTotalLength();

    // Recorte para la parte crema (sección de la preboda)
    var preboda = document.getElementById('preboda');
    if (preboda && !preboda.hidden) {
      var pp = posicion(preboda);
      clipRect.setAttribute('x', 0);
      clipRect.setAttribute('y', pp.y);
      clipRect.setAttribute('width', ancho);
      clipRect.setAttribute('height', pp.h);
      grupoPreboda.style.display = '';
    } else {
      grupoPreboda.style.display = 'none';
    }

    // Tabla longitud → altura (una sola vez; luego solo se consulta)
    var tabla = tablaDeAlturas(puntos, finCorrea);
    tablaL = tabla.l; tablaY = tabla.y;

    // A qué longitud aparece cada sección: cuando la punta llega
    // un poco por encima de su contenido
    revelados = secciones.map(function (s, n) {
      return { seccion: s, en: n === 0 ? 0 : longitudEnAltura(cajas[n].y - 40), hecho: false };
    });

    // Anillas de EL PLAN
    while (grupoAnillas.firstChild) grupoAnillas.removeChild(grupoAnillas.firstChild);
    anillas = anillas.map(function (a) {
      var c = document.createElementNS(NS, 'circle');
      c.setAttribute('class', 'correa__anilla');
      c.setAttribute('cx', r1(a.x));
      c.setAttribute('cy', r1(a.y));
      c.setAttribute('r', 4.5);
      c.style.opacity = ANIMAR ? 0 : 1;
      grupoAnillas.appendChild(c);
      return { el: c, en: longitudEnAltura(a.y) };
    });

    trazos.forEach(function (t) {
      t.style.strokeDasharray = ANIMAR ? (total + ' ' + total) : 'none';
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
  var estado = { largo: 0 };
  var irA = null;

  function pintar() {
    var largo = estado.largo;
    var offset = total - largo;
    for (var i = 0; i < trazos.length; i++) trazos[i].style.strokeDashoffset = offset;

    // Secciones: aparecen al llegar la punta (y se quedan visibles)
    for (var j = 0; j < revelados.length; j++) {
      var r = revelados[j];
      if (!r.hecho && largo >= r.en) {
        r.hecho = true;
        window.revelarSeccion(r.seccion);
      }
    }
    // Anillas: visibles solo cuando la correa ya ha pasado por ellas
    for (var k = 0; k < anillas.length; k++) {
      var on = largo >= anillas[k].en;
      if (anillas[k].on !== on) {
        anillas[k].on = on;
        anillas[k].el.style.opacity = on ? 1 : 0;
      }
    }
  }

  // Objetivo: la punta va un poco por delante del centro de la pantalla
  function objetivo() {
    var arriba = window.pageYOffset - posicion(main).y;
    var y = Math.max(yMinimo, arriba + window.innerHeight * 0.62);
    // Al llegar al final de la página, la correa se completa (con el asa)
    var finPagina = window.pageYOffset + window.innerHeight >= document.documentElement.scrollHeight - 4;
    return finPagina ? total : longitudEnAltura(y);
  }

  function alHacerScroll() {
    if (irA) irA(objetivo());
  }

  function iniciar() {
    construir();
    if (!ANIMAR) {
      // Sin animación: la correa completa desde el principio
      grupoAnillas.querySelectorAll('circle').forEach(function (c) { c.style.opacity = 1; });
      return;
    }
    irA = window.gsap.quickTo(estado, 'largo', { duration: 0.5, ease: 'power2.out', onUpdate: pintar });
    estado.largo = 0;
    pintar();

    function empezar() {
      irA(objetivo());
      // Un simple aviso de scroll (pasivo): siempre llega hasta el final
      // aunque la página crezca al cargar las ilustraciones
      window.addEventListener('scroll', alHacerScroll, { passive: true });
    }
    // Con el sobre cerrado, la correa espera a que se abra para asomar
    if (window.SOBRE_CERRADO) {
      document.addEventListener('sobre:abierto', empezar, { once: true });
    } else {
      empezar();
    }
  }

  // Recalcular si cambia el tamaño de la pantalla, cargan las letras o
  // una ilustración (con un pequeño retardo para no repetirlo de más)
  var temporizador;
  window.recalcularCorrea = function () {
    clearTimeout(temporizador);
    temporizador = setTimeout(function () {
      // Las posiciones han cambiado: también para el dibujo de las ilustraciones
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
      construir();
      if (ANIMAR) { pintar(); alHacerScroll(); }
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

  try {
    iniciar();
  } catch (e) {
    // Si algo falla, que nunca se quede contenido escondido
    document.querySelectorAll('main > .seccion').forEach(function (s) { window.revelarSeccion(s); });
  }

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(window.recalcularCorrea);
  window.addEventListener('load', window.recalcularCorrea);
})();
