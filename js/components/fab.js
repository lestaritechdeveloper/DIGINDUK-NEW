/* ========================================================
   DIGINDUK — FLOATING ACTION BUTTON (FAB)
   ======================================================== */

export const toggleDashFab = () => {
  const wrap = document.getElementById('dfab-wrap');
  const bd   = document.getElementById('dfab-backdrop');
  if(!wrap) return;
  const isOpen = wrap.classList.toggle('open');
  if(bd) bd.classList.toggle('show', isOpen);
};
window.toggleDashFab = toggleDashFab;

export const closeDashFab = () => {
  const wrap = document.getElementById('dfab-wrap');
  const bd   = document.getElementById('dfab-backdrop');
  if(wrap) wrap.classList.remove('open');
  if(bd) bd.classList.remove('show');
};
window.closeDashFab = closeDashFab;

export const dashFabGo = (type) => {
  closeDashFab();
  const actions = {
    kk:    () => { openMd('md-kk');    resetF('kk');    },
    pddk:  () => { openMd('md-pddk');  resetF('pddk');  },
    sem:   () => { openMd('md-sem');   resetF('sem');   },
    lahir: () => { openMd('md-lahir'); resetF('lahir'); },
    mati:  () => { openMd('md-mati');  resetF('mati');  },
  };
  const fn = actions[type];
  // Jeda singkat supaya animasi menutup FAB selesai dulu sebelum modal muncul
  if(fn) setTimeout(fn, 180);
};
window.dashFabGo = dashFabGo;
