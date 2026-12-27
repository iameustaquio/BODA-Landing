# Invitación de boda · Natalia & Eustaquio

Landing de una sola página (HTML, CSS y JavaScript puros) pensada para GitHub Pages.

## Estructura

```
index.html          → la página
css/estilos.css     → colores, tipografías y diseño
js/main.js          → saludo y preboda, ilustraciones, animaciones, calendario…
js/idioma.js        → elige la versión (?i=CODIGO) y pone los textos en spanglish
js/correa.js        → la correa de Bimbo que se dibuja con el scroll
js/menu.js          → «¿Carne o pescado?», en La Fiesta (se guarda en la hoja, pestaña Menú)
js/papel.js         → el borde de papel rasgado de la preboda y del cierre
data/invitados.js   → las 3 versiones (código, saludo, preboda, idioma)
data/textos-spanglish.js → textos de la versión spanglish (clave → texto)
js/vendor/          → GSAP + ScrollTrigger (animaciones), copiados aquí
fonts/              → tipografías (Archivo, EB Garamond, Homemade Apple, Nothing You Could Do…)
img/bimbo/          → ilustraciones de Bimbo (01-portada.png … 12-cierre.png)
img/deco/           → textura de papel (papel.webp y papel-vino.webp)
img/icono/          → icono «N y E» (pestaña y pantalla de inicio)
img/og-preview.jpg  → imagen de la vista previa al compartir por WhatsApp
vip/, inglesitos/   → direcciones bonitas que redirigen a cada versión
fotos/              → dirección del QR de las mesas (sin sobre, directa a las fotos)
js/sobre.js         → el sobre de entrada (lacre, solapa, tarjeta)
js/dia.js           → modo «hoy es el día» según la fecha en España
js/bimbo.js         → un detalle escondido
js/dj.js            → «Pídele al DJ»: reproductor de CD, buscador y peticiones
data/config.js      → la dirección (/exec) del Apps Script de la hoja del DJ (urlDJ)
dj/                 → dirección del QR del DJ (sin sobre, directa a la sección)
```

## Cómo verla en tu ordenador

1. Descarga el proyecto (botón verde **Code → Download ZIP** en GitHub) y descomprímelo.
2. Haz doble clic en `index.html`. Se abrirá en tu navegador.
3. Para probar una versión, añade `?i=CODIGO` al final de la dirección, por ejemplo
   `.../index.html?i=K7M2QX`.

## Reglas para futuros cambios

- **Textos de Bimbo:** todo lo que dice Bimbo en primera persona («yo», «me», «mi humana»…) va con la clase `.bimbo` (letra Nothing You Could Do). Los datos prácticos e informativos van en texto normal (EB Garamond).
- **Spanglish:** cada texto traducible del HTML lleva `data-t="clave"`; su texto en spanglish está en `data/textos-spanglish.js`. Si añades un texto nuevo, ponle su `data-t` y añade la clave allí.
- **Versión:** al cambiar el CSS o el JS, sube el número `?v=` de `index.html` (en los tres archivos a la vez) para que los móviles no usen la copia vieja guardada en caché.

## La correa de Bimbo y la aparición del contenido

- El contenido aparece por bloques, una sola vez, cuando cada bloque entra al 85 % de la pantalla, y no se vuelve a ocultar (`js/main.js`, apartado 3). Al entrar con `#` (p. ej. `/dj/`) o al recargar a media página, lo que queda por encima o en pantalla ya sale mostrado.
- La correa es solo decoración: un SVG por sección, que sigue al scroll con suavizado (sin rebote) con la punta al 72 % de la pantalla. Solo se recalcula al cambiar el ancho de la ventana o el alto del contenido. En pantallas anchas no cruza nunca la columna de texto.

El punto donde nace la correa (el collar de Bimbo en la ilustración de la portada) se ajusta
al principio de `css/estilos.css`:

