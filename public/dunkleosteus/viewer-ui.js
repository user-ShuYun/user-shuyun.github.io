/**
 * 沧海纪元 · 邓氏鱼 3D 展厅增强交互层
 * - 无缝同步原生 #animation 下拉框 -> 底部悬浮 5 动作胶囊按钮
 * - 右侧毛玻璃检视面板折叠 / 纯净展演模式（H 键）
 * - 深海浮游微光粒子（Marine Snow）轻量 Canvas 氛围渲染
 */
(function () {
  'use strict';

  var selectEl = document.getElementById('animation');
  var clipPillsEl = document.getElementById('clip-pills');
  var panelEl = document.getElementById('inspector-panel');
  var togglePanelBtn = document.getElementById('btn-toggle-panel');
  var toggleHudBtn = document.getElementById('btn-toggle-hud');
  var snowCanvas = document.getElementById('marine-snow');

  // ==================== 1. 同步 5 组骨骼动作到悬浮胶囊 ====================
  function syncClipPills() {
    if (!selectEl || !clipPillsEl) return;
    var options = Array.prototype.slice.call(selectEl.options || []);
    if (!options.length || (options.length === 1 && options[0].textContent.indexOf('正在载入') >= 0)) {
      return;
    }

    clipPillsEl.innerHTML = '';
    options.forEach(function (opt) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'clip-pill' + (opt.value === selectEl.value ? ' active' : '');
      btn.textContent = opt.textContent;
      btn.dataset.clip = opt.value;
      btn.setAttribute('aria-pressed', opt.value === selectEl.value ? 'true' : 'false');
      btn.addEventListener('click', function () {
        if (selectEl.value !== opt.value) {
          selectEl.value = opt.value;
          selectEl.dispatchEvent(new Event('change', { bubbles: true }));
        }
        highlightActivePill(opt.value);
      });
      clipPillsEl.appendChild(btn);
    });
  }

  function highlightActivePill(value) {
    if (!clipPillsEl) return;
    var btns = clipPillsEl.querySelectorAll('.clip-pill');
    for (var i = 0; i < btns.length; i++) {
      var active = btns[i].dataset.clip === value;
      btns[i].classList.toggle('active', active);
      btns[i].setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  if (selectEl) {
    selectEl.addEventListener('change', function () {
      highlightActivePill(selectEl.value);
    });

    // 监听 viewer.min.js 加载完 GLB 后动态写入的 <option>
    var observer = new MutationObserver(function () {
      syncClipPills();
    });
    observer.observe(selectEl, { childList: true, subtree: true });
    syncClipPills();
  }

  // ==================== 2. 检视面板折叠 & 纯净模式 ====================
  function setPanelOpen(open) {
    if (!panelEl || !togglePanelBtn) return;
    panelEl.classList.toggle('is-collapsed', !open);
    togglePanelBtn.classList.toggle('is-active', open);
    togglePanelBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  // 宽屏默认展开检视面板，中小屏默认收起让 3D 模型铺满画面
  setPanelOpen(window.innerWidth >= 1120);

  if (togglePanelBtn) {
    togglePanelBtn.addEventListener('click', function () {
      var willOpen = panelEl.classList.contains('is-collapsed');
      setPanelOpen(willOpen);
    });
  }

  function togglePureMode() {
    var hidden = document.body.classList.toggle('hud-hidden');
    if (toggleHudBtn) {
      toggleHudBtn.classList.toggle('is-active', hidden);
      toggleHudBtn.setAttribute('aria-pressed', hidden ? 'true' : 'false');
      toggleHudBtn.title = hidden ? '恢复界面（H）' : '纯净观展模式（H）';
    }
  }

  if (toggleHudBtn) {
    toggleHudBtn.addEventListener('click', togglePureMode);
  }

  document.addEventListener('keydown', function (e) {
    if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    if (e.key === 'h' || e.key === 'H') {
      togglePureMode();
    } else if (e.key === ' ') {
      var playBtn = document.getElementById('play');
      if (playBtn) {
        e.preventDefault();
        playBtn.click();
      }
    }
  });

  // ==================== 3. 深海浮游微光粒子（Marine Snow） ====================
  if (snowCanvas && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    var ctx = snowCanvas.getContext('2d');
    var particles = [];
    var w = 0;
    var h = 0;

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      snowCanvas.width = Math.max(1, Math.floor(w * dpr));
      snowCanvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function spawn(randomY) {
      return {
        x: Math.random() * w,
        y: randomY ? Math.random() * h : h + 10,
        r: 0.7 + Math.random() * 1.9,
        vy: -(0.12 + Math.random() * 0.28),
        vx: -0.14 + Math.random() * 0.28,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.14 + Math.random() * 0.34,
        warm: Math.random() > 0.78
      };
    }

    resize();
    for (var i = 0; i < 42; i++) {
      particles.push(spawn(true));
    }
    window.addEventListener('resize', resize);

    function frame() {
      ctx.clearRect(0, 0, w, h);
      for (var j = 0; j < particles.length; j++) {
        var p = particles[j];
        p.phase += 0.012;
        p.x += p.vx + Math.sin(p.phase) * 0.16;
        p.y += p.vy;

        if (p.y < -12 || p.x < -12 || p.x > w + 12) {
          particles[j] = spawn(false);
          continue;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.warm
          ? 'rgba(232, 198, 146, ' + p.alpha + ')'
          : 'rgba(154, 228, 224, ' + p.alpha + ')';
        ctx.fill();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
})();
