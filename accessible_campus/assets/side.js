// Mark the part of the page that is on screen in the list of parts.
(() => {
  const links = [...document.querySelectorAll('.side a')];
  const parts = links.map((a) => document.getElementById(a.hash.slice(1)));
  if (!links.length || parts.some((p) => !p)) return;
  let waiting = false;

  /** Set aria-current on the link of the last part whose top is above a third of the window. */
  const mark = () => {
    waiting = false;
    const line = window.innerHeight / 3;
    let current = -1;
    parts.forEach((part, i) => {
      if (part.getBoundingClientRect().top <= line) current = i;
    });
    links.forEach((a, i) => {
      if (i === current) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  };
  window.addEventListener('scroll', () => {
    if (!waiting) {
      waiting = true;
      requestAnimationFrame(mark);
    }
  }, { passive: true });
  mark();
})();
