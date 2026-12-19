/* ========================================================
   DIGINDUK — DATA KEMATIAN PAGE
   ======================================================== */

import { S, canDelete, EVENT_PAGE_SIZE, EVENT_STATE } from '../state/store.js';
import { fbPush, fbUpdate } from '../services/firebase.service.js';
import { gv, gvUp, sv, selv, openMd, closeMd, toast, escapeHtml, dr, ups } from '../utils/dom.js';
import { fmtTgl, isPddkAktif, namaLink, noKKLink, withCopy, autoPromoteKepalaKeluarga, applyCeraiMatiSpouse, usiaSaatMatiThn, sortByDateAscending } from '../utils/formatters.js';
import { addAct } from './dashboard.page.js';
import { renderEventPeriod } from './kelahiran.page.js';
import { renderPag } from '../components/pagination.js';

export const clearMatiSelection = () => {
  sv('mati-pddk-id',''); sv('mati-tgllahir',''); sv('mati-nik',''); sv('mati-nama',''); sv('mati-jk',''); sv('mati-nokk',''); sv('mati-usia','');
  sv('mati-tgl','');
  const ro = document.getElementById('mati-usia-ro'); if(ro) ro.value='';
  const pv = document.getElementById('mati-preview'); if(pv) { pv.innerHTML=''; pv.style.display='none'; }
};
window.clearMatiSelection = clearMatiSelection;

export const updMatiSearch = () => {
  const cariEl = document.getElementById('mati-cari');
  const box = document.getElementById('mati-suggest');
  if(!cariEl || !box) return;
  const raw = cariEl.value.trim();
  const selId = gv('mati-pddk-id');
  if(selId) {
    const p0 = S.penduduk.find(x => x.id === selId);
    const expect = p0 ? `${p0.nik||''} — ${p0.namaLengkap||''}`.trim() : '';
    if(p0 && raw === expect) { box.style.display='none'; return; }
    window.clearMatiSelection();
  }
  const q = raw.toLowerCase();
  const digits = raw.replace(/\D/g,'');
  if(digits.length < 4 && q.replace(/\s/g,'').length < 2) { box.style.display='none'; box.innerHTML=''; return; }
  const eligible = S.penduduk.filter(p => p.statusPenduduk !== 'Meninggal' && p.statusPenduduk !== 'Pindah');
  const list = eligible.filter(p => {
    const nik = (p.nik||'').replace(/\D/g,'');
    const nama = (p.namaLengkap||'').toLowerCase();
    const byNik = digits.length >= 4 && nik.includes(digits);
    const byNama = q.replace(/\s/g,'').length >= 2 && nama.includes(q);
    return byNik || byNama;
  }).slice(0, 15);
  if(list.length === 0) {
    box.innerHTML = '<div style="padding:12px;font-size:12px;color:var(--text3);font-weight:600">Tidak ada penduduk aktif yang cocok.</div>';
    box.style.display='block';
    return;
  }
  box.innerHTML = list.map(p => `<button type="button" class="mati-sug-btn" onclick='pickMatiPddk(${JSON.stringify(p.id)})'><strong>${escapeHtml(p.namaLengkap||'')}</strong><div style="font-size:13.5px;font-family:'DM Mono',monospace;font-weight: 500;opacity:.8;margin-top:2px">${escapeHtml(p.nik||'')}</div></button>`).join('');
  box.style.display='block';
};
window.updMatiSearch = updMatiSearch;

