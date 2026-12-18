import {useEffect,useRef,useState} from 'react';

type Props={
  recent:{id:string;name:string}[];
  open:(id:string)=>void;
  remove:(id:string)=>void;
};

export function HistoryRows({recent,open,remove}:Props){
  const [active,setActive]=useState<string|null>(null);
  const list=useRef<HTMLDivElement>(null);
  const hold=useRef<{timer:number;pointer:number;x:number;y:number}|null>(null);
  const suppress=useRef<string|null>(null);

  function cancel(){
    if(hold.current)clearTimeout(hold.current.timer);
    hold.current=null;
  }

  useEffect(()=>{
    const details=list.current?.closest('details');
    function dismiss(){
      cancel();
      setActive(null);
    }
    function outside(e:PointerEvent){
      if(!list.current?.contains(e.target as Node))dismiss();
    }
    document.addEventListener('pointerdown',outside,true);
    details?.addEventListener('toggle',dismiss);
    window.addEventListener('blur',dismiss);
    document.addEventListener('scroll',cancel,true);
    return ()=>{
      cancel();
      document.removeEventListener('pointerdown',outside,true);
      details?.removeEventListener('toggle',dismiss);
      window.removeEventListener('blur',dismiss);
      document.removeEventListener('scroll',cancel,true);
    };
  },[]);

  return <div ref={list} onKeyDown={e=>{
    if(e.key==='Escape')setActive(null);
  }}>
    {recent.map(({id,name})=><div className="recent-row" key={id}>
      <button className="recent-name" type="button"
        onContextMenu={e=>e.preventDefault()}
        onPointerDown={e=>{
          cancel();
          if(!e.isPrimary || e.button!==0)return;
          suppress.current=null;
          setActive(null);
          e.currentTarget.setPointerCapture(e.pointerId);
          hold.current={pointer:e.pointerId,x:e.clientX,y:e.clientY,timer:window.setTimeout(()=>{
            hold.current=null;
            suppress.current=id;
            setActive(id);
          },2000)};
        }}
        onPointerMove={e=>{
          const start=hold.current;
          if(start && start.pointer===e.pointerId && Math.hypot(e.clientX-start.x,e.clientY-start.y)>10){
            suppress.current=id;
            cancel();
          }
        }}
        onPointerUp={cancel} onPointerCancel={cancel} onLostPointerCapture={cancel}
        onClick={e=>{
          if(suppress.current===id && e.detail!==0){suppress.current=null;return}
          setActive(null);
          open(id);
        }}>{name} ↗</button>
      <button type="button" className={active===id?'recent-delete':'recent-actions'}
        aria-label={active===id?'Delete '+name+' from history':'Options for '+name}
        aria-expanded={active===id}
        onClick={()=>{
          if(active!==id){setActive(id);return}
          setActive(null);
          remove(id);
        }}>{active===id?'Delete':'•••'}</button>
    </div>)}
  </div>;
}
