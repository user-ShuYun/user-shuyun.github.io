(() => {
  'use strict';

  // Axial roll, sub-observer latitude, initial longitude, angular speed,
  // polar radius, ring radius and atmosphere color. Units are radians and radii.
  const catalog = [
    ['ashen-wick',       .38, .13, 2.15, .062, 1,     0, 1.00,.22,.045],
    ['below-snowline',  -.41, .19, 1.09, .051, 1,     0, .28,.86,1.00],
    ['floating-island',  .25, .19, 1.74, .072, 1,     0, .22,1.0,.82],
    ['lujiazui',        -.31, .18,  .65, .043, 1,     0, .95,.59,.225],
    ['mood-letter',     -.42, .28, 1.91,-.067, .954,1.75,1.0,.48,.77],
    ['3d-racing-game',   .50, .32, 2.99, .147, .968,1.57,.54,.26,1.0],
    ['LocalVault',      -.18, .29,  .87,-.053, 1,     0, .71,.88,1.0],
    ['omikuji',         -.46, .18, 1.13, .055, .985,  0, 1.0,.49,.13],
    ['dunkleosteus',     .13, .22, 3.14, .069, 1,     0, .065,.49,1.0],
    ['orbita',           .39, .265,.73, .091, .932,2.08,1.0,.81,.58],
    ['qingjin-arcana',  -.46, .385,1.8, .046, .982,1.66,.38,.98,.79],
    ['fx-kurumi',        .30, .135,.87, .079, .987,   0,.63,.47,1.0],
  ];
  const index = new Map(catalog.map((p,i) => [p[0].toLowerCase(), i]));

  const vertex = `#version 300 es
    uniform vec2 viewport;
    uniform vec4 body;
    uniform vec2 extent;
    out vec2 point;
    void main(){
      vec2 side=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
      point=side*extent;
      gl_Position=vec4((body.xy+point*body.z)/viewport*2.-1.,0.,1.);
    }
  `;

  const fragment = `#version 300 es
    precision highp float;
    precision highp sampler3D;
    in vec2 point;
    out vec4 outColor;

    uniform sampler3D volume;
    uniform vec4 body;       // center in pixels, equatorial radius, opacity
    uniform vec4 orientation;// sine/cosine of roll and latitude
    uniform vec4 state;      // polar radius, longitude, time, focus
    uniform vec3 air;
    uniform vec3 sun;
    uniform int id;

    const float TAU=6.283185307;
    const vec3 eye=vec3(0.,0.,1.);
    const mat3 turn=mat3(.00,-.80,-.60,.80,.36,-.48,.60,-.48,.64);
    float foot;
    float lodBase;
    float clamp01(float x){return clamp(x,0.,1.);}
    float peak(float x,float w){return exp(-abs(x)/w);}
    // Average an exponential highlight over the pixel it crosses. Subpixel
    // filaments keep their light instead of blinking on and off as they move.
    float ribbonLight(float x,float w,float footprint){
      float h=max(.0001,.5*footprint);
      float d=abs(x);
      float a=exp(-abs(d-h)/w), b=exp(-(d+h)/w);
      return (.5*w/h)*((d<h?2.-a:a)-b);
    }
    float line(float x,float width,float blur){
      return 1.-smoothstep(max(0.,width-blur),width+blur,abs(x));
    }
    mat2 rotate(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    float hash(vec2 cell){
      vec3 p=fract(cell.xyx*vec3(.1031,.1030,.0973));
      p+=dot(p,p.yzx+33.33);
      return fract((p.x+p.y)*p.z);
    }
    // Stable three-dimensional fields; no seam or pinching at the poles.
    vec3 field(vec3 p,float lod){
      return textureLod(volume,p/64.,max(0.,lodBase+lod)).rgb-.5;
    }
    float fbm(vec3 p,float lod){
      float t=field(p,lod).x;
      p=turn*p*2.13+12.3; t+=.555*field(p,lod+1.).y;
      p=turn*p*2.04-15.7; t+=.307*field(p,lod+2.).z;
      p=turn*p*2.03+6.3;  t+=.168*field(p,lod+3.).x;
      p=turn*p*2.08+9.9;  t+=.095*field(p,lod+4.).y;
      return t;
    }
    float grid(vec2 p){
      vec2 d=.5-abs(fract(p)-.5);
      return min(d.x,d.y);
    }
    float spot(vec2 p){
      vec2 q=fract(p)-.5;
      return exp(-18.*dot(q,q));
    }

    struct Material {
      vec3 paint;
      vec3 light;
      float relief;
      float gloss;
      float shine;
    };

    Material volcano(vec3 p, float t) {
      vec3 rock=p*4.1;
      vec3 warp=field(p*3.25,1.5)+field(p*13.,3.7)*.28;
      float bed=fbm(rock+.61*warp,2.);
      float shale=fbm(p*39.,5.3);
      float seam=abs(bed+.046*shale+.023*sin(t*.72+warp.x*7.));
      float secondary=abs(fbm(rock*2.83+warp,3.4));
      float pulse=.85+.24*sin(2.4*t+p.z*14.+warp.z*3.7);
      float heat=.22+smoothstep(-.18,.26,warp.z+.15*shale)*.82;
      float molten=ribbonLight(seam,.026+.17*foot,2.85*foot)*pulse*heat;
      molten+=.62*ribbonLight(secondary,.014+.065*foot,5.*foot)*(1.-smoothstep(.01,.31,seam))*heat;
      float glow=peak(seam,.087)*heat;
      float spark=smoothstep(.44,.59,shale)*peak(seam,.26);
      vec3 fire=vec3(1.25,.17,.011)*(molten*1.9+glow*.42);
      fire+=vec3(1.,.68,.14)*pow(max(0.,molten),2.8)+vec3(.99,.57,.22)*spark;
      float height=clamp01(seam*7.)+.32*shale;
      vec3 base=mix(vec3(.055,.034,.055),vec3(.34,.24,.21),clamp01(height*.65+shale));
      return Material(base,fire,height,.34,21.);
    }

    Material ice(vec3 p,float t) {
      vec3 warp=field(p*4.2,2.)+.22*field(p*15.,4.);
      float ridge=fbm(p*6.7+.5*warp,2.7);
      float plate=fbm(p*2.25+warp*.36,1.);
      float frost=fbm(p*42.,5.4);
      float cracks=ribbonLight(ridge,.018+.095*foot,3.6*foot)+.73*ribbonLight(plate,.012+.05*foot,1.6*foot);
      float deep=1.-smoothstep(-.35,.18,plate+frost*.21);
      vec3 snow=mix(vec3(.94,.98,1.),vec3(.29,.64,.87),deep);
      snow=mix(snow,vec3(.037,.27,.53),clamp01(cracks*.91));
      snow+=frost*.18+.08*ridge;
      float latitude=abs(p.y)+.083*warp.x+.031*sin(p.x*13.+p.z*9.+t*.94);
      vec3 curtain=mix(vec3(.04,.9,.71),vec3(.19,.34,1.),.5+.5*sin(p.x*6.+t));
      float belt=peak(latitude-.66,.035+.19*foot)+.5*peak(latitude-.72,.023);
      float aurora=belt*(.43+.29*sin(p.z*61.+warp.z*9.-t*2.5))+.095*peak(latitude-.7,.13);
      return Material(snow,curtain*aurora+snow*.038,plate+.33*ridge+frost*.23-cracks*.22,.32,41.);
    }

    Material islands(vec3 p,float t){
      vec3 q=p*3.8;
      vec3 wind=field(q,2.);
      float ground=fbm(q+.52*wind,2.)-.065;
      float peaks=fbm(p*37.,5.2);
      float land=smoothstep(-.018,.002,ground);
      float shore=peak(ground,.052);
      vec3 water=mix(vec3(.009,.17,.215),vec3(.015,.92,.76),smoothstep(-.38,.01,ground));
      vec3 forest=mix(vec3(.49,.79,.32),vec3(.008,.31,.16),smoothstep(.005,.17,ground));
      forest+=.29*peaks+.11*wind;
      forest=mix(forest,vec3(.83,.82,.55),smoothstep(.26,.54,ground+peaks*.39));
      vec3 base=mix(water,forest,land)+shore*vec3(.38,.19,.09);
      // Two current velocities avoid painting the cloud layer onto the continents.
      vec3 airPos=p; airPos.xz=rotate(-t*.037)*airPos.xz;
      vec3 w=field(airPos*5.+t*.022,2.3);
      float h=fbm(airPos*vec3(5.7,11.,6.)+w*1.25,3.);
      float cloud=smoothstep(.18,.43,h)*.88;
      base*=1.-smoothstep(.08,.28,h)*.23;
      base=mix(base,vec3(1.,1.,.97),cloud);
      return Material(base,vec3(.009,.037,.031),land*(ground+.18*peaks)+cloud*.11,.63*(1.-land)*(1.-cloud),87.);
    }

    Material city(vec3 p, vec2 ll, float t){
      float shape=fbm(p*3.6,1.85);
      float detail=fbm(p*17.,4.);
      vec2 pos=ll*vec2(36.,16.);
      pos.y+=.29*sin(ll.x*TAU*5.)+.17*detail;
      pos.x+=.19*sin(ll.y*21.);
      float bank=abs(p.y+.19*sin(ll.x*TAU*4.)+.27*shape-.07);
      float river=1.-smoothstep(.023,.082,bank);
      float avenue=grid(pos);
      float suburbs=grid(pos*vec2(4.,3.));
      float density=smoothstep(-.34,.29,shape+.25*detail+.085);
      vec2 tile=pos*vec2(9.,7.);
      float building=hash(floor(tile));
      float fine=1.-smoothstep(.008,.045,foot);
      float phase=mix(.5,hash(floor(pos*2.)),.28+.72*fine);
      float block=smoothstep(.35,.91,building)*(.67+.27*sin(phase*23.+t*.93));
      float cars=pow(max(0.,sin((pos.x-pos.y)*4.+phase*TAU-t*3.)),8.);
      // Below street scale, replace the secondary grid with its mean glow.
      float street=.049+foot*.63;
      float district=mix(4.*street*(1.-2.*street),ribbonLight(suburbs,street,20.*foot),fine);
      float roads=ribbonLight(avenue,.045+foot*.45,5.3*foot)*.83+.42*district;
      float lamps=roads*(.57+.43*phase)+mix(.085,block*spot(tile)*1.4,fine);
      float hot=lamps*density*(1.-river);
      vec3 night=mix(vec3(.036,.05,.085),vec3(.18,.16,.14),density)*.84;
      vec3 lights=mix(vec3(1.,.38,.077),vec3(1.,.82,.43),mix(phase,building,fine)*.83);
      vec3 cityGlow=lights*hot*1.44+vec3(.89,.32,.065)*density*density*.15;
      cityGlow+=vec3(1.,.64,.25)*ribbonLight(bank-.062,.014,1.8*foot)*1.14;
      cityGlow+=vec3(.75,.91,1.)*(cars*ribbonLight(avenue,.022,5.3*foot)*.76+peak(bank,.057)*.19);
      return Material(night,cityGlow,phase*.23+building*.062*fine,.3*river+.19,40.);
    }

    Material gas(vec3 p, float t, bool pink){
      vec3 v=p;v.xz=rotate(t*.012*sin(p.y*32.))*v.xz;
      vec3 g=field(v*4.9,2.3);
      float h=fbm(v*vec3(3.4,17.,3.4)+g*.89,3.5);
      float y=p.y+(pink?.09:.015)*h;
      float broad=fbm(vec3(y*7.3,2.43,5.2),2.7);
      float thin=fbm(vec3(y*66.,v.z*.61,v.x*.61),5.9);
      float ribbon=field(vec3(y*212.,2.76,3.51),7.7).z;
      vec3 c;
      if(pink){
        float mixAmount=smoothstep(-.43,.49,h*.93+broad*.83+.16*sin(y*16.)+p.y*.15);
        c=mix(vec3(.77,.28,.48),vec3(1.04,.855,.83),mixAmount);
        c+=vec3(.95,.51,.31)*smoothstep(.28,.64,-broad+thin*.34)*.44;
        c+=thin*.081+ribbon*.045;
      }else{
        float clouds=.24*broad+.124*thin+.048*ribbon+.061*h;
        float pole=smoothstep(.55,1.,abs(y));
        c=mix(vec3(.972,.818,.584),vec3(.54,.52,.455),pole);
        c+=clouds*vec3(.86,1.25,1.36);
        c+=vec3(.01,.045,.09)*cos(y*21.35);
      }
      return Material(c,c*.022,0.,.055,6.);
    }

    Material lacquer(vec3 p,float t) {
      vec3 q=p*2.4;
      vec3 w=field(q+vec3(0.,0.,t*.02),1.3);
      vec3 v=field(q*2.3+w*.83,2.45);
      float l=fbm(q+1.57*w+.72*v,2.);
      float b=fbm(p*8.+l*2.+w,3.);
      float fine=fbm(p*78.,6.2);
      float foil=ribbonLight(l+.085+.12*b,.021+foot*.31,2.8*foot)+.6*ribbonLight(l+.118+.12*b,.008,2.8*foot);
      float pearl=smoothstep(.13,.38,l+.13*b);
      vec3 pigment=mix(vec3(.59,.036,.028),vec3(1.,.317,.092),clamp01(.56+l*.73+b*.58));
      pigment=mix(pigment,vec3(1.,.884,.672),pearl);
      vec3 leaf=vec3(1.,.79,.28)*(1.+fine*.47);
      pigment=mix(pigment,leaf,clamp01(foil*1.65));
      return Material(pigment,.29*leaf*foil+pigment*.067,.45*l+.14*b+fine*.09,.29+foil*.58,69.);
    }

    Material abyss(vec3 p,float t) {
      vec3 q=p*vec3(3.7,6.7,3.7);
      vec3 current=field(q+vec3(.02*t,.5,-.026*t),2.4);
      vec3 eddy=field(q*2.+current*1.3,3.35);
      float wave=fbm(q*1.25+current*2.38+eddy*.68,3.1);
      float foam=fbm(q*6.+wave*3.,5.5);
      float whitewater=ribbonLight(wave+.15*foam,.046+.22*foot,5.4*foot);
      float pulse=.5+.5*cos(4.*p.x+5.*p.z+wave*8.+t*.66);
      float bloom=smoothstep(.01,.32,eddy.x+.62*current.z+.13*foam);
      vec3 c=mix(vec3(.006,.045,.151),vec3(.035,.36,.85),smoothstep(-.33,.56,wave+foam*.39));
      c+=vec3(.18,.44,.56)*whitewater;
      vec3 life=vec3(.038,.86,.99)*bloom*(whitewater+.19+smoothstep(.27,.55,foam))*(.46+.45*pulse);
      return Material(c,life+vec3(.008,.029,.077),wave*.26+foam*.07,.79,41.);
    }

    Material metal(vec3 p,vec2 ll,float t,bool circuit){
      float y=abs(p.y);
      vec2 uv=ll*vec2(18.,12.);
      float panelID=hash(floor(uv));
      float brush=field(vec3(ll.x*35.,p.y*271.,9.2),7.9).r;
      float seams=grid(uv);
      float edges=1.-line(seams,.016,.019+foot*.83);
      vec2 fine=uv*vec2(3.,4.);
      float sharp=1.-smoothstep(.009,.046,foot);
      float smallID=mix(.5,hash(floor(fine)),sharp);
      float plating=grid(fine);
      float inlay=line(plating,.035,.038+foot*2.)*smoothstep(.12,.91,panelID)*sharp;
      vec2 b=fract(uv);
      float screw=length(abs(b-.5)-.395);
      float stud=ribbonLight(screw-.023,.013,3.3*foot);
      float seam=line(y,.113,.013+foot);
      float trim=line(y-.124,.015,.009+foot);
      float cap=line(y-.866,.024,.013+foot);
      float base=(.40+.41*panelID+brush*.059+smallID*.075);
      base*=.35+.65*edges;
      base*=1.-.51*inlay;
      base*=1.-.68*seam-.6*cap;
      base+=.16*stud+.19*trim;
      float seamDash=mix(.25,smoothstep(.66,.84,fract(uv.x*6.)),sharp)*line(y-.07,.01,.006+foot)*sharp;
      vec3 c=vec3(.89,.95,.98)*base;
      vec3 lum=vec3(.0);
      if(circuit){
        c*=vec3(.23,.21,.49);
        float a=fract(ll.x+t*.104);
        float s=fract(ll.x-t*.13);
        float track=ribbonLight(y-.217,.016+.23*foot,foot)*(.34+.74*a);
        float lap=ribbonLight(y-.304,.012+.13*foot,foot)*(.34+.74*s);
        vec3 cyan=vec3(.01,.93,1.);
        vec3 pink=vec3(.89,.136,1.);
        lum=cyan*track+pink*lap;
        lum+=pink*(line(y,.04,.024+foot)*(.4+.64*pow(s,3.))+.32*peak(y,.13));
        lum+=cyan*ribbonLight(seams,.017,3.4*foot)*panelID*step(.61,panelID)*.72;
        lum+=.9*cyan*seamDash+.58*cyan*cap*fract(a*7.);
        lum+=pink*.8*peak(y-.616,.046)*smoothstep(.25,.76,s);
      }else{
        c+=vec3(.13,.15,.18)*line(y-.446,.02,.01+foot);
        float beacons=step(.73,panelID)*step(.86,hash(floor(fine)))*sharp;
        lum+=vec3(.086,.78,.995)*(.74*peak(y,.021+.25*foot)+peak(y,.075)*.43);
        lum+=vec3(.22,.78,.94)*beacons*edges*.8+vec3(.75,.91,1.)*seamDash;
        lum+=vec3(1.,.32,.047)*line(y-.86,.009,.006+foot)*smoothstep(.42,.80,sin(uv.x*3.+t));
      }
      return Material(c,lum,base*.175+edges*.082,.54+.58*base,37.);
    }

    // Celadon and gold leaf. A vein and the stars set into it rotate together.
    Material arcana(vec3 p,vec2 ll,float t) {
      vec3 q=p*3.4+field(p*4.7,2.3)*1.85;
      float tide=fbm(q+1.1,1.7);
      float wisp=fbm(turn*q*3.24+tide*1.8,3.55);
      float stone=.78*tide+.22*wisp+.16*p.y;
      float vein=stone+.052*sin(p.x*18.+wisp*2.);
      float glaze=smoothstep(-.31,.38,stone);
      vec3 paint=mix(vec3(.013,.064,.107),vec3(.042,.67,.60),glaze);
      paint+=vec3(.44,.44,.26)*smoothstep(.19,.53,stone+.15*wisp);
      paint*=.89+.41*wisp;
      float foil=ribbonLight(vein-.062,.012,2.4*foot);
      float threads=ribbonLight(vein+.016,.004,3.5*foot)+.47*ribbonLight(vein-.12,.005,3.5*foot);
      vec3 brass=vec3(1.,.647,.198);
      paint=mix(paint,brass,clamp01(foil*1.31+.67*threads));
      vec3 lum=brass*(foil*.55+threads*.13+peak(vein-.062,.095)*.057);
      float a=ll.x*TAU;
      float band=.225*sin(3.*a)+.14*cos(a*7.)+.079*sin(a*11.);
      float route=p.y-band;
      float dx=abs(fract(ll.x*28.+.5)-.5)*TAU/28.;
      float pin=length(vec2(dx,route*.79));
      float pulse=.77+.23*cos(3.*a-t*.58);
      float shining=ribbonLight(pin,.014,foot)*2.8+peak(pin,.045)*.42;
      lum+=vec3(1.,.824,.436)*pulse*(shining+ribbonLight(route,.0038,foot*1.6)*.61);
      float frosted=fbm(13.*p,3.8);
      float speck=step(.78,hash(floor(ll*vec2(96.,48.))))*spot(ll*vec2(96.,48.));
      lum+=vec3(1.,.875,.51)*speck*(1.-smoothstep(.009,.04,foot))*.76;
      return Material(paint,lum,stone*.33+.08*wisp+.055*frosted-.027*foil,.63+glaze*.33,39.);
    }

    // A periodic fictional price series. Adjacent candles share their open/close,
    // including the wrap at the back of the planet.
    float quote(float a,float t) {
      return .19*sin(a*3.+.24*t)+.108*sin(a*6.+1.51)+.056*cos(a*13.-.41*t)
             +.052*sin(a*22.-.125*t)+.039*sin(a*35.+.25*t);
    }
    Material kurumi(vec3 p,vec2 ll,float t) {
      vec3 up=vec3(1.,.105,.215),down=vec3(.035,.99,.704);
      float a=ll.x*TAU;
      float flow=fbm(p*vec3(4.,12.,4.)+vec3(0.,0.,.065*t),3.55);
      float ice=fbm(turn*p*16.+flow,4.2);
      float v=p.y+.042*flow;
      vec3 paint=mix(vec3(.016,.032,.09),vec3(.13,.123,.342),smoothstep(-.48,.38,flow));
      paint+=vec3(.108,.305,.62)*smoothstep(.33,.76,abs(v))*(.64+.94*flow+.36*ice);
      vec2 chart=vec2(ll.x*32.,p.y*8.);
      float detail=1.-smoothstep(.01,.061,foot);
      float ruling=ribbonLight(grid(chart),.026,foot*5.8)*.24*(1.-smoothstep(.39,.86,abs(p.y)));
      vec3 lum=vec3(.32,.59,.85)*ruling;
      const float cols=64.;
      float ix=floor(ll.x*cols);
      float left=ix*TAU/cols;
      float o=quote(left,t),c=quote(left+TAU/cols,t);
      float dx=(fract(ll.x*cols)-.5)*TAU/cols;
      float dy=p.y-(o+c)*.5;
      float h=max(.017,.5*abs(o-c));
      float wickHeight=h+.06+.056*hash(vec2(mod(ix,cols),1.2));
      vec3 ticker=mix(down,up,smoothstep(-.006,.006,c-o));
      float bar=line(dx,.031,foot*.72)*line(dy,h,foot);
      float wick=ribbonLight(dx,.006,foot)*line(dy,wickHeight,foot);
      float glow=peak(max(0.,abs(dy)-h),.063)*peak(dx,.053);
      float mid=.19*sin(a*3.+.24*t)+.076*sin(a*6.+1.51);
      float average=p.y-mid;
      vec3 smear=mix(down,up,smoothstep(-.22,.22,cos(a*3.+.24*t)+.73*cos(a*6.+1.51)));
      lum+=ticker*(1.3*bar+.94*wick+.42*glow)*(.54+.46*detail);
      lum+=smear*peak(average,.158)*(.67-.52*detail);
      lum+=vec3(1.,.715,.245)*ribbonLight(average+.105,.0055,foot*1.15)*(.53+.42*detail);
      float edge=abs(v)-.56;
      float sparkle=spot(ll*vec2(136.,68.))*step(.69,hash(floor(ll*vec2(136.,68.))));
      lum+=mix(up,down,smoothstep(-.16,.16,p.y))*(peak(edge,.12)*.16+sparkle*detail*smoothstep(.33,.53,abs(p.y)));
      return Material(paint,lum,.10*flow+.031*ice,.84,56.);
    }

    Material material(vec3 local,float t) {
      vec2 ll=vec2(atan(local.x,local.z)/TAU+.5,asin(clamp(local.y,-1.,1.))/(.5*TAU)+.5);
      if(id==0)return volcano(local,t);
      if(id==1)return ice(local,t);
      if(id==2)return islands(local,t);
      if(id==3)return city(local,ll,t);
      if(id==4||id==9)return gas(local,t,id==4);
      if(id==5||id==6)return metal(local,ll,t,id==5);
      if(id==7)return lacquer(local,t);
      if(id==10)return arcana(local,ll,t);
      if(id==11)return kurumi(local,ll,t);
      return abyss(local,t);
    }

    // The disc is intersected analytically, so its near edge covers the
    // body while its far edge recedes into the night-side shadow.
    vec4 disc(float radius,float phi,float t,float footprint) {
      float detail=field(vec3(radius*107.,11.7,2.48),6.3).x;
      if(id==10){
        float u=(phi+.103*t)/TAU;
        float ring=line(radius-1.466,.143,footprint);
        float rail=ribbonLight(abs(radius-1.465)-.148,.015,footprint);
        float wire=ribbonLight(radius-1.223,.009,footprint);
        float marks=abs(fract(u*72.+.5)-.5);
        float sector=abs(fract(u*12.+.5)-.5);
        float notch=ribbonLight(marks,.05,footprint*7.8)*line(radius-1.55,.063,footprint);
        vec2 at=vec2(sector*TAU/12.*radius,radius-1.443);
        float crest=abs(at.x)+abs(at.y)*.7;
        float star=ribbonLight(crest,.029,footprint)*2.6;
        float hatch=ribbonLight(crest-.076,.008,footprint);
        vec3 amber=vec3(1.,.745,.30),jade=vec3(.055,.34,.312);
        float glint=.52+.39*cos(3.*phi-.42*t)+.13*detail;
        vec3 col=mix(jade,amber,clamp01(rail*4.+notch*1.7+wire*3.+star+hatch*1.8));
        col+=vec3(.73,.72,.54)*(star+glint*(rail+wire+.8*hatch));
        float alpha=.38*ring+2.1*rail+wire*1.71+notch+star+hatch;
        return vec4(col,clamp01(alpha));
      }
      if(id==9){
        float a=line(radius-1.457,.264,footprint);
        float b=line(radius-1.886,.136,footprint);
        float c=line(radius-2.058,.012,footprint);
        float bands=field(vec3(radius*21.,7.3,5.2),4.3).y+.68*detail;
        float strength=clamp01((a*.94+b*.87+c*.74)*(.89+.34*bands));
        vec3 col=mix(vec3(.74,.585,.48),vec3(1.,.965,.819),clamp01(bands+.51));
        return vec4(col,strength);
      }
      if(id==4){
        float dust=line(radius-1.469,.173,footprint);
        float fine=line(radius-1.72,.015,footprint)+line(radius-1.198,.01,footprint);
        float fleck=field(vec3(radius*85.,cos(phi+t*.36)*11.,sin(phi+t*.36)*11.),6.9).r;
        float shine=.65+.24*sin(2.0*phi+t*.5);
        return vec4(vec3(1.,.71,.775)+shine*.168,clamp01(fine*.93+dust*(.63+detail*.41+fleck*.21)));
      }
      float near=peak(radius-1.31,.014+.63*footprint);
      float far=peak(radius-1.48,.014+.55*footprint);
      float road=line(radius-1.39,.084,footprint);
      float t1=fract((phi+t*1.44)*4./TAU),t2=fract((phi-t*1.91)*3./TAU);
      vec3 tail=vec3(.12,.91,1.)*near*(.68+1.6*pow(t1,5.))
         +vec3(.85,.17,1.)*far*(.68+1.51*pow(t2,5.));
      return vec4(tail+vec3(.075,.031,.173)*road,clamp01((near+far)*2.+road*.59));
    }

    void main(){
      float px=1./body.z;
      float polar=state.x, t=state.z;
      mat2 basis=mat2(orientation.x,-orientation.y,orientation.y,orientation.x);
      vec2 uv=basis*point;
      float ct=orientation.z, st=orientation.w;
      vec3 axis=vec3(0.,ct,st);
      vec3 key=vec3(basis*sun.xy,sun.z);
      float flatten=sqrt(polar*polar*ct*ct+st*st);
      float rad=length(uv/vec2(1.,flatten));
      bool hasRing=id==4||id==5||id==9||id==10;
      float r=length(vec2(uv.x,uv.y/st));
      bool tracing=hasRing&&r<2.26&&r>1.03;
      if(rad>1.46&&!tracing) discard;
      float z2=max(.0,1.-rad*rad);
      float k=1./(polar*polar)-1.;
      float a=1.+k*st*st;
      float z=sqrt(z2/a)-k*uv.y*ct*st/a;
      vec3 view=vec3(uv,z);
      float latitude=dot(axis,view);
      vec3 n=normalize(view+k*latitude*axis);
      float small=1.-smoothstep(28.,142.,body.z);
      foot=px/max(.28,n.z);
      lodBase=log2(foot)-.76+.64*small;
      float keyRim=max(0.,dot(uv,key.xy)/max(.01,rad));
      float edge=max(0.,rad-1.);
      float thickness=(id==8||id==2||id==1)?.68:.43;
      float glow=(.17+.83*keyRim+state.w*.39)*(
        thickness*exp(-edge/(.022+px*.58))+.23*exp(-edge*11.5));
      glow*=1.-smoothstep(1.18,1.299,rad);
      vec4 layer=vec4(air*glow,glow*.75);
      if(rad<1.+px*1.1){
        vec3 p=vec3(view.x,latitude/polar,dot(view,vec3(0.,-st,ct)));
        p.xz=rotate(state.y)*p.xz;
        Material m=material(p,t);
        // Convert the height field's screen-space slope to a tangent normal.
        vec2 relief=clamp(vec2(dFdx(m.relief),dFdy(m.relief))*body.z,-72.,72.);
        float bump=(id==0?.016:id==1?.012:id==2?.02:id==3?.006:id==7?.011:id>=10?.009:.021);
        vec3 grad=vec3(basis*relief,0.);
        vec3 normal=normalize(n-(grad-n*dot(grad,n))*bump*(1.-.6*small)*smoothstep(.05,.39,n.z));
        float illum=dot(key,n);
        float day=pow(smoothstep(-.16,1.,mix(illum,dot(key,normal),.74)),.47);
        float reflection=max(0.,dot(normal,normalize(key+eye)));
        float spec=.75*m.gloss*pow(reflection,m.shine)*smoothstep(-.04,.43,illum);
        float grazing=clamp01(1.-n.z);
        float rim=grazing*grazing;
        float nightScatter=pow(max(0.,dot(n,vec3(basis*vec2(.88,-.25),-.28))),2.);
        vec3 indirect=vec3(.013,.016,.029)+air*.037+m.paint*.057;
        if(hasRing&&latitude*dot(axis,key)<0.){
          vec3 landing=view-key*latitude/dot(axis,key);
          float dist=length(landing);
          if(dist>1.06&&dist<2.18){
            float phi=id==10?atan(landing.z/ct,landing.x):.0;
            day*=1.-.76*disc(dist,phi,t,px).a;
          }
        }
        vec3 lit=m.paint*(day*(1.+.095*small))+spec*vec3(1.,.97,.92)+indirect;
        lit+=m.light*(.96+.28*small)+vec3(.12,.17,.29)*nightScatter;
        if(id==6 || id==5){
          vec3 refl=reflect(-eye,normal);
          float shine=peak(refl.y+.21-.21*refl.x,.109);
          lit+=vec3(.49,.68,.84)*shine*(id==6?.86:.26);
        }
        lit+=air*(thickness+.13)*rim*(.21+keyRim+.20*state.w);
        lit+=vec3(.9,.945,.995)*rim*rim*(.10+.31*keyRim);
        // Roll intense specular and emissive highlights into the display range.
        vec3 excess=max(vec3(0.),lit-.697);
        lit+=.303*(1.-exp(-excess*3.3))-excess;
        lit+=(hash(gl_FragCoord.xy)-.5)*(.013+.024*day);
        float solid=1.-smoothstep(1.-.79*px,1.+.79*px,rad);
        layer=mix(layer,vec4(lit,1.),solid);
      }
      if(tracing&&(uv.y<=0.||rad>1.-px)){
        float footprint=px*length(vec2(uv.x,uv.y/(st*st)))/r;
        vec3 pos=vec3(uv,-uv.y*ct/st);
        float phi=atan(pos.z/ct,pos.x);
        vec4 ice=disc(r,phi,t,footprint);
        float trace=length(pos+max(0.,-dot(pos,key))*key);
        float visibility=smoothstep(.95,1.03,trace);
        ice.rgb*=mix(id==5?.72:.17,1.,visibility)*(.92+.09*pos.z);
        if(uv.y>0.)ice.a*=smoothstep(1.-px,1.+px,rad);
        layer=mix(layer,vec4(ice.rgb,1.),ice.a);
      }
      outColor=vec4(clamp(layer.rgb,vec3(0.),vec3(1.)),clamp01(layer.a))*body.w;
    }
  `;

  function build(gl) {
    const program=orbitPrograms.take(gl,vertex,fragment);
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const uniforms={};
    for(const key of ['viewport','extent','body','orientation','state','id','sun','air','volume']){
      uniforms[key]=gl.getUniformLocation(program,key);
    }
    // One mipmapped, repeatable noise volume shared by all planets.
    const tex=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D,tex);
    gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    const field=new Uint8Array(64*64*64*4);
    let seed=0x4c41ad;
    const words=new Uint32Array(field.buffer);
    for(let k=0;k<words.length;k++){
      seed^=seed<<13;
      seed^=seed>>>17;
      seed^=seed<<5;
      words[k]=seed;
    }
    gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,64,64,64,0,gl.RGBA,gl.UNSIGNED_BYTE,field);
    gl.generateMipmap(gl.TEXTURE_3D);
    gl.uniform1i(uniforms.volume,0);
    return uniforms;
  }

  const options={alpha:true,depth:false,stencil:false,antialias:false};
  window.createWorlds=function(canvas){
    const gl=canvas.getContext('webgl2',options);
    if(!gl)return null;
    let u=build(gl),dpr=1;
    canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
    canvas.addEventListener('webglcontextrestored',()=>{u=build(gl)});
    function resize(w,h,ratio=1){
      dpr=ratio;
      const W=Math.max(1,Math.round(w*ratio)),H=Math.max(1,Math.round(h*ratio));
      if(canvas.width!==W)canvas.width=W;
      if(canvas.height!==H)canvas.height=H;
    }
    function draw(objects,time=0,mx=0,my=0){
      if(gl.isContextLost())return;
      const w=canvas.width,h=canvas.height;
      gl.viewport(0,0,w,h);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.viewport,w,h);
      const x=-.76+mx*.17,y=.56-my*.19,z=.42;
      const length=Math.hypot(x,y,z);
      gl.uniform3f(u.sun,x/length,y/length,z/length);
      for(const item of objects){
        const id=index.get(item.slug?.toLowerCase());
        if(id===undefined || !(item.r>0) || item.alpha===0)continue;
        const [,roll,tilt,origin,speed,polar,ring,red,green,blue]=catalog[id];
        const f=Math.max(0,Math.min(1,item.focus||0));
        const a=roll+mx*(.035+.105*f);
        const b=tilt+my*(.046+.074*f);
        const spin=origin+time*speed-mx*(.075+f*.33);
        gl.uniform1i(u.id,id);
        gl.uniform2f(u.extent,Math.max(1.47,ring+.19),1.47);
        gl.uniform4f(u.body,item.x*dpr,h-item.y*dpr,item.r*dpr,item.alpha??1);
        gl.uniform4f(u.orientation,Math.cos(a),Math.sin(a),Math.cos(b),Math.sin(b));
        gl.uniform4f(u.state,polar,spin,time,f);
        gl.uniform3f(u.air,red,green,blue);
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      }
    }
    return {resize,draw};
  };
  window.createWorlds.warm=(canvas,ready)=>orbitPrograms.warm(canvas,options,[[vertex,fragment]],ready);
})();
