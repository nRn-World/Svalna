import { iso } from './data.js';

export const OFF_API = 'https://world.openfoodfacts.org/api/v2/product/';
const TESSERACT_CDN = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';

/**
 * Detect barcode or QR code from a <video> element using BarcodeDetector or ZXing fallback.
 */
export async function detectBarcode(video, qrOnly = false) {
  if (!video || video.readyState < 2) return null;
  const formats = qrOnly
    ? ['qr_code']
    : ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'codabar', 'qr_code'];

  if (window.BarcodeDetector) {
    try {
      const det = new window.BarcodeDetector({ formats });
      const res = await det.detect(video);
      if (res && res.length && res[0].rawValue) return String(res[0].rawValue);
    } catch {}
  }

  const zxing = window.ZXing || window;
  const Reader = qrOnly
    ? (zxing.BrowserQRCodeReader || zxing.BrowserMultiFormatReader)
    : zxing.BrowserMultiFormatReader;

  if (Reader && video.videoWidth > 0) {
    try {
      const c = document.createElement('canvas');
      c.width = video.videoWidth;
      c.height = video.videoHeight;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(video, 0, 0);
        const reader = new Reader();
        const result = reader.decodeFromCanvas(c);
        if (result) return result.getText();
      }
    } catch {}
  }
  return null;
}

/**
 * Render a crisp SVG QR code for a household code using bundled ZXing QRCodeEncoder.
 */
export function renderQRCodeSVG(text) {
  const zxing = window.ZXing;
  if (!zxing?.QRCodeEncoder) return '';
  try {
    const level = zxing.QRCodeDecoderErrorCorrectionLevel?.M;
    const qr = zxing.QRCodeEncoder.encode(String(text), level);
    const matrix = qr.getMatrix();
    const w = matrix.getWidth();
    const h = matrix.getHeight();
    const pad = 2;
    const size = w + pad * 2;
    let paths = '';
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (matrix.get(x, y) === 1) {
          paths += `M${x + pad},${y + pad}h1v1h-1z`;
        }
      }
    }
    return `<svg viewBox="0 0 ${size} ${size}" class="qr-svg" role="img" aria-label="QR: ${text}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#ffffff" rx="1.5"/><path d="${paths}" fill="#0b2631"/></svg>`;
  } catch (e) {
    console.warn('QR encode failed:', e);
    return '';
  }
}

export function mapOFFCategory(cat) {
  const c = String(cat || '').toLowerCase();
  let categoryKey = 6;
  let produce = null;
  if (/vegetab|tomato|onion|garlic|potato|carrot|broccoli|cucumber|pepper|mushroom|salad|leafy|greens|avocado|squash|zucchini|celery|lettuce|herb|root/.test(c)) categoryKey = 0;
  else if (/fruit|berry|berries|apple|citrus|banana|orange|grape|strawberr|peach|melon|pineapple|mango|kiwi|lemon|lime/.test(c)) categoryKey = 1;
  else if (/dairy|milk|cheese|yogurt|yoghurt|cream|butter|egg/.test(c)) categoryKey = 2;
  else if (/drink|beverage|juice|water|soda|cola|beer|wine|coffee|tea/.test(c)) categoryKey = 3;
  else if (/sauce|condiment|ketchup|mustard|mayonnaise|dressing|jam|honey|oil|vinegar|cereal|pasta|rice|noodle|bread|baking|soup|snack|chocolate|candy|sweet/.test(c)) categoryKey = 4;

  if (categoryKey === 0) {
    produce = /tomato/.test(c) ? 'tomato'
      : /broccoli/.test(c) ? 'broccoli'
      : /cucumber/.test(c) ? 'cucumber'
      : /pepper/.test(c) ? 'pepper'
      : /carrot/.test(c) ? 'carrot'
      : /salad|leafy|lettuce|greens/.test(c) ? 'leafy'
      : 'general';
  } else if (categoryKey === 1) {
    produce = /berry|strawberr/.test(c) ? 'berries'
      : /citrus|orange|lemon|lime/.test(c) ? 'citrus'
      : /apple/.test(c) ? 'apple'
      : 'general';
  }
  return { categoryKey, produce };
}

export function parseOFFDate(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    const d = new Date(`${m[1]}-${m[2]}-${m[3]}T12:00:00`);
    if (!isNaN(d) && d > new Date()) return iso(d);
  }
  m = s.match(/^(\d{2})[\/\-](\d{4})$/);
  if (m) {
    const d = new Date(parseInt(m[2], 10), parseInt(m[1], 10), 0);
    if (!isNaN(d) && d > new Date()) return iso(d);
  }
  m = s.match(/^(\d{2})[\/\-](\d{2})[\/\-](\d{4})$/);
  if (m) {
    const d = new Date(`${m[3]}-${m[2]}-${m[1]}T12:00:00`);
    if (!isNaN(d) && d > new Date()) return iso(d);
  }
  return null;
}

export async function loadTesseract() {
  if (window.Tesseract) return true;
  return new Promise(res => {
    const s = document.createElement('script');
    s.src = TESSERACT_CDN;
    s.onload = () => res(true);
    s.onerror = () => res(false);
    document.head.appendChild(s);
  });
}

export function parseDateFromOCR(text) {
  const cleaned = String(text || '').replace(/\s+/g, ' ').toUpperCase();
  const patterns = [
    { re: /(\d{4})[-.](\d{2})[-.](\d{2})/, fn: m => `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` },
    { re: /(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/, fn: m => `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` },
    {
      re: /(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2})(?!\d)/,
      fn: m => {
        const y = parseInt(m[3], 10);
        const full = y < 50 ? 2000 + y : 1900 + y;
        return `${full}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
      }
    },
    {
      re: /(\d{1,2})[\/\-](\d{4})/,
      fn: m => {
        const d = new Date(parseInt(m[2], 10), parseInt(m[1], 10), 0);
        return iso(d);
      }
    }
  ];
  const candidates = [];
  for (const { re, fn } of patterns) {
    const m = cleaned.match(re);
    if (m) {
      try {
        const dateStr = fn(m);
        const d = new Date(dateStr + 'T12:00:00');
        if (!isNaN(d) && d.getFullYear() >= 2020 && d.getFullYear() <= 2038) {
          candidates.push({ dateStr, ts: d.getTime() });
        }
      } catch {}
    }
  }
  if (!candidates.length) return null;
  candidates.sort((a, b) => b.ts - a.ts);
  return candidates[0].dateStr;
}

export async function recognizeDateFromImage(imageSource) {
  const loaded = await loadTesseract();
  if (!loaded) return { ok: false, reason: 'load' };
  const worker = await window.Tesseract.createWorker('eng', 1, {
    logger: () => {},
    workerPath: 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/worker.min.js',
    corePath: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5/tesseract-core-simd-lstm.wasm.js'
  });
  try {
    await worker.setParameters({ tessedit_char_whitelist: '0123456789/-. JANFEBMRPYULGOSTCOVD' });
    const { data: { text } } = await worker.recognize(imageSource);
    const found = parseDateFromOCR(text);
    return found ? { ok: true, date: found } : { ok: false, reason: 'not_found' };
  } finally {
    await worker.terminate();
  }
}
