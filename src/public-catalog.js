import { defaultBrand,plans,programs } from '../shared/catalog.mjs';
import { asset,request } from './ui.js';

export const defaultCatalog = () => ({ brand:defaultBrand,plans,programs,accepting:false,botName:'' });

export async function loadCatalog() {
  let live=false;
  let catalog=defaultCatalog();
  try {
    const response=await fetch(asset('runtime.json'),{cache:'no-store'});
    live = (await response.json()).mode === 'live';
    if (live) catalog=await request('public');
  } catch {
    catalog.accepting=false;
  }
  return {live,catalog};
}
