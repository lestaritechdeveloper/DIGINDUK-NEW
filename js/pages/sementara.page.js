/* ========================================================
   DIGINDUK — PENDUDUK SEMENTARA PAGE
   ======================================================== */

import { S, canDelete, getSemGroup, setSemGroup, SEM_PAGE_SIZE, SEM_PAGE } from '../state/store.js';
import { fbPush, fbUpdate } from '../services/firebase.service.js';
import { gv, gvUp, sv, selv, openMd, closeMd, toast, escapeHtml, dr, ups } from '../utils/dom.js';
import { fmtTgl, namaLink, noKKLink, withCopy, normRtRw } from '../utils/formatters.js';
import { resetF } from './kk.page.js';
import { addAct } from './dashboard.page.js';
import { renderPag } from '../components/pagination.js';

const semGroupOf = s => s.kelompokDomisili === 'kontrak_keluarga' ? 'kontrak_keluarga' : 'kost_sendiri';

export function buildSemFamilies(records) {
  const map = new Map();
  records.forEach(record => {
    const key = record.noKK || `__single_${record.id}`;
    if(!map.has(key)) map.set(key, []);
    map.get(key).push(record);
  });
  return [...map.entries()].map(([noKK, members]) => {
    const ordered = [...members].sort((a,b) => (b.hubKK==='Kepala Keluarga')-(a.hubKK==='Kepala Keluarga'));
    const leader = ordered.find(member => member.hubKK==='Kepala Keluarga') || ordered[0];
    return {noKK:members.every(member=>member.noKK) ? noKK : '', members, leader};
  });
}
window.buildSemFamilies = buildSemFamilies;

