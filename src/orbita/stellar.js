(() => {
  'use strict';
  const PI = Math.PI;

  // Schwarzschild null rays, in units of the shadow radius 3√3 GM/c².
  // u = 1/r, u'' + u = 3 M u². Rows concentrate near the critical ray.
  // R/G/B store inverse radius at φ, φ + π and φ + 2π. A is the escape angle.
  function rayTable(gl) {
    const segments = 256, rows = 1024, stride = (segments + 1) * 4;
    const h = PI / segments, a = 1 / Math.sqrt(3);
    const table = new Float32Array((rows + 1) * stride);
    for (let i = 0; i <= rows; i++) {
      const f = i * 4 / rows - 1;
      const impact = Math.max(.0001, 1 + f * Math.abs(f));
      let u = 0, prev = -h / impact, exit = 0;
      const index = i * stride;
      for (let j = 0; j <= segments * 3; j++) {
        if (j > 0 && u <= 0) {
          exit = (j - u / (u - prev)) * h;
          break;
        }
        // Captured rays stay beyond the horizon. A zero sentinel here would
        // interpolate across the entire disk and create a second false ring.
        const captured = u >= 2.598076;
        if (captured) u = 2.598076;
        const column = j % segments, crossing = (j / segments) | 0;
        if (j !== 0 && !column) table[index + 4 * segments + crossing - 1] = u;
        if (crossing < 3) table[index + 4 * column + crossing] = u;
        const next = captured ? u : 2 * u - prev + h * h * u * (a * u - 1);
        prev = u; u = next;
      }
      for (let j = 3; j < stride; j += 4) table[index + j] = exit;
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, segments + 1, rows + 1, 0, gl.RGBA, gl.FLOAT, table);
  }

  const vertex = `#version 300 es
  void main() {
    vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    gl_Position = vec4(2.*p-1., 0., 1.);
  }`;

  const common = `#version 300 es
  precision highp float;
  uniform vec4 world;   // center, radius, time
  uniform vec3 eye;     // mouse, scroll
  uniform vec2 screen;
  const float PI = 3.14159265;
  const float TAU = 6.28318531;
  float sq(float x) { return x*x; }
  float sat(float x) { return clamp(x,0.,1.); }
  mat2 rot(float a) { float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
  `;

  const fragment = common + `
  uniform sampler2D grain;
  out vec4 color;
  vec3 tone(vec3 c) { return 1.-exp(-max(vec3(0), c)); }
  // Filtered noise, lattice coordinates.
  float n(vec2 uv) {
    return textureLod(grain, (uv+.5)/256., 0.).r-.5;
  }
  float n3(vec3 p) {
    vec3 b=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    vec2 uv=b.xy+vec2(37.,17.)*b.z+f.xy;
    vec2 taps=textureLod(grain,(uv+.5)/256.,0.).rg;
    return mix(taps.x,taps.y,f.z)-.5;
  }
  `;

  const binary = fragment + `
  // Coronal loops follow a bundle of neighboring arcs above the limb.
  float loopLight(vec2 p,float angle,float size,float t) {
    vec2 q=(rot(-angle)*p-vec2(.969,0.))/size;
    float r=length(q*vec2(1.,1.35));
    float field=n(q*3.+t*.19)+.41*n(q*9.-t*.23);
    float filaments=n(vec2(r*25.+2.*field,q.y*2.-t*.56));
    return exp(-6.*abs(r-.87+field*.21))*(.53+filaments)*(.8+.38*sin(t+q.y));
  }
  vec4 sun(vec2 p,float radius,bool hot) {
    p/=radius;
    float d=length(p), h=max(d-1.,0.);
    if(h>2.2) return vec4(0.);
    float t=world.w, spin=hot ? .22*t+3.8 : .13*t;
    vec2 dir=p/max(.001,d);
    vec3 tint=hot ? vec3(.105,.44,1.25) : vec3(1.18,.205,.031);
    float coverage=1.-smoothstep(-.8,.8,(d-1.)*world.z*radius);
    vec3 light=vec3(0.);
    if(coverage>0.) {
      // A rotating spherical photosphere. Advect fine granulation in the
      // velocity field of the larger, more slowly evolving convection cells.
      float mu=sqrt(max(0.,1.-d*d));
      vec3 q=vec3(rot(hot ? -.36 : .24)*p,mu);
      q.yz=rot(.31)*q.yz;
      q.xz=rot(spin+.17*eye.x)*q.xz;
      vec3 drift=vec3(.08*t,0.,-.067*t);
      vec3 flow=vec3(n3(q*3.+drift),n3(q.yzx*4.-drift),n3(q.zxy*3.6+drift));
      vec3 uv=q*8.+1.9*flow;
      float cells=n3(uv+drift)+.58*n3(uv.yzx*2.4-drift);
      vec3 fine=uv*4.25+cells*1.7;
      float detail=smoothstep(18.,172.,world.z*radius*mu);
      float granules=n3(fine-2.*drift)+(.36+.4*detail)*n3(fine.zxy*2.4+drift)
                   + .48*detail*n3(q*191.);
      float filaments=exp(-14.*abs(cells+.18*granules));
      float heat=exp(1.35*cells+1.1*granules+1.03*flow.x);
      float activity=smoothstep(.095,.37,flow.y+.22*flow.z);
      float spots=smoothstep(.34,.56,-flow.z+.32*cells-.16*granules);
      float power=(.19+.93*mu)*(.28+.73*heat)+activity*filaments*1.28;
      power*=1.-.71*spots;
      vec3 base=hot ? vec3(.56,1.43,3.7) : vec3(3.21,.67,.109);
      vec3 white=hot ? vec3(.36,.39,.4) : vec3(.2,.23,.14);
      light=coverage*(base*power+white*sq(power)*.54);
    }
    if(d>.96) {
      vec2 u=rot(.18*spin)*dir;
      float wind=n(5.*u+spin*.34)+.47*n(14.*u-spin*.51);
      float rays=n(41.*u+3.1*h*wind)+.61*n(115.*u+5.*h*wind);
      float glow=.29*exp(-2.26*h)*(1.+.74*wind+.33*rays);
      if(h<.67) {
        vec2 radial=vec2(wind*3.6,h-.055*t);
        float plasma=n(21.*u+radial*vec2(1.,12.))+.67*n(65.*u+radial*vec2(1.,32.));
        float height=.046*exp(1.23*wind+1.18*rays+.89*plasma);
        float corona=exp(-h/height)*(1.1+plasma+.64*rays);
        float flare=loopLight(p,1.3+.12*spin,.247,t*.94)+
                    loopLight(p,3.1+.17*spin,.152,t*.67)+
                    loopLight(p,5.1+.09*spin,.207,t*.89);
        glow+=smoothstep(.96,1.005,d)*(corona+flare*1.58)*(1.-smoothstep(.46,.67,h));
      }
      light+=tint*glow*(1.-smoothstep(1.54,2.2,h))*smoothstep(.96,1.,d);
    }
    return vec4(light,coverage);
  }
  // The gas stream is drawn in the co-rotating orbital plane.
  vec3 exchange(vec2 q) {
    float u=(q.x+.35)/1.65;
    if(u<0. || u>1.) return vec3(0.);
    float t=world.w;
    float y=q.y+.28*sin(2.1*u)*u-.09*sin(5.*u);
    float w=.045+.41*sq(u-.41);
    float turbulent=n(vec2(u*8.-t*2.8,y*13.))+.48*n(vec2(u*21.-t*6.,y*34.));
    float v=y/w+.47*turbulent+.13*sin(13.*u-3.*t);
    float lines=n(vec2(u*5.-t*1.6,v*3.7))+.52*n(vec2(u*14.-t*5.,v*7.));
    float density=(.51*exp(-abs(v)*1.84)+.068*exp(-abs(v)*.39))*exp(lines*1.6+turbulent);
    return density*smoothstep(0.,.14,u)*(1.-smoothstep(.78,1.,u))*
           mix(vec3(1.54,.44,.09),vec3(.24,.57,1.66),smoothstep(.22,.78,u));
  }
  void main() {
    vec2 p=(gl_FragCoord.xy-world.xy)/world.z;
    float a=.39*world.w+.073+eye.z*.68;
    float tilt=.74+.106*eye.y;
    float node=.32+eye.x*.12;
    vec3 axis=vec3(rot(node)*vec2(cos(a),sin(a)*cos(tilt)),sin(a)*sin(tilt));
    vec4 giant=sun(p+1.01*axis.xy,.82-.055*axis.z,false);
    vec4 dwarf=sun(p-1.48*axis.xy,.55+.054*axis.z,true);
    vec2 plane=rot(-node)*p;
    plane.y/=cos(tilt);
    vec3 gas=exchange(rot(-a)*plane);
    vec4 nearSun=axis.z>0. ? dwarf : giant;
    vec4 farSun=axis.z>0. ? giant : dwarf;
    vec3 light=nearSun.rgb+(1.-nearSun.a)*(farSun.rgb+(1.-farSun.a)*gas);
    color=vec4(tone(light),max(nearSun.a,farSun.a));
  }`;

  const betelgeuse = fragment + `
  // A filament bundle, emerging from two points near the optical limb.
  float arch(vec2 p,float angle,float size,float t) {
    vec2 q=(rot(-angle)*p-vec2(.957,0.))/size;
    if(dot(q,q)>2.8)return 0.;
    q.y=q.y*1.38+q.x*(.28+sin(t*.55)*.09);
    float u=atan(q.y,q.x);
    float v=length(q)+.18*n(3.6*q+t*.25)+.078*n(10.*q-t*.35);
    float strands=.55+n(vec2(48.*v,4.*u-t));
    float ridges=exp(-abs(v-.89)*6.4)*(.2+2.8*strands*strands);
    return ridges*(1.24+.48*sin(u*3.-t*2.));
  }
  // A thin, expanding shock and a slower shell of ejected material. Sample
  // the near and far surfaces separately as the photosphere breaks apart.
  vec3 ejecta(vec2 p,float t,float expansion,float detail){
    vec2 q=rot(.16*expansion)*p;
    q.y*=1.+.15*expansion;
    float r=length(q);
    vec2 a=q/max(r,.001);
    float jet=n(a*5.7+.03*t)+.52*n(a*14.9)+.32*n(a*42.-.048*t);
    float drift=1.+.128*jet;
    float d=r/(1.+1.29*expansion)/drift;
    if(d>1.53)return vec3(0.);
    float z=sqrt(max(0.,1.-d*d));
    vec3 flow=vec3(a*d,z);
    vec3 advect=vec3(.05*t,-.032*t,expansion*.67);
    float lobes=n3(flow*5.3+advect)+.55*n3(flow*12.7-advect);
    float smoke=n3(flow*16.4+lobes*1.77-advect)
               +.63*n3(flow*39.2+1.87*lobes+advect)
               +.4*n3(vec3(flow.xy,-z)*21.+advect);
    float mist=n3(flow*73.2+smoke+advect*2.)+.67*detail*n3(flow*168.3+lobes);
    float filament=lobes*.84+smoke*.63+mist*.31;
    // Material remains correlated along each ray, but the dense knots
    // arrive first and trail cooling plasma toward the central cavity.
    vec2 arm=rot(.053*smoke+.016*mist)*a;
    float tails=n(arm*53.+d*3.1)+.64*n(arm*166.+d*5.1)+.41*detail*n(arm*364.+d*9.);
    float shell=d+.095*lobes+.057*smoke+.021*mist;
    float rim=shell+.026*tails;
    float shock=exp(-abs(rim-1.01)*37.);
    float red=exp(-sq((rim-.958)*6.18));
    float white=exp(-sq((rim-.822)*15.4));
    float blue=exp(-sq((shell-.657)*5.21));
    float tufts=exp(-sq((d-1.08)*6.2))*exp(1.86*tails);
    float density=exp(1.57*filament+.82*tails+.64*jet);
    vec3 hot=vec3(1.17,.31,.046)*(shock*1.39+.81*red+.47*tufts)
            +vec3(1.,.69,.31)*(.86*white+.54*blue);
    vec3 cool=vec3(.81,.168,.08)*(shock+.88*red+.32*tufts)
             +vec3(.94,.99,.77)*white*.77
             +vec3(.028,.55,.73)*blue;
    vec3 cloud=mix(hot,cool,smoothstep(.15,.76,expansion));
    float edge=smoothstep(.13,.46,shell)*(1.-smoothstep(1.28,1.53,d));
    return cloud*density*edge;
  }
  void main(){
    float t=world.w;
    float scale=world.z*1.36*(1.+.009*sin(t*.8));
    vec2 p=(gl_FragCoord.xy-world.xy)/scale;
    float r=length(p);
    float ignition=smoothstep(.08,.287,eye.z);
    float expansion=smoothstep(.148,.67,eye.z);
    if(r>2.28+1.87*expansion)discard;
    vec2 dir=p/max(.001,r);
    float spin=.081*t+eye.x*.19+eye.z*.44;
    vec2 a=rot(.17*spin)*dir;
    float wind=n(a*3.7+.051*t)+.5*n(9.*a-.076*t)+.3*n(27.*a-.2*t);
    float s=r-(.046+.13*ignition)*wind-.017*n(36.*a+t*.21)-.009*n(126.*a);
    float limb=1.-smoothstep(-1.,1.,(s-1.)*scale);
    float res=smoothstep(34.,185.,scale);
    vec3 heat=vec3(0.);
    if(limb>0. && eye.z<.54) {
      float z=sqrt(max(0.,1.-s*s));
      vec3 q=vec3(rot(-.39)*p,z);
      q.yz=rot(.49+eye.y*.16)*q.yz;
      q.xz=rot(spin)*q.xz;
      // Hot rising granular cells bend into the darker sinking boundaries.
      vec3 drift=vec3(.055,-.046,.028)*t+vec3(.33,.07,-.56)*ignition;
      vec3 flow=vec3(n3(q*2.24+drift),n3(q.zxy*3.33-drift),n3(q.yzx*3.9+drift));
      vec3 uv=q*5.45+flow*1.97;
      float bulk=n3(uv+drift)+.55*n3(uv.zxy*2.37-drift);
      vec3 v=uv*3.34+bulk*1.81+flow.zxy;
      float eddy=n3(v+drift*1.6)+.64*n3(v.yzx*2.17-drift);
      vec3 uvw=q*67.+5.8*flow+eddy*2.05;
      float fine=n3(uvw+drift*2.9)+.62*res*n3(uvw.zxy*1.63-drift);
      float gran=n3(q*197.+eddy+drift*3.)+.56*smoothstep(157.,336.,scale)*n3(q.zxy*313.+bulk);
      float rough=smoothstep(0.,.42,z)*smoothstep(84.,234.,scale);
      float cell=abs(bulk+.24*eddy+.21*fine);
      float edges=exp(-18.*cell);
      float ridges=exp(-13.*abs(eddy+.19*fine));
      float hot=.69*flow.x+.43*flow.z+1.02*bulk+.68*eddy
                +.57*fine+.39*rough*gran-.49*edges-.25*ridges;
      float activity=exp(hot*2.)*(.29+.83*z);
      float dark=smoothstep(.22,.59,flow.y-.42*bulk-.21*fine);
      activity*=1.-.69*dark;
      heat=limb*(vec3(2.86,.299,.039)*activity+vec3(.23,.098,.058)*sq(activity));
      heat+=limb*vec3(1.,.2,.02)*(.19+.23*ridges+.22*rough*gran);
    }
    if(s>.91 && s<2.2 && eye.z<.54){
      float h=max(0.,s-1.);
      float flow=n(5.*a+.12*t)+.38*n(15.*a-.11*t);
      float flutter=n(6.*p-.19*t)+.61*n(15.*p-t*.25)+.27*n(42.*p+.28*t);
      vec2 windUV=rot(h*(.22*flow+.17*flutter))*a;
      float shafts=n(41.*windUV)+.72*n(112.*windUV)+.31*res*n(253.*windUV);
      vec2 d=vec2(h-.068*t,h-.039*t);
      float gas=n(21.*windUV+d*8.)+.69*n(56.*windUV-d*23.)+.36*n(153.*windUV+d*67.);
      float altitude=(.049+.087*ignition)*exp(1.48*flow+.97*wind+1.35*gas+.76*shafts+.73*flutter);
      float plume=exp(-h/altitude)*(1.07+.75*shafts+.69*gas);
      float arc=arch(p,2.16+.08*spin,.295+.036*sin(t*.49),t)+arch(p,.39+.08*spin,.172,t*.82)
               +arch(p,-.85+.11*spin,.207+.051*sin(.71*t),t*1.27)+arch(p,-2.71+.1*spin,.12,t);
      float glare=exp(-3.9*h)*(.37+.28*flow+.11*shafts);
      heat+=smoothstep(.91,1.03,s)*(vec3(1.55,.208,.036)*(glare+plume)
              +vec3(1.65,.48,.069)*arc)*(1.-smoothstep(.68,1.2,h));
    }
    if(ignition>0.){
      float pulse=ignition*exp(-sq((eye.z-.248)*12.2));
      float ragged=.091*n3(vec3(5.7*p,.11*t))+.037*n(p*16.1);
      float open=smoothstep(.182,.438,eye.z+ragged+.063*(1.-min(r,1.)));
      heat*=(1.-open)*(1.+pulse*vec3(.7,1.27,1.83));
      limb*=1.-open;
      heat+=ignition*ejecta(p,t,expansion,res);
      heat+=vec3(1.,.51,.18)*pulse*.49*exp(-1.8*r);
    }
    color=vec4(tone(heat),limb);
  }`;

  const helix = fragment + `
  // Emission from an inclined main ring, a second expanding shell and
  // the cooler broken arcs farther out. They move at different depths.
  float cloud(vec2 p){
    mat2 m=mat2(1.68,1.39,-1.39,1.68);
    float f=n(p); p=m*p;
    f+=.66*n(p); p=m*p;
    f+=.46*n(p); p=m*p;
    f+=.32*n(p); p=m*p;
    return f+.23*n(p);
  }
  float star(vec2 p,float w){
    vec2 a=abs(p)/w;
    float d=length(a);
    return 4.7*exp(-d*d)+.56*exp(-.35*d)+.22*exp(-.06*d)
            +.37*exp(-min(a.x,a.y)*2.-d*.12);
  }
  // Sparse pinpoints in front of the gas, so even the brightest walls
  // retain a sense of scale. A minimum footprint avoids flickering.
  vec3 pinpoints(vec2 p){
    vec2 cell=floor(p);
    vec2 offset=vec2(n(cell),n(cell+77.))*.85;
    vec2 a=fract(p)-.5-offset;
    float intensity=pow(.5+n(cell-113.),7.);
    float spread=.022+.027*intensity;
    float width=max(spread,5.82/world.z);
    vec3 tint=mix(vec3(.42,.71,1.),vec3(1.,.87,.67),.5+n(cell+44.));
    return tint*(intensity*(2.4*exp(-dot(a,a)/sq(width))+.19*exp(-11.*length(a)))*spread/width);
  }
  vec3 field(vec2 p,float t,float detail){
    float r=length(p);
    vec2 u=p/max(r,.001);
    vec2 ray=rot(.014*t)*u;
    float drift=.018*sin(.73*t);
    vec2 a=p*(1.+drift);
    float large=cloud(a*4.4+t*.024);
    float fil=cloud(a*16.42+large*.75-t*.032);
    float dust=cloud(a*45.6+fil*.93+.036*t);
    float shadow=.56*large+.52*fil+.39*dust;
    float grain=n(174.*a)+detail*.87*n(360.*a)+.5*smoothstep(182.,398.,world.z)*n(707.*a);
    // Radial cometary knots with dense heads and long outward tails.
    vec2 lift=vec2(6.,8.4)*(r-.045*t)+.49*fil;
    float streak=n(85.*ray+lift)+.79*smoothstep(21.,97.,world.z)*n(196.*ray+.81*lift)
                 +detail*(.65*n(327.*ray+3.1*lift)+.38*smoothstep(127.,329.,world.z)*n(720.*ray+lift));
    float lane=n(14.*u+.02*t)+.56*n(37.*u-.04*t);
    float shell=r+.103*large+.066*fil+.031*dust+.069*lane;
    float front=shell+.046*streak+.014*grain;
    float dens=exp(1.88*shadow+.28*grain+.34*streak+.55*lane);
    float inner=smoothstep(.14,.57,shell);
    float ion=exp(-sq((shell-.495)*4.46));
    float blue=exp(-sq(r*2.3));
    float edge=exp(-sq((front-.652)*11.7));
    float red=exp(-sq((front-.779)*5.68));
    float tails=exp(-sq((front-.904)*5.48))*exp(.97*streak);
    float rim=exp(-abs(shell-.976)*35.);
    float knots=exp(-abs(front-.667)*37.)*exp(1.44*streak);
    float slots=smoothstep(.18,.47,-streak+.33*fil);
    vec3 light=vec3(.026,.124,.33)*blue*(1.+.49*shadow);
    light+=vec3(.044,.61,.67)*ion*exp(.89*shadow+.21*grain+.17*lane);
    light+=vec3(.075,.29,.34)*(inner+ion)*dens*(1.-smoothstep(.54,.72,shell));
    light+=vec3(.82,1.,.68)*(edge*.35+knots*.67)*dens;
    light+=vec3(1.04,.32,.147)*red*dens;
    light+=vec3(.66,.082,.076)*(tails*.61+rim*.97)*dens;
    light*=1.-.47*slots*exp(-sq((front-.73)*5.1));
    return light;
  }
  // Cross three nested arcs along the nebula's axis. The near gas opens
  // much faster than the far knots, revealing the central star behind it.
  vec3 cavity(vec2 p,vec2 parallax,float t,float dive){
    vec3 light=vec3(0.);
    for(int i=0;i<3;i++){
      float k=float(i);
      float z=.26+.322*k-.347*dive;
      if(z<=.001)continue;
      vec2 flow=rot(.52*k-.17*dive)*(p*z+parallax*(.26-.17*k));
      flow.y*=1.12;
      float r=length(flow)*4.15;
      vec2 dir=flow/max(.0001,length(flow));
      float shape=cloud(flow*13.+k*13.2+.031*t);
      float fil=cloud(flow*52.-shape+k*.92-.04*t);
      float dust=n(flow*279.+fil*.91)+.66*n(flow*603.-shape);
      vec2 gust=rot(.028*fil+.009*dust)*dir;
      float knots=n(77.*gust+k*.75+1.43*r)+.71*n(182.*gust+3.7*r);
      float shell=r+.22*shape+.12*fil+.053*dust+.032*knots;
      float edge=exp(-abs(shell-.96)*16.);
      float plume=exp(-sq((shell-1.02)*3.07));
      float density=exp(1.12*shape+.81*fil+1.26*knots+.33*dust);
      vec3 tint=mix(vec3(.09,.51,.79),vec3(1.04,.25,.14),smoothstep(.9,1.19,shell));
      float trans=smoothstep(.03,.22,z)*smoothstep(.17,.43,r);
      light+=tint*density*(.37*plume+.55*edge)*trans;
    }
    return light;
  }
  void main(){
    float t=world.w;
    vec2 p=(gl_FragCoord.xy-world.xy)/(2.05*world.z);
    float r=length(p);
    if(r>1.55)discard;
    float dive=smoothstep(.12,.64,eye.z);
    vec2 parallax=vec2(eye.x,-eye.y)*.076+vec2(.024*cos(t*.39),.021*sin(t*.48));
    vec2 q=rot(.28+.016*t+.2*eye.z+.31*dive)*p;
    q.y*=1.18+.1*eye.y;
    float detail=smoothstep(52.,186.,world.z);
    vec3 light=field(q*(1.-.146*dive)+parallax*(.26+.47*dive),t,detail);
    vec2 uv=rot(-.88-.22*dive)*(p*(1.-.56*dive)-parallax*.64);
    uv.y*=1.39+.11*eye.x;
    float g=cloud(uv*7.5-t*.03);
    float f=cloud(uv*32.+g*.87+t*.058);
    float shell=length(uv)+.069*g+.037*f;
    float outer=exp(-sq((shell-1.143)*9.1));
    float rim=exp(-abs(shell-1.19)*41.);
    float knots=exp(1.77*g+1.18*f);
    light+=vec3(.49,.105,.071)*(outer*.37+rim*.69)*knots;
    light+=vec3(.16,.37,.53)*exp(-sq((shell-.81)*11.))*knots*.47;
    light+=vec3(.37,.094,.13)*exp(-sq((shell-1.33)*7.))*knots*.12;
    float fade=1.-smoothstep(1.16,1.55,r);
    if(dive>0.){
      light*=1.-.71*dive;
      light+=cavity(p,parallax,t,dive)*smoothstep(0.,.53,dive);
      light*=mix(1.,smoothstep(.02,.24,r),dive);
    }
    light+=vec3(.74,.9,1.)*star(p+parallax*.12,.009)*(1.-smoothstep(.35,.73,dive));
    light+=pinpoints((14.-7.3*dive)*p-parallax*2.8)*(1.-.68*dive);
    light+=pinpoints((33.-5.4*dive)*p+parallax*7.)*.48;
    color=vec4(tone(light)*fade,0.);
  }`;

  const blackHole = fragment + `
  uniform highp sampler2D rays;
  uniform sampler2D sky;
  // Differential rotation is evaluated in two advected patches, offset by
  // half a cycle. Crossfading before reset prevents unbounded shear.
  vec3 disk(float azimuth, float angularMomentum, float radius, float width, float shift) {
    float invR = 1./radius;
    float omega = .435*sqrt(invR)*invR;
    float g = sqrt(max(.001,1.-.57735*invR)) / max(.15,1.-angularMomentum*omega);
    float beam = g*g;
    float t = world.w;
    float phase = fract(.25*t+shift);
    float offset = phase-.5;
    float a = azimuth - offset * omega * 9.;
    float v = radius*6.84 + .46*offset;
    // Circular projection keeps the polar chart seamless.
    vec2 dir = vec2(cos(a),sin(a));
    float warp = n(4.72*dir + vec2( v, .42*v ));
    float cloud = n(10.65*dir + vec2( v*3.6+warp*.62, .5 )) / (1.+sq(width*9.));
    float swirl = warp*.68 + cloud*.29;
    float r = radius + swirl*(.036+.012*radius);
    // Drop unresolved filaments on the foreshortened front rim.
    float freq = 1./(1.+sq(width*66.));
    float fine = n(vec2(v*7.+swirl*4.,dir.x*5.+dir.y*1.92)) * .91;
    fine += freq * (.83*n(vec2(v*14.+swirl*6.1,dir.x*17.21))
                  + .61*n(vec2(v*25.+swirl*11.,dir.y*15.3)));
    float dense = n(vec2(r*56.+.6*warp,4.))*.48;
    float ridge = .5+.5*cos(r*91.+warp*2.84+cloud*1.41);
    float lum = .62 + .47*warp + .69*cloud + (.6*fine+dense)*sqrt(freq)
              + (n(vec2(r*18.,4.))*.41 + .22*(ridge-.5))/(1.+sq(width*26.));
    float plasma = max(.03,lum);
    float rise = smoothstep(1.19,1.54,r);
    float hot = exp(-4.2*abs(r-1.46));
    float mist = exp(-1.25*abs(r-1.44));
    float flow = pow(1.63/max(1.45,r),2.56);
    float fade = 1.-smoothstep(3.55,5.2,r);
    float temperature = .31*beam + .5*mist + .28*hot + .26*plasma;
    vec3 tint = mix(vec3(1.,.196,.048),vec3(1.,.66,.34),sat(temperature-.13));
    tint = mix(tint,vec3(1.,.89,.63),sat(temperature-1.17));
    float flare = exp(-sq((r-1.76)*4.8) - 6.*(1.-cos(azimuth-.61*t+.6)));
    flare += .73*exp(-sq((r-2.41)*3.8)-10.*(1.-cos(azimuth-.383*t+3.6)));
    vec3 emission = (tint+vec3(.93,.75,.58)*flare) * (plasma*plasma+.17) * flow * rise * fade;
    float weight = .5+.5*cos(TAU*offset);
    return (3.42*emission*beam + vec3(1.,.35,.094)*.12*mist*fade) * weight;
  }

  void main() {
    vec2 p = (gl_FragCoord.xy-world.xy)/world.z;
    float b=length(p), px=1./world.z;
    if (b>5.65) discard;
    float orbit = smoothstep(.12,.8,eye.z);
    float roll = .153+.095*eye.x+.19*eye.z+.971*orbit;
    float tilt = .138+.039*eye.y+.034*eye.z+1.11*orbit;
    p = rot(-roll)*p;
    vec2 dir = p/max(b,.0001);
    float st=sin(tilt),ct=cos(tilt);
    // In the ray's local orbital plane, solve for its equatorial crossing.
    float phi = atan(st,-dir.y*ct);
    float y = .25*(1.+sign(b-1.)*sqrt(abs(b-1.)));
    vec4 path = textureLod(rays,vec2((256.*phi/PI+.5)/257., (1024.*y+.5)/1025.),0.);
    float momentum = -ct*p.x;
    vec3 pos = vec3(sin(phi)*dir,cos(phi));
    float angle = atan(pos.x, pos.z*ct-pos.y*st);
    float dist = b-1.;
    float ring = exp(-abs(dist)*33.);
    float beam = max(.03,.53-.34*dir.x);
    float shadow = 1.-smoothstep(1.-px,1.+px,b);
    float mask = shadow;
    vec3 radiance = vec3(0.);
    vec3 radius = 1./max(vec3(.001),path.rgb);
    vec3 footprint = fwidth(radius);
    // Traverse the direct image and the secondary and tertiary images.
    for(int j=0; j<3; j++) {
      float r = radius[j];
      if (r<1.07 || r>5.4) continue;
      float azimuth = angle+float(j)*PI+orbit*2.41;
      vec3 layer = disk(azimuth,momentum,r,footprint[j],0.)
                 + disk(azimuth,momentum,r,footprint[j],.5);
      float opacity = smoothstep(1.18,1.5,r)*(1.-smoothstep(2.1,4.,r));
      radiance += layer * (1.-.85*max(mask-shadow,0.)) * (j==0?1.:j==1?.73:.49);
      mask = max(mask,opacity);
    }
    // Photon ring, faint scattering from the corona and unresolved caustics.
    float width = max(.006,px*.81);
    float critical = exp(-sq(dist/width));
    radiance += vec3(1.,.56,.22)*beam*(4.4*critical+.91*ring);
    radiance += vec3(.82,.23,.065)*beam*exp(-abs(dist)*5.9)*.21;
    if(orbit>0.){
      // Accretion light turns into silver reflections as the line of sight
      // rises above the disk. Keep the centre clear for the orange orb.
      float metal = smoothstep(.09,.82,orbit);
      float light=dot(radiance,vec3(.47,.45,.08));
      vec3 silver=mix(vec3(.77,.88,1.),vec3(1.,.88,.73),.5+.5*dir.y);
      float angleLight=angle+.7*orbit;
      float softbox=exp(-sq(5.8*(sin(angleLight)+.15)));
      float reflection=exp(-sq(14.*(cos(angleLight+.69)-.11)));
      float polished=1.1+.98*softbox+.81*reflection;
      radiance=mix(radiance,silver*light*polished,metal*.96);
      radiance+=silver*(1.43*softbox+reflection)*exp(-sq((dist-.048)*28.))*metal;
      radiance*=mix(1.,smoothstep(.76,.97,b),smoothstep(.04,.51,orbit));
    }
    if(path.a>PI && b<3.39){
      vec3 star=vec3(sin(path.a)*dir,cos(path.a));
      vec2 skyUV=2.*vec2(atan(star.x,star.z),asin(clamp(star.y,-1.,1.)))/TAU;
      skyUV+=vec2(.016,-.01)*eye.xy+vec2(.29,-.12)*orbit;
      vec3 spark=textureLod(sky,skyUV,0.).rgb;
      radiance+=spark*(1.-smoothstep(1.5,3.34,b))*(1.-mask)*.54;
    }
    color=vec4(tone(radiance),mask);
  }`;

  // Pulsar frame: the magnetic axis is oblique to the rotation axis.
  const dipole = `
  mat3 basis() {
    float roll = .55+.17*eye.x+.26*eye.z;
    float elev = .18-.17*eye.y;
    float phase = world.w*1.6+.72*eye.z;
    vec3 up=vec3(0.,cos(elev),sin(elev));
    vec3 front=vec3(0.,-sin(elev),cos(elev));
    vec3 radial=vec3(1.,0.,0.)*sin(phase)+front*cos(phase);
    vec3 axis=up*.951057+radial*.309017;
    vec3 tangent=normalize(cross(axis,radial));
    vec3 z=cross(tangent,axis);
    mat2 rotation=rot(-roll);
    axis.xy=rotation*axis.xy; tangent.xy=rotation*tangent.xy; z.xy=rotation*z.xy;
    return mat3(tangent,axis,z);
  }
  `;

  const pulsar = fragment + dipole + `
  float turbulence(vec3 p) {
    return n3(p)+n3(p*2.25+5.9)*.55+n3(p*4.9+11.)*.38+n3(p*10.3+25.)*.17;
  }
  void main() {
    vec2 p=(gl_FragCoord.xy-world.xy)/world.z;
    float r=length(p), t=world.w, px=1./world.z;
    mat3 frame=basis();
    vec3 axis=frame[1];
    vec2 m=normalize(axis.xy);
    vec2 uv=vec2(dot(p,vec2(m.y,-m.x)),dot(p,m));
    float h=abs(uv.y);
    float pole=h-length(axis.xy);
    float z=sign(uv.y)*axis.z;
    float glow=exp(-3.14*max(0.,r-1.));
    float beat=.72+.28*cos(3.2*t+1.44*eye.z);
    if(r>3.38 && abs(uv.x)>1.+h*.3)discard;
    float region=n(vec2(22.*uv.x,t*.58-h*5.4));
    float shell = exp(-abs(r-1.)*109.);
    vec3 radiance = vec3(.034,.18,.73)*(glow*.62+.6*shell);
    float cover = 1.-smoothstep(1.-px,1.+px,r);
    if(r<1.+px){
      vec3 norm=vec3(p,sqrt(max(0.,1.-r*r)));
      vec3 local=norm*frame;
      float light=max(.0,dot(norm,normalize(vec3(-.66,.56,.44))));
      vec3 q=local*3.62;
      float swirl=turbulence(q+t*.033);
      q+=vec3(swirl,swirl*1.64,swirl*.97)*.56;
      float f=turbulence(q*2.81);
      float fire=abs(turbulence(q*5.15+vec3(0.,0.,.33*t))+.47*f);
      float fissure=exp(-fire*14.);
      float flakes=n3(q*36.)+.5*n3(q*53.);
      float halo=pow(1.-norm.z,1.75);
      float heat=max(.0,.42+swirl*.72+f*.69+flakes*.31)+fissure*.45;
      float flow = (.21 + 1.29*light) * (.28+heat*heat*2.);
      vec3 star=mix(vec3(.064,.31,1.25),vec3(.39,.76,1.21),sat(heat));
      radiance+=cover*(star*flow + vec3(.18,.74,1.96)*(1.65*halo+.1));
      radiance+=vec3(1.4,2.6,4.1)*exp(-(1.-abs(local.y))*13.);
    }
    // Opposed cones with travelling knots, hot narrow core and wide outer sheath.
    float d=abs(uv.x);
    float end=max(0.,pole);
    float q=t*3.8-h*3.04;
    float visibility=(1.-cover*(1.-smoothstep(-.05,.05,z))) * smoothstep(-.19,.03,pole);
    float wave=.5+.5*cos(4.8*q+.72*sin(q*2.3));
    float narrow=.018+end*.032;
    float spread=.079+end*.129;
    float v=uv.x/spread;
    float stream=n(vec2(21.*v+sin(q*.54),q*1.48));
    float gas=n(vec2(7.*v,q*.69))+.4*stream+.64*region;
    float core=exp(-sq(d/narrow))*(1.46+.67*wave+.7*stream);
    float outer=exp(-sq(d/spread))*(.76+.82*gas+.33*wave);
    float edge=exp(-sq((abs(v)-.75-.1*gas)*10.))*(.21+.42*gas);
    float pulse=(.94+.72*beat)*(1.+.53*z);
    float atten=exp(-end*.57)*(1.-smoothstep(4.,6.,end));
    vec3 icy=vec3(.21,.67,1.37);
    radiance += visibility*pulse*atten*(vec3(.58,.94,1.45)*core+icy*(outer+edge));
    radiance += vec3(.17,.46,1.)*exp(-sq(d/(spread*2.)))*smoothstep(-.47,.04,pole)*atten*.65;
    float spot=length(vec2(d,pole));
    radiance+=pulse*vec3(.56,1.18,1.38)*(exp(-5.5*spot)+3.7*exp(-24.*spot));
    color=vec4(tone(radiance),cover);
  }`;

  const fieldVertex = common + dipole + `
  out float strength;
  float hash(float x){return fract(sin(x)*4171.117);}
  void main(){
    mat3 frame=basis();
    float group=floor(float(gl_InstanceID)/5.);
    float id=float(gl_InstanceID);
    float start=hash(group*13.42);
    float phi=start*TAU+.063*(hash(id+.6)-.5);
    float L=1.35+2.18*hash(group*16.38+17.)+.059*(hash(id+7.4)-.5);
    float stepAlong=float(gl_VertexID)/95.;
    float a=asin(inversesqrt(L));
    float theta=mix(a,PI-a,stepAlong);
    float r=L*sq(sin(theta));
    phi+=r*.11+.02*sin(world.w*2.+r*2.+start);
    vec3 axis=frame[1];
    vec3 radial=frame[0]*cos(phi)+frame[2]*sin(phi);
    vec3 p=(axis*cos(theta)+radial*sin(theta))*r;
    float pulse=.6+.4*cos(theta*10.-world.w*2.7+group*2.54);
    float fade=smoothstep(0.,.13,stepAlong)*(1.-smoothstep(.87,1.,stepAlong));
    strength=(.012+.084*pow(hash(id+9.),2.))*(.36+.64*pulse)*fade;
    gl_Position=vec4(2.*(world.xy+p.xy*world.z)/screen-1.,p.z*.16,1.);
  }`;

  const fieldFragment = common + `
  in float strength;
  out vec4 color;
  void main(){
    float r=length((gl_FragCoord.xy-world.xy)/world.z);
    if(r<1. && gl_FragCoord.z<.5)discard;
    vec3 rgb=mix(vec3(.12,.84,1.),vec3(.29,.34,1.),smoothstep(1.,3.,r));
    color=vec4(rgb*strength,0.);
  }`;

  const composite = common + `
  uniform sampler2D source;
  uniform vec3 bloom;
  uniform float opacity;
  out vec4 color;
  void main() {
    vec2 uv=gl_FragCoord.xy/screen;
    vec4 s=textureLod(source,uv,0.);
    float lod=clamp(log2(world.z*.05),1.,4.);
    vec3 a=textureLod(source,uv,lod).rgb;
    vec3 b=textureLod(source,uv,lod+1.42).rgb;
    vec3 c=textureLod(source,uv,lod+2.6).rgb;
    vec3 shine=(.39*a+.35*b+.43*c)*bloom;
    vec3 rgb=s.rgb+(1.-s.rgb)*shine;
    float alpha=max(s.a,max(rgb.r,max(rgb.g,rgb.b)));
    float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583715))))-.5;
    color=vec4(clamp(rgb + dither*.016*min(alpha*8.,1.),0.,alpha),alpha)*opacity;
  }`;

  const skies={
    hale:fragment+window.haleShader, binary, betelgeuse, helix,
    pinwheel:fragment+window.pinwheelShader, pulsar,
    sombrero:fragment+window.sombreroShader, blackhole:blackHole
  };
  function link(gl, vs, fs) {
    const id=orbitPrograms.take(gl,vs,fs);
    gl.useProgram(id);
    for (const [unit, name] of ['grain','rays','sky','source'].entries()) {
      gl.uniform1i(gl.getUniformLocation(id,name),unit);
    }
    const p={id};
    for (const name of ['screen','world','eye','bloom','opacity']) p[name]=gl.getUniformLocation(id,name);
    return p;
  }

  function resources(gl) {
    let seed = 8101;
    const random = () => ((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    const target=gl.TEXTURE_2D;
    function texture(unit, repeat, mipmaps) {
      const tex=gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(target,tex);
      const edge=repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(target,gl.TEXTURE_WRAP_S,edge);
      gl.texParameteri(target,gl.TEXTURE_WRAP_T,edge);
      gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      return tex;
    }
    texture(0,true,false);
    const noise = new Uint8Array(256*256*2);
    for (let i=0; i<noise.length; i+=2) noise[i]=random()*256;
    for (let j=0;j<256;j++) for(let i=0;i<256;i++) {
      noise[2*(j*256+i)+1] = noise[2*(((j+17)&255)*256+((i+37)&255))];
    }
    gl.texImage2D(target,0,gl.RG8,256,256,0,gl.RG,gl.UNSIGNED_BYTE,noise);
    texture(1,false,false);
    rayTable(gl);
    texture(2,true,false);
    const stars=new Uint8Array(1024*1024*3);
    for(let i=0;i<7600;i++){
      const offset=3*(random()*1024*1024|0);
      const light=(.12+.75*random()**5)*255;
      stars[offset]=light*.91;
      stars[offset+1]=light*.94;
      stars[offset+2]=light;
    }
    gl.texImage2D(target,0,gl.RGB8,1024,1024,0,gl.RGB,gl.UNSIGNED_BYTE,stars);
    const buffer=texture(3,false,true);
    const frame=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,target,buffer,0);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    return {
      scenes:Object.fromEntries(Object.entries(skies).map(([name,fs])=>[name,link(gl,vertex,fs)])),
      dipole: link(gl,fieldVertex,fieldFragment), post: link(gl,vertex,composite),
      frame,buffer
    };
  }

  const options={alpha:true,antialias:false,depth:false,stencil:false};
  window.createStellar = canvas => {
    const gl=canvas.getContext('webgl2',options);
    if (!gl) return null;
    let w=1,h=1,scale=1,shared;
    function resize(width,height,dpr=1) {
      w=width;h=height;
      scale=Math.min(dpr, Math.sqrt(2750000/(w*h)));
      if(!shared)return;
      const W=Math.max(1,Math.round(w*scale)), H=Math.max(1,Math.round(h*scale));
      if(canvas.width!==W) canvas.width=W;
      if(canvas.height!==H) canvas.height=H;
      gl.viewport(0,0,W,H);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D,shared.buffer);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    }
    function clear() {
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    function draw(kind,x,y,r,time,mx=0,my=0,progress=0,opacity=1,overlay=false) {
      if(!shared || !(r>0) || gl.isContextLost()) return;
      const pulsating=kind==='pulsar';
      const doubleStar=kind==='binary';
      const {scenes,dipole,post,frame}=shared;
      const centerX=x*scale,centerY=canvas.height-y*scale;
      const radius=r*scale;
      function use(p) {
        gl.useProgram(p.id);
        gl.uniform4f(p.world,centerX,centerY,radius,time);
        gl.uniform3f(p.eye,mx,my,progress);
        gl.uniform2f(p.screen,canvas.width,canvas.height);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
      gl.clear(gl.COLOR_BUFFER_BIT);
      use(scenes[kind]);
      gl.drawArrays(gl.TRIANGLES,0,3);
      if (pulsating) {
        use(dipole);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE,gl.ONE);
        gl.drawArraysInstanced(gl.LINE_STRIP,0,96,230);
        gl.disable(gl.BLEND);
      }
      // Composite both live views while the camera flies between stars.
      if (overlay) {
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      } else clear();
      gl.generateMipmap(gl.TEXTURE_2D);
      use(post);
      gl.uniform1f(post.opacity,opacity);
      if (doubleStar||kind==='pinwheel') gl.uniform3f(post.bloom,.25,.22,.25);
      else if (kind==='hale') gl.uniform3f(post.bloom,.22,.24,.26);
      else if (kind==='sombrero') gl.uniform3f(post.bloom,.12,.13,.17);
      else if (kind==='betelgeuse') gl.uniform3f(post.bloom,.24,.22,.16);
      else if (kind==='helix') gl.uniform3f(post.bloom,.14,.16,.21);
      else if (pulsating) gl.uniform3f(post.bloom,.47,.65,.86);
      else {
        const silver=Math.max(0,Math.min(1,(progress-.23)/.45));
        gl.uniform3f(post.bloom,.81-.36*silver,.53-.08*silver,.29+.18*silver);
      }
      gl.drawArrays(gl.TRIANGLES,0,3);
      if (overlay) gl.disable(gl.BLEND);
    }
    try { shared=resources(gl); } catch(error) { console.warn('Stellar renderer unavailable',error); return null; }
    canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();shared=null;});
    canvas.addEventListener('webglcontextrestored',()=>{shared=resources(gl);resize(w,h,scale);});
    return { resize,draw,clear };
  };
  window.createStellar.warm=(canvas,ready)=>orbitPrograms.warm(canvas,options,[
    ...Object.values(skies).map(fs=>[vertex,fs]),
    [fieldVertex,fieldFragment],[vertex,composite]
  ],ready);
})();
