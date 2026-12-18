/* =================================================================
   Invitación de boda · lógica de la página
   1. Invitado personalizado (?i=CODIGO)
   2. Ilustraciones (WebP con PNG de respaldo; ocultas si no existen)
   3. Aparición del contenido (una vez, al entrar en pantalla)
   4. Cuenta atrás
   5. Añadir al calendario (.ics y Google Calendar)
   6. Copiar el código del hotel
   7. Botones pendientes (subir fotos, fase 6)
   8. Enlaces a una sección
   9. Datos: apilar si una palabra no cabe
   ================================================================= */

(function () {
  'use strict';

  /* ---------------------------------------------------------------
     1. VERSIÓN DEL INVITADO E IDIOMA
     js/idioma.js ya ha leído el código (?i=CODIGO). Aquí se ponen
     los textos en spanglish (si toca), el saludo y la preboda.
     --------------------------------------------------------------- */
  // La versión (y el idioma) ya se eligió en js/idioma.js, en el <head>
  var invitado = window.INVITADO_ACTUAL ||
    { saludo: '¡Hola, amigos!', preboda: false, idioma: 'es' };

  // Textos en spanglish (si toca), antes de que se vea nada
  if (window.traducirPagina) window.traducirPagina();

  // Saludo de la portada
  var saludo = document.getElementById('saludo');
  if (saludo && invitado.saludo) saludo.textContent = invitado.saludo;

  // Preboda: solo visible si al invitado le corresponde
  var preboda = document.getElementById('preboda');
  if (preboda) {
    preboda.hidden = invitado.preboda !== true;
  }

  /* ---------------------------------------------------------------
     2. ILUSTRACIONES
     Cada <figure class="ilustracion" data-archivo="img/bimbo/xx.png">
     carga su imagen con <picture>: primero la versión WebP (más
     ligera, mismo nombre con .webp) y el PNG de respaldo. Si el WebP
     no existe pero el PNG sí, se usa el PNG. Si no existe ninguno,
     la figura se oculta: nunca se ve un hueco provisional.
     Así basta con dejar los PNG en la carpeta para que se vean solos.
     Las de SIN_WEBP usan solo el PNG: la de fotos, y la de la fiesta,
     cuyo WebP pesaba más que el PNG.
     Todas se cargan en diferido (loading="lazy": solo cuando el
     invitado se acerca a ellas), salvo la de la portada.
     --------------------------------------------------------------- */
  var figuras = document.querySelectorAll('.ilustracion[data-archivo]');
  var SIN_WEBP = ['img/bimbo/11-fotos.png', 'img/bimbo/07-sigar.png'];

  figuras.forEach(function (figura, n) {
    var archivo = figura.getAttribute('data-archivo');
    var esPortada = n === 0;
    var conWebp = SIN_WEBP.indexOf(archivo) < 0 && /\.png$/i.test(archivo);

    var imagen = document.createElement('img');
    imagen.alt = '';           // decorativa: Bimbo ilustrado
    imagen.decoding = 'async';
    imagen.className = 'cargando';
    // Medidas conocidas (data-ancho / data-alto): la imagen reserva su
    // sitio desde el principio y la página no salta al cargar
    var ancho = figura.getAttribute('data-ancho'), alto = figura.getAttribute('data-alto');
    if (ancho && alto) {
      imagen.width = +ancho;
      imagen.height = +alto;
      imagen.classList.add('con-medidas');
    }
    if (esPortada) {
      imagen.loading = 'eager';
      imagen.setAttribute('fetchpriority', 'high');
    } else {
      imagen.loading = 'lazy';
    }
    imagen.onload = function () {
      // Las de las secciones (no la portada) se "dibujan" con el scroll
      if (!esPortada) ilustracionCargada(figura, imagen, n);
      imagen.classList.remove('cargando');
      // La altura de la sección cambia: recalculamos la correa
      if (window.recalcularCorrea) window.recalcularCorrea();
    };
    imagen.onerror = function () {
      // Falla el WebP: probamos con el PNG; si tampoco está, fuera
      var fuente = figura.querySelector('source');
      if (fuente) {
        fuente.parentNode.removeChild(fuente);
        imagen.removeAttribute('src');
        imagen.src = archivo;
        return;
      }
      figura.hidden = true;
      if (window.recalcularCorrea) window.recalcularCorrea();
    };

    // Primero al documento y después la dirección: si no, el navegador
    // la descargaría al momento sin respetar la carga diferida
    var marco = imagen;
    if (conWebp) {
      marco = document.createElement('picture');
      var fuenteWebp = document.createElement('source');
      fuenteWebp.type = 'image/webp';
      marco.appendChild(fuenteWebp);
      marco.appendChild(imagen);
      figura.appendChild(marco);
      fuenteWebp.srcset = archivo.replace(/\.png$/i, '.webp');
    } else {
      figura.appendChild(imagen);
    }
    imagen.src = archivo;
  });

  /* ---------------------------------------------------------------
     2b. LAS ILUSTRACIONES SE "DIBUJAN" AL APARECER
     Como son PNG, se revelan con una máscara: un único trazo blanco
     muy grueso, a mano alzada (un garabato en zigzag de lado a lado,
     distinto en cada ilustración), que se pinta en ~1,3 s cuando la
     ilustración aparece (apartado 3). Una vez dibujada se queda y se
     quita la máscara. Solo una máscara a la vez: si empieza otra, la
     anterior se completa al momento.
     --------------------------------------------------------------- */
  var mascaraActiva = null;
  var contadorMascaras = 0;
  var NS = 'http://www.w3.org/2000/svg';

  // Curva suave que pasa por todos los puntos
  function curva(p) {
    var d = 'M' + p[0].x.toFixed(1) + ',' + p[0].y.toFixed(1);
    for (var i = 0; i < p.length - 1; i++) {
      var a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
      d += ' C' + (b.x + (c.x - a.x) / 6).toFixed(1) + ',' + (b.y + (c.y - a.y) / 6).toFixed(1) +
        ' ' + (c.x - (e.x - b.x) / 6).toFixed(1) + ',' + (c.y - (e.y - b.y) / 6).toFixed(1) +
        ' ' + c.x.toFixed(1) + ',' + c.y.toFixed(1);
    }
    return d;
  }

  // Garabato que cubre toda la imagen (W × H), con semilla fija
  function garabato(W, H, semilla) {
    var s = (semilla + 1) * 7919 % 2147483647;
    function azar() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    var grosor = Math.round(W * 0.16);
    var fuera = grosor * 0.6;
    var y = -grosor * 0.4;
    var izquierda = true;
    var puntos = [{ x: -fuera, y: y }];
    while (y < H + grosor * 0.5) {
      // Cada pasada baja un poco menos que el grosor: no quedan huecos
      var paso = grosor * (0.56 + azar() * 0.1);
      y += paso;
      puntos.push({ x: W * (0.35 + azar() * 0.3), y: y - paso * (0.47 + azar() * 0.06) });
      puntos.push({ x: izquierda ? W + fuera : -fuera, y: y + (azar() - 0.5) * paso * 0.15 });
      izquierda = !izquierda;
    }
    return { d: curva(puntos), grosor: grosor };
  }

  function dibujar(figura, imagen, semilla) {
    var W = 1000, H = Math.round(1000 * imagen.naturalHeight / imagen.naturalWidth);
    var id = 'mascara-dibujo-' + (++contadorMascaras);
    var g = garabato(W, H, semilla);
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'dibujo');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('aria-hidden', 'true');
    var mascara = document.createElementNS(NS, 'mask');
    mascara.setAttribute('id', id);
    mascara.setAttribute('maskUnits', 'userSpaceOnUse');
    mascara.setAttribute('x', -g.grosor);
    mascara.setAttribute('y', -g.grosor);
    mascara.setAttribute('width', W + 2 * g.grosor);
    mascara.setAttribute('height', H + 2 * g.grosor);
    var trazo = document.createElementNS(NS, 'path');
    trazo.setAttribute('d', g.d);
    trazo.setAttribute('fill', 'none');
    trazo.setAttribute('stroke', '#fff');
    trazo.setAttribute('stroke-width', g.grosor);
    trazo.setAttribute('stroke-linecap', 'round');
    trazo.setAttribute('stroke-linejoin', 'round');
    mascara.appendChild(trazo);
    var defs = document.createElementNS(NS, 'defs');
    defs.appendChild(mascara);
    svg.appendChild(defs);
    var dibujo = document.createElementNS(NS, 'image');
    dibujo.setAttribute('href', imagen.currentSrc || imagen.src);
    dibujo.setAttribute('width', W);
    dibujo.setAttribute('height', H);
    dibujo.setAttribute('preserveAspectRatio', 'none');
    dibujo.setAttribute('mask', 'url(#' + id + ')');
    svg.appendChild(dibujo);
    figura.appendChild(svg);
    var largo = trazo.getTotalLength();
    trazo.style.strokeDasharray = largo + ' ' + largo;
    trazo.style.strokeDashoffset = largo;

    var terminado = false, inicio = null, DURACION = 1300;
    function terminar() {
      if (terminado) return;
      terminado = true;
      imagen.classList.remove('por-dibujar');
      if (svg.parentNode) svg.parentNode.removeChild(svg);
      if (mascaraActiva === control) mascaraActiva = null;
    }
    var control = { terminar: terminar };
    if (mascaraActiva) mascaraActiva.terminar();
    mascaraActiva = control;

    (function paso(t) {
      if (terminado) return;
      if (inicio === null) inicio = t;
      var x = Math.min(1, (t - inicio) / DURACION);
      var e = x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;   // suave al empezar y acabar
      trazo.style.strokeDashoffset = largo * (1 - e);
      if (x < 1) requestAnimationFrame(paso); else terminar();
    })(performance.now());
  }

  // Lo llama la imagen al cargar (apartado 2)
  function ilustracionCargada(figura, imagen, semilla) {
    figura._imagen = imagen;
    figura._semilla = semilla;
    if (!window.ANIMAR) return;
    if (figura._estado === 'aparecida') {
      // ya tocaba: se dibuja ahora
      imagen.classList.add('por-dibujar');
      dibujar(figura, imagen, semilla);
    } else if (figura._estado !== 'mostrada') {
      // ocupa su sitio, pero aún no se ve
      imagen.classList.add('por-dibujar');
    }
  }

  /* ---------------------------------------------------------------
     3. APARICIÓN DEL CONTENIDO (sobria y una sola vez)
     - Cada bloque (títulos palabra a palabra, textos con fundido y
       subida corta, ilustraciones que se dibujan) aparece UNA vez,
       cuando su parte de arriba entra al 85 % de la pantalla, y nunca
       se vuelve a ocultar. No depende de la correa.
     - Al entrar con # (/dj/, /fotos/) o al recargar a media página,
       todo lo que esté por encima o en pantalla aparece ya mostrado.
     - Solo transform y opacity (en css/estilos.css, "APARICIÓN").
     - Con "reducir movimiento" (o sin GSAP) todo se ve directamente.
     --------------------------------------------------------------- */
  var reducirMovimiento = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var html = document.documentElement;

  window.ANIMAR = !reducirMovimiento && !!window.gsap;
  if (!window.ANIMAR) {
    html.classList.remove('animar');
    window.REVELADO_LISTO = true;
    return;
  }

  // Parte el texto de cada trozo del título en palabras sueltas
  // (cada palabra en su <span class="palabra">, con su retardo)
  function partirEnPalabras(titulo) {
    var n = 0;
    titulo.querySelectorAll('.mano, .caps').forEach(function (trozo) {
      var texto = trozo.textContent;
      trozo.textContent = '';
      texto.split(/(\s+)/).forEach(function (pieza) {
        if (!pieza) return;
        if (/^\s+$/.test(pieza)) {
          trozo.appendChild(document.createTextNode(pieza));
        } else {
          var span = document.createElement('span');
          span.className = 'palabra';
          span.style.setProperty('--n', n++);
          span.textContent = pieza;
          trozo.appendChild(span);
        }
      });
    });
    titulo.classList.add('partido');
  }

  // Bloques que aparecen: títulos, textos (.anima) e ilustraciones
  var pendientes = [];   // { el, tipo, arriba }

  function apuntar(seccion) {
    if (seccion._apuntada) return;
    seccion._apuntada = true;
    var titulo = seccion.querySelector('.titulo');
    if (titulo) {
      partirEnPalabras(titulo);
      pendientes.push({ el: titulo, tipo: 'titulo' });
    }
    seccion.querySelectorAll('.anima, .anima-ilustracion').forEach(function (el) {
      pendientes.push({ el: el, tipo: el.classList.contains('anima-ilustracion') ? 'ilustracion' : 'texto' });
    });
  }

  function mostrar(b, alMomento) {
    var el = b.el;
    if (alMomento) el.classList.add('sin-transicion');
    el.classList.add('visto');
    if (alMomento) {
      void el.offsetWidth;   // aplica el estado final sin transición
      el.classList.remove('sin-transicion');
    }
    if (b.tipo === 'ilustracion' && !el.closest('#portada')) {
      el._estado = alMomento ? 'mostrada' : 'aparecida';
      var img = el._imagen;
      if (img) {
        if (alMomento) img.classList.remove('por-dibujar');
        else dibujar(el, img, el._semilla);
      }
    }
  }

  // Posición (en la página) de cada bloque pendiente: solo se mide al
  // empezar y cuando cambia el alto del contenido, nunca en el scroll
  function medir() {
    var sy = window.pageYOffset;
    pendientes.forEach(function (b) {
      b.oculto = !b.el.offsetParent && !b.el.getClientRects().length;
      b.arriba = b.oculto ? Infinity : b.el.getBoundingClientRect().top + sy;
    });
  }

  var marca = 0;   // a partir de qué altura (en la página) ya toca
  function revisar(alMomento) {
    var sy = window.pageYOffset, alto = window.innerHeight;
    var limite = sy + alto * (alMomento ? 1 : 0.85);
    var quedan = [];
    for (var i = 0; i < pendientes.length; i++) {
      var b = pendientes[i];
      if (window.SOBRE_CERRADO && !alMomento) { quedan.push(b); continue; }
      if (b.arriba < limite) mostrar(b, alMomento || b.arriba < sy - 40);
      else quedan.push(b);
    }
    pendientes = quedan;
  }

  // Estado inicial: lo que ya está a la vista (o por encima), mostrado
  function colocar() {
    document.querySelectorAll('main > .seccion').forEach(function (s) {
      if (!s.hidden) apuntar(s);
    });
    medir();
    revisar(true);
  }

  colocar();
  window.REVELADO_LISTO = true;

  var pedido = false;
  window.addEventListener('scroll', function () {
    if (pedido) return;
    pedido = true;
    requestAnimationFrame(function () { pedido = false; revisar(false); });
  }, { passive: true });

  // Cambia el alto del contenido (imágenes, DJ, "hoy es el día"…):
  // se vuelven a medir las posiciones (con retardo)
  var esperaMedir;
  function remedir() {
    clearTimeout(esperaMedir);
    esperaMedir = setTimeout(function () {
      document.querySelectorAll('main > .seccion').forEach(function (s) {
        if (!s.hidden) apuntar(s);
      });
      medir();
      revisar(false);
    }, 150);
  }
  if ('ResizeObserver' in window) new ResizeObserver(remedir).observe(document.querySelector('main'));
  document.addEventListener('dia:cambio', remedir);
  // Al cargar (el navegador puede haber recolocado el scroll al recargar)
  window.addEventListener('load', function () { medir(); revisar(true); });
  window.revelarAhora = function () { medir(); revisar(true); };
  document.addEventListener('sobre:abierto', function () { medir(); revisar(false); });
})();

