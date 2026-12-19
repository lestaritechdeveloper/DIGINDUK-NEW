/* ========================================================
   DIGINDUK — PENDUDUK PAGE
   ======================================================== */

import { S, PP, PP_PER, setPP, PDDK_F, PEKERJAAN_LIST, PEKERJAAN_SET } from '../state/store.js';
import { fbPush, fbUpdate } from '../services/firebase.service.js';
import { gv, gvUp, sv, selv, openMd, closeMd, toast, escapeHtml, dr } from '../utils/dom.js';
import { fmtTgl, calcAge, ageStr, isPddkAktif, getKepalaAktif, namaLink, noKKLink, withCopy, normRtRw } from '../utils/formatters.js';
import { showDupModal } from '../utils/validation.js';
import { addAct } from './dashboard.page.js';
import { renderPag } from '../components/pagination.js';

export function matchesPddkFilter(p, f) {
  // Search: NIK atau Nama (uppercase-insensitive)
  if(f.q) {
    const qU = f.q.toUpperCase();
    const nikMatch   = (p.nik||'').includes(qU);
    const namaMatch  = (p.namaLengkap||'').toUpperCase().includes(qU);
    if(!nikMatch && !namaMatch) return false;
  }
  // Dropdown filters — early exit pattern (paling cepat)
  if(f.jk        && p.jenisKelamin  !== f.jk)        return false;
  // Status Penduduk — default 'aktif' menyembunyikan arsip (Meninggal/Pindah)
  // tanpa perlu tab/label terpisah; hanya jadi filter biasa yang tidak
  // dihitung sebagai "filter aktif" saat masih di nilai default.
  if(f.sts === 'aktif' && !isPddkAktif(p)) return false;
  if(f.sts === 'meninggal' && p.statusPenduduk !== 'Meninggal') return false;
  if(f.sts === 'pindah' && p.statusPenduduk !== 'Pindah') return false;
  if(f.disabilitas === 'ada' && !p.disabilitas) return false;
  if(f.disabilitas === 'tidak' && p.disabilitas) return false;
  if(f.kawin     && p.statusKawin   !== f.kawin)     return false;
  if(f.sdhk      && p.hubKK         !== f.sdhk)      return false;
  if(f.agama     && p.agama         !== f.agama)     return false;
  if(f.pendidikan&& p.pendidikan    !== f.pendidikan) return false;
  if(f.goldar    && p.golonganDarah !== f.goldar)    return false;
  if(f.rt        && (p.rt||'')      !== f.rt)        return false;
  if(f.rw        && (p.rw||'')      !== f.rw)        return false;
  // Pekerjaan: partial match (user bisa ketik sebagian)
  if(f.pekerjaan) {
    const pk = (p.pekerjaan||'').toLowerCase();
    if(!pk.includes(f.pekerjaan.toLowerCase())) return false;
  }
  // Usia range — dihitung on-the-fly, hanya jika filter aktif
  if(f.usiaMin !== null || f.usiaMax !== null) {
    const usia = calcAge(p.tanggalLahir, f.usiaTanggal);
    if(usia === null) return false;
    if(f.usiaMin !== null && usia < f.usiaMin) return false;
    if(f.usiaMax !== null && usia > f.usiaMax) return false;
  }
  return true;
}
window.matchesPddkFilter = matchesPddkFilter;

export function countActiveFilters() {
  let n = 0;
  if(PDDK_F.q)          n++;
  if(PDDK_F.jk)         n++;
  if(PDDK_F.sts && PDDK_F.sts !== 'aktif') n++;
  if(PDDK_F.disabilitas && PDDK_F.disabilitas !== 'semua') n++;
  if(PDDK_F.kawin)      n++;
  if(PDDK_F.sdhk)       n++;
  if(PDDK_F.agama)      n++;
  if(PDDK_F.pendidikan) n++;
  if(PDDK_F.goldar)     n++;
  if(PDDK_F.rt)         n++;
  if(PDDK_F.rw)         n++;
  if(PDDK_F.pekerjaan)  n++;
  if(PDDK_F.usiaMin !== null || PDDK_F.usiaMax !== null) n++;
  return n;
}
window.countActiveFilters = countActiveFilters;

export function syncPddkFilterState() {
  PDDK_F.q          = (document.getElementById('pddk-q')?.value?.trim() || '');
  PDDK_F.jk         = gv('pddk-f-jk');
  PDDK_F.sts        = gv('pddk-f-sts') || 'aktif';
  PDDK_F.disabilitas = gv('pddk-f-disabilitas') || 'semua';
  PDDK_F.kawin      = gv('pddk-f-kawin');
  PDDK_F.sdhk       = gv('pddk-f-sdhk');
  PDDK_F.agama      = gv('pddk-f-agama');
  PDDK_F.pendidikan = gv('pddk-f-pendidikan');
  PDDK_F.goldar     = gv('pddk-f-goldar');
  PDDK_F.rt         = normRtRw(gv('pddk-f-rt'), false);
  PDDK_F.rw         = normRtRw(gv('pddk-f-rw'), false);
  const mn = document.getElementById('pddk-f-usia-min')?.value;
  const mx = document.getElementById('pddk-f-usia-max')?.value;
  PDDK_F.usiaMin = (mn !== '' && mn !== undefined) ? parseInt(mn) : null;
  PDDK_F.usiaMax = (mx !== '' && mx !== undefined) ? parseInt(mx) : null;
  PDDK_F.usiaTanggal = document.getElementById('pddk-f-usia-tanggal')?.value || '';
}
window.syncPddkFilterState = syncPddkFilterState;

