/* =================================================================
   SOBRE DE ENTRADA
   -----------------------------------------------------------------
   Al abrir la invitación se ve un sobre cerrado con un lacre. Al
   tocarlo (o cualquier parte del sobre): el lacre se parte y cae, la
   solapa se abre en 3D, sale la tarjeta y se funde con la portada.
   - ?sobre=no: sin sobre (lo decide js/idioma.js).
   - Quien ya lo abrió antes en este móvil ve además "Saltar".
   - Si existe img/deco/lacre.png, se usa como lacre.
   - Con "reducir movimiento": un simple fundido.
   Mientras tanto, la página de detrás ya va cargando (letras e
   ilustración de la portada), para que al abrir no haya esperas.
   Al terminar avisa con el evento "sobre:abierto".
   ================================================================= */

(function () {
  'use strict';

  var sobre = document.getElementById('sobre');
  if (!sobre) return;
  var html = document.documentElement;

  if (!window.SOBRE_CERRADO) {
    sobre.parentNode.removeChild(sobre);
    return;
  }

  var escena = sobre.querySelector('.sobre__escena');
  var lacre = sobre.querySelector('.sobre__lacre');
  var solapa = sobre.querySelector('.sobre__solapa');
  var tarjeta = sobre.querySelector('.sobre__tarjeta');
  var bolsillo = sobre.querySelector('.sobre__bolsillo');
  var mitades = sobre.querySelectorAll('.sobre__mitad');
  var ayuda = sobre.querySelector('.sobre__ayuda');
  var saltar = sobre.querySelector('.sobre__saltar');

  // A quién va dirigido
  var nombre = document.getElementById('sobre-nombre');
  if (nombre && window.INVITADO_ACTUAL && window.INVITADO_ACTUAL.para) {
    nombre.textContent = window.INVITADO_ACTUAL.para;
  }

  // ¿Ya lo abrió alguna vez en este móvil? → botón "Saltar"
  var CLAVE = 'boda-sobre-abierto';
  try { if (localStorage.getItem(CLAVE)) saltar.hidden = false; } catch (e) {}

  // Lacre dibujado por Natalia/Eustaquio, si existe
  var png = new Image();
  png.onload = function () {
    mitades.forEach(function (m) {
      m.innerHTML = '';
      var img = document.createElement('img');
      img.src = png.src;
      img.alt = '';
      m.appendChild(img);
    });
  };
  png.src = 'img/deco/lacre.png';

  var abierto = false;

  function terminar() {
    if (sobre.parentNode) sobre.parentNode.removeChild(sobre);
    html.classList.remove('sobre-cerrado');
    window.SOBRE_CERRADO = false;
    window.scrollTo(0, 0);
    try { localStorage.setItem(CLAVE, '1'); } catch (e) {}
    document.dispatchEvent(new CustomEvent('sobre:abierto'));
  }

  function fundido(duracion) {
    sobre.style.transition = 'opacity ' + duracion + 's ease';
    sobre.style.opacity = '0';
    setTimeout(terminar, duracion * 1000 + 30);
  }

  function abrir() {
    if (abierto) return;
    abierto = true;
    sobre.classList.add('sobre--abriendo');

    var reducir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var gsap = window.gsap;
    if (reducir || !gsap) { fundido(reducir ? 0.5 : 0.6); return; }

    var tl = gsap.timeline({ defaults: { ease: 'power2.inOut' }, onComplete: terminar });

    // 1) El lacre se parte en dos y cae
    tl.to(mitades[0], { x: -10, y: 140, rotation: -32, opacity: 0, duration: 0.55, ease: 'power2.in' }, 0)
      .to(mitades[1], { x: 12, y: 150, rotation: 28, opacity: 0, duration: 0.55, ease: 'power2.in' }, 0.03)
      .to(ayuda, { opacity: 0, duration: 0.25 }, 0)
      .to(saltar, { opacity: 0, duration: 0.2 }, 0);

    // 2) La solapa se abre en 3D (a mitad de giro pasa por detrás de la tarjeta)
    tl.to(solapa, { rotationX: 180, duration: 0.55, ease: 'power2.inOut' }, 0.15)
      .set(solapa, { zIndex: 0 }, 0.42);

    // 3) Sale la tarjeta hacia arriba
    tl.to(tarjeta, { yPercent: -62, duration: 0.5, ease: 'power2.out' }, 0.62);

    // 4) La tarjeta crece, el sobre baja y todo se funde con la portada
    tl.to(tarjeta, { scale: 1.25, opacity: 0, duration: 0.5, ease: 'power1.in' }, 1.1)
      .to([bolsillo, solapa], { y: 60, opacity: 0, duration: 0.45, ease: 'power1.in' }, 1.1)
      .to(sobre, { opacity: 0, duration: 0.45, ease: 'power1.inOut' }, 1.15);
  }

  escena.addEventListener('click', abrir);
  lacre.addEventListener('click', function (e) { e.stopPropagation(); abrir(); });
  saltar.addEventListener('click', function (e) {
    e.stopPropagation();
    if (abierto) return;
    abierto = true;
    fundido(0.3);
  });
})();
