import { state } from './state.js';

const bgCanvas = document.getElementById('bg-canvas');
const bgCtx = bgCanvas.getContext('2d');
const PARTICLE_COUNT = 100;
export let particles = [];

function hexToRgbLocal(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return { r, g, b };
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;

  if (max === min) {
    h = s = 0;
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return { h: h * 360, s: s * 100, l: l * 100 };
}

function hslToRgb(h, s, l) {
  h /= 360; s /= 100; l /= 100;
  let r, g, b;
  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1/3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1/3);
  }
  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255)
  };
}

function getBgColor() {
  return document.body.classList.contains('theme-light') ? '#f0f0f7' : '#000000';
}

class Particle {
  constructor(w, h) { this.reset(w, h, true); }

  reset(w, h, randomY = false) {
    this.x = Math.random() * w;
    this.y = randomY ? Math.random() * h : h + Math.random() * 60;
    this.baseSpeedX = (Math.random() - 0.5) * 0.35;
    this.baseSpeedY = -(0.15 + Math.random() * 0.45);
    this.size = 1.5 + Math.random() * 4;
    this.baseAlpha = 0.6 + Math.random() * 0.4;
    this.colorIndex = Math.floor(Math.random() * 5);
    this.wobblePhase = Math.random() * Math.PI * 2;
    this.wobbleSpeed = 0.005 + Math.random() * 0.012;
  }

  update(w, h, vol) {
    const speedMult = 0.4 + vol * 2.0;
    this.wobblePhase += this.wobbleSpeed;
    this.x += this.baseSpeedX * speedMult + Math.sin(this.wobblePhase) * 0.4;
    this.y += this.baseSpeedY * speedMult;
    if (this.y < -20 || this.x < -20 || this.x > w + 20) {
      this.reset(w, h, false);
    }
  }

  draw(ctx, palette, vol) {
    const hex = palette[this.colorIndex] || '#ffffff';
    const { r, g, b } = hexToRgbLocal(hex);
    const isLight = document.body.classList.contains('theme-light');
    
    let drawR = r;
    let drawG = g;
    let drawB = b;

    if (isLight) {
      const hsl = rgbToHsl(r, g, b);
      const enhancedS = Math.max(hsl.s, 85);
      const enhancedL = Math.max(45, Math.min(hsl.l, 60));
      const rgb = hslToRgb(hsl.h, enhancedS, enhancedL);
      drawR = rgb.r;
      drawG = rgb.g;
      drawB = rgb.b;
    }

    const alphaBoost = isLight ? 0.9 : 1.0;
    const alpha = Math.min(1, this.baseAlpha * (0.6 + vol * 0.8) * alphaBoost);
    const size = this.size * (0.9 + vol * 0.5);

    if (!isLight && alpha > 0.1) {
      const glowR = size * 4.0;
      const grad = ctx.createRadialGradient(this.x, this.y, size * 0.2, this.x, this.y, glowR);
      grad.addColorStop(0, `rgba(${r},${g},${b},${Math.min(0.8, alpha)})`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(this.x - glowR, this.y - glowR, glowR * 2, glowR * 2);
    }

    ctx.beginPath();
    ctx.arc(this.x, this.y, size, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${drawR},${drawG},${drawB},${Math.min(1, alpha)})`;
    ctx.fill();
  }
}

export function initParticles() {
  const dpr = window.devicePixelRatio || 1;
  bgCanvas.width = window.innerWidth * dpr;
  bgCanvas.height = window.innerHeight * dpr;
  bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const w = window.innerWidth;
  const h = window.innerHeight;
  particles = [];
  if (state.isListening) {
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.push(new Particle(w, h));
    }
  }
}

export function drawParticles() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  bgCtx.clearRect(0, 0, w, h);
  bgCtx.fillStyle = getBgColor();
  bgCtx.fillRect(0, 0, w, h);
  
  const vol = state.currentVolume;
  if (!state.isListening || vol < 0.01) {
    return;
  }
  
  for (const p of particles) {
    p.update(w, h, vol);
    p.draw(bgCtx, state.currentPalette, vol);
  }
}

export function clearParticleCanvas() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  bgCtx.clearRect(0, 0, w, h);
  bgCtx.fillStyle = getBgColor();
  bgCtx.fillRect(0, 0, w, h);
}

initParticles();
window.addEventListener('resize', initParticles);
