// Módulo: panel de catálogos en PDF, videos, redes y número de WhatsApp.
import { NUMERO } from './config.js';
import { aviso, boton, botonBorrar, hacer } from './avisos.js';
import { enlaceWeb, perfil, REDES, resolver, video } from './enlaces.js';
import { cortar } from './pdf.js';
import { nodo, numeroWa } from './util.js';
const $ = i => document.getElementById(i);
let api;
const fila = (titulo, detalle, ...bots) => nodo('li', { className: 'sola' }, nodo('div', { className: 't' }, nodo('strong', { textContent: titulo }), nodo('span', { textContent: detalle }), nodo('div', { className: 'b' }, ...bots)));
async function verCatalogos() {
  const l = await api.catalogos();
  $('listacat').replaceChildren(...l.map(c => fila(c.titulo, [c.partes ? `PDF de ${(c.peso / 1048576).toFixed(1)} MB` : 'enlace', c.visible ? 'se ve en la página' : 'oculto'].join(' · '),
    boton(c.visible ? 'Ocultar' : 'Mostrar', b => hacer(b, async () => { await api.mostrarCatalogo(c.id, !c.visible); await verCatalogos(); }), c.titulo),
    botonBorrar(async () => { await api.borrarCatalogo(c); await verCatalogos(); aviso(`Se borró ${c.titulo}.`); }, c.titulo))));
}
async function verVideos() {
  const l = await api.videos();
  $('listavid').replaceChildren(...l.map(v => fila(v.titulo || 'Video', [video(v.url)?.red, video(v.url)?.marco ? 'con vista previa' : 'solo enlace'].join(' · '),
    botonBorrar(async () => { await api.borrarVideo(v.id); await verVideos(); aviso('Se borró el video de la página.'); }, v.titulo || 'video'))));
}
export async function iniciarExtras(a) {
  api = a;
  const s = await api.leerSitio();
  $('numero').value = s.numero ? '0' + s.numero.slice(3) : '';
  for (const r in REDES) $(r).value = s[r] || '';
  await Promise.all([verCatalogos(), verVideos()]);
}
// Pone el número de respaldo y el catálogo catalogo.pdf del sitio, solo si aún no hay nada guardado.
export async function llenarExtras() {
  if (!(await api.leerSitio()).numero && numeroWa(NUMERO)) await api.guardarSitio({ numero: NUMERO, tiktok: '', instagram: '', facebook: '' });
  let falta = '';
  if (!(await api.catalogos()).length) {
    const r = await fetch('catalogo.pdf');
    if (r.ok) { const b = await r.blob(); await api.subirCatalogo({ titulo: 'Catálogo Puntada Bonita', enlace: '', peso: b.size }, await cortar(b), (i, n) => aviso(`Subiendo el catálogo: ${i} de ${n}. No cierres esta página.`)); }
    else falta = 'Falta subir el catálogo en PDF.';
  }
  await iniciarExtras(api);
  return falta;
}
$('fcat').onsubmit = e => {
  e.preventDefault();
  hacer(e.submitter, async () => {
    const titulo = $('cattitulo').value.trim(), archivo = $('catpdf').files[0], pegado = $('catenlace').value.trim();
    if (!titulo) throw new Error('Escribe el nombre del catálogo.');
    if (!archivo === !pegado) throw new Error(archivo ? 'Elige solo una opción: el PDF o el enlace.' : 'Elige un PDF o pega un enlace.');
    const enlace = pegado ? enlaceWeb(pegado) : '';
    if (enlace === null) throw new Error('Ese enlace no es válido.');
    const partes = archivo ? await cortar(archivo) : [];
    await api.subirCatalogo({ titulo, enlace, peso: archivo?.size || 0 }, partes, (i, n) => aviso(`Subiendo el PDF: ${i} de ${n}. No cierres esta página.`));
    $('fcat').reset(); await verCatalogos(); aviso(`Se guardó ${titulo}. Ya se ve en la página.`);
  });
};
$('fvid').onsubmit = e => {
  e.preventDefault();
  hacer(e.submitter, async () => {
    const v = await resolver($('vidurl').value);
    await api.guardarVideo({ titulo: $('vidtitulo').value.trim(), url: v.url });
    $('fvid').reset(); await verVideos(); aviso(v.marco ? `Se agregó el video de ${v.red}.` : 'Se agregó como enlace, sin vista previa. Para que el video se vea en la página, bórralo, abre el enlace en el navegador y copia la dirección larga, la que dice /video/ y un número.');
  });
};
$('fsitio').onsubmit = e => {
  e.preventDefault();
  hacer(e.submitter, async () => {
    const d = { numero: numeroWa($('numero').value) };
    if (!d.numero) throw new Error('Escribe un celular de Ecuador, por ejemplo 0991234567.');
    for (const r in REDES) { d[r] = perfil(r, $(r).value); if (d[r] === null) throw new Error(`Revisa ${REDES[r]}: escribe el usuario o pega el enlace del perfil.`); }
    await api.guardarSitio(d);
    for (const r in REDES) $(r).value = d[r];
    aviso('Datos guardados. Los pedidos nuevos llegan a ese número.');
  });
};
