import {HistoryRows} from './HistoryRows.ios';
import {useEffect,useState} from 'react';
import {History, Moon} from 'lucide-react';

import {installAppearance,placeAppearance} from './appearance.ios';
import {useLayoutEffect} from 'react';

type Entry = {id:string; name:string};
type Mode = 'system'|'light'|'dark';
const storageKey = 'tech-identifier.preferences.v1';
type Settings = {mode:Mode; enabled:boolean; recent:Entry[]};
const defaults:Settings = {mode:'system',enabled:false,recent:[]};
function read():Settings {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (!data) return defaults;
    return {
      mode:['light','dark'].includes(data.mode) ? data.mode : 'system',
      enabled:data.enabled === true,
      recent:Array.isArray(data.recent) ? data.recent.filter((r:Entry)=>typeof r?.id==='string' && typeof r.name==='string').slice(0,20) : []
    };
  } catch {return defaults}
}

export function usePreferences(){
  const [settings,set] = useState(read);
  const [failed,setFailed] = useState(false);
  useEffect(()=>{
    try {localStorage.setItem(storageKey,JSON.stringify(settings));setFailed(false)}
    catch {setFailed(true)}
  },[settings]);
  if(import.meta.env.MODE==='ios')useLayoutEffect(()=>installAppearance(settings.mode,mode=>
    set(current=>current.mode===mode?current:{...current,mode})),[]);
  else useEffect(()=>{
    const media=matchMedia('(prefers-color-scheme: dark)');
    const apply=()=>document.documentElement.dataset.theme=settings.mode==='system' ? (media.matches?'dark':'light') : settings.mode;
    apply();
    media.addEventListener('change',apply);
    return ()=>media.removeEventListener('change',apply);
  },[settings.mode]);
  function remember({id,name}:Entry){
    set(s=>s.enabled ? {...s,recent:[{id,name},...s.recent.filter(r=>r.id!==id)].slice(0,20)} : s);
  }
  return {settings,set,failed,remember};
}

export function Preferences({prefs,open}:{prefs:ReturnType<typeof usePreferences>;open:(id:string)=>void}){
  const {settings,set,failed}=prefs;
  const {recent,enabled,mode}=settings;
  if(import.meta.env.MODE==='ios')useLayoutEffect(placeAppearance,[]);
  return <div className="preferences">
    <details>
      <summary><History size={16}/> History</summary>
      <div className="history-panel">
        <label><input type="checkbox" role="switch" checked={enabled} onChange={e=>set({...settings,enabled:e.target.checked})}/> Save device history</label>
        <p>{enabled?'Saves up to 20 devices you open or find with a single-result search.':'History is off. New devices won’t be saved.'} Only model names and catalog IDs stay on this device. No serial numbers or search text.</p>
        {import.meta.env.MODE==='ios' ? <HistoryRows recent={recent} open={open} remove={id=>set(s=>({...s,recent:s.recent.filter(r=>r.id!==id)}))} /> : recent.map(r=><button key={r.id} onClick={()=>open(r.id)}>{r.name} ↗</button>)}
        {recent.length ? <button className="clear-history" onClick={()=>set({...settings,recent:[]})}>Clear history</button> : <p>No recent devices</p>}
      </div>
    </details>
    {import.meta.env.MODE==='ios'?
      <span className="appearance" aria-hidden="true" style={{alignSelf:'start',lineHeight:'44px'}}>
        Appearance<span id="appearance-anchor"/>
      </span>:
      <label className="appearance"><Moon size={15}/> Appearance
      <select aria-label="Appearance" value={mode} onChange={e=>set({...settings,mode:e.target.value as Mode})}>
        <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
      </select>
    </label>}
    {failed && <p role="alert">Device storage unavailable. Changes may not persist.</p>}
  </div>
}
