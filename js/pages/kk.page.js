/* ========================================================
   DIGINDUK — KARTU KELUARGA (KK) PAGE
   ======================================================== */

import { S, KKP, KK_PER, setKKP } from '../state/store.js';
import { fbPush, fbUpdate } from '../services/firebase.service.js';
import { gv, gvUp, sv, selv, openMd, closeMd, toast, escapeHtml, dr } from '../utils/dom.js';
import { fmtTgl, isPddkAktif, getKepalaAktif, getKepalaDisplay, namaLink, noKKLink, withCopy, normRtRw } from '../utils/formatters.js';
import { showDupModal } from '../utils/validation.js';
import { addAct } from './dashboard.page.js';
import { renderPag } from '../components/pagination.js';

export const resetF = (type) => {
  const maps = {
    kk: ['kk-id','kk-nokk','kk-kepala','kk-dusun','kk-rt','kk-rw','kk-alamat','kk-tglterbit'],
    pddk: ['pddk-id','pddk-nik','pddk-nama','pddk-nokk','pddk-rt','pddk-rw','pddk-alamat','pddk-tmplahir','pddk-tgllahir','pddk-pekerjaan','pddk-asal','pddk-ayah','pddk-ibu'],
    sem: ['sem-id','sem-nik','sem-nama','sem-asal','sem-tujuan','sem-masuk','sem-keluar','sem-telp','sem-alamat'],
    lahir: ['lahir-id','lahir-nama','lahir-nik','lahir-tgl','lahir-tmpat','lahir-ibu','lahir-ayah','lahir-nokk','lahir-berat','lahir-pjg'],
    mati: ['mati-cari','mati-pddk-id','mati-tgllahir','mati-nik','mati-nama','mati-jk','mati-nokk','mati-usia','mati-tgl','mati-tmpat','mati-sebab','mati-edit-id'],
    user: ['user-id','user-uname','user-pass','user-nama','user-jabatan'],
  };
  (maps[type]||[]).forEach(id => sv(id,''));
  if(type==='kk') { document.getElementById('kk-status').value='Aktif'; document.getElementById('md-kk-t').textContent='Tambah Kartu Keluarga'; }
  if(type==='pddk') {
    document.getElementById('pddk-mob-box').style.display='none'; document.getElementById('md-pddk-t').textContent='Tambah Data Penduduk';
    const kd = document.getElementById('pddk-kerja-dd'); if(kd) { kd.innerHTML=''; kd.style.display='none'; }
    // Reset checkbox berlapis Disabilitas
    const dcb = document.getElementById('pddk-disabilitas'); if(dcb) dcb.checked = false;
    document.querySelectorAll('.pddk-ragam-cb').forEach(cb => cb.checked = false);
    document.querySelectorAll('.pddk-sensorik-cb').forEach(cb => cb.checked = false);
    const dbox = document.getElementById('pddk-disabilitas-box'); if(dbox) dbox.style.display = 'none';
    const sbox = document.getElementById('pddk-sensorik-box'); if(sbox) sbox.style.display = 'none';
    const lbox = document.getElementById('pddk-disabilitas-lainnya'); if(lbox) { lbox.style.display = 'none'; lbox.value = ''; }
    // Jangan reset filter panel saat buka modal — filter tetap aktif
  }
  if(type==='user') { document.getElementById('md-user-t').textContent='Tambah Pengguna'; }
  if(type==='mati') {
    const sb = document.getElementById('mati-suggest'); if(sb) { sb.innerHTML=''; sb.style.display='none'; }
    const pv = document.getElementById('mati-preview'); if(pv) { pv.innerHTML=''; pv.style.display='none'; }
    const ro = document.getElementById('mati-usia-ro'); if(ro) ro.value='';
    const t = document.querySelector('#md-mati .md-title'); if(t) t.textContent='Catat Kematian';
    const h = document.getElementById('mati-hint'); if(h) h.style.display='';
  }
};
window.resetF = resetF;

