// Módulo: tienda. Muestra los productos y arma el mensaje de WhatsApp.
import { NUMERO } from './config.js';
import { leerTienda } from './datos.js';
import { pintarSocial } from './social.js';
import { enlaceWa, fotoSegura, nodo, numeroWa } from './util.js';
const $ = i => document.getElementById(i);
let numero = numeroWa(NUMERO), productos = [], filtro = '';
const wa = t => enlaceWa(numero, t);
const enlazar = (a, t) => Object.assign(a, { href: wa(t), target: '_blank', rel: 'noopener' });

function tarjeta(p) {
  const fotos = (p.fotos || []).filter(fotoSegura);
  const grande = nodo('img', { src: fotos[0] || '', alt: `Tejido a crochet: ${p.nombre}`, loading: 'lazy', hidden: !fotos.length });
  const tira = fotos.length > 1 ? nodo('div', { className: 'tira' }, ...fotos.map((f, i) => {
    const b = nodo('button', { type: 'button', 'aria-label': `Ver foto ${i + 1} de ${p.nombre}`, 'aria-pressed': i === 0 }, nodo('img', { src: f, alt: '' }));
    b.onclick = () => { grande.src = f; [...tira.children].forEach(x => x.setAttribute('aria-pressed', x === b)); };
    return b;
  })) : null;
  const dato = [p.medida, p.precio && '$' + p.precio].filter(Boolean).join(' · ');
  const cod = p.codigo ? ` (${p.codigo})` : '';
  return nodo('article', {}, nodo('div', { className: 'foto' }, grande),
    nodo('div', { className: 'txt' }, tira, nodo('h3', { textContent: p.nombre }), nodo('p', { textContent: p.descripcion || '' }),
      dato ? nodo('p', {}, nodo('strong', { textContent: dato })) : null,
      nodo('div', {}, enlazar(nodo('a', { textContent: `Pedir ${p.nombre}` }), `Hola, me interesa ${p.nombre}${cod}. ${p.precio ? '¿Está disponible y cuándo estaría listo?' : '¿Qué medida tiene, cuánto cuesta y cuándo estaría listo?'}`))));
}
function pintar() {
  const cats = [...new Set(productos.map(p => p.catalogo).filter(Boolean))];
  if (!cats.includes(filtro)) filtro = '';
  $('filtros').replaceChildren(...(cats.length > 1 ? ['', ...cats] : []).map(c => {
    const b = nodo('button', { type: 'button', textContent: c || 'Todos', 'aria-pressed': c === filtro });
    b.onclick = () => { filtro = c; pintar(); };
    return b;
  }));
  const lista = productos.filter(p => !filtro || p.catalogo === filtro);
  $('grid').replaceChildren(...(lista.length ? lista.map(tarjeta) : [nodo('p', { textContent: 'Pronto habrá modelos aquí. Escríbenos y te contamos qué tenemos.' })]));
}
function armar() {
  const q = $('cantidad'); if (q.value && !(q.value >= 1 && q.value <= 99)) q.value = q.value > 99 ? 99 : 1;
  const campos = [['Modelo', 'modelo'], ['Medida', 'medida'], ['Color', 'color'], ['Cantidad', 'cantidad'], ['Para', 'fecha'], ['Ciudad', 'ciudad']];
  const l = campos.map(([n, i]) => [n, $(i).value.trim()]).filter(x => x[1]).map(x => x.join(': '));
  const t = `Hola, quiero hacer un pedido en Puntada Bonita.\n${l.join('\n')}\n¿Me ayudas con precio y fecha de entrega?`;
  $('msg').textContent = t; $('wa2').href = wa(t);
}
function general() { for (const i of ['wa1', 'wa3']) $(i).href = wa('Hola, vi la página de Puntada Bonita. Quiero información sobre los tejidos a crochet.'); }
$('f').addEventListener('input', armar);
$('f').addEventListener('submit', e => { e.preventDefault(); $('wa2').click(); });
general(); armar();
try {
  const d = await leerTienda();
  numero = numeroWa(d.numero) || numero; productos = d.productos;
  $('modelo').replaceChildren(...[...productos.map(p => p.nombre), 'Otro diseño (envío foto)'].map(n => nodo('option', { textContent: n })));
  pintar(); pintarSocial(d);
} catch (e) {
  console.error(e);
  $('grid').replaceChildren(nodo('p', { textContent: 'No se pudieron cargar los modelos. Revisa tu conexión y vuelve a abrir la página.' }));
}
general(); armar();
