/* ========================================================
   DIGINDUK — BACKUP & RESTORE SERVICE
   ======================================================== */

import { S, canDelete } from '../state/store.js';
import { fbSet, fbRemove, fbGet } from './firebase.service.js';
import { toast, openMd, closeMd, escapeHtml } from '../utils/dom.js';
import { addAct } from '../pages/dashboard.page.js';

export const renderBackup = () => {
  const total = S.penduduk.length+S.kk.length+S.sementara.length+S.kelahiran.length+S.kematian.length+S.mobilitas.length;
  document.getElementById('fb-status-detail').innerHTML = `
    ${dr('Project ID','diginduk-fix')}
    ${dr('Database URL','asia-southeast1.firebasedatabase.app')}
    ${dr('Status','<span class="badge badge-green">Terhubung</span>')}
    ${dr('Total Record',`${total} record`)}
    ${dr('Penduduk',`${S.penduduk.length}`)}${dr('KK',`${S.kk.length}`)}
    ${dr('Kelahiran',`${S.kelahiran.length}`)}${dr('Kematian',`${S.kematian.length}`)}
    ${dr('Mobilitas',`${S.mobilitas.length}`)}${dr('Pengguna',`${S.users.length}`)}`;
};
window.renderBackup = renderBackup;

export const exportData = (type) => {
  const data = type==='all'
    ? {kk:S.kk,penduduk:S.penduduk,sementara:S.sementara,kelahiran:S.kelahiran,kematian:S.kematian,mobilitas:S.mobilitas,exportedAt:new Date().toISOString(),version:'3.0'}
    : {[type]:S[type],exportedAt:new Date().toISOString()};
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob); const a=document.createElement('a');
  a.href=url; a.download=`diginduk_${type}_${new Date().toISOString().split('T')[0]}.json`;
  a.click(); URL.revokeObjectURL(url); toast('Data berhasil diexport');
};
window.exportData = exportData;

export const importData = async (e) => {
  const file=e.target.files[0]; if(!file) return;
  try {
    const text=await file.text(); const data=JSON.parse(text); let count=0;
    for(const key of ['kk','penduduk','sementara','kelahiran','kematian','mobilitas']) {
      if(data[key]&&Array.isArray(data[key])) {
        for(const item of data[key]) { const {id,_ts,...rest}=item; await fbPush(key,rest); count++; }
      }
    }
    await Promise.all(['kk','penduduk','sementara','kelahiran','kematian','mobilitas'].map(loadCol));
    toast(`Import berhasil: ${count} record`); addAct(`Import: ${count} record`);
  } catch(e) { toast('Gagal import: '+e.message,'err'); }
  e.target.value='';
};
window.importData = importData;

export const confirmDel = (col, id, label) => {
  if(!canDelete()) { toast('Hanya Admin yang dapat menghapus data.', 'warn'); return; }
  const body = document.getElementById('confirm-body');
  const msg = document.getElementById('confirm-msg');
  if(body) body.classList.remove('confirm-danger');
  if(col === 'kelahiran' || col === 'kematian' || col === 'mobilitas') {
    if(body) body.classList.add('confirm-danger');
    msg.innerHTML = `<strong style="font-size:15px;color:#d70015">PERINGATAN KERAS</strong><br><br>Hapus "${escapeHtml(label)}"?<br><span style="color:#d70015;font-weight:800">Tindakan ini akan mempengaruhi Data Penduduk secara otomatis.</span>`;
  } else {
    msg.textContent = `Hapus "${label}"?`;
  }
  document.getElementById('confirm-ok').onclick = () => delRec(col, id);
  openMd('md-confirm');
};
window.confirmDel = confirmDel;