export const renderKK = () => {
  const q    = gv('kk-q').toUpperCase();
  const dsn  = gv('kk-dsn');
  const rtF  = gv('kk-rt-f');
  const rwF  = gv('kk-rw-f');
  const jiwaF = gv('kk-jiwa-f');

  // Populate Dusun dropdown
  const activeKK = getActiveKK();
  const dusuns = [...new Set(activeKK.map(k=>k.dusun).filter(Boolean))].sort();
  const df = document.getElementById('kk-dsn');
  const prevDsn = df.value;
  df.innerHTML = '<option value="">Semua Dusun</option>' + dusuns.map(d=>`<option value="${d}"${d===prevDsn?' selected':''}>${d}</option>`).join('');

  // Populate RT dropdown (dinamis dari data)
  const rts = [...new Set(activeKK.map(k=>k.rt).filter(Boolean))].sort();
  const rtEl = document.getElementById('kk-rt-f');
  const prevRt = rtEl.value;
  rtEl.innerHTML = '<option value="">Semua RT</option>' + rts.map(r=>`<option value="${r}"${r===prevRt?' selected':''}>${r}</option>`).join('');

  // Populate RW dropdown (dinamis dari data)
  const rws = [...new Set(activeKK.map(k=>k.rw).filter(Boolean))].sort();
  const rwEl = document.getElementById('kk-rw-f');
  const prevRw = rwEl.value;
  rwEl.innerHTML = '<option value="">Semua RW</option>' + rws.map(r=>`<option value="${r}"${r===prevRw?' selected':''}>${r}</option>`).join('');

  const anggAktif = nkk => S.penduduk.filter(p => p.noKK === nkk && isPddkAktif(p)).length;

  const filtered = activeKK.filter(k => {
    const jml = anggAktif(k.noKK);
    const jiwaOk = !jiwaF || (jiwaF === '6+' ? jml >= 6 : jml === parseInt(jiwaF));
    return (
      (!q    || k.noKK?.includes(q) || (k.kepalaKeluarga||'').toUpperCase().includes(q)) &&
      (!dsn  || k.dusun === dsn) &&
      (!rtF  || k.rt === rtF) &&
      (!rwF  || k.rw === rwF) &&
      jiwaOk
    );
  });

  const pages = Math.ceil(filtered.length / KK_PER);
  const slice = filtered.slice((KKP-1)*KK_PER, KKP*KK_PER);

  document.getElementById('kk-tb').innerHTML = slice.length === 0
    ? `<tr><td colspan="6"><div class="empty"><div class="empty-icon">🏠</div><div class="empty-title">Belum ada data KK</div></div></td></tr>`
    : slice.map(k => `<tr>
        <td>${noKKLink(k.noKK, "font-family:'DM Mono',monospace;font-size:11px")}</td>
        <td>${getKepalaDisplay(k)}</td>
        <td>${k.dusun?'Dsn. '+k.dusun+' ':''} RT ${k.rt||'-'} RW ${k.rw||'-'}</td>
        <td><span class="badge badge-blue">${anggAktif(k.noKK)} Jiwa</span></td>
        <td><span class="badge ${k.status==='Aktif'?'badge-green':'badge-gray'}">${k.status}</span></td>
        <td><div style="display:flex;gap:4px">
          <button type="button" class="btn btn-sm btn-secondary" onclick='detailKK(${JSON.stringify(k.id)})'>Lihat</button>
          <button type="button" class="btn btn-sm btn-secondary" onclick='editKK(${JSON.stringify(k.id)})'>Edit</button>
          ${canDelete()
            ? `<button type="button" class="btn btn-sm btn-danger" onclick='confirmDel("kk", ${JSON.stringify(k.id)}, ${JSON.stringify('KK ' + (k.noKK || ''))})'>Hapus</button>`
            : `<button type="button" class="btn btn-sm btn-danger" disabled title="Hanya Admin yang dapat menghapus data" style="opacity:.45;cursor:not-allowed">Hapus</button>`}
        </div></td>
      </tr>`).join('');
  renderPag('kk-pag', KKP, pages, 'pagGoto_kk', filtered.length);
};
window.renderKK = renderKK;

