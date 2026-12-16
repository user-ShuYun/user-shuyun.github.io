// Hale–Bopp. Project the ion stream and the curved sheet of slower dust
// independently. stellar.js provides the common uniforms, grain and bloom.
window.haleShader = `
  float bell(float x) { return exp(-x*x); }

  // Solar wind sweeps structure outward. Narrow streamers ride a slower,
  // laterally displaced envelope rather than translating as one texture.
  vec3 plasma(vec2 p, float t, float depth) {
    float s=max(0.,p.x);
    float v=s-.47*t;
    float spread=.065+s*(.095+.047*depth);
    float sway=.057*sin(3.7*v+.72*t)+.101*n(vec2(3.*v,.13*t));
    float y=p.y-s*sway*.32;
    float u=y/spread;
    float w=n3(vec3(4.3*v,1.9*u,7.+.16*t));
    u+=.19*w+.11*sin(u*2.2+3.2*v-.38*t);
    vec2 uv=vec2(v*3.1,u*5.6);
    float crests=n(uv)+.56*n(uv*vec2(1.65,2.73)+w);
    float lace=n(uv*vec2(3.6,7.5)+.27*crests);
    float threads=exp(1.98*crests+.56*lace);
    float spine=bell(u*3.2)*(.59+.33*sin(4.2*v+2.*w));
    float veil=bell(u*.61)*(.39+.22*w);
    float wisps=bell(u-.43)*.62+.23*bell(.8*u+1.4);
    float rays=.0;
    for(int j=0;j<6;++j){
      float f=float(j);
      float drift=.21*sin(2.9*v+f*7.4)+.064*sin(6.*v+1.65*f);
      float line=u+(f-2.4)*.67+drift+.049*w;
      float width=.048+.035*abs(f-2.73)+.56/max(1.,spread*world.z);
      rays+=bell(line/width)*(.73+.52*sin(f*3.15+1.83*v));
    }
    float fall=smoothstep(-.044,.135,p.x)*exp(-.60*s)*(1.-smoothstep(3.1,5.8,s));
    vec3 blue=vec3(.052,.31,1.36);
    vec3 cyan=vec3(.26,.815,1.82);
    return fall*(blue*(veil+.75*wisps*threads)+cyan*(spine+.63*rays)*(.77+.23*threads));
  }

  vec3 dustSheet(vec2 p,float t,float depth) {
    float s=max(0.,p.x);
    float width=.112+.278*s;
    float bend=(.115+.046*depth)*s*s/(1.+.27*s);
    float u=(p.y+bend)/width;
    float v=s-.176*t;
    vec2 flow=vec2(v*2.,u*2.8);
    float eddy=n3(vec3(flow,.088*t));
    float ripple=n(flow*vec2(2.1,6.4)+.32*eddy);
    float strand=n(vec2(v*6.1,u*51.)+.8*eddy);
    float fine=n(vec2(v*18.,u*125.)+.74*ripple);
    float striae=exp(.59*eddy+.35*ripple+.26*strand+.145*fine);
    // The sunward rim of the dust fan catches a thin band of direct light.
    float edge=u-.727-.056*eddy;
    float rim=bell(edge*5.4)+.32*bell((edge+.31)*12.);
    float sweep=bell((u-.15)*1.16)*(.93+.26*sin(3.8*u+v+eddy));
    float ambient=bell((u+.59)*.83);
    float weight=smoothstep(-.085,.187,p.x)*exp(-.789*s)*(1.-smoothstep(2.5,4.82,s));
    vec3 pearl=vec3(1.68,1.37,.96);
    vec3 gold=vec3(1.16,.637,.231);
    vec3 lit=pearl*(.27*rim+1.12*sweep)+gold*(.37*ambient+.44*rim);
    return weight*lit*striae;
  }

  void main() {
    vec2 p=(gl_FragCoord.xy-world.xy)/world.z;
    float t=world.w;
    float r=length(p);
    float portrait=1.-smoothstep(.76,1.41,screen.x/screen.y);
    float turn=.17*eye.z+.033*eye.x+.026*eye.y+.027*sin(.28*t)+.106*portrait;
    vec2 axis=rot(-.89-turn)*p;
    if(r>6. || axis.x< -2. || abs(axis.y)>2.97)discard;
    float depth=eye.z*.64+eye.x*.24+.17*sin(t*.31);
    vec3 light=vec3(0.);
    if(axis.x>-.7) {
      light+=dustSheet(rot(.215+.061*depth)*axis,t,depth);
      light+=plasma(rot(-.192+.076*depth)*axis,t,depth);
      light*=(1.-smoothstep(2.16,2.97,abs(axis.y)))*(1.-smoothstep(5.,6.,r));
    }
    // Expanding shells from active vents curl around the illuminated face.
    // Polar harmonics keep them continuous across the azimuth seam.
    if(r<2.){
      float az=atan(axis.y,axis.x+.000001);
      float a=az+.37*t+4.62*r;
      float boil=n3(vec3(3.2*axis,.11*t));
      float filaments=n3(vec3(axis*13.+boil,.29*t));
      float rho=r*(1.-.138*cos(az)+.079*boil+.025*filaments);
      float wave=.5+.5*cos(42.*rho-1.86*t+1.32*sin(a)+.53*boil);
      float shells=pow(wave,5.)*(.5-.41*cos(az))*(1.-smoothstep(.19,.61,r));
      float jets=.44+.56*sq(sin(3.*a+.45*boil));
      float coma=exp(-4.7*rho)*(.91+.43*boil+.14*filaments+.31*jets+.65*shells);
      float tint=exp(-2.67*rho);
      vec3 halo=vec3(.081,1.07,.827)*(1.84*coma+.21*tint);
      halo+=vec3(.268,.64,.97)*.48*bell(rho/.74);
      halo+=vec3(1.37,1.29,.98)*(.144/(.029+19.*r*r)+1.13*exp(-11.*r));
      halo+=vec3(.55,.64,.74)*shells*exp(-2.78*rho);
      // The unresolved nucleus remains bright at a distance.
      float core=max(.023,1.24/world.z);
      light+=vec3(3.85,4.18,3.81)*bell(r/core);
      light+=halo*(1.-smoothstep(1.45,2.,r));
    }
    vec3 rgb=tone(light);
    color=vec4(rgb,max(max(rgb.x,rgb.y),rgb.z));
  }
`;
