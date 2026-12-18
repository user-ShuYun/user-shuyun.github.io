(() => {
  'use strict';

  const tau = Math.PI * 2;
  const sat = n => Math.max(0,Math.min(1,n));
  const sq = n => n*n;
  const soft = n => {const u=sat(n);return u*u*(3-2*u)};
  const mix = (a,b,t) => a+(b-a)*t;

  // An orthographic ray through a stretched, volume-preserving ellipsoid.
  // Work only on the small visible disc, keeping the WebGL contexts available
  // for the surrounding sky, planets, debris, sculpture and galaxy.
  function hull(){
    const tile=document.createElement('canvas');
    const ctx=tile.getContext('2d');
    let frame, size, disc;
    const cache=new Map();
    function allocate(n){
      size=tile.width=tile.height=n;
      const hit=cache.get(n);
      if(hit){frame=hit.frame;disc=hit.disc;return}
      frame=ctx.createImageData(n,n);
      const samples=new Float32Array(n*n*4);
      let cursor=0;
      // Coordinates in the unstretched material. Positive Y points down.
      for(let j=0;j<n;j++)for(let i=0;i<n;i++){
        const x=(i+.5)*2/n-1,y=(j+.5)*2/n-1,z2=1-x*x-y*y;
        if(z2 < -2/n)continue;
        const k=(j*n+i)*4;
        frame.data[k+3]=255*sat(.5+z2*n*.25);
        samples[cursor++]=k;
        samples[cursor++]=x;samples[cursor++]=y;
        samples[cursor++]=Math.sqrt(Math.max(0,z2));
      }
      disc=samples.subarray(0,cursor);
      if(cache.size===3)cache.delete(cache.keys().next().value);
      cache.set(n,{frame,disc});
    }
    return function render(pixels,t,mx,my,stretch,angle,heat,light,studio=0){
      // Quantise by projected size only so a reversed path shades identically.
      const n=Math.min(studio?352:224,Math.max(48,Math.ceil(2.42*pixels/16)*16));
      if(size!==n)allocate(n);
      const bytes=frame.data, aa=2/n;
      const c=Math.cos(angle),s=Math.sin(angle);
      const inv=1/(stretch*Math.sqrt(stretch));
      const bank=.54+.26*Math.sin(t*.84)+mx*.21;
      const pitch=.285+.32*Math.sin(t*.57)+my*.16;
      const sb=Math.sin(bank),cb=Math.cos(bank),sp=Math.sin(pitch),cp=Math.cos(pitch);
      const turn=t*.102+mx*.14;
      const lampX=-.47+.11*mx+.041*Math.sin(t*.54),lampY=-.63+.11*my+.026*Math.cos(t*.67);
      const lampZ=Math.sqrt(Math.max(.02,1-lampX*lampX-lampY*lampY));
      const panelDepth=1-.86*light-.1*heat;
      const view=.028*Math.sin(t*.44)+.065*my;
      const intensity=1-light*.83;
      for(let i=0;i<disc.length;i+=4){
        const k=disc[i], u=disc[i+1], v=disc[i+2], z=disc[i+3];
        // Undo the tidal frame for the surface coordinates. The inverse
        // transpose gives the actual flattened normal of the heated shell.
        const x=u*c-v*s,y=u*s+v*c;
        const f=1/Math.sqrt(Math.max(.0001,sq(u*inv)+v*v+z*z));
        const nx=(u*c*inv-v*s)*f,ny=(u*s*inv+v*c)*f,nz=z*f;
        const rx=2*nx*nz,ry=2*ny*nz,rz=2*nz*nz-1;
        const edge=1-nz, fresnel=sq(sq(edge));
        const key=Math.max(0,nx*lampX+ny*lampY+nz*lampZ);
        const lobe=Math.max(0,rx*lampX+ry*lampY+rz*lampZ);
        const fire=sq(sq(sq(lobe)));
        const spot=sq(sq(fire));
        // Long soft-boxes in the reflected environment, tapering at the edges.
        const horizon=-ry+.23*rx+view;
        const door=soft((horizon-.315)*2.1)*soft((rz+.48)*3.5);
        const pin=soft(1-Math.abs(horizon-.817)*17)*soft((rz+.14)*3);
        const fill=soft(1-Math.abs(rx-.89-.18*ry)*7.6)*soft((-rz+.28)*3);
        const bounce=soft((ry-.818+view)*6.1)*(1-light*.37);
        const ground=soft((ny-.24)*2.9)*soft((.56-nx)*2.5);
        const shade=intensity*soft((ry+.21+.22*rx)*5.5)*soft((.84-ry-view)*3.6);
        const ice=intensity*soft((-rz-.25)*4.6)*soft((-rx+.21)*2.9)*soft((.53-ry)*6);
        const sheen=34*fire+136*spot+143*sq(sq(spot))+68*pin;
        let r=113+153*key+29*door+61*ground+67*light-52*shade;
        let g=20+58*key+21*door+12*ground+16*light-15*shade;
        let b=3+8*key+12*door+8*light;
        // Dark graphite equatorial band, bevels, thin chrome lips and an
        // interrupted luminous filament following the rotating longitude.
        const meridian=x*sb+y*cb, axis=meridian*cp+z*sp;
        const h=Math.abs(axis);
        if(h<.26&&studio<1){
          const delta=aa*(.64+.21/(z+.12));
          const band=soft(.5+(.079-h)/delta);
          const rim=soft(1-Math.abs(h-.089)/(.018+delta*.53));
          const lip=soft(1-Math.abs(h-.116)/(.010+delta*.45));
          const longitude=Math.atan2(x*cb-y*sb,z*cp-meridian*sp)/tau+turn;
          const stride=Math.abs(longitude*7-Math.round(longitude*7));
          const engraved=soft(1-Math.abs(h-.195)/(.004+delta*.5))*sat((n-36)/78);
          const tick=soft(1-Math.abs(stride-.32)*20)*soft(1-Math.abs(h-.158)*33)*sat((n-50)/82);
          const bevel=(rim*(axis>0?.88:.31)+lip*.46)*panelDepth;
          const slit=soft(.5+(.014-h)/delta)*soft((stride-.08)*42);
          const flash=120*door+24*fire+128*pin+100*fill;
          const cut=panelDepth*sat(band+.34*lip+.35*engraved+.84*tick);
          r=mix(r,15+flash+slit*223,cut)+173*bevel;
          g=mix(g,16+flash+slit*123,cut)+136*bevel;
          b=mix(b,22+flash+slit*27,cut)+89*bevel;
        }
        const flare=(1-light*.55)*(fresnel*143+sq(edge)*61);
        const mirror=fill*121+bounce*26;
        r+=sheen+flare+mirror*.64+ice*37;
        g+=sheen*.99+flare*.74+mirror*.93+ice*67;
        b+=sheen*.94+flare*.5+mirror+ice*95;
        if(studio>0){
          // White cyclorama, overhead strip and a long window in the clear coat.
          const top=soft((.65-ny)*.65),floor=soft((ny-.47)*2.18);
          const lit=.49*key+.41*top+.17*floor;
          const box=soft((.42-Math.abs(rx+.46+.1*ry))*9)
            *soft((.146-Math.abs(ry+.68-.18*rx))*16)*soft((rz+.05)*4);
          const reflection=19*door+24*bounce+38*fill+34*sq(edge)+67*fresnel;
          const gloss=44*fire+106*spot+74*box+reflection;
          r=mix(r,174+137*lit+27*ground+gloss,studio);
          g=mix(g,36+69*lit+20*sq(key)+gloss*.97,studio);
          b=mix(b,3+12*lit+10*floor+gloss*.91,studio);
        }
        const hot=heat*(.31+.31*edge+.32*key+.12*ground);
        bytes[k]=mix(r,255,hot);
        bytes[k+1]=mix(g,189+59*key,hot);
        bytes[k+2]=mix(b,51+114*key,hot);
      }
      ctx.putImageData(frame,0,0);
      return tile;
    };
  }

  window.createTraveler=canvas=>{
    const ctx=canvas.getContext('2d'), render=hull();
    let w=0,h=0,dpr=1,clean=true,seed=54321;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const motes=Array.from({length:108},()=>({
      phase:rand(),sway:rand()-.5,size:.34+rand()**3*1.26,speed:.14+.21*rand(),
      spin:rand()*tau,bright:.3+.7*rand()
    }));
    function resize(width,height,ratio=1){
      w=Math.max(1,width);h=Math.max(1,height);
      dpr=Math.min(ratio,2,Math.sqrt(2700000/(w*h)));
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);clean=true;
    }
    function glow(x,y,r,alpha,heat){
      if(alpha<.002||r<.25)return;
      ctx.globalAlpha=alpha;
      const g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,heat>.66?'#fff49a':'#ffb435');
      g.addColorStop(.19,'#ff902bd5');
      g.addColorStop(.39,'#ff650e58');
      g.addColorStop(.65,'#ff4a071e');
      g.addColorStop(1,'#ff440000');
      ctx.fillStyle=g;
      ctx.fillRect(x-r,y-r,r*2,r*2);
    }
    // Parameterise by distance to keep particles equally spaced across fast
    // fly-bys, very short pauses, and the same path traversed in reverse.
    function plume(trail,x,y,r,t,alpha,heat,blur){
      const path=[{x,y,r,d:0}];
      let length=0;
      for(const p of trail){
        const a=path[path.length-1], dist=Math.hypot(p.x-a.x,p.y-a.y);
        if(dist<.25)continue;
        length+=dist;path.push({x:p.x,y:p.y,r:p.r||r,d:length});
      }
      const strength=soft((length/r-.85)/4);
      if(strength<.002)return;
      const amount=alpha*strength;
      ctx.save();ctx.lineCap=ctx.lineJoin='round';
      for(const [factor,color,power] of [[.39,'#ff630f',.105],[.14,'#ff9e25',.26],[.042,'#ffeda4',.82]]){
        ctx.strokeStyle=color;
        for(let i=1;i<path.length;i++){
          const a=path[i-1],b=path[i],u=1-(a.d+b.d)*.5/length;
          const width=Math.min((a.r+b.r)*.5,38);
          ctx.lineWidth=Math.max(.34,factor*width*(.14+.86*u));
          ctx.globalAlpha=amount*power*sq(u);
          ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
        }
      }
      const count=Math.min(motes.length,Math.ceil(length*.57));
      for(let i=0;i<count;i++){
        const m=motes[i],u=(m.phase+t*m.speed)%1,d=u*length;
        let j=1;
        while(j<path.length-1&&path[j].d<d)j++;
        const a=path[j-1],b=path[j],dist=b.d-a.d;
        const tx=(b.x-a.x)/dist,ty=(b.y-a.y)/dist;
        const width=Math.min(mix(a.r,b.r,(d-a.d)/dist),38);
        const off=(m.sway+Math.sin(m.spin+2*t+u*6)*.19)*width*(.30+u*2.18);
        const px=a.x+(d-a.d)*tx-ty*off,py=a.y+(d-a.d)*ty+tx*off;
        const brightness=amount*m.bright*soft(u*16)*(1-u*u)*(.77+.23*Math.sin(t*4+m.spin));
        if(m.size>1.21)glow(px,py,m.size*5,brightness*.41,heat);
        ctx.globalAlpha=brightness;ctx.lineWidth=m.size;
        ctx.strokeStyle=m.size>1?'#ffe6a0':'#ff9b40';
        const streak=m.size*(.4+blur*3.1);
        ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+tx*streak,py+ty*streak);ctx.stroke();
      }
      ctx.restore();
    }
    function draw(state){
      if(!clean&&!state?.overlay){ctx.clearRect(0,0,w,h);clean=true}
      if(!state||!w||!(state.r>.1)||state.alpha<=0)return;
      const {x,y,r,time=0,mx=0,my=0,angle=0,trail=[]}=state;
      const stretch=Math.max(1,Math.min(6,state.stretch??1));
      const alpha=sat(state.alpha??1),heat=sat(state.heat||0),light=sat(state.light||0);
      const blur=sat(state.blur||0);
      clean=false;
      if(trail.length)plume(trail,x,y,r,time,alpha*(1-light*.9),heat,blur);
      const rx=r*stretch,ry=r/Math.sqrt(stretch);
      const theta=stretch>1.0001?angle:0;
      const tile=render(r*dpr,time,mx,my,stretch,theta,heat,light,state.studio);
      ctx.save();ctx.translate(x,y);ctx.rotate(theta);
      ctx.save();ctx.scale(stretch,1/Math.sqrt(stretch));
      glow(0,0,r*(3.6+heat),(.27+.49*heat)*alpha*(1-light),heat);
      glow(0,0,r*1.97,(.35+.46*heat)*alpha*(1-light),heat);
      ctx.restore();
      if(blur>.01&&trail.length){
        const p=trail[Math.min(2,trail.length-1)],a=Math.atan2(p.y-y,p.x-x)-theta;
        const drift=Math.min(r*.33*blur,Math.hypot(p.y-y,p.x-x));
        for(let i=3;i>0;i--){
          ctx.globalAlpha=alpha*blur*.071*(4-i);
          ctx.drawImage(tile,-rx+Math.cos(a)*drift*i/3,-ry+Math.sin(a)*drift*i/3,2*rx,2*ry);
        }
      }
      ctx.globalAlpha=alpha;
      ctx.drawImage(tile,-rx,-ry,2*rx,2*ry);
      ctx.restore();
    }
    return {resize,draw};
  };
})();
