(() => {
  'use strict';

  const triangle = `#version 300 es
out vec2 uv;
void main() {
  uv=vec2((gl_VertexID << 1) & 2,gl_VertexID & 2);
  gl_Position=vec4(uv*2.-1.,0.,1.);
}`;
  const bake = `#version 300 es
precision highp float;
uniform sampler2D noiseTile;
in vec2 uv;
out vec4 field;

mat2 rotation(float a) { return mat2(cos(a),-sin(a),sin(a),cos(a)); }
vec4 noise(vec2 p) { return textureLod(noiseTile, p * (1. / 256.), 0.) - .5; }
float sq(float x) { return x * x; }

void main() {
  vec2 p = (uv - .5) * 2.72;
  float r = length(p);
  if (r > 1.35) { field=vec4(0.); return; }

  // Untwist the disk into an arm-aligned coordinate system. Use one family
  // of eddies in the sky plane and another sheared by differential rotation.
  vec4 swell = noise(4.01*p + vec2(87., 33.));
  vec4 billow = noise(9.63*p - vec2(2., 29.) + swell.xy*.73);
  vec2 bend = p + (.054*swell.xy + .018*billow.zw)*(.61 + r*.92);
  float t = 3.8 * log(1. + 5.4*length(bend)) - 4.1;
  vec2 south = rotation(t) * bend;
  vec4 kelvin = noise(7.2*south + 9.07*p);
  vec4 turbulence = noise(19.4*p + kelvin.ba + swell.ba);
  vec2 q = p + (.042*swell.xy + .018*billow.zw + .011*turbulence.yz + .004*kelvin.zw);
  float radius = length(q);
  float turn = 3.8 * log(1. + 5.4*radius) - 4.1;
  vec2 flow = rotation(turn) * q;

  vec4 wisp = noise(11.3*flow + vec2(-17.,42.) + 1.2*kelvin.xy);
  vec4 knot = noise(22.6*flow + 24.*p + wisp.yz + 1.7*kelvin.zw);
  vec4 filigree = noise(43.*flow - 31.*p + 1.25*knot.xy);
  vec4 branch = noise(76.*flow + 83.*p + filigree.zw);
  vec4 froth = noise(175.*p + 1.13*branch.xy);
  vec4 fine = noise(364.5*p + 1.2*froth.zw);
  vec4 speck = noise(793.2*p);
  vec4 clump = .85*kelvin + .69*wisp + .56*knot + .41*filigree + .35*branch +
               .30*froth + .26*fine + .24*speck;
  vec4 lace = .45*wisp + .88*knot + .71*filigree + .49*branch +
              .39*froth + .29*fine + .21*speck;

  // Two broad arms split into spurs. Dust is densest on the inner,
  // compressed edge. Its extinction is stored separately from emissivity.
  float width = .082 + .38*radius;
  float edge = flow.y / width + (.18*wisp.x + .125*lace.x);
  float interior = edge * sign(flow.x);
  float primary = exp(-.57 * sq(edge));
  vec2 spur = rotation(turn*1.28 - 2.02 + .48*swell.y) * q;
  float spurAxis = (spur.y / width) + .32*kelvin.b + .23*lace.a;
  float spurLight = exp(-1.43*sq(spurAxis)) * (.66 + .81*billow.g);
  float arms = primary + spurLight + .23*exp(-1.1*sq(interior+1.81+.91*swell.r));
  float trace = .43*kelvin.z + .48*wisp.x + .35*knot.y + .19*filigree.r +
                .13*branch.x + .1*froth.x;
  float lane = exp(-5.3*sq(interior - .81 + trace)) +
              .71*exp(-9.8*sq(interior - .33 + trace*.82 + .49*billow.z)) +
              .44*exp(-8.8*sq(spurAxis - .28 + trace*.81));

  float taper = 1.-smoothstep(.47, 1.295, r-.12*swell.w-.087*billow.b-.029*clump.x);
  float starBirth = .31*billow.x + .81*clump.b + .46*lace.b;
  float density = (.105 + arms) * taper * (.93 + .48*swell.z);
  float young = density * exp(1.4*starBirth - .22) * smoothstep(.027,.353,r);
  float nebula = density * smoothstep(.32,1.56,lace.g+.67*clump.g+.68*starBirth);
  float old = taper * (.48 + .51*arms) * exp(.38*clump.a) * exp(-2.7*r);
  float absorption = (.31*arms + .14 + 1.11*lane) * smoothstep(.002,.167,r)
                     * exp(.92*clump.x + .67*lace.x) * taper;
  // Finer filaments survive the camera's push into the central light.
  float strands = exp(-12.*sq(edge + .12 + .43*trace + .1*lace.z));
  absorption += .56*strands*exp(1.12*lace.x-10.*r)*smoothstep(.004,.04,r);
  field = vec4(sqrt(vec3(old,young,nebula)*vec3(.55,.19,.53)), 1.-exp(-absorption));
}`;
  const camera = `#version 300 es
precision highp float;
uniform sampler2D disk;
uniform vec4 scene;   // center x, y, radius in pixels, height
uniform vec4 orbit;   // phase, foreshortening, time, vertical projection
uniform vec2 hand;
uniform float width;
uniform float focus; // scale of light deflection within the galaxy
mat2 unroll(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}

// Model the central mass with a softened lens. Both the continuous
// stellar field and individual stars follow the same reversible mapping:
// sourceRadius² = b² * (1 - strength / (1 + b²)). The inner light
// remains continuous all the way to the origin.
const float strength = .49;
float inflow(float b2) {
  float falloff=1./(1.+.153*b2);
  return falloff*falloff*(3.48+.24*sin(.3*orbit.z)+.23*orbit.x+.065*cos(.72*orbit.z));
}
`;
  const cloud = camera + `
out vec4 color;
vec4 density(vec2 q, float phase, float spread) {
  vec2 sampleAt = unroll(phase)*q / 2.72 + .5;
  vec4 m = texture(disk,sampleAt,spread);
  return vec4(m.rgb * m.rgb * vec3(1.81818,5.263,1.8868),m.a);
}
void main(){
  vec2 pixel = vec2(gl_FragCoord.x, scene.w-gl_FragCoord.y);
  vec2 pos = (pixel-scene.xy)/scene.z;
  float b2=dot(pos,pos)/(focus*focus);
  float lens=sqrt(1.-strength/(1.+b2));
  vec2 p = unroll(-inflow(b2))*(pos*lens)/vec2(1.,orbit.y);
  float r = length(p);
  if(r>1.45) discard;

  // Ray intersections with the disk's midplane, far and near molecular
  // layers. The central light is scattered through these same dust lanes.
  float t = orbit.z;
  float phase = orbit.x + .021*t;
  float depth = orbit.w / orbit.y;
  vec2 slant = vec2(.002*sin(.15*t),.026*depth);
  vec4 back = density(p - slant*2.1,phase+.024,1.35);
  vec4 mid = density(p,phase,-.28);
  vec4 surface = density(p + slant*.48,phase-.024,-.09);
  vec4 glimmer = density(p + slant*1.4,phase-.038+.013*sin(2.6*r+ .15*t),.8);
  float veil = min(.98,.42*mid.a+.58*surface.a);
  float haze = length(pos / vec2(1.,.31+.69*orbit.y));

  float halo = exp(-3.95*haze);
  float haloLight = halo*.43 + .225*back.x + .321*mid.x;
  vec3 ivory = vec3(1.,.854,.732);
  vec3 lilac = vec3(.57,.44,.94);
  vec3 ice = vec3(.39,.755,1.);
  vec3 aged = mix(ivory,lilac,smoothstep(.23,.9,r));
  vec3 emission = aged * haloLight;
  emission += vec3(.38,.37,.7) * (.182*back.y+.13*glimmer.y);
  vec3 dust = vec3(.82,.94,.977)*veil;
  emission *= 1.-dust;
  float cool = clamp(.4 + glimmer.g*.26 + .29*sin(17.*p.x+8.*p.y),0.,1.);
  emission += mix(lilac,ice,cool) * (.39*mid.g + .17*surface.g) * (1.-.85*dust);
  emission += vec3(.99,.38,.66) * (.54*mid.b+.16*surface.b) * (1.-.76*dust);
  emission += vec3(.23,.30,.5) * glimmer.g * .136;
  emission += vec3(.17,.18,.3)*exp(-2.75*haze);
  // Light from unresolved stars brightens the bent arms. Extinction and
  // the density sampled on the front side keep the central detail visible.
  float radius = length(pos/vec2(1.,.39+.61*orbit.y))/focus;
  float bulge = exp(-1.59*radius) * (.61+1.03*surface.r+.14*back.r);
  vec3 starlight = mix(vec3(1.,.985,.968),ivory,smoothstep(0.,.87,radius));
  emission += starlight*bulge*(1.-.94*dust);
  float dither = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583715))))-.5;
  vec3 rgb = (1.-exp(-1.2*emission)) * (1.-smoothstep(1.14,1.42,r));
  rgb += (.004+.071*length(rgb))*dither;
  float alpha = min(1.,max(rgb.r,max(rgb.g,rgb.b)) + .53*veil*smoothstep(.15,.42,mid.r+mid.g));
  color = vec4(clamp(rgb,vec3(0.),vec3(alpha)),alpha);
}`;
  const starVertex = camera + `
layout(location=0) in vec4 seed;
uniform float pixelRatio;
uniform float population;
out vec4 radiance;
void main(){
  float theta=seed.x;
  float r=seed.y;
  float z=seed.z;
  float power=seed.w;
  float t=orbit.z;
  float wander = (fract(theta*79.1)-.35);
  // A co-rotating density wave and stars on differential orbits.
  float omega = .0185 + .006/(.094+r) + wander*.009;
  float local = theta + t * (omega-.021);
  vec2 n = vec2(cos(local),sin(local));
  vec4 m = textureLod(disk,.5+n*r/2.72,1.);
  vec2 pos = unroll(-orbit.x-.021*t)*(n*r);
  float distanceToEye = pos.y*orbit.w + orbit.y*z;
  pos.y = pos.y * orbit.y - z*orbit.w;
  vec2 d = hand-pos;
  float reach = max(0.,1.-length(d)*3.75);
  // Dust follows the pointer in a shallow whirl. Its orbital motion
  // continues even with a stationary cursor.
  float wake = reach*reach*(.43+.69*power);
  pos += (d*.33+vec2(-d.y,d.x)*(.5+.17*sin(1.4*t+theta)))*wake;
  float source2=dot(pos,pos)/(focus*focus);
  float k=source2+strength-1.;
  float b2=.5*(k+sqrt(k*k+4.*source2));
  pos=unroll(inflow(b2))*pos*inversesqrt(1.-strength/(1.+b2));
  float hot = smoothstep(.09,.66,r);
  float cold = clamp(hot + .29*wander,0.,1.);
  vec3 amber = vec3(1.,.885,.762);
  vec3 blue = mix(vec3(.76,.71,1.),vec3(.51,.86,1.),fract(theta*131.8));
  vec3 tint = mix(amber,blue,cold);
  if(wander<.06)tint=mix(tint,vec3(1.,.54,.61),smoothstep(.155,.285,m.b));
  if(power>.93)tint=mix(tint,vec3(.95),.41);
  float scintillation=.856 + .018*sin(t*(.72+.48*wander)+118.*theta);
  float energy=(.047+.46*m.g+.285*m.r+.18*m.b)*scintillation;
  energy*= (1.-m.a*(1.-smoothstep(-.021,.048,z)))*(.9+.34*distanceToEye);
  energy*= 1.+1.36*wake;
  energy*=.76+.24*smoothstep(0.,4.,b2);
  float s = pow(power,5.);
  float flare = smoothstep(.994,1.,power);
  float diameter = mix(2.3+2.7*s, 14.+16.*fract(theta*69.91), flare);
  // A moving subpixel Gaussian can light up one pixel, then miss all
  // four on the next frame. Widen its footprint while conserving flux.
  float size = max(1.5,diameter*pixelRatio);
  gl_PointSize = max(3.8,size);
  float coverage = size/gl_PointSize;
  energy *= coverage*coverage;
  // Ramp in the last group continuously as the camera approaches.
  energy *= smoothstep(-12000.,12000.,population-float(gl_VertexID));
  vec2 pixel = scene.xy + pos*scene.z;
  gl_Position=vec4((pixel/vec2(width,scene.w)*2.-1.) * vec2(1.,-1.),0.,1.);
  radiance = vec4(tint * energy * (.6 + 1.33*s + flare*5.),diameter);
}`;
  const starFragment = `#version 300 es
precision highp float;
in vec4 radiance;
out vec4 color;
void main(){
  vec2 pixel = (gl_PointCoord-.5);
  float d2 = dot(pixel,pixel);
  float point = exp(-22.*d2);
  if(radiance.a>5.){
    float dd=d2*radiance.a*radiance.a;
    point = 1.8*exp(-dd*1.22) + .24*exp(-dd*.081) + .037*exp(-13.*d2);
  }
  vec3 rgb = point*radiance.rgb;
  color = vec4(rgb, .6*max(rgb.r,max(rgb.g,rgb.b)));
}`;

  const options={antialias:false,depth:false,alpha:true,premultipliedAlpha:true};
  function makeRenderer(gl) {
    const program=orbitPrograms.take;
    let seed = 55726488;
    const random = () => ((seed = (Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    const sampler = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,sampler);
    const tile=new Uint8Array(256*256*4);
    for(let i=0;i<tile.length;i++)tile[i]=random()*256;
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,tile);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);

    // A single offscreen pass bakes the complex, domain-warped opacity
    // and emissivity fields. Motion and depth are evaluated every frame.
    const density = gl.createTexture();
    const size = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),1792);
    gl.bindTexture(gl.TEXTURE_2D,density);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    const target = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,density,0);
    gl.bindTexture(gl.TEXTURE_2D,sampler);
    gl.viewport(0,0,size,size);
    const form = program(gl,triangle,bake);
    gl.useProgram(form);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.deleteProgram(form);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.deleteFramebuffer(target);
    gl.bindTexture(gl.TEXTURE_2D,density);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.deleteTexture(sampler);

    const particles = 168000;
    const data = new Float32Array(4 * particles);
    for (let n = 0; n < particles; ++n) {
      const r = Math.sqrt(random()) * (0.67 + .63*random());
      data[4*n] = 2*Math.PI*random();
      data[4*n+1] = r;
      data[4*n+2] = (random()+random()+random()-1.5) * (.045+.19*random()**4);
      data[4*n+3] = random();
    }
    const points = gl.createVertexArray();
    gl.bindVertexArray(points);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);

    function pass(vs,fs) {
      const shader = program(gl,vs,fs);
      const uniform = key=>gl.getUniformLocation(shader,key);
      return {shader,scene:uniform('scene'),orbit:uniform('orbit'),hand:uniform('hand'),focus:uniform('focus'),
              width:uniform('width'),pixelRatio:uniform('pixelRatio'),population:uniform('population')};
    }
    const atmosphere = pass(triangle,cloud);
    const stars = pass(starVertex,starFragment);
    return {atmosphere, stars, particles, points};
  }

  window.createNebula = canvas => {
    const gl = canvas.getContext('webgl2',options);
    if (!gl) {
      // Keep the Canvas 2D version in motion on WebGL-disabled browsers.
      const fallback = window.createSpiral?.(canvas);
      if (!fallback) return null;
      return {
        resize:fallback.resize,
        draw(x,y,r,angle=0,tilt=.66,time=0){
          fallback.draw(x,y,r,angle+.021*time,tilt,1);
        }
      };
    }
    let state = makeRenderer(gl), ratio=1;
    canvas.addEventListener('webglcontextlost',e=>{ e.preventDefault(); state=null; });
    canvas.addEventListener('webglcontextrestored',()=>{ state=makeRenderer(gl); });

    function resize(w,h,dpr=1) {
      ratio=Math.min(dpr,Math.sqrt(2300000/(w*h)));
      const width=Math.round(w*ratio),height=Math.round(h*ratio);
      if(canvas.width!==width)canvas.width=width;
      if(canvas.height!==height)canvas.height=height;
      canvas.style.width=w+'px';
      canvas.style.height=h+'px';
    }
    function draw(cx,cy,r,angle=0,tilt=.66,time=0,mx=0,my=0) {
      if (!state) return;
      const {atmosphere, stars, particles, points} = state;
      const {width,height}=canvas;
      gl.viewport(0,0,width,height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if(r<=0)return;
      const slant=Math.sqrt(Math.max(0.,1.-tilt*tilt));
      const X=((mx+1)*.5*width/ratio-cx)/r;
      const Y=((my+1)*.5*height/ratio-cy)/r;
      const focus=Math.min(.078,.104*Math.min(width,height)/(r*ratio));
      function setView(pass){
        gl.useProgram(pass.shader);
        gl.uniform4f(pass.scene,cx*ratio,cy*ratio,r*ratio,height);
        gl.uniform4f(pass.orbit,angle,Math.max(.19,tilt),time,slant);
        gl.uniform1f(pass.focus,focus);
      }
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
      setView(atmosphere);
      gl.drawArrays(gl.TRIANGLES,0,3);

      gl.bindVertexArray(points);
      setView(stars);
      gl.uniform1f(stars.width,width);
      gl.uniform2f(stars.hand,X,Y);
      gl.uniform1f(stars.pixelRatio,ratio*Math.min(1.37,Math.max(.67,r/620)));
    const population=48000+.29*r*r;
    gl.uniform1f(stars.population,population);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE);
    gl.drawArrays(gl.POINTS,0,Math.min(particles,Math.ceil(population+12000)));
    }
    return {resize,draw};
  };
  window.createNebula.warm=(canvas,ready)=>orbitPrograms.warm(canvas,options,[
    [triangle,bake],[triangle,cloud],[starVertex,starFragment]
  ],ready);
})();
