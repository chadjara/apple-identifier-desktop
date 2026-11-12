import {isTauri} from '@tauri-apps/api/core';
import {writeText} from '@tauri-apps/plugin-clipboard-manager';
import {openUrl} from '@tauri-apps/plugin-opener';
export async function writeClipboard(value:string){if(isTauri())await writeText(value);else await navigator.clipboard.writeText(value);}
export function installExternalLinks(){document.addEventListener('click',e=>{const a=(e.target as Element)?.closest?.('a[href]') as HTMLAnchorElement|null;if(!a||!/^https:\/\//i.test(a.href))return;if(isTauri()){e.preventDefault();openUrl(a.href).catch(()=>{window.alert('Could not open this reference. Please try again when a browser is available.');});}});}
