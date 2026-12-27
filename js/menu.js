/* =================================================================
   ¿CARNE O PESCADO?  (dentro de LA FIESTA)
   -----------------------------------------------------------------
   Cada persona elige plato y escribe su nombre. Se guarda en la
   pestaña "Menú" de la misma hoja que las canciones (data/config.js →
   urlDJ), que NUNCA devuelve esos nombres a la web.

   - Desde un mismo móvil se puede apuntar a varias personas (parejas,
     familias) y cambiar el plato de cualquiera de ellas: cada una lleva
     una clave al azar, y al cambiar se corrige su fila, no se duplica.
   - Solo se ve antes del viernes 21/05/2027.
   - Para poner qué carne y qué pescado son: los textos
     menu.carne.detalle y menu.pescado.detalle de index.html (y de
     data/textos-spanglish.js).
   ================================================================= */

(function () {
  'use strict';

  var bloque = document.getElementById('menu');
  if (!bloque) return;

  var T = window.T || function (k, d) { return d; };
  var DESTINO = (window.CONFIG && window.CONFIG.urlDJ) || '';
  function $(id) { return document.getElementById(id); }
  var form = $('menu-form'), nombre = $('menu-nombre'), boton = $('menu-enviar');
  var mensaje = $('menu-mensaje'), lista = $('menu-lista'), varios = $('menu-varios');
  var ALMACEN = 'boda-menu';
  var editando = null;     // clave de la persona que se está cambiando

  nombre.placeholder = T('menu.nombre', 'Nombre y apellido');

  var apuntados = [];
  try { apuntados = JSON.parse(localStorage.getItem(ALMACEN) || '[]') || []; } catch (e) {}
  function guardar() { try { localStorage.setItem(ALMACEN, JSON.stringify(apuntados)); } catch (e) {} }

  function recalcular() { if (window.recalcularCorrea) window.recalcularCorrea(); }
  function decir(texto) { mensaje.textContent = texto || ''; recalcular(); }
  function elegido() { var r = form.querySelector('input[name="plato"]:checked'); return r ? r.value : ''; }
  function nombrePlato(p) { return p === 'Carne' ? T('menu.carne', 'Carne') : T('menu.pescado', 'Pescado'); }
  function textoBoton() {
    boton.textContent = editando ? T('menu.cambiar', 'Cambiar mi plato') : T('menu.enviar', 'Apuntar mi plato');
  }

  function claveNueva() {
    var s = '', abc = 'abcdefghijkmnpqrstuvwxyz23456789', i;
    var n = new Uint8Array(12);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(n);
    else for (i = 0; i < 12; i++) n[i] = Math.random() * 256;
    for (i = 0; i < 12; i++) s += abc[n[i] % abc.length];
    return s;
  }

  function pintar() {
    lista.innerHTML = '';
    apuntados.forEach(function (p) {
      var li = document.createElement('li');
      var quien = document.createElement('span');
      quien.className = 'menu__quien';
      quien.textContent = p.nombre + ' · ' + nombrePlato(p.plato);
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'menu__editar etiqueta';
      b.textContent = T('menu.editar', 'Cambiar');
      b.setAttribute('aria-label', T('menu.editar', 'Cambiar') + ': ' + p.nombre);
      b.addEventListener('click', function () {
        editando = p.clave;
        nombre.value = p.nombre;
        form.querySelector('input[value="' + p.plato + '"]').checked = true;
        textoBoton();
        decir('');
        form.scrollIntoView({ block: 'center', behavior: 'smooth' });
      });
      li.appendChild(quien);
      li.appendChild(b);
      lista.appendChild(li);
    });
    lista.hidden = varios.hidden = !apuntados.length;
    recalcular();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var plato = elegido(), quien = nombre.value.replace(/\s+/g, ' ').trim();
    if (!plato) { decir(T('menu.falta.plato', 'Primero elige: ¿carne o pescado?')); return; }
    if (quien.length < 2) { decir(T('menu.falta.nombre', 'Dime quién eres, que si no me lo como yo.')); nombre.focus(); return; }
    nombre.blur();
    var clave = editando || claveNueva();
    boton.disabled = true;
    boton.textContent = T('menu.enviando', 'Apuntando…');
    decir('');

    function terminar() { boton.disabled = false; textoBoton(); }
    function fallo() {
      terminar();
      decir(T('menu.error', 'Se me ha caído el boli. Prueba otra vez.'));
    }
    if (!DESTINO) { setTimeout(fallo, 400); return; }

    var ac = new AbortController();
    var reloj = setTimeout(function () { ac.abort(); }, 15000);
    fetch(DESTINO, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },   // sin consulta previa (CORS)
      body: JSON.stringify({ tipo: 'menu', clave: clave, nombre: quien, plato: plato }),
      signal: ac.signal
    }).then(function (r) { return r.json(); }).then(function (res) {
      clearTimeout(reloj);
      if (!res || !res.ok) { fallo(); return; }
      var ya = apuntados.filter(function (p) { return p.clave === clave; })[0];
      if (ya) { ya.nombre = quien; ya.plato = plato; }
      else apuntados.push({ clave: clave, nombre: quien, plato: plato });
      guardar();
      editando = null;
      form.reset();
      terminar();
      pintar();
      decir(T('menu.exito', 'Apuntado. Si sobra algo, me lo traéis en un táper.'));
    }).catch(function () { clearTimeout(reloj); fallo(); });
  });

  form.addEventListener('change', function () { if (mensaje.textContent) decir(''); });

  function segunElDia() { bloque.hidden = (window.FASE_DIA || 'antes') !== 'antes'; recalcular(); }
  textoBoton();
  pintar();
  segunElDia();
  document.addEventListener('dia:cambio', segunElDia);
})();
