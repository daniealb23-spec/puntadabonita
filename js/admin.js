// Módulo: panel. Entrar, agregar, editar, ordenar y borrar productos.
import { abrirPanel, activo } from './datos.js';
import { INICIALES } from './inicial.js';
import { achicar, MAX_FOTOS } from './foto.js';
import { aviso, boton, botonBorrar, hacer } from './avisos.js';
import { iniciarExtras, llenarExtras } from './admin-extras.js';
import { fotoSegura, nodo, precioLimpio } from './util.js';
const $ = i => document.getElementById(i);
let api, lista = [], actual = null, fotos = [];
async function refrescar() {
  lista = await api.listar();
  $('total').textContent = `${lista.length} ${lista.length === 1 ? 'producto' : 'productos'}`;
  $('cargar').hidden = lista.length > 0;
  $('cats').replaceChildren(...[...new Set(lista.map(p => p.catalogo).filter(Boolean))].map(c => nodo('option', { value: c })));
  $('lista').replaceChildren(...lista.map((p, i) => {
    const sube = boton('Subir', b => mover(b, i, -1), p.nombre), baja = boton('Bajar', b => mover(b, i, 1), p.nombre);
    sube.disabled = i === 0; baja.disabled = i === lista.length - 1;
    const borra = botonBorrar(async () => { await api.borrar(p.id); if (actual?.id === p.id) cerrar(); await refrescar(); aviso(`Se borró ${p.nombre}.`); }, p.nombre);
    const f = (p.fotos || []).find(fotoSegura);
    return nodo('li', {}, f ? nodo('img', { src: f, alt: '' }) : nodo('span'), nodo('div', { className: 't' }, nodo('strong', { textContent: p.nombre }),
      nodo('span', { textContent: [p.catalogo, p.medida || 'sin medida', p.precio ? '$' + p.precio : 'sin precio', p.visible ? '' : 'oculto'].filter(Boolean).join(' · ') }),
      nodo('div', { className: 'b' }, boton('Editar', () => abrir(p), p.nombre), sube, baja, borra)));
  }));
}
const mover = (b, i, d) => hacer(b, async () => { const ids = lista.map(p => p.id);[ids[i], ids[i + d]] = [ids[i + d], ids[i]]; await api.ordenar(ids); await refrescar(); });
function verFotos() {
  $('fotos').replaceChildren(...fotos.map((f, i) => {
    const q = nodo('button', { type: 'button', textContent: 'Quitar' }); q.onclick = () => { fotos.splice(i, 1); verFotos(); };
    const p = nodo('button', { type: 'button', textContent: i ? 'Poner primera' : 'Principal', disabled: !i }); p.onclick = () => { fotos.unshift(...fotos.splice(i, 1)); verFotos(); };
    return nodo('figure', {}, nodo('img', { src: f, alt: `Foto ${i + 1}` }), p, q);
  }));
}
function abrir(p) {
  actual = p; fotos = [...(p?.fotos || [])].filter(fotoSegura);
  $('titulo').textContent = p ? `Editar ${p.nombre}` : 'Nuevo producto';
  for (const c of ['nombre', 'catalogo', 'codigo', 'medida', 'precio', 'descripcion']) $(c).value = p?.[c] || '';
  $('visible').checked = p ? !!p.visible : true; $('archivo').value = ''; verFotos(); aviso('');
  $('ficha').hidden = false; $('ficha').scrollIntoView({ block: 'start' }); $('nombre').focus({ preventScroll: true });
}
const cerrar = () => { $('ficha').hidden = true; actual = null; fotos = []; };

$('archivo').onchange = () => hacer($('guardar'), async () => {
  const nuevas = [...$('archivo').files], mias = fotos; $('archivo').value = '';
  const caben = MAX_FOTOS - mias.length;
  for (const a of nuevas.slice(0, Math.max(0, caben))) { const f = await achicar(a); if (fotos !== mias) return; mias.push(f); verFotos(); }
  aviso(nuevas.length > caben ? `Cada producto lleva hasta ${MAX_FOTOS} fotos. Quita una para agregar otra.` : '', nuevas.length > caben);
});
$('ficha').onsubmit = e => {
  e.preventDefault();
  hacer($('guardar'), async () => {
    const v = c => $(c).value.trim(), precio = precioLimpio(v('precio'));
    if (!v('nombre')) throw new Error('Escribe el nombre del producto.');
    if (precio === null) throw new Error('El precio debe ser un número, por ejemplo 25 o 25.50.');
    if (!fotos.length) throw new Error('Agrega al menos una foto.');
    const nombre = v('nombre');
    await api.guardar({ ...(actual ? { id: actual.id } : {}), nombre, catalogo: v('catalogo'), codigo: v('codigo'), medida: v('medida'), precio, descripcion: v('descripcion'), fotos, visible: $('visible').checked, orden: actual?.orden ?? Math.max(0, ...lista.map(p => p.orden || 0)) + 1 });
    cerrar(); await refrescar(); aviso(`Se guardó ${nombre}.`);
  });
};
$('nuevo').onclick = () => abrir(null);
$('cancelar').onclick = cerrar;
$('copia').onclick = () => hacer($('copia'), async () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify({ puntadaBonita: 1, productos: lista })], { type: 'application/json' }));
  nodo('a', { href: url, download: `copia-productos-${new Date().toISOString().slice(0, 10)}.json` }).click(); aviso('Se descargó la copia de tus productos. Guárdala en un lugar seguro.');
});
$('restaurar').onchange = () => hacer($('copia'), async () => {
  const a = $('restaurar').files[0]; $('restaurar').value = ''; let d;
  try { d = JSON.parse(await a.text()); } catch { d = null; }
  if (d?.puntadaBonita !== 1 || !Array.isArray(d.productos)) throw new Error('Ese archivo no es una copia de productos.');
  for (const p of d.productos) await api.guardar(p);
  await refrescar(); aviso(`Se recuperaron ${d.productos.length} productos de la copia.`);
});
$('cargar').onclick = () => hacer($('cargar'), async () => { const falta = await llenarExtras(); for (const p of INICIALES) await api.guardar(p); await refrescar(); aviso(`Se cargaron ${INICIALES.length} modelos. ${falta || 'Tu página ya está llena.'}`); });
$('entrar').onsubmit = e => { e.preventDefault(); hacer(e.submitter, async () => { aviso(''); await api.entrar($('correo').value.trim(), $('clave').value); $('clave').value = ''; }); };
$('olvido').onclick = () => hacer($('olvido'), async () => { const c = $('correo').value.trim(); if (!c) throw new Error('Escribe primero tu correo.'); await api.recuperar(c); aviso('Si el correo tiene cuenta, te llegará un enlace para cambiar la contraseña.'); });
$('salir').onclick = () => hacer($('salir'), () => api.salir());

if (!activo) aviso('Falta conectar Firebase. Sigue la guía de puesta en línea y completa js/config.js.');
else hacer(null, async () => {
  let listo; const espera = new Promise(r => (listo = r));
  api = await abrirPanel(async u => {
    await espera;
    let ok = false;
    if (u) { ok = await api.esAdmin(); if (!ok) { await api.salir(); aviso('Esta cuenta no tiene permiso de administrador.', true); return; } }
    $('entrar').hidden = !!u; $('panel').hidden = $('salir').hidden = !u;
    if (u) hacer(null, async () => { await refrescar(); await iniciarExtras(api); }); else { cerrar(); $('lista').replaceChildren(); }
  });
  listo();
});
