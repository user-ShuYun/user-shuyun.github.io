(() => {
  'use strict';

  // Eight slow phrases in D major. The melody and fly-by accents share
  // the same five notes so the listener can scroll in either direction.
  const beat = 0.8;
  const phrases = [
    // Sustained voices, then [beat, MIDI note, touch].
    [[50,57,66], [[0,62,1], [1.5,69,.64], [2.5,76,.5], [3.25,74,.78], [6,69,.39]]],
    [[55,62,71], [[.5,66,.82], [2,69,.47], [3,71,.69], [5.5,62,.51]]],
    [[54,62,69], [[0,64,.61], [1.5,66,.8], [3,69,.62], [4,76,.46], [5,74,.64]]],
    [[57,64,69], [[0,71,.63], [1.5,69,.55], [4,64,.74]]],
    [[50,57,66], [[0,62,.96], [1.5,69,.56], [2.5,74,.75], [3.5,78,.43], [5,76,.6], [6.25,74,.5]]],
    [[55,59,62], [[.5,71,.72], [2.5,69,.68], [4,66,.48], [5.5,64,.42]]],
    [[57,62,66], [[0,69,.76], [1,74,.6], [3,76,.52], [4.5,71,.56]]],
    [[57,64,71], [[.5,69,.68], [2,66,.5], [3.5,64,.66], [6.25,57,.35]]]
  ];
  const colors = [[69,76],[66,74],[62,69],[64,71],[57,64],[66,71],[64,69],[59,66]];
  const hz = midi => 440 * 2 ** ((midi - 69) / 12);
  let ctx, master, keys, padWave, suspendTimer, scoreTimer;
  let nextPhrase = 0, phraseTime = 0, lastAccent = -Infinity;
  let selected = 5, revision = 0, enabled = false, focused = true, away = false;

  function fade(param, target, time) {
    const now = ctx.currentTime;
    param.cancelScheduledValues(now);
    param.setTargetAtTime(target, now, time);
  }

  function spread(output, pan) {
    const stereo = ctx.createStereoPanner?.();
    if (!stereo) return output;
    stereo.pan.value = pan;
    stereo.connect(output);
    return stereo;
  }

  // Each voice ends on the audio clock. Higher partials fade first, like
  // a soft hammer on a tine, leaving a rounded fundamental in the tail.
  function voice(output, frequency, at, peak, attack, release, pad = false) {
    const wave = ctx.createOscillator();
    const env = ctx.createGain();
    if (pad) wave.setPeriodicWave(padWave);
    wave.frequency.value = frequency;
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(peak, at + attack);
    if (pad) {
      env.gain.linearRampToValueAtTime(peak * .74, at + beat * 7.3);
      env.gain.linearRampToValueAtTime(0, at + release);
    } else {
      env.gain.exponentialRampToValueAtTime(.00001, at + release);
    }
    wave.connect(env).connect(output);
    wave.start(at);
    wave.stop(at + release + .01);
  }

  function key(midi, at, touch, pan) {
    const out = spread(keys, pan);
    const f = hz(midi), gain = .31 * touch;
    voice(out, f, at, gain, .022, 8.1);
    voice(out, f * 2.002, at, gain * .36, .013, 3.7);
    voice(out, f * 3.006, at, gain * .16, .009, 1.95);
    voice(out, f * 4.016, at, gain * .085, .006, .85);
  }

  // Schedule whole phrases ahead of the WebGL render loop. Suspending
  // the audio context also freezes the score, including outstanding notes.
  function schedule() {
    clearTimeout(scoreTimer);
    const now = ctx.currentTime;
    if (phraseTime < now + 1.5) {
      const [chord, notes] = phrases[nextPhrase];
      const start = Math.max(now + .08, phraseTime);
      chord.forEach((midi, i) => {
        const level = midi < 54 ? .046 : [.095, .083, .055][i];
        voice(spread(master, [-.18,.36,-.39][i]), hz(midi), start, level, 1.65 + .29 * i, 8.4, true);
      });
      for (const [offset,midi,touch] of notes) {
        key(midi, start + .28 + beat * offset, touch, (midi - 68) * .028);
      }
      nextPhrase = (nextPhrase + 1) % phrases.length;
      phraseTime = start + beat * 8;
    }
    scoreTimer = setTimeout(schedule, Math.max(50, (phraseTime - now - 1.4) * 1000));
  }

  // Filtered air follows the guide's position and the camera's speed.
  // Create it lazily so the standalone planet atlas keeps its original sound.
  let breeze=null;
  function flight(speed,pan,heat) {
    if(!enabled||!ctx||ctx.state!=='running')return;
    if(!breeze){
      if(!speed)return;
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),level=ctx.createGain();
      const stereo=ctx.createStereoPanner?.();
      const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
      const data=buffer.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      src.buffer=buffer;src.loop=true;
      const highpass=ctx.createBiquadFilter();
      highpass.type='highpass';highpass.frequency.value=480;highpass.Q.value=.55;
      filter.type='lowpass';filter.Q.value=.56;
      level.gain.value=0;
      src.connect(highpass).connect(filter).connect(level);
      if(stereo)level.connect(stereo).connect(master);
      else level.connect(master);
      src.start();
      breeze={filter,level,stereo,speed:-1,time:0};
    }
    if(!speed&&!breeze.speed||speed&&ctx.currentTime-breeze.time<.035)return;
    const {level,filter,stereo}=breeze;
    breeze.time=ctx.currentTime;breeze.speed=speed;
    fade(level.gain,speed*(.075+.023*heat),speed?.085:.18);
    fade(filter.frequency,570+speed**1.4*2250+heat*300,.094);
    if(stereo)fade(stereo.pan,Math.max(-1,Math.min(1,pan*.84)),.086);
  }

  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    padWave = ctx.createPeriodicWave(new Float32Array(4), new Float32Array([0,1,.115,.026]));
    keys = ctx.createGain();
    keys.connect(master);
    // A faint, darker reflection on the dotted eighth, only on the keys.
    const delay = ctx.createDelay();
    const shade = ctx.createBiquadFilter();
    const echo = ctx.createGain();
    delay.delayTime.value = beat * .75;
    shade.frequency.value = 1650;
    echo.gain.value = .15;
    keys.connect(delay).connect(shade).connect(echo);
    echo.connect(delay);
    echo.connect(master);
    // A short stereo room, generated once on the first sound gesture.
    const room = ctx.createConvolver();
    const tail = ctx.createBuffer(2, ctx.sampleRate * 2.6, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = tail.getChannelData(channel);
      for (let i = 0; i < data.length; i++) {
        const t = i / data.length;
        data[i] = (Math.random() * 2 - 1) * Math.min(1, t * 52) * (1 - t) ** 3;
      }
    }
    room.buffer = tail;
    const wet = ctx.createGain();
    wet.gain.value = .72;
    keys.connect(room).connect(wet).connect(master);
    nextPhrase = phraseTime = 0;
    lastAccent = -Infinity;
  }

  function select(index) {
    if (!Number.isInteger(index) || !colors[index] || selected === index) return;
    selected = index;
    if (!enabled || away || !focused || document.hidden || ctx?.state !== 'running') return;
    const now = ctx.currentTime;
    if (now - lastAccent < .85) return;
    lastAccent = now;
    const [a,b] = colors[index];
    key(a, now + .015, .36, -.35);
    key(b, now + .295, .24, .35);
  }

  function dispose() {
    clearTimeout(suspendTimer);
    if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {});
    clearTimeout(scoreTimer);
    ctx = master = keys = padWave = breeze = null;
  }

  async function sync() {
    const token = ++revision;
    clearTimeout(suspendTimer);
    if (!enabled || away || !focused || document.hidden) {
      clearTimeout(scoreTimer);
      if (ctx && ctx.state !== 'closed') {
        const suspend = () => {
          if (token === revision) ctx.suspend().catch(() => {});
        };
        if (away || document.hidden) {
          master.gain.cancelScheduledValues(ctx.currentTime);
          master.gain.setValueAtTime(0, ctx.currentTime);
          suspend();
        } else {
          fade(master.gain, 0, 0.025);
          suspendTimer = setTimeout(suspend, 240);
        }
      }
      return enabled;
    }
    let timeout;
    try {
      if (!ctx || ctx.state === 'closed') build();
      // Call resume inside the gesture, even if a previous suspend is pending.
      await Promise.race([
        ctx.resume(),
        new Promise((_, reject) => { timeout = setTimeout(reject, 2500); })
      ]);
      if (token === revision) {
        if (ctx.state !== 'running') throw new Error('Audio unavailable');
        schedule();
        fade(master.gain, .20, .24);
      }
    } catch {
      if (token === revision) {
        enabled = false;
        dispose();
      }
    } finally {
      clearTimeout(timeout);
    }
    return enabled;
  }

  window.addEventListener('blur', () => { focused = false; sync(); });
  window.addEventListener('focus', () => { focused = true; sync(); });
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pageshow', () => { away = false; sync(); });
  window.addEventListener('pagehide', event => {
    away = true;
    if (event.persisted) sync();
    else { ++revision; enabled = false; dispose(); }
  });

  window.OrbitaAudio = Object.freeze({
    async setEnabled(value) {
      enabled = Boolean(value);
      return sync();
    },
    select,flight
  });
})();
