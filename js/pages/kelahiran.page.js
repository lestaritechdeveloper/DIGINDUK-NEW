/* ========================================================
   DIGINDUK — DATA KELAHIRAN PAGE
   ======================================================== */

import { S, canDelete, EVENT_PAGE_SIZE, EVENT_MONTHS, EVENT_STATE } from '../state/store.js';
import { fbPush, fbUpdate } from '../services/firebase.service.js';
import { gv, gvUp, sv, selv, openMd, closeMd, toast, escapeHtml, dr, ups } from '../utils/dom.js';
import { fmtTgl, isPddkAktif, namaLink, noKKLink, withCopy, findPddkLinkByName, sortByDateAscending } from '../utils/formatters.js';
import { showDupModal } from '../utils/validation.js';
import { addAct } from './dashboard.page.js';
import { renderPag } from '../components/pagination.js';

export function renderEventPeriod(type, records, dateField) {
  const state = EVENT_STATE[type];
  const currentYear = new Date().getFullYear();
  const datedRecords = records.map(record => ({
    record,
    date: new Date(record[dateField]),
  })).filter(item => !Number.isNaN(item.date.getTime()));
  const dataYears = [...new Set(datedRecords.map(item => item.date.getFullYear()))].sort((a,b) => b-a);
  if(!state.ready) {
    state.year = dataYears.includes(currentYear) || !dataYears.length ? currentYear : dataYears[0];
    state.ready = true;
  } else if(!dataYears.includes(state.year) && state.year !== currentYear) {
    state.year = dataYears[0] || currentYear;
  }

  const yearRecords = datedRecords.filter(item => item.date.getFullYear() === state.year);
  const monthCounts = Array(12).fill(0);
  yearRecords.forEach(item => monthCounts[item.date.getMonth()]++);
  const latestMonth = yearRecords.reduce((latest, item) => Math.max(latest, item.date.getMonth() + 1), 0);
  const monthLimit = state.year === currentYear
    ? Math.max(new Date().getMonth() + 1, latestMonth)
    : 12;
  const years = [...new Set([currentYear, ...dataYears])].sort((a,b) => b-a);
  const yearLabel = `${type === 'lahir' ? 'lahir' : 'mati'}-year`;
  const periodEl = document.getElementById(`${type}-period`);

  if(periodEl) {
    const monthButtons = [{label:'Semua', month:0, count:yearRecords.length}];
    for(let month = 1; month <= monthLimit; month++) {
      monthButtons.push({label:EVENT_MONTHS[month-1], month, count:monthCounts[month-1]});
    }
    periodEl.innerHTML = `
      <div class="event-year-row">
        <span>Tahun</span>
        <select id="${yearLabel}" class="event-year-select" aria-label="Pilih tahun" onchange="setEventPeriod('${type}', this.value, null)">
          ${years.map(year => `<option value="${year}"${year===state.year?' selected':''}>${year}</option>`).join('')}
        </select>
        <span class="event-year-count">${yearRecords.length.toLocaleString('id-ID')}</span>
      </div>
      <div class="event-months" role="group" aria-label="Filter bulan">
        ${monthButtons.map(item => `<button type="button" class="event-month-btn${state.month===item.month?' active':''}" aria-pressed="${state.month===item.month}" onclick="setEventPeriod('${type}', null, ${item.month})">
          ${item.label}<span class="event-month-count">${item.count.toLocaleString('id-ID')}</span>
        </button>`).join('')}
      </div>`;
  }

  return yearRecords
    .filter(item => !state.month || item.date.getMonth() + 1 === state.month)
    .map(item => item.record);
}
window.renderEventPeriod = renderEventPeriod;

export const setEventPeriod = (type, year, month) => {
  const state = EVENT_STATE[type];
  if(!state) return;
  if(year !== null) state.year = Number(year);
  if(month !== null) state.month = Number(month);
  state.page = 1;
  if(type === 'lahir') renderLahir();
  else window.renderMati?.();
};
window.setEventPeriod = setEventPeriod;

