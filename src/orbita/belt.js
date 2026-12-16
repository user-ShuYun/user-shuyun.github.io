(() => {
  'use strict';
  const camera = `#version 300 es
    precision highp float;
    uniform vec4 flight; // camera travel, time, parallax
    uniform vec2 screen;
    uniform vec4 orbit; // axis projected into view, inclination, inverse scale
    uniform vec2 origin;
    uniform vec3 lens; // focal-scaled bank (cos, sin) and particle magnification
    float exposure=1.;
    float approach=1.;
    vec3 view(vec3 p) {
      if(orbit.w>0.) {
        // The same rocks that cross the foreground recede into the outer
        // orbit. Use the seeded cloud's three independent coordinates for
        // longitude, orbital radius, and distance from the disc midplane.
        float pull=flight.x;
        float height=p.y-.175*p.x+.067;
        float freeOrbit=1.-smoothstep(.18,.91,pull);
        float radius=1.108+.012*(p.z-6.6)+.022*height;
        float phase=.32*p.x+2.4*p.z+.009*flight.y*pow(1.108/radius,1.5)
                    +(.386-.775*pull)*freeOrbit;
        vec2 direction=vec2(cos(phase),-sin(phase));
        float front=smoothstep(-.44,.52,-direction.y);
        float farSide=smoothstep(.33,.73,pull);
        float clump=.78+.15*sin(8.*phase+1.4)+.07*sin(21.*phase);
        exposure=clump*mix(front,1.,farSide);
        approach=freeOrbit*front;
        float distance=orbit.w*(1.+direction.y*.125*freeOrbit);
        vec2 ring=radius*direction*vec2(1.,orbit.z);
        ring.y+=height*mix(.011,.121,freeOrbit);
        vec2 position=mat2(orbit.xy,-orbit.y,orbit.x)*ring;
        return vec3(position+origin*distance,-distance);
      }
      float aspect=screen.x/screen.y;
      p.z=flight.x-p.z;
      p.xy-=flight.zw*vec2(.062,.047);
      p.xy+=vec2(.037*sin(2.51*flight.x),.042*cos(2.03*flight.x));
      p.x*=min(1.,.68*aspect);
      return p;
    }
    vec4 project(vec3 p) {
      float z=-p.z;
      // Bank before correcting for aspect so rocks stay round in portrait.
      vec2 xy=mat2(lens.xy,-lens.y,lens.x)*p.xy;
      return vec4(1.83*xy*vec2(screen.y/screen.x,1.),z-.016,z);
    }
  `;
  const rockVertex = camera + `
    layout(location=0) in vec3 vertex;
    layout(location=1) in vec4 surface;
    layout(location=2) in vec4 body;
    layout(location=3) in vec4 spin;
    out vec3 local;
    out vec3 normal;
    out vec3 eye;
    flat out vec3 key;
    flat out vec3 fill;
    out vec3 shade;
    mat2 rot(float a) {
      float c=cos(a),s=sin(a);
      return mat2(c,s,-s,c);
    }
    void main() {
      vec3 center=view(body.xyz);
      // Keep the leading boulders clear of the optical axis on narrow screens.
      float r=body.w*(orbit.w>0. ? exposure*(.006+.153*approach) : min(1.,.28+.54*screen.x/screen.y));
      float a=(flight.y+flight.x*1.65)*spin.z;
      mat2 y=rot(spin.x+a), x=rot(spin.y-.51*a);
      local=vertex;
      vec3 offset=vertex;
      offset.xz=y*offset.xz; offset.yz=x*offset.yz;
      normal=surface.xyz;
      vec3 world=center+r*offset;
      eye=-world;
      eye.yz=eye.yz*x; eye.xz=eye.xz*y;
      key=orbit.w>0. ? normalize(vec3(origin-center.xy/(-center.z),.27)) : normalize(vec3(-.83,.55,.23));
      key.yz=key.yz*x; key.xz=key.xz*y;
      fill=normalize(vec3(.72,.14,-.68));
      fill.yz=fill.yz*x; fill.xz=fill.xz*y;
      shade=vec3(surface.w,spin.w,smoothstep(.002,.022,r/max(.03,-center.z)));
      gl_Position=project(world);
    }
  `;
  const rockFragment = `#version 300 es
    precision highp float;
    uniform highp sampler3D grains;
    uniform vec4 orbit;
    in vec3 local;
    in vec3 normal;
    in vec3 eye;
    flat in vec3 key;
    flat in vec3 fill;
    in vec3 shade;
    out vec4 outColor;
    void main() {
      vec3 n=normalize(normal), v=normalize(eye);
      float detail=shade.z;
      float tint=shade.y;
      float bed=1.;
      if(detail>.001) {
        // Object-space slopes stay attached to the spinning stone. Each mip
        // level averages both roughness and relief for the distant fragments.
        vec4 g=texture(grains,.25*local)-.5;
        vec4 m=texture(grains,.98*local+.024*g.gba)-.5;
        vec4 f=texture(grains,3.82*local+.019*m.gba)-.5;
        vec4 s=texture(grains,13.3*local+.015*f.gba)-.5;
        vec3 grad=1.23*g.gba+1.53*m.gba+1.8*f.gba+1.48*s.gba;
        n=normalize(n-detail*(grad-n*dot(n,grad)));
        bed=clamp(.94+.76*g.r+.5*m.r+.55*f.r+.55*s.r,.3,1.45);
      }
      float incidence=max(0.,dot(n,key));
      float visibility=smoothstep(-.42,.08,dot(normalize(local),key));
      float rim=pow(1.-max(0.,clamp(dot(n,v),0.,1.)),2.8);
      float diffuse=pow(incidence,.72)*visibility;
      float bounce=.155*max(0.,dot(n,fill))*(.4+rim);
      vec3 sunlight=mix(vec3(.55,.527,.503),vec3(.84,.674,.498),tint);
      vec3 color=bed*shade.x*(sunlight*diffuse+vec3(.018,.024,.038)+vec3(.63,.79,1.)*bounce);
      color+=vec3(.078,.074,.069)*(1.-detail);
      color+=vec3(1.,.85,.61)*pow(max(0.,dot(n,normalize(key+v))),12.)*.082*visibility;
      if(orbit.w>0.) {
        float sheen=pow(max(0.,dot(n,normalize(key+v))),36.);
        float frost=.072+.22*rim+.45*sheen+.115*diffuse;
        color=color*vec3(.79,.93,1.15)+vec3(.50,.68,.94)*frost;
      }
      outColor=vec4(color,1.);
    }
  `;
  const dustVertex = camera + `
    layout(location=0) in vec4 particle;
    out float intensity;
    void main(){
      vec3 center=view(particle.xyz);
      float size=particle.w*screen.y*lens.z*(orbit.w>0. ? .947+.142*approach : 1.)/max(.01,-center.z);
      gl_Position=project(center);
      gl_PointSize=clamp(size,1.,3.25);
      intensity=min(1.,size)*(.18+particle.w*106.);
      if(orbit.w>0.)intensity*=exposure*(.725+.29*pow(.5+.5*cos(particle.y*157.+flight.y*1.55),5.));
    }
  `;
  const dustFragment = `#version 300 es
    precision highp float;
    uniform vec4 orbit;
    in float intensity;
    out vec4 outColor;
    void main(){
      float a=(1.-smoothstep(.08,.52,length(gl_PointCoord-.5)))*intensity;
      vec3 hue=orbit.w>0.?vec3(.72,.84,1.):vec3(.91,.78,.66);
      outColor=vec4(hue*a,a);
    }
  `;

  function program(gl,vs,fs){
    const id=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const s=gl.createShader(type);
      gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(id,s);gl.deleteShader(s);
    }
    gl.linkProgram(id);
    if(!gl.getProgramParameter(id,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(id));
    const p={id};
    for(const name of ['flight','screen','orbit','origin','lens'])p[name]=gl.getUniformLocation(id,name);
    return p;
  }
  function unit(x,y,z){
    const r=Math.sqrt(x*x+y*y+z*z);
    return [x/r,y/r,z/r];
  }
  // Shared geodesic topology. Every prototype below then gets its own cuts,
  // weathering and excavated bowls, including their raised ejecta rims.
  function sphere(level){
    const g=(1+Math.sqrt(5))*.5;
    const points=[[-1,g,0],[1,g,0],[-1,-g,0],[1,-g,0],[0,-1,g],[0,1,g],
      [0,-1,-g],[0,1,-g],[g,0,-1],[g,0,1],[-g,0,-1],[-g,0,1]].map(p=>unit(...p));
    let faces=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,
      3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];
    for(let k=0;k<level;k++){
      const next=[],midpoints=new Map();
      function split(i,j){
        const id=Math.min(i,j)*65536+Math.max(i,j);
        if(midpoints.has(id))return midpoints.get(id);
        const a=points[i],b=points[j],n=points.length;
        points.push(unit(a[0]+b[0],a[1]+b[1],a[2]+b[2]));
        midpoints.set(id,n);
        return n;
      }
      for(let i=0;i<faces.length;i+=3){
        const a=faces[i],b=faces[i+1],c=faces[i+2];
        const d=split(a,b),e=split(b,c),f=split(c,a);
        next.push(a,d,f,b,e,d,c,f,e,d,e,f);
      }
      faces=next;
    }
    return {points,faces:new Uint16Array(faces)};
  }
  function boulder(shape,random,noise,fine){
    const direction=()=>unit(random()-.5,random()-.5,random()-.5);
    const planes=Array.from({length:12},()=>[...direction(),.69+random()*.31]);
    const pits=Array.from({length:fine?48:3},(_,i)=>[...direction(),1/(.07+(.36/(1+.16*i))*random())]);
    const {points,faces}=shape,verts=new Float32Array(7*points.length);
    const seed=32*random(),w=.85+random()*.45,h=.63+random()*.34;
    for(let i=0;i<points.length;i++){
      const [x,y,z]=points[i];
      let r=1.08;
      for(let j=0;j<planes.length;j++){
        const plane=planes[j],d=plane[0]*x+plane[1]*y+plane[2]*z;
        if(d>.53)r=Math.min(r,plane[3]/d);
      }
      const ridge=noise(x*3+seed,y*3,z*3);
      r+=ridge*.144+.07*noise(x*7,y*7+seed,z*7);
      let occ=1.;
      if(fine){
        const rubble=noise(x*17,y*17,z*17+seed);
        r+=.043*rubble+.019*noise(x*33+seed,y*33,z*33);
        occ+=.14*rubble;
      }
      for(let j=0;j<pits.length;j++){
        const pit=pits[j],d=pit[3];
        const d2=(2-2*(x*pit[0]+y*pit[1]+z*pit[2]))*d*d;
        if(d2>1.9)continue;
        const p=Math.sqrt(Math.max(0,d2))+.064*ridge;
        const cut=Math.max(0,1-p*p),rim=Math.max(0,1-4.8*Math.abs(p-1));
        r+=(.145*rim-.41*cut)/d;
        occ*=1-.58*cut;
      }
      const j=7*i;
      verts[j]=w*r*x;verts[j+1]=h*r*y;verts[j+2]=r*z;verts[j+6]=occ;
    }
    for(let i=0;i<faces.length;i+=3){
      const a=7*faces[i],b=7*faces[i+1],c=7*faces[i+2];
      const x=verts[b]-verts[a],y=verts[b+1]-verts[a+1],z=verts[b+2]-verts[a+2];
      const u=verts[c]-verts[a],v=verts[c+1]-verts[a+1],l=verts[c+2]-verts[a+2];
      for(const j of [a,b,c]){
        verts[j+3]+=y*l-z*v;verts[j+4]+=z*u-x*l;verts[j+5]+=x*v-y*u;
      }
    }
    for(let j=0;j<verts.length;j+=7){
      const inv=1/Math.hypot(verts[j+3],verts[j+4],verts[j+5]);
      verts[j+3]*=inv;verts[j+4]*=inv;verts[j+5]*=inv;
    }
    return verts;
  }

  function build(gl){
    let seed=11717;
    const random=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
    const lattice=Float32Array.from({length:32768},()=>random()*2-1);
    const sample=(x,y,z)=>lattice[(x&31)+((y&31)<<5)+((z&31)<<10)];
    const mix=(x,y,t)=>x+t*(y-x);
    function noise(x,y,z){
      const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
      const u=x-i,v=y-j,w=z-k;
      return mix(mix(mix(sample(i,j,k),sample(i+1,j,k),u),mix(sample(i,j+1,k),sample(i+1,j+1,k),u),v),
        mix(mix(sample(i,j,k+1),sample(i+1,j,k+1),u),mix(sample(i,j+1,k+1),sample(i+1,j+1,k+1),u),v),w);
    }
    const haze=program(gl,dustVertex,dustFragment);
    const rock=program(gl,rockVertex,rockFragment);
    gl.bindTexture(gl.TEXTURE_3D,gl.createTexture());
    const row=64*4,slice=64*row;
    const grit=new Uint8Array(64*slice);
    // Tile a scalar field in R, with its periodic gradient in GBA.
    for(let i=0;i<grit.length;i+=4)grit[i]=random()*256;
    function slope(i,stride){
      const mask=63*stride,base=i&~mask;
      return (255+grit[base|((i+stride)&mask)]-grit[base|((i-stride)&mask)])>>1;
    }
    for(let i=0;i<grit.length;i+=4){
      grit[i+1]=slope(i,4);grit[i+2]=slope(i,row);grit[i+3]=slope(i,slice);
    }
    gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,64,64,64,0,gl.RGBA,gl.UNSIGNED_BYTE,grit);
    gl.generateMipmap(gl.TEXTURE_3D);
    gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    function buffer(data,target=gl.ARRAY_BUFFER){
      gl.bindBuffer(target,gl.createBuffer());gl.bufferData(target,data,gl.STATIC_DRAW);
    }
    function attribute(id,n,stride,offset,step=0){
      gl.enableVertexAttribArray(id);
      gl.vertexAttribPointer(id,n,gl.FLOAT,false,stride*4,offset*4);gl.vertexAttribDivisor(id,step);
    }
    const small=Array.from({length:6},()=>[]),medium=Array.from({length:5},()=>[]);
    const near=[
      [-.62,-.06,2.48,.157], [.46,.187,3.16,.204],
      [-.345,-.237,3.88,.227], [.56,-.025,4.75,.122], [-.74,.288,4.97,.099]
    ].map(p=>[...p,random()*6,random()*6,(random()-.5)*.23,.2+.8*random()]);
    const bits=[];
    for(let i=0;i<13800;i++){
      const spread=random()*2-1;
      const x=(random()-.5)*19,z=1.6+random()*10;
      const y=x*.175-.067+(random()+random()+random()-1.5)*(.22+.92*spread*spread)+.095*Math.sin(z*2.7+x*.85);
      if(i<12200)bits.push(x,y,z,.0013+.0041*random()**3);
      else{
        const large=i>13570;
        const r=large ? .026+.052*random()**3 : .006+.02*random()**3;
        if(x*x+y*y<r*r*24&&z<5.4)continue;
        const group=large?medium:small;
        group[i%group.length].push(x,y,z,r,6*random(),6*random(),(random()-.5)*.44,random());
      }
    }
    const clouds=gl.createVertexArray();
    gl.bindVertexArray(clouds);
    buffer(new Float32Array(bits));attribute(0,4,4,0);
    const groups=[];
    for(const [level,instances] of [[4,near],[2,medium],[1,small]]){
      const shape=sphere(level);
      for(const bodies of instances){
        const vao=gl.createVertexArray();
        gl.bindVertexArray(vao);
        buffer(boulder(shape,random,noise,level===4));
        attribute(0,3,7,0);attribute(1,4,7,3);
        buffer(shape.faces,gl.ELEMENT_ARRAY_BUFFER);
        buffer(new Float32Array(bodies));
        attribute(2,4,8,0,1);attribute(3,4,8,4,1);
        groups.push({vao,count:shape.faces.length,instances:bodies.length/8});
      }
    }
    gl.bindVertexArray(null);
    return {haze,rock,groups,clouds,points:bits.length/4};
  }
  window.createBelt=canvas=>{
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true,stencil:false});
    if(!gl)return null;
    let state=build(gl);
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();state=null});
    canvas.addEventListener('webglcontextrestored',()=>{state=build(gl)});
    function resize(w,h,dpr=1){
      const density=Math.min(dpr,Math.sqrt(1500000/(w*h)));
      const W=Math.max(1,Math.round(w*density)),H=Math.max(1,Math.round(h*density));
      if(canvas.width!==W)canvas.width=W;
      if(canvas.height!==H)canvas.height=H;
    }
    function draw(progress,time,mx=0,my=0,kuiper,frame){
      if(!state||gl.isContextLost())return;
      const {width,height}=canvas;
      const {haze,rock,groups,clouds,points}=state;
      // The system view already includes the camera bank and focal length.
      const focal=kuiper?1:(frame?.focal??1),roll=kuiper?0:(frame?.roll??0);
      const lensX=focal*Math.cos(roll),lensY=focal*Math.sin(roll);
      let angle=0,tilt=0,depth=0,cx=0,cy=0;
      if(kuiper){
        // Convert the shared top-left canvas coordinates to Y-up view space.
        angle=-kuiper.angle;
        tilt=kuiper.tilt;
        depth=.915/kuiper.radius;
        cx=(kuiper.x-.5)*(width/height)/.915;
        cy=(.5-kuiper.y)/.915;
      }
      function use(p){
        gl.useProgram(p.id);
        gl.uniform2f(p.screen,width,height);
        gl.uniform3f(p.lens,lensX,lensY,focal);
        gl.uniform4f(p.orbit,Math.cos(angle),Math.sin(angle),tilt,depth);
        gl.uniform2f(p.origin,cx,cy);
        gl.uniform4f(p.flight,kuiper?progress:progress*5,time,mx,my);
      }
      gl.viewport(0,0,width,height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
      use(rock);
      for(const g of groups){
        gl.bindVertexArray(g.vao);
        gl.drawElementsInstanced(gl.TRIANGLES,g.count,gl.UNSIGNED_SHORT,0,g.instances);
      }
      gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      use(haze);gl.bindVertexArray(clouds);gl.drawArrays(gl.POINTS,0,points);
      gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);
    }
    return {resize,draw};
  };
})();
