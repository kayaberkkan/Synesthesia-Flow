import { state } from './state.js';
import { t } from './i18n.js';
import { initParticles, clearParticleCanvas } from './particle-system.js';
import { clearDNA } from './dna-canvas.js';

function sanitizeStreamLabel(raw) {
  if (!raw) return '';

  const invalidPatterns = [
    /^window:\d+/i,
    /^screen:\d+/i,
    /^web-contents-media-stream:\/\//,
    /^entire screen$/i,
    /^ekranın tamamı$/i,
  ];
  for (const p of invalidPatterns) {
    if (p.test(raw)) return '';
  }

  let cleaned = raw
    .replace(/\s*-\s*Google Chrome$/i, '')
    .replace(/\s*-\s*Microsoft Edge$/i, '')
    .replace(/\s*-\s*Mozilla Firefox$/i, '')
    .replace(/\s*-\s*Opera$/i, '')
    .replace(/\s*-\s*Brave$/i, '')
    .replace(/\s*-\s*Safari$/i, '')
    .trim();

  return cleaned || '';
}

const startBtn = document.getElementById('start-btn');
const tabAudioBtn = document.getElementById('tab-audio-btn');
const switchSourceBtn = document.getElementById('switchSourceBtn');
const statusDot = document.getElementById('status-dot');
const statusText = document.getElementById('status-text');
const paletteSection = document.getElementById('palette-section');
const captureBtn = document.getElementById('capture-btn');
const exportBtn = document.getElementById('export-btn');
const frozenBadge = document.getElementById('frozen-badge');
const volumeFill = document.getElementById('volume-fill');
const gradientBg = document.getElementById('gradient-bg');
const dnaSection = document.getElementById('dna-section');

let _loop = null;
let _idleLoop = null;
export function setLoopFns(loop, idleLoop) { _loop = loop; _idleLoop = idleLoop; }

export function startAnalysis(stream, mode) {
  state.activeStream = stream;
  state.sourceMode = mode;
  state.audioContext = new (window.AudioContext || window.webkitAudioContext)();
  state.analyser = state.audioContext.createAnalyser();
  state.analyser.fftSize = 2048;
  state.analyser.smoothingTimeConstant = 0.8;
  state.microphone = state.audioContext.createMediaStreamSource(stream);
  state.microphone.connect(state.analyser);
  state.isListening = true;
  initParticles();
  state.isFrozen = false;
  clearDNA();
  dnaSection.style.display = 'block';

  if (mode === 'mic') {
    startBtn.classList.add('listening');
    startBtn.querySelector('.btn-icon').textContent = '⏹';
    startBtn.querySelector('div:last-child').textContent = t('stop');
    tabAudioBtn.style.display = 'none';
  } else {
    tabAudioBtn.classList.add('listening');
    tabAudioBtn.textContent = t('tabAudioStop');
    startBtn.style.display = 'none';
  }

  statusDot.classList.add('active');
  statusText.textContent = mode === 'mic' ? t('statusMic') : t('statusTab');
  paletteSection.classList.add('visible');
  captureBtn.style.display = 'inline-flex';
  frozenBadge.style.display = 'none';
  switchSourceBtn.textContent = mode === 'mic' ? t('switchToTab') : t('switchToMic');
  switchSourceBtn.style.display = 'inline-flex';

  if (state.animFrameId) cancelAnimationFrame(state.animFrameId);
  state.animFrameId = requestAnimationFrame(_loop);
}

export function stopListening() {
  state.isListening = false;
  state.isFrozen = false;
  state.currentStreamTitle = '';
  if (state.animFrameId) cancelAnimationFrame(state.animFrameId);
  if (state.microphone) { state.microphone.disconnect(); state.microphone = null; }
  if (state.activeStream) { state.activeStream.getTracks().forEach(t => t.stop()); state.activeStream = null; }
  if (state.audioContext) { state.audioContext.close(); state.audioContext = null; }

  startBtn.classList.remove('listening');
  startBtn.querySelector('.btn-icon').textContent = '🎧';
  startBtn.querySelector('div:last-child').textContent = t('listen');
  startBtn.style.display = '';
  tabAudioBtn.classList.remove('listening');
  tabAudioBtn.textContent = t('tabAudio');
  tabAudioBtn.style.display = '';
  statusDot.classList.remove('active');
  statusText.textContent = t('ready');
  state.sourceMode = null;
  captureBtn.style.display = 'none';
  exportBtn.style.display = 'none';
  frozenBadge.style.display = 'none';
  switchSourceBtn.style.display = 'none';

  clearParticleCanvas();
  gradientBg.style.opacity = 0;
  volumeFill.style.width = '0%';
  state.currentVolume = 0;
  startBtn.style.boxShadow = '';
  tabAudioBtn.style.boxShadow = '';

  requestAnimationFrame(_idleLoop);
}

