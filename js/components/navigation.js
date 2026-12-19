/* ========================================================
   DIGINDUK — NAVIGATION & ROUTING
   ======================================================== */

import { S, PAGE_NAMES, CU, setMobTab, setPP } from '../state/store.js';
import { toast, closeSB } from '../utils/dom.js';
import { closeDashFab } from './fab.js';

let _suppressHashChange = false;

export const getPageFromHash = () => {
  const hash = (window.location.hash || '').replace(/^#\/?/, '').trim();
  return (hash && PAGE_NAMES[hash]) ? hash : 'dashboard';
};
window.getPageFromHash = getPageFromHash;

export const goPage = (name, updateHash = true) => {
  if(!name || !PAGE_NAMES[name]) name = 'dashboard';

  // Operator tidak bisa akses halaman Manajemen Pengguna
  if(name === 'users' && CU && CU.role !== 'admin') {
    toast('Akses ditolak. Hanya Admin yang dapat membuka halaman ini.', 'warn');
    if(window.location.hash !== '#dashboard') {
      window.location.hash = '#dashboard';
    }
    return;
  }
  // Operator tidak bisa akses halaman Backup & Restore
  if(name === 'backup' && CU && CU.role !== 'admin') {
    toast('Akses ditolak. Hanya Admin yang dapat membuka halaman ini.', 'warn');
    if(window.location.hash !== '#dashboard') {
      window.location.hash = '#dashboard';
    }
    return;
  }

  // Sinkronisasi URL Hash untuk mendukung Open in New Tab & Browser History
  if(updateHash && window.location.hash !== '#' + name) {
    _suppressHashChange = true;
    window.location.hash = '#' + name;
    setTimeout(() => { _suppressHashChange = false; }, 50);
  }

  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  if(typeof closeDashFab === 'function') closeDashFab();
  // Cancel any running canvas animations to prevent bleed onto other pages
  document.querySelectorAll('canvas').forEach(c => {
    if(c._lcRafId) { cancelAnimationFrame(c._lcRafId); c._lcRafId = null; }
    if(c._rafId)   { cancelAnimationFrame(c._rafId);   c._rafId   = null; }
  });
  document.querySelectorAll('.sb-item').forEach(n => n.classList.toggle('active', n.dataset.page === name));
  // Update bottom nav active state
  document.querySelectorAll('.bn-item').forEach(n => n.classList.remove('active'));
  let bnActive = '';
  if(['kk','penduduk','sementara'].includes(name)) bnActive = 'penduduk';
  else if(['kelahiran','kematian','mobilitas'].includes(name)) bnActive = 'peristiwa';
  else if(['users','backup'].includes(name)) bnActive = 'sistem';
  else bnActive = name;
  const bnItem = document.querySelector(`.bn-item[onclick*="${bnActive}"]`);
  if(bnItem) bnItem.classList.add('active');
  // Also check data-page attribute
  const bnByData = document.querySelector(`.bn-item[data-page="${bnActive}"]`);
  if(bnByData) bnByData.classList.add('active');
  document.getElementById('page-' + name)?.classList.add('active');
  const titleEl = document.getElementById('tb-title');
  if(titleEl) titleEl.textContent = PAGE_NAMES[name] || name;
  closeSB();
  // Scroll content to top on page navigation for app-like feel
  const contentEl = document.getElementById('content');
  if(contentEl) contentEl.scrollTo({ top: 0, behavior: 'instant' });
  if(name === 'mobilitas') {
    setMobTab(null);
    const qEl = document.getElementById('mob-q');
    if(qEl) qEl.value = '';
  }
  const fn = {
    dashboard: () => window.renderDash?.(),
    kk: () => window.renderKK?.(),
    penduduk: () => window.renderPddk?.(),
    sementara: () => window.renderSem?.(),
    kelahiran: () => window.renderLahir?.(),
    kematian: () => window.renderMati?.(),
    mobilitas: () => window.renderMob?.(),
    laporan: () => window.initLaporan?.(),
    users: () => window.renderUsers?.(),
    backup: () => window.renderBackup?.()
  };
  if(fn[name]) fn[name]();
};
window.goPage = goPage;

// Listen to URL hash changes (browser Back/Forward, address bar, new tab navigation)
window.addEventListener('hashchange', () => {
  if(_suppressHashChange) return;
  const target = getPageFromHash();
  goPage(target, false);
});

export const gSearch = (q) => {
  if(!q) return;
  const el = document.getElementById('pddk-q');
  if(el) el.value = q.toUpperCase();
  goPage('penduduk'); setPP(1); window.renderPddk?.();
};
window.gSearch = gSearch;
