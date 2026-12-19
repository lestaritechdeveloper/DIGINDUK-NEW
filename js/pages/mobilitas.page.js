/* ========================================================
   DIGINDUK — MUTASI PENDUDUK (MOBILITAS) PAGE
   ======================================================== */

import { S, canDelete, mobTab, setMobTab, MOB_HUB_OPTS, MOB_PER, MOB_PAGE } from '../state/store.js';
import { fbPush, fbUpdate } from '../services/firebase.service.js';
import { gv, gvUp, sv, selv, openMd, closeMd, toast, escapeHtml, dr } from '../utils/dom.js';
import { fmtTgl, isPddkAktif, namaLink, noKKLink, withCopy, normRtRw, sortByDateAscending } from '../utils/formatters.js';
import { showDupModal } from '../utils/validation.js';
import { addAct } from './dashboard.page.js';
import { renderPag } from '../components/pagination.js';

export const hubOptsHtmlMob = (sel) => MOB_HUB_OPTS.map(o => `<option value="${o}"${o===sel?' selected':''}>${o}</option>`).join('');
window.hubOptsHtmlMob = hubOptsHtmlMob;

export const initMobBatchTable = () => {
  const tb = document.getElementById('mob-batch-tbody');
  if(!tb) return;
  tb.innerHTML = '';
  window.addMobBatchRow();
  window.addMobBatchRow();
};
window.initMobBatchTable = initMobBatchTable;

export const addMobBatchRow = () => {
  const tb = document.getElementById('mob-batch-tbody');
  if(!tb) return;
  const tr = document.createElement('tr');
  tr.innerHTML = `<td style="padding:4px"><input class="fc mob-b-inp" style="min-width:118px;font-size:12px" data-mob-b-nik maxlength="16" placeholder="NIK"/></td>
    <td style="padding:4px"><input class="fc mob-b-inp" style="min-width:130px;font-size:12px" data-mob-b-nama placeholder="Nama"/></td>
    <td style="padding:4px"><input class="fc mob-b-inp" style="min-width:140px;font-size:12px" data-mob-b-tgllahir type="date"/></td>
    <td style="padding:4px"><select class="fc mob-b-inp" style="font-size:12px;min-width:52px" data-mob-b-jk><option value="L">L</option><option value="P">P</option></select></td>
    <td style="padding:4px"><select class="fc mob-b-inp" style="font-size:12px;min-width:120px" data-mob-b-hub>${window.hubOptsHtmlMob('Anak')}</select></td>
    <td style="padding:4px;vertical-align:middle"><button type="button" class="btn btn-sm btn-danger" onclick="removeMobBatchRow(this)">×</button></td>`;
  tb.appendChild(tr);
};
window.addMobBatchRow = addMobBatchRow;

export const removeMobBatchRow = (btn) => {
  const tb = document.getElementById('mob-batch-tbody');
  if(!tb || tb.rows.length <= 1) { toast('Minimal satu baris anggota','warn'); return; }
  btn.closest('tr')?.remove();
};
window.removeMobBatchRow = removeMobBatchRow;

export const collectMobBatchRows = () => {
  const tb = document.getElementById('mob-batch-tbody');
  if(!tb) return [];
  return [...tb.querySelectorAll('tr')].map(tr => ({
    nik: (tr.querySelector('[data-mob-b-nik]')?.value||'').replace(/\D/g,''),
    nama: (tr.querySelector('[data-mob-b-nama]')?.value||'').trim().toUpperCase(),
    tanggalLahir: tr.querySelector('[data-mob-b-tgllahir]')?.value || '',
    jk: tr.querySelector('[data-mob-b-jk]')?.value || 'L',
    hub: tr.querySelector('[data-mob-b-hub]')?.value || 'Anak'
  })).filter(r => r.nik || r.nama || r.tanggalLahir);
};
window.collectMobBatchRows = collectMobBatchRows;

