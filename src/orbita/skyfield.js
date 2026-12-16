(() => {
  'use strict';
  // Stars occupy a sphere around the observer. Dark lanes and glowing gas
  // are evaluated from the same viewing direction at every screen pixel.
  const view=`
    uniform vec2 screen;
    uniform vec3 rotation;
    uniform vec3 lens; // galactic tilt (cos, sin) and focal length in pixels
    uniform vec3 observer;
    uniform float clock;
    uniform float brightness;
    mat2 galaxy(){return mat2(lens.xy,-lens.y,lens.x);}
    mat2 turn(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
  `;
  const triangle=`#version 300 es
  void main(){
    vec2 i=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(i*2.-1.,0.,1.);
  }`;
  const sky=`#version 300 es
  precision highp float;
  `+view+`
  out vec4 color;
  float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),u=fract(p);
    u=u*u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y)-.5;
  }
  float fractal(vec2 p){
    float v=0.,a=1.;
    for(int j=0;j<7;j++){
      v+=a*noise(p);
      p=mat2(1.63,1.28,-1.28,1.63)*p+vec2(73.1,21.9);
      a*=.608;
    }
    return v;
  }
  float fall(float x){return exp(-x*x);}
  void main(){
    vec2 uv=(gl_FragCoord.xy-.5*screen)/lens.z;
    vec3 ray=normalize(vec3(turn(-rotation.z)*uv,1.));
    ray.yz=turn(rotation.y)*ray.yz;
    ray.xz=turn(rotation.x)*ray.xz;
    ray.xy=ray.xy*galaxy();
    // Project two distinct depths along an unbounded angular field.
    vec2 a=vec2(atan(ray.x,ray.z),asin(ray.y));
    vec2 farGas=a+observer.xy*.00065;
    vec2 nearDust=a+observer.xy*.0036;
    float drift=.003*clock;
    float wave=noise(farGas*6.1+vec2(drift,28.9));
    float warp=noise(nearDust*vec2(15.,24.)+wave);
    float d=farGas.y+.093*wave+.027*warp;
    float stars=fractal(farGas*vec2(6.3,13.)+.4*wave+13.2);
    float dust=fractal(nearDust*vec2(11.6,29.4)+vec2(.25*warp,25.+wave*.41));
    float lane=nearDust.y-.015+.073*wave+.032*dust+.024*warp;
    float dark=fall(lane/.041)*(.62+.3*smoothstep(-.38,.42,dust));
    float foam=fractal(nearDust*42.+vec2(.21*dust,.41*stars));
    float thick=fall(d/.147)*max(0.,.59+.92*stars+.25*foam);
    float thin=fall(d/.066)*max(.02,.64+.88*dust+.54*foam);
    float density=(.085*thick+.064*thin)*(1.-dark);
    vec3 hue=mix(vec3(.45,.64,1.),vec3(1.,.71,.56),smoothstep(-.38,.66,stars+.54*warp));
    vec3 base=vec3(.017,.024,.044)+vec3(.016,.018,.035)*max(.0,.25+stars);
    vec3 dustLight=density*hue+vec3(.058,.058,.106)*fall(d/.26)*max(0.,.42+stars-.73*dust);
    float dither=hash(gl_FragCoord.xy)-.5;
    vec3 col=base+brightness*dustLight+vec3(dither*.006);
    col*=1.-.42*smoothstep(.22,1.33,length(uv));
    color=vec4(col,1.);
  }`;
  const starVertex=`#version 300 es
  precision highp float;
  layout(location=0) in vec4 point;
  layout(location=1) in vec2 meta;
  `+view+`
  uniform float ratio;
  out vec3 tint;
  out float hero;
  out vec2 kernel;
  void main(){
    vec3 p=point.xyz-observer;
    p.xy=galaxy()*p.xy;
    p.xz=turn(-rotation.x)*p.xz;
    p.yz=turn(-rotation.y)*p.yz;
    p.xy=turn(rotation.z)*p.xy;
    if(p.z<.01){gl_Position=vec4(3.,3.,0.,1.);gl_PointSize=1.;return;}
    gl_Position=vec4(p.xy*(2.*lens.z)/screen,0.,p.z);
    float v=point.w;
    hero=smoothstep(.925,1.,v);
    float twinkle=.88+.02*cos(clock*(.35+.45*meta.x)+meta.y*34.);
    tint=mix(vec3(.54,.7,1.),vec3(1.,.84,.61),meta.x)*twinkle;
    tint*=mix(.115,1.,v*v)*(.73+.27*brightness);
    // Integrate the smallest stars across neighbouring pixels. Preserve
    // their energy and taper the edge before the point sprite is clipped.
    float size=max(1.,ratio*max(1.,.88+1.16*v+hero*14.));
    float sharpness=mix(8.,225.,hero);
    float radius=size*inversesqrt(sharpness);
    float filtered=max(.8,radius);
    gl_PointSize=max(size,4.5*filtered);
    kernel=vec2(gl_PointSize/filtered,min(69.,gl_PointSize*1.8));
    tint*=radius*radius/(filtered*filtered);
  }`;
  const starFragment=`#version 300 es
  precision highp float;
  in vec3 tint;
  in float hero;
  in vec2 kernel;
  out vec4 color;
  void main(){
    vec2 p=gl_PointCoord-.5;
    float d=length(p);
    float pin=exp(-d*d*kernel.x*kernel.x);
    float gleam=(exp(-abs(p.x)*kernel.y)+exp(-abs(p.y)*kernel.y))*exp(-d*6.)*(kernel.y/69.);
    color=vec4(tint*(pin+hero*(gleam*.58+.42*exp(-d*9.))),1.);
  }`;
  function build(gl){
    function program(vertex,fragment){
      const id=gl.createProgram();
      for(const [kind,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
        const shader=gl.createShader(kind);
        gl.shaderSource(shader,src);gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(id,shader);gl.deleteShader(shader);
      }
      gl.linkProgram(id);
      if(!gl.getProgramParameter(id,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(id));
      const p={id};
      for(const name of ['screen','rotation','lens','clock','ratio','observer','brightness'])
        p[name]=gl.getUniformLocation(id,name);
      return p;
    }
    const gas=program(triangle,sky),stars=program(starVertex,starFragment);
    let seed=718;
    const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    const count=78000,data=new Float32Array(count*6);
    for(let i=0;i<count;i++){
      const band=i>20500;
      const az=(rand()-.5)*2*Math.PI;
      const elev=band?(rand()+rand()+rand()-1.5)*(.072+.28*rand()):Math.asin(rand()*2-1);
      const r=65+rand()*485;
      data.set([r*Math.sin(az)*Math.cos(elev),r*Math.sin(elev),r*Math.cos(az)*Math.cos(elev),
        band?.09+.68*rand()**3:.33+.67*rand()**4,rand(),rand()],6*i);
    }
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,24,0);
    gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,16);
    gl.bindVertexArray(null);
    return {gas,stars,vao,count};
  }
  window.createDepthSky=host=>{
    const canvas=document.createElement('canvas');
    const gl=canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false});
    if(!gl)return null;
    let state;
    try{state=build(gl)}catch(error){console.warn('Sky field unavailable',error);return null}
    canvas.style.cssText='width:100%;height:100%;display:block';
    host.append(canvas);
    let ratio=1;
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();state=null});
    canvas.addEventListener('webglcontextrestored',()=>{state=build(gl)});
    function resize(w,h,dpr){
      ratio=Math.min(dpr,Math.sqrt(1700000/(w*h)));
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    }
    function update(t,mx,my,enabled,q=0,speed=0,frame){
      if(!state)return;
      const {gas,stars,vao,count}=state;
      const {width:w,height:h}=canvas;
      // Voyage uses screen-down Y. Keep the galactic plane in world space
      // so a pan follows the planets even when the camera is banking.
      const yaw=frame?-(frame.yaw??0):.054*q+.012*mx+.012*Math.sin(t*.086);
      const pitch=frame?(frame.pitch??0):.126*Math.cos(.89*q+.27)-.016*my+.009*Math.sin(.045*t);
      const bank=frame?(frame.roll??0):.42-.21*Math.sin(.74*q)+.024*my+(enabled?.052*speed*Math.sin(q*3.55):0);
      const tilt=frame ? .32 : 0;
      const focal=Math.max(h,w*(frame ? .594 : .615))*(frame?.focal??1);
      function use(pass){
        gl.useProgram(pass.id);gl.uniform2f(pass.screen,w,h);
        gl.uniform3f(pass.rotation,yaw,pitch,bank);
        gl.uniform3f(pass.lens,Math.cos(tilt),Math.sin(tilt),focal);
        gl.uniform3f(pass.observer,.75*mx+.73*Math.sin(.65*q),-.62*my,.59*q);
        gl.uniform1f(pass.clock,t);gl.uniform1f(pass.ratio,ratio);
        gl.uniform1f(pass.brightness,.71+.12*Math.cos(q*2.8)-.21*Math.min(1,Math.max(0,q-6.25)));
      }
      gl.viewport(0,0,w,h);
      gl.disable(gl.BLEND);gl.bindVertexArray(null);
      use(gas);gl.drawArrays(gl.TRIANGLES,0,3);
      use(stars);gl.bindVertexArray(vao);gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.POINTS,0,count);
    }
    return {resize,update};
  };
})();
