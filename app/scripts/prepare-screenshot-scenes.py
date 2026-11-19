"""Add capture-only navigation to the disposable CI checkout, never the release build.

The hook calls the existing search function and clicks the real result card.
It adds no visual UI, mocked results, or catalog records.
"""
from pathlib import Path

path = Path('src/App.tsx')
source = path.read_text()
marker = " const input=useRef<HTMLInputElement>(null);const results=useRef<HTMLElement>(null);const detailRequest=useRef(0);"
if source.count(marker) != 1:
    raise SystemExit('App hooks changed; refusing to guess capture insertion point.')
hook = '''
 // CI screenshot navigation only. This patch is never committed to app source.
 useEffect(()=>{
   const searchTimer=setTimeout(()=>{
     startNewSearch('MacBook Air M4');
     let attempts=0;
     const ready=setInterval(()=>{
       if(document.querySelector('.device-card')){
         clearInterval(ready);
         results.current?.scrollIntoView({behavior:'instant',block:'start'});
       }else if(++attempts>50){clearInterval(ready)}
     },200);
   },30000);
   const detailTimer=setTimeout(()=>{
     (document.querySelector('.device-card') as HTMLButtonElement|null)?.click();
   },60000);
   return()=>{clearTimeout(searchTimer);clearTimeout(detailTimer)};
 },[]);
'''
path.write_text(source.replace(marker, marker + '\n' + hook))
print('Prepared real home, search-results and device-details scenes for simulator capture only.')
