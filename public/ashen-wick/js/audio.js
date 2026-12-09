// 《烬烛契约 · THE ASHEN WICK》纯前端 WebAudio 程序化暗黑配乐与音效合成器
(function () {
  class WebAudioEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.started = false;
      this.masterGain = null;
      this.baseGain = null;
      this.dreadGain = null;
      this.noiseBuf = null;
      this.tension = 0.12;
      this._heartbeatTimer = null;
    }

    unlock() {
      if (this.started) {
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.72;
        this.masterGain.connect(this.ctx.destination);

        // 预生成 2 秒白噪声缓冲用于火焰/羊皮纸/低语
        const sr = this.ctx.sampleRate;
        this.noiseBuf = this.ctx.createBuffer(1, sr * 2, sr);
        const data = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

        this._startAmbient();
        this.started = true;
      } catch (e) {
        this.ctx = null;
      }
    }

    _startAmbient() {
      if (!this.ctx) return;
      const ctx = this.ctx;

      // 底层 D 弗里吉亚暗黑大教堂管风琴和弦持续音
      this.baseGain = ctx.createGain();
      this.baseGain.gain.value = 0.16;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 420;
      this.baseGain.connect(lp);
      lp.connect(this.masterGain);

      const freqs = [73.42, 110.0, 146.83, 155.56, 220.0];
      const amps = [0.32, 0.20, 0.14, 0.08, 0.06];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.value = f;
        osc.detune.value = (idx - 2) * 3.5;

        const g = ctx.createGain();
        g.gain.value = amps[idx];

        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.08 + idx * 0.03;
        const lfoG = ctx.createGain();
        lfoG.gain.value = amps[idx] * 0.35;
        lfo.connect(lfoG);
        lfoG.connect(g.gain);

        osc.connect(g);
        g.connect(this.baseGain);
        osc.start();
        lfo.start();
      });

      // 深渊紧张层（三全音低鸣）
      this.dreadGain = ctx.createGain();
      this.dreadGain.gain.value = 0.02;
      this.dreadGain.connect(this.masterGain);

      [36.71, 103.83].forEach((f, i) => {
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = f;
        const g = ctx.createGain();
        g.gain.value = i === 0 ? 0.24 : 0.09;
        o.connect(g);
        g.connect(this.dreadGain);
        o.start();
      });

      // 高紧张度下的低沉教堂心跳
      this._heartbeatTimer = setInterval(() => {
        if (!this.ctx || this.muted || this.ctx.state !== 'running' || this.tension < 0.32) return;
        const vol = (this.tension - 0.25) * 0.42;
        this._thump(54, 0.24, vol, 0);
        this._thump(44, 0.22, vol * 0.65, 0.26);
      }, 2000);
    }

    _thump(freq, dur, vol, delay = 0) {
      if (!this.ctx) return;
      const t = this.ctx.currentTime + delay;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq * 1.4, t);
      o.frequency.exponentialRampToValueAtTime(freq * 0.65, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(this.masterGain);
      o.start(t);
      o.stop(t + dur + 0.02);
    }

    setTension(val) {
      this.tension = Math.max(0, Math.min(1, val));
      if (this.dreadGain && this.ctx) {
        this.dreadGain.gain.setTargetAtTime(0.02 + this.tension * 0.22, this.ctx.currentTime, 0.4);
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.06);
      }
      return this.muted;
    }

    play(name, volume = 1.0) {
      this.unlock();
      if (!this.ctx || this.muted) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const v = Math.max(0.05, Math.min(1.0, volume));

      const makeNoise = (dur, filterType, freq, q, gainVal) => {
        if (!this.noiseBuf) return;
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const f = ctx.createBiquadFilter();
        f.type = filterType;
        f.frequency.setValueAtTime(freq, now);
        f.Q.value = q;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(gainVal * v, now + Math.min(0.02, dur * 0.2));
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        src.connect(f); f.connect(g); g.connect(this.masterGain);
        src.start(now); src.stop(now + dur + 0.02);
      };

      const tone = (type, f0, f1, dur, gainVal, delay = 0) => {
        const t = now + delay;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f0, t);
        if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(gainVal * v, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(this.masterGain);
        o.start(t); o.stop(t + dur + 0.02);
      };

      switch (name) {
        case 'card_hover':
          makeNoise(0.055, 'highpass', 2400, 1.0, 0.07);
          break;
        case 'card_draw':
          makeNoise(0.13, 'bandpass', 1500, 1.4, 0.14);
          tone('sine', 340, 560, 0.12, 0.06);
          break;
        case 'card_play':
          this._thump(95, 0.18, 0.34 * v);
          tone('triangle', 587.33, 520, 0.16, 0.12);
          break;
        case 'slash':
          tone('sawtooth', 1100, 160, 0.22, 0.18);
          makeNoise(0.20, 'bandpass', 1800, 1.2, 0.22);
          this._thump(90, 0.18, 0.26 * v);
          break;
        case 'flame':
          makeNoise(0.42, 'lowpass', 680, 1.5, 0.34);
          this._thump(82, 0.32, 0.30 * v);
          break;
        case 'blood':
          tone('sawtooth', 260, 62, 0.34, 0.20);
          tone('sine', 190, 52, 0.36, 0.18);
          break;
        case 'ward':
          [440, 659.25, 880].forEach((f, i) => tone('sine', f, f, 0.38, 0.13 - i * 0.03));
          break;
        case 'dread':
          tone('sine', 293.66, 277.18, 0.55, 0.14);
          tone('sine', 311.13, 302.0, 0.55, 0.13);
          makeNoise(0.50, 'bandpass', 920, 2.2, 0.16);
          break;
        case 'shatter':
          [1480, 1920, 2460, 3120].forEach((f, i) => tone('triangle', f, f * 0.78, 0.32, 0.09, i * 0.025));
          this._thump(58, 0.65, 0.48 * v);
          makeNoise(0.35, 'highpass', 2200, 1.0, 0.20);
          break;
        case 'bell':
          [146.83, 293.66, 355.3, 442.0, 613.7].forEach((f, i) => {
            tone('sine', f, f, 1.35 - i * 0.18, 0.20 / (i + 1));
          });
          break;
        case 'heal':
          [293.66, 440, 587.33].forEach((f, i) => tone('sine', f, f * 1.01, 0.50, 0.12, i * 0.05));
          break;
        case 'coin':
          tone('sine', 1174.66, 1174.66, 0.16, 0.14, 0);
          tone('sine', 1760.0, 1760.0, 0.20, 0.13, 0.055);
          break;
        case 'relic':
          [440, 523.25, 659.25, 880].forEach((f, i) => tone('triangle', f, f, 0.35, 0.13, i * 0.08));
          break;
        case 'player_hit':
          this._thump(85, 0.28, 0.44 * v);
          makeNoise(0.18, 'lowpass', 900, 1.0, 0.22);
          break;
        case 'click':
          tone('triangle', 640, 320, 0.045, 0.11);
          break;
        case 'victory':
          [293.66, 369.99, 440, 587.33].forEach((f, i) => tone('triangle', f, f, 0.85, 0.14, i * 0.12));
          break;
        case 'defeat':
          [293.66, 261.63, 220, 146.83].forEach((f, i) => tone('sine', f, f * 0.98, 0.72, 0.15, i * 0.24));
          break;
      }
    }
  }

  window.WebAudioEngine = WebAudioEngine;
})();
