type Mode='light'|'dark'|'system';
type AppearanceWindow=Window & {
  webkit?:{messageHandlers?:{appearance?:{postMessage:(event:object)=>void}}};
  techLayout?:(edges:number[],scale:number,bold:boolean,contrast:boolean,solid:boolean)=>void;
  techAppearanceReady?:()=>void;
  techAppearance?:(mode:Mode,animated:boolean)=>void;
};
const host=window as AppearanceWindow;
function post(data:object){
  host.webkit?.messageHandlers?.appearance?.postMessage(data);
}

export function installAppearance(initial:Mode,save:(mode:Mode)=>void){
  const root=document.documentElement;
  const system=matchMedia('(prefers-color-scheme: dark)');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let mode=initial;
  let timer:number|undefined;
  const style=document.createElement('style');
  style.textContent=`
    #appearance-anchor{display:inline-block;width:72px;height:44px;margin-left:6px;vertical-align:top}
    [data-theme=light]{color-scheme:light}
    @media (prefers-reduced-motion:no-preference) {
      html[data-switching] body, html[data-switching] body * {
        transition:color .24s ease,background-color .24s ease,border-color .24s ease,
                   fill .24s ease,stroke .24s ease !important;
      }
    }
  `;
  document.head.append(style);
  function finish(){
    clearTimeout(timer);
    delete root.dataset.switching;
  }
  function paint(animated:boolean){
    const next=mode==='system'?(system.matches?'dark':'light'):mode;
    if(next===root.dataset.theme)return;
    finish();
    if(animated && !reduce.matches){
      root.dataset.switching='';
      timer=window.setTimeout(finish,270);
    }
    root.dataset.theme=next;
  }
  function follow(){if(mode==='system')paint(true)}
  system.addEventListener('change',follow);
  reduce.addEventListener('change',finish);
  paint(false);
  host.techAppearance=(selection,animated)=>{
    mode=selection;
    paint(animated);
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
    post({event:'restore',mode});
    window.dispatchEvent(new Event('appearance-ready'));
  };
  host.techAppearanceReady();
  return ()=>{
    finish();
    style.remove();
    system.removeEventListener('change',follow);
    reduce.removeEventListener('change',finish);
    delete host.techLayout;
    delete host.techAppearance;
    delete host.techAppearanceReady;
  };
}

// The native view scrolls with the WK scroll view. Only send document
// coordinates when its anchor moves, and keep it out of modal dialogs.
export function placeAppearance(){
  const anchor=document.getElementById('appearance-anchor');
  if(!anchor)return;
  let previous='';
  function place(){
    const rect=anchor!.getBoundingClientRect();
    const x=rect.left+scrollX+rect.width/2;
    const y=rect.top+scrollY+rect.height/2;
    const hidden=!rect.width || !!document.querySelector('dialog[open]');
    const key=hidden?'hide':[x,y,window.visualViewport?.scale].join(',');
    if(previous===key)return;
    previous=key;
    post(hidden?{event:'hide'}:{event:'place',x,y});
  }
  function refresh(){previous='';place()}
  const layout=new ResizeObserver(place);
  layout.observe(document.documentElement);
  layout.observe(document.body);
  layout.observe(anchor);
  const changes=new MutationObserver(place);
  changes.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
  window.addEventListener('appearance-ready',refresh);
  window.visualViewport?.addEventListener('scroll',place);
  place();
  return ()=>{
    layout.disconnect();
    changes.disconnect();
    window.removeEventListener('appearance-ready',refresh);
    window.visualViewport?.removeEventListener('scroll',place);
    post({event:'hide'});
  };
}
