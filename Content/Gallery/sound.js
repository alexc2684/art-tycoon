(function (root) {
  'use strict';

  var audio = null, master = null, track = null, noiseBuffer = null;
  var enabled = false, paused = false, talkMode = false;
  var AC = root.AudioContext || root.webkitAudioContext;

  function ensure() {
    if (audio || !AC) return audio;
    audio = new AC();
    master = audio.createGain();

    master.gain.value = 0;


    master.connect(audio.destination);
    var b = audio.createBuffer(1, audio.sampleRate * 0.25, audio.sampleRate);
    var d = b.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noiseBuffer = b;
    return audio;
  }

  function level(value, when, time) {
    if (!master) return;
    master.gain.cancelScheduledValues(when);
    master.gain.setTargetAtTime(value, when, time || 0.035);
  }

  function env(g, at, peak, length, attack, release) {
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + (attack || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, at + length - (release || 0.025));
    g.gain.setValueAtTime(0.0001, at + length);
  }

  function oscillator(freq, at, length, type, volume, destination, detune) {
    if (!audio) return;
    var o = audio.createOscillator(), g = audio.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, at);
    if (detune) o.detune.setValueAtTime(detune, at);
    env(g, at, volume || 0.04, length);
    o.connect(g).connect(destination || master);
    o.start(at); o.stop(at + length + 0.02);
  }

  function noise(at, length, volume, high, destination) {
    if (!audio || !noiseBuffer) return;
    var s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
    s.buffer = noiseBuffer; f.type = 'highpass'; f.frequency.value = high || 900;
    env(g, at, volume || 0.025, length, 0.001, Math.min(0.03, length / 2));
    s.connect(f).connect(g).connect(destination || master);
    s.start(at); s.stop(at + length + 0.01);
  }

  function shopChime(up) {
    var now = audio.currentTime, notes = up ? [880, 1318, 1760] : [1318, 988, 659];
    notes.forEach(function (n, i) { oscillator(n, now + i * 0.075, 0.8, 'sine', 0.045, master); });
  }

  function playSound(name) {
    var now = audio.currentTime;
    switch (name) {
      case 'open': shopChime(true); break;
      case 'close': shopChime(false); break;
      case 'mail': oscillator(740, now, 0.18, 'triangle', 0.045); oscillator(1110, now + 0.11, 0.35, 'sine', 0.035); break;
      case 'sale':
        [523, 659, 784].forEach(function (n, i) { oscillator(n, now + i * 0.07, 0.42, 'triangle', 0.035); });
        noise(now, 0.07, 0.025, 2400); break;
      case 'click': noise(now, 0.035, 0.032, 1800); break;
      case 'warning': oscillator(220, now, 0.2, 'square', 0.025); oscillator(180, now + 0.23, 0.23, 'square', 0.022); break;
      case 'fair':
        [392, 494, 587, 784].forEach(function (n, i) { oscillator(n, now + i * 0.09, 0.55, 'sine', 0.025); });
        break;
      case 'win':
        [523, 659, 784, 1047].forEach(function (n, i) { oscillator(n, now + i * 0.1, 0.72, 'triangle', 0.032); });
        break;
      case 'select': oscillator(660, now, 0.14, 'sine', 0.028); break;
      case 'step': oscillator(92, now, 0.12, 'triangle', 0.018); noise(now, 0.025, 0.012, 1200); break;
    }
  }

  function startAmbient() {
    if(!track) {
      track = new Audio(window.artSong || 'art/score.mp3');
      track.loop = true;
    }
    track.volume = talkMode ? 0.20 : 0.52;
    track.play().catch(function(){});
  }

  function stopAmbient() {
    if(track) track.pause();
  }

  root.ATSound = {
    dialogue: function (on) {
      talkMode = on;
      if(track) track.volume = on ? 0.20 : 0.52;
    },
    enable: function (flag) {
      enabled = !!flag;
      if (!enabled) { stopAmbient(); level(0, audio ? audio.currentTime : 0); return; }
      if (!ensure()) return;
      if (audio.resume) audio.resume();
      level(0.12, audio.currentTime);
      startAmbient();
    },
    play: function (name) {
      if (!enabled || paused || !ensure()) return;
      playSound(name);
    },
    pause: function (flag) {
      paused = !!flag;
      if (!audio) return;
      if (paused) { stopAmbient(); level(0, audio.currentTime); }
      else if (enabled) { level(0.12, audio.currentTime); startAmbient(); }
    }
  };
}(typeof window !== 'undefined' ? window : globalThis));