export const renderSem = (resetPage = false) => {
  if(!S.sementara) S.sementara = [];
  const semGroup = getSemGroup();
  const kostRecords = S.sementara.filter(s => semGroupOf(s) === 'kost_sendiri');
  const kontrakRecords = S.sementara.filter(s => semGroupOf(s) === 'kontrak_keluarga');
  const counts = {
    kost_sendiri: kostRecords.length,
    kontrak_keluarga: buildSemFamilies(kontrakRecords).length,
  };
  const kostCount = document.getElementById('sem-count-kost');
  const kontrakCount = document.getElementById('sem-count-kontrak');
  if(kostCount) kostCount.textContent = counts.kost_sendiri;
  if(kontrakCount) kontrakCount.textContent = counts.kontrak_keluarga;
  document.getElementById('sem-card-kost')?.classList.toggle('active', semGroup === 'kost_sendiri');
  document.getElementById('sem-card-kontrak')?.classList.toggle('active', semGroup === 'kontrak_keluarga');
  document.getElementById('sem-card-kost')?.setAttribute('aria-pressed', String(semGroup === 'kost_sendiri'));
  document.getElementById('sem-card-kontrak')?.setAttribute('aria-pressed', String(semGroup === 'kontrak_keluarga'));

  const tableCard = document.getElementById('sem-table-card');
  if(!semGroup) {
    if(tableCard) tableCard.style.display = 'none';
    return;
  }
  if(tableCard) tableCard.style.display = 'block';
  const title = document.getElementById('sem-table-title');
  if(title) title.textContent = semGroup === 'kontrak_keluarga' ? 'Penduduk Sementara: Kontrak / Keluarga' : 'Penduduk Sementara: Kost / Sendiri';

  const raw = gv('sem-q');
  const t = raw.toLowerCase();
  const d = raw.replace(/\D/g,'');
  const source = S.sementara.filter(s => semGroupOf(s) === semGroup);
  let list;

  if(semGroup === 'kontrak_keluarga') {
    list = buildSemFamilies(source);
    if(raw) {
      list = list.filter(family => family.members.some(s => {
        const nik = (s.nik||'').replace(/\D/g,'');
        const noKK = (s.noKK||'').replace(/\D/g,'');
        return (d && (nik.includes(d)||noKK.includes(d))) || (t && ((s.nama||'').toLowerCase().includes(t)||(s.hubKK||'').toLowerCase().includes(t)));
      }));
    }
  } else {
    list = raw ? source.filter(s => {
      const nik = (s.nik||'').replace(/\D/g,'');
      return (d && nik.includes(d)) || (t && (s.nama||'').toLowerCase().includes(t));
    }) : source;
  }

  const statePage = semGroup;
  if(resetPage) SEM_PAGE[statePage] = 1;
  const pages = Math.ceil(list.length / SEM_PAGE_SIZE);
  if(SEM_PAGE[statePage] > pages) SEM_PAGE[statePage] = Math.max(1, pages);
  const currentPage = SEM_PAGE[statePage] || 1;
  const pageList = list.slice((currentPage-1)*SEM_PAGE_SIZE, currentPage*SEM_PAGE_SIZE);
  const today = new Date();
  const head = document.getElementById('sem-thead');
  if(semGroup === 'kontrak_keluarga') {
    if(head) head.innerHTML = '<tr><th>Alamat Domisili</th><th>Nama Kepala Keluarga</th><th>No. KK</th><th>Anggota</th><th>Asal Daerah</th><th>Tujuan</th><th>Status</th><th>Aksi</th></tr>';
  } else if(head) {
    head.innerHTML = '<tr><th>Alamat Domisili</th><th>NIK</th><th>Nama</th><th>Asal Daerah</th><th>Tujuan</th><th>Tgl. Masuk</th><th>Tgl. Keluar</th><th>Status</th><th>Aksi</th></tr>';
  }
  if(semGroup === 'kontrak_keluarga') {
    document.getElementById('sem-tb').innerHTML = list.length === 0
      ? `<tr><td colspan="8"><div class="empty"><div class="empty-icon">🏷️</div><div class="empty-title">${counts[semGroup]===0?'Belum ada data pada kelompok ini':'Tidak ada data yang cocok dengan pencarian'}</div></div></td></tr>`
      : pageList.map(family => {
          const s = family.leader;
          const exp = s.tanggalKeluar && new Date(s.tanggalKeluar) < today;
          const address = escapeHtml(s.alamatDesa || '-');
          const noKK = family.noKK;
          return `<tr>
            <td><div>${address}</div><div style="font-size:10px;color:var(--text3);margin-top:3px">RT ${escapeHtml(s.rt||'-')} / RW ${escapeHtml(s.rw||'-')}</div></td>
            <td>${namaLink('sem', s.id, s.nama)}</td>
            <td><button type="button" class="nama-link" style="font-family:'DM Mono',monospace;font-size:12px" onclick='detailSemFamily(${JSON.stringify(noKK)})'>${escapeHtml(noKK||'-')}</button></td>
            <td><span class="badge badge-blue">${family.members.length} Jiwa</span></td>
            <td>${escapeHtml(s.asalDaerah||'-')}</td>
            <td>${escapeHtml(s.tujuan||'-')}</td>
            <td><span class="badge ${exp?'badge-red':'badge-green'}">${exp?'Berakhir':'Aktif'}</span></td>
            <td><div style="display:flex;gap:4px">
              <button type="button" class="btn btn-sm btn-secondary" onclick='detailSemFamily(${JSON.stringify(noKK)})'>Lihat</button>
              <button type="button" class="btn btn-sm btn-secondary" onclick='editSem(${JSON.stringify(s.id)})'>Edit Kepala</button>
            </div></td>
          </tr>`;
        }).join('');
  } else {
    document.getElementById('sem-tb').innerHTML = list.length === 0
    ? `<tr><td colspan="9"><div class="empty"><div class="empty-icon">🏷️</div><div class="empty-title">${counts[semGroup]===0?'Belum ada data pada kelompok ini':'Tidak ada data yang cocok dengan pencarian'}</div></div></td></tr>`
    : pageList.map(s => {
        const exp = s.tanggalKeluar && new Date(s.tanggalKeluar) < today;
        const address = escapeHtml(s.alamatDesa || '-');
        return `<tr>
          <td><div>${address}</div><div style="font-size:10px;color:var(--text3);margin-top:3px">RT ${escapeHtml(s.rt||'-')} / RW ${escapeHtml(s.rw||'-')}</div></td>
          <td>${withCopy(`<span style="font-family:'DM Mono',monospace;font-size:12px;font-weight:500">${escapeHtml(s.nik||'-')}</span>`, s.nik)}</td>
          <td>${namaLink('sem', s.id, s.nama)}</td>
          <td>${escapeHtml(s.asalDaerah||'-')}</td><td>${escapeHtml(s.tujuan||'-')}</td>
          <td style="font-size:12px">${s.tanggalMasuk?fmtTgl(s.tanggalMasuk):'-'}</td>
          <td style="font-size:12px">${s.tanggalKeluar?fmtTgl(s.tanggalKeluar):'-'}</td>
          <td><span class="badge ${exp?'badge-red':'badge-green'}">${exp?'Berakhir':'Aktif'}</span></td>
          <td><div style="display:flex;gap:4px">
            <button type="button" class="btn btn-sm btn-secondary" onclick='detailSem(${JSON.stringify(s.id)})'>Lihat</button>
            <button type="button" class="btn btn-sm btn-secondary" onclick='editSem(${JSON.stringify(s.id)})'>Edit</button>
            ${canDelete()
              ? `<button type="button" class="btn btn-sm btn-danger" onclick='confirmDel("sementara", ${JSON.stringify(s.id)}, ${JSON.stringify(s.nama)})'>Hapus</button>`
              : `<button type="button" class="btn btn-sm btn-danger" disabled title="Hanya Admin yang dapat menghapus data" style="opacity:.45;cursor:not-allowed">Hapus</button>`}
          </div></td>
        </tr>`;
      }).join('');
  }
  renderPag('sem-pag', currentPage, pages, 'pagGoto_sem', list.length);
};
window.renderSem = renderSem;

