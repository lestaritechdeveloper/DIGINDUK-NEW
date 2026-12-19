/* ========================================================
   DIGINDUK — FORMATTERS & DATA HELPERS
   ======================================================== */

import { S, PEKERJAAN_LIST } from '../state/store.js';
import { gv, sv, escapeHtml, copyToClipboard, toast } from './dom.js';
import { fbUpdate } from '../services/firebase.service.js';
import { addAct } from '../pages/dashboard.page.js';

export const fmtTgl = (tgl, fallback='-') => {
  if(!tgl) return fallback;
  const d = new Date(tgl);
  if(isNaN(d.getTime())) return fallback;
  const dd = String(d.getDate()).padStart(2,'0');
  const mm = String(d.getMonth()+1).padStart(2,'0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};
window.fmtTgl = fmtTgl;

export const NOW_MS = Date.now();
window.NOW_MS = NOW_MS;

export function parsePddkDate(value) {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if(!match) return null;
  const year = Number(match[1]), month = Number(match[2]) - 1, day = Number(match[3]);
  const date = new Date(year, month, day);
  return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day ? date : null;
}
window.parsePddkDate = parsePddkDate;

export function calcAge(tglLahir, referenceDate = '') {
  const birth = parsePddkDate(tglLahir);
  const reference = referenceDate ? parsePddkDate(referenceDate) : new Date();
  if(!birth || !reference || reference < birth) return null;
  let age = reference.getFullYear() - birth.getFullYear();
  if(reference.getMonth() < birth.getMonth() ||
    (reference.getMonth() === birth.getMonth() && reference.getDate() < birth.getDate())) age--;
  return age;
}
window.calcAge = calcAge;

export function sortByDateAscending(items, field) {
  return [...items].sort((a,b) => {
    const dateA = Date.parse(a[field]);
    const dateB = Date.parse(b[field]);
    const validA = Number.isFinite(dateA);
    const validB = Number.isFinite(dateB);
    if(!validA && !validB) return 0;
    if(!validA) return 1;
    if(!validB) return -1;
    return dateA - dateB;
  });
}
window.sortByDateAscending = sortByDateAscending;

export const ageStr = tgl => tgl ? Math.floor((new Date()-new Date(tgl))/31557600000)+' th' : '-';
window.ageStr = ageStr;

export const isPddkAktif = p => !!p && p.statusPenduduk !== 'Meninggal' && p.statusPenduduk !== 'Pindah';
window.isPddkAktif = isPddkAktif;

export const getKepalaAktif = noKK => S.penduduk.find(p => p.noKK === noKK && p.hubKK === 'Kepala Keluarga' && isPddkAktif(p));
window.getKepalaAktif = getKepalaAktif;

export const kkHasActiveMember = noKK => S.penduduk.some(p => p.noKK === noKK && isPddkAktif(p));
window.kkHasActiveMember = kkHasActiveMember;

export const getActiveKK = () => S.kk.filter(k => kkHasActiveMember(k.noKK));
window.getActiveKK = getActiveKK;

export function getKepalaDisplay(k) {
  const aktif = getKepalaAktif(k.noKK);
  if(aktif) return namaLink('pddk', aktif.id, aktif.namaLengkap);
  const pindah = S.penduduk.find(p => p.noKK === k.noKK && p.hubKK === 'Kepala Keluarga' && p.statusPenduduk === 'Pindah');
  if(pindah) return `${namaLink('pddk', pindah.id, pindah.namaLengkap)} <span class="badge badge-gray">Pindah</span>`;
  const mati = S.penduduk.find(p => p.noKK === k.noKK && p.hubKK === 'Kepala Keluarga' && p.statusPenduduk === 'Meninggal');
  if(mati) return `${namaLink('pddk', mati.id, mati.namaLengkap)} <span class="badge badge-gray">Almarhum</span> <span class="badge badge-orange">Perlu Kepala Baru</span>`;
  return escapeHtml(k.kepalaKeluarga || '-');
}
window.getKepalaDisplay = getKepalaDisplay;

export function copyBtn(text) {
  if(!text) return '';
  return `<button type="button" class="copy-btn" onclick='event.stopPropagation();copyToClipboard(${JSON.stringify(text)}, this)' title="Salin: ${escapeHtml(text)}">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
  </button>`;
}
window.copyBtn = copyBtn;

export function withCopy(innerHtml, copyText) {
  if(!copyText) return innerHtml;
  return `<span class="cp-wrap">${innerHtml}${copyBtn(copyText)}</span>`;
}
window.withCopy = withCopy;

export function namaLink(kind, id, text) {
  const t = escapeHtml(text || '-');
  if(!id) return withCopy(`<strong>${t}</strong>`, text);
  const fn = { pddk:'detailPddk', mati:'detailMati', mob:'detailMob', sem:'detailSem', lahir:'detailLahir', kk:'detailKK' }[kind];
  if(!fn) return withCopy(`<strong>${t}</strong>`, text);
  return withCopy(`<button type="button" class="nama-link" onclick='${fn}(${JSON.stringify(id)})'>${t}</button>`, text);
}
window.namaLink = namaLink;

export function noKKLink(noKK, style = '') {
  const text = noKK || '-';
  const t = escapeHtml(text);
  const styleAttr = style ? ` style="${style}"` : '';
  if(!noKK) return `<span${styleAttr}>${t}</span>`;
  const kk = S.kk.find(k => k.noKK === noKK);
  if(!kk) return withCopy(`<span${styleAttr}>${t}</span>`, noKK);
  return withCopy(`<button type="button" class="nama-link"${styleAttr} onclick='detailKK(${JSON.stringify(kk.id)})'>${t}</button>`, noKK);
}
window.noKKLink = noKKLink;

export function findPddkLinkByName(nama, noKK) {
  if(!nama) return '-';
  const nU = (nama||'').toUpperCase();
  const p = S.penduduk.find(x => (x.namaLengkap||'').toUpperCase() === nU && (!noKK || x.noKK === noKK));
  return p ? namaLink('pddk', p.id, nama) : escapeHtml(nama);
}
window.findPddkLinkByName = findPddkLinkByName;

export async function autoPromoteKepalaKeluarga(deceased) {
  // Hanya berlaku kalau yang meninggal adalah Kepala Keluarga
  if(deceased.hubKK !== 'Kepala Keluarga') return;
  // Cari Istri yang masih aktif (bukan Meninggal/Pindah) di KK yang sama
  const istri = S.penduduk.find(p => p.noKK === deceased.noKK && p.hubKK === 'Istri' && p.id !== deceased.id && isPddkAktif(p));
  if(!istri) return; // Tidak ada Istri aktif → biarkan manual, akan tampil badge "Perlu Kepala Baru" di daftar KK
  try {
    await fbUpdate(`penduduk/${istri.id}`, { hubKK: 'Kepala Keluarga' });
    istri.hubKK = 'Kepala Keluarga';
    const kk = S.kk.find(k => k.noKK === deceased.noKK);
    if(kk) {
      await fbUpdate(`kk/${kk.id}`, { kepalaKeluarga: istri.namaLengkap });
      kk.kepalaKeluarga = istri.namaLengkap;
    }
    addAct(`${istri.namaLengkap} otomatis menjadi Kepala Keluarga baru KK ${deceased.noKK} (menggantikan ${deceased.namaLengkap||''})`);
    toast(`${istri.namaLengkap} otomatis dijadikan Kepala Keluarga baru. Ingat, No. KK fisik tetap perlu diperbarui resmi di Disdukcapil.`, 'warn');
  } catch(e) { toast('Gagal promosi otomatis Kepala Keluarga: '+e.message, 'err'); }
}
window.autoPromoteKepalaKeluarga = autoPromoteKepalaKeluarga;

export async function applyCeraiMatiSpouse(deceased) {
  if(deceased.statusKawin !== 'Kawin') return;
  if(deceased.hubKK !== 'Kepala Keluarga' && deceased.hubKK !== 'Istri') return;
  const spouseHub = deceased.hubKK === 'Kepala Keluarga' ? 'Istri' : 'Kepala Keluarga';
  const spouse = S.penduduk.find(x =>
    x.noKK === deceased.noKK && x.hubKK === spouseHub && x.id !== deceased.id &&
    isPddkAktif(x) && x.statusKawin === 'Kawin'
  );
  if(!spouse) return;
  await fbUpdate(`penduduk/${spouse.id}`, { statusKawin: 'Cerai Mati' });
  spouse.statusKawin = 'Cerai Mati';
  addAct(`Status ${spouse.namaLengkap} → Cerai Mati (pasangan meninggal)`);
}
window.applyCeraiMatiSpouse = applyCeraiMatiSpouse;

export const normRtRw = (v, pad = true) => {
  const d = String(v||'').replace(/\D/g,'').slice(0,3);
  if(!d) return '';
  return pad ? d.padStart(3,'0') : (d.length === 3 ? d : d.padStart(3,'0'));
};
window.normRtRw = normRtRw;

export const bindRtRw3Digit = (ids) => {
  ids.forEach(id => {
    const el = document.getElementById(id);
    if(!el) return;
    el.setAttribute('inputmode','numeric');
    el.setAttribute('maxlength','3');
    el.addEventListener('input', () => {
      const d = (el.value||'').replace(/\D/g,'').slice(0,3);
      el.value = d;
    });
    el.addEventListener('blur', () => {
      const v = normRtRw(el.value, true);
      el.value = v;
    });
  });
};
window.bindRtRw3Digit = bindRtRw3Digit;

export const usiaSaatMatiThn = (tglLahir, tglMati) => {
  if(!tglLahir || !tglMati) return '';
  const a = new Date(tglLahir); const b = new Date(tglMati);
  if(isNaN(a.getTime()) || isNaN(b.getTime()) || b < a) return '';
  let y = b.getFullYear() - a.getFullYear();
  const md = b.getMonth() - a.getMonth();
  if(md < 0 || (md === 0 && b.getDate() < a.getDate())) y--;
  return String(Math.max(0, y));
};
window.usiaSaatMatiThn = usiaSaatMatiThn;