export function updateFilterUI() {
  const n = countActiveFilters();
  const badge = document.getElementById('pddk-active-count');
  const resetBtn = document.getElementById('pddk-reset-btn');
  if(badge)    { badge.textContent = n; badge.style.display = n > 0 ? 'inline-block' : 'none'; }
  if(resetBtn) { resetBtn.style.display = n > 0 ? 'inline-flex' : 'none'; }

  // Show/hide clear buttons for text inputs
  ['pddk-q','pddk-f-pekerjaan'].forEach(id => {
    const inp = document.getElementById(id);
    const clr = document.getElementById(id === 'pddk-q' ? 'pddk-q-clear' : 'pddk-f-pek-clear');
    if(inp && clr) clr.style.display = inp.value ? 'flex' : 'none';
  });

  // Active filter tags below panel
  renderFilterTags();
  updateUsiaPresetCounts();
}
window.updateFilterUI = updateFilterUI;

export function updateUsiaPresetCounts() {
  const chips = document.querySelectorAll('#pddk-usia-presets .pddk-preset-chip');
  if(!chips.length) return;

  const baseFilter = {...PDDK_F, usiaMin:null, usiaMax:null};
  const baseList = S.penduduk.filter(p => matchesPddkFilter(p, baseFilter));

  chips.forEach(chip => {
    const min = parseInt(chip.dataset.min);
    const max = parseInt(chip.dataset.max);
    const count = baseList.reduce((total, p) => {
      const usia = calcAge(p.tanggalLahir, PDDK_F.usiaTanggal);
      return usia !== null && usia >= min && usia <= max ? total + 1 : total;
    }, 0);
    const countEl = chip.querySelector('.preset-count');
    if(countEl) countEl.textContent = count;

    const currentMax = PDDK_F.usiaMax === null && max === 150 ? 150 : PDDK_F.usiaMax;
    chip.classList.toggle('active-preset', PDDK_F.usiaMin === min && currentMax === max);
  });
}
window.updateUsiaPresetCounts = updateUsiaPresetCounts;

export function renderFilterTags() {
  const panel = document.getElementById('pddk-filter-panel');
  let tagsEl = document.getElementById('pddk-filter-tags');
  if(!tagsEl) {
    tagsEl = document.createElement('div');
    tagsEl.id = 'pddk-filter-tags';
    tagsEl.className = 'pddk-filter-tags';
    panel.after(tagsEl);
  }
  const tags = [];
  if(PDDK_F.q)          tags.push({key:'q',        label:`"${PDDK_F.q}"`});
  if(PDDK_F.jk)         tags.push({key:'jk',       label:`JK: ${PDDK_F.jk==='L'?'Laki-laki':'Perempuan'}`});
  if(PDDK_F.sts && PDDK_F.sts !== 'aktif') {
    const stsLabel = {meninggal:'Meninggal', pindah:'Pindah', semua:'Semua (termasuk arsip)'}[PDDK_F.sts] || PDDK_F.sts;
    tags.push({key:'sts', label:`Status: ${stsLabel}`});
  }
  if(PDDK_F.disabilitas && PDDK_F.disabilitas !== 'semua') {
    tags.push({key:'disabilitas', label:`Disabilitas: ${PDDK_F.disabilitas === 'ada' ? 'Ada' : 'Tidak Ada'}`});
  }
  if(PDDK_F.kawin)      tags.push({key:'kawin',    label:`Kawin: ${PDDK_F.kawin}`});
  if(PDDK_F.sdhk)       tags.push({key:'sdhk',     label:`SDHK: ${PDDK_F.sdhk}`});
  if(PDDK_F.agama)      tags.push({key:'agama',    label:`Agama: ${PDDK_F.agama}`});
  if(PDDK_F.pendidikan) tags.push({key:'pendidikan',label:`Pend: ${PDDK_F.pendidikan}`});
  if(PDDK_F.goldar)     tags.push({key:'goldar',   label:`Gol.Darah: ${PDDK_F.goldar}`});
  if(PDDK_F.rt)         tags.push({key:'rt',       label:`RT: ${PDDK_F.rt}`});
  if(PDDK_F.rw)         tags.push({key:'rw',       label:`RW: ${PDDK_F.rw}`});
  if(PDDK_F.pekerjaan)  tags.push({key:'pekerjaan',label:`Kerja: ${PDDK_F.pekerjaan}`});
  if(PDDK_F.usiaMin !== null || PDDK_F.usiaMax !== null) {
    const mn = PDDK_F.usiaMin !== null ? PDDK_F.usiaMin : '0';
    const mx = PDDK_F.usiaMax !== null ? PDDK_F.usiaMax : '∞';
    const tanggal = PDDK_F.usiaTanggal ? ` per ${PDDK_F.usiaTanggal}` : '';
    tags.push({key:'usia', label:`Usia: ${mn}–${mx} th${tanggal}`});
  }
  tagsEl.innerHTML = tags.map(t => `
    <div class="pddk-filter-tag">
      ${escapeHtml(t.label)}
      <button type="button" onclick="clearPddkFilterKey('${t.key}')" title="Hapus filter ini">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="width:10px;height:10px"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
    </div>`).join('');
}
window.renderFilterTags = renderFilterTags;

