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
     viewBox 340 × 300: cuerpo casi redondo, bisagra arriba, tapa con
     ventana redonda (se ve el disco), pantalla LCD y cuatro botones
     en el borde delantero, y el cable de los cascos por la derecha.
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

  // Círculo (o "casi círculo", con exponente > 2) con temblor de mano
  function forma(cx, cy, a, b, exponente, puntos, temblor) {
    var p = [];
    for (var i = 0; i < puntos; i++) {
      var t = i / puntos * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      var k = 2 / exponente;
      var x = Math.sign(c) * Math.pow(Math.abs(c), k), y = Math.sign(s) * Math.pow(Math.abs(s), k);
      p.push({ x: cx + a * x + azar() * temblor, y: cy + b * y + azar() * temblor });
    }
    return cerrada(p);
  }
  function circulo(cx, cy, r, temblor) { return forma(cx, cy, r, r, 2, 18, temblor); }

  // Línea con un poco de temblor (pasando por puntos intermedios)
  function linea(x1, y1, x2, y2, temblor) {
    var mx = (x1 + x2) / 2 + azar() * temblor, my = (y1 + y2) / 2 + azar() * temblor;
    return 'M' + r1(x1) + ',' + r1(y1) + ' Q' + r1(mx) + ',' + r1(my) + ' ' + r1(x2) + ',' + r1(y2);
  }

  var CX = 160, CY = 124, R_VENTANA = 80;          // ventana de la tapa
  var BOTONES_X = [91, 137, 183, 229], BOTONES_Y = 266;

  function dibujarReproductor() {
    var surcos = '';
    [30, 42, 54, 66].forEach(function (r) {
      surcos += '<path class="cd__surco" d="' + circulo(CX, CY, r, 0.5) + '"/>';
    });
    var iconos = [
      // anterior |◀◀   play/pausa ▶‖   stop ■   siguiente ▶▶|
      'M-5,-5 L-5,5 M5,-5 L-2,0 L5,5 Z',
      'M-6,-5 L-6,5 L1,0 Z M4,-5 L4,5 M7,-5 L7,5',
      'M-4.5,-4.5 L4.5,-4.5 L4.5,4.5 L-4.5,4.5 Z',
      'M5,-5 L5,5 M-5,-5 L2,0 L-5,5 Z'
    ];
    var botones = BOTONES_X.map(function (x, i) {
      return '<g class="cd__boton" id="cd-b' + i + '" transform="translate(' + x + ',' + BOTONES_Y + ')">' +
        '<path class="cd__tecla" d="' + forma(0, 0, 16, 9, 4, 12, 0.5) + '"/>' +
        '<path class="cd__icono" d="' + iconos[i] + '"/></g>';
    }).join('');

    cd.innerHTML =
      '<svg class="cd__dibujo" viewBox="0 0 340 300" aria-hidden="true" focusable="false">' +
        '<defs><clipPath id="cd-ventana"><circle cx="' + CX + '" cy="' + CY + '" r="' + (R_VENTANA - 2) + '"/></clipPath>' +
        '<clipPath id="cd-recorte"><circle cx="' + CX + '" cy="' + CY + '" r="72"/></clipPath></defs>' +
        // Cable de los cascos, enrollado
        '<path class="cd__linea" d="M298,196 C316,198 328,214 320,228 C312,242 292,238 296,224 C300,210 324,214 328,232 C332,250 312,262 304,250 C296,238 318,232 328,250 C336,264 334,282 330,298"/>' +
        // Cuerpo y bisagra
        '<path class="cd__cuerpo" d="' + forma(160, 148, 148, 132, 2.6, 28, 0.8) + '"/>' +
        '<path class="cd__linea" d="' + forma(160, 16, 38, 7, 4, 12, 0.4) + '"/>' +
        '<path class="cd__linea" d="' + linea(132, 16, 188, 16, 0.6) + '"/>' +
        // Borde delantero
        '<path class="cd__linea" d="' + linea(28, 226, 292, 226, 3) + '"/>' +
        // Ventana con el disco dentro
        '<g clip-path="url(#cd-ventana)"><g class="cd__mov" id="cd-mov"><g class="cd__giro" id="cd-giro">' +
          '<path class="cd__disco" d="' + circulo(CX, CY, 76, 0.4) + '"/>' +
          '<image class="cd__portada" id="cd-portada" x="' + (CX - 72) + '" y="' + (CY - 72) + '" width="144" height="144" ' +
            'clip-path="url(#cd-recorte)" filter="url(#dj-duotono)" preserveAspectRatio="xMidYMid slice"/>' +
          surcos +
          '<path class="cd__brillo" d="M' + (CX - 52) + ',' + (CY - 30) + ' Q' + (CX - 40) + ',' + (CY - 52) + ' ' + (CX - 18) + ',' + (CY - 60) + '"/>' +
          '<path class="cd__agujero" d="' + circulo(CX, CY, 13, 0.3) + '"/>' +
        '</g></g></g>' +
        '<path class="cd__linea" d="' + circulo(CX, CY, R_VENTANA, 0.6) + '"/>' +
        '<path class="cd__eje" d="' + circulo(CX, CY, 5, 0.2) + '"/>' +
        // Rótulos de la tapa (sin marcas reales)
        '<text class="cd__rotulo" x="' + CX + '" y="216" text-anchor="middle">BIMBO SOUND</text>' +
        '<text class="cd__rotulo cd__rotulo--peque" x="58" y="198" text-anchor="middle">ANTI-SKIP</text>' +
        // Pantalla LCD
        '<path class="cd__linea" d="' + forma(170, 241, 40, 10, 5, 14, 0.4) + '"/>' +
        '<text class="cd__lcd" id="cd-lcd" x="170" y="245" text-anchor="middle">--:--</text>' +
        botones +
      '</svg>';

    // Zonas táctiles reales (44 × 44 px) encima de los botones dibujados
    var nombres = [
      ['dj.anterior', 'Canción anterior'], ['dj.play', 'Reproducir o pausar'],
      ['dj.stop', 'Parar'], ['dj.siguiente', 'Canción siguiente']
    ];
    BOTONES_X.forEach(function (x, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cd__tocar';
      b.style.left = (x / 340 * 100) + '%';
      b.style.top = (BOTONES_Y / 300 * 100) + '%';
      b.setAttribute('aria-label', T(nombres[i][0], nombres[i][1]));
      b.dataset.boton = i;
      cd.appendChild(b);
    });
  }
  dibujarReproductor();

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
    if (texto != null) { lcd.textContent = texto; return; }
    lcd.textContent = actual ? dosCifras(indice + 1) + '  ' + tiempo(audio.currentTime) : '--:--';
  }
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
  audio.addEventListener('play', function () { velocidad(1); });
  audio.addEventListener('pause', function () { velocidad(0); });
  audio.addEventListener('ended', function () {
    if (audio.src === SILENCIO) return;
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

    // Si el reproductor no se ve, lo acercamos
    var caja = cd.getBoundingClientRect();
    if (opciones && opciones.acercar && (caja.top < 0 || caja.bottom > window.innerHeight)) {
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
  var busquedaActual = 0;     // cada búsqueda lleva un número; solo vale la última
  var cache = {};             // resultados ya buscados, por texto
  var buscando = $('dj-buscando');
  buscando.textContent = T('dj.buscando', 'Buscando…');

  function esActual(n) { return n === busquedaActual; }

  // Modo diagnóstico: ?debug=dj muestra cada intento bajo el buscador
  var depurar = /(^|[?&])debug=dj(&|$)/.test(window.location.search);
  var cajaDebug = null;
  if (depurar) {
    cajaDebug = document.createElement('ol');
    cajaDebug.className = 'dj__debug';
    $('dj-buscador').appendChild(cajaDebug);
  }
  function anotar(texto) {
    if (!cajaDebug) return;
    var li = document.createElement('li');
    li.textContent = texto;
    cajaDebug.insertBefore(li, cajaDebug.firstChild);
    while (cajaDebug.children.length > 15) cajaDebug.removeChild(cajaDebug.lastChild);
  }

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
    var intentos = ['deezer', 'deezer (reintento)'];
    var parada = new Promise(function () {});
    function probar(k) {
      if (!esActual(n)) return parada;
      var t0 = Date.now();
      return pedirJsonp(url).then(function (datos) {
        if (datos && datos.error) throw errorDeezer(datos);
        var lista = datos && datos.data;
        if (!Array.isArray(lista)) { var e = new Error('respuesta sin data'); e.name = 'FormatoError'; throw e; }
        anotar('«' + texto + '» ' + intentos[k] + ': bien, ' + lista.length + ' resultados · ' + (Date.now() - t0) + ' ms');
        return esActual(n) ? lista : parada;
      }).catch(function (err) {
        if (err === parada) return parada;
        anotar('«' + texto + '» ' + intentos[k] + ': ' + (err && err.name) + ': ' + (err && err.message) +
          ' · ' + (Date.now() - t0) + ' ms');
        if (!esActual(n)) return parada;
        if (k + 1 < intentos.length) return probar(k + 1);
        throw err;
      });
    }
    return probar(0);
  }

  // Los fragmentos de Deezer caducan en unas horas: antes de que suene
  // una canción de la lista, se pide su fragmento nuevo
  function renovarFragmento(c) {
    var id = String(c.trackId).replace(/^dz/, '');
    var t0 = Date.now();
    return pedirJsonp('https://api.deezer.com/track/' + encodeURIComponent(id) + '?output=jsonp', false)
      .then(function (t) {
        if (!t || t.error) throw t && t.error ? errorDeezer(t) : new Error('sin datos');
        if (!t.preview) { var e = new Error('sin fragmento'); e.name = 'FormatoError'; throw e; }
        c.previewUrl = t.preview;
        var nueva = desdeDeezer(t);
        if (nueva.portada) { c.portada = nueva.portada; c.artworkUrl100 = nueva.artworkUrl100; }
        c.renovada = Date.now();
        anotar('fragmento ' + c.trackId + ': bien · ' + (Date.now() - t0) + ' ms');
        return c;
      }, function (err) {
        anotar('fragmento ' + c.trackId + ': ' + (err && err.name) + ': ' + (err && err.message) +
          ' · ' + (Date.now() - t0) + ' ms');
        throw err;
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
      decir(T('dj.error', 'Se me ha enredado el cable de los cascos. Prueba otra vez.'));
    });
  }

  campo.addEventListener('input', function () {
    clearTimeout(espera);
    espera = setTimeout(buscar, 500);
  });
  campo.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); clearTimeout(espera); buscar(); campo.blur(); }
  });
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
