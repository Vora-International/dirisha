// The 3D site is fetched only where the device can draw it. Everyone else keeps the still picture.
export async function site(host, opt) {
  if (document.documentElement.classList.contains('nogl')) return null;
  try {
    const m = await import('./site.js');
    if (!host.isConnected) return null;
    const old = host.firstElementChild,
      s = m.site(host, opt);
    // the picture leaves only after the first real frame is there
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        host.classList.add('live');
        setTimeout(() => old?.remove(), 700);
      }),
    );
    return s;
  } catch {
    host.querySelector('canvas')?.remove();
    return null;
  }
}
