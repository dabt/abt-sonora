const motion = matchMedia('(prefers-reduced-motion: reduce)');

if (CSS.supports('mask-image', 'url("")')) {
  for (const brand of document.querySelectorAll('[data-logo]')) {
    const image = brand.querySelector('img');
    const stop = () => brand.classList.remove('is-shining');

    async function start() {
      if (motion.matches || document.hidden || brand.classList.contains('is-shining')) return;
      try { await image.decode(); } catch { return; }
      if (!motion.matches && !document.hidden) brand.classList.add('is-shining');
    }

    brand.addEventListener('pointerenter', start);
    brand.addEventListener('focus', start);
    brand.addEventListener('animationend', event => {
      if (event.animationName === 'logo-shine') stop();
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
    motion.addEventListener('change', stop);

    if (brand.dataset.logo === 'footer' && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        observer.disconnect();
        start();
      }, { threshold: .35 });
      observer.observe(brand);
    } else if (!brand.dataset.logo && document.body.classList.contains('home')) {
      start();
    }
  }
}
