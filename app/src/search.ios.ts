/// <reference types="vite/client" />
import {catalogFetch} from './local-api';

type Frame = [number, number, number, number, number, number];
type MotionWindow = Window & {
  webkit?: {messageHandlers?: {searchMotion?: {postMessage(data:object):void}}};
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
  const base=dark?[57,76,100]:[182,200,224];
  const rgb=base.map((c,i)=>{
    const active=c+(Number(accent.split(',')[i])-c)*focus;
    return Math.round(active+(Number(amber.split(',')[i])-active)*intensity);
  });
  form.style.borderColor='rgb('+rgb.join(',')+')';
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
    .search-form {position:relative; margin-bottom:26px}
    #ios-search-status {position:absolute; top:100%; left:0; margin-top:5px; pointer-events:none;
      font-size:14px;line-height:20px;opacity:0;color:var(--ios-amber,#945000)}
  `;
  document.head.append(style);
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
    form.append(message);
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
