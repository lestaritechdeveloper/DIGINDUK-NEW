/* ========================================================
   DIGINDUK — DOM & UI UTILITIES
   ======================================================== */

import { S, PAGE_NAMES } from '../state/store.js';

export const dr = (k, v) => `<div class="drow"><div class="dkey">${k}</div><div class="dval">${v}</div></div>`;
window.dr = dr;

export const toast = (msg, type='ok') => {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  
  let icon = '';
  if(type === 'ok') {
    icon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
  } else if(type === 'err') {
    icon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;
  } else if(type === 'warn') {
    icon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;
  }
  
  el.innerHTML = `${icon}<span>${escapeHtml(msg)}</span>`;
  document.getElementById('toast-box').appendChild(el);
  setTimeout(() => el.remove(), 3200);
};
window.toast = toast;

export const openMd = id => document.getElementById(id).classList.add('open');
window.openMd = openMd;

export const closeMd = id => document.getElementById(id).classList.remove('open');
window.closeMd = closeMd;

export const toggleDark = () => {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  document.documentElement.setAttribute('data-theme', dark ? 'light' : 'dark');
  const themeBtn = document.getElementById('dark-btn');
  if (themeBtn) {
    const isDark = !dark;
    themeBtn.setAttribute('aria-label', isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap');
  }
  try { localStorage.setItem('dn_theme', dark ? 'light' : 'dark'); } catch(e){}
  // Re-render charts so donut inner color updates with new theme
  const dashPage = document.getElementById('page-dashboard');
  if(dashPage && dashPage.classList.contains('active')) {
    setTimeout(() => { if(window.renderDash) window.renderDash(); }, 50);
  }
  const lapPage = document.getElementById('page-laporan');
  if(lapPage && lapPage.classList.contains('active')) {
    setTimeout(() => { if(window.updLapGrafik) window.updLapGrafik(); }, 50);
  }
};
window.toggleDark = toggleDark;

export const toggleSB = () => {
  // Skip sidebar toggle on mobile since sidebar is hidden
  if(window.innerWidth <= 768) return;

  const sb = document.getElementById('sidebar');
  sb.classList.toggle('collapsed');
  
  // Re-render dashboard charts after the CSS width transition completes (300ms)
  // to ensure they perfectly scale with the expanded/collapsed content area
  const dashPage = document.getElementById('page-dashboard');
  if(dashPage && dashPage.classList.contains('active')) {
    setTimeout(() => { if(window.renderDash) window.renderDash(); }, 320);
  }

  try {
    const isCollapsed = sb.classList.contains('collapsed');
    localStorage.setItem('dn_sb_collapsed', isCollapsed ? '1' : '0');
  } catch(e){}
};
window.toggleSB = toggleSB;

export const closeSB = () => {
  // Skip on mobile since sidebar is hidden
  if(window.innerWidth <= 768) return;

  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sb-overlay').classList.remove('open');
  // Note: do NOT reset body.style.overflow here — body scroll must stay locked
};
window.closeSB = closeSB;

export const showSubmenu = (type) => {
  const modal = document.getElementById('submenu-modal');
  const title = document.getElementById('submenu-title');
  const list = document.getElementById('submenu-list');
  const isAdmin = window.CU && window.CU.role === 'admin';

  let items = [];
  if(type === 'penduduk') {
    title.textContent = 'Data Penduduk';
    items = [
      {page: 'kk', label: 'Kartu Keluarga', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9,22 9,12 15,12 15,22"/></svg>'},
      {page: 'penduduk', label: 'Data Penduduk', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>'},
      {page: 'sementara', label: 'Penduduk Sementara', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 19v-1a4 4 0 00-4-4H6a4 4 0 00-4 4v1"/><circle cx="8" cy="7" r="4"/><circle cx="18" cy="18" r="4"/><path d="M18 16v2l1.2 1.2"/></svg>'}
    ];
  } else if(type === 'peristiwa') {
    title.textContent = 'Peristiwa';
    items = [
      {page: 'kelahiran', label: 'Kelahiran', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 12h6"/><path d="M9 16h6"/><path d="M8 7a4 4 0 018 0"/><circle cx="12" cy="11" r="7"/><path d="M9 19v2"/><path d="M15 19v2"/><path d="M9 4.5C9.5 3 11 2 12.5 2"/></svg>'},
      {page: 'kematian', label: 'Kematian', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 21h16"/><path d="M7 21V8a5 5 0 0110 0v13"/><path d="M9 12h6"/><path d="M9 16h6"/></svg>'},
      {page: 'mobilitas', label: 'Mobilitas Penduduk', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16"/><path d="M16 3l4 4-4 4"/><path d="M20 17H4"/><path d="M8 13l-4 4 4 4"/></svg>'}
    ];
  } else if(type === 'sistem' && isAdmin) {
    title.textContent = 'Sistem';
    items = [
      {page: 'users', label: 'Manajemen Pengguna', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>'},
      {page: 'backup', label: 'Backup & Restore', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 102.13-9.36L1 10"/></svg>'}
    ];
  }

  const activePage = (window.location.hash || '').replace(/^#\/?/, '').trim() || 'dashboard';
  list.innerHTML = items.map(item => `<a class="submenu-item${item.page === activePage ? ' active' : ''}" href="#${item.page}" onclick="goPage('${item.page}'); closeSubmenu();">${item.icon}<span>${item.label}</span></a>`).join('');
  modal.classList.add('open');
};
window.showSubmenu = showSubmenu;

/* ── Mode Hemat Performa (selaras dengan index14Des3.html) ── */
export const _perfLite = () => document.documentElement.getAttribute('data-perf') === 'lite';
window._perfLite = _perfLite;

export const _perfSync = () => {
  const on = _perfLite();
  const txt = 'Mode Hemat Performa: ' + (on ? 'aktif (ketuk untuk menonaktifkan)' : 'nonaktif (ketuk untuk mengaktifkan)');
  ['perf-btn', 'lp-perf-toggle'].forEach(id => {
    const b = document.getElementById(id);
    if (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.title = txt; }
  });
};
window._perfSync = _perfSync;

export const togglePerf = (force) => {
  const on = typeof force === 'boolean' ? force : !_perfLite();
  if (on) document.documentElement.setAttribute('data-perf', 'lite');
  else document.documentElement.removeAttribute('data-perf');
  try { localStorage.setItem('dn_perf', on ? 'lite' : 'full'); } catch(e){}
  _perfSync();
  toast(on ? 'Mode Hemat Performa aktif — blur & animasi berat dimatikan' : 'Mode Hemat Performa nonaktif — tampilan penuh');
  const dashPage = document.getElementById('page-dashboard');
  if (dashPage && dashPage.classList.contains('active')) {
    setTimeout(() => { if (window.renderDash) window.renderDash(); }, 50);
  }
  const lapPage = document.getElementById('page-laporan');
  if (lapPage && lapPage.classList.contains('active')) {
    setTimeout(() => { if (window.updLapGrafik) window.updLapGrafik(); }, 50);
  }
  return on;
};
window.togglePerf = togglePerf;
window.togglePowerSave = togglePerf;
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', _perfSync);
} else {
  _perfSync();
}

export const closeSubmenu = () => {
  document.getElementById('submenu-modal').classList.remove('open');
};
window.closeSubmenu = closeSubmenu;

export const gv = id => document.getElementById(id)?.value?.trim() || '';
window.gv = gv;
export const gvUp = id => (document.getElementById(id)?.value?.trim() || '').toUpperCase();
window.gvUp = gvUp;
export const sv = (id, v) => { const el=document.getElementById(id); if(el) el.value=v; };
window.sv = sv;
export const selv = (id, v) => { const el=document.getElementById(id); if(el&&v) el.value=v; };
window.selv = selv;
export const ups = (col, item) => { const i=S[col].findIndex(x=>x.id===item.id); if(i>=0) S[col][i]=item; else S[col].push(item); };
window.ups = ups;
export const delay = ms => new Promise(r => setTimeout(r, ms));
window.delay = delay;
export const escapeHtml = s => String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
window.escapeHtml = escapeHtml;

export const copyToClipboard = async (text, btnEl) => {
  try {
    await navigator.clipboard.writeText(text);
    toast(`Tersalin: ${text}`);
    if(btnEl) {
      const original = btnEl.innerHTML;
      btnEl.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
      btnEl.classList.add('copied');
      setTimeout(() => { btnEl.innerHTML = original; btnEl.classList.remove('copied'); }, 1200);
    }
  } catch(e) { toast('Gagal menyalin ke clipboard', 'err'); }
};
window.copyToClipboard = copyToClipboard;

export function updateBottomNav() {
  const bn = document.getElementById('bottom-nav');
  if(bn) {
    bn.style.display = window.innerWidth <= 768 ? 'flex' : 'none';
  }
}
window.updateBottomNav = updateBottomNav;
