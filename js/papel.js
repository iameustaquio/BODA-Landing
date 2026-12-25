/* ===================================================================
   EL PAPEL RASGADO DE LOS BLOQUES VINO (preboda y cierre)
   Sus bordes son irregulares, como papel de algodón roto a mano (en
   el cierre solo el de arriba: abajo se acaba la página). El recorte se calcula aquí una
   sola vez por ancho de pantalla y se pasa al CSS en dos variables
   (ver .seccion--invertida en css/estilos.css):
     --rasgado        → la forma del papel vino
     --rasgado-canto  → la misma, algo mayor: la fibra clara del canto
   js/correa.js usa la misma forma para que la correa cambie de color
   justo en el borde. Si este archivo no carga, el corte es recto.
   =================================================================== */
(function () {
  'use strict';

  var HONDO = 18;      // px: hasta dónde puede entrar la rotura
  var CANTO = 3;       // px: anchura media de la fibra clara

  // Números "al azar" siempre iguales (semilla fija)
  function azar(semilla) {
    var s = semilla;
    return function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
  }

  // Un borde: puntos [x, entrada, entrada del canto]
  function borde(ancho, semilla) {
    var r = azar(semilla), puntos = [], x = 0;
    var f1 = r() * 6, f2 = r() * 6, f3 = r() * 6;
    while (true) {
      var onda = Math.sin(x / 71 + f1) * 3.4 + Math.sin(x / 29 + f2) * 1.9 + Math.sin(x / 11 + f3) * 0.9;
      var y = 10.5 + onda + (r() - 0.5) * 2.4;
      if (r() < 0.07) y += (r() - 0.5) * 6;          // algún pellizco suelto
      y = Math.max(CANTO + 1, Math.min(HONDO, y));
      var canto = Math.max(0, y - CANTO * (0.35 + r() * 1.3));
      puntos.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10, Math.round(canto * 10) / 10]);
      if (x > ancho) break;
      x += 3 + r() * 5;
    }
    // de sobra por la derecha, por si la ventana se ensancha
    var ultimo = puntos[puntos.length - 1];
    puntos.push([9999, ultimo[1], ultimo[2]]);
    return puntos;
  }

  function poligono(arriba, abajo, k) {
    var a = arriba.map(function (p) { return p[0] + 'px ' + p[k] + 'px'; });
    var b = abajo.map(function (p) { return p[0] + 'px calc(100% - ' + p[k] + 'px)'; }).reverse();
    return 'polygon(' + a.concat(b).join(',') + ')';
  }

  // Rasga la sección y devuelve la forma para el recorte de la correa
  window.rasgarPapel = function (seccion, ancho) {
    var esCierre = seccion.id === 'cierre';
    var arriba = borde(ancho, esCierre ? 63 : 41);
    var abajo = esCierre ? [[0, 0, 0], [9999, 0, 0]] : borde(ancho, 97);
    seccion.style.setProperty('--rasgado', poligono(arriba, abajo, 1));
    seccion.style.setProperty('--rasgado-canto', poligono(arriba, abajo, 2));
    return { arriba: arriba, abajo: abajo };
  };
})();
