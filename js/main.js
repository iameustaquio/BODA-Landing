/* =================================================================
   Invitación de boda · lógica de la página
   1. Invitado personalizado (?i=CODIGO)
   2. Ilustraciones (PNG definitivo o hueco provisional)
   3. Animaciones de scroll con GSAP + ScrollTrigger (sobrias)
   4. Botones provisionales (se conectan en próximas fases)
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
    hueco.textContent = (archivo).replace(/\//g, '/\u200B');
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
     3. ANIMACIONES DE SCROLL (sobrias)
     - Títulos grandes: aparecen palabra a palabra.
     - Textos: fundido + subida corta (14px).
     - Ilustraciones: fundido con una rotación muy leve (2-3 grados).
     Si el sistema pide "reducir movimiento" o GSAP no ha cargado,
     no se anima nada y todo se ve normal.
     --------------------------------------------------------------- */
  var reducirMovimiento = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reducirMovimiento || !window.gsap || !window.ScrollTrigger) return;

  var gsap = window.gsap;
  gsap.registerPlugin(window.ScrollTrigger);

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

  document.querySelectorAll('.seccion').forEach(function (seccion) {
    var titulo = seccion.querySelector('.titulo');
    var textos = seccion.querySelectorAll('.anima');
    var ilustraciones = seccion.querySelectorAll('.anima-ilustracion');

    // Título palabra a palabra
    if (titulo) {
      gsap.from(partirEnPalabras(titulo), {
        opacity: 0,
        y: 16,
        duration: 0.7,
        ease: 'power2.out',
        stagger: 0.09,
        scrollTrigger: { trigger: titulo, start: 'top 85%', once: true }
      });
    }

    // Textos: fundido y subida corta, uno detrás de otro
    if (textos.length) {
      gsap.from(textos, {
        opacity: 0,
        y: 14,
        duration: 0.8,
        ease: 'power2.out',
        stagger: 0.1,
        delay: 0.2,
        scrollTrigger: { trigger: seccion, start: 'top 70%', once: true }
      });
    }

    // Ilustraciones: entrada suave con un giro muy leve
    ilustraciones.forEach(function (ilustracion) {
      gsap.from(ilustracion, {
        opacity: 0,
        y: 14,
        rotation: -2.5,
        duration: 1,
        ease: 'power2.out',
        scrollTrigger: { trigger: ilustracion, start: 'top 85%', once: true }
      });
    });
  });

  // Al terminar de cargar fuentes e imágenes, recalculamos posiciones
  window.addEventListener('load', function () {
    window.ScrollTrigger.refresh();
  });
})();

/* ---------------------------------------------------------------
   4. BOTONES PROVISIONALES
   Los botones (Cómo llegar, Añadir al calendario, Reservar, Subir
   mis fotos) y el código del hotel se conectan en las fases 3 y 6.
   De momento solo evitamos que salten al principio de la página.
   --------------------------------------------------------------- */
(function () {
  document.querySelectorAll('a.boton[href="#"]').forEach(function (boton) {
    boton.addEventListener('click', function (evento) {
      evento.preventDefault();
    });
  });
})();
