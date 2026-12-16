(() => {
  'use strict';

  const colors = ['#dce6f3', '#eef1f7', '#c3dcff', '#fff4e5', '#e4edf9', '#ffdcbe'];

  // A stable sky, even when the window returns to a former size.
  function randomFrom(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function noiseField() {
    const random = randomFrom(732);
    const values = Float32Array.from({ length: 128 * 128 }, random);
    return (x, y) => {
      const i = Math.floor(x), j = Math.floor(y);
      const a = i & 127, b = (i + 1) & 127;
      const c = (j & 127) * 128, d = ((j + 1) & 127) * 128;
      x -= i;
      y -= j;
      x *= x * (3 - 2 * x);
      y *= y * (3 - 2 * y);
      return (values[a + c] * (1 - x) + values[b + c] * x) * (1 - y)
        + (values[a + d] * (1 - x) + values[b + d] * x) * y;
    };
  }

  // The same low-resolution field drives the distant haze and the density of stars.
  function makeSky() {
    const field = document.createElement('canvas');
    const cols = field.width = 224;
    const rows = field.height = 144;
    const sky = field.getContext('2d');
    const pixels = sky.createImageData(cols, rows);
    const noise = noiseField();
    const random = randomFrom(453);
    const density = new Float32Array(cols * rows);

    for (let i = 0; i < density.length; i++) {
      const x = (i % cols) / cols, y = Math.floor(i / cols) / rows;
      const u = x * 4 - y * 2, v = x * 3 + y * 3;
      const billow = noise(u, v) * .46 + noise(u * 2.7, v * 3) * .28
        + noise(u * 6, v * 8) * .16 + noise(u * 18, v * 21) * .1;
      const offset = x + y * .47 - .72 + .21 * (noise(u * 1.4, v * 2) - .5);
      const band = Math.exp(-offset * offset * 29);
      const depth = Math.max(0, billow * 1.6 - .34) * (.18 + band);
      density[i] = depth;
      const edge = (x - .5) ** 2 + (y - .47) ** 2;
      const base = 5.4 - edge * 5.3 + random() * .9;
      const light = depth * (5 + 5 * noise(u * 4, v * 6));
      pixels.data[4 * i] = base + light * .86;
      pixels.data[4 * i + 1] = base + 2 + light;
      pixels.data[4 * i + 2] = base + 6 + light * 1.32;
      pixels.data[4 * i + 3] = 255;
    }
    sky.putImageData(pixels, 0, 0);
    const sample = (x, y) => density[Math.floor(y * rows) * cols + Math.floor(x * cols)];
    return { field, sample };
  }

  function glint(ctx, x, y, size, color, rays) {
    const r = size * 11;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(.06, color);
    glow.addColorStop(.12, color + '80');
    glow.addColorStop(.26, color + '20');
    glow.addColorStop(.56, color + '09');
    glow.addColorStop(1, color + '00');
    ctx.fillStyle = glow;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    if (!rays) return;
    ctx.fillStyle = color + '50';
    ctx.beginPath();
    ctx.moveTo(x - .7 * r, y);
    ctx.lineTo(x, y - .55);
    ctx.lineTo(x + .7 * r, y);
    ctx.lineTo(x, y + .55);
    ctx.moveTo(x, y - .85 * r);
    ctx.lineTo(x + .52, y);
    ctx.lineTo(x, y + .85 * r);
    ctx.lineTo(x - .52, y);
    ctx.fill();
  }

  function drawStars(ctx, w, h, density, layer) {
    const random = randomFrom(881 + layer);
    const count = w * h * [.0039, .00048, .000058][layer];
    for (let i = 0; i < count; i++) {
      const x = random() * w, y = random() * h;
      const depth = density(x / w, y / h);
      const magnitude = random() ** 2;
      const color = colors[Math.floor(random() * colors.length)];
      if (random() > .46 + .86 * depth) continue;
      const strength = (.69 + .47 * depth) * (.65 + .35 * magnitude);
      if (layer === 2) {
        ctx.globalAlpha = Math.min(1, strength * 1.25);
        glint(ctx, x, y, .42 + magnitude * .58, color, false);
      } else {
        const size = layer ? .74 + magnitude * .58 : .36 + magnitude * .53;
        ctx.fillStyle = color;
        ctx.globalAlpha = Math.min(1, strength * (layer ? .94 : .54));
        ctx.fillRect(x, y, size, size);
      }
    }
    ctx.globalAlpha = 1;
  }

  window.createStarfield = function createStarfield(container) {
    const overscan = 32;
    const sky = makeSky();
    const layers = [4, 11, 21].map(distance => {
      const el = document.createElement('div');
      el.style.cssText = 'position:absolute;inset:0;will-change:transform;pointer-events:none';
      const canvas = document.createElement('canvas');
      canvas.style.cssText = `position:absolute;left:-${overscan}px;top:-${overscan}px`;
      el.append(canvas);
      container.append(el);
      return { el, canvas, distance };
    });
    container.style.overflow = 'hidden';
    container.style.pointerEvents = 'none';
    container.setAttribute('aria-hidden', 'true');

    const glints = [[.16, .19], [.457, .349], [.91, .678], [.29, .864],
      [.823, .149], [.585, .797], [.033, .64], [.933, .408]].map(([x, y], i) => {
      const star = document.createElement('canvas');
      star.width = star.height = 72;
      star.style.cssText = `position:absolute;width:36px;height:36px;left:${x * 100}%;top:${y * 100}%;margin:-18px;opacity:.82`;
      const ctx = star.getContext('2d');
      ctx.scale(2, 2);
      glint(ctx, 18, 18, i % 3 === 1 ? 1.48 : 1.02, colors[i % colors.length], true);
      layers[2].el.append(star);
      return star;
    });
    let width, height, scale;
    function resize(w, h, dpr = 1) {
      if (w <= 0 || h <= 0) return;
      w = Math.ceil(w) + overscan * 2;
      h = Math.ceil(h) + overscan * 2;
      const ratio = Math.min(dpr, Math.sqrt(3600000 / (w * h)));
      if (width === w && height === h && scale === ratio) return;
      width = w;
      height = h;
      scale = ratio;
      layers.forEach(({ canvas }, index) => {
        canvas.width = Math.ceil(w * ratio);
        canvas.height = Math.ceil(h * ratio);
        canvas.style.width = w + 'px';
        canvas.style.height = h + 'px';
        const ctx = canvas.getContext('2d', { alpha: index !== 0 });
        ctx.scale(canvas.width / w, canvas.height / h);
        if (!index) ctx.drawImage(sky.field, 0, 0, w, h);
        drawStars(ctx, w, h, sky.sample, index);
      });
      glints.forEach((star, i) => { star.hidden = w < 700 && i > 3; });
    }

    let lastTick = -1;
    function update(t, x, y, motion) {
      if (!motion) return;
      const px = .24 * Math.sin(t * .061) - x;
      const py = .18 * Math.sin(t * .079) - y;
      for (const { el, distance } of layers) {
        el.style.transform = `translate3d(${(distance * px).toFixed(2)}px,${(distance * py).toFixed(2)}px,0)`;
      }
      const tick = Math.floor(t * 24);
      if (tick === lastTick) return;
      lastTick = tick;
      for (let i = 0; i < glints.length; i++) {
        const pulse = Math.sin(t * (1.4 + i * .13) + i * 4.1);
        glints[i].style.opacity = (.76 + .17 * pulse + .07 * Math.sin(t * 4.7 + i)).toFixed(2);
      }
    }
    return { resize, update };
  };
})();
