/* ========================================================
   DIGINDUK — DASHBOARD PAGE
   ======================================================== */

import { S, CHART_MODES, BAR_MODES, getCU } from '../state/store.js';
import { isPddkAktif, getActiveKK, getKepalaAktif } from '../utils/formatters.js';
import {
  animDonut, animBar, animLollipop, animAgeHistogram, animEducationHistogram, renderDashVitalChart, updateChartLegend, updateBarDisplay,
  renderPopGrowth, kkGrowth, eventMonthChip, renderGenderIcons, renderKawinTiles, renderMobTiles
} from '../components/charts.js';

export function addAct(msg) { S.activity.unshift({msg, ts: new Date().toLocaleString('id-ID')}); if(S.activity.length > 30) S.activity.pop(); }
window.addAct = addAct;

export const renderDash = () => {
  const now = new Date();
  const cu = getCU();
  document.getElementById('dash-greet').textContent = `Halo, ${cu?.nama || 'Petugas'}! 👋`;
  document.getElementById('dash-date').textContent = now.toLocaleDateString('id-ID',{weekday:'long',year:'numeric',month:'long',day:'numeric'});

  const aktif = S.penduduk.filter(p => p.statusPenduduk !== 'Meninggal' && p.statusPenduduk !== 'Pindah');
  const lk = aktif.filter(p => p.jenisKelamin === 'L').length;
  const pr = aktif.filter(p => p.jenisKelamin === 'P').length;
  const tot = aktif.length;
  const activeKK = getActiveKK();
  const activeKKLen = activeKK.length;

  // Stat cards
  const stats = [
    {icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>',val:tot,lbl:'Total Penduduk Aktif',col:'#fff',bg:'linear-gradient(135deg,#007aff,#5ac8fa)',sub:`${lk} L / ${pr} P`},
    {icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9,22 9,12 15,12 15,22"/></svg>',val:activeKKLen,lbl:'Kartu Keluarga',col:'#fff',bg:'linear-gradient(135deg,#5856d6,#af52de)',sub:`~${activeKKLen?(tot/activeKKLen).toFixed(1):0} jiwa/KK`},
    {icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 12h6"/><path d="M9 16h6"/><path d="M8 7a4 4 0 018 0"/><circle cx="12" cy="11" r="7"/><path d="M9 19v2"/><path d="M15 19v2"/><path d="M9 4.5C9.5 3 11 2 12.5 2"/></svg>',val:S.kelahiran.length,lbl:'Kelahiran Tercatat',col:'#fff',bg:'linear-gradient(135deg,#34c759,#30d158)',sub:'Peristiwa'},
    {icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 21h16"/><path d="M7 21V8a5 5 0 0110 0v13"/><path d="M9 12h6"/><path d="M9 16h6"/></svg>',val:S.kematian.length,lbl:'Kematian Tercatat',col:'#fff',bg:'linear-gradient(135deg,#636366,#48484a)',sub:'Peristiwa'},
    {icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 19v-1a4 4 0 00-4-4H6a4 4 0 00-4 4v1"/><circle cx="8" cy="7" r="4"/><circle cx="18" cy="18" r="4"/><path d="M18 16v2l1.2 1.2"/></svg>',val:S.sementara.length,lbl:'Penduduk Sementara',col:'#fff',bg:'linear-gradient(135deg,#ff9500,#ffcc00)',sub:'Berdomisili'},
    {icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16"/><path d="M16 3l4 4-4 4"/><path d="M20 17H4"/><path d="M8 13l-4 4 4 4"/></svg>',val:S.mobilitas.length,lbl:'Mobilitas Penduduk',col:'#fff',bg:'linear-gradient(135deg,#ff2d55,#ff6b6b)',sub:`${S.mobilitas.filter(m=>m.jenis==='masuk').length} masuk / ${S.mobilitas.filter(m=>m.jenis==='keluar').length} keluar`},
  ];
  const BENTO_ORDER = [[0,2,4,2,2],[1,2,2,1,1],[5,2,2,1,1],[2,2,1,1,1],[3,2,1,1,1],[4,2,2,2,1]];
  const sc = document.getElementById('stat-cards');
  let hero = document.getElementById('pop-hero');
  if(!hero) {
    document.getElementById('pop-hero-slot').insertAdjacentHTML('beforeend', `
    <div class="b-card b-stat b-pop" id="pop-hero" style="--d:2;--t:4;--m:2;--rd:2;--i:0">
      <div class="b-fx" aria-hidden="true"><i class="fx-a a1"></i><i class="fx-a a2"></i><i class="fx-a a3"></i></div>
      <div class="pop-head">
        <div class="pop-title"><span class="stat-icon" style="background:${stats[0].bg};color:${stats[0].col}">${stats[0].icon}</span><span>${stats[0].lbl}</span></div>
        <div class="pop-chip" id="pop-chip"></div>
      </div>
      <div class="pop-main">
        <div class="stat-val" data-target="0">0</div>
        <div class="pop-sub" id="pop-sub"></div>
      </div>
      <div class="pop-chart" id="pop-chart" tabindex="0" role="group"></div>
    </div>`);
    hero = document.getElementById('pop-hero');
  }
  hero.querySelector('.stat-val').dataset.target = stats[0].val;
  const tile = ([idx,d,t,mm,rd], i) => {
    const s = stats[idx];
    const chip = idx === 1 ? kkGrowth().chip
      : idx === 2 ? eventMonthChip(S.kelahiran, 'tanggalLahir', 'Kelahiran', 'up')
      : idx === 3 ? eventMonthChip(S.kematian, 'tanggalMeninggal', 'Kematian', 'dn')
      : '';
    return `
    <div class="b-card b-stat${chip ? ' b-monthly' : ''}" style="--d:${d};--t:${t};--m:${mm};--rd:${rd};--i:${i}">
      <div class="b-stat-top"><div class="stat-icon" style="background:${s.bg};color:${s.col}">${s.icon}</div>${chip}</div>
      <div class="b-stat-body">
        <div class="stat-val" data-target="${s.val}">0</div>
        <div class="stat-lbl">${s.lbl}</div>
        <div class="b-stat-sub">${s.sub}</div>
      </div>
    </div>`;
  };
  sc.innerHTML = BENTO_ORDER.filter(x => x[0] === 1).map(x => tile(x, 2)).join('');
  document.getElementById('stat-cards-b').innerHTML = BENTO_ORDER.filter(x => [2,3,4].includes(x[0])).map((x, n) => tile(x, n + 4)).join('');
  const mobCard = document.querySelector('#card-mob .stat-val'); if(mobCard) mobCard.dataset.target = stats[5].val;
  renderMobTiles(S.mobilitas.filter(m => m.jenis === 'masuk').length, S.mobilitas.filter(m => m.jenis === 'keluar').length);
  renderPopGrowth();

  // Animate stat numbers
  document.querySelectorAll('.stat-val[data-target]').forEach(el => {
    const target = parseInt(el.dataset.target) || 0;
    const from = parseInt(el.dataset.prev || '0') || 0;
    el.dataset.prev = target;
    if(target === from && el.textContent === String(target)) return;
    if(target === 0) { el.textContent = '0'; return; }
    const duration = 800;
    const t0 = performance.now();
    function tick(now) {
      const p = Math.min((now - t0) / duration, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(from + (target - from) * ease);
      if(p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });

  // Gender liquid icons
  renderGenderIcons(lk, pr, tot);

  // Usia bars (animated)
  const ages = aktif.map(p => p.tanggalLahir ? Math.floor((now - new Date(p.tanggalLahir)) / 31557600000) : null).filter(a => a !== null);
  const ageG = [
    {lbl:'0 – 5 th', n:ages.filter(a=>a<=5).length, c:'#34c759'},
    {lbl:'6 – 17 th', n:ages.filter(a=>a>=6&&a<=17).length, c:'#007aff'},
    {lbl:'18 – 35 th', n:ages.filter(a=>a>=18&&a<=35).length, c:'#af52de'},
    {lbl:'36 – 60 th', n:ages.filter(a=>a>=36&&a<=60).length, c:'#ff9500'},
    {lbl:'> 60 th', n:ages.filter(a=>a>60).length, c:'#ff3b30'},
  ];
  animAgeHistogram('c-usia', ageG.map(g=>({lbl:g.lbl,val:g.n,col:g.c})));

  // Agama
  const agMap = {}; aktif.forEach(p => { agMap[p.agama||'N/A'] = (agMap[p.agama||'N/A']||0)+1; });
  const agamaPalette = [
    ['Islam','#19a974'],['Kristen','#3b82f6'],['Katolik','#f59e0b'],
    ['Hindu','#ef4444'],['Buddha','#8b5cf6'],['Konghucu','#06b6d4']
  ];
  const agamaData = agamaPalette.filter(([label]) => (agMap[label] || 0) > 0);
  const agamaLabels = agamaData.map(([label]) => label);
  const agamaColors = agamaData.map(([,color]) => color);
  const agamaValues = agamaLabels.map(label => agMap[label]);
  const agamaTotal = agamaValues.reduce((sum,value)=>sum+value,0);
  animDonut('c-agama', agamaValues, agamaColors, agamaLabels, null, 'c-agama-total', agamaTotal);

  // Golongan darah donut
  const gd = ['A','B','AB','O'];
  const gdV = gd.map(g => aktif.filter(p=>p.golonganDarah===g).length);
  const gdC = ['#ff3b30','#ff9500','#34c759','#007aff'];
  const gdL = ['A','B','AB','O'];
  const gdKnownTotal = gdV.reduce((sum,value)=>sum+value,0);
  const gdUnknown = aktif.filter(p => !p.golonganDarah || p.golonganDarah === '-' || p.golonganDarah === 'Tidak Tahu').length;
  setTimeout(() => {
    if(!document.getElementById('page-dashboard')?.classList.contains('active')) return;
    const canvas = document.getElementById('c-goldar');
    if(canvas) canvas.dataset.outsideLabel = 'Tidak Tahu';
    if(canvas) canvas.dataset.outsideValue = String(gdUnknown);
    if(canvas) canvas.dataset.outsideTotal = String(tot);
    animDonut('c-goldar', gdV, gdC, gdL, 'c-goldar-leg', 'c-goldar-total', gdKnownTotal);
  }, 250);

  // Kawin tiles
  const kw = ['Belum Kawin','Kawin','Cerai Hidup','Cerai Mati'];
  const kwV = kw.map(k => aktif.filter(p=>p.statusKawin===k).length);
  renderKawinTiles(kwV);

  // KK donut
  const kkLk = activeKK.filter(k => { const p = getKepalaAktif(k.noKK); return p && p.jenisKelamin === 'L'; }).length;
  const kkPr = activeKK.filter(k => { const p = getKepalaAktif(k.noKK); return p && p.jenisKelamin === 'P'; }).length;
  const kkTd = activeKKLen - kkLk - kkPr;
  setTimeout(() => {
    if(!document.getElementById('page-dashboard')?.classList.contains('active')) return;
    animDonut('c-kk', [kkLk, kkPr, kkTd], ['#0047AB','#E0115F','#8e8e93'], ['KK Laki-laki','KK Perempuan','Tidak Diketahui'], 'c-kk-leg', 'c-kk-total', activeKKLen);
  }, 200);

  // Pendidikan
  const pendOrder = ['Tidak/Belum Sekolah','Belum Tamat SD/Sederajat','Tamat SD/Sederajat','SLTP/Sederajat','SLTA/Sederajat','Diploma I/II','Akademi/Diploma III/S. Muda','Diploma IV/Strata I','Strata II','Strata III'];
  const pendC = ['#ff3b30','#ff6b35','#ff9500','#ffcc00','#34c759','#5ac8fa','#007aff','#5856d6','#af52de','#ff2d55'];
  const pendMap = {}; aktif.forEach(p => { pendMap[p.pendidikan||'N/A'] = (pendMap[p.pendidikan||'N/A']||0)+1; });
  animEducationHistogram('c-pendidikan', pendOrder.map((k,i) => ({lbl:k,val:pendMap[k] || 0,col:pendC[i]})));

  // Pekerjaan
  const pkMap = {}; aktif.forEach(p => { if(p.pekerjaan && p.pekerjaan !== '-') pkMap[p.pekerjaan] = (pkMap[p.pekerjaan]||0)+1; });
  const pkColors = ['#007aff','#34c759','#af52de','#ff9500','#ff3b30','#5ac8fa','#5856d6','#ffcc00'];
  animLollipop('c-pekerjaan', Object.entries(pkMap).sort((a,b)=>b[1]-a[1]).map(([k,v],i)=>({lbl:k,val:v,col:pkColors[i%pkColors.length]})));

  // Activity
  const aEl = document.getElementById('c-activity');
  aEl.innerHTML = S.activity.length === 0
    ? '<div class="empty"><div class="empty-icon">📭</div><div class="empty-sub">Belum ada aktivitas</div></div>'
    : S.activity.slice(0,8).map(a=>`<div style="display:flex;align-items:flex-start;gap:9px;padding:9px 16px;border-bottom:1px solid var(--bg3)"><div style="width:6px;height:6px;border-radius:50%;background:var(--blue);margin-top:5px;flex-shrink:0"></div><div><div style="font-size:12px;font-weight:700;color:var(--text)">${a.msg}</div><div style="font-size:10px;color:var(--text3)">${a.ts}</div></div></div>`).join('');

  // Ringkasan
  const lkP = tot ? Math.round(lk/tot*100) : 0;
  document.getElementById('c-ringkasan').innerHTML = [
    ['Penduduk Aktif', `${tot} jiwa`],['Laki-laki', `${lk} (${lkP}%)`],['Perempuan', `${pr} (${100-lkP}%)`],
    ['Total KK', `${activeKKLen} KK`],['Rata-rata/KK', `${activeKKLen?(tot/activeKKLen).toFixed(1):0} jiwa`],
    ['Kelahiran', `${S.kelahiran.length} tercatat`],['Kematian', `${S.kematian.length} tercatat`],
    ['Pindah Masuk', `${S.mobilitas.filter(m=>m.jenis==='masuk').length}`],['Pindah Keluar', `${S.mobilitas.filter(m=>m.jenis==='keluar').length}`],
  ].map(([k,v]) => `<div class="drow"><div class="dkey">${k}</div><div class="dval">${v}</div></div>`).join('');

  // Grafik kelahiran & kematian per tahun — hanya render jika dashboard aktif
  if(document.getElementById('page-dashboard')?.classList.contains('active')) {
    renderDashVitalChart();
  }
};
window.renderDash = renderDash;
