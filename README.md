# Descubrimiento muy mejorado · Tienda UCJC (DFE 76042)

Pieza **Descubrimiento** alternativa para la [Tienda UCJC](https://cesar-andress.github.io/tienda-ucjc-shell/):
catálogo editorial con la identidad de la UCJC, transiciones en todo, y un **modo Black Friday** aparte
con un globo en directo que se recorre haciendo scroll (inspirado en el *Live Globe* de Shopify).

## Versión actual: v0.5.0

Evidencia de la secuencia del 16/12 (8 pasos, capturas, consola y deuda): [docs/EVIDENCIA-16-12.md](docs/EVIDENCIA-16-12.md).

`remote.js`: https://juampee.github.io/descubrimiento-muy-mejorado/v0.5.0/remote.js

Shell `v0.3.20` · contratos `v0.2.17` · 45 tests (`npm test`).

### Nuevo en v0.5.0 (contratos `@2` del 14/12)

| Evento | Qué hace Descubrimiento |
| --- | --- |
| Manda `ucjc:descubrimiento:anadir-al-carrito@2` `{ productoId, nombre, precio, cantidad, moneda }` | Cada añadido sale como `@1` (precio en euros, para Compra A) y en el mismo instante como `@2` con el **precio en la moneda que se ve** (Opción A). Compra B y C emparejan los dos y añaden una sola vez. Mismo `productoId` y mismo nombre siempre, para que Compra agregue en una línea. |
| Escucha `ucjc:compra:carrito-cambiado@2` | «En el carrito (3)», bolsa y mini cesta con lo que dice Compra; los precios del carrito se pasan desde su moneda a la que se ve. Si Compra responde al momento, la cesta no se cuenta dos veces. |
| Escucha `ucjc:datos:lista-pedidos-cambiada@2` | «Vuelve a comprar» con el último pedido; ignora ecos viejos por `revision`; `logout` lo quita. |


### Secuencia de integración del 16/12 (probada en el shell real)

Query: `?identidad=b&descubrimiento=c&compra=c&datos=b` (también probada con `compra=b`).

| Paso | Resultado |
| --- | --- |
| 1 Login demo | `sesion-cambiada@1` · Datos: `lista@2` causa `login` |
| 2–3 EUR → USD → EUR + misma camiseta | `anadir-al-carrito@1` + `@2` (19,99 EUR · 21,99 USD · 19,99 EUR) · Compra: **1 línea · cantidad 3** · Descubrimiento: «En el carrito (3)» |
| 4 Confirmar | `pedido-confirmado@2` con una moneda · `carrito-cambiado@2` vacío |
| 5 Mis pedidos | `lista@2` causa `pedido`, revision 2 · el pedido se ve |
| 6 Logout | `lista@2` usuario `null`, causa `logout` · Datos sin ningún pedido en pantalla |
| 7 Login otra vez | `lista@2` causa `login`, revision 3 · vuelve el pedido (IndexedDB) |
| 8 Preferencias | inglés: Identidad, Descubrimiento, Compra C y Datos cambian de idioma |

### Qué manda

| Evento | Cuándo |
| --- | --- |
| `ucjc:descubrimiento:anadir-al-carrito@1` | Al añadir (tarjeta, ficha, Black Friday y «Vuelve a comprar»). |
| `ucjc:descubrimiento:campana-cambiada@1` | Al cargar, y al encender y apagar el Black Friday. |
| `ucjc:descubrimiento:moneda-cambiada@1` | Al cargar y al cambiar €/$/£. |
| `ucjc:descubrimiento:seleccion-cambiada@1` `{ productoId, nombre, precio, momento }` | **Nuevo.** Al abrir la ficha de un producto; al cerrarla, el mismo mensaje con `productoId`, `nombre` y `precio` a `null`. El precio va en euros, igual que en el carrito. Rehacer la ficha por moneda o idioma no manda nada. |

### Qué escucha y qué se ve (nuevo en v0.4.0)

| Evento | Reacción visible |
| --- | --- |
| `ucjc:compra:carrito-cambiado@1` | **«En el carrito (2)»** en la tarjeta y en la ficha de cada producto del carrito; la bolsa y la mini cesta muestran lo que dice Compra. Al vaciarse, se quitan. |
| `ucjc:identidad:preferencias-cambiadas@1` | Traduce el catálogo (textos, categorías, colores, nombres, descripciones y detalles) al inglés y vuelve al español, sin perder búsqueda, filtros, moneda ni cesta. Precios al estilo del idioma. En **compacta**, tarjetas más pequeñas y más juntas. |
| `ucjc:compra:checkout-iniciado@1` | Aviso fijo **«Pago en curso · 2 productos · 39,98 €»** y pausa de «añadir» para no duplicar el pedido, hasta que el carrito se vacía, llega la lista de pedidos o se pulsa «Seguir comprando». |
| `ucjc:datos:lista-pedidos-cambiada@1` | Bloque **«Vuelve a comprar»** con el último pedido y el total de pedidos. Si la pieza vio la cesta de ese pedido, enseña esos productos con «Añadir otra vez»; si no, los más repetidos. Desaparece al cerrar sesión. |

### Tests

`test/contratos.test.js` (16): campos exactos de la selección al abrir y al cerrar, sin selecciones de más al cambiar de moneda, precio en euros, marcas de carrito y bolsa, carrito vacío, traducción ida y vuelta conservando el estado (y el nombre de catálogo en el carrito), densidad, pausa durante el pago y «Seguir comprando», «Vuelve a comprar» con repetir pedido, lista vacía, campus sin colores a mano y desmontaje. Más `test/descubrimiento.test.js` (19).

### Lo que no ha dado tiempo

- Los textos del modo Black Friday (la historia del globo) siguen solo en español.
- Idiomas: español e inglés (otro idioma usa inglés).

## Qué incluye

**Tienda normal**
- Hero editorial con producto rotando, cinta de ventajas y cifras.
- Buscador instantáneo (sin tildes, tecla `/`), categorías con indicador animado y orden por precio o valoración.
- Rejilla con reordenación animada (FLIP), cambio de color por variante, añadir rápido con talla.
- Ficha de producto con *morph* desde la tarjeta, color, talla, cantidad y «Combina con».
- Animación del producto volando a la bolsa y aviso de confirmación.
- Mini cesta (icono arriba a la derecha): lo añadido en esta visita agrupado por producto, total y botón «Ir al carrito y pagar» que lleva a la pieza Compra.
- Se adapta al ancho del hueco que le dé la tienda (container queries), no al de la ventana.

**Black Friday** (botón «Black Friday» arriba), en registro editorial: tinta, papel crema y granate, sin brillos ni neón.
- Portada tipográfica en Playfair, cuenta atrás al 27/11 entre filetes finos.
- Mapa-globo como una lámina de atlas: punteado crema, trazos finos desde el campus de Villafranca y el nombre de cada ciudad en cursiva. Se puede arrastrar.
- Capítulos al hacer scroll (I–VII): el mapa viaja a Villafranca, Europa y Latinoamérica, cada parada con su oferta.
- Piezas por tiempo limitado con stock y temporizador, un sobre lacrado que se abre y la colección entera rebajada.
- Los pedidos del mapa son **simulados** (se indica en pantalla).

El modo Black Friday **no toca la tienda normal**: precios, filtros y estado van por separado, y al salir se desmonta.

## Identidad visual: contrato `presentacion-campus@1` (desde v0.2.0)

La pieza usa **solo** los tokens comunes del shell (`comun/campus.css`), así la tienda entera comparte color, letra y radios:

- **Color:** `--ucjc-ink`, `--ucjc-muted`, `--ucjc-fog`, `--ucjc-mist`, `--ucjc-panel`, `--ucjc-edge`, `--ucjc-brand`, `--ucjc-brand-bright`, `--ucjc-leaf`, `--ucjc-warn`. Los tonos intermedios se mezclan desde esos tokens con `color-mix()`.
- **Tipografía:** `--ucjc-font-sans` (Figtree) y `--ucjc-font-display` (Fraunces). Ninguna fuente propia.
- **Radios y espacios:** `--ucjc-radius`, `--ucjc-space`, `--ucjc-space-lg` (y múltiplos con `calc()`); animaciones con `--ucjc-ease`.
- Cada `var()` lleva **valor de reserva** (el mismo del shell): fuera de la tienda la pieza se ve igual.
- **Cero** declaraciones forzadas; los colores de las prendas y del globo también salen de los tokens.
- Un test (`presentacion-campus@1`) falla si aparece un color escrito a mano fuera de un valor de reserva, una fuente propia o una declaración forzada.

Antes (v0.1.0): 101 colores a mano, 7 declaraciones forzadas y tipografía propia. Ahora: 0, 0 y 0.

## Contrato

| | |
| --- | --- |
| Custom element | `ucjc-descubrimiento` |
| Export por defecto | `{ nombre: 'descubrimiento', version: '0.4.0' }` |
| Emite | `ucjc:descubrimiento:anadir-al-carrito@1` con **solo** `productoId`, `nombre`, `precio`, `cantidad` |
| Emite | `ucjc:descubrimiento:campana-cambiada@1` con **solo** `activa`, `codigo`, `etiqueta`, `momento` |
| Emite | `ucjc:descubrimiento:moneda-cambiada@1` con **solo** `moneda` (`EUR`/`USD`/`GBP`) y `momento`, al cargar y al cambiar (v0.3.0) |
| Emite | `ucjc:descubrimiento:seleccion-cambiada@1` con **solo** `productoId`, `nombre`, `precio`, `momento`: al abrir la ficha, y con los tres primeros a `null` al cerrarla (v0.4.0) |
| Escucha | `carrito-cambiado@1`, `preferencias-cambiadas@1`, `checkout-iniciado@1`, `lista-pedidos-cambiada@1` (v0.4.0, ver arriba) |

- Ids y precios `prod-101`…`prod-108` se mantienen; se añaden `prod-109`…`prod-114`.
- El mismo producto viaja **siempre** con el mismo `productoId` y el mismo `nombre` de catálogo, para que Compra A y B lo traten igual (Compra B lo agrupa en una línea). Talla y color se eligen en la ficha pero no viajan: no están en el contrato.
- En Black Friday, `precio` es el precio rebajado.
- El selector de moneda (€/$/£) solo cambia lo que se ve; `precio` en el carrito va **siempre en euros**, como dice `anadir-al-carrito@1`.
- Emite `ucjc:descubrimiento:campana-cambiada@1` (**firmado**) con `activa`, `codigo`, `etiqueta`, `momento`: al cargar la pieza, al encender y al apagar el Black Friday.
- Emite con `ucjcCampus.emitir` y escucha con `ucjcCampus.escuchar` si el shell lo ofrece (comprueba `ucjcCampus.version === '1'`); si no, con `window`. `disconnectedCallback` quita todos los oyentes.

## Uso

```html
<ucjc-descubrimiento></ucjc-descubrimiento>
<!-- abrir directamente en Black Friday -->
<ucjc-descubrimiento modo="black-friday"></ucjc-descubrimiento>
<script type="module" src="https://<usuario>.github.io/descubrimiento-muy-mejorado/v0.3.0/remote.js"></script>
```

## Desarrollo

```bash
npm install
npm run dev        # demo con registro de eventos
npm test           # vitest + jsdom
npm run build      # dist/remote.js
npm run tierra     # regenera src/tierra.js (puntos del globo, Natural Earth 110m)
```

Publicación: el workflow `publicar.yml` sube la demo a la raíz de `gh-pages` en cada push a `main`
y `remote.js` a `gh-pages/vX.Y.Z/` en cada tag. En *Settings → Pages* elegid **Deploy from a branch → `gh-pages` / root**.

## Accesibilidad

Respeta `prefers-reduced-motion` (sin animaciones ni giro del globo), foco visible, `Escape` cierra la ficha,
roles de pestañas, radios y diálogo.
