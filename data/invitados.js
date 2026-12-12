/* =================================================================
   VERSIONES DE LA INVITACIÓN
   -----------------------------------------------------------------
   Ya no hay un enlace por invitado: hay 3 versiones.

   1) Amigos con preboda   → https://.../?i=K7M2QX
   2) Luis y Ade (spanglish, con preboda) → https://.../?i=W8HN3J
   3) Enlace general, SIN preboda → https://.../  (sin código, o con
      cualquier código que no esté en esta lista)

   Campos de cada versión:
   - codigo:  6 caracteres aleatorios que no revelan nada. Solo
              mayúsculas y números, sin O/0 ni I/1.
   - saludo:  el saludo de la portada.
   - para:    a quién va dirigido el sobre de entrada ("Para: amigos").
   - preboda: true si se ve la sección de la preboda, false si no.
   - idioma:  "es" (español) o "spanglish".
   ================================================================= */

window.INVITADOS = [
  { codigo: "K7M2QX", saludo: "¡Hola, amigos!",       para: "amigos",     preboda: true, idioma: "es" },
  { codigo: "W8HN3J", saludo: "Hello, Luis & Ade!",   para: "Luis & Ade", preboda: true, idioma: "spanglish" }
];

// Versión por defecto (enlace sin código o con un código que no existe)
window.INVITADO_GENERAL = { codigo: "", saludo: "¡Hola, amigos!", para: "amigos", preboda: false, idioma: "es" };
