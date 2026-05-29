import { state } from './state.js';
import { t, currentLang, setLang, applyLang } from './i18n.js';
import { loadHistory } from './storage.js';
import { drawParticles, initParticles } from './particle-system.js';
import { analyzeAndMap, formatColor } from './palette-engine.js';
import { setLoopFns, toggleListening, toggleTabAudio, switchSource, stopListening } from './audio-engine.js';
import { sampleDNA, exportDNA, clearDNA } from './dna-canvas.js';
import { updateUI, drawVisualizer, showToast, renderHistory, capturePalette, exportPaletteAsImage, generateShareLink } from './ui.js';

const history = loadHistory();

function loop() {
  drawParticles();
  if (!state.isListening || state.isFrozen) {
    state.animFrameId = requestAnimationFrame(loop);
    return;
  }
  const bufferLength = state.analyser.frequencyBinCount;
  const frequencyData = new Uint8Array(bufferLength);
  state.analyser.getByteFrequencyData(frequencyData);
  const sampleRate = state.audioContext.sampleRate;
  const fftSize = state.analyser.fftSize;
  const { palette, volume, dominantFreq } = analyzeAndMap(frequencyData, sampleRate, fftSize);
  updateUI(palette, volume, dominantFreq);
  drawVisualizer(frequencyData, sampleRate, fftSize);
  sampleDNA(palette, volume);
  state.animFrameId = requestAnimationFrame(loop);
}

function idleLoop() {
  drawParticles();
  if (!state.isListening) requestAnimationFrame(idleLoop);
}

setLoopFns(loop, idleLoop);

requestAnimationFrame(idleLoop);

document.getElementById('start-btn').addEventListener('click', toggleListening);
document.getElementById('tab-audio-btn').addEventListener('click', toggleTabAudio);
document.getElementById('switchSourceBtn').addEventListener('click', switchSource);

document.getElementById('capture-btn').addEventListener('click', () => capturePalette(history));
document.getElementById('export-btn').addEventListener('click', () => exportPaletteAsImage(null, history));
document.getElementById('share-btn').addEventListener('click', () => {
  const link = generateShareLink(state.currentPalette);
  navigator.clipboard.writeText(link)
    .then(() => showToast(t('toastLinkCopied')))
    .catch(() => showToast(t('toastCopyFail')));
});

document.getElementById('dna-export-btn').addEventListener('click', () => exportDNA(showToast));
document.getElementById('dna-clear-btn').addEventListener('click', () => {
  clearDNA();
  showToast(t('toastResume'));
});

for (let i = 0; i < 5; i++) {
  document.getElementById(`swatch-${i}`).addEventListener('click', () => {
    const formatted = formatColor(state.currentPalette[i], state.colorFormat);
    navigator.clipboard.writeText(formatted)
      .then(() => showToast(t('toastColorCopied').replace('{hex}', formatted)))
      .catch(() => { });
  });
}

const FORMATS = ['hex', 'rgb', 'hsl'];
document.getElementById('format-toggle').addEventListener('click', () => {
  const idx = FORMATS.indexOf(state.colorFormat);
  state.colorFormat = FORMATS[(idx + 1) % FORMATS.length];
  const btn = document.getElementById('format-toggle');
  btn.textContent = state.colorFormat.toUpperCase();
  btn.className = `hex-format-btn format-${state.colorFormat}`;
  for (let i = 0; i < 5; i++) {
    document.getElementById(`hex-${i}`).textContent =
      formatColor(state.currentPalette[i], state.colorFormat);
  }
});


document.getElementById('lang-toggle').addEventListener('click', () => {

  const newLang = currentLang === 'tr' ? 'en' : 'tr';
  setLang(newLang);
  applyLang(state.isListening, document.getElementById('tab-audio-btn'));
  if (state.isListening) {
    document.getElementById('status-text').textContent =
      state.sourceMode === 'mic' ? t('statusMic') : t('statusTab');
    if (state.sourceMode === 'mic') {
      document.getElementById('start-btn').querySelector('div:last-child').textContent = t('stop');
      document.getElementById('switchSourceBtn').textContent = t('switchToTab');
    } else {
      document.getElementById('tab-audio-btn').textContent = t('tabAudioStop');
      document.getElementById('switchSourceBtn').textContent = t('switchToMic');
    }
    document.getElementById('capture-btn').textContent = state.isFrozen ? t('resume') : t('capture');
  }
  renderHistory(history);
});

document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && state.isListening && e.target === document.body) {
    e.preventDefault();
    capturePalette(history);
  }
});

document.addEventListener('contextmenu', (e) => { e.preventDefault(); return false; });
document.body.style.userSelect = 'none';
document.body.style.webkitUserSelect = 'none';
['copy', 'cut', 'paste', 'selectstart'].forEach(evt => {
  document.addEventListener(evt, (e) => { e.preventDefault(); return false; });
});
document.addEventListener('dragstart', (e) => { e.preventDefault(); return false; });
document.addEventListener('keydown', (e) => {
  if (e.key === 'F12') { e.preventDefault(); return false; }
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && ['I', 'J', 'C'].includes(e.key)) { e.preventDefault(); return false; }
  if ((e.ctrlKey || e.metaKey) && ['u', 'U', 's', 'S', 'a', 'A', 'c', 'C'].includes(e.key)) { e.preventDefault(); return false; }
});

applyLang(state.isListening, document.getElementById('tab-audio-btn'));
renderHistory(history);

(function loadSharedPalette() {
  const params = new URLSearchParams(window.location.search);
  const p = params.get('p');
  if (!p) return;

  const hexColors = p.split(',').map(h => '#' + h.toUpperCase());
  const valid = hexColors.length === 5 && hexColors.every(h => /^#[0-9A-F]{6}$/.test(h));
  if (!valid) return;

  state.currentPalette = hexColors;
  for (let i = 0; i < 5; i++) {
    document.getElementById(`swatch-${i}`).style.backgroundColor = hexColors[i];
    document.getElementById(`hex-${i}`).textContent = hexColors[i].toUpperCase();
  }

  document.getElementById('palette-section').classList.add('visible');
  document.getElementById('share-btn').style.display = 'inline-flex';

  const locale = currentLang === 'tr' ? 'tr-TR' : 'en-US';
  const timeStr = new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  history.unshift({ palette: hexColors, time: timeStr });
  if (history.length > 20) history.pop();
  import('./storage.js').then(({ saveHistory }) => saveHistory(history));
  renderHistory(history);

  window.history.replaceState({}, '', window.location.pathname);

  showToast(t('sharedPaletteLoaded'));
})();

(function initTheme() {
  const saved = localStorage.getItem('sf-theme') || 'dark';
  const btn = document.getElementById('theme-toggle');
  if (saved === 'light') {
    document.body.classList.add('theme-light');
    btn.textContent = '🌙';
  } else {
    btn.textContent = '☀️';
  }
})();

document.getElementById('theme-toggle').addEventListener('click', () => {
  const isLight = document.body.classList.toggle('theme-light');
  const btn = document.getElementById('theme-toggle');
  btn.textContent = isLight ? '🌙' : '☀️';
  localStorage.setItem('sf-theme', isLight ? 'light' : 'dark');
  const bgCanvas = document.getElementById('bg-canvas');
  bgCanvas.style.background = isLight ? '#f0f0f7' : '#000';
});
