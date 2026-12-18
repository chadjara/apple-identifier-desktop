/// <reference types="vite/client" />
import {catalogFetch} from './local-api';

type Frame = [number, number, number, number, number, number];
type MotionWindow = Window & {
  webkit?: {messageHandlers?: {searchMotion?: {postMessage(data:object):void}}};
  techPressFrame?: (token:number,scale:number)=>void;
  techSearchFrame?: (revision:number, values:Frame)=>void;
};
const ios = window as MotionWindow;
let revision = 0;
let pending: AbortController | undefined;
let warning = false;
let lastFocus: [number,number] = [1,0];
function send(event:string) {
  ios.webkit?.messageHandlers?.searchMotion?.postMessage({event,revision});
}

// Interpolate three Lucide arrow strokes into the two centered diagonals.
function glyph(t:number) {
  const a = 5+t, b = 19-t;
  return 'M'+a+' '+(12-6*t)+' L'+b+' '+(12+6*t)+
    ' M'+(12+6*t)+' '+a+' L'+(19-7*t)+' 12 L'+(12-6*t)+' '+b;
}

function frame(id:number,[scale,dx,focus,pulse,morph,opacity]:Frame) {
  if(id!==revision)return;
  const form=document.querySelector<HTMLElement>('.search-form');
  if(!form)return;
  lastFocus=[scale,focus];
  const dark=document.documentElement.dataset.theme==='dark';
  const accent=dark?'95,163,255':'9,105,218';
  const amber=dark?'255,191,83':'189,108,0';
  const intensity=warning?pulse:0;
  form.style.transform='translateX('+(warning?dx:0)+'px) scale('+scale+')';
  form.style.boxShadow='0 0 9px rgba('+accent+','+focus*0.28*(1-intensity)+'),0 0 10px rgba('+amber+','+intensity*0.4+')';
  const base=dark?[143,170,208]:[100,125,157];
  const rgb=base.map((c,i)=>{
    const active=c+(Number(accent.split(',')[i])-c)*focus;
    return Math.round(active+(Number(amber.split(',')[i])-active)*intensity);
  });
  form.style.borderColor=focus||intensity?'rgb('+rgb.join(',')+')':'';
  const paths=form.querySelectorAll('.search-submit svg path');
  paths[0]?.setAttribute('d',glyph(warning?morph:0));
  paths[1]?.setAttribute('visibility','hidden');
  const message=document.getElementById('ios-search-status');
  if(message){
    message.style.opacity=String(warning?opacity:0);
    if(opacity>0)message.dataset.shown='true';
    if(opacity===0 && message.dataset.shown)message.remove();
  }
}

export function clearSearchFeedback(){
  revision++;
  pending?.abort();
  pending=undefined;
  warning=false;
  document.getElementById('ios-search-status')?.remove();
  send('clear');
  frame(revision,[lastFocus[0],0,lastFocus[1],0,0,0]);
}

export function installSearchMotion(){
  const style=document.createElement('style');
  style.textContent=`
    [data-theme=dark] {--ios-amber:#ffbf53}
    .search-form {position:relative; margin-bottom:14px}
    #ios-search-status {margin-top:-8px; pointer-events:none;
      font-size:calc(14px * var(--type-scale,1));line-height:1.45;opacity:0;color:var(--ios-amber,#945000)}
  `;
  document.head.append(style);
  const stopPress=installDevicePress();
  ios.techSearchFrame=frame;
  function focus(e:FocusEvent){
    if((e.target as HTMLElement)?.id==='device-search')send(e.type==='focusin'?'focus':'blur');
  }
  document.addEventListener('focusin',focus);
  document.addEventListener('focusout',focus);
  clearSearchFeedback();
  return ()=>{
    clearSearchFeedback();
    document.removeEventListener('focusin',focus);
    document.removeEventListener('focusout',focus);
    stopPress();
    style.remove();
    delete ios.techSearchFrame;
  };
}

export async function submitIOS(query:string,allowSerial:boolean,sort:string,complete:(data:any)=>void){
  clearSearchFeedback();
  if(!query.trim())return;
  const id=revision;
  const controller=new AbortController();
  pending=controller;
  try {
    const response=await catalogFetch('/api/catalog?family=&page=0&sort='+encodeURIComponent(sort),
      {searchText:query,allowSerial,signal:controller.signal});
    if(!response.ok)return;
    const data=await response.json();
    if(id!==revision)return;
    complete(data);
    if(data.total!==0)return;
    const form=document.querySelector<HTMLElement>('.search-form');
    if(!form)return;
    warning=true;
    const message=document.createElement('div');
    message.id='ios-search-status';
    message.setAttribute('role','status');
    message.setAttribute('aria-live','polite');
    form.after(message);
    message.textContent='No matching results';
    send('miss');
    if(!ios.webkit?.messageHandlers?.searchMotion){
      message.style.opacity='1';
      const timeout=setTimeout(()=>message.remove(),10000);
      controller.signal.addEventListener('abort',()=>clearTimeout(timeout),{once:true});
    }
  }catch{
    // Aborts and worker errors are not zero-match responses.
  }
}

