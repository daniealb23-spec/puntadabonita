// Módulo: modelos iniciales. Se muestran mientras Firebase no esté activo y se pueden copiar desde el panel.
export const INICIALES = [
  ['girasol', 'Girasol', 'PB-01', 'Tapetes', 'Redondo. Pétalos tupidos que salen de un círculo central y borde de malla.'],
  ['pina', 'Piña', 'PB-02', 'Tapetes', 'Seis motivos de piña y puntas en abanico.'],
  ['estrella', 'Estrella', 'PB-03', 'Tapetes', 'Siete puntas en malla que gira desde el centro.'],
  ['ovalado', 'Ovalado', 'PB-04', 'Centros y caminos', 'Alargado, con borde de conchas. Para consola, cómoda o centro de comedor.'],
  ['camino', 'Camino de cuadros', 'PB-05', 'Centros y caminos', 'Rectangular, de doce cuadros unidos. Puede crecer sumando cuadros.'],
  ['roseton', 'Rosetón', 'PB-06', 'Tapetes', 'Redondo y muy calado, con rayos que salen del centro y borde de puntas.'],
].map(([id, nombre, codigo, catalogo, descripcion], i) => ({ id, nombre, codigo, catalogo, descripcion, medida: '', precio: '', fotos: [`img/${id}.jpg`], visible: true, orden: i + 1 }));
