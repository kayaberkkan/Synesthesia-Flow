export function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return { r, g, b };
}

export function hexToHsl(hex) {
  let { r, g, b } = hexToRgb(hex);
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function formatColor(hex, format) {
  if (!hex || hex === '#000000' && format !== 'hex') {
    if (format === 'rgb') return 'rgb(0, 0, 0)';
    if (format === 'hsl') return 'hsl(0, 0%, 0%)';
  }
  if (format === 'rgb') {
    const { r, g, b } = hexToRgb(hex);
    return `rgb(${r}, ${g}, ${b})`;
  }
  if (format === 'hsl') {
    const { h, s, l } = hexToHsl(hex);
    return `hsl(${h}, ${s}%, ${l}%)`;
  }
  return hex.toUpperCase();
}


export function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = l - c / 2;
  let r, g, b;
  if      (h < 60)  { r = c; g = x; b = 0; }
  else if (h < 120) { r = x; g = c; b = 0; }
  else if (h < 180) { r = 0; g = c; b = x; }
  else if (h < 240) { r = 0; g = x; b = c; }
  else if (h < 300) { r = x; g = 0; b = c; }
  else              { r = c; g = 0; b = x; }
  const toHex = v => {
    const hex = Math.round((v + m) * 255).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function freqToHue(freq) {
  if (freq <= 300) {
    return (freq / 300) * 30;
  } else if (freq <= 2000) {
    return 60 + ((freq - 300) / 1700) * 80;
  } else {
    const t = Math.min((freq - 2000) / 6000, 1);
    return 220 + t * 90;
  }
}

export function analyzeAndMap(frequencyData, sampleRate, fftSize) {
  const binCount = frequencyData.length;
  const freqResolution = sampleRate / fftSize;

  let sum = 0;
  for (let i = 0; i < binCount; i++) sum += frequencyData[i];
  const avgVolume = sum / binCount;
  const normalizedVolume = avgVolume / 255;

  if (normalizedVolume < 0.01) {
    return {
      palette: ['#000000', '#000000', '#000000', '#000000', '#000000'],
      volume: 0,
      dominantFreq: 0
    };
  }

  const bands = [
    { start: 0,                                      end: Math.floor(300  / freqResolution) },
    { start: Math.floor(150  / freqResolution),      end: Math.floor(800  / freqResolution) },
    { start: Math.floor(500  / freqResolution),      end: Math.floor(2000 / freqResolution) },
    { start: Math.floor(1500 / freqResolution),      end: Math.floor(5000 / freqResolution) },
    { start: Math.floor(3000 / freqResolution),      end: Math.min(Math.floor(12000 / freqResolution), binCount - 1) },
  ];

  let dominantFreq = 0;
  let maxVal = 0;
  const palette = [];

  for (let b = 0; b < bands.length; b++) {
    const band = bands[b];
    let peakValue = 0;
    let peakBin = band.start;
    for (let i = Math.max(1, band.start); i <= Math.min(band.end, binCount - 1); i++) {
      if (frequencyData[i] > peakValue) {
        peakValue = frequencyData[i];
        peakBin = i;
      }
    }
    const freq = peakBin * freqResolution;
    const intensity = peakValue / 255;
    if (peakValue > maxVal) { maxVal = peakValue; dominantFreq = freq; }
    const hue = freqToHue(freq);
    const saturation = 50 + intensity * 45;
    const lightness = Math.max(5, 15 + intensity * 40 * normalizedVolume);
    palette.push(hslToHex(hue, saturation, lightness));
  }

  return { palette, volume: normalizedVolume, dominantFreq };
}
