import {useLayoutEffect,useRef,useState,useSyncExternalStore,type ComponentType,type ReactNode} from 'react';
import {
  BookOpen,Check,ChevronRight,Database,Ellipsis,FileText,HelpCircle,
  LayoutGrid,Moon,Search,ShieldCheck,Smartphone,Sun
} from 'lucide-react';
import {chooseAppearance,isDark,observeTheme,type Mode} from './appearance.ios';

const destinations=[
  {key:'identify',title:'Identify',label:'Identify a device',Icon:Search},
  {key:'browse',title:'Catalog',label:'Browse catalog',Icon:LayoutGrid},
  {key:'database',title:'Database',label:'The database',Icon:Database},
] as const;
type Destination=typeof destinations[number]['key'];
type Info='help'|'privacy'|'legal';

type Props={
  view:string;
  navigate:(view:Destination)=>void;
  show:(page:Info)=>void;
  mode:Mode;
  snapshot?:string;
  Sheet:ComponentType<{label:string;onClose:()=>void;children:ReactNode}>;
};

function Appearance({mode}:{mode:Mode}){
  const dark=useSyncExternalStore(observeTheme,isDark);
  return <section aria-labelledby="appearance-title">
    <h3 id="appearance-title">Appearance</h3>
    <div className="more-group">
      <button className="more-row" role="switch" aria-checked={dark}
        onClick={()=>chooseAppearance(dark?'light':'dark')}>
        <span>Dark mode</span>
        <span className="day-night" aria-hidden="true">
          <span className="day-night-thumb">
            <Sun size={20} strokeWidth={2.5} fill="currentColor"/>
            <Moon size={18} fill="currentColor"/>
          </span>
        </span>
      </button>
      <button className="more-row system-mode" onClick={()=>chooseAppearance('system')}
        disabled={mode==='system'}>
        <Smartphone size={18} aria-hidden="true"/>
        <span>{mode==='system'?'Following system':'Follow System'}</span>
        {mode==='system'&&<Check size={18} aria-hidden="true"/>}
      </button>
    </div>
  </section>;
}

export function IOSNavigation({view,navigate,show,mode,snapshot,Sheet}:Props){
  const [more,setMore]=useState(false);
  const previousView=useRef(view);
  // Start reading the new page at its heading instead of leaving VoiceOver
  // after all of the content in the bottom navigation.
  useLayoutEffect(()=>{
    if(previousView.current===view)return;
    previousView.current=view;
    const title=document.querySelector<HTMLElement>('main h1');
    if(title){
      title.tabIndex=-1;
      title.focus({preventScroll:true});
    }
  },[view]);
  const links=[
    {key:'help',name:'Identification help',Icon:HelpCircle},
    {key:'privacy',name:'Privacy policy',Icon:ShieldCheck},
    {key:'legal',name:'Legal & licenses',Icon:FileText},
  ] as const;
  return <>
    <nav className="ios-tabs" aria-label="Main navigation">
      {destinations.map(({key,title,label,Icon})=>
        <button key={key} aria-current={view===key?'page':undefined} aria-label={label}
          onClick={()=>view===key ? window.scrollTo({top:0}) : navigate(key)}>
          <Icon size={22} aria-hidden="true"/><span>{title}</span>
        </button>)}
      <button aria-haspopup="dialog" aria-expanded={more} onClick={()=>setMore(true)}>
        <Ellipsis size={23} aria-hidden="true"/><span>More</span>
      </button>
    </nav>
    {more&&<Sheet label="More" onClose={()=>setMore(false)}>
      <div className="ios-more">
        <h2>More</h2>
        <Appearance mode={mode}/>
        <section aria-labelledby="info-title">
          <h3 id="info-title">Help & information</h3>
          <div className="more-group">
            <details>
              <summary className="more-row">
                <BookOpen size={20} aria-hidden="true"/><span>About the catalog</span>
                <ChevronRight size={17} aria-hidden="true"/>
              </summary>
              <p>Tech Identifier searches a catalog stored on this device. New app releases include catalog updates. Open Database for sources and coverage.</p>
            </details>
            {links.map(({key,name,Icon})=>
              <button className="more-row" key={key} onClick={()=>{setMore(false);show(key)}}>
                <Icon size={20} aria-hidden="true"/><span>{name}</span>
                <ChevronRight size={17} aria-hidden="true"/>
              </button>)}
          </div>
        </section>
        <footer>
          {snapshot&&<p>Catalog snapshot · {new Date(snapshot).toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'})}</p>}
          <p>Tech Identifier is an independent guide to Apple hardware. It is not affiliated with or endorsed by Apple Inc.</p>
        </footer>
      </div>
    </Sheet>}
  </>;
}
