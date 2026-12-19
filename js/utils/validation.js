/* ========================================================
   DIGINDUK — VALIDATION UTILITIES
   ======================================================== */

import { escapeHtml, openMd, dr } from './dom.js';

export const showDupModal = (type, value, existing) => {
  const isNik  = type === 'nik';
  const label  = isNik ? 'NIK' : 'No. Kartu Keluarga';
  const icon   = isNik ? '🪪' : '🏠';

  let detailHtml = '';
  if(isNik) {
    detailHtml = `
      <div style="background:var(--bg);border-radius:var(--rx);padding:12px 14px;margin-top:12px;font-size:12px">
        <div style="font-size:10px;font-weight:900;color:var(--text3);letter-spacing:.06em;text-transform:uppercase;margin-bottom:8px">Data yang sudah terdaftar</div>
        ${dr('Nama',     escapeHtml(existing.namaLengkap || '-'))}
        ${dr('NIK',      `<span style="font-family:'DM Mono',monospace;font-size:14.85px">${escapeHtml(existing.nik || '-')}</span>`)}
        ${dr('No. KK',   `<span style="font-family:'DM Mono',monospace;font-size:11px">${escapeHtml(existing.noKK || '-')}</span>`)}
        ${dr('Hub. KK',  escapeHtml(existing.hubKK || '-'))}
        ${dr('Status',   `<span class="badge ${existing.statusPenduduk === 'Aktif' ? 'badge-green' : 'badge-red'}">${existing.statusPenduduk || 'Aktif'}</span>`)}
      </div>`;
  } else {
    detailHtml = `
      <div style="background:var(--bg);border-radius:var(--rx);padding:12px 14px;margin-top:12px;font-size:12px">
        <div style="font-size:10px;font-weight:900;color:var(--text3);letter-spacing:.06em;text-transform:uppercase;margin-bottom:8px">KK yang sudah terdaftar</div>
        ${dr('No. KK',        `<span style="font-family:'DM Mono',monospace;font-size:11px">${escapeHtml(existing.noKK || '-')}</span>`)}
        ${dr('Kepala KK',     escapeHtml(existing.kepalaKeluarga || '-'))}
        ${dr('Dusun / RT RW', `${escapeHtml(existing.dusun || '-')} / RT ${escapeHtml(existing.rt || '-')} RW ${escapeHtml(existing.rw || '-')}`)}
        ${dr('Status',        `<span class="badge ${existing.status === 'Aktif' ? 'badge-green' : 'badge-gray'}">${existing.status || '-'}</span>`)}
      </div>`;
  }

  document.getElementById('dup-modal-body').innerHTML = `
    <div style="text-align:center;padding:4px 0 12px">
      <div style="font-size:36px;margin-bottom:8px">${icon}</div>
      <div style="font-size:15px;font-weight:900;color:var(--red)">${label} Sudah Terdaftar</div>
      <div style="font-size:12px;color:var(--text3);margin-top:4px">Data dengan ${label} berikut sudah ada di sistem</div>
      <div style="font-family:'DM Mono',monospace;font-size:18.9px;font-weight:800;color:var(--red);margin-top:8px;padding:6px 14px;background:var(--red-xs);border-radius:8px;display:inline-block">${escapeHtml(value)}</div>
    </div>
    ${detailHtml}
    <div style="margin-top:14px;padding:10px 14px;background:var(--orange-xs);border:1px solid rgba(255,149,0,.3);border-radius:var(--rx);font-size:12px;font-weight:700;color:var(--orange);display:flex;align-items:flex-start;gap:8px">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px;flex-shrink:0;margin-top:1px"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      Sistem tidak mengizinkan data ${label} yang sama untuk mencegah duplikasi. Periksa kembali data yang dimasukkan.
    </div>`;

  openMd('md-dup');
};
window.showDupModal = showDupModal;
