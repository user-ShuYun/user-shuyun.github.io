// 《烬烛契约 · THE ASHEN WICK》V2.0 完整肉鸽构筑 & 战斗引擎 (100% 同步桌面版机制)
(function () {
  const DATA = window.ASHEN_DATA;

  const CONST = {
    BASE_CANDLE: 3,
    BASE_DRAW: 5,
    MAX_HAND_SIZE: 10,
    MAX_VIALS: 3,
    DREAD_TOUCHED: 40,
    DREAD_ABYSS: 75,
    DREAD_SHATTER: 100,
    DREAD_SHATTER_DMG: 10,
    DREAD_SHATTER_RESET: 50,
    BLOOD_BURN_HP_COST: 5,
    BLOOD_BURN_DREAD_GAIN: 12,
    BLOOD_BURN_CANDLE_GAIN: 1,
  };

  const NODE_META = {
    combat: { name: '暗影遭遇', glyph: '战', color: '#eec476', desc: '迎战祭坛中的诡异怪物。胜出后获得余烬碎屑、概率掉落诡秘魂瓶与 3 选 1 塔罗新牌。' },
    elite: { name: '堕落精英', glyph: '煞', color: '#f5525c', desc: '迎战铁面告解官或双生裂镜魔影！击败必得【圣骸遗物】+ 随身魂瓶 + 高概率稀有强化牌！' },
    event: { name: '诡异事件', glyph: '诡', color: '#ca84ff', desc: '步入深邃回廊的奇异遭遇，在理智、鲜血、魂瓶与珍宝之间做出命运抉择。' },
    sanctuary: { name: '守烛篝火', glyph: '烛', color: '#ffc660', desc: '暂歇片刻：重燃魂烛回复生命与降低侵蚀、铭刻强化(+)卡牌，或焚毁精简旧牌。' },
    shop: { name: '黑市当铺', glyph: '市', color: '#80d6f8', desc: '用余烬碎屑购买心仪卡牌、强力圣骸遗物、诡秘魂瓶，或付费永久焚毁诅咒/废牌。' },
    boss: { name: '终焉司钟者', glyph: '钟', color: '#ff5c66', desc: '第七重夜幕的守墓主宰！拥有两阶段形态与丧钟召唤机制，做好万全构筑再赴死战！' },
  };

  const RELIC_MAP = Object.fromEntries(DATA.relics.map(r => [r.id, r]));
  const VIAL_MAP = Object.fromEntries(DATA.vials.map(v => [v.id, v]));
  const HERO_MAP = Object.fromEntries(DATA.heroes.map(h => [h.id, h]));

  let _uidSeq = 1;
  const randInt = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const choice = arr => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = arr => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const sample = (arr, n) => shuffle(arr).slice(0, Math.min(n, arr.length));

  function makeCard(cardId, upgraded = false) {
    const base = DATA.cards[cardId];
    const c = JSON.parse(JSON.stringify(base));
    c.uid = _uidSeq++;
    if (upgraded) upgradeCard(c);
    return c;
  }

  function cloneCard(card) {
    const c = JSON.parse(JSON.stringify(card));
    c.uid = _uidSeq++;
    return c;
  }

  function upgradeCard(card) {
    if (card.upgraded || card.card_type === 'curse') return card;
    card.upgraded = true;
    if (card.upgrade_patch) {
      Object.entries(card.upgrade_patch).forEach(([k, v]) => { card[k] = v; });
    }
    return card;
  }

  function cardDisplayName(c) { return c.upgraded ? `${c.name}+` : c.name; }
  function cardDisplayDesc(c) { return (c.upgraded && c.upgraded_desc) ? c.upgraded_desc : c.desc; }

  function getDraftPool(rarity = null) {
    return Object.values(DATA.cards)
      .filter(c => c.rarity !== 'starter' && c.rarity !== 'curse' && (!rarity || c.rarity === rarity))
      .map(c => c.id);
  }

  function rollRandomRelic(ownedSet) {
    const pool = DATA.relics.filter(r => !ownedSet.has(r.id) && r.rarity !== 'starter');
    return pool.length ? choice(pool) : null;
  }

  function rollRandomVial() { return choice(DATA.vials); }

  // ==================== 敌人定义与 AI 意图 ====================
  const ENEMY_TEMPLATES = {
    acolyte: ['空眼侍僧', '余烬教团', 'acolyte', 38, false, false],
    wax_hound: ['蜡骨猎犬', '烛台魔物', 'wax_hound', 34, false, false],
    bone_raven: ['三瞳骸鸦', '不祥渡鸦', 'bone_raven', 29, false, false],
    mirror_wraith: ['裂镜怨灵', '深渊幻影', 'mirror_wraith', 50, false, false],
    shadow_twin: ['无面残影', '暗影拟态', 'shadow_twin', 46, false, false],
    confessor: ['铁面告解官', '堕落精英', 'confessor', 86, true, false],
    spectral_bell: ['丧钟回响', '幽灵钟影', 'spectral_bell', 24, false, false],
    bellkeeper: ['深渊司钟者 · 玛拉基', '终焉守烛者', 'bellkeeper', 150, false, true],
  };

  class Enemy {
    constructor(id, hpScale = 1.0) {
      const [name, title, spriteKey, baseHp, isElite, isBoss] = ENEMY_TEMPLATES[id];
      this.uid = _uidSeq++;
      this.id = id;
      this.name = name;
      this.title = title;
      this.spriteKey = spriteKey;
      this.maxHp = Math.round(baseHp * hpScale);
      this.hp = this.maxHp;
      this.isElite = isElite;
      this.isBoss = isBoss;
      this.block = 0;
      this.strength = 0;
      this.scorch = 0;
      this.bleed = 0;
      this.weak = 0;
      this.vuln = 0;
      this.turnIndex = 0;
      this.phase = 1;
      this.alive = true;
      this.intent = { kind: 'attack', value: 6, hits: 1, dread: 0, block: 0, buffStr: 0, curseId: '', weak: 0, vuln: 0, heal: 0, summonId: '', hidden: false, label: '袭击' };
    }

    rollIntent(aliveCount = 1) {
      const t = this.turnIndex;
      const mk = (o) => Object.assign({ kind: 'attack', value: 0, hits: 1, dread: 0, block: 0, buffStr: 0, curseId: '', weak: 0, vuln: 0, heal: 0, summonId: '', hidden: false, label: '' }, o);

      if (this.id === 'acolyte') {
        const c = t % 3;
        this.intent = c === 0 ? mk({ kind: 'attack', value: 8, label: '香炉重击' })
          : c === 1 ? mk({ kind: 'dread', value: 5, dread: 14, block: 6, label: '空洞诵经' })
          : mk({ kind: 'debuff', value: 6, curseId: 'whisper_echo', label: '灌注低语' });
      } else if (this.id === 'wax_hound') {
        const c = t % 3;
        this.intent = c === 0 ? mk({ kind: 'multi_attack', value: 4, hits: 2, label: '利齿连咬' })
          : c === 1 ? mk({ kind: 'defend', value: 7, block: 7, label: '烛泪凝壳' })
          : mk({ kind: 'buff', buffStr: 2, dread: 8, label: '燃芯狂嚎' });
      } else if (this.id === 'bone_raven') {
        const c = t % 3;
        this.intent = c === 0 ? mk({ kind: 'multi_attack', value: 4, hits: 2, label: '三瞳啄击' })
          : c === 1 ? mk({ kind: 'dread', value: 4, dread: 15, vuln: 1, label: '灾厄凝视' })
          : mk({ kind: 'defend', block: 8, buffStr: 1, label: '骸翼栖息' });
      } else if (this.id === 'mirror_wraith') {
        const c = t % 3;
        this.intent = c === 0 ? mk({ kind: 'dread', value: 7, dread: 16, label: '镜瞳窥视' })
          : c === 1 ? mk({ kind: 'attack', value: 11, curseId: 'whisper_echo', label: '碎镜折影' })
          : mk({ kind: 'defend', block: 11, heal: 5, label: '幽帷愈合' });
      } else if (this.id === 'shadow_twin') {
        const c = t % 3;
        this.intent = c === 0 ? mk({ kind: 'attack', value: 10, hidden: true, label: '暗影突袭' })
          : c === 1 ? mk({ kind: 'dread', value: 6, dread: 16, heal: 5, hidden: true, label: '窃魂低语' })
          : mk({ kind: 'multi_attack', value: 6, hits: 2, label: '双影割裂' });
      } else if (this.id === 'confessor') {
        const c = t % 4;
        this.intent = c === 0 ? mk({ kind: 'attack', value: 14, label: '铁枷惩戒' })
          : c === 1 ? mk({ kind: 'debuff', value: 8, weak: 2, dread: 14, label: '痛悔锁链' })
          : c === 2 ? mk({ kind: 'buff', block: 12, buffStr: 3, curseId: 'black_wax', label: '黑蜡告解' })
          : mk({ kind: 'multi_attack', value: 8, hits: 2, label: '血腥鞭笞' });
      } else if (this.id === 'spectral_bell') {
        this.intent = t % 2 === 0
          ? mk({ kind: 'dread', value: 6, dread: 11, label: '回响丧钟' })
          : mk({ kind: 'buff', value: 5, buffStr: 2, dread: 8, label: '共振颂歌' });
      } else if (this.id === 'bellkeeper') {
        const c = t % 3;
        if (this.phase === 1) {
          this.intent = (c === 0 && aliveCount < 2) ? mk({ kind: 'summon', block: 12, summonId: 'spectral_bell', label: '唤起丧钟' })
            : c === 1 ? mk({ kind: 'attack', value: 13, dread: 12, label: '青铜重锤' })
            : mk({ kind: 'attack', value: 17, curseId: 'whisper_echo', label: '午夜钟鸣' });
        } else {
          this.intent = c === 0 ? mk({ kind: 'multi_attack', value: 9, hits: 2, dread: 14, label: '裂隙审判' })
            : c === 1 ? (aliveCount < 2
              ? mk({ kind: 'summon', block: 15, heal: 8, summonId: 'spectral_bell', label: '时沙逆流' })
              : mk({ kind: 'buff', block: 16, heal: 10, buffStr: 2, label: '深渊共鸣' }))
            : mk({ kind: 'attack', value: 21, dread: 10, curseId: 'black_wax', label: '终焉丧钟' });
        }
      }
    }
  }

  function buildEncounter(layer, nodeType) {
    let enemies = [];
    if (nodeType === 'boss') {
      enemies = [new Enemy('bellkeeper')];
    } else if (nodeType === 'elite') {
      if (Math.random() < 0.55) {
        enemies = layer <= 4 ? [new Enemy('confessor', 0.96)] : [new Enemy('confessor', 1.08), new Enemy('bone_raven', 0.85)];
      } else {
        const w = new Enemy('mirror_wraith', layer <= 4 ? 1.18 : 1.28);
        w.name = '深渊裂镜主母'; w.isElite = true;
        const t = new Enemy('shadow_twin', layer <= 4 ? 0.95 : 1.08);
        t.isElite = true;
        enemies = [w, t];
      }
    } else {
      const pools = layer === 1
        ? [['acolyte'], ['wax_hound'], ['bone_raven', 'bone_raven']]
        : layer <= 3
        ? [['acolyte', 'bone_raven'], ['wax_hound', 'acolyte'], ['mirror_wraith']]
        : layer <= 5
        ? [['mirror_wraith', 'bone_raven'], ['shadow_twin', 'wax_hound'], ['acolyte', 'shadow_twin']]
        : [['mirror_wraith', 'shadow_twin'], ['wax_hound', 'mirror_wraith'], ['acolyte', 'acolyte', 'bone_raven']];
      const chosen = choice(pools);
      const scale = 1.0 + Math.max(0, layer - 2) * 0.06;
      enemies = chosen.map(id => new Enemy(id, scale));
    }
    enemies.forEach(e => e.rollIntent(enemies.length));
    return enemies;
  }

  // ==================== 整局肉鸽状态 (RunState) ====================
  class RunState {
    constructor(heroId = 'cinder_keeper') {
      this.hero = HERO_MAP[heroId] || HERO_MAP.cinder_keeper;
      this.maxHp = this.hero.max_hp;
      this.hp = this.hero.max_hp;
      this.gold = this.hero.start_gold;
      this.dread = this.hero.start_dread;
      this.deck = this.hero.starter_cards.map(id => makeCard(id));
      this.relics = [RELIC_MAP[this.hero.start_relic_id]];
      this.vials = [VIAL_MAP[this.hero.start_vial_id]];
      this.seenEventIds = new Set();

      this.enemiesSlain = 0;
      this.cardsPlayed = 0;
      this.combatsWon = 0;
      this.maxSingleHit = 0;
      this.vialsUsed = 0;

      this.nodes = {};
      this.layers = [];
      this.currentNodeId = null;
      this.currentLayer = 0;
      this._generateMap();
    }

    get ownedRelicIds() { return new Set(this.relics.map(r => r.id)); }
    hasRelic(id) { return this.relics.some(r => r.id === id); }
    get baseCandle() { return CONST.BASE_CANDLE + (this.hasRelic('cathedral_key') ? 1 : 0); }

    heal(amt) {
      const old = this.hp;
      this.hp = Math.min(this.maxHp, this.hp + Math.max(0, amt));
      return this.hp - old;
    }
    loseHp(amt) { this.hp = Math.max(1, this.hp - Math.max(0, amt)); }
    changeDread(delta) { this.dread = Math.max(0, Math.min(95, this.dread + delta)); }

    addVial(vial = null) {
      if (this.vials.length >= CONST.MAX_VIALS) return null;
      const v = vial || rollRandomVial();
      this.vials.push(v);
      return v;
    }

    addRelic(relic) {
      if (!relic || this.hasRelic(relic.id)) return null;
      this.relics.push(relic);
      if (relic.id === 'obsidian_heart') { this.maxHp += 14; this.hp = Math.min(this.maxHp, this.hp + 14); }
      else if (relic.id === 'hourglass_dust') { this.maxHp += 6; this.hp = Math.min(this.maxHp, this.hp + 6); }
      return relic;
    }

    _generateMap() {
      const blueprints = [
        ['combat', 'combat'],
        shuffle(['combat', 'event', 'combat']),
        shuffle(['elite', 'shop', 'event']),
        shuffle(['sanctuary', 'combat', 'event']),
        shuffle(['elite', 'combat', 'event']),
        ['sanctuary', 'shop'],
        ['boss'],
      ];
      this.nodes = {};
      this.layers = [];
      blueprints.forEach((types, li) => {
        const layerNum = li + 1;
        const row = [];
        const xNorm = 0.08 + (li / 6) * 0.84;
        types.forEach((ntype, ci) => {
          let yNorm = types.length === 1 ? 0.50 : types.length === 2 ? (ci === 0 ? 0.30 : 0.70) : (0.20 + ci * 0.30);
          if (layerNum !== 1 && layerNum !== 7) yNorm += (Math.random() - 0.5) * 0.05;
          const nid = `L${layerNum}_${ci}`;
          const node = { id: nid, layer: layerNum, col: ci, nodeType: ntype, x: xNorm, y: yNorm, nextIds: [], visited: false };
          this.nodes[nid] = node;
          row.push(node);
        });
        this.layers.push(row);
      });

      for (let i = 0; i < this.layers.length - 1; i++) {
        const cur = this.layers[i], nxt = this.layers[i + 1];
        const inc = Object.fromEntries(nxt.map(n => [n.id, 0]));
        cur.forEach((node, ci) => {
          let targets = [];
          if (nxt.length === 1) targets = [0];
          else if (cur.length === nxt.length) {
            targets = [ci];
            const adj = [ci - 1, ci + 1].filter(j => j >= 0 && j < nxt.length);
            if (adj.length && Math.random() < 0.75) targets.push(choice(adj));
          } else if (cur.length < nxt.length) targets = ci === 0 ? [0, 1] : [1, 2];
          else targets = ci === 0 ? [0] : (ci === 2 ? [1] : [0, 1]);

          [...new Set(targets)].sort().forEach(ti => {
            const tid = nxt[ti].id;
            node.nextIds.push(tid);
            inc[tid]++;
          });
        });
        nxt.forEach((nnode, ti) => {
          if (inc[nnode.id] === 0) cur[Math.min(ti, cur.length - 1)].nextIds.push(nnode.id);
        });
      }
    }

    getAvailableNodeIds() {
      if (!this.currentNodeId) return new Set(this.layers[0].map(n => n.id));
      return new Set(this.nodes[this.currentNodeId].nextIds);
    }

    advanceTo(nodeId) {
      const node = this.nodes[nodeId];
      node.visited = true;
      this.currentNodeId = nodeId;
      this.currentLayer = node.layer;
      return node;
    }

    rollCardRewards(isElite = false) {
      const common = getDraftPool('common'), uncommon = getDraftPool('uncommon'), rare = getDraftPool('rare');
      const ids = [];
      for (let i = 0; i < 3; i++) {
        const r = Math.random();
        let pool = isElite ? ((i === 0 || r < 0.38) ? rare : uncommon)
          : (r < 0.16 + this.currentLayer * 0.03 ? rare : r < 0.56 ? uncommon : common);
        let avail = pool.filter(id => !ids.includes(id));
        if (!avail.length) avail = getDraftPool().filter(id => !ids.includes(id));
        ids.push(choice(avail));
      }
      return ids.map(id => {
        const c = makeCard(id);
        if (Math.random() < (isElite ? 0.30 : 0.10 + this.currentLayer * 0.02)) upgradeCard(c);
        return c;
      });
    }

    buildShopInventory() {
      const disc = this.hasRelic('whispering_coin') ? 0.8 : 1.0;
      const cards = sample(getDraftPool(), 5).map(id => {
        const c = makeCard(id);
        const base = { common: 45, uncommon: 75, rare: 115 }[c.rarity] || 60;
        return { card: c, price: Math.floor(base * disc), sold: false };
      });
      const relics = [];
      const tempOwned = this.ownedRelicIds;
      for (let i = 0; i < 2; i++) {
        const rel = rollRandomRelic(tempOwned);
        if (rel) {
          tempOwned.add(rel.id);
          relics.push({ relic: rel, price: Math.floor((rel.rarity === 'common' ? 115 : 160) * disc), sold: false });
        }
      }
      const purgeBase = this.hasRelic('gilded_mask') ? 30 : 60;
      return {
        cards,
        relics,
        vial: { vial: rollRandomVial(), price: Math.floor(45 * disc), sold: false },
        purgePrice: Math.floor(purgeBase * disc),
        purgeUsed: false,
      };
    }

    pickEvent() {
      const unseen = DATA.events.filter(ev => !this.seenEventIds.has(ev.id));
      const ev = choice(unseen.length ? unseen : DATA.events);
      this.seenEventIds.add(ev.id);
      return ev;
    }

    _removeWeakestCard() {
      for (const prio of ['curse', 'starter']) {
        const idx = this.deck.findIndex(c => c.rarity === prio);
        if (idx >= 0) return cardDisplayName(this.deck.splice(idx, 1)[0]);
      }
      if (this.deck.length > 5) return cardDisplayName(this.deck.pop());
      return '无';
    }

    _upgradeRandomCards(count) {
      const cands = shuffle(this.deck.filter(c => !c.upgraded && c.card_type !== 'curse'));
      const names = [];
      cands.slice(0, count).forEach(c => { upgradeCard(c); names.push(cardDisplayName(c)); });
      return names;
    }

    resolveEventChoice(actionId) {
      switch (actionId) {
        case 'confess_listen': {
          const rel = this.addRelic(rollRandomRelic(this.ownedRelicIds));
          this.changeDread(24); this.deck.push(makeCard('whisper_echo'));
          return `格栅后递出一件冰冷圣骸——获得${rel ? `【${rel.name}】` : '一堆温热骨灰'}！但低语萦绕耳畔（侵蚀 +24，牌组加入「低语回响」）。`;
        }
        case 'confess_pay': {
          if (this.gold < 35) return '你的余烬不足 35，格栅沉默地关上了。';
          this.gold -= 35; const rem = this._removeWeakestCard(); this.changeDread(-20);
          return `余烬在暗中化作灰烟。已净化「${rem}」，侵蚀降低 20。`;
        }
        case 'confess_leave': return `你压下好奇转身离去，冷风令头脑清明（回复 ${this.heal(8)} 点生命）。`;
        case 'watch_rewind': {
          this.loseHp(10); const n = this._upgradeRandomCards(2);
          return `鲜血渗入齿轮，时间倒流了一瞬！失去 10 生命，强化了：${n.join('、') || '无'}。`;
        }
        case 'watch_smash': this.gold += 65; this.changeDread(15); return '银壳碎裂，发出哭泣般的鸣响。拾得 65 余烬碎屑（侵蚀 +15）。';
        case 'watch_close': { const h = this.heal(10); this.changeDread(-12); return `表盖合拢，逆行的嘀嗒声终于平息（回复 ${h} 生命，侵蚀 -12）。`; }
        case 'mirror_trade': {
          this.maxHp = Math.max(24, this.maxHp - 6); this.hp = Math.min(this.hp, this.maxHp);
          const c = makeCard(choice(getDraftPool('rare')), true); this.deck.push(c);
          return `镜中身影向你鞠躬致意。最大生命 -6，获得强化稀有牌【${cardDisplayName(c)}】！`;
        }
        case 'mirror_gaze': {
          this.changeDread(22); const rel = this.addRelic(rollRandomRelic(this.ownedRelicIds));
          if (rel) return `瞳孔映出无数重叠烛影（侵蚀 +22），从镜框下摸出了圣骸【${rel.name}】！`;
          this.gold += 65; return '瞳孔映出无数烛影（侵蚀 +22），镜下散落着 65 余烬碎屑！';
        }
        case 'mirror_cover': this.gold += 45; return '黑布落下，窥视感消散。你在镜座下发现 45 余烬碎屑。';
        case 'altar_blood': {
          this.loseHp(10); this.maxHp += 12; this.hp = Math.min(this.maxHp, this.hp + 12);
          const n = this._upgradeRandomCards(1);
          return `七根黑烛骤然绽出金焰！失去 10 生命，最大生命 +12，强化了「${n[0] || '无'}」。`;
        }
        case 'altar_salt': { const h = this.heal(20); this.dread = 0; return `洁白圣盐驱散了脑海中的低语（回复 ${h} 生命，侵蚀归零）。`; }
        case 'altar_ash': this.gold += 55; return '你收拢了祭坛中尚带余温的灰烬，获得 55 余烬碎屑。';
        case 'dice_high': {
          if (Math.random() < 0.60) {
            this.gold += 90; const rel = this.addRelic(rollRandomRelic(this.ownedRelicIds));
            return `六瞳骨骰齐齐睁开金色眼仁——大胜！获得 90 余烬碎屑${rel ? `与圣骸【${rel.name}】` : ''}！`;
          }
          this.loseHp(12); this.changeDread(18);
          return '骨骰滚出空白惨面，偶人发出枯枝折断般的笑声……失去 12 生命，侵蚀 +18！';
        }
        case 'dice_safe': {
          if (this.gold < 25) return '你的余烬不足 25，无头偶人收起了骨骰。';
          this.gold -= 25;
          const c = makeCard(choice([...getDraftPool('uncommon'), ...getDraftPool('rare')]));
          this.deck.push(c); return `偶人推给你一张暗金塔罗牌：获得【${cardDisplayName(c)}】！`;
        }
        case 'dice_leave': this.changeDread(-10); return '你按住躁动的魂烛转身离开赌桌，侵蚀降低 10。';
        case 'scribe_copy': {
          const c = makeCard('forbidden_script', true); this.deck.push(c); this.changeDread(20);
          return `炽热墨痕烙入牌组：获得【${cardDisplayName(c)}】！脑海中响起诵经声（侵蚀 +20）。`;
        }
        case 'scribe_burn': {
          if (this.gold < 40) return '你的余烬不足 40，抄经人头也不抬地继续书写。';
          this.gold -= 40; const rem = this._removeWeakestCard(); const h = this.heal(12);
          return `罪卷在火焰中化灰：净化了「${rem}」，并回复 ${h} 点生命。`;
        }
        case 'scribe_snuff': {
          this.gold += 40; const c = makeCard(choice(getDraftPool('common')), true); this.deck.push(c);
          return `油灯熄灭，抄经人化作烟尘。你带走 40 余烬与强化牌【${cardDisplayName(c)}】。`;
        }
        case 'gargoyle_vials': {
          this.changeDread(12);
          const got = [this.addVial(), this.addVial()].filter(Boolean).map(v => v.name);
          if (got.length) return `灵液凝结于掌心：获得魂瓶【${got.join('】【')}】（侵蚀 +12）。`;
          this.gold += 45; return '你的魂瓶腰带已满，只得将溢出的灵液化作 45 余烬碎屑（侵蚀 +12）。';
        }
        case 'gargoyle_clean': {
          const h = this.heal(14); const v = this.addVial();
          return `石像鬼微微颔首，回复 ${h} 点生命${v ? `并赠予魂瓶【${v.name}】` : '（魂瓶已满）'}。`;
        }
        case 'gargoyle_gem': this.loseHp(7); this.gold += 70; return '碎石划破手掌（失去 7 生命），但你成功撬下了价值 70 余烬的秘银宝石。';
        case 'dealer_forge': {
          this.changeDread(14); const n = this._upgradeRandomCards(2);
          return `暗影牌手弹指轻点，两张牌绽放鎏金光辉：${n.join('、') || '无'}（侵蚀 +14）。`;
        }
        case 'dealer_rare': {
          if (this.gold < 35) return '余烬不足 35，牌手轻笑一声隐入暗雾。';
          this.gold -= 35; const c = makeCard(choice(getDraftPool('rare')), true); this.deck.push(c);
          return `你翻开盲盒塔罗——金光四溢！获得强化稀有牌【${cardDisplayName(c)}】！`;
        }
        case 'dealer_decline': this.gold += 35; this.changeDread(-10); return '牌手礼貌欠身，留下 35 余烬碎屑作为见面礼（侵蚀 -10）。';
        case 'corpse_loot_all': {
          const rel = this.addRelic(rollRandomRelic(this.ownedRelicIds));
          const v = this.addVial(); this.deck.push(makeCard('black_wax'));
          const p = []; if (rel) p.push(`圣骸【${rel.name}】`); if (v) p.push(`魂瓶【${v.name}】`);
          if (!p.length) this.gold += 60;
          return `你搜出 ${p.join(' 与 ') || '60 余烬'}！但沾染了冰冷黑蜡（牌组加入「黑蜡缠指」）。`;
        }
        case 'corpse_loot_safe': {
          this.gold += 45; const v = this.addVial();
          return `你小心地取走 45 余烬碎屑${v ? `与魂瓶【${v.name}】` : ''}，未惊动残骸中的执念。`;
        }
        case 'corpse_pray': { this.changeDread(-25); const h = this.heal(15); return `微弱安魂火抚平了钟楼下的躁动（侵蚀 -25，回复 ${h} 生命）。`; }
        default: return '黑暗归于沉寂。';
      }
    }
  }

  // ==================== 回合制卡牌战斗引擎 (CombatEngine) ====================
  class CombatEngine {
    constructor(run, enemies, isElite = false, isBoss = false) {
      this.run = run;
      this.enemies = enemies;
      this.isElite = isElite;
      this.isBoss = isBoss;

      this.drawPile = shuffle(run.deck.map(cloneCard));
      this.hand = [];
      this.discardPile = [];
      this.exhaustPile = [];

      this.turn = 0;
      this.candleMax = run.baseCandle;
      this.candle = this.candleMax;
      this.block = 0;
      this.weak = 0;
      this.vuln = 0;

      this.dread = Math.min(60, run.dread);
      this.bloodBurnUsed = false;
      this.hurtThisTurn = false;
      this.hurtCountCombat = 0;
      this.firstHpLossTriggered = false;
      this.attacksPlayedCount = 0;
      this.cardsPlayedThisTurn = 0;
      this.firstSkillThisTurn = false;
      this.firstAttackCombatDone = false;

      this.ritualPyre = 0;
      this.ritualChalice = 0;
      this.ritualGaze = 0;
      this.ritualAnchor = 0;
      this.waxThorns = 0;
      this.echoCharges = 0;
      this.nextTurnBonusDraw = 0;

      this.phase = 'player';
      this.combatLog = [];
      this.events = [];

      this._startCombat();
    }

    emit(kind, payload = {}) { this.events.push({ kind, ...payload }); }
    popEvents() { const out = this.events.slice(); this.events.length = 0; return out; }
    log(msg) { this.combatLog.push(msg); if (this.combatLog.length > 6) this.combatLog.shift(); }
    aliveEnemies() { return this.enemies.filter(e => e.alive && e.hp > 0); }

    getDreadState() {
      if (this.dread >= CONST.DREAD_ABYSS) return { name: '临渊', mult: this.run.hasRelic('cracked_monocle') ? 1.65 : 1.50 };
      if (this.dread >= CONST.DREAD_TOUCHED) return { name: '窥秘', mult: 1.25 };
      return { name: '清醒', mult: 1.0 };
    }

    effectiveCost(card) {
      if (card.special === 'abyss_free' && this.dread >= CONST.DREAD_ABYSS) return 0;
      return Math.max(0, card.cost);
    }

    canPlayCard(card) {
      if (this.phase !== 'player') return false;
      if (this.effectiveCost(card) > this.candle) return false;
      if (card.hp_cost > 0 && this.run.hp <= card.hp_cost) return false;
      return true;
    }

    hasAnyPlayableCard() { return this.hand.some(c => this.canPlayCard(c)); }
    canBloodBurn() { return this.phase === 'player' && !this.bloodBurnUsed && this.run.hp > CONST.BLOOD_BURN_HP_COST; }

    calcCardDamage(card, target = null) {
      let base = card.damage;
      if (card.special === 'touched_bonus_dmg' && this.dread >= CONST.DREAD_TOUCHED) base += card.special_val;
      else if (card.special === 'abyss_rift_bonus' && this.dread >= CONST.DREAD_ABYSS) base += card.special_val;
      else if (card.special === 'dmg_per_scorch' && target) base += target.scorch * card.special_val;
      else if (card.special === 'dmg_per_hurt_combat') base += this.hurtCountCombat * card.special_val;
      if (base <= 0) return 0;
      if (card.card_type === 'attack' && !this.firstAttackCombatDone && this.run.hasRelic('blood_bell')) base += 6;
      let val = base * this.getDreadState().mult;
      if (this.weak > 0) val *= 0.75;
      if (target && target.vuln > 0) val *= 1.35;
      return Math.max(1, Math.round(val));
    }

    calcEnemyDamage(enemy, baseVal) {
      let val = Math.max(0, baseVal + enemy.strength);
      if (enemy.weak > 0) val = Math.round(val * 0.75);
      if (this.vuln > 0) val = Math.round(val * 1.35);
      return Math.max(0, val);
    }

    _startCombat() {
      if (this.run.hasRelic('amber_tallow')) {
        this.block += 6;
        const alives = this.aliveEnemies();
        if (alives.length) {
          const t = choice(alives);
          const sc = 2 + (this.run.hasRelic('cinder_censer') ? 2 : 0);
          t.scorch += sc;
          this.emit('enemy_fx', { fx: 'flame', enemy: t, text: `灼痕 +${sc}` });
        }
        this.log('【琥珀残烛】护盾 +6 并灼烧敌影。');
      }
      if (this.run.hasRelic('hourglass_dust')) {
        const v = this.run.addVial();
        if (v) this.log(`【时沙残晶】凝结出魂瓶【${v.name}】！`);
      }
      if (this.run.hasRelic('cathedral_key')) {
        this.addDread(18, true);
        this.log('【大教堂秘钥】低鸣：侵蚀 +18。');
      }
      this.startPlayerTurn();
    }

    startPlayerTurn() {
      if (this._checkEnd()) return;
      this.turn++;
      this.phase = 'player';
      this.bloodBurnUsed = false;
      this.hurtThisTurn = false;
      this.waxThorns = 0;
      this.echoCharges = 0;
      this.cardsPlayedThisTurn = 0;
      this.firstSkillThisTurn = false;
      if (this.turn > 1) this.block = 0;
      this.candleMax = this.run.baseCandle;
      this.candle = this.candleMax;

      if (this.ritualAnchor > 0) {
        this.dread = Math.max(0, this.dread - this.ritualAnchor);
        this.gainBlock(this.ritualAnchor <= 10 ? 4 : 6);
      }
      if (this.dread >= CONST.DREAD_TOUCHED && this.run.hasRelic('abyssal_prism')) {
        this.candle += 1;
        this.emit('player_fx', { fx: 'dread', text: '棱镜 +1烛火' });
      }
      let extraDraw = this.nextTurnBonusDraw;
      this.nextTurnBonusDraw = 0;
      if (this.turn === 1 && this.run.hasRelic('bone_dice')) {
        this.candle += 1; extraDraw += 1;
        this.emit('sfx', { name: 'relic' });
        this.log('【古旧骨骰】首回合烛火 +1，抽牌 +1！');
      }
      if (this.dread >= CONST.DREAD_ABYSS) {
        extraDraw += 1;
        this.log('【临渊】思维狂飙：本回合额外抽 1 张牌！');
      }
      if (this.dread >= CONST.DREAD_TOUCHED && this.run.hasRelic('cracked_monocle')) {
        this.block += 6;
        this.emit('player_fx', { fx: 'ward', text: '+6 护盾' });
      }
      this.drawCards(CONST.BASE_DRAW + extraDraw);
    }

    drawCards(count) {
      for (let i = 0; i < count; i++) {
        if (this.hand.length >= CONST.MAX_HAND_SIZE) break;
        if (!this.drawPile.length) {
          if (!this.discardPile.length) break;
          this.drawPile = shuffle(this.discardPile);
          this.discardPile = [];
        }
        this.hand.push(this.drawPile.pop());
        this.emit('sfx', { name: 'card_draw', volume: 0.6 });
      }
    }

    useVial(slotIdx) {
      if (this.phase !== 'player' || slotIdx < 0 || slotIdx >= this.run.vials.length) return false;
      const vial = this.run.vials.splice(slotIdx, 1)[0];
      this.run.vialsUsed++;
      this.emit('sfx', { name: 'relic' });
      this.log(`使用魂瓶【${vial.name}】！`);
      if (vial.id === 'vial_blood') {
        const h = this.run.heal(18);
        this.emit('sfx', { name: 'heal' });
        this.emit('player_fx', { fx: 'heal', text: `+${h} 圣血` });
      } else if (vial.id === 'vial_cinder') {
        this.aliveEnemies().forEach(e => {
          this._damageEnemy(e, 8, 'flame', '燃烬');
          if (e.alive) {
            const sc = 7 + (this.run.hasRelic('cinder_censer') ? 2 : 0);
            e.scorch += sc;
            this.emit('enemy_fx', { fx: 'flame', enemy: e, text: `灼痕 +${sc}` });
          }
        });
      } else if (vial.id === 'vial_salt') {
        this.dread = 0; this.gainBlock(14);
        this.emit('player_fx', { fx: 'ward', text: '圣盐净化!' });
      } else if (vial.id === 'vial_ink') {
        this.candle += 2; this.drawCards(3); this.addDread(15);
        this.emit('player_fx', { fx: 'dread', text: '+2烛火 +3牌' });
      } else if (vial.id === 'vial_venom') {
        this.aliveEnemies().forEach(e => {
          const bl = 8 + (this.run.hasRelic('velvet_fang') ? 2 : 0);
          e.bleed += bl; e.vuln += 2;
          this.emit('enemy_fx', { fx: 'blood', enemy: e, text: `流血+${bl} 脆弱+2` });
        });
      } else if (vial.id === 'vial_mist') {
        this.gainBlock(20);
        this.aliveEnemies().forEach(e => { e.weak += 2; this.emit('enemy_fx', { fx: 'dread', enemy: e, text: '虚弱 +2' }); });
      }
      this._checkEnd();
      return true;
    }

    useBloodBurn() {
      if (!this.canBloodBurn()) return false;
      this.bloodBurnUsed = true;
      this._playerSelfDamage(CONST.BLOOD_BURN_HP_COST);
      this.candle += CONST.BLOOD_BURN_CANDLE_GAIN;
      this.addDread(CONST.BLOOD_BURN_DREAD_GAIN);
      this.emit('sfx', { name: 'flame' });
      this.emit('player_fx', { fx: 'blood', text: '燃血续烛 +1烛火' });
      this.log(`燃血续烛：失去 ${CONST.BLOOD_BURN_HP_COST} 生命，获得 +1 烛火！`);
      this._checkEnd();
      return true;
    }

    playCard(cardIndex, target = null) {
      if (this.phase !== 'player' || cardIndex < 0 || cardIndex >= this.hand.length) return false;
      const card = this.hand[cardIndex];
      if (!this.canPlayCard(card)) return false;

      const alives = this.aliveEnemies();
      if (card.target === 'enemy') {
        if (!target || !target.alive) {
          if (!alives.length) return false;
          target = alives[0];
        }
      }

      this.candle -= this.effectiveCost(card);
      this.hand.splice(cardIndex, 1);
      this.run.cardsPlayed++;

      let triggers = 1;
      if (this.echoCharges > 0 && (card.card_type === 'attack' || card.card_type === 'skill') && card.special !== 'echo_next') {
        this.echoCharges--;
        triggers = 2;
        this.emit('banner', { text: '裂镜回响！', sub: `【${cardDisplayName(card)}】零耗触发两次` });
      }
      this.emit('sfx', { name: 'card_play' });

      for (let tIdx = 0; tIdx < triggers; tIdx++) {
        let curTarget = target;
        if (card.target === 'enemy' && (!curTarget || !curTarget.alive)) curTarget = this.aliveEnemies()[0] || null;
        this._resolveCardEffect(card, curTarget, tIdx > 0);
        if (this._checkEnd()) break;
      }

      this.cardsPlayedThisTurn++;
      if (card.exhaust || card.card_type === 'ritual') this.exhaustPile.push(card);
      else this.discardPile.push(card);

      this._checkEnd();
      return true;
    }

    _resolveCardEffect(card, target, isEcho) {
      if (card.card_type === 'curse' && !isEcho && this.run.hasRelic('raven_feather')) {
        this.drawCards(1);
        this.aliveEnemies().forEach(e => this._damageEnemy(e, 9, 'dread', '鸦羽'));
        this.log('【三瞳鸦羽】将诅咒化为 9 点全场伤害与 1 张抽牌！');
      }
      if (card.card_type === 'skill' && !isEcho && !this.firstSkillThisTurn) {
        this.firstSkillThisTurn = true;
        if (this.run.hasRelic('silver_censer')) this.gainBlock(4);
      }
      let bloodBellTrig = false;
      if (card.card_type === 'attack' && !isEcho) {
        this.attacksPlayedCount++;
        if (this.run.hasRelic('iron_rosary') && this.attacksPlayedCount % 3 === 0) {
          this.gainBlock(5);
          this.log('【黑铁念珠】共鸣：获得 5 护盾！');
        }
        if (!this.firstAttackCombatDone && this.run.hasRelic('blood_bell')) bloodBellTrig = true;
      }
      if (card.hp_cost > 0 && !isEcho) this._playerSelfDamage(card.hp_cost);

      if (card.block > 0) {
        let blk = card.block;
        if (card.special === 'bonus_block_if_hurt' && this.hurtThisTurn) blk += card.special_val;
        else if (card.special === 'bonus_block_if_attack_intent' && this.aliveEnemies().some(e => e.intent.value > 0)) blk += card.special_val;
        this.gainBlock(blk);
      }

      if (card.damage > 0) {
        const targets = card.target === 'all_enemies' ? this.aliveEnemies() : (target ? [target] : []);
        let hits = card.hits;
        if (card.special === 'extra_hit_if_bleed' && target && target.bleed > 0) hits += card.special_val;
        let totalHpDmg = 0, killedAny = false;
        for (let h = 0; h < hits; h++) {
          for (const e of targets.slice()) {
            if (!e.alive) continue;
            const dmg = this.calcCardDamage(card, e);
            const fx = (card.scorch > 0 || card.icon === 'flame') ? 'flame'
              : (card.bleed > 0 || ['blood', 'chalice', 'dagger'].includes(card.icon)) ? 'blood'
              : card.dread > 0 ? 'dread' : 'slash';
            const wasAlive = e.alive;
            totalHpDmg += this._damageEnemy(e, dmg, fx, '', !!card.pierce);
            if (wasAlive && !e.alive) killedAny = true;
            if (bloodBellTrig && e.alive) {
              const bl = 3 + (this.run.hasRelic('velvet_fang') ? 2 : 0);
              e.bleed += bl;
              this.emit('enemy_fx', { fx: 'blood', enemy: e, text: `血钟流血+${bl}` });
            }
          }
        }
        if (bloodBellTrig) this.firstAttackCombatDone = true;
        if (card.special === 'kill_max_hp_heal' && killedAny) {
          this.run.maxHp += card.special_val;
          const g = this.run.heal(card.special_val + 4);
          this.emit('sfx', { name: 'relic' });
          this.emit('player_fx', { fx: 'heal', text: `血宴! 上限+${card.special_val}` });
          this.log(`【血宴盛宴】击杀吞噬：最大生命 +${card.special_val}，回复 ${g}！`);
        }
        if (card.special === 'lifesteal_min') {
          const g = this.run.heal(Math.max(card.special_val, Math.floor(totalHpDmg / 2)));
          if (g > 0) { this.emit('sfx', { name: 'heal' }); this.emit('player_fx', { fx: 'heal', text: `+${g} 生命` }); }
        }
        if (card.special === 'if_scorch_refund' && target && target.scorch > 0) {
          this.candle += 1; this.drawCards(1);
          this.emit('player_fx', { fx: 'flame', text: '+1烛火 +1牌' });
        }
        if (card.special === 'detonate_scorch' && target && target.alive && target.scorch > 0) {
          const burst = target.scorch * card.special_val;
          target.scorch = Math.floor(target.scorch / 2);
          this._damageEnemy(target, burst, 'flame', '引爆!');
          this.emit('shake', { intensity: 11 });
        }
        if (card.special === 'abyss_rift_bonus' && this.dread >= CONST.DREAD_ABYSS) {
          this.aliveEnemies().forEach(e => { e.vuln += 2; this.emit('enemy_fx', { fx: 'dread', enemy: e, text: '临渊脆弱 +2' }); });
        }
        if (card.special === 'scorch_amplify_all') {
          this.aliveEnemies().forEach(e => {
            if (e.scorch > 0) {
              const add = card.special_val + (this.run.hasRelic('cinder_censer') ? 2 : 0);
              e.scorch += add;
              this.emit('enemy_fx', { fx: 'flame', enemy: e, text: `烈焰 +${add}` });
            }
          });
        }
        if (card.special === 'double_bleed' && target && target.alive) {
          const bonus = Math.max(card.special_val, target.bleed) + (this.run.hasRelic('velvet_fang') ? 2 : 0);
          target.bleed += bonus;
          this.emit('enemy_fx', { fx: 'blood', enemy: target, text: `流血 +${bonus}` });
          if (this.ritualChalice > 0) this.gainBlock(this.ritualChalice);
        }
      }

      const stTargets = card.target === 'all_enemies' ? this.aliveEnemies() : (target ? [target] : []);
      stTargets.forEach(e => {
        if (!e.alive) return;
        if (card.scorch > 0) {
          const sc = card.scorch + (this.run.hasRelic('cinder_censer') ? 2 : 0);
          e.scorch += sc; this.emit('enemy_fx', { fx: 'flame', enemy: e, text: `灼痕 +${sc}` });
        }
        if (card.bleed > 0) {
          const bl = card.bleed + (this.run.hasRelic('velvet_fang') ? 2 : 0);
          e.bleed += bl; this.emit('enemy_fx', { fx: 'blood', enemy: e, text: `流血 +${bl}` });
          if (this.ritualChalice > 0) this.gainBlock(this.ritualChalice);
        }
        if (card.weak > 0) { e.weak += card.weak; this.emit('enemy_fx', { fx: 'dread', enemy: e, text: `虚弱 +${card.weak}` }); }
        if (card.vuln > 0) { e.vuln += card.vuln; this.emit('enemy_fx', { fx: 'dread', enemy: e, text: `脆弱 +${card.vuln}` }); }
      });

      if (card.special === 'purge_all_dread_shield') {
        const cleared = this.dread; this.dread = 0;
        const ticks = Math.floor(cleared / 5);
        if (ticks > 0) {
          this.gainBlock(ticks * card.special_val);
          const g = this.run.heal(ticks);
          this.emit('sfx', { name: 'heal' });
          this.emit('player_fx', { fx: 'ward', text: `净化 ${cleared} 侵蚀!` });
          if (g > 0) this.emit('player_fx', { fx: 'heal', text: `+${g} 生命` });
        }
      } else if (card.dread !== 0) {
        this.addDread(card.dread);
      }

      if (card.special === 'per_scorched_draw_candle') {
        const cnt = this.aliveEnemies().filter(e => e.scorch > 0).length;
        if (cnt > 0) { this.candle += cnt; this.drawCards(cnt); this.emit('player_fx', { fx: 'flame', text: `+${cnt}烛火 +${cnt}牌` }); }
      }
      if (card.special === 'if_played_2_draw' && this.cardsPlayedThisTurn >= 2) {
        this.drawCards(card.special_val); this.emit('player_fx', { fx: 'dread', text: `连锁 +${card.special_val}牌` });
      }
      if (card.special === 'conjure_free_attack' && this.hand.length < CONST.MAX_HAND_SIZE) {
        const atkPool = getDraftPool().filter(id => DATA.cards[id].card_type === 'attack');
        const conj = makeCard(choice(atkPool), true); conj.cost = 0;
        this.hand.push(conj);
        this.emit('sfx', { name: 'relic' });
        this.emit('player_fx', { fx: 'flame', text: `炼成【${cardDisplayName(conj)}】!` });
      }

      if (card.heal > 0) {
        const h = this.run.heal(card.heal);
        if (h > 0) { this.emit('sfx', { name: 'heal' }); this.emit('player_fx', { fx: 'heal', text: `+${h} 生命` }); }
      }
      if (card.gain_candle > 0) { this.candle += card.gain_candle; this.emit('player_fx', { fx: 'flame', text: `+${card.gain_candle} 烛火` }); }
      if (card.special === 'touched_candle' && this.dread >= CONST.DREAD_TOUCHED) {
        this.candle += card.special_val; this.emit('player_fx', { fx: 'dread', text: `窥秘 +${card.special_val} 烛火` });
      }
      if (card.draw > 0) this.drawCards(card.draw);

      if (card.special === 'wax_thorns') this.waxThorns += card.special_val;
      else if (card.special === 'next_turn_draw') this.nextTurnBonusDraw += card.special_val;
      else if (card.special === 'echo_next') { this.echoCharges += card.special_val; this.emit('sfx', { name: 'dread' }); this.emit('player_fx', { fx: 'dread', text: '下张牌回响!' }); }
      else if (card.special === 'ritual_pyre') { this.ritualPyre += card.special_val; this.emit('sfx', { name: 'flame' }); this.emit('player_fx', { fx: 'flame', text: '长明火祭激活' }); }
      else if (card.special === 'ritual_chalice') { this.ritualChalice += card.special_val; this.emit('sfx', { name: 'blood' }); this.emit('player_fx', { fx: 'blood', text: '猩红圣杯激活' }); }
      else if (card.special === 'ritual_gaze') { this.ritualGaze += card.special_val; this.emit('sfx', { name: 'dread' }); this.emit('player_fx', { fx: 'dread', text: '克苏鲁之瞳凝视' }); }
      else if (card.special === 'ritual_anchor') { this.ritualAnchor += card.special_val; this.emit('sfx', { name: 'ward' }); this.emit('player_fx', { fx: 'ward', text: '理智锚点稳定' }); }
    }

    gainBlock(amt) {
      if (amt <= 0) return;
      this.block += amt;
      this.emit('sfx', { name: 'ward', volume: 0.75 });
      this.emit('player_fx', { fx: 'ward', text: `+${amt} 护盾` });
    }

    _playerSelfDamage(amt) {
      this.run.hp = Math.max(0, this.run.hp - amt);
      this.hurtThisTurn = true;
      this.hurtCountCombat++;
      this.emit('sfx', { name: 'blood', volume: 0.8 });
      this.emit('player_fx', { fx: 'blood', text: `-${amt} 血契` });
      this._onPlayerLostHp();
    }

    _onPlayerLostHp() {
      if (this.ritualChalice > 0) this.gainBlock(this.ritualChalice);
      if (!this.firstHpLossTriggered && this.run.hasRelic('bleeding_chalice')) {
        this.firstHpLossTriggered = true;
        this.candle += 1; this.drawCards(2);
        this.emit('sfx', { name: 'relic' });
        this.emit('player_fx', { fx: 'blood', text: '泣血圣爵 +1烛火 +2牌' });
        this.log('【泣血圣爵】首次失血：烛火 +1，抽 2 张牌！');
      }
    }

    addDread(delta, silentTrigger = false) {
      const old = this.dread;
      this.dread = Math.max(0, this.dread + delta);
      if (delta > 0) {
        this.emit('sfx', { name: 'dread', volume: 0.65 });
        if (this.ritualGaze > 0 && !silentTrigger) {
          const alives = this.aliveEnemies();
          if (alives.length) this._damageEnemy(choice(alives), this.ritualGaze, 'dread', '瞳视');
        }
        if (old < CONST.DREAD_TOUCHED && this.dread >= CONST.DREAD_TOUCHED && this.dread < CONST.DREAD_SHATTER) {
          this.emit('banner', { text: '窥秘境 · 侵蚀 ≥ 40', sub: '诡术伤害 +25% · 阴影正在睁眼' });
        } else if (old < CONST.DREAD_ABYSS && this.dread >= CONST.DREAD_ABYSS && this.dread < CONST.DREAD_SHATTER) {
          this.emit('banner', { text: '临渊境 · 侵蚀 ≥ 75', sub: '伤害大幅飙升 · 每回合额外抽牌' });
        }
        if (this.dread >= CONST.DREAD_SHATTER) {
          this.dread = CONST.DREAD_SHATTER_RESET;
          this.emit('sfx', { name: 'shatter' });
          this.emit('shake', { intensity: 15 });
          this.emit('flash', { color: 'rgba(180,30,120,0.48)' });
          this.discardPile.push(makeCard('whisper_echo'));
          if (this.run.hasRelic('mirror_shard')) {
            this.emit('banner', { text: '魂镜反噬！', sub: '免疫崩塌伤害，对所有敌人造成 24 点镜影伤害！' });
            this.aliveEnemies().forEach(e => this._damageEnemy(e, 24, 'dread', '镜影!'));
          } else {
            this.run.hp = Math.max(0, this.run.hp - CONST.DREAD_SHATTER_DMG);
            this.hurtThisTurn = true; this.hurtCountCombat++;
            this.emit('banner', { text: '理智崩塌！', sub: `受到 ${CONST.DREAD_SHATTER_DMG} 点心灵反噬，牌堆混入「低语回响」` });
            this.emit('player_fx', { fx: 'dread', text: `-${CONST.DREAD_SHATTER_DMG} 崩塌` });
            this._onPlayerLostHp();
          }
        }
      } else if (delta < 0) {
        this.emit('player_fx', { fx: 'ward', text: `侵蚀 ${delta}` });
      }
    }

    _damageEnemy(enemy, amount, fx = 'slash', label = '', pierce = false) {
      if (!enemy.alive || amount <= 0) return 0;
      this.run.maxSingleHit = Math.max(this.run.maxSingleHit, amount);
      const blocked = pierce ? 0 : Math.min(enemy.block, amount);
      enemy.block -= blocked;
      const hpDmg = amount - blocked;
      enemy.hp = Math.max(0, enemy.hp - hpDmg);

      this.emit('sfx', { name: fx === 'slash' ? 'slash' : fx, volume: 0.85 });
      const txt = pierce ? `穿刺 -${amount}` : (blocked > 0 && hpDmg === 0 ? `格挡(${blocked})` : (label ? `${label} -${amount}` : `-${amount}`));
      this.emit('enemy_fx', { fx, enemy, text: txt, hit: true });
      this.emit('shake', { intensity: 5 + Math.min(8, amount * 0.25) });

      if (enemy.isBoss && enemy.phase === 1 && enemy.hp > 0 && enemy.hp <= Math.floor(enemy.maxHp / 2)) {
        this._triggerBossPhase2(enemy);
      }
      if (enemy.hp <= 0) {
        enemy.alive = false;
        this.run.enemiesSlain++;
        this.emit('enemy_fx', { fx: 'dread', enemy, text: '消散' });
        if (this.run.hasRelic('velvet_fang')) {
          const g = this.run.heal(4);
          if (g > 0) this.emit('player_fx', { fx: 'heal', text: `+${g} 毒牙` });
        }
        if (enemy.id === 'spectral_bell') {
          this.candle += 1;
          this.emit('sfx', { name: 'bell', volume: 0.6 });
          this.emit('player_fx', { fx: 'flame', text: '碎钟 +1 烛火!' });
          this.log('击碎【丧钟回响】：魂烛复燃 +1 烛火！');
        }
      }
      return hpDmg;
    }

    _triggerBossPhase2(boss) {
      boss.phase = 2; boss.strength += 3; boss.block += 18; boss.weak = 0; boss.vuln = 0;
      boss.rollIntent(this.aliveEnemies().length);
      this.emit('sfx', { name: 'bell', volume: 1.0 });
      this.emit('bell_wave', { enemy: boss });
      this.emit('flash', { color: 'rgba(200,30,45,0.48)' });
      this.emit('banner', { text: '第二阶段 · 钟鸣裂隙', sub: '「钟裂之时……暗影降临于此！」司钟者力量 +3，护盾 +18' });
      this.log('深渊司钟者进入第二阶段【钟鸣裂隙】！');
    }

    _damagePlayer(amount, attacker = null) {
      if (amount <= 0) return;
      const blocked = Math.min(this.block, amount);
      this.block -= blocked;
      const hpDmg = amount - blocked;
      if (this.waxThorns > 0 && attacker && attacker.alive) {
        const sc = this.waxThorns + (this.run.hasRelic('cinder_censer') ? 2 : 0);
        attacker.scorch += sc;
        this.emit('enemy_fx', { fx: 'flame', enemy: attacker, text: `熔蜡灼痕 +${sc}` });
      }
      if (hpDmg > 0) {
        this.run.hp = Math.max(0, this.run.hp - hpDmg);
        this.hurtThisTurn = true; this.hurtCountCombat++;
        this.emit('sfx', { name: 'player_hit' });
        this.emit('shake', { intensity: 10 });
        this.emit('flash', { color: 'rgba(210,24,36,0.42)' });
        this.emit('player_fx', { fx: 'blood', text: `-${hpDmg}` });
        this._onPlayerLostHp();
      } else {
        this.emit('sfx', { name: 'ward' });
        this.emit('player_fx', { fx: 'ward', text: `格挡 ${blocked}` });
      }
    }

    endPlayerTurn() {
      if (this.phase !== 'player') return [];
      this.hand.slice().forEach(c => {
        if (c.special === 'curse_end_dread') { this.addDread(c.special_val); this.log(`手牌【${c.name}】低语作祟：侵蚀 +${c.special_val}！`); }
        else if (c.special === 'curse_end_hp') { this._playerSelfDamage(c.special_val); this.log(`手牌【${c.name}】灼痛：失去 ${c.special_val} 生命！`); }
      });
      if (this.ritualPyre > 0) {
        this.gainBlock(this.ritualPyre);
        this.aliveEnemies().forEach(e => {
          const sc = this.ritualPyre + (this.run.hasRelic('cinder_censer') ? 2 : 0);
          e.scorch += sc; this.emit('enemy_fx', { fx: 'flame', enemy: e, text: `火祭 +${sc}` });
        });
      }
      this.aliveEnemies().forEach(e => {
        if (e.scorch > 0) {
          const dmg = e.scorch;
          e.scorch = Math.max(0, e.scorch - Math.max(1, Math.floor(e.scorch / 3)));
          this._damageEnemy(e, dmg, 'flame', '灼痕');
        }
      });
      this.discardPile.push(...this.hand);
      this.hand = [];
      if (this._checkEnd()) return [];
      this.phase = 'enemy_anim';
      return this.aliveEnemies();
    }

    executeSingleEnemy(enemy) {
      if (!enemy.alive || this.phase !== 'enemy_anim') return;
      enemy.block = 0;
      if (enemy.bleed > 0) {
        const bdmg = enemy.bleed;
        enemy.bleed = Math.floor(enemy.bleed / 2);
        this._damageEnemy(enemy, bdmg, 'blood', '流血');
        if (!enemy.alive) { this._checkEnd(); return; }
      }
      const intent = enemy.intent;
      this.emit('enemy_lunge', { enemy });
      if (intent.block > 0) { enemy.block += intent.block; this.emit('sfx', { name: 'ward', volume: 0.6 }); this.emit('enemy_fx', { fx: 'ward', enemy, text: `+${intent.block} 护盾` }); }
      if (intent.heal > 0) {
        const old = enemy.hp; enemy.hp = Math.min(enemy.maxHp, enemy.hp + intent.heal);
        if (enemy.hp > old) this.emit('enemy_fx', { fx: 'heal', enemy, text: `+${enemy.hp - old} 回复` });
      }
      if (intent.buffStr > 0) {
        if (enemy.id === 'spectral_bell') {
          this.aliveEnemies().filter(a => a.isBoss).forEach(a => { a.strength += intent.buffStr; this.emit('enemy_fx', { fx: 'dread', enemy: a, text: `力量 +${intent.buffStr}` }); });
        } else {
          enemy.strength += intent.buffStr; this.emit('enemy_fx', { fx: 'dread', enemy, text: `力量 +${intent.buffStr}` });
        }
      }
      if (intent.value > 0) {
        for (let h = 0; h < intent.hits; h++) {
          this._damagePlayer(this.calcEnemyDamage(enemy, intent.value), enemy);
          if (this.run.hp <= 0) break;
        }
      }
      if (this.run.hp > 0) {
        if (intent.dread > 0) this.addDread(intent.dread);
        if (intent.weak > 0) { this.weak += intent.weak; this.emit('player_fx', { fx: 'dread', text: `虚弱 +${intent.weak}` }); }
        if (intent.vuln > 0) { this.vuln += intent.vuln; this.emit('player_fx', { fx: 'dread', text: `脆弱 +${intent.vuln}` }); }
        if (intent.curseId) {
          const c = makeCard(intent.curseId); this.discardPile.push(c);
          this.emit('sfx', { name: 'dread' });
          this.emit('player_fx', { fx: 'dread', text: `诅咒「${c.name}」` });
          this.log(`${enemy.name} 将诅咒【${c.name}】塞入你的弃牌堆！`);
        }
        if (intent.summonId && this.aliveEnemies().length < 3) {
          const m = new Enemy(intent.summonId); m.rollIntent(this.aliveEnemies().length + 1);
          this.enemies.push(m);
          this.emit('sfx', { name: 'bell', volume: 0.9 });
          this.emit('bell_wave', { enemy });
          this.log(`${enemy.name} 唤起了【${m.name}】！`);
        }
      }
      enemy.turnIndex++;
      enemy.rollIntent(this.aliveEnemies().length);
      this._checkEnd();
    }

    finishEnemyRound() {
      if (this._checkEnd()) return;
      if (this.weak > 0) this.weak--;
      if (this.vuln > 0) this.vuln--;
      this.aliveEnemies().forEach(e => { if (e.weak > 0) e.weak--; if (e.vuln > 0) e.vuln--; });
      this.startPlayerTurn();
    }

    _checkEnd() {
      if (this.phase === 'victory' || this.phase === 'defeat') return true;
      if (this.run.hp <= 0) {
        this.phase = 'defeat'; this.emit('sfx', { name: 'defeat' }); return true;
      }
      if (!this.aliveEnemies().length) {
        this.phase = 'victory';
        this.run.dread = Math.min(60, this.dread);
        this.run.combatsWon++;
        if (this.run.hasRelic('salt_pouch')) { this.run.heal(7); this.run.changeDread(-15); }
        if (this.run.hasRelic('gilded_mask')) this.run.heal(4);
        this.emit('sfx', { name: 'victory' });
        return true;
      }
      return false;
    }
  }

  window.AshenEngine = {
    CONST, NODE_META, RELIC_MAP, VIAL_MAP, HERO_MAP,
    makeCard, cloneCard, upgradeCard, cardDisplayName, cardDisplayDesc,
    rollRandomRelic, rollRandomVial, Enemy, buildEncounter, RunState, CombatEngine,
  };
})();
