/* ========================================================
   DIGINDUK — USER MANAGEMENT PAGE
   ======================================================== */

import { S } from '../state/store.js';
import { fbPush, fbUpdate } from '../services/firebase.service.js';
import { gv, sv, selv, openMd, closeMd, toast, escapeHtml, dr } from '../utils/dom.js';
import { addAct } from './dashboard.page.js';

export const renderUsers = () => {
  document.getElementById('user-tb').innerHTML = S.users.length === 0
    ? `<tr><td colspan="6"><div class="empty"><div class="empty-icon">🔐</div><div class="empty-title">Belum ada pengguna</div></div></td></tr>`
    : S.users.map(u => `<tr>
        <td><strong>${u.username}</strong></td><td>${u.nama}</td><td>${u.jabatan||'-'}</td>
        <td><span class="badge ${u.role==='admin'?'badge-purple':'badge-blue'}">${u.role}</span></td>
        <td><span class="badge ${u.status!=='nonaktif'?'badge-green':'badge-gray'}">${u.status||'aktif'}</span></td>
        <td><div style="display:flex;gap:4px">
          <button type="button" class="btn btn-sm btn-secondary" onclick='editUser(${JSON.stringify(u.id)})'>Edit</button>
          ${u.id!==CU?.id?`<button type="button" class="btn btn-sm btn-danger" onclick='confirmDel("users", ${JSON.stringify(u.id)}, ${JSON.stringify(u.username)})'>Hapus</button>`:'<span class="badge badge-blue">Anda</span>'}
        </div></td>
      </tr>`).join('');
};
window.renderUsers = renderUsers;

export const saveUser = async () => {
  const id = gv('user-id');
  const data = {username:gv('user-uname'),nama:gvUp('user-nama'),jabatan:gvUp('user-jabatan'),role:gv('user-role'),status:gv('user-sts')};
  const pw = gv('user-pass'); if(pw || !id) data.password = pw;
  if(!data.username || !data.nama) { toast('Username dan Nama wajib','warn'); return; }
  if(!id && !pw) { toast('Password wajib untuk pengguna baru','warn'); return; }
  try {
    if(id) { await fbUpdate(`users/${id}`,data); ups('users',{id,...data}); addAct(`Update user ${data.username}`); }
    else { const nid=await fbPush('users',data); S.users.push({id:nid,...data}); addAct(`Tambah user ${data.username}`); }
    closeMd('md-user'); renderUsers(); toast('Pengguna tersimpan');
  } catch(e) { toast('Gagal: '+e.message,'err'); }
};
window.saveUser = saveUser;

export const editUser = (id) => {
  const u = S.users.find(x=>x.id===id); if(!u) return;
  sv('user-id',id); sv('user-uname',u.username); sv('user-pass',''); sv('user-nama',u.nama);
  sv('user-jabatan',u.jabatan||''); selv('user-role',u.role); selv('user-sts',u.status||'aktif');
  document.getElementById('md-user-t').textContent='Edit Pengguna';
  openMd('md-user');
};
window.editUser = editUser;
