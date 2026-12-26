import { createIcons, ArrowRight, ArrowUpRight, Backpack, BookOpen, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clipboard, ClipboardCheck, Clock, FlaskConical, GraduationCap, LayoutDashboard, Leaf, LockKeyhole, Menu, MessageCircle, Plus, Rocket, Send, Settings2, Shapes, Snowflake, Sparkles, Sun, Target, Telescope, Users, X } from 'lucide';
import { seasonFor } from '../shared/catalog.mjs';

const icons = { ArrowRight, ArrowUpRight, Backpack, BookOpen, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clipboard, ClipboardCheck, Clock, FlaskConical, GraduationCap, LayoutDashboard, Leaf, LockKeyhole, Menu, MessageCircle, Plus, Rocket, Send, Settings2, Shapes, Snowflake, Sparkles, Sun, Target, Telescope, Users, X };
export const paintIcons = () => createIcons({icons,attrs:{'aria-hidden':'true','stroke-width':1.9}});
export const icon = name => `<i data-lucide="${name}" aria-hidden="true"></i>`;
export const esc = value => String(value ?? '').replace(/[&<>"']/g,char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
export const asset = file => import.meta.env.BASE_URL+file;
export const checked = condition => condition ? 'checked' : '';
export const option = (value,label,selected) => `<option value="${esc(value)}" ${String(value) === String(selected) ? 'selected' : ''}>${esc(label)}</option>`;

export async function request(path,body,accessToken,backend) {
  const target=backend ? new URL('/api/'+path,backend) : asset('api/'+path);
  const response = await fetch(target,{
    cache:'no-store',
    headers:{ ...(body === undefined ? {} : {'Content-Type':'application/json'}),...(accessToken ? {Authorization:'Bearer '+accessToken} : {}) },
    ...(body === undefined ? {} : {method:'POST',body:JSON.stringify(body)})
  });
  const data = await response.json();
  if (!response.ok) throw Object.assign(new Error(data.error || 'Попробуйте ещё раз.'),{status:response.status});
  return data;
}

export function applyTheme(brand, date = new Date()) {
  const season = seasonFor(date,brand.season);
  document.documentElement.dataset.season = season.key;
  document.documentElement.dataset.palette = brand.palette || 'auto';
  document.documentElement.style.setProperty('--school-accent',brand.accent || 'var(--season-accent)');
  return season;
}

export function wordmark(brand,href = '#home') {
  return `<a href="${href}" class="brand"><span class="brand-icon" aria-hidden="true"><img src="${asset('tiger-mark.webp')}" alt="" width="48" height="48"></span><span translate="no">${esc(brand.name)}</span></a>`;
}