/* ---------------------------------------------------------------
   4. CUENTA ATRÁS
   Cuenta hasta el sábado 22 de mayo de 2027 a las 13:00, hora de España.
   Se actualiza sola cada segundo. Si la fecha ya ha pasado, Bimbo lo dice.
   --------------------------------------------------------------- */
(function () {
  var BODA = new Date('2027-05-22T13:00:00+02:00');
  var cuenta = document.getElementById('cuenta');
  if (!cuenta) return;

  var dias = document.getElementById('cuenta-dias');
  var horas = document.getElementById('cuenta-horas');
  var minutos = document.getElementById('cuenta-minutos');
  var segundos = document.getElementById('cuenta-segundos');

  function dosCifras(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function actualizar() {
    var falta = BODA.getTime() - window.ahora();

    if (falta <= 0) {
      // Ya se han casado
      cuenta.className = 'bimbo';
      cuenta.textContent = window.T('cuenta.fin', 'Ya está. Se han casado. Y yo sin entrar.');
      var frase = document.getElementById('cuenta-bimbo');
      if (frase) frase.hidden = true;
      return;
    }

    var totalSegundos = Math.floor(falta / 1000);
    dias.textContent = Math.floor(totalSegundos / 86400);
    horas.textContent = dosCifras(Math.floor((totalSegundos % 86400) / 3600));
    minutos.textContent = dosCifras(Math.floor((totalSegundos % 3600) / 60));
    segundos.textContent = dosCifras(totalSegundos % 60);

    // Siguiente actualización justo al cambiar de segundo
    setTimeout(actualizar, (falta % 1000) + 20);
  }

  actualizar();
})();

/* ---------------------------------------------------------------
   DISPOSITIVO
   Para adaptar los botones al móvil de cada invitado.
   --------------------------------------------------------------- */
var DISPOSITIVO = (function () {
  var ua = navigator.userAgent || '';
  var esAndroid = /Android/i.test(ua);
  // Los iPad modernos se presentan como Mac, pero con pantalla táctil
  var esIOS = /iPhone|iPad|iPod/i.test(ua) ||
    (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  // Navegadores integrados en apps (WhatsApp, Instagram, Facebook...) en Android:
  // suelen ser un "WebView", que se reconoce por "; wv)" en el UA.
  var esNavegadorIntegrado = /WhatsApp|FBAN|FBAV|Instagram|; wv\)/i.test(ua);
  return {
    android: esAndroid,
    ios: esIOS,
    ordenador: !esAndroid && !esIOS,
    integradoAndroid: esAndroid && esNavegadorIntegrado
  };
})();

// Muestra el aviso "abre la invitación en Chrome" (solo tiene sentido en Android)
function mostrarAvisoWhatsApp(aviso) {
  if (aviso && DISPOSITIVO.android) aviso.hidden = false;
}

/* ---------------------------------------------------------------
   5. AÑADIR AL CALENDARIO
   Según el dispositivo:
   - Android: el botón abre directamente Google Calendar (los .ics
     suelen fallar en el navegador de WhatsApp para Android).
   - iPhone: desplegable con "Calendario de Apple" (.ics) y "Google Calendar".
   - Ordenador: desplegable con "Apple / Outlook" (.ics) y "Google Calendar".
   --------------------------------------------------------------- */
(function () {
  // Datos de los eventos (horas en hora de España)
  var EVENTOS = {
    preboda: {
      titulo: 'Preboda · Natalia & Eustaquio',
      inicio: '20270521T210000',
      fin: '20270521T235900',
      lugar: 'Restaurante El Picón, Paseo Condes de Barcelona 19, Badajoz',
      descripcion: 'Cena de preboda en El Picón.',
      archivo: 'preboda-natalia-eustaquio.ics'
    },
    boda: {
      titulo: 'Boda · Natalia & Eustaquio',
      inicio: '20270522T130000',
      fin: '20270522T235900',
      lugar: 'Ayuntamiento de Badajoz (Plaza de España 1) y después El Sigar (Av. Luis Movilla 12)',
      descripcion: '13:00 ceremonia en el Ayuntamiento · 14:30 celebración en la terraza de El Sigar',
      archivo: 'boda-natalia-eustaquio.ics'
    }
  };

  // Títulos y descripciones en el idioma del invitado
  Object.keys(EVENTOS).forEach(function (clave) {
    EVENTOS[clave].titulo = window.T('evento.' + clave + '.titulo', EVENTOS[clave].titulo);
    EVENTOS[clave].descripcion = window.T('evento.' + clave + '.descripcion', EVENTOS[clave].descripcion);
  });

  // Zona horaria de Madrid (horario de verano e invierno) para el .ics
  var ZONA_MADRID = [
    'BEGIN:VTIMEZONE',
    'TZID:Europe/Madrid',
    'BEGIN:DAYLIGHT',
    'TZOFFSETFROM:+0100',
    'TZOFFSETTO:+0200',
    'TZNAME:CEST',
    'DTSTART:19700329T020000',
    'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU',
    'END:DAYLIGHT',
    'BEGIN:STANDARD',
    'TZOFFSETFROM:+0200',
    'TZOFFSETTO:+0100',
    'TZNAME:CET',
    'DTSTART:19701025T030000',
    'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU',
    'END:STANDARD',
    'END:VTIMEZONE'
  ];

  // Escapa los caracteres especiales del formato .ics
  function escaparIcs(texto) {
    return texto.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  }

  // El formato .ics pide partir las líneas largas (máx. 75 bytes)
  function plegarLinea(linea) {
    var trozos = [];
    var actual = '';
    var bytes = 0;
    for (var n = 0; n < linea.length; n++) {
      var c = linea.charAt(n);
      var tam = unescape(encodeURIComponent(c)).length;
      if (bytes + tam > 73) {
        trozos.push(actual);
        actual = ' ';
        bytes = 1;
      }
      actual += c;
      bytes += tam;
    }
    trozos.push(actual);
    return trozos.join('\r\n');
  }

  function crearIcs(ev, clave) {
    var ahora = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    var lineas = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Natalia y Eustaquio//Invitacion de boda//ES',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH'
    ].concat(ZONA_MADRID, [
      'BEGIN:VEVENT',
      'UID:' + clave + '-20270522@natalia-y-eustaquio',
      'DTSTAMP:' + ahora,
      'DTSTART;TZID=Europe/Madrid:' + ev.inicio,
      'DTEND;TZID=Europe/Madrid:' + ev.fin,
      'SUMMARY:' + escaparIcs(ev.titulo),
      'LOCATION:' + escaparIcs(ev.lugar),
      'DESCRIPTION:' + escaparIcs(ev.descripcion),
      // Aviso un día antes
      'BEGIN:VALARM',
      'TRIGGER:-P1D',
      'ACTION:DISPLAY',
      'DESCRIPTION:' + escaparIcs(window.T('evento.aviso', 'Mañana: ') + ev.titulo),
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR'
    ]);
    return lineas.map(plegarLinea).join('\r\n') + '\r\n';
  }

  function descargarIcs(clave) {
    var ev = EVENTOS[clave];
    var blob = new Blob([crearIcs(ev, clave)], { type: 'text/calendar;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = ev.archivo;
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  // Enlace de Google Calendar con los datos rellenos.
  // (Google no permite fijar el aviso desde el enlace: usa el aviso
  //  que cada persona tenga por defecto en su calendario.)
  function enlaceGoogle(ev) {
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
      '&text=' + encodeURIComponent(ev.titulo) +
      '&dates=' + ev.inicio + '/' + ev.fin +
      '&ctz=Europe/Madrid' +
      '&details=' + encodeURIComponent(ev.descripcion) +
      '&location=' + encodeURIComponent(ev.lugar);
  }

  var calendarios = document.querySelectorAll('.calendario');

  function cerrarTodos(excepto) {
    calendarios.forEach(function (cal) {
      if (cal === excepto) return;
      cal.querySelector('.calendario__menu').hidden = true;
      cal.querySelector('.calendario__boton').setAttribute('aria-expanded', 'false');
    });
  }

  calendarios.forEach(function (cal) {
    var clave = cal.getAttribute('data-evento');
    var ev = EVENTOS[clave];
    var boton = cal.querySelector('.calendario__boton');
    var menu = cal.querySelector('.calendario__menu');

    var opcionIcs = cal.querySelector('[data-tipo="ics"]');
    var opcionGoogle = cal.querySelector('[data-tipo="google"]');
    opcionGoogle.href = enlaceGoogle(ev);

    // En iPhone, el .ics se abre con el Calendario de Apple
    if (DISPOSITIVO.ios) opcionIcs.textContent = window.T('cal.apple', 'Calendario de Apple');

    // En Android, el propio botón abre Google Calendar, sin desplegable
    if (DISPOSITIVO.android) {
      boton.addEventListener('click', function () {
        window.open(enlaceGoogle(ev), '_blank', 'noopener');
      });
      // En el navegador integrado de WhatsApp, avisamos por si acaso
      if (DISPOSITIVO.integradoAndroid) {
        var aviso = cal.closest('.contenido').querySelector('[data-aviso-whatsapp]');
        mostrarAvisoWhatsApp(aviso);
      }
      return;
    }

    boton.addEventListener('click', function (evento) {
      evento.stopPropagation();
      var abrir = menu.hidden;
      cerrarTodos();
      menu.hidden = !abrir;
      boton.setAttribute('aria-expanded', String(abrir));
    });

    opcionIcs.addEventListener('click', function () {
      descargarIcs(clave);
      cerrarTodos();
    });

    opcionGoogle.addEventListener('click', function () {
      cerrarTodos();
    });
  });

  // Tocar fuera (también con el dedo) o pulsar Escape cierra el desplegable
  function fuera(evento) {
    if (!evento.target.closest('.calendario')) cerrarTodos();
  }
  document.addEventListener('click', fuera);
  document.addEventListener('touchstart', fuera, { passive: true });
  document.addEventListener('keydown', function (evento) {
    if (evento.key === 'Escape') cerrarTodos();
  });
  // …y también al hacer scroll
  window.addEventListener('scroll', function () { cerrarTodos(); }, { passive: true });
})();

/* ---------------------------------------------------------------
   6. COPIAR EL CÓDIGO DEL HOTEL
   Al tocarlo se copia y el texto de debajo dice "¡copiado!" 2 segundos.
   Si el navegador no deja copiar, se selecciona para copiarlo a mano.
   --------------------------------------------------------------- */
(function () {
  var codigo = document.getElementById('codigo-hotel');
  var ayuda = document.getElementById('codigo-ayuda');
  if (!codigo || !ayuda) return;

  var textoAyuda = ayuda.textContent;
  var temporizador;

  function avisar(mensaje) {
    ayuda.textContent = mensaje;
    clearTimeout(temporizador);
    temporizador = setTimeout(function () { ayuda.textContent = textoAyuda; }, 2000);
  }

  // Si no se puede copiar: seleccionamos el código para copiarlo a mano
  function seleccionar() {
    var rango = document.createRange();
    rango.selectNodeContents(codigo);
    var seleccion = window.getSelection();
    seleccion.removeAllRanges();
    seleccion.addRange(rango);
    ayuda.textContent = window.T('codigo.manten', 'mantén pulsado para copiarlo');
    mostrarAvisoWhatsApp(document.getElementById('codigo-aviso'));
  }

  // Método antiguo (algunos navegadores integrados no tienen el moderno):
  // un campo de texto oculto, se selecciona y execCommand('copy')
  function copiarAntiguo(texto) {
    var campo = document.createElement('textarea');
    campo.value = texto;
    campo.setAttribute('readonly', '');
    campo.style.position = 'fixed';
    campo.style.top = '0';
    campo.style.left = '0';
    campo.style.opacity = '0';
    campo.style.fontSize = '16px';   // evita que el iPhone haga zoom
    document.body.appendChild(campo);
    campo.focus();
    campo.select();
    campo.setSelectionRange(0, texto.length);
    var hecho = false;
    try { hecho = document.execCommand('copy'); } catch (e) { hecho = false; }
    document.body.removeChild(campo);
    if (hecho) {
      avisar(window.T('codigo.copiado', '¡copiado!'));
    } else {
      seleccionar();
    }
  }

  codigo.addEventListener('click', function () {
    var texto = codigo.textContent.trim();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(function () {
        avisar(window.T('codigo.copiado', '¡copiado!'));
      }, function () {
        copiarAntiguo(texto);
      });
    } else {
      copiarAntiguo(texto);
    }
  });
})();

/* ---------------------------------------------------------------
   7. BOTONES PENDIENTES
   "Subir mis fotos" se conecta en la fase 6. De momento solo
   evitamos que salte al principio de la página.
   --------------------------------------------------------------- */
(function () {
  document.querySelectorAll('a[href="#"]').forEach(function (enlace) {
    enlace.addEventListener('click', function (evento) {
      evento.preventDefault();
    });
  });
})();

/* ---------------------------------------------------------------
   8. ENLACES A UNA SECCIÓN (p. ej. el QR de las mesas: /fotos →
   ?sobre=no#fotos). Al terminar de cargar, se vuelve a colocar en
   la sección por si la portada ha cambiado de altura.
   --------------------------------------------------------------- */
(function () {
  if (window.location.hash.length < 2) return;
  window.addEventListener('load', function () {
    var destino = document.getElementById(window.location.hash.slice(1));
    if (destino && !destino.hidden) destino.scrollIntoView();
    // Lo que queda por encima o en pantalla, ya mostrado
    if (window.revelarAhora) window.revelarAhora();
  });
})();

/* ---------------------------------------------------------------
   9. DATOS (fecha | lugar): si una palabra del lugar no cabe entera
   en su columna (p. ej. «AYUNTAMIENTO» con la letra del móvil muy
   grande), los datos se apilan en vez de partir la palabra.
   --------------------------------------------------------------- */
(function () {
  var bloques = document.querySelectorAll('.datos');
  if (!bloques.length) return;

  function cabe(bloque) {
    var col = bloque.querySelectorAll('.datos__col')[1];
    if (!col) return true;
    var hueco = col.clientWidth - parseFloat(getComputedStyle(col).paddingLeft);
    var cabeTodo = true;
    col.querySelectorAll('.caps, .datos__dir').forEach(function (el) {
      var prueba = document.createElement('span');
      prueba.className = el.className;
      prueba.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
      el.parentNode.appendChild(prueba);
      el.textContent.split(/\s+/).forEach(function (palabra) {
        prueba.textContent = palabra;
        if (prueba.getBoundingClientRect().width > hueco + 0.5) cabeTodo = false;
      });
      el.parentNode.removeChild(prueba);
    });
    return cabeTodo;
  }

  function revisar() {
    bloques.forEach(function (bloque) {
      if (!bloque.offsetParent) return;
      var antes = bloque.classList.contains('datos--apilado');
      bloque.classList.remove('datos--apilado');
      if (!cabe(bloque)) bloque.classList.add('datos--apilado');
      if (antes !== bloque.classList.contains('datos--apilado') && window.recalcularCorrea) {
        window.recalcularCorrea();
      }
    });
  }

  revisar();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(revisar);
  var anchoAntes = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth === anchoAntes) return;
    anchoAntes = window.innerWidth;
    revisar();
  });
  document.addEventListener('dia:cambio', revisar);
})();

