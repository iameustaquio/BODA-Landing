/* =================================================================
   VERSIÓN E IDIOMA
   -----------------------------------------------------------------
   Se carga en el <head>, antes de pintar nada:
   - Lee el código de la dirección (?i=CODIGO) y elige la versión
     (data/invitados.js). Sin código, o con uno que no existe, se usa
     la versión general (sin preboda, en español).
   - Si la versión es "spanglish": pone <html lang="en"> y esconde la
     página un instante, hasta que main.js cambia los textos (así no se
     ve el español ni un parpadeo).

   CÓMO FUNCIONA LA TRADUCCIÓN
   Cada texto traducible del HTML lleva data-t="clave". En
   data/textos-spanglish.js está el texto de cada clave. En la versión
   spanglish se sustituye el contenido; en español no se toca nada.
   Un elemento vacío y oculto (hidden) con data-t solo aparece en la
   versión que tenga texto para él (p. ej. los subtítulos en inglés).
   ================================================================= */

(function () {
  'use strict';

  var html = document.documentElement;

  // Prueba de letras para Bimbo: ?letra=0 (la anterior), 2 o 3
  // (css/letras-prueba.css, que solo se descarga en este modo). La de
  // por defecto ya es la 1, Nothing You Could Do.
  var letra = (new URLSearchParams(window.location.search).get('letra') || '').trim();
  if (/^[023]$/.test(letra)) {
    html.classList.add('letra-' + letra);
    var hoja = document.createElement('link');
    hoja.rel = 'stylesheet';
    hoja.href = 'css/letras-prueba.css?v=26';
    document.head.appendChild(hoja);
  }

  // Preparar la aparición del contenido (js/main.js, apartado 3): los
  // bloques empiezan ocultos solo si se va a animar. Por seguridad, si
  // algo fallara, a los 8 s se muestra todo.
  if (!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    html.classList.add('animar');
    setTimeout(function () {
      if (!window.REVELADO_LISTO) html.classList.remove('animar');
    }, 8000);
  }

  function buscarVersion() {
    var parametros = new URLSearchParams(window.location.search);
    var codigo = (parametros.get('i') || '').trim().toUpperCase();
    var lista = Array.isArray(window.INVITADOS) ? window.INVITADOS : [];
    for (var n = 0; codigo && n < lista.length; n++) {
      if (lista[n].codigo.toUpperCase() === codigo) return lista[n];
    }
    return window.INVITADO_GENERAL ||
      { codigo: '', saludo: '¡Hola, amigos!', para: 'amigos', preboda: false, idioma: 'es' };
  }

  var version = buscarVersion();
  window.INVITADO_ACTUAL = version;
  window.IDIOMA = version.idioma === 'spanglish' ? 'spanglish' : 'es';
  html.setAttribute('data-idioma', window.IDIOMA);

  if (window.IDIOMA === 'spanglish') {
    html.lang = 'en';
    // Página escondida hasta que estén los textos (como mucho 3 s,
    // por si algo fallara, para no dejarla nunca en blanco)
    html.classList.add('traduciendo');
    setTimeout(function () { html.classList.remove('traduciendo'); }, 3000);
  }

  /* ---------------------------------------------------------------
     FECHA "DE AHORA" (para el modo «hoy es el día»)
     Normalmente es la hora real. Para probar, ?fecha=2027-05-22T15:00
     hace que la web se comporte como si fuera ese momento en España
     (el reloj sigue avanzando desde ahí).
     --------------------------------------------------------------- */
  // Desfase de Europe/Madrid respecto a UTC (en ms) en un instante dado
  function desfaseMadrid(ms) {
    try {
      var p = {};
      new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Madrid', hourCycle: 'h23',
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit'
      }).formatToParts(new Date(ms)).forEach(function (x) { p[x.type] = x.value; });
      var comoUTC = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
      return comoUTC - Math.floor(ms / 1000) * 1000;
    } catch (e) {
      return 2 * 3600 * 1000; // mayo: UTC+2
    }
  }

  var parametros = new URLSearchParams(window.location.search);
  var desfasePrueba = 0;
  var fecha = parametros.get('fecha');
  var m = fecha && fecha.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
  if (m) {
    var comoUTC = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 12), +(m[5] || 0));
    var instante = comoUTC - desfaseMadrid(comoUTC);
    desfasePrueba = instante - Date.now();
  }

  // Momento actual (o el de prueba), en milisegundos
  window.ahora = function () { return Date.now() + desfasePrueba; };

  // Fecha y hora en España de un momento: { dia: '2027-05-22', minutos: 900 }
  window.enMadrid = function (ms) {
    var d = new Date(ms + desfaseMadrid(ms));
    var dos = function (n) { return n < 10 ? '0' + n : '' + n; };
    return {
      dia: d.getUTCFullYear() + '-' + dos(d.getUTCMonth() + 1) + '-' + dos(d.getUTCDate()),
      minutos: d.getUTCHours() * 60 + d.getUTCMinutes()
    };
  };

  /* ---------------------------------------------------------------
     SOBRE DE ENTRADA
     Se ve al abrir, salvo con ?sobre=no (p. ej. el QR de las mesas).
     --------------------------------------------------------------- */
  window.SOBRE_CERRADO = parametros.get('sobre') !== 'no';
  html.classList.add(window.SOBRE_CERRADO ? 'sobre-cerrado' : 'sin-sobre');

  // Texto de una clave en el idioma actual (o el texto español por defecto)
  window.T = function (clave, porDefecto) {
    var textos = window.IDIOMA === 'spanglish' ? window.TEXTOS_SPANGLISH : null;
    return textos && textos[clave] != null ? textos[clave] : porDefecto;
  };

  // Sustituye los textos marcados con data-t (solo en spanglish)
  window.traducirPagina = function () {
    var textos = window.IDIOMA === 'spanglish' ? window.TEXTOS_SPANGLISH : null;
    if (textos) {
      document.querySelectorAll('[data-t]').forEach(function (el) {
        var texto = textos[el.getAttribute('data-t')];
        if (texto == null) return;
        // Los elementos vacíos (solo existen en esta versión) se muestran;
        // los demás (p. ej. avisos ocultos) siguen como estaban
        var soloEnEstaVersion = el.hidden && !el.textContent.trim();
        el.innerHTML = texto;
        if (soloEnEstaVersion) el.hidden = false;
      });
    }
    html.classList.remove('traduciendo');
    // Si cambian las alturas de los textos, la correa se recoloca
    if (window.recalcularCorrea) window.recalcularCorrea();
  };
})();
