// A route entry under the pointer, or with keyboard focus, dims the other two routes on the
// map. A route on the map marks its entry in the same way.
const map = document.querySelector('.home-map');
const cards = Array.from(document.querySelectorAll('.route-cards > li'));
const links = map ? Array.from(map.querySelectorAll('a')) : [];

function target(el) {
  return (el.matches('a') ? el : el.querySelector('h2 a')).getAttribute('href');
}

function mark(href, on) {
  map.classList.toggle('has-on', on);
  for (const a of links) a.classList.toggle('is-on', on && target(a) === href);
  for (const li of cards) li.classList.toggle('is-on', on && target(li) === href);
}

for (const el of [...links, ...cards]) {
  const href = target(el);
  el.addEventListener('pointerenter', () => mark(href, true));
  el.addEventListener('pointerleave', () => mark(href, false));
  el.addEventListener('focusin', () => mark(href, true));
  el.addEventListener('focusout', () => mark(href, false));
}
