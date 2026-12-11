/* =================================================================
   LA CORREA DE BIMBO
   -----------------------------------------------------------------
   Una correa dibujada a mano que sale del collar de Bimbo (portada),
   baja serpenteando por toda la página y termina en el asa, junto a
   la firma. Se va dibujando con el scroll y, cuando su punta llega a
   una sección, esa sección aparece.

   - Un único <svg> detrás del contenido (nunca tapa textos ni botones).
   - El trazado se calcula con la posición real de cada sección: baja
     por un margen lateral y cruza de lado a lado en el hueco ENTRE
     secciones (alternando izquierda y derecha).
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

  // Tramo vertical con un ligero temblor de trazo a mano
  function bajar(puntos, x, desde, hasta) {
    var paso = 150;
    var n = Math.max(1, Math.round((hasta - desde) / paso));
    for (var i = 1; i <= n; i++) {
      var y = desde + (hasta - desde) * (i / n);
      puntos.push({ x: x + (i === n ? 0 : azar() * 2.2), y: y });
    }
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

    // Márgenes laterales por donde baja la correa: fuera del texto
    var cont0 = posicion(secciones[0].querySelector('.contenido'));
    var margen = Math.max(12, cont0.x - 40);
    var xIzq = margen;
    var xDer = ancho - margen;

    // Lados alternos, de forma que EL PLAN quede a la izquierda
    var iPlan = secciones.findIndex(function (s) { return s.id === 'programa'; });
    if (iPlan < 0) iPlan = 0;
    function lado(i) { return ((i - iPlan) % 2 === 0) ? xIzq : xDer; }

    var cajas = secciones.map(function (s) { return posicion(s.querySelector('.contenido')); });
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
    var x0 = lado(0);
    var dir = x0 < cx ? -1 : 1;
    puntos.push({ x: cx, y: cy });
    yMinimo = cy + 150;
    // Sale de lado por detrás del perro y busca el margen
    puntos.push({ x: cx + dir * (Math.abs(x0 - cx) * 0.55), y: cy + 34 });
    puntos.push({ x: x0, y: cy + 110 });

    // 2) Bajadas por el margen y cruces entre secciones
    for (var i = 0; i < secciones.length; i++) {
      var x = lado(i);
      var abajo = cajas[i].y + cajas[i].h;

      if (secciones[i].id === 'programa') {
        // Línea del tiempo: anillas a la altura de cada hora
        secciones[i].querySelectorAll('.programa li .caps').forEach(function (hora) {
          var h = posicion(hora);
          anillas.push({ x: x, y: h.y + h.h / 2 });
        });
      }

      if (i === secciones.length - 1) {
        // 3) Final: baja hasta la firma y termina en el asa
        var firma = secciones[i].querySelector('.firma') || secciones[i].querySelector('.contenido');
        var fp = posicion(firma);
        var yBajo = fp.y + fp.h;
        bajar(puntos, x, puntos[puntos.length - 1].y, yBajo + 6);
        puntos.push({ x: x + (ancho / 2 - x) * 0.55, y: yBajo + 34 });
        puntos.push({ x: ancho / 2, y: yBajo + 40 });
        break;
      }

      // Hueco entre esta sección y la siguiente
      var yA = abajo + 28;
      var yB = cajas[i + 1].y - 28;
      if (yB - yA < 60) { var m = (yA + yB) / 2; yA = m - 30; yB = m + 30; }
      bajar(puntos, x, puntos[puntos.length - 1].y, yA);

      var xs = lado(i + 1);
      var dx = xs - x, h2 = yB - yA;
      puntos.push({ x: x + dx * 0.1, y: yA + h2 * 0.22 });
      puntos.push({ x: x + dx * 0.5 + azar() * 6, y: yA + h2 * 0.5 + azar() * 4 });
      puntos.push({ x: x + dx * 0.9, y: yA + h2 * 0.78 });
      puntos.push({ x: xs, y: yB });
    }

    var d = curvaSuave(puntos);
    var fin = puntos[puntos.length - 1];

    // Medimos la longitud ANTES del asa
    trazos[0].setAttribute('d', d);
    finCorrea = trazos[0].getTotalLength();

    // El asa: un lazo cerrado dibujado a mano que cuelga del final
    var r = 15;
    d += ' C' + r1(fin.x + r * 1.7) + ',' + r1(fin.y + r * 0.1) + ' ' +
      r1(fin.x + r * 1.5) + ',' + r1(fin.y + r * 2.9) + ' ' + r1(fin.x + 1) + ',' + r1(fin.y + r * 2.8) +
      ' C' + r1(fin.x - r * 1.6) + ',' + r1(fin.y + r * 2.7) + ' ' +
      r1(fin.x - r * 1.6) + ',' + r1(fin.y + r * 0.2) + ' ' + r1(fin.x - 1) + ',' + r1(fin.y + 1);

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
    tablaL = []; tablaY = [];
    var maxY = -Infinity;
    for (var L = 0; L <= finCorrea; L += 8) {
      var pt = trazos[0].getPointAtLength(L);
      maxY = Math.max(maxY, pt.y);
      tablaL.push(L);
      tablaY.push(maxY);
    }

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
    irA(objetivo());

    if (window.ScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);
      window.ScrollTrigger.create({ start: 0, end: 'max', onUpdate: alHacerScroll });
    } else {
      window.addEventListener('scroll', alHacerScroll, { passive: true });
    }
  }

  // Recalcular si cambia el tamaño de la pantalla, cargan las letras o
  // una ilustración (con un pequeño retardo para no repetirlo de más)
  var temporizador;
  window.recalcularCorrea = function () {
    clearTimeout(temporizador);
    temporizador = setTimeout(function () {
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
