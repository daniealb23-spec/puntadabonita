// Módulo: enlaces. Valida perfiles y videos de redes. Nada que no esté aquí se muestra en la página.
export const REDES = { tiktok: 'TikTok', instagram: 'Instagram', facebook: 'Facebook' };
const direccion = t => { try { const u = new URL(/^https?:\/\//i.test(t) ? t : 'https://' + t); u.protocol = 'https:'; return u.username || u.port ? null : u; } catch { return null; } };
const es = (u, d) => u.hostname === d || u.hostname.endsWith('.' + d);
// Devuelve '' si está vacío, la dirección limpia si vale, o null si no vale.
export function perfil(red, texto) {
  const t = String(texto ?? '').trim();
  if (!t) return '';
  let n = /^@?[\w.-]{2,60}$/.test(t) && !/\.com$/i.test(t) ? t.replace('@', '') : null;
  if (!n) {
    const u = direccion(t);
    if (!u || !es(u, red + '.com')) return null;
    if (red === 'facebook' && u.pathname === '/profile.php') { const id = u.searchParams.get('id'); return /^\d{5,20}$/.test(id || '') ? `https://www.facebook.com/profile.php?id=${id}` : null; }
    const m = red === 'facebook' && u.pathname.match(/^\/(share\/[\w-]+|people\/[^/]+\/\d+|p\/[^/]+)\/?$/);
    if (m) return `https://www.facebook.com/${m[1]}/`;
    n = u.pathname.match(/^\/@?([\w.-]{2,60})\/?$/)?.[1];
    if (!n) return null;
  }
  return `https://www.${red}.com/${red === 'tiktok' ? '@' : ''}${n}`;
}
// Devuelve { red, url, marco, ancho } o null. Sin marco: solo enlace, sin vista previa.
export function video(texto) {
  const u = direccion(String(texto ?? '').trim());
  if (!u) return null;
  const r = u.pathname; let m;
  if (es(u, 'tiktok.com') && (m = r.match(/^\/(@[\w.-]+)\/(video|photo)\/(\d{8,25})/))) return { red: 'TikTok', url: `https://www.tiktok.com/${m[1]}/${m[2]}/${m[3]}`, marco: `https://www.tiktok.com/player/v1/${m[3]}?rel=0&description=1` };
  if (/^(vm|vt)\.tiktok\.com$/.test(u.hostname) && (m = r.match(/^\/([\w-]{5,20})\/?$/))) return { red: 'TikTok', url: `https://${u.hostname}/${m[1]}/`, marco: '' };
  if (es(u, 'tiktok.com') && (m = r.match(/^\/t\/([\w-]{5,20})\/?$/))) return { red: 'TikTok', url: `https://www.tiktok.com/t/${m[1]}/`, marco: '' };
  if (es(u, 'instagram.com') && (m = r.match(/^\/(?:[\w.]+\/)?(reel|p|tv)\/([\w-]{5,40})/))) return { red: 'Instagram', url: `https://www.instagram.com/${m[1]}/${m[2]}/`, marco: `https://www.instagram.com/${m[1]}/${m[2]}/embed/` };
  if (es(u, 'youtube.com') || u.hostname === 'youtu.be') {
    const corto = r.match(/^\/shorts\/([\w-]{11})/), id = u.hostname === 'youtu.be' ? r.slice(1, 12) : corto?.[1] || u.searchParams.get('v');
    return /^[\w-]{11}$/.test(id || '') ? { red: 'YouTube', url: corto ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`, marco: `https://www.youtube-nocookie.com/embed/${id}`, ancho: !corto } : null;
  }
  if (es(u, 'facebook.com')) {
    const v = u.searchParams.get('v'); m = r.match(/^\/(reel\/\d{6,25}|[\w.-]+\/videos\/(?:[^/]+\/)?\d{6,25})/);
    const url = m ? `https://www.facebook.com/${m[1]}/` : /^\/watch\/?$/.test(r) && /^\d{6,25}$/.test(v || '') ? `https://www.facebook.com/watch/?v=${v}` : null;
    return url ? { red: 'Facebook', url, marco: `https://www.facebook.com/plugins/video.php?show_text=false&href=${encodeURIComponent(url)}`, ancho: !r.startsWith('/reel') } : null;
  }
  return null;
}
// Los enlaces cortos de la app de TikTok no traen el número del video. Se intenta preguntar a TikTok; si no se puede, queda como enlace sin vista previa.
export async function resolver(texto) {
  const v = video(texto);
  if (v?.marco) return v;
  if (v) {
    try {
      const d = await (await fetch('https://www.tiktok.com/oembed?url=' + encodeURIComponent(v.url), { credentials: 'omit' })).json();
      const id = d.embed_product_id || String(d.html || '').match(/data-video-id="(\d+)"/)?.[1], autor = d.author_unique_id || String(d.author_url || '').match(/@([\w.-]+)/)?.[1];
      return video(`https://www.tiktok.com/@${autor}/video/${id}`) || v;
    } catch { return v; }
  }
  throw new Error('Pega el enlace de un video público de TikTok, Instagram, Facebook o YouTube. Si es un enlace corto, ábrelo en el navegador y copia la dirección larga.');
}
// Enlace a un PDF que ya está en internet (por ejemplo, Google Drive).
export function enlaceWeb(texto) { const u = direccion(String(texto ?? '').trim()); return u && u.hostname.includes('.') && u.href.length <= 500 ? u.href : null; }