export const delRec = async (col, id) => {
  if(!canDelete()) { toast('Hanya Admin yang dapat menghapus data.', 'warn'); closeMd('md-confirm'); return; }
  let skipMainRemove = false;
  try {
    if(col === 'kelahiran') {
      const rec = S.kelahiran.find(x => x.id === id);
      let removedPenduduk = null;
      if(rec?.pendudukId) {
        const pById = S.penduduk.find(x => x.id === rec.pendudukId);
        if(pById) removedPenduduk = pById;
        try { await fbRemove(`penduduk/${rec.pendudukId}`); } catch(_) {}
        S.penduduk = S.penduduk.filter(x => x.id !== rec.pendudukId);
      }
      // Fallback: jika pendudukId sudah berubah/hilang (mis. sempat mati lalu restore), cari berdasarkan identitas bayi.
      const byNik = rec?.nikBayi ? S.penduduk.find(x => x.nik === rec.nikBayi) : null;
      const bySig = S.penduduk.find(x =>
        (x.namaLengkap||'') === (rec?.namaBayi||'') &&
        (x.tanggalLahir||'') === (rec?.tanggalLahir||'') &&
        (x.noKK||'') === (rec?.noKK||'')
      );
      const target = byNik || bySig;
      if(target) {
        removedPenduduk = target;
        try { await fbRemove(`penduduk/${target.id}`); } catch(_) {}
        S.penduduk = S.penduduk.filter(x => x.id !== target.id);
      }
      // Karena kematian bersumber dari Data Penduduk, jika kelahiran sumber dihapus maka kematian terkait juga harus terhapus.
      const nikSet = new Set([
        rec?.nikBayi || '',
        rec?.snapshotPenduduk?.nik || '',
        removedPenduduk?.nik || ''
      ].filter(Boolean));
      const sumberIdSet = new Set([
        rec?.pendudukId || '',
        removedPenduduk?.id || ''
      ].filter(Boolean));
      const kematianTerkait = S.kematian.filter(k =>
        (k.sumberPendudukId && sumberIdSet.has(k.sumberPendudukId)) ||
        (k.nik && nikSet.has(k.nik))
      );
      for(const km of kematianTerkait) {
        try { await fbRemove(`kematian/${km.id}`); } catch(_) {}
      }
      if(kematianTerkait.length) {
        const delIds = new Set(kematianTerkait.map(k => k.id));
        S.kematian = S.kematian.filter(k => !delIds.has(k.id));
      }
    }
    if(col === 'kematian') {
      const rec = S.kematian.find(x => x.id === id);
      const snap = rec?.snapshotPenduduk;
      const existing = snap?.nik ? S.penduduk.find(x => x.nik === snap.nik) : null;
      if(existing && existing.statusPenduduk === 'Meninggal') {
        const restore = { statusPenduduk: 'Aktif', statusKawin: snap.statusKawin || existing.statusKawin };
        await fbUpdate(`penduduk/${existing.id}`, restore);
        Object.assign(existing, restore);
      } else if(snap?.nik && !existing) {
        const {id:_sid, ...pRest} = snap;
        const pid = await fbPush('penduduk', pRest);
        S.penduduk.push({id:pid, ...pRest});
      }
    }
    if(col === 'mobilitas') {
      const rec = S.mobilitas.find(x => x.id === id);
      if(rec?.jenis === 'masuk') {
        const lid = rec.kelompokMasukId || rec.id;
        const group = S.mobilitas.filter(m => m.jenis==='masuk' && (m.kelompokMasukId === lid || m.id === lid));
        const groupIds = new Set(group.map(g => g.id));
        const nikSet = new Set(group.map(g => g.nik).filter(Boolean));
        const kkT = group[0]?.kkTarget || rec.kkTarget || '';
        const removedPendudukIds = new Set();
        const pendToDel = S.penduduk.filter(p =>
          (p.kelompokMasukId && p.kelompokMasukId === lid) ||
          (p.sumberMobilitasId && groupIds.has(p.sumberMobilitasId)) ||
          (nikSet.has(p.nik) && (p.sumberData === 'Pindah Masuk' || p.sumberMobilitasId) && (!kkT || (p.noKK||'') === kkT))
        );
        for(const p of pendToDel) {
          removedPendudukIds.add(p.id);
          try { await fbRemove(`penduduk/${p.id}`); } catch(_) {}
        }
        S.penduduk = S.penduduk.filter(p => !removedPendudukIds.has(p.id));
        const keluarTurunan = S.mobilitas.filter(m =>
          m.jenis === 'keluar' && (
            (m.sumberMobilitasMasukId && (m.sumberMobilitasMasukId === lid || groupIds.has(m.sumberMobilitasMasukId))) ||
            (m.sumberPendudukId && removedPendudukIds.has(m.sumberPendudukId)) ||
            (m.nik && nikSet.has(m.nik))
          )
        );
        for(const mk of keluarTurunan) {
          try { await fbRemove(`mobilitas/${mk.id}`); } catch(_) {}
        }
        if(keluarTurunan.length) {
          const delMobIds = new Set(keluarTurunan.map(m => m.id));
          S.mobilitas = S.mobilitas.filter(m => !delMobIds.has(m.id));
        }
        const autoKk = group.find(g => g.autoCreatedKKId)?.autoCreatedKKId || rec.autoCreatedKKId;
        for(const g of group) {
          try { await fbRemove(`mobilitas/${g.id}`); } catch(_) {}
        }
        S.mobilitas = S.mobilitas.filter(m => !groupIds.has(m.id));
        if(autoKk && kkT) {
          const hasMember = S.penduduk.some(x => (x.noKK||'') === kkT && isPddkAktif(x));
          if(!hasMember) {
            try { await fbRemove(`kk/${autoKk}`); } catch(_) {}
            S.kk = S.kk.filter(x => x.id !== autoKk);
          }
        }
        skipMainRemove = true;
      } else if(rec?.jenis === 'keluar') {
        const snap = rec.snapshotPenduduk;
        const pid = rec.sumberPendudukId;
        const existing = (pid && S.penduduk.find(x => x.id === pid)) || (snap?.nik && S.penduduk.find(x => x.nik === snap.nik));
        if(existing && existing.statusPenduduk === 'Pindah') {
          await fbUpdate(`penduduk/${existing.id}`, { statusPenduduk: 'Aktif' });
          existing.statusPenduduk = 'Aktif';
        } else if(snap?.nik && !existing) {
          const {id:_sid, ...pRest} = snap;
          const newPid = await fbPush('penduduk', { ...pRest, statusPenduduk: 'Aktif' });
          S.penduduk.push({id:newPid, ...pRest, statusPenduduk: 'Aktif'});
        }
      }
    }
    if(!skipMainRemove) {
      await fbRemove(`${col}/${id}`);
      S[col] = S[col].filter(x => x.id !== id);
    }
    addAct(`Hapus data`); closeMd('md-confirm'); toast('Dihapus');
    const pg = document.querySelector('.page.active')?.id?.replace('page-','');
    const fn = {kk:renderKK,penduduk:renderPddk,sementara:renderSem,kelahiran:renderLahir,kematian:renderMati,mobilitas:renderMob,users:renderUsers,dashboard:renderDash};
    if(fn[pg]) fn[pg]();
    if(col === 'kelahiran') renderPddk();
    if(col === 'kematian' || col === 'mobilitas') renderKK();
    renderDash();
  } catch(e) { toast('Gagal hapus: '+e.message,'err'); }
};
window.delRec = delRec;
