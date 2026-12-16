(() => {
  'use strict';
  const {sin,cos,abs,min,max,exp}=Math;
  const clamp=(n,a=0,b=1)=>min(b,max(a,n));
  const lerp=(a,b,t)=>a+(b-a)*t;
  function step(a,b,q){const u=clamp((q-a)/(b-a));return u*u*(3-2*u)}
  const pulse=(q,x,r)=>exp(-(((q-x)/r)**2));

  // Cubic Hermite interpolation with bounded slopes. Distances along the
  // flight are independent of how fast the wheel or trackpad was moved.
  function spline(keys){
    const tangents=keys.map((row,i)=>row.map((v,c)=>{
      if(i===0||i===keys.length-1)return 0;
      const p=keys[i-1],n=keys[i+1];
      const a=(v-p[c])/(row[0]-p[0]),b=(n[c]-v)/(n[0]-row[0]);
      return a*b>0?2*a*b/(a+b):0;
    }));
    return q=>{
      let k=0;
      while(k<keys.length-2&&q>keys[k+1][0])k++;
      const a=keys[k],b=keys[k+1],span=b[0]-a[0],u=clamp((q-a[0])/span);
      const result=[];
      for(let c=1;c<a.length;c++){
        result.push(lerp(a[c],b[c],u*u*(3-2*u))+
          span*u*(1-u)*((1-u)*tangents[k][c]-u*tangents[k+1][c]));
      }
      return result;
    };
  }

  // Position XYZ, pan, pitch, bank in radians, focal length multiplier.
  // Each main planet is fixed in world coordinates for the entire fly-by.
  const rail=spline([
    [0,0,0,0, 0,0,0,1],
    [.18,.05,-.055,.14, -.035,.034,.028,1.045],
    [.38,.02,-.143,.48, -.09,.10,.134,1.11],
    [.56,-.16,-.11,.816, .056,.048,.21,.83],
    [.73,-.121,.018,1.79, .174,-.04,.091,.859],
    [1,0,0,2.46, 0,0,0,1],
    [1.26,.04,.105,2.668, -.091,-.046,-.11,1.05],
    [1.54,.224,.026,3.248, .059,.029,-.404,.864],
    [1.76,.038,-.072,4.31, -.104,.012,.214,.803],
    [1.98,-.075,.01,5.011, -.028,.072,.132,.931],
    [2.22,0,0,5.52, 0,0,0,1],
    [2.42,.153,-.232,5.782, .052,.035,-.082,1.07],
    [2.57,.214,-.414,6.073, .006,.006,-.162,1.17],
    [2.72,.268,-.526,6.357, -.064,.044,-.224,.93],
    [2.86,.251,-.337,6.854, -.19,.205,-.146,.814],
    [3.07,.047,-.059,7.727, -.086,.016,.092,.912],
    [3.27,0,0,8.13, 0,0,0,1],
    [3.47,.067,-.019,8.371, -.062,.038,.139,1.076],
    [3.66,.187,.058,8.674, -.112,-.175,.23,.944],
    [3.83,.278,.08,9.086, .046,-.232,.309,.794],
    [4.05,.11,.085,10.059, .078,-.038,.111,.874],
    [4.27,0,0,10.7, 0,0,0,1],
    [4.54,-.031,.181,11.041, .066,-.017,-.073,1.05],
    [4.77,-.153,.239,11.603, -.11,-.136,-.201,.88],
    [4.96,-.085,.093,12.601, -.095,-.065,-.056,.91],
    [5.19,0,0,13.113, 0,0,0,1],
    [5.4,.083,-.036,13.32, -.115,.017,.147,1.016],
    [5.71,.275,-.265,13.67, -.45,-.144,.519,.794],
    [6.05,.32,-.38,13.88, -1.01,-.26,.359,.87],
    [6.32,.342,-.457,14.02, -1.43,-.146,.101,1],
    [6.89,.384,-.57,14.39, -1.53,.068,-.22,.688],
    [7.4,.43,-.4,15, -1.37,.083,.074,1],
    [7.973,.536,-.28,15.72, -1.21,.16,.277,.79],
    [8.55,.443,-.482,16.35, -1.45,.001,-.012,1],
    [9.116,.64,-.32,17.02, -1.31,-.094,.181,.883],
    [9.7,.76,-.28,17.83, -1.38,.01,.03,1],
    [10.356,.68,-.22,18.85, -1.59,.087,-.197,.737],
    [10.85,.61,-.15,19.43, -1.48,-.06,-.032,1],
    [11.47,.56,-.12,20.74, -1.3,.106,.295,.75],
    [12,.47,-.19,21.36, -1.39,.025,.04,1],
    [12.61,.38,-.09,22.39, -1.59,-.087,-.312,.809],
    [13.15,.5,0,23, -1.45,.028,.013,1],
    [13.78,.41,.14,23.79, -1.62,-.089,-.284,.86],
    [14.3,.44,.235,24.5, -1.555,-.018,.016,1],
    [14.91,.355,.14,25.49, -1.34,.046,.16,1.16],
    [15.45,.36,.21,26.26, -1.49,-.03,0,1],
    [15.88,.315,.216,26.46, -1.34,.127,.328,1.14],
    [16.36,.298,.251,27.44, -1.12,.2,.612,.94],
    [17.03,0,0,27.94, -1,0,0,1]
  ]);
  const portraitOffset=spline([
    [0,0],[.23,-.06],[.54,-.47],[.69,-.49],[1,0],[1.53,.385],[1.72,.437],
    [2.22,0],[2.57,-.21],[2.78,-.22],[3.27,0],[3.64,.29],[3.88,.401],
    [4.27,0],[4.75,-.307],[4.97,-.12],[5.19,0],[6,0]
  ]);
  const poses=[
    [2,0,.721,.479,.407,.345,.425],[3,1,.267,.456,.334,.366,.411],
    [4,2.22,.731,.479,.452,.356,.434],[5,3.27,.31,.462,.302,.361,.307],
    [6,4.27,.695,.421,.344,.365,.408],[7,5.19,.29,.469,.39,.36,.421]
  ];
  // A physical follow distance controls the projected size of the traveller.
  // The controls leave the opposite side open for the typographic captions.
  const follows=spline([
    [0,.466,.657,1.02],[.16,.528,.567,.79],[.32,.654,.294,.56],
    [.469,.513,.352,1.11],[.573,.358,.5,1.4],[.786,.462,.689,.92],
    [1,.533,.371,1.13],[1.258,.414,.31,.91],[1.43,.352,.58,.72],
    [1.55,.477,.649,1.12],[1.68,.681,.368,1.46],[1.811,.458,.387,.70],
    [1.981,.296,.476,1.31],[2.22,.46,.316,.98],[2.456,.31,.485,.763],
    [2.62,.554,.392,.589],[2.799,.653,.291,1.47],[2.929,.55,.423,1.7],
    [3.11,.391,.681,1.31],[3.27,.414,.586,.97],[3.476,.577,.446,.64],
    [3.66,.50,.526,1.13],[3.774,.35,.6,1.57],[3.97,.461,.31,1.18],
    [4.27,.529,.649,.96],[4.599,.486,.56,.81],[4.754,.637,.33,.64],
    [4.945,.54,.254,1.38],[5.19,.424,.295,1.1],[5.461,.563,.507,.75],
    [5.74,.67,.64,.61],[6.029,.724,.652,.795],[6.32,.604,.795,1.09],
    [6.71,.503,.515,2.1],[6.92,.505,.472,2.8],[7.12,.772,.264,1.63],
    [7.4,.518,.68,.97],[7.69,.337,.801,.68],[7.985,.452,.523,1.76],
    [8.258,.633,.398,1.44],[8.55,.385,.726,1.08],[8.886,.215,.526,.85],
    [9.14,.44,.378,1.156],[9.425,.582,.31,1.45],[9.7,.52,.606,1.05],
    [10.071,.716,.671,.724],[10.37,.563,.427,.962],[10.587,.429,.247,1.254],
    [10.85,.451,.361,1.16],[11.12,.344,.61,.86],[11.399,.49,.479,2.86],
    [11.72,.616,.257,1.37],[12,.489,.632,.93],[12.286,.76,.634,.883],
    [12.56,.536,.463,2.26],[12.809,.646,.305,1.03],[13.15,.622,.723,.925],
    [13.414,.493,.674,1.14],[13.755,.386,.347,.67],[14.019,.68,.289,.908],
    [14.3,.529,.636,1.15],[14.63,.688,.504,1.93],[14.89,.509,.458,2.56],
    [15.14,.55,.293,1.36],[15.45,.537,.7,1.07],[15.569,.628,.77,1.065],
    [15.75,.823,.592,1.35],[15.9,.731,.316,1.48],[16.03,.508,.474,2.42],
    [16.36,.5,.478,1.65]
  ]);
  const deepDrift=spline([
    [6.69,.5,.478],[6.97,.542,.441],[7.4,.64,.61],[7.72,.47,.711],
    [7.98,.439,.55],[8.21,.482,.431],[8.55,.271,.474],[8.82,.306,.506],
    [9.2,.505,.461],[9.7,.718,.474],[10.04,.648,.46],[10.25,.503,.475],
    [10.85,.30,.47],[11.19,.333,.537],[11.446,.499,.475],[12,.69,.47],
    [12.32,.578,.395],[12.599,.49,.474],[13.15,.741,.472],[13.415,.751,.417],
    [13.8,.47,.46],[14.3,.68,.48],[14.62,.618,.479],[14.895,.507,.481],
    [15.45,.716,.482],[15.8,.642,.483],[16.05,.5,.478]
  ]);
  window.createVoyage=()=>{
    let w,h,tall,short,base,fx,fy,planets;
    let guideX=0,guideY=0,gx=0,gy=0,record=[];
    function resize(width,height){
      w=width;h=height;tall=h>=w;short=min(w,h);base=max(h,.594*w);
      fx=w/base;fy=h/base;
      planets=poses.map(([i,at,x,y,size,py,ps])=>({
        i,at,x:tall?0:(x-.5)*fx,y:((tall?py:y)-.5)*fy,z:rail(at)[2]+1,
        radius:(tall?min(ps*w,h*.198):min(h*size,w*(i===5?.202:.25)))/base
      }));
      record=[];
    }
    function sample(q,t,mx,my,velocity,inertia,reduced){
      const [a,b,z,yaw,pitch,bank,lens]=rail(q);
      const speed=reduced?0:min(1,abs(velocity)*.357);
      const response=reduced?0:inertia;
      const x=(a+(tall?portraitOffset(q)[0]:0)-mx*.018)*fx;
      const y=(b-my*.021)*fy;
      const yawRad=yaw*min(1,fx*.87)+mx*.009;
      const pitchRad=pitch*fy+my*.009;
      const roll=bank+.018*mx+response*.047;
      const focal=lens*(1-.083*speed);
      const f=base*focal;
      function project(X,Y,Z,r){
        const dx=X-x,dy=Y-y,dz=Z-z;
        const u=dx*cos(yawRad)-dz*sin(yawRad),v=dx*sin(yawRad)+dz*cos(yawRad);
        const vertical=dy*cos(pitchRad)-v*sin(pitchRad);
        const depth=dy*sin(pitchRad)+v*cos(pitchRad);
        const factor=f/max(depth,.035);
        return {x:w*.5+factor*(u*cos(roll)+vertical*sin(roll)),
          y:h*.5+factor*(vertical*cos(roll)-u*sin(roll)),r:r*factor,z:depth};
      }
      const bodies=[];
      for(const anchor of planets){
        const {i,at}=anchor,d=q-at;
        if(d< -1.19||d>.88||q>5.36)continue;
        const p=project(anchor.x,anchor.y,anchor.z,anchor.radius);
        if(p.z<=.04)continue;
        const under=step(3.33,3.94,q);
        const ringApproach=step(3.28,3.55,q);
        const passAngle=.27+.064*mx+.021*my+.073*sin((q-3.66)/.38*2.5);
        const dolly=step(-.25,.62,d);
        const orbit=i===2?step(.04,.65,q)*.209:0;
        p.i=i;p.depth=-p.z;
        p.roll=roll+[0,0,-.048,-.219,-.314,.027,-.19,.126][i]+.168*d;
        if(i===5)p.roll=lerp(p.roll,passAngle-.426,ringApproach);
        p.spin=-t*(i===4?.023:.0093)-q*.069-orbit-mx*.029-.058*dolly;
        p.phase=.176-.11*dolly;
        p.incline=.043*my*(i===5?1-ringApproach:1)+(i===5?.075-.57*under:i===2?.16*dolly:i===4?-.225*dolly:0);
        p.alpha=step(i===2?-1.19:-.92,i===2?-.64:i===6?-.42:-.562,d)*(1-step(.686,.87,d))*step(.042,.17,p.z);
        p.sunlight=(i===3||i===5||i===7)?1:0;
        p.close=clamp(anchor.radius/Math.max(.23,Math.hypot(anchor.x-x,anchor.y-y,anchor.z-z)),0,.93);
        if(i===5){
          // The forward arc resolves into separately lit ice before we reach the plane.
          p.close*=lerp(.36,1,step(3.34,3.67,q));
          p.ringOpacity=1-step(3.439,3.63,q);
        }
        bodies.push(p);
      }
      return {q,t,x,y,z,roll,focal,speed,yaw:yawRad,pitch:pitchRad,project,bodies,velocity};
    }
    function deep(q,kind,at,frame,mx,my,t){
      const d=(q-at)/1.15;
      let [x,y]=deepDrift(q);
      const near=step(-.63,-.05,d),leave=step(.085,.67,d);
      const size=tall?min(w*.205,h*.115):min(w*.126,h*.192);
      let r=1,alpha=1;
      if(kind==='hale'){
        // Catch the head from behind the tails, then pass below the nucleus.
        r=(.054+.946*step(-.5,-.018,d))*(1+1.38*leave);
        alpha=step(-.571,-.367,d)*(1-step(.34,.653,d));
        x-=.41*leave;y+=.355*leave;
        if(tall)x-=.57;
      }else if(kind==='binary'){
        r=(.019+.981*step(-.545,-.012,d))*(1+.58*leave)*(tall?.94:1);
        alpha=step(-.57,-.49,d)*(1-step(.383,.63,d));
        // Track the warm primary as it takes the next star's place.
        const a=.39*t+.073+d*.68, tilt=.74+.106*my,n=.32+.12*mx;
        const follow=step(.125,.508,d)*size*r*1.01;
        x+=follow*(cos(n)*cos(a)-sin(n)*sin(a)*cos(tilt))/w;
        y-=follow*(sin(n)*cos(a)+cos(n)*sin(a)*cos(tilt))/h;
      }else if(kind==='betelgeuse'){
        r=(1.18+.084*near)*(1+.149*leave);
        alpha=step(-.63,-.413,d)*(1-step(.487,.689,d));
      }else if(kind==='helix'){
        r=(.787+.189*near)*(1+2.68*leave);
        alpha=step(-.61,-.346,d)*(1-step(.479,.69,d));
      }else if(kind==='pinwheel'){
        r=(.025+.975*step(-.49,-.04,d))*(1+2.52*leave);
        alpha=step(-.577,-.342,d)*(1-step(.415,.672,d));
      }else if(kind==='sombrero'){
        // Close on the dust lane until the next core emerges from it.
        r=(.12+.88*near)*(1+3.34*leave);
        alpha=step(-.605,-.29,d)*(1-step(.354,.653,d));
        y-=.082*leave;
      }else if(kind==='pulsar'){
        r=(.015+.923*step(-.511,-.054,d))*(1+1.6*leave);
        alpha=step(-.62,-.482,d)*(1-step(.393,.68,d));
        x+=.426*leave;y-=.291*leave;
      }else{
        r=(.045+1.013*near)*(1+1.38*step(.078,.644,d));
        alpha=step(-.69,-.435,d);
        x-=.13*(1-near);y+=.121*(1-near);
      }
      const rad=r*size*(1-.05*frame.speed);
      const slide=tall?max(0,1-step(15.49,16.06,q))*.019:0;
      const offset=tall?(kind==='binary'?.11:.24):1;
      const anchored=kind==='blackhole'?1-step(15.51,16.01,q):1;
      return {d,alpha,r:rad,x:w*(tall?.5+(x-.5)*offset:x)+mx*size*.09*anchored,
        y:h*(tall?.328+(y-.478)*.61+slide:y)+my*size*.08*anchored};
    }
    function traveler(frame,t,mx,my,dt,pointer,pause){
      const q=frame.q;
      if(q>16.15){record.length=0;return null}
      let [u,v,depth]=follows(q);
      const warp=step(15.69,16.048,q),fall=step(15.935,16.084,q);
      const grip=(1-warp)*(1-.85*pulse(q,6.884,.21));
      const bob=pause?0:1;
      // A forward guide point adds parallax around each turn of the rail.
      const future=rail(q+.087);
      const lead=frame.project(future[0]*fx,future[1]*fy,future[2]+depth,.034);
      u+=clamp((lead.x/w-.5)*.149,-.065,.065)*grip;
      v+=clamp((lead.y/h-.5)*.116,-.061,.061)*grip;
      if(tall){u=.5+(u-.5)*1.14;v=.35+(v-.47)*.674}
      const dx=pointer.x-u*w,dy=pointer.y-v*h;
      const pull=pointer.live&&!pause?pulse(Math.hypot(dx,dy),0,short*.302):0;
      const ds=min(.033,dt);
      gx+=((pull*(dx*.48-dy*.12)-guideX)*92-14*gx)*ds;
      gy+=((pull*(dy*.48+dx*.12)-guideY)*92-14*gy)*ds;
      guideX+=gx*ds;guideY+=gy*ds;
      const x=lerp(w*u,w*.5,fall)+(guideX+short*(.042*mx+.011*sin(t*1.31)*bob))*grip;
      const y=lerp(h*v,h*(tall?.328:.478),fall)+(guideY+short*(.037*my+.012*cos(t*1.12)*bob))*grip;
      const r=(tall?.049:.035)*short/depth*(1-.64*warp)*(1-.8*fall);
      const head={x,y,r,t};
      const old=record[0];
      if(pause||!old||Math.hypot(old.x-x,old.y-y)>.41*short||Math.abs(old.t-t)>.12)record=[];
      record.unshift(head);
      while(record.length>35||t-record.at(-1).t>.46)record.pop();
      const stretch=1+5.25*pulse(q,15.943,.119);
      const heat=.15+.5*pulse(q,9.95,.85)+.41*pulse(q,12,.57)+.49*pulse(q,6.77,.285)+.82*warp;
      return {x,y,r,time:t,mx,my,alpha:1-fall,stretch,angle:Math.atan2(h*(tall?.328:.478)-y,w*.5-x),
        heat,trail:record,light:0,blur:frame.speed*.48};
    }
    return {resize,sample,deep,traveler};
  };
})();
