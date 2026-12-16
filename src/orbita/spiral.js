(() => {
  'use strict';

  const extent = 1.15;
  let atlas;

  function makeGalaxy() {
    // Keep the diffuse light and subpixel stars at different resolutions.
    const n = 512, size = n * 3;
    const diffuse = document.createElement('canvas');
    const galaxy = document.createElement('canvas');
    diffuse.width = diffuse.height = n;
    galaxy.width = galaxy.height = size;
    const fog = diffuse.getContext('2d'), ctx = galaxy.getContext('2d');
    const cloud = fog.createImageData(n, n), stars = ctx.createImageData(size, size);
    const light = cloud.data, points = stars.data, bright = [];
    let seed = 77281;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const grid = Float32Array.from({ length: 65536 }, () => 2 * random() - 1);
    function noise(x, y) {
      const i = Math.floor(x), j = Math.floor(y);
      x -= i;
      y -= j;
      x *= x * (3 - 2 * x);
      y *= y * (3 - 2 * y);
      const a = i & 255, b = (i + 1) & 255;
      const c = (j & 255) << 8, d = ((j + 1) & 255) << 8;
      return (grid[c + a] * (1 - x) + grid[c + b] * x) * (1 - y)
        + (grid[d + a] * (1 - x) + grid[d + b] * x) * y;
    }

    for (let j = 0; j < n; ++j) {
      const y = (2 * j + 1 - n) * extent / n;
      for (let i = 0; i < n; ++i) {
        const x = (2 * i + 1 - n) * extent / n;
        const f = Math.sqrt(x * x + y * y);
        if (f >= extent) continue;

        // Bake the same softened lens and central shear as in the WebGL
        // view into the body of the galaxy, including its dust lanes.
        const b2 = (f / .078) ** 2, lens = Math.sqrt(1 - .49 / (1 + b2));
        const turn = 4.6 * f * lens - 3.48 / (1 + .153 * b2) ** 2;
        const c = Math.cos(turn) * lens, s = Math.sin(turn) * lens;
        const u = x * c + y * s, v = y * c - x * s;
        const du = Math.abs(u), dv = Math.abs(v);
        const d = du > dv ? v * Math.sign(u) : -u * Math.sign(v);
        const a = noise(4 * x + 9, 4 * y);
        const b = noise(10 * u, 10 * v + 13);
        const g = noise(29 * u + 4 * y, 29 * v - 4 * x);
        const h = noise(87 * x, 87 * y);
        const grain = random() - .5;
        const q = (d + .045 * a + .028 * b + .013 * g) / (.048 + .118 * f);
        const lane = q - .77 - .48 * b - .25 * g;
        const spur = q + 1.54 + .7 * a - .26 * h;
        const edge = Math.min(1, Math.abs(du - dv) / (.064 + .16 * f));
        const arm = edge * (Math.exp(-.63 * q * q) + .31 * Math.exp(-3 * spur * spur));
        const clouds = Math.max(.08, .91 + .63 * a + .49 * b + .41 * g + .32 * h + .4 * grain);
        const falloff = Math.min(1, (extent - f) / (.24 + .08 * b));
        const fade = falloff * falloff * (3 - 2 * falloff);
        const dust = 1 - .85 * edge * Math.exp(-6 * lane * lane) * Math.min(1, f * 10);
        const stream = (106 - 64 * f) * arm * clouds * dust * fade;
        const halo = (18 - 14 * f) * (.57 + .51 * clouds) * dust * fade;
        const core = 115 * Math.exp(-23 * f) * (.78 + .22 * dust);
        const bulge = 145 * Math.exp(-7.7 * f) * (.45 + .55 * dust) * (1 + .14 * g) * fade;
        const blue = Math.min(1, Math.max(0, (f - .14) * 3.6 - .32 * b - .21 * g));
        const red = core + 1.04 * bulge + .94 * halo + stream * (1.12 - .52 * blue);
        const green = core + .94 * bulge + halo + stream * (.94 - .15 * blue);
        const cyan = core + .872 * bulge + 1.16 * halo + stream * (.69 + .39 * blue);
        // Convert radiance to transparent, unpremultiplied ImageData.
        const alpha = Math.min(255, Math.max(red, green, cyan) + (1 - dust) * 28 * fade);
        const k = 4 * (j * n + i), normalization = 255 / Math.max(alpha, .001);
        light[k] = red * normalization;
        light[k + 1] = green * normalization;
        light[k + 2] = cyan * normalization;
        light[k + 3] = alpha;

        const count = Math.floor(random() + Math.min(2, .013 * (stream + halo + bulge)));
        for (let l = 0; l < count; ++l) {
          const px = i * 3 + Math.floor(3 * random()), py = j * 3 + Math.floor(3 * random());
          const p = (py * size + px) * 4;
          const mag = random(), warm = random() > blue * .7;
          points[p] = warm ? 255 : 176;
          points[p + 1] = warm ? 222 : 216;
          points[p + 2] = warm ? 181 : 255;
          points[p + 3] = (31 + 195 * mag ** 4) * fade;
          if (mag > .996 && fade > .5 && f > .11) bright.push({ px, py, warm });
        }
      }
    }

    fog.putImageData(cloud, 0, 0);
    ctx.putImageData(stars, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(diffuse, 0, 0, size, size);
    for (const { px, py, warm } of bright) {
      const r = 4 + 16 * random() ** 5;
      const hue = warm ? '#ffdbac' : '#accfff';
      const glow = ctx.createRadialGradient(px, py, 0, px, py, r);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(.1, hue + '8c');
      glow.addColorStop(.3, hue + '21');
      glow.addColorStop(1, hue + '00');
      ctx.fillStyle = glow;
      ctx.fillRect(px - r, py - r, 2 * r, 2 * r);
    }
    return galaxy;
  }

  window.createSpiral = function createSpiral(canvas) {
    const ctx = canvas.getContext('2d');
    if (!atlas) atlas = makeGalaxy();
    let scale = 1;
    function resize(w, h, dpr = 1) {
      scale = dpr;
      const width = Math.round(w * dpr), height = Math.round(h * dpr);
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
    }
    function draw(cx, cy, r, angle = 0, tilt = 1, opacity = 1) {
      ctx.resetTransform();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (r <= 0 || opacity <= 0) return;
      const width = 2 * extent * r;
      ctx.setTransform(scale, 0, 0, scale * tilt, cx * scale, cy * scale);
      ctx.rotate(angle);
      ctx.globalAlpha = Math.min(1, opacity);
      ctx.drawImage(atlas, -width / 2, -width / 2, width, width);
    }
    return { resize, draw };
  };
})();
