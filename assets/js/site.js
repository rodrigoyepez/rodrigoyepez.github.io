// Clipboard and print, on every page.
const live = document.getElementById('live');
const on = (sel, fn) => document.querySelectorAll(sel).forEach((el) => { el.onclick = () => fn(el); });

// `text` may be a Promise; inside ClipboardItem, Safari keeps the click's permission.
export async function copy(text, what) {
  try {
    const blob = Promise.resolve(text).then((t) => new Blob([t], { type: 'text/plain' }));
    await navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })]);
    live.textContent = `${what} copied`;
    return true;
  } catch {
    live.textContent = `Could not copy ${what}`;
  }
}

on('[data-print]', () => print());
on('[data-copy]', async (btn) => {
  const label = btn.querySelector('[data-label]');
  btn.style.minWidth = `${btn.offsetWidth}px`;
  label.dataset.label ||= label.textContent;
  label.textContent = (await copy(btn.dataset.copy, btn.dataset.what)) ? 'Copied' : 'Copy failed';
  clearTimeout(btn.timer);
  btn.timer = setTimeout(() => { label.textContent = label.dataset.label; live.textContent = ''; }, 1800);
});
