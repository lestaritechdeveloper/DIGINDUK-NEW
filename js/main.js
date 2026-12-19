/* ========================================================
   DIGINDUK — MAIN APPLICATION ENTRY POINT
   Bootstrap, window bindings for inline HTML handlers, event listeners
   ======================================================== */

// Config & Store
import * as fbConfig from './config/firebase.js';
import * as store from './state/store.js';

// Utils
import * as dom from './utils/dom.js';
import * as formatters from './utils/formatters.js';
import * as validation from './utils/validation.js';

// Services
import * as fbService from './services/firebase.service.js';
import * as authService from './services/auth.service.js';
import * as backupService from './services/backup.service.js';
import * as laporanService from './services/laporan.service.js';

// Components
import * as navigation from './components/navigation.js';
import * as pagination from './components/pagination.js';
import * as charts from './components/charts.js';
import * as fab from './components/fab.js';

// Pages
import * as dashPage from './pages/dashboard.page.js';
import * as kkPage from './pages/kk.page.js';
import * as pddkPage from './pages/penduduk.page.js';
import * as semPage from './pages/sementara.page.js';
import * as lahirPage from './pages/kelahiran.page.js';
import * as matiPage from './pages/kematian.page.js';
import * as mobPage from './pages/mobilitas.page.js';
import * as usersPage from './pages/users.page.js';
import { initDetailStack } from './components/detail-stack.js';

/* ── Bind all public methods to window for inline HTML attributes ── */
const moduleMap = [
  store, dom, formatters, validation, fbService, authService,
  backupService, laporanService, navigation, pagination, charts, fab,
  dashPage, kkPage, pddkPage, semPage, lahirPage, matiPage, mobPage, usersPage
];

moduleMap.forEach(mod => {
  Object.keys(mod).forEach(key => {
    if (typeof mod[key] === 'function' || typeof mod[key] === 'object') {
      window[key] = mod[key];
    }
  });
});
initDetailStack();

// Explicit key assignments
window.S = store.S;
window.CU = store.CU;
window.mobTab = store.mobTab;
window.KKP = store.KKP;
window.KK_PER = store.KK_PER;
window.PP = store.PP;
window.PP_PER = store.PP_PER;
window.PDDK_F = store.PDDK_F;
window.PAGE_NAMES = store.PAGE_NAMES;
window.CHART_MODES = store.CHART_MODES;
window.BAR_MODES = store.BAR_MODES;
window.VITAL_PERIOD = store.VITAL_PERIOD;
window.PEKERJAAN_LIST = store.PEKERJAAN_LIST;
window.PEKERJAAN_SET = store.PEKERJAAN_SET;

// Set laporan year options (current year down 10 years)
const lapThn = document.getElementById('lap-tahun');
if (lapThn) {
  const cy = new Date().getFullYear();
  let opt = '';
  for (let y = cy; y >= cy - 10; y--) opt += `<option value="${y}">${y}</option>`;
  lapThn.innerHTML = opt;
}

// Bind RT/RW 3-digit normalization on form fields
formatters.bindRtRw3Digit([
  'pddk-rt','pddk-rw',
  'kk-rt','kk-rw',
  'sem-rt','sem-rw',
  'mob-rt-asal','mob-rw-asal',
  'mob-rt-tujuan','mob-rw-tujuan',
  'pddk-f-rt','pddk-f-rw'
]);

// Restore theme preference (dark/light mode)
(() => {
  try {
    const t = localStorage.getItem('dn_theme');
    if (t === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
      const darkBtn = document.getElementById('dark-btn');
      if (darkBtn) darkBtn.setAttribute('aria-label', 'Aktifkan mode terang');
    }
  } catch (e) {}
})();

