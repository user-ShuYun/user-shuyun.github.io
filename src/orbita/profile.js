(() => {
  'use strict';
  window.createProfile = (kinetics, resume) => {
    const $ = s => document.querySelector(s);
    const reader = $('#poetry'), opener = $('#read-poems');
    const answers = Array.from($('#answers').children);
    const salute = $('.salute'), office = $('#office');
    const titles = ['刺史','丞相','县令','太守','州牧'];
    const poems = Array.from(reader.querySelectorAll('article'));
    const list = $('#poem-list');
    const paused = () => document.documentElement.classList.contains('paused');
    const sky = createPoemSky($('#poem-sky'), paused);
    let answer = 0, rank = 0, page = 0;
    const {warm,guide} = createWhales(paused,()=>{
      answers[answer].hidden=true;
      answer=(answer+1)%answers.length;
      answers[answer].hidden=false;
      return answers[answer].dataset.expression;
    });
    for(const part of document.querySelectorAll('.interview details')){
      part.addEventListener('toggle',()=>{
        if(!part.open||!$('#about').classList.contains('active'))return;
        part.scrollIntoView({block:'nearest',behavior:paused()?'instant':'smooth'});
      });
    }
    const two = v => String(v).padStart(2,'0');
    const links=poems.map((poem,i)=>{
      const button=document.createElement('button');
      const n=document.createElement('small');
      n.textContent=two(i+1);
      n.setAttribute('aria-hidden','true');
      button.append(n,poem.querySelector('h3').textContent);
      button.onclick=()=>{ if(page!==i)show(i) };
      list.append(button);
      return button;
    });
    for(const link of document.querySelectorAll('.interview-link'))kinetics.action(link);
    createConversation(warm,resume,guide);
    function show(index){
      salute.classList.add('writing');
      page=(index+poems.length)%poems.length;
      for(let i=0;i<poems.length;i++){
        poems[i].hidden=i!==page;
        if(i===page)links[i].setAttribute('aria-current','page');
        else links[i].removeAttribute('aria-current');
      }
      $('#poem-page').textContent=two(page+1)+' / '+two(poems.length);
      const here=links[page];
      if(list.scrollWidth>list.clientWidth){
        list.scrollLeft+=here.getBoundingClientRect().left-list.getBoundingClientRect().left-(list.clientWidth-here.offsetWidth)/2;
      }
      reader.scrollTop=0;
      sky.set(page);
    }
    function greet(){
      salute.classList.remove('greeting','writing');
      void salute.offsetWidth;
      salute.classList.add('greeting');
    }
    $('#change-role').onclick=()=>{
      rank=(rank+1)%titles.length;
      office.textContent=titles[rank];
      greet();
    };
    opener.onclick=()=>{
      warm();
      reader.showModal();
      show(page);
      greet();
    };
    $('#close-poems').onclick=()=>reader.close();
    $('#prev-poem').onclick=()=>show(page-1);
    $('#next-poem').onclick=()=>show(page+1);
    reader.onclose=()=>{sky.stop();resume()};
    reader.onkeydown=e=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return;
      const dir=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
      if(!dir)return;
      e.preventDefault();
      show(page+dir);
      if(list.contains(document.activeElement))links[page].focus({preventScroll:true});
    };
    // A vertical gesture must still be able to scroll a long poem on small phones.
    let touch;
    const night=$('.night');
    night.addEventListener('touchcancel',()=>{touch=null},{passive:true});
    night.addEventListener('touchstart',e=>{
      touch=e.touches.length===1?e.touches[0]:null;
    },{passive:true});
    night.addEventListener('touchend',e=>{
      if(!touch)return;
      const dx=e.changedTouches[0].clientX-touch.clientX;
      const dy=e.changedTouches[0].clientY-touch.clientY;
      if(Math.abs(dx)>50&&Math.abs(dx)>1.65*Math.abs(dy))show(page+(dx<0?1:-1));
      touch=null;
    },{passive:true});
    return {warm};
  };
})();
