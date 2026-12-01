/* Abt Sonora: menu e ano do rodapé. */
document.querySelectorAll('[data-year]').forEach(element => { element.textContent = new Date().getFullYear(); });

const header = document.querySelector('.header');
const toggle = header?.querySelector('.menu-toggle');
if (toggle) {
  toggle.hidden = false;
  header.classList.add('menu-ready');
  const setOpen = open => {
    header.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('span').textContent = open ? '−' : '+';
  };
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  header.querySelectorAll('nav a').forEach(link => link.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
  });
  window.matchMedia('(max-width: 870px)').addEventListener('change', () => setOpen(false));
}
