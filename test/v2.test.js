/**
 * @2 firmados el 14/12 (obligatorios en Pages el 16/12):
 * Descubrimiento manda anadir-al-carrito@2 (con moneda) y escucha carrito-cambiado@2 y lista-pedidos-cambiada@2.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import '../src/main.js';
import {
  EVT_CARRITO, EVT_CARRITO_2, EVT_CARRITO_CAMBIADO, EVT_CARRITO_CAMBIADO_2, EVT_LISTA, EVT_LISTA_2, detalleCarrito2,
} from '../src/element.js';
import { PRODUCTOS_POR_ID } from '../src/catalogo.js';

const mandar = (n, detail) => window.dispatchEvent(new CustomEvent(n, { detail }));
const ahora = () => new Date().toISOString();
let el;
let oyentes = [];
const oir = (n) => { const l = []; const f = (e) => l.push(e.detail); window.addEventListener(n, f); oyentes.push([n, f]); return l; };
const $ = (s) => el.shadowRoot.querySelector(s);
const tarjeta = (id) => el.tarjetas.get(id);
const lista2 = (usuarioId, totalPedidos, ultimoPedidoId, causa, revision) => mandar(EVT_LISTA_2, { usuarioId, totalPedidos, ultimoPedidoId, momento: ahora(), causa, revision });

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '';
  el = document.createElement('ucjc-descubrimiento');
  document.body.appendChild(el);
});
afterEach(() => { oyentes.forEach(([n, f]) => window.removeEventListener(n, f)); oyentes = []; el.remove(); });

describe('anadir-al-carrito@2 (lo manda Descubrimiento)', () => {
  it('cada añadido sale como @1 (euros) y justo después como @2 con exactamente cinco campos', () => {
    const orden = [];
    const f1 = () => orden.push('@1');
    const f2 = () => orden.push('@2');
    window.addEventListener(EVT_CARRITO, f1); window.addEventListener(EVT_CARRITO_2, f2);
    oyentes.push([EVT_CARRITO, f1], [EVT_CARRITO_2, f2]);
    const v2 = oir(EVT_CARRITO_2);
    tarjeta('prod-105').querySelector('[data-quick]').click();
    expect(orden).toEqual(['@1', '@2']);
    expect(Object.keys(v2[0]).sort()).toEqual(['cantidad', 'moneda', 'nombre', 'precio', 'productoId']);
    expect(v2[0]).toMatchObject({ productoId: 'prod-105', moneda: 'EUR', cantidad: 1 });
  });

  it('escenario camiseta 16/12: EUR → USD → EUR, el @2 lleva el precio en la moneda que se ve y el @1 sigue en euros', () => {
    const v1 = oir(EVT_CARRITO);
    const v2 = oir(EVT_CARRITO_2);
    const p = PRODUCTOS_POR_ID['prod-107']; // sin tallas: añade directo
    const add = () => tarjeta('prod-107').querySelector('[data-quick]').click();
    add();
    el.cambiarMoneda('USD'); add();
    el.cambiarMoneda('EUR'); add();
    expect(v2.map((d) => d.moneda)).toEqual(['EUR', 'USD', 'EUR']);
    expect(v2[0].precio).toBe(p.precio);
    expect(v2[1].precio).toBe(Math.round(p.precio * 1.1 * 100) / 100);
    expect(v1.every((d) => d.precio === p.precio && !('moneda' in d))).toBe(true);
    expect(new Set(v2.map((d) => d.productoId)).size).toBe(1); // mismo id siempre: Compra puede agregar en 1 línea
  });

  it('en Black Friday el @2 lleva el precio rebajado en la moneda elegida', () => {
    const p = PRODUCTOS_POR_ID['prod-102'];
    expect(detalleCarrito2(p, { precio: 19.98, moneda: 'GBP' })).toEqual({ productoId: 'prod-102', nombre: p.nombre, precio: Math.round(19.98 * 0.85 * 100) / 100, cantidad: 1, moneda: 'GBP' });
    expect(detalleCarrito2(p, { moneda: 'XXX' }).moneda).toBe('EUR');
  });

  it('con un pago en curso no sale ni el @1 ni el @2', () => {
    const v1 = oir(EVT_CARRITO);
    const v2 = oir(EVT_CARRITO_2);
    mandar('ucjc:compra:checkout-iniciado@1', { totalLineas: 1, totalImporte: 10, moneda: 'EUR', momento: ahora() });
    tarjeta('prod-105').querySelector('[data-quick]').click();
    expect(v1).toHaveLength(0);
    expect(v2).toHaveLength(0);
  });
});

describe('carrito-cambiado@2 (lo escucha Descubrimiento)', () => {
  it('1 línea · cantidad 3 en USD: «En el carrito (3)» y la mini cesta en la moneda que se ve', () => {
    mandar(EVT_CARRITO_CAMBIADO_2, { lineas: [{ productoId: 'prod-101', nombre: 'Camiseta Técnica UCJC', precio: 21.99, cantidad: 3 }], totalLineas: 3, moneda: 'USD', momento: ahora() });
    expect(tarjeta('prod-101').querySelector('[data-en-carrito]').textContent).toBe('En el carrito (3)');
    expect($('[data-bolsa]').textContent).toBe('3');
    expect(el.lineas.get('prod-101').precio).toBe(19.99); // 21,99 $ → euros por dentro
    el.cambiarMoneda('USD');
    $('[data-mini]').click();
    expect($('[data-mini-panel]').textContent).toMatch(/3 × 21,99/);
  });

  it('cuando ya llegó un @2, un @1 suelto no lo pisa; un @2 con moneda fuera del contrato se ignora', () => {
    mandar(EVT_CARRITO_CAMBIADO_2, { lineas: [{ productoId: 'prod-101', nombre: 'x', precio: 10, cantidad: 2 }], totalLineas: 2, moneda: 'EUR', momento: ahora() });
    mandar(EVT_CARRITO_CAMBIADO, { lineas: [], totalLineas: 0, momento: ahora() });
    mandar(EVT_CARRITO_CAMBIADO_2, { lineas: [], totalLineas: 0, moneda: 'JPY', momento: ahora() });
    expect($('[data-bolsa]').textContent).toBe('2');
  });
});

describe('lista-pedidos-cambiada@2 (lo escucha Descubrimiento)', () => {
  it('«Vuelve a comprar» con causa «pedido»; un eco viejo (revision ≤) no lo cambia', () => {
    lista2('u-1', 2, 'PED-2', 'pedido', 5);
    expect($('[data-vuelve]').textContent).toContain('PED-2');
    lista2('u-1', 1, 'PED-1', 'carga', 4);
    expect($('[data-vuelve]').textContent).toContain('PED-2');
    lista2('u-1', 3, 'PED-3', 'pedido', 6);
    expect($('[data-vuelve]').textContent).toContain('PED-3');
  });

  it('causa «logout» (usuario null) quita el bloque, y un @1 suelto ya no manda', () => {
    lista2('u-1', 2, 'PED-2', 'login', 3);
    lista2(null, 0, null, 'logout', 1);
    expect($('[data-vuelve]').hidden).toBe(true);
    mandar(EVT_LISTA, { usuarioId: 'u-1', totalPedidos: 9, ultimoPedidoId: 'X', momento: ahora() });
    expect($('[data-vuelve]').hidden).toBe(true);
  });

  it('al quitar la pieza deja de escuchar los @2', () => {
    el.remove();
    mandar(EVT_CARRITO_CAMBIADO_2, { lineas: [{ productoId: 'prod-101', nombre: 'x', precio: 1, cantidad: 5 }], totalLineas: 5, moneda: 'EUR', momento: ahora() });
    lista2('u-9', 1, 'PED-9', 'pedido', 1);
    expect(tarjeta('prod-101').querySelector('[data-en-carrito]').hidden).toBe(true);
    expect($('[data-vuelve]').hidden).toBe(true);
    document.body.appendChild(el);
  });
});

describe('cesta sin contar dos veces', () => {
  it('si Compra responde al momento con carrito-cambiado@2, la marca es la de Compra (no se suma otra vez)', () => {
    let total = 0;
    const compraFalsa = (e) => {
      if (e.type !== EVT_CARRITO_2) return;
      total += e.detail.cantidad;
      mandar(EVT_CARRITO_CAMBIADO_2, { lineas: [{ productoId: e.detail.productoId, nombre: e.detail.nombre, precio: e.detail.precio, cantidad: total }], totalLineas: total, moneda: e.detail.moneda, momento: ahora() });
    };
    window.addEventListener(EVT_CARRITO_2, compraFalsa);
    oyentes.push([EVT_CARRITO_2, compraFalsa]);
    const add = () => tarjeta('prod-107').querySelector('[data-quick]').click();
    add(); el.cambiarMoneda('USD'); add(); el.cambiarMoneda('EUR'); add();
    expect(tarjeta('prod-107').querySelector('[data-en-carrito]').textContent).toBe('En el carrito (3)');
    expect($('[data-bolsa]').textContent).toBe('3');
  });
});
