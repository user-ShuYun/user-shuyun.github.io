(() => {
  'use strict';
  const {min,max,sqrt,hypot,sin,cos,exp}=Math;
  const tau=2*Math.PI;
  const clamp=x=>min(1,max(0,x));
  function smooth(lo,hi,x){
    const f=clamp((x-lo)/(hi-lo));
    return f*f*(3-2*f);
  }

  // Small optical kernels. Stretch one along the actual displacement of a
  // moving grain to integrate its light over a fraction of the shutter time.
  function kernel(color,soft){
    const tile=document.createElement('canvas');
    tile.width=tile.height=64;
    const ctx=tile.getContext('2d');
    const g=ctx.createRadialGradient(32,32,0,32,32,32);
    for(const [d,a] of soft?[[0,'ff'],[.19,'a0'],[.49,'35'],[1,'00']]:
                           [[0,'ff'],[.36,'ed'],[.68,'72'],[1,'00']]){
      g.addColorStop(d,color+a);
    }
    ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
    return tile;
  }
  // Cache the whole spectrum once. The colour follows distance along the
  // path and the age of each grain, so it never rerolls between frames.
  function spectrum(stops){
    const tiles=Array.from({length:33},(_,i)=>{
      const t=i/32*(stops.length-1),j=Math.min(stops.length-2,Math.floor(t));
      const color='#'+[16,8,0].map(shift=>{
        const a=stops[j]>>shift&255,b=stops[j+1]>>shift&255;
        return Math.round(a+(b-a)*(t-j)).toString(16).padStart(2,'0');
      }).join('');
      return {flare:kernel(color,true),dot:kernel(color,false)};
    });
    return t=>tiles[Math.round(clamp(t)*32)];
  }
  window.createComet=canvas=>{
    const ctx=canvas.getContext('2d');
    const ice=spectrum([0xffffff,0x8ff5ff,0x42c3ff,0x598aff,0x9c81ff,0xe7acff]);
    const opal=spectrum([0xfff7e0,0x94ffed,0x54daff,0x849aff,0xcb8aff,0xff9ec7]);
    const daylight=spectrum([0x143786,0x008db5,0x1772d8,0x5447cc,0x952daa,0xd63869]);
    let seed=1725;
    function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
    const motes=Array.from({length:186},(_,i)=>({
      phase:rand(),period:.72+rand()*.73,angle:i%3*tau/3+.46*(rand()+rand()-1),
      depth:rand()-.5,extent:.52+.67*rand(),width:.64+rand()**3*1.48,
      color:rand(),power:.5+.5*rand(),drift:rand(),
      x:0,y:0,vx:0,vy:0,age:0
    }));
    const history=[],count=26;
    const path=Array.from({length:count},()=>({x:0,y:0,taper:0}));
    let w,h,sx,sy,scale,now=0,speed=0,hover=0,rest=0,bounds=null;
    function resize(width,height,dpr=1){
      w=width;h=height;
      const ratio=min(dpr,2,sqrt(2700000/(w*h)));
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      sx=canvas.width/w;sy=canvas.height/h;
      scale=max(.68,min(1.34,min(w,h)/810));
      history.length=0;bounds=null;
    }
    function clear(){
      if(!bounds)return;
      ctx.setTransform(sx,0,0,sy,0,0);
      ctx.clearRect(bounds.x,bounds.y,bounds.w,bounds.h);
      bounds=null;
    }
    // Resample by time, not event count, so a slow trackpad, a 240 Hz mouse
    // and a 24 fps capture produce the same length and taper.
    function samplePath(x,y){
      history.unshift({x,y,t:now});
      while(history.length>2&&history[history.length-2].t<now-.41)history.pop();
      let k=1,len=0,left=x,right=x,top=y,bottom=y;
      const limit=326*scale;
      for(let i=0;i<count;i++){
        const t=now-i*.014;
        while(k<history.length-1&&history[k].t>t)k++;
        const a=history[k-1],b=history[k]||a,p=path[i];
        const f=a===b?0:clamp((a.t-t)/(a.t-b.t));
        p.x=a.x+(b.x-a.x)*f;p.y=a.y+(b.y-a.y)*f;
        if(i){
          const prev=path[i-1],d=hypot(p.x-prev.x,p.y-prev.y);
          const u=d?min(1,(limit-len)/d):1;
          p.x=prev.x+u*(p.x-prev.x);p.y=prev.y+u*(p.y-prev.y);
          len=min(limit,len+d);
        }
        p.taper=1-smooth(.6,1,len/limit);
        left=min(left,p.x);right=max(right,p.x);top=min(top,p.y);bottom=max(bottom,p.y);
      }
      const pad=Math.ceil(150*scale+38);
      bounds={x:left-pad,y:top-pad,w:right-left+2*pad,h:bottom-top+2*pad};
      for(let i=1;i<count-1;i++){
        const p=path[i],a=path[i-1],b=path[i+1];
        p.x=.25*(a.x+2*p.x+b.x);p.y=.25*(a.y+2*p.y+b.y);
      }
      return len;
    }
    function smear(tile,x,y,dx,dy,r,alpha){
      if(alpha<.012)return;
      const d=hypot(dx,dy),u=d>.02?dx/d:1,v=d>.02?dy/d:0;
      const length=r+.62*d;
      ctx.setTransform(sx*u*length,sy*v*length,-sx*v*r,sy*u*r,sx*x,sy*y);
      ctx.globalAlpha=alpha;
      ctx.drawImage(tile,-1,-1,2,2);
    }
    function draw(pointer,dt,light,active,interactive,gallery=false){
      clear();
      if(!active||!pointer.live||!w||!h){
        history.length=0;speed=hover=rest=0;return;
      }
      const {x,y}=pointer;
      dt=max(.001,min(.075,dt));now+=dt;
      const last=history[0],dist=last?hypot(x-last.x,y-last.y):0;
      if(dist>.52*max(w,h)){history.length=0;speed=0}
      const first=!history.length;
      if(rest>2.1&&dist>.12)last.t=now-dt;
      if(first||dist>.12)rest=0;
      else rest+=dt;
      if(rest>2.1)return;
      speed+=(min(3000,dist/dt)-speed)*(1-exp(-dt*18));
      hover+=((interactive?1:0)-hover)*(1-exp(-dt*16));
      const length=samplePath(x,y);
      const palette=light?daylight:gallery?opal:ice,moving=smooth(30,1240,speed);
      const fade=(1-smooth(.89,2.05,rest))*(1-.62*hover);
      const intensity=fade*smooth(12,168,length);
      const stop=smooth(.018,.47,rest),release=smooth(.48,1.56,rest);
      const squash=.68-.24*stop,bank=-.53+.16*sin(now*.8);
      const c=cos(bank),s=sin(bank);
      // Broad penumbra, filament and hot core share one curved path.
      for(let i=count-1;i>0&&intensity>.01;i--){
        const a=path[i-1],b=path[i],dx=a.x-b.x,dy=a.y-b.y,d=hypot(dx,dy);
        if(d<.28)continue;
        const f=1-i/count,k=intensity*f*(.36+.64*f)*a.taper;
        const tint=palette(Math.sqrt(i/count)*(.87+.22*moving)-.14);
        const u=(a.x+b.x)*.5,v=(a.y+b.y)*.5;
        const r=scale*(6+10*f+5*moving);
        smear(tint.flare,u,v,dx*1.42,dy*1.42,r,k*(light?.19:.31)*min(1,d/r*2));
        smear(tint.flare,u,v,dx*1.45,dy*1.45,scale*(1.5+3*f),k*.49*min(1,d*.33));
        smear(tint.dot,u,v,dx*1.3,dy*1.3,scale*(.62+1.07*f),k*.88);
      }
      // Multiple loose arms wind inward. The brightest point is reached at
      // capture, then a quiet outward drift restores the clear reading area.
      const response=1-exp(-dt*150);
      for(const p of motes){
        const age=(p.phase+now/p.period)%1;
        const radius=(1-age)**1.66;
        const distance=scale*(4.2+(69+29*p.drift)*radius*p.extent*(1-.56*stop)+release*37*p.extent);
        const theta=p.angle+now*.71+4.7*age*age+1.22*stop+.52*p.depth;
        const u=distance*cos(theta),v=distance*(squash*sin(theta)+p.depth*.28);
        const lag=(count-1)*(.055+radius*.72)*p.drift;
        const idx=Math.floor(lag),a=path[idx],b=path[idx+1],fraction=lag-idx;
        const spread=1-.54*moving;
        const px=a.x+(b.x-a.x)*fraction+spread*(u*c-v*s);
        const py=a.y+(b.y-a.y)*fraction+spread*(v*c+u*s);
        // Filter velocity over several input events on high-refresh screens.
        // A fixed shutter prevents fast swipes from turning into dotted lines.
        if(first||age<p.age)p.vx=p.vy=0;
        else{
          p.vx+=((p.x-px)/dt-p.vx)*response;
          p.vy+=((p.y-py)/dt-p.vy)*response;
        }
        p.x=px;p.y=py;p.age=age;
        const velocity=hypot(p.vx,p.vy);
        const shutter=min(.0105,32*scale/max(.01,velocity));
        const dx=p.vx*shutter,dy=p.vy*shutter;
        const strength=smooth(0,.22,age)*(1-smooth(.78,1,age));
        const alpha=fade*strength*p.power*(.4+.55*age)*a.taper;
        const r=scale*max(p.width*(.77+.28*age),1.13*smooth(150,750,velocity));
        const cx=px+.5*dx,cy=py+.5*dy;
        const tint=palette(.72*(1-age)+.55*(p.color-.35)+.14*moving*p.drift);
        if(p.width>1.52&&p.color<.75)smear(tint.flare,cx,cy,dx,dy,r*3.6,alpha*.41);
        smear(tint.dot,cx,cy,dx,dy,r,alpha);
      }
      smear(palette(.22+.23*stop).flare,x,y,0,0,scale*(14+8*stop),fade*(light?.27:.46));
      ctx.setTransform(sx,0,0,sy,0,0);ctx.globalAlpha=1;
    }
    return {resize,draw};
  };
})();
