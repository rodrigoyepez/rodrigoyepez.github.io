// Command palette: Cmd+K, Ctrl+K or "/".
import { copy } from './site.js';

const $ = (sel) => document.querySelector(sel);
const dialog = $('#cmdk');
const [input, out] = dialog.querySelectorAll('input, pre');
const options = [...dialog.querySelectorAll('[role=option]')];
const say = (msg) => { out.textContent = msg; };
const copied = async (text, what) => say((await copy(text, what)) ? `${what} copied` : 'Copy failed');
const plain = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
let active;

const actions = {
  email: () => copied($('a[href^="mailto:"]').href.slice(7), 'Email address'),
  bibtex: () => copied(fetch('/files/publications.bib').then((r) => (r.ok ? r.text() : Promise.reject())), '4 BibTeX citations'),
  print() {
    dialog.close();
    if (location.pathname === '/resume/') print(); else location = '/resume/';
  },
  async telemetry() {
    // Safari reports decodedBodySize 0 for cached files, so measure them
    const files = [...document.querySelectorAll('script[src], link[href$=".css"]')];
    const blobs = await Promise.all(files.map((el) => fetch(el.src || el.href).then((r) => r.blob())));
    say(`Runtime dependencies: 0
DOM Interactive: ${Math.round(performance.getEntriesByType('navigation')[0].domInteractive)} ms
Decoded CSS+JS payload: ${(new Blob(blobs).size / 1024).toFixed(1)} KB
Viewport: ${innerWidth}×${innerHeight} @ ${devicePixelRatio}x`);
  },
};

function select(option) {
  active = option;
  options.forEach((o) => { o.ariaSelected = o === active; });
  input.setAttribute('aria-activedescendant', active?.id ?? '');
  active?.scrollIntoView({ block: 'nearest' });
}
function filter() {
  options.forEach((o) => { o.hidden = !plain(o.textContent).includes(plain(input.value.trim())); });
  select(options.find((o) => !o.hidden));
  say(active ? '' : 'No matching command');
}
function toggle() {
  if (dialog.open) return dialog.close();
  input.value = '';
  dialog.showModal();
  filter();
}
function run(option) {
  select(option);
  const link = option.querySelector('a');
  if (link) link.click(); else actions[option.dataset.run]();
}

input.oninput = filter;
dialog.onclick = ({ target }) => {
  if (target === dialog || target.href) dialog.close();
  else if (target.dataset.run) run(target);
};
addEventListener('keydown', (e) => {
  const mod = e.metaKey || e.ctrlKey;
  const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  const shown = options.filter((o) => !o.hidden);
  if ((mod && e.key === 'k') || (e.key === '/' && !mod && !dialog.open)) toggle();
  else if (dialog.open && step && active) select(shown.at((shown.indexOf(active) + step) % shown.length));
  else if (dialog.open && e.key === 'Enter' && active) run(active);
  else return;
  e.preventDefault();
});
$('[data-cmdk]').onclick = toggle;
