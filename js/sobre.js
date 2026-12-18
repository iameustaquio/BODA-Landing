/* =================================================================
   SOBRE DE ENTRADA
   -----------------------------------------------------------------
   Al abrir la invitación se ve un sobre cerrado con un lacre. Al
   tocarlo (o cualquier parte del sobre): el lacre se parte y cae, la
   solapa se abre en 3D, sale la tarjeta y se funde con la portada
   (una sola línea de tiempo de GSAP de ~2 s, ver abajo). No se abre
   hasta que la letra y la ilustración de la portada están listas.
   - ?sobre=no: sin sobre (lo decide js/idioma.js).
   - Quien ya lo abrió antes en este móvil ve además "Saltar".
   - Si existe img/deco/lacre.png, se usa como lacre.
   - Con "reducir movimiento": un simple fundido.
   Mientras tanto, la página de detrás ya va cargando (letras e
   ilustración de la portada), para que al abrir no haya esperas.
   Al terminar quita el sobre y avisa con el evento "sobre:abierto"
   (entonces empiezan la correa y el scroll).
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
  var portada = document.querySelector('#portada .contenido');

  /* ---------------------------------------------------------------
     Antes de abrir: la letra de la portada y su ilustración, listas
     (document.fonts.ready + img.decode()). Si se toca antes, se
     espera y se abre en cuanto lo estén (máximo 4 s).
     --------------------------------------------------------------- */
  function imagenPortada() {
    return new Promise(function (listo) {
      function buscar() {
        var fig = document.querySelector('#portada .ilustracion');
        var img = fig && fig.querySelector('img');
        if (!fig || fig.hidden) return listo();
        if (!img) return setTimeout(buscar, 50);
        if (img.complete && img.naturalWidth) {
          (img.decode ? img.decode() : Promise.resolve()).then(listo, listo);
        } else {
          img.addEventListener('load', function () {
            (img.decode ? img.decode() : Promise.resolve()).then(listo, listo);
          }, { once: true });
          img.addEventListener('error', listo, { once: true });
          // por si la figura se oculta (no existe la imagen)
          setTimeout(function () { if (fig.hidden) listo(); }, 300);
        }
      }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buscar);
      else buscar();
    });
  }
  var listo = Promise.race([
    Promise.all([document.fonts ? document.fonts.ready : Promise.resolve(), imagenPortada()]),
    new Promise(function (r) { setTimeout(r, 4000); })
  ]);

  function terminar() {
    if (sobre.parentNode) sobre.parentNode.removeChild(sobre);
    html.classList.remove('sobre-cerrado');
    if (portada) {
      portada.style.removeProperty('transition');
      if (window.gsap) window.gsap.set(portada, { clearProps: 'transform,opacity,willChange' });
      else { portada.style.removeProperty('opacity'); portada.style.removeProperty('transform'); }
    }
    window.SOBRE_CERRADO = false;
    window.scrollTo(0, 0);
    try { localStorage.setItem(CLAVE, '1'); } catch (e) {}
    // La correa y el scroll empiezan ahora
    document.dispatchEvent(new CustomEvent('sobre:abierto'));
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }

  // "Saltar" y "reducir movimiento": un fundido simple
  function fundido(duracion) {
    sobre.style.transition = 'opacity ' + duracion + 's ease';
    sobre.style.opacity = '0';
    if (portada) {
      portada.style.transition = 'opacity ' + duracion + 's ease, transform ' + duracion + 's ease';
      portada.style.opacity = '1';
      portada.style.transform = 'none';
    }
    setTimeout(terminar, duracion * 1000 + 30);
  }

  function abrir() {
    if (abierto) return;
    abierto = true;
    sobre.classList.add('sobre--abriendo');
    listo.then(animar);
  }

  /* ---------------------------------------------------------------
     La apertura: una sola línea de tiempo de GSAP, solo transform y
     opacity (con will-change mientras dura), ~2 s, pasos solapados:
       0,00 s  el lacre se parte y cae (0,4 s)
       0,25 s  la solapa se abre en 3D (0,6 s, power2.inOut)
       0,70 s  sale la tarjeta hacia arriba (0,5 s)
       1,05 s  la tarjeta se amplía y se funde; el sobre se va
       1,30 s  la portada entra desde escala 1,04 y opacidad 0
               (0,6 s, power3.out)
     --------------------------------------------------------------- */
  function animar() {
    var reducir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var gsap = window.gsap;
    if (reducir || !gsap) { fundido(reducir ? 0.5 : 0.6); return; }

    var piezas = [mitades[0], mitades[1], solapa, tarjeta, bolsillo, sobre, portada].filter(Boolean);
    gsap.set(piezas, { willChange: 'transform, opacity' });
    gsap.set(solapa, { transformPerspective: 900 });

    var tl = gsap.timeline({ onComplete: terminar });

    // 1) El lacre se parte en dos y cae
    tl.to(mitades[0], { x: -10, y: 130, rotation: -30, opacity: 0, duration: 0.4, ease: 'power2.in' }, 0)
      .to(mitades[1], { x: 12, y: 140, rotation: 26, opacity: 0, duration: 0.4, ease: 'power2.in' }, 0.02)
      .to([ayuda, saltar], { opacity: 0, duration: 0.2, ease: 'power1.out' }, 0);

    // 2) La solapa se abre en 3D (a mitad de giro pasa por detrás de la tarjeta)
    tl.to(solapa, { rotationX: 180, duration: 0.6, ease: 'power2.inOut' }, 0.25)
      .set(solapa, { zIndex: 0 }, 0.55);

    // 3) Sale la tarjeta hacia arriba
    tl.to(tarjeta, { yPercent: -62, duration: 0.5, ease: 'power2.out' }, 0.7);

    // 4) La tarjeta se amplía hasta fundirse; el sobre baja y se va
    tl.to(tarjeta, { scale: 1.6, opacity: 0, duration: 0.6, ease: 'power2.in' }, 1.05)
      .to([bolsillo, solapa], { y: 50, opacity: 0, duration: 0.45, ease: 'power1.in' }, 1.05)
      .to(sobre, { opacity: 0, duration: 0.55, ease: 'power1.inOut' }, 1.2);

    // 5) La portada entra (de 1,04 y transparente a su sitio)
    if (portada) {
      tl.fromTo(portada, { scale: 1.04, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.6, ease: 'power3.out' }, 1.3);
    }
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
