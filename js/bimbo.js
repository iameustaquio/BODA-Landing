/* =================================================================
   DETALLES DE BIMBO
   1. Rascar a Bimbo (portada)
   2. Lanzar la pelota (cierre)
   3. (sin documentar aquí a propósito)

   Archivos que se usan solos en cuanto existan:
   - img/bimbo/01-portada-sin-cola.png, 01-portada-feliz.png y
     01-portada-cola.png → Bimbo por capas (cara feliz y cola que se
     mueve). Punto de giro de la cola: --cola-giro-x / --cola-giro-y
     en css/estilos.css. Mientras falte alguno: balanceo suave.
   - img/deco/pelota.png → la pelota (si no, la dibujada en SVG).
   - img/bimbo/12-cierre.png → Bimbo corriendo a por la pelota (es
     también la ilustración del cierre). Mientras no exista, al lanzar
     solo vuela la pelota y vuelve rebotando. Nunca se usa la portada.
   - img/bimbo/12-cierre-vuelta.png → Bimbo volviendo con la pelota
     (si no, la de ida volteada).
   ================================================================= */

(function () {
  'use strict';

  var T = window.T || function (k, d) { return d; };
  var reducir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gsap = window.gsap;

  // Carga varias imágenes; llama a "si" si están todas, o a "no"
  function cargarTodas(rutas, si, no) {
    var pendientes = rutas.length, fallo = false;
    rutas.forEach(function (ruta) {
      var img = new Image();
      img.onload = function () { if (--pendientes === 0 && !fallo) si(); };
      img.onerror = function () { if (!fallo) { fallo = true; if (no) no(); } };
      img.src = ruta;
    });
  }

  // Cuando el sobre ya está abierto (o no hay sobre)
  function trasElSobre(fn) {
    if (window.SOBRE_CERRADO) document.addEventListener('sobre:abierto', fn, { once: true });
    else fn();
  }

  /* ---------------------------------------------------------------
     1. RASCAR A BIMBO
     Al pasar el dedo (o el ratón) por encima de Bimbo con un poco de
     recorrido, pone cara de felicidad y mueve la cola; al parar,
     vuelve a la normalidad tras ~1 s. No impide hacer scroll: sobre
     la ilustración solo se "roba" el movimiento horizontal.
     --------------------------------------------------------------- */
  (function () {
    var fig = document.querySelector('#portada .ilustracion');
    var etiqueta = document.getElementById('rascame');
    if (!fig) return;

    // La etiqueta "ráscame un poquito" aparece unos segundos después
    if (etiqueta) {
      trasElSobre(function () {
        setTimeout(function () { etiqueta.classList.add('rascame--visible'); }, reducir ? 0 : 2200);
      });
    }

    // Bimbo por capas, si ya están los tres archivos
    var CAPAS = ['img/bimbo/01-portada-sin-cola.png', 'img/bimbo/01-portada-feliz.png', 'img/bimbo/01-portada-cola.png'];
    cargarTodas(CAPAS, function () {
      var capas = document.createElement('div');
      capas.className = 'capas';
      ['normal', 'feliz', 'cola'].forEach(function (nombre, n) {
        var img = document.createElement('img');
        img.className = 'capa capa--' + nombre;
        img.alt = '';
        img.src = CAPAS[n];
        capas.appendChild(img);
      });
      Array.prototype.slice.call(fig.children).forEach(function (hijo) { fig.removeChild(hijo); });
      fig.appendChild(capas);
      fig.classList.add('ilustracion--capas');
      if (window.recalcularCorrea) window.recalcularCorrea();
    });

    fig.style.touchAction = 'pan-y';   // el scroll vertical sigue funcionando

    var ultimo = null, recorrido = 0, ultimaVez = 0, paro;

    function parar() { fig.classList.remove('rascando'); }

    fig.addEventListener('pointerdown', function (e) {
      ultimo = { x: e.clientX, y: e.clientY };
    });
    fig.addEventListener('pointermove', function (e) {
      var ahora = Date.now();
      if (!ultimo || ahora - ultimaVez > 400) { recorrido = 0; }
      if (ultimo) {
        var dx = Math.abs(e.clientX - ultimo.x), dy = Math.abs(e.clientY - ultimo.y);
        // Cuenta sobre todo el movimiento horizontal (o en círculos)
        recorrido += dx + dy * 0.35;
      }
      ultimo = { x: e.clientX, y: e.clientY };
      ultimaVez = ahora;
      if (recorrido > 60) {
        fig.classList.add('rascando');
        clearTimeout(paro);
        paro = setTimeout(parar, 1000);
      }
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (tipo) {
      fig.addEventListener(tipo, function () { ultimo = null; });
    });
  })();

  /* ---------------------------------------------------------------
     2. LANZAR LA PELOTA
     La pelota sale volando, Bimbo cruza la pantalla a saltitos a por
     ella y vuelve con la pelota en la boca. Cuenta las pelotas
     lanzadas (se guardan en este móvil) y Bimbo comenta.
     --------------------------------------------------------------- */
  (function () {
    var pelota = document.getElementById('pelota');
    var numero = document.getElementById('pelotas-n');
    var comentario = document.getElementById('pelota-bimbo');
    if (!pelota || !numero) return;

    // Pelota dibujada por Natalia/Eustaquio, si existe
    var png = new Image();
    png.onload = function () {
      pelota.innerHTML = '';
      var img = document.createElement('img');
      img.src = png.src;
      img.alt = '';
      pelota.appendChild(img);
    };
    png.src = 'img/deco/pelota.png';

    var CLAVE = 'boda-pelotas';
    var cuenta = 0;
    try { cuenta = parseInt(localStorage.getItem(CLAVE), 10) || 0; } catch (e) {}

    var COMENTARIOS = [
      [20, 'pelota.c20', '¿No tienes nada que hacer?'],
      [10, 'pelota.c10', 'Te espero el 22 para seguir.'],
      [5, 'pelota.c5', 'Vale, ahora sí me caso yo también.'],
      [3, 'pelota.c3', 'Esto se te da bien.'],
      [1, 'pelota.c1', '¡Otra!']
    ];

    function pintarCuenta() {
      numero.textContent = cuenta;
      var texto = '';
      for (var i = 0; i < COMENTARIOS.length; i++) {
        if (cuenta >= COMENTARIOS[i][0]) { texto = T(COMENTARIOS[i][1], COMENTARIOS[i][2]); break; }
      }
      var cambia = comentario.hidden !== !texto || comentario.textContent !== texto;
      comentario.textContent = texto;
      comentario.hidden = !texto;
      if (cambia && window.recalcularCorrea) window.recalcularCorrea();
    }
    pintarCuenta();

    function sumar() {
      cuenta++;
      try { localStorage.setItem(CLAVE, String(cuenta)); } catch (e) {}
      pintarCuenta();
    }

    // Imágenes de Bimbo corriendo (ida y vuelta)
    var IDA = 'img/bimbo/12-cierre.png', VUELTA = 'img/bimbo/12-cierre-vuelta.png';
    var hayIda = false, hayVuelta = false;
    cargarTodas([IDA], function () { hayIda = true; });
    cargarTodas([VUELTA], function () { hayVuelta = true; });

    var jugando = false;

    pelota.addEventListener('click', function () {
      if (jugando) return;
      jugando = true;
      pelota.classList.add('pelota--fuera');

      if (reducir || !gsap) {
        // Sin animación: la pelota desaparece y vuelve
        pelota.style.opacity = '0';
        setTimeout(function () {
          pelota.style.opacity = '';
          pelota.classList.remove('pelota--fuera');
          sumar();
          jugando = false;
        }, 700);
        return;
      }

      var caja = pelota.getBoundingClientRect();
      var ancho = window.innerWidth;
      var haciaDerecha = caja.left + caja.width / 2 < ancho / 2 + 40;
      var dir = haciaDerecha ? 1 : -1;
      var fuera = haciaDerecha ? ancho - caja.left + 60 : -(caja.right + 60);

      function alTerminar() {
        pelota.classList.remove('pelota--fuera');
        jugando = false;
        sumar();
      }

      // Sin Bimbo corriendo (aún no existe 12-cierre.png): la pelota vuela
      // en arco y vuelve sola, rebotando, a su sitio (~1,5 s)
      if (!hayIda) {
        gsap.timeline({ onComplete: alTerminar })
          .to(pelota, { x: fuera, duration: 0.6, ease: 'power1.in' }, 0)
          .to(pelota, { y: -150, duration: 0.28, ease: 'power2.out' }, 0)
          .to(pelota, { y: 40, duration: 0.32, ease: 'power2.in' }, 0.28)
          .to(pelota, { rotation: dir * 540, duration: 0.6, ease: 'none' }, 0)
          .set(pelota, { y: 0 }, 0.6)
          .to(pelota, { x: 0, rotation: 0, duration: 0.9, ease: 'power2.out' }, 0.6)
          .fromTo(pelota, { y: -70 }, { y: 0, duration: 0.9, ease: 'bounce.out' }, 0.6);
        return;
      }

      // Bimbo corriendo: una imagen fija que cruza la pantalla
      var corredor = document.createElement('img');
      corredor.className = 'bimbo-corre';
      corredor.alt = '';
      corredor.src = IDA;
      document.body.appendChild(corredor);
      var w = Math.min(ancho * 0.36, 160);
      corredor.style.width = w + 'px';
      corredor.style.top = (caja.top + caja.height - w * 0.62) + 'px';
      var izq = -w - 20, der = ancho + 20;

      var tl = gsap.timeline({
        onComplete: function () {
          if (corredor.parentNode) corredor.parentNode.removeChild(corredor);
          alTerminar();
        }
      });

      // La pelota vuela en arco, girando, fuera de la pantalla
      tl.to(pelota, { x: fuera, duration: 0.75, ease: 'power1.in' }, 0)
        .to(pelota, { y: -150, duration: 0.32, ease: 'power2.out' }, 0)
        .to(pelota, { y: 90, duration: 0.43, ease: 'power2.in' }, 0.32)
        .to(pelota, { rotation: dir * 720, duration: 0.75, ease: 'none' }, 0);

      // Ida: Bimbo cruza a saltitos en esa dirección
      // (el dibujo de 12-cierre.png mira a la derecha; si va a la izquierda, se voltea)
      var desde = haciaDerecha ? izq : der, hasta = haciaDerecha ? der : izq;
      tl.set(corredor, { x: desde, scaleX: haciaDerecha ? 1 : -1 }, 0.2)
        .to(corredor, { x: hasta, duration: 0.85, ease: 'none' }, 0.2)
        .to(corredor, { y: -16, duration: 0.106, ease: 'sine.out', yoyo: true, repeat: 7 }, 0.2);

      // Vuelta: con la pelota en la boca (12-cierre-vuelta.png, o la de
      // ida volteada si aún no existe)
      tl.call(function () {
        if (hayVuelta) corredor.src = VUELTA;
      }, null, 1.3)
        .set(corredor, { x: hasta, scaleX: hayVuelta ? (haciaDerecha ? 1 : -1) : (haciaDerecha ? -1 : 1) }, 1.3)
        .to(corredor, { x: desde, duration: 1.0, ease: 'none' }, 1.3)
        .to(corredor, { y: -16, duration: 0.125, ease: 'sine.out', yoyo: true, repeat: 7 }, 1.3);

      // Cuando pasa por su sitio, deja la pelota
      var recorrido = Math.abs(hasta - desde);
      var hastaSitio = Math.abs(hasta - (caja.left + caja.width / 2 - w / 2)) / recorrido;
      var enSitio = 1.3 + 1.0 * Math.min(1, Math.max(0, hastaSitio));
      tl.set(pelota, { x: 0, y: 0, rotation: 0, scale: 0.4, opacity: 0 }, enSitio)
        .to(pelota, { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(2)' }, enSitio);
    });
  })();

  /* ---------------------------------------------------------------
     3. ···
     --------------------------------------------------------------- */
  (function () {
    if (window.IDIOMA !== 'es') return;
    var fig = document.querySelector('#cuenta-atras .ilustracion');
    if (!fig) return;
    fig.style.touchAction = 'manipulation';   // sin zoom al tocar seguido

    var toques = [];
    fig.addEventListener('pointerdown', function () {
      var t = Date.now();
      toques.push(t);
      toques = toques.filter(function (x) { return t - x < 4000; });
      if (toques.length >= 7) { toques = []; abrir(); }
    });

    var CORONA = '<svg class="logro__corona" viewBox="0 0 64 50" aria-hidden="true" focusable="false">' +
      '<g class="logro__rayos"><path d="M32 3V-5M50 9l5-6M14 9 9 3M58 25h7M6 25h-7"/></g>' +
      '<path class="logro__trazo" d="M10.5 42.2 7.4 15.6c4.2 3.6 8.1 7.3 11.9 11.3 4-6.8 8-13.2 12.4-19.6 4.1 6.5 8.1 12.9 12.1 19.5 3.9-4 7.8-7.7 12-11.2l-3 26.4c-14.2.9-27.9 1-42.3.2z"/>' +
      '<path class="logro__trazo" d="M11.6 35.6c13.7 1.1 27.5 1.1 41.2-.1"/>' +
      '<circle class="logro__trazo" cx="7.2" cy="13.2" r="2.4"/><circle class="logro__trazo" cx="31.7" cy="5" r="2.4"/><circle class="logro__trazo" cx="56.6" cy="13" r="2.4"/>' +
      '<path class="logro__brillo" d="M51.5 22.5c.6 2.4 1.2 3 3.6 3.6-2.4.6-3 1.2-3.6 3.6-.6-2.4-1.2-3-3.6-3.6 2.4-.6 3-1.2 3.6-3.6z"/>' +
      '</svg>';

    var abierto = null, temporizador;

    function cerrar() {
      if (!abierto) return;
      var capa = abierto;
      abierto = null;
      clearTimeout(temporizador);
      capa.classList.add('logro--saliendo');
      setTimeout(function () { capa.parentNode && capa.parentNode.removeChild(capa); }, 350);
    }

    function abrir() {
      if (abierto) return;
      var img = fig.querySelector('img');
      var capa = document.createElement('div');
      capa.className = 'logro';
      capa.setAttribute('role', 'dialog');
      capa.innerHTML =
        '<div class="logro__tarjeta">' +
          '<div class="logro__bimbo">' + (img ? '<img src="' + img.getAttribute('src') + '" alt="">' : '') + CORONA + '</div>' +
          '<p class="logro__mensaje">Natalia: Bimbo siempre ha sido, es y será el rey de nuestra vida.' +
          '<span class="logro__firma">— Eustaquio</span></p>' +
        '</div>';
      document.body.appendChild(capa);
      abierto = capa;
      capa.addEventListener('click', cerrar);
      temporizador = setTimeout(cerrar, 10000);

      if (reducir || !gsap) return;   // con "reducir movimiento": solo el fundido del CSS

      var trazos = capa.querySelectorAll('.logro__trazo');
      trazos.forEach(function (t) {
        var largo = t.getTotalLength ? t.getTotalLength() : 200;
        t.style.strokeDasharray = largo;
        t.style.strokeDashoffset = largo;
      });
      var brillo = capa.querySelector('.logro__brillo');
      var rayos = capa.querySelector('.logro__rayos');
      var tl = gsap.timeline();
      tl.from(capa.querySelector('.logro__tarjeta'), { scale: 0.85, opacity: 0, duration: 0.45, ease: 'back.out(1.8)' }, 0)
        .from(capa.querySelector('.logro__corona'), { y: -60, rotation: -40, duration: 0.8, ease: 'bounce.out' }, 0.25)
        .to(trazos, { strokeDashoffset: 0, duration: 0.7, ease: 'power1.inOut', stagger: 0.06 }, 0.3)
        .fromTo(rayos, { scale: 0.5, opacity: 0, transformOrigin: '50% 60%' },
          { scale: 1.35, opacity: 1, duration: 0.35, ease: 'power2.out' }, 1.0)
        .to(rayos, { opacity: 0, duration: 0.5 }, 1.35)
        .fromTo(brillo, { scale: 0, opacity: 0, transformOrigin: '50% 50%' },
          { scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(3)' }, 1.15)
        .to(brillo, { scale: 1.25, rotation: 20, duration: 0.6, ease: 'sine.inOut', yoyo: true, repeat: 7 }, 1.6)
        .from(capa.querySelector('.logro__mensaje'), { y: 16, opacity: 0, duration: 0.7, ease: 'power2.out' }, 1.0);
    }
  })();
})();
