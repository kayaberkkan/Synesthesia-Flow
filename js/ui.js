import { state } from './state.js';
import { t, currentLang } from './i18n.js';
import { saveHistory } from './storage.js';
import { freqToHue, formatColor } from './palette-engine.js';

const vizCanvas      = document.getElementById('visualizer');
const vizCtx         = vizCanvas.getContext('2d');
const volumeFill     = document.getElementById('volume-fill');
const gradientBg     = document.getElementById('gradient-bg');
const startBtn       = document.getElementById('start-btn');
const tabAudioBtn    = document.getElementById('tab-audio-btn');
const captureBtn     = document.getElementById('capture-btn');
const exportBtn      = document.getElementById('export-btn');
const shareBtn       = document.getElementById('share-btn');
const frozenBadge    = document.getElementById('frozen-badge');
const historySection = document.getElementById('history-section');
const historyGrid    = document.getElementById('history-grid');
const toastEl        = document.getElementById('toast');
const exportArea     = document.getElementById('export-canvas-area');

function resizeVisualizer() {
  const wrap = vizCanvas.parentElement;
  const dpr = window.devicePixelRatio || 1;
  const rect = wrap.getBoundingClientRect();
  vizCanvas.width = rect.width * dpr;
  vizCanvas.height = rect.height * dpr;
  vizCtx.scale(dpr, dpr);
}
window.addEventListener('resize', resizeVisualizer);

export function generateShareLink(palette) {
  const codes = palette.map(c => c.replace('#', '').toUpperCase()).join(',');
  const url = new URL(window.location.href);
  url.search = '';
  url.searchParams.set('p', codes);
  return url.toString();
}

export function updateUI(palette, volume, dominantFreq) {
  state.currentPalette = [...palette];
  for (let i = 0; i < 5; i++) {
    document.getElementById(`swatch-${i}`).style.backgroundColor = palette[i];
    document.getElementById(`hex-${i}`).textContent = formatColor(palette[i], state.colorFormat);
  }
  volumeFill.style.width = `${Math.round(volume * 100)}%`;
  if (volume > 0.02) {
    gradientBg.style.opacity = Math.min(0.6, volume * 1.2);
    gradientBg.style.background = `
      radial-gradient(ellipse at 20% 50%, ${palette[0]}44 0%, transparent 50%),
      radial-gradient(ellipse at 80% 20%, ${palette[2]}44 0%, transparent 50%),
      radial-gradient(ellipse at 50% 80%, ${palette[4]}44 0%, transparent 50%),
      radial-gradient(ellipse at 70% 60%, ${palette[3]}33 0%, transparent 40%)
    `;
  } else {
    gradientBg.style.opacity = 0;
  }
  state.currentVolume = volume;
  const activeBtn = state.sourceMode === 'mic' ? startBtn : tabAudioBtn;
  if (volume > 0.03) {
    const spread = 4 + volume * 20;
    activeBtn.style.boxShadow = `0 0 ${spread}px ${spread / 3}px ${palette[0]}66`;
  } else {
    activeBtn.style.boxShadow = '';
  }
}

