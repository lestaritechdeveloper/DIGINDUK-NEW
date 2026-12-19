/* ========================================================
   DIGINDUK — STATE STORE & APPLICATION CONSTANTS
   ======================================================== */

export const S = {kk:[],penduduk:[],sementara:[],kelahiran:[],kematian:[],mobilitas:[],users:[],activity:[]};
window.S = S;

export const PEKERJAAN_LIST = [
  'Belum / Tidak Bekerja','Mengurus Rumah Tangga','Pelajar / Mahasiswa','Pensiunan','Pegawai Negeri Sipil','Tentara Nasional Indonesia','Kepolisian RI','Perdagangan','Petani / Pekebun','Peternak','Nelayan / Perikanan','Industri','Konstruksi','Transportasi','Karyawan Swasta','Karyawan BUMN','Karyawan BUMD','Karyawan Honorer','Buruh Harian Lepas','Buruh Tani / Perkebunan','Buruh Nelayan / Perikanan','Buruh Peternakan','Pembantu Rumah Tangga','Tukang Cukur','Tukang Listrik','Tukang Batu','Tukang Kayu','Tukang Sol Sepatu','Tukang Las / Pandai Besi','Tukang Jahit','Penata Rambut','Penata Rias','Penata Busana','Mekanik','Tukang Gigi','Seniman','Tabib','Paraji','Perancang Busana','Penterjemah','Imam Masjid','Pendeta','Pastur','Wartawan','Ustadz / Mubaligh','Juru Masak','Promotor Acara','Anggota DPR-RI','Anggota DPD','Anggota BPK','Presiden','Wakil Presiden','Anggota Mahkamah Konstitusi','Anggota Kabinet / Kementerian','Duta Besar','Gubernur','Wakil Gubernur','Bupati','Wakil Bupati','Walikota','Wakil Walikota','Anggota DPRD Propinsi','Anggota DPRD Kabupaten / Kota','Dosen','Guru','Pilot','Pengacara','Notaris','Arsitek','Akuntan','Konsultan','Dokter','Bidan','Perawat','Apoteker','Psikiater / Psikolog','Penyiar Televisi','Penyiar Radio','Pelaut','Peneliti','Sopir','Pialang','Paranormal','Pedagang','Perangkat Desa','Kepala Desa','Biarawati','Wiraswasta','Anggota Lembaga Tinggi','Artis','Atlit','Cheff','Manajer','Tenaga Tata Usaha','Operator','Pekerja Pengolahan, Kerajinan','Teknisi','Asisten Ahli','Lainnya'
];
export const PEKERJAAN_SET = new Set(PEKERJAAN_LIST);
window.PEKERJAAN_LIST = PEKERJAAN_LIST;
window.PEKERJAAN_SET = PEKERJAAN_SET;

export const saveSession = u => { try{localStorage.setItem('dn_u',JSON.stringify({id:u.id,username:u.username,nama:u.nama,jabatan:u.jabatan,role:u.role}));}catch(e){} };
export const loadSession = () => { try{return JSON.parse(localStorage.getItem('dn_u'));}catch(e){return null;} };
export const clearSession = () => { try{localStorage.removeItem('dn_u');}catch(e){} };
window.saveSession = saveSession;
window.loadSession = loadSession;
window.clearSession = clearSession;

export let CU = null;
export const getCU = () => CU;
export const setCU = u => { CU = u; window.CU = u; };
window.CU = CU;

export const canDelete = () => !!(CU && CU.role === 'admin');
window.canDelete = canDelete;

export let mobTab = null;
export const getMobTab = () => mobTab;
export const setMobTab = t => { mobTab = t; window.mobTab = t; };
window.mobTab = mobTab;

export const MOB_PER = 12;
export const MOB_PAGE = {semua:1, masuk:1, keluar:1};
window.MOB_PER = MOB_PER;
window.MOB_PAGE = MOB_PAGE;

export let semGroup = null;
export const getSemGroup = () => semGroup;
export const setSemGroup = g => { semGroup = g; window.semGroup = g; };
window.semGroup = semGroup;

export const SEM_PAGE_SIZE = 12;
export const SEM_PAGE = {kost_sendiri:1, kontrak_keluarga:1};
window.SEM_PAGE_SIZE = SEM_PAGE_SIZE;
window.SEM_PAGE = SEM_PAGE;

export const EVENT_PAGE_SIZE = 12;
export const EVENT_MONTHS = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
export const EVENT_STATE = {
  lahir: {year:new Date().getFullYear(), month:0, page:1},
  mati: {year:new Date().getFullYear(), month:0, page:1},
};
window.EVENT_PAGE_SIZE = EVENT_PAGE_SIZE;
window.EVENT_MONTHS = EVENT_MONTHS;
window.EVENT_STATE = EVENT_STATE;

export let KKP = 1;
export const KK_PER = 12;
export const getKKP = () => KKP;
export const setKKP = p => { KKP = p; window.KKP = p; };
window.KKP = KKP;
window.KK_PER = KK_PER;

export let PP = 1;
export const PP_PER = 12;
export const getPP = () => PP;
export const setPP = p => { PP = p; window.PP = p; };
window.PP = PP;
window.PP_PER = PP_PER;

export const PDDK_F = {
  q: '',
  rw: '',
  rt: '',
  jk: '',
  gol_darah: '',
  agama: '',
  status_kawin: '',
  shdk: '',
  pekerjaan: '',
  disabilitas: '',
  status_keberadaan: '',
  usia_preset: '',
  usiaTanggal: ''
};
window.PDDK_F = PDDK_F;

export const PAGE_NAMES = {
  dashboard: 'Dashboard',
  kk: 'Data Kartu Keluarga',
  penduduk: 'Data Penduduk',
  sementara: 'Penduduk Sementara',
  kelahiran: 'Data Kelahiran',
  kematian: 'Data Kematian',
  mobilitas: 'Mutasi Penduduk',
  laporan: 'Laporan & Statistik',
  users: 'Manajemen Pengguna',
  backup: 'Backup & Restore Data'
};
window.PAGE_NAMES = PAGE_NAMES;

export const CHART_MODES = {
  'c-gender': 'number',
  'c-kawin': 'number',
  'c-kk': 'number',
  'c-goldar': 'number',
  'c-usia': 'number',
  'c-agama': 'number',
  'c-pendidikan': 'number',
  'c-pekerjaan': 'number'
};
window.CHART_MODES = CHART_MODES;

export const BAR_MODES = [
  { key: 'piramida',   title: 'Piramida Penduduk (L / P per Kelompok Usia)' },
  { key: 'wilayah',    title: 'Jumlah Penduduk per Dusun / RW' },
  { key: 'disabilitas',title: 'Ragam Disabilitas Penduduk' }
];
window.BAR_MODES = BAR_MODES;

export let VITAL_PERIOD = 'tahunan';
export const getVitalPeriod = () => VITAL_PERIOD;
export const setVitalPeriod = p => { VITAL_PERIOD = p; window.VITAL_PERIOD = p; };
window.VITAL_PERIOD = VITAL_PERIOD;

export const MOB_HUB_OPTS = ['Kepala Keluarga','Istri','Anak','Orang Tua','Mertua','Cucu','Lainnya'];
window.MOB_HUB_OPTS = MOB_HUB_OPTS;
