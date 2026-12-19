/* ========================================================
   DIGINDUK — FIREBASE DATABASE SERVICES
   ======================================================== */

import { db, dbRef, get, set, push, update, remove, onValue } from '../config/firebase.js';
import { S } from '../state/store.js';
import { toast, openMd, closeMd } from '../utils/dom.js';

export function fbStatus(ok) {
  const dot = document.getElementById('fb-dot'); const txt = document.getElementById('fb-txt');
  dot.className = 'fb-dot ' + (ok ? 'on' : 'spin');
  txt.textContent = ok ? 'Database Terhubung' : 'Menghubungkan...';
  const h = document.getElementById('l-hint');
  if(h) { h.textContent = ok ? '✅ Database terhubung' : '⚠️ Menghubungkan...'; h.style.color = ok ? 'rgba(52,199,89,.9)' : 'rgba(255,200,80,.9)'; }
}
window.fbStatus = fbStatus;

export async function fbGet(path) {
  const snap = await get(dbRef(path));
  return snap.exists() ? snap.val() : null;
}
window.fbGet = fbGet;

export async function fbPush(path, data) {
  data._ts = Date.now();
  const r = await push(dbRef(path), data);
  return r.key;
}
window.fbPush = fbPush;

export async function fbSet(path, data) {
  data._ts = Date.now();
  await set(dbRef(path), data);
}
window.fbSet = fbSet;

export async function fbUpdate(path, data) {
  data._ts = Date.now();
  await update(dbRef(path), data);
}
window.fbUpdate = fbUpdate;

export async function fbRemove(path) {
  await remove(dbRef(path));
}
window.fbRemove = fbRemove;

export function toArr(obj) {
  if(!obj) return [];
  return Object.entries(obj).map(([id, val]) => ({id, ...val}));
}
window.toArr = toArr;

export async function loadCol(name) {
  try {
    const val = await fbGet(name);
    S[name] = toArr(val);
    // Re-render active page as soon as its data collection arrives
    const activePage = document.querySelector('.page.active');
    if(activePage) {
      const pageId = activePage.id.replace('page-', '');
      if(name === 'penduduk' && pageId === 'penduduk' && typeof window.renderPddk === 'function') {
        window.renderPddk();
      } else if(name === 'kk' && pageId === 'kk' && typeof window.renderKK === 'function') {
        window.renderKK();
      } else if(name === 'sementara' && pageId === 'sementara' && typeof window.renderSem === 'function') {
        window.renderSem();
      }
    }
  } catch(e) { console.warn('Load fail:', name, e.message); }
}
window.loadCol = loadCol;

export async function initApp() {
  fbStatus(false);
  try {
    await Promise.all(['kk','penduduk','sementara','kelahiran','kematian','mobilitas','users'].map(loadCol));

    // Seed admin user if empty
    if(S.users.length === 0) {
      const uid = await fbPush('users', {username:'admin',password:'admin123',nama:'Administrator',jabatan:'Developer Sistem',role:'admin',status:'aktif'});
      S.users.push({id:uid,username:'admin',password:'admin123',nama:'Administrator',jabatan:'Developer Sistem',role:'admin',status:'aktif'});
    }

    // Seed sample data if penduduk empty
    if(S.penduduk.length === 0) {
      await seedSampleData();
    }

    fbStatus(true);
    toast('Database terhubung & data dimuat','ok');
    if(window.CU) {
      const activePage = document.querySelector('.page.active');
      const pageId = activePage ? activePage.id.replace('page-', '') : 'dashboard';
      const fnMap = {
        dashboard: window.renderDash,
        kk: window.renderKK,
        penduduk: window.renderPddk,
        sementara: window.renderSem,
        kelahiran: window.renderLahir,
        kematian: window.renderMati,
        mobilitas: window.renderMob,
        laporan: window.initLaporan,
        users: window.renderUsers,
        backup: window.renderBackup
      };
      if(typeof fnMap[pageId] === 'function') {
        fnMap[pageId]();
      } else if(typeof window.renderDash === 'function') {
        window.renderDash();
      }
    }

  } catch(e) {
    console.error('Firebase init error:', e);
    fbStatus(false);
    toast('Firebase gagal terhubung. Login dengan akun lokal.','warn');
    const h = document.getElementById('l-hint');
    if(h) { h.textContent = '⚠️ Offline — login tetap bisa (akun lokal)'; h.style.color='rgba(255,200,80,.9)'; }
  }
}
window.initApp = initApp;

