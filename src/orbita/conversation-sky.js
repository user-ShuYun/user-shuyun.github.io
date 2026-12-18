(() => {
  'use strict';

  const tau = Math.PI*2;
  function randomSequence(seed) {
    return () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296);
  }
  function point(c,x,y,r,color) {
    c.beginPath();
    c.arc(x,y,r,0,tau);
    c.fillStyle = color;
    c.fill();
  }
  function flare(c,x,y,r,color) {
    const glow = c.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,color);
    glow.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle = glow;
    c.fillRect(x-r,y-r,r*2,r*2);
  }

  // The gas and atmosphere are a low-resolution static layer. Fine stars,
  // lights and the arc of the limb use the full display resolution.
  function panorama(canvas) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio || 1,2,2200/Math.max(w,h));
    const width = Math.round(w*ratio), height = Math.round(h*ratio);
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(width/w,0,0,height/h,0,0);
    const rand = randomSequence(31415), unit = Math.min(w,h);
    const field = Float32Array.from({length:256*256},rand);
    const mix = (a,b,f) => a+(b-a)*f;
    function noise(x,y) {
      const xi = Math.floor(x), yi = Math.floor(y);
      let u = x-xi, v = y-yi;
      u = u*u*(3-2*u);
      v = v*v*(3-2*v);
      const a = (xi&255)+((yi&255)<<8);
      return mix(mix(field[a],field[(a+1)&65535],u),
                 mix(field[(a+256)&65535],field[(a+257)&65535],u),v);
    }
    function cloud(x,y) {
      return noise(x,y)*.5 + noise(2.11*x,2*y)*.28 + noise(x*4.2,y*4.5)*.14 + noise(x*9,y*8)*.08;
    }
    const sky = document.createElement('canvas');
    sky.width = Math.min(550,Math.round(w*.78));
    sky.height = Math.min(710,Math.round(h*.78));
    const c = sky.getContext('2d');
    const raster = c.createImageData(sky.width,sky.height);
    const data = raster.data;
    const limb = x => .774+.39*(x-.62)**2;
    const galaxy = x => .57 - x*.46 + Math.sin(x*5)*.034;
    const sun = .77;
    let k = 0;
    for (let j = 0;j < sky.height;j++) {
      const y = j/sky.height;
      for (let i = 0;i < sky.width;i++) {
        const x = i/sky.width;
        const d = (limb(x)-y)*h/unit;
        const radius = (x-sun)*w/unit;
        const sunlight = Math.exp(-Math.sqrt(radius*radius+d*d)*5.3);
        const f = cloud(6*x+31,y*8+4);
        const grain = rand()*3-1.5;
        let r,g,b;
        if (d >= 0) {
          const height = y*y;
          const lane = (y-galaxy(x))*(h/unit)**.55+(f-.5)*.29;
          const gas = cloud(x*15+48,y*19+6+f);
          const dust = Math.max(0,gas*2.1-.46+rand()*.14);
          const band = (Math.exp(-lane*lane*48)*.52 + Math.exp(-lane*lane*290)*.56
            - Math.exp(-((lane+gas*.064-.025)**2)*1300)*.64) * dust;
          const haze = Math.exp(-d*12);
          const rim = Math.exp(-d*63);
          r = 3+height*19+band*(28+f*16)+haze*31+rim*50+sunlight*212;
          g = 7+height*26+band*43+haze*62+rim*95+sunlight*104;
          b = 18+height*52+band*(78-f*17)+haze*90+rim*125+sunlight*42;
        } else {
          const edge = Math.exp(d*24);
          const clouds = cloud(x*14+f*3,6*Math.sqrt(-d)*10+f);
          const light = (.45+clouds*clouds*1.8)*edge;
          r = 2+light*24+sunlight*93*edge;
          g = 5+light*46+sunlight*68*edge;
          b = 13+light*88+sunlight*49*edge;
        }
        data[k++] = r+grain;
        data[k++] = g+grain;
        data[k++] = b+grain;
        data[k++] = 255;
      }
    }
    c.putImageData(raster,0,0);
    ctx.drawImage(sky,0,0,w,h);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const factor = Math.min(1.65,Math.max(.62,unit/550));
    const stars = Math.min(11500,Math.max(1150,w*h*.01));
    for (let i=0; i<stars; i++) {
      const x=rand(), y=i%2 ? rand() : galaxy(x)+(rand()+rand()+rand()-1.5)*.17;
      if (y<0 || y>limb(x)) continue;
      const px=x*w, py=y*h, size=rand()**13, radius=(.24+size*1.03)*factor;
      ctx.globalAlpha=.22+.63*rand();
      if (size>.71) flare(ctx,px,py,radius*5,i%4 ? '#8fcaff63' : '#ffb36d54');
      if (size>.962 && i%2 && rand()>.55) {
        ctx.fillStyle='#d3deff63';
        ctx.fillRect(px-.32,py-radius*5,.64,radius*10);
        ctx.fillRect(px-radius*3.6,py-.32,radius*7.2,.64);
      }
      point(ctx,px,py,radius,i%6 ? '#c2d6fc' : '#ffe0b6');
    }
    // Clusters of city lights across the night side of the planet.
    for (let a=0; a<48; a++) {
      const x=rand(), y=.014+.165*rand()**2;
      const radius=(.004+rand()*.032)*unit;
      for (let i=0;i<44;i++) {
        const u=x*w+(rand()+rand()-1)*radius*3;
        const v=limb(u/w)*h+y*unit+(rand()+rand()-1)*radius;
        if (v <= limb(u/w)*h+3) continue;
        ctx.globalAlpha=rand()*.74;
        if (i%4===0) flare(ctx,u,v,4*factor,'#ff882935');
        point(ctx,u,v,(.18+rand()*.68)*factor,'#ffc177');
      }
    }
    ctx.globalAlpha=1;
    ctx.beginPath();
    for(let x=0;x<=w;x++) ctx.lineTo(x,limb(x/w)*h);
    ctx.lineWidth=1.25*factor;
    ctx.strokeStyle='#83c7ffc4';
    ctx.shadowBlur=6;
    ctx.shadowColor='#678eff';
    ctx.stroke();
    ctx.shadowBlur=0;
    const sx=w*sun, sy=h*limb(sun);
    flare(ctx,sx,sy,unit*.115,'#ff89219c');
    flare(ctx,sx,sy,unit*.036,'#ffbc6bec');
    flare(ctx,sx,sy,unit*.017,'#ffedca');
    ctx.translate(sx,sy);
    ctx.rotate(Math.atan(.78*(sun-.62)*h/w));
    ctx.scale(1,.041);
    flare(ctx,0,0,unit*.33,'#ffca809e');
    ctx.restore();
  }

  // Each chart has a silhouette and a few quieter construction lines.
  const charts = {
    moon: [
      '233,33 196,31 153,42 119,63 92,94 76,133 73,174 83,211 108,244 142,268 181,280 221,276 259,258 288,227 302,194 270,205 232,204 196,187 173,158 164,125 169,90 193,57 233,33',
      '196,31 193,57 153,42 169,90 119,63 164,125 92,94 173,158 76,133 73,174 173,158 83,211 196,187 108,244 232,204 142,268 270,205 221,276 302,194',
      '282,74 292,103 321,113 292,123 282,152 272,123 243,113 272,103 282,74'
    ],
    heart: [
      '202,274 146,234 91,181 62,133 64,93 84,64 119,49 155,53 181,70 201,98 220,70 247,53 281,49 318,64 338,94 339,133 312,180 258,234 202,274',
      '62,133 146,153 119,49 91,181 146,153 146,234 200,216 146,153 201,98 155,53 146,153 256,153 247,53 201,98 256,153 200,216 258,234 256,153 312,180 281,49 256,153 339,133',
      '146,153 84,64 62,133 119,49 201,98 281,49 339,133 318,64 256,153 202,274 146,153'
    ],
    book: [
      '200,235 157,210 111,201 58,204 52,71 106,68 161,88 200,112 238,88 283,69 349,65 340,201 279,202 236,214 200,235 200,112',
      '53,90 34,98 39,224 113,217 162,225 200,241 235,226 292,216 362,218 369,87 347,81',
      '52,71 111,201 161,88 157,210 200,112 236,214 238,88 279,202 349,65',
      '106,68 111,201 200,112 279,202 283,69'
    ],
    bird: [
      '34,258 114,186 153,153 97,115 52,49 125,80 170,86 220,120 257,119 289,95 311,91 330,101 371,114 334,122 306,151 269,176 244,184 205,244 138,284 164,223 170,196 115,218 34,258',
      '153,153 222,149 257,119 269,176 222,149 170,196 153,153 115,218 114,186 170,196 244,184 164,223 205,244',
      '52,49 153,153 125,80 222,149 170,86 153,153 220,120 222,149 244,184 257,119 306,151 289,95 334,122 330,101',
      '34,258 153,153 97,115 125,80'
    ],
    meteor: [
      '57,164 109,165 141,120 155,174 204,193 157,218 154,270 116,235 63,250 86,200 57,164',
      '57,164 116,235 155,174 63,250 109,165 157,218 86,200 141,120 116,235 204,193',
      '169,136 216,103 276,81 351,70',
      '202,163 262,125 308,109 372,102',
      '199,96 254,58 315,40'
    ],
    plane: [
      '36,146 140,106 246,73 361,41 329,112 290,194 253,271 208,228 181,209 126,251 121,179 36,146',
      '121,179 197,131 281,90 361,41 251,117 160,189 181,209 253,271',
      '126,251 160,189 121,179 140,106 197,131 246,73 281,90 329,112 251,117 290,194 160,189 208,228 290,194'
    ],
    // March 30: three candle flames among thirty distinct stars.
    birthday: [
      '75,141 137,141 200,141 263,141 325,141 325,174 325,241 263,241 200,241 137,241 75,241 75,174 75,141',
      '75,174 106,193 137,174 168,193 200,174 232,193 263,174 294,193 325,174',
      '44,255 119,265 200,268 281,265 356,255',
      '137,141 137,90 137,59',
      '200,141 200,77 200,46',
      '263,141 263,90 263,59'
    ]
  };
  function svg(tag,attributes={}) {
    const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [attr,value] of Object.entries(attributes)) el.setAttribute(attr,String(value));
    return el;
  }
  function constellation(container,shape) {
    const group = svg('g',{class:shape});
    const vertices = new Set();
    charts[shape].forEach((line,i) => {
      const bold = shape === 'birthday' || i === 0 || ((shape === 'meteor' || shape === 'moon') && i>1);
      group.append(svg('path',{d:'M'+line,pathLength:1,class:bold?'outline':'thread'}));
      for (const point of line.split(' ')) vertices.add(point);
    });
    let i = 0;
    for(const point of vertices) {
      const [cx,cy] = point.split(',').map(Number);
      const warm = shape === 'birthday' ? cy<65 : i%7 === 0;
      if (warm || i%5 === 2) {
        group.append(svg('path',{d:'M'+cx+' '+(cy-8)+'v16m-6 -8h12',class:'glint',pathLength:1}));
      }
      group.append(svg('circle',{cx,cy,r:warm ? 3.2 : 1.3+Math.sin(i)**2*1.14,class:warm?'ember':'star'}));
      i++;
    }
    container.replaceChildren(group);
  }
  function veil(canvas,index) {
    const rand = randomSequence(97+index);
    const c = canvas.getContext('2d');
    canvas.width = 460;
    canvas.height = 90;
    for(let i=0; i<960; i++) {
      const x = rand();
      const band = Math.sin(Math.PI*x);
      const y = 45 + Math.sin(x*7+index)*6 + (rand()+rand()-1)*band*34;
      const r = .33+rand()**4*2;
      c.globalAlpha = band*(.24+rand()*.65);
      point(c,6+x*448,y,r, i%4 ? '#142343' : '#ef5017');
    }
    c.globalAlpha=1;
    for (let n=0; n<3; n++) {
      const x = 50+153*n+rand()*46, y = 31+rand()*26;
      const size = 6+rand()*6;
      c.fillStyle= n===index%3 ? '#fe6124' : '#273558';
      c.beginPath();
      c.moveTo(x-size,y);
      c.quadraticCurveTo(x,y,x,y-size*1.32);
      c.quadraticCurveTo(x,y,x+size,y);
      c.quadraticCurveTo(x,y,x,y+size*1.32);
      c.quadraticCurveTo(x,y,x-size,y);
      c.fill();
    }
  }

  window.createConversationSky = dialog => {
    const canvas = dialog.querySelector('#conversation-stars');
    const stars = dialog.querySelector('#talk-stars');
    const host = dialog.querySelector('#guess-host');
    const lights = host.querySelector('#guess-lights');
    const observer = new ResizeObserver(() => { if(dialog.open) panorama(canvas) });
    let watching = false, veilsReady = false;
    function show(key,visible = []) {
      if (!watching) {
        observer.observe(canvas);
        watching = true;
      }
      if (visible.length && !veilsReady) {
        dialog.querySelectorAll('.guess-value canvas').forEach(veil);
        veilsReady = true;
      }
      const chart = key !== 'host';
      host.hidden = !visible.length;
      dialog.querySelector('#guess-rest').hidden = host.hidden;
      stars.toggleAttribute('hidden',!chart);
      host.parentElement.classList.toggle('with-note',chart && !host.hidden);
      if (chart) constellation(stars,key);
      if (host.hidden) return;
      if (!lights.childElementCount) {
        visible.forEach((_,i) => {
          const t = tau*i/visible.length+.07;
          lights.append(svg('circle',{cx:228*Math.cos(t),cy:124*Math.sin(t),r:3.5}));
        });
      }
      visible.forEach((on,i) => lights.children[i].classList.toggle('lit',on));
    }
    return {
      show,
      stop(){
        observer.disconnect();
        watching = false;
      }
    };
  };
})();
