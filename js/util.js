// Módulo: utilidades sin dependencias (número, enlace y fotos seguras).
export function numeroWa(texto) {
  let d = String(texto ?? '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.length === 10 && d.startsWith('09')) d = '593' + d.slice(1);
  if (d.length === 9 && d.startsWith('9')) d = '593' + d;
  return /^5939\d{8}$/.test(d) ? d : '';
}
export const enlaceWa = (numero, texto) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
export const fotoSegura = f => typeof f === 'string' && (/^img\/[\w-]+\.(jpg|webp|png)$/.test(f) || /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(f));
export function precioLimpio(texto) {
  const t = String(texto ?? '').trim().replace('$', '').replace(',', '.');
  if (!t) return '';
  return /^\d{1,5}(\.\d{1,2})?$/.test(t) && Number(t) > 0 ? t : null;
}
export function nodo(etiqueta, props = {}, ...hijos) {
  const e = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(props)) k in e ? (e[k] = v) : e.setAttribute(k, v);
  e.append(...hijos.filter(h => h !== null && h !== undefined && h !== ''));
  return e;
}
