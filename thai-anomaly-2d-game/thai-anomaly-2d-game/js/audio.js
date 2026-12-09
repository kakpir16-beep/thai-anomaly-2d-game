const SoundSystem = (() => {
  let enabled = true;
  let audioCtx = null;

  function ensureContext() {
    if (!enabled) return null;
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playTone(freq, duration = 0.08, type = "sine", gainVal = 0.08) {
    const ctx = ensureContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  function playFootstep() {
    playTone(115 + Math.random() * 25, 0.06, "triangle", 0.06);
  }

  function playTurn() {
    playTone(210, 0.04, "sine", 0.04);
  }

  function playPass() {
    playTone(390, 0.14, "sine", 0.08);
  }

  function playWin() {
    playTone(520, 0.25, "sine", 0.1);
  }

  function playFail() {
    playTone(95, 0.35, "sawtooth", 0.14);
  }

  function toggle() {
    enabled = !enabled;
    return enabled;
  }

  function isEnabled() {
    return enabled;
  }

  return {
    playTone,
    playFootstep,
    playTurn,
    playPass,
    playWin,
    playFail,
    toggle,
    isEnabled
  };
})();
