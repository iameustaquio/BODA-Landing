/* =================================================================
   PÍDELE AL DJ
   -----------------------------------------------------------------
   1. El reproductor de CD portátil (SVG dibujado a mano, con semilla
      fija para que el temblor del trazo sea siempre el mismo).
   2. Un único <audio> para los fragmentos de 30 s de Deezer.
   3. El buscador (API de Deezer por JSONP, sin clave).
   4. Pedir la canción: POST a la aplicación de Apps Script de la hoja
      (data/config.js → urlDJ). Solo se manda el número de la canción:
      nunca el nombre ni ningún dato del invitado.
   5. La lista "Ya han pedido" (GET a la misma dirección).
   6. Después de la boda (modo «hoy es el día», js/dia.js): sin
      buscador ni botón de pedir; queda la lista para volver a escuchar.

   Sin urlDJ: se puede buscar y escuchar, pero al pedir Bimbo dice
   que se le ha enredado el cable, y la lista sale vacía.
   ================================================================= */

(function () {
  'use strict';

  var seccion = document.getElementById('musica');
  var cd = document.getElementById('cd');
  if (!seccion || !cd) return;

  var T = window.T || function (k, d) { return d; };
  var reducir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';
  var URL_DJ = (window.CONFIG && window.CONFIG.urlDJ) || '';

  function $(id) { return document.getElementById(id); }
  var campo = $('dj-busca');
  var listaResultados = $('dj-resultados');
  var sinResultados = $('dj-sin-resultados');
  var cancion = $('dj-cancion');
  var tituloCancion = $('dj-titulo');
  var artistaCancion = $('dj-artista');
  var filaPedir = $('dj-pedir-fila');
  var botonPedir = $('dj-pedir');
  var mensaje = $('dj-mensaje');
  var buscador = $('dj-buscador');
  var desplegable = $('dj-lista');
  var tituloLista = $('dj-lista-titulo');
  var listaPedidas = $('dj-pedidas');
  var listaVacia = $('dj-vacia');

  campo.placeholder = T('dj.placeholder', 'Busca una canción o un artista');

  function recalcular() { if (window.recalcularCorrea) window.recalcularCorrea(); }

  // Si la sección cambia de alto (resultados, lista abierta…), la
  // correa se vuelve a trazar para no pisar nada
  if ('ResizeObserver' in window) {
    var altoPrevio = 0;
    new ResizeObserver(function (e) {
      var alto = Math.round(e[0].contentRect.height);
      if (Math.abs(alto - altoPrevio) > 2) { altoPrevio = alto; recalcular(); }
    }).observe(seccion.querySelector('.contenido'));
  }

  /* ---------------------------------------------------------------
     1. EL REPRODUCTOR
     viewBox 360 × 408. Un reproductor portátil visto desde arriba:
     cuerpo redondo por detrás y recto por delante (así la pantalla y
     los cuatro botones caben enteros en el frontal), tapa redonda con
     ventana, el disco dentro y los auriculares enchufados al lado.
     Todo va centrado en el mismo eje (CX).
     --------------------------------------------------------------- */
  var semilla = 11;
  function azar() { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647 * 2 - 1; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // Curva suave y cerrada que pasa por los puntos (trazo a mano)
  function cerrada(p) {
    var d = 'M' + r1(p[0].x) + ',' + r1(p[0].y), n = p.length;
    for (var i = 0; i < n; i++) {
      var a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n];
      d += ' C' + r1(b.x + (c.x - a.x) / 6) + ',' + r1(b.y + (c.y - a.y) / 6) + ' ' +
        r1(c.x - (e.x - b.x) / 6) + ',' + r1(c.y - (e.y - b.y) / 6) + ' ' + r1(c.x) + ',' + r1(c.y);
    }
    return d + 'Z';
  }

  // Círculo con un temblor de mano muy leve
  function circulo(cx, cy, r, temblor) {
    var p = [], n = 20;
    for (var i = 0; i < n; i++) {
      var t = i / n * Math.PI * 2, k = r + azar() * temblor;
      p.push({ x: cx + k * Math.cos(t), y: cy + k * Math.sin(t) });
    }
    return cerrada(p);
  }

  // Rectángulo de esquinas redondeadas, centrado en (cx, cy)
  function pastilla(cx, cy, an, al, r) {
    var x = cx - an / 2, y = cy - al / 2;
    return 'M' + (x + r) + ',' + y + 'h' + (an - 2 * r) + 'q' + r + ',0 ' + r + ',' + r + 'v' + (al - 2 * r) +
      'q0,' + r + ' ' + (-r) + ',' + r + 'h' + (2 * r - an) + 'q' + (-r) + ',0 ' + (-r) + ',' + (-r) +
      'v' + (2 * r - al) + 'q0,' + (-r) + ' ' + r + ',' + (-r) + 'Z';
  }

  function polar(r, grados) {
    var t = grados * Math.PI / 180;
    return r1(CX + r * Math.cos(t)) + ',' + r1(CY + r * Math.sin(t));
  }
  function arco(r, desde, hasta) {
    return 'M' + polar(r, desde) + ' A' + r + ',' + r + ' 0 0 ' + (hasta > desde ? 1 : 0) + ' ' + polar(r, hasta);
  }

  var ANCHO = 360, ALTO = 408;
  var CX = 172, CY = 156;                                   // eje del disco
  var R_CUERPO = 146, R_TAPA = 128, R_VENTANA = 100, R_DISCO = 95;
  // Los botones siguen la curva de la tapa, a los lados de la pantalla
  var BOTONES = [{ x: 54, y: 294 }, { x: 103, y: 308 }, { x: 241, y: 308 }, { x: 290, y: 294 }];
  var LCD = { x: CX, y: 311, an: 88, al: 30 };

  // Contorno del cuerpo: medio círculo detrás, frontal ancho delante
  function cuerpo(dy) {
    var iz = CX - R_CUERPO, de = CX + R_CUERPO, y = CY + dy, ab = 340 + dy;
    return 'M' + iz + ',' + y + ' A' + R_CUERPO + ',' + R_CUERPO + ' 0 0 1 ' + de + ',' + y +
      ' C' + (de + 1) + ',' + (y + 50) + ' ' + (de - 1) + ',' + (y + 90) + ' ' + de + ',' + (ab - 46) +
      ' C' + de + ',' + (ab - 14) + ' ' + (de - 18) + ',' + (ab - 5) + ' ' + (de - 48) + ',' + (ab - 3) +
      ' C' + (CX + 50) + ',' + (ab + 1) + ' ' + (CX - 50) + ',' + (ab + 1) + ' ' + (iz + 48) + ',' + (ab - 3) +
      ' C' + (iz + 18) + ',' + (ab - 5) + ' ' + iz + ',' + (ab - 14) + ' ' + iz + ',' + (ab - 46) +
      ' C' + (iz + 1) + ',' + (y + 90) + ' ' + (iz - 1) + ',' + (y + 50) + ' ' + iz + ',' + y + 'Z';
  }

  function dibujarReproductor() {
    var surcos = '';
    [36, 50, 64, 78].forEach(function (r) {
      surcos += '<path class="cd__surco" d="' + circulo(CX, CY, r, 0.3) + '"/>';
    });
    // Estrías de agarre a los dos lados de la tapa
    var estrias = '';
    for (var g = -24; g <= 24; g += 4) {
      estrias += 'M' + polar(R_TAPA - 10, g) + 'L' + polar(R_TAPA - 4, g) +
        'M' + polar(R_TAPA - 10, 180 + g) + 'L' + polar(R_TAPA - 4, 180 + g);
    }
    // Las tres bolitas que sujetan el disco al eje
    var bolitas = [-90, 30, 150].map(function (a) {
      var p = polar(8.5, a).split(',');
      return '<circle class="cd__bolita" cx="' + p[0] + '" cy="' + p[1] + '" r="1.7"/>';
    }).join('');

    var iconos = [
      // anterior |◀◀   play/pausa ▶‖   stop ■   siguiente ▶▶|
      'M-7,-4.5V4.5M-.5,-4.5L-6,0L-.5,4.5ZM6,-4.5L.5,0L6,4.5Z',
      'M-6.5,-5V5L1,0ZM3.8,-4.5V4.5M7,-4.5V4.5',
      'M-4.2,-4.2H4.2V4.2H-4.2Z',
      'M7,-4.5V4.5M.5,-4.5L6,0L.5,4.5ZM-6,-4.5L-.5,0L-6,4.5Z'
    ];
    var botones = BOTONES.map(function (b, i) {
      return '<g transform="translate(' + b.x + ',' + b.y + ')">' +
        '<path class="cd__hueco" d="' + pastilla(0, 2.5, 37, 23, 10) + '"/>' +
        '<g class="cd__boton" id="cd-b' + i + '">' +
        '<path class="cd__tecla" d="' + pastilla(0, 0, 37, 23, 10) + '"/>' +
        '<path class="cd__icono" d="' + iconos[i] + '"/></g></g>';
    }).join('');

    cd.innerHTML =
      '<svg class="cd__dibujo" viewBox="0 0 ' + ANCHO + ' ' + ALTO + '" aria-hidden="true" focusable="false">' +
        '<defs><clipPath id="cd-ventana"><circle cx="' + CX + '" cy="' + CY + '" r="' + (R_VENTANA - 1) + '"/></clipPath>' +
        '<clipPath id="cd-recorte"><circle cx="' + CX + '" cy="' + CY + '" r="' + (R_DISCO - 3) + '"/></clipPath>' +
        '<path id="cd-arco-arriba" d="' + arco(110.5, 200, 340) + '"/>' +
        '<path id="cd-arco-abajo" d="' + arco(117.5, 160, 20) + '"/></defs>' +
        // Auriculares: el cable sale de la clavija, pasa por delante y se divide
        '<path class="cd__cable" d="M331,214 C352,214 352,240 347,268 C341,304 352,330 338,352 C322,378 276,366 238,368 C214,369 200,376 186,384"/>' +
        '<path class="cd__cable" d="M186,384 C168,394 152,372 128,376 M186,384 C166,404 140,404 112,397"/>' +
        '<path class="cd__casco" d="M128,372.5 l-9,-1.5 v10 l9,-1.5z"/><circle class="cd__casco" cx="112" cy="376" r="8.5"/><circle class="cd__punto" cx="112" cy="376" r="3.2"/>' +
        '<path class="cd__casco" d="M112,393.5 l-9,-1.5 v10 l9,-1.5z"/><circle class="cd__casco" cx="96" cy="397" r="8.5"/><circle class="cd__punto" cx="96" cy="397" r="3.2"/>' +
        '<path class="cd__casco" d="' + pastilla(324, 214, 15, 10, 3) + '"/>' +
        // Bisagra (asoma por detrás), canto y cuerpo
        '<path class="cd__canto" d="' + pastilla(CX - 34, 13, 34, 16, 5) + '"/>' +
        '<path class="cd__canto" d="' + pastilla(CX + 34, 13, 34, 16, 5) + '"/>' +
        '<path class="cd__canto" d="' + cuerpo(8) + '"/>' +
        '<path class="cd__cuerpo" d="' + cuerpo(0) + '"/>' +
        // Tapa
        '<path class="cd__tapa" d="' + circulo(CX, CY, R_TAPA, 0.35) + '"/>' +
        '<path class="cd__fina" d="' + estrias + '"/>' +
        // Hueco del disco y disco
        '<path class="cd__fondo" d="' + circulo(CX, CY, R_VENTANA, 0.3) + '"/>' +
        '<g clip-path="url(#cd-ventana)"><g class="cd__mov" id="cd-mov"><g class="cd__giro" id="cd-giro">' +
          '<path class="cd__disco" d="' + circulo(CX, CY, R_DISCO, 0.25) + '"/>' +
          '<image class="cd__portada" id="cd-portada" x="' + (CX - R_DISCO) + '" y="' + (CY - R_DISCO) + '" width="' + (R_DISCO * 2) + '" height="' + (R_DISCO * 2) + '" ' +
            'clip-path="url(#cd-recorte)" filter="url(#dj-duotono)" preserveAspectRatio="xMidYMid slice"/>' +
          surcos +
          '<path class="cd__agujero" d="' + circulo(CX, CY, 21, 0.2) + '"/>' +
          '<path class="cd__fina" d="' + circulo(CX, CY, 17, 0.2) + '"/>' +
          '<path class="cd__eje" d="' + circulo(CX, CY, 12.5, 0.15) + '"/>' + bolitas +
        '</g></g>' +
        // Reflejos del cristal: quietos, aunque el disco gire
        '<path class="cd__reflejo" d="M' + polar(R_VENTANA, 207) + ' A100,100 0 0 1 ' + polar(R_VENTANA, 236) + ' L' + polar(30, 236) + ' A30,30 0 0 0 ' + polar(30, 207) + 'Z"/>' +
        '<path class="cd__reflejo" d="M' + polar(R_VENTANA, 242) + ' A100,100 0 0 1 ' + polar(R_VENTANA, 248) + ' L' + polar(30, 248) + ' A30,30 0 0 0 ' + polar(30, 242) + 'Z"/>' +
        '</g>' +
        '<path class="cd__linea" d="' + circulo(CX, CY, R_VENTANA, 0.3) + '"/>' +
        // Rótulos siguiendo la curva de la tapa (sin marcas reales)
        '<text class="cd__rotulo"><textPath href="#cd-arco-arriba" startOffset="50%" text-anchor="middle">BIMBO SOUND</textPath></text>' +
        '<text class="cd__rotulo cd__rotulo--peque"><textPath href="#cd-arco-abajo" startOffset="50%" text-anchor="middle">ANTI-SKIP</textPath></text>' +
        // Pantalla
        '<path class="cd__pantalla" d="' + pastilla(LCD.x, LCD.y, LCD.an, LCD.al, 6) + '"/>' +
        '<path class="cd__cristal" d="' + pastilla(LCD.x, LCD.y, LCD.an - 7, LCD.al - 7, 3) + '"/>' +
        '<path class="cd__sonando" d="M' + (LCD.x - 35) + ',' + (LCD.y - 3.5) + 'v7l5.5,-3.5z"/>' +
        '<path class="cd__lcd" id="cd-lcd"/>' +
        botones +
      '</svg>';

    // Zonas táctiles reales (44 × 44 px) encima de los botones dibujados
    var nombres = [
      ['dj.anterior', 'Canción anterior'], ['dj.play', 'Reproducir o pausar'],
      ['dj.stop', 'Parar'], ['dj.siguiente', 'Canción siguiente']
    ];
    BOTONES.forEach(function (p, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cd__tocar';
      b.style.left = (p.x / ANCHO * 100) + '%';
      b.style.top = (p.y / ALTO * 100) + '%';
      b.setAttribute('aria-label', T(nombres[i][0], nombres[i][1]));
      b.dataset.boton = i;
      cd.appendChild(b);
    });
  }
  dibujarReproductor();

  // Números de la pantalla, de siete segmentos como los de entonces
  //   a arriba · b, c derecha · d abajo · e, f izquierda · g centro
  var SEGMENTOS = {
    a: 'M1.2,0H5.8', b: 'M7,1.2V5.3', c: 'M7,7.7V11.8', d: 'M1.2,13H5.8',
    e: 'M0,7.7V11.8', f: 'M0,1.2V5.3', g: 'M1.2,6.5H5.8'
  };
  var CIFRAS = {
    0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc',
    8: 'abcdefg', 9: 'abcdfg', '-': 'g', F: 'aefg', I: 'bc', N: 'abcef'
  };
  function trazarLcd(texto) {
    var x = 0, d = '';
    function mover(s, dx) { return s.replace(/M([\d.]+),([\d.]+)/, function (_, a, b) { return 'M' + r1(+a + dx) + ',' + b; }).replace(/H([\d.]+)/, function (_, a) { return 'H' + r1(+a + dx); }); }
    texto.split('').forEach(function (c) {
      if (c === ' ') { x += 4; return; }
      if (c === ':') { d += 'M' + r1(x + 0.5) + ',4v.4M' + r1(x + 0.5) + ',9v.4'; x += 4.5; return; }
      (CIFRAS[c] || '').split('').forEach(function (s) { d += mover(SEGMENTOS[s], x); });
      x += 11;
    });
    lcd.setAttribute('d', d);
    // centrado en el hueco que deja el triángulo de "sonando"
    lcd.setAttribute('transform', 'translate(' + r1(LCD.x + 5 - (x - 4) * 0.45) + ',' + r1(LCD.y - 5.85) + ') scale(0.9)');
  }

  var lcd = $('cd-lcd');
  var giro = $('cd-giro');
  var mov = $('cd-mov');
  var portada = $('cd-portada');

  /* ---------------------------------------------------------------
     El clic mecánico de los botones (un golpe de ruido muy corto)
     --------------------------------------------------------------- */
  var contextoAudio = null;
  function clic() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      contextoAudio = contextoAudio || new AC();
      var c = contextoAudio;
      if (c.state === 'suspended') c.resume();
      var largo = Math.floor(c.sampleRate * 0.02);
      var buffer = c.createBuffer(1, largo, c.sampleRate);
      var datos = buffer.getChannelData(0);
      for (var i = 0; i < largo; i++) datos[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / largo, 3);
      var fuente = c.createBufferSource();
      fuente.buffer = buffer;
      var filtro = c.createBiquadFilter();
      filtro.type = 'highpass';
      filtro.frequency.value = 1800;
      var volumen = c.createGain();
      volumen.gain.value = 0.05;
      fuente.connect(filtro); filtro.connect(volumen); volumen.connect(c.destination);
      fuente.start();
    } catch (e) {}
  }

  /* ---------------------------------------------------------------
     2. AUDIO Y GIRO DEL DISCO
     --------------------------------------------------------------- */
  var audio = new Audio();
  audio.preload = 'none';

  var lista = [];          // canciones de la lista actual (resultados o pedidas)
  var indice = -1;         // canción cargada dentro de esa lista
  var actual = null;       // canción cargada

  function dosCifras(n) { return n < 10 ? '0' + n : '' + n; }
  function tiempo(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + dosCifras(s % 60); }
  function pintarLcd(texto) {
    trazarLcd(texto != null ? texto : actual ? dosCifras(indice + 1) + ' ' + tiempo(audio.currentTime) : '--:--');
  }
  pintarLcd();
  audio.addEventListener('timeupdate', function () { pintarLcd(); });

  // El disco gira con la Web Animations API; arranca y para despacio
  var giroAnim = null, rampa = null;
  function velocidad(objetivo, alTerminar) {
    if (reducir || !giro.animate) { if (alTerminar) alTerminar(); return; }
    if (!giroAnim) {
      giroAnim = giro.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }],
        { duration: 1800, iterations: Infinity });
      giroAnim.playbackRate = 0;
    }
    cancelAnimationFrame(rampa);
    var desde = giroAnim.playbackRate, inicio = performance.now();
    (function paso(ahora) {
      var t = Math.min(1, (ahora - inicio) / 600);
      var v = desde + (objetivo - desde) * (t * (2 - t));
      giroAnim.playbackRate = Math.max(0.0001, v);
      if (t < 1) rampa = requestAnimationFrame(paso);
      else if (alTerminar) alTerminar();
    })(inicio);
  }

  function reproducir() {
    if (!actual || !audio.getAttribute('src')) return;
    var promesa = audio.play();
    if (promesa && promesa.catch) promesa.catch(function () {});
  }
  audio.addEventListener('play', function () { cd.classList.add('cd--sonando'); velocidad(1); });
  audio.addEventListener('pause', function () { cd.classList.remove('cd--sonando'); velocidad(0); });
  audio.addEventListener('ended', function () {
    if (audio.src === SILENCIO) return;
    cd.classList.remove('cd--sonando');
    velocidad(0); pintarLcd('FIN');
  });

  function pausar() { if (!audio.paused) audio.pause(); }
  function parar() {
    pausar();
    try { audio.currentTime = 0; } catch (e) {}
    pintarLcd();
  }

  // No suena nada si el invitado se va de la sección o de la pestaña
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { if (!e[0].isIntersecting) pausar(); }).observe(seccion);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) pausar(); });

  /* ---------------------------------------------------------------
     Cargar una canción en el reproductor (y que suene)
     --------------------------------------------------------------- */
  function portadaGrande(c) {
    if (c.portada) return c.portada;
    return (c.artworkUrl100 || '')
      .replace(/\/\d+x\d+bb\./, '/300x300bb.')                 // iTunes
      .replace(/\/(?:56|120|250)x(?:56|120|250)-/, '/500x500-');  // Deezer
  }

  // Un instante de silencio: al tocar una canción de la lista se pone
  // a sonar enseguida (dentro del toque) para que el iPhone deje luego
  // reproducir el fragmento renovado
  var SILENCIO = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

  var pedidas = [];
  try { pedidas = JSON.parse(localStorage.getItem('boda-dj-pedidas') || '[]') || []; } catch (e) {}
  function guardarPedida(id) {
    if (pedidas.indexOf(id) < 0) pedidas.push(id);
    try { localStorage.setItem('boda-dj-pedidas', JSON.stringify(pedidas)); } catch (e) {}
  }

  function estadoBotonPedir(yaPedida) {
    botonPedir.disabled = !!yaPedida;
    botonPedir.textContent = yaPedida ? T('dj.pedida', '¡Pedida!') : T('dj.pedir', 'Pedírsela al DJ');
  }

  function decir(texto) {
    mensaje.textContent = texto || '';
    mensaje.classList.toggle('dj__mensaje--visible', !!texto);
    recalcular();
  }

  function cargar(nuevaLista, i, opciones) {
    var c = nuevaLista[i];
    if (!c) return;
    var habia = !!actual;
    lista = nuevaLista;
    indice = i;
    actual = c;
    pausar();

    function ponerDisco() {
      portada.setAttribute('href', portadaGrande(c));
      pintarLcd();
    }

    // El disco anterior sale de lado; el nuevo cae (1,06 → 1)
    if (!reducir && mov.animate) {
      if (habia) {
        mov.animate([{ transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(-190px)', opacity: 0 }],
          { duration: 260, easing: 'ease-in' }).onfinish = function () {
          ponerDisco();
          mov.animate([{ transform: 'scale(1.06)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }],
            { duration: 320, easing: 'cubic-bezier(.2,.8,.3,1)' });
        };
      } else {
        ponerDisco();
        mov.animate([{ transform: 'scale(1.06)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }],
          { duration: 320, easing: 'cubic-bezier(.2,.8,.3,1)' });
      }
    } else {
      ponerDisco();
    }
    // Que suene (la orden se da dentro del toque del invitado)
    var caducada = c.pedida && /^dz/.test(String(c.trackId)) &&
      !(c.renovada && Date.now() - c.renovada < 30 * 60 * 1000);
    if (caducada) {
      audio.src = SILENCIO;
      reproducir();
      renovarFragmento(c).then(function () {
        if (actual !== c) return;
        audio.src = c.previewUrl;
        portada.setAttribute('href', portadaGrande(c));
        reproducir();
      }, function () {
        if (actual !== c) return;
        pausar();
        decir(T('dj.error', 'Se me ha enredado el cable de los cascos. Prueba otra vez.'));
      });
    } else {
      audio.src = c.previewUrl || '';
      reproducir();
    }

    tituloCancion.textContent = c.trackName || '';
    artistaCancion.textContent = c.artistName || '';
    cancion.hidden = false;
    filaPedir.hidden = window.FASE_DIA === 'despues';
    estadoBotonPedir((opciones && opciones.pedida) || pedidas.indexOf(String(c.trackId)) >= 0);
    decir('');

    // Elegida la canción, los resultados se recogen (el reproductor queda
    // justo debajo del buscador) y se acerca el reproductor con su botón
    if (opciones && opciones.acercar) {
      listaResultados.innerHTML = '';
      cd.scrollIntoView({ behavior: reducir ? 'auto' : 'smooth', block: 'start' });
    }
    recalcular();
  }

  // Botones del reproductor
  cd.addEventListener('pointerdown', function (e) {
    var b = e.target.closest('.cd__tocar');
    if (!b) return;
    var tecla = $('cd-b' + b.dataset.boton);
    tecla.classList.add('cd__boton--abajo');
    setTimeout(function () { tecla.classList.remove('cd__boton--abajo'); }, 140);
  });
  cd.addEventListener('click', function (e) {
    var b = e.target.closest('.cd__tocar');
    if (!b) return;
    clic();
    var n = +b.dataset.boton;
    if (!actual) { campo.focus(); return; }   // sin canción: al buscador
    if (n === 1) { if (audio.paused) reproducir(); else pausar(); }
    else if (n === 2) parar();
    else if (lista.length) {
      var j = indice + (n === 0 ? -1 : 1);
      if (j >= 0 && j < lista.length) cargar(lista, j, { pedida: lista[j].pedida });
    }
  });

  /* ---------------------------------------------------------------
     3. EL BUSCADOR (Deezer)
     --------------------------------------------------------------- */
  var resultados = [];
  var espera = null;
  var falloBusqueda = $('dj-fallo');
  var lupa = $('dj-lupa');
  lupa.setAttribute('aria-label', T('dj.buscar', 'Buscar'));
  var busquedaActual = 0;     // cada búsqueda lleva un número; solo vale la última
  var cache = {};             // resultados ya buscados, por texto
  var buscando = $('dj-buscando');
  buscando.textContent = T('dj.buscando', 'Buscando…');

  function esActual(n) { return n === busquedaActual; }

  var cancelarIntento = null;   // corta el intento en marcha (JSONP o fetch)
  var numeroJsonp = 0;

  // JSONP: un <script> con un nombre de función único (sin fetch ni CORS)
  function pedirJsonp(url, cancelable) {
    return new Promise(function (resolver, rechazar) {
      var nombre = 'bodaDJ_' + Date.now().toString(36) + '_' + (++numeroJsonp);
      var script = document.createElement('script');
      var terminado = false;
      var reloj;
      function limpiar() {
        terminado = true;
        clearTimeout(reloj);
        if (script.parentNode) script.parentNode.removeChild(script);
        // si la respuesta llega tarde, que no dé error y se borre sola
        window[nombre] = function () { try { delete window[nombre]; } catch (e) { window[nombre] = undefined; } };
      }
      function fallar(nombreError, msg) {
        if (terminado) return;
        limpiar();
        var err = new Error(msg);
        err.name = nombreError;
        rechazar(err);
      }
      window[nombre] = function (datos) {
        if (terminado) return;
        limpiar();
        try { delete window[nombre]; } catch (e) { window[nombre] = undefined; }
        resolver(datos);
      };
      script.onerror = function () {
        fallar('ScriptError', 'no se pudo cargar el script');
        try { delete window[nombre]; } catch (e) { window[nombre] = undefined; }
      };
      reloj = setTimeout(function () { fallar('TimeoutError', 'sin respuesta en 6 s'); }, 6000);
      if (cancelable !== false) cancelarIntento = function () { fallar('AbortError', 'búsqueda cancelada'); };
      script.src = url + '&callback=' + nombre;
      script.async = true;
      document.head.appendChild(script);
    });
  }

  // Deezer → el formato interno de la canción. El id lleva delante «dz»,
  // igual que en la hoja, para distinguirlo de las antiguas de iTunes.
  function desdeDeezer(t) {
    var album = t.album || {};
    return {
      trackId: 'dz' + t.id,
      trackName: t.title || '',
      artistName: (t.artist && t.artist.name) || '',
      previewUrl: t.preview || '',
      artworkUrl100: album.cover_medium || '',
      portada: album.cover_big || album.cover_medium || ''
    };
  }

  function errorDeezer(datos) {
    var e = new Error((datos.error.type || '') + ' ' + (datos.error.message || ''));
    e.name = 'DeezerError';
    return e;
  }

  // Búsqueda en Deezer por JSONP, con un reintento. Si la búsqueda deja
  // de ser la última, la promesa se queda sin resolver: ni se reintenta
  // ni se avisa.
  function pedirDeezer(texto, n) {
    var url = 'https://api.deezer.com/search?q=' + encodeURIComponent(texto) + '&limit=8&output=jsonp';
    var parada = new Promise(function () {});
    function probar(k) {
      if (!esActual(n)) return parada;
      return pedirJsonp(url).then(function (datos) {
        if (datos && datos.error) throw errorDeezer(datos);
        var lista = datos && datos.data;
        if (!Array.isArray(lista)) { var e = new Error('respuesta sin data'); e.name = 'FormatoError'; throw e; }
        return esActual(n) ? lista : parada;
      }).catch(function (err) {
        if (err === parada) return parada;
        if (!esActual(n)) return parada;
        if (k < 1) return probar(k + 1);
        throw err;
      });
    }
    return probar(0);
  }

  // Los fragmentos de Deezer caducan en unas horas: antes de que suene
  // una canción de la lista, se pide su fragmento nuevo
  function renovarFragmento(c) {
    var id = String(c.trackId).replace(/^dz/, '');
    return pedirJsonp('https://api.deezer.com/track/' + encodeURIComponent(id) + '?output=jsonp', false)
      .then(function (t) {
        if (!t || t.error) throw t && t.error ? errorDeezer(t) : new Error('sin datos');
        if (!t.preview) { var e = new Error('sin fragmento'); e.name = 'FormatoError'; throw e; }
        c.previewUrl = t.preview;
        var nueva = desdeDeezer(t);
        if (nueva.portada) { c.portada = nueva.portada; c.artworkUrl100 = nueva.artworkUrl100; }
        c.renovada = Date.now();
        return c;
      });
  }

  function filaCancion(c, i, enLista) {
    var li = document.createElement('li');
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'dj__fila';
    if (!enLista && c.artworkUrl100) {
      var img = document.createElement('img');
      img.src = c.artworkUrl100;
      img.alt = '';
      img.loading = 'lazy';
      img.width = 44; img.height = 44;
      b.appendChild(img);
    }
    var texto = document.createElement('span');
    texto.className = 'dj__fila-texto';
    var t = document.createElement('span');
    t.className = 'dj__fila-titulo';
    t.textContent = enLista ? (c.trackName + ' — ' + c.artistName) : c.trackName;
    texto.appendChild(t);
    if (!enLista) {
      var a = document.createElement('span');
      a.className = 'etiqueta';
      a.textContent = c.artistName;
      texto.appendChild(a);
    }
    b.appendChild(texto);
    if (enLista && c.veces > 1) {
      var v = document.createElement('span');
      v.className = 'bimbo bimbo--en-linea dj__veces';
      v.textContent = '×' + c.veces;
      b.appendChild(v);
    }
    b.addEventListener('click', function () {
      clic();
      campo.blur();   // cierra el teclado del móvil
      cargar(enLista ? canciones : resultados, i, { pedida: enLista, acercar: true });
    });
    li.appendChild(b);
    return li;
  }

  function pintarResultados() {
    listaResultados.innerHTML = '';
    resultados.forEach(function (c, i) { listaResultados.appendChild(filaCancion(c, i, false)); });
    recalcular();
  }

  function mostrarResultados(lista) {
    resultados = lista;
    sinResultados.hidden = resultados.length > 0;
    pintarResultados();
  }

  function buscar() {
    var texto = campo.value.trim();
    var clave = texto.toLowerCase();
    var n = ++busquedaActual;
    if (cancelarIntento) { cancelarIntento(); cancelarIntento = null; }
    decir('');
    falloBusqueda.hidden = true;
    buscando.hidden = true;
    if (texto.length < 2) {
      sinResultados.hidden = true;
      resultados = [];
      pintarResultados();
      return;
    }
    if (cache[clave]) { mostrarResultados(cache[clave]); return; }
    buscando.hidden = false;
    pedirDeezer(texto, n).then(function (datos) {
      buscando.hidden = true;
      var lista = datos.map(desdeDeezer).filter(function (c) { return c.previewUrl; }).slice(0, 8);
      cache[clave] = lista;
      mostrarResultados(lista);
    }).catch(function () {
      buscando.hidden = true;
      sinResultados.hidden = true;
      resultados = [];
      pintarResultados();
      falloBusqueda.hidden = false;
      recalcular();
    });
  }

  campo.addEventListener('input', function () {
    clearTimeout(espera);
    espera = setTimeout(buscar, 500);
  });
  campo.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); clearTimeout(espera); buscar(); campo.blur(); }
  });
  // La lupa: busca lo escrito o, si no hay nada, lleva al campo
  lupa.addEventListener('click', function () {
    if (campo.value.trim().length < 2) { campo.focus(); return; }
    clearTimeout(espera);
    buscar();
    campo.blur();
  });

  /* Mientras nadie escribe, el campo va tecleando ejemplos solo: así se
     entiende sin explicaciones que ahí se escriben canciones. Se para al
     tocarlo, si la sección no se ve o con "reducir movimiento". */
  var EJEMPLOS = ['Estopa', 'Dancing Queen', 'Rosalía', 'Paquito el Chocolatero', 'Los Delinqüentes'];
  var fijo = campo.placeholder;
  var relojEjemplos = null, ejemplo = 0, letras = 0, borrando = false;
  function teclear() {
    var texto = EJEMPLOS[ejemplo];
    letras += borrando ? -1 : 1;
    campo.placeholder = texto.slice(0, letras) + '|';
    var pausa = borrando ? 40 : 95;
    if (!borrando && letras === texto.length) { borrando = true; pausa = 1700; }
    else if (borrando && letras === 0) { borrando = false; ejemplo = (ejemplo + 1) % EJEMPLOS.length; pausa = 450; }
    relojEjemplos = setTimeout(teclear, pausa);
  }
  function ejemplos(encender) {
    clearTimeout(relojEjemplos);
    relojEjemplos = null;
    if (encender && document.activeElement !== campo) relojEjemplos = setTimeout(teclear, 500);
    else { letras = 0; borrando = false; campo.placeholder = fijo; }
  }
  if (!reducir && 'IntersectionObserver' in window) {
    var aLaVista = false;
    new IntersectionObserver(function (e) { aLaVista = e[0].isIntersecting; ejemplos(aLaVista); }).observe(campo);
    campo.addEventListener('focus', function () { ejemplos(false); });
    campo.addEventListener('blur', function () { ejemplos(aLaVista); });
  }

  // Que el teclado del móvil no tape el campo
  campo.addEventListener('focus', function () {
    setTimeout(function () { campo.scrollIntoView({ block: 'center', behavior: reducir ? 'auto' : 'smooth' }); }, 350);
  });

  /* ---------------------------------------------------------------
     4. PEDIR LA CANCIÓN (solo el número de la canción)
     --------------------------------------------------------------- */
  botonPedir.addEventListener('click', function () {
    if (!actual) return;
    var c = actual, id = String(c.trackId);
    var esDeezer = /^dz/.test(id);
    var cuerpo = esDeezer ? { fuente: 'deezer', id: id.slice(2) } : { id: id };
    botonPedir.disabled = true;
    botonPedir.textContent = T('dj.enviando', 'Apuntando…');

    function fallo() {
      estadoBotonPedir(false);
      decir(T('dj.error', 'Se me ha enredado el cable de los cascos. Prueba otra vez.'));
    }
    if (!URL_DJ) { setTimeout(fallo, 500); return; }

    var ac = new AbortController();
    var reloj = setTimeout(function () { ac.abort(); }, 15000);
    fetch(URL_DJ, {
      method: 'POST',
      // text/plain: así no hay consulta previa (CORS) con Apps Script
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(cuerpo),
      signal: ac.signal
    }).then(function (r) { return r.json(); }).then(function (res) {
      clearTimeout(reloj);
      if (!res || !res.ok) { fallo(); return; }
      guardarPedida(id);
      campo.value = '';   // listo para pedir otra
      if (actual === c) estadoBotonPedir(true);
      if (res.repetida) {
        decir(T('dj.repetida', 'Esa ya la había pedido alguien. Ya van {N}.').replace('{N}', res.veces));
      } else {
        decir(T('dj.exito', 'Apuntada. Si no suena, la culpa es del DJ, no mía.'));
      }
      cargarLista();
    }).catch(function () { clearTimeout(reloj); fallo(); });
  });

  /* ---------------------------------------------------------------
     5. LA LISTA "YA HAN PEDIDO"
     --------------------------------------------------------------- */
  var canciones = [];

  function pintarLista() {
    var n = canciones.length;
    var despues = window.FASE_DIA === 'despues';
    var clave = (despues ? 'dj.lista.despues' : 'dj.lista') + (n === 1 ? '1' : '');
    var porDefecto = despues
      ? (n === 1 ? 'Lo que pedisteis · 1 canción' : 'Lo que pedisteis · {N} canciones')
      : (n === 1 ? 'Ya han pedido · 1 canción' : 'Ya han pedido · {N} canciones');
    tituloLista.textContent = T(clave, porDefecto).replace('{N}', n);
    listaPedidas.innerHTML = '';
    canciones.forEach(function (c, i) { listaPedidas.appendChild(filaCancion(c, i, true)); });
    listaVacia.hidden = n > 0;
    recalcular();
  }

  var cargando = false;
  function cargarLista() {
    if (!URL_DJ) { canciones = []; pintarLista(); return; }
    if (cargando) return;
    cargando = true;
    var ac = new AbortController();
    var reloj = setTimeout(function () { ac.abort(); }, 15000);
    fetch(URL_DJ, { signal: ac.signal }).then(function (r) { return r.json(); }).then(function (res) {
      clearTimeout(reloj);
      cargando = false;
      if (!res || !res.ok || !Array.isArray(res.canciones)) return;
      canciones = res.canciones.map(function (f) {
        return {
          trackId: String(f.id), trackName: f.titulo || '', artistName: f.artista || '',
          previewUrl: f.preview || '', artworkUrl100: f.portada || '', veces: +f.veces || 1, pedida: true
        };
      });
      pintarLista();
    }).catch(function () { clearTimeout(reloj); cargando = false; });
  }

  // Se pide cuando la sección se acerca a la pantalla (no al cargar)
  pintarLista();
  if ('IntersectionObserver' in window) {
    var cerca = new IntersectionObserver(function (e) {
      if (e[0].isIntersecting) { cerca.disconnect(); cargarLista(); }
    }, { rootMargin: '600px 0px' });
    cerca.observe(seccion);
  } else {
    cargarLista();
  }
  desplegable.addEventListener('toggle', function () {
    if (desplegable.open) cargarLista();
    recalcular();
  });

  /* ---------------------------------------------------------------
     6. DESPUÉS DE LA BODA (desde el domingo 23/05/2027)
     --------------------------------------------------------------- */
  function segunElDia() {
    var despues = window.FASE_DIA === 'despues';
    buscador.hidden = despues;
    $('dj-intro').hidden = despues;
    $('dj-despues').hidden = !despues;
    if (despues) { filaPedir.hidden = true; desplegable.open = true; }
    pintarLista();
  }
  segunElDia();
  document.addEventListener('dia:cambio', segunElDia);
})();
