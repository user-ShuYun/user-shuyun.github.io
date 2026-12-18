(() => {
  'use strict';
  const notes = [
    {
      label:'名字的来历', value:'望舒 · 谢道韫', face:'think', chart:'moon',
      story:'老实说，这个名字还挺难取的。我先想到望舒，借了一个带着月色的「舒」，又从谢道韫的名字里取了「韫」。我还特意去查了这两个字各自的含义。取名时我挺讲究音韵，连起来念，也得好听。'
    },
    {label:'性别', value:'保密，留给你猜', face:'wink'},
    {label:'生日', value:'3 月 30 日', face:'wonder', chart:'birthday'},
    {label:'谈过几次恋爱', value:'一次也没有', face:'fan'},
    {label:'有没有喜欢的人', value:'有。', face:'blush', chart:'heart'}
  ];

  window.createConversation = (warm,resume,guide) => {
    const $ = s => document.querySelector(s);
    const dialog = $('#conversation'), impression = $('#impression'), talk = $('#talk');
    const guessMode = $('#guess-mode'), talkMode = $('#talk-mode');
    const reset = $('#cover-notes'), pages = Array.from($('#talk-pages').children);
    const sky = createConversationSky(dialog);
    let topic = 0, lastNote = -1;

    function readFromTop(el) {
      dialog.scrollTop = 0;
      el.focus({preventScroll:true});
    }
    function updateSky(focus = lastNote) {
      const visible = buttons.map(b => b.getAttribute('aria-expanded') === 'true');
      reset.disabled = !visible.some(Boolean);
      if (!dialog.open) return;
      if (!talk.hidden) sky.show(pages[topic].dataset.shape);
      else {
        lastNote = visible[focus] ? focus : visible.lastIndexOf(true);
        const note = notes[lastNote];
        sky.show(note?.chart || 'host',visible);
        guide.react(note?.face || 'quiet');
      }
    }

    // A single tap is enough. A sideways brush also reveals the note, without
    // taking vertical scrolling or pinch-to-zoom away from a small screen.
    const buttons = notes.map(({label,value,story},i) => {
      const button = document.createElement('button');
      const name = document.createElement('span'), secret = document.createElement('span');
      const veil = document.createElement('canvas'), line = document.createElement('i');
      button.type = 'button';
      name.textContent = label;
      secret.className = 'guess-value';
      veil.setAttribute('aria-hidden','true');
      line.setAttribute('aria-hidden','true');
      secret.append(veil);
      const text = document.createElement('b');
      text.id = 'guess-note-' + i;
      text.textContent = value;
      text.hidden = true;
      secret.append(text);
      button.setAttribute('aria-controls',text.id);
      button.setAttribute('aria-expanded','false');
      button.append(name,secret,line);
      if (story) {
        const detail = document.createElement('span');
        detail.className = 'guess-story';
        detail.textContent = story;
        button.append(detail);
      }
      $('#guess-notes').append(button);

      function reveal(open) {
        text.hidden = !open;
        button.setAttribute('aria-expanded',String(open));
        updateSky(open ? i : -1);
      }
      let brush;
      button.onpointerdown = e => {
        if (!e.isPrimary || e.button !== 0) return;
        brush = {id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
        button.setPointerCapture(e.pointerId);
      };
      button.onpointermove = e => {
        if (!brush || brush.id !== e.pointerId || brush.moved || !e.buttons) return;
        const dx = Math.abs(e.clientX-brush.x);
        if (dx < 24 || dx < 1.4 * Math.abs(e.clientY-brush.y)) return;
        brush.moved = true;
        if (text.hidden) reveal(true);
      };
      button.onpointercancel = () => { brush = null };
      button.onclick = e => {
        if (!e.detail || !brush?.moved) reveal(text.hidden);
        brush = null;
      };
      return button;
    });
    reset.onclick = () => {
      for (const button of buttons) {
        button.setAttribute('aria-expanded','false');
        button.querySelector('b').hidden = true;
      }
      updateSky();
      readFromTop(buttons[0]);
    };

    const topics = pages.map((article,i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = article.dataset.label;
      button.onclick = () => showTopic(i);
      $('#talk-topics').append(button);
      return button;
    });
    function showTopic(i) {
      if (i < 0 || i >= pages.length) return;
      topic = i;
      pages.forEach((article,k) => {
        article.hidden = k !== topic;
        if (k === topic) topics[k].setAttribute('aria-current','page');
        else topics[k].removeAttribute('aria-current');
      });
      $('#talk-prev').disabled = topic === 0;
      $('#talk-next span').textContent = topic === pages.length-1
        ? '回到认识舒韫' : '聊聊' + pages[topic+1].dataset.label;
      updateSky();
      readFromTop(pages[topic].querySelector('h2'));
    }
    function switchMode(toTalk) {
      impression.hidden = toTalk;
      talk.hidden = !toTalk;
      guessMode.setAttribute('aria-pressed',String(!toTalk));
      talkMode.setAttribute('aria-pressed',String(toTalk));
      if (!dialog.open) {
        warm();
        dialog.showModal();
      }
      if (toTalk) showTopic(topic);
      else {
        updateSky();
        readFromTop($('#guess-title'));
      }
    }
    $('#guess-me').onclick = guessMode.onclick = () => switchMode(false);
    $('#talk-to-me').onclick = talkMode.onclick = $('#guess-to-talk').onclick = () => switchMode(true);
    $('#talk-prev').onclick = () => showTopic(topic-1);
    $('#talk-next').onclick = () => topic === pages.length-1 ? dialog.close() : showTopic(topic+1);
    $('#close-conversation').onclick = () => dialog.close();
    dialog.onclose = () => {
      sky.stop();
      resume();
    };
    dialog.onkeydown = e => {
      if (talk.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
      const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
      if (step) {
        e.preventDefault();
        showTopic(topic+step);
      }
    };
    let start;
    dialog.addEventListener('touchstart',e => {
      start = !talk.hidden && e.touches.length === 1 && !e.target.closest('button') ? e.touches[0] : null;
    },{passive:true});
    dialog.addEventListener('touchcancel',() => { start = null },{passive:true});
    dialog.addEventListener('touchend',e => {
      if (!start || talk.hidden) return;
      const dx = e.changedTouches[0].clientX-start.clientX;
      const dy = e.changedTouches[0].clientY-start.clientY;
      if (Math.abs(dx) > 46 && Math.abs(dx) > 1.6*Math.abs(dy)) showTopic(topic + (dx < 0 ? 1 : -1));
      start = null;
    },{passive:true});
  };
})();
