(() => {
  'use strict';

  // The camera crosses the Y=0 plane, travelling in the +Z direction. X is
  // tangential to the rings. Keep world units for optical depth and parallax.
  const camera=`#version 300 es
    precision highp float;
    uniform vec4 eye;       // observer xyz, elapsed seconds
    uniform vec4 lens;      // pitch, roll, focal length, motion
    uniform vec2 screen;
    mat2 rot(float angle){
      float c=cos(angle),s=sin(angle);
      return mat2(c,s,-s,c);
    }
    vec3 toCamera(vec3 world){
      vec3 q=world-eye.xyz;
      q.yz=rot(-lens.x)*q.yz;
      q.xy=rot(lens.y)*q.xy;
      return q;
    }
    vec4 project(vec3 p){
      return vec4(2.*lens.z*p.xy*vec2(screen.y/screen.x,1.), p.z-.038,p.z);
    }
    vec3 beam(vec2 uv){
      vec3 ray=vec3(rot(-lens.y)*((uv-.5)*screen/screen.y)/lens.z,1.);
      ray.yz=rot(lens.x)*ray.yz;
      return ray;
    }
    float ring(vec2 xz){
      return length(xz+vec2(19.,78.))-80.28;
    }
    float gap(float r,float where,float width){
      return smoothstep(.58*width,width,abs(r-where));
    }
  `;
  const triangle=`#version 300 es
    void main(){
      vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(2.*p-1.,0.,1.);
    }
  `;
  const bands=camera+`
    out vec4 color;
    float filament(float f,float footprint){
      return sin(f)*exp(-.17*footprint*footprint);
    }
    void main(){
      vec2 uv=gl_FragCoord.xy/screen;
      vec3 ray=beam(uv);
      // Intersect the thin main sheet, then sample the diffuse veil in depth.
      float h=eye.y;
      float slope=ray.y;
      float u=abs(slope)+.00002;
      float d=abs(h)/u;
      vec2 hit=eye.xz+ray.xz*d;
      float r=ring(hit);
      float pixel=min(4.,d/(u*lens.z*screen.y));
      float thread=.19*filament(r*9.6,pixel*9.6)+.092*filament(r*26.4,pixel*26.4)
           +.078*filament(r*63.7,pixel*63.7)+.061*filament(r*152.9,pixel*152.9)
           +.055*filament(r*206.5,pixel*206.5);
      float lanes=(.59+.17*sin(2.15*r)+thread)*gap(r,.36,.47)*gap(r,2.45,.116)
                     *gap(r,4.52,.32)*gap(r,8.07,.6);
      float fade=smoothstep(.24,3.9,d)*(1.-smoothstep(13.,35.,d));
      fade*=smoothstep(.0,.016,-slope*sign(h))*smoothstep(.008,.128,abs(h));
      float density=clamp(lanes*fade*(.66+.19*exp(-.32*d)),0.,.64);
      float mist=0.;
      for(int i=0;i<3;i++){
        float z=4.+float(i)*4.;
        float dist=abs(h+slope*z);
        float falloff=.055+z*.008;
        mist+=exp(-dist/falloff)*.067;
      }
      density=max(0.,density+mist);
      vec3 tint=mix(vec3(.31,.45,.68),vec3(1.,.833,.618),
           .46+.26*cos(.94*r)+.12*sin(3.821*r)+.14*tanh(uv.x*4.-2.));
      tint+=vec3(.29,.21,.111)*max(0.,thread);
      color=vec4(tint*density,density);
    }
  `;

  const iceVertex=camera+`
    layout(location=0) in vec3 corner;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec4 center;
    layout(location=3) in vec4 spin;
    out vec3 local;
    out vec3 surface;
    out vec3 viewDir;
    flat out vec3 sun;
    flat out vec3 blue;
    flat out vec3 style;
    void main(){
      float a=spin.x+spin.z*(eye.w+eye.z*.16);
      mat2 y=rot(a),x=rot(spin.y-.69*a);
      vec3 p=corner;
      p.xz=y*p.xz;p.yz=x*p.yz;
      vec3 world=center.xyz+center.w*p;
      vec3 cameraPoint=toCamera(world);
      local=corner;
      surface=normal;
      viewDir=eye.xyz-world;
      viewDir.yz=viewDir.yz*x;viewDir.xz=viewDir.xz*y;
      sun=normalize(vec3(.74,.45,.19));
      sun.yz=sun.yz*x;sun.xz=sun.xz*y;
      blue=normalize(vec3(-.55,-.04,-.31));
      blue.yz=blue.yz*x;blue.xz=blue.xz*y;
      style=vec3(spin.w,center.w/max(.01,toCamera(center.xyz).z),cameraPoint.z);
      gl_Position=project(cameraPoint);
    }
  `;
  const iceFragment=`#version 300 es
    precision highp float;
    in vec3 local;
    in vec3 surface;
    in vec3 viewDir;
    flat in vec3 sun;
    flat in vec3 blue;
    flat in vec3 style;
    out vec4 color;
    float rand(vec3 p){
      p=fract(p*vec3(.1031,.1030,.0973));
      p+=dot(p,p.yxz+33.33);
      return fract((p.x+p.y)*p.z);
    }
    float veins(vec3 p){
      vec3 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
      return mix(
        mix(mix(rand(i),rand(i+vec3(1,0,0)),u.x),
            mix(rand(i+vec3(0,1,0)),rand(i+vec3(1,1,0)),u.x),u.y),
        mix(mix(rand(i+vec3(0,0,1)),rand(i+vec3(1,0,1)),u.x),
            mix(rand(i+vec3(0,1,1)),rand(i+vec3(1,1,1)),u.x),u.y),u.z);
    }
    void main(){
      vec3 n=normalize(surface),v=normalize(viewDir);
      vec3 radial=normalize(local);
      float detail=smoothstep(.006,.045,style.y);
      vec3 shade=n;
      float crystal=.7;
      float splits=0.;
      if(detail>.002){
        vec3 p=local+style.x;
        float a=veins(p*5.8);
        float b=veins(p*18.4+.9*a);
        float c=veins(p*51.+.7*b);
        float d=veins(p*112.);
        vec3 grad=vec3(b-a,c-b,d-c);
        shade=normalize(n+detail*grad*.44);
        crystal=.14+.66*a+.39*b+.28*c+.22*d;
        float fracture=abs(sin(dot(p,vec3(3.61,7.85,2.3))+a*2.31+b*.62));
        splits=(1.-smoothstep(.0,.137,fracture))*detail;
      }
      float warm=clamp(dot(shade,sun),0.,1.);
      float light=dot(radial,sun);
      float cool=max(0.,dot(shade,blue));
      float fres=pow(1.-clamp(dot(n,v),0.,1.),2.3);
      float scatter=clamp(.55+.38*light+.14*warm,0.,1.);
      float glint=pow(max(0.,dot(normalize(sun+v),shade)),18.);
      float spark=pow(max(0.,dot(normalize(blue+v),shade)),27.);
      vec3 gold=mix(vec3(.75,.66,.56),vec3(1.,.804,.557),style.x);
      vec3 cyan=vec3(.171,.311,.48);
      vec3 lit=(gold*warm*.69+cyan*(cool*.58+.24)+vec3(.14,.18,.22)*scatter)*crystal;
      lit+=vec3(.31,.56,.95)*(.49*spark+.212*fres+.076*splits);
      lit+=vec3(1.,.875,.72)*(.36*glint+glint*glint+.44*fres*warm+.16*splits);
      lit=mix(lit,vec3(.48,.609,.745),smoothstep(3.,18.,style.z)*.5);
      color=vec4(lit,1.);
    }
  `;
  // Each mote has independent depth. Extrusion follows the camera velocity,
  // preserving a detailed point cloud when the scroll wheel comes to rest.
  const gritVertex=camera+`
    layout(location=0) in vec4 mote;
    layout(location=1) in vec2 sparkle;
    out vec2 coord;
    flat out vec4 tone;
    flat out float lengthRatio;
    void main(){
      vec3 point=mote.xyz;
      point.y+=sin(eye.w*.46+sparkle.x*31.)*.0017;
      vec3 center=toCamera(point);
      if(center.z<.042){gl_Position=vec4(2.,0.,0.,1.);return;}
      float h=screen.y;
      float size=mote.w*h/center.z;
      float nearDefocus=1.-smoothstep(.13,.69,center.z);
      float defocus=nearDefocus*min(9.,.012*h);
      float diameter=clamp(size+defocus,1.29,.112*h);
      vec3 drift=vec3(.05,-.26,1.);
      drift.yz=rot(-lens.x)*drift.yz;
      drift.xy=rot(lens.y)*drift.xy;
      vec2 dir=center.xy/center.z-drift.xy;
      float speed=lens.w*min(.069*h,length(dir)*.026*h/center.z);
      vec2 tangent=normalize(dir+vec2(.0001));
      vec2 side=vec2(-tangent.y,tangent.x);
      vec2 corner=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;
      vec2 shift=(tangent*corner.x*(diameter+speed)+side*corner.y*diameter)/screen;
      gl_Position=project(center);
      gl_Position.xy+=shift*gl_Position.w;
      coord=corner;
      lengthRatio=(diameter+speed)/diameter;
      float a=min(1.,size/(1.04+.51*defocus))*(.44+.52*sparkle.y);
      a*=smoothstep(.04,.17,center.z)/sqrt(lengthRatio);
      float twinkle=pow(max(0.,sin(sparkle.y*798.+eye.w*1.88)),7.);
      vec3 tint=mix(vec3(.52,.746,1.),vec3(1.,.781,.548),sparkle.x);
      tone=vec4(tint*(.77+twinkle*.85),a);
    }
  `;
  const gritFragment=`#version 300 es
    precision highp float;
    in vec2 coord;
    flat in vec4 tone;
    flat in float lengthRatio;
    out vec4 color;
    void main(){
      vec2 p=vec2(max(0.,(abs(coord.x)-1.)*lengthRatio+1.),coord.y);
      float r2=dot(p,p);
      float a=(1.-smoothstep(.012,1.,r2))*tone.a;
      color=vec4(tone.rgb*a,a);
    }
  `;
  const finish=camera+`
    uniform sampler2D image;
    uniform highp sampler2D distanceMap;
    out vec4 color;
    void main(){
      vec2 uv=gl_FragCoord.xy/screen;
      vec4 sharp=texture(image,uv);
      float depth=texture(distanceMap,uv).x;
      vec3 drift=vec3(.05,-.26,1.);
      drift.yz=rot(-lens.x)*drift.yz;
      drift.xy=rot(lens.y)*drift.xy;
      vec2 direction=uv-.5-drift.xy*lens.z*screen.y/screen;
      // Probe both sides of the shutter path so fast ice softens beyond
      // the silhouette instead of smearing only within its hard outline.
      vec2 reach=direction*lens.w*.031;
      vec2 pixels=1.15/screen;
      for(int k=0;k<2;k++){
        vec2 delta=k==0 ? reach*.27+pixels : reach;
        depth=min(depth,min(texture(distanceMap,uv-delta).x,texture(distanceMap,uv+delta).x));
      }
      float z=.019/max(1.e-5,1.-depth);
      float diameter=(1.-smoothstep(.14,.96,z))*.0061;
      vec2 shutter=direction*min(.076,.035*lens.w/z);
      if(z<8.){
        vec4 accum=vec4(0.);
        for(int i=0;i<12;i++){
          float f=float(i)-5.5;
          vec2 offset=vec2(sin(f*2.4),cos(f*2.4))*(diameter*screen.y+.294)/screen;
          accum+=texture(image,uv+offset+f*.081*shutter);
        }
        sharp=accum/12.;
      }
      color=sharp;
    }
  `;
  function link(gl,vert,frag){
    const id=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
      const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(id,s);gl.deleteShader(s);
    }
    gl.linkProgram(id);
    if(!gl.getProgramParameter(id,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(id));
    const pass={id};
    for(const key of ['eye','lens','screen','image','distanceMap'])pass[key]=gl.getUniformLocation(id,key);
    return pass;
  }
  function unit(x,y,z){
    const d=Math.hypot(x,y,z)||1;
    return [x/d,y/d,z/d];
  }
  // Chipped ice grains. Start with a subdivided octahedron, intersect it
  // with fracture planes, then weather the facets and compute smooth normals.
  function chip(level,random){
    const points=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
    let faces=[0,2,4,2,1,4,1,3,4,3,0,4,2,0,5,1,2,5,3,1,5,0,3,5];
    for(let step=0;step<level;step++){
      const map=new Map(),next=[];
      function split(a,b){
        const key=Math.min(a,b)*2048+Math.max(a,b);
        if(map.has(key))return map.get(key);
        const p=points[a],q=points[b],index=points.length;
        points.push(unit(p[0]+q[0],p[1]+q[1],p[2]+q[2]));
        map.set(key,index);return index;
      }
      for(let i=0;i<faces.length;i+=3){
        const a=faces[i],b=faces[i+1],c=faces[i+2];
        const x=split(a,b),y=split(b,c),z=split(c,a);
        next.push(a,x,z,b,y,x,c,z,y,x,y,z);
      }
      faces=next;
    }
    const planes=Array.from({length:19},()=>[...unit(random()-.5,random()-.5,random()-.5),.54+.5*random()]);
    const data=new Float32Array(points.length*6);
    const scale=[1.04+.24*random(),.57+.37*random(),.85+.22*random()];
    for(let i=0;i<points.length;i++){
      const p=points[i];
      let radius=1.;
      for(const cut of planes){
        const d=p[0]*cut[0]+p[1]*cut[1]+p[2]*cut[2];
        if(d>0)radius=Math.min(radius,cut[3]/d);
      }
      radius+=.046*Math.sin(p[0]*11+p[1]*3.11)*Math.cos(p[2]*7)+.041*(random()-.5);
      for(let k=0;k<3;k++)data[6*i+k]=radius*p[k]*scale[k];
    }
    // Reversed winding in eye space since positive Z is forward.
    for(let i=0;i<faces.length;i+=3){
      const a=faces[i]*6,b=faces[i+1]*6,c=faces[i+2]*6;
      const x=data[b]-data[a],y=data[b+1]-data[a+1],z=data[b+2]-data[a+2];
      const u=data[c]-data[a],v=data[c+1]-data[a+1],w=data[c+2]-data[a+2];
      const n=unit(y*w-z*v,z*u-x*w,x*v-y*u);
      for(const k of [a,b,c])for(let j=0;j<3;j++)data[k+j+3]+=n[j];
      [faces[i+1],faces[i+2]]=[faces[i+2],faces[i+1]];
    }
    return {data,indices:new Uint16Array(faces)};
  }
  function build(gl){
    let seed=5743;
    const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    const spin=()=>[6.28*random(),6.28*random(),(random()-.5)*.59,random()];
    const groups=[],near=[
      [-1.02,.144,-.41,.196],[.506,.136,-.265,.14],[-.33,-.133,.36,.088],
      [.69,.027,1.49,.128],[-.764,-.119,2.41,.18],[1.04,-.29,3.224,.223],
      [-1.37,.193,4.75,.156],[.59,.112,4.96,.095]
    ].map(a=>[...a,...spin()]);
    const mid=Array.from({length:6},()=>[]),far=Array.from({length:5},()=>[]),bits=[];
    for(let i=0;i<40000;i++){
      const close=i<16500;
      const x=(random()-.5)*(close?7.4:31);
      const z=-4.6+random()*(close?10:21);
      const r=Math.hypot(x+19,z+78)-80.28;
      if(Math.abs(r-.36)<.367||Math.abs(r-4.52)<.273||Math.abs(r-8.07)<.41)continue;
      const scatter=random();
      const y=(random()+random()+random()-1.5)*(.048+.084*random()+.73*scatter**8);
      if(Math.abs(x)<.104&&Math.abs(z)<1.73)continue;
      const tint=.42+.28*Math.cos(r*.94)+.28*(random()-.5);
      if(i%14===0){
        const larger=i%126===0;
        const size=larger?.029+.043*random()**2:.004+.024*random()**3;
        if(Math.abs(x)<.28&&Math.abs(z)<2.3&&size>.018)continue;
        const group=larger?mid:far;
        group[(i/(larger?126:14))%group.length].push(x,y,z,size,...spin());
      }else bits.push(x,y,z,.0014+.0091*random()**4,tint,random());
    }
    // The local gap has a few lifted grains displaced from the ring plane.
    // None sit on the trajectory of the orange traveller.
    for(let i=0;i<1450;i++){
      const a=random()*Math.PI*2,d=.17+.97*random();
      bits.push(d*Math.cos(a),d*.55*Math.sin(a),random()*2.82-1.01,
        .00072+.004*random()**4,.38+.38*random(),random());
    }
    function upload(data,target=gl.ARRAY_BUFFER){
      gl.bindBuffer(target,gl.createBuffer());gl.bufferData(target,data,gl.STATIC_DRAW);
    }
    function attribute(index,size,stride,offset,divisor=0){
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index,size,gl.FLOAT,false,4*stride,4*offset);gl.vertexAttribDivisor(index,divisor);
    }
    for(const [level,items] of [[4,near],[2,mid],[1,far]]){
      for(const list of items){
        const vao=gl.createVertexArray(),geo=chip(level,random);
        gl.bindVertexArray(vao);
        upload(geo.data);attribute(0,3,6,0);attribute(1,3,6,3);
        upload(geo.indices,gl.ELEMENT_ARRAY_BUFFER);
        upload(new Float32Array(list));attribute(2,4,8,0,1);attribute(3,4,8,4,1);
        groups.push({vao,count:geo.indices.length,instances:list.length/8});
      }
    }
    const flakes=gl.createVertexArray();
    gl.bindVertexArray(flakes);upload(new Float32Array(bits));
    attribute(0,4,6,0,1);attribute(1,2,6,4,1);
    gl.bindVertexArray(null);
    return {groups,flakes,count:bits.length/6,
      haze:link(gl,triangle,bands), ice:link(gl,iceVertex,iceFragment),
      bits:link(gl,gritVertex,gritFragment), post:link(gl,triangle,finish),
      target:gl.createFramebuffer(),light:gl.createTexture(),depth:gl.createTexture()};
  }

  window.createRingPass=canvas=>{
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true,stencil:false});
    if(!gl)return null;
    let state=build(gl),lastW=0,lastH=0;
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();state=null});
    canvas.addEventListener('webglcontextrestored',()=>{state=build(gl);lastW=lastH=0});
    function resize(w,h,dpr=1){
      const scale=Math.min(dpr,Math.sqrt(1500000/(w*h)));
      const W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale));
      if(canvas.width!==W)canvas.width=W;
      if(canvas.height!==H)canvas.height=H;
    }
    function allocate(w,h){
      if(w===lastW&&h===lastH)return;
      const {light,depth}=state;
      const tex=gl.TEXTURE_2D;
      gl.activeTexture(gl.TEXTURE0);
      for(const img of [light,depth]){
        const z=img===depth;
        const filter=z?gl.NEAREST:gl.LINEAR;
        gl.bindTexture(tex,img);
        gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,filter);
        gl.texParameteri(tex,gl.TEXTURE_MAG_FILTER,filter);
        gl.texParameteri(tex,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(tex,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.texImage2D(tex,0,z?gl.DEPTH_COMPONENT24:gl.RGBA8,w,h,0,
          z?gl.DEPTH_COMPONENT:gl.RGBA,z?gl.UNSIGNED_INT:gl.UNSIGNED_BYTE,null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,z?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0,tex,img,0);
      }
      gl.bindTexture(tex,null);lastW=w;lastH=h;
    }
    function draw(progress,time,mx=0,my=0,speed=0){
      if(!state||gl.isContextLost())return;
      const {width:w,height:h}=canvas;
      const {haze,ice,bits,post,target,groups,flakes,light,depth,count}=state;
      const u=2*progress-1;
      const x=.19*u+.095*Math.sin(2.5*u)+.048*mx;
      const y=-1.9*u*(.57+.43*u*u)+.036*my*Math.min(1,Math.abs(u)*3.);
      const z=5.1*u;
      const pitch=Math.atan(y/4.6);
      const roll=.27+.064*mx+.021*my+.073*Math.sin(u*2.5);
      function use(p){
        gl.useProgram(p.id);gl.uniform2f(p.screen,w,h);
        gl.uniform4f(p.eye,x,y,z,time);gl.uniform4f(p.lens,pitch,roll,.828,speed);
      }
      gl.viewport(0,0,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,target);allocate(w,h);
      gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.bindVertexArray(null);use(haze);gl.drawArrays(gl.TRIANGLES,0,3);
      gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);use(ice);
      for(const obj of groups){
        gl.bindVertexArray(obj.vao);
        gl.drawElementsInstanced(gl.TRIANGLES,obj.count,gl.UNSIGNED_SHORT,0,obj.instances);
      }
      gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);gl.bindVertexArray(flakes);use(bits);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count);
      gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
      gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,light);
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,depth);
      use(post);gl.uniform1i(post.image,0);gl.uniform1i(post.distanceMap,1);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D,null);
    }
    return {resize,draw};
  };
})();