export async function seedSampleData() {
  const names = [
    {nama:'Budi Santoso',jk:'L',tgl:'1985-03-15',agama:'Islam',pekerjaan:'Petani',pendidikan:'SD/Sederajat',kawin:'Kawin'},
    {nama:'Siti Rahayu',jk:'P',tgl:'1988-07-22',agama:'Islam',pekerjaan:'Ibu Rumah Tangga',pendidikan:'SMP/Sederajat',kawin:'Kawin'},
    {nama:'Ahmad Fauzi',jk:'L',tgl:'2010-01-08',agama:'Islam',pekerjaan:'-',pendidikan:'SD/Sederajat',kawin:'Belum Kawin'},
    {nama:'Dewi Lestari',jk:'P',tgl:'2012-09-30',agama:'Islam',pekerjaan:'-',pendidikan:'SD/Sederajat',kawin:'Belum Kawin'},
    {nama:'Hendra Wijaya',jk:'L',tgl:'1975-06-11',agama:'Islam',pekerjaan:'Wiraswasta',pendidikan:'SMA/Sederajat',kawin:'Kawin'},
    {nama:'Rina Kartika',jk:'P',tgl:'1979-12-03',agama:'Islam',pekerjaan:'Pedagang',pendidikan:'SMA/Sederajat',kawin:'Kawin'},
    {nama:'Rizky Pratama',jk:'L',tgl:'2001-05-18',agama:'Islam',pekerjaan:'Pelajar',pendidikan:'SMA/Sederajat',kawin:'Belum Kawin'},
    {nama:'Nurul Hidayah',jk:'P',tgl:'1960-02-25',agama:'Islam',pekerjaan:'Petani',pendidikan:'SD/Sederajat',kawin:'Kawin'},
    {nama:'Sugeng Prayitno',jk:'L',tgl:'1955-08-14',agama:'Islam',pekerjaan:'Pensiunan',pendidikan:'SMP/Sederajat',kawin:'Kawin'},
    {nama:'Yuli Setiawati',jk:'P',tgl:'1992-04-07',agama:'Islam',pekerjaan:'Guru',pendidikan:'S1/D4',kawin:'Kawin'},
    {nama:'Fajar Nugroho',jk:'L',tgl:'1995-11-20',agama:'Kristen',pekerjaan:'Karyawan Swasta',pendidikan:'D1/D2/D3',kawin:'Belum Kawin'},
    {nama:'Mariani',jk:'P',tgl:'1968-03-01',agama:'Islam',pekerjaan:'Petani',pendidikan:'Tidak/Belum Sekolah',kawin:'Cerai Mati'},
  ];
  const kkData = [
    {noKK:'3301010101010001',kepalaKeluarga:'Budi Santoso',dusun:'Dusun Tengah',rt:'001',rw:'001',alamat:'Jl. Mawar No. 1',status:'Aktif'},
    {noKK:'3301010101010002',kepalaKeluarga:'Hendra Wijaya',dusun:'Dusun Barat',rt:'002',rw:'001',alamat:'Jl. Melati No. 5',status:'Aktif'},
    {noKK:'3301010101010003',kepalaKeluarga:'Sugeng Prayitno',dusun:'Dusun Timur',rt:'001',rw:'002',alamat:'Jl. Dahlia No. 3',status:'Aktif'},
  ];
  const nokks = ['3301010101010001','3301010101010001','3301010101010001','3301010101010001','3301010101010002','3301010101010002','3301010101010002','3301010101010003','3301010101010003','3301010101010003','3301010101010002','3301010101010003'];
  const hubkks = ['Kepala Keluarga','Istri','Anak','Anak','Kepala Keluarga','Istri','Anak','Kepala Keluarga','Istri','Anak','Lainnya','Lainnya'];

  for(const k of kkData) {
    const kid = await fbPush('kk', k); S.kk.push({id:kid,...k});
  }
  for(let i=0; i<names.length; i++) {
    const p = {...names[i],nik:`330101${String(i+1).padStart(10,'0')}`,noKK:nokks[i],hubKK:hubkks[i],tempatLahir:'Magelang',golonganDarah:'O',statusPenduduk:'Aktif',asalDaerah:''};
    const pid = await fbPush('penduduk', p); S.penduduk.push({id:pid,...p});
  }
  // Sample kelahiran
  const lb = await fbPush('kelahiran',{namaBayi:'Bayi Budi',jenisKelamin:'L',tanggalLahir:'2024-06-15',tempatLahir:'Puskesmas Desa',namaIbu:'Siti Rahayu',namaAyah:'Budi Santoso',noKK:'3301010101010001',penolong:'Bidan',beratLahir:'3100',panjangLahir:'49'});
  S.kelahiran.push({id:lb,namaBayi:'Bayi Budi',jenisKelamin:'L',tanggalLahir:'2024-06-15',tempatLahir:'Puskesmas Desa',namaIbu:'Siti Rahayu',namaAyah:'Budi Santoso',noKK:'3301010101010001',penolong:'Bidan'});
  toast('Data sample berhasil dimuat','ok');
}
window.seedSampleData = seedSampleData;
