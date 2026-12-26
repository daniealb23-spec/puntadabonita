// Módulo: datos. Único archivo que habla con Firebase.
import { FIREBASE, NUMERO } from './config.js';
import { INICIALES } from './inicial.js';
const V = 'https://www.gstatic.com/firebasejs/13.5.1/';
export const activo = !!FIREBASE;
let base;
async function abrir() {
  if (base) return base;
  const [a, f] = await Promise.all([import(V + 'firebase-app.js'), import(V + 'firebase-firestore.js')]);
  const app = a.initializeApp(FIREBASE), db = f.getFirestore(app);
  if (FIREBASE.emulador) f.connectFirestoreEmulator(db, '127.0.0.1', 8080);
  return (base = { app, f, db });
}
const porOrden = (a, b) => (a.orden ?? 999) - (b.orden ?? 999);
// Tienda: solo productos visibles.
export async function leerTienda() {
  if (!activo) return { numero: NUMERO, productos: INICIALES, catalogos: [], videos: [], redes: {} };
  const { f, db } = await abrir();
  const filas = q => f.getDocs(q).then(r => r.docs.map(d => ({ ...d.data(), id: d.id })).sort(porOrden));
  const visibles = c => filas(f.query(f.collection(db, c), f.where('visible', '==', true)));
  // Si fallan los catálogos o los videos, la tienda igual abre.
  const sinFalla = x => x.catch(e => { console.error(e); return []; });
  const [productos, s, catalogos, videos] = await Promise.all([visibles('productos'), f.getDoc(f.doc(db, 'ajustes', 'sitio')), sinFalla(visibles('catalogos')), sinFalla(filas(f.collection(db, 'videos')))]);
  return { numero: s.data()?.numero || NUMERO, productos, catalogos, videos, redes: s.data() || {} };
}
export async function leerPdf(id, total) {
  const { f, db } = await abrir(), r = await f.getDocs(f.collection(db, 'catalogos', id, 'partes'));
  if (r.size !== total) throw new Error('Catálogo incompleto');
  return r.docs.sort((a, b) => a.id.localeCompare(b.id)).map(d => d.data().datos.toUint8Array());
}
// Panel: requiere sesión.
export async function abrirPanel(alCambiar) {
  const { app, f, db } = await abrir(), u = await import(V + 'firebase-auth.js'), auth = u.getAuth(app);
  if (FIREBASE.emulador) u.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  await u.setPersistence(auth, u.browserSessionPersistence);
  u.onAuthStateChanged(auth, alCambiar);
  const col = f.collection(db, 'productos'), sitio = f.doc(db, 'ajustes', 'sitio');
  const todos = async c => (await f.getDocs(f.collection(db, c))).docs.map(d => ({ ...d.data(), id: d.id })).sort(porOrden);
  return {
    entrar: (correo, clave) => u.signInWithEmailAndPassword(auth, correo, clave),
    salir: () => u.signOut(auth),
    recuperar: correo => u.sendPasswordResetEmail(auth, correo),
    listar: async () => (await f.getDocs(col)).docs.map(d => ({ ...d.data(), id: d.id })).sort(porOrden),
    guardar: ({ id, ...p }) => (id ? f.setDoc(f.doc(db, 'productos', id), p) : f.addDoc(col, p)),
    borrar: id => f.deleteDoc(f.doc(db, 'productos', id)),
    ordenar: ids => { const l = f.writeBatch(db); ids.forEach((id, i) => l.update(f.doc(db, 'productos', id), { orden: i + 1 })); return l.commit(); },
    leerSitio: async () => (await f.getDoc(sitio)).data() || {},
    guardarSitio: datos => f.setDoc(sitio, datos),
    catalogos: () => todos('catalogos'),
    mostrarCatalogo: (id, visible) => f.updateDoc(f.doc(db, 'catalogos', id), { visible }),
    // La ficha nace oculta y se muestra al final: un PDF a medias no sale en la página y se puede borrar desde el panel.
    subirCatalogo: async (datos, partes, avance) => {
      const r = f.doc(f.collection(db, 'catalogos')), hechas = [];
      await f.setDoc(r, { ...datos, partes: partes.length, visible: false, orden: Date.now() });
      try {
        for (const p of partes) { avance(hechas.length + 1, partes.length); const x = f.doc(r, 'partes', String(hechas.length).padStart(2, '0')); hechas.push(x); await f.setDoc(x, { datos: f.Bytes.fromUint8Array(p) }); }
        await f.updateDoc(r, { visible: true });
      } catch (e) { await Promise.allSettled([...hechas, r].map(x => f.deleteDoc(x))); throw e; }
    },
    borrarCatalogo: async ({ id }) => { const r = f.doc(db, 'catalogos', id), l = f.writeBatch(db); (await f.getDocs(f.collection(r, 'partes'))).forEach(x => l.delete(x.ref)); l.delete(r); return l.commit(); },
    videos: () => todos('videos'),
    guardarVideo: v => f.addDoc(f.collection(db, 'videos'), { ...v, orden: -Date.now() }),
    borrarVideo: id => f.deleteDoc(f.doc(db, 'videos', id)),
    esAdmin: async () => { try { await f.getDoc(f.doc(db, 'ajustes', 'permiso')); return true; } catch (e) { if (e.code === 'permission-denied') return false; throw e; } },
  };
}
