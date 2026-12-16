(() => {
  'use strict';
  const tau=Math.PI*2;
  const mix=(a,b,t)=>a+(b-a)*t;
  function ramp(a,b,x){const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)}
  const bell=(x,r)=>Math.exp(-((x/r)**2));
  const ring=[.116,.2,.284,.38,.53,.693,.85,1];
  const orbitPhase=[.61,2.45,-1.09,3.61,.92,-.38,1.86,3.14];
  const scale=[.010,.017,.019,.015,.046,.038,.03,.031];
  const palette=['255,181,103','135,196,255','255,236,194'];
  window.createFlight=(background,foreground)=>{
    const back=background.getContext('2d'),front=foreground.getContext('2d');
    let w,h,pixel,short,portrait,t,q,mx,my;
    let seed=256;
    const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    const grains=Array.from({length:1600},()=>({
      u:rand(),v:rand(),a:rand()*tau,r:rand(),shine:rand()**4,c:Math.floor(rand()*3)
    }));
    function resize(width,height,ratio){
      w=width;h=height;portrait=h>=w;short=Math.min(w,h);
      pixel=Math.min(1.6,ratio);
      for(const ctx of [back,front]){
        ctx.canvas.width=Math.round(w*pixel);ctx.canvas.height=Math.round(h*pixel);
        ctx.setTransform(pixel,0,0,pixel,0,0);
      }
    }
    function glow(ctx,x,y,r,rgb,alpha,stretch=1){
      if(alpha<.002||r<.1)return;
      ctx.save();ctx.translate(x,y);ctx.scale(1,stretch);
      const g=ctx.createRadialGradient(0,0,0,0,0,r);
      for(const [f,a] of [[0,1],[.07,.64],[.23,.28],[.52,.067],[1,0]])
        g.addColorStop(f,'rgba('+rgb+','+a*alpha+')');
      ctx.fillStyle=g;ctx.fillRect(-r,-r,r*2,r*2);ctx.restore();
    }
    function star(x,y,r,amount){
      if(amount<.001)return;
      const s=back;
      s.save();s.translate(x,y);s.globalCompositeOperation='lighter';
      s.globalAlpha=amount;
      glow(s,0,0,r*17,'254,127,48',.57);
      glow(s,0,0,r*6,'255,192,96',.76);
      glow(s,0,0,r*29,'255,199,144',.57,.016);
      glow(s,0,0,r*2.8,'255,253,201',.9);
      for(let j=0;j<170;j++){
        const p=grains[j];
        s.rotate(.03696);s.strokeStyle='rgba(255,184,91,'+(.09+p.v*.14)+')';
        s.lineWidth=.36+p.u*.81;
        s.beginPath();s.moveTo(0,r*.74);s.lineTo(0,r*(1+p.shine*(1.56+.26*Math.cos(j+1.5*t))));s.stroke();
      }
      s.fillStyle='#fff7c8';s.beginPath();s.arc(0,0,r,0,tau);s.fill();s.restore();
    }
    function orbits(x,y,r,rot,tilt,amount){
      const c=back;
      c.save();c.translate(x,y);c.rotate(rot);
      c.globalCompositeOperation='lighter';
      for(const [i,d] of ring.entries()){
        const a=d*r, b=a*tilt;
        const g=c.createLinearGradient(-a,-b,a,b);
        g.addColorStop(0,'#ead4ab11');g.addColorStop(.3,'#f4e0bb68');
        g.addColorStop(.68,'#e4f2ff19');g.addColorStop(1,'#afceff60');
        c.globalAlpha=amount;c.strokeStyle=g;c.lineWidth=.74;
        c.beginPath();c.ellipse(0,0,a,b,0,0,tau);c.stroke();
      }
      for(const grain of grains){
        const outer=grain.v<.48;
        const a=grain.a+t*(outer?.009:.017);
        const d=r*(outer?1.05+grain.r*.125:.43+grain.r*.033);
        const u=d*Math.cos(a),v=tilt*d*Math.sin(a)+r*.01*(grain.u-.5);
        c.fillStyle=outer?'#c2d9ff':'#ffd8a9';
        c.globalAlpha=amount*(.09+.63*grain.shine);
        const size=.35+.87*grain.u;c.fillRect(u,v,size,size);
      }
      c.restore();
    }
    function project(frame){
      // The path passes tangentially by each world. Each body has independent
      // perspective and foreground parallax, then settles on its own orbit.
      const objects=q<5.19?frame.bodies.slice():[];
      if(q>7.12)return {objects};
      const pull=ramp(5.19,6.29,q), escape=ramp(6.31,7.11,q);
      const overviewAlpha=1-ramp(6.73,7.11,q);
      const unit=Math.min(portrait?w*.594:w*.427,h*.847);
      const orbitRadius=unit*Math.exp(1.55*(1-pull)-3.77*escape);
      const lean=(portrait?-.935:-.255)+.066*mx+.2*(1-pull)+.29*escape-.18*frame.roll;
      const inclination=(portrait?.54:.449)+my*.04+.12*(1-pull)-.236*escape;
      const ox=w*mix(.66,.503,pull)+mx*13,oy=h*mix(.361,.491,pull)+my*11;
      const rise=ramp(.15,1.05,q);
      const sx=mix(w*((portrait?.162:.558)-rise*(portrait?.11:.448)-frame.yaw*.22)+mx*8,ox,pull);
      const sy=mix(h*((portrait?.218:.244)+.065*rise+.042*Math.sin(q*2.76)-frame.pitch*.31)+my*6,oy,pull);
      // The Kuiper belt and the planets share one orbit transform. While the
      // camera is still close to Neptune only the near arc is in view. Let
      // the ellipse open up as the camera gains height above the ecliptic.
      let kuiper;
      if(q>5.23&&q<6.755){
        const align=ramp(.31,.811,pull);
        const radius=orbitRadius*Math.exp(-.97*Math.max(0,1-pull/.777)**1.27);
        const nearTilt=Math.min(.678,(portrait?.246:.296)*h/radius);
        kuiper={
          x:mix(sx,ox,align)/w,y:mix(sy,oy,align)/h,
          radius:radius/h,angle:lean,
          tilt:mix(nearTilt,inclination,align),pull,
          opacity:ramp(5.23,5.47,q)*(1-.53*ramp(.55,.99,pull))*(1-ramp(6.32,6.755,q))
        };
      }
      const sunSize=mix(short*(.0195+.004*Math.sin(t*.84)*.13)/(1+.58*q),orbitRadius*.032,pull);
      if(pull>0)orbits(ox,oy,orbitRadius,lean,inclination,ramp(.38,.99,pull)*overviewAlpha);
      star(sx,sy,sunSize,overviewAlpha);
      if(q<.89){
        // The moon crosses our field of view at the end of the Earth orbit.
        const sweep=ramp(.245,.818,q),close=bell(q-.569,.137);
        const orbit=.615+.168*Math.sin(t*.14);
        const moonX=w*mix(portrait?.835:.916,-.53,sweep)+short*.025*Math.sin(t*.145);
        const moonY=h*mix(portrait?.435:orbit,.41,sweep)+short*.12*Math.sin(4.8*sweep);
        objects.push({i:8,x:moonX+mx*short*.036,y:moonY+my*short*.033,
          r:short*(.036+.448*close),spin:t*.011-.29*sweep,roll:.17+frame.roll,depth:5,
          alpha:1-ramp(.69,.79,q),phase:.104-.49*close,close:.41*close});
        const earth=objects.find(p=>p.i===2);
        if(earth){
          const emergence=1-ramp(.02,.17,Math.abs(Math.hypot(sx-earth.x,sy-earth.y)-earth.r)/earth.r);
          front.save();front.globalCompositeOperation='lighter';
          glow(front,sx,sy,short*.249,'255,170,86',emergence*.61);
          glow(front,sx,sy,w*.55,'255,184,126',emergence*.65,.008);
          front.restore();
        }
      }
      for(let i=0;i<8;i++){
        const a=orbitPhase[i]+.072*t/(1+.74*i)+.29*(q-6.32);
        const dx=orbitRadius*ring[i]*Math.cos(a),dy=orbitRadius*ring[i]*Math.sin(a)*inclination;
        const orbitX=ox+dx*Math.cos(lean)-dy*Math.sin(lean);
        const orbitY=oy+dx*Math.sin(lean)+dy*Math.cos(lean);
        if(i>=2&&q<5.19)continue;
        const inner=i<2;
        const u=inner?ramp(.05,.79,pull):pull;
        let x=orbitX,y=orbitY,r=orbitRadius*scale[i],alpha=overviewAlpha;
        const turning=i===7?1-ramp(5.19,5.356,q):0;
        const near=turning?frame.bodies.find(p=>p.i===7):null;
        if(inner){
          x=mix(sx+sunSize*(i===0?3.01:-4.66),orbitX,u);
          y=mix(sy+sunSize*(i===0?-1.86:2.61),orbitY,u);
          r=mix(sunSize*(i===0?.323:.652),r,u);
        }else if(i===7){
          // Track Neptune until the camera has turned back towards the sun.
          const ride=ramp(5.19,5.81,q);
          const startX=w*(portrait?.5:.29)+mx*.018*w;
          const startY=h*(portrait?.36:.469)+my*.021*h;
          const full=(portrait?Math.min(w*.421,h*.198):Math.min(.39*h,.25*w))*(1-.083*frame.speed);
          x=mix(startX+.195*ride*w,orbitX,pull);
          y=mix(startY+.092*ride*h,orbitY,pull);
          r=mix(full*(1+.245*Math.sin(ride*Math.PI)),r,pull);
          if(near){
            x=mix(x,near.x,turning);y=mix(y,near.y,turning);r=mix(r,near.r,turning);
          }
        }else alpha*=ramp(.095,.56,pull);
        const bound=r*(i===5?2.38:1.24);
        if(x+bound<0||x-bound>w||y+bound<0||y-bound>h||r<.38||alpha<.004)continue;
        objects.push({i,x,y,r,roll:mix((i===7?.126:.25)+frame.roll,i===5?.065:-.075,u),
          phase:mix(.13,near?.phase??.13,turning),close:(near?.close||0)*turning,
          spin:-t*(i===4?.023:.0093)-q*.069-mx*.029,depth:i===7?1:-4,alpha,
          sunlight:mix(i===3||i===5||i===7?1:0,(1-Math.cos(a+lean))*.5,u)});
      }
      return {objects:objects.sort((a,b)=>a.depth-b.depth),kuiper};
    }
    function wake(force,tint,cx,cy,boost){
      if(force<.003)return;
      const ctx=front;ctx.save();ctx.translate(cx,cy);ctx.globalCompositeOperation='lighter';
      glow(ctx,0,0,short*.475,tint,force*.28);
      glow(ctx,0,0,w*.6,tint,force*.44,.028);
      if(boost>0){
        glow(ctx,0,0,short*.153,'230,245,255',boost);
        glow(ctx,0,0,short*.061,'255,255,255',boost);
      }
      for(let i=0;i<440;i++){
        const p=grains[i],u=(p.a+q*.037),z=(p.v+.41*q+t*.025)%1;
        const d=short*(.013+z*z),l=d*(.004+force*force*.43*p.r);
        const x=Math.cos(u)*d,y=Math.sin(u)*d;
        ctx.globalAlpha=force*(.09+p.shine*.68)*ramp(0,.29,z);
        ctx.strokeStyle='rgb('+palette[p.c]+')';ctx.lineWidth=.38+p.u*1.24;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(u)*l,y+Math.sin(u)*l);ctx.stroke();
      }
      ctx.restore();
    }
    function draw(progress,time,px,py,reduced,speed,frame){
      t=time;q=progress;mx=px;my=py;
      back.clearRect(0,0,w,h);front.clearRect(0,0,w,h);
      const scene=project(frame);
      if(!reduced){
        const warp=bell(q-6.866,.174);
        const flash=bell(q-6.877,.069);
        const turn=.58*bell(q-7.97,.159)+.62*bell(q-10.24,.147)+bell(q-11.45,.172)
          +.85*bell(q-12.58,.141)+.68*bell(q-13.73,.15)+.47*bell(q-14.9,.2);
        const force=Math.min(1,.29*speed+warp+.31*turn);
        const cx=w*(.504+.048*mx+.088*Math.sin(q*2.29)*speed),cy=h*((portrait?.38:.477)+my*.041+frame.pitch*.096);
        wake(force,'156,204,255',cx,cy,flash);
      }
      return scene;
    }
    return {draw,resize};
  };
})();
