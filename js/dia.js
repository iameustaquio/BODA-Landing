/* =================================================================
   MODO «HOY ES EL DÍA»
   -----------------------------------------------------------------
   Según la fecha y la hora en España (Europe/Madrid):
   - Antes del viernes 21/05/2027: todo normal.
   - Viernes 21 (solo versiones con preboda): bloque "HOY" bajo la
     portada, con la preboda de esta noche.
   - Sábado 22: la cuenta atrás se cambia por "HOY ES EL DÍA", con lo
     que está pasando AHORA y lo SIGUIENTE (se actualiza solo).
   - Desde el domingo 23: "se han casado" en la portada y un bloque
     "¡GRACIAS!" en lugar de la cuenta atrás.

   Se carga ANTES que js/main.js, para que las secciones ya estén
   mostradas u ocultas cuando se preparan las animaciones.

   PARA PROBARLO: ?fecha=2027-05-22T15:00 (se puede combinar con el
   código: ?i=K7M2QX&fecha=2027-05-21T20:00). Ver js/idioma.js.
   ================================================================= */

(function () {
  'use strict';

  var T = window.T || function (k, d) { return d; };
  var invitado = window.INVITADO_ACTUAL || {};

  var MAPA_AYUNTAMIENTO = 'https://www.google.com/maps/search/?api=1&query=Ayuntamiento+de+Badajoz+Plaza+de+Espa%C3%B1a+1';
  var MAPA_SIGAR = 'https://www.google.com/maps/search/?api=1&query=Restaurante+El+Sigar+Av.+Luis+Movilla+12+Badajoz';

  // Agenda del sábado (minutos desde medianoche, hora de España)
  function momentoDelSabado(minutos) {
    if (minutos < 13 * 60) {
      return {
        clave: 'antes',
        ahora: T('hoy.s1.ahora', 'Preparándonos'),
        siguiente: T('hoy.s1.siguiente', '13:00 · «Sí, quiero» en el Ayuntamiento'),
        mapa: MAPA_AYUNTAMIENTO
      };
    }
    if (minutos < 14 * 60 + 30) {
      return {
        clave: 'ceremonia',
        ahora: T('hoy.s2.ahora', '«Sí, quiero» en el Ayuntamiento'),
        siguiente: T('hoy.s2.siguiente', '14:30 · El Sigar'),
        mapa: MAPA_SIGAR
      };
    }
    if (minutos < 20 * 60 + 30) {
      return {
        clave: 'fiesta',
        ahora: T('hoy.s3.ahora', 'Fiesta en la terraza de El Sigar'),
        siguiente: T('hoy.s3.siguiente', '20:30 · Recena'),
        mapa: null
      };
    }
    return { clave: 'recena', ahora: T('hoy.s4.ahora', 'Recena… y lo que surja'), siguiente: null, mapa: null };
  }

  function mostrar(id, si) {
    var el = document.getElementById(id);
    if (el) el.hidden = !si;
  }

  var anterior = '';

  function aplicar() {
    var m = window.enMadrid ? window.enMadrid(window.ahora()) : { dia: '', minutos: 0 };
    var fase = m.dia < '2027-05-21' ? 'antes'
      : m.dia === '2027-05-21' ? 'viernes'
      : m.dia === '2027-05-22' ? 'sabado'
      : 'despues';
    var sabado = fase === 'sabado' ? momentoDelSabado(m.minutos) : null;
    var estado = fase + (sabado ? '-' + sabado.clave : '');
    if (estado === anterior) return;
    var cambiaFase = anterior && anterior.split('-')[0] !== fase;
    anterior = estado;
    // Para otras partes (p. ej. js/dj.js): en qué fase estamos
    window.FASE_DIA = fase;
    if (cambiaFase) document.dispatchEvent(new CustomEvent('dia:cambio'));

    mostrar('hoy-viernes', fase === 'viernes' && invitado.preboda === true);
    mostrar('cuenta-atras', fase === 'antes' || fase === 'viernes');
    mostrar('hoy-sabado', fase === 'sabado');
    mostrar('gracias', fase === 'despues');

    // Portada: "se casan" → "se han casado"
    var seCasan = document.getElementById('se-casan');
    if (seCasan) {
      if (!seCasan.dataset.original) seCasan.dataset.original = seCasan.innerHTML;
      seCasan.innerHTML = fase === 'despues' ? T('portada.casados', 'se han casado') : seCasan.dataset.original;
    }
    // Subtítulo en spanglish: "(they got married!)"
    var sub = document.getElementById('portada-sub');
    if (sub) {
      var clave = fase === 'despues' ? 'portada.sub.casados' : 'portada.sub';
      sub.setAttribute('data-t', clave);
      // (si ya está a la vista, se cambia ya; si no, lo hará la traducción)
      if (!sub.hidden) sub.innerHTML = T(clave, '');
    }

    // Sábado: AHORA y SIGUIENTE
    if (sabado) {
      document.getElementById('hoy-ahora').textContent = sabado.ahora;
      document.getElementById('hoy-siguiente').textContent = sabado.siguiente || '';
      mostrar('hoy-fila-siguiente', !!sabado.siguiente);
      mostrar('hoy-botones-llegar', !!sabado.mapa);
      if (sabado.mapa) document.getElementById('hoy-llegar').href = sabado.mapa;
    }

    // Ha cambiado el contenido: la correa se recoloca
    if (window.recalcularCorrea) window.recalcularCorrea();
  }

  aplicar();
  // Se comprueba cada minuto (p. ej. a las 13:00 pasa a la ceremonia)
  setInterval(aplicar, 60 * 1000);
})();
