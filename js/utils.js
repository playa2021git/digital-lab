export const number = value => new Intl.NumberFormat('ja-JP', {maximumFractionDigits: 3}).format(value);
export const bytes = value => `${number(value)} B`;
export const binary = (value, width = 8) => value.toString(2).padStart(width, '0');
export const hex = (value, width = 2) => value.toString(16).toUpperCase().padStart(width, '0');
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const pixelBytes = (width, height, bits) => width * height * bits / 8;
export const pcmBytes = (rate, bits, channels, seconds) => rate * bits * channels * seconds / 8;
export const options = (items, selected) => items.map(item => {
  const [value, label] = Array.isArray(item) ? item : [item, item];
  return `<option value="${value}" ${String(value) === String(selected) ? 'selected' : ''}>${label}</option>`;
}).join('');
export function bitButtons(container, value, change) {
  if (!container.children.length) {
    for (let bit = 7; bit >= 0; bit--) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.bit = bit;
      button.onclick = () => change(1 << bit);
      container.append(button);
    }
  }
  for (const button of container.children) {
    const weight = 1 << Number(button.dataset.bit);
    const on = Boolean(value & weight);
    button.innerHTML = `${+on}<small>${weight}</small>`;
    button.setAttribute('aria-pressed', on);
    button.setAttribute('aria-label', `重み ${weight}、値 ${+on}`);
  }
}
export function canvas(width, height) {
  return Object.assign(document.createElement('canvas'), {width, height});
}
export function toBlob(canvas, type = 'image/png', quality) {
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (blob && blob.type === type) resolve(blob);
    else reject(new Error('このブラウザでは選択した形式に変換できません。'));
  }, type, quality));
}
export function readImage(file) {
  if (!file || !['image/png','image/jpeg','image/webp','image/gif','image/bmp','image/avif'].includes(file.type)) {
    return Promise.reject(new Error('PNG、JPEG、WebPなどの画像を指定してください。'));
  }
  if (file.size > 16 * 1024 ** 2) return Promise.reject(new Error('画像は16 MiB以下にしてください。'));
  return createImageBitmap(file).catch(() => { throw new Error('画像を読み込めませんでした。'); }).then(image => {
    if (image.width * image.height <= 20_000_000) return image;
    image.close();
    throw new Error('画像は2,000万画素以下にしてください。');
  });
}
export const catURL = new URL('../assets/images/cat.webp', import.meta.url);
export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('見本画像を読み込めませんでした。'));
    image.src = src;
  });
}
export function point(event, element) {
  const {left, top, width, height} = element.getBoundingClientRect();
  return [(event.clientX - left) * element.width / width, (event.clientY - top) * element.height / height];
}
