// The card shows one segment at a time. Without this script, every segment is listed in order
// below the six small maps, and the panel links jump to them.
document.documentElement.classList.add('js');

for (const card of document.querySelectorAll('[data-card]')) {
  const overview = card.querySelector('[data-overview]');
  const views = Array.from(card.querySelectorAll('[data-view]'));
  const play = card.querySelector('[data-play]');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = 0;
  let timer = null;

  for (const nav of card.querySelectorAll('[data-nav]')) nav.hidden = false;
  // Play is not offered to readers who ask their system for less motion.
  card.querySelector('[data-controls]').hidden = reduceMotion;

  function setHash(hash) {
    // File URLs refuse history changes in some browsers.
    try { history.replaceState(null, '', hash || location.pathname + location.search); } catch {}
  }

  function show(n, focus) {
    current = n;
    overview.hidden = n > 0;
    views.forEach((view, i) => view.classList.toggle('is-open', i + 1 === n));
    if (n && focus) views[n - 1].focus({ preventScroll: true });
    setHash(n ? `#s${n}` : '');
  }

  function stop() {
    clearInterval(timer);
    timer = null;
    play.textContent = 'Play the six segments';
    play.setAttribute('aria-pressed', 'false');
  }

  card.addEventListener('click', event => {
    const panel = event.target.closest('[data-segment]');
    const step = event.target.closest('[data-step]');
    if (panel) {
      event.preventDefault();
      stop();
      show(Number(panel.dataset.segment), true);
      card.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
    } else if (step) {
      stop();
      show((current - 1 + Number(step.dataset.step) + 6) % 6 + 1, true);
    } else if (event.target.closest('[data-all]')) {
      const back = current;
      stop();
      show(0);
      overview.querySelector(`[data-segment="${back}"]`)?.focus();
    }
  });

  play.setAttribute('aria-pressed', 'false');
  play.addEventListener('click', () => {
    if (timer) return stop();
    show(current || 1);
    play.textContent = 'Stop';
    play.setAttribute('aria-pressed', 'true');
    timer = setInterval(() => show(current % 6 + 1), 6000);
  });

  const opened = location.hash.match(/^#s([1-6])$/);
  if (opened) show(Number(opened[1]));
}
