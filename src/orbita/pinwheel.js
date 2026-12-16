// WR 104. The two winds launch hot dust into a rotating, flared sheet.
// Appended to the shared stellar fragment prelude by createStellar.
window.pinwheelShader = `
  float plumeNoise(vec3 p){
    float v=n3(p);
    p.xy=rot(.81)*p.xy;
    v+=.57*n3(p*2.14+16.3);
    p.xz=rot(1.27)*p.xz;
    v+=.31*n3(p*4.58+7.71);
    return v+.16*n3(p*10.31-8.91);
  }

  // Intersect an inclined cone z = slope * r with the viewing ray.
  // Successive surfaces separate in projection as the observer banks.
  vec3 wind(vec2 p,float tilt,float slope,float clock,float phase,float energy){
    float k=slope*tan(tilt);
    float a=1.-k*k;
    float r=(k*p.y+sqrt(sq(k*p.y)+a*dot(p,p)))/a;
    vec2 dir=vec2(p.x,p.y+k*r)/max(.0001,r);
    float theta=atan(dir.y,dir.x+.00001);
    // Lattice noise follows the outflow at the same speed as the spiral.
    float pitch=.132;
    float age=r-clock*pitch;
    vec3 flow=vec3(dir*(1.45+1.25*r),age*2.84);
    float eddy=plumeNoise(flow+vec3(0.,slope*2.7,-.54));
    float fray=plumeNoise(flow*3.19+eddy*.82+slope*3.1);
    float lace=n3(flow*31.+fray*2.2);
    float advect=.094*eddy+.028*fray+.006*lace;
    float turn=theta-phase+r/pitch-.69-.65*slope;
    float drift=1.+.48*r;
    float wave=turn+advect*drift*4.2+.11*dir.y+.27*dir.x;
    float dist=2.*sin(wave*.5)*pitch;
    float edge=abs(dist);
    float grainy=n3(flow*93.+fray*4.);
    float blur=1./world.z;
    float rim=exp(-edge/(.011*drift+blur));
    float strand=exp(-abs(edge-.042*drift-fray*.036)/(.006*drift+blur));
    float curl=exp(-abs(edge-.087*drift+eddy*.04)/(.009*drift+blur));
    float volume=exp(-sq(edge/(.103*drift)));
    float mist=exp(-sq(edge/(.235*drift)));
    float clumps=exp(1.54*eddy+.96*fray+.6*lace+.42*grainy);
    float ripples=18.*wave+5.*eddy+1.8*lace;
    float ribs=.5+.5*cos(ripples)*(1.-smoothstep(.65,3.1,fwidth(ripples)));
    float fresnel=.86+.34*dir.y-.16*dir.x;
    float drop=smoothstep(.105,.25,r)*(1.-smoothstep(1.27,2.52,r+.23*eddy));
    float flux=energy*drop*exp(-.67*r)*fresnel;
    vec3 amber=mix(vec3(1.,.53,.19),vec3(1.,.206,.054),smoothstep(.32,2.14,r));
    vec3 dust=amber*(volume*(.74+.16*ribs)+mist*.19);
    dust+=vec3(1.,.74,.40)*(rim*1.75+strand*.83+curl*.36);
    return dust*flux*clumps;
  }

  vec3 lamp(vec2 p,float size){
    float r=length(p)/size;
    float beam=exp(-abs(p.y)/(.017*size+.003*length(p)))*exp(-r*.14);
    vec2 spike=rot(.82)*p;
    beam+=.41*exp(-min(abs(spike.x),abs(spike.y))/(.024*size))*exp(-r*.38);
    vec3 blue=vec3(.14,.43,1.);
    return vec3(.94,.99,1.)*(6.2*exp(-sq(r)*1.42)+.35*beam)
      +blue*(2.7*exp(-.95*r)+.49*exp(-.24*r));
  }

  void main(){
    vec2 uv=(gl_FragCoord.xy-world.xy)/world.z;
    if(dot(uv,uv)>8.1)discard;
    float clock=.205*world.w+.78*eye.z;
    float phase=clock+1.26;
    float bank=.39+.11*eye.x-.36*eye.z;
    float tilt=.66+.14*eye.y+.42*eye.z+.042*sin(.17*world.w);
    vec2 p=rot(-bank)*uv;
    p.y/=cos(tilt);
    vec3 dust=wind(p,tilt,-.166,clock,phase,.56);
    dust+=wind(p,tilt,.036,clock,phase,.91);
    dust+=wind(p,tilt,.195,clock,phase,.65);
    vec2 axis=vec2(cos(phase),sin(phase)*cos(tilt));
    vec2 pair=rot(bank)*axis;
    vec3 stars=lamp(uv-pair*.052,.049)+lamp(uv+pair*.094,.029);
    vec3 light=stars+vec3(.16,.39,.98)*.75*exp(-3.77*length(uv));
    light+=dust+vec3(.45,.14,.045)*exp(-1.91*length(p));
    vec3 rgb=tone(light)*(1.-smoothstep(2.48,2.84,length(uv)));
    color=vec4(rgb,max(rgb.r,max(rgb.g,rgb.b)));
  }
`;