export const switchSemGroup = (group) => {
  if(!['kost_sendiri','kontrak_keluarga'].includes(group)) return;
  const firstOpen = !getSemGroup();
  setSemGroup(group);
  renderSem();
  if(firstOpen) document.getElementById('sem-table-card')?.scrollIntoView({behavior:'smooth',block:'nearest'});
};
window.switchSemGroup = switchSemGroup;

export const pagGoto_sem = page => {
  const semGroup = getSemGroup();
  if(!semGroup) return;
  SEM_PAGE[semGroup] = page;
  renderSem();
};
window.pagGoto_sem = pagGoto_sem;

export const toggleSemGroupFields = () => {
  const isKontrak = gv('sem-kelompok') === 'kontrak_keluarga';
  const wrap = document.getElementById('sem-nokk-wrap');
  const noKK = document.getElementById('sem-nokk');
  const hubKK = document.getElementById('sem-hubkk');
  if(wrap) wrap.style.display = isKontrak ? '' : 'none';
  if(noKK) noKK.required = isKontrak;
  if(hubKK) hubKK.required = isKontrak;
  if(!isKontrak) {
    if(noKK) noKK.value = '';
    if(hubKK) hubKK.value = '';
  }
};
window.toggleSemGroupFields = toggleSemGroupFields;

export const openSemForm = () => {
  resetF('sem');
  if(!getSemGroup()) setSemGroup('kost_sendiri');
  renderSem();
  selv('sem-kelompok', getSemGroup());
  toggleSemGroupFields();
  openMd('md-sem');
};
window.openSemForm = openSemForm;

export const saveSem = async () => {
  const id = gv('sem-id');
  const kelompokDomisili = gv('sem-kelompok');
  const data = {
    kelompokDomisili,
    nik:gv('sem-nik'),nama:gvUp('sem-nama'),jenisKelamin:gv('sem-jk'),
    asalDaerah:gvUp('sem-asal'),tujuan:gvUp('sem-tujuan'),tanggalMasuk:gv('sem-masuk'),tanggalKeluar:gv('sem-keluar'),
    telepon:gv('sem-telp'),rt:normRtRw(gv('sem-rt'),true),rw:normRtRw(gv('sem-rw'),true),
    noKK:kelompokDomisili==='kontrak_keluarga'?gv('sem-nokk').replace(/\D/g,''):'',
    hubKK:kelompokDomisili==='kontrak_keluarga'?gv('sem-hubkk'):'',
    alamatDesa:gvUp('sem-alamat')
  };
  if(!['kost_sendiri','kontrak_keluarga'].includes(data.kelompokDomisili)) { toast('Pilih kelompok domisili','warn'); return; }
  if(!data.nik || !data.nama || !data.asalDaerah) { toast('NIK, Nama, dan Asal Daerah wajib diisi','warn'); return; }
  if(!data.rt || !data.rw) { toast('RT dan RW wajib diisi','warn'); return; }
  if(data.kelompokDomisili==='kontrak_keluarga') {
    if(data.noKK.length!==16) { toast('No. KK wajib 16 digit untuk kelompok Kontrak / Keluarga','warn'); return; }
    if(!data.hubKK) { toast('SDHK wajib dipilih untuk kelompok Kontrak / Keluarga','warn'); return; }
  }
  try {
    if(id) { await fbUpdate(`sementara/${id}`,data); ups('sementara',{id,...data}); addAct(`Update sementara ${data.nama}`); }
    else { const nid=await fbPush('sementara',data); S.sementara.push({id:nid,...data}); addAct(`Tambah sementara ${data.nama}`); }
    closeMd('md-sem'); renderSem(); toast('Tersimpan');
  } catch(e) { toast('Gagal: '+e.message,'err'); }
};
window.saveSem = saveSem;

