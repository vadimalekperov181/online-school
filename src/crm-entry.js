import './fonts.js';
import './style.css';
import './school-design.css';
import './office-design.css';
import { loadCatalog } from './public-catalog.js';
import { showOffice } from './office.js';

const telegram=window.Telegram?.WebApp;
const inside=new URLSearchParams(location.search).get('from')==='telegram';
const { live,catalog }=await loadCatalog();
if (telegram?.initData) telegram.ready();
if (!live && catalog.backend && !inside) {
  location.replace(new URL('/crm.html',catalog.backend).href);
} else await showOffice(document.querySelector('#crm'),{live,catalog,telegram:inside ? {initData:telegram?.initData ?? ''} : null});
