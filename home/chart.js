// Only discovery flags are kept, locally. The chart also works with storage blocked.
(() => {
  'use strict';
  const entries = [
    ['seoul','Namsan','M2 19 8 16 10 15 11 9 13 9 14 15 16 16 22 19 M9 9V6H15V9Z M12 2V6 M3 21H21'],
    ['서울','In Hangul','M6 4Q6 9 2 11 M6 6 9 10 M10 7H13 M13 3V12 M16 6a3 3 0 1 1 6 0 3 3 0 1 1-6 0 M15 11H23 M19 11V14 M5 15H19V18H5V21H19'],
    ['nepal','First light','M1 19 8 7 11 12 15 5 23 19Z M5 12 8 14 10 11 M12 10 15 12 17 10 M5 3V5 M4 4H6'],
    ['harvard','Harvard Yard','M3 9 12 3 21 9Z M4 12V18 M9 12V18 M15 12V18 M20 12V18 M2 21H22'],
    ['meteor','Make a wish','M9 5 4 10 M12 7 2 17 M14 11 4 21 M18 3 19.5 7.5 23 9 19.5 10.5 18 15 16.5 10.5 13 9 16.5 7.5Z M11 18 9 20'],
    ['seed','Silent seeds','M12 22V14Q12 4 22 3Q22 14 12 14 M12 17Q2 17 2 8Q12 8 12 17 M7 22H17'],
    ['~','The squiggly line','M2 13Q6 5 12 12T22 11 M5 3V8 M2.5 5.5H7.5 M16 19H21'],
    ['why','Good question','M6 8C6 1 18 1 18 8C18 13 12 11 12 16 M12 19.5V21'],
    ['gettingby','Getting By','M8 6H16Q20 6 21 12L22 17Q22 22 16 16H8Q2 22 2 17L3 12Q4 6 8 6Z M6 11H10 M8 9V13 M15 12H15.4 M18 10H18.4'],
    ['homework','Due Monday','M5 3 18 2 20 20 7 22Z M8 7 15 6 M9 11 16 10 M10 16Q11 14 13 16T17 15'],
    ['clanker','A small repair','M6 7H18Q21 7 21 10V17Q21 20 18 20H6Q3 20 3 17V10Q3 7 6 7Z M12 7V3 M11 3H13 M8 11V13 M16 11V13 M10 16Q12 17 14 16'],
    ['42','The answer','M3 14Q2 8 8 8C15 8 13 15 20 12Q17 10 18 6L21 9 23 6Q24 14 18 16Q6 22 3 14Z M7 12H7.4 M9 5Q9 2 12 2 M7 5 5 3'],
    ['beer','One for the road','M4 8H17V20H4Z M17 11H21V17H17 M8 11V17 M13 11V17 M4 8C0 6 4 2 7 4Q10 0 13 4C17 2 20 6 17 8'],
    ['gravity','Free fall','M12 2V15 M7 10 12 15 17 10 M3 20H21 M5 5V9 M19 2V6'],
    ['dot','Already finished','M15 5a3 3 0 1 1 0 .1 M8 11H12L9 21H13 M4 6H7 M5 3 7 4']
  ];
  window.createChart = ({run,hold,shortcut}) => {
    const get=id=>document.getElementById(id);
    const chart=get('chart'), legend=get('legend'), list=get('entries');
    const storeKey='jp-sky-v1';
    const buttons=new Map();
    let seen=new Set();
    try {
      const saved=JSON.parse(localStorage.getItem(storeKey));
      if(Array.isArray(saved))seen=new Set(saved.filter(x=>entries.some(([key])=>key===x)));
    } catch { /* Private browsing */ }
    const count=()=>{ get('count').textContent=seen.size+' / '+entries.length+' seen'; };
    function remember(key) {
      if(!buttons.has(key)||seen.has(key))return;
      buttons.get(key).classList.add('seen');
      seen.add(key);count();
      try {localStorage.setItem(storeKey,JSON.stringify([...seen]));}catch { /* Optional. */ }
    }
    function page(isList) {
      get('discover').hidden=!isList;
      get('instructions').hidden=isList;
      get('eggs').setAttribute('aria-pressed',isList);
      get('manual').setAttribute('aria-pressed',!isList);
    }
    const open=()=>{
      clear();hold(true);
      page(true);
      chart.showModal();
    };
    const close=()=>{
      if(!chart.open)return;
      chart.close();
      legend.focus({preventScroll:true});
      hold(false);
    };
    for(const [key,label,path] of entries){
      const button=document.createElement('button');
      button.dataset.key=key;
      button.className='entry'+(seen.has(key)?' seen':'');
      button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg><span>'+label+'</span><kbd>'+key+'</kbd>';
      button.addEventListener('click',()=>{close();legend.blur();run(key);});
      buttons.set(key,button);
      list.append(button);
    }
    count();
    get('eggs').onclick=()=>page(true);
    get('manual').onclick=()=>page(false);
    legend.hidden=false;
    legend.onclick=open;
    get('dismiss').onclick=close;
    chart.addEventListener('cancel',e=>{e.preventDefault();close();});
    chart.addEventListener('click',e=>{
      if(e.target!==chart)return;
      const b=chart.getBoundingClientRect();
      if(e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom)close();
    });

    // Delay a lone G briefly. It can also begin gettingby or gravity.
    const keys=[...buttons.keys(),'tjdnf']; // ㅅ ㅓ ㅇ ㅜ ㄹ on a two-set Korean keyboard
    let buffer='',pending=0,since=0;
    function clear(){clearTimeout(pending);buffer='';}
    function receive(k) {
      clearTimeout(pending);
      const now=performance.now();
      if(now-since>2200)buffer='';
      since=now;
      buffer+=k;
      while(buffer && !keys.some(word=>word.startsWith(buffer)))buffer=buffer.slice(1);
      if(keys.includes(buffer)){
        const match=buffer;
        clear();
        // A typed code explicitly hands control back to the sky. Otherwise
        // Space can reopen the last focused button instead of jumping.
        if(document.activeElement?.matches('button,a'))document.activeElement.blur();
        run(match==='tjdnf'?'서울':match);
      } else if(buffer==='g') {
        pending=setTimeout(()=>{if(buffer==='g')shortcut('g');},510);
      } else if(!buffer && ['r','p'].includes(k))shortcut(k);
    }
    document.addEventListener('keydown',e=>{
      if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
      const k=e.key.toLowerCase();
      if(chart.open){
        if(k==='?'||k==='escape'){e.preventDefault();close();}
        return;
      }
      if(k==='?'){e.preventDefault();open();return;}
      if(k==='escape'||k===' '){
        clear();
        if(k===' ' && e.target.closest('button,a'))return;
        e.preventDefault();shortcut(k);return;
      }
      if(k.length===1)receive(k);
      else if((e.isComposing||k==='process') && /^Key[TJDNF]$/.test(e.code))receive(e.code[3].toLowerCase());
      else if(k!=='shift') clear();
    });
    document.addEventListener('compositionend',e=>{
      if(!chart.open && e.data?.endsWith('서울')){clear();run('서울');}
    });
    window.addEventListener('blur',clear);
    return {remember,clear};
  };
})();
