(() => {
  'use strict';
  const $=selector=>document.querySelector(selector);
  const all=selector=>Array.from(document.querySelectorAll(selector));
  const make=(cls,txt='')=>{
    const b=document.createElement('b');b.className=cls;b.textContent=txt;return b;
  };
  const textNodes=el=>Array.from(el.childNodes).filter(node=>node.nodeType===3&&node.data.trim());
  // The second face lives in a pseudo-element. Links retain a single
  // accessible name, a stable hit area and their original textContent.
  function roll(text,cls){
    const group=make(cls);
    group.setAttribute('aria-hidden','true');
    for(const [i,ch] of Array.from(text).entries()){
      const cell=make('k-cell'),tape=make('k-tape',ch);
      cell.style.setProperty('--i',i);
      tape.dataset.face=ch;
      cell.append(tape);
      group.append(cell);
    }
    return group;
  }
  function action(el){
    if(el.classList.contains('k-action'))return;
    const copy=el.querySelector('strong')||(el.matches('#nodes button')?el.querySelector('span'):el);
    const txt=textNodes(copy)[0];
    if(!txt)return;
    if(!el.hasAttribute('aria-label'))el.setAttribute('aria-label',el.textContent.trim());
    const word=roll(txt.data.trim(),'k-action-word');
    txt.replaceWith(word);
    el.classList.add('k-action');
    if(el.matches('.back,#show-list'))el.classList.add('k-has-icon');
  }
  function type(el,delay=0){
    const length=Array.from(el.textContent).length;
    const period=Math.min(55,1060/Math.max(1,length));
    let i=0;
    el.classList.add('k-type');
    for(const node of textNodes(el)){
      const part=document.createDocumentFragment();
      for(const ch of Array.from(node.data)){
        const cell=make('k-key',ch);
        cell.style.setProperty('--delay',Math.round(delay+i++*period)+'ms');
        cell.style.setProperty('--blink',Math.ceil(period+3)+'ms');
        part.append(cell);
      }
      node.replaceWith(part);
    }
  }
  function title(el){
    const words=[];
    el.setAttribute('aria-label',el.textContent.trim());
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    const nodes=[];
    while(walker.nextNode()){
      const node=walker.currentNode;
      if(node.data.trim()&&!node.parentElement.matches('i'))nodes.push(node);
    }
    for(const [i,node] of nodes.entries()){
      const row=roll(node.data,'k-row');
      row.style.setProperty('--row',i);
      const cells=Array.from(row.children);
      const beam=make('k-ray');
      row.append(beam);
      node.replaceWith(row);
      words.push({row,cells,beam});
    }
    return words;
  }
  window.createKineticType=()=>{
    const displays=['#reveal h2','.galaxy-copy h2','#videos h2','#decks h2','#about h2'].map(sel=>title($(sel)));
    all('#reveal p,.galaxy-copy .kicker,#videos .kicker,#decks .kicker,#about .kicker').forEach(el=>type(el,155));
    all('#nodes button,.launch a,.launch button:not(.circle),#meet,.interview summary,#show-list,.back,.reel button,#chapters button,#targets button,#info .under').forEach(action);
    let project=[],current=null,index=-1,slot=-1,lastKey='';
    function leave(){
      if(current){
        current.row.classList.remove('k-open');
        for(const cell of current.cells)cell.classList.remove('k-before','k-after','k-spin');
        current=null;index=slot=-1;
      }
    }
    function panel(){
      leave();lastKey='';
      project=title($('#panel h2'));
      type($('#panel h3'),135);
      type($('#panel p'),255);
      type($('#panel .kicker'),30);
    }
    function draw(part,pointer,q,zoom,enabled,focused){
      if(!enabled||!pointer.live||!part){leave();lastKey='';return}
      // Avoid measuring a static layout while only the stars are moving.
      const key=[part,pointer.x,pointer.y,q.toFixed(4),zoom.toFixed(3),focused,innerWidth,innerHeight].join('/');
      if(lastKey===key)return;
      lastKey=key;
      const groups=part===2&&focused?project:displays[part-1];
      for(const item of groups){
        const {row,cells,beam}=item,rect=row.getBoundingClientRect();
        const x=pointer.x-rect.left, y=pointer.y-rect.top;
        if(x<0||x>rect.width+(current===item?rect.height*.26:0)||y<0||y>rect.height||!rect.width)continue;
        // Measure the unshifted letters. The travel of a letter must never
        // move the boundary that triggered it back under the pointer.
        const local=x*row.offsetWidth/rect.width;
        let hit=cells.findIndex(c=>c.offsetLeft+c.offsetWidth>local);
        if(hit<0)hit=cells.length-1;
        const edge=hit+(local>cells[hit].offsetLeft+cells[hit].offsetWidth*.5?1:0);
        const gap=Math.max(1,Math.min(cells.length-1,edge));
        if(current!==item)leave();
        if(index===hit&&slot===gap)return;
        current=item;index=hit;slot=gap;
        const seam=cells[gap]?.offsetLeft??row.offsetWidth;
        beam.style.left=seam+'px';
        row.classList.add('k-open');
        cells.forEach((cell,i)=>{
          cell.classList.toggle('k-spin',i===hit);
          cell.classList.toggle('k-before',i<gap);
          cell.classList.toggle('k-after',i>=gap);
        });
        return;
      }
      leave();
    }
    function brand(name){
      const button=$('.brand');
      button.setAttribute('aria-label',name+' · 从地球出发');
      button.querySelector('b').replaceChildren(roll(name,'k-brand'));
    }
    return {draw,panel,action,brand};
  };
})();
