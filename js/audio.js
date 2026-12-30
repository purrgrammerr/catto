(function (global) {
  'use strict';

  global.Catto = global.Catto || {};

  var STORAGE_KEY = 'catto_audio_muted';
  var MASTER_VOLUME = 0.24;
  var MUSIC_VOLUME = 0.26;
  var SFX_VOLUME = 0.85;

  var ctx = null;
  var masterGain = null;
  var sfxGain = null;
  var musicGain = null;
  var muted = false;

  // Music scheduler state
  var musicWanted = false;
  var musicLevel = 1;
  var musicTimer = null;
  var musicStep = 0;
  var nextNoteTime = 0;
  var SCHEDULER_INTERVAL_MS = 45;
  var LOOKAHEAD_SEC = 0.12;

  // Cute C-major pentatonic 8-bit melody (MIDI note numbers, 0 = rest)
  // 32 eighth-note steps (4 bars) — light, cheerful, non-annoying loop
  var MELODY_NOTES = [
    72, 0, 76, 79, 81, 0, 79, 76,
    74, 0, 76, 72, 69, 0, 72, 0,
    72, 74, 76, 79, 84, 0, 81, 79,
    76, 0, 74, 76, 72, 0, 0, 0
  ];

  // Gentle bouncy bassline (MIDI note numbers, 0 = rest)
  var BASS_NOTES = [
    48, 0, 55, 0, 57, 0, 55, 0,
    50, 0, 55, 0, 48, 0, 52, 0,
    48, 0, 55, 0, 57, 0, 52, 0,
    53, 0, 55, 0, 48, 0, 55, 0
  ];

  function loadMutePreference() {
    try {
      if (global.localStorage) {
        return global.localStorage.getItem(STORAGE_KEY) === '1';
      }
    } catch (e) {
      // Ignore storage errors (e.g., private mode or restricted file://)
    }
    return false;
  }

  function saveMutePreference(value) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, value ? '1' : '0');
      }
    } catch (e) {
      // Ignore storage errors
    }
  }

  muted = loadMutePreference();

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function getAudioContextClass() {
    return global.AudioContext || global.webkitAudioContext || null;
  }

  function ensureContext() {
    if (ctx) {
      return ctx;
    }
    var AudioCtx = getAudioContextClass();
    if (!AudioCtx) {
      return null;
    }
    try {
      ctx = new AudioCtx();

      // Gentle low-pass filter to keep 8-bit square/sawtooth waves warm and non-harsh
      var warmthFilter = ctx.createBiquadFilter();
      warmthFilter.type = 'lowpass';
      warmthFilter.frequency.value = 4600;
      warmthFilter.Q.value = 0.6;

      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : MASTER_VOLUME;

      sfxGain = ctx.createGain();
      sfxGain.gain.value = SFX_VOLUME;

      musicGain = ctx.createGain();
      musicGain.gain.value = MUSIC_VOLUME;

      sfxGain.connect(warmthFilter);
      musicGain.connect(warmthFilter);
      warmthFilter.connect(masterGain);
      masterGain.connect(ctx.destination);

      return ctx;
    } catch (e) {
      ctx = null;
      masterGain = null;
      sfxGain = null;
      musicGain = null;
      return null;
    }
  }

  function tryResumeContext() {
    if (!ctx) {
      return;
    }
    try {
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        var p = ctx.resume();
        if (p && typeof p.catch === 'function') {
          p.catch(function () {});
        }
      }
    } catch (e) {
      // Ignore resume errors
    }
  }

  function canPlaySound() {
    if (muted) {
      return false;
    }
    var c = ensureContext();
    if (!c) {
      return false;
    }
    if (c.state === 'suspended') {
      tryResumeContext();
    }
    return c.state !== 'closed';
  }

  function playTone(opts) {
    if (!ctx || !sfxGain || muted) {
      return;
    }
    try {
      var now = ctx.currentTime;
      var startTime = now + (opts.delay || 0);
      var duration = Math.max(0.02, opts.duration || 0.1);
      var volume = opts.volume !== undefined ? opts.volume : 0.25;
      var targetBus = opts.bus === 'music' && musicGain ? musicGain : sfxGain;

      var osc = ctx.createOscillator();
      var gain = ctx.createGain();

      osc.type = opts.type || 'square';
      var startFreq = Math.max(20, opts.freq || 440);
      osc.frequency.setValueAtTime(startFreq, startTime);

      if (opts.endFreq && opts.endFreq !== startFreq) {
        var endFreq = Math.max(20, opts.endFreq);
        if (opts.slide === 'linear') {
          osc.frequency.linearRampToValueAtTime(endFreq, startTime + duration);
        } else {
          osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration);
        }
      }

      var attack = Math.min(opts.attack !== undefined ? opts.attack : 0.008, duration * 0.4);
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(Math.max(0.0002, volume), startTime + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      gain.connect(targetBus);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    } catch (e) {
      // Never throw audio scheduling errors
    }
  }

  function playNoiseBurst(duration, volume, delay, filterFreq) {
    if (!ctx || !sfxGain || muted) {
      return;
    }
    try {
      var now = ctx.currentTime;
      var startTime = now + (delay || 0);
      var sampleRate = ctx.sampleRate || 44100;
      var frameCount = Math.max(1, Math.floor(sampleRate * duration));
      var buffer = ctx.createBuffer(1, frameCount, sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < frameCount; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      var source = ctx.createBufferSource();
      source.buffer = buffer;

      var filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq || 900, startTime);

      var gain = ctx.createGain();
      gain.gain.setValueAtTime(Math.max(0.0002, volume || 0.12), startTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(sfxGain);

      source.start(startTime);
      source.stop(startTime + duration + 0.02);
    } catch (e) {
      // Ignore noise errors
    }
  }

  // --- Music Scheduler ---

  function getStepDurationSec() {
    // Tempo increases gently with level: ~132 BPM at L1 up to ~188 BPM cap
    var bpm = Math.min(188, 132 + Math.max(0, musicLevel - 1) * 9);
    // Eighth note duration
    return (60 / bpm) / 2;
  }

  function scheduleMusicStep(stepIndex, time) {
    if (!ctx || !musicGain || muted || ctx.state !== 'running') {
      return;
    }
    var stepDur = getStepDurationSec();
    var melodyMidi = MELODY_NOTES[stepIndex % MELODY_NOTES.length];
    var bassMidi = BASS_NOTES[stepIndex % BASS_NOTES.length];
    var delay = Math.max(0, time - ctx.currentTime);

    if (melodyMidi > 0) {
      playTone({
        bus: 'music',
        type: 'square',
        freq: midiToFreq(melodyMidi),
        duration: stepDur * 0.78,
        volume: 0.11,
        attack: 0.01,
        delay: delay
      });
    }

    if (bassMidi > 0) {
      playTone({
        bus: 'music',
        type: 'triangle',
        freq: midiToFreq(bassMidi),
        duration: stepDur * 0.9,
        volume: 0.18,
        attack: 0.01,
        delay: delay
      });
    }
  }

  function runMusicScheduler() {
    if (!musicWanted || muted) {
      stopMusicTimer();
      return;
    }
    if (!ctx || ctx.state !== 'running') {
      return;
    }
    try {
      var now = ctx.currentTime;
      // Prevent catch-up burst if tab was inactive or context just resumed
      if (nextNoteTime < now - 0.2 || nextNoteTime === 0) {
        nextNoteTime = now + 0.04;
      }
      while (nextNoteTime < now + LOOKAHEAD_SEC) {
        scheduleMusicStep(musicStep, nextNoteTime);
        nextNoteTime += getStepDurationSec();
        musicStep = (musicStep + 1) % MELODY_NOTES.length;
      }
    } catch (e) {
      // Never throw
    }
  }

  function startMusicTimer() {
    if (musicTimer !== null) {
      return;
    }
    if (muted || !musicWanted) {
      return;
    }
    var c = ensureContext();
    if (!c) {
      return;
    }
    if (c.state === 'suspended') {
      tryResumeContext();
    }
    nextNoteTime = c.currentTime + 0.05;
    musicTimer = global.setInterval(runMusicScheduler, SCHEDULER_INTERVAL_MS);
  }

  function stopMusicTimer() {
    if (musicTimer !== null) {
      global.clearInterval(musicTimer);
      musicTimer = null;
    }
    nextNoteTime = 0;
  }

  // --- Public API ---

  var AudioAPI = {
    unlock: function () {
      try {
        var c = ensureContext();
        if (!c) {
          return false;
        }
        tryResumeContext();
        if (masterGain) {
          masterGain.gain.setValueAtTime(muted ? 0 : MASTER_VOLUME, c.currentTime);
        }
        if (musicWanted && !muted && musicTimer === null) {
          startMusicTimer();
        }
        return true;
      } catch (e) {
        return false;
      }
    },

    isMuted: function () {
      return muted;
    },

    toggleMute: function () {
      muted = !muted;
      saveMutePreference(muted);
      try {
        if (ctx && masterGain) {
          masterGain.gain.setValueAtTime(muted ? 0 : MASTER_VOLUME, ctx.currentTime);
        }
        if (muted) {
          stopMusicTimer();
        } else {
          AudioAPI.unlock();
          if (musicWanted) {
            startMusicTimer();
          }
        }
      } catch (e) {
        // Never throw
      }
      return muted;
    },

    // Cheerful upward chirp
    playJump: function () {
      if (!canPlaySound()) {
        return;
      }
      playTone({
        type: 'square',
        freq: 290,
        endFreq: 620,
        duration: 0.11,
        volume: 0.18,
        attack: 0.005
      });
      playTone({
        type: 'triangle',
        freq: 440,
        endFreq: 760,
        duration: 0.09,
        volume: 0.14,
        attack: 0.005,
        delay: 0.015
      });
    },

    // Higher sparkly double-chirp
    playDoubleJump: function () {
      if (!canPlaySound()) {
        return;
      }
      playTone({
        type: 'square',
        freq: 480,
        endFreq: 780,
        duration: 0.08,
        volume: 0.16,
        attack: 0.004
      });
      playTone({
        type: 'triangle',
        freq: 740,
        endFreq: 1220,
        duration: 0.11,
        volume: 0.2,
        attack: 0.004,
        delay: 0.055
      });
      playTone({
        type: 'sine',
        freq: 1320,
        endFreq: 1560,
        duration: 0.07,
        volume: 0.12,
        attack: 0.004,
        delay: 0.085
      });
    },

    // Fun spring bounce sound (launching up to sky clouds)
    playBounce: function () {
      if (!canPlaySound()) {
        return;
      }
      playTone({
        type: 'triangle',
        freq: 220,
        endFreq: 980,
        duration: 0.22,
        volume: 0.24,
        attack: 0.005
      });
      playTone({
        type: 'square',
        freq: 360,
        endFreq: 1180,
        duration: 0.16,
        volume: 0.12,
        attack: 0.005,
        delay: 0.04
      });
    },

    // Cute power-up pickup chime (milk bowl / yarn ball)
    playPowerup: function () {
      if (!canPlaySound()) {
        return;
      }
      var notes = [587.33, 739.99, 880.0, 1174.66]; // D5, F#5, A5, D6
      for (var i = 0; i < notes.length; i++) {
        playTone({
          type: 'triangle',
          freq: notes[i],
          duration: 0.12,
          volume: 0.2,
          attack: 0.005,
          delay: i * 0.05
        });
      }
    },

    // Warm reunion melody when meeting the Tomcat after Level 5
    playReunion: function () {
      if (!canPlaySound()) {
        return;
      }
      var seq = [
        { f: 523.25, d: 0.00, dur: 0.12 },
        { f: 659.25, d: 0.12, dur: 0.12 },
        { f: 783.99, d: 0.24, dur: 0.12 },
        { f: 1046.5, d: 0.36, dur: 0.18 },
        { f: 987.77, d: 0.54, dur: 0.12 },
        { f: 1046.5, d: 0.66, dur: 0.42 }
      ];
      for (var i = 0; i < seq.length; i++) {
        playTone({ type: 'triangle', freq: seq[i].f, duration: seq[i].dur, volume: 0.22, attack: 0.008, delay: seq[i].d });
        playTone({ type: 'sine', freq: seq[i].f * 0.5, duration: seq[i].dur, volume: 0.14, attack: 0.008, delay: seq[i].d });
      }
    },

    // Magical butterfly chime
    playButterfly: function () {
      if (!canPlaySound()) {
        return;
      }
      playTone({ type: 'sine', freq: 1174.66, endFreq: 1760, duration: 0.18, volume: 0.2, attack: 0.005 });
      playTone({ type: 'triangle', freq: 1568, endFreq: 2093, duration: 0.22, volume: 0.16, attack: 0.005, delay: 0.06 });
    },

    // Shield absorb pop
    playShieldBreak: function () {
      if (!canPlaySound()) {
        return;
      }
      playTone({ type: 'triangle', freq: 520, endFreq: 220, duration: 0.16, volume: 0.22, attack: 0.004 });
    },

    // Cute squeaky coin/pickup arpeggio
    playMouse: function () {
      if (!canPlaySound()) {
        return;
      }
      playTone({
        type: 'square',
        freq: 880,
        endFreq: 988,
        duration: 0.065,
        volume: 0.15,
        attack: 0.004
      });
      playTone({
        type: 'triangle',
        freq: 1318.5,
        endFreq: 1568,
        duration: 0.11,
        volume: 0.2,
        attack: 0.004,
        delay: 0.055
      });
    },

    // Bright magical 3-note chime
    playGoldenMouse: function () {
      if (!canPlaySound()) {
        return;
      }
      var notes = [1046.5, 1318.5, 1568.0, 2093.0]; // C6, E6, G6, C7
      for (var i = 0; i < notes.length; i++) {
        var d = i * 0.055;
        var dur = i === notes.length - 1 ? 0.24 : 0.11;
        playTone({
          type: 'triangle',
          freq: notes[i],
          duration: dur,
          volume: 0.22,
          attack: 0.005,
          delay: d
        });
        playTone({
          type: 'square',
          freq: notes[i] * 0.5,
          duration: dur * 0.85,
          volume: 0.09,
          attack: 0.005,
          delay: d
        });
      }
    },

    // Celebratory 8-bit fanfare
    playLevelUp: function () {
      if (!canPlaySound()) {
        return;
      }
      var melody = [
        { f: 523.25, d: 0.00, dur: 0.09 }, // C5
        { f: 659.25, d: 0.09, dur: 0.09 }, // E5
        { f: 783.99, d: 0.18, dur: 0.09 }, // G5
        { f: 1046.5, d: 0.27, dur: 0.14 }, // C6
        { f: 783.99, d: 0.41, dur: 0.09 }, // G5
        { f: 1046.5, d: 0.50, dur: 0.34 }  // C6 (hold)
      ];
      for (var i = 0; i < melody.length; i++) {
        var n = melody[i];
        playTone({
          type: 'square',
          freq: n.f,
          duration: n.dur,
          volume: 0.16,
          attack: 0.006,
          delay: n.d
        });
        playTone({
          type: 'triangle',
          freq: n.f * 0.5,
          duration: n.dur,
          volume: 0.16,
          attack: 0.006,
          delay: n.d
        });
      }
      // Subtle sparkle harmony on the final note
      playTone({
        type: 'triangle',
        freq: 1318.5, // E6
        duration: 0.32,
        volume: 0.13,
        attack: 0.01,
        delay: 0.50
      });
    },

    // Retro low thud/buzz
    playHit: function () {
      if (!canPlaySound()) {
        return;
      }
      playTone({
        type: 'sawtooth',
        freq: 190,
        endFreq: 58,
        duration: 0.17,
        volume: 0.22,
        attack: 0.004
      });
      playTone({
        type: 'triangle',
        freq: 130,
        endFreq: 42,
        duration: 0.19,
        volume: 0.26,
        attack: 0.004
      });
      playNoiseBurst(0.11, 0.14, 0, 750);
    },

    // Classic descending 8-bit sad cadence
    playGameOver: function () {
      if (!canPlaySound()) {
        return;
      }
      var notes = [
        { f: 392.00, end: 382.00, d: 0.00, dur: 0.18 }, // G4
        { f: 369.99, end: 360.00, d: 0.19, dur: 0.18 }, // F#4
        { f: 349.23, end: 340.00, d: 0.38, dur: 0.18 }, // F4
        { f: 329.63, end: 246.94, d: 0.57, dur: 0.48 }  // E4 -> B3 bend
      ];
      for (var i = 0; i < notes.length; i++) {
        var n = notes[i];
        playTone({
          type: 'square',
          freq: n.f,
          endFreq: n.end,
          slide: 'linear',
          duration: n.dur,
          volume: 0.16,
          attack: 0.008,
          delay: n.d
        });
        playTone({
          type: 'triangle',
          freq: n.f * 0.5,
          endFreq: n.end * 0.5,
          slide: 'linear',
          duration: n.dur,
          volume: 0.18,
          attack: 0.008,
          delay: n.d
        });
      }
    },

    // Subtle UI blip
    playClick: function () {
      if (!canPlaySound()) {
        return;
      }
      playTone({
        type: 'triangle',
        freq: 660,
        endFreq: 880,
        duration: 0.045,
        volume: 0.16,
        attack: 0.004
      });
    },

    // Exciting energetic ascending 8-bit synth chord for Mňau Rush activation
    playFeverStart: function () {
      if (!canPlaySound()) {
        return;
      }
      var arp = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568.0]; // C5 E5 G5 C6 E6 G6
      for (var i = 0; i < arp.length; i++) {
        var d = i * 0.042;
        playTone({
          type: 'square',
          freq: arp[i],
          duration: 0.16,
          volume: 0.16,
          attack: 0.005,
          delay: d
        });
        playTone({
          type: 'triangle',
          freq: arp[i] * 0.5,
          duration: 0.18,
          volume: 0.15,
          attack: 0.005,
          delay: d
        });
      }
      // Bright chord bloom at peak
      playTone({ type: 'sine', freq: 1046.5, duration: 0.34, volume: 0.16, attack: 0.01, delay: 0.22 });
      playTone({ type: 'sine', freq: 1318.5, duration: 0.34, volume: 0.14, attack: 0.01, delay: 0.22 });
      playTone({ type: 'sine', freq: 1568.0, duration: 0.34, volume: 0.14, attack: 0.01, delay: 0.22 });
    },

    // Crisp quick high-pitched "whoosh-ding" reward blip for near-miss jumps
    playNearMiss: function () {
      if (!canPlaySound()) {
        return;
      }
      playNoiseBurst(0.055, 0.08, 0, 2600);
      playTone({
        type: 'triangle',
        freq: 987.77, // B5
        endFreq: 1479.98, // F#6
        duration: 0.09,
        volume: 0.18,
        attack: 0.003
      });
      playTone({
        type: 'sine',
        freq: 1975.53, // B6 sparkle ding
        duration: 0.12,
        volume: 0.14,
        attack: 0.003,
        delay: 0.04
      });
    },

    // Joyful celebratory 4-note achievement / mission fanfare
    playMissionComplete: function () {
      if (!canPlaySound()) {
        return;
      }
      var notes = [
        { f: 659.25, d: 0.00, dur: 0.10 }, // E5
        { f: 783.99, d: 0.09, dur: 0.10 }, // G5
        { f: 987.77, d: 0.18, dur: 0.10 }, // B5
        { f: 1318.5, d: 0.27, dur: 0.30 }  // E6
      ];
      for (var i = 0; i < notes.length; i++) {
        var n = notes[i];
        playTone({
          type: 'triangle',
          freq: n.f,
          duration: n.dur,
          volume: 0.21,
          attack: 0.005,
          delay: n.d
        });
        playTone({
          type: 'square',
          freq: n.f * 0.5,
          duration: n.dur * 0.85,
          volume: 0.10,
          attack: 0.005,
          delay: n.d
        });
      }
    },

    // Satisfying retro shop unlock chime
    playPurchase: function () {
      if (!canPlaySound()) {
        return;
      }
      playTone({
        type: 'square',
        freq: 783.99, // G5
        duration: 0.07,
        volume: 0.15,
        attack: 0.004,
        delay: 0
      });
      playTone({
        type: 'triangle',
        freq: 1046.5, // C6
        duration: 0.08,
        volume: 0.20,
        attack: 0.004,
        delay: 0.06
      });
      playTone({
        type: 'triangle',
        freq: 1568.0, // G6
        duration: 0.22,
        volume: 0.20,
        attack: 0.005,
        delay: 0.12
      });
    },

    // Procedural chiptune background melody
    startMusic: function (level) {
      try {
        if (level !== undefined && level !== null) {
          var parsed = Number(level);
          if (!isNaN(parsed) && parsed >= 1) {
            musicLevel = parsed;
          }
        }
        musicWanted = true;
        musicStep = 0;
        if (!muted) {
          startMusicTimer();
        }
      } catch (e) {
        // Never throw
      }
    },

    setMusicLevel: function (level) {
      try {
        var parsed = Number(level);
        if (!isNaN(parsed) && parsed >= 1) {
          musicLevel = parsed;
        }
      } catch (e) {
        // Never throw
      }
    },

    stopMusic: function () {
      try {
        musicWanted = false;
        stopMusicTimer();
      } catch (e) {
        // Never throw
      }
    }
  };

  global.Catto.Audio = AudioAPI;
})(window);
