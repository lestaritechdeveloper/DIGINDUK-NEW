/* ========================================================
   DIGINDUK — LAPORAN SERVICE
   ======================================================== */

import { S } from '../state/store.js';
import { fmtTgl, calcAge, ageStr } from '../utils/formatters.js';
import { animLineChart } from '../components/charts.js';

export const initLaporan = () => {
  const y = new Date().getFullYear(); const m = new Date().getMonth()+1;
  document.getElementById('lap-thn').value = y;
  document.getElementById('lap-bln').value = m;
  updLapPeriod();
};
window.initLaporan = initLaporan;

export const updLapPeriod = () => {
  const jenis = gv('lap-jenis');
  document.getElementById('lap-bln-wrap').style.display = jenis==='bulanan'?'block':'none';
};
window.updLapPeriod = updLapPeriod;

export const genLaporan = () => {
  const jenis = gv('lap-jenis');
  const bulan = parseInt(gv('lap-bln')); const tahun = parseInt(gv('lap-thn'))||new Date().getFullYear();
  const bulanNama=['','Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  const aktif = S.penduduk.filter(p=>p.statusPenduduk!=='Meninggal'&&p.statusPenduduk!=='Pindah');
  const lk = aktif.filter(p=>p.jenisKelamin==='L').length;
  const pr = aktif.filter(p=>p.jenisKelamin==='P').length;

  const byPeriod = (arr, dk) => {
    if(jenis==='profil') return arr;
    return arr.filter(x=>{
      if(!x[dk]) return false; const d=new Date(x[dk]);
      return jenis==='tahunan' ? d.getFullYear()===tahun : d.getFullYear()===tahun&&(d.getMonth()+1)===bulan;
    });
  };
  const lahirP = byPeriod(S.kelahiran,'tanggalLahir');
  const matiP  = byPeriod(S.kematian,'tanggalMeninggal');
  const masukP = byPeriod(S.mobilitas.filter(m=>m.jenis==='masuk'),'tanggalPindah');
  const keluarP= byPeriod(S.mobilitas.filter(m=>m.jenis==='keluar'),'tanggalPindah');
  const periodeLabel = jenis==='profil'?'Profil Desa':jenis==='tahunan'?`Tahun ${tahun}`:`${bulanNama[bulan]} ${tahun}`;
  const tglCetak = new Date().toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'});
  const net = lahirP.length+masukP.length-matiP.length-keluarP.length;

  const agMap={}; aktif.forEach(p=>{agMap[p.agama||'N/A']=(agMap[p.agama||'N/A']||0)+1;});
  const kwMap={}; aktif.forEach(p=>{kwMap[p.statusKawin||'N/A']=(kwMap[p.statusKawin||'N/A']||0)+1;});
  const pdMap={}; aktif.forEach(p=>{pdMap[p.pendidikan||'N/A']=(pdMap[p.pendidikan||'N/A']||0)+1;});
  const pkMap={}; aktif.forEach(p=>{if(p.pekerjaan&&p.pekerjaan!=='-')pkMap[p.pekerjaan]=(pkMap[p.pekerjaan]||0)+1;});

  const statRows = obj => Object.entries(obj).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<div class="rrow"><span class="rkey">${k}</span><span class="rval">${v} jiwa</span></div>`).join('');

  document.getElementById('lap-out').innerHTML = `
  <div class="report-area">
    <div class="rhead">
      <div style="font-size:11px;font-weight:800;color:var(--text3);letter-spacing:.08em;text-transform:uppercase;margin-bottom:4px">Laporan Resmi</div>
      <div class="rtitle">LAPORAN ${jenis==='profil'?'PROFIL':jenis==='tahunan'?'TAHUNAN':'BULANAN'} KEPENDUDUKAN</div>
      <div class="rsub">Periode: ${periodeLabel} &nbsp;·&nbsp; Dicetak: ${tglCetak}</div>
    </div>

    <div class="rsec"><div class="rsec-title">I. Data Pokok Penduduk</div>
      <div class="rrow"><span class="rkey">Total Penduduk Aktif</span><span class="rval">${aktif.length} jiwa</span></div>
      <div class="rrow"><span class="rkey">Laki-laki</span><span class="rval">${lk} jiwa</span></div>
      <div class="rrow"><span class="rkey">Perempuan</span><span class="rval">${pr} jiwa</span></div>
      <div class="rrow"><span class="rkey">Jumlah KK</span><span class="rval">${S.kk.length} KK</span></div>
      <div class="rrow"><span class="rkey">Rata-rata jiwa/KK</span><span class="rval">${S.kk.length?(aktif.length/S.kk.length).toFixed(2):0}</span></div>
      <div class="rrow"><span class="rkey">Penduduk Sementara</span><span class="rval">${S.sementara.length} jiwa</span></div>
    </div>

    <div class="rsec"><div class="rsec-title">II. Mutasi Penduduk (${periodeLabel})</div>
      <div class="rrow"><span class="rkey">Kelahiran</span><span class="rval">${lahirP.length} jiwa</span></div>
      <div class="rrow"><span class="rkey">Kematian</span><span class="rval">${matiP.length} jiwa</span></div>
      <div class="rrow"><span class="rkey">Pindah Masuk</span><span class="rval">${masukP.length} jiwa</span></div>
      <div class="rrow"><span class="rkey">Pindah Keluar</span><span class="rval">${keluarP.length} jiwa</span></div>
      <div class="rrow" style="border-top:2px solid var(--bg3);padding-top:8px;margin-top:4px">
        <span class="rkey"><strong>Pertumbuhan Bersih</strong></span>
        <span class="rval" style="color:${net>=0?'var(--accent)':'var(--red)'}"><strong>${net>=0?'+':''}${net} jiwa</strong></span>
      </div>
    </div>

    <div class="rsec"><div class="rsec-title">III. Distribusi Agama</div>${statRows(agMap)||'<div style="color:var(--text3);font-size:13px">Belum ada data</div>'}</div>
    <div class="rsec"><div class="rsec-title">IV. Status Perkawinan</div>${statRows(kwMap)||'<div style="color:var(--text3);font-size:13px">Belum ada data</div>'}</div>
    <div class="rsec"><div class="rsec-title">V. Tingkat Pendidikan</div>${statRows(pdMap)||'<div style="color:var(--text3);font-size:13px">Belum ada data</div>'}</div>
    <div class="rsec"><div class="rsec-title">VI. Distribusi Pekerjaan (Top 10)</div>${statRows(pkMap)||'<div style="color:var(--text3);font-size:13px">Belum ada data</div>'}</div>

    ${lahirP.length>0?`<div class="rsec"><div class="rsec-title">VII. Detail Kelahiran (${periodeLabel})</div>
      <table style="width:100%;border-collapse:collapse;font-size:12px;margin-top:8px">
        <thead><tr>${['Nama Bayi','JK','Tgl. Lahir','Nama Ibu','Penolong'].map(h=>`<th style="padding:6px;text-align:left;font-size:10px;font-weight:800;border-bottom:1px solid var(--bg3);color:var(--text3)">${h}</th>`).join('')}</tr></thead>
        <tbody>${lahirP.map(k=>`<tr style="border-bottom:1px solid var(--bg3)"><td style="padding:6px">${k.namaBayi}</td><td style="padding:6px">${k.jenisKelamin==='L'?'L-L':'P'}</td><td style="padding:6px">${k.tanggalLahir?fmtTgl(k.tanggalLahir):'-'}</td><td style="padding:6px">${k.namaIbu}</td><td style="padding:6px">${k.penolong||'-'}</td></tr>`).join('')}</tbody>
      </table></div>`:''}

    <div style="margin-top:36px;display:flex;justify-content:flex-end">
      <div style="text-align:center;width:200px">
        <div style="font-size:12px;color:var(--text2)">${tglCetak}</div>
        <div style="font-size:12px;color:var(--text2);margin-top:2px">Kepala Desa,</div>
        <div style="height:50px"></div>
        <div style="font-size:12px;font-weight:800;color:var(--text);border-top:1px solid var(--text);padding-top:4px">( __________________ )</div>
      </div>
    </div>

    <!-- GRAFIK KELAHIRAN & KEMATIAN — di bawah laporan, tidak ikut cetak -->
    <div class="no-print" style="margin-top:24px;border-top:2px dashed var(--bg3);padding-top:20px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;gap:10px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:7px">
          <svg viewBox="0 0 24 24" fill="none" stroke="var(--blue)" stroke-width="2" style="width:14px;height:14px"><polyline points="22,12 18,12 15,21 9,3 6,12 2,12"/></svg>
          <span id="lap-grafik-title" style="font-size:13px;font-weight:800;color:var(--text)">Grafik Kelahiran &amp; Kematian</span>
        </div>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <div id="lap-grafik-legend" style="display:flex;gap:14px;font-size:11px;font-weight:800"></div>
          <select id="lap-grafik-mode" class="fsel" style="font-size:13px;min-height:34px;padding:5px 8px" onchange="updLapGrafik()">
            <option value="bulanan">Per Bulan</option>
            <option value="tahunan">Per Tahun</option>
          </select>
        </div>
      </div>
      <div style="position:relative;width:100%;overflow:visible">
        <canvas id="lap-vital-canvas" height="220" style="width:100%;max-height:240px;display:block"></canvas>
      </div>
      <div id="lap-grafik-empty" style="display:none;text-align:center;padding:20px;font-size:12px;color:var(--text3);font-weight:700">Belum ada data kelahiran atau kematian tercatat</div>
    </div>
  </div>`;

  // Render grafik setelah konten laporan selesai
  updLapGrafik();
};
window.genLaporan = genLaporan;

export const updLapGrafik = () => {
  const mode   = gv('lap-grafik-mode');   // 'bulanan' | 'tahunan'
  const tahun  = parseInt(gv('lap-thn')) || new Date().getFullYear();
  const title  = document.getElementById('lap-grafik-title');
  const emptyEl= document.getElementById('lap-grafik-empty');
  const canvas = document.getElementById('lap-vital-canvas');

  // Elemen hanya ada setelah genLaporan() dipanggil
  if(!canvas) return;

  let data;
  if(mode === 'tahunan') {
    data = buildVitalByYear();
    if(title) title.textContent = 'Grafik Kelahiran & Kematian per Tahun';
  } else {
    data = buildVitalByMonth(tahun);
    if(title) title.textContent = `Grafik Kelahiran & Kematian per Bulan — ${tahun}`;
  }

  const empty = !data || (data.lahir.every(v=>v===0) && data.mati.every(v=>v===0));
  if(emptyEl) emptyEl.style.display = empty ? 'block' : 'none';
  if(canvas)  canvas.style.display  = empty ? 'none'  : 'block';
  if(empty) return;

  setTimeout(() => {
    animLineChart('lap-vital-canvas', data.labels,
      [
        { label: 'Kelahiran', values: data.lahir, color: '#34c759' },
        { label: 'Kematian',  values: data.mati,  color: '#ff3b30' },
      ],
      'lap-grafik-legend'
    );
  }, 60);
};
window.updLapGrafik = updLapGrafik;
