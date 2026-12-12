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

  function buscarVersion() {
    var parametros = new URLSearchParams(window.location.search);
    var codigo = (parametros.get('i') || '').trim().toUpperCase();
    var lista = Array.isArray(window.INVITADOS) ? window.INVITADOS : [];
    for (var n = 0; codigo && n < lista.length; n++) {
      if (lista[n].codigo.toUpperCase() === codigo) return lista[n];
    }
    return window.INVITADO_GENERAL ||
      { codigo: '', saludo: '¡Hola, amigos!', preboda: false, idioma: 'es' };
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
