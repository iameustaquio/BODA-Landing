# Invitación de boda · Natalia & Eustaquio

Landing de una sola página (HTML, CSS y JavaScript puros) pensada para GitHub Pages.

## Estructura

```
index.html          → la página
css/estilos.css     → colores, tipografías y diseño
js/main.js          → saludo y preboda, ilustraciones, animaciones, calendario…
js/idioma.js        → elige la versión (?i=CODIGO) y pone los textos en spanglish
js/correa.js        → la correa de Bimbo que se dibuja con el scroll
data/invitados.js   → las 3 versiones (código, saludo, preboda, idioma)
data/textos-spanglish.js → textos de la versión spanglish (clave → texto)
js/vendor/          → GSAP + ScrollTrigger (animaciones), copiados aquí
fonts/              → tipografías (Archivo, EB Garamond, Homemade Apple)
img/bimbo/          → ilustraciones de Bimbo (01-portada.png … 12-cierre.png)
img/deco/           → textura de papel (papel.webp y papel-vino.webp)
img/icono/          → icono «N y E» (pestaña y pantalla de inicio)
img/og-preview.jpg  → imagen de la vista previa al compartir por WhatsApp
vip/, inglesitos/   → direcciones bonitas que redirigen a cada versión
fotos/              → dirección del QR de las mesas (sin sobre, directa a las fotos)
js/sobre.js         → el sobre de entrada (lacre, solapa, tarjeta)
js/dia.js           → modo «hoy es el día» según la fecha en España
js/bimbo.js         → rascar a Bimbo (portada) y lanzar la pelota (cierre)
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

- **Textos de Bimbo:** todo lo que dice Bimbo en primera persona («yo», «me», «mi humana»…) va con la clase `.bimbo` (letra Homemade Apple). Los datos prácticos e informativos van en texto normal (EB Garamond).
- **Spanglish:** cada texto traducible del HTML lleva `data-t="clave"`; su texto en spanglish está en `data/textos-spanglish.js`. Si añades un texto nuevo, ponle su `data-t` y añade la clave allí.
- **Versión:** al cambiar el CSS o el JS, sube el número `?v=` de `index.html` (en los tres archivos a la vez) para que los móviles no usen la copia vieja guardada en caché.

## La correa de Bimbo

El punto donde nace la correa (el collar de Bimbo en la ilustración de la portada) se ajusta
al principio de `css/estilos.css`:

- `--correa-collar-x`: posición horizontal dentro de la ilustración (0 = borde izquierdo, 1 = derecho).
- `--correa-collar-y`: posición vertical (0 = arriba, 1 = abajo).

## Ilustraciones

Las de las secciones (02 a 12) se «dibujan» solas al hacer scroll (una máscara con un garabato a mano, en `js/main.js`, apartado 2b). La de la portada se descubre con el sobre.

Deja tus PNG (fondo transparente, **máximo 1000 px de ancho** para que la web
cargue rápido en el móvil) en `img/bimbo/` con estos nombres y aparecerán solos
en lugar de los recuadros provisionales:

01-portada · 02-beso-de-tres · 03-cuenta-atras · 04-preboda · 05-ayuntamiento · 06-taxi ·
07-sigar · 08-recena · 09-abanico · 10-hotel · 11-fotos · 12-cierre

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

- Las canciones se buscan en Deezer (fragmentos de 30 s, por JSONP; con `?debug=dj` se ven los intentos bajo el buscador) y las peticiones se apuntan en la hoja de Google a través del Apps Script cuya dirección está en `data/config.js` (`urlDJ`). Solo se envía el número de la canción, nunca el nombre de quien la pide.
- Sin `urlDJ` (`urlDJ: ''`) todo funciona menos apuntar la canción: Bimbo dice que se le ha soltado el cable y la lista sale vacía.
- Si cambias el Apps Script y lo vuelves a implantar como versión nueva, la dirección /exec no cambia. Si creas una implantación nueva, pega la nueva en `urlDJ`.
- `?fecha=2027-05-22T15:00` muestra el botón «Pedir una canción» arriba; desde el domingo 23 (`?fecha=2027-05-23`) se oculta el buscador y queda la lista «Lo que pedisteis».

## Ilustraciones por capas y extras (se usan solas en cuanto existan)

- `img/bimbo/01-portada-sin-cola.png`, `01-portada-feliz.png`, `01-portada-cola.png` → Bimbo se rasca: cara feliz y cola que se mueve. Mismo tamaño de lienzo las tres. El punto de giro de la cola se ajusta con `--cola-giro-x` / `--cola-giro-y` al principio de `css/estilos.css`.
- `img/bimbo/12-cierre.png` (Bimbo corriendo tras la pelota, mirando a la derecha; es también la ilustración del cierre) y `img/bimbo/12-cierre-vuelta.png` (volviendo con la pelota en la boca, mirando a la izquierda). Mientras no exista `12-cierre.png`, al lanzar solo vuela la pelota y vuelve rebotando.
- `img/deco/pelota.png` y `img/deco/lacre.png`.