export const renderLahir = (resetPage = false) => {
  const raw = gv('lahir-q');
  const t = raw.toLowerCase();
  const d = raw.replace(/\D/g,'');
  const periodList = renderEventPeriod('lahir', S.kelahiran, 'tanggalLahir');
  let list = !raw ? periodList : periodList.filter(k => {
    const kk = (k.noKK||'').replace(/\D/g,'');
    return [k.namaBayi,k.namaIbu,k.namaAyah].some(x => (x||'').toLowerCase().includes(t)) || (d.length >= 4 && kk.includes(d));
  });
  list = sortByDateAscending(list, 'tanggalLahir');
  const state = EVENT_STATE.lahir;
  if(resetPage) state.page = 1;
  const pages = Math.ceil(list.length / EVENT_PAGE_SIZE);
  if(state.page > pages) state.page = Math.max(1, pages);
  const currentPage = state.page;
  const pageList = list.slice((currentPage-1)*EVENT_PAGE_SIZE, currentPage*EVENT_PAGE_SIZE);
  document.getElementById('lahir-tb').innerHTML = list.length === 0
    ? `<tr><td colspan="9"><div class="empty"><div class="empty-icon">👶</div><div class="empty-title">${S.kelahiran.length===0?'Belum ada data kelahiran':'Tidak ada data yang cocok dengan pencarian'}</div></div></td></tr>`
    : pageList.map(k => `<tr>
        <td>${namaLink('lahir', k.id, k.namaBayi)}</td>
        <td><span class="badge ${k.jenisKelamin==='L'?'badge-blue':'badge-purple'}">${k.jenisKelamin==='L'?'L':'P'}</span></td>
        <td style="font-size:12px">${k.tanggalLahir?fmtTgl(k.tanggalLahir):'-'}</td>
        <td>${k.tempatLahir||'-'}</td><td>${findPddkLinkByName(k.namaIbu, k.noKK)}</td>
        <td style="color:var(--text3)">${findPddkLinkByName(k.namaAyah, k.noKK)}</td>
        <td>${noKKLink(k.noKK, "font-family:'DM Mono',monospace;font-size:11px;font-weight: 500")}</td>
        <td>${k.penolong||'-'}</td>
        <td><div style="display:flex;gap:3px">
          <button type="button" class="btn btn-sm btn-secondary" onclick='detailLahir(${JSON.stringify(k.id)})'>Lihat</button>
          <button type="button" class="btn btn-sm btn-secondary" onclick='editLahir(${JSON.stringify(k.id)})'>Edit</button>
          ${canDelete()
            ? `<button type="button" class="btn btn-sm btn-danger" onclick='confirmDel("kelahiran", ${JSON.stringify(k.id)}, ${JSON.stringify(k.namaBayi)})'>Hapus</button>`
            : `<button type="button" class="btn btn-sm btn-danger" disabled title="Hanya Admin yang dapat menghapus data" style="opacity:.45;cursor:not-allowed">Hapus</button>`}
        </div></td>
      </tr>`).join('');
  renderPag('lahir-pag', currentPage, pages, 'pagGoto_lahir', list.length);
};
window.renderLahir = renderLahir;

export const pagGoto_lahir = page => { EVENT_STATE.lahir.page = page; renderLahir(); };
window.pagGoto_lahir = pagGoto_lahir;

