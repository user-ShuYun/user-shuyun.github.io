(() => {
  'use strict';

  // A shared D–A–E voicing. Each planet brings two different notes into focus.
  const colors = [
    [69, 76], // Mercury
    [66, 73], // Venus
    [61, 66], // Earth
    [65, 72], // Mars
    [62, 67], // Jupiter
    [66, 71], // Saturn
    [64, 69], // Uranus
    [59, 67]  // Neptune
  ];
  const hz = midi => 440 * 2 ** ((midi - 69) / 12);
  let ctx, master, layers, suspendTimer;
  let selected = 5, revision = 0, enabled = false, focused = true, away = false;

  function fade(param, target, time) {
    const now = ctx.currentTime;
    param.cancelScheduledValues(now);
    param.setTargetAtTime(target, now, time);
  }

  function tone(output, midi, cents, pan, volume, speed) {
    const wave = ctx.createOscillator();
    const level = ctx.createGain();
    const stereo = ctx.createStereoPanner?.();
    wave.frequency.value = hz(midi);
    wave.detune.value = cents;
    level.gain.value = volume;
    wave.connect(level);
    if (stereo) {
      stereo.pan.value = pan;
      level.connect(stereo).connect(output);
    } else level.connect(output);

    const breath = ctx.createOscillator();
    const depth = ctx.createGain();
    breath.frequency.value = speed;
    depth.gain.value = volume * 0.65;
    breath.connect(depth).connect(level.gain);
    breath.start();
    wave.start();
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
      filter.type='lowpass';filter.Q.value=.68;
      level.gain.value=0;
      src.connect(filter).connect(level);
      if(stereo)level.connect(stereo).connect(master);
      else level.connect(master);
      src.start();
      breeze={filter,level,stereo,speed:-1,time:0};
    }
    if(!speed&&!breeze.speed||speed&&ctx.currentTime-breeze.time<.035)return;
    const {level,filter,stereo}=breeze;
    breeze.time=ctx.currentTime;breeze.speed=speed;
    fade(level.gain,speed*(.68+.22*heat),speed?.046:.156);
    fade(filter.frequency,135+speed**1.7*1660+heat*360,.094);
    if(stereo)fade(stereo.pan,Math.max(-1,Math.min(1,pan*.84)),.086);
  }

  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    [50, 57, 64].forEach((midi, i) => {
      const level = [0.16, 0.105, 0.065][i];
      tone(master, midi, -1.4, -0.52, level, 0.031 + i * 0.013);
      tone(master, midi, 1.4, 0.52, level, 0.047 + i * 0.011);
    });
    layers = colors.map(([a, b], i) => {
      const layer = ctx.createGain();
      layer.gain.value = i === selected ? 1 : 0;
      layer.connect(master);
      tone(layer, a, -0.7, 0.25, 0.095, 0.063);
      tone(layer, b, 0.7, -0.35, 0.05, 0.085);
      return layer;
    });
  }

  function select(index) {
    if (!Number.isInteger(index) || !colors[index] || selected === index) return;
    selected = index;
    if (!ctx || ctx.state === 'closed') return;
    const audible = enabled && !away && focused && !document.hidden && ctx.state === 'running';
    layers.forEach((layer, i) => fade(layer.gain, i === index ? 1 : 0, audible ? 0.48 : 0.01));
    if (!audible) return;

    // Feed the chime through the same layer so quick changes fade its tail.
    colors[index].forEach((midi, i) => {
      const start = ctx.currentTime + i * 0.18;
      const wave = ctx.createOscillator();
      const env = ctx.createGain();
      wave.frequency.value = hz(midi + 12);
      env.gain.setValueAtTime(0, start);
      env.gain.linearRampToValueAtTime(i ? 0.06 : 0.105, start + 0.18);
      env.gain.exponentialRampToValueAtTime(0.00001, start + 3.8);
      wave.connect(env).connect(layers[index]);
      wave.start(start);
      wave.stop(start + 3.9);
    });
  }

  function dispose() {
    clearTimeout(suspendTimer);
    if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {});
    ctx = master = layers = breeze = null;
  }

  async function sync() {
    const token = ++revision;
    clearTimeout(suspendTimer);
    if (!enabled || away || !focused || document.hidden) {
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
        fade(master.gain, 0.15, 0.38);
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
