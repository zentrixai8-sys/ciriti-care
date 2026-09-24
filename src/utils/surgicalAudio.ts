// Surgical Instrument & Doctor Field Tactile Audio Feedback (Synthesized via Web Audio API)
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!audioCtx) {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtxClass) {
        audioCtx = new AudioCtxClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

/**
 * High-precision metallic surgical ratchet click (like a German box-lock needle holder or hemostat)
 */
export function playSurgicalRatchetClick() {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    // Metallic impact primary oscillator
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(2800, now);
    osc.frequency.exponentialRampToValueAtTime(800, now + 0.04);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    // Highpass filter for crisp stainless steel timbre
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1200, now);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.06);

    // Secondary micro-resonance (stainless steel ringing)
    const ringOsc = ctx.createOscillator();
    const ringGain = ctx.createGain();

    ringOsc.type = 'sine';
    ringOsc.frequency.setValueAtTime(4200, now);
    ringGain.gain.setValueAtTime(0.03, now);
    ringGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);

    ringOsc.connect(ringGain);
    ringGain.connect(ctx.destination);

    ringOsc.start(now);
    ringOsc.stop(now + 0.09);
  } catch {
    // Ignore audio autoplay restrictions gracefully
  }
}

/**
 * Operative Luminaire Light Switch Sound (Sterile OT Luminaire relay toggle)
 */
export function playLuminaireSwitch() {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(2400, now + 0.06);

    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.09);
  } catch {
    // Ignore
  }
}

/**
 * Medical Stethoscope Cardiac Sound (Doctor Lub-Dub Heartbeat)
 */
export function playCardiacLubDub() {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    // S1 "Lub" - Mitral/Tricuspid closure
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(82, now);
    osc1.frequency.exponentialRampToValueAtTime(44, now + 0.12);

    gain1.gain.setValueAtTime(0.12, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.15);

    // S2 "Dub" - Aortic/Pulmonic closure (delayed 160ms)
    const t2 = now + 0.16;
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(96, t2);
    osc2.frequency.exponentialRampToValueAtTime(52, t2 + 0.09);

    gain2.gain.setValueAtTime(0.10, t2);
    gain2.gain.exponentialRampToValueAtTime(0.001, t2 + 0.11);

    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(t2);
    osc2.stop(t2 + 0.12);
  } catch {
    // Ignore
  }
}

/**
 * Doctor OT Patient Monitor Vitals Beep (880Hz Medical Monitor Tone)
 */
export function playDoctorMonitorBeep() {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);

    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.07);
  } catch {
    // Ignore
  }
}
