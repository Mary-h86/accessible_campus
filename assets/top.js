(() => {
  const top = document.querySelector('.top');
  if (!top) return;

  const measure = () => {
    const stays = getComputedStyle(top).position === 'sticky';
    document.documentElement.style.setProperty('--top-h', `${stays ? top.offsetHeight : 0}px`);
  };
  measure();
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(top);
  window.addEventListener('resize', measure);
})();