- `--correa-collar-x`: posición horizontal dentro de la ilustración (0 = borde izquierdo, 1 = derecho).
- `--correa-collar-y`: posición vertical (0 = arriba, 1 = abajo).

## Ilustraciones

Las de las secciones se «dibujan» solas al hacer scroll (una máscara con un garabato a mano, en `js/main.js`, apartado 2b). La de la portada se descubre con el sobre.

Deja tus PNG (fondo transparente, **máximo 1000 px de ancho**) en `img/bimbo/` con estos nombres y aparecerán solos. Mientras un archivo no exista, su figura no se ve (nunca sale un hueco):

01-portada · 02-beso-de-tres · 03-cuenta-atras · 04-preboda · 05-ayuntamiento · 06-taxi ·
07-sigar · 09-abanico · 10-hotel · 13-dj (Bimbo con cascos, en el DJ) · 11-fotos · 12-cierre

- **WebP:** junto a cada PNG hay una copia `.webp` (calidad ~80, máx. 1000 px) que es la que se usa; el PNG queda de respaldo. Si añades un PNG nuevo sin su `.webp`, se usa el PNG. La de fotos y la de la fiesta (su WebP pesaba más) van solo en PNG (lista `SIN_WEBP` en `js/main.js`).
- **Medidas:** cada figura lleva `data-ancho` y `data-alto` (las del PNG) para reservar su sitio mientras carga. Si cambias una ilustración por otra de distinta proporción, actualízalos.

## Las 3 versiones (enlaces)

| Versión | Enlace | Preboda | Idioma |
|---|---|---|---|
| Amigos con preboda | https://iameustaquio.github.io/BODA-Landing/vip (= `?i=K7M2QX`) | sí | es |
| Luis y Ade | https://iameustaquio.github.io/BODA-Landing/inglesitos (= `?i=W8HN3J`) | sí | spanglish |
| General (sin preboda) | https://iameustaquio.github.io/BODA-Landing/ | no | es |

Las carpetas `vip/` e `inglesitos/` solo contienen una página que redirige al instante a la invitación con su código (y tiene la misma vista previa para WhatsApp).

## Probar fechas y el sobre

- `?fecha=2027-05-22T15:00` hace que la web se comporte como si fuera ese momento (hora de España). Se combina con el código: `?i=K7M2QX&fecha=2027-05-21T20:00`.
- `?sobre=no` abre la invitación sin el sobre (lo usa `/fotos`).
- Si dejas `img/deco/lacre.png`, se usa como lacre en lugar del dibujado.

## Pídele al DJ

- Las canciones se buscan en Deezer (fragmentos de 30 s, por JSONP) y las peticiones se apuntan en la hoja de Google a través del Apps Script cuya dirección está en `data/config.js` (`urlDJ`). Solo se envía el número de la canción, nunca el nombre de quien la pide.
- Sin `urlDJ` (`urlDJ: ''`) todo funciona menos apuntar la canción: Bimbo dice que se le ha soltado el cable y la lista sale vacía.
- Si cambias el Apps Script y lo vuelves a implantar como versión nueva, la dirección /exec no cambia. Si creas una implantación nueva, pega la nueva en `urlDJ`.
- `?fecha=2027-05-22T15:00` muestra el botón «Pedir una canción» arriba; desde el domingo 23 (`?fecha=2027-05-23`) se oculta el buscador y queda la lista «Lo que pedisteis».

## Prueba de letras para Bimbo

La letra de Bimbo (`.bimbo`) es **Nothing You Could Do** (elegida en la prueba; antes era Homemade Apple, que sigue en los títulos). Para volver a comparar: `?letra=0` (Homemade Apple, la anterior), `?letra=2` (Shadows Into Light Two) o `?letra=3` (Kalam). Los títulos no cambian. Las letras y su CSS (`css/letras-prueba.css`) solo se descargan en ese modo. Sin `?letra`, todo sigue igual.

## Extras (se usan solos en cuanto existan)

- `img/deco/lacre.png` → el lacre del sobre.
