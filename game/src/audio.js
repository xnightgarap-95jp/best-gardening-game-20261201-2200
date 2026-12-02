// Sound, synthesized with WebAudio and nothing else: a soft thock for planting, a falling
// pour for watering, a bright two-note chime for a harvest, a short arpeggio when the day
// ends. No audio file is loaded; the context starts on the first input, so a page opened
// without a gesture stays silent.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext === undefined) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(frequency, startAt, duration, type, gain) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    try {
      const oscillator = ctx.createOscillator();
      const envelope = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      envelope.gain.setValueAtTime(0.0001, ctx.currentTime + startAt);
      envelope.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + startAt + 0.02);
      envelope.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startAt + duration);
      oscillator.connect(envelope).connect(ctx.destination);
      oscillator.start(ctx.currentTime + startAt);
      oscillator.stop(ctx.currentTime + startAt + duration + 0.05);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  function pour() {
    const ctx = ensure();
    if (ctx === null || muted) return;
    try {
      const length = Math.floor(ctx.sampleRate * 0.35);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length) * 0.25;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(500, ctx.currentTime + 0.35);
      const envelope = ctx.createGain();
      envelope.gain.value = 0.5;
      source.connect(filter).connect(envelope).connect(ctx.destination);
      source.start();
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx !== null && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    plant() {
      tone(180, 0, 0.12, 'sine', 0.25);
    },
    water() {
      pour();
    },
    harvest() {
      tone(660, 0, 0.12, 'triangle', 0.25);
      tone(880, 0.09, 0.16, 'triangle', 0.25);
    },
    day() {
      tone(523, 0, 0.12, 'triangle', 0.2);
      tone(659, 0.1, 0.12, 'triangle', 0.2);
      tone(784, 0.2, 0.2, 'triangle', 0.2);
    },
    buy() {
      tone(440, 0, 0.08, 'square', 0.12);
    },
  };
}
