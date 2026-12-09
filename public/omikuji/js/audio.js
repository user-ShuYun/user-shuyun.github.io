/**
 * 小狐日签 · Web Audio 日式神社手绘音效合成器
 * 无需外部 MP3 文件，100% 离线实时合成：
 * - 木质签筒摇晃声（竹签清脆碰撞）
 * - 竹签滑出 & 神社金铃清音
 * - 和纸签文展开声
 * - 转运符盖章 + 化煞治愈风铃音阶
 * - 完成微动作欢快木琴双音
 */
window.OmikujiAudio = (function () {
  let ctx = null;
  let muted = false;

  try {
    muted = localStorage.getItem('kitsune_omikuji_muted') === '1';
  } catch (e) {
    muted = false;
  }

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function createNoiseBuffer(audioCtx, durationSec) {
    const sampleRate = audioCtx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const buffer = audioCtx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  /**
   * 摇签时的一声竹木碰撞（带随机多根竹签微延迟，模拟真实签筒哗啦声）
   */
  function playShakeTick(intensity) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;

    const power = Math.min(1, Math.max(0.25, intensity || 0.6));
    const now = audioCtx.currentTime;
    const clacks = power > 0.65 ? 3 : 2;
    const woodFreqs = [640, 790, 960, 1180, 1420, 1680];

    for (let i = 0; i < clacks; i++) {
      const offset = i * (0.022 + Math.random() * 0.026);
      const t = now + offset;
      const baseFreq = woodFreqs[Math.floor(Math.random() * woodFreqs.length)] * (0.94 + Math.random() * 0.14);

      // 1. 竹木共振短脉冲
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(baseFreq, t);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.72, t + 0.045);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.085 * power, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + 0.06);

      // 2. 轻微木筒摩擦噪点
      const noise = audioCtx.createBufferSource();
      noise.buffer = createNoiseBuffer(audioCtx, 0.035);
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1750 + Math.random() * 700, t);
      filter.Q.setValueAtTime(4.2, t);

      const nGain = audioCtx.createGain();
      nGain.gain.setValueAtTime(0.05 * power, t);
      nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(audioCtx.destination);
      noise.start(t);
      noise.stop(t + 0.036);
    }
  }

  /**
   * 竹签滑出 + 清脆神社金铃声
   */
  function playStickEmerge() {
    const audioCtx = ensureContext();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;

    // 柔和木签滑出声
    const slideNoise = audioCtx.createBufferSource();
    slideNoise.buffer = createNoiseBuffer(audioCtx, 0.24);
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.22);
    filter.Q.setValueAtTime(3.0, now);

    const sGain = audioCtx.createGain();
    sGain.gain.setValueAtTime(0.0001, now);
    sGain.gain.linearRampToValueAtTime(0.045, now + 0.06);
    sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.23);

    slideNoise.connect(filter);
    filter.connect(sGain);
    sGain.connect(audioCtx.destination);
    slideNoise.start(now);
    slideNoise.stop(now + 0.24);

    // 神社小金铃 (Suzu) 谐波
    playBellTone(audioCtx, 1046.5, now + 0.14, 0.9, 0.08);
    playBellTone(audioCtx, 1567.98, now + 0.17, 0.85, 0.065);
    playBellTone(audioCtx, 2093.0, now + 0.21, 0.75, 0.04);
  }

  function playBellTone(audioCtx, freq, startTime, duration, volume) {
    const osc = audioCtx.createOscillator();
    const overtone = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const overGain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2.756, startTime); // 金属铃铛泛音比例

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    overGain.gain.setValueAtTime(0.0001, startTime);
    overGain.gain.linearRampToValueAtTime(volume * 0.25, startTime + 0.005);
    overGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.45);

    osc.connect(gain);
    overtone.connect(overGain);
    gain.connect(audioCtx.destination);
    overGain.connect(audioCtx.destination);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + duration + 0.02);
    overtone.stop(startTime + duration * 0.5);
  }

  /**
   * 和纸展开轻响
   */
  function playPaperUnfold() {
    const audioCtx = ensureContext();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    const noise = audioCtx.createBufferSource();
    noise.buffer = createNoiseBuffer(audioCtx, 0.28);

    const hp = audioCtx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1400, now);

    const lp = audioCtx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(4200, now);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    noise.connect(hp);
    hp.connect(lp);
    lp.connect(gain);
    gain.connect(audioCtx.destination);

    noise.start(now);
    noise.stop(now + 0.28);
  }

  /**
   * 「一键化煞 / 贴小狐转运符」仪式音效：木印盖章 + 温暖日式风铃上升琶音
   */
  function playPurifyMagic() {
    const audioCtx = ensureContext();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;

    // 1. 温柔敦实的木印“咚”声
    const thud = audioCtx.createOscillator();
    const thudGain = audioCtx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(195, now);
    thud.frequency.exponentialRampToValueAtTime(62, now + 0.11);

    thudGain.gain.setValueAtTime(0.0001, now);
    thudGain.gain.linearRampToValueAtTime(0.18, now + 0.008);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    thud.connect(thudGain);
    thudGain.connect(audioCtx.destination);
    thud.start(now);
    thud.stop(now + 0.16);

    // 2. 温暖清澈的转运风铃五声音阶 (D5 E5 G5 A5 D6 E6)
    const notes = [587.33, 659.25, 783.99, 880.0, 1174.66, 1318.51];
    notes.forEach(function (freq, idx) {
      playBellTone(audioCtx, freq, now + 0.1 + idx * 0.085, 0.95, 0.068 - idx * 0.004);
    });
  }

  /**
   * 勾选 5 分钟转运小行动时的轻快双音
   */
  function playActionCheck() {
    const audioCtx = ensureContext();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    playBellTone(audioCtx, 783.99, now, 0.45, 0.06);
    playBellTone(audioCtx, 1046.5, now + 0.09, 0.65, 0.075);
  }

  /**
   * 按钮轻点柔和木音
   */
  function playSoftTap() {
    const audioCtx = ensureContext();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  function isMuted() {
    return muted;
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
    try {
      localStorage.setItem('kitsune_omikuji_muted', muted ? '1' : '0');
    } catch (e) {}
    if (!muted) {
      playSoftTap();
    }
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  return {
    playShakeTick: playShakeTick,
    playStickEmerge: playStickEmerge,
    playPaperUnfold: playPaperUnfold,
    playPurifyMagic: playPurifyMagic,
    playActionCheck: playActionCheck,
    playSoftTap: playSoftTap,
    isMuted: isMuted,
    setMuted: setMuted,
    toggleMute: toggleMute
  };
})();
