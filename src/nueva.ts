/** Si la pestaña se quedó con una versión anterior de la web, lo dice y ofrece recargar. */
const mio = document.querySelector('script[src*="assets/"]')?.getAttribute('src');
let ultima = Date.now();
async function mira() {
  if (!mio || document.hidden || Date.now() - ultima < 60000 || document.getElementById('nueva')) return;
  ultima = Date.now();
  try {
    const t = await (await fetch(location.pathname + '?n=' + ultima, { cache: 'no-store' })).text(), n = t.match(/<script[^>]*src="([^"]*assets\/[^"]+\.js)"/);
    if (!n || n[1] === mio) return;
    const b = document.createElement('button'); b.id = 'nueva'; b.textContent = 'Hay una versión nueva. Pulsa para recargar';
    b.onclick = () => location.replace(location.pathname + '?r=' + Date.now()); document.body.append(b);
  } catch { /* sin conexión: ya se mirará */ }
}
if (mio) { document.addEventListener('visibilitychange', mira); addEventListener('focus', mira); setInterval(mira, 300000); }
