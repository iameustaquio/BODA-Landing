# Invitación de boda · Natalia & Eustaquio

Landing de una sola página (HTML, CSS y JavaScript puros) pensada para GitHub Pages.

## Estructura

```
index.html          → la página
css/estilos.css     → colores, tipografías y diseño
js/main.js          → invitados personalizados, ilustraciones y animaciones sobrias
js/correa.js        → la correa de Bimbo que se dibuja con el scroll
data/invitados.js   → lista de invitados (código, nombre, preboda, idioma)
js/vendor/          → GSAP + ScrollTrigger (animaciones), copiados aquí
fonts/              → tipografías (Archivo, EB Garamond, Homemade Apple)
img/bimbo/          → ilustraciones de Bimbo (01-portada.png … 12-cierre.png)
img/deco/           → textura de papel (papel.webp y papel-vino.webp)
img/icono/          → icono «N y E» (pestaña y pantalla de inicio)
img/og-preview.jpg  → imagen de la vista previa al compartir por WhatsApp
```

## Cómo verla en tu ordenador

1. Descarga el proyecto (botón verde **Code → Download ZIP** en GitHub) y descomprímelo.
2. Haz doble clic en `index.html`. Se abrirá en tu navegador.
3. Para probar un invitado, añade `?i=CODIGO` al final de la dirección, por ejemplo
   `.../index.html?i=K7M2QX`.

## Reglas para futuros cambios

- **Textos de Bimbo:** todo lo que dice Bimbo en primera persona («yo», «me», «mi humana»…) va con la clase `.bimbo` (letra Homemade Apple). Los datos prácticos e informativos van en texto normal (EB Garamond).
- **Versión:** al cambiar el CSS o el JS, sube el número `?v=` de `index.html` (en los tres archivos a la vez) para que los móviles no usen la copia vieja guardada en caché.

## La correa de Bimbo

El punto donde nace la correa (el collar de Bimbo en la ilustración de la portada) se ajusta
al principio de `css/estilos.css`:

- `--correa-collar-x`: posición horizontal dentro de la ilustración (0 = borde izquierdo, 1 = derecho).
- `--correa-collar-y`: posición vertical (0 = arriba, 1 = abajo).

## Ilustraciones

Deja tus PNG (fondo transparente, **máximo 1000 px de ancho** para que la web
cargue rápido en el móvil) en `img/bimbo/` con estos nombres y aparecerán solos
en lugar de los recuadros provisionales:

01-portada · 02-beso-de-tres · 03-cuenta-atras · 04-preboda · 05-ayuntamiento · 06-taxi ·
07-sigar · 08-recena · 09-abanico · 10-hotel · 11-fotos · 12-cierre

## Invitados de prueba

| Código | Nombre | Preboda | Idioma |
|---|---|---|---|
| K7M2QX | Tía Carmen | sí | es |
| R4TP9B | Primo Javi | no | es |
| W8HN3J | Luis & Ade | sí | spanglish |