export const pickMatiPddk = (id) => {
  const p = S.penduduk.find(x => x.id === id); if(!p) return;
  sv('mati-tgl','');
  sv('mati-pddk-id', id);
  sv('mati-nik', p.nik||'');
  sv('mati-nama', p.namaLengkap||'');
  sv('mati-jk', p.jenisKelamin||'L');
  sv('mati-nokk', p.noKK||'');
  sv('mati-tgllahir', p.tanggalLahir||'');
  document.getElementById('mati-cari').value = `${p.nik||''} — ${p.namaLengkap||''}`.trim();
  document.getElementById('mati-suggest').style.display='none';
  document.getElementById('mati-suggest').innerHTML='';
  const prev = document.getElementById('mati-preview');
  const tl = p.tanggalLahir ? fmtTgl(p.tanggalLahir) : '—';
  const jk = p.jenisKelamin==='L' ? 'Laki-laki' : 'Perempuan';
  prev.innerHTML = `<div style="font-size:11px;font-weight:900;margin-bottom:8px;letter-spacing:.03em;text-transform:uppercase;color:var(--text3)">Data penduduk</div>
    <div class="drow"><div class="dkey">NIK</div><div class="dval" style="font-family:'DM Mono',monospace;font-size:14.85px;font-weight: 500">${escapeHtml(p.nik||'')}</div></div>
    <div class="drow"><div class="dkey">Nama</div><div class="dval">${escapeHtml(p.namaLengkap||'')}</div></div>
    <div class="drow"><div class="dkey">JK</div><div class="dval">${jk}</div></div>
    <div class="drow"><div class="dkey">Tgl. lahir</div><div class="dval">${tl}</div></div>
    <div class="drow"><div class="dkey">No. KK</div><div class="dval" style="font-family:'DM Mono',monospace;font-size:11px;font-weight: 500">${escapeHtml(p.noKK||'—')}</div></div>`;
  prev.style.display='block';
  window.updMatiUsia();
};
window.pickMatiPddk = pickMatiPddk;

export const updMatiUsia = () => {
  const tl = gv('mati-tgllahir');
  const tm = gv('mati-tgl');
  const y = usiaSaatMatiThn(tl, tm);
  sv('mati-usia', y);
  const ro = document.getElementById('mati-usia-ro');
  if(ro) ro.value = y !== '' ? `${y} tahun` : (tl ? 'Isi tanggal meninggal' : '—');
};
window.updMatiUsia = updMatiUsia;

export const renderMati = (resetPage = false) => {
  const raw = gv('mati-q');
  const t = raw.toLowerCase();
  const d = raw.replace(/\D/g,'');
  const periodList = renderEventPeriod('mati', S.kematian, 'tanggalMeninggal');
  let list = !raw ? periodList : periodList.filter(k => {
    const nik = (k.nik||'').replace(/\D/g,'');
    return (d && nik.includes(d)) || ((k.nama||'').toLowerCase().includes(t));
  });
  list = sortByDateAscending(list, 'tanggalMeninggal');
  const state = EVENT_STATE.mati;
  if(resetPage) state.page = 1;
  const pages = Math.ceil(list.length / EVENT_PAGE_SIZE);
  if(state.page > pages) state.page = Math.max(1, pages);
  const currentPage = state.page;
  const pageList = list.slice((currentPage-1)*EVENT_PAGE_SIZE, currentPage*EVENT_PAGE_SIZE);
  document.getElementById('mati-tb').innerHTML = list.length === 0
    ? `<tr><td colspan="9"><div class="empty"><div class="empty-icon">🕊️</div><div class="empty-title">${S.kematian.length===0?'Belum ada data kematian':'Tidak ada data yang cocok dengan pencarian'}</div></div></td></tr>`
    : pageList.map(k => `<tr>
        <td>${withCopy(`<span style="font-family:'DM Mono',monospace;font-size:14.85px;font-weight: 500">${k.nik}</span>`, k.nik)}</td>
        <td>${namaLink('mati', k.id, k.nama)}</td>
        <td><span class="badge ${k.jenisKelamin==='L'?'badge-blue':'badge-purple'}">${k.jenisKelamin==='L'?'L':'P'}</span></td>
        <td style="font-size:12px">${k.tanggalMeninggal?fmtTgl(k.tanggalMeninggal):'-'}</td>
        <td style="font-size:12px">${k.usia!==undefined&&k.usia!==''?`${k.usia} th`:'-'}</td>
        <td>${k.tempatMeninggal||'-'}</td><td>${k.sebabKematian||'-'}</td>
        <td style="font-family:'DM Mono',monospace;font-size:11px;font-weight: 500">${noKKLink(k.noKK)}</td>
        <td><div style="display:flex;gap:3px">
          <button type="button" class="btn btn-sm btn-secondary" onclick='detailMati(${JSON.stringify(k.id)})'>Lihat</button>
          <button type="button" class="btn btn-sm btn-secondary" onclick='editMati(${JSON.stringify(k.id)})'>Edit</button>
          ${canDelete()
            ? `<button type="button" class="btn btn-sm btn-danger" onclick='confirmDel("kematian", ${JSON.stringify(k.id)}, ${JSON.stringify(k.nama)})'>Hapus</button>`
            : `<button type="button" class="btn btn-sm btn-danger" disabled title="Hanya Admin yang dapat menghapus data" style="opacity:.45;cursor:not-allowed">Hapus</button>`}
        </div></td>
      </tr>`).join('');
  renderPag('mati-pag', currentPage, pages, 'pagGoto_mati', list.length);
};
window.renderMati = renderMati;

