/**
 * 小狐日签 · 核心交互控制与手绘粒子动效
 */
(function () {
  'use strict';

  const STORAGE_KEY_TODAY = 'kitsune_omikuji_today_v1';
  const STORAGE_KEY_HISTORY = 'kitsune_omikuji_history_v1';
  const RING_CIRCUMFERENCE = 2 * Math.PI * 118; // ~741.4

  const data = window.OMIKUJI_DATA;
  const audio = window.OmikujiAudio;

  // ==================== DOM 引用 ====================
  const el = {
    appShell: document.getElementById('appShell'),
    petalCanvas: document.getElementById('petalCanvas'),
    dateSubtitle: document.getElementById('dateSubtitle'),

    btnSound: document.getElementById('btnSound'),
    iconSoundOn: document.getElementById('iconSoundOn'),
    iconSoundOff: document.getElementById('iconSoundOff'),
    btnToolbox: document.getElementById('btnToolbox'),

    viewShrine: document.getElementById('viewShrine'),
    viewFortune: document.getElementById('viewFortune'),

    foxGreeting: document.getElementById('foxGreeting'),
    topicPills: document.getElementById('topicPills'),
    shrineStage: document.getElementById('shrineStage'),
    chargeRingFill: document.getElementById('chargeRingFill'),
    cylinderWrap: document.getElementById('cylinderWrap'),
    emergingStickNum: document.getElementById('emergingStickNum'),
    btnDraw: document.getElementById('btnDraw'),
    btnDrawLabel: document.getElementById('btnDrawLabel'),
    shrineHint: document.getElementById('shrineHint'),
    btnViewToday: document.getElementById('btnViewToday'),
    todayShortcutText: document.getElementById('todayShortcutText'),

    fortunePaper: document.getElementById('fortunePaper'),
    purifyGlowWave: document.getElementById('purifyGlowWave'),
    omamoriStamp: document.getElementById('omamoriStamp'),
    resNumber: document.getElementById('resNumber'),
    resLuckCrest: document.getElementById('resLuckCrest'),
    resLevel: document.getElementById('resLevel'),
    resLevelTag: document.getElementById('resLevelTag'),
    resTitle: document.getElementById('resTitle'),
    resPoem: document.getElementById('resPoem'),

    purifyPanel: document.getElementById('purifyPanel'),
    btnPurify: document.getElementById('btnPurify'),

    resTopicTag: document.getElementById('resTopicTag'),
    resWhisper: document.getElementById('resWhisper'),
    resScores: document.getElementById('resScores'),
    resYiList: document.getElementById('resYiList'),
    resJiList: document.getElementById('resJiList'),
    resColorSwatch: document.getElementById('resColorSwatch'),
    resColorName: document.getElementById('resColorName'),
    resColorDesc: document.getElementById('resColorDesc'),
    resLuckyItem: document.getElementById('resLuckyItem'),

    microActionCard: document.getElementById('microActionCard'),
    microActionStatus: document.getElementById('microActionStatus'),
    btnMicroAction: document.getElementById('btnMicroAction'),
    resMicroAction: document.getElementById('resMicroAction'),
    microCheerText: document.getElementById('microCheerText'),

    btnBackShrine: document.getElementById('btnBackShrine'),
    btnCopyFortune: document.getElementById('btnCopyFortune'),
    btnRedrawQuick: document.getElementById('btnRedrawQuick'),

    sheetBackdrop: document.getElementById('sheetBackdrop'),
    btnCloseSheet: document.getElementById('btnCloseSheet'),
    btnTestRedraw: document.getElementById('btnTestRedraw'),
    btnTestUnlucky: document.getElementById('btnTestUnlucky'),
    btnEnableMotion: document.getElementById('btnEnableMotion'),
    motionBtnTitle: document.getElementById('motionBtnTitle'),
    motionBtnSub: document.getElementById('motionBtnSub'),
    btnSheetSound: document.getElementById('btnSheetSound'),
    sheetSoundTitle: document.getElementById('sheetSoundTitle'),
    historyCount: document.getElementById('historyCount'),
    historyList: document.getElementById('historyList'),

    toast: document.getElementById('toast')
  };

  // ==================== 状态管理 ====================
  const state = {
    selectedTopic: 'all',
    isAnimating: false,
    isCharging: false,
    chargeStart: 0,
    chargeRaf: null,
    soundInterval: null,
    motionEnabled: false,
    lastShakeAt: 0,
    forceUnluckyNext: false,
    currentRecord: null, // { dateKey, fortuneId, topic, purified, actionDone, drawnAt }
    toastTimer: null
  };

  // ==================== 日期与农历工具 ====================
  function getTodayKey() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  function formatDateHeader() {
    const now = new Date();
    const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const solar = (now.getMonth() + 1) + '月' + now.getDate() + '日 · ' + weekDays[now.getDay()];

    let lunarStr = '';
    try {
      const lunarFmt = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
        month: 'long',
        day: 'numeric'
      });
      const parts = lunarFmt.formatToParts(now);
      const monthPart = parts.find(function (p) { return p.type === 'month'; });
      const dayPart = parts.find(function (p) { return p.type === 'day'; });
      if (monthPart && dayPart) {
        const dayNum = parseInt(dayPart.value, 10);
        const lunarDayText = isNaN(dayNum) ? dayPart.value : toChineseLunarDay(dayNum);
        lunarStr = ' · 农历' + monthPart.value + lunarDayText;
      }
    } catch (e) {
      lunarStr = '';
    }

    return solar + lunarStr;
  }

  function toChineseLunarDay(day) {
    const digits = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
    if (day <= 10) return '初' + digits[day];
    if (day < 20) return '十' + digits[day - 10];
    if (day === 20) return '二十';
    if (day < 30) return '廿' + digits[day - 20];
    return '三十';
  }

  function getTimeGreeting() {
    const h = new Date().getHours();
    if (h >= 5 && h < 11) return '早安呀～ 趁着晨光温柔，静心摇一支今日御神签吧。';
    if (h >= 11 && h < 14) return '午安～ 忙完半天辛苦啦，抽支小签给下午充点温柔电吧。';
    if (h >= 14 && h < 18) return '午后好呀～ 树影慢慢晃，来听听小狐狸替你挑的今日签语吧。';
    if (h >= 18 && h < 22) return '傍晚好～ 点亮神社小暖灯，抽一支温柔的签陪你度过今晚吧。';
    return '夜深啦～ 还没睡的话，让小狐狸送你一支安心好梦签吧。';
  }

  // ==================== 本地存储 ====================
  function loadTodayRecord() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_TODAY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.dateKey === getTodayKey()) {
        return parsed;
      }
    } catch (e) {}
    return null;
  }

  function saveRecord(record) {
    if (record.dateKey === getTodayKey()) {
      try {
        localStorage.setItem(STORAGE_KEY_TODAY, JSON.stringify(record));
      } catch (e) {}
    }
    upsertHistory(record);
  }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_HISTORY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  function upsertHistory(record) {
    const list = loadHistory();
    const idx = list.findIndex(function (item) {
      return item.dateKey === record.dateKey && item.drawnAt === record.drawnAt;
    });
    if (idx >= 0) {
      list[idx] = record;
    } else {
      list.unshift(record);
    }
    try {
      localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(list.slice(0, 30)));
    } catch (e) {}
  }

  function findFortuneById(id) {
    return data.fortunes.find(function (f) { return f.id === id; }) || data.fortunes[0];
  }

  // ==================== 樱花瓣与金光粒子 Canvas 引擎 ====================
  const petals = (function () {
    const canvas = el.petalCanvas;
    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    const ambientList = [];
    const burstList = [];

    function resize() {
      const rect = el.appShell.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function createAmbientPetal(startY) {
      return {
        x: Math.random() * (width || 400),
        y: startY !== undefined ? startY : Math.random() * (height || 700),
        size: 4.5 + Math.random() * 4.5,
        vx: -0.25 + Math.random() * 0.55,
        vy: 0.32 + Math.random() * 0.42,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.025,
        swayPhase: Math.random() * Math.PI * 2,
        opacity: 0.25 + Math.random() * 0.32,
        color: Math.random() > 0.28 ? '#F3B8C5' : '#F6D992'
      };
    }

    function init() {
      resize();
      ambientList.length = 0;
      for (let i = 0; i < 14; i++) {
        ambientList.push(createAmbientPetal());
      }
      window.addEventListener('resize', resize);
      requestAnimationFrame(tick);
    }

    function burst(cx, cy, theme) {
      const count = theme === 'purify' ? 34 : 20;
      const palette = theme === 'purify'
        ? ['#F5C45B', '#F3B4C2', '#E8735B', '#FFE8A3']
        : ['#F3B8C5', '#EFC268', '#9BBE90', '#F8D6DD'];

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const speed = (theme === 'purify' ? 2.1 : 1.6) + Math.random() * 3.4;
        burstList.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2,
          size: 4 + Math.random() * 5,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.14,
          life: 1,
          decay: 0.015 + Math.random() * 0.014,
          shape: Math.random() > 0.45 ? 'petal' : 'spark',
          color: palette[Math.floor(Math.random() * palette.length)]
        });
      }
    }

    function drawPetalShape(x, y, size, rot, color, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.bezierCurveTo(size * 0.85, -size * 0.55, size * 0.75, size * 0.65, 0, size);
      ctx.bezierCurveTo(-size * 0.75, size * 0.65, -size * 0.85, -size * 0.55, 0, -size);
      ctx.fill();
      ctx.restore();
    }

    function drawSpark(x, y, size, rot, color, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.lineTo(Math.cos(a) * size, Math.sin(a) * size);
        ctx.lineTo(Math.cos(a + Math.PI / 4) * size * 0.32, Math.sin(a + Math.PI / 4) * size * 0.32);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function tick() {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < ambientList.length; i++) {
        const p = ambientList[i];
        p.swayPhase += 0.018;
        p.x += p.vx + Math.sin(p.swayPhase) * 0.35;
        p.y += p.vy;
        p.rot += p.vrot;

        if (p.y > height + 16) {
          ambientList[i] = createAmbientPetal(-14);
        } else if (p.x < -16) {
          p.x = width + 14;
        } else if (p.x > width + 16) {
          p.x = -14;
        }
        drawPetalShape(p.x, p.y, p.size, p.rot, p.color, p.opacity);
      }

      for (let j = burstList.length - 1; j >= 0; j--) {
        const b = burstList[j];
        b.x += b.vx;
        b.y += b.vy;
        b.vy += 0.055;
        b.vx *= 0.985;
        b.rot += b.vrot;
        b.life -= b.decay;
        if (b.life <= 0) {
          burstList.splice(j, 1);
          continue;
        }
        if (b.shape === 'spark') {
          drawSpark(b.x, b.y, b.size, b.rot, b.color, b.life);
        } else {
          drawPetalShape(b.x, b.y, b.size, b.rot, b.color, b.life);
        }
      }

      requestAnimationFrame(tick);
    }

    return { init: init, burst: burst };
  })();

  // ==================== UI 辅助 ====================
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      el.toast.classList.remove('show');
    }, 2300);
  }

  function vibrate(pattern) {
    if (navigator.vibrate) {
      try {
        navigator.vibrate(pattern);
      } catch (e) {}
    }
  }

  function syncSoundIcons() {
    const muted = audio.isMuted();
    el.iconSoundOn.classList.toggle('hidden', muted);
    el.iconSoundOff.classList.toggle('hidden', !muted);
    el.btnSound.classList.toggle('is-muted', muted);
    el.sheetSoundTitle.textContent = muted ? '神社音效：已静音' : '神社音效：已开启';
  }

  function renderTopics() {
    el.topicPills.innerHTML = '';
    data.topics.forEach(function (topic) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'topic-pill' + (topic.id === state.selectedTopic ? ' active' : '');
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', topic.id === state.selectedTopic ? 'true' : 'false');
      btn.innerHTML = '<span aria-hidden="true">' + topic.icon + '</span><span>' + topic.label + '</span>';
      btn.addEventListener('click', function () {
        if (state.isAnimating) return;
        audio.playSoftTap();
        state.selectedTopic = topic.id;
        renderTopics();
        el.foxGreeting.textContent = '「' + topic.label + '」' + topic.hint + '，准备好了就摇筒吧～';
      });
      el.topicPills.appendChild(btn);
    });
  }

  function refreshTodayShortcut() {
    const todayRec = loadTodayRecord();
    if (todayRec) {
      const f = findFortuneById(todayRec.fortuneId);
      const levelLabel = (f.isUnlucky && todayRec.purified) ? f.purified.newLevel : f.level;
      el.todayShortcutText.textContent = '今日已抽「' + levelLabel + ' · ' + f.numberText + '」，点击重温 →';
      el.btnViewToday.classList.remove('hidden');
    } else {
      el.btnViewToday.classList.add('hidden');
    }
  }

  function switchView(target) {
    const toFortune = target === 'fortune';
    el.viewShrine.classList.toggle('active', !toFortune);
    el.viewFortune.classList.toggle('active', toFortune);
    el.viewShrine.setAttribute('aria-hidden', toFortune ? 'true' : 'false');
    el.viewFortune.setAttribute('aria-hidden', toFortune ? 'false' : 'true');
    if (toFortune) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      resetCylinderVisuals();
      refreshTodayShortcut();
    }
  }

  // ==================== 抽签算法（温和心境加权 + 彩蛋试抽支持） ====================
  function pickFortune(topicId, forceUnlucky) {
    if (forceUnlucky) {
      const unluckies = data.fortunes.filter(function (f) { return f.isUnlucky; });
      return unluckies[Math.floor(Math.random() * unluckies.length)];
    }

    // 尽量避免连续两次抽到完全同一支签
    const lastId = state.currentRecord ? state.currentRecord.fortuneId : null;
    const pool = [];
    data.fortunes.forEach(function (f) {
      if (f.id === lastId) return;
      const weight = (topicId !== 'all' && f.topics.indexOf(topicId) >= 0) ? 3 : 1;
      for (let i = 0; i < weight; i++) {
        pool.push(f);
      }
    });
    return pool[Math.floor(Math.random() * pool.length)] || data.fortunes[0];
  }

  // ==================== 摇签仪式核心动效 ====================
  function setChargeProgress(ratio) {
    const clamped = Math.min(1, Math.max(0, ratio));
    el.chargeRingFill.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - clamped));
  }

  function resetCylinderVisuals() {
    state.isAnimating = false;
    state.isCharging = false;
    cancelAnimationFrame(state.chargeRaf);
    clearInterval(state.soundInterval);
    el.shrineStage.classList.remove('is-charging', 'is-shaking');
    el.cylinderWrap.classList.remove('shaking', 'emerging');
    el.btnDraw.classList.remove('is-pressing');
    el.btnDraw.disabled = false;
    el.btnDrawLabel.textContent = state.forceUnluckyNext
      ? '摇出「逆风签」体验化煞'
      : '长按摇签 · 或轻点抽签';
    setChargeProgress(0);
  }

  function startHoldCharge(e) {
    if (state.isAnimating) return;
    if (e && e.button !== undefined && e.button !== 0) return;

    state.isCharging = true;
    state.chargeStart = performance.now();
    el.shrineStage.classList.add('is-charging', 'is-shaking');
    el.cylinderWrap.classList.add('shaking');
    el.btnDraw.classList.add('is-pressing');
    el.btnDrawLabel.textContent = '哗啦哗啦… 摇签祈愿中';
    el.foxGreeting.textContent = '摇呀摇～ 听，竹签正在挑选今天最适合你的那一支呢！';

    audio.playShakeTick(0.6);
    vibrate(18);

    clearInterval(state.soundInterval);
    state.soundInterval = setInterval(function () {
      const elapsed = performance.now() - state.chargeStart;
      const ratio = Math.min(1, elapsed / 1050);
      audio.playShakeTick(0.45 + ratio * 0.55);
      vibrate(14);
    }, 175);

    function stepCharge(now) {
      if (!state.isCharging) return;
      const ratio = Math.min(1, (now - state.chargeStart) / 1050);
      setChargeProgress(ratio);
      if (ratio >= 1) {
        state.isCharging = false;
        clearInterval(state.soundInterval);
        completeShakeAndEmerge();
        return;
      }
      state.chargeRaf = requestAnimationFrame(stepCharge);
    }

    state.chargeRaf = requestAnimationFrame(stepCharge);
  }

  function endHoldCharge() {
    if (!state.isCharging || state.isAnimating) return;
    const heldMs = performance.now() - state.chargeStart;
    state.isCharging = false;
    cancelAnimationFrame(state.chargeRaf);
    clearInterval(state.soundInterval);

    // 轻点（< 320ms）自动补足一段顺滑的摇签动画，零门槛！
    if (heldMs < 320) {
      runAutoShakeSequence(heldMs);
    } else if (heldMs >= 650) {
      // 长按超过 65% 也直接优雅出签
      setChargeProgress(1);
      completeShakeAndEmerge();
    } else {
      // 中途太早松手也顺滑补满，绝不让用户困惑
      runAutoShakeSequence(heldMs);
    }
  }

  function runAutoShakeSequence(alreadyElapsed) {
    if (state.isAnimating) return;
    state.isAnimating = true;
    el.btnDraw.disabled = true;
    el.shrineStage.classList.add('is-charging', 'is-shaking');
    el.cylinderWrap.classList.add('shaking');
    el.btnDrawLabel.textContent = '哗啦哗啦… 诚心摇签中';
    el.foxGreeting.textContent = '摇呀摇～ 小狐狸正在帮你倾听今天的风声…';

    const totalMs = 1100;
    const startOffset = Math.min(alreadyElapsed || 0, 350);
    const startTs = performance.now() - startOffset;

    audio.playShakeTick(0.75);
    vibrate([16, 40, 18]);

    clearInterval(state.soundInterval);
    state.soundInterval = setInterval(function () {
      audio.playShakeTick(0.7 + Math.random() * 0.25);
      vibrate(14);
    }, 170);

    function stepAuto(now) {
      const ratio = Math.min(1, (now - startTs) / totalMs);
      setChargeProgress(ratio);
      if (ratio >= 1) {
        clearInterval(state.soundInterval);
        completeShakeAndEmerge(true);
        return;
      }
      state.chargeRaf = requestAnimationFrame(stepAuto);
    }
    state.chargeRaf = requestAnimationFrame(stepAuto);
  }

  function completeShakeAndEmerge(alreadyLocked) {
    if (!alreadyLocked && state.isAnimating) return;
    state.isAnimating = true;
    el.btnDraw.disabled = true;
    el.btnDraw.classList.remove('is-pressing');

    const picked = pickFortune(state.selectedTopic, state.forceUnluckyNext);
    state.forceUnluckyNext = false;

    const record = {
      dateKey: getTodayKey(),
      fortuneId: picked.id,
      topic: state.selectedTopic,
      purified: false,
      actionDone: false,
      drawnAt: Date.now()
    };
    state.currentRecord = record;
    saveRecord(record);

    // 停止摇晃，木筒倾斜，竹签缓缓飞出 + 金铃清音 + 樱花粒子绽放
    el.cylinderWrap.classList.remove('shaking');
    el.shrineStage.classList.remove('is-shaking');
    el.emergingStickNum.textContent = picked.numberText;
    el.cylinderWrap.classList.add('emerging');
    el.btnDrawLabel.textContent = '出签啦 · ' + picked.numberText;
    el.foxGreeting.textContent = '叮铃！是「' + picked.numberText + '」，小狐狸这就帮你展开签文～';

    audio.playStickEmerge();
    vibrate([22, 35, 32]);

    const shellRect = el.appShell.getBoundingClientRect();
    const cylRect = el.cylinderWrap.getBoundingClientRect();
    petals.burst(
      cylRect.left - shellRect.left + cylRect.width * 0.5,
      cylRect.top - shellRect.top + 28,
      'emerge'
    );

    setTimeout(function () {
      audio.playPaperUnfold();
      renderFortuneCard(record, false);
      switchView('fortune');
      resetCylinderVisuals();
    }, 980);
  }

  // ==================== 渲染御神签卡片 ====================
  function getCrestClass(fortune, purified) {
    if (fortune.isUnlucky) {
      return purified ? 'level-purified' : 'level-unlucky';
    }
    if (fortune.level === '大吉') return 'level-daikichi';
    if (fortune.level === '中吉') return 'level-chukichi';
    if (fortune.level === '小吉') return 'level-shokichi';
    if (fortune.level === '吉') return 'level-kichi';
    return 'level-suekichi';
  }

  function renderFortuneCard(record, animateStamp) {
    const f = findFortuneById(record.fortuneId);
    const isUnluckyRaw = Boolean(f.isUnlucky);
    const isPurified = isUnluckyRaw && Boolean(record.purified);
    const activeData = isPurified ? f.purified : null;

    // 纸张氛围样式
    el.fortunePaper.classList.toggle('is-unlucky', isUnluckyRaw && !isPurified);
    el.fortunePaper.classList.toggle('is-purified', isPurified);

    // 御守水彩印章状态
    el.omamoriStamp.classList.remove('stamped', 'stamped-static');
    if (isPurified) {
      el.omamoriStamp.classList.add(animateStamp ? 'stamped' : 'stamped-static');
    }

    // 签号与吉凶印章
    el.resNumber.textContent = f.numberText;
    el.resLuckCrest.className = 'luck-crest ' + getCrestClass(f, isPurified);
    el.resLevel.textContent = isPurified ? activeData.newLevel : f.level;
    el.resLevelTag.textContent = isPurified ? activeData.newLevelTag : f.levelTag;

    // 标题与签诗
    el.resTitle.textContent = isPurified ? activeData.blessingTitle : f.title;
    el.resPoem.textContent = isPurified ? activeData.blessingPoem : f.poem;

    // 下签化煞互动面板（仅未化煞的下签显示）
    el.purifyPanel.classList.toggle('hidden', !(isUnluckyRaw && !isPurified));

    // 小狐狸解签
    const topicObj = data.topics.find(function (t) { return t.id === record.topic; }) || data.topics[0];
    el.resTopicTag.textContent = topicObj.label;
    el.resWhisper.textContent = isPurified ? activeData.blessingText : f.foxWhisper;

    // 四维小运势
    const scores = isPurified ? activeData.newScores : f.scores;
    const scoreLabels = [
      { key: 'mood', name: '心情' },
      { key: 'wealth', name: '搞钱' },
      { key: 'social', name: '人际' },
      { key: 'energy', name: '精力' }
    ];
    el.resScores.innerHTML = scoreLabels.map(function (item) {
      const val = scores[item.key] || 3;
      let dots = '';
      for (let i = 1; i <= 5; i++) {
        dots += '<span class="score-dot' + (i <= val ? ' filled' : '') + '"></span>';
      }
      return '<div class="score-item"><span class="score-name">' + item.name + '</span><div class="score-dots" aria-label="' + item.name + val + '分">' + dots + '</div></div>';
    }).join('');

    // 今日宜忌
    el.resYiList.innerHTML = f.yi.map(function (txt) { return '<li>' + txt + '</li>'; }).join('');
    el.resJiList.innerHTML = f.ji.map(function (txt) { return '<li>' + txt + '</li>'; }).join('');

    // 幸运色与幸运小物
    const colorObj = isPurified ? activeData.luckyColor : f.luckyColor;
    el.resColorSwatch.style.backgroundColor = colorObj.hex;
    el.resColorName.textContent = colorObj.name;
    el.resColorDesc.textContent = colorObj.desc;
    el.resLuckyItem.textContent = f.luckyItem;

    // 5 分钟转运小行动
    const actionText = isPurified ? activeData.newAction : f.microAction;
    el.resMicroAction.textContent = actionText;
    syncMicroActionUI(Boolean(record.actionDone));
  }

  function syncMicroActionUI(done) {
    el.microActionCard.classList.toggle('is-done', done);
    el.btnMicroAction.setAttribute('aria-pressed', done ? 'true' : 'false');
    el.microActionStatus.textContent = done ? '已完成 · 好运 +1' : '点一下打卡';
    el.microCheerText.classList.toggle('hidden', !done);
  }

  // ==================== 彩蛋仪式：贴上小狐转运符 · 一键化煞 ====================
  function triggerPurification() {
    if (!state.currentRecord) return;
    const f = findFortuneById(state.currentRecord.fortuneId);
    if (!f.isUnlucky || state.currentRecord.purified) return;

    audio.playPurifyMagic();
    vibrate([30, 45, 55]);

    // 暖阳光波绽放
    el.purifyGlowWave.classList.remove('burst');
    void el.purifyGlowWave.offsetWidth;
    el.purifyGlowWave.classList.add('burst');

    // 樱花与金粉爆发
    const shellRect = el.appShell.getBoundingClientRect();
    const paperRect = el.fortunePaper.getBoundingClientRect();
    petals.burst(
      paperRect.left - shellRect.left + paperRect.width * 0.72,
      paperRect.top - shellRect.top + 88,
      'purify'
    );

    state.currentRecord.purified = true;
    state.currentRecord.actionDone = false;
    saveRecord(state.currentRecord);

    renderFortuneCard(state.currentRecord, true);
    showToast('转运符已贴好，乌云散尽、逢凶化吉啦 ✨');
  }

  // ==================== 勾选 5 分钟转运微动作 ====================
  function toggleMicroAction() {
    if (!state.currentRecord) return;
    const nextDone = !state.currentRecord.actionDone;
    state.currentRecord.actionDone = nextDone;
    saveRecord(state.currentRecord);
    syncMicroActionUI(nextDone);

    if (nextDone) {
      audio.playActionCheck();
      vibrate(20);
      const shellRect = el.appShell.getBoundingClientRect();
      const cardRect = el.microActionCard.getBoundingClientRect();
      petals.burst(
        cardRect.left - shellRect.left + cardRect.width * 0.45,
        cardRect.top - shellRect.top + 24,
        'emerge'
      );
      showToast('完成今日转运小行动，小好运 +1 ✿');
    } else {
      audio.playSoftTap();
    }
  }

  // ==================== 复制今日签文（方便发朋友圈/微信） ====================
  function copyFortuneText() {
    if (!state.currentRecord) return;
    const f = findFortuneById(state.currentRecord.fortuneId);
    const purified = Boolean(f.isUnlucky && state.currentRecord.purified);
    const level = purified ? f.purified.newLevel + '（' + f.purified.newLevelTag + '）' : f.level + ' · ' + f.levelTag;
    const title = purified ? f.purified.blessingTitle : f.title;
    const poem = (purified ? f.purified.blessingPoem : f.poem).replace(/\n/g, ' ');
    const colorObj = purified ? f.purified.luckyColor : f.luckyColor;
    const action = purified ? f.purified.newAction : f.microAction;

    const text = [
      '🦊 小狐日签 · ' + state.currentRecord.dateKey,
      '【' + f.numberText + ' · ' + level + '】' + title,
      '“' + poem + '”',
      '✦ 今日宜：' + f.yi.join('、'),
      '✦ 今日忌：' + f.ji.join('、'),
      '✦ 幸运色：' + colorObj.name + ' ｜ 幸运小物：' + f.luckyItem,
      '✦ 5 分钟转运小行动：' + action
    ].join('\n');

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        audio.playSoftTap();
        showToast('已复制今日签文，去分享好运吧 ✿');
      }).catch(function () {
        fallbackCopy(text);
      });
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      audio.playSoftTap();
      showToast('已复制今日签文，去分享好运吧 ✿');
    } catch (e) {
      showToast('复制失败，请手动截屏保存哦');
    }
    document.body.removeChild(ta);
  }

  // ==================== 底部抽屉：试抽箱 & 历史签簿 ====================
  function openSheet() {
    audio.playSoftTap();
    renderHistoryList();
    syncSoundIcons();
    el.sheetBackdrop.classList.remove('hidden');
    el.sheetBackdrop.setAttribute('aria-hidden', 'false');
  }

  function closeSheet() {
    el.sheetBackdrop.classList.add('hidden');
    el.sheetBackdrop.setAttribute('aria-hidden', 'true');
  }

  function renderHistoryList() {
    const list = loadHistory();
    el.historyCount.textContent = list.length + ' 支';
    if (!list.length) {
      el.historyList.innerHTML = '<div class="history-empty">还没有抽过签呢，快回到神社摇出第一支签吧 ✿</div>';
      return;
    }

    el.historyList.innerHTML = '';
    list.slice(0, 12).forEach(function (rec) {
      const f = findFortuneById(rec.fortuneId);
      const isPurified = Boolean(f.isUnlucky && rec.purified);
      const badgeClass = isPurified ? 'purified' : (f.isUnlucky ? 'unlucky' : '');
      const levelText = isPurified ? '转吉' : f.level;
      const titleText = isPurified ? f.purified.blessingTitle : f.title;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'history-item';
      btn.innerHTML =
        '<span class="history-badge ' + badgeClass + '">' + levelText + '</span>' +
        '<div class="history-info">' +
          '<strong>' + f.numberText + ' · ' + titleText + '</strong>' +
          '<span>' + rec.dateKey + (rec.actionDone ? ' · 已打卡小行动' : '') + '</span>' +
        '</div>';

      btn.addEventListener('click', function () {
        audio.playPaperUnfold();
        state.currentRecord = rec;
        renderFortuneCard(rec, false);
        el.fortunePaper.style.animation = 'none';
        void el.fortunePaper.offsetWidth;
        el.fortunePaper.style.animation = '';
        closeSheet();
        switchView('fortune');
      });

      el.historyList.appendChild(btn);
    });
  }

  // ==================== 手机真·摇一摇传感器 ====================
  function handleDeviceMotion(event) {
    if (!state.motionEnabled || state.isAnimating || !el.viewShrine.classList.contains('active')) {
      return;
    }
    const acc = event.accelerationIncludingGravity;
    if (!acc) return;
    const magnitude = Math.sqrt(
      (acc.x || 0) * (acc.x || 0) +
      (acc.y || 0) * (acc.y || 0) +
      (acc.z || 0) * (acc.z || 0)
    );
    const now = Date.now();
    if (magnitude > 21 && now - state.lastShakeAt > 1800) {
      state.lastShakeAt = now;
      runAutoShakeSequence(0);
    }
  }

  function enableDeviceShake() {
    if (typeof DeviceMotionEvent === 'undefined') {
      showToast('当前设备浏览器不支持重力感应，可以直接长按签筒哦');
      return;
    }

    function activate() {
      if (!state.motionEnabled) {
        window.addEventListener('devicemotion', handleDeviceMotion);
        state.motionEnabled = true;
      }
      el.motionBtnTitle.textContent = '手机摇一摇：已开启';
      el.motionBtnSub.textContent = '回到签筒页轻轻晃动手机即可抽签';
      showToast('摇一摇已开启！晃动手机就能抽签啦 📱');
      closeSheet();
    }

    if (typeof DeviceMotionEvent.requestPermission === 'function') {
      DeviceMotionEvent.requestPermission().then(function (perm) {
        if (perm === 'granted') {
          activate();
        } else {
          showToast('未获得感应器权限，依然可以长按签筒抽签哦');
        }
      }).catch(function () {
        showToast('需要 HTTPS 环境下才能使用 iOS 摇一摇感应哦');
      });
    } else {
      activate();
    }
  }

  // ==================== 事件绑定 ====================
  function bindEvents() {
    // 顶部音效与试抽箱
    el.btnSound.addEventListener('click', function () {
      const muted = audio.toggleMute();
      syncSoundIcons();
      showToast(muted ? '已切换为静音模式' : '已开启神社竹签与金铃音效 🔔');
    });

    el.btnToolbox.addEventListener('click', openSheet);
    el.btnCloseSheet.addEventListener('click', closeSheet);
    el.sheetBackdrop.addEventListener('click', function (e) {
      if (e.target === el.sheetBackdrop) closeSheet();
    });

    // 签筒与大按钮均支持长按蓄力 + 轻点自动摇签
    [el.btnDraw, el.cylinderWrap].forEach(function (target) {
      target.addEventListener('pointerdown', startHoldCharge);
      target.addEventListener('pointerup', endHoldCharge);
      target.addEventListener('pointerleave', function () {
        if (state.isCharging) endHoldCharge();
      });
      target.addEventListener('pointercancel', function () {
        if (state.isCharging) endHoldCharge();
      });
    });

    // 键盘回车/空格无障碍抽签
    [el.cylinderWrap, el.btnDraw].forEach(function (target) {
      target.addEventListener('keydown', function (e) {
        if ((e.key === 'Enter' || e.key === ' ') && !state.isAnimating) {
          e.preventDefault();
          runAutoShakeSequence(0);
        }
      });
    });

    // 查看今日已抽签文
    el.btnViewToday.addEventListener('click', function () {
      const rec = loadTodayRecord();
      if (!rec) return;
      audio.playPaperUnfold();
      state.currentRecord = rec;
      renderFortuneCard(rec, false);
      switchView('fortune');
    });

    // 化煞贴转运符彩蛋
    el.btnPurify.addEventListener('click', triggerPurification);

    // 5 分钟转运微动作打卡
    el.btnMicroAction.addEventListener('click', toggleMicroAction);

    // 结果页底部按钮
    el.btnBackShrine.addEventListener('click', function () {
      audio.playSoftTap();
      switchView('shrine');
    });

    el.btnCopyFortune.addEventListener('click', copyFortuneText);

    el.btnRedrawQuick.addEventListener('click', function () {
      audio.playSoftTap();
      switchView('shrine');
      setTimeout(function () {
        runAutoShakeSequence(0);
      }, 220);
    });

    // 试抽箱按钮
    el.btnTestRedraw.addEventListener('click', function () {
      state.forceUnluckyNext = false;
      closeSheet();
      switchView('shrine');
      setTimeout(function () {
        runAutoShakeSequence(0);
      }, 200);
    });

    el.btnTestUnlucky.addEventListener('click', function () {
      state.forceUnluckyNext = true;
      closeSheet();
      switchView('shrine');
      el.foxGreeting.textContent = '已为你准备好一支「逆风签」，快摇一摇体验小狐转运符一键化煞吧！';
      el.btnDrawLabel.textContent = '摇出「逆风签」体验化煞';
      setTimeout(function () {
        runAutoShakeSequence(0);
      }, 260);
    });

    el.btnEnableMotion.addEventListener('click', enableDeviceShake);

    el.btnSheetSound.addEventListener('click', function () {
      const muted = audio.toggleMute();
      syncSoundIcons();
      showToast(muted ? '已静音' : '音效已开启 🔔');
    });
  }

  // ==================== PWA Service Worker 注册 ====================
  function registerServiceWorker() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    }
  }

  // ==================== 启动初始化 ====================
  function init() {
    el.dateSubtitle.textContent = formatDateHeader();
    el.foxGreeting.textContent = getTimeGreeting();
    el.chargeRingFill.style.strokeDasharray = String(RING_CIRCUMFERENCE);
    el.chargeRingFill.style.strokeDashoffset = String(RING_CIRCUMFERENCE);

    syncSoundIcons();
    renderTopics();
    refreshTodayShortcut();
    bindEvents();
    petals.init();
    registerServiceWorker();

    // 若非 iOS 需权限环境且支持 devicemotion，静默准备好摇一摇监听
    if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission !== 'function') {
      window.addEventListener('devicemotion', handleDeviceMotion);
      state.motionEnabled = true;
      el.motionBtnTitle.textContent = '手机摇一摇：已就绪';
      el.motionBtnSub.textContent = '直接晃动手机即可物理摇出竹签';
    }
  }

  init();
})();