export const saveLahir = async () => {
  window.syncLahirOrtuByKK();
  const id = gv('lahir-id');
  const data = {namaBayi:gvUp('lahir-nama'),jenisKelamin:gv('lahir-jk'),tanggalLahir:gv('lahir-tgl'),tempatLahir:gvUp('lahir-tmpat'),namaIbu:gvUp('lahir-ibu'),namaAyah:gvUp('lahir-ayah'),noKK:gv('lahir-nokk'),penolong:gv('lahir-penolong'),beratLahir:gv('lahir-berat'),panjangLahir:gv('lahir-pjg')};
  if(!data.namaBayi || !data.tanggalLahir || !data.namaIbu) { toast('Nama bayi, tanggal, ibu wajib','warn'); return; }
  if(!data.noKK) { toast('No. KK orang tua wajib diisi','warn'); return; }
  const kkOrtu = S.kk.find(k => k.noKK === data.noKK);
  if(!kkOrtu) { toast('No. KK orang tua tidak ditemukan di data Kartu Keluarga','warn'); return; }
  const anggotaKkOrtu = S.penduduk.filter(p => (p.noKK||'') === data.noKK);
  const ibuKandung = anggotaKkOrtu.find(p => p.hubKK === 'Istri') || null;
  const agamaBayi = ibuKandung?.agama || 'Islam';
  const rtOrtu = kkOrtu.rt || '';
  const rwOrtu = kkOrtu.rw || '';
  const alamatOrtu = kkOrtu.alamat || '';

  // MODE EDIT — hanya update data kelahiran, TIDAK buat penduduk baru
  if(id) {
    try {
      await fbUpdate(`kelahiran/${id}`, data); ups('kelahiran',{id,...data});
      // Update nama bayi di data penduduk jika ada referensi
      const rec = S.kelahiran.find(x=>x.id===id);
      if(rec?.pendudukId) {
        const pRec = S.penduduk.find(x=>x.id===rec.pendudukId);
        if(pRec) {
          const updPddk = {
            namaLengkap:data.namaBayi,tanggalLahir:data.tanggalLahir,tempatLahir:data.tempatLahir,jenisKelamin:data.jenisKelamin,
            noKK:data.noKK, rt:rtOrtu, rw:rwOrtu, alamat:alamatOrtu, hubKK:'Anak',
            agama:agamaBayi, statusKawin:'Belum Kawin', pendidikan:'Tidak/Belum Sekolah', pekerjaan:'Belum / Tidak Bekerja',
            namaAyah:data.namaAyah||'', namaIbu:data.namaIbu||''
          };
          await fbUpdate(`penduduk/${rec.pendudukId}`, updPddk);
          Object.assign(pRec, updPddk);
        }
      }
      addAct(`Edit kelahiran: ${data.namaBayi}`);
      closeMd('md-lahir'); renderLahir(); toast('Data kelahiran diperbarui');
    } catch(e) { toast('Gagal: '+e.message,'err'); }
    return;
  }

  // MODE TAMBAH BARU — buat penduduk otomatis
  let nikBayi = gv('lahir-nik').replace(/\D/g,'');
  if(nikBayi) {
    if(nikBayi.length !== 16) { toast('NIK bayi harus 16 digit','warn'); return; }
    if(S.penduduk.some(p => p.nik === nikBayi)) { toast('NIK sudah ada di data penduduk','warn'); return; }
  } else {
    let g;
    do { g = ('9999' + String(Date.now()) + String(Math.floor(Math.random()*1e6))).replace(/\D/g,''); } while(g.length < 16);
    nikBayi = g.slice(-16).padStart(16,'0');
    while(S.penduduk.some(p => p.nik === nikBayi)) {
      g = ('9999' + String(Date.now()) + String(Math.floor(Math.random()*1e6))).replace(/\D/g,'');
      nikBayi = g.slice(-16).padStart(16,'0');
    }
  }
  try {
    const nid = await fbPush('kelahiran', data);
    const kelRec = {id:nid,...data};
    S.kelahiran.push(kelRec);
    const pddkData = {
      nik:nikBayi,namaLengkap:data.namaBayi,noKK:data.noKK,rt:rtOrtu,rw:rwOrtu,alamat:alamatOrtu,hubKK:'Anak',jenisKelamin:data.jenisKelamin,
      tempatLahir:data.tempatLahir||'',tanggalLahir:data.tanggalLahir,agama:agamaBayi,statusKawin:'Belum Kawin',
      pendidikan:'Tidak/Belum Sekolah',pekerjaan:'Belum / Tidak Bekerja',golonganDarah:'-',statusPenduduk:'Aktif',asalDaerah:'',
      namaAyah:data.namaAyah||'',namaIbu:data.namaIbu||''
    };
    const pid = await fbPush('penduduk', pddkData);
    await fbUpdate(`kelahiran/${nid}`, {pendudukId:pid, nikBayi, snapshotPenduduk:{...pddkData}});
    kelRec.pendudukId = pid;
    kelRec.nikBayi = nikBayi;
    kelRec.snapshotPenduduk = {...pddkData};
    S.penduduk.push({id:pid,...pddkData});
    addAct(`Kelahiran: ${data.namaBayi} → Data Penduduk`);
    closeMd('md-lahir'); renderLahir(); renderPddk(); renderDash();
    toast('Kelahiran tersimpan; bayi otomatis masuk Data Penduduk');
  } catch(e) { toast('Gagal: '+e.message,'err'); }
};
window.saveLahir = saveLahir;

