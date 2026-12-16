(() => {
  'use strict';
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const vertex=`#version 300 es
    void main(){
      vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(2.*p-1.,0.,1.);
    }`;
  const fragment=`#version 300 es
    precision highp float;
    uniform sampler2D source;
    uniform vec2 viewport,center,shift;
    uniform mat2 change;
    uniform float limit;
    out vec4 color;
    void main(){
      vec2 uv=gl_FragCoord.xy/vec2(textureSize(source,0));
      vec2 p=vec2(uv.x,1.-uv.y)*viewport-center;
      vec2 path=shift+change*p;
      float len=length(path);
      if(len<.55){color=textureLod(source,uv,0.);return;}
      path*=vec2(1.,-1.)/viewport*min(1.,limit/len);
      // Sample predominantly behind the leading edge. The source is already
      // premultiplied so transparency stays correct over the type beneath.
      vec4 sum=vec4(0.);
      for(int i=0;i<11;i++){
        float f=float(i)*.1;
        sum+=textureLod(source,uv+path*(f-.22),0.)*(1.5-f);
      }
      color=sum/11.;
    }`;

  // Postprocess the current drawing buffer in place. Each renderer keeps its
  // own context, bindings and blend state. No readback or extra canvas.
  function shutter(canvas){
    const gl=canvas.getContext('webgl2');
    if(!gl||!window.orbitPrograms)return null;
    const id=orbitPrograms.take(gl,vertex,fragment),loc={};
    for(const name of ['source','viewport','center','shift','change','limit']){
      loc[name]=gl.getUniformLocation(id,name);
    }
    const texture=gl.createTexture();
    let w=0,h=0;
    return (width,height,c,x,y,m,limit)=>{
      if(gl.isContextLost())return;
      const program=gl.getParameter(gl.CURRENT_PROGRAM);
      const unit=gl.getParameter(gl.ACTIVE_TEXTURE);
      const blend=gl.isEnabled(gl.BLEND);
      gl.activeTexture(gl.TEXTURE7);
      const bound=gl.getParameter(gl.TEXTURE_BINDING_2D);
      gl.bindTexture(gl.TEXTURE_2D,texture);
      if(w!==canvas.width||h!==canvas.height){
        w=canvas.width;h=canvas.height;
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      }
      gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h);
      if(blend)gl.disable(gl.BLEND);
      gl.useProgram(id);
      gl.uniform1i(loc.source,7);
      gl.uniform2f(loc.viewport,width,height);
      gl.uniform2f(loc.center,c.x,c.y);
      gl.uniform2f(loc.shift,x,y);
      gl.uniformMatrix2fv(loc.change,false,m);
      gl.uniform1f(loc.limit,limit);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.useProgram(program);
      if(blend)gl.enable(gl.BLEND);
      gl.bindTexture(gl.TEXTURE_2D,bound);
      gl.activeTexture(unit);
    };
  }

  // Separable blur aligned to the measured on-screen card displacement.
  // Only the artwork is filtered. Labels and the opened player stay sharp.
  function cardFilters(){
    const ns='http://www.w3.org/2000/svg';
    const add=(parent,tag,attrs)=>{
      const el=document.createElementNS(ns,tag);
      for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
      parent.append(el);return el;
    };
    const svg=add(document.body,'svg',{'aria-hidden':'true',style:'position:absolute;top:0;width:0;height:0;pointer-events:none'});
    const defs=add(svg,'defs',{});
    return Array.from(document.querySelectorAll('.reel figure,.pages button'),(el,i)=>{
      const id='artwork-shutter-'+i;
      const filter=add(defs,'filter',{id,'color-interpolation-filters':'sRGB'});
      const gaussian=add(filter,'feGaussianBlur',{stdDeviation:0,edgeMode:'duplicate'});
      const offset=add(filter,'feOffset',{dx:0,dy:0});
      const img=el.querySelector('img');
      return {el,img,button:el.closest('button'),film:el.tagName==='FIGURE',
        gaussian,offset,url:'url(#'+id+')',x:0,y:0,active:false};
    });
  }
  function setBlur(card,x,y){
    const dx=Math.round(4*clamp(x,-9,9))*.25;
    const dy=Math.round(4*clamp(y,-9,9))*.25;
    if(dx===card.dx&&dy===card.dy)return;
    card.dx=dx;card.dy=dy;
    if(Math.abs(dx)+Math.abs(dy)<.5){
      card.img.style.filter='';return;
    }
    card.gaussian.setAttribute('stdDeviation',Math.abs(dx)+' '+Math.abs(dy));
    card.offset.setAttribute('dx',-dx*.49);card.offset.setAttribute('dy',-dy*.49);
    card.img.style.filter=card.url;
  }
  function clearCard(card){
    if(card.film)card.el.style.transform='';
    else card.el.style.rotate='';
    setBlur(card,0,0);
    card.x=card.y=0;
    card.active=false;
  }
  window.createMotionBlur=()=>{
    const layers=new Map();
    let width=1,height=1,cards=[],point=null;
    const stage=document.getElementById('stage');
    window.addEventListener('pointermove',e=>{
      point=e.pointerType==='mouse'?{x:e.clientX,y:e.clientY,button:e.target.closest?.('.reel button,.pages button')}:null;
    },{passive:true});
    function reset(){point=null}
    document.documentElement.addEventListener('pointerleave',reset);
    addEventListener('blur',reset);
    function resize(){
      width=stage.clientWidth;height=stage.clientHeight;
      if(!cards.length&&document.querySelector('.reel figure'))cards=cardFilters();
      for(const card of cards)clearCard(card);
      for(const layer of layers.values())layer.previous=null;
    }
    function track(name,x,y,r,angle,tilt=1,objects){
      let layer=layers.get(name);
      if(!layer){
        const canvas=document.getElementById(name);
        layer={canvas};
        layers.set(name,layer);
        canvas.addEventListener('webglcontextrestored',()=>{layer.pass=undefined;layer.previous=null});
      }
      // The selected world leaves its orbit on a different course. Follow
      // that object's own center and scale for the close-up and pullback.
      layer.current={x,y,r,angle,tilt};
      const hero=objects?.find(o=>o.focus>.56||o.z>1.06);
      if(hero)layer.current.hero={x:hero.x,y:hero.y,r:hero.r,angle:0,tilt:1,key:hero.slug};
    }
    function camera(layer,dt,zoom,enabled){
      const c=zoom>.005&&layer.current?.hero||layer.current,p=layer.previous;
      layer.current=null;
      layer.previous=enabled?c:null;
      if(!enabled||!p||!c||c.key!==p.key||c.r<=0){
        if(layer.pass===null)layer.canvas.style.filter='';
        return;
      }
      // Map this pixel back through the previous frame's elliptical orbit.
      const exposure=.022/dt;
      const scale=p.r/c.r,angle=p.angle-c.angle;
      const a=Math.cos(angle)*scale,b=Math.sin(angle)*scale;
      const m=[a-1,b*p.tilt,-b/c.tilt,a*p.tilt/c.tilt-1].map(n=>n*exposure);
      const x=(p.x-c.x)*exposure,y=(p.y-c.y)*exposure;
      const length=Math.hypot(x,y)+Math.hypot(...m)*Math.min(width,height)*.36;
      if(length<.92){
        if(layer.pass===null)layer.canvas.style.filter='';
        return;
      }
      if(layer.pass===undefined){
        try{layer.pass=shutter(layer.canvas)}catch{layer.pass=null}
      }
      if(layer.pass)layer.pass(width,height,c,x,y,m,clamp(.03*Math.min(width,height),12,25));
      else layer.canvas.style.filter='blur('+Math.min(4,length*.155).toFixed(1)+'px)';
    }
    function draw(q,dt,velocity,zoom,enabled){
      for(const layer of layers.values())camera(layer,dt,zoom,enabled);
      const movies=enabled&&q>9.47&&q<12.29;
      const decks=enabled&&q>11.69&&q<14.65;
      if(!movies&&!decks&&!cards.some(c=>c.active))return;
      // Read geometry as a batch before changing transforms or filter state.
      for(const card of cards){
        card.bounds=(card.film?movies:decks)?card.button.getBoundingClientRect():null;
      }
      const ease=1-Math.exp(-dt*13);
      for(const card of cards){
        const rect=card.bounds;
        if(!rect||rect.right<0||rect.left>width||rect.bottom<0||rect.top>height){
          if(card.active)clearCard(card);
          continue;
        }
        const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
        const hover=point?.button===card.button&&Math.abs(velocity)<.4;
        const targetX=hover?clamp((point.x-x)*2/rect.width,-1,1):0;
        const targetY=hover?clamp((point.y-y)*2/rect.height,-1,1):0;
        const dx=(targetX-card.x)*ease,dy=(targetY-card.y)*ease;
        card.x+=dx;card.y+=dy;
        const mag=Math.hypot(card.x,card.y);
        if(card.film){
          card.el.style.transform=mag>.004?'perspective(960px) rotateX('+(-card.y*4.3)+'deg) rotateY('+(card.x*4.3)+'deg)':'';
        }else{
          card.el.style.rotate=mag>.004?(-card.y)+' '+card.x+' 0 '+(4.6*mag)+'deg':'';
        }
        const k=.0058/dt;
        if(card.active)setBlur(card,k*(x-card.cx+dx*34),k*(y-card.cy+dy*26));
        card.active=true;card.cx=x;card.cy=y;
      }
    }
    resize();
    return {resize,track,draw};
  };
})();
