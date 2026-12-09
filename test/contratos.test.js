/**
 * Contratos nuevos (v0.2.16): Descubrimiento manda seleccion-cambiada@1 y escucha
 * carrito-cambiado@1, preferencias-cambiadas@1, checkout-iniciado@1 y lista-pedidos-cambiada@1.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import '../src/main.js';
import {
  EVT_SELECCION, EVT_CARRITO, EVT_CARRITO_CAMBIADO, EVT_PREFERENCIAS, EVT_CHECKOUT, EVT_LISTA, detalleSeleccion,
} from '../src/element.js';
import { PRODUCTOS_POR_ID, PRODUCTOS } from '../src/catalogo.js';
import { readFileSync } from 'node:fs';

const mandar = (n, detail) => window.dispatchEvent(new CustomEvent(n, { detail }));
const ahora = () => new Date().toISOString();
let el;
let oyentes = [];
const oir = (n) => { const l = []; const f = (e) => l.push(e.detail); window.addEventListener(n, f); oyentes.push([n, f]); return l; };
const $ = (s) => el.shadowRoot.querySelector(s);
const txt = () => el.shadowRoot.textContent.replace(/\s+/g, ' ');
const tarjeta = (id) => el.tarjetas.get(id);
const carrito = (lineas) => mandar(EVT_CARRITO_CAMBIADO, { lineas, totalLineas: lineas.reduce((t, l) => t + l.cantidad, 0), momento: ahora() });

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '';
  el = document.createElement('ucjc-descubrimiento');
  document.body.appendChild(el);
});
afterEach(() => { oyentes.forEach(([n, f]) => window.removeEventListener(n, f)); oyentes = []; el.remove(); });

describe('seleccion-cambiada@1 (lo manda Descubrimiento)', () => {
  it('al abrir la ficha manda productoId, nombre, precio y momento (exactamente esos campos)', () => {
    const sel = oir(EVT_SELECCION);
    tarjeta('prod-101').querySelector('[data-abrir]').click();
    expect(sel).toHaveLength(1);
    expect(Object.keys(sel[0]).sort()).toEqual(['momento', 'nombre', 'precio', 'productoId']);
    expect(sel[0]).toMatchObject({ productoId: 'prod-101', nombre: 'Camiseta Técnica UCJC', precio: 19.99 });
  });

  it('al cerrarla manda el mismo mensaje con productoId, nombre y precio a null', () => {
    const sel = oir(EVT_SELECCION);
    el.abrirDetalle('prod-102');
    $('.det-cerrar').click();
    expect(sel.at(-1)).toMatchObject({ productoId: null, nombre: null, precio: null });
    expect(Number.isNaN(Date.parse(sel.at(-1).momento))).toBe(false);
  });

  it('cambiar de moneda con la ficha abierta no manda selecciones de más', () => {
    el.abrirDetalle('prod-105');
    const sel = oir(EVT_SELECCION);
    el.cambiarMoneda('USD');
    expect(sel).toHaveLength(0);
    expect(el.detalle.id).toBe('prod-105');
  });

  it('el precio va en euros, como en anadir-al-carrito@1, aunque se vea en otra moneda', () => {
    el.cambiarMoneda('GBP');
    expect(detalleSeleccion(PRODUCTOS_POR_ID['prod-102']).precio).toBe(39.95);
  });
});

describe('carrito-cambiado@1 (lo escucha Descubrimiento)', () => {
  it('pone «En el carrito (2)» en la tarjeta de ese producto y el número en la bolsa', () => {
    carrito([{ productoId: 'prod-101', nombre: 'Camiseta Técnica UCJC', precio: 19.99, cantidad: 2 }]);
    const marca = tarjeta('prod-101').querySelector('[data-en-carrito]');
    expect(marca.hidden).toBe(false);
    expect(marca.textContent).toBe('En el carrito (2)');
    expect(tarjeta('prod-102').querySelector('[data-en-carrito]').hidden).toBe(true);
    expect($('[data-bolsa]').textContent).toBe('2');
  });

  it('al vaciarse el carrito quita las marcas y la bolsa vuelve a 0', () => {
    carrito([{ productoId: 'prod-101', nombre: 'x', precio: 1, cantidad: 2 }]);
    carrito([]);
    expect(tarjeta('prod-101').querySelector('[data-en-carrito]').hidden).toBe(true);
    expect($('[data-bolsa]').textContent).toBe('0');
  });
});

describe('preferencias-cambiadas@1 (lo escucha Descubrimiento)', () => {
  it('traduce los textos del catálogo al inglés y vuelve al español', () => {
    mandar(EVT_PREFERENCIAS, { idioma: 'en', densidad: 'comoda', momento: ahora() });
    expect($('[data-buscar]').placeholder).toBe('Search hoodies, mugs, backpacks…');
    expect(tarjeta('prod-102').querySelector('h3').textContent).toBe('Hoodie');
    expect(txt()).toContain('Shop the collection');
    expect($('[data-resultado]').textContent).toBe(`${PRODUCTOS.length} products`);
    mandar(EVT_PREFERENCIAS, { idioma: 'es', densidad: 'comoda', momento: ahora() });
    expect(tarjeta('prod-102').querySelector('h3').textContent).toBe('Sudadera con capucha');
  });

  it('al traducir conserva búsqueda, moneda y cesta, y el carrito sigue recibiendo el nombre de catálogo', () => {
    const add = oir(EVT_CARRITO);
    el.cambiarMoneda('USD');
    const q = $('[data-buscar]');
    q.value = 'taza'; q.dispatchEvent(new Event('input'));
    carrito([{ productoId: 'prod-107', nombre: 'Taza de graduación', precio: 9.95, cantidad: 1 }]);
    mandar(EVT_PREFERENCIAS, { idioma: 'en', densidad: 'comoda', momento: ahora() });
    expect($('[data-buscar]').value).toBe('taza');
    expect($('[data-moneda="USD"]').getAttribute('aria-pressed')).toBe('true');
    expect(tarjeta('prod-107').querySelector('[data-en-carrito]').textContent).toBe('In your cart (1)');
    tarjeta('prod-107').querySelector('[data-quick]').click();
    expect(add.at(-1).nombre).toBe('Taza de graduación');
  });

  it('en densidad compacta junta las tarjetas', () => {
    mandar(EVT_PREFERENCIAS, { idioma: 'es', densidad: 'compacta', momento: ahora() });
    expect(el.hasAttribute('data-compacta')).toBe(true);
    mandar(EVT_PREFERENCIAS, { idioma: 'es', densidad: 'comoda', momento: ahora() });
    expect(el.hasAttribute('data-compacta')).toBe(false);
  });
});

describe('checkout-iniciado@1 (lo escucha Descubrimiento)', () => {
  it('avisa de que hay un pago en curso y no deja añadir duplicados hasta que termina', () => {
    const add = oir(EVT_CARRITO);
    mandar(EVT_CHECKOUT, { totalLineas: 2, totalImporte: 39.98, moneda: 'EUR', momento: ahora() });
    const aviso = $('[data-aviso-pago]');
    expect(aviso.hidden).toBe(false);
    expect(aviso.textContent).toContain('Pago en curso');
    expect(aviso.textContent).toMatch(/39,98/);
    tarjeta('prod-105').querySelector('[data-quick]').click();
    expect(add).toHaveLength(0);
    expect($('[data-toast]').textContent).toContain('pago en curso');
    carrito([]); // Compra vacía el carrito tras confirmar
    expect(aviso.hidden).toBe(true);
    tarjeta('prod-105').querySelector('[data-quick]').click();
    expect(add).toHaveLength(1);
  });

  it('«Seguir comprando» quita la pausa', () => {
    mandar(EVT_CHECKOUT, { totalLineas: 1, totalImporte: 12, moneda: 'USD', momento: ahora() });
    $('[data-seguir]').click();
    expect($('[data-aviso-pago]').hidden).toBe(true);
    expect(el.checkout).toBeNull();
  });

  it('un checkout con el carrito vacío no hace nada', () => {
    mandar(EVT_CHECKOUT, { totalLineas: 0, totalImporte: 0, moneda: 'EUR', momento: ahora() });
    expect($('[data-aviso-pago]').hidden).toBe(true);
  });
});

describe('lista-pedidos-cambiada@1 (lo escucha Descubrimiento)', () => {
  it('enseña «Vuelve a comprar» con lo que había en el último pedido y deja repetirlo', () => {
    const add = oir(EVT_CARRITO);
    carrito([{ productoId: 'prod-109', nombre: 'Gorra bordada', precio: 18, cantidad: 2 }]);
    carrito([]);
    mandar(EVT_LISTA, { usuarioId: 'u-1', totalPedidos: 3, ultimoPedidoId: 'PED-2026-1101', momento: ahora() });
    const bloque = $('[data-vuelve]');
    expect(bloque.hidden).toBe(false);
    expect(bloque.textContent).toContain('Vuelve a comprar');
    expect(bloque.textContent).toContain('PED-2026-1101');
    expect(bloque.textContent).toContain('3 pedidos');
    expect(bloque.textContent).toContain('Gorra bordada');
    bloque.querySelector('[data-repetir="prod-109"]').click();
    expect(add.at(-1)).toEqual({ productoId: 'prod-109', nombre: 'Gorra bordada', precio: 18, cantidad: 2 });
  });

  it('al cerrar sesión (lista vacía) el bloque desaparece', () => {
    mandar(EVT_LISTA, { usuarioId: 'u-1', totalPedidos: 1, ultimoPedidoId: 'PED-1', momento: ahora() });
    mandar(EVT_LISTA, { usuarioId: null, totalPedidos: 0, ultimoPedidoId: null, momento: ahora() });
    expect($('[data-vuelve]').hidden).toBe(true);
  });
});

describe('campus y desmontaje', () => {
  it('sigue sin colores a mano ni declaraciones forzadas en los ficheros nuevos', () => {
    const f = ['src/element.js', 'src/textos.js', 'src/estilos.js', 'src/catalogo.js'].map((x) => readFileSync(x, 'utf8')).join('\n');
    f.split('\n').forEach((l) => (l.match(/#[0-9a-fA-F]{3,8}\b/g) || []).forEach(() => expect(l).toMatch(/--ucjc-[a-z-]+,\s*#/)));
    expect(f.includes('!' + 'important')).toBe(false);
  });

  it('al quitar la pieza deja de escuchar los eventos nuevos', () => {
    el.remove();
    carrito([{ productoId: 'prod-101', nombre: 'x', precio: 1, cantidad: 5 }]);
    mandar(EVT_PREFERENCIAS, { idioma: 'en', densidad: 'compacta', momento: ahora() });
    expect(tarjeta('prod-101').querySelector('[data-en-carrito]').hidden).toBe(true);
    expect(el.hasAttribute('data-compacta')).toBe(false);
    document.body.appendChild(el);
  });
});
