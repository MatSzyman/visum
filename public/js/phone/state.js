// Wspólny stan strony telefonu. Moduły czytają i zmieniają go przez S, want i advanced.

// Ustawienia, które da się zmieniać w trakcie nagrywania (applyConstraints).
export const LIVE_KEYS = [
  'zoom', 'torch', 'focusMode', 'focusDistance', 'pointsOfInterest',
  'exposureMode', 'exposureCompensation', 'exposureTime', 'iso',
  'whiteBalanceMode', 'colorTemperature', 'brightness', 'contrast', 'saturation', 'sharpness',
];
export const CAP_KEYS = ['width', 'height', 'frameRate', 'facingMode', 'resizeMode', ...LIVE_KEYS];

// Czego chce pulpit (kamera, format, jakość, mikrofon).
export const want = {
  deviceId: null,
  facing: 'environment', // domyślnie tylna kamera: lepsza jakość, a kadr i tak widać na komputerze
  width: 1920,
  height: 1080,
  fps: 30,
  bitrate: 12_000_000,
  audioDeviceId: null, // null = mikrofon domyślny (systemowy)
};

// Ostatnio ustawione wartości z LIVE_KEYS (przenoszone na nową kamerę po przełączeniu).
export const advanced = {};

export const S = {
  videoTrack: null,
  audioTrack: null,
  devices: [], // kamery: { deviceId, label }
  mics: [], // mikrofony: { deviceId, label }
  pc: null, // RTCPeerConnection podglądu
  pendingIce: [],
  recorder: null, // MediaRecorder
  rec: null, // { id, seq, writes, startedAt, meta, failed }
  starting: false, // startRecording w toku (przed utworzeniem MediaRecordera)
  stopAfterStart: false, // „stop” przyszło w trakcie startu
  takes: [], // ukończone ujęcia z IndexedDB
  files: new Map(), // id → File gotowy do udostępnienia
  storageInfo: null,
  uploadPct: null,
  wakeLock: null,
  deskPresent: false,
  signal: null,
  meter: null,
};