export const openMob = (jenis) => {
  sv('mob-id',''); sv('mob-jenis',jenis);
  sv('mob-nik',''); sv('mob-nama',''); sv('mob-asal',''); sv('mob-tgl',''); sv('mob-nokk-lama','');
  sv('mob-kk-target',''); sv('mob-alasan-k',''); sv('mob-tujuan',''); sv('mob-keluar-cari',''); sv('mob-kk-cari',''); sv('mob-rt',''); sv('mob-rw','');
  sv('mob-b-asal',''); sv('mob-b-tgl',''); sv('mob-b-rt',''); sv('mob-b-rw',''); sv('mob-b-alamat',''); sv('mob-b-nokk-lama','');
  const sb = document.getElementById('mob-keluar-suggest'); if(sb) { sb.innerHTML=''; sb.style.display='none'; }
  const sb2 = document.getElementById('mob-kk-suggest'); if(sb2) { sb2.innerHTML=''; sb2.style.display='none'; }
  document.getElementById('md-mob-t').textContent = jenis==='masuk' ? 'Pindah Masuk' : 'Pindah Keluar';
  document.getElementById('mob-asal-lbl').textContent = jenis==='masuk' ? 'Asal Daerah *' : 'Tujuan Daerah *';
  if(jenis === 'keluar') {
    document.getElementById('mob-masuk-box').style.display = 'none';
    document.getElementById('mob-alasan-masuk-wrap').style.display = 'none';
    document.getElementById('mob-masuk-normal').style.display = 'none';
    document.getElementById('mob-masuk-batch').style.display = 'none';
    document.getElementById('mob-keluar-search-wrap').style.display = 'block';
    document.getElementById('mob-keluar-wrap').style.display = 'block';
    document.getElementById('mob-tgl-wrap').style.display = 'flex';
  } else {
    document.getElementById('mob-masuk-box').style.display = 'block';
    document.getElementById('mob-alasan-masuk-wrap').style.display = 'block';
    document.getElementById('mob-keluar-search-wrap').style.display = 'none';
    document.getElementById('mob-keluar-wrap').style.display = 'none';
    selv('mob-alasan-m','Menumpang KK');
    window.initMobBatchTable();
    window.updMobInfo();
  }
  openMd('md-mob');
};
window.openMob = openMob;

