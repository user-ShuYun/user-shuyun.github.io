(() => {
  'use strict';

  // The small portrait and the larger guide share the downloaded frames.
  // Only the guide currently in view runs an inactivity timer.
  window.createWhales = (paused, nextIntro) => {
    const $ = selector => document.querySelector(selector);
    const assets = new Map();
    const originals = new Map(Array.from(document.querySelectorAll('img[data-pose]'), img => [img.dataset.pose,img]));
    const base = originals.get('quiet').dataset.file.replace(/quiet\.webp$/, '');
    const reactions = ['wave','cat','fan','music','think','poet','wink','wonder','blush'];
    const idleDelay = 18000;
    let warmed = false;

    function load(name,priority='auto') {
      if (!assets.has(name)) {
        const img = originals.get(name) || new Image(546,648);
        img.fetchPriority = priority;
        assets.set(name,new Promise(resolve => {
          img.onload = () => {
            img.classList.add('ready');
            resolve(img);
          };
          img.onerror = () => resolve(null);
          img.src = img.dataset.file || base + name + '.webp';
        }));
      }
      return assets.get(name);
    }

    function warm() {
      if (warmed) return;
      warmed = true;
      // Each fold turns around the same pin in the character's hand.
      const fan = $('.poem-host .moon-fan');
      const folds = fan.querySelector('.fan-folds');
      const leaf = folds.firstElementChild;
      folds.replaceChildren(...Array.from({length:9},(_,i) => {
        const panel = leaf.cloneNode(true);
        panel.style.setProperty('--unfold',(i - 4) * 12 + 'deg');
        return panel;
      }));
      $('#guess-whale .mascot').append(fan.cloneNode(true));
      for (const name of originals.keys()) load(name);
      portrait.react('quiet');
      // Start these only on the approach to the profile, after its first frame.
      load('quiet').then(() => {
        for (const name of ['sleep',...reactions]) load(name,'low');
        load('poet').then(img => {
          if (!img) return;
          img.alt = '大肥鱼提笔写诗';
          img.classList.add('writing-pose');
          $('.poem-host').append(img);
        });
      });
    }

    function actor(button,toggle,portrait) {
      const imageBox = button.querySelector('.mascot');
      const prompt = button.getAttribute('aria-label');
      const caption = button.querySelector('.whale-label span');
      const parts = $('#whale-night').content.cloneNode(true);
      imageBox.append(parts.querySelector('.whale-effects'));
      toggle.append(parts);
      const expression = new Image(546,648);
      expression.alt = '';
      imageBox.append(expression);
      let generation = 0, task, idle, inView = false, running = false;
      let asleep = false, usual = 'quiet', reaction = 0;

      // One frame stays visible until its replacement is ready. Superseded
      // loads cannot put a recently woken whale back to sleep.
      function play(sequence) {
        clearTimeout(task);
        const ticket = ++generation;
        async function draw(i) {
          const [name,duration] = sequence[i];
          const frame = await load(name);
          if (ticket !== generation) return;
          if (frame) {
            const node = imageBox.contains(frame) ? frame : expression;
            if (node === expression && node.src !== frame.src) node.src = frame.src;
            imageBox.querySelector('.showing')?.classList.remove('showing');
            node.classList.add('showing');
            button.dataset.face = name;
          }
          if (i+1 < sequence.length) task = setTimeout(() => draw(i+1),frame ? duration : 0);
        }
        draw(paused() ? sequence.length-1 : 0);
      }
      function resetTimer() {
        clearTimeout(idle);
        if (running && !asleep) idle = setTimeout(() => rest(true),idleDelay);
      }
      function sleeping(value) {
        asleep = value;
        const label = asleep ? '叫醒大肥鱼' : '让大肥鱼睡觉';
        toggle.title = label;
        toggle.setAttribute('aria-label',label);
        toggle.classList.toggle('sunrise',asleep);
        button.setAttribute('aria-label',asleep ? label : prompt);
        if (caption) caption.textContent = asleep ? label : '戳戳大肥鱼';
        resetTimer();
      }
      function rest(value) {
        sleeping(value);
        play(asleep ? [['sleep']] : [['cat',2750],[usual]]);
      }
      function react(name) {
        sleeping(false);
        usual = name;
        play([[name]]);
      }
      function update() {
        const available = inView && !document.hidden && !paused() &&
          (portrait ? $('#about').classList.contains('active') && !$('dialog[open]')
                    : $('#conversation').open && !$('#guess-host').hidden);
        if (available === running) return;
        running = available;
        if (!running) play([[asleep ? 'sleep' : usual]]);
        resetTimer();
      }

      const observer = new IntersectionObserver(entries => {
        inView = entries[entries.length-1].intersectionRatio >= .35;
        update();
      },{threshold:.35});
      observer.observe(button);
      toggle.onclick = () => rest(!asleep);
      button.onclick = () => {
        if (asleep) { rest(false); return }
        if (portrait) react(nextIntro());
        else {
          let name = reactions[reaction++ % reactions.length];
          if (name === button.dataset.face) name = reactions[reaction++ % reactions.length];
          react(name);
        }
      };
      button.addEventListener('pointerenter',e => {
        if (e.pointerType !== 'mouse' || !running || asleep || button.dataset.face !== 'quiet') return;
        play([['wave',1320],[usual]]);
        resetTimer();
      });
      return {update,react,resetTimer};
    }

    const portrait = actor($('#whale'),$('#whale-rest'),true);
    const guide = actor($('#guess-whale'),$('#guess-rest'),false);
    const update = () => { portrait.update(); guide.update() };
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
    observer.observe($('#about'),{attributes:true,attributeFilter:['data-state']});
    observer.observe($('#guess-host'),{attributes:true,attributeFilter:['hidden']});
    for (const dialog of document.querySelectorAll('dialog')) {
      observer.observe(dialog,{attributes:true,attributeFilter:['open']});
    }
    document.addEventListener('visibilitychange',update);
    for (const [area,whale] of [[$('#about'),portrait],[$('#conversation'),guide]]) {
      for (const event of ['pointerdown','keydown','scroll']) {
        area.addEventListener(event,whale.resetTimer,{capture:true,passive:true});
      }
    }
    return {warm,guide};
  };
})();
