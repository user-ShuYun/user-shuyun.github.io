(() => {
  'use strict';
  const vertex = `#version 300 es
    void main(){
      vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
      gl_Position = vec4(p * 2.0 - 1.0, 0., 1.);
    }`;

  // View rays in equatorial radii. Z points toward the eye.
  const fragment = `#version 300 es
    precision highp float;
    uniform vec3 body;                  // center in framebuffer pixels, radius
    uniform vec4 orientation;           // roll, elevation, longitude, polar radius
    uniform vec3 light;
    uniform float visibility, proximity, ringVisibility;
    uniform int planet;
    uniform sampler2D surface, clouds, rings, noiseMap;
    out vec4 color;
    const float PI = 3.14159265;
    const float inner = 1.205;
    const float outer = 2.29;
    float noise(vec2 p){return textureLod(noiseMap, p / 256., 0.).r - .5;}
    float grain(vec2 p){return fract(52.982 * fract(dot(p, vec2(.06711,.00583715)))) - .5;}
    vec4 ringMap(float r, float footprint) {
      float u = (r - inner) / (outer - inner);
      float level = clamp(log2(max(1., footprint * 1190.)), 0., 6.);
      vec4 ring = textureLod(rings, vec2(u, .5), level);
      float edge = smoothstep(-footprint, footprint, min(u, 1.-u));
      ring.a = min(1., pow(ring.a, .72) * 1.22) * edge;
      return ring;
    }
    vec3 saturn(vec2 uv, float lod){
      // Cloud ribbons and shear between neighbouring jets.
      vec2 p = uv * vec2(256., 270.);
      float band = noise(p * vec2(.0625, .6));
      float flow = noise(p * vec2(.125, 2.) + band) +
        .38 * noise(p * vec2(.5, 4.5) - band * 2.);
      vec2 q = p * vec2(1., 4.) + flow * 1.7;
      float vortices = noise(q) + noise(q * 2. + flow) * .6 + noise(5. * q) * .24;
      uv.y += (.0016 * flow + .00064 * vortices);
      vec3 c = textureLod(surface, uv, lod).rgb;
      float thread = noise(vec2(12., uv.y * 1470.)) * .055 +
                     noise(vec2(80., uv.y * 3220.)) * .039;
      c = (c - vec3(.84,.764,.65)) * 1.88 + vec3(.816,.707,.579);
      c += thread + vortices * .054 + flow * .04;
      return mix(c, vec3(dot(c,vec3(.32,.54,.14))), .2);
    }
    vec3 jupiter(vec2 uv, float lod){
      // Sheared cloud filaments stay fixed to the rotating surface. Integer
      // longitude frequencies keep the noise field continuous at the seam.
      float detail = smoothstep(.15,.53,proximity) * (1.-smoothstep(.25,1.8,lod));
      vec2 p = uv * vec2(256.,192.);
      float shear = noise(vec2(12.,p.y * .94));
      p.x += shear * 4.;
      float eddy = noise(p * vec2(1.,2.)) + .5 * noise(p * vec2(2.,4.) + shear);
      p.y += eddy * .39;
      vec2 q = p * vec2(3.,8.) + vec2(eddy * 1.6,shear);
      float thread = noise(q) + noise(q*2. - eddy*2.)*.54 + noise(q*4. + shear)*.23;
      uv += detail * vec2(.0012*eddy,.00063*eddy + .0004*thread);
      vec3 c = textureLod(surface,uv,lod).rgb;
      c += detail * (.119*thread + .042*eddy) * vec3(1.,.96,.91);
      return (c-.5)*1.16 + .5;
    }

    void main(){
      vec2 point = (gl_FragCoord.xy - body.xy) / body.z;
      float px = 1.0 / body.z;
      float co = cos(orientation.x), si = sin(orientation.x);
      float ct = cos(orientation.y), st = sin(orientation.y);
      float polar = orientation.w;
      mat2 roll = mat2(co,-si,si,co);
      vec2 uv = roll * point;
      float height = sqrt(polar * polar * ct * ct + st * st);
      float rad = length(uv / vec2(1.,height));
      float k = 1. / (polar * polar) - 1.;
      float a = sqrt(1. + k * st * st);
      float cEye = proximity / a;
      float focal = sqrt(1.-cEye*cEye);
      // Intersect the very same view ray with the equatorial plane. A signed
      // denominator flips near and far as the camera crosses the rings.
      bool sat = planet == 5;
      float slope = cEye * ct / a;
      float denom = st * focal - slope * uv.y;
      float r = length(vec2(st*uv.x,uv.y)) / max(abs(denom),.000001);
      bool onRing = sat && abs(denom) > .000001 && st*denom > 0. && r < outer + .02 && r > inner - .02;
      if (rad > 1.21 && !onRing) discard;
      vec3 sun = normalize(vec3(roll * light.xy, light.z));
      vec3 axis = vec3(0., ct, st);
      vec3 eye = vec3(0., 0., 1.);
      vec3 chroma = vec3(.99,.85,.66);
      if (planet == 2 || planet > 5) chroma = vec3(.25,.56,1.);
      if (planet == 3) chroma = vec3(1.,.56,.29);
      float rim = max(dot(sun.xy, uv / max(rad,.001)),0.);
      float halo = (planet == 0 || planet == 8) ? .035 : planet == 2 ? .99 : .46;
      float d = max(0.,rad - 1.);
      float shine = halo * rim * (exp(-d*81.)*.76 + exp(-d*19.)*.22);
      vec4 layer = vec4(chroma * shine, shine);
      float blot = grain(gl_FragCoord.xy);
      if (rad < 1. + px) {
        // Perspective intersection in unit-sphere space. Keep the apparent
        // silhouette fixed, then undo the polar compression and axial shear.
        float limb = sqrt(max(0.,1.-rad*rad));
        float scale = focal / (1. + cEye * limb);
        vec2 xy = uv * scale;
        float z = (limb + cEye) / (1. + cEye * limb);
        vec3 p = vec3(xy, (z - k*xy.y*ct*st/a) / a);
        eye = normalize(eye - proximity*p);
        float latitude = dot(axis,p);
        vec3 n = normalize(p + axis * latitude * k);
        vec2 tex = vec2(atan(p.x, dot(p,vec3(0.,-st,ct))) / (2. * PI) + orientation.z,
                        .5 - asin(clamp(latitude / polar, -.99999, .99999)) / PI);
        float facing = clamp(dot(n,eye),0.,1.);
        float texelsPerRad = sat ? 475. : 245.;
        if (planet == 2) {
          // Longitude lines converge towards the poles. Match the Earth
          // and cloud footprints to the equirectangular map as it rotates.
          float cosLat = sqrt(max(.2,1.-latitude*latitude));
          texelsPerRad = float(textureSize(surface,0).x)/(2.*PI*cosLat);
        }
        float lod = clamp(log2(px * scale * texelsPerRad / max(.15,facing)),0.,5.);
        vec3 c = sat ? saturn(tex,lod) : planet == 4 ? jupiter(tex,lod) : textureLod(surface,tex,lod).rgb;
        float lightness = dot(n, sun);
        float day = pow(smoothstep(-.108,1.,lightness), .475);
        float grazing = 1. - facing;
        vec3 spec = vec3(0.);
        if (planet == 2){
          float field = textureLod(clouds,tex * vec2(1.0,1.) + vec2(.036,0.),lod).r;
          float water = smoothstep(.08,.25,c.b-c.r);
          c = mix(c*1.12,vec3(1.),smoothstep(.068,.84,field));
          c = mix(c,vec3(.33,.63,1.), .12 + .47*pow(grazing, 2.));
          spec += water*vec3(1.,.94,.84)*.37*pow(max(0.,dot(n,normalize(sun+eye))),40.);
        } else if (planet == 8 || planet == 0 || planet == 3){
          vec3 high = textureLod(surface,tex - sun.xy*vec2(.00085,-.0012),lod).rgb;
          float crags = (c.r-high.r);
          c = (c-.37)*1.25+.37;
          c += crags * 1.2;
          if(planet == 8) c *= vec3(1.03,1.,.99);
          day = pow(max(0., lightness + crags * .96), .68);
        }
        float sunPole = dot(sun,axis);
        if (sat && latitude*sunPole < 0. && abs(sunPole) > .0001) {
          float t = -latitude/sunPole;
          float hit = length(p+sun*t);
          if(hit < outer+.01 && hit > inner-.01)
            day *= 1. - ringMap(hit,px*1.5).a * .73;
        }
        float twilight = smoothstep(-.62,.43,lightness);
        vec3 ambient = vec3(.012,.017,.024) + c * (.014+.036*twilight);
        if(sat) ambient += vec3(.045,.033,.021) * pow(max(0.,1.-abs(latitude)),3.) * (1.-day);
        vec3 lit = c * day * 1.1 + spec + ambient;
        lit = mix(lit, max(lit, chroma * .99), halo * pow(grazing, 2.) * day);
        lit += chroma * (.085 + .29*halo) * pow(grazing,4.) * (.16 + rim);
        if(sat) lit += vec3(.16,.203,.255)*pow(grazing,4.)*(1.-day)*.32;
        lit += (sat ? .042 : .026) * blot * (.18 + day);
        float opacity = 1.-smoothstep(1.-.77*px,1.+.77*px,rad);
        layer = mix(layer,vec4(lit,1.),opacity);
      }
      // The front and back halves share the same ring. Test the shadow ray
      // against the scaled planet before compositing the translucent ice.
      if (onRing){
        vec3 hp = vec3(uv*st,-uv.y*ct) / denom;
        bool front = hp.z / a > cEye;
        if (!front && rad < 1.-px) {
          color = layer * visibility;
          return;
        }
        vec3 stretch = axis * (1./polar - 1.);
        vec3 sl = normalize(sun + stretch*dot(sun,axis));
        float ray = max(0.,-dot(sl,hp));
        float dist = length(hp+sl*ray);
        float daylight = smoothstep(.977,1.025,dist);
        vec2 gradient = vec2(st*st*uv.x,uv.y) / (r*denom*denom);
        gradient.y += r*slope/denom;
        float footprint = max(.000001,px*length(gradient));
        vec4 band = ringMap(r, footprint);
        float fuzz = noise(vec2(r*850.,5.))*.09 + noise(vec2(r*2311.,1.))*.033;
        float gloss = .78 + .34*smoothstep(-1.6,1.55,hp.z);
        vec3 ice = (band.rgb * vec3(1.65,1.58,1.51) + fuzz + blot*.076) * gloss;
        ice *= (.105 + .895*daylight);
        if(!front) band.a *= smoothstep(1.-px, 1.+px, rad);
        band.a *= ringVisibility*smoothstep(0.,max(.0001,px),abs(st));
        layer = layer*(1.-band.a)+vec4(ice,1.)*band.a;
      }
      color = layer * visibility;
    }`;

  const names = ['2k_mercury','2k_venus_atmosphere','2k_earth_daymap','2k_mars','2k_jupiter',
    '8k_saturn','2k_uranus','2k_neptune','2k_moon','2k_earth_clouds','2k_saturn_ring_alpha'];
  const shape = [1, 1, .997, .994, .935, .925, .977, .983, 1];
  const tilt = [.12, -.17, -.41, .39, .105, .426, 1.37, -.445, .27];
  const initial = [.54,.25,.79,.41,.438,.62,.64,.56,.43];

  function resources(gl) {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const uniform = name => gl.getUniformLocation(program,name);
    const locations = ['planet','body','orientation','light','visibility','proximity','ringVisibility'].map(uniform);
    for (const [i,name] of ['surface','clouds','rings','noiseMap'].entries()) gl.uniform1i(uniform(name),i);
    const noise = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,noise);
    let seed = 27497;
    const data = Uint8Array.from({length:65536},()=> (seed=Math.imul(1664525,seed)+1013904223|0)>>>24);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,data);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    return { locations, noise };
  }

  function mapImage(i) {
    const file = names[i] + (i === 10 ? '.png' : '.jpg');
    const image = new Image();
    image.src = window.inlineMaps?.[file] || '/orbita/assets/maps/' + file;
    return image;
  }

  window.createPlanetRenderer = (canvas, onLost, preloaded) => {
    const gl = canvas.getContext('webgl2', { alpha:true, antialias:false, depth:false, stencil:false });
    if (!gl) return null;
    const { locations:[index,body,orient,light,visibility,proximity,ringVisibility], noise } = resources(gl);
    canvas.addEventListener('webglcontextlost',onLost);
    const textures = new Map(), requests = new Map();

    function upload(i) {
      if (requests.has(i)) return requests.get(i);
      const task = (async () => {
        const image = preloaded?.get(i) ?? mapImage(i);
        preloaded?.delete(i);
        await image.decode();
        if (gl.isContextLost()) throw Error('Graphics context lost');
        const map = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, map);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        if (i === 10) gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
        gl.generateMipmap(gl.TEXTURE_2D);
        textures.set(i,map);
      })();
      requests.set(i,task);
      return task;
    }

    function prepare(i) {
      const pending = [upload(i)];
      if (i === 2) pending.push(upload(9));
      if (i === 5) pending.push(upload(10));
      if (i >= 2 && i !== 8) pending.push(upload(8));
      return Promise.all(pending);
    }

    function start() {
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }

    function draw(i, x, y, radius, spin=0, incline=0, roll=0, phase=0, opacity=1, side=0, close=0, ringAlpha=1) {
      if (!textures.has(i)) return;
      const maps = [textures.get(i),textures.get(9),textures.get(10),noise];
      maps.forEach((map, unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, map || maps[0]);
      });
      const angle = tilt[i] + roll;
      const elev = (i === 5 ? .245 : .145) + incline;
      gl.uniform1i(index, i);
      gl.uniform3f(body, x, canvas.height - y, radius);
      gl.uniform4f(orient,angle,elev,initial[i]+spin,shape[i]);
      gl.uniform3f(light, -.86+1.72*side, .54, (i === 5 ? .089 : i === 8 ? .13 : .32) + phase);
      gl.uniform1f(visibility,opacity);
      const approach = Math.min(.93,Math.max(0,close));
      gl.uniform1f(proximity,approach);
      gl.uniform1f(ringVisibility,ringAlpha);
      // Expand the scissor box by a conservative near-edge magnification.
      // Once the eye reaches the rings there may be ice across the viewport.
      const depth = i === 5 ? 1 - 2.32*approach*Math.abs(Math.cos(elev)) : 1;
      if (depth > .05) {
        const width = radius * (i === 5 ? 2.36/depth : 1.22);
        const height = radius * (i === 5 ?
          Math.max(1.22, 2.34/depth*Math.hypot(Math.sin(angle),Math.cos(angle)*Math.sin(elev))) : 1.22);
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(Math.floor(x-width),Math.floor(canvas.height-y-height),Math.ceil(width*2)+1,Math.ceil(height*2)+1);
      }
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.disable(gl.SCISSOR_TEST);
    }
    return {prepare, start, draw};
  };
  // Start the three requests during the fall, before acquiring a GL context.
  window.createPlanetRenderer.preloadEarth = () => new Map([2, 9, 8].map(i => [i, mapImage(i)]));
})();
