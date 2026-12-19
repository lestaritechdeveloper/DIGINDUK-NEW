/* ========================================================
   DIGINDUK — AUTHENTICATION SERVICE
   ======================================================== */

import { auth, signInWithEmailAndPassword, signOut, get, dbRef } from '../config/firebase.js';
import { S, setCU, saveSession, clearSession } from '../state/store.js';
import { fbGet, initApp } from './firebase.service.js';
import { gv, sv } from '../utils/dom.js';
import { addAct } from '../pages/dashboard.page.js';
import { goPage } from '../components/navigation.js';

export function loginSuccess(u) {
  setCU(u); saveSession(u);
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('sb-name').textContent = u.nama;
  document.getElementById('sb-role').textContent = u.jabatan || u.role;
  document.getElementById('sb-ava').textContent = u.nama[0].toUpperCase();

  applyRoleUI(u.role);
  addAct(`Login: ${u.nama}`);
  initApp();
  const targetPage = window.getPageFromHash ? window.getPageFromHash() : 'dashboard';
  goPage(targetPage);
}
window.loginSuccess = loginSuccess;

export function applyRoleUI(role) {
  const isAdmin = role === 'admin';

  // Sidebar: tampilkan/sembunyikan menu Manajemen Pengguna
  const usersNavItem = document.querySelector('.sb-item[data-page="users"]');
  if(usersNavItem) usersNavItem.style.display = isAdmin ? '' : 'none';

  // Sidebar: tampilkan/sembunyikan menu Backup & Restore (khusus Admin)
  const backupNavItem = document.querySelector('.sb-item[data-page="backup"]');
  if(backupNavItem) backupNavItem.style.display = isAdmin ? '' : 'none';

  // Bottom nav: tampilkan/sembunyikan Sistem
  const sistemBn = document.getElementById('bn-sistem');
  if(sistemBn) sistemBn.style.display = isAdmin ? '' : 'none';

  // Backup page: sembunyikan Import Data dan Status Firebase untuk operator
  const importCard    = document.getElementById('backup-import-card');
  const fbStatusCard  = document.getElementById('backup-fb-card');
  if(importCard)   importCard.style.display   = isAdmin ? '' : 'none';
  if(fbStatusCard) fbStatusCard.style.display = isAdmin ? '' : 'none';
}
window.applyRoleUI = applyRoleUI;

export const doLogin = async () => {
  const emailInput = gv('l-user'); const p = gv('l-pass');
  const err = document.getElementById('l-err'); const btn = document.getElementById('l-btn');
  const btnLabel = document.getElementById('l-btn-label');
  err.textContent = '';
  if(!emailInput || !p) { err.textContent = 'Email dan password wajib diisi.'; return; }
  if(btnLabel) btnLabel.textContent = 'Memverifikasi...';
  btn.classList.add('loading'); btn.disabled = true;

  try {
    // 1. Autentikasi lewat Firebase Auth (server-side)
    const credential = await signInWithEmailAndPassword(auth, emailInput, p);
    const firebaseUid = credential.user.uid;

    // 2. Ambil profil user dari Realtime Database berdasarkan Firebase UID
    const profileSnap = await get(dbRef(`users/${firebaseUid}`));
    if(!profileSnap.exists()) {
      err.textContent = 'Profil pengguna tidak ditemukan. Hubungi administrator.';
      await signOut(auth);
      if(btnLabel) btnLabel.textContent = 'Masuk';
      btn.classList.remove('loading'); btn.disabled = false;
      return;
    }
    const profile = profileSnap.val();
    if(profile.status === 'nonaktif') {
      err.textContent = 'Akun Anda dinonaktifkan. Hubungi administrator.';
      await signOut(auth);
      if(btnLabel) btnLabel.textContent = 'Masuk';
      btn.classList.remove('loading'); btn.disabled = false;
      return;
    }

    // 3. Login sukses
    loginSuccess({id: firebaseUid, ...profile});

  } catch(e) {
    // Firebase Auth error codes
    const msg = {
      'auth/invalid-email'       : 'Format email tidak valid.',
      'auth/user-not-found'      : 'Email tidak terdaftar.',
      'auth/wrong-password'      : 'Password salah.',
      'auth/invalid-credential'  : 'Email atau password salah.',
      'auth/too-many-requests'   : 'Terlalu banyak percobaan. Coba lagi nanti.',
      'auth/user-disabled'       : 'Akun dinonaktifkan oleh administrator.',
    }[e.code] || 'Login gagal. Periksa koneksi dan coba lagi.';
    err.textContent = msg;
  }
  if(btnLabel) btnLabel.textContent = 'Masuk';
  btn.classList.remove('loading'); btn.disabled = false;
};
window.doLogin = doLogin;

export const doLogout = async () => {
  setCU(null); clearSession();
  try { await signOut(auth); } catch(e) {}
  document.getElementById('login-screen').style.display = 'block';
  sv('l-user',''); sv('l-pass','');
};
window.doLogout = doLogout;

document.getElementById('l-pass')?.addEventListener('keydown', e => { if(e.key === 'Enter') doLogin(); });
document.getElementById('l-user')?.addEventListener('keydown', e => { if(e.key === 'Enter') doLogin(); });

const passwordToggle = document.getElementById('lp-toggle-pw');
if (passwordToggle) {
  passwordToggle.addEventListener('click', () => {
    const password = document.getElementById('l-pass');
    if (!password) return;
    const visible = password.type === 'password';
    password.type = visible ? 'text' : 'password';
    passwordToggle.setAttribute('aria-pressed', String(visible));
    passwordToggle.setAttribute('aria-label', visible ? 'Sembunyikan password' : 'Tampilkan password');
  });
}

export const syncLoginThemeToggle = () => {
  const loginThemeToggle = document.getElementById('lp-theme-toggle');
  if (!loginThemeToggle) return;
  const dark = document.documentElement?.getAttribute('data-theme') === 'dark';
  loginThemeToggle.setAttribute('aria-pressed', String(dark));
  loginThemeToggle.setAttribute('aria-label', dark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap');
};
window.syncLoginThemeToggle = syncLoginThemeToggle;

const loginThemeToggle = document.getElementById('lp-theme-toggle');
if (loginThemeToggle) {
  syncLoginThemeToggle();
  loginThemeToggle.addEventListener('click', () => {
    window.toggleDark?.();
    syncLoginThemeToggle();
  });
}
