/* O disco é o índice: cada faixa vira um sulco. Nada aqui toca ou simula áudio. */
(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const SVG = 'http://www.w3.org/2000/svg';
  // Raios em um disco de 200 unidades: a faixa 1 fica na borda, como em um LP.
  const OUTER = 96;
  const INNER = 44;
  const GAP = 1.4;

  function ring(className, radius, width) {
    const circle = document.createElementNS(SVG, 'circle');
    circle.setAttribute('class', className);
    circle.setAttribute('cx', '100');
    circle.setAttribute('cy', '100');
    circle.setAttribute('r', String(radius));
    circle.setAttribute('stroke-width', String(width));
    return circle;
  }

  function mountGrooves(set) {
    const vinyl = set.querySelector('[data-vinyl]');
    const items = [...set.querySelectorAll('.tracklist li')];
    const readout = set.querySelector('[data-readout]');
    if (!vinyl) return;
    // Na home o disco vem sem a lista de faixas: ele só gira.
    if (!items.length || !readout) {
      mountSpin(vinyl, set.querySelector('[data-spin]'), () => {});
      return;
    }

    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', 'disc-grooves');
    svg.setAttribute('viewBox', '0 0 200 200');
    const step = (OUTER - INNER) / items.length;
    const bands = items.map((_, index) => {
      const band = ring('disc-band', OUTER - step * (index + .5), step - GAP);
      svg.append(band);
      return band;
    });
    vinyl.prepend(svg);

    function light(index) {
      bands.forEach((band, position) => band.classList.toggle('is-lit', position === index));
      items.forEach((item, position) => item.classList.toggle('is-lit', position === index));
    }

    // Sem o link da vitrola não há o que tocar: a lista continua texto e o disco só gira.
    // Passar o mouse ainda liga a faixa ao sulco, sem convidar a um clique que não faz nada.
    if (!set.querySelector('a[href="/#vitrola"]')) {
      items.forEach((item, index) => {
        for (const target of [item, bands[index]]) {
          target.addEventListener('pointerenter', () => light(index));
          target.addEventListener('pointerleave', () => light(-1));
        }
      });
      mountSpin(vinyl, set.querySelector('[data-spin]'), () => {});
      return;
    }

    const hint = readout.textContent;
    const titles = items.map(item => item.textContent.trim());
    let pinned = -1;

    function show(index) {
      light(index);
      readout.textContent = index < 0 ? hint : `Faixa ${index + 1}: ${titles[index]}`;
    }

    function pin(index) {
      pinned = pinned === index ? -1 : index;
      items.forEach((item, position) => item.firstElementChild.setAttribute('aria-pressed', String(position === pinned)));
      show(pinned);
    }

    items.forEach((item, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = titles[index];
      button.setAttribute('aria-pressed', 'false');
      item.replaceChildren(button);
      button.addEventListener('click', () => pin(index));
      for (const [target, enter, leave] of [[button, 'focus', 'blur'], [item, 'pointerenter', 'pointerleave'], [bands[index], 'pointerenter', 'pointerleave']]) {
        target.addEventListener(enter, () => show(index));
        target.addEventListener(leave, () => show(pinned));
      }
    });

    readout.hidden = false;
    mountSpin(vinyl, set.querySelector('[data-spin]'), event => {
      const index = bands.indexOf(event.target);
      if (index >= 0) pin(index);
    });
  }

  function mountSpin(vinyl, spinner, onTap) {
    let angle = 0, velocity = 0, last = 0, travel = 0, frame = 0, pointer = null;

    const paint = () => { spinner.style.rotate = `${angle}deg`; };
    function pointerAngle(event) {
      const box = vinyl.getBoundingClientRect();
      return Math.atan2(event.clientY - box.top - box.height / 2, event.clientX - box.left - box.width / 2) * 180 / Math.PI;
    }
    function coast() {
      angle += velocity;
      velocity *= .965;
      paint();
      frame = Math.abs(velocity) > .05 ? requestAnimationFrame(coast) : 0;
    }

    vinyl.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      cancelAnimationFrame(frame);
      pointer = event.pointerId;
      last = pointerAngle(event);
      travel = velocity = 0;
    });
    vinyl.addEventListener('pointermove', event => {
      if (event.pointerId !== pointer) return;
      const now = pointerAngle(event);
      const delta = ((now - last + 540) % 360) - 180;
      last = now;
      travel += Math.abs(delta);
      // A captura só começa no arrasto, para o toque simples continuar chegando ao sulco.
      if (travel > 3 && !vinyl.hasPointerCapture(pointer)) vinyl.setPointerCapture(pointer);
      angle += delta;
      velocity = Math.max(-24, Math.min(24, delta));
      paint();
    });
    vinyl.addEventListener('pointerup', event => {
      if (event.pointerId !== pointer) return;
      pointer = null;
      if (travel <= 3) onTap(event);
      else if (!motion.matches) frame = requestAnimationFrame(coast);
    });
    vinyl.addEventListener('pointercancel', () => { pointer = null; });
  }

  function mountCrate(deck) {
    const tabs = [...deck.querySelectorAll('[data-deck-tab]')];
    const panels = [...deck.querySelectorAll('[data-deck-panel]')];
    if (tabs.length < 2) return;

    function select(key) {
      deck.dataset.world = key;
      panels.forEach(panel => { panel.hidden = panel.dataset.deckPanel !== key; });
      tabs.forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.deckTab === key)));
    }

    tabs.forEach(tab => {
      tab.setAttribute('role', 'button');
      tab.setAttribute('aria-controls', `deck-${tab.dataset.deckTab}`);
      tab.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        select(tab.dataset.deckTab);
        // Em telas estreitas o disco fica abaixo da escolha.
        const panel = panels.find(item => item.dataset.deckPanel === tab.dataset.deckTab);
        if (panel.getBoundingClientRect().top > innerHeight * .75) panel.scrollIntoView({ block: 'start' });
      });
      tab.addEventListener('keydown', event => {
        if (event.key === ' ') { event.preventDefault(); tab.click(); }
      });
    });
    deck.classList.add('deck-ready');
    select(deck.dataset.world);
  }

  document.querySelectorAll('[data-record-set]').forEach(mountGrooves);
  document.querySelectorAll('[data-deck]').forEach(mountCrate);
})();