// Sync theme across tabs in real-time
window.addEventListener('storage', (e) => {
  if (e.key === 'dn_theme') {
    const isDark = e.newValue === 'dark';
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    const darkBtn = document.getElementById('dark-btn');
    if (darkBtn) darkBtn.setAttribute('aria-label', isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap');
    window.syncLoginThemeToggle?.();
  }
});

// Restore sidebar collapsed preference on desktop
(() => {
  try {
    const c = localStorage.getItem('dn_sb_collapsed');
    if (c === '1' && window.innerWidth > 768) {
      document.getElementById('sidebar')?.classList.add('collapsed');
    }
  } catch (e) {}
})();

// Print hooks: clone lap-out directly into body
(function() {
  let _pr = null;

  function injectPrintRoot() {
    const old = document.getElementById('print-root');
    if (old) old.remove();

    const lapOut = document.getElementById('lap-out');
    if (!lapOut || !lapOut.innerHTML.trim()) return;

    _pr = document.createElement('div');
    _pr.id = 'print-root';
    _pr.innerHTML = lapOut.innerHTML;
    document.body.insertBefore(_pr, document.body.firstChild);
  }

  function removePrintRoot() {
    const el = document.getElementById('print-root');
    if (el) el.remove();
    _pr = null;
  }

  window.addEventListener('beforeprint', injectPrintRoot);
  window.addEventListener('afterprint', removePrintRoot);

  window.printLaporan = () => {
    const lapOut = document.getElementById('lap-out');
    if (!lapOut || !lapOut.innerHTML.trim()) {
      dom.toast('Buat laporan terlebih dahulu sebelum mencetak', 'warn');
      return;
    }
    injectPrintRoot();
    window.print();
    setTimeout(removePrintRoot, 1000);
  };
})();

// Window resize listener for responsive bottom nav
window.addEventListener('resize', dom.updateBottomNav);
dom.updateBottomNav();

// Pull-to-refresh for touch phones/tablets (tablet breakpoint included).
(() => {
  const content = document.getElementById('content');
  if(!content) return;
  const cols = ['kk','penduduk','sementara','kelahiran','kematian','mobilitas','users'];
  let ptr = document.getElementById('ptr');
  if(!ptr) {
    ptr = document.createElement('div');
    ptr.id = 'ptr';
    ptr.setAttribute('aria-hidden','true');
    ptr.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 10-2.34 5.66"/><path d="M20 4v7h-7"/></svg>';
    document.body.appendChild(ptr);
  }
  const state = {startY:0,startX:0,pull:0,tracking:false,running:false};
  const enabled = () => window.matchMedia('(max-width:1180px)').matches &&
    (window.matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0) &&
    content.scrollTop <= 0 && !document.querySelector('.mo.open');

  content.addEventListener('touchstart', e => {
    if(!enabled() || state.running || e.touches.length !== 1) return;
    state.tracking = true;
    state.startY = e.touches[0].clientY;
    state.startX = e.touches[0].clientX;
    state.pull = 0;
  }, {passive:true});

  content.addEventListener('touchmove', e => {
    if(!state.tracking || e.touches.length !== 1) return;
    const dy = e.touches[0].clientY - state.startY;
    const dx = e.touches[0].clientX - state.startX;
    if(dy < 0 || Math.abs(dx) > Math.abs(dy) * 1.15) { state.tracking = false; ptr.classList.remove('is-on','is-visible','is-ready'); return; }
    if(dy < 4) return;
    state.pull = Math.min(132, dy * .62);
    ptr.classList.add('is-on','is-visible');
    ptr.classList.toggle('is-ready', state.pull >= 74);
    if(e.cancelable) e.preventDefault();
  }, {passive:false});

  const finish = async () => {
    if(!state.tracking) return;
    state.tracking = false;
    const ready = state.pull >= 74;
    ptr.classList.remove('is-visible','is-ready');
    if(!ready) { ptr.classList.remove('is-on'); state.pull = 0; return; }
    state.running = true;
    ptr.dataset.state = 'loading';
    ptr.classList.add('is-on','is-visible');
    const results = await Promise.allSettled(cols.map(name => fbService.loadCol(name)));
    const active = document.querySelector('.page.active');
    const pageName = active?.id.replace('page-','');
    const renderers = {
      dashboard: window.renderDash, kk: window.renderKK, penduduk: window.renderPddk,
      sementara: window.renderSem, kelahiran: window.renderLahir,
      kematian: window.renderMati, mobilitas: window.renderMob,
      users: window.renderUsers
    };
    renderers[pageName]?.();
    dom.toast(results.every(r => r.status === 'fulfilled') ? 'Data diperbarui' : 'Sebagian data gagal dimuat', results.every(r => r.status === 'fulfilled') ? 'ok' : 'warn');
    await new Promise(resolve => setTimeout(resolve, 550));
    ptr.removeAttribute('data-state');
    ptr.classList.remove('is-on','is-visible');
    state.running = false;
    state.pull = 0;
  };
  content.addEventListener('touchend', finish);
  content.addEventListener('touchcancel', () => {
    state.tracking = false;
    ptr.classList.remove('is-on','is-visible','is-ready');
  });
})();

// Reveal dashboard cards as they enter the scroll viewport.
(() => {
  const content = document.getElementById('content');
  const bento = document.getElementById('dash-bento');
  if(!content || !bento) return;
  const perfLite = () => document.documentElement.getAttribute('data-perf') === 'lite';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let observer;

  if(!perfLite() && !reducedMotion && 'IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if(entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { root: content, rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  }

  const prepareCards = () => {
    const cards = [...bento.querySelectorAll('.b-card')];
    const bentoTop = bento.getBoundingClientRect().top;
    cards.forEach(card => {
      if(card.classList.contains('scroll-reveal')) return;
      card.classList.add('scroll-reveal');
      const top = Math.max(0, card.getBoundingClientRect().top - bentoTop);
      const delay = Math.min(420, Math.round(top / 140) * 70);
      card.style.setProperty('--reveal-delay', `${delay}ms`);
    });
    if(!observer) cards.forEach(card => card.classList.add('is-visible'));
    else cards.filter(card => !card.classList.contains('is-visible')).forEach(card => observer.observe(card));
  };

  prepareCards();
  const mutationObserver = new MutationObserver(() => prepareCards());
  mutationObserver.observe(bento, { childList: true, subtree: true });
})();

// Register Service Worker for Fullscreen PWA support
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// Restore login session immediately if available
const sess = store.loadSession();
if (sess) {
  store.setCU(sess);
  const loginScr = document.getElementById('login-screen');
  if (loginScr) loginScr.style.display = 'none';
  const sbName = document.getElementById('sb-name');
  if (sbName) sbName.textContent = sess.nama;
  const sbRole = document.getElementById('sb-role');
  if (sbRole) sbRole.textContent = sess.jabatan || sess.role;
  const sbAva = document.getElementById('sb-ava');
  if (sbAva) sbAva.textContent = (sess.nama[0] || 'U').toUpperCase();

  authService.applyRoleUI(sess.role);
  dashPage.addAct('Sesi dipulihkan');
  fbService.initApp();
  const targetPage = navigation.getPageFromHash();
  navigation.goPage(targetPage, false);
}
