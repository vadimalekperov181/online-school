import { defaultBrand,plans,programs } from '../shared/catalog.mjs';
import { asset,request } from './ui.js';

export const defaultCatalog = () => ({ brand:defaultBrand,plans,programs,promotions:[],accepting:false,botName:'',backend:'' });

export async function loadCatalog() {
  let live=false;
  let catalog=defaultCatalog();
  try {
    const response=await fetch(asset('runtime.json'),{cache:'no-store'});
    const runtime=await response.json();
    live = runtime.mode === 'live';
    if (live) catalog=await request('public');
    else {
      if (/^[A-Za-z0-9_]{5,32}$/.test(runtime.botName ?? '')) catalog.botName=runtime.botName;
      const backend=URL.parse(runtime.backend ?? '');
      if (backend?.protocol==='https:') {
        catalog.backend=backend.origin;
        const remote=await fetch(new URL('/api/public',backend),{cache:'no-store',signal:AbortSignal.timeout(6000)});
        if (remote.ok) catalog={...await remote.json(),backend:backend.origin};
      }
    }
  } catch {
    catalog.accepting=false;
  }
  return {live,catalog};
}
