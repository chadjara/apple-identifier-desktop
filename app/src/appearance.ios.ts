export type Mode='light'|'dark'|'system';
type AppearanceWindow=Window & {
  webkit?:{messageHandlers?:{appearance?:{postMessage:(event:object)=>void}}};
  techLayout?:(edges:number[],scale:number,bold:boolean,contrast:boolean,solid:boolean)=>void;
  techAppearanceReady?:()=>void;
  techAppearance?:(mode:Mode,samples:number[])=>void;
};
const host=window as AppearanceWindow;
function post(data:object){
  host.webkit?.messageHandlers?.appearance?.postMessage(data);
}

let select:((mode:Mode)=>void)|undefined;
export function chooseAppearance(mode:Mode){select?.(mode)}
export function isDark(){return document.documentElement.dataset.theme==='dark'}
export function observeTheme(change:()=>void){
  window.addEventListener('tech-theme',change);
  return ()=>window.removeEventListener('tech-theme',change);
}

// The switch, its hit target and its accessible state all belong to the same
// button. Only the thumb moves. Reverse from its current position on a rapid tap.
function slide(dark:boolean,samples:number[]){
  const thumb=document.querySelector<HTMLElement>('.day-night-thumb');
  if(!thumb)return;
  const start=new DOMMatrixReadOnly(getComputedStyle(thumb).transform).m41/32;
  const target=dark?1:0;
  thumb.getAnimations().forEach(a=>a.cancel());
  const spring=samples.length>1;
  const frames=(spring?samples:[0,1]).map(t=>{
    const x=start+(target-start)*t;
    return {transform:'translateX('+32*x+'px) rotate('+180*(x-1)+'deg)'};
  });
  // iOS 15 and 16 predate SwiftUI.Spring.
  thumb.animate(frames,{duration:400,easing:spring?'linear':'cubic-bezier(.2,.85,.32,1.12)'});
}

export function installAppearance(initial:Mode,save:(mode:Mode)=>void){
  const root=document.documentElement;
  const system=matchMedia('(prefers-color-scheme: dark)');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let mode=initial;
  let samples:number[]=[];
  let selected=false;
  let timer:number|undefined;
  function finish(){
    clearTimeout(timer);
    delete root.dataset.switching;
  }
  function paint(animated:boolean){
    const next=mode==='system'?(system.matches?'dark':'light'):mode;
    if(next===root.dataset.theme)return;
    finish();
    // WebKit may deliver the media query change event one frame after the
    // accessibility setting changes. Check its live value before animating.
    if(animated && !matchMedia(reduce.media).matches){
      slide(next==='dark',samples);
      root.dataset.switching='';
      timer=window.setTimeout(finish,270);
    }
    root.dataset.theme=next;
    window.dispatchEvent(new Event('tech-theme'));
  }
  function follow(){if(mode==='system')paint(true)}
  function motionChanged(){
    finish();
    document.querySelector('.day-night-thumb')?.getAnimations().forEach(a=>a.cancel());
  }
  system.addEventListener('change',follow);
  reduce.addEventListener('change',motionChanged);
  paint(false);
  // Apply immediately even if WebKit is still installing the native handler.
  // A late restore must never undo a selection made during startup.
  select=selection=>{
    if(mode===selection)return;
    selected=true;
    mode=selection;
    paint(true);
    save(mode);
    post({event:'select',mode});
  };
  host.techAppearance=(restored,curve)=>{
    samples=curve;
    if(selected)return;
    mode=restored;
    paint(false);
    save(mode);
  };
  host.techLayout=(edges,scale,bold,contrast,solid)=>{
    ['top','right','bottom','left'].forEach((side,i)=>root.style.setProperty('--native-'+side,edges[i]+'px'));
    root.style.setProperty('--type-scale',String(scale));
    root.toggleAttribute('data-large-text',scale>=1.35);
    root.toggleAttribute('data-bold-text',bold);
    root.toggleAttribute('data-more-contrast',contrast);
    root.toggleAttribute('data-solid',solid);
  };
  host.techAppearanceReady=()=>{
    if(selected)post({event:'select',mode});
    post({event:'restore',mode});
  };
  host.techAppearanceReady();
  return ()=>{
    finish();
    select=undefined;
    system.removeEventListener('change',follow);
    reduce.removeEventListener('change',motionChanged);
    delete host.techLayout;
    delete host.techAppearance;
    delete host.techAppearanceReady;
  };
}
