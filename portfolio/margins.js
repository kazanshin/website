(() => {
  'use strict';

  const project=document.getElementById('critical-thinking');
  let opened=false;
  project.addEventListener('toggle',()=>{
    if(!project.open)return;
    project.classList.toggle('rethink',opened);
    opened=true;
  });

  // Instructional is already on the page before the first selection.
  const groups=Array.from(document.querySelectorAll('.lenses button'));
  const visited=new Set(groups.filter(button=>button.getAttribute('aria-pressed')==='true'));
  const question=document.querySelector('.reflection');
  question.parentElement.classList.add('annotated');
  question.hidden=false;
  for(const button of groups){
    button.addEventListener('click',()=>{
      visited.add(button);
      if(visited.size===groups.length)question.classList.add('written');
    });
  }

  const intro=document.querySelector('.intro');
  const word=document.getElementById('assignment');
  const note=document.querySelector('.aside-ink');
  const actions=intro.querySelector('.actions');
  const sequence='homework';
  let next=0,last=0,fade,hide,waiting=false;
  function dismiss(){
    clearTimeout(fade);clearTimeout(hide);
    note.hidden=true;
    note.classList.remove('fading');
    waiting=false;
  }
  // Place the correction in whichever margin the last line leaves free.
  function place(){
    if(note.hidden)return;
    const origin=intro.getBoundingClientRect(),line=word.getBoundingClientRect();
    note.classList.remove('below');
    const below=origin.right-line.right<note.offsetWidth+18;
    note.classList.toggle('below',below);
    const x=below ? origin.width-note.offsetWidth-4 : line.right-origin.left+12;
    const y=below ? (line.bottom+actions.getBoundingClientRect().top)/2 : line.top+line.height*.5;
    note.style.left=Math.max(0,x)+'px';
    note.style.top=(y-origin.top-note.offsetHeight/2)+'px';
  }
  function reveal(){
    dismiss();
    const rect=word.getBoundingClientRect();
    if(rect.bottom<0||rect.top>innerHeight){
      // Wait until the reader returns to the bio without moving the page.
      waiting=true;
      return;
    }
    note.hidden=false;
    place();
    fade=setTimeout(()=>note.classList.add('fading'),10000);
    hide=setTimeout(dismiss,10600);
  }
  word.tabIndex=0;
  word.setAttribute('role','button');
  word.addEventListener('click',reveal);
  word.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();reveal();}
  });
  document.addEventListener('keydown',e=>{
    if(e.isComposing||e.repeat||e.ctrlKey||e.altKey||e.metaKey||
      e.target.closest('input,textarea,select,[contenteditable]'))return;
    if(e.key==='Escape'){dismiss();next=0;return;}
    if(e.key.length!==1)return;
    const now=performance.now(),key=e.key.toLowerCase();
    if(now-last>2000)next=0;
    last=now;
    next=key===sequence[next]?next+1:key===sequence[0]?1:0;
    if(next===sequence.length){next=0;reveal();}
  });
  if('IntersectionObserver' in window){
    new IntersectionObserver(entries=>{
      if(waiting&&entries[0].isIntersecting)reveal();
    },{threshold:1}).observe(word);
  }
  window.addEventListener('resize',place);
  document.fonts.ready.then(place);
})();
