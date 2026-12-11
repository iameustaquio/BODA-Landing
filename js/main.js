/* =================================================================
   Invitación de boda · lógica de la página
   1. Invitado personalizado (?i=CODIGO)
   2. Ilustraciones (PNG definitivo o hueco provisional)
   3. Animaciones de scroll con GSAP + ScrollTrigger
   4. Botón de fotos (provisional)
   ================================================================= */

(function () {
  'use strict';

  /* ---------------------------------------------------------------
     1. INVITADO PERSONALIZADO
     Lee el código de la dirección (?i=CODIGO), lo busca en
     data/invitados.js y adapta el saludo y la preboda.
     --------------------------------------------------------------- */
  function buscarInvitado() {
    var parametros = new URLSearchParams(window.location.search);
    var codigo = (parametros.get('i') || '').trim().toUpperCase();
    if (!codigo || !Array.isArray(window.INVITADOS)) return null;

    for (var n = 0; n < window.INVITADOS.length; n++) {
      if (window.INVITADOS[n].codigo.toUpperCase() === codigo) {
        return window.INVITADOS[n];
      }
    }
    return null; // código que no existe
  }

  var invitado = buscarInvitado();

  // Guardamos el invitado e idioma por si los necesitamos más adelante
  // (la versión spanglish se hará en otra fase).
  window.INVITADO_ACTUAL = invitado;
  document.documentElement.setAttribute('data-idioma', invitado ? invitado.idioma : 'es');

  // Saludo de la portada
  var saludo = document.getElementById('saludo');
  if (saludo) {
    saludo.textContent = invitado ? '¡Hola, ' + invitado.nombre + '!' : '¡Hola!';
  }

  // Preboda: solo visible si al invitado le corresponde
  var preboda = document.getElementById('preboda');
  if (preboda) {
    preboda.hidden = !(invitado && invitado.preboda === true);
  }

  /* ---------------------------------------------------------------
     2. ILUSTRACIONES
     Cada <figure class="ilustracion" data-archivo="img/bimbo/xx.png">
     intenta cargar su imagen. Si existe, se muestra; si no, aparece
     el recuadro provisional con el nombre del archivo esperado.
     Así basta con dejar los PNG en la carpeta para que se vean solos.
     --------------------------------------------------------------- */
  var figuras = document.querySelectorAll('.ilustracion[data-archivo]');

  figuras.forEach(function (figura) {
    var archivo = figura.getAttribute('data-archivo');

    // Hueco provisional (visible mientras no haya imagen)
    var hueco = document.createElement('div');
    hueco.className = 'ilustracion__hueco';
    // (el espacio invisible tras cada / permite partir la línea por ahí)
    hueco.textContent = ('/' + archivo).replace(/\//g, '/\u200B');
    figura.appendChild(hueco);

    // Imagen definitiva
    var imagen = new Image();
    imagen.alt = '';           // decorativa: Bimbo ilustrado
    imagen.decoding = 'async';
    imagen.onload = function () {
      figura.replaceChild(imagen, hueco);
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    };
    imagen.src = archivo;
  });

  /* ---------------------------------------------------------------
     3. ANIMACIONES DE SCROLL
     - Textos y títulos: fundido + subida suave.
     - Ilustraciones: además un pequeño giro y rebote ("saltan" como Bimbo).
     - Decoración: parallax suave (se mueve más lento que el contenido).
     Si el sistema pide "reducir movimiento" o GSAP no ha cargado,
     no se anima nada y todo se ve normal.
     --------------------------------------------------------------- */
  var reducirMovimiento = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reducirMovimiento || !window.gsap || !window.ScrollTrigger) return;

  var gsap = window.gsap;
  gsap.registerPlugin(window.ScrollTrigger);

  document.querySelectorAll('.seccion').forEach(function (seccion) {
    var textos = seccion.querySelectorAll('.anima');
    var ilustraciones = seccion.querySelectorAll('.anima-ilustracion');

    // Textos: aparecen uno detrás de otro
    if (textos.length) {
      gsap.from(textos, {
        opacity: 0,
        y: 28,
        duration: 0.8,
        ease: 'power2.out',
        stagger: 0.12,
        scrollTrigger: { trigger: seccion, start: 'top 75%', once: true }
      });
    }

    // Ilustraciones: saltito con giro
    ilustraciones.forEach(function (ilustracion) {
      gsap.from(ilustracion, {
        opacity: 0,
        y: 50,
        rotation: -6,
        scale: 0.92,
        duration: 1.1,
        ease: 'back.out(2.2)',
        scrollTrigger: { trigger: ilustracion, start: 'top 85%', once: true }
      });
    });

    // Decoración con parallax: cuanto mayor data-velocidad, más se queda atrás
    seccion.querySelectorAll('.deco').forEach(function (deco) {
      var velocidad = parseFloat(deco.getAttribute('data-velocidad')) || 0.5;
      gsap.fromTo(deco,
        { y: 60 * velocidad },
        {
          y: -60 * velocidad,
          ease: 'none',
          scrollTrigger: { trigger: seccion, start: 'top bottom', end: 'bottom top', scrub: true }
        }
      );
    });
  });

  // Al terminar de cargar fuentes e imágenes, recalculamos posiciones
  window.addEventListener('load', function () {
    window.ScrollTrigger.refresh();
  });
})();

/* ---------------------------------------------------------------
   4. BOTÓN "SUBIR MIS FOTOS"
   De momento no hace nada; la subida a Google Drive llega en la fase 6.
   --------------------------------------------------------------- */
(function () {
  var boton = document.getElementById('boton-fotos');
  if (!boton) return;
  boton.addEventListener('click', function () {
    boton.textContent = '¡Muy pronto!';
    setTimeout(function () { boton.textContent = 'Subir mis fotos'; }, 1800);
  });
})();
