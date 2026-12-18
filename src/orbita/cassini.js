// Cassini, 19 July 2013. The frames have different scales and projections.
// Coordinates below are pixel centres in the full-size JPL images, not CSS percentages.
(() => {
  'use strict';
  const views = [
    {id:'PIA17172', file:'PIA17172.jpg', slug:'the-day-the-earth-smiled', earth:[5526.5,2529.5],
      alt:'土星挡住了太阳。苍白的细环之外还有一圈蓝色的微光。'},
    {id:'PIA17171', file:'PIA17171.webp', slug:'the-day-the-earth-smiled-sneak-preview', earth:[610.5,496.5],
      alt:'广角照片中，地球是土星环右下方的一个蓝色亮点。'},
    {id:'PIA14949', file:'PIA14949.webp', slug:'one-special-day-in-the-life-of-planet-earth', earth:[492.5,491.5], moon:[519.5,500.5],
      alt:'窄角与广角影像合成的地月特写。左边是蓝色的地球，右下方是更暗的白色月球。'}
  ];
  const travelMs = 1445858000 / 299792.458 * 1000; // PIA17171, km / (km/s)
  const mix = (a,b,t) => a + (b-a)*t;
  const clamp = (v,lo=0,hi=1) => Math.min(hi,Math.max(lo,v));
  function smooth(a,b,v) {
    const t = clamp((v-a)/(b-a));
    return t*t*(3-2*t);
  }

  window.createCassini = ({moving,update,flyHome,warmEarth}) => {
    const el = id => document.getElementById(id);
    const app = el('app'), dialog = el('cassini'), light = el('ring-light');
    const scene = el('cassini-view'), plate = el('exposure'), lens = el('finder');
    const dot = el('blue-dot'), more = el('lens-action'), credit = el('photo-credit');
    const measure = el('measure'), pixel = el('one-pixel');
    const steps = el('exposure-stops'), help = el('cassini-help'), status = el('exposure-status');
    const captions = ['search-earth','light-scale','light-time'].map(el);
    const originalHint = help.cloneNode(true);
    let w, h, portrait, pano, wide, closeup, ratio, g, ink;
    let pictures, flight = 0, level = 0, page = 0, discovered = false, hinted = false;
    let animation, session = 0, closing = false, pointer, clock, loadTimer;
    let scanFrame = 0, miss = 0, landing = false;
    const active = () => dialog.open && dialog.classList.contains('observing') && !closing;

    // The glint follows the near arc of Saturn's B ring. Invert the rotation in space.js.
    function pin(x,y,r,incline,roll) {
      const a = .426 + roll, u = -1.41, v = -1.03 * Math.sin(.245 + incline);
      const lx = x + r*(u*Math.cos(a)-v*Math.sin(a));
      const ly = y - r*(u*Math.sin(a)+v*Math.cos(a));
      light.style.translate = Math.round(lx) + 'px ' + Math.round(ly) + 'px';
    }
    function connect(saturn,line) {
      light.hidden = !saturn;
      if (!saturn) return;
      const link = document.createElement('button');
      link.type = 'button';
      link.className = 'light-link';
      link.textContent = '八十分钟';
      link.setAttribute('aria-haspopup','dialog');
      link.setAttribute('aria-controls','cassini');
      link.onclick = start;
      const [before,after] = line.textContent.split(link.textContent);
      line.replaceChildren(before,link,after);
    }
    function camera(px,py,r,lean,roll) {
      if (landing) {
        const t = 1-flight, ease = smooth(0,1,t);
        const ex = closeup.x - closeup.radius*27/70;
        const ey = closeup.y - closeup.radius*9/70;
        return {
          px:mix(ex,px,ease), py:mix(ey,py,ease),
          r:mix(closeup.radius*.042,r,smooth(.2,1,t)),
          lean, roll, phase:0, satellites:smooth(.62,1,t)
        };
      }
      const t = smooth(0,.76,flight);
      const arc = Math.sin(Math.PI*t);
      return {
        px:mix(px,pano.cx,t), py:mix(py,pano.cy,t)-arc*r*.12,
        r:mix(r,pano.scale*832,t)+arc*r*.25,
        lean:mix(lean,-.245-.297,t), roll:mix(roll,-.426,smooth(.08,.73,flight)),
        phase:-7*smooth(.09,.8,flight)**2, satellites:1-smooth(0,.32,flight)
      };
    }
    function layout() {
      w = dialog.clientWidth;
      h = dialog.clientHeight;
      portrait = w <= h;
      ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3600000/(w*h)));
      for (const c of [plate,lens]) {
        c.width = Math.round(w*ratio);
        c.height = Math.round(h*ratio);
        c.getContext('2d').scale(c.width/w,c.height/h);
      }
      const cx = w*.5, cy = h*(portrait ? .364 : .423);
      const scale = Math.min(w*(portrait ? .213 : .16),h*(portrait ? .171 : .252))/832;
      pano = {cx,cy,scale,x:cx+(views[0].earth[0]-4500)*scale,y:cy+(views[0].earth[1]-1898)*scale};
      const x = w*(portrait ? .56 : .717), y = h*(portrait ? .342 : .488);
      wide = {x,y,scale:Math.max(x/606,(w-x)/224,y/490,portrait ? h*.00103 : (h-y)/455)};
      pixel.style.left = (portrait ? w*.5 : x)+'px';
      pixel.style.top = (portrait ? h*.315 : h*.462)+'px';
      closeup = portrait
        ? {x:w*.5,y:h*.316,radius:Math.min(w*.371,h*(h<760 ? .163 : .185))}
        : {x,y:h*.462,radius:Math.min(w*.184,h*(h<610 ? .283 : .309))};
      dot.style.left = pano.x+'px';
      dot.style.top = pano.y+'px';
      clearFinder();
      if (pictures) paint();
      if (landing) ink.drawImage(plate,0,0,w,h);
    }
    function circle(ctx,x,y,r) {
      ctx.beginPath();
      ctx.arc(x,y,r,0,2*Math.PI);
    }
    function image(ctx,index,x,y,scale) {
      const src = pictures[index], [ex,ey] = views[index].earth;
      const width = index===0 ? 9000 : src.naturalWidth;
      const height = index===0 ? 3500 : src.naturalHeight;
      ctx.drawImage(src,x-ex*scale,y-ey*scale,width*scale,height*scale);
    }

    // Fade the photographic boundaries into the dark surround on tall and wide screens.
    function panorama(x,y,s) {
      image(g,0,x,y,s);
      const left = x-views[0].earth[0]*s, top = y-views[0].earth[1]*s;
      const width = 9000*s, height = 3500*s;
      for (const [dx,dy] of [[0,height],[width,0]]) {
        const shade = g.createLinearGradient(left,top,left+dx,top+dy);
        shade.addColorStop(0,'#000');
        shade.addColorStop(.12,'#0000');
        shade.addColorStop(.9,'#0000');
        shade.addColorStop(1,'#000');
        g.fillStyle = shade;
        g.fillRect(left,top,width,height);
      }
    }

    function label(x,y,dir,text,length,align=0) {
      const end = y + dir*length, dx = length*align;
      g.strokeStyle = 'rgb(237 244 255 / .65)';
      g.lineWidth = .9;
      g.beginPath();
      g.moveTo(x,y+dir*14);
      g.lineTo(x,end);
      g.lineTo(x+dx,end);
      g.stroke();
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#f1f5ff';
      g.font = '500 '+clamp(w*.011,13,20)+'px Inter, "PingFang SC", "Microsoft YaHei", sans-serif';
      g.fillText(text,x+dx,end+dir*16);
    }
    function earthMoon(t) {
      const {x,y,radius:r} = closeup;
      const cx = mix(wide.x,x,t), cy = mix(wide.y,y,t);
      const rad = mix(10,r,t), s = r/35 * (.35+.65*t);
      const dx = (views[2].moon[0]-views[2].earth[0])*s;
      const dy = (views[2].moon[1]-views[2].earth[1])*s;
      const ex = cx-dx*t/2, ey = cy-dy*t/2;
      g.save();
      g.globalAlpha = smooth(0,.21,t);
      g.save();
      circle(g,cx,cy,rad);
      g.clip();
      image(g,2,ex,ey,s);
      const edge = g.createRadialGradient(cx,cy,rad*.58,cx,cy,rad);
      edge.addColorStop(0,'#0000');
      edge.addColorStop(1,'#06091175');
      g.fillStyle = edge;
      g.fillRect(cx-rad,cy-rad,rad*2,rad*2);
      g.restore();
      g.strokeStyle = '#dfe8ff7d';
      g.lineWidth = 1;
      circle(g,cx,cy,rad);
      g.stroke();
      g.translate(cx,cy);
      for (let i=0; i<100; i++) {
        const major = i%25===0;
        g.fillStyle = major ? '#ff794c' : i%5===0 ? '#ffffff91' : '#ffffff45';
        g.fillRect(-.55,rad+6,1.1,major ? 10 : i%5===0 ? 6 : 2.5);
        g.rotate(Math.PI/50);
      }
      g.restore();
      if (!landing) {
        g.globalAlpha = smooth(.74,1,t);
        label(ex,ey,-1,'地球',r*.35);
        label(ex+dx,ey+dy,1,'月球',r*.35);
      }
      g.globalAlpha = 1;
    }
    function paint() {
      const a = clamp(level), b = clamp(level-1);
      // Register the two projections around Earth. The F ring passes 206 px
      // above it in the mosaic, 236 px in the single wide-angle exposure.
      const track = smooth(0,.76,a);
      const x = mix(pano.x,wide.x,track), y = mix(pano.y,wide.y,track);
      g.fillStyle = '#000';
      g.fillRect(0,0,w,h);
      if (a < 1) {
        const target = wide.scale * 236/206;
        const zoom = Math.pow(target/pano.scale,1-(1-a)**2);
        panorama(x,y,pano.scale*zoom);
      }
      if (a > 0) {
        if (a>.76) {
          g.globalAlpha = smooth(.76,.99,a);
          image(g,1,wide.x,wide.y,wide.scale);
        }
        g.globalAlpha = 1;
        const shade = portrait ? g.createLinearGradient(0,h*.39,0,h*.745) :
          g.createLinearGradient(w*.03,0,w*.67,0);
        shade.addColorStop(0,portrait ? '#03060a00' : '#03060ad9');
        shade.addColorStop(1,portrait ? '#03060a' : '#03060a00');
        g.globalAlpha = smooth(0,.75,a);
        g.fillStyle = shade;
        g.fillRect(0,0,w,h);
        const vignette = g.createLinearGradient(0,0,0,h);
        vignette.addColorStop(0,'#03050bdb');
        vignette.addColorStop(.09,'#03050b93');
        vignette.addColorStop(.22,'#03050b00');
        vignette.addColorStop(.67,'#03050b00');
        vignette.addColorStop(1,'#03050ba6');
        g.fillStyle = vignette;
        g.fillRect(0,0,w,h);
        g.globalAlpha = 1;
        if (b) {
          g.fillStyle = 'rgba(0,3,9,'+b*.68+')';
          g.fillRect(0,0,w,h);
          earthMoon(b);
        } else {
          g.globalAlpha = smooth(.86,1,a);
          label(x,y,-1,'地球',clamp(h*.097,40,102));
          g.globalAlpha = 1;
        }
      }
    }

    function clearFinder() {
      cancelAnimationFrame(scanFrame);
      scanFrame = 0;
      pointer = null;
      dot.style.opacity = '';
      ink.clearRect(0,0,w,h);
    }
    function scan() {
      scanFrame = 0;
      if (!pointer) return;
      const {x,y,touch} = pointer;
      const d = Math.hypot(x-pano.x,y-pano.y);
      const radius = clamp(Math.min(w,h)*.138,54,114);
      const zoom = clamp(.87/pano.scale,3.7,9);
      const lock = 1-smooth(15,46,d);
      const sx = mix(x,pano.x,lock), sy = mix(y,pano.y,lock);
      const cx = clamp(sx,radius+5,w-radius-5);
      const cy = clamp(sy-(touch ? radius+38 : 0),radius+5,h-radius-5);
      dot.style.opacity = Math.hypot(cx-pano.x,cy-pano.y)<radius+16 ? '0' : '';
      ink.clearRect(0,0,w,h);
      ink.save();
      circle(ink,cx,cy,radius);
      ink.clip();
      ink.fillStyle = '#000';
      ink.fillRect(cx-radius,cy-radius,radius*2,radius*2);
      image(ink,0,cx+(pano.x-sx)*zoom,cy+(pano.y-sy)*zoom,pano.scale*zoom);
      ink.restore();
      ink.strokeStyle = d<32 ? '#ff8e66' : '#ffffff9e';
      ink.lineWidth = 1;
      circle(ink,cx,cy,radius);
      ink.stroke();
      if (touch && cy+radius < sy) {
        ink.beginPath();
        ink.moveTo(cx,cy+radius);
        ink.lineTo(sx,sy);
        ink.stroke();
      }
      ink.save();
      ink.translate(cx,cy);
      ink.beginPath();
      for(let i=0;i<4;i++) {
        ink.moveTo(10,0); ink.lineTo(20,0);
        ink.moveTo(radius-7,0); ink.lineTo(radius,0);
        ink.rotate(Math.PI/2);
      }
      ink.stroke();
      ink.restore();
    }

    // A single cancellable timeline powers the approach, the two changes of
    // camera and the return. Only the time label keeps ticking at rest.
    function animate(duration,step,finish) {
      cancelAnimationFrame(animation);
      const start = performance.now();
      function tick(now) {
        const t = moving() ? clamp((now-start)/duration) : 1;
        step(t);
        if (t < 1) animation = requestAnimationFrame(tick);
        else { animation = 0; finish(); }
      }
      tick(start);
    }
    function setFlight(t) {
      flight = t;
      scene.style.opacity = smooth(.673,.953,t);
      update();
    }
    function readTime() {
      const now = new Date(), then = new Date(now.getTime()-travelMs);
      const day = now.getDate()===then.getDate() ? '' : '昨天 ';
      el('earth-time').textContent = day+then.toTimeString().slice(0,8);
      el('earth-time').dateTime = then.toISOString();
    }
    function compare(show) {
      dialog.classList.toggle('measuring',show);
      measure.setAttribute('aria-expanded',String(show));
      measure.setAttribute('aria-label','0.15 像素，'+(show ? '收起' : '展开')+'像素与地球的比例对比');
      el('optics-note').hidden = show;
      el('scale-note').hidden = !show;
    }
    function display(i) {
      page = i;
      dialog.dataset.view = String(i);
      clearInterval(clock);
      if (i===2) {
        readTime();
        clock = setInterval(readTime,1000);
      }
      if (discovered) {
        captions[0].querySelector('h2').textContent = '地球微笑的那一天';
        help.replaceChildren('那天，地球上的人们约好向土星微笑、挥手。',
          document.createElement('br'),'卡西尼号拍下的 141 张广角照片，拼成了这幅全景。');
      }
      captions.forEach((c,k) => { c.hidden = i!==k; });
      steps.hidden = !discovered;
      [...steps.children].forEach((b,k) => b.setAttribute('aria-pressed',String(i===k)));
      more.firstElementChild.textContent = ['再看蓝点','再靠近一点','回到地球'][i];
      if (!discovered) more.firstElementChild.textContent = '给我线索';
      credit.href = 'https://www.jpl.nasa.gov/images/'+views[i].id.toLowerCase()+'-'+views[i].slug+'/';
      credit.title = '查看影像档案 · '+views[i].id+(i===2 ? ' · 窄角与广角影像合成' : '')+' · NASA/JPL-Caltech/Space Science Institute';
      plate.setAttribute('aria-label',views[i].alt);
      dot.hidden = i!==0;
      dot.classList.toggle('marked',discovered || hinted);
      dialog.classList.remove('changing');
      dialog.classList.add('observing');
    }
    function go(index) {
      if (!active() || index===page || index<0 || index>2 || dialog.classList.contains('changing')) return;
      if (document.activeElement===dot) more.focus({preventScroll:true});
      compare(false);
      clearFinder();
      dot.hidden = true;
      const from = level;
      if (index===2) warmEarth();
      if (!discovered) {
        discovered = true;
        window.OrbitaAudio.select(2);
      }
      dialog.classList.add('changing');
      animate(1360*Math.sqrt(Math.abs(from-index)),t => {
        level = mix(from,index,smooth(0,1,t));
        paint();
      },() => display(index));
    }
    function hint() {
      hinted = true;
      dot.classList.add('marked');
      help.textContent = '看右下方，在细细的 G 环和淡蓝色的 E 环之间。';
      more.firstElementChild.textContent = '带我去看';
    }
    function search(e) {
      if (!active() || page!==0 || dot.hidden || !e.isPrimary) return;
      pointer = {x:e.clientX,y:e.clientY,touch:e.pointerType!=='mouse'};
      if (!scanFrame) scanFrame = requestAnimationFrame(scan);
    }
    function tap(e) {
      if (!active() || page!==0 || dot.hidden || !e.isPrimary || e.button!==0) return;
      const dx = pano.x-e.clientX, dy = pano.y-e.clientY;
      if (Math.hypot(dx,dy) <= (e.pointerType==='mouse' ? 30 : 39)) return go(1);
      if (e.pointerType!=='mouse') clearFinder();
      if (!discovered) {
        if (++miss>=2 || hinted) return hint();
        const direction = (Math.abs(dx)>17 ? (dx>0 ? '右' : '左') : '')+
          (Math.abs(dy)>17 ? (dy>0 ? '下' : '上') : '');
        help.textContent = '把镜头往'+direction+'移一点，找找那一点蓝。';
      }
    }
    function leave(home=false) {
      if (closing || !dialog.open) return;
      closing = true;
      session++;
      clearInterval(clock);
      clearTimeout(loadTimer);
      clearFinder();
      compare(false);
      status.hidden = true;
      dialog.classList.remove('observing','changing');
      if (home) {
        landing = true;
        flyHome();
        // Reuse the inactive finder as a fixed-size snapshot. Zoom within the
        // display buffer rather than allocating an enormous composited layer.
        paint();
        ink.drawImage(plate,0,0,w,h);
        lens.hidden = true;
      }
      else if (discovered) window.OrbitaAudio.select(5);
      const entry = flight, from = level;
      animate(home ? 1670 : 1050*entry+.01,t => {
        if (home) {
          const amount = smooth(0,1,t);
          const ex = closeup.x - closeup.radius*27/70;
          const ey = closeup.y - closeup.radius*9/70;
          const scale = Math.pow(11,smooth(0,.88,t));
          const tx = mix(ex,w*(portrait ? .556 : .71),amount);
          const ty = mix(ey,h*(portrait ? .31 : .462),amount);
          g.drawImage(lens,tx-ex*scale,ty-ey*scale,w*scale,h*scale);
          scene.style.opacity = 1-smooth(.15,.7,t);
          flight = 1-t;
          update();
        } else {
          if (from>0 && level>0) {
            level = from*(1-smooth(0,.55,t));
            paint();
          }
          setFlight(entry*(1-smooth(from ? .35 : 0,1,t)));
        }
      },() => {
        dialog.close();
        app.classList.remove('in-shadow');
        lens.hidden = false;
        if (location.hash==='#cassini') history.replaceState(null,'',location.href.split('#')[0]);
        if (home) document.querySelector('.stop[aria-current]').focus({preventScroll:true});
        for (const c of [plate,lens]) c.width = c.height = 1;
        pictures?.[0].close?.();
        pictures = null;
        landing = false;
        closing = false;
        update();
      });
    }
    async function loadFrames(id) {
      status.hidden = true;
      loadTimer = setTimeout(() => {
        status.textContent = '正在接收卡西尼号的影像…';
        status.hidden = false;
      },650);
      try {
        const photos = await Promise.all(views.map(async ({id,file}) => {
          const img = new Image();
          img.src = window.cassiniURLs?.[id] || 'assets/cassini/'+file;
          await img.decode();
          // The original panorama decodes to 126 MB. Keep its coordinates but
          // use a smaller, GPU-friendly bitmap while the loupe is in motion.
          if (img.naturalWidth===9000 && window.createImageBitmap) {
            const resizeWidth = w < 640 ? 2880 : 3960;
            try { return await createImageBitmap(img,{resizeWidth,resizeHeight:resizeWidth*7/18,resizeQuality:'high'}); }
            catch { /* An HTML image is also a valid canvas source. */ }
          }
          return img;
        }));
        if (session!==id) { photos[0].close?.(); return; }
        pictures = photos;
        clearTimeout(loadTimer);
        status.hidden = true;
        paint();
        if (flight===.58) arrive();
      } catch {
        if (session!==id) return;
        clearTimeout(loadTimer);
        status.textContent = '影像暂时没有收到。';
        const retry = document.createElement('button');
        retry.textContent = '重新接收 ↗';
        retry.onclick = () => loadFrames(id);
        status.append(retry);
        status.hidden = false;
      }
    }
    function arrive() {
      animate(984,t => setFlight(mix(.58,1,t)),() => display(0));
    }
    function start() {
      if (dialog.open || light.hidden || el('sheet').open) return;
      g = plate.getContext('2d',{alpha:false});
      ink = lens.getContext('2d');
      if (!g || !ink) return;
      dialog.showModal();
      hinted = discovered = closing = false;
      flight = level = miss = page = 0;
      captions[0].querySelector('h2').textContent = '你能找到地球吗？';
      help.replaceChildren(...originalHint.cloneNode(true).childNodes);
      dot.hidden = true;
      layout();
      app.classList.add('in-shadow');
      loadFrames(++session);
      animate(1359,t => setFlight(t*.58),() => { if (pictures) arrive(); });
    }

    light.onclick = start;
    plate.onpointerdown = e => {
      if (!e.isPrimary || e.button!==0) return;
      plate.setPointerCapture(e.pointerId);
      search(e);
    };
    plate.onpointermove = search;
    plate.onpointerup = tap;
    plate.onpointercancel = plate.onpointerleave = clearFinder;
    dot.onclick = () => go(1);
    measure.onclick = () => compare(!dialog.classList.contains('measuring'));
    pixel.onclick = () => { compare(false); measure.focus({preventScroll:true}); };
    more.onclick = () => {
      if (!discovered && !hinted) hint();
      else if (page===2) leave(true);
      else go(page+1);
    };
    [...steps.children].forEach((b,k) => b.onclick = () => go(k));
    el('leave-cassini').onclick = () => leave();
    dialog.oncancel = e => {e.preventDefault();leave();};
    dialog.onkeydown = e => {
      if (!active() || e.altKey || e.metaKey || e.ctrlKey) return;
      if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) {
        e.preventDefault();
        go(page+(['ArrowRight','ArrowDown'].includes(e.key) ? 1 : -1));
      }
    };
    let wheelAt = 0;
    dialog.onwheel = e => {
      if (!active() || !discovered || e.ctrlKey || Math.abs(e.deltaY)<8) return;
      e.preventDefault();
      const now = performance.now();
      if (now-wheelAt>300) go(page+Math.sign(e.deltaY));
      wheelAt = now;
    };
    window.addEventListener('resize',() => { if (dialog.open) layout(); });
    return {connect,pin,start,camera,get open(){return dialog.open;},get covered(){return flight===1;},get landing(){return landing;}};
  };
})();