export const detailKK = (id) => {
  const t = document.getElementById('md-detail-tag'); if(t) t.innerHTML = '';
  const box = document.getElementById('md-detail-box'); if(box) box.style.maxWidth = '640px';
  const k = S.kk.find(x => x.id === id); if(!k) return;
  const anggota = S.penduduk
    .filter(p => p.noKK === k.noKK)
    .sort((a,b) => (a.hubKK === 'Kepala Keluarga' ? -1 : b.hubKK === 'Kepala Keluarga' ? 1 : (a.namaLengkap||'').localeCompare(b.namaLengkap||'')));
  const anggotaAktif = anggota.filter(isPddkAktif);
  const anggotaHtml = anggota.length === 0
    ? `<div style="padding:10px;border:1px dashed var(--bg3);border-radius:8px;font-size:12px;color:var(--text3)">Belum ada anggota terdaftar pada KK ini.</div>`
    : `<div style="overflow:auto;border:1px solid var(--bg3);border-radius:8px">
        <table style="width:100%;border-collapse:collapse;font-size:12px">
          <thead>
            <tr style="background:var(--bg3)">
              <th style="text-align:left;padding:8px">NIK</th>
              <th style="text-align:left;padding:8px">Nama</th>
              <th style="text-align:left;padding:8px">Hub. KK</th>
              <th style="text-align:left;padding:8px">JK</th>
              <th style="text-align:left;padding:8px">Usia</th>
              <th style="text-align:left;padding:8px">Status</th>
            </tr>
          </thead>
          <tbody>
            ${anggota.map(p => {
              const usia = p.tanggalLahir ? Math.floor((Date.now() - new Date(p.tanggalLahir)) / 31557600000) : null;
              const usiaStr = usia !== null ? `${usia} th` : '-';
              const sts = p.statusPenduduk || 'Aktif';
              const stsBadge = sts === 'Aktif' ? 'badge-green' : 'badge-gray';
              return `<tr style="${!isPddkAktif(p)?'opacity:.55':''}">
              <td style="padding:8px">${withCopy(`<span style="font-family:'DM Mono',monospace;font-weight: 500;font-size:9.65px">${escapeHtml(p.nik||'-')}</span>`, p.nik)}</td>
              <td style="padding:8px">${namaLink('pddk', p.id, p.namaLengkap||'-')}</td>
              <td style="padding:8px">${escapeHtml(p.hubKK||'-')}</td>
              <td style="padding:8px">${p.jenisKelamin==='L'?'L':'P'}</td>
              <td style="padding:8px">${usiaStr}</td>
              <td style="padding:8px"><span class="badge ${stsBadge}">${sts}</span></td>
            </tr>`;}).join('')}
          </tbody>
        </table>
      </div>`;
  document.getElementById('md-detail-body').innerHTML = `
    <div class="kk-hero">
      <svg class="kk-hero-ic" viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <linearGradient id="kk-hero-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style="stop-color:var(--indigo);stop-opacity:1"/>
            <stop offset=".55" style="stop-color:var(--indigo);stop-opacity:.5"/>
            <stop offset="1" style="stop-color:var(--indigo);stop-opacity:.12"/>
          </linearGradient>
        </defs>
        <path d="M32 8L55 28V52a4 4 0 01-4 4H13a4 4 0 01-4-4V28Z" fill="url(#kk-hero-g)" stroke="url(#kk-hero-g)" stroke-width="4" stroke-linejoin="round"/>
        <circle cx="32" cy="27" r="3.4" fill="var(--bg2)" opacity=".9"/>
        <rect x="26" y="38" width="12" height="20" rx="3" fill="var(--bg2)"/>
      </svg>
      <div class="kk-hero-info">
        <div class="kk-hero-no">${withCopy(`<span>${escapeHtml(k.noKK||'-')}</span>`, k.noKK)}</div>
        <div class="kk-hero-name">${getKepalaDisplay(k)}</div>
      </div>
    </div>
    ${dr('Status', `<span class="badge ${k.status==='Aktif'?'badge-green':'badge-gray'}">${k.status||'-'}</span>`)}
    ${dr('Alamat', escapeHtml(k.alamat||'-'))}
    ${dr('Dusun / RT RW', `${escapeHtml(k.dusun||'-')} / ${escapeHtml(k.rt||'-')} / ${escapeHtml(k.rw||'-')}`)}
    ${dr('Jumlah Anggota Aktif', `<span class="badge badge-blue">${anggotaAktif.length} Jiwa</span>`)}
    <div style="margin-top:10px;padding-top:10px;border-top:2px solid var(--bg3)">
      <div style="font-size:10px;font-weight:900;color:var(--text3);letter-spacing:.06em;text-transform:uppercase;margin-bottom:8px">Anggota Keluarga</div>
      ${anggotaHtml}
    </div>`;
  document.getElementById('md-detail-title').textContent = 'Detail Kartu Keluarga';
  openMd('md-detail');
};
window.detailKK = detailKK;

