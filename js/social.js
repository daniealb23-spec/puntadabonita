// Módulo: catálogos en PDF, videos y redes en la página del cliente.
import { leerPdf } from './datos.js';
import { enlaceWeb, perfil, REDES, video } from './enlaces.js';
import { nombreArchivo, unir } from './pdf.js';
import { nodo } from './util.js';
const $ = i => document.getElementById(i);
const fuera = (texto, href, clase = '') => nodo('a', { textContent: texto, href, target: '_blank', rel: 'noopener', className: clase });
function catalogo(c) {
  const enlace = c.enlace && enlaceWeb(c.enlace);
  if (!enlace && !c.partes) return null;
  const caja = nodo('div', { className: 'b' }), estado = nodo('p', { className: 'nota', role: 'status' });
  if (enlace) caja.append(fuera('Ver catálogo', enlace, 'btn'));
  else {
    const b = nodo('button', { type: 'button', className: 'btn', textContent: 'Ver catálogo en PDF' });
    b.onclick = async () => {
      b.disabled = true; estado.textContent = 'Preparando el catálogo…';
      try {
        const url = unir(await leerPdf(c.id, c.partes)), baja = nodo('a', { href: url, download: nombreArchivo(c.titulo), textContent: 'Descargar' });
        caja.replaceChildren(fuera('Abrir catálogo', url, 'btn'), baja); estado.textContent = 'Listo. Ábrelo o descárgalo para compartirlo.'; caja.firstChild.focus();
      } catch (e) { console.error(e); b.disabled = false; estado.textContent = 'No se pudo abrir. Revisa tu conexión y vuelve a tocar.'; }
    };
    caja.append(b);
  }
  return nodo('li', {}, nodo('h3', { textContent: c.titulo }), caja, estado);
}
function tarjetaVideo(d) {
  const v = video(d.url);
  if (!v) return null;
  const pie = [d.titulo ? nodo('h3', { textContent: d.titulo }) : null, fuera(`Ver en ${v.red}`, v.url)];
  if (!v.marco) return nodo('li', { className: 'sin' }, ...pie);
  const m = nodo('iframe', { title: d.titulo || `Video de ${v.red}`, loading: 'lazy', allow: 'encrypted-media; fullscreen; picture-in-picture', referrerPolicy: 'strict-origin-when-cross-origin' });
  m.src = v.marco;
  return nodo('li', { className: v.ancho ? 'ancho' : '' }, m, ...pie);
}
export function pintarSocial({ catalogos = [], videos = [], redes = {} }) {
  const c = catalogos.map(catalogo).filter(Boolean), v = videos.map(tarjetaVideo).filter(Boolean);
  $('pdfs').replaceChildren(...c); $('catalogos').hidden = !c.length;
  $('vids').replaceChildren(...v); $('videos').hidden = !v.length;
  $('redes').replaceChildren(...Object.keys(REDES).map(r => { const u = perfil(r, redes[r]); return u ? fuera(REDES[r], u) : null; }).filter(Boolean));
}
