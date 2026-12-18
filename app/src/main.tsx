import {installExternalLinks} from './native';
installExternalLinks();
import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
import './style.css';
import layout from './layout.ios.css?inline';
if(import.meta.env.MODE==='ios'){
  const style=document.createElement('style');
  style.textContent=layout;
  document.head.append(style);
}
createRoot(document.getElementById('root')!).render(<App/>);
