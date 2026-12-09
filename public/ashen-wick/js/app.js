// 《烬烛契约 · THE ASHEN WICK》V2.0 网页版主控制器（全部 9 个界面 + 拖拽/键盘交互 + 存档记录）
(function () {
  const DATA = window.ASHEN_DATA;
  const E = window.AshenEngine;
  const { VFXLayer, candleMarkup } = window.AshenVFX;

  const KEYWORDS = {
    '灼痕': '【灼痕】玩家回合结束时对敌人造成等同层数的火焰伤害，随后层数减少 1/3。',
    '流血': '【流血】敌人行动前立即失去等同层数的生命，随后层数减半。',
    '窥秘': '【窥秘】当前侵蚀度 ≥ 40 时激活额外特效，且基础伤害 +25%。',
    '临渊': '【临渊】当前侵蚀度 ≥ 75 时激活，基础伤害 +50% 并每回合多抽 1 张牌。',
    '回响': '【回响】本牌效果立即额外触发 1 次，无需二次消耗烛火与生命。',
    '消耗': '【消耗】打出后本场战斗移出循环，进入消耗堆。',
    '穿刺': '【穿刺】无视敌人护盾直接扣除生命值。',
    '虚弱': '【虚弱】目标造成的攻击伤害降低 25%。',
    '脆弱': '【脆弱】目标受到的攻击伤害提高 35%。',
    '仪式': '【仪式】打出后生效整场战斗，随后移出牌组循环。',
  };
  const TYPE_LABELS = { attack: '攻击', skill: '技能', ritual: '仪式', curse: '诅咒' };
  const STORAGE_KEY = 'ashen-wick-v2-records';

  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  function formatRichDesc(text) {
    const safe = esc(text);
    const re = /(【灼痕】|【流血】|【窥秘[^】]*】|【临渊[^】]*】|【回响】|【消耗】|【仪式】|【诅咒】|【虚弱】|【脆弱】|护盾|侵蚀|烛火|穿刺|\d+%?)/g;
    return safe.replace(re, tok => {
      if (tok.startsWith('【灼痕')) return `<span class="kw-scorch">${tok}</span>`;
      if (tok.startsWith('【流血')) return `<span class="kw-bleed">${tok}</span>`;
      if (tok.startsWith('【窥秘') || tok.startsWith('【临渊') || tok === '侵蚀') return `<span class="kw-dread">${tok}</span>`;
      if (tok === '护盾') return `<span class="kw-ward">${tok}</span>`;
      if (tok === '【回响】' || tok === '烛火') return `<span class="kw-gold">${tok}</span>`;
      if (/^\d/.test(tok)) return `<span class="kw-num">${tok}</span>`;
      return `<span class="kw-meta">${tok}</span>`;
    });
  }

  function loadRecords() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch { return {}; }
  }
  function saveRecords(rec) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(rec)); } catch {}
  }

  class AshenWickApp {
    constructor() {
      this.shell = document.getElementById('game-shell');
      this.topBar = document.getElementById('top-bar');
      this.root = document.getElementById('screen-root');
      this.modalRoot = document.getElementById('modal-root');
      this.tooltipBox = document.getElementById('tooltip-box');
      this.bannerEl = document.getElementById('banner-toast');
      this.darkOverlay = document.getElementById('dark-candle-overlay');
      this.bossAura = document.getElementById('boss-aura-overlay');
      this.dreadVig = document.getElementById('vignette-dread');
      this.flashEl = document.getElementById('screen-flash');

      this.audio = new window.WebAudioEngine();
      this.vfx = new VFXLayer(document.getElementById('vfx-canvas'));

      this.screen = 'title';
      this.run = null;
      this.combat = null;
      this.shopInv = null;
      this.curEvent = null;
      this.eventOutcome = null;
      this.sanctuaryDone = null;
      this.rewardData = null;
      this.gameOverWin = false;

      // 战斗交互状态
      this.selectedCardIdx = -1;
      this.dragging = false;
      this.hoveredEnemyUid = null;
      this.enemyActionRunning = false;
      this._bannerTimer = null;
      this._endCheckTimer = null;

      this._bindGlobalEvents();
      this._startLoop();
      this.goTitle();
    }

    _bindGlobalEvents() {
      const unlockOnce = () => this.audio.unlock();
      window.addEventListener('pointerdown', unlockOnce, { passive: true });
      window.addEventListener('keydown', e => {
        this.audio.unlock();
        if (!this.modalRoot.hidden) {
          if (e.key === 'Escape') { this.audio.play('click'); this.closeModal(); }
          return;
        }
        if (this.screen === 'class_select' && e.key === 'Escape') {
          this.goTitle(); return;
        }
        if (this.screen === 'combat' && this.combat && this.combat.phase === 'player') {
          if (e.key === 'Escape') { this.cancelSelection(); return; }
          if (e.key === 'e' || e.key === 'E' || e.key === ' ') {
            e.preventDefault(); this.onEndTurn(); return;
          }
          if (e.key >= '1' && e.key <= '9') {
            const idx = parseInt(e.key, 10) - 1;
            if (idx < this.combat.hand.length) {
              const card = this.combat.hand[idx];
              if (this.combat.canPlayCard(card)) {
                if (this.selectedCardIdx === idx || card.target !== 'enemy') {
                  this.tryPlayCard(idx, null);
                } else {
                  this.selectedCardIdx = idx;
                  this.audio.play('card_hover');
                  this.renderCombat();
                }
              }
            }
          }
        }
      });

      window.addEventListener('contextmenu', e => {
        if (this.screen === 'combat' && this.selectedCardIdx >= 0) {
          e.preventDefault(); this.cancelSelection();
        }
      });

      window.addEventListener('pointermove', e => {
        if (this.screen !== 'combat' || !this.combat) return;
        // 检测悬停敌人用于迷雾意图窥破与贝塞尔瞄准吸附
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const enemyEl = el ? el.closest('.enemy-unit') : null;
        const uid = enemyEl ? Number(enemyEl.dataset.uid) : null;
        if (uid !== this.hoveredEnemyUid) {
          this.hoveredEnemyUid = uid;
          this._refreshEnemyHoverClasses();
        }
        // 更新贝塞尔瞄准线终点
        if (this.selectedCardIdx >= 0 && this.selectedCardIdx < this.combat.hand.length) {
          const card = this.combat.hand[this.selectedCardIdx];
          if (card.target === 'enemy') {
            const start = this._cardCenter(this.selectedCardIdx);
            let ex = e.clientX, ey = e.clientY;
            if (uid) {
              const ec = this._enemyCenter(uid);
              if (ec) { ex = ec.x; ey = ec.y; }
            }
            if (start) this.vfx.arrow = { sx: start.x, sy: start.y - 60, ex, ey, color: '#ff525c' };
          }
        }
      });

      window.addEventListener('pointerup', e => {
        if (!this.dragging || this.screen !== 'combat' || !this.combat) return;
        this.dragging = false;
        const dropHint = this.root.querySelector('.play-drop-hint');
        if (dropHint) dropHint.classList.remove('is-active');
        if (this.selectedCardIdx < 0 || this.selectedCardIdx >= this.combat.hand.length) return;
        const card = this.combat.hand[this.selectedCardIdx];
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const enemyEl = el ? el.closest('.enemy-unit') : null;

        if (card.target === 'enemy') {
          if (enemyEl) {
            const target = this.combat.enemies.find(en => en.uid === Number(enemyEl.dataset.uid));
            this.tryPlayCard(this.selectedCardIdx, target);
          } else if (e.clientY < window.innerHeight * 0.62 && this.combat.aliveEnemies().length === 1) {
            this.tryPlayCard(this.selectedCardIdx, this.combat.aliveEnemies()[0]);
          }
        } else if (e.clientY < window.innerHeight * 0.68) {
          this.tryPlayCard(this.selectedCardIdx, null);
        }
      });
    }

    _startLoop() {
      let last = performance.now();
      const tick = now => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        this._syncCandleSpot();
        this.vfx.update(dt);
        this.vfx.render();
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }

    _syncCandleSpot() {
      const el = this.root.querySelector('.soul-candle');
      if (!el) { this.vfx.candleSpot = null; return; }
      const r = el.getBoundingClientRect();
      const now = this.screen === 'combat' && this.combat ? this.combat.candle : 3;
      const max = this.screen === 'combat' && this.combat ? this.combat.candleMax : 3;
      this.vfx.candleSpot = { x: r.left + r.width * 0.5, y: r.top + 52, now, max };
    }

    // ==================== Tooltip & Banner ====================
    showTooltip(title, lines, x, y, color = '#fcde98') {
      this.tooltipBox.style.setProperty('--tt-c', color);
      this.tooltipBox.innerHTML = `<div class="tt-title">${esc(title)}</div>${lines.map(l => `<div class="tt-line">${esc(l)}</div>`).join('')}`;
      this.tooltipBox.hidden = false;
      const w = this.tooltipBox.offsetWidth || 280, h = this.tooltipBox.offsetHeight || 110;
      let tx = x + 16, ty = y + 14;
      if (tx + w > window.innerWidth - 12) tx = x - w - 16;
      if (ty + h > window.innerHeight - 12) ty = window.innerHeight - h - 12;
      this.tooltipBox.style.left = `${Math.max(12, tx)}px`;
      this.tooltipBox.style.top = `${Math.max(58, ty)}px`;
    }
    hideTooltip() { this.tooltipBox.hidden = true; }

    showCardKeywords(card, e) {
      const desc = E.cardDisplayDesc(card);
      const matched = Object.entries(KEYWORDS).filter(([k]) => desc.includes(k)).map(([, v]) => v);
      if (matched.length) this.showTooltip(`${E.cardDisplayName(card)} · 词条说明`, matched, e.clientX, e.clientY, '#fcde98');
    }

    showBanner(title, sub = '', ms = 1800) {
      this.bannerEl.querySelector('.banner-title').textContent = title;
      this.bannerEl.querySelector('.banner-sub').textContent = sub;
      this.bannerEl.hidden = false;
      clearTimeout(this._bannerTimer);
      this._bannerTimer = setTimeout(() => { this.bannerEl.hidden = true; }, ms);
    }

    triggerShake() {
      this.shell.classList.remove('is-shaking');
      void this.shell.offsetWidth;
      this.shell.classList.add('is-shaking');
    }

    triggerFlash(color) {
      this.flashEl.style.background = color;
      this.flashEl.style.opacity = '1';
      requestAnimationFrame(() => { this.flashEl.style.opacity = '0'; });
    }

    // ==================== 顶栏与光影氛围更新 ====================
    updateAtmosphere() {
      const dread = (this.screen === 'combat' && this.combat) ? this.combat.dread : (this.run ? this.run.dread : (this.screen === 'title' ? 42 : 0));
      this.vfx.dread = dread;

      if (this.screen === 'combat' && this.combat) {
        const ratio = this.combat.candle / Math.max(1, this.combat.candleMax);
        this.darkOverlay.style.opacity = String(Math.max(0.08, 0.34 - 0.24 * Math.min(1, ratio)));
        const bossP2 = this.combat.enemies.some(e => e.isBoss && e.phase === 2);
        this.bossAura.classList.toggle('is-active', bossP2);
        this.audio.setTension(Math.min(1, (dread / 95) * 0.72 + (bossP2 ? 0.45 : 0) + (this.combat.isBoss ? 0.18 : 0)));
      } else {
        this.darkOverlay.style.opacity = this.screen === 'title' ? '0.16' : '0.45';
        this.bossAura.classList.remove('is-active');
        this.audio.setTension(dread >= 40 ? 0.28 : 0.12);
      }

      if (dread >= 40 && this.screen === 'combat') {
        this.dreadVig.style.opacity = String(Math.min(0.88, 0.28 + ((dread - 40) / 60) * 0.56));
        this.dreadVig.classList.toggle('is-pulse', dread >= 75);
      } else {
        this.dreadVig.style.opacity = '0';
        this.dreadVig.classList.remove('is-pulse');
      }
    }

    renderTopBar() {
      const show = this.run && !['title', 'class_select', 'gameover'].includes(this.screen);
      this.topBar.hidden = !show;
      if (!show) return;

      const inCombat = this.screen === 'combat' && this.combat;
      const dread = inCombat ? this.combat.dread : this.run.dread;
      const stateName = dread >= 75 ? '临渊' : dread >= 40 ? '窥秘' : '清醒';
      const dCol = dread >= 75 ? '#ff6670' : dread >= 40 ? '#d89eff' : '#d6cee0';
      const fillCol = dread >= 75 ? '#ff5464' : dread >= 40 ? '#c678ff' : '#d8ae66';

      const vialsHtml = Array.from({ length: E.CONST.MAX_VIALS }, (_, i) => {
        const v = this.run.vials[i];
        if (!v) return `<div class="vial-slot is-empty" title="空魂瓶槽"></div>`;
        const usable = inCombat && this.combat.phase === 'player';
        return `<button type="button" class="vial-slot ${usable ? 'is-usable' : ''}" data-vial="${i}" style="--vial-c:${v.color}">${esc(v.short)}</button>`;
      }).join('');

      const relicsHtml = this.run.relics.map((r, i) =>
        `<div class="relic-badge" data-relic="${i}" style="border-color:${r.color};color:${r.color}">${esc(r.icon_char)}</div>`
      ).join('');

      this.topBar.innerHTML = `
        <div class="tb-left">
          <div class="tb-stat" style="color:${this.run.hp <= this.run.maxHp * 0.35 ? '#ff6670' : '#f8f2e8'}"><span class="hp-dot"></span>${this.run.hp}/${this.run.maxHp}</div>
          <div class="dread-widget">
            <div class="dread-label" style="color:${dCol}">侵蚀 ${dread}% [${stateName}]</div>
            <div class="dread-bar"><div class="dread-fill" style="width:${Math.min(100, dread)}%;background:${fillCol}"></div><span class="dread-mark m40"></span><span class="dread-mark m75"></span></div>
          </div>
          <div class="tb-stat" style="color:var(--gold-bright)"><span class="gold-gem">◆</span>${this.run.gold}</div>
          <div class="tb-stat" style="color:#cec6dc">第 ${Math.max(1, this.run.currentLayer)}/7 层</div>
        </div>
        <div class="tb-mid">
          <div class="vial-bar">${vialsHtml}</div>
          <div class="tb-divider"></div>
          <div class="relic-bar">${relicsHtml}</div>
        </div>
        <div class="tb-right">
          <button type="button" class="g-btn sm" id="tb-deck">牌组(${this.run.deck.length})</button>
          <button type="button" class="g-btn sm" id="tb-help">秘典</button>
          <button type="button" class="g-btn sm" id="tb-mute">${this.audio.muted ? '静音' : '音效'}</button>
        </div>
      `;

      // 绑定魂瓶与遗物事件
      this.topBar.querySelectorAll('.vial-slot[data-vial]').forEach(btn => {
        const idx = Number(btn.dataset.vial);
        const v = this.run.vials[idx];
        btn.addEventListener('pointerenter', e => this.showTooltip(`诡秘魂瓶 · ${v.name}`, [v.desc, inCombat ? '【左键点击立即 0 费使用】' : '（战斗中可随时 0 费使用）'], e.clientX, e.clientY, v.color));
        btn.addEventListener('pointerleave', () => this.hideTooltip());
        btn.addEventListener('click', () => {
          if (this.screen === 'combat' && this.combat && this.combat.phase === 'player') {
            this.hideTooltip();
            if (this.combat.useVial(idx)) {
              this.flushCombatEvents();
              this.renderTopBar();
              this.renderCombat();
              this._checkCombatDone();
            }
          }
        });
      });

      this.topBar.querySelectorAll('.relic-badge[data-relic]').forEach(el => {
        const r = this.run.relics[Number(el.dataset.relic)];
        el.addEventListener('pointerenter', e => this.showTooltip(`圣骸遗物 · ${r.name}`, [r.desc], e.clientX, e.clientY, r.color));
        el.addEventListener('pointerleave', () => this.hideTooltip());
      });

      this.topBar.querySelector('#tb-deck').onclick = () => { this.audio.play('click'); this.openDeckModal(this.run.deck, `当前牌组 (${this.run.deck.length} 张)`, 'view'); };
      this.topBar.querySelector('#tb-help').onclick = () => { this.audio.play('click'); this.openHelpModal(); };
      this.topBar.querySelector('#tb-mute').onclick = () => { this.audio.toggleMute(); this.renderTopBar(); };
    }

    // ==================== 通用卡牌 HTML 生成器 ====================
    cardHtml(card, opts = {}) {
      const effCost = opts.effCost !== undefined ? opts.effCost : card.cost;
      const playable = opts.playable !== undefined ? opts.playable : true;
      const liveDmg = opts.liveDmg;
      const cls = [
        'tarot-card', `type-${card.card_type}`, `rarity-${card.rarity}`,
        card.upgraded ? 'is-upgraded' : '',
        playable ? '' : 'is-unplayable',
        opts.selected ? 'is-selected' : '',
      ].filter(Boolean).join(' ');
      const styleStr = opts.style || '';
      const dmgTag = (liveDmg && card.damage > 0 && liveDmg !== card.damage)
        ? `<span class="card-live-dmg">现伤 ${liveDmg}${card.hits > 1 ? '×' + card.hits : ''}</span>` : '';

      return `
        <div class="${cls}" ${opts.dataAttr || ''} style="${styleStr}">
          <div class="card-head">
            <span class="card-cost ${effCost < card.cost || effCost === 0 ? 'is-free' : ''}">${effCost}</span>
            <span class="card-name">${esc(E.cardDisplayName(card))}</span>
            ${card.hp_cost > 0 ? `<span class="card-hp-cost">-${card.hp_cost}</span>` : ''}
          </div>
          <div class="card-art-wrap">
            <img class="card-art" src="./assets/card_${card.icon}.jpg" alt="${esc(card.name)}" draggable="false" />
            ${dmgTag}
          </div>
          <span class="card-type-pill">${TYPE_LABELS[card.card_type] || '秘术'}</span>
          <div class="card-desc-box"><div>${formatRichDesc(E.cardDisplayDesc(card))}</div></div>
        </div>`;
    }

    // ==================== 1. 标题界面 ====================
    goTitle() {
      this.screen = 'title'; this.run = null; this.combat = null;
      this.vfx.arrow = null; this.hideTooltip(); this.closeModal();
      this.renderTopBar(); this.updateAtmosphere();
      const rec = loadRecords();
      const recLine = rec.wins ? `历史战绩：已击碎司钟者 ${rec.wins} 次 · 最高单击 ${rec.bestHit || 0} 伤害` : '首次踏入祭坛 · 建议选择「余烬守烛人」开启第一局';

      this.root.innerHTML = `
        <section class="screen title-screen">
          <a class="back-home-link" href="../">← 返回 SHUYUN LAB</a>
          <h1 class="title-main">烬 烛 契 约</h1>
          <div class="title-en">THE ASHEN WICK · V2.0</div>
          <div class="title-rule"></div>
          <p class="title-tag">“火光熄灭之前，不要直视牌桌对面。”</p>
          <div style="margin:8px 0">${candleMarkup(3, 3, false)}</div>
          <div class="title-actions">
            <button type="button" class="g-btn primary" id="btn-start">点亮魂烛 · 选择守烛人<span class="btn-sub">踏入七重夜幕祭坛</span></button>
            <button type="button" class="g-btn" id="btn-help">翻阅守烛人秘典</button>
          </div>
          <div class="title-record">${esc(recLine)}</div>
          <div class="title-foot">3 位守烛人职业 · 48 张塔罗卡牌 · 18 件圣骸遗物 · 6 种诡秘魂瓶 · 9 个悬疑事件 · 7 重夜幕</div>
        </section>`;

      this.root.querySelector('#btn-start').onclick = () => { this.audio.play('bell', 0.72); this.goClassSelect(); };
      this.root.querySelector('#btn-help').onclick = () => { this.audio.play('click'); this.openHelpModal(); };
    }

    // ==================== 2. 守烛人职业选择 ====================
    goClassSelect() {
      this.screen = 'class_select'; this.run = null; this.combat = null;
      this.vfx.arrow = null; this.hideTooltip();
      this.renderTopBar(); this.updateAtmosphere();

      const cards = DATA.heroes.map(h => {
        const rel = E.RELIC_MAP[h.start_relic_id], vial = E.VIAL_MAP[h.start_vial_id];
        return `
          <article class="g-panel hero-card" data-hero="${h.id}" style="--hero-c:${h.accent}">
            <img class="hero-art" src="./assets/card_${h.portrait_icon}.jpg" alt="${esc(h.name)}" />
            <span class="hero-pill">${esc(h.archetype_tag)}</span>
            <h3 class="hero-name">${esc(h.name)}</h3>
            <p class="hero-title">${esc(h.title)}</p>
            <div class="hero-stats">生命 ${h.max_hp} · 初始侵蚀 ${h.start_dread}% · 余烬 ${h.start_gold}</div>
            <p class="hero-meta"><b style="color:${rel.color}">起始遗物【${esc(rel.name)}】</b><br/>${esc(rel.desc)}</p>
            <p class="hero-meta"><b style="color:${vial.color}">随身魂瓶【${esc(vial.name)}】</b><br/>${esc(vial.desc)}</p>
            <p class="hero-desc">${esc(h.desc)}</p>
            <div class="hero-cta">点击选择并启程</div>
          </article>`;
      }).join('');

      this.root.innerHTML = `
        <section class="screen class-screen">
          <button type="button" class="g-btn sm" id="btn-back" style="position:absolute;top:18px;left:20px">返回主菜单</button>
          <h2 class="screen-heading">选择你的守烛人身份</h2>
          <p class="screen-sub">每位守烛人拥有专属起始遗物、随身诡秘魂瓶与核心构筑牌组</p>
          <div class="hero-grid">${cards}</div>
        </section>`;

      this.root.querySelector('#btn-back').onclick = () => { this.audio.play('click'); this.goTitle(); };
      this.root.querySelectorAll('.hero-card').forEach(el => {
        el.onclick = () => {
          this.audio.play('relic');
          this.run = new E.RunState(el.dataset.hero);
          this.goMap();
        };
      });
    }

    // ==================== 3. 七重夜幕路线图 ====================
    goMap() {
      this.screen = 'map'; this.combat = null; this.vfx.arrow = null;
      this.hideTooltip(); this.renderTopBar(); this.updateAtmosphere();
      const avail = this.run.getAvailableNodeIds();
      const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

      const linesSvg = Object.values(this.run.nodes).flatMap(n =>
        n.nextIds.map(nid => {
          const nxt = this.run.nodes[nid];
          const active = n.id === this.run.currentNodeId && avail.has(nid);
          const done = n.visited && nxt.visited;
          const stroke = active ? '#ffc85c' : done ? '#d8ae66' : 'rgba(130, 120, 156, 0.52)';
          const w = active || done ? 3 : 2;
          return `<line x1="${(n.x * 100).toFixed(2)}%" y1="${(n.y * 100).toFixed(2)}%" x2="${(nxt.x * 100).toFixed(2)}%" y2="${(nxt.y * 100).toFixed(2)}%" stroke="${stroke}" stroke-width="${w}" ${active ? 'stroke-dasharray="7 5"' : ''} />`;
        })
      ).join('');

      const nodesHtml = Object.values(this.run.nodes).map(n => {
        const meta = E.NODE_META[n.nodeType];
        const isAvail = avail.has(n.id);
        const isCur = n.id === this.run.currentNodeId;
        const cls = ['map-node', n.nodeType === 'boss' ? 'is-boss' : '', isAvail ? 'is-avail' : '', n.visited ? 'is-visited' : '', isCur ? 'is-current' : ''].filter(Boolean).join(' ');
        return `
          <button type="button" class="${cls}" data-node="${n.id}" style="left:${(n.x * 100).toFixed(2)}%;top:${(n.y * 100).toFixed(2)}%;--node-c:${meta.color}">
            <span class="node-orb">${meta.glyph}</span>
            <span class="node-name">${meta.name}</span>
          </button>`;
      }).join('');

      this.root.innerHTML = `
        <section class="screen has-topbar map-screen">
          <div style="text-align:center">
            <h2 class="screen-heading" style="font-size:28px">七重夜幕祭坛 · ${esc(this.run.hero.name)}</h2>
            <p class="screen-sub" style="margin:4px 0 0">点击闪烁光环的节点继续深入，最终击碎第七重夜幕的「深渊司钟者」</p>
          </div>
          <div class="map-stage">
            <svg class="map-svg">${linesSvg}</svg>
            ${nodesHtml}
          </div>
          <div class="map-act-row">${roman.map((r, i) => `<span class="${i === this.run.currentLayer ? 'is-next' : ''}">ACT ${r}</span>`).join('')}</div>
          <div class="g-panel map-info-box">
            <div class="map-info-title" id="map-info-t">将鼠标移至节点查看详情，点击高亮发光的节点启程</div>
            <div class="map-info-desc" id="map-info-d">提示：跨战斗侵蚀度会保留（进战封顶 60%），顶部栏的【诡秘魂瓶】可在战斗中 0 费随时点击使用。</div>
          </div>
        </section>`;

      const infoT = this.root.querySelector('#map-info-t'), infoD = this.root.querySelector('#map-info-d');
      this.root.querySelectorAll('.map-node').forEach(btn => {
        const node = this.run.nodes[btn.dataset.node];
        const meta = E.NODE_META[node.nodeType];
        const isAvail = avail.has(node.id);
        btn.addEventListener('pointerenter', () => {
          const tag = isAvail ? '【可前往 — 点击进入】' : (node.visited ? '【已历经】' : '【前方路径】');
          infoT.textContent = `${meta.name}   ${tag}`;
          infoT.style.color = meta.color;
          infoD.textContent = meta.desc;
        });
        if (isAvail) {
          btn.onclick = () => {
            this.audio.play(node.nodeType === 'boss' ? 'bell' : 'card_play', 0.85);
            this.enterNode(node.id);
          };
        }
      });
    }

    enterNode(nodeId) {
      const node = this.run.advanceTo(nodeId);
      if (['combat', 'elite', 'boss'].includes(node.nodeType)) {
        const enemies = E.buildEncounter(node.layer, node.nodeType);
        this.combat = new E.CombatEngine(this.run, enemies, node.nodeType === 'elite', node.nodeType === 'boss');
        this.screen = 'combat';
        this.selectedCardIdx = -1; this.dragging = false; this.enemyActionRunning = false;
        this.renderCombat();
        this.flushCombatEvents();
        this.renderTopBar();
        this.updateAtmosphere();
      } else if (node.nodeType === 'event') {
        this.curEvent = this.run.pickEvent(); this.eventOutcome = null;
        this.goEvent();
      } else if (node.nodeType === 'sanctuary') {
        this.sanctuaryDone = null; this.goSanctuary();
      } else if (node.nodeType === 'shop') {
        this.shopInv = this.run.buildShopInventory(); this.goShop();
      }
    }

    // ==================== 4. 核心战斗舞台 ====================
    cancelSelection() {
      this.selectedCardIdx = -1; this.dragging = false; this.vfx.arrow = null;
      this.renderCombat();
    }

    _cardCenter(idx) {
      const el = this.root.querySelector(`.tarot-card[data-cidx="${idx}"]`);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
    }

    _enemyCenter(uid) {
      const el = this.root.querySelector(`.enemy-unit[data-uid="${uid}"]`);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.48 };
    }

    _refreshEnemyHoverClasses() {
      this.root.querySelectorAll('.enemy-unit').forEach(el => {
        const uid = Number(el.dataset.uid);
        const hov = uid === this.hoveredEnemyUid;
        el.classList.toggle('is-targeted', hov && this.selectedCardIdx >= 0);
        // 迷雾意图窥破：鼠标靠近即揭示！
        const en = this.combat && this.combat.enemies.find(x => x.uid === uid);
        if (en && en.intent.hidden && this.combat.candle < 2) {
          const intEl = el.querySelector('.enemy-intent');
          if (intEl) intEl.innerHTML = this._intentLabel(en, !hov).text;
        }
      });
    }

    _intentLabel(e, shrouded) {
      if (shrouded) return { text: '??? 暗影遮蔽（移近烛光窥破）', color: '#d89eff' };
      const it = e.intent;
      const parts = [];
      if (it.value > 0) {
        const dmg = this.combat.calcEnemyDamage(e, it.value);
        parts.push(it.hits > 1 ? `攻 ${dmg}×${it.hits}` : `攻 ${dmg}`);
      }
      if (it.block > 0) parts.push(`盾 +${it.block}`);
      if (it.dread > 0) parts.push(`侵蚀 +${it.dread}`);
      if (it.buffStr > 0) parts.push(`力量 +${it.buffStr}`);
      if (it.curseId) parts.push('诅咒');
      if (it.summonId) parts.push('召唤丧钟');
      if (it.heal > 0) parts.push(`回复 ${it.heal}`);
      const color = it.value > 0 ? '#ff6c72' : (it.dread > 0 || it.curseId ? '#d89eff' : '#80d8ff');
      return { text: `【${it.label}】 ${parts.join(' · ')}`, color };
    }

    renderCombat() {
      if (this.screen !== 'combat' || !this.combat) return;
      const c = this.combat;
      const ds = c.getDreadState();
      const dCol = c.dread >= 75 ? '#ff6670' : c.dread >= 40 ? '#d89eff' : '#fcde98';

      const buffs = [];
      if (c.echoCharges > 0) buffs.push([`回响×${c.echoCharges}`, '#d89eff']);
      if (c.ritualPyre > 0) buffs.push([`火祭 ${c.ritualPyre}`, '#ff9c42']);
      if (c.ritualChalice > 0) buffs.push([`圣杯 ${c.ritualChalice}`, '#ff6670']);
      if (c.ritualGaze > 0) buffs.push([`瞳视 ${c.ritualGaze}`, '#d89eff']);
      if (c.ritualAnchor > 0) buffs.push([`锚点 ${c.ritualAnchor}`, '#7ad4ff']);
      if (c.waxThorns > 0) buffs.push([`熔蜡 ${c.waxThorns}`, '#ffb84d']);
      if (c.weak > 0) buffs.push([`虚弱 ${c.weak}`, '#b8b2c8']);
      if (c.vuln > 0) buffs.push([`脆弱 ${c.vuln}`, '#ff6670']);

      const enemiesHtml = c.aliveEnemies().map(e => {
        const shrouded = e.intent.hidden && c.candle < 2 && this.hoveredEnemyUid !== e.uid;
        const it = this._intentLabel(e, shrouded);
        const pct = Math.max(0, (e.hp / Math.max(1, e.maxHp)) * 100);
        const tags = [];
        if (e.scorch > 0) tags.push([`灼痕 ${e.scorch}`, '#ff9c42']);
        if (e.bleed > 0) tags.push([`流血 ${e.bleed}`, '#ff6670']);
        if (e.vuln > 0) tags.push([`脆弱 ${e.vuln}`, '#d89eff']);
        if (e.weak > 0) tags.push([`虚弱 ${e.weak}`, '#bcb6ca']);
        if (e.strength > 0) tags.push([`力量 +${e.strength}`, '#fcde98']);
        const phaseTxt = (e.isBoss && e.phase === 2) ? ' [二阶段·裂隙]' : '';

        return `
          <div class="enemy-unit ${e.isBoss ? 'is-boss' : ''} ${this.hoveredEnemyUid === e.uid && this.selectedCardIdx >= 0 ? 'is-targeted' : ''}" data-uid="${e.uid}">
            <div class="enemy-intent" style="--int-c:${it.color}">${esc(it.text)}</div>
            <div class="enemy-sprite-wrap">
              <img class="enemy-sprite" src="./assets/enemy_${e.spriteKey}.png" alt="${esc(e.name)}" draggable="false" />
            </div>
            <div class="enemy-name">${esc(e.name + phaseTxt)}</div>
            <div class="enemy-hp-row">
              ${e.block > 0 ? `<span class="enemy-shield-pill">盾${e.block}</span>` : ''}
              <div class="enemy-hp-bar">
                <div class="enemy-hp-fill" style="width:${pct.toFixed(1)}%"></div>
                ${e.isBoss && e.phase === 1 ? '<span class="boss-p2-mark"></span>' : ''}
                <span class="enemy-hp-txt">${e.hp} / ${e.maxHp}</span>
              </div>
            </div>
            <div class="enemy-statuses">${tags.map(([t, col]) => `<span class="pill" style="--pill-c:${col}">${esc(t)}</span>`).join('')}</div>
          </div>`;
      }).join('');

      const n = c.hand.length;
      const vw = window.innerWidth;
      const cardW = vw <= 1120 ? 146 : (vw <= 1360 ? 164 : 180);
      const availW = Math.max(360, vw - (vw <= 1120 ? 396 : 458));
      const overlap = n <= 1 ? 0 : Math.min(8, Math.floor((availW - n * cardW) / (n - 1)));
      const mid = (n - 1) * 0.5;
      const hoveredEn = c.enemies.find(e => e.uid === this.hoveredEnemyUid) || null;
      const handHtml = c.hand.map((card, idx) => {
        const offset = idx - mid;
        const arcY = Math.round(offset * offset * 2.2);
        return this.cardHtml(card, {
          effCost: c.effectiveCost(card),
          playable: c.canPlayCard(card),
          liveDmg: card.damage > 0 ? c.calcCardDamage(card, hoveredEn) : null,
          selected: idx === this.selectedCardIdx,
          dataAttr: `data-cidx="${idx}"`,
          style: `--hand-overlap:${overlap}px;--arc-y:${arcY}px;z-index:${10 + idx}`,
        });
      }).join('');

      const noMoves = c.phase === 'player' && !c.hasAnyPlayableCard();

      this.root.innerHTML = `
        <section class="screen has-topbar combat-screen">
          <aside class="combat-left">
            ${candleMarkup(c.candle, c.candleMax, true)}
            <button type="button" class="g-btn crimson" id="btn-blood" style="width:100%;padding:8px 10px;font-size:15px" ${c.canBloodBurn() ? '' : 'disabled'}>
              燃血续烛<span class="btn-sub">-${E.CONST.BLOOD_BURN_HP_COST}血 +${E.CONST.BLOOD_BURN_DREAD_GAIN}侵蚀 → +1烛火</span>
            </button>
            <div class="g-panel status-panel">
              <div class="status-top">
                <div>
                  <div class="turn-lbl">第 ${c.turn} 回合</div>
                  <div class="dread-sub" style="color:${dCol}">${ds.mult > 1 ? `${ds.name} 伤+${Math.round((ds.mult - 1) * 100)}%` : '清醒 · 理智安定'}</div>
                </div>
                ${c.block > 0 ? `<div class="shield-box">盾 ${c.block}</div>` : ''}
              </div>
              <div class="buff-pills">
                ${buffs.length ? buffs.map(([t, col]) => `<span class="pill" style="--pill-c:${col}">${esc(t)}</span>`).join('') : '<span style="font-size:12px;color:#988fa8">暂无激活仪式</span>'}
              </div>
              <div style="font-size:11px;color:#988fa8">1-9 快捷选牌 · E 结束回合</div>
            </div>
            <div class="pile-row">
              <button type="button" class="g-btn sm" id="btn-draw">抽牌 ${c.drawPile.length}</button>
              <button type="button" class="g-btn sm" id="btn-discard">弃牌 ${c.discardPile.length}</button>
            </div>
            ${c.exhaustPile.length ? `<div class="exhaust-note">已消耗：${c.exhaustPile.length} 张</div>` : ''}
          </aside>

          <div class="combat-stage" id="combat-stage">
            ${enemiesHtml}
            <div class="play-drop-hint">松开或点击此处施放卡牌</div>
          </div>

          <aside class="combat-right">
            <div class="g-panel combat-log">
              <div class="log-title">— 祭坛低语录 —</div>
              ${c.combatLog.slice(-4).map(l => `<div class="log-line">${esc(l)}</div>`).join('')}
            </div>
            <button type="button" class="g-btn primary ${noMoves ? 'is-pulse' : ''}" id="btn-end-turn" style="height:66px;font-size:19px" ${c.phase === 'player' ? '' : 'disabled'}>
              ${c.phase === 'player' ? '结束回合 (E)' : '敌影行动中…'}
              <span class="btn-sub">${noMoves ? '已无可用手牌 — 点击结束' : '轮到敌影行动'}</span>
            </button>
          </aside>

          <div class="combat-hand-zone">
            <div class="hand-row">${handHtml}</div>
          </div>
        </section>`;

      this._bindCombatInteractions();
      this.updateAtmosphere();
    }

    _bindCombatInteractions() {
      const c = this.combat;
      this.root.querySelector('#btn-blood').onclick = () => {
        if (c.useBloodBurn()) { this.flushCombatEvents(); this.renderTopBar(); this.renderCombat(); this._checkCombatDone(); }
      };
      this.root.querySelector('#btn-end-turn').onclick = () => this.onEndTurn();
      this.root.querySelector('#btn-draw').onclick = () => { this.audio.play('click'); this.openDeckModal(c.drawPile, `抽牌堆 (${c.drawPile.length} 张)`, 'view'); };
      this.root.querySelector('#btn-discard').onclick = () => { this.audio.play('click'); this.openDeckModal(c.discardPile, `弃牌堆 (${c.discardPile.length} 张)`, 'view'); };

      // 敌影点击（选牌后点击敌人直接释放！）
      this.root.querySelectorAll('.enemy-unit').forEach(el => {
        el.onclick = () => {
          if (this.selectedCardIdx >= 0 && this.selectedCardIdx < c.hand.length) {
            const target = c.enemies.find(en => en.uid === Number(el.dataset.uid));
            this.tryPlayCard(this.selectedCardIdx, target);
          }
        };
      });

      // 舞台点击释放非单体卡牌
      this.root.querySelector('#combat-stage').onclick = e => {
        if (e.target.closest('.enemy-unit')) return;
        if (this.selectedCardIdx >= 0 && this.selectedCardIdx < c.hand.length) {
          const card = c.hand[this.selectedCardIdx];
          if (card.target !== 'enemy') this.tryPlayCard(this.selectedCardIdx, null);
          else this.cancelSelection();
        }
      };

      // 手牌悬停、点击、拖拽
      this.root.querySelectorAll('.tarot-card[data-cidx]').forEach(el => {
        const idx = Number(el.dataset.cidx);
        const card = c.hand[idx];
        el.addEventListener('pointerenter', e => {
          this.audio.play('card_hover', 0.45);
          if (!this.dragging) this.showCardKeywords(card, e);
        });
        el.addEventListener('pointerleave', () => this.hideTooltip());
        el.addEventListener('pointerdown', e => {
          if (e.button !== 0 || c.phase !== 'player') return;
          this.hideTooltip();
          if (!c.canPlayCard(card)) {
            this.audio.play('click', 0.5);
            this.vfx.addText(e.clientX, e.clientY - 40, '烛火或生命不足', '#ff6670', 18);
            return;
          }
          // 再次点击已选中的非单体牌直接释放！
          if (this.selectedCardIdx === idx && card.target !== 'enemy') {
            this.tryPlayCard(idx, null); return;
          }
          this.selectedCardIdx = idx;
          this.dragging = true;
          this.audio.play('card_hover');
          this.root.querySelectorAll('.tarot-card').forEach(x => x.classList.remove('is-selected'));
          el.classList.add('is-selected');
          if (card.target !== 'enemy') {
            const dh = this.root.querySelector('.play-drop-hint');
            if (dh) dh.classList.add('is-active');
          } else {
            const st = this._cardCenter(idx);
            if (st) this.vfx.arrow = { sx: st.x, sy: st.y - 60, ex: e.clientX, ey: e.clientY, color: '#ff525c' };
          }
        });
      });
    }

    tryPlayCard(idx, target) {
      const c = this.combat;
      if (!c || c.phase !== 'player' || idx < 0 || idx >= c.hand.length) return;
      const card = c.hand[idx];
      if (!c.canPlayCard(card)) return;
      if (card.target === 'enemy' && !target) {
        const alives = c.aliveEnemies();
        if (alives.length === 1) target = alives[0];
        else return;
      }
      if (c.playCard(idx, target)) {
        this.selectedCardIdx = -1; this.dragging = false; this.vfx.arrow = null;
        this.hideTooltip();
        this.flushCombatEvents();
        this.renderTopBar();
        this.renderCombat();
        this._checkCombatDone();
      }
    }

    onEndTurn() {
      const c = this.combat;
      if (!c || c.phase !== 'player' || this.enemyActionRunning) return;
      this.selectedCardIdx = -1; this.dragging = false; this.vfx.arrow = null;
      this.hideTooltip();
      this.audio.play('bell', 0.35);
      const queue = c.endPlayerTurn();
      this.flushCombatEvents();
      this.renderTopBar();
      this.renderCombat();
      if (this._checkCombatDone()) return;

      this.enemyActionRunning = true;
      const step = i => {
        if (this.screen !== 'combat' || !this.combat) { this.enemyActionRunning = false; return; }
        if (i >= queue.length || this.combat.phase !== 'enemy_anim') {
          this.combat.finishEnemyRound();
          this.enemyActionRunning = false;
          this.flushCombatEvents();
          this.renderTopBar();
          this.renderCombat();
          this._checkCombatDone();
          return;
        }
        const en = queue[i];
        if (!en.alive) { step(i + 1); return; }
        this.combat.executeSingleEnemy(en);
        this.flushCombatEvents();
        this.renderTopBar();
        this.renderCombat();
        if (this._checkCombatDone()) { this.enemyActionRunning = false; return; }
        setTimeout(() => step(i + 1), 560);
      };
      setTimeout(() => step(0), 380);
    }

    flushCombatEvents() {
      if (!this.combat) return;
      const colMap = { slash: '#fff8ec', flame: '#ff9c42', blood: '#ff6670', ward: '#84daff', heal: '#66dc8e', dread: '#e09eff' };
      for (const ev of this.combat.popEvents()) {
        if (ev.kind === 'sfx') this.audio.play(ev.name, ev.volume ?? 1);
        else if (ev.kind === 'shake') this.triggerShake();
        else if (ev.kind === 'flash') this.triggerFlash(ev.color);
        else if (ev.kind === 'banner') this.showBanner(ev.text, ev.sub || '');
        else if (ev.kind === 'bell_wave') {
          const p = this._enemyCenter(ev.enemy.uid) || { x: window.innerWidth * 0.55, y: 260 };
          this.vfx.spawnBellWave(p.x, p.y);
        } else if (ev.kind === 'enemy_lunge') {
          const el = this.root.querySelector(`.enemy-unit[data-uid="${ev.enemy.uid}"]`);
          if (el) { el.classList.add('is-lunge'); setTimeout(() => el.classList.remove('is-lunge'), 260); }
        } else if (ev.kind === 'enemy_fx') {
          const p = this._enemyCenter(ev.enemy.uid) || { x: window.innerWidth * 0.55, y: 260 };
          const fn = { slash: 'spawnSlash', flame: 'spawnFlame', blood: 'spawnBlood', ward: 'spawnWard', heal: 'spawnHeal', dread: 'spawnDread' }[ev.fx] || 'spawnSlash';
          this.vfx[fn](p.x, p.y);
          if (ev.hit) {
            const el = this.root.querySelector(`.enemy-unit[data-uid="${ev.enemy.uid}"]`);
            if (el) { el.classList.add('is-hit'); setTimeout(() => el.classList.remove('is-hit'), 210); }
          }
          if (ev.text) this.vfx.addText(p.x, p.y - 36, ev.text, colMap[ev.fx] || '#fcde98', 28);
        } else if (ev.kind === 'player_fx') {
          const px = 120, py = 230;
          const fn = { ward: 'spawnWard', blood: 'spawnBlood', flame: 'spawnFlame', heal: 'spawnHeal', dread: 'spawnDread' }[ev.fx] || 'spawnWard';
          this.vfx[fn](px, py, 16);
          if (ev.text) this.vfx.addText(px + 20, py - 46, ev.text, colMap[ev.fx] || '#fff4e0', 22);
        }
      }
    }

    _checkCombatDone() {
      if (!this.combat || (this.combat.phase !== 'victory' && this.combat.phase !== 'defeat')) return false;
      const win = this.combat.phase === 'victory';
      const isElite = this.combat.isElite, isBoss = this.combat.isBoss;
      clearTimeout(this._endCheckTimer);
      this._endCheckTimer = setTimeout(() => {
        if (this.screen !== 'combat') return;
        if (win) {
          if (isBoss) this.goGameOver(true);
          else this.goReward(isElite);
        } else {
          this.goGameOver(false);
        }
      }, 1050);
      return true;
    }

    // ==================== 5. 战后战利品 ====================
    goReward(isElite) {
      this.screen = 'reward'; this.combat = null; this.vfx.arrow = null;
      let gold = isElite ? (44 + Math.floor(Math.random() * 19)) : (26 + Math.floor(Math.random() * 13));
      if (this.run.hasRelic('whispering_coin')) gold += 25;
      this.run.gold += gold;
      const relic = isElite ? this.run.addRelic(E.rollRandomRelic(this.run.ownedRelicIds)) : null;
      const vial = (this.run.vials.length < E.CONST.MAX_VIALS && (isElite || Math.random() < 0.40)) ? this.run.addVial() : null;
      const choices = this.run.rollCardRewards(isElite);
      this.rewardData = { gold, relic, vial, choices };

      this.renderTopBar(); this.updateAtmosphere();
      const parts = [`+${gold} 余烬碎屑`];
      if (relic) parts.push(`圣骸遗物【${relic.name}】`);
      if (vial) parts.push(`魂瓶【${vial.name}】`);

      this.root.innerHTML = `
        <section class="screen has-topbar center-screen">
          <h2 class="screen-heading">暗影消散 · 拾取战利品</h2>
          <div class="reward-loot">${esc(parts.join('   |   '))}</div>
          ${relic ? `<div class="reward-sub">遗物效果：${esc(relic.desc)}</div>` : ''}
          <div style="font-size:16px;font-weight:700">从以下 3 张高清塔罗牌中择一纳入牌组：</div>
          <div class="reward-cards">${choices.map((c, i) => this.cardHtml(c, { dataAttr: `data-ridx="${i}"` })).join('')}</div>
          <button type="button" class="g-btn" id="btn-skip">跳过选牌（+15 余烬）</button>
        </section>`;

      this.root.querySelectorAll('.tarot-card[data-ridx]').forEach(el => {
        const card = choices[Number(el.dataset.ridx)];
        el.addEventListener('pointerenter', e => this.showCardKeywords(card, e));
        el.addEventListener('pointerleave', () => this.hideTooltip());
        el.onclick = () => {
          this.hideTooltip(); this.run.deck.push(card);
          this.audio.play('relic'); this.goMap();
        };
      });
      this.root.querySelector('#btn-skip').onclick = () => { this.run.gold += 15; this.audio.play('coin'); this.goMap(); };
    }

    // ==================== 6. 诡异悬疑事件 ====================
    goEvent() {
      this.screen = 'event'; this.renderTopBar(); this.updateAtmosphere();
      const ev = this.curEvent;
      this.root.innerHTML = `
        <section class="screen has-topbar center-screen">
          <div class="g-panel event-panel" style="border-color:var(--dread)">
            <h2 class="screen-heading" style="text-align:center">诡异遭遇 · ${esc(ev.title)}</h2>
            <div class="event-sub">「${esc(ev.subtitle)}」</div>
            <div class="title-rule" style="width:100%"></div>
            ${ev.story.map(p => `<p class="event-story">${esc(p)}</p>`).join('')}
            ${this.eventOutcome === null
              ? `<div class="event-choices">${ev.choices.map((ch, i) => `<button type="button" class="g-btn" data-ech="${i}">${esc(ch.label)}<span class="btn-sub">${esc(ch.hint)}</span></button>`).join('')}</div>`
              : `<div class="g-panel event-outcome">${esc(this.eventOutcome)}</div><button type="button" class="g-btn primary" id="btn-ev-next" style="align-self:center;min-width:240px">继续深入夜幕</button>`}
          </div>
        </section>`;

      if (this.eventOutcome === null) {
        this.root.querySelectorAll('button[data-ech]').forEach(btn => {
          btn.onclick = () => {
            this.audio.play('dread', 0.7);
            this.eventOutcome = this.run.resolveEventChoice(ev.choices[Number(btn.dataset.ech)].action_id);
            this.goEvent();
          };
        });
      } else {
        this.root.querySelector('#btn-ev-next').onclick = () => { this.audio.play('click'); this.goMap(); };
      }
    }

    // ==================== 7. 守烛篝火 ====================
    goSanctuary() {
      this.screen = 'sanctuary'; this.renderTopBar(); this.updateAtmosphere();
      const healAmt = Math.floor(this.run.maxHp * 0.35);
      this.root.innerHTML = `
        <section class="screen has-topbar center-screen">
          <h2 class="screen-heading" style="color:var(--candle)">守烛篝火 · 片刻宁静</h2>
          <p class="screen-sub">在这片被圣盐庇护的微光里，择一休整仪式：</p>
          <div style="margin:6px 0">${candleMarkup(3, 3, false)}</div>
          ${this.sanctuaryDone === null ? `
            <div class="sanctuary-choices">
              <button type="button" class="g-btn primary" id="s-rest">重燃魂烛<span class="btn-sub">回复 ${healAmt} 生命，降低 30 侵蚀</span></button>
              <button type="button" class="g-btn" id="s-upg">铭刻强化 (+)<span class="btn-sub">任选 1 张牌强化为鎏金版</span></button>
              <button type="button" class="g-btn crimson" id="s-purge">焚毁旧契<span class="btn-sub">永久移除 1 张诅咒或基础牌</span></button>
            </div>` : `
            <div class="g-panel event-outcome" style="max-width:680px;text-align:center">${esc(this.sanctuaryDone)}</div>
            <button type="button" class="g-btn primary" id="s-leave" style="min-width:240px">离开篝火继续深入</button>`}
        </section>`;

      if (this.sanctuaryDone === null) {
        this.root.querySelector('#s-rest').onclick = () => {
          const h = this.run.heal(healAmt); this.run.changeDread(-30); this.audio.play('heal');
          this.sanctuaryDone = `你静静守望温暖魂火，伤痛平息，低语暂歇（回复 ${h} 生命，侵蚀 -30）。`;
          this.goSanctuary();
        };
        this.root.querySelector('#s-upg').onclick = () => {
          this.audio.play('click');
          this.openDeckModal(this.run.deck, '选择一张卡牌进行铭刻强化 (+)', 'upgrade', (_, card) => {
            E.upgradeCard(card); this.audio.play('relic');
            this.sanctuaryDone = `滚烫金蜡封入牌面：【${E.cardDisplayName(card)}】强化完成！`;
            this.goSanctuary();
          });
        };
        this.root.querySelector('#s-purge').onclick = () => {
          this.audio.play('click');
          this.openDeckModal(this.run.deck, '选择一张卡牌永久焚毁', 'remove', (idx, card) => {
            this.run.deck.splice(idx, 1); this.audio.play('flame');
            this.sanctuaryDone = `【${E.cardDisplayName(card)}】在魂烛中化作青灰，牌库更加凝练！`;
            this.goSanctuary();
          });
        };
      } else {
        this.root.querySelector('#s-leave').onclick = () => { this.audio.play('click'); this.goMap(); };
      }
    }

    // ==================== 8. 黑市当铺 ====================
    goShop(msg = '“只要付得起余烬，连司钟者的秘密我也能卖给你……”') {
      this.screen = 'shop'; this.renderTopBar(); this.updateAtmosphere();
      const inv = this.shopInv;

      const cardsHtml = inv.cards.map((it, i) => {
        if (it.sold) return `<div class="shop-item-col"><div class="g-panel shop-sold-card">已售罄</div></div>`;
        const ok = this.run.gold >= it.price;
        return `<div class="shop-item-col">${this.cardHtml(it.card, { playable: ok, dataAttr: `data-sc="${i}"` })}<div class="shop-price ${ok ? '' : 'too-costly'}">◆ ${it.price} 余烬</div></div>`;
      }).join('');

      const relicsHtml = inv.relics.map((it, i) => {
        if (it.sold) return `<div class="g-panel shop-relic-card is-sold">已购得</div>`;
        const r = it.relic, ok = this.run.gold >= it.price;
        return `
          <div class="g-panel shop-relic-card" data-sr="${i}" style="--rel-c:${r.color}">
            <div class="shop-relic-orb">${esc(r.icon_char)}</div>
            <div class="shop-relic-info">
              <div class="shop-relic-head"><span style="color:${r.color}">${esc(r.name)}</span><span class="shop-price ${ok ? '' : 'too-costly'}">◆ ${it.price}</span></div>
              <div class="shop-relic-desc">${esc(r.desc)}</div>
            </div>
          </div>`;
      }).join('');

      const vi = inv.vial, v = vi.vial;
      const vOk = !vi.sold && this.run.gold >= vi.price && this.run.vials.length < E.CONST.MAX_VIALS;
      const vialHtml = vi.sold ? `<div class="g-panel shop-relic-card is-sold" style="width:230px">魂瓶已购</div>` : `
        <div class="g-panel shop-relic-card" id="shop-vial" style="width:235px;--rel-c:${v.color}">
          <div class="shop-relic-info">
            <div class="shop-relic-head"><span style="color:${v.color}">魂瓶·${esc(v.name)}</span><span class="shop-price ${vOk ? '' : 'too-costly'}">◆ ${vi.price}</span></div>
            <div class="shop-relic-desc">${esc(v.desc)}</div>
          </div>
        </div>`;

      this.root.innerHTML = `
        <section class="screen has-topbar shop-screen">
          <div style="text-align:center">
            <h2 class="screen-heading" style="font-size:28px;color:var(--ward)">黑市当铺 · 低语商人的柜台</h2>
            <div style="color:var(--gold-bright);font-size:14px;font-weight:700;margin-top:4px">${esc(msg)}</div>
          </div>
          <div class="shop-cards-row">${cardsHtml}</div>
          <div class="shop-bottom-row">
            ${relicsHtml}
            ${vialHtml}
            <button type="button" class="g-btn crimson" id="shop-purge" style="width:210px" ${(!inv.purgeUsed && this.run.gold >= inv.purgePrice) ? '' : 'disabled'}>
              ${inv.purgeUsed ? '炉火已熄' : '焚毁旧契（删牌）'}
              <span class="btn-sub">${inv.purgeUsed ? '本处已删牌' : `◆ ${inv.purgePrice} 余烬`}</span>
            </button>
          </div>
          <button type="button" class="g-btn primary" id="shop-leave" style="min-width:240px">离开黑市当铺</button>
        </section>`;

      this.root.querySelectorAll('.tarot-card[data-sc]').forEach(el => {
        const it = inv.cards[Number(el.dataset.sc)];
        el.addEventListener('pointerenter', e => this.showCardKeywords(it.card, e));
        el.addEventListener('pointerleave', () => this.hideTooltip());
        el.onclick = () => {
          if (this.run.gold < it.price) { this.audio.play('click'); this.goShop('余烬碎屑不足，无法交易。'); return; }
          this.hideTooltip(); this.run.gold -= it.price; it.sold = true; this.run.deck.push(it.card);
          this.audio.play('coin'); this.goShop(`购入【${E.cardDisplayName(it.card)}】，已收入牌组！`);
        };
      });

      this.root.querySelectorAll('.shop-relic-card[data-sr]').forEach(el => {
        const it = inv.relics[Number(el.dataset.sr)];
        el.onclick = () => {
          if (this.run.gold < it.price) { this.audio.play('click'); this.goShop('余烬碎屑不足，买不起这件圣骸。'); return; }
          this.run.gold -= it.price; it.sold = true; this.run.addRelic(it.relic);
          this.audio.play('relic'); this.goShop(`获得圣骸遗物【${it.relic.name}】！`);
        };
      });

      const vEl = this.root.querySelector('#shop-vial');
      if (vEl) vEl.onclick = () => {
        if (this.run.vials.length >= E.CONST.MAX_VIALS) { this.goShop('你的 3 个魂瓶槽位已满。'); return; }
        if (this.run.gold < vi.price) { this.goShop('余烬碎屑不足。'); return; }
        this.run.gold -= vi.price; vi.sold = true; this.run.addVial(v);
        this.audio.play('coin'); this.goShop(`购得魂瓶【${v.name}】，战斗中随时可用！`);
      };

      this.root.querySelector('#shop-purge').onclick = () => {
        this.audio.play('click');
        this.openDeckModal(this.run.deck, '选择要焚毁移除的卡牌', 'remove', (idx, card) => {
          this.run.gold -= inv.purgePrice; inv.purgeUsed = true; this.run.deck.splice(idx, 1);
          this.audio.play('flame'); this.goShop(`黑市炉火焚尽了【${E.cardDisplayName(card)}】。`);
        });
      };
      this.root.querySelector('#shop-leave').onclick = () => { this.audio.play('click'); this.goMap(); };
    }

    // ==================== 9. 结算界面 ====================
    goGameOver(victory) {
      this.screen = 'gameover'; this.gameOverWin = victory; this.combat = null; this.vfx.arrow = null;
      this.hideTooltip(); this.renderTopBar(); this.updateAtmosphere();

      const rec = loadRecords();
      if (victory) rec.wins = (rec.wins || 0) + 1;
      rec.bestHit = Math.max(rec.bestHit || 0, this.run.maxSingleHit);
      saveRecords(rec);

      const r = this.run;
      const rows = [
        ['守烛人职业', r.hero.name],
        ['抵达夜幕深度', `第 ${r.currentLayer} / 7 重`],
        ['击败暗影敌影', `${r.enemiesSlain} 个`],
        ['累计打出卡牌 / 魂瓶', `${r.cardsPlayed} 张 · ${r.vialsUsed} 瓶`],
        ['单次最高爆发', `${r.maxSingleHit} 点伤害`],
        ['最终构筑规模', `${r.deck.length} 张牌 · ${r.relics.length} 件遗物`],
      ];

      this.root.innerHTML = `
        <section class="screen center-screen">
          <div class="g-panel gameover-panel" style="border-color:${victory ? 'var(--gold-bright)' : 'var(--crimson-bright)'}">
            <h2 class="screen-heading" style="font-size:40px;color:${victory ? 'var(--gold-bright)' : 'var(--crimson-bright)'}">${victory ? '丧钟碎裂 · 黎明初现' : '魂烛已灭 · 归于长夜'}</h2>
            <p class="screen-sub" style="margin-top:8px">${victory ? '深渊司钟者化作金色余烬，你在黑暗中守住了最后的理智。' : '牌桌对面的黑影轻轻吹熄了最后一缕青烟，等待下一位守烛人……'}</p>
            <div class="stats-list">${rows.map(([k, v]) => `<div class="stat-row"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>
          </div>
          <div style="display:flex;gap:14px">
            <button type="button" class="g-btn primary" id="go-retry" style="min-width:220px">${victory ? '再度点燃魂烛' : '重返祭坛 · 再次挑战'}</button>
            <button type="button" class="g-btn" id="go-title" style="min-width:150px">返回主菜单</button>
          </div>
        </section>`;

      this.root.querySelector('#go-retry').onclick = () => { this.audio.play('bell', 0.7); this.goClassSelect(); };
      this.root.querySelector('#go-title').onclick = () => { this.audio.play('click'); this.goTitle(); };
    }

    // ==================== 模态弹窗（牌组 / 强化 / 焚毁 / 秘典） ====================
    openDeckModal(cards, title, mode = 'view', onSelect = null) {
      const hint = {
        view: '浏览牌堆 · 点击关闭或按 ESC 返回',
        upgrade: '点击一张未强化的卡牌铭刻强化 (+)（悬停可预览强化词条）',
        remove: '点击一张卡牌永久焚毁移除，精简牌库',
      }[mode];

      this.modalRoot.innerHTML = `
        <div class="modal-head">
          <div>
            <h3 class="screen-heading" style="font-size:26px">${esc(title)}</h3>
            <div style="font-size:14px;color:var(--text-dim);margin-top:4px">${esc(hint)}</div>
          </div>
          <button type="button" class="g-btn sm" id="m-close">关闭 (ESC)</button>
        </div>
        <div class="deck-grid">
          ${cards.map((c, i) => {
            const ok = mode === 'view' || mode === 'remove' || (mode === 'upgrade' && !c.upgraded && c.card_type !== 'curse');
            return this.cardHtml(c, { playable: ok, dataAttr: `data-midx="${i}"` });
          }).join('')}
        </div>`;
      this.modalRoot.hidden = false;

      this.modalRoot.querySelector('#m-close').onclick = () => { this.audio.play('click'); this.closeModal(); };
      this.modalRoot.querySelectorAll('.tarot-card[data-midx]').forEach(el => {
        const idx = Number(el.dataset.midx), card = cards[idx];
        el.addEventListener('pointerenter', e => {
          if (mode === 'upgrade' && !card.upgraded && card.card_type !== 'curse') {
            const prev = E.upgradeCard(E.cloneCard(card));
            this.showTooltip(`强化预览：${E.cardDisplayName(prev)}`, [`费用：${prev.cost} 烛火`, E.cardDisplayDesc(prev)], e.clientX, e.clientY, '#fcde98');
          } else {
            this.showCardKeywords(card, e);
          }
        });
        el.addEventListener('pointerleave', () => this.hideTooltip());
        if (mode === 'upgrade' || mode === 'remove') {
          el.onclick = () => {
            if (mode === 'upgrade' && (card.upgraded || card.card_type === 'curse')) return;
            this.hideTooltip(); this.closeModal();
            if (onSelect) onSelect(idx, card);
          };
        }
      });
    }

    openHelpModal() {
      this.modalRoot.innerHTML = `
        <div class="g-panel help-box">
          <h3 class="screen-heading" style="font-size:28px;text-align:center">守烛人秘典 · 核心机制一览</h3>
          <div class="help-sec"><h4 style="color:var(--candle)">◆ 魂烛、燃血续烛与诡秘魂瓶</h4><p>每回合恢复基础 3 点烛火出牌；点击【燃血续烛】每回合可 1 次用 5 生命 + 12 侵蚀换取 +1 烛火。顶部栏最多携带 3 瓶【诡秘魂瓶】，战斗中左键点击 0 费随时饮用！</p></div>
          <div class="help-sec"><h4 style="color:var(--dread)">◆ 侵蚀风险回报 (0 ~ 100%)</h4><p>• <b>40~74【窥秘】</b>：所有攻击伤害 +25%，并激活卡牌的【窥秘】特效。<br/>• <b>75~99【临渊】</b>：伤害 +50%（配「裂纹单片镜」+65%），每回合额外抽 1 张牌！<br/>• <b>满 100【理智崩塌】</b>：受到 10 点心灵反噬并塞入诅咒，侵蚀回落至 50（持有「魂镜残片」时免疫反噬并反轰全场 24 点镜影伤害）。</p></div>
          <div class="help-sec"><h4 style="color:var(--scorch)">◆ 三大构筑流派（48 张牌 / 18 件遗物）</h4><p>• <b>【灼痕】</b>：回合末自动灼烧敌人并减少 1/3 层数，可被「灰烬引爆」「熔火长枪」引爆放大。<br/>• <b>【流血】</b>：敌人行动前直接扣血并减半层数，配合「血宴盛宴」「裂脉重击」滚雪球。<br/>• <b>【回响】</b>：「裂镜重影」使下一张攻击/技能牌零耗触发两次！</p></div>
          <div class="help-sec"><h4 style="color:var(--ward)">◆ 暗影迷雾与快捷操作</h4><p>• 若敌人意图显示「???」，将鼠标烛光移近敌人或保持烛火 ≥ 2 即可窥破！<br/>• 支持鼠标拖拽出牌或单击选牌；数字键 1-9 快捷选牌，E / 空格 结束回合，右键 / ESC 取消。</p></div>
          <button type="button" class="g-btn primary" id="h-close" style="align-self:center;min-width:190px;margin-top:8px">我明白了</button>
        </div>`;
      this.modalRoot.hidden = false;
      this.modalRoot.querySelector('#h-close').onclick = () => { this.audio.play('click'); this.closeModal(); };
    }

    closeModal() { this.modalRoot.hidden = true; this.modalRoot.innerHTML = ''; this.hideTooltip(); }
  }

  window.addEventListener('DOMContentLoaded', () => { window.ashenApp = new AshenWickApp(); });
})();