export const pagGoto_mati = page => { EVENT_STATE.mati.page = page; renderMati(); };
window.pagGoto_mati = pagGoto_mati;

export const saveMati = async () => {
  const editId = gv('mati-edit-id');

  // MODE EDIT — hanya update tempat, sebab (NIK/nama sudah diarsip)
  if(editId) {
    const data = {tempatMeninggal:gvUp('mati-tmpat'), sebabKematian:gvUp('mati-sebab')};
    try {
      await fbUpdate(`kematian/${editId}`, data);
      ups('kematian', {id:editId, ...S.kematian.find(x=>x.id===editId), ...data});
      // Reset title dan hint
      const t = document.querySelector('#md-mati .md-title'); if(t) t.textContent='Catat Kematian';
      const h = document.getElementById('mati-hint'); if(h) h.style.display='';
      sv('mati-edit-id','');
      addAct(`Edit kematian: ${S.kematian.find(x=>x.id===editId)?.nama||''}`);
      closeMd('md-mati'); renderMati(); toast('Data kematian diperbarui');
    } catch(e) { toast('Gagal: '+e.message,'err'); }
    return;
  }

  // MODE TAMBAH BARU
  const pid = gv('mati-pddk-id');
  const p = S.penduduk.find(x => x.id === pid);
  if(!p) { toast('Pilih warga dari Data Penduduk (cari NIK atau nama)','warn'); return; }
  const tanggalMeninggal = gv('mati-tgl');
  if(!tanggalMeninggal) { toast('Tanggal meninggal wajib diisi','warn'); return; }
  if(p.tanggalLahir && new Date(tanggalMeninggal) < new Date(p.tanggalLahir)) { toast('Tanggal meninggal tidak boleh sebelum tanggal lahir','warn'); return; }
  window.updMatiUsia();
  const data = {
    nik:p.nik||'', nama:p.namaLengkap||'', jenisKelamin:p.jenisKelamin||'L', tanggalMeninggal,
    tempatMeninggal:gvUp('mati-tmpat'), sebabKematian:gvUp('mati-sebab'), noKK:p.noKK||'',
    usia:gv('mati-usia'), sumberPendudukId:p.id, snapshotPenduduk:{...p, statusPenduduk:'Meninggal'}
  };
  try {
    const nid = await fbPush('kematian', data); S.kematian.push({id:nid,...data});
    await fbUpdate(`penduduk/${p.id}`, { statusPenduduk: 'Meninggal' });
    p.statusPenduduk = 'Meninggal';
    await applyCeraiMatiSpouse(p);
    await autoPromoteKepalaKeluarga(p);
    addAct(`Kematian: ${data.nama}`); closeMd('md-mati'); renderMati(); renderPddk(); renderKK(); renderDash();
    toast('Kematian tersimpan. Data penduduk diarsipkan (status Meninggal), detail lengkap ada di Kematian.');
  } catch(e) { toast('Gagal: '+e.message,'err'); }
};
window.saveMati = saveMati;

