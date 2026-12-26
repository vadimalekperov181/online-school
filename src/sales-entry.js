import '@fontsource-variable/manrope';
import '@fontsource-variable/unbounded';
import './style.css';
import { defaultBrand } from '../shared/catalog.mjs';
import { applyTheme } from './ui.js';
import { showSales } from './sales.js';

applyTheme(defaultBrand);
showSales(document.querySelector('#app'));