export const saveKK = async () => {
  const id = gv('kk-id');
  const rt = normRtRw(gv('kk-rt'), true);
  const rw = normRtRw(gv('kk-rw'), true);
  const data = {noKK:gv('kk-nokk'),kepalaKeluarga:gvUp('kk-kepala'),dusun:gvUp('kk-dusun'),rt, rw, alamat:gvUp('kk-alamat'),status:gv('kk-status'),tanggalTerbit:gv('kk-tglterbit')};
  if(!data.noKK || !data.kepalaKeluarga) { toast('No. KK dan Kepala KK wajib diisi','warn'); return; }
  if(!data.rt || !data.rw || data.rt.length !== 3 || data.rw.length !== 3) { toast('RT dan RW wajib 3 digit (contoh: 001, 010, 016)','warn'); return; }
  // ── VALIDASI DUPLIKAT No. KK ─────────────────────
  if(!id) {
    const dupKK = S.kk.find(k => k.noKK === data.noKK);
    if(dupKK) {
      showDupModal('nokk', data.noKK, dupKK);
      return;
    }
  } else {
    // Saat edit: pastikan No. KK yang diubah tidak bentrok dengan KK lain
    const dupKK = S.kk.find(k => k.noKK === data.noKK && k.id !== id);
    if(dupKK) {
      showDupModal('nokk', data.noKK, dupKK);
      return;
    }
  }
  try {
    if(id) {
      await fbUpdate(`kk/${id}`, data); ups('kk',{id,...data}); addAct(`Update KK ${data.noKK}`);
      closeMd('md-kk'); renderKK(); toast('KK diperbarui');
    } else {
      const nid = await fbPush('kk', data); S.kk.push({id:nid,...data}); addAct(`Tambah KK ${data.noKK}`);

      // Otomatis buat data penduduk untuk Kepala Keluarga
      const pddkData = {
        nik: '', namaLengkap: data.kepalaKeluarga,
        noKK: data.noKK, hubKK: 'Kepala Keluarga',
        rt: data.rt, rw: data.rw, alamat: data.alamat,
        jenisKelamin: 'L', tempatLahir: '', tanggalLahir: '',
        agama: '', statusKawin: 'Kawin', pendidikan: '',
        pekerjaan: '', golonganDarah: '-',
        statusPenduduk: 'Aktif', asalDaerah: '',
        namaAyah: '', namaIbu: ''
      };
      const pid = await fbPush('penduduk', pddkData);
      S.penduduk.push({id: pid, ...pddkData});
      addAct(`Auto-tambah penduduk: ${data.kepalaKeluarga} (Kepala KK)`);

      closeMd('md-kk'); renderKK(); toast('KK ditambahkan & Kepala Keluarga otomatis masuk Data Penduduk — lengkapi NIK & data lainnya');
    }
  } catch(e) { toast('Gagal: '+e.message,'err'); }
};
window.saveKK = saveKK;

export const editKK = (id) => {
  const k = S.kk.find(x=>x.id===id); if(!k) return;
  sv('kk-id',id); sv('kk-nokk',k.noKK); sv('kk-kepala',k.kepalaKeluarga); sv('kk-dusun',k.dusun||'');
  sv('kk-rt',k.rt); sv('kk-rw',k.rw); sv('kk-alamat',k.alamat||''); sv('kk-tglterbit',k.tanggalTerbit||'');
  document.getElementById('kk-status').value = k.status||'Aktif';
  document.getElementById('md-kk-t').textContent = 'Edit Kartu Keluarga';
  openMd('md-kk');
};
window.editKK = editKK;
