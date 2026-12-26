// Módulo: pdf. Corta un PDF en partes que caben en la base de datos y lo vuelve a unir.
export const MAX_MB = 8, PARTE = 700000;
export async function cortar(archivo) {
  if (archivo.size > MAX_MB * 1048576) throw new Error(`El PDF pesa ${(archivo.size / 1048576).toFixed(1)} MB. El máximo es ${MAX_MB} MB.`);
  const b = new Uint8Array(await archivo.arrayBuffer());
  if (String.fromCharCode(...b.slice(0, 5)) !== '%PDF-') throw new Error('Ese archivo no es un PDF.');
  const p = []; for (let i = 0; i < b.length; i += PARTE) p.push(b.slice(i, i + PARTE));
  return p;
}
export const unir = partes => URL.createObjectURL(new Blob(partes, { type: 'application/pdf' }));
export const nombreArchivo = t => (t.normalize('NFD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-') || 'catalogo') + '.pdf';
