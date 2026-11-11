// Poziom dźwięku z mikrofonu wysyłany na pulpit (5× na sekundę).
import { S } from './state.js';
import { log } from './log.js';

export function startMeter() {
  try {
    if (!S.meter) {
      const AC = window.AudioContext || window.webkitAudioContext;
      const m = { ctx: new AC(), analyser: null, src: null };
      m.analyser = m.ctx.createAnalyser();
      m.analyser.fftSize = 512;
      m.buf = new Float32Array(m.analyser.fftSize);
      S.meter = m;
      setInterval(() => {
        if (!m.src || !S.signal?.open || !S.deskPresent) return;
        m.analyser.getFloatTimeDomainData(m.buf);
        let peak = 0;
        for (const v of m.buf) peak = Math.max(peak, Math.abs(v));
        S.signal.send({ type: 'level', v: Math.round(peak * 100) / 100 });
      }, 200);
    }
    const m = S.meter;
    if (m.src) m.src.disconnect();
    m.src = m.ctx.createMediaStreamSource(new MediaStream([S.audioTrack]));
    m.src.connect(m.analyser);
    m.ctx.resume().catch(() => {});
  } catch (e) {
    log('warn', `miernik dźwięku: ${e.message}`);
  }
}

// iOS usypia AudioContext, gdy strona schodzi w tło
export function resumeMeter() {
  S.meter?.ctx.resume().catch(() => {});
}
