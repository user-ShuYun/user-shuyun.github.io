(() => {
  'use strict';
  // Render each landscape once on entry. Only the fine points of light move.
  const palette = [
    ['#060c1c','#202d4c','#de936b'],
    ['#100f25','#38365f','#ecb593'],
    ['#030d22','#103561','#5cbfc3'],
    ['#090b21','#2c3157','#a77d9f'],
    ['#100d1b','#30273d','#e18753']
  ];
  window.createPoemSky=(canvas,paused)=>{
    const c=canvas.getContext('2d');
    const veil=document.createElement('canvas'),light=veil.getContext('2d');
    veil.className='starlight';
    veil.setAttribute('aria-hidden','true');
    canvas.after(veil);
    let scene=0,w,h,unit,stars=[],shore,request=0,last=0,seed;
    const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const tau=Math.PI*2;
    function dot(ctx,x,y,r,color){
      ctx.fillStyle=color;
      ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
    }
    function glow(ctx,x,y,r,color){
      const g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
      ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
    }
    function ridge(y,amplitude,color,lights=false){
      const phases=Array.from({length:7},()=>rnd()*tau);
      c.fillStyle=color;
      c.beginPath();c.moveTo(0,h);
      const edge=[];
      for(let x=0;x<w+2;x+=2){
        let height=0;
        for(let i=0;i<phases.length;i++){
          height+=Math.cos(x/w*10*2.04**i+phases[i])*.57**i;
        }
        const top=h*y+amplitude*(height+.17*rnd());
        c.lineTo(x,top);
        edge.push(top);
      }
      c.lineTo(w,h);c.closePath();c.fill();
      if(lights)for(let i=0;i<42;i++){
        const x=rnd()*w;
        const base=edge[Math.floor(x/2)]+rnd()*unit*.026;
        for(let j=0;j<4;j++){
          const u=x+rnd()*16,v=base+rnd()*6;
          glow(c,u,v,6,'#ff872138');
          dot(c,u,v,.36+rnd()*.8,'#ffd087bd');
        }
      }
    }
    function lake(){
      const mx=.78*w;
      const m=unit*.028;
      glow(c,mx,.726*h,6*m,'#ffdcbc42');
      dot(c,mx,.726*h,m,'#ffeed7');
      ridge(.802,.026*unit,'#1e2b42');
      ridge(.84,.017*unit,'#101d31');
      shore=h*.846;
      const water=c.createLinearGradient(0,shore,0,h);
      water.addColorStop(0,'#3f465d');water.addColorStop(1,'#080e1f');
      c.fillStyle=water;c.fillRect(0,shore,w,h-shore);
      for(let i=0;i<1400;i++) {
        const x=rnd()*w,t=rnd(),y=shore+(h-shore)*t;
        c.fillStyle=Math.abs(x-mx)<m*(.5+t)*rnd()*1.8?'#ffeca876':'#91b7dc23';
        c.fillRect(x,y,1+rnd()*12,.36+rnd()*.6);
      }
      // One lamp in a distant, otherwise dark pavilion.
      c.save();c.translate(w*.19,shore+1);c.scale(unit/720,unit/720);
      c.fillStyle='#0a1323';
      c.beginPath();c.moveTo(-180,0);c.lineTo(-180,-24);c.lineTo(-70,-8);
      c.lineTo(-40,-12);c.lineTo(42,-8);c.lineTo(82,-3);c.lineTo(100,0);c.fill();
      for(let i=0;i<2;i++){
        c.fillStyle='#0a1323';c.fillRect(-16,-27,32,20);
        c.beginPath();c.moveTo(-28,-31);c.quadraticCurveTo(-18,-25,0,-43);
        c.quadraticCurveTo(18,-25,28,-31);c.lineTo(18,-24);c.lineTo(-18,-24);c.fill();
        if(!i){
          glow(c,-5,-18,24,'#ff832d65');
          c.fillStyle='#ffcf82';c.fillRect(-9,-21,3,7);c.fillRect(-5,-21,3,7);
        }
        c.translate(0,-20);c.scale(.73,.73);
      }
      c.restore();
    }
    function whaleStars(){
      // Joined points suggest a whale drifting into the open sky.
      const points=[[0,27],[14,12],[34,6],[62,9],[90,22],[106,15],[119,0],[124,12],[111,24],[120,34],[108,32],[100,25],[80,30],[59,39],[37,45],[21,42],[4,36],[0,27],[22,32],[34,6],[55,23],[62,9],[55,23],[59,39],[73,52],[53,44],[22,32]];
      c.save();c.translate(.14*w,.066*h);c.rotate(-.13);
      const scale=unit/332;c.scale(scale,scale);
      c.strokeStyle='#adf6ff71';c.lineWidth=.84/scale;c.beginPath();
      for(const [x,y] of points)c.lineTo(x,y);
      c.stroke();
      for(const [x,y] of points){
        glow(c,x,y,6/scale,'#75dafe80');dot(c,x,y,1.4/scale,'#d7f3ff');
      }
      dot(c,14,27,1.6/scale,'#f9cb7b');
      c.restore();
    }
    function lookout(){
      // A small sleeping cat and a blade at rest on the nearest ridge.
      c.save();c.translate(.22*w,.79*h);c.scale(unit/700,unit/700);
      const rock='#090f20';
      c.fillStyle=rock;
      const left=-w*700/unit,base=h*700/unit;
      c.beginPath();c.moveTo(left,64);c.lineTo(-86,23);c.lineTo(-72,24);
      c.lineTo(-45,10);c.lineTo(6,8);c.lineTo(35,6);c.lineTo(55,12);
      c.lineTo(41,20);c.lineTo(32,21);c.lineTo(38,27);c.lineTo(80,91);
      c.lineTo(140,155);c.lineTo(190,base);c.lineTo(left,base);c.fill();
      c.save();c.translate(-38,10);c.rotate(.19);
      c.fillRect(-2,-66,4,68);c.fillRect(-4,-69,8,5);
      c.beginPath();c.moveTo(-13,-48);c.lineTo(0,-52);c.lineTo(13,-48);
      c.lineTo(9,-45);c.lineTo(1,-47);c.lineTo(-10,-45);c.fill();
      c.fillStyle='#e5b598';c.fillRect(-2,-45,.8,41);
      c.restore();
      c.beginPath();c.ellipse(0,2,19,10,.07,0,tau);c.fill();
      dot(c,17,2,8,rock);
      c.beginPath();c.moveTo(10,0);c.lineTo(9,-10);c.lineTo(16,-4);
      c.lineTo(22,-10);c.lineTo(24,1);c.fill();
      c.beginPath();c.moveTo(-15,2);c.bezierCurveTo(-28,5,-26,-5,-31,-2);
      c.strokeStyle=rock;c.lineWidth=5;c.lineCap='round';c.stroke();
      c.restore();
    }
    function paint(){
      w=canvas.clientWidth;h=canvas.clientHeight;
      if(!w||!h)return;
      unit=Math.min(w,h);
      const dpr=Math.min(window.devicePixelRatio||1,2,2048/Math.max(w,h));
      for(const el of [canvas,veil]){
        el.width=Math.round(w*dpr);el.height=Math.round(h*dpr);
        el.getContext('2d').setTransform(dpr,0,0,dpr,0,0);
      }
      stars=[];seed=6281+scene;
      const [top,mid,horizon]=palette[scene];
      const sky=c.createLinearGradient(0,0,0,h);
      sky.addColorStop(0,top);sky.addColorStop(.58,mid);sky.addColorStop(.88,horizon);sky.addColorStop(1,top);
      c.fillStyle=sky;c.fillRect(0,0,w,h);
      glow(c,.25*w,.24*h,.74*unit,'#5d82dc21');
      for(let i=0;i<Math.floor(w*h*.0038);i++){
        const x=rnd()*w,y=rnd()*h*.79,size=.28+.95*rnd()**6;
        const alpha=(.17+.83*rnd())*(1-y/h*.66);
        if(size>1.13){
          glow(c,x,y,7,'#abc7ff43');
          stars.push({x,y,size,k:rnd()*3});
        }
        c.globalAlpha=alpha;
        dot(c,x,y,size,i%5?'#c5dbff':'#ffe4bc');
      }
      c.globalAlpha=1;
      // Keep a quiet pool of dark sky behind the type.
      c.save();c.translate(.5*w,.45*h);c.scale(w/unit,h/unit);
      glow(c,0,0,unit*.53,'#040919e6');c.restore();
      if(!scene)lake();
      else{
        if(scene===2)whaleStars();
        if(scene===1||scene===4){
          const x=.18*w,y=.17*h;
          glow(c,x,y,.19*unit,'#ffdfa554');dot(c,x,y,unit*.032,'#ffe8c5');
        }
        ridge(.806,.035*unit,mid+'c5');
        ridge(.848,.031*unit,'#1a243cd5');
        ridge(.9,.025*unit,'#0a1325',scene===4);
        ridge(.975,.033*unit,'#060b17');
        if(scene===1)lookout();
      }
      illuminate(0);
    }
    function illuminate(t){
      light.clearRect(0,0,w,h);
      for(const star of stars){
        light.globalAlpha=.18+.17*Math.sin(t*(.4+star.k*.44)+star.x);
        dot(light,star.x,star.y,star.size,'#e9fdff');
      }
      light.globalAlpha=1;
      if(scene===0){
        for(let i=0;i<22;i++){
          const y=shore+unit*.003*i;
          const x=w*.19+Math.sin(t*1.6+i*8)*(i+2)*.28;
          light.fillStyle='rgba(255,190,98,'+(.5-i*.021)+')';
          light.fillRect(x-i*.29,y,1.8+i*.29,.8);
        }
      }else if(scene===3){
        for(let i=0;i<10;i++){
          const age=((t*(.18+(i%3)*.025)+i*.213+.1)%1)*3;
          if(age>1)continue;
          const x=(.14+(i*.311)%1.25)*w-age*unit*.34;
          const y=(i*.177% .41)*h+age*unit*.32;
          const dx=unit*.16,dy=unit*.15;
          const tail=light.createLinearGradient(x,y,x+dx,y-dy);
          tail.addColorStop(0,'#fff8de');tail.addColorStop(1,'#bbd2ff00');
          light.globalAlpha=Math.sin(Math.PI*age)*.86;
          light.beginPath();light.strokeStyle=tail;
          light.moveTo(x,y);light.lineTo(x+dx,y-dy);light.stroke();
          glow(light,x,y,7,'#c9d9ff98');dot(light,x,y,1.1,'#ffffff');
        }
        light.globalAlpha=1;
      }
    }
    function tick(t){
      if(!active||paused())return;
      if(scene===3||t-last>40){illuminate(t*.001);last=t}
      request=requestAnimationFrame(tick);
    }
    let active=false,transition;
    const resize=new ResizeObserver(()=>{if(active)paint()});
    return {
      set(index){
        transition?.cancel();
        if(active&&!paused()&&index!==scene){
          // Cross-fade only the distant scene, keeping the verse and controls sharp.
          const previous=document.createElement('canvas');
          previous.className='starlight';previous.setAttribute('aria-hidden','true');
          previous.width=canvas.width;previous.height=canvas.height;
          previous.getContext('2d').drawImage(canvas,0,0);
          canvas.after(previous);
          transition=previous.animate([{opacity:1},{opacity:0}],{duration:550,easing:'ease-out'});
          transition.onfinish=transition.oncancel=()=>previous.remove();
        }
        scene=index;active=true;
        resize.observe(canvas);
        cancelAnimationFrame(request);
        paint();
        if(!paused())request=requestAnimationFrame(tick);
      },
      stop(){
        transition?.cancel();
        cancelAnimationFrame(request);resize.disconnect();active=false;
        canvas.width=veil.width=1;
      }
    };
  };
})();