export const editSem = (id) => {
  const s = S.sementara.find(x=>x.id===id); if(!s) return;
  sv('sem-id',id); sv('sem-nik',s.nik); sv('sem-nama',s.nama); selv('sem-jk',s.jenisKelamin);
  sv('sem-asal',s.asalDaerah); sv('sem-tujuan',s.tujuan||''); sv('sem-masuk',s.tanggalMasuk||'');
  sv('sem-keluar',s.tanggalKeluar||''); sv('sem-telp',s.telepon||'');
  selv('sem-kelompok',semGroupOf(s)); sv('sem-rt',s.rt||''); sv('sem-rw',s.rw||'');
  sv('sem-nokk',s.noKK||''); selv('sem-hubkk',s.hubKK||''); sv('sem-alamat',s.alamatDesa||'');
  toggleSemGroupFields();
  openMd('md-sem');
};
window.editSem = editSem;

export const detailSem = (id) => {
  const t = document.getElementById('md-detail-tag'); if(t) t.innerHTML = '';
  const box = document.getElementById('md-detail-box'); if(box) box.style.maxWidth = '460px';
  const s = S.sementara.find(x=>x.id===id); if(!s) return;
  const today = new Date();
  const exp = s.tanggalKeluar && new Date(s.tanggalKeluar) < today;
  document.getElementById('md-detail-body').innerHTML = `
    <div style="text-align:center;margin-bottom:14px">
      <div style="width:52px;height:52px;border-radius:50%;background:var(--orange-xs);display:flex;align-items:center;justify-content:center;font-size:28px;margin:0 auto 8px">${s.jenisKelamin==='L'?'👨':'👩'}</div>
      <div style="font-size:16px;font-weight:900">${namaLink('sem', s.id, s.nama)}</div>
      <div style="font-size:14.85px;font-weight: 500;color:var(--text3);font-family:'DM Mono',monospace">${withCopy(`<span>${s.nik||'-'}</span>`, s.nik)}</div>
      <div style="margin-top:6px"><span class="badge ${exp?'badge-red':'badge-green'}">${exp?'Berakhir':'Aktif'}</span></div>
    </div>
    ${dr('Kelompok Domisili',semGroupOf(s)==='kontrak_keluarga'?'Kontrak / Keluarga':'Kost / Sendiri')}
    ${dr('Jenis Kelamin',s.jenisKelamin==='L'?'Laki-laki':'Perempuan')}
    ${dr('Asal Daerah',s.asalDaerah||'-')}
    ${dr('Tujuan Domisili',s.tujuan||'-')}
    ${dr('Alamat Domisili',escapeHtml(s.alamatDesa||'-'))}
    ${dr('RT / RW',`${escapeHtml(s.rt||'-')} / ${escapeHtml(s.rw||'-')}`)}
    ${s.noKK?dr('No. KK',noKKLink(s.noKK)):''}
    ${s.hubKK?dr('SDHK',escapeHtml(s.hubKK)):''}
    ${dr('Tgl. Masuk',s.tanggalMasuk?fmtTgl(s.tanggalMasuk):'-')}
    ${dr('Tgl. Keluar (Est.)',s.tanggalKeluar?fmtTgl(s.tanggalKeluar):'-')}
    ${dr('No. Telepon',s.telepon||'-')}
    `;
  document.getElementById('md-detail-title').textContent='Detail Penduduk Sementara';
  openMd('md-detail');
};
window.detailSem = detailSem;

