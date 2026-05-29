import { state } from './state.js';
import { t, currentLang } from './i18n.js';

const dnaCanvas = document.getElementById('dna-canvas');
const dnaCtx = dnaCanvas.getContext('2d');
const dnaContainer = document.getElementById('dna-container');

const DNA_STRIPE_W = 3;
const DNA_SAMPLE_MS = 100;
const DNA_HEIGHT = 80;

let dnaPosition = 0;
let lastDnaSample = 0;

function getLogoDataUrl() {
  const img = document.querySelector('.logo-icon img');
  if (!img) return null;
  try {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth || 48;
    c.height = img.naturalHeight || 48;
    c.getContext('2d').drawImage(img, 0, 0);
    return c.toDataURL('image/png');
  } catch { return null; }
}

export function sampleDNA(palette, vol) {
  const now = performance.now();
  if (now - lastDnaSample < DNA_SAMPLE_MS) return;
  if (vol < 0.03) return;
  lastDnaSample = now;

  const neededW = dnaPosition + DNA_STRIPE_W + 2;
  if (neededW > dnaCanvas.width) {
    const imgData = dnaCtx.getImageData(0, 0, dnaCanvas.width, dnaCanvas.height);
    dnaCanvas.width = neededW + 200;
    dnaCtx.putImageData(imgData, 0, 0);
  }

  const v = Math.min(1, vol);
  const heightFactor = 0.2 + v * 0.8;
  const alpha = 0.85 + v * 0.15;
  const totalH = DNA_HEIGHT * heightFactor;
  const yOffset = (DNA_HEIGHT - totalH) / 2;
  const sliceH = totalH / 5;

  for (let i = 0; i < 5; i++) {
    const hex = palette[i] || '#000000';
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    dnaCtx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
    dnaCtx.fillRect(dnaPosition, yOffset + i * sliceH, DNA_STRIPE_W - 0.5, sliceH);
  }

  dnaPosition += DNA_STRIPE_W;
  dnaCanvas.style.width = dnaPosition + 'px';
  dnaContainer.scrollLeft = dnaContainer.scrollWidth;
}

export function clearDNA() {
  dnaPosition = 0;
  lastDnaSample = 0;
  dnaCanvas.width = dnaContainer.clientWidth || 600;
  dnaCanvas.height = DNA_HEIGHT;
  dnaCanvas.style.width = '100%';
  dnaCtx.clearRect(0, 0, dnaCanvas.width, dnaCanvas.height);
}

export async function exportDNA(showToast) {
  if (dnaPosition === 0) return;

  if (!state.currentStreamTitle) {
    const input = prompt(t('promptTitle'));
    if (input) state.currentStreamTitle = input;
  }

  const locale = currentLang === 'tr' ? 'tr-TR' : 'en-US';
  const dateStr = new Date().toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' });
  const cropCanvas = document.createElement('canvas');
  cropCanvas.width = dnaPosition;
  cropCanvas.height = DNA_HEIGHT;
  cropCanvas.getContext('2d').drawImage(dnaCanvas, 0, 0, dnaPosition, DNA_HEIGHT, 0, 0, dnaPosition, DNA_HEIGHT);
  const dnaDataUrl = cropCanvas.toDataURL('image/png');

  const dnaLabel = state.currentStreamTitle
    ? (currentLang === 'tr' ? `${state.currentStreamTitle} parçasının ses DNA'sı` : `Sound DNA of ${state.currentStreamTitle}`)
    : (currentLang === 'tr' ? '🧬 Ses DNA\'sı' : '🧬 Sound DNA');

  const logoDataUrl = getLogoDataUrl();
  const exportArea = document.getElementById('export-canvas-area');

  exportArea.innerHTML = `
    <div id="dna-render-target" style="
      background: #0a0a0a;
      padding: 50px 60px;
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      min-width: 500px;
      color: white;
      font-family: 'Outfit', sans-serif;
    ">
      <div style="display: flex; align-items: center; margin-bottom: 32px; align-self: center;">
        ${logoDataUrl
      ? `<img src="${logoDataUrl}" style="width:38px;height:38px;border-radius:50%;object-fit:cover;margin-right:12px;flex-shrink:0;">`
      : `<div style="width:38px;height:38px;border-radius:50%;background:linear-gradient(135deg,#f97316,#ec4899,#a855f7,#3b82f6);margin-right:12px;flex-shrink:0;"></div>`}
        <div style="font-size:20px;font-weight:300;letter-spacing:3px;color:rgba(255,255,255,0.9);">SYNESTHESIA
          <span style="font-weight:200;letter-spacing:1px;color:#a78bfa;">Flow</span>
        </div>
      </div>
      <div style="color:rgba(255,255,255,0.45);font-size:13px;letter-spacing:1px;margin-bottom:16px;text-align:center;max-width:600px;line-height:1.4;">${dnaLabel}</div>
      <img src="${dnaDataUrl}" style="height:100px;width:auto;display:block;border-radius:12px;margin-bottom:28px;filter:brightness(3.0) saturate(2.5);">
      <div style="color:rgba(255,255,255,0.35);font-size:13px;letter-spacing:1px;">${dateStr}</div>
    </div>
  `;

  await new Promise(r => requestAnimationFrame(r));
  const target = document.getElementById('dna-render-target');
  try {
    showToast(t('toastExporting'));
    const canvas = await html2canvas(target, {
      backgroundColor: '#0a0a0a',
      scale: 2,
      useCORS: true,
      logging: false
    });
    canvas.toBlob(blob => {
      if (!blob) { showToast(t('toastExportFail')); return; }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `synesthesia-dna-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(t('toastExportDone'));
    }, 'image/png');
  } catch (err) {
    console.error('DNA export error:', err);
    showToast(t('toastExportFail'));
  } finally {
    exportArea.innerHTML = '';
  }
}

clearDNA();