let iconToken=0;
export function observeFamilyIcons(){
  const icons=document.querySelectorAll<SVGSVGElement>('.family-card .family-icon > svg');
  if(!icons.length)return;
  const target=window as Window & {techFamilyFrame?:(token:number,values:[number,number])=>void};
  const active=new Map<number,SVGSVGElement>();
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  function reset(){
    active.forEach(icon=>{
      icon.style.removeProperty('transform');
      icon.style.removeProperty('filter');
      icon.style.removeProperty('transform-origin');
    });
    active.clear();
  }
  target.techFamilyFrame=(token,[scale,glow])=>{
    const icon=active.get(token);
    if(!icon || reduce.matches || interacted.has(icon))return;
    icon.style.transformOrigin='center';
    icon.style.transform='scale('+scale+')';
    icon.style.filter='drop-shadow(0 0 4px rgba(9,105,218,'+glow+'))';
    if(scale===1 && glow===0){
      icon.style.removeProperty('filter');
      icon.style.removeProperty('transform');
    }
  };
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.intersectionRatio<0.6)continue;
      observer.unobserve(entry.target);
      if(reduce.matches)continue;
      const icon=entry.target as SVGSVGElement;
      const slot=Array.from(icons).indexOf(icon);
      active.set(++iconToken,icon);
      ios.webkit?.messageHandlers?.searchMotion?.postMessage({event:'family',slot,revision:iconToken});
    }
  },{threshold:0.6});
  icons.forEach(icon=>observer.observe(icon));
  reduce.addEventListener('change',reset);
  return ()=>{
    observer.disconnect();
    reduce.removeEventListener('change',reset);
    reset();
    delete target.techFamilyFrame;
  };
}

// A press takes precedence over the one-time family entrance effect.
const interacted=new WeakSet<SVGSVGElement>();
let pressToken=0;
function installDevicePress(){
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const events=new AbortController();
  const options={capture:true,passive:true,signal:events.signal};
  let current: {icon:SVGSVGElement; token:number; pointer:number; down:boolean}|undefined;

  function iconFor(target:EventTarget|null){
    if(!(target instanceof Element))return;
    const button=target.closest('button:not(:disabled)');
    if(button?.matches('.family-card'))return button.querySelector<SVGSVGElement>('.family-icon > svg');
    if(button?.matches('.open-device'))return button.closest('.device-card')?.querySelector<SVGSVGElement>('.device-art > svg');
  }
  function notify(event:string,revision:number){
    ios.webkit?.messageHandlers?.searchMotion?.postMessage({event,revision});
  }
  function release(){
    if(!current?.down)return;
    current.down=false;
    notify('deviceUp',current.token);
  }
  function reset(){
    release();
    current?.icon.style.removeProperty('transform');
    current?.icon.style.removeProperty('transform-origin');
    current=undefined;
  }
  function press(target:EventTarget|null,pointer:number){
    const icon=iconFor(target);
    if(!icon || reduce.matches)return;
    reset();
    interacted.add(icon);
    icon.style.removeProperty('filter');
    icon.style.transformOrigin='center';
    icon.style.transform='scale(1)';
    current={icon,token:++pressToken,pointer,down:true};
    notify('deviceDown',current.token);
  }
  ios.techPressFrame=(token,scale)=>{
    if(!current || token!==current.token || reduce.matches)return;
    current.icon.style.transform='scale('+scale+')';
  };
  document.addEventListener('pointerdown',e=>{
    if(e.isPrimary && e.button===0)press(e.target,e.pointerId);
  },options);
  function end(e:PointerEvent){if(current?.pointer===e.pointerId)release()}
  document.addEventListener('pointerup',end,options);
  document.addEventListener('pointercancel',end,options);
  document.addEventListener('lostpointercapture',end,options);
  document.addEventListener('keydown',e=>{
    if(!e.repeat && (e.key===' ' || e.key==='Enter'))press(e.target,-1);
  },options);
  document.addEventListener('keyup',e=>{
    if(current?.pointer===-1 && (e.key===' ' || e.key==='Enter'))release();
  },options);
  document.addEventListener('click',e=>{
    if(!iconFor(e.target))return;
    release();
    notify('deviceSelected',pressToken);
  },options);
  window.addEventListener('blur',reset,options);
  document.addEventListener('visibilitychange',reset,options);
  reduce.addEventListener('change',reset);
  return ()=>{
    events.abort();
    reduce.removeEventListener('change',reset);
    reset();
    delete ios.techPressFrame;
  };
}
