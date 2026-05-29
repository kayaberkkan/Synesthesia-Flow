<div align="center">
  <img src=".logo.png" alt="Synesthesia Flow" width="140" />
  <h1>Synesthesia Flow</h1>
  <p><strong>Transform sound into stunning color palettes — in real-time.</strong></p>

  <p>
    <img src="https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white" alt="HTML5" />
    <img src="https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white" alt="CSS3" />
    <img src="https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=flat-square&logo=javascript&logoColor=black" alt="JavaScript" />
    <img src="https://img.shields.io/badge/Web_Audio_API-8B5CF6?style=flat-square&logo=audiomack&logoColor=white" alt="Web Audio API" />
    <img src="https://img.shields.io/badge/License-MIT-22C55E?style=flat-square" alt="License" />
  </p>

  <p>
    <a href="#-features">Features</a> •
    <a href="#-screenshots">Screenshots</a> •
    <a href="#-architecture">Architecture</a> •
    <a href="#-getting-started">Getting Started</a>
  </p>
</div>

<br/>

## 🔬 About

**Synesthesia Flow** is a browser-based audio visualizer and color palette generator. It captures audio input — from your microphone or system/tab audio — analyzes frequency bands via the **Web Audio API**, and maps them to dynamic HSL color palettes in real-time.

The result is a live, interactive experience where music becomes color: complete with particle effects, waveform visualizations, and exportable "Sound DNA" artwork.

<br/>

## ✨ Features

| Feature | Description |
|:--------|:------------|
| 🎙️ **Dual Audio Source** | Capture audio from your microphone or system/tab audio via `getDisplayMedia` |
| 🎨 **Dynamic HSL Palettes** | Real-time frequency-to-color mapping across Bass, Mid, and Treble ranges |
| ✦ **Particle System** | Volume-reactive particles with glow effects (dark mode) and pastel adjustments (light mode) |
| 🔄 **Format Toggle** | Switch between **HEX**, **RGB**, and **HSL** color code formats on the fly |
| 📥 **Export Palette** | Download your palette as a beautifully formatted image with all color formats |
| 🧬 **Sound DNA** | Record a scrolling visual fingerprint of any song's audio spectrum |
| 💾 **Local History** | Automatically persists captured palettes in `localStorage` |
| 🔗 **Shareable Links** | Generate encoded URLs to share your custom palettes with anyone |
| 🌍 **i18n Support** | Full English and Turkish translations with dynamic language switching |
| 🌗 **Theme Toggle** | Switch between dark and light modes with smooth transitions |

<br/>

## 📸 Screenshots

<div align="center">
<img width="1680" height="896" alt="Screenshot1" src="https://github.com/user-attachments/assets/3ddba2b5-c369-4e34-b569-60b14f76442d" />
  <br/><br/>
<img width="1680" height="831" alt="Screenshot2" src="https://github.com/user-attachments/assets/6152bf47-6b06-47b6-a1a1-14057ff787c7" />
    <br/><br/>
<img width="1680" height="891" alt="Screenshot3" src="https://github.com/user-attachments/assets/71b2e937-ebb6-403c-92bc-4a47748ae364" />
</div>

<br/>

## 🏗️ Architecture

The project follows a **modular ES6 architecture** with clear separation of concerns:

```
Synesthesia Flow/
├── index.html              # Entry point & semantic markup
├── style.css               # Design system (CSS custom properties, glassmorphism, grids)
└── js/
    ├── app.js              # Application bootstrap & orchestration
    ├── audio-engine.js     # Web Audio API integration & frequency analysis
    ├── palette-engine.js   # Frequency → HSL color mapping algorithm
    ├── particle-system.js  # Canvas-based particle effects
    ├── dna-canvas.js       # Sound DNA visualization renderer
    ├── ui.js               # DOM manipulation & user interaction handlers
    ├── i18n.js             # Internationalization engine (EN/TR)
    ├── state.js            # Centralized application state
    └── storage.js          # localStorage persistence layer
```

### Data Flow

```
Audio Input → Web Audio API → FFT Analysis → Frequency Bands
                                                    ↓
                                          ┌─────────┴─────────┐
                                          │                    │
                                    Palette Engine       DNA Canvas
                                          │                    │
                                    HSL Color Map      Spectrum Strip
                                          │                    │
                                    ┌─────┴─────┐            Export
                                    │           │
                              UI Render    Particle FX
```

<br/>

## 🛠️ Tech Stack

| Layer | Technology |
|:------|:-----------|
| **Structure** | HTML5 with semantic markup |
| **Styling** | Vanilla CSS3 — custom properties, glassmorphism, responsive grids |
| **Logic** | Modern ES6+ JavaScript with modular architecture |
| **Audio** | Web Audio API (`AnalyserNode`, FFT) |
| **Rendering** | Canvas 2D API (particles, waveform, DNA) |
| **Export** | [html2canvas](https://html2canvas.hertzen.com/) for image generation |
| **Fonts** | [Inter](https://fonts.google.com/specimen/Inter) & [Outfit](https://fonts.google.com/specimen/Outfit) via Google Fonts |

<br/>

## 🚀 Getting Started

> **Note:** This project uses ES6 Modules (`import`/`export`), so it must be served via HTTP — it cannot be opened directly with `file://`.

### Prerequisites

- A modern browser with Web Audio API support (Chrome, Edge, Firefox)
- A local HTTP server (Python 3, Node.js, or any alternative)

### Installation

```bash
# Clone the repository
git clone https://github.com/berkkan/synesthesia-flow.git
cd "Synesthesia Flow"

# Option 1: Python
python3 -m http.server 9000

# Option 2: Node.js
npx live-server --port=9000
```

Then open **[http://localhost:9000](http://localhost:9000)** in your browser.

<br/>

## 🎯 Usage

1. **Select an audio source** — click the microphone or system/tab audio button
2. **Visualize** — palette, waveform, and particles update in real-time
3. **Capture** — freeze the current palette and copy or export the colors
4. **Sound DNA** — let the DNA canvas build a visual fingerprint of the audio over time
5. **Share** — generate a shareable link or download the palette as an image