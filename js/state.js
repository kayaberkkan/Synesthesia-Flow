export const state = {
  audioContext: null,
  analyser: null,
  microphone: null,
  activeStream: null,
  isListening: false,
  isFrozen: false,
  animFrameId: null,
  sourceMode: null,
  currentStreamTitle: '',
  currentPalette: ['#000000', '#000000', '#000000', '#000000', '#000000'],
  currentVolume: 0,
  colorFormat: 'hex',
};