export const editMati = (id) => {
  const k = S.kematian.find(x=>x.id===id); if(!k) return;
  // Buka modal kematian dengan data yang sudah ada (edit mode)
  resetF('mati');
  // Set hidden fields langsung karena penduduk sudah tidak ada di S.penduduk
  sv('mati-pddk-id', k.sumberPendudukId||'__archived__');
  sv('mati-nik', k.nik||''); sv('mati-nama', k.nama||'');
  sv('mati-jk', k.jenisKelamin||'L'); sv('mati-nokk', k.noKK||'');
  sv('mati-tgl', k.tanggalMeninggal||''); sv('mati-usia', k.usia||'');
  sv('mati-tgllahir',''); // tidak diketahui dari arsip
  // Isi field yang bisa diedit
  sv('mati-tmpat', k.tempatMeninggal||''); sv('mati-sebab', k.sebabKematian||'');
  // Tampilkan preview data lama
  const cari = document.getElementById('mati-cari');
  if(cari) cari.value = `${k.nik||''} — ${k.nama||''}`;
  const prev = document.getElementById('mati-preview');
  if(prev) {
    prev.innerHTML = `<div style="font-size:11px;font-weight:900;margin-bottom:8px;letter-spacing:.03em;text-transform:uppercase;color:var(--text3)">Data kematian (arsip)</div>
      ${dr('NIK',`<span style="font-family:'DM Mono',monospace;font-size:14.85px;font-weight: 500">${escapeHtml(k.nik||'')}</span>`)}
      ${dr('Nama',escapeHtml(k.nama||''))}
      ${dr('JK',k.jenisKelamin==='L'?'Laki-laki':'Perempuan')}
      ${dr('No. KK',escapeHtml(k.noKK||'—'))}`;
    prev.style.display='block';
  }
  const ro = document.getElementById('mati-usia-ro');
  if(ro) ro.value = k.usia ? `${k.usia} tahun` : '—';
  // Override save untuk mode edit
  document.querySelector('#md-mati .md-title').textContent = 'Edit Data Kematian';
  // Simpan id kematian untuk di-update
  sv('mati-edit-id', id);
  // Sembunyikan hint cari
  const hint = document.getElementById('mati-hint');
  if(hint) hint.style.display='none';
  openMd('md-mati');
};
window.editMati = editMati;

export const detailMati = (id) => {
  const t = document.getElementById('md-detail-tag'); if(t) t.innerHTML = '';
  const box = document.getElementById('md-detail-box'); if(box) box.style.maxWidth = '460px';
  const k = S.kematian.find(x=>x.id===id); if(!k) return;
  const sp = k.snapshotPenduduk;
  const pddkId = k.sumberPendudukId || (sp?.nik && S.penduduk.find(p => p.nik === sp.nik)?.id);
  const namaHtml = pddkId ? namaLink('pddk', pddkId, k.nama) : withCopy(`<span>${escapeHtml(k.nama||'')}</span>`, k.nama);
  document.getElementById('md-detail-body').innerHTML = `
    <div style="text-align:center;margin-bottom:14px">
      <div style="width:52px;height:52px;border-radius:50%;background:var(--bg3);display:flex;align-items:center;justify-content:center;font-size:28px;margin:0 auto 8px">🕊️</div>
      <div style="font-size:16px;font-weight:900">${namaHtml}</div>
      <div style="font-size:14.85px;font-weight: 500;color:var(--text3);font-family:'DM Mono',monospace">${withCopy(`<span>${escapeHtml(k.nik||'-')}</span>`, k.nik)}</div>
    </div>
    ${dr('Jenis Kelamin',k.jenisKelamin==='L'?'Laki-laki':'Perempuan')}
    ${dr('Tgl. Meninggal',k.tanggalMeninggal?fmtTgl(k.tanggalMeninggal):'-')}
    ${dr('Usia saat Meninggal',k.usia?k.usia+' tahun':'-')}
    ${dr('Tempat Meninggal',escapeHtml(k.tempatMeninggal||'-'))}
    ${dr('Sebab Kematian',escapeHtml(k.sebabKematian||'-'))}
    ${dr('No. KK',noKKLink(k.noKK))}
    ${sp?`<div style="margin-top:10px;padding-top:10px;border-top:2px solid var(--bg3)"><div style="font-size:10px;font-weight:900;color:var(--text3);letter-spacing:.06em;text-transform:uppercase;margin-bottom:6px">Data Lengkap Penduduk</div>${buildPddkDetailBody(sp, { showHeader: false })}</div>`:''}`;
  document.getElementById('md-detail-title').textContent='Detail Kematian';
  openMd('md-detail');
};
window.detailMati = detailMati;
