/* Synthesized plucked guitar audio via Web Audio API */
(function (global) {
  "use strict";

  let ctx = null;
  let activeTimers = [];

  function ensureContext() {
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") {
      ctx.resume();
    }
    return ctx;
  }

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function pluckMidi(midi, durationSec, gainPeak) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    const freq = midiToFreq(midi);
    const dur = durationSec || 1.1;
    const peak = gainPeak || 0.16;

    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const gain = audioCtx.createGain();

    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = "sawtooth";
    osc2.frequency.setValueAtTime(freq * 1.001, now);

    const osc2Gain = audioCtx.createGain();
    osc2Gain.gain.setValueAtTime(0.28, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(Math.min(4600, freq * 6), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 1.4), now + dur * 0.8);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.05);
    osc2.stop(now + dur + 0.05);
  }

  function stopSequence() {
    activeTimers.forEach(function (id) { clearTimeout(id); });
    activeTimers = [];
  }

  function playArpeggio(midiList, stepMs, onStep) {
    stopSequence();
    midiList.forEach(function (midi, idx) {
      const id = setTimeout(function () {
        pluckMidi(midi, 1.05, 0.15);
        if (typeof onStep === "function") onStep(idx, midi);
      }, idx * (stepMs || 190));
      activeTimers.push(id);
    });
  }

  function playInversions(voicings, onVoicing) {
    stopSequence();
    const slice = voicings.slice(0, 4);
    slice.forEach(function (v, idx) {
      const id = setTimeout(function () {
        v.midiList.forEach(function (midi, nIdx) {
          const nid = setTimeout(function () {
            pluckMidi(midi, 0.9, 0.13);
          }, nIdx * 75);
          activeTimers.push(nid);
        });
        if (typeof onVoicing === "function") onVoicing(v, idx);
      }, idx * 720);
      activeTimers.push(id);
    });
  }

  global.AudioEngine = {
    pluckMidi: pluckMidi,
    playArpeggio: playArpeggio,
    playInversions: playInversions,
    stopSequence: stopSequence
  };
})(window);