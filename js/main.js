/* =================================================================
   Invitación de boda · lógica de la página
   1. Invitado personalizado (?i=CODIGO)
   2. Ilustraciones (PNG definitivo o hueco provisional)
   3. Aparición de cada sección (la lanza la correa, ver js/correa.js)
   4. Cuenta atrás
   5. Añadir al calendario (.ics y Google Calendar)
   6. Copiar el código del hotel
   7. Botones pendientes (subir fotos, fase 6)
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
     intenta cargar su imagen. Si existe, se muestra; si no, aparece
     el recuadro provisional con el nombre del archivo esperado.
     Así basta con dejar los PNG en la carpeta para que se vean solos.
     Todas se cargan en diferido (loading="lazy": solo cuando el
     invitado se acerca a ellas), salvo la de la portada.
     --------------------------------------------------------------- */
  var figuras = document.querySelectorAll('.ilustracion[data-archivo]');

  figuras.forEach(function (figura, n) {
    var archivo = figura.getAttribute('data-archivo');
    var esPortada = n === 0;

    // Hueco provisional (visible mientras no haya imagen)
    var hueco = document.createElement('div');
    hueco.className = 'ilustracion__hueco';
    // (el espacio invisible tras cada / permite partir la línea por ahí)
    hueco.textContent = archivo.replace(/\//g, '/\u200B');
    figura.appendChild(hueco);

    // Imagen definitiva: invisible encima del hueco hasta que carga
    var imagen = document.createElement('img');
    imagen.alt = '';           // decorativa: Bimbo ilustrado
    imagen.decoding = 'async';
    imagen.className = 'cargando';
    if (esPortada) {
      imagen.loading = 'eager';
      imagen.setAttribute('fetchpriority', 'high');
    } else {
      imagen.loading = 'lazy';
    }
    imagen.onload = function () {
      imagen.classList.remove('cargando');
      if (hueco.parentNode) figura.removeChild(hueco);
      // La altura de la sección cambia: recalculamos la correa
      if (window.recalcularCorrea) window.recalcularCorrea();
    };
    imagen.onerror = function () {
      // Aún no existe el PNG: nos quedamos con el hueco
      if (imagen.parentNode) figura.removeChild(imagen);
    };
    // Primero al documento y después la dirección: si no, el navegador
    // la descargaría al momento sin respetar la carga diferida
    figura.appendChild(imagen);
    imagen.src = archivo;
  });

  /* ---------------------------------------------------------------
     2b. ILUSTRACIONES "VIVAS"
     Temblor de dibujo animado a mano ("line boil"): cada ~120 ms la
     ilustración salta a una de 3 posiciones casi iguales (ver
     .ilustracion img.viva en el CSS). Solo mientras se ve en pantalla
     y nunca con "reducir movimiento".
     --------------------------------------------------------------- */
  var sinMovimiento = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!sinMovimiento && 'IntersectionObserver' in window) {
    var observador = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        var img = e.target.querySelector('.capas, img');
        if (img) img.classList.toggle('viva', e.isIntersecting);
      });
    });
    figuras.forEach(function (figura, n) {
      // Cada una con su propio ritmo, para que no tiemblen a la vez
      figura.style.setProperty('--temblor-desfase', (-(n * 0.37) % 0.36).toFixed(2) + 's');
      observador.observe(figura);
    });
  }

  /* ---------------------------------------------------------------
     3. APARICIÓN DE CADA SECCIÓN (sobria)
     - Títulos grandes: palabra a palabra.
     - Textos: fundido + subida corta (14px).
     - Ilustraciones: fundido con una rotación muy leve (2-3 grados).
     Cada sección aparece cuando la PUNTA DE LA CORREA llega a ella
     (ver js/correa.js, que llama a window.revelarSeccion).
     Si el sistema pide "reducir movimiento" o GSAP no ha cargado,
     no se anima nada y todo se ve normal.
     --------------------------------------------------------------- */
  var reducirMovimiento = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  window.ANIMAR = !reducirMovimiento && !!window.gsap;

  // Por defecto (sin animación) revelar no hace nada: todo ya está visible
  window.revelarSeccion = function () {};

  if (!window.ANIMAR) return;

  var gsap = window.gsap;

  // Parte el texto de cada trozo del título en palabras sueltas
  // (cada palabra en su <span class="palabra">) para animarlas una a una.
  function partirEnPalabras(titulo) {
    var palabras = [];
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
          span.style.display = 'inline-block';
          span.textContent = pieza;
          trozo.appendChild(span);
          palabras.push(span);
        }
      });
    });
    return palabras;
  }

  // Una animación en pausa por sección; se lanza una sola vez
  var animaciones = new Map();

  // (las secciones ocultas, p. ej. la preboda o los bloques de "hoy",
  //  se preparan cuando se muestran: GSAP no puede medir lo oculto)
  function preparar(seccion) {
    var tl = gsap.timeline({ paused: true });
    var titulo = seccion.querySelector('.titulo');
    var textos = seccion.querySelectorAll('.anima');
    var ilustraciones = seccion.querySelectorAll('.anima-ilustracion');

    if (titulo) {
      tl.from(partirEnPalabras(titulo), {
        opacity: 0, y: 16, duration: 0.7, ease: 'power2.out', stagger: 0.09
      }, 0);
    }
    ilustraciones.forEach(function (ilustracion) {
      tl.from(ilustracion, {
        opacity: 0, y: 14, rotation: -2.5, duration: 1, ease: 'power2.out'
      }, 0.15);
    });
    if (textos.length) {
      tl.from(textos, {
        opacity: 0, y: 14, duration: 0.8, ease: 'power2.out', stagger: 0.1
      }, 0.25);
    }
    // Caritas de Bimbo: un guiño rápido (de -8º a 4º y vuelta), una vez
    seccion.querySelectorAll('.carita').forEach(function (carita) {
      gsap.set(carita, { rotation: -8, transformOrigin: '50% 60%' });
      tl.to(carita, { rotation: 4, duration: 0.16, ease: 'power2.out' }, 1.15)
        .to(carita, { rotation: -8, duration: 0.4, ease: 'back.out(2.5)' });
    });
    animaciones.set(seccion, tl);
  }

  document.querySelectorAll('.seccion').forEach(function (seccion) {
    if (!seccion.hidden) preparar(seccion);
  });

  // Con el sobre cerrado, las secciones esperan a que se abra
  var enEspera = [];
  window.revelarSeccion = function (seccion) {
    if (window.SOBRE_CERRADO) {
      if (enEspera.indexOf(seccion) < 0) enEspera.push(seccion);
      return;
    }
    if (!animaciones.has(seccion) && !seccion.hidden) preparar(seccion);
    var tl = animaciones.get(seccion);
    if (tl && !tl.isActive() && tl.progress() === 0) tl.play();
  };
  document.addEventListener('sobre:abierto', function () {
    enEspera.forEach(window.revelarSeccion);
    enEspera = [];
  });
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

  // Tocar fuera o pulsar Escape cierra el desplegable
  document.addEventListener('click', function (evento) {
    if (!evento.target.closest('.calendario')) cerrarTodos();
  });
  document.addEventListener('keydown', function (evento) {
    if (evento.key === 'Escape') cerrarTodos();
  });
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
  });
})();