export async function toggleListening() {
  if (state.isListening) { stopListening(); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    startAnalysis(stream, 'mic');
    import('./ui.js').then(({ showToast }) => showToast(t('toastMicOn')));
  } catch (err) {
    console.error('Mikrofon erişim hatası:', err);
    import('./ui.js').then(({ showToast }) => showToast(t('toastMicDenied')));
  }
}

export async function toggleTabAudio() {
  if (state.isListening) { stopListening(); return; }
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
    if (stream.getVideoTracks().length > 0) {
      const rawLabel = stream.getVideoTracks()[0].label;
      state.currentStreamTitle = sanitizeStreamLabel(rawLabel);
    } else {
      state.currentStreamTitle = '';
    }
    stream.getVideoTracks().forEach(t => t.stop());
    if (stream.getAudioTracks().length === 0) {
      stream.getTracks().forEach(t => t.stop());
      import('./ui.js').then(({ showToast }) => showToast(t('toastNoAudioShare')));
      return;
    }
    stream.getAudioTracks()[0].addEventListener('ended', () => {
      if (state.isListening) stopListening();
    });
    startAnalysis(stream, 'tab');
    import('./ui.js').then(({ showToast }) => showToast(t('toastTabOn')));
  } catch (err) {
    if (err.name === 'NotAllowedError') {
      import('./ui.js').then(({ showToast }) => showToast(t('toastShareCancel')));
    } else {
      console.error('Tab audio error:', err);
      import('./ui.js').then(({ showToast }) => showToast(t('toastTabFail')));
    }
  }
}

export async function switchSource() {
  const currentMode = state.sourceMode;
  if (state.animFrameId) cancelAnimationFrame(state.animFrameId);
  if (state.microphone) { state.microphone.disconnect(); state.microphone = null; }
  if (state.activeStream) { state.activeStream.getTracks().forEach(t => t.stop()); state.activeStream = null; }
  if (state.audioContext) { state.audioContext.close(); state.audioContext = null; }
  state.isListening = false;
  startBtn.classList.remove('listening');
  startBtn.querySelector('.btn-icon').textContent = '🎧';
  startBtn.querySelector('div:last-child').textContent = t('listen');
  startBtn.style.display = '';
  tabAudioBtn.classList.remove('listening');
  tabAudioBtn.textContent = t('tabAudio');
  tabAudioBtn.style.display = '';
  switchSourceBtn.style.display = 'none';
  state.currentStreamTitle = '';

  const { showToast } = await import('./ui.js');

  if (currentMode === 'mic') {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      if (stream.getVideoTracks().length > 0) {
        const rawLabel = stream.getVideoTracks()[0].label;
        state.currentStreamTitle = sanitizeStreamLabel(rawLabel);
      }
      stream.getVideoTracks().forEach(t => t.stop());
      if (stream.getAudioTracks().length === 0) {
        stream.getTracks().forEach(t => t.stop());
        showToast(t('toastNoAudio'));
        stopListening();
        return;
      }
      stream.getAudioTracks()[0].addEventListener('ended', () => { if (state.isListening) stopListening(); });
      startAnalysis(stream, 'tab');
      showToast(t('toastSwitchTab'));
    } catch (err) {
      showToast(t('toastShareCancel'));
      stopListening();
    }
  } else {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      startAnalysis(stream, 'mic');
      showToast(t('toastSwitchMic'));
    } catch (err) {
      showToast(t('toastMicDenied'));
      stopListening();
    }
  }
}
