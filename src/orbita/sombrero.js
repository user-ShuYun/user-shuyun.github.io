// M104. Light from the spheroid is split at the line of sight's intersection
// with the inclined disc, then attenuated through successive layers of dust.
window.sombreroShader = `
  uniform sampler2D sky;

  float knots(vec2 p){
    float v = n(p);
    p = mat2(1.74,1.16,-1.16,1.74)*p + 7.6;
    v += .61*n(p);
    p = mat2(1.63,-1.36,1.36,1.63)*p - 42.1;
    return v + .37*n(p);
  }

  // The clusters have finite angular diameters, even at low magnification.
  float clusters(vec2 p,float scale,float cell) {
    vec2 q=p*scale;
    vec2 id=floor(q);
    vec2 offset=textureLod(grain,(id+.5)/256.,0.).rg-.5;
    vec2 d=fract(q)-.5-.57*offset;
    float power=smoothstep(.30,.50,n(id+73.));
    float r=max(.036,min(.132,cell*.77));
    return power*(exp(-dot(d,d)/sq(r))+.09*exp(-dot(d,d)/sq(2.*r)));
  }

  void main(){
    float t=world.w, journey=eye.z;
    float pitch=.168+.035*eye.y+.104*journey+.009*sin(.16*t);
    float slope=.208+.07*eye.x-.41*journey+.009*cos(.14*t);
    float turn=.017*t+.135*eye.x+.43*journey;
    float pix=1./world.z;
    vec2 p=rot(-slope)*((gl_FragCoord.xy-world.xy)*pix);
    float halo=length(p*vec2(.83,1.11));
    if(halo>3.15)discard;
    float bulge=length(p*vec2(.87,1.2));
    float core=length(p*vec2(.96,1.13));
    vec3 cream=vec3(1.,.808,.592), mist=vec3(.52,.715,1.);
    vec3 glow=mist*(.118*exp(-sq(halo/1.35))+.059*exp(-sq(halo/1.89)));
    glow+=mix(cream,vec3(.864,.869,1.),smoothstep(.27,1.4,bulge))*
          (.935*exp(-2.67*bulge)+2.1*exp(-4.74*bulge));
    glow+=vec3(1.,.95,.87)*(2.03*exp(-9.12*core)+5.95*exp(-sq(core/.062)));

    // Old stars in the spheroid and faint outlying globular clusters.
    vec2 glob=rot(.23*turn)*p;
    float field=n(glob*101.)+.44*n(glob*43.);
    float broad=exp(-sq(halo/1.85));
    float lights=textureLod(sky,glob*.143,0.).r;
    glow*=1.+.131*field+.048*n(glob*17.);
    glow+=mix(mist,cream,.5+field)*broad*(.92*lights+
      1.36*clusters(glob,10.1,pix*10.1)+.44*clusters(glob+7.,22.,pix*22.));

    float co=sqrt(1.-pitch*pitch);
    float v=p.y/pitch;
    float projected=world.z*pitch;
    // Depth of the disc relative to the projected stellar bulge.
    float behind=.5-.5*v*inversesqrt(v*v+.39*dot(p,p)+.064);
    vec3 front=glow*(1.-behind);
    vec3 lit=glow*behind;
    float band=length(p/vec2(1.,pitch+.057));
    float young=exp(-sq((band-1.52)/.665));
    lit+=mix(cream,mist,.48)*(.31*exp(-sq(band/1.72))+.12*young);
    float optical=0.;

    if(abs(p.y)<2.7*pitch+.24 && abs(p.x)<2.66){
      // Intersect the same ray with planes at successively greater heights.
      // The dark near edge moves across the bulge as inclination changes.
      for(int j=-3;j<=3;j++){
        float h=.023*float(j);
        vec2 disk=vec2(p.x,(p.y-h*co)/pitch);
        float r=length(disk);
        if(r>2.62)continue;
        vec2 uv=rot(turn)*disk;
        float coarse=knots(uv*4.9);
        vec2 lanes=vec2(uv.x*26.+uv.y*12.,r*81.);
        float fray=knots(lanes+vec2(h*22.,coarse*3.4));
        float fine=n(uv*94.+lanes+27.*h);
        float ridge=r+.09*coarse+.028*fray;
        float clouds=exp(.86*coarse+1.1*fray+.58*fine);
        float fall=1.-smoothstep(1.89,2.59,r);
        float high=exp(-sq((h+.015*coarse)/.05));
        float dust=exp(-sq((h+.016*fray)/.034));
        float belt=exp(-sq((ridge-1.731)/.25));
        float streams=exp(-sq((ridge-1.329)/.092))+.48*exp(-sq((ridge-1.16)/.065));
        float tau=(1.14*belt+.29*streams+.078*exp(-sq((ridge-1.1)/.83)))
                  *clouds*dust*fall*mix(.11,1.,behind);
        vec3 transmission=exp(-vec3(.856,1.19,1.57)*tau);
        optical+=tau;
        float clumps=smoothstep(.16,.86,coarse+fray*.79+.34*fine);
        float burst=exp(-sq((ridge-2.079)/.167))+.49*exp(-sq((ridge-1.19)/.146));
        float pin=textureLod(sky,uv*.099+float(j)*.175,0.).r*
                  smoothstep(9.,69.,projected);
        vec3 newStars=mix(vec3(.365,.627,1.),vec3(1.,.59,.62),smoothstep(.4,.65,coarse));
        vec3 stars=newStars*burst*(.06+.36*clumps+1.14*pin);
        stars+=mix(cream,mist,.62)*(.069+.079*coarse+.048*fray+.87*pin)*(.7+.31*burst);
        stars*=high*fall*mix(.49,1.,behind);
        lit=lit*transmission+stars*sqrt(transmission);
      }
      // Thin foreground streamers and patchy star formation just outside
      // the opaque dust lane follow the same orbit as the thick disc.
      vec2 disk=rot(turn)*vec2(p.x,(p.y-.046)/pitch);
      float radial=length(disk);
      float mottling=knots(13.*disk);
      float arc=radial+.034*mottling;
      vec2 strandUV=vec2(arc*43.,disk.x*26.+disk.y*13.)+mottling*.53;
      float threads=n(strandUV)+.57*knots(strandUV*2.1)*smoothstep(12.,72.,projected);
      float strand=smoothstep(.065,.71,threads+.25*mottling);
      float rim=exp(-sq((arc-1.814)/.424))*behind;
      lit*=exp(-rim*vec3(1.,1.26,1.65)*strand);
      lit+=rim*mix(mist,cream,smoothstep(-.23,.32,mottling))*
         (.23*sq(sat(.21-threads+.26*mottling))+
          .52*textureLod(sky,vec2(disk.x*.089,disk.y*.023),0.).r);
    }
    vec3 rgb=tone(lit+front)*(1.-smoothstep(2.67,3.14,halo));
    float a=max(max(rgb.r,max(rgb.g,rgb.b)),1.-exp(-optical));
    color=vec4(rgb,a);
  }
`;
