// Two-ink 8x8 Bayer ordered dither of the hero plate.
const COBALT = [7, 42, 200], IVORY = [244, 239, 227];
const luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const FLOOR = luma(...COBALT) + 14; // keeps JPEG noise out of the flat sky
const RANGE = luma(...IVORY) - FLOOR;

// Interleaving the bits of x^y and y yields the Bayer rank, 0..63.
const rank = (x, y) => [0, 1, 2].reduce((r, b) => r * 4 + (((x ^ y) >> b) & 1) * 2 + ((y >> b) & 1), 0);
const BAYER = Array.from({ length: 64 }, (_, i) => (rank(i % 8, i >> 3) + 0.5) / 64);

const [box, btn] = document.querySelectorAll('[data-horizon], [data-bayer]');
const [img, canvas] = box.querySelectorAll('img, canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

function render() {
  const DOT = innerWidth < 960 ? 1 : 2; // CSS pixels per dither cell
  const w = (canvas.width = Math.ceil(canvas.clientWidth / DOT));
  const h = (canvas.height = Math.ceil(canvas.clientHeight / DOT));

  // Match the <img> crop
  const { naturalWidth: nw, naturalHeight: nh } = img;
  const k = Math.max(w / nw, h / nh);
  const [px, py] = getComputedStyle(img).objectPosition.split(' ').map(parseFloat);
  ctx.drawImage(img, ((w - nw * k) * px) / 100, ((h - nh * k) * py) / 100, nw * k, nh * k);

  const frame = ctx.getImageData(0, 0, w, h), d = frame.data;
  for (let i = 0; i < w * h; i++) {
    const tone = (luma(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) - FLOOR) / RANGE;
    const x = i % w, y = (i / w) | 0;
    d.set(tone > BAYER[(y % 8) * 8 + (x % 8)] ? IVORY : COBALT, i * 4);
  }
  ctx.putImageData(frame, 0, 0);
}

btn.hidden = false;
btn.onclick = () => {
  const on = (btn.ariaPressed = box.classList.toggle('is-bayer'));
  btn.textContent = on ? '[SHADER: BAYER 8×8]' : '[PLATE: WOODCUT]';
};
new ResizeObserver(() => canvas.offsetParent && render()).observe(canvas);