export function drawVisualizer(frequencyData, sampleRate, fftSize) {
  const wrap = vizCanvas.parentElement;
  const w = wrap.clientWidth;
  const h = wrap.clientHeight;
  const dpr = window.devicePixelRatio || 1;
  if (vizCanvas.width !== Math.round(w * dpr) || vizCanvas.height !== Math.round(h * dpr)) {
    vizCanvas.width = Math.round(w * dpr);
    vizCanvas.height = Math.round(h * dpr);
    vizCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  vizCtx.clearRect(0, 0, w, h);
  const binCount = frequencyData.length;
  const freqResolution = sampleRate / fftSize;
  const maxFreq = 12000;
  const maxBin = Math.min(Math.floor(maxFreq / freqResolution), binCount - 1);
  const barCount = 64;
  const gap = 2;
  const barWidth = (w - gap * (barCount - 1)) / barCount;
  const radius = Math.min(barWidth / 2, 3);
  for (let i = 0; i < barCount; i++) {
    const binStart = Math.floor((i / barCount) * maxBin);
    const binEnd   = Math.floor(((i + 1) / barCount) * maxBin);
    let sum = 0, count = 0;
    for (let b = binStart; b <= binEnd && b < binCount; b++) { sum += frequencyData[b]; count++; }
    const value = count > 0 ? sum / count : 0;
    const normalizedValue = value / 255;
    const barHeight = Math.max(2, normalizedValue * h * 0.95);
    const freq = ((binStart + binEnd) / 2) * freqResolution;
    const hue = freqToHue(freq);
    const saturation = 70 + normalizedValue * 25;
    const lightness = 30 + normalizedValue * 30;
    const alpha = 0.4 + normalizedValue * 0.6;
    const x = i * (barWidth + gap);
    const y = h - barHeight;
    vizCtx.beginPath();
    vizCtx.fillStyle = `hsla(${hue}, ${saturation}%, ${lightness}%, ${alpha})`;
    if (vizCtx.roundRect) {
      vizCtx.roundRect(x, y, barWidth, barHeight, radius);
    } else {
      vizCtx.moveTo(x + radius, y);
      vizCtx.arcTo(x + barWidth, y, x + barWidth, y + barHeight, radius);
      vizCtx.arcTo(x + barWidth, y + barHeight, x, y + barHeight, radius);
      vizCtx.arcTo(x, y + barHeight, x, y, radius);
      vizCtx.arcTo(x, y, x + barWidth, y, radius);
      vizCtx.closePath();
    }
    vizCtx.fill();
  }
}

let toastTimeout;
export function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toastEl.classList.remove('show'), 2500);
}

export function renderHistory(history) {
  if (history.length === 0) {
    saveHistory(history);
    historySection.style.display = 'none';
    return;
  }
  historySection.style.display = 'block';
  historyGrid.innerHTML = '';
  history.forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = 'history-item';
    row.setAttribute('data-index', idx);

    const strip = document.createElement('div');
    strip.className = 'history-palette-strip';
    item.palette.forEach(color => {
      const mini = document.createElement('div');
      mini.className = 'mini-swatch';
      mini.style.backgroundColor = color;
      strip.appendChild(mini);
    });

    const time = document.createElement('div');
    time.className = 'history-time';
    time.textContent = item.time;

    const hint = document.createElement('div');
    hint.className = 'copy-hint';
    hint.textContent = t('copyHint');

    const dlBtn = document.createElement('button');
    dlBtn.className = 'history-export-btn';
    dlBtn.textContent = '⤓';
    dlBtn.title = t('dlBtnTitle');
    dlBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      exportPaletteAsImage(item.palette, history);
    });

    const shareIconBtn = document.createElement('button');
    shareIconBtn.className = 'history-export-btn';
    shareIconBtn.textContent = '🔗';
    shareIconBtn.title = currentLang === 'tr' ? 'Linki kopyala' : 'Copy link';
    shareIconBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const link = generateShareLink(item.palette);
      navigator.clipboard.writeText(link)
        .then(() => showToast(t('toastLinkCopied')))
        .catch(() => showToast(t('toastCopyFail')));
    });

    const delBtn = document.createElement('button');
    delBtn.className = 'history-export-btn';
    delBtn.textContent = '✕';
    delBtn.title = currentLang === 'tr' ? 'Sil' : 'Delete';
    delBtn.style.opacity = '0.5';
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      history.splice(idx, 1);
      saveHistory(history);
      renderHistory(history);
    });

    row.appendChild(strip);
    row.appendChild(time);
    row.appendChild(dlBtn);
    row.appendChild(shareIconBtn);
    row.appendChild(delBtn);
    row.appendChild(hint);

    row.addEventListener('click', () => {
      const text = item.palette.map(c => formatColor(c, state.colorFormat)).join(', ');
      navigator.clipboard.writeText(text)
        .then(() => showToast(t('toastCopied').replace('{format}', state.colorFormat.toUpperCase())))
        .catch(() => showToast(t('toastCopyFail')));
    });

    historyGrid.appendChild(row);
  });
}

export function capturePalette(history) {
  if (!state.isListening) return;
  if (state.isFrozen) {
    state.isFrozen = false;
    frozenBadge.style.display = 'none';
    exportBtn.style.display = 'none';
    shareBtn.style.display = 'none';
    captureBtn.textContent = t('capture');
    showToast(t('toastResume'));
    return;
  }
  state.isFrozen = true;
  frozenBadge.style.display = 'block';
  exportBtn.style.display = 'inline-flex';
  shareBtn.style.display = 'inline-flex';
  captureBtn.textContent = t('resume');
  const captured = [...state.currentPalette];
  const now = new Date();
  const locale = currentLang === 'tr' ? 'tr-TR' : 'en-US';
  const timeStr = now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  history.unshift({ palette: captured, time: timeStr });
  if (history.length > 20) history.pop();
  saveHistory(history);
  renderHistory(history);
  showToast(`${t('toastCapture')} — ${timeStr}`);
}

