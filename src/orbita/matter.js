(() => {
  'use strict';
  // Star coordinates in camera space. A damped spring brings disturbed grains
  // back to their original paths once the pointer passes them.
  window.createDust = canvas => {
    const ctx = canvas.getContext('2d');
    let w, h, dpr, lastQ = 0, seed = 19;
    const random = () => (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
    const points = Array.from({length:1250},()=>({
      x:random()*2.4-1.2, y:random()*2.4-1.2, z:random()*1.8,
      size:.3+random()**4*1.24, color:['#d8eaff','#bed1ee','#afbfff','#f4dccc'][Math.floor(4*random())],
      dx:0,dy:0,vx:0,vy:0
    }));
    function resize(width,height,ratio) {
      w=width;h=height;dpr=ratio;
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      ctx.setTransform(dpr,0,0,dpr,0,0);
    }
    function draw(q,t,dt,pointer,enabled,frame){
      ctx.clearRect(0,0,w,h);
      const speed=Math.max(-.2,Math.min(.2,q-lastQ));
      const warp=enabled?(frame?.speed??Math.min(1,Math.abs(speed)*13)):0;
      const roll=frame?.roll||0,cs=Math.cos(roll),sn=Math.sin(roll);
      const focus=.84*(frame?.focal||1),travel=frame?frame.z*.47:q*1.02;
      lastQ=q;
      const factor=enabled?Math.min(.032,dt):0;
      const ox=w*(.5-.17*Math.sin(frame?.yaw||0)),oy=h*(.47-.26*(frame?.pitch||0));
      const reach=Math.min(w*.22,170);
      const count=Math.min(points.length,Math.ceil(w*h/850));
      for(let i=0;i<count;i++){
        const p=points[i];
        const z=.14+(p.z+3600-(travel+t*.024)%1.8)%1.8;
        const scale=focus/z;
        const u=ox+(cs*w*p.x+sn*h*p.y)*scale,v=oy+(cs*h*p.y-sn*w*p.x)*scale;
        const dx=pointer.x-(u+p.dx),dy=pointer.y-(v+p.dy);
        const d2=dx*dx+dy*dy;
        const pull=pointer.live?Math.max(0,1-d2/(reach*reach))**2*42:0;
        p.vx+=(pull*(dx-.67*dy+.35*pointer.vx)-19*p.dx-4.1*p.vx)*factor;
        p.vy+=(pull*(dy+.67*dx+.35*pointer.vy)-19*p.dy-4.1*p.vy)*factor;
        p.dx+=p.vx*factor;p.dy+=p.vy*factor;
        const x=u+p.dx,y=v+p.dy;
        if(x<0||x>w||y<0||y>h)continue;
        ctx.globalAlpha=Math.min(.89,(.25+warp*.67+pull*.01+.15*Math.sin(t*1.6+i))*Math.min(1,scale*1.8)*Math.min(1,(1.94-z)*9));
        const s=Math.min(2.1,p.size*scale);
        if(warp>.025||pull>.5){
          const dir=Math.sign(speed)*warp*scale*.064;
          ctx.strokeStyle=p.color;ctx.lineWidth=s;
          ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-dir*(x-ox)-p.vx*.02,y-dir*(y-oy)-p.vy*.02);ctx.stroke();
        }else{ctx.fillStyle=p.color;ctx.fillRect(x,y,s,s)}
      }
    }
    return {draw,resize};
  };

  // Keep the guide visible in the studio even if WebGL is unavailable.
  function studioFallback(canvas){
    const bead=window.createTraveler(canvas),ctx=canvas.getContext('2d');
    function draw(x,y,r,t,turn){
      bead.draw({x,y,r:r*.411,time:t,light:1});
      ctx.save();ctx.translate(x,y);
      ctx.rotate(-.23-.61*turn-.25*Math.sin(t*.57));
      const metal=ctx.createLinearGradient(-r,0,r,0);
      for(const [u,color] of [[0,'#292930'],[.16,'#ccd0d9'],[.4,'#34343d'],[.7,'#f4f5fa'],[1,'#202328']])metal.addColorStop(u,color);
      ctx.strokeStyle=metal;
      for(let i=0;i<2;i++){
        const scale=i?.725:1;
        ctx.lineWidth=r*.105*scale;
        ctx.beginPath();
        ctx.ellipse(0,0,r*scale,r*(.55+.126*Math.sin(.78*t+i))*scale,i*1.35,0,Math.PI*2);
        ctx.stroke();
      }
      ctx.restore();
    }
    return {resize:bead.resize,draw};
  }

  // A small signed-distance-field scene. Two polished orbital bands turn
  // about separate axes. Shading and reflections are evaluated per pixel.
  const options={antialias:false,depth:false};
  const vs=`#version 300 es
    void main(){
      vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(p*2.-1.,0.,1.);
    }`;
    const fs=`#version 300 es
    precision highp float;
    uniform vec3 body;
    uniform vec3 turn;
    uniform vec3 bead;
    out vec4 frag;
    mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
    vec2 scene(vec3 p){
      vec3 q=p;
      q.xy*=rot(turn.x);
      q.xz*=rot(turn.y);
      q.yz*=rot(turn.z);
      float d=length(vec2(length(q.xy)-.92,q.z))-.137;
      vec3 b=q;
      b.xz*=rot(1.16);
      b.xy*=rot(-.45);
      float k=length(vec2(length(b.xy)-.601,b.z))-.092;
      vec2 res=vec2(min(d,k),0.);
      float orb=length(p-bead)-.342;
      if(orb<res.x)res=vec2(orb,1.);
      return res;
    }
    vec3 norm(vec3 p){
      vec2 e=vec2(.001,0.);
      return normalize(vec3(scene(p+e.xyy).x-scene(p-e.xyy).x,scene(p+e.yxy).x-scene(p-e.yxy).x,scene(p+e.yyx).x-scene(p-e.yyx).x));
    }
    vec3 reflectRoom(vec3 d){
      vec3 c=mix(vec3(.08,.09,.11),vec3(.85,.87,.91),.5+.5*d.y);
      c*=.28+.7*smoothstep(-.23,.013,d.y);
      c+=vec3(.9,.87,.83)*smoothstep(.05,.28,-d.y);
      c*=.32+.68*smoothstep(.15,.19,abs(d.x+.13*d.y));
      c+=vec3(.88,.86,.84)*(1.-smoothstep(.04,.078,abs(d.x+.47)))*smoothstep(.25,.57,d.z);
      c+=vec3(.67,.64,.61)*(1.-smoothstep(.04,.08,abs(d.y-.65)));
      return c;
    }
    void main(){
      vec2 xy=(gl_FragCoord.xy-body.xy)/body.z;
      if(dot(xy,xy)>2.1)discard;
      vec3 eye=vec3(xy*1.025,3.5);
      vec3 dir=normalize(vec3(-xy*.065,-1.));
      float t=2.31;
      vec2 sampleD;
      vec3 p;
      for(int i=0;i<64;++i){
        p=eye+dir*t;
        sampleD=scene(p);
        if(sampleD.x<.001||t>4.7)break;
        t+=sampleD.x;
      }
      if(t>4.7||sampleD.x>.004)discard;
      vec3 n=norm(p), r=reflect(dir,n);
      vec3 c=reflectRoom(r);
      float fres=pow(1.-max(0.,dot(n,-dir)),3.);
      if(sampleD.y>.5){
        vec3 key=normalize(vec3(-.48,.63,.66));
        c=vec3(1.,.29,.092)*(.52+.61*max(0.,dot(key,n)))+vec3(.17,.02,.003);
        vec3 axis=normalize(vec3(.51*cos(turn.x),.86,.42*sin(turn.x)));
        float lat=abs(dot(n,axis));
        float aa=max(.004,fwidth(lat));
        vec3 graphite=vec3(.036,.043,.061)+.16*reflectRoom(r);
        c=mix(graphite,c,smoothstep(.073-aa,.073+aa,lat));
        c+=vec3(.63,.59,.51)*(1.-smoothstep(.006,.012+aa,abs(lat-.094)));
        c+=.59*pow(max(0.,dot(r,key)),70.)+.18*fres+.075*reflectRoom(r);
      }else{
        float dist=length(cross(bead-p,r));
        float hit=step(0.,dot(bead-p,r))*(1.-smoothstep(.325,.36,dist));
        c=mix(c,vec3(1.,.255,.06),hit*.92);
        c=c*.95+.12*fres;
      }
      frag=vec4(c,1.);
    }`;
  window.createSculpture = canvas => {
    const gl=canvas.getContext('webgl2',options);
    if(!gl)return studioFallback(canvas);
    const program=orbitPrograms.take(gl,vs,fs);
    gl.useProgram(program);
    const [a,b,c]=['body','turn','bead'].map(k=>gl.getUniformLocation(program,k));
    let density=1,ax=0,ay=0,vx=0,vy=0;
    function resize(w,h,dpr){
      density=Math.min(dpr,1.4);
      canvas.width=Math.round(w*density);canvas.height=Math.round(h*density);
      gl.viewport(0,0,canvas.width,canvas.height);
    }
    function draw(x,y,r,t,turn,pointer,dt){
      const dx=(x-pointer.x)/r,dy=(y-pointer.y)/r;
      const push=pointer.live?Math.max(0,1-Math.hypot(dx,dy))*.54:0;
      const d=Math.min(.03,dt);
      vx+=((dx*push-ax)*100-7*vx)*d;vy+=((dy*push-ay)*100-7*vy)*d;
      ax+=vx*d;ay+=vy*d;
      gl.clear(gl.COLOR_BUFFER_BIT);
      x*=density;y=canvas.height-y*density;r*=density;
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(Math.floor(x-r*1.46),Math.floor(y-r*1.46),Math.ceil(2.92*r),Math.ceil(2.92*r));
      gl.uniform3f(a,x,y,r);gl.uniform3f(b,t*.29+turn*1.32+.2,.94+Math.sin(t*.5)*.25+ax,.41+turn*.78+ay);
      gl.uniform3f(c,ax+Math.sin(t*.97)*.08,-ay+Math.sin(t*1.15)*.083,.12);
      gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.SCISSOR_TEST);
    }
    return {resize,draw};
  };
  window.createSculpture.warm=(canvas,ready)=>orbitPrograms.warm(canvas,options,[[vs,fs]],ready);
})();
