(() => {
  'use strict';

  const mix=(a,b,u)=>a+(b-a)*u;
  const step=(a,b,x)=>{
    const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
    return t*t*(3-2*t);
  };
  const tau=2*Math.PI;

  // The O is drawn separately. Its counter is both a socket for the
  // traveler and the aperture through which the camera enters the sky.
  const glyphs=[
    'M113 2H154C178 2 191 14 191 34C191 49 183 60 170 64L195 102H173L150 67H132V102H113ZM132 19V51H153C165 51 172 45 172 35C172 24 165 19 153 19Z',
    'M202 2H244C264 2 277 12 277 28C277 39 271 46 262 50C274 53 282 61 282 74C282 92 268 102 247 102H202ZM221 18V43H243C252 43 258 39 258 30C258 22 252 18 243 18ZM221 59V86H246C257 86 263 81 263 72C263 64 257 59 246 59Z',
    'M293 2H312V102H293Z',
    'M322 2H404V19H373V102H354V19H322Z',
    'M385 102L423 2H445L483 102H462L454 80H413L405 102ZM419 64H448L433.5 23Z'
  ];

  window.createOpening=(el,stage)=>{
    const canvas=el.querySelector('canvas');
    const ctx=canvas.getContext('2d'),orb=createTraveler(canvas);
    const letters=glyphs.map(d=>new Path2D(d));
    let w,h,r,scale,room,first,launch;
    let drawScene=false,primed=false,previewReady=false,skipped=false;
    stage.inert=true;
    // Retire the overlay in the same paint that draws its replacement.
    function skip(){skipped=true}
    el.addEventListener('click',skip);
    el.addEventListener('wheel',skip,{passive:true});
    function resize(width,height,ratio) {
      w=width;h=height;
      orb.resize(w,h,ratio);
      scale=Math.min(w*(h>=w?.838:.652),h*1.17)/483;
      r=Math.max(.12*Math.min(w,h),Math.min(w*.078,h*.14));
      room=ctx.createLinearGradient(0,0,0,h);
      room.addColorStop(0,'#ffffff');
      room.addColorStop(.40,'#fcfcfb');
      room.addColorStop(.562,'#f5f5f4');
      room.addColorStop(.76,'#fbfbfa');
      room.addColorStop(1,'#ffffff');
    }
    function pool(x,y,rx,ry,color,opacity) {
      if(opacity<=.001)return;
      ctx.save();
      ctx.translate(x,y);ctx.scale(rx,ry);
      const shade=ctx.createRadialGradient(0,0,0,0,0,1);
      shade.addColorStop(0,color);
      shade.addColorStop(1,'transparent');
      ctx.fillStyle=shade;
      ctx.globalAlpha=opacity;
      ctx.fillRect(-1,-1,2,2);
      ctx.restore();
    }
    function logo(at,zoom,x,y,open) {
      const reveal=step(.69,.996,at);
      if(reveal===0)return;
      ctx.save();
      ctx.translate(x,y);ctx.scale(scale*zoom,scale*zoom);
      ctx.fillStyle='#101113';
      ctx.beginPath();
      ctx.arc(0,0,52*reveal,0,tau);
      ctx.moveTo(33.6*reveal,0);ctx.arc(0,0,33.6*reveal,0,tau,true);
      ctx.fill('evenodd');
      ctx.translate(-52,-52);
      ctx.beginPath();ctx.rect(108,-1,385,106);ctx.clip();
      for(let i=0;i<letters.length;i++){
        const rise=step(.71+i*.054,1.13+i*.054,at);
        if(rise===0)continue;
        ctx.save();ctx.translate(0,108*(1-rise));
        ctx.fill(letters[i],'evenodd');ctx.restore();
      }
      ctx.restore();
      if(open>0){
        ctx.save();
        ctx.globalCompositeOperation='destination-out';
        ctx.globalAlpha=open;
        ctx.beginPath();ctx.arc(x,y,33.6*scale*zoom+.65,0,tau);
        ctx.fill();ctx.restore();
      }
    }
    function draw(stamp,guide,loaded,earth) {
      first??=stamp;
      // Follow the traveler's capped animation clock, so one long shader
      // compile cannot swallow the entire bounce. Bound the real wait too.
      const elapsed=(stamp-first)*.001, t=guide.time;
      if(skipped||elapsed>=6)return false;
      // Hold the lockup only while the Earth textures are pending. The
      // still-image fallback can take over on slow or offline connections.
      if(t>=1.97&&(loaded||elapsed>=3.35))launch??=t;
      const out=launch===undefined?0:t-launch;
      if(out>=1.17)return false;
      // Run the expensive first sky/planet draw under the stationary wordmark,
      // never during the fall. Render again as the aperture starts to open.
      drawScene=out>=.07||(t>=1.36&&(!primed||loaded&&!previewReady));
      if(drawScene){primed=true;previewReady=loaded}
      const fly=step(0,1.17,out),zoomIn=step(.22,1,out);
      const rise=Math.sin(Math.PI*fly);
      const cx=w*.5,cy=h*.5,home=cx-(483*.5-52)*scale;
      const travel=step(.16,1.02,t),seat=step(.68,1.12,t);
      const fall=Math.min(1,t/.43),rebound=Math.min(1,Math.max(0,(t-.43)/.45));
      const above=1.35*(1-fall*fall)+.58*4*rebound*(1-rebound);
      const compression=.067*step(.39,.455,t)*(1-step(.455,.54,t));
      const x=mix(mix(cx,home,travel),guide.x,fly);
      const y=mix(cy-r*(above-compression*1.5),guide.y,fly)-rise*Math.min(h*.26,2.15*scale*52);
      const radius=mix(mix(r,scale*24.5,seat),guide.r,fly)+rise*scale*16;
      ctx.fillStyle=room;ctx.fillRect(0,0,w,h);
      const floor=cy+r,contact=1-step(0,.64,above),weight=1-seat;
      pool(x+r*(.44+above*.33),floor, r*(2.14+above*.5),r*(.29+above*.12),'#534436',weight*(.085+contact*.115));
      pool(x,floor+.04*r,1.06*r,.38*r,'#ff7026',weight*(.05+.17*contact));
      pool(x,floor,.82*r,.105*r,'#46240d',weight*contact*.47);
      const cover=Math.hypot(w,h)*.5+3;
      const zoom=1+(cover/(scale*33.6)-1)*zoomIn**2.55;
      const apertureX=mix(home,cx,zoomIn);
      logo(t,zoom,apertureX,cy,step(.165,.382,out));
      // Reveal the real, rotating Earth where the orange ball just was.
      // Move the projected sphere, keeping the atmosphere and cloud shader live.
      if(earth){
        const dolly=step(.34,1.11,out),pan=step(.514,1.1,out);
        const seed=scale*24.5;
        earth.x=mix(apertureX,earth.x,pan);
        earth.y=mix(cy,earth.y,pan);
        earth.r=seed*(earth.r/seed)**dolly;
        earth.spin+=.27*(1-dolly);
      }
      const roomLight=1-step(.34,1.09,out);
      orb.draw({
        x,y,r:radius,time:guide.time,overlay:true,
        stretch:1+compression,angle:0,alpha:1,light:roomLight,
        heat:guide.heat*(1-roomLight),studio:1-step(.12,.74,out),
        mx:guide.mx+(1-travel)*.7+.32*Math.sin(t*3.3)*roomLight,
        my:guide.my+.32*roomLight*(above-.67)
      });
      if(out>0)stage.style.setProperty('--arrive',step(.792,1.15,out).toFixed(4));
      if(!el.classList.contains('painted'))el.classList.add('painted');
      return true;
    }
    function dispose(){
      document.documentElement.classList.remove('entering');
      stage.style.removeProperty('--arrive');
      stage.inert=false;
      canvas.width=canvas.height=1;
      el.remove();
    }
    return {draw,resize,dispose,skip,get drawScene(){return drawScene}};
  };
})();
