/* =================================================================
   LISTA DE INVITADOS
   -----------------------------------------------------------------
   Cada invitado recibe un enlace del tipo:  https://.../?i=CODIGO

   Campos de cada invitado:
   - codigo:  6 caracteres aleatorios (no deben revelar el nombre).
              Usa solo letras mayúsculas y números; evita O/0 e I/1
              para que no se confundan.
   - nombre:  cómo se le saluda en la portada ("¡Hola, Tía Carmen!").
   - preboda: true si está invitado a la preboda, false si no.
   - idioma:  "es" (español) o "spanglish".

   Para añadir un invitado, copia una línea, cambia los datos
   y no olvides la coma al final.
   ================================================================= */

window.INVITADOS = [
  { codigo: "K7M2QX", nombre: "Tía Carmen", preboda: true,  idioma: "es" },
  { codigo: "R4TP9B", nombre: "Primo Javi", preboda: false, idioma: "es" },
  { codigo: "W8HN3J", nombre: "Luis & Ade", preboda: true,  idioma: "spanglish" }
];