export const updMobKeluarSearch = () => {
  const cariEl = document.getElementById('mob-keluar-cari');
  const box = document.getElementById('mob-keluar-suggest');
  if(!cariEl || !box || gv('mob-jenis')!=='keluar') return;
  const raw = cariEl.value.trim();
  const currentNik = gv('mob-nik');
  if(currentNik) {
    const p0 = S.penduduk.find(x => (x.nik||'') === currentNik);
    const expect = p0 ? `${p0.nik||''} — ${p0.namaLengkap||''}`.trim() : '';
    if(p0 && raw === expect) { box.style.display='none'; return; }
    sv('mob-nik',''); sv('mob-nama',''); sv('mob-jk','L'); sv('mob-nokk-lama','');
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
  box.innerHTML = list.map(p => `<button type="button" class="mati-sug-btn" onclick='pickMobKeluarPddk(${JSON.stringify(p.id)})'><strong>${escapeHtml(p.namaLengkap||'')}</strong><div style="font-size:13.5px;font-weight: 500;font-family:'DM Mono',monospace;opacity:.8;margin-top:2px">${escapeHtml(p.nik||'')}</div></button>`).join('');
  box.style.display='block';
};
window.updMobKeluarSearch = updMobKeluarSearch;

export const pickMobKeluarPddk = (id) => {
  const p = S.penduduk.find(x => x.id === id); if(!p) return;
  sv('mob-nik', p.nik||'');
  sv('mob-nama', p.namaLengkap||'');
  selv('mob-jk', p.jenisKelamin||'L');
  sv('mob-nokk-lama', p.noKK||'');
  const cari = document.getElementById('mob-keluar-cari');
  if(cari) cari.value = `${p.nik||''} — ${p.namaLengkap||''}`.trim();
  const box = document.getElementById('mob-keluar-suggest');
  if(box) { box.style.display='none'; box.innerHTML=''; }
};
window.pickMobKeluarPddk = pickMobKeluarPddk;

export const updMobInfo = () => {
  if(gv('mob-jenis') !== 'masuk') return;
  const al = gv('mob-alasan-m');
  const normal = document.getElementById('mob-masuk-normal');
  const batch = document.getElementById('mob-masuk-batch');
  const tglWrap = document.getElementById('mob-tgl-wrap');
  const cariWrap = document.getElementById('mob-kk-cari-wrap');
  const cariBox = document.getElementById('mob-kk-suggest');
  if(al === 'Pembuatan KK Baru') {
    if(batch) batch.style.display = 'block';
    if(normal) normal.style.display = 'none';
    if(tglWrap) tglWrap.style.display = 'none';
    if(cariBox) { cariBox.innerHTML=''; cariBox.style.display='none'; }
  } else {
    if(batch) batch.style.display = 'none';
    if(normal) normal.style.display = 'block';
    if(tglWrap) tglWrap.style.display = 'flex';
    if(al === 'Menumpang KK') {
      if(cariWrap) cariWrap.style.display = 'block';
      const rtEl = document.getElementById('mob-rt');
      const rwEl = document.getElementById('mob-rw');
      if(rtEl) rtEl.readOnly = true;
      if(rwEl) rwEl.readOnly = true;
    } else {
      if(cariWrap) cariWrap.style.display = 'none';
      const rtEl = document.getElementById('mob-rt');
      const rwEl = document.getElementById('mob-rw');
      if(rtEl) rtEl.readOnly = false;
      if(rwEl) rwEl.readOnly = false;
      if(cariBox) { cariBox.innerHTML=''; cariBox.style.display='none'; }
    }
  }
};
window.updMobInfo = updMobInfo;

export const updMobKkSearch = () => {
  if(gv('mob-jenis') !== 'masuk' || gv('mob-alasan-m') !== 'Menumpang KK') return;
  const inp = document.getElementById('mob-kk-cari');
  const box = document.getElementById('mob-kk-suggest');
  if(!inp || !box) return;
  const raw = inp.value.trim();
  const q = raw.toUpperCase();
  const d = raw.replace(/\D/g,'');
  if(d.length < 4 && q.replace(/\s/g,'').length < 2) { box.style.display='none'; box.innerHTML=''; return; }
  const list = S.kk.filter(k =>
    (d.length >= 4 && (k.noKK||'').replace(/\D/g,'').includes(d)) ||
    (q.replace(/\s/g,'').length >= 2 && (k.kepalaKeluarga||'').toUpperCase().includes(q))
  ).slice(0, 15);
  if(list.length === 0) {
    box.innerHTML = '<div style="padding:12px;font-size:12px;color:var(--text3);font-weight:600">KK tidak ditemukan.</div>';
    box.style.display='block';
    return;
  }
  box.innerHTML = list.map(k => `<button type="button" class="mati-sug-btn" onclick='pickMobKkTarget(${JSON.stringify(k.id)})'><strong>${escapeHtml(k.kepalaKeluarga||'-')}</strong><div style="font-size:10px;font-weight: 500;font-family:'DM Mono',monospace;opacity:.8;margin-top:2px">${escapeHtml(k.noKK||'')}</div></button>`).join('');
  box.style.display='block';
};
window.updMobKkSearch = updMobKkSearch;

export const pickMobKkTarget = (id) => {
  const k = S.kk.find(x => x.id === id); if(!k) return;
  sv('mob-kk-target', k.noKK||'');
  sv('mob-rt', k.rt||'');
  sv('mob-rw', k.rw||'');
  const inp = document.getElementById('mob-kk-cari');
  if(inp) inp.value = `${k.noKK||''} — ${k.kepalaKeluarga||''}`.trim();
  const box = document.getElementById('mob-kk-suggest');
  if(box) { box.style.display='none'; box.innerHTML=''; }
};
window.pickMobKkTarget = pickMobKkTarget;

export const switchMobTab = (tab) => {
  const isFirstOpen = !mobTab;
  setMobTab(tab);
  renderMob();
  if(isFirstOpen) {
    const tbl = document.getElementById('mob-table-card');
    if(tbl) {
      setTimeout(() => {
        tbl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    }
  }
};
window.switchMobTab = switchMobTab;

export const renderMob = (resetPage = false) => {
  if(!S.mobilitas) S.mobilitas = [];
  const totalAll = S.mobilitas.length;
  const totalMasuk = S.mobilitas.filter(m => m.jenis === 'masuk').length;
  const totalKeluar = S.mobilitas.filter(m => m.jenis === 'keluar').length;

  const countAllEl = document.getElementById('mob-count-all');
  if(countAllEl) countAllEl.textContent = totalAll;
  const countMasukEl = document.getElementById('mob-count-masuk');
  if(countMasukEl) countMasukEl.textContent = totalMasuk;
  const countKeluarEl = document.getElementById('mob-count-keluar');
  if(countKeluarEl) countKeluarEl.textContent = totalKeluar;

  const cardsContainer = document.getElementById('mob-filter-cards');
  if(cardsContainer) {
    cardsContainer.classList.toggle('has-active', !!mobTab);
  }

  const cardAll = document.getElementById('mob-card-all');
  const cardMasuk = document.getElementById('mob-card-masuk');
  const cardKeluar = document.getElementById('mob-card-keluar');
  if(cardAll) cardAll.classList.toggle('active', mobTab === 'semua');
  if(cardMasuk) cardMasuk.classList.toggle('active', mobTab === 'masuk');
  if(cardKeluar) cardKeluar.classList.toggle('active', mobTab === 'keluar');

  const tblCard = document.getElementById('mob-table-card');
  if(!mobTab) {
    if(tblCard) tblCard.style.display = 'none';
    return;
  }

  if(tblCard) {
    if(tblCard.style.display === 'none') {
      tblCard.style.display = 'block';
      tblCard.classList.remove('mob-table-anim');
      void tblCard.offsetWidth; // trigger reflow
      tblCard.classList.add('mob-table-anim');
    } else {
      tblCard.style.display = 'block';
    }
  }

  const titleEl = document.getElementById('mob-table-title');
  if(titleEl) {
    titleEl.textContent = mobTab === 'masuk' ? 'Daftar Pindah Masuk' : (mobTab === 'keluar' ? 'Daftar Pindah Keluar' : 'Daftar Semua Mutasi');
  }

  let data = mobTab === 'semua' ? [...S.mobilitas] : S.mobilitas.filter(m => m.jenis === mobTab);
  const countTab = data.length;
  const raw = gv('mob-q');
  if(raw) {
    const t = raw.toLowerCase();
    const d = raw.replace(/\D/g,'');
    data = data.filter(m => {
      const nik = (m.nik||'').replace(/\D/g,'');
      return (d && nik.includes(d)) || ((m.nama||'').toLowerCase().includes(t));
    });
  }
  data = sortByDateAscending(data, 'tanggalPindah');
  if(resetPage) MOB_PAGE[mobTab] = 1;
  const pages = Math.ceil(data.length / MOB_PER);
  if(MOB_PAGE[mobTab] > pages) MOB_PAGE[mobTab] = Math.max(1, pages);
  const currentPage = MOB_PAGE[mobTab] || 1;
  const pageData = data.slice((currentPage - 1) * MOB_PER, currentPage * MOB_PER);
  const emptyLabel = mobTab === 'masuk' ? 'Belum ada data pindah masuk' : (mobTab === 'keluar' ? 'Belum ada data pindah keluar' : 'Belum ada data mobilitas');
  const mobEmpty = data.length === 0 ? (countTab === 0 ? emptyLabel : 'Tidak ada data yang cocok dengan pencarian') : '';
  const tb = document.getElementById('mob-tb');
  if(tb) {
    tb.innerHTML = data.length === 0
      ? `<tr><td colspan="9"><div class="empty"><div class="empty-icon">🚚</div><div class="empty-title">${mobEmpty}</div></div></td></tr>`
      : pageData.map(m => `<tr>
          <td style="font-size:12px">${m.tanggalPindah?fmtTgl(m.tanggalPindah):'-'}</td>
          <td><span class="badge ${m.jenis==='masuk'?'badge-green':'badge-red'}">${m.jenis==='masuk'?'Masuk':'Keluar'}</span></td>
          <td>${withCopy(`<span style="font-family:'DM Mono',monospace;font-size:14.85px;font-weight: 500">${m.nik}</span>`, m.nik)}</td>
          <td>${namaLink('mob', m.id, m.nama)}</td>
          <td><span class="badge ${m.jenisKelamin==='L'?'badge-blue':'badge-purple'}">${m.jenisKelamin==='L'?'L':'P'}</span></td>
          <td>${m.asalTujuan||'-'}</td>
          <td style="font-size:11px">${m.alasanMasuk||m.alasanKeluar||'-'}</td>
          <td>${noKKLink(m.noKKLama, "font-family:'DM Mono',monospace;font-size:11px;font-weight: 500")}</td>
          <td><div style="display:flex;gap:3px">
            <button type="button" class="btn btn-sm btn-secondary" onclick='detailMob(${JSON.stringify(m.id)})'>Lihat</button>
            <button type="button" class="btn btn-sm btn-primary" onclick='editMob(${JSON.stringify(m.id)})'>Edit</button>
            ${canDelete()
              ? `<button type="button" class="btn btn-sm btn-danger" onclick='confirmDel("mobilitas", ${JSON.stringify(m.id)}, ${JSON.stringify(m.nama)})'>Hapus</button>`
              : `<button type="button" class="btn btn-sm btn-danger" disabled title="Hanya Admin yang dapat menghapus data" style="opacity:.45;cursor:not-allowed">Hapus</button>`}
          </div></td>
        </tr>`).join('');
  }
  renderPag('mob-pag', currentPage, pages, 'pagGoto_mob', data.length);
};
window.renderMob = renderMob;

export const pagGoto_mob = (page) => {
  if(!mobTab) return;
  MOB_PAGE[mobTab] = page;
  renderMob();
};
window.pagGoto_mob = pagGoto_mob;

export const saveMob = async () => {
  const id    = gv('mob-id');
  const jenis = gv('mob-jenis');

  /* ── MODE EDIT: hanya update field yang bisa diubah ── */
  if(id) {
    const existing = S.mobilitas.find(m => m.id === id);
    if(!existing) { toast('Data tidak ditemukan','err'); return; }

    const updates = {
      tanggalPindah : gv('mob-tgl') || existing.tanggalPindah,
      asalTujuan    : gvUp('mob-asal') || existing.asalTujuan,
      alasanMasuk   : existing.jenis === 'masuk' ? (gv('mob-alasan-m') || existing.alasanMasuk) : '',
      alasanKeluar  : existing.jenis === 'keluar' ? (gvUp('mob-alasan-k') || existing.alasanKeluar) : '',
      tujuanDaerah  : existing.jenis === 'keluar' ? gvUp('mob-tujuan') : (existing.tujuanDaerah || ''),
    };

    try {
      await fbUpdate(`mobilitas/${id}`, updates);
      Object.assign(existing, updates);
      toast('Data mobilitas berhasil diperbarui');
      closeMd('md-mob'); renderMob();
    } catch(e) { toast('Gagal memperbarui: ' + e.message, 'err'); }
    return;
  }

  /* Pindah masuk — Pembuatan KK Baru: data KK sekali + tabel anggota */
  if(jenis === 'masuk' && gv('mob-alasan-m') === 'Pembuatan KK Baru') {
    const kkNew = gv('mob-kk-target').replace(/\D/g,'');
    const asal = gvUp('mob-b-asal');
    const tgl = gv('mob-b-tgl');
    const rt = normRtRw(gv('mob-b-rt'), true);
    const rw = normRtRw(gv('mob-b-rw'), true);
    const alamat = gvUp('mob-b-alamat');
    const nokkLama = gv('mob-b-nokk-lama');
    const rows = window.collectMobBatchRows().map(r => ({...r, nik:(r.nik||'').replace(/\D/g,'')}));
    if(!kkNew || kkNew.length !== 16) { toast('No. KK Baru wajib 16 digit','warn'); return; }
    if(!asal || !tgl || !rt || !rw || !alamat) { toast('Asal Daerah, Tanggal Pindah, RT, RW, dan Alamat Lengkap wajib diisi','warn'); return; }
    if(rt.length !== 3 || rw.length !== 3) { toast('RT dan RW wajib 3 digit (contoh: 001, 010, 016)','warn'); return; }
    if(rows.length === 0) { toast('Isi minimal satu anggota di tabel','warn'); return; }
    // ── VALIDASI DUPLIKAT No. KK (hanya jika KK betul-betul baru) ─────
    const kkExistCheck = S.kk.find(k => k.noKK === kkNew);
    if(kkExistCheck) {
      showDupModal('nokk', kkNew, kkExistCheck);
      return;
    }
    let nKep = 0, nIst = 0;
    const nikSeen = new Set();
    for(const r of rows) {
      if(!r.nik || r.nik.length !== 16) { toast('Setiap anggota wajib NIK 16 digit','warn'); return; }
      if(!r.nama) { toast('Setiap anggota wajib nama','warn'); return; }
      if(!r.tanggalLahir) { toast('Setiap anggota wajib mengisi tanggal lahir','warn'); return; }
      if(nikSeen.has(r.nik)) { toast('NIK duplikat di tabel','warn'); return; }
      nikSeen.add(r.nik);
      if(S.penduduk.some(p => p.nik === r.nik)) { 
        const dupPddk = S.penduduk.find(p => p.nik === r.nik);
        showDupModal('nik', r.nik, dupPddk);
        return; 
      }
      if(r.hub === 'Kepala Keluarga') nKep++;
      if(r.hub === 'Istri') nIst++;
    }
    if(nKep !== 1) { toast('Harus tepat satu baris dengan Hub. KK = Kepala Keluarga','warn'); return; }
    if(nIst > 1) { toast('Maksimal satu Istri dalam satu KK','warn'); return; }
    const kepNama = rows.find(r => r.hub === 'Kepala Keluarga').nama;

    try {
      let autoCreatedKKId = '';
      const kkExist = S.kk.find(k => k.noKK === kkNew);
      if(!kkExist) {
        const kkBaru = { noKK: kkNew, kepalaKeluarga: kepNama, dusun: '', rt, rw, alamat, status: 'Aktif', tanggalTerbit: tgl || '' };
        autoCreatedKKId = await fbPush('kk', kkBaru);
        S.kk.push({id:autoCreatedKKId, ...kkBaru});
      } else {
        await fbUpdate(`kk/${kkExist.id}`, { rt, rw, alamat, kepalaKeluarga: kepNama, tanggalTerbit: tgl || kkExist.tanggalTerbit || '' });
        Object.assign(kkExist, { rt, rw, alamat, kepalaKeluarga: kepNama });
      }

      let batchLeaderId = '';
      for(let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const mobRec = {
          jenis:'masuk', nik:r.nik, nama:r.nama, jenisKelamin:r.jk,
          asalTujuan:asal, tanggalPindah:tgl, noKKLama:nokkLama,
          rt, rw, alamatLengkap:alamat, hubAnggota:r.hub,
          alasanMasuk:'Pembuatan KK Baru', kkTarget:kkNew,
          kelompokMasukId:'', autoCreatedKKId:autoCreatedKKId||''
        };
        if(batchLeaderId) mobRec.kelompokMasukId = batchLeaderId;
        const nid = await fbPush('mobilitas', mobRec);
        const rec = {id:nid, ...mobRec};
        S.mobilitas.push(rec);
        if(!batchLeaderId) {
          batchLeaderId = nid;
          await fbUpdate(`mobilitas/${nid}`, { kelompokMasukId:nid, autoCreatedKKId:rec.autoCreatedKKId||'' });
          rec.kelompokMasukId = nid;
        } else {
          await fbUpdate(`mobilitas/${nid}`, { kelompokMasukId:batchLeaderId, autoCreatedKKId:rec.autoCreatedKKId||'' });
          rec.kelompokMasukId = batchLeaderId;
        }

        const pddkData = {
          nik:r.nik, namaLengkap:r.nama, noKK:kkNew, rt, rw, alamat,
          hubKK:r.hub, jenisKelamin:r.jk,
          tempatLahir:'', tanggalLahir:r.tanggalLahir, agama:'Islam',
          statusKawin:'Belum Kawin', pendidikan:'Tidak/Belum Sekolah',
          pekerjaan:'', golonganDarah:'-',
          statusPenduduk:'Aktif', asalDaerah:asal,
          sumberData:'Pindah Masuk', sumberMobilitasId:nid, kelompokMasukId:batchLeaderId,
          namaAyah:'', namaIbu:''
        };
        const pid = await fbPush('penduduk', pddkData);
        S.penduduk.push({id:pid, ...pddkData});
        await fbUpdate(`mobilitas/${nid}`, { pendudukId:pid });
        const ix = S.mobilitas.findIndex(x => x.id === nid);
        if(ix >= 0) S.mobilitas[ix].pendudukId = pid;
      }
      addAct(`Pindah masuk KK baru: ${kkNew} (${rows.length} jiwa)`);
      toast(`Pindah masuk tersimpan — ${rows.length} anggota masuk Data Penduduk`);
      closeMd('md-mob'); renderMob(); renderPddk(); renderKK(); renderDash();
    } catch(e) { toast('Gagal: '+e.message,'err'); }
    return;
  }

  const data = {
    jenis,nik:gv('mob-nik'),nama:gvUp('mob-nama'),jenisKelamin:gv('mob-jk'),
    asalTujuan:gvUp('mob-asal'),tanggalPindah:gv('mob-tgl'),noKKLama:gv('mob-nokk-lama'),
    rt:normRtRw(gv('mob-rt'), true), rw:normRtRw(gv('mob-rw'), true),
    alasanMasuk:jenis==='masuk'?gv('mob-alasan-m'):'',
    kkTarget:jenis==='masuk'?gv('mob-kk-target'):'',
    alasanKeluar:jenis==='keluar'?gvUp('mob-alasan-k'):'',
    tujuanDaerah:jenis==='keluar'?gvUp('mob-tujuan'):'',
  };
  if(!data.nik || !data.nama || !data.tanggalPindah) { toast('NIK, Nama, Tanggal wajib','warn'); return; }
  if((data.rt && data.rt.length !== 3) || (data.rw && data.rw.length !== 3)) { toast('RT/RW harus 3 digit (contoh: 001)','warn'); return; }
  if(jenis === 'masuk' && data.alasanMasuk === 'Menumpang KK' && !data.kkTarget) {
    toast('Pilih KK tujuan melalui pencarian nama/no. KK','warn'); return;
  }
  const pKeluar = jenis === 'keluar' ? S.penduduk.find(pd => pd.nik === data.nik && isPddkAktif(pd)) : null;
  if(jenis === 'keluar' && !pKeluar) {
    toast('Pindah keluar harus mengambil warga yang masih aktif di Data Penduduk (cek NIK).','warn'); return;
  }
  if(jenis === 'keluar' && pKeluar) {
    // Data sumber pindah keluar harus mengikuti Data Penduduk.
    data.nama = pKeluar.namaLengkap || data.nama;
    data.jenisKelamin = pKeluar.jenisKelamin || data.jenisKelamin;
    data.noKKLama = pKeluar.noKK || data.noKKLama;
    data.asalTujuan = data.asalTujuan || '-';
    data.sumberMobilitasMasukId = pKeluar.kelompokMasukId || pKeluar.sumberMobilitasId || '';
  }

  try {
    const nid = await fbPush('mobilitas', data);
    S.mobilitas.push({id:nid,...data});

    if(jenis === 'keluar') {
      /* ── PINDAH KELUAR: arsipkan di Data Penduduk (status Pindah), bukan hapus ── */
      const p = pKeluar;
      const snap = { ...p, statusPenduduk: 'Pindah' };
      await fbUpdate(`penduduk/${p.id}`, { statusPenduduk: 'Pindah' });
      p.statusPenduduk = 'Pindah';
      await fbUpdate(`mobilitas/${nid}`, { snapshotPenduduk: snap, sumberPendudukId: p.id });
      Object.assign(S.mobilitas[S.mobilitas.length - 1], { snapshotPenduduk: snap, sumberPendudukId: p.id });
      addAct(`Pindah keluar: ${data.nama} — status diubah menjadi Pindah`);
      toast('Pindah keluar disimpan. Data penduduk diarsipkan, detail lengkap ada di Mobilitas.');

    } else {
      /* ── PINDAH MASUK: langsung buat Data Penduduk otomatis ── */
      const nikBaru = data.nik;
      // Cek apakah NIK sudah ada di penduduk
      if(S.penduduk.find(p => p.nik === nikBaru)) {
        const dupPddk = S.penduduk.find(p => p.nik === nikBaru);
        showDupModal('nik', nikBaru, dupPddk);
        // Tetap simpan catatan mobilitas agar historis tercatat, tapi data penduduk tidak digandakan
        toast('NIK sudah ada — catatan mobilitas tersimpan, data penduduk tidak digandakan.','warn');
      } else {
        let kkTargetFinal = data.kkTarget || '';

        if(data.alasanMasuk === 'Menumpang KK' && kkTargetFinal) {
          const kkTargetRec = S.kk.find(k => k.noKK === kkTargetFinal);
          if(kkTargetRec) {
            data.rt = kkTargetRec.rt || data.rt;
            data.rw = kkTargetRec.rw || data.rw;
            data.alamatKK = kkTargetRec.alamat || '';
          }
        }

        const pddkData = {
          nik:nikBaru, namaLengkap:data.nama, noKK:kkTargetFinal,
          rt:data.rt||'', rw:data.rw||'', alamat:data.alamatKK||'',
          hubKK:'Lainnya', jenisKelamin:data.jenisKelamin,
          tempatLahir:'', tanggalLahir:'', agama:'Islam',
          statusKawin:'Belum Kawin', pendidikan:'Tidak/Belum Sekolah',
          pekerjaan:'', golonganDarah:'-',
          statusPenduduk:'Aktif', asalDaerah:data.asalTujuan||'',
          sumberData:'Pindah Masuk', sumberMobilitasId:nid,
          namaAyah:'', namaIbu:''
        };
        const pid = await fbPush('penduduk', pddkData);
        S.penduduk.push({id:pid,...pddkData});
        // Simpan referensi ke catatan mobilitas
        await fbUpdate(`mobilitas/${nid}`, {pendudukId:pid});
        S.mobilitas[S.mobilitas.length-1].pendudukId = pid;
        toast('Pindah masuk disimpan. Data Penduduk otomatis ditambahkan — lengkapi data lainnya.');
      }
      addAct(`Pindah masuk: ${data.nama} → Data Penduduk`);
    }

    closeMd('md-mob'); renderMob(); renderPddk(); renderKK(); renderDash();
  } catch(e) { toast('Gagal: '+e.message,'err'); }
};
window.saveMob = saveMob;

export const mobToPddk = (mobId) => {
  const m = S.mobilitas.find(x=>x.id===mobId); if(!m) return;
  const existing = S.penduduk.find(p=>p.nik===m.nik);
  if(existing) {
    // Sudah ada (otomatis dibuat saat simpan) — buka mode edit untuk lengkapi
    editPddk(existing.id);
    toast('Data penduduk sudah otomatis dibuat — lengkapi data di bawah.');
    return;
  }
  // Fallback: buka form tambah jika belum ada
  resetF('pddk');
  sv('pddk-nik',m.nik); sv('pddk-nama',m.nama); selv('pddk-jk2',m.jenisKelamin);
  sv('pddk-nokk',m.kkTarget||''); sv('pddk-asal',m.asalTujuan||'');
  document.getElementById('pddk-mob-box').style.display='block';
  document.getElementById('md-pddk-t').textContent='Tambah Penduduk (dari Pindah Masuk)';
  openMd('md-pddk');
};
window.mobToPddk = mobToPddk;

export const editMob = (id) => {
  const m = S.mobilitas.find(x => x.id === id);
  if(!m) return;
  const isKeluar = m.jenis === 'keluar';

  window.openMob(m.jenis);
  sv('mob-id', id);
  document.getElementById('md-mob-t').textContent = isKeluar ? 'Edit Pindah Keluar' : 'Edit Pindah Masuk';

  sv('mob-tgl',  m.tanggalPindah || '');
  sv('mob-asal', m.asalTujuan    || '');

  if(isKeluar) {
    sv('mob-nik',      m.nik           || '');
    sv('mob-nama',     m.nama          || '');
    sv('mob-alasan-k', m.alasanKeluar  || '');
    sv('mob-tujuan',   m.tujuanDaerah  || '');
    // Sembunyikan search field, tampilkan field identitas statis
    const srchWrap = document.getElementById('mob-keluar-search-wrap');
    if(srchWrap) srchWrap.style.display = 'none';
    const masukNormal = document.getElementById('mob-masuk-normal');
    if(masukNormal) masukNormal.style.display = 'block';
    document.getElementById('mob-alasan-masuk-wrap').style.display = 'none';
    document.getElementById('mob-rtrw-wrap').style.display = 'none';
    document.getElementById('mob-nokk-wrap').style.display  = 'none';
    document.getElementById('mob-keluar-wrap').style.display = 'block';
  } else {
    sv('mob-nik',       m.nik           || '');
    sv('mob-nama',      m.nama          || '');
    selv('mob-jk',      m.jenisKelamin  || 'L');
    sv('mob-rt',        m.rt            || '');
    sv('mob-rw',        m.rw            || '');
    sv('mob-nokk-lama', m.noKKLama      || '');
    if(m.alasanMasuk) selv('mob-alasan-m', m.alasanMasuk);
  }

  // NIK & Nama readonly — sudah terhubung ke Data Penduduk
  ['mob-nik','mob-nama'].forEach(fid => {
    const el = document.getElementById(fid);
    if(el) { el.readOnly = true; el.style.opacity = '.55'; }
  });

  const box = document.getElementById('mob-masuk-box');
  if(box) {
    box.textContent = 'Mode edit — NIK dan Nama tidak dapat diubah karena terhubung ke Data Penduduk.';
    box.style.display = 'block';
  }
};
window.editMob = editMob;

export const detailMob = (id) => {
  const t = document.getElementById('md-detail-tag'); if(t) t.innerHTML = '';
  const box = document.getElementById('md-detail-box'); if(box) box.style.maxWidth = '460px';
  const m = S.mobilitas.find(x=>x.id===id); if(!m) return;
  const isM = m.jenis === 'masuk';
  const sp = m.snapshotPenduduk;
  const pddkId = m.sumberPendudukId || m.pendudukId || (sp?.nik && S.penduduk.find(p => p.nik === sp.nik)?.id);
  const namaHtml = pddkId ? namaLink('pddk', pddkId, m.nama) : withCopy(`<span>${escapeHtml(m.nama||'')}</span>`, m.nama);
  document.getElementById('md-detail-body').innerHTML = `
    <div style="text-align:center;margin-bottom:14px">
      <div style="width:52px;height:52px;border-radius:50%;background:${isM?'var(--accent-xs)':'var(--red-xs)'};display:flex;align-items:center;justify-content:center;font-size:26px;margin:0 auto 8px">${isM?'📥':'📤'}</div>
      <div style="font-size:16px;font-weight:900">${namaHtml}</div>
      <div style="font-size:14.85px;font-weight: 500;color:var(--text3);font-family:'DM Mono',monospace">${withCopy(`<span>${escapeHtml(m.nik||'-')}</span>`, m.nik)}</div>
      <div style="margin-top:6px"><span class="badge ${isM?'badge-green':'badge-red'}">${isM?'Pindah Masuk':'Pindah Keluar'}</span></div>
    </div>
    ${dr('Jenis Kelamin',m.jenisKelamin==='L'?'Laki-laki':'Perempuan')}
    ${dr(isM?'Asal Daerah':'Tujuan Daerah',escapeHtml(m.asalTujuan||'-'))}
    ${dr('Tanggal Pindah',m.tanggalPindah?fmtTgl(m.tanggalPindah):'-')}
    ${dr('No. KK Asal',noKKLink(m.noKKLama))}
    ${isM?dr('Alasan Masuk',escapeHtml(m.alasanMasuk||'-')):''}
    ${isM&&m.kkTarget?dr('KK Tujuan',noKKLink(m.kkTarget)):''}
    ${isM&&m.alamatLengkap?dr('Alamat',escapeHtml(m.alamatLengkap)):''}
    ${isM&&(m.rt||m.rw)?dr('RT / RW',`${escapeHtml(m.rt||'—')} / ${escapeHtml(m.rw||'—')}`):''}
    ${isM&&m.hubAnggota?dr('Hub. KK',escapeHtml(m.hubAnggota)):''}
    ${isM&&m.kelompokMasukId&&m.kelompokMasukId===m.id?dr('Kelompok','<span class="badge badge-blue">Induk (satu KK)</span>'):''}
    ${!isM?dr('Alasan Pindah',escapeHtml(m.alasanKeluar||'-')):''}
    ${!isM&&m.tujuanDaerah?dr('Tujuan',escapeHtml(m.tujuanDaerah)):''}
    ${sp?`<div style="margin-top:10px;padding-top:10px;border-top:2px solid var(--bg3)"><div style="font-size:10px;font-weight:900;color:var(--text3);letter-spacing:.06em;text-transform:uppercase;margin-bottom:6px">Data Lengkap Penduduk</div>${buildPddkDetailBody(sp, { showHeader: false })}</div>`:''}`;
  document.getElementById('md-detail-title').textContent='Detail Mobilitas';
  openMd('md-detail');
};
window.detailMob = detailMob;
