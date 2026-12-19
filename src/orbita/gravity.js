import './stars.js'
import './skyfield.js'
import './space.js'
import './sound.js'
import './spiral.js'
import './pipeline.js'
import './nebula.js'
import './worlds.js'
import './hale.js'
import './pinwheel.js'
import './sombrero.js'
import './stellar.js'
import './matter.js'
import './belt.js'
import './voyage.js'
import './traveler.js'
import './opening.js'
import './ringpass.js'
import './flight.js'
import './comet.js'
import './kinetics.js'
import './motionblur.js'
import './poem-sky.js'
import './conversation-sky.js'
import './conversation.js'
import './whale.js'
import './profile.js'

(() => {
  'use strict';
  // The camera follows scrollY. Restoring an old offset would skip the opening shot.
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const clamp = (value, lo=0, hi=1) => Math.min(hi,Math.max(lo,value));
  const mix = (a,b,t) => a+(b-a)*t;
  function step(a,b,x) { const u=clamp((x-a)/(b-a));return u*u*(3-2*u) }
  const pad = n => String(n+1).padStart(2,'0');
  const tau = Math.PI*2;
  const base = new URL('.',location.href).href;
  // Distances are in scroll units. The portfolio continues on its own
  // local clock so changing the length of the flight leaves its timing intact.
  const tour = [
    ['地球','Earth','THE VOYAGE','把宇宙拉远一点，','所有的故乡，都住进同一颗蓝点。','left',22.2],
    ['火星','Mars','','','','fly',15.7],
    ['木星','Jupiter','','','','fly',13.2],
    ['土星','SAT|URN','','','','fly',15.8],
    ['天王星','Uranus','','','','fly',12.4],
    ['海王星','Neptune','','','','fly',11.3],
    ['海尔–波普彗星','Hale|Bopp','C/1995 O1','蓝色的一笔交给太阳风，','金色的一笔，留给尘埃。','flare',14.5],
    ['双星','Binary','恒星系统','两颗恒星，围绕同一个重心。','它们用引力，写一支没有尽头的圆舞曲。','right',18.5],
    ['参宿四','Betel|geuse','红超巨星','冬夜里，猎户的肩头，','有一团比暮色更红的火。','flare',14.5],
    ['螺旋星云','Helix','行星状星云','它把一生吹散成了雾。','正中央，还亮着一颗白矮星。','right',19.7],
    ['风车星','WR|104','沃尔夫–拉叶星','两颗星绕着彼此。','风把每一圈，都写进尘埃里。','flare',16.6],
    ['中子星','PULSAR','脉冲星','星星也有心跳。','每一次转身，光束都扫过夜空。','span',22.6],
    ['草帽星系','M104','Sombrero','把一座星系侧过来，','星光就有了一道帽檐。','left',16.7],
    ['黑洞','BLACK|HOLE','事件视界','再近一步，连光也无法回头。','退远一点，看看谁在望着星空。','stack',13.3]
  ];
  const slugs=['home','mars','jupiter','saturn','uranus','neptune','hale','binary','betelgeuse','helix','pinwheel','pulsar','sombrero','blackhole'];
  const chapters={
    home:[0,'地球'],mars:[1,'火星'],belt:[1.61,'小行星带'],jupiter:[2.22,'木星'],saturn:[3.27,'土星'],
    uranus:[4.27,'天王星'],neptune:[5.19,'海王星'],system:[6.32,'太阳系远景'],
    hale:[7.4,'海尔–波普彗星'],binary:[8.55,'双星'],betelgeuse:[9.7,'参宿四'],helix:[10.85,'螺旋星云'],
    pinwheel:[12,'风车星 WR 104'],pulsar:[13.15,'中子星'],sombrero:[14.3,'草帽星系'],blackhole:[15.45,'黑洞'],
    studio:[17,'舒韫的实验室'],projects:[19.9,'作品星系'],
    videos:[22.67,'视频作品'],decks:[25.04,'PPT 作品'],about:[27.45,'认识舒韫']
  };
  const endPoint=chapters.about[0], extra=chapters.blackhole[0]-3;
  const beats=slugs.map(k=>chapters[k][0]);
  const catalog = [
    ['ashen-wick','烬烛契约','Ashen Wick','策略卡牌','烛火将熄。用手中的牌组和遗物，守住最后一点光。'],
    ['below-snowline','雪线以下','Snowline','互动叙事','雪崩封住了来路。在孤村的十四天，每一次选择都可能改写结局。'],
    ['floating-island','云端星语浮空岛','Sky Island','三维模型','绕过瀑布，登上那座云端的观星小屋。换一盏灯，看看岛屿在夜里的样子。'],
    ['lujiazui','陆家嘴','Shanghai','三维城市','沿着黄浦江转个弯，在微缩的上海天际线里，追随车流穿过城市。'],
    ['mood-letter','情绪来信','Letters','互动问答','拆开十封日常来信，选出最像你的回应，收下一封写给自己的回信。'],
    ['3d-racing-game','极线赛车','Apexline','3D 竞速游戏','踩下油门，追上落日。沿着海岸公路漂移，越过自己的上一圈。'],
    ['LocalVault','本地媒体工作台','LocalVault','本地工具','压缩图片、制作动图或整理 PDF。需要处理的文件始终留在浏览器里。'],
    ['omikuji','小狐日签','Omikuji','互动日签','轻轻摇动签筒，让小狐狸替你选出今天的一句话。'],
    ['dunkleosteus','沧海纪元','Devonian','三维模型','潜入泥盆纪海域，从骨甲到尾鳍，近距离观察邓氏鱼的每一次转向。'],
    ['orbita','行星漫游','Orbita','互动天文','转动八颗行星，打开图鉴，在每一颗星球上读一首短诗。'],
    ['qingjin-arcana','青衿秘仪','Arcana','校园测试','拨动星盘，走进十二幕校园故事。在十六种 MBTI 灵格里找到自己，再和好友看一看双星合盘。'],
    ['fx-kurumi','FX战士久留美','Kurumi','交易模拟','从 30 万日元开始，在虚构行情中陪久留美追逐 2,000 万的目标。下一根 K 线亮起前，你会加仓，还是收手？']
  ];
  const upcoming=['Pulse3D','ClipCard'];
  const films = [
    ['apexline-racing','极线赛车 · 实机演示','02:47'],
    ['salt-time-travel','带一箱精盐穿越回古代','04:07'],
    ['ancient-hygiene','古人怎么讲卫生？','03:40']
  ];
  const deck = base+'decks/shanhe-ruhua/';
  const directory = $('#directory'),viewer = $('#viewer'), video = $('#viewer video'), slide = $('#viewer img');
  const profileDialogs = all('#poetry,#conversation');
  const prefersStill = matchMedia('(prefers-reduced-motion:reduce)');
  const stage = $('#stage'),canvas = $('#planets'),front = $('#typeFace'), back = $('#typeBack');
  const dust = createDust($('#dust'));
  const pointer = { x:-500,y:-500,vx:0,vy:0,live:false };
  const ready = new Set(), requested = new Set(), features = {}, shots = new Map();
  const flight = createFlight($('#corona'),$('#wake'));
  const voyage=createVoyage(),traveler=createTraveler($('#traveler'));
  let opening,sky,pendingMaps;
  const comet=createComet($('#comet'));
  let kinetics,motionBlur;
  let velocity=0,inertia=0;
  let width=1,height=1,dpr=1,tall=false,scrollLimit=1;
  let q=0,time=0,last=0,queued=0,prior=-1,priorPart=-1,pause=prefersStill.matches;
  let mx=0,my=0,px=0,py=0,sound=false,renderer;
  let focused=-1,landing=-1,hot=-1,zoom=0,orbitTime=0;
  let page=0, toastTimer;
  const nodes=[];
  function note(text) {
    $('.status').textContent=text;clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>$('.status').textContent='',2300);
  }
  function request(){ if(!queued&&!document.hidden)queued=requestAnimationFrame(paint) }
  function enterSite(){
    if(!opening)return;
    opening.dispose();
    opening=null;
    warmScenes();
    request();
  }
  function profileOpen(){return profileDialogs.some(dialog=>dialog.open)}
  function modalOpen(){return directory.open||viewer.open||profileOpen()}
  function closePanel(){
    if(focused>=0) {
      const former=focused;focused=-1;
      if(location.hash==='#works/'+nodes[former].slug)history.replaceState(history.state,'','#works');
      $('#gallery').classList.remove('focused');
      $('#nodes').inert=false;
      if($('#panel').contains(document.activeElement))nodes[former].button.focus({preventScroll:true});
      hot=-1; request();
    }
  }
  function route(key,smooth=true,save=true) {
    const position = chapters[key]?.[0] ?? -1;
    if(position<0) return;
    closePanel();
    if(directory.open)directory.close();
    if(viewer.open)viewer.close();
    for(const dialog of profileDialogs)if(dialog.open)dialog.close();
    if(save && location.hash!=='#'+key){
      try{history.pushState(null,'','#'+key)}catch{}
    }
    const animate=smooth&&!pause&&Math.abs(position-q)<3;
    if(!animate){q=position;velocity=inertia=0}
    scrollTo({top:position*scrollLimit/endPoint,behavior:animate?'smooth':'instant'});
    request();
  }
  function renderFeature(name,init,id){
    if(!(name in features)) {
      try {features[name]=init?.($(id))||null;features[name]?.resize(width,height,dpr)}
      catch(error){console.warn(name,error);features[name]=null}
    }
    return features[name];
  }
  let labelBounds=null;
  function resize(){
    labelBounds=null;
    const nextLimit=Math.max(1,document.documentElement.scrollHeight-stage.clientHeight);
    // Preserve the scene on window resize as well as rotation. Ignore minor
    // mobile toolbar changes while the visitor is actively scrolling.
    const reframe=height>1&&(tall!==(stage.clientHeight>=stage.clientWidth)||
      Math.abs(nextLimit-scrollLimit)>.015*scrollLimit||focused>=0);
    width=stage.clientWidth;height=stage.clientHeight;tall=height>=width;
    scrollLimit=nextLimit;
    if(reframe||q===endPoint)scrollTo({top:q*scrollLimit/endPoint,behavior:'instant'});
    dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(2300000/(width*height)));
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    sky?.resize(width,height,dpr);dust.resize(width,height,dpr);flight.resize(width,height,dpr);
    voyage.resize(width,height);traveler.resize(width,height,dpr);
    opening?.resize(width,height,dpr);
    comet.resize(width,height,dpr);motionBlur.resize();
    Object.values(features).forEach(r=>r?.resize(width,height,dpr));
    prior=-1;request();
  }
  function prepare(i){
    if(!renderer || i<0 || i>7 || requested.has(i))return;
    requested.add(i);
    renderer.prepare(i).then(()=>{ready.add(i);request()}).catch(()=>requested.delete(i));
  }
  const idle=window.requestIdleCallback?.bind(window)||((task)=>setTimeout(task,55));
  function warmFeature(name,init,id,delay){
    if(!init?.warm||features[name]!==undefined)return;
    setTimeout(()=>idle(()=>{
      if(name in features||document.hidden)return;
      try{
        init.warm($(id),()=>idle(()=>renderFeature(name,init,id),{timeout:900}));
      }catch(error){console.warn(name,error)}
    },{timeout:800}),delay);
  }
  function init3D(){
    if(opening)pendingMaps=createPlanetRenderer.preloadEarth();
    else {startPlanets();warmScenes()}
    request();
  }
  function startPlanets(){
    try{renderer=createPlanetRenderer(canvas,()=>{renderer=null;canvas.hidden=true;request()},pendingMaps)}
    catch(error){console.warn('Planet renderer unavailable',error)}
    pendingMaps=null;
    prepare(2);
  }
  function warmScenes(){
    idle(()=>{if(q<2.2)renderFeature('belt',window.createBelt,'#belt')},{timeout:800});
    idle(()=>{if(q<4.04)renderFeature('rings',window.createRingPass,'#belt')},{timeout:2600});
    if(q<extra+5.3){
      warmFeature('stellar',window.createStellar,'#deep',260);
      warmFeature('metal',window.createSculpture,'#sculpture',1330);
      warmFeature('worlds',window.createWorlds,'#worlds',1640);
      warmFeature('nebula',window.createNebula,'#galaxy',2300);
    }
  }
  function initTour(){
    for(let i=0;i<9;i++)createShot(i);
    for(const slug of slugs.slice(6))createShot(slug);
  }
  function createShot(key){
    const img=new Image();img.alt='';img.hidden=true;
    $('#stills').append(img);shots.set(key,img);
  }
  function still(key,x,y,w,alpha,roll=0,z=1){
    const img=shots.get(key);img.hidden=false;
    if(!img.src)img.src='orbita/assets/stills/'+key+'.webp';
    img.style.width=w+'px';img.style.opacity=alpha;
    img.style.zIndex=z;
    img.style.transform='translate('+x+'px,'+y+'px) rotate('+roll+'rad)';
  }
  function putType(i){
    const [name,title,tag,line1,line2,mode,scale]=tour[i];
    $('#tour').dataset.mode=mode;
    $('#tour').dataset.body=slugs[i];
    $('#tour').dataset.side=i%2?'right':'left';
    $('#name').innerHTML='<strong>'+name+'</strong><small>'+tag+'</small>';
    $('#verse').innerHTML=line1+'<br>'+line2;
    const lines = title.split('|').map(line=>'<em>'+Array.from(line,c=>'<span class="letter">'+c+'</span>').join('')+'</em>').join('');
    for(const el of [front,back]){
      el.innerHTML=lines;
      const narrow=tall?Math.min(height*.115,width*.85/(title.length*.56)):0;
      const limit=mode==='stack'||mode==='flare'?.218:mode==='fly'?.224:.30;
      el.style.fontSize=(tall?narrow:Math.min(width*scale*.01,height*limit))+'px';
    }
    if(tall&&back.offsetWidth>width*.89){
      const px=parseFloat(back.style.fontSize)*width*.89/back.offsetWidth;
      front.style.fontSize=back.style.fontSize=px+'px';
    }
    if(!tall&&back.offsetWidth>width*.91){
      const px=parseFloat(back.style.fontSize)*width*.91/back.offsetWidth;
      front.style.fontSize=back.style.fontSize=px+'px';
    }
    if(sound)OrbitaAudio.select(i%8);
    prior=i;
  }
  function typeMotion(i,local,frame){
    const small=tour[i][5]==='fly';
    const fade=small?step(.21,.431,Math.abs(local)):step(.26,.496,Math.abs(local));
    const reverse=tour[i][5]==='right'||(small&&i%2)?-1:1;
    const hide=step(.105,.486,Math.abs(local));
    const rect=back.getBoundingClientRect();
    const reach=rect.height*.98;
    const influence=pointer.live&&!pause?clamp(1-Math.abs(pointer.y-rect.top-rect.height/2)/reach):0;
    const shift=(pointer.x-rect.left)/rect.width;
    const letters=back.querySelectorAll('.letter'), copies=front.querySelectorAll('.letter');
    for(let k=0;k<letters.length;k++){
      const f=(k+.5)/letters.length;
      const push=Math.exp(-Math.pow((shift-f)*5.6,2))*influence;
      const lift=(pause?0:.016*Math.sin(2.1*time-k*.73))-.091*push;
      const away=local>0;
      const travel=(away?1:-1)*hide*(.14+.64*(away?f:1-f));
      const pull=slugs[i]==='blackhole'&&away?step(.04,.51,local)*(.46+f):0;
      const arc=frame.roll*hide;
      const x=reverse*travel*.66+pull*2.22+(i===3&&k>2?-travel:0);
      const y=lift-travel*(.69+arc)+pull*(k<5?1.15:.38);
      const css='perspective(920px) translate3d('+x+'em,'+y+'em,'+(travel*106-pull*320)+'px) '+
        'rotateZ('+(travel*13*reverse-arc*26)+'deg) rotateY('+(reverse*travel*57+pull*44)+'deg) rotateX('+(-24*travel)+'deg)';
      letters[k].style.transform=copies[k].style.transform=css;
    }
    back.style.opacity=front.style.opacity=(1-fade).toFixed(3);
    $('.caption').style.opacity=1-fade;
    $('#verse').style.transform='translateY('+(-38*local)+'px)';
    $('#name').style.transform='translateX('+(-52*local*reverse)+'px)';
  }
  function renderPlanets(objects){
    canvas.hidden=!objects.length||!renderer;
    if(objects.length&&renderer)renderer.start();
    for(const p of objects){
      const {i,x,y,r,roll,spin,phase,alpha,sunlight}=p;
      if(renderer&&ready.has(i===8?2:i)){
        renderer.draw(i,x*dpr,y*dpr,r*dpr,spin,p.incline??.045*my,roll,phase,alpha,sunlight,p.close??0,p.ringOpacity??1);
      }else{
        if(r>4)still(i,x,y,(i===5?4.8:2.4)*r,alpha,roll,Math.round(20+p.depth*10));
        if(i!==8)prepare(i);
      }
    }
  }
  function renderBelt(pos,frame,kuiper){
    $('#traveler').style.zIndex=kuiper?'1':'';
    if(pos>3.28&&pos<4.04){
      const el=$('#belt'),pass=renderFeature('rings',window.createRingPass,'#belt');
      const u=(pos-3.28)/.76;
      el.hidden=!pass;
      el.style.opacity=step(0,.25,u)*(1-step(.74,1,u));
      pass?.draw(u,time,mx,my,frame.speed);
      return;
    }
    const u=kuiper?kuiper.pull:(pos-1.04)/1.13;
    const el=$('#belt');
    el.hidden=!kuiper&&(u<=0||u>=1);
    if(el.hidden)return;
    const rocks=renderFeature('belt',window.createBelt,'#belt');
    el.style.opacity=kuiper?kuiper.opacity:step(0,.23,u)*(1-step(.69,1,u));
    rocks?.draw(u,time,mx,my,kuiper,frame);
  }
  function deepSpace(pos,frame){
    const el=$('#deep');
    let overlay=false;
    for(let k=6;k<beats.length;k++){
      const {d,x,y,r,alpha:opacity}=voyage.deep(pos,slugs[k],beats[k],frame,mx,my,time);
      if(opacity<=.001)continue;
      const renderer2=renderFeature('stellar',window.createStellar,'#deep');
      if(renderer2){
        renderer2.draw(slugs[k],x,y,r,time,mx,my,d,opacity,overlay);
        overlay=true;
      }else{
        const extent={hale:11,pulsar:9.64,blackhole:9.2}[slugs[k]]||8;
        still(slugs[k],x,y,r*extent,opacity,.09*mx+.16*d,k+40);
      }
    }
    el.hidden=!overlay;
  }
  function solar(frame,dt,guide){
    const {q:pos,speed}=frame;
    let i=0;
    for(let k=1;k<beats.length;k++)if(Math.abs(pos-beats[k])<Math.abs(pos-beats[i]))i=k;
    if(prior!==i){
      putType(i);
      if(i<=4)prepare(i+3);
      if(i===5){prepare(0);prepare(1)}
    }
    typeMotion(i,(pos-beats[i])/(i>=6?1.15:1),frame);
    for(const img of shots.values())if(!img.hidden)img.hidden=true;
    const {objects,kuiper}=flight.draw(pos,time,mx,my,pause,speed,frame);
    renderPlanets(objects);
    renderBelt(pos,frame,kuiper);
    deepSpace(pos,frame);
    if(!opening)traveler.draw(guide);
    if(sound)OrbitaAudio.flight?.(modalOpen()?0:speed,guide?2*guide.x/width-1:0,guide?.heat||0);
  }
  function closestChapter(value){
    return Object.keys(chapters).reduce((a,k)=>Math.abs(value-chapters[a][0])<=Math.abs(value-chapters[k][0])?a:k);
  }
  function initWorks(){
    const order=catalog.slice();
    for(let i=order.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [order[i],order[j]]=[order[j],order[i]];
    }
    order.forEach((work,i)=>{
      const button=document.createElement('button');
      const [slug,name]=work;
      const short={'floating-island':'云端星语','LocalVault':'LocalVault','orbita':'ORBITA'}[slug]||name;
      button.dataset.work=slug;
      button.innerHTML='<span>'+short+'</span>';
      button.setAttribute('aria-label','查看'+name);
      button.onpointerenter=e=>{if(e.pointerType==='mouse'&&focused<0)hot=i};
      button.onpointerleave=()=>{if(hot===i)hot=-1};
      button.onfocus=()=>{hot=i;request()};
      button.onblur=()=>{if(hot===i)hot=-1};
      button.onclick=()=>select(i);
      $('#nodes').append(button);
      nodes.push({slug,work,button,x:0,y:0,r:0,focus:0,alpha:1});
    });
    $('.back').onclick=closePanel;
    $('#more').onclick=()=>select((focused+1)%nodes.length);
  }
  function select(i,focusBack=true) {
    const change=focused!==-1;
    focused=landing=i;hot=-1;
    const [slug,name,en,tag,text]=nodes[i].work;
    if(location.hash.startsWith('#works/'))history.replaceState(history.state,'','#works/'+slug);
    $('#panel .kicker').textContent=tag;
    $('#panel h2').textContent=en;
    $('#panel h3').textContent=name;
    $('#panel p').textContent=text;
    kinetics.panel();
    $('#panel a').href=(slug==='3d-racing-game'||slug==='LocalVault'?'https://user-shuyun.github.io/':base)+slug+'/';
    $('#gallery').classList.add('focused');
    $('#nodes').inert=true;
    if(focusBack)$('.back').focus({preventScroll:true});
    if(change)zoom=.52;
    if(sound)OrbitaAudio.select(i%8);
    request();
  }
  function galaxy(dt) {
    const nebula=renderFeature('nebula',window.createNebula,'#galaxy');
    const worlds=renderFeature('worlds',window.createWorlds,'#worlds');
    zoom=pause?(focused>=0?1:0):mix(zoom,focused>=0?1:0,1-Math.exp(-dt*5.7));
    if(zoom<.001&&focused<0){zoom=0;landing=-1}
    const fly=step(0,1,zoom);
    const progress=clamp((q-extra-5.52)/4.13);
    // Match the sculpture's orange core to the centre of the new galaxy.
    const arrival=1-step(5.23,6.43,q-extra);
    const angle=(progress-.48)*1.73-.54*arrival;
    if(hot<0&&focused<0&&!pause)orbitTime+=dt;
    const tilt=tall?.88:.645+Math.sin(time*.14)*.027+my*.032;
    const compact=!tall&&height<500;
    const cx=width*mix(tall?.5:compact?.588:.563,tall?.65:.688,arrival)+mx*(tall?4:9);
    const cy=height*mix(tall?.508:compact?.53:.492,tall?.606:.411,arrival)+my*7;
    const magnify=1+.92*fly+1.56*arrival+1.24*(1-step(5.2,5.89,q-extra));
    const radius=(tall?width*.72:Math.min(width*.53,height*.841))*(.975+.08*progress);
    const verticalSpace=tall?(height<710||height<width*1.58?.241:.257):(compact?.295:.346);
    const depth=(tall?height*verticalSpace:Math.min(width*.226,height*verticalSpace))*(1+arrival*.63);
    const diameter=(tall?width*.388:Math.min(width*(compact?.309:.336),height*.681))*(1+arrival*.63);
    const worldSize=tall?Math.min(width*.047,height*.026):Math.min(width*.028,height*.045);
    const shift=fly*width*.18;
    if(nebula){
      nebula.draw(cx+shift,cy,radius*magnify,angle,tilt,time,mx,my);
      motionBlur.track('galaxy',cx+shift,cy,radius*magnify,angle,tilt);
    }
    $('#galaxy').style.opacity=.95-fly*.78;
    const intro=step(5.63,6.17,q-extra);
    $('.galaxy-copy').style.opacity=focused>=0?0:intro;
    $('.galaxy-copy').style.transform='translateX('+((intro-1)*34)+'px)';
    $('#nodes').style.opacity=step(5.53,6.09,q-extra);
    const projected=[];
    // Space by circumference, keeping the inner projections clear of the core.
    const outerCount=Math.round(nodes.length*.64);
    const innerCount=nodes.length-outerCount;
    for(let i=0;i<nodes.length;i++){
      const p=nodes[i], main=p.slug==='orbita', inner=i>=outerCount;
      const t=(inner?(i-outerCount)*tau/innerCount+Math.PI/outerCount:i*tau/outerCount)+angle+orbitTime*(inner?.032:.023);
      const orbit=inner?.592:1;
      const z=Math.sin(t)*orbit;
      const hover=i===hot&&focused<0;
      const selected=landing===i;
      const focus=selected?fly:0;
      const glow=(hover?.53:0)+focus;
      p.focus=pause?glow:mix(p.focus,glow,1-Math.exp(-dt*9));
      p.alpha=selected?1:1-step(.02,.77,fly);
      const spec=main?.99:p.slug==='mood-letter'?.90:p.slug==='qingjin-arcana'?.93:p.slug==='fx-kurumi'?1:.87+.13*Math.sin(3.6*i);
      const r=worldSize*spec*(1+.22*z);
      const cx0=cx+Math.cos(t)*diameter*orbit+mx*(r*.38)*z;
      const cy0=cy+z*depth+my*r*.45+Math.sin(time*.48+i*3.4)*r*.087;
      const targetR=(tall?Math.min(width*.31,height*.15):Math.min(width*.205,height*.313))*(main?.85:p.slug==='qingjin-arcana'?.84:1);
      p.x=mix(cx0,width*(tall?.53:.714)+mx*15,focus);
      p.y=mix(cy0,height*(tall?.298:.50)+my*9,focus);
      p.r=mix(r*(1+.41*p.focus),targetR,focus);
      p.z=z+focus*3+p.focus;
      const b=p.button;
      b.style.transform='translate3d('+p.x.toFixed(2)+'px,'+p.y.toFixed(2)+'px,0)';
      b.style.setProperty('--diameter',(2*p.r+6)+'px');
      b.classList.toggle('hot',hover);
      b.style.zIndex=hover?40:Math.round(10+p.z*6);
      if(!worlds){
        if(!p.preview){
          p.preview=new Image();p.preview.src='orbita/assets/worlds/'+p.slug+'.webp';p.preview.alt='';
          p.preview.style.cssText='position:absolute;top:0;left:0;translate:-50% -50%;pointer-events:none';
          $('#worlds').after(p.preview);
        }
        p.preview.style.width=p.r*4.4+'px';p.preview.style.transform=b.style.transform;p.preview.style.opacity=p.alpha;
      }
      projected.push(p);
    }
    if(worlds){
      worlds.draw(projected.sort((a,b)=>a.z-b.z),time,mx,my);
      motionBlur.track('worlds',cx,cy,diameter,angle,depth/diameter,projected);
    }
    if(zoom<.2)placeLabels(cx,cy);
    if(focused>=0){
      $('#panel').style.opacity=step(.14,.83,zoom);
      $('#panel').style.transform='translateX('+(-18*(1-fly))+'px)';
    }
  }
  function placeLabels(cx,cy){
    // Read intrinsic text sizes once per resize, before writing any transforms.
    if(!labelBounds){
      labelBounds=['.galaxy-copy','#show-list','.brand','.controls'].map(selector=>$(selector).getBoundingClientRect());
      for(const p of nodes){
        const label=p.button.lastElementChild;
        p.labelW=label.offsetWidth;
        p.labelH=label.offsetHeight;
      }
    }
    const placed=labelBounds.slice();
    const gap=tall?3:5;
    const coreW=Math.min(width*(tall?.105:.117),height*.171);
    const coreH=Math.min(width*.077,height*.096);
    for(const p of nodes){
      const w=p.labelW,h=p.labelH;
      const hit=Math.max(20,p.r+3);
      const below=p.y+hit,above=p.y-hit-h-2;
      const center=p.x-w/2,side=Math.max(hit,p.r*1.26)+gap;
      let best=Infinity,left=0,top=0;
      // Prefer the regular baseline. Near an alignment, try above and either side.
      const consider=(x,y,cost)=>{
        if(cost>=best)return;
        const l=clamp(x,5,width-w-5),r=l+w,b=y+h;
        if(y<4||b>height-4)return;
        let score=cost+Math.abs(l-x)*.16;
        for(const box of placed){
          if(l<box.right+gap&&r>box.left-gap&&y<box.bottom+2&&b>box.top-2){
            score+=10000;
          }
        }
        for(const n of nodes){
          // Reserve the full tap target even when the projected sphere is tiny.
          const dx=Math.max(l-n.x,n.x-r,0),dy=Math.max(y-n.y,n.y-b,0);
          const safe=Math.max(20,n.r+3)+(n===p?0:2);
          if(dx*dx+dy*dy<safe*safe-.01)score+=1000;
        }
        const dx=Math.max(l-cx,cx-r,0)/coreW,dy=Math.max(y-cy,cy-b,0)/coreH;
        if(dx*dx+dy*dy<1)score+=38;
        if(score<best){best=score;left=l;top=y}
      };
      consider(center,below,0);
      consider(center,above,4);
      if(best>4){
        for(const dir of [-1,1]){
          consider(center+dir*w*.37,below,6);
          consider(center+dir*w*.37,above,8);
          const flank=p.x+dir*side-(dir<0?w:0);
          consider(flank,p.y-h/2,12);
          consider(flank,p.y+hit-h/2,16);
          consider(flank,p.y-hit-h/2,17);
        }
      }
      if(best>=1000){
        for(const dx of [-.68,.68,-.22,.22,0]){
          consider(center+dx*w,below+gap,24);
          consider(center+dx*w,above-gap,25);
          consider(center+dx*w,below+h,31);
          consider(center+dx*w,above-h,32);
        }
      }
      placed.push({left,right:left+w,top,bottom:top+h});
      p.button.lastElementChild.style.transform='translate('+(left-center)+'px,'+(top-below)+'px)';
    }
  }

  function navigatePanel(id){
    for(const key of ['chapters','info','index'])$('#'+key).hidden=key!==id;
    $('#targets').hidden=id!=='chapters';
    if(sound)OrbitaAudio.flight?.(0,0,0);
    if(!directory.open)directory.showModal();
    directory.scrollTop=0;
    if(id==='index'){
      $('#search').value='';listResults();$('#search').focus();
    }
  }
  function listResults(){
    const query=$('#search').value.trim().toLowerCase();
    const results=$('#results');results.replaceChildren();
    for(const entry of catalog){
      const [slug,title,en,category]=entry;
      if(query&&!entry.join(' ').toLowerCase().includes(query))continue;
      const b=document.createElement('button');
      b.innerHTML='<strong>'+title+'</strong><small>'+category+' ↗</small>';
      b.onclick=()=>{directory.close();select(nodes.findIndex(p=>p.slug===slug))};
      kinetics.action(b);
      results.appendChild(b);
    }
    for(const name of upcoming){
      if(query&&!(name+' 筹备中').toLowerCase().includes(query))continue;
      const row=document.createElement('div');
      row.className='upcoming';
      row.innerHTML='<strong>'+name+'</strong><small>筹备中</small>';
      results.appendChild(row);
    }
    if(!results.childElementCount)results.textContent='没有找到作品，试试其他关键词。';
  }
  function loading(message=''){
    const status=$('#viewer .loading');
    status.hidden=!message;
    status.textContent=message;
  }
  function mediaError(){
    loading();
    $('.retry').hidden=false;
  }
  function openViewer(idx){
    const film=idx>=0;
    $('.retry').hidden=true;
    $('.retry').href=film?base+'videos/'+films[idx][0]+'.mp4':deck+'shanhe-ruhua.pptx';
    video.hidden=!film;slide.hidden=film;$('.player').hidden=film;
    if(sound)OrbitaAudio.setEnabled(false);
    viewer.showModal();
    if(film){
      const [id,title]=films[idx];$('#viewer .bar b').textContent=title;
      loading('正在加载影片');
      video.poster=base+'videos/'+id+'.jpg';
      video.src=base+'videos/'+id+'.mp4';
      video.play().catch(()=>{if(video.error)mediaError();else loading()});
    }
  }
  function showSlide(n){
    if(!viewer.open)openViewer(-1);
    page=(n+11)%11;
    $('.retry').hidden=true;
    loading('正在加载第 '+(page+1)+' 页');
    slide.src=deck+'slide-'+pad(page)+'.jpg';
    slide.alt='山河入画 · 第 '+(page+1)+' 页';
    $('#viewer .bar b').textContent='山河入画';
    $('.player span').textContent=pad(page)+' / 11';
  }
  function initMedia(){
    films.forEach(([id,title,duration],i)=>{
      const button=document.createElement('button');
      button.innerHTML='<figure><img alt="" loading="lazy"></figure><strong>'+title+'<small>'+duration+'</small></strong>';
      button.querySelector('figure').dataset.cover='FILM / '+pad(i);
      const img=button.querySelector('img');
      img.dataset.src=base+'videos/'+id+'.jpg';
      button.onclick=()=>openViewer(i);
      button.onfocus=()=>{
        if(!button.matches(':focus-visible'))return;
        const rect=button.getBoundingClientRect();
        if(rect.left>=0&&rect.right<=width)return;
        const total=$('.reel').scrollWidth-width*.894;
        const ratio=clamp((button.offsetLeft+rect.width*.5-width*.447)/Math.max(1,total));
        // Invert the smoothstep that drives the horizontal strip.
        q=extra+10.2+1.38*(.5-Math.sin(Math.asin(1-2*ratio)/3));
        scrollTo({top:q*scrollLimit/endPoint,behavior:'instant'});request();
      };
      $('.reel').appendChild(button);
    });
    for(const n of [0,3,4,7]){
      const button=document.createElement('button');
      button.setAttribute('aria-label','放映《山河入画》第 '+(n+1)+' 页');
      button.dataset.cover='山河入画 / '+pad(n);
      const img=new Image();img.alt='山河入画';img.loading='lazy';
      img.dataset.src=deck+'slide-'+pad(n)+'.jpg';
      button.appendChild(img);
      button.onclick=()=>showSlide(n);
      $('.pages').appendChild(button);
    }
    $('#slides').onclick=()=>showSlide(0);
    $('.player button').onclick=()=>showSlide(page-1);
    $('.player button:last-child').onclick=()=>showSlide(page+1);
    slide.onerror=video.onerror=mediaError;
    video.onwaiting=()=>{if(viewer.open&&!video.hidden)loading('正在缓冲影片')};
    video.onplaying=video.oncanplay=slide.onload=()=>loading();
    viewer.onclose=()=>{
      loading();
      if(video.hasAttribute('src')){video.pause();video.removeAttribute('src');video.load()}
      if(sound)OrbitaAudio.setEnabled(true);
      request();
    };
    directory.onclose=request;
    for(const dialog of [viewer,directory]){
      dialog.querySelector('.close').onclick=()=>dialog.close();
      dialog.onclick=e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close()};
    }
  }
  let mediaLoaded=false;
  function loadMedia(){
    if(mediaLoaded)return;
    mediaLoaded=true;
    all('img[data-src]').forEach(img=>{
      img.onload=()=>img.classList.add('loaded');
      img.onerror=()=>{img.parentElement.dataset.cover='封面暂不可用'};
      img.loading='eager';
      img.src=img.dataset.src;
    });
  }
  const layers={};
  function layer(id,visible,active){
    const el=layers[id]??=document.getElementById(id);
    const state=active?'active':visible?'visible':'hidden';
    if(el.dataset.state!==state){
      el.dataset.state=state;el.style.opacity=visible?'1':'0';
      el.style.visibility=visible?'visible':'hidden';
      el.inert=!active;
      el.classList.toggle('active',active);
    }
    return visible;
  }
  // Expand each circular aperture until its edge clears the farthest corner.
  function iris(id,u,x,y){
    const edge=Math.hypot(width*Math.max(x,1-x),height*Math.max(y,1-y));
    const el=layers[id],origin=(100*x)+'% '+(100*y)+'%';
    const radius=u*(edge+2),feather=Math.min(1-u,u,.1)*Math.min(width,height)*.23;
    el.style.clipPath=u>=1?'none':'circle('+(radius+feather)+'px at '+origin+')';
    el.style.maskImage=u>=1?'none':'radial-gradient(circle at '+origin+',black '+(radius-feather)+'px,transparent '+(radius+feather)+'px)';
  }
  function updateChrome(part){
    if(priorPart!==part){
      if(priorPart<0||!part||!priorPart)kinetics.brand(part?'SHUYUN LAB':'ORBITA');
      priorPart=part;
    }
  }
  function showAuthor(s,dt){
    const enter=s(3.619,4.41),leave=s(4.79,5.9);
    const logo=renderFeature('metal',window.createSculpture,'#sculpture');
    const glyphs=all('#reveal h2 span');
    glyphs.forEach((el,i)=>{
      const show=s(3.886+.052*i,4.306+.055*i),exit=s(5.26+.032*i,5.66+.032*i);
      const shift=[0,.52,.04][i]+(1-show)*(2-i)*.66-exit*(i+1)*.31;
      el.style.opacity=show*(1-exit);
      el.style.transform='perspective(980px) translateX('+shift+'em) rotateY('+(-77*(1-show)+exit*51)+'deg)';
    });
    const r=(tall?Math.min(.244*width,.146*height):Math.min(width*.177,height*.237))*(.38+enter*.62+leave*1.3);
    const travel=step(.22,.94,enter);
    const x=width*mix(.5,tall?.65:.688,travel)+mx*17*travel;
    const y=height*mix(tall?.328:.478,tall?.606:.411,travel)+my*15*travel;
    logo?.draw(x,y,r,time,q-extra-4.45,pointer,pause?0:dt);
    if(logo)motionBlur.track('sculpture',x,y,r,-(q-extra-4.45)*1.32);
  }
  function sceneMedia(s){
    const motion=s(10.2,11.58);
    const strip=$('.reel');
    const travel=Math.max(0,strip.scrollWidth-width*.894);
    strip.style.transform='translate3d('+(-motion*travel)+'px,0,0)';
    const title=$('#videos h2>span');
    title.style.setProperty('--travel',motion*width*(tall?.091:.13)+'px');
    title.style.setProperty('--strength',step(.035,.26,motion));
    const progress=s(12.52,13.96)*3;
    all('.pages button').forEach((b,i)=>{
      const f=progress-i, gone=f>=.64;
      b.style.zIndex=6-i;
      b.style.opacity=1-step(.36,.83,f);
      b.tabIndex=gone||f<-.55?-1:0;
      b.style.pointerEvents=gone?'none':'auto';
      const move=Math.max(0,f);
      const rest=clamp(-f,0,3);
      b.style.transform='translate3d('+(-3*rest+move*35)+'%,'+(-move*118+3.4*rest)+'%,'+(-rest*42)+'px) rotate('+(rest*3.3+move*11)+'deg)';
    });
  }
  function paint(stamp){
    queued=0;
    const dt=last?clamp((stamp-last)*.001,.001,.075):.016;
    last=stamp;
    const target=clamp(scrollY/scrollLimit)*endPoint;
    // Closed-form critical damping. The same path is traced in either direction.
    if(pause||Math.abs(target-q)>4){
      q=target;velocity=inertia=0;
    }else{
      const rate=23,delta=q-target,acc=velocity+rate*delta,decay=Math.exp(-rate*dt);
      q=clamp(target+(delta+acc*dt)*decay,0,endPoint);
      velocity=(velocity-rate*acc*dt)*decay;
      if(Math.abs(q-target)<.0001&&Math.abs(velocity)<.003){q=target;velocity=0}
      inertia=mix(inertia,clamp(velocity*.36,-1,1),1-Math.exp(-dt*7));
    }
    const ease=pause?1:1-Math.exp(-dt*7);
    mx=mix(mx,px,ease);my=mix(my,py,ease);
    pointer.vx*=.83;pointer.vy*=.83;
    if(!pause&&!modalOpen())time+=dt;
    const local=q-extra;
    const pos=pause&&prefersStill.matches?chapters[closestChapter(q)][0]:q;
    const frame=voyage.sample(pos,time,mx,my,velocity,inertia,pause);
    const s=(a,b)=>step(a,b,local);
    const part=local<3.88?0:local<5.51?1:local<9.76?2:local<12?3:local<14.32?4:5;
    const light=s(3.58,4.12), spiral=s(5.2,5.91);
    const guide=light<1?voyage.traveler(frame,time,mx,my,dt,pointer,pause):null;
    if(opening){
      const loaded=ready.has(2)||(!renderer&&!pendingMaps);
      if(pause||target>0||!guide||!opening.draw(stamp,guide,loaded,frame.bodies.find(p=>p.i===2)))enterSite();
      if(opening&&!opening.drawScene){request();return}
    }
    if(!sky){
      sky=createDepthSky($('#sky'))||createStarfield($('#sky'));
      sky.resize(width,height,dpr);
    }
    if(pendingMaps)startPlanets();
    const filmIn=s(9.47,10.04), filmOut=s(11.69,12.29), end=s(14.01,14.65);
    const crossing=[light,spiral,filmIn,filmOut,end].some(n=>n>0&&n<1);
    document.documentElement.classList.toggle('light',part%2===1);
    stage.classList.toggle('crossing',crossing);
    if(light<1||filmOut>0&&end<1)sky.update(time,mx,my,!pause,q,frame.speed,frame);
    if(layer('tour',light<1,part===0)){
      dust.draw(pos,time,dt,pointer,!pause,frame);
      solar(frame,dt,guide);
    }else if(sound)OrbitaAudio.flight?.(0,0,0);
    $('#dust').hidden=light===1;
    if(layer('reveal',light>0&&spiral<1,part===1)){
      iris('reveal',light,.5,tall?.328:.478);
      const intro=$('#reveal .author-intro'), alpha=s(4.02,4.25)*(1-s(4.9,5.18));
      intro.style.opacity=alpha;intro.inert=alpha<.2;
      showAuthor(s,dt);
    }
    if(layer('gallery',spiral>0&&filmIn<1,part===2)){
      iris('gallery',spiral,tall?.65:.688,tall?.606:.411);
      galaxy(dt);
    }
    else if(focused>=0)closePanel();
    // Opening the profile directly doesn't need the video and slide covers.
    if(local>5.5&&end<1)loadMedia();
    if(local>13)profile.warm();
    if(layer('videos',filmIn>0&&filmOut<1,part===3)){
      layers.videos.style.transform='translateY('+((1-filmIn-filmOut)*100)+'%)';
      $('#videos h2').style.opacity=1-s(11.64,11.87);
    }
    if(layer('decks',filmOut>0&&end<1,part===4)){
      layers.decks.style.transform='translate('+(-end*28)+'%,'+((1-filmOut)*100)+'%)';
    }
    if(filmIn>0&&end<1)sceneMedia(s);
    if(layer('about',end>0,part===5)){
      layers.about.style.transform='translateX('+((1-end)*100)+'%)';
    }
    updateChrome(part);
    const running=!pause&&!modalOpen();
    kinetics.draw(part,pointer,q,zoom,running,focused>=0);
    motionBlur.draw(local,dt,velocity,zoom,running);
    comet.draw(pointer,dt,part%2===1,running,pointer.action,part===2);
    if(!modalOpen()&&(!pause||Math.abs(q-target)>.001))request();
  }
  function setMotion(enabled){
    pause=!enabled;
    document.documentElement.classList.toggle('paused',pause);
    const b=$('#motion');
    b.title=pause?'开启动效':'暂停动效';b.setAttribute('aria-label',b.title);
    $('#motion path').setAttribute('d',pause?'M6 4l13 8L6 20Z':'M8 5v14M16 5v14');
    if(pause){px=mx;py=my;pointer.live=false}
    request();
  }
  function routeFromURL(){
    const key=location.hash.slice(1);
    if(key.startsWith('works/')){
      route('projects',false,false);
      const i=nodes.findIndex(n=>n.slug===key.slice(6));
      if(i>=0)select(i,false);
      return;
    }
    route(key==='works'?'projects':key||'home',false,false);
  }
  function bindings(){
    const primary=['home','studio','projects','videos','decks','about'];
    for(const [key,[,label]] of Object.entries(chapters)){
      const b=document.createElement('button');
      b.textContent=key==='home'?'从地球出发':label;
      b.dataset.go=key;
      const target=primary.includes(key)?$('#chapters'):$('#targets div');
      target.appendChild(b);
    }
    all('button[data-go]').forEach(b=>b.onclick=()=>route(b.dataset.go));
    $('#menu').onclick=()=>{
      const here=closestChapter(q);
      for(const b of all('#directory [data-go]')){
        if(b.dataset.go===here)b.setAttribute('aria-current','location');
        else b.removeAttribute('aria-current');
      }
      navigatePanel('chapters');
    };
    $('#show-list').onclick=()=>navigatePanel('index');
    $('#credits').onclick=()=>navigatePanel('info');
    $('#search').oninput=listResults;
    $('#motion').onclick=()=>setMotion(pause);
    prefersStill.onchange=()=>setMotion(!prefersStill.matches);
    $('#sound').onclick=async()=>{
      const on=!sound;
      sound=await OrbitaAudio.setEnabled(on);
      $('#sound').setAttribute('aria-pressed',String(sound));
      if(on&&!sound)note('环境音暂不可用');
    };
    window.addEventListener('pointermove',e=>{
      if(!e.isPrimary||pause||modalOpen())return;
      px=clamp(e.clientX/width*2-1,-1,1);py=clamp(e.clientY/height*2-1,-1,1);
      pointer.vx=clamp(e.clientX-pointer.x,-80,80);pointer.vy=clamp(e.clientY-pointer.y,-80,80);
      pointer.x=e.clientX;pointer.y=e.clientY;pointer.live=e.pointerType!=='touch';
      pointer.action=Boolean(e.target.closest?.('button,a,input,.k-row,.k-type'));
      request();
    });
    function rest(){px=py=0;pointer.live=false;hot=-1;request()}
    document.documentElement.onpointerleave=rest;
    addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')rest()});
    addEventListener('scroll',()=>{
      if(focused>=0&&Math.abs(q-scrollY*endPoint/scrollLimit)>.1)closePanel();
      request();
    },{passive:true});
    addEventListener('resize',resize);
    addEventListener('hashchange',routeFromURL);
    document.addEventListener('visibilitychange',()=>{last=0;request()});
    document.addEventListener('keydown',e=>{
      if(opening){
        opening.skip();
        if(['Escape','Enter',' '].includes(e.key)){e.preventDefault();return}
      }
      if(directory.open||profileOpen()||e.altKey||e.ctrlKey||e.metaKey)return;
      const dir=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
      if(viewer.open){if(!slide.hidden&&dir){e.preventDefault();showSlide(page+dir)}return}
      if(e.key==='Escape'){closePanel();return}
      if(!dir)return;
      e.preventDefault();
      if(focused>=0){select((focused+dir+nodes.length)%nodes.length);return}
      const list=Object.keys(chapters);
      const dest=(dir===1?list:list.reverse()).find(k=>(chapters[k][0]-q)*dir>.06);
      if(dest)route(dest,false);
    });
  }
  if(document.documentElement.classList.contains('entering')){
    opening=createOpening($('#intro'),stage);
  }
  initTour();initWorks();initMedia();bindings();
  kinetics=createKineticType();motionBlur=createMotionBlur();
  const profile=createProfile(kinetics,request);
  resize();
  document.fonts.ready.then(()=>{labelBounds=null;prior=-1;request()});
  setMotion(!prefersStill.matches);
  // Older homepage bookmarks included #projects. Only reset it on document load.
  if(location.hash==='#projects'){
    history.replaceState(history.state,'',location.pathname+location.search);
  }
  routeFromURL();
  init3D();
})();