export const renderPddk = () => {
  syncPddkFilterState();
  updateFilterUI();

  // Filter — single pass O(n) with early exit predicates
  const filtered = S.penduduk.filter(p => matchesPddkFilter(p, PDDK_F));

  // Update subtitle
  const sub = document.getElementById('pddk-result-sub');
  if(sub) {
    const n = countActiveFilters();
    const totalAktif = S.penduduk.filter(isPddkAktif).length;
    sub.textContent = n > 0
      ? `${filtered.length} dari ${S.penduduk.length} penduduk (${n} filter aktif)`
      : `${totalAktif} penduduk terdaftar`;
  }

  const pages = Math.ceil(filtered.length / PP_PER);
  if(PP > pages && pages > 0) setPP(pages);
  const slice = filtered.slice((PP-1)*PP_PER, PP*PP_PER);

  document.getElementById('pddk-tb').innerHTML = slice.length === 0
    ? `<tr><td colspan="7"><div class="empty">
        <div class="empty-icon">🔍</div>
        <div class="empty-title">${countActiveFilters() > 0 ? 'Tidak ada data yang cocok' : 'Belum ada data penduduk'}</div>
        <div class="empty-sub">${countActiveFilters() > 0 ? 'Coba ubah atau reset filter' : ''}</div>
       </div></td></tr>`
    : slice.map(p => {
        const usia = calcAge(p.tanggalLahir);
        const usiaStr = usia !== null ? `${usia} th` : '-';
        return `<tr>
          <td>${withCopy(`<span style="font-family:'DM Mono',monospace;font-size:14.85px;font-weight: 500">${p.nik}</span>`, p.nik)}</td>
          <td>${namaLink('pddk', p.id, p.namaLengkap)}${!isPddkAktif(p) ? ` <span class="badge badge-gray">${p.statusPenduduk}</span>` : ''}${p.disabilitas ? ` <span class="pddk-disab-icon" title="Disabilitas: ${escapeHtml(disabilitasRingkas(p))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="4" r="1.6" fill="currentColor" stroke="none"/><path d="M12 7v5l4 3"/><path d="M8 10h6"/><path d="M9 15a5 5 0 108.6 3.5"/></svg></span>` : ''}</td>
          <td>${p.jenisKelamin==='L'
            ? `<span title="Laki-laki" aria-label="Laki-laki" style="display:inline-flex;align-items:center;justify-content:center;background:rgba(0,71,171,.12);color:#0047AB;border-radius:99px;width:28px;height:28px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" style="width:17px;height:17px;stroke:#0047AB"><circle cx="10" cy="14" r="5"/><path d="M19 5l-5.5 5.5M19 5h-5M19 5v5"/></svg></span>`
            : `<span title="Perempuan" aria-label="Perempuan" style="display:inline-flex;align-items:center;justify-content:center;background:rgba(224,17,95,.1);color:#c01060;border-radius:99px;width:28px;height:28px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" style="width:17px;height:17px;stroke:#c01060"><circle cx="12" cy="9" r="5"/><line x1="12" y1="14" x2="12" y2="22"/><line x1="9" y1="19" x2="15" y2="19"/></svg></span>`
          }</td>
          <td style="font-size:12px;white-space:nowrap">${usiaStr}<div style="font-size:10px;color:var(--text3)">${p.tanggalLahir?fmtTgl(p.tanggalLahir):''}</div><div style="font-size:10px;color:var(--text3)">${p.tempatLahir||''}</div></td>
          <td><span class="chip ${p.hubKK==='Kepala Keluarga'?'chip-kepala':''}">${p.hubKK||'-'}</span></td>
          <td><span class="badge ${p.statusKawin==='Kawin'?'badge-green':p.statusKawin==='Belum Kawin'?'badge-blue':'badge-orange'}">${p.statusKawin||'-'}</span></td>
          <td><div style="display:flex;gap:3px">
            <button type="button" class="btn btn-sm btn-secondary" onclick='detailPddk(${JSON.stringify(p.id)})'>Lihat</button>
            ${isPddkAktif(p)
              ? `<button type="button" class="btn btn-sm btn-secondary" onclick='editPddk(${JSON.stringify(p.id)})'>Edit</button>`
              : `<button type="button" class="btn btn-sm btn-secondary" disabled title="Data arsip (${p.statusPenduduk}) tidak bisa diedit langsung dari sini" style="opacity:.45;cursor:not-allowed">Edit</button>`}
            ${canDelete()
              ? `<button type="button" class="btn btn-sm btn-danger" onclick='confirmDel("penduduk", ${JSON.stringify(p.id)}, ${JSON.stringify(p.namaLengkap)})'>Hapus</button>`
              : `<button type="button" class="btn btn-sm btn-danger" disabled title="Hanya Admin yang dapat menghapus data" style="opacity:.45;cursor:not-allowed">Hapus</button>`}
          </div></td>
        </tr>`;
      }).join('');

  renderPag('pddk-pag', PP, pages, 'pagGoto_pddk', filtered.length);
};
window.renderPddk = renderPddk;

export const debouncePddkFilter = () => {
  clearTimeout(_pddkDebTimer);
  _pddkDebTimer = setTimeout(() => { setPP(1); renderPddk(); }, 200);
};
window.debouncePddkFilter = debouncePddkFilter;

export const runPddkFilter = () => { setPP(1); renderPddk(); };
window.runPddkFilter = runPddkFilter;

export const resetPddkFilters = () => {
  ['pddk-q','pddk-f-pekerjaan','pddk-f-rt','pddk-f-rw'].forEach(id => { const el=document.getElementById(id); if(el) el.value=''; });
  PDDK_F.pekerjaan = '';
  ['pddk-f-jk','pddk-f-sts','pddk-f-disabilitas','pddk-f-kawin','pddk-f-sdhk','pddk-f-agama','pddk-f-pendidikan','pddk-f-goldar'].forEach(id => {
    const el=document.getElementById(id); if(el) el.selectedIndex=0;
  });
  ['pddk-f-usia-min','pddk-f-usia-max','pddk-f-usia-tanggal'].forEach(id => { const el=document.getElementById(id); if(el) el.value=''; });
  // Reset preset chip aktif
  document.querySelectorAll('.pddk-preset-chip').forEach(c => c.classList.remove('active-preset'));
  setPP(1);
  renderPddk();
};
window.resetPddkFilters = resetPddkFilters;

export const clearPddkField = (id) => {
  const el = document.getElementById(id); if(el) el.value='';
  if(id === 'pddk-f-pekerjaan') PDDK_F.pekerjaan = '';
  setPP(1); renderPddk();
};
window.clearPddkField = clearPddkField;

export const clearPddkFilterKey = (key) => {
  const map = {
    q: 'pddk-q', pekerjaan: 'pddk-f-pekerjaan',
    jk: 'pddk-f-jk', sts: 'pddk-f-sts', disabilitas: 'pddk-f-disabilitas', kawin: 'pddk-f-kawin',
    agama: 'pddk-f-agama', pendidikan: 'pddk-f-pendidikan', goldar: 'pddk-f-goldar',
    rt: 'pddk-f-rt', rw: 'pddk-f-rw',
  };
  if(key === 'usia') {
    sv('pddk-f-usia-min',''); sv('pddk-f-usia-max',''); sv('pddk-f-usia-tanggal','');
    document.querySelectorAll('.pddk-preset-chip').forEach(c=>c.classList.remove('active-preset'));
  } else if(key === 'pekerjaan') {
    const el = document.getElementById('pddk-f-pekerjaan');
    if(el) el.value = '';
    PDDK_F.pekerjaan = '';
  } else if(map[key]) {
    const el = document.getElementById(map[key]);
    if(el) { el.tagName === 'SELECT' ? (el.selectedIndex=0) : (el.value=''); }
  }
  setPP(1); renderPddk();
};
window.clearPddkFilterKey = clearPddkFilterKey;

export const setUsiaPreset = (min, max) => {
  const mnEl = document.getElementById('pddk-f-usia-min');
  const mxEl = document.getElementById('pddk-f-usia-max');
  if(!mnEl || !mxEl) return;
  // Toggle: jika preset sama, clear
  const sameMin = parseInt(mnEl.value) === min;
  const sameMax = parseInt(mxEl.value) === max;
  if(sameMin && sameMax) {
    mnEl.value = ''; mxEl.value = '';
    document.querySelectorAll('.pddk-preset-chip').forEach(c=>c.classList.remove('active-preset'));
  } else {
    mnEl.value = min; mxEl.value = max === 150 ? '' : max;
    document.querySelectorAll('.pddk-preset-chip').forEach(c => {
      c.classList.toggle('active-preset', parseInt(c.dataset.min) === min && parseInt(c.dataset.max) === max);
    });
  }
  setPP(1); renderPddk();
};
window.setUsiaPreset = setUsiaPreset;

export const toggleFilterPanel = () => {
  const body = document.getElementById('pddk-filter-body');
  const chevron = document.getElementById('pddk-filter-chevron');
  if(!body) return;
  const isHidden = body.style.display === 'none';
  body.style.display = isHidden ? 'block' : 'none';
  if(chevron) chevron.style.transform = isHidden ? 'rotate(0deg)' : 'rotate(-90deg)';
};
window.toggleFilterPanel = toggleFilterPanel;

export const onPddkPekerjaanInput = () => {
  if(PDDK_F.pekerjaan) {
    PDDK_F.pekerjaan = '';
    setPP(1);
    renderPddk();
  }
};
window.onPddkPekerjaanInput = onPddkPekerjaanInput;

export const showPddkPekFilter = () => {
  const inp = document.getElementById('pddk-f-pekerjaan');
  const box = document.getElementById('pddk-f-pek-dd');
  if(!inp || !box) return;
  const q = inp.value.trim().toLowerCase();
  // Ambil daftar pekerjaan unik dari data aktual + PEKERJAAN_LIST
  const existing = [...new Set(S.penduduk.map(p=>p.pekerjaan).filter(Boolean))];
  const combined = [...new Set([...PEKERJAAN_LIST, ...existing])];
  let list = !q ? combined.slice(0,20) : combined.filter(x=>x.toLowerCase().includes(q)).slice(0,30);
  if(list.length === 0) { box.innerHTML=''; box.style.display='none'; return; }
  box.innerHTML = list.map(t=>`<button type="button" class="mati-sug-btn" onclick='pickPddkPekFilter(${JSON.stringify(t)})'>${escapeHtml(t)}</button>`).join('');
  box.style.display = 'block';
};
window.showPddkPekFilter = showPddkPekFilter;

export const pickPddkPekFilter = (t) => {
  sv('pddk-f-pekerjaan', t);
  const box = document.getElementById('pddk-f-pek-dd');
  if(box) box.style.display = 'none';
  setPP(1); renderPddk();
};
window.pickPddkPekFilter = pickPddkPekFilter;

export const savePddk = async () => {
  const id = gv('pddk-id');
  const data = {nik:gv('pddk-nik'),namaLengkap:gvUp('pddk-nama'),noKK:gv('pddk-nokk'),rt:gv('pddk-rt'),rw:gv('pddk-rw'),alamat:gvUp('pddk-alamat'),hubKK:gv('pddk-hubkk'),jenisKelamin:gv('pddk-jk2'),tempatLahir:gvUp('pddk-tmplahir'),tanggalLahir:gv('pddk-tgllahir'),agama:gv('pddk-agama'),statusKawin:gv('pddk-kawin'),pendidikan:gv('pddk-pendidikan'),pekerjaan:gv('pddk-pekerjaan'),golonganDarah:gv('pddk-goldar'),statusPenduduk:gv('pddk-sts'),asalDaerah:gvUp('pddk-asal'),namaAyah:gvUp('pddk-ayah'),namaIbu:gvUp('pddk-ibu'), ...collectDisabilitasForm()};
  if(!data.nik || !data.namaLengkap || !data.noKK) { toast('NIK, Nama, dan No. KK wajib diisi','warn'); return; }
  let kkRef = S.kk.find(k => k.noKK === data.noKK);
  let kkBaruDibuat = false;
  if(!kkRef) {
    if(data.hubKK !== 'Kepala Keluarga') {
      toast('No. KK belum terdaftar. Isi warga ini sebagai Kepala Keluarga untuk membuat KK baru otomatis, atau buat KK-nya dulu di halaman Kartu Keluarga.', 'warn');
      return;
    }
    if(!data.rt || !data.rw || !data.alamat) { toast('RT, RW, dan Alamat wajib diisi untuk membuat KK baru','warn'); return; }
    if(data.rt.length !== 3 || data.rw.length !== 3) { toast('RT dan RW wajib 3 digit (contoh: 001)','warn'); return; }
    const kkBaru = { noKK: data.noKK, kepalaKeluarga: data.namaLengkap, dusun:'', rt: data.rt, rw: data.rw, alamat: data.alamat, status:'Aktif', tanggalTerbit:'' };
    const kid = await fbPush('kk', kkBaru);
    kkRef = {id:kid, ...kkBaru};
    S.kk.push(kkRef);
    kkBaruDibuat = true;
  }
  data.rt = kkRef.rt || '';
  data.rw = kkRef.rw || '';
  data.alamat = kkRef.alamat || '';
  if(data.pekerjaan && !PEKERJAAN_SET.has(data.pekerjaan)) { toast('Pekerjaan harus dipilih dari daftar (ketik untuk mencari lalu klik salah satu)','warn'); return; }
  // ── VALIDASI DUPLIKAT NIK ─────────────────────────
  if(!id) {
    const dupNIK = S.penduduk.find(p => p.nik === data.nik);
    if(dupNIK) {
      showDupModal('nik', data.nik, dupNIK);
      return;
    }
  } else {
    const dupNIK = S.penduduk.find(p => p.nik === data.nik && p.id !== id);
    if(dupNIK) {
      showDupModal('nik', data.nik, dupNIK);
      return;
    }
  }
  try {
    if(id) {
      await fbUpdate(`penduduk/${id}`, data); ups('penduduk',{id,...data}); addAct(`Update penduduk ${data.namaLengkap}`);
    } else {
      const nid = await fbPush('penduduk', data); S.penduduk.push({id:nid,...data});
      addAct(kkBaruDibuat ? `Tambah penduduk ${data.namaLengkap} + auto-buat KK baru ${data.noKK}` : `Tambah penduduk ${data.namaLengkap}`);
    }
    closeMd('md-pddk'); renderPddk(); renderKK(); renderDash();
    toast(id ? 'Data diperbarui' : (kkBaruDibuat ? 'Penduduk & KK baru berhasil dibuat' : 'Penduduk ditambahkan'));
  } catch(e) { toast('Gagal: '+e.message,'err'); }
};
window.savePddk = savePddk;

export const editPddk = (id) => {
  const p = S.penduduk.find(x=>x.id===id); if(!p) return;
  sv('pddk-id',id); sv('pddk-nik',p.nik); sv('pddk-nama',p.namaLengkap); sv('pddk-nokk',p.noKK||'');
  sv('pddk-rt',p.rt||''); sv('pddk-rw',p.rw||'');
  sv('pddk-alamat',p.alamat||'');
  refreshHubKkOptions();
  selv('pddk-hubkk',p.hubKK);
  selv('pddk-jk2',p.jenisKelamin); sv('pddk-tmplahir',p.tempatLahir||'');
  sv('pddk-tgllahir',p.tanggalLahir||''); selv('pddk-agama',p.agama); selv('pddk-kawin',p.statusKawin);
  selv('pddk-pendidikan',p.pendidikan); sv('pddk-pekerjaan',p.pekerjaan||''); selv('pddk-goldar',p.golonganDarah);
  selv('pddk-sts',p.statusPenduduk); sv('pddk-asal',p.asalDaerah||'');
  sv('pddk-ayah',p.namaAyah||''); sv('pddk-ibu',p.namaIbu||'');
  fillDisabilitasForm(p);
  document.getElementById('pddk-mob-box').style.display='none';
  document.getElementById('md-pddk-t').textContent='Edit Data Penduduk';
  window.syncPddkByKK();
  openMd('md-pddk');
};
window.editPddk = editPddk;

export const toggleDisabilitasBox = () => {
  const on = document.getElementById('pddk-disabilitas')?.checked;
  const box = document.getElementById('pddk-disabilitas-box');
  if(box) box.style.display = on ? '' : 'none';
  if(!on) {
    document.querySelectorAll('.pddk-ragam-cb').forEach(cb => cb.checked = false);
    document.querySelectorAll('.pddk-sensorik-cb').forEach(cb => cb.checked = false);
    const sBox = document.getElementById('pddk-sensorik-box'); if(sBox) sBox.style.display = 'none';
    const lBox = document.getElementById('pddk-disabilitas-lainnya'); if(lBox) { lBox.style.display = 'none'; lBox.value = ''; }
  }
};
window.toggleDisabilitasBox = toggleDisabilitasBox;

export const toggleSensorikBox = () => {
  const on = document.querySelector('.pddk-ragam-cb[value="sensorik"]')?.checked;
  const box = document.getElementById('pddk-sensorik-box');
  if(box) box.style.display = on ? '' : 'none';
  if(!on) document.querySelectorAll('.pddk-sensorik-cb').forEach(cb => cb.checked = false);
};
window.toggleSensorikBox = toggleSensorikBox;

export const toggleDisabilitasLainnyaBox = () => {
  const on = document.querySelector('.pddk-ragam-cb[value="lainnya"]')?.checked;
  const box = document.getElementById('pddk-disabilitas-lainnya');
  if(box) { box.style.display = on ? '' : 'none'; if(!on) box.value = ''; }
};
window.toggleDisabilitasLainnyaBox = toggleDisabilitasLainnyaBox;

export function fillDisabilitasForm(p) {
  const master = document.getElementById('pddk-disabilitas');
  if(master) master.checked = !!p.disabilitas;
  document.querySelectorAll('.pddk-ragam-cb').forEach(cb => { cb.checked = (p.ragamDisabilitas||[]).includes(cb.value); });
  document.querySelectorAll('.pddk-sensorik-cb').forEach(cb => { cb.checked = (p.sensorikDetail||[]).includes(cb.value); });
  const lainnyaInp = document.getElementById('pddk-disabilitas-lainnya');
  if(lainnyaInp) lainnyaInp.value = p.disabilitasLainnya || '';
  // Sinkronkan tampilan box sesuai data yang baru diisi
  const box = document.getElementById('pddk-disabilitas-box');
  if(box) box.style.display = p.disabilitas ? '' : 'none';
  const sBox = document.getElementById('pddk-sensorik-box');
  if(sBox) sBox.style.display = (p.ragamDisabilitas||[]).includes('sensorik') ? '' : 'none';
  if(lainnyaInp) lainnyaInp.style.display = (p.ragamDisabilitas||[]).includes('lainnya') ? '' : 'none';
}
window.fillDisabilitasForm = fillDisabilitasForm;

export function collectDisabilitasForm() {
  const disabilitas = !!document.getElementById('pddk-disabilitas')?.checked;
  if(!disabilitas) return { disabilitas: false, ragamDisabilitas: [], sensorikDetail: [], disabilitasLainnya: '' };
  const ragamDisabilitas = [...document.querySelectorAll('.pddk-ragam-cb:checked')].map(cb => cb.value);
  const sensorikDetail = ragamDisabilitas.includes('sensorik') ? [...document.querySelectorAll('.pddk-sensorik-cb:checked')].map(cb => cb.value) : [];
  const disabilitasLainnya = ragamDisabilitas.includes('lainnya') ? (document.getElementById('pddk-disabilitas-lainnya')?.value.trim() || '') : '';
  return { disabilitas, ragamDisabilitas, sensorikDetail, disabilitasLainnya };
}
window.collectDisabilitasForm = collectDisabilitasForm;

export function disabilitasRingkas(p) {
  if(!p || !p.disabilitas) return '';
  const parts = (p.ragamDisabilitas||[]).map(r => {
    if(r === 'sensorik' && (p.sensorikDetail||[]).length) {
      return `Sensorik (${p.sensorikDetail.map(s => SENSORIK_DETAIL_LABEL[s]||s).join(', ')})`;
    }
    if(r === 'lainnya' && p.disabilitasLainnya) return `Lainnya (${p.disabilitasLainnya})`;
    return RAGAM_DISABILITAS_LABEL[r] || r;
  });
  return parts.join(', ') || 'Ada';
}
window.disabilitasRingkas = disabilitasRingkas;

export const syncPddkByKK = () => {
  const noKK = gv('pddk-nokk');
  const kk = S.kk.find(k => k.noKK === noKK);
  const rtEl = document.getElementById('pddk-rt');
  const rwEl = document.getElementById('pddk-rw');
  const alEl = document.getElementById('pddk-alamat');
  if(!kk) {
    // No. KK belum terdaftar — buka RT/RW/Alamat supaya bisa diisi manual (untuk KK baru)
    if(rtEl) { rtEl.disabled = false; rtEl.style.background = ''; rtEl.value = ''; }
    if(rwEl) { rwEl.disabled = false; rwEl.style.background = ''; rwEl.value = ''; }
    if(alEl) { alEl.readOnly = false; alEl.style.background = ''; alEl.placeholder = 'Alamat lengkap (untuk KK baru)'; }
    refreshHubKkOptions();
    return;
  }
  if(rtEl) { rtEl.disabled = true; rtEl.style.background = 'var(--bg3)'; }
  if(rwEl) { rwEl.disabled = true; rwEl.style.background = 'var(--bg3)'; }
  if(alEl) { alEl.readOnly = true; alEl.style.background = 'var(--bg3)'; alEl.placeholder = 'Terisi otomatis dari Kartu Keluarga'; }
  sv('pddk-rt', kk.rt || '');
  sv('pddk-rw', kk.rw || '');
  sv('pddk-alamat', kk.alamat || '');
  refreshHubKkOptions();
};
window.syncPddkByKK = syncPddkByKK;

export const refreshHubKkOptions = () => {
  const sel = document.getElementById('pddk-hubkk');
  if(!sel) return;
  const current = sel.value;
  const noKK = gv('pddk-nokk');
  const editingId = gv('pddk-id');
  const anggotaKK = noKK ? S.penduduk.filter(p => p.noKK === noKK) : [];
  const hasKepala = anggotaKK.some(p => p.hubKK === 'Kepala Keluarga' && p.id !== editingId && isPddkAktif(p));
  const hasIstri  = anggotaKK.some(p => p.hubKK === 'Istri' && p.id !== editingId && isPddkAktif(p));
  const base = [
    {v:'Kepala Keluarga', lbl:'Kepala Keluarga', hide:hasKepala},
    {v:'Istri', lbl:'Istri', hide:hasIstri},
    {v:'Anak', lbl:'Anak'},
    {v:'Orang Tua', lbl:'Orang Tua'},
    {v:'Mertua', lbl:'Mertua'},
    {v:'Cucu', lbl:'Cucu'},
    {v:'Lainnya', lbl:'Lainnya'},
  ];
  sel.innerHTML = base.filter(o => !o.hide).map(o => `<option value="${o.v}">${o.lbl}</option>`).join('');
  if(current && Array.from(sel.options).some(o => o.value === current)) {
    sel.value = current;
  }
  // Setelah opsi diperbarui, jalankan logika JK otomatis
  autoJkByHub();
};
window.refreshHubKkOptions = refreshHubKkOptions;

export const autoJkByHub = () => {
  const hub = gv('pddk-hubkk');
  const jkSel = document.getElementById('pddk-jk2');
  if(!jkSel) return;
  // Istri → sudah pasti Perempuan
  if(hub === 'Istri') {
    jkSel.value = 'P';
    jkSel.disabled = true;
    jkSel.title = 'Otomatis terisi Perempuan karena Hubungan KK: Istri';
  }
  // Kepala Keluarga → umumnya Laki-laki (tapi tetap bisa diubah)
  else if(hub === 'Kepala Keluarga') {
    if(jkSel.value === 'P' && jkSel.disabled) jkSel.value = 'L';
    jkSel.disabled = false;
    jkSel.title = '';
  }
  else {
    jkSel.disabled = false;
    jkSel.title = '';
  }
};
window.autoJkByHub = autoJkByHub;

export const autoSetPendidikanByUsia = () => {
  const tgl = gv('pddk-tgllahir');
  const pddkSel = document.getElementById('pddk-pendidikan');
  if(!tgl || !pddkSel) return;
  const usia = Math.floor((Date.now() - new Date(tgl)) / 31557600000);
  // Hanya isi otomatis jika usia 0–6 tahun DAN field belum diisi / masih default
  if(usia >= 0 && usia <= 6) {
    pddkSel.value = 'Tidak/Belum Sekolah';
    pddkSel.title = 'Otomatis terisi karena usia 0–6 tahun';
  } else {
    pddkSel.title = '';
  }
};
window.autoSetPendidikanByUsia = autoSetPendidikanByUsia;

export const detailPddk = (id) => {
  const box = document.getElementById('md-detail-box'); if(box) box.style.maxWidth = '460px';
  const p = S.penduduk.find(x=>x.id===id); if(!p) return;
  document.getElementById('md-detail-body').innerHTML = buildPddkDetailBody(p);
  document.getElementById('md-detail-title').textContent='Detail Penduduk';
  const t = document.getElementById('md-detail-tag');
  if(t) t.innerHTML = p.disabilitas
    ? `<span class="pddk-disab-tag" title="${escapeHtml(disabilitasRingkas(p))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="4" r="1.6" fill="currentColor" stroke="none"/><path d="M12 7v5l4 3"/><path d="M8 10h6"/><path d="M9 15a5 5 0 108.6 3.5"/></svg>Disabilitas</span>`
    : '';
  openMd('md-detail');
};
window.detailPddk = detailPddk;

export function buildPddkDetailBody(p, opts = {}) {
  if(!p) return '';
  const showHeader = opts.showHeader !== false;
  const a = p.tanggalLahir ? Math.floor((new Date()-new Date(p.tanggalLahir))/31557600000) : '-';
  const sts = p.statusPenduduk || 'Aktif';
  const stsCls = sts === 'Aktif' ? 'badge-green' : 'badge-red';
  const gender = p.jenisKelamin === 'L'
    ? {cls:'pd-m',label:'Laki-laki',ty:3.2,body:'<circle cx="10" cy="14" r="5"/><path d="M19 5l-5.5 5.5M19 5h-5M19 5v5"/>'}
    : {cls:'pd-f',label:'Perempuan',ty:.8,body:'<circle cx="12" cy="9" r="5"/><line x1="12" y1="14" x2="12" y2="22"/><line x1="9" y1="19" x2="15" y2="19"/>'};
  const header = showHeader ? `
    <div class="pd-hero ${gender.cls}">
      <svg class="pd-hero-ic" viewBox="0 0 64 64" role="img" aria-label="${gender.label}">
        <defs>
          <linearGradient id="pd-hero-g" gradientUnits="userSpaceOnUse" x1="3" y1="3" x2="21" y2="21">
            <stop offset="0" style="stop-color:var(--g1);stop-opacity:1"/>
            <stop offset=".6" style="stop-color:var(--g2);stop-opacity:.62"/>
            <stop offset="1" style="stop-color:var(--g2);stop-opacity:.2"/>
          </linearGradient>
          <radialGradient id="pd-hero-h" cx=".5" cy=".5" r=".5">
            <stop offset="0" style="stop-color:var(--g1);stop-opacity:.16"/>
            <stop offset="1" style="stop-color:var(--g1);stop-opacity:0"/>
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="31" fill="url(#pd-hero-h)"/>
        <g transform="translate(3.2 ${gender.ty}) scale(2.4)" fill="none" stroke="url(#pd-hero-g)" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${gender.body}</g>
      </svg>
      <div class="pd-hero-info">
        <div class="pd-hero-name">${withCopy(`<span>${escapeHtml(p.namaLengkap||'')}</span>`, p.namaLengkap)}</div>
        <div class="pd-hero-nik">${withCopy(`<span>${escapeHtml(p.nik||'')}</span>`, p.nik)}</div>
      </div>
    </div>` : '';
  return `${header}
    ${dr('Jenis Kelamin',p.jenisKelamin==='L'?'Laki-laki':'Perempuan')}
    ${dr('Tgl. Lahir',(p.tanggalLahir?fmtTgl(p.tanggalLahir):'-')+` (${a} tahun)`)}
    ${dr('Tempat Lahir',escapeHtml(p.tempatLahir||'-'))}${dr('Agama',escapeHtml(p.agama||'-'))}
    ${dr('Status Kawin',escapeHtml(p.statusKawin||'-'))}${dr('Pendidikan',escapeHtml(p.pendidikan||'-'))}
    ${dr('Pekerjaan',escapeHtml(p.pekerjaan||'-'))}${dr('Gol. Darah',escapeHtml(p.golonganDarah||'-'))}
    ${dr('No. KK',noKKLink(p.noKK))}${dr('Hub. KK',escapeHtml(p.hubKK||'-'))}
    ${p.rt||p.rw?dr('RT / RW',`${escapeHtml(p.rt||'-')} / ${escapeHtml(p.rw||'-')}`):''}
    ${p.alamat?dr('Alamat',escapeHtml(p.alamat)) : ''}
    ${p.asalDaerah?dr('Asal Daerah',escapeHtml(p.asalDaerah)):''}
    ${dr('Status',`<span class="badge ${stsCls}">${escapeHtml(sts)}</span>`)}
    ${p.disabilitas ? `<div style="margin-top:10px;padding-top:10px;border-top:2px solid var(--bg3)"><div style="font-size:10px;font-weight:900;color:var(--text3);letter-spacing:.06em;text-transform:uppercase;margin-bottom:6px">Informasi Disabilitas</div>${dr('Ragam',escapeHtml(disabilitasRingkas(p)))}</div>` : ''}
    ${(p.namaAyah||p.namaIbu)?`<div style="margin-top:10px;padding-top:10px;border-top:2px solid var(--bg3)"><div style="font-size:10px;font-weight:900;color:var(--text3);letter-spacing:.06em;text-transform:uppercase;margin-bottom:6px">Silsilah Pendek</div>${p.namaAyah?dr('Nama Ayah',escapeHtml(p.namaAyah)):''}${p.namaIbu?dr('Nama Ibu',escapeHtml(p.namaIbu)):''}</div>`:''}`;
}
window.buildPddkDetailBody = buildPddkDetailBody;

export const updPddkKerjaSearch = () => {
  const inp = document.getElementById('pddk-pekerjaan');
  const box = document.getElementById('pddk-kerja-dd');
  if(!inp || !box) return;
  const q = inp.value.trim().toLowerCase();
  let list = !q ? PEKERJAAN_LIST.slice(0, 28) : PEKERJAAN_LIST.filter(x => x.toLowerCase().includes(q));
  list = list.slice(0, 45);
  if(list.length === 0) { box.innerHTML = ''; box.style.display = 'none'; return; }
  box.innerHTML = list.map(t => `<button type="button" class="mati-sug-btn" onclick='pickPddkKerja(${JSON.stringify(t)})'>${escapeHtml(t)}</button>`).join('');
  box.style.display = 'block';
};
window.updPddkKerjaSearch = updPddkKerjaSearch;

export const pickPddkKerja = (t) => {
  sv('pddk-pekerjaan', t);
  const box = document.getElementById('pddk-kerja-dd');
  if(box) box.style.display = 'none';
};
window.pickPddkKerja = pickPddkKerja;
