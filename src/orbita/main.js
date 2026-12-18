import './stars.js'
import './space.js'
import './sound.js'
import './cassini.js'

(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const cap = (x, min, max) => Math.max(min, Math.min(max, x));
  const pad = i => String(i + 1).padStart(2, '0');
  const planets = [
    {
      name:'水星', en:'Mercury', family:'类地行星', size:.277,
      poem:['在某些清晨，太阳会折返，','让同一片山脊，看见两次日出。'],
      passage:'水星走到离太阳最近的那段轨道时，公转的角速度会短暂超过自转。在一些地方，刚刚升起的太阳会沉回地平线，随后再升起一次。',
      stats:['2,439.4','58.65 天','87.97 天','3.70']
    },{
      name:'金星', en:'Venus', family:'类地行星', size:.45,
      poem:['在厚厚的云被下，','太阳从西边升起，慢慢走向东方。'],
      passage:'金星的自转方向与地球相反。它绕太阳一圈只需约 225 个地球日，自己转一圈却要约 243 天。从一次日出到日落，足够地球上的人过完一个季节。',
      stats:['6,051.8','243.02 天','224.70 天','8.87']
    },{
      name:'地球', en:'Earth', family:'类地行星', size:.47,
      poem:['把宇宙拉远一点，','所有的故乡，都住进同一颗蓝点。'],
      passage:'从太空回望，海洋把地球染成了蓝色。自转轴的倾斜让阳光在南北半球之间缓慢迁移，北方的夏至，也是南方的冬至。',
      stats:['6,371','23.93 小时','365.26 天','9.80']
    },{
      name:'火星', en:'Mars', family:'类地行星', size:.34,
      poem:['风卷起一片铁锈色的尘埃，','尘埃之下，还有河流走过的痕迹。'],
      passage:'火星的红色来自岩石和尘埃里氧化的铁。今天的地表寒冷干燥，但曲折的河谷、三角洲和干涸的湖床，仍勾勒着古老水流的路径。',
      stats:['3,389.5','24.62 小时','1.88 年','3.71']
    },{
      name:'木星', en:'Jupiter', family:'气态巨行星', size:.684,
      poem:['不到十小时，昼夜已轮换，','一场风暴，却转过了几代人的一生。'],
      passage:'木星是太阳系中最大的行星，也拥有八颗行星里最短的一天。相邻云带朝相反方向高速流动，南半球的大红斑是一场延续了数百年的风暴。',
      stats:['69,911','9.93 小时','11.86 年','24.79']
    },{
      name:'土星', en:'Saturn', family:'气态巨行星', size:1.048,
      poem:['光走了八十分钟，','在亿万颗冰晶之间，绕成一枚指环。'],
      passage:'从远处看，土星环像一张完整的唱片。靠近后，你会发现冰粒与岩块各自绕行，有的小如尘埃，有的大如房屋。明暗相间的环带里，A 环与 B 环之间那道深色空隙，叫作卡西尼缝。',
      stats:['58,232','10.66 小时','29.45 年','10.44']
    },{
      name:'天王星', en:'Uranus', family:'冰巨行星', size:.486,
      poem:['它侧身躺在轨道上，','用二十一年，慢慢度过一个夏天。'],
      passage:'天王星的自转轴几乎躺在轨道平面上。它绕太阳一周需要约 84 年。在漫长的极昼里，太阳一圈圈掠过地平线上方，迟迟不肯落下。',
      stats:['25,362','17.24 小时','84.02 年','8.87']
    },{
      name:'海王星', en:'Neptune', family:'冰巨行星', size:.456,
      poem:['这里的春天长过四十年，','云上的风，却一刻也不停留。'],
      passage:'海王星在八颗行星中离太阳最远。走完一圈轨道，地球已经绕太阳近 165 次。在蓝色的大气深处，强风不断改变着云层和风暴的形状。',
      stats:['24,622','16.11 小时','164.79 年','11.15']
    }
  ];
  const still = $('#still'), poster = $('#poster'), moon = $('#moon'), canvas = $('#space');
  const scene = $('.scenery'), field = $('#orbit'), stars = window.createStarfield($('#stars'));
  const story = $('.story'), title = $('h1'), sheet = $('#sheet');
  const portrait = matchMedia('(orientation:portrait)');
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  const mapURL = i => window.stillURLs?.[i] || 'assets/stills/' + i + '.webp';
  let active = 5, w, h, scale, radius, cx, cy, tall, time = 0;
  let moving = !reduce.matches, drag = null, shifted = false;
  let renderer, rendered = -1, lastFrame = 0, queued = 0;
  let mouseX = 0, mouseY = 0, x = 0, y = 0, yaw = 0, pitch = 0, spin = 0, angle = 0;
  let selection = 0, hoverLetter = -1, selectedAt = 0;
  const cassini = window.createCassini({
    update, moving: () => moving, flyHome: () => select(2),
    warmEarth: () => renderer?.prepare(2).catch(() => {})
  });

  function initRail() {
    for (const [i,p] of planets.entries()) {
      const stop = document.createElement('button');
      stop.className = 'stop';
      stop.style.setProperty('--dia',p.size);
      stop.setAttribute('aria-label',p.name);
      stop.innerHTML = '<img draggable="false" src="' + mapURL(i) + '" alt=""><span>'+ p.name +'</span>';
      stop.onclick = () => select(i);
      $('.rail').append(stop);
      const card = document.createElement('button');
      card.innerHTML = '<img src="' + mapURL(i) + '" alt="">' + p.name + '<span>' + p.en + '</span>';
      card.onclick = () => { sheet.close(); select(i); };
      $('.atlas-grid').append(card);
    }
  }
  function syncStory() {
    const p = planets[active];
    hoverLetter=-1;
    document.title = p.name + ' ' + p.en + ' · ORBITA';
    $('#name').textContent=p.name;
    $('#family').textContent=p.family;
    title.classList.toggle('long',p.en.length>6);
    title.setAttribute('aria-label',p.en);
    title.replaceChildren(...Array.from(p.en, (c,i)=>{
      const ch = document.createElement('span');
      ch.textContent=c;
      ch.setAttribute('aria-hidden',true);
      ch.style.setProperty('--n',i);
      return ch;
    }));
    $$('.verse span').forEach((line,i)=>line.textContent=p.poem[i]);
    cassini.connect(active === 5, $('.verse span'));
    $('#explore-label').textContent='探索'+p.name;
    $('.count b').textContent=pad(active);
    $$('.stop,.atlas-grid button').forEach((b,i)=>{
      if (i % 8 === active) b.setAttribute('aria-current','true');
      else b.removeAttribute('aria-current');
    });
    if (moving) {
      story.classList.remove('appear');
      void story.offsetWidth;
      story.classList.add('appear');
    }
  }
  function geometry() {
    const sat = active === 5;
    const size = [1.04,1.11,1.13,1.065,1.17,1,1.09,1.1][active];
    cx = w * (tall ? .556 : .71);
    cy = h * (tall ? (h<786 ? .293 : .31) : .462);
    radius = (tall ? Math.min(w * .294, h * .16) : Math.min(w * .19,h * .314)) * size;
    poster.style.width = radius * (sat ? 2010/425 : 2.4) + 'px';
    moon.hidden = active < 2;
    moon.style.width = radius * 2.4 * (active===2?.122:.084) + 'px';
  }
  function resize() {
    w = field.clientWidth;
    h = field.clientHeight;
    tall = portrait.matches;
    scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3200000/(w*h)));
    canvas.width = Math.round(w*scale);
    canvas.height = Math.round(h*scale);
    stars.resize(w,h,scale);
    geometry();
    update();
  }
  function fallback() {
    renderer = null;
    rendered = -1;
    still.hidden = false;
    canvas.hidden = true;
    $('#rotate span').textContent = '拖动旋转';
    update();
  }
  async function prepare() {
    const request = ++selection;
    if (!renderer) return;
    try {
      await renderer.prepare(active);
      if (request !== selection || !renderer) return;
      rendered = active;
      canvas.hidden = false;
      still.hidden = true;
      update();
    } catch (error) {
      console.warn('3D texture unavailable',error);
      if(request === selection) fallback();
    }
  }
  async function init3D() {
    try {
      renderer = window.createPlanetRenderer(canvas,fallback);
      if (!renderer) return fallback();
      await prepare();
    } catch (error) {
      console.warn('Using offline stills',error);
      fallback();
    }
  }

  function draw() {
    if (cassini.covered) return;
    const sw = active === 5;
    const mx = mouseX*radius, my = mouseY*radius;
    const float = Math.sin(time*.38) * radius * .009;
    let px = cx + mx*.056, py = cy + my*.049 + float;
    // The two small satellites run on different arc lengths and depth planes.
    const satScale = active === 2 ? .122 : .084;
    const ax = (tall?w*.144:cx-radius*1.31) + mx*.136 + radius*.036*Math.cos(.154*time);
    const ay = (tall?cy-radius*.91:cy-radius*(sw?.775:.65)) + my*.144 + radius*.065*Math.sin(.154*time);
    const bx = (tall?w*.884:cx+radius*1.15) - mx*.126 + radius*.068*Math.sin(.17*time);
    const by = cy + radius*.75 - my*.12 + radius*.05*Math.cos(.17*time);
    let lean = .07*mouseY + angle;
    let roll = .041*mouseX - .25*angle + (sw ? .038*Math.sin(6.28*spin) : 0);
    let r = radius, phase = 0, satellites = 1;
    const ready = renderer && rendered === active;
    if (sw || cassini.landing) {
      if (cassini.open) {
        ({px,py,r,lean,roll,phase,satellites} = cassini.camera(px,py,r,lean,roll));
      } else {
        cassini.pin(px,py,r,ready ? lean : 0,ready ? roll : roll + spin);
      }
    }
    if (ready) {
      renderer.start();
      if(active >= 2 && satellites) renderer.draw(8,ax*scale,ay*scale,radius*satScale*scale,.002*time+.19*(active-5),0,0,.13,satellites);
      const speed = (active===1||active===6) ? .0025 : -.0035;
      renderer.draw(active,px*scale,py*scale,r*scale, spin + (time-selectedAt)*speed - mouseX*.02,lean,roll,phase);
      if(active >= 3 && !tall && satellites) renderer.draw(8,bx*scale,by*scale,radius*.045*scale,.46+.004*time,.15,.49,-.11,satellites);
    } else {
      poster.style.transform='translate('+px+'px,'+py+'px) rotate('+(-roll - spin)+ 'rad) scale('+(r/radius)+')';
      moon.style.opacity = satellites;
      moon.style.transform='translate('+ax+'px,'+ay+'px)';
    }
    stars.update(time,mouseX,mouseY,moving);
  }

  function update() {
    if (!queued && !document.hidden) queued = requestAnimationFrame(frame);
  }
  function frame(stamp) {
    queued = 0;
    const dt = cap((stamp-lastFrame)/1000,0,.065);
    lastFrame=stamp;
    if(moving && !sheet.open && !cassini.open) time += dt;
    const ease = moving ? 1 - Math.exp(-dt*(drag?20:6)) : 1;
    if (moving) {
      mouseX += (x-mouseX)*ease;
      mouseY += (y-mouseY)*ease;
    }
    spin += (yaw-spin)*ease;
    angle += (pitch-angle)*ease;
    draw();
    if (moving && !sheet.open && !cassini.open) update();
  }
  function reset() {
    yaw=pitch=0;
    shifted=false;
    $('#rotate span').textContent='拖动旋转';
    update();
  }
  function select(index) {
    const next = (index+8)%8;
    if(next===active){reset();return}
    active=next;
    selectedAt=time;
    rendered=-1;
    canvas.hidden=true;
    still.hidden=false;
    poster.src=mapURL(active);
    reset();
    angle=spin=0;
    geometry();
    syncStory();
    draw();
    prepare();
    window.OrbitaAudio.select(active);
    scene.getAnimations().forEach(a=>a.cancel());
    if (moving && !cassini.open) scene.animate([
      {opacity:.15,transform:'scale(.85) translateX(3%)'},
      {opacity:1,transform:'none'}
    ],{duration:760,easing:'cubic-bezier(.18,.72,.15,1)'});
  }
  field.onpointerdown = e => {
    if(e.button!==0 || !e.isPrimary) return;
    field.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch};
  };
  function hoverType(clientX,clientY) {
    const line = title.getBoundingClientRect();
    const inside = clientX>=line.left && clientX<=line.right && clientY>=line.top && clientY<=line.bottom;
    const letters = [...title.children];
    const i = inside ? letters.findIndex(letter => letter.getBoundingClientRect().right >= clientX) : -1;
    if(i===hoverLetter) return;
    hoverLetter=i;
    if(i<0 || letters[i].getAnimations().length) return;
    letters[i].animate([
      {translate:'0 0'}, {translate:'0 -.076em',offset:.34}, {translate:'0 0'}
    ],{duration:620,easing:'cubic-bezier(.34,.08,.19,1)'});
  }
  window.addEventListener('pointermove',e=>{
    if(!e.isPrimary || sheet.open || cassini.open) return;
    if (drag && drag.id===e.pointerId) {
      const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
      yaw=drag.yaw-dx/(radius*5);
      pitch=cap(drag.pitch+dy/(radius*1.7),active===5?-.14:-.94,active===5?.52:.95);
      if(!shifted && Math.hypot(dx,dy)>3) {
        shifted=true;
        $('#rotate span').textContent='重置视角';
      }
      update();
    } else if(e.pointerType==='mouse' && moving) {
      x = (e.clientX/w-.5)*2;
      y = (e.clientY/h-.5)*2;
      hoverType(e.clientX,e.clientY);
    }
  });
  field.onlostpointercapture=()=>{drag=null};
  field.ondblclick=reset;
  document.documentElement.onpointerleave=()=>{x=y=0};
  $('#rotate').onclick=reset;
  $('#prev').onclick=()=>select(active-1);
  $('#next').onclick=()=>select(active+1);
  $('#home').onclick=()=>select(5);
  $('.brand').onclick=()=>select(5);
  document.addEventListener('keydown',e=>{
    if (sheet.open || cassini.open || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key==='ArrowRight' || e.key==='ArrowLeft'){
      e.preventDefault();
      select(active+(e.key==='ArrowRight'?1:-1));
    }
  });

  function showSection(id) {
    const p = planets[active];
    $('#sheet-title').textContent={profile:p.name+' '+p.en,atlas:'星球图鉴',about:'关于 ORBITA','mobile-nav':'导航'}[id];
    $$('.sheet-content section').forEach(node=>node.hidden=node.id!==id);
    if(id==='profile'){
      $('#passage').textContent=p.passage;
      const keys=['平均半径','自转周期','公转周期','赤道重力加速度'];
      const units=[' km','','',' m/s²'];
      $('#profile dl').innerHTML=p.stats.map((v,i)=>'<div><dt>'+keys[i]+'</dt><dd>'+v+units[i]+'</dd></div>').join('');
      $('#read').href='https://science.nasa.gov/'+p.en.toLowerCase()+'/facts/';
    }
    if(!sheet.open) sheet.showModal();
    sheet.scrollTop=0;
    $('.close').focus({preventScroll:true});
  }
  $$('[data-open]').forEach(b=>b.onclick=()=>showSection(b.dataset.open));
  $('.close').onclick=$('#continue').onclick=()=>sheet.close();
  sheet.addEventListener('click',e=>{if(e.target===sheet && e.clientX<sheet.getBoundingClientRect().left) sheet.close()});
  sheet.onclose=update;

  let sound=false;
  $('#sound').onclick=async()=>{
    sound=!sound;
    sound=await window.OrbitaAudio.setEnabled(sound);
    $('#sound').setAttribute('aria-pressed',String(sound));
    $('.audio-state').textContent=sound?'声音 开':'声音 关';
  };
  function motion(enable) {
    moving = enable;
    document.documentElement.classList.toggle('quiet',!moving);
    const b=$('#motion');
    b.title=enable?'暂停动效':'播放动效';
    b.setAttribute('aria-label',b.title);
    $('#motion path').setAttribute('d',enable?'M8 5v14M16 5v14':'M6 4l13 8L6 20Z');
    if (!enable) {
      scene.getAnimations().forEach(a=>a.finish());
      title.getAnimations({subtree:true}).forEach(a=>a.cancel());
    }
    update();
  }
  $('#motion').onclick=()=>motion(!moving);
  reduce.onchange=()=>motion(!reduce.matches);
  const full=$('#fullscreen');
  function syncFull() {
    const on=!!document.fullscreenElement;
    full.title=on?'退出全屏':'全屏浏览';
    full.setAttribute('aria-label',full.title);
    full.querySelector('path').setAttribute('d',on?'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6':'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6');
  }
  if(!document.fullscreenEnabled){full.hidden=true;$('.separator').hidden=true}
  full.onclick=async()=>{
    try{await (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())}
    catch{$('#status').textContent='此浏览器不支持全屏浏览'}
  };
  document.addEventListener('fullscreenchange',syncFull);
  document.addEventListener('visibilitychange',()=>{lastFrame=performance.now();update()});
  window.addEventListener('resize',resize);
  initRail();
  motion(moving);
  syncStory();
  resize();
  draw();
  init3D();
  if (location.hash === '#cassini') cassini.start();
})();
