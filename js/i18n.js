const translations = {
  tr: {
    ready: 'Hazır',
    listen: 'Dinle',
    stop: 'Durdur',
    livePalette: 'Canlı Palet',
    frozen: '⏸ Donduruldu',
    capture: '⬡ Yakala',
    resume: '▶ Devam Et',
    exportImage: '⤓ Görsel İndir',
    historyTitle: 'Geçmiş Paletler',
    freqBass: 'Bas (0-300Hz)',
    freqMid: 'Orta (300-2kHz)',
    freqTreble: 'Tiz (2kHz+)',
    tabAudio: '🖥 Sekme / Sistem Sesi',
    tabAudioStop: '⏹ Durdur',
    switchToTab: '🖥️ Sekme Sesine Geç',
    switchToMic: '🎤 Mikrofona Geç',
    statusMic: 'Mikrofon dinleniyor...',
    statusTab: 'Sekme sesi dinleniyor...',
    toastMicOn: '🎤 Mikrofon etkin — ses yapın!',
    toastMicDenied: '⚠ Mikrofon izni gerekli',
    toastNoAudioShare: '⚠ Ses paylaşımı seçilmedi — "Sekme sesini paylaş" kutusunu işaretleyin',
    toastTabOn: '🖥 Sekme sesi yakalandı!',
    toastShareCancel: '⚠ Ekran paylaşımı iptal edildi',
    toastTabFail: '⚠ Sekme sesi yakalanamadı',
    toastNoAudio: '⚠ Ses paylaşımı seçilmedi',
    toastSwitchTab: '🖥 Sekme sesine geçildi!',
    toastSwitchMic: '🎤 Mikrofona geçildi!',
    toastResume: '▶ Canlı moda geçildi',
    toastCapture: '🎨 Palet yakalandı',
    toastCopied: '📋 {format} kodları kopyalandı!',
    toastCopyFail: 'Kopyalama başarısız',
    toastColorCopied: '📋 {hex} kopyalandı',
    toastExporting: '📸 Görsel oluşturuluyor...',
    toastExportFail: '⚠ Görsel oluşturulamadı',
    toastExportDone: '✅ Görsel indirildi!',
    toastExportErr: '⚠ Görsel oluşturulurken hata oluştu',
    copyHint: 'Kopyala',
    dlBtnTitle: 'Görsel İndir',
    songDna: '🧬 Şarkı DNA\'sı',
    exportDna: '⤓ DNA İndir',
    clearDna: '✕ Temizle',
    promptTitle: 'Lütfen parça veya kaynak adını girin (İsteğe bağlı):',
    shareLink: '🔗 Linki Kopyala',
    toastLinkCopied: '🔗 Paylaşım linki kopyalandı!',
    sharedPaletteLoaded: '🎨 Paylaşılan palet yüklendi',
  },
  en: {
    ready: 'Ready',
    listen: 'Listen',
    stop: 'Stop',
    livePalette: 'Live Palette',
    frozen: '⏸ Frozen',
    capture: '⬡ Capture',
    resume: '▶ Resume',
    exportImage: '⤓ Export Image',
    historyTitle: 'Past Palettes',
    freqBass: 'Bass (0-300Hz)',
    freqMid: 'Mid (300-2kHz)',
    freqTreble: 'Treble (2kHz+)',
    tabAudio: '🖥 Tab / System Audio',
    tabAudioStop: '⏹ Stop',
    switchToTab: '🖥️ Switch to Tab Audio',
    switchToMic: '🎤 Switch to Mic',
    statusMic: 'Listening to microphone...',
    statusTab: 'Listening to tab audio...',
    toastMicOn: '🎤 Microphone active — make some noise!',
    toastMicDenied: '⚠ Microphone permission required',
    toastNoAudioShare: '⚠ No audio shared — check "Share tab audio"',
    toastTabOn: '🖥 Tab audio captured!',
    toastShareCancel: '⚠ Screen share cancelled',
    toastTabFail: '⚠ Could not capture tab audio',
    toastNoAudio: '⚠ No audio shared',
    toastSwitchTab: '🖥 Switched to tab audio!',
    toastSwitchMic: '🎤 Switched to microphone!',
    toastResume: '▶ Resumed live mode',
    toastCapture: '🎨 Palette captured',
    toastCopied: '📋 {format} codes copied!',
    toastCopyFail: 'Copy failed',
    toastColorCopied: '📋 {hex} copied',
    toastExporting: '📸 Creating image...',
    toastExportFail: '⚠ Could not create image',
    toastExportDone: '✅ Image downloaded!',
    toastExportErr: '⚠ Error creating image',
    copyHint: 'Copy',
    dlBtnTitle: 'Export Image',
    songDna: '🧬 Song DNA',
    exportDna: '⤓ Export DNA',
    clearDna: '✕ Clear',
    promptTitle: 'Please enter track or source title (Optional):',
    shareLink: '🔗 Copy Link',
    toastLinkCopied: '🔗 Share link copied!',
    sharedPaletteLoaded: '🎨 Shared palette loaded',
  }
};

export let currentLang = localStorage.getItem('stp-lang') || 'tr';

export function t(key) {
  return translations[currentLang][key] || key;
}

export function setLang(lang) {
  currentLang = lang;
  localStorage.setItem('stp-lang', lang);
}

export function applyLang(isListening, tabAudioBtn) {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  if (!isListening && tabAudioBtn) {
    tabAudioBtn.textContent = t('tabAudio');
  }
  document.getElementById('lang-toggle').textContent = currentLang === 'tr' ? 'EN' : 'TR';
}
