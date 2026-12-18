/* =================================================================
   DETALLES DE BIMBO
   (sin documentar aquí a propósito)
   ================================================================= */

(function () {
  var reducir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gsap = window.gsap;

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
