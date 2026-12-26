// Módulo: fotos. Reduce una imagen del celular a un JPG liviano que cabe en la base de datos.
export const MAX_FOTOS = 3, MAX_LETRAS = 180000;
export async function achicar(archivo) {
  if (!archivo.type.startsWith('image/')) throw new Error('Ese archivo no es una imagen.');
  const url = URL.createObjectURL(archivo);
  try {
    const im = new Image();
    im.src = url;
    await im.decode().catch(() => { throw new Error('No se pudo leer la foto. Prueba con una en JPG o PNG.'); });
    for (const lado of [1200, 1000, 800]) {
      const e = Math.min(1, lado / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(im.naturalWidth * e); c.height = Math.round(im.naturalHeight * e);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      for (const q of [0.82, 0.7, 0.58]) { const d = c.toDataURL('image/jpeg', q); if (d.length <= MAX_LETRAS) return d; }
    }
    throw new Error('La foto es demasiado pesada. Prueba con otra.');
  } finally { URL.revokeObjectURL(url); }
}
