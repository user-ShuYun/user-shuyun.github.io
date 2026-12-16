(() => {
  'use strict';
  // Submit all shader jobs without waiting for the GPU process after each
  // one. Uniform lookups and texture allocation happen once the job is ready.
  const pending=new WeakMap();
  function queue(gl,vertex,fragment){
    let jobs=pending.get(gl);
    if(!jobs){jobs=new Map();pending.set(gl,jobs)}
    const key=vertex+'\n'+fragment;
    const cached=jobs.get(key);
    if(cached)return cached;
    const program=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    jobs.set(key,program);
    return program;
  }
  function take(gl,vertex,fragment){
    const id=queue(gl,vertex,fragment);
    pending.get(gl).delete(vertex+'\n'+fragment);
    if(!gl.getProgramParameter(id,gl.LINK_STATUS)){
      const info=gl.getProgramInfoLog(id);
      gl.deleteProgram(id);
      throw Error(info||'Unable to link WebGL program');
    }
    return id;
  }
  function warm(canvas,options,passes,onReady){
    const gl=canvas.getContext('webgl2',options);
    if(!gl||gl.isContextLost())return;
    canvas.addEventListener('webglcontextlost',()=>pending.delete(gl),{once:true});
    const ext=gl.getExtension('KHR_parallel_shader_compile');
    const jobs=passes.map(([vs,fs])=>queue(gl,vs,fs));
    gl.flush();
    // A direct chapter jump can take jobs before the idle callback fires.
    function poll(){
      const list=pending.get(gl);
      if(!list?.size||gl.isContextLost())return;
      if(ext&&jobs.some(id=>!gl.getProgramParameter(id,ext.COMPLETION_STATUS_KHR))){
        setTimeout(poll,75);
        return;
      }
      onReady();
    }
    setTimeout(poll,ext?110:1250);
  }
  window.orbitPrograms=Object.freeze({take,warm});
})();