export const syncLahirOrtuByKK = () => {
  const noKK = gv('lahir-nokk');
  if(!noKK) return;
  const kkDigits = noKK.replace(/\D/g,'');
  const anggota = S.penduduk.filter(p => ((p.noKK||'').replace(/\D/g,'')) === kkDigits);
  const ayah = anggota.find(p => p.hubKK === 'Kepala Keluarga');
  const ibu = anggota.find(p => p.hubKK === 'Istri');
  if(ayah && ibu) {
    sv('lahir-ayah', ayah.namaLengkap || '');
    sv('lahir-ibu', ibu.namaLengkap || '');
  }
};
window.syncLahirOrtuByKK = syncLahirOrtuByKK;

export const editLahir = (id) => {
  const k = S.kelahiran.find(x=>x.id===id); if(!k) return;
  sv('lahir-id',id); sv('lahir-nama',k.namaBayi); selv('lahir-jk',k.jenisKelamin);
  sv('lahir-tgl',k.tanggalLahir||''); sv('lahir-tmpat',k.tempatLahir||'');
  sv('lahir-ibu',k.namaIbu||''); sv('lahir-ayah',k.namaAyah||'');
  sv('lahir-nik',''); sv('lahir-nokk',k.noKK||''); selv('lahir-penolong',k.penolong||'Dokter');
  window.syncLahirOrtuByKK();
  sv('lahir-berat',k.beratLahir||''); sv('lahir-pjg',k.panjangLahir||'');
  document.querySelector('#md-lahir .md-title').textContent = 'Edit Data Kelahiran';
  openMd('md-lahir');
};
window.editLahir = editLahir;

export const detailLahir = (id) => {
  const t = document.getElementById('md-detail-tag'); if(t) t.innerHTML = '';
  const box = document.getElementById('md-detail-box'); if(box) box.style.maxWidth = '460px';
  const k = S.kelahiran.find(x=>x.id===id); if(!k) return;
  const bayiLink = k.pendudukId ? namaLink('pddk', k.pendudukId, k.namaBayi) : namaLink('lahir', k.id, k.namaBayi);
  document.getElementById('md-detail-body').innerHTML = `
    <div style="text-align:center;margin-bottom:14px">
      <div style="width:52px;height:52px;border-radius:50%;background:${k.jenisKelamin==='L'?'var(--blue-xs)':'var(--purple-xs)'};display:flex;align-items:center;justify-content:center;font-size:28px;margin:0 auto 8px">👶</div>
      <div style="font-size:16px;font-weight:900">${bayiLink}</div>
      <div style="font-size:11px;color:var(--text3)">${k.jenisKelamin==='L'?'Laki-laki':'Perempuan'}</div>
    </div>
    ${dr('Tgl. Lahir',k.tanggalLahir?fmtTgl(k.tanggalLahir):'-')}
    ${dr('Tempat Lahir',escapeHtml(k.tempatLahir||'-'))}
    ${dr('Nama Ibu',findPddkLinkByName(k.namaIbu, k.noKK))}
    ${dr('Nama Ayah',findPddkLinkByName(k.namaAyah, k.noKK))}
    ${dr('No. KK',noKKLink(k.noKK))}
    ${dr('Penolong',k.penolong||'-')}
    ${k.beratLahir?dr('Berat Lahir',k.beratLahir+' gram'):''}
    ${k.panjangLahir?dr('Panjang Lahir',k.panjangLahir+' cm'):''}
    ${k.pendudukId?dr('Ref. Penduduk','<span class="badge badge-green">Terdaftar</span>'):''}`;
  document.getElementById('md-detail-title').textContent='Detail Kelahiran';
  openMd('md-detail');
};
window.detailLahir = detailLahir;
