// Give the styles the height of the top menu, so the parts below it stop under it.
(() => {
  const top = document.querySelector('.top');
  if (!top) return;

  /** Set --top-h to the height of the top menu, or to 0 where the menu scrolls away. */
  const measure = () => {
    const stays = getComputedStyle(top).position === 'sticky';
    document.documentElement.style.setProperty('--top-h', `${stays ? top.offsetHeight : 0}px`);
  };
  measure();
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(top);
  window.addEventListener('resize', measure);
})();