export const detailSemFamily = (noKK) => {
  const members = S.sementara.filter(s => semGroupOf(s)==='kontrak_keluarga' && s.noKK===noKK);
  if(!members.length) { toast('Data anggota keluarga tidak ditemukan','warn'); return; }
  const leader = members.find(s => s.hubKK==='Kepala Keluarga') || members[0];
  const box = document.getElementById('md-detail-box');
  if(box) box.style.maxWidth = '720px';
  const tag = document.getElementById('md-detail-tag');
  if(tag) tag.innerHTML = `<span class="badge badge-blue">${members.length} Jiwa</span>`;
  const today = new Date();
  const rows = [...members].sort((a,b) => (b.hubKK==='Kepala Keluarga')-(a.hubKK==='Kepala Keluarga')).map(s => {
    const exp = s.tanggalKeluar && new Date(s.tanggalKeluar) < today;
    return `<tr>
      <td>${namaLink('sem', s.id, s.nama)}${s.hubKK==='Kepala Keluarga'?'<div><span class="badge badge-blue" style="margin-top:4px">Kepala Keluarga</span></div>':''}</td>
      <td>${withCopy(`<span style="font-family:'DM Mono',monospace;font-size:12px">${escapeHtml(s.nik||'-')}</span>`, s.nik)}</td>
      <td>${escapeHtml(s.hubKK||'-')}</td>
      <td><span class="badge ${exp?'badge-red':'badge-green'}">${exp?'Berakhir':'Aktif'}</span></td>
      <td><div style="display:flex;gap:4px">
        <button type="button" class="btn btn-sm btn-secondary" onclick='detailSem(${JSON.stringify(s.id)})'>Lihat</button>
        <button type="button" class="btn btn-sm btn-secondary" onclick='closeMd("md-detail");editSem(${JSON.stringify(s.id)})'>Edit</button>
        ${canDelete()?`<button type="button" class="btn btn-sm btn-danger" onclick='confirmDel("sementara", ${JSON.stringify(s.id)}, ${JSON.stringify(s.nama)})'>Hapus</button>`:''}
      </div></td>
    </tr>`;
  }).join('');

  document.getElementById('md-detail-body').innerHTML = `
    <div style="text-align:center;margin-bottom:14px">
      <div style="width:52px;height:52px;border-radius:50%;background:var(--accent-xs);display:flex;align-items:center;justify-content:center;margin:0 auto 8px">
        <svg viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2" style="width:26px;height:26px"><circle cx="12" cy="7" r="3"/><path d="M6 21v-1a6 6 0 0 1 12 0v1"/><circle cx="5" cy="10" r="2"/><path d="M1.5 19v-1a3.5 3.5 0 0 1 4.2-3.4"/><circle cx="19" cy="10" r="2"/><path d="M22.5 19v-1a3.5 3.5 0 0 0-4.2-3.4"/></svg>
      </div>
      <div style="font-size:16px;font-weight:900">Keluarga ${escapeHtml(leader.nama||'-')}</div>
      <div style="font-size:12px;color:var(--text3);font-family:'DM Mono',monospace;margin-top:4px">${withCopy(`<span>${escapeHtml(noKK||'-')}</span>`, noKK)}</div>
    </div>
    ${dr('Alamat Domisili',escapeHtml(leader.alamatDesa||'-'))}
    ${dr('RT / RW',`${escapeHtml(leader.rt||'-')} / ${escapeHtml(leader.rw||'-')}`)}
    ${dr('Asal Daerah',escapeHtml(leader.asalDaerah||'-'))}
    ${dr('Tujuan Domisili',escapeHtml(leader.tujuan||'-'))}
    <div style="margin-top:12px;overflow-x:auto;border:1px solid var(--bg3);border-radius:10px">
      <table style="width:100%;border-collapse:collapse;font-size:12px">
        <thead><tr><th>Nama</th><th>NIK</th><th>SDHK</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
  document.getElementById('md-detail-title').textContent='Detail Keluarga Sementara';
  openMd('md-detail');
};
window.detailSemFamily = detailSemFamily;
