// 《烬烛契约 · THE ASHEN WICK》视网膜级 Canvas 光影、摇曳魂烛、粒子爆裂、阴影之瞳与贝塞尔瞄准线
(function () {
  const WHISPERS = [
    '……别让火光熄灭……',
    '……牌桌对面正看着你……',
    '……它数着你的每一次呼吸……',
    '……再多看一眼，你就懂了……',
    '……钟声已经敲响过三次……',
    '……镜子里的你没有眨眼……',
    '……血契从未真正结束……',
  ];

  class VFXLayer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.w = window.innerWidth;
      this.h = window.innerHeight;
      this.dpr = Math.min(2, window.devicePixelRatio || 1);

      this.time = 0;
      this.dread = 0;
      this.particles = [];
      this.waves = [];
      this.slashes = [];
      this.floatTexts = [];
      this.eyes = [];
      this.dust = [];
      this.arrow = null; // { sx, sy, ex, ey, color }
      this.candleSpot = null; // { x, y, now, max }
      this.mouse = { x: -999, y: -999 };
      this._eyeCd = 1.8;
      this._whisperCd = 5.5;

      this.resize();
      for (let i = 0; i < 42; i++) {
        this.dust.push({
          x: Math.random() * this.w,
          y: Math.random() * this.h,
          vx: (Math.random() - 0.35) * 14,
          vy: -4 - Math.random() * 12,
          r: 1.2 + Math.random() * 2.1,
          ph: Math.random() * Math.PI * 2,
        });
      }
      window.addEventListener('resize', () => this.resize());
      window.addEventListener('pointermove', e => { this.mouse.x = e.clientX; this.mouse.y = e.clientY; });
    }

    resize() {
      this.w = window.innerWidth;
      this.h = window.innerHeight;
      this.dpr = Math.min(2, window.devicePixelRatio || 1);
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    addText(x, y, text, color = '#ffe599', size = 26, life = 1.1, vy = -52) {
      this.floatTexts.push({ x: x + (Math.random() - 0.5) * 26, y, text, color, size, life, maxLife: life, vy });
    }

    spawnSlash(x, y, color = '#fff0dc') {
      this.slashes.push({ x, y, ang: -0.78 + Math.random() * 0.4, len: 140, life: 0.25, maxLife: 0.25, color });
      this._burst(x, y, 20, [color, '#ffd98a'], 90, 270, 180);
    }

    spawnFlame(x, y, count = 26) {
      this.waves.push({ x, y, r: 12, maxR: 112, life: 0.38, maxLife: 0.38, color: '#ff8a34', w: 4 });
      this._burst(x, y, count, ['#ffd466', '#ff822e', '#e83e26'], 45, 195, -90);
    }

    spawnBlood(x, y, count = 24) {
      this.waves.push({ x, y, r: 10, maxR: 90, life: 0.34, maxLife: 0.34, color: '#f54e56', w: 3 });
      this._burst(x, y, count, ['#eb263a', '#a81424', '#ff6470'], 60, 225, 320);
    }

    spawnWard(x, y) {
      this.waves.push({ x, y, r: 14, maxR: 102, life: 0.46, maxLife: 0.46, color: '#9ee0ff', w: 4 });
      this._burst(x, y, 18, ['#a2dcff', '#fff6dc'], 35, 115, -35);
    }

    spawnDread(x, y, count = 22) {
      this.waves.push({ x, y, r: 14, maxR: 122, life: 0.48, maxLife: 0.48, color: '#d48eff', w: 3 });
      this._burst(x, y, count, ['#b866f5', '#e2adff', '#7224a8'], 35, 145, -30);
    }

    spawnHeal(x, y) {
      this._burst(x, y, 18, ['#64dc8e', '#c6ffd8'], 20, 95, -80);
    }

    spawnBellWave(x, y) {
      this.waves.push({ x, y, r: 18, maxR: 250, life: 0.78, maxLife: 0.78, color: '#fcde98', w: 5 });
      this.waves.push({ x, y, r: 14, maxR: 175, life: 0.56, maxLife: 0.56, color: '#f54e56', w: 3 });
    }

    _burst(x, y, count, colors, minSpd, maxSpd, grav) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = minSpd + Math.random() * (maxSpd - minSpd);
        this.particles.push({
          x: x + (Math.random() - 0.5) * 20,
          y: y + (Math.random() - 0.5) * 20,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - (grav < 0 ? 45 : 20),
          life: 0.32 + Math.random() * 0.52,
          maxLife: 0.84,
          size: 2.2 + Math.random() * 4.2,
          color: colors[i % colors.length],
          grav,
        });
      }
    }

    update(dt) {
      this.time += dt;
      for (const d of this.dust) {
        d.x += (d.vx + Math.sin(this.time * 0.7 + d.ph) * 7) * dt;
        d.y += d.vy * dt;
        if (d.y < -10) { d.y = this.h + 8; d.x = Math.random() * this.w; }
        if (d.x < -10) d.x = this.w + 8; else if (d.x > this.w + 10) d.x = -8;
      }

      if (this.candleSpot && this.candleSpot.now > 0 && Math.random() < 0.20) {
        const cs = this.candleSpot;
        this.particles.push({
          x: cs.x + (Math.random() - 0.5) * 12,
          y: cs.y - 40,
          vx: (Math.random() - 0.5) * 22,
          vy: -32 - Math.random() * 48,
          life: 0.65 + Math.random() * 0.7,
          maxLife: 1.35,
          size: 1.8 + Math.random() * 2.4,
          color: Math.random() < 0.5 ? '#ffd468' : '#ff9836',
          grav: -12,
        });
      }

      this.particles = this.particles.filter(p => {
        p.life -= dt; p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        return p.life > 0;
      });
      this.waves = this.waves.filter(w => {
        w.life -= dt;
        const t = 1 - w.life / w.maxLife;
        w.r = 12 + (w.maxR - 12) * (1 - Math.pow(1 - t, 3));
        return w.life > 0;
      });
      this.slashes = this.slashes.filter(s => (s.life -= dt) > 0);
      this.floatTexts = this.floatTexts.filter(ft => {
        ft.life -= dt; ft.y += ft.vy * dt; ft.vy *= (1 - Math.min(1, dt * 1.8));
        return ft.life > 0;
      });

      if (this.dread >= 40) {
        this._eyeCd -= dt * (this.dread >= 75 ? 1.8 : 1.0);
        if (this._eyeCd <= 0 && this.eyes.length < (this.dread >= 75 ? 5 : 3)) {
          this.eyes.push({
            x: 140 + Math.random() * (this.w - 280),
            y: 72 + Math.random() * 145,
            scale: 0.7 + Math.random() * 0.55,
            life: 2.6 + Math.random() * 2.0,
            maxLife: 4.4,
            color: ['#c878ff', '#ff5464', '#ffc060'][Math.floor(Math.random() * 3)],
          });
          this._eyeCd = 1.8 + Math.random() * 1.8;
        }
        this._whisperCd -= dt * (this.dread >= 75 ? 1.5 : 0.8);
        if (this._whisperCd <= 0) {
          const msg = WHISPERS[Math.floor(Math.random() * WHISPERS.length)];
          this.addText(220 + Math.random() * (this.w - 440), 96 + Math.random() * 60, msg, '#d89eff', 17, 2.8, -11);
          this._whisperCd = 6.5 + Math.random() * 4.5;
        }
      }
      this.eyes = this.eyes.filter(e => (e.life -= dt) > 0);
    }

    render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);

      // 1. 微妙的鼠标烛光提灯光晕
      if (this.mouse.x > 0) {
        const mg = ctx.createRadialGradient(this.mouse.x, this.mouse.y, 4, this.mouse.x, this.mouse.y, 118);
        mg.addColorStop(0, 'rgba(255, 200, 120, 0.12)');
        mg.addColorStop(1, 'rgba(255, 180, 90, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(this.mouse.x, this.mouse.y, 118, 0, Math.PI * 2); ctx.fill();
      }

      // 2. 摇曳魂烛广域暖光辉
      if (this.candleSpot && this.candleSpot.now > 0) {
        const cs = this.candleSpot;
        const ratio = 0.35 + 0.65 * (cs.now / Math.max(1, cs.max));
        const flick = 1 + 0.05 * Math.sin(this.time * 11.3) + 0.03 * Math.sin(this.time * 23.1);
        const rad = 240 * ratio * flick;
        const g = ctx.createRadialGradient(cs.x, cs.y - 32, 6, cs.x, cs.y - 32, rad);
        g.addColorStop(0, `rgba(255, 198, 96, ${0.34 * ratio})`);
        g.addColorStop(0.45, `rgba(255, 134, 48, ${0.14 * ratio})`);
        g.addColorStop(1, 'rgba(255, 120, 40, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(cs.x, cs.y - 32, rad, 0, Math.PI * 2); ctx.fill();
      }

      // 3. 高侵蚀阴影之瞳
      for (const eye of this.eyes) {
        const prog = 1 - eye.life / eye.maxLife;
        const open = Math.sin(prog * Math.PI);
        if (open < 0.08) continue;
        const ew = 26 * eye.scale, eh = Math.max(2, 11 * eye.scale * open);
        ctx.save();
        ctx.globalAlpha = 0.72 * open;
        ctx.strokeStyle = eye.color; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(eye.x - ew, eye.y);
        ctx.quadraticCurveTo(eye.x, eye.y - eh * 1.4, eye.x + ew, eye.y);
        ctx.quadraticCurveTo(eye.x, eye.y + eh * 1.4, eye.x - ew, eye.y);
        ctx.stroke();
        ctx.fillStyle = eye.color;
        ctx.beginPath(); ctx.arc(eye.x, eye.y, Math.max(2, eh * 0.55), 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#09060e';
        ctx.fillRect(eye.x - 1.5, eye.y - eh * 0.45, 3, eh * 0.9);
        ctx.restore();
      }

      // 4. 漂浮微尘
      for (const d of this.dust) {
        const a = 0.16 + 0.16 * Math.sin(this.time * 1.3 + d.ph);
        ctx.fillStyle = `rgba(246, 212, 152, ${a.toFixed(2)})`;
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
      }

      // 5. 冲击波
      for (const w of this.waves) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, w.life / w.maxLife);
        ctx.strokeStyle = w.color; ctx.lineWidth = w.w;
        ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // 6. 刀光
      for (const s of this.slashes) {
        const r = s.life / s.maxLife;
        const dx = Math.cos(s.ang) * s.len * 0.5, dy = Math.sin(s.ang) * s.len * 0.5;
        ctx.save(); ctx.lineCap = 'round';
        ctx.strokeStyle = s.color; ctx.lineWidth = 8 * r;
        ctx.beginPath(); ctx.moveTo(s.x - dx, s.y - dy); ctx.lineTo(s.x + dx, s.y + dy); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3 * r; ctx.stroke();
        ctx.restore();
      }

      // 7. 粒子
      for (const p of this.particles) {
        const r = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = r;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.8, p.size * r), 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // 8. 贝塞尔法术瞄准线
      if (this.arrow) {
        const { sx, sy, ex, ey, color } = this.arrow;
        const cx = (sx + ex) * 0.5, cy = Math.min(sy, ey) - 120;
        const steps = 22;
        let prevX = sx, prevY = sy;
        for (let i = 1; i <= steps; i++) {
          const t = i / steps, inv = 1 - t;
          const px = inv * inv * sx + 2 * inv * t * cx + t * t * ex;
          const py = inv * inv * sy + 2 * inv * t * cy + t * t * ey;
          if (i < steps) {
            const pulse = 0.75 + 0.25 * Math.sin(this.time * 10 - i * 0.55);
            const rad = (3.4 + (i / steps) * 4.8) * pulse;
            ctx.fillStyle = color;
            ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fff0df';
            ctx.beginPath(); ctx.arc(px, py, rad * 0.45, 0, Math.PI * 2); ctx.fill();
          } else {
            const ang = Math.atan2(py - prevY, px - prevX);
            ctx.save();
            ctx.translate(px, py); ctx.rotate(ang);
            ctx.fillStyle = color; ctx.strokeStyle = '#ffeed8'; ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(4, 0); ctx.lineTo(-22, -12); ctx.lineTo(-14, 0); ctx.lineTo(-22, 12); ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.restore();
          }
          prevX = px; prevY = py;
        }
      }

      // 9. 飘浮伤害与低语数字
      for (const ft of this.floatTexts) {
        const a = Math.min(1, Math.pow(ft.life / ft.maxLife, 0.65));
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = `700 ${ft.size}px "Noto Serif SC", "Microsoft YaHei", serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(8,5,12,0.92)';
        ctx.fillText(ft.text, ft.x + 2, ft.y + 2);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }
    }
  }

  // 在任意容器里绘制精致立体动态摇曳魂烛 HTML/SVG 组件
  function candleMarkup(now, max, showBadge = true) {
    const lit = now > 0;
    const ratio = lit ? (0.4 + 0.6 * (now / Math.max(1, max))) : 0;
    return `
      <div class="soul-candle ${lit ? 'is-lit' : 'is-out'}" style="--flame-scale:${ratio.toFixed(2)}">
        <div class="candle-flame-wrap">
          ${lit ? '<div class="candle-flame-outer"></div><div class="candle-flame-inner"></div>' : '<div class="candle-ember-dot"></div>'}
          <div class="candle-wick"></div>
        </div>
        <div class="candle-body"><div class="candle-top"></div><div class="candle-drip d1"></div><div class="candle-drip d2"></div></div>
        <div class="candle-holder"></div>
        ${showBadge ? `<div class="candle-badge ${lit ? '' : 'is-empty'}"><span>${now}/${max}</span></div>` : ''}
      </div>`;
  }

  window.AshenVFX = { VFXLayer, candleMarkup };
})();
