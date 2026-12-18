import {defineConfig} from 'vite';import react from '@vitejs/plugin-react';import tailwindcss from '@tailwindcss/vite';
export default defineConfig(({mode})=>({plugins:[react(),tailwindcss(),mode==='ios' && {
  name:'ios-dynamic-type',
  enforce:'pre',
  transform(source,id){
    if(!id.endsWith('/src/style.css'))return;
    // Scale text without scaling tap targets, icons or safe-area padding.
    return source.replace(/font-size:\s*([\d.]+)px/g,(_,n)=>
      'font-size:calc('+Math.max(12,Number(n))+'px * var(--type-scale,1))');
  }
}],clearScreen:false,server:{host:process.env.TAURI_DEV_HOST||'127.0.0.1',port:1420,strictPort:true,watch:{ignored:['**/src-tauri/**']}},build:{target:'safari15'}}));
