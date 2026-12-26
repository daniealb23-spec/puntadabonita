// Módulo: avisos del panel. Muestra mensajes y evita toques dobles mientras algo se guarda.
import { nodo } from './util.js';
const $ = i => document.getElementById(i);
const ERR = { 'auth/invalid-credential': 'El usuario o la contraseña no son correctos.', 'auth/invalid-email': 'Escribe un correo válido.', 'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos.', 'auth/network-request-failed': 'No hay conexión.', 'permission-denied': 'Esta cuenta no tiene permiso para hacer cambios.' };
export const aviso = (t, mal = false) => { $('aviso').textContent = t; $('aviso').className = mal ? 'mal' : ''; $('aviso').hidden = !t; };
export async function hacer(boton, tarea) {
  if (boton) boton.disabled = true;
  try { await tarea(); } catch (e) { console.error(e); aviso(ERR[e.code] || (e.code ? 'No se pudo completar. Vuelve a intentar.' : e.message), true); } finally { if (boton) boton.disabled = false; }
}
export const boton = (t, f, nombre) => { const b = nodo('button', { type: 'button', textContent: t, 'aria-label': `${t} ${nombre}` }); b.onclick = () => f(b); return b; };
export const botonBorrar = (f, nombre) => boton('Borrar', b => {
  if (b.dataset.seguro) return hacer(b, f);
  b.dataset.seguro = 1; b.textContent = 'Toca otra vez para borrar'; b.setAttribute('aria-label', `Confirmar borrar ${nombre}`);
  setTimeout(() => { delete b.dataset.seguro; b.textContent = 'Borrar'; b.setAttribute('aria-label', `Borrar ${nombre}`); }, 4000);
}, nombre);