export async function exportPaletteAsImage(palette, history) {
  if (!state.currentStreamTitle) {
    const input = prompt(t('promptTitle'));
    if (input) state.currentStreamTitle = input;
  }
  const colors = palette || [...state.currentPalette];
  const now = new Date();
  const locale = currentLang === 'tr' ? 'tr-TR' : 'en-US';
  const dateStr = now.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' });
  const titleLabel = state.currentStreamTitle
    ? (currentLang === 'tr' ? `${state.currentStreamTitle} parçasının ses paleti` : `Sound Palette of ${state.currentStreamTitle}`)
    : '';

  let logoDataUrl = null;
  try {
    const img = document.querySelector('.logo-icon img');
    if (img && img.complete) {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth || 48; c.height = img.naturalHeight || 48;
      c.getContext('2d').drawImage(img, 0, 0);
      logoDataUrl = c.toDataURL('image/png');
    }
  } catch { }

  exportArea.innerHTML = `
    <div class="export-card" id="export-render-target" style="
      width: 1200px; height: 800px; background: #0a0a0a;
      display: flex; flex-direction: column; align-items: center;
      justify-content: center; padding: 60px;
      font-family: 'Inter', -apple-system, 'Helvetica Neue', sans-serif;
    ">
      <div class="export-logo" style="margin-bottom: 40px; display: flex; align-items: center; gap: 16px;">
        ${logoDataUrl
          ? `<img src="${logoDataUrl}" style="width:48px;height:48px;border-radius:50%;object-fit:cover;">`
          : `<div class="export-logo-icon" style="width:48px;height:48px;border-radius:14px;background:linear-gradient(135deg,#ff6b6b,#a855f7,#3b82f6);"></div>`}
        <div class="export-logo-text" style="display:flex;flex-direction:column;align-items:flex-start;">
          <div style="font-size:24px;font-weight:500;color:rgba(255,255,255,0.9);letter-spacing:-0.02em;">Synesthesia Flow</div>
          ${titleLabel ? `<div style="font-size:15px;font-weight:400;opacity:0.6;margin-top:6px;max-width:600px;color:#a78bfa;letter-spacing:0.05em;text-transform:uppercase;">${titleLabel}</div>` : ''}
        </div>
      </div>
      <div class="export-palette-strip" style="display:flex;gap:12px;width:100%;height:400px;border-radius:24px;overflow:hidden;margin-bottom:24px;">
        ${colors.map(c => `<div class="export-swatch" style="flex:1;background-color:${c};border-radius:16px;"></div>`).join('')}
      </div>
      <div class="export-hex-row" style="display:flex;gap:12px;width:100%;margin-top:20px;">
        ${colors.map(c => `
          <div style="flex:1;text-align:center;display:flex;flex-direction:column;gap:6px;">
            <div style="font-size:16px;font-family:monospace;color:rgba(255,255,255,0.7);">${c.toUpperCase()}</div>
            <div style="font-size:11px;font-family:monospace;color:rgba(255,255,255,0.4);">${formatColor(c, 'rgb')}</div>
            <div style="font-size:11px;font-family:monospace;color:rgba(255,255,255,0.4);">${formatColor(c, 'hsl')}</div>
          </div>
        `).join('')}
      </div>
      <div class="export-date" style="margin-top:40px;font-size:14px;opacity:0.4;">${dateStr}</div>
    </div>
  `;

  await new Promise(r => requestAnimationFrame(r));
  const target = document.getElementById('export-render-target');
  try {
    showToast(t('toastExporting'));
    const canvas = await html2canvas(target, {
      backgroundColor: '#0a0a0a', scale: 2, useCORS: true, logging: false
    });
    canvas.toBlob(blob => {
      if (!blob) { showToast(t('toastExportFail')); return; }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sound-palette-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(t('toastExportDone'));
    }, 'image/png');
  } catch (err) {
    console.error('Export error:', err);
    showToast(t('toastExportErr'));
  } finally {
    exportArea.innerHTML = '';
  }
}
