import { S } from '../state/store.js';
import { isPddkAktif } from '../utils/formatters.js';
import { escapeHtml } from '../utils/dom.js';

export function initDetailStack() {
  const modal = document.getElementById('md-detail');
  const box = document.getElementById('md-detail-box');
  const body = document.getElementById('md-detail-body');
  const nav = document.getElementById('md-detail-nav');
  const foot = document.getElementById('md-detail-foot');
  const back = document.getElementById('md-detail-back');
  if(!modal || !box || !body || !nav || !foot || !back) return;

  const META = {
    detailPddk:{kind:'Penduduk',find:id=>S.penduduk.find(x=>x.id===id),label:r=>r.namaLengkap},
    detailKK:{kind:'KK',find:id=>S.kk.find(x=>x.id===id),label:r=>r.kepalaKeluarga||r.noKK},
    detailSem:{kind:'Sementara',find:id=>(S.sementara||[]).find(x=>x.id===id),label:r=>r.nama},
    detailSemFamily:{kind:'Kel. Sementara',find:noKK=>(S.sementara||[]).filter(s=>s.noKK===noKK)[0],label:r=>r.nama},
    detailLahir:{kind:'Kelahiran',find:id=>S.kelahiran.find(x=>x.id===id),label:r=>r.namaBayi},
    detailMati:{kind:'Kematian',find:id=>S.kematian.find(x=>x.id===id),label:r=>r.nama},
    detailMob:{kind:'Mobilitas',find:id=>S.mobilitas.find(x=>x.id===id),label:r=>r.nama},
  };
  const EDITABLE = { detailPddk:id=>window.editPddk?.(id), detailKK:id=>window.editKK?.(id) };
  const stack = [];
  const orig = {};
  const isOpen = () => modal.classList.contains('open');
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  function renderFoot() {
    const entry = stack[stack.length-1];
    if(!entry || !EDITABLE[entry.fn]) { foot.hidden=true; foot.innerHTML=''; return; }
    const rec = META[entry.fn].find(entry.arg);
    if(entry.fn === 'detailPddk' && rec && !isPddkAktif(rec)) {
      foot.innerHTML=`<span class="dn-note dn-foot-note">Data arsip (${escapeHtml(rec.statusPenduduk||'')}) tidak dapat diedit.</span><button type="button" class="btn btn-secondary" disabled>Edit</button>`;
    } else {
      foot.innerHTML='<button type="button" class="btn btn-primary dn-edit" data-dn-edit>Edit</button>';
    }
    foot.hidden=false;
  }

  function renderNav() {
    renderFoot();
    const multi = stack.length > 1;
    back.hidden=!multi;
    nav.hidden=!multi;
    if(!multi) { nav.innerHTML=''; return; }
    const prev = stack[stack.length-2];
    back.setAttribute('aria-label',`Kembali ke ${prev.kind} ${prev.label||''}`.trim());
    const sep='<svg class="dn-sep" viewBox="0 0 24 24" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';
    nav.innerHTML=stack.map((entry,i)=>{
      const text=`${entry.kind} ${entry.label||''}`.trim();
      const inner=`<b>${escapeHtml(entry.kind)}</b>${escapeHtml(entry.label||'—')}`;
      return i===stack.length-1
        ? `<span class="dn-chip dn-cur" aria-current="page">${inner}</span>`
        : `<button type="button" class="dn-chip" data-depth="${i+1}" title="${escapeHtml(text)}">${inner}</button>`;
    }).join(sep);
    nav.scrollLeft=nav.scrollWidth;
  }

  function slide(dir) {
    if(reduceMotion || !body.animate) return;
    body.animate([{opacity:0,transform:`translateX(${dir*18}px)`},{opacity:1,transform:'translateX(0)'}],{duration:240,easing:'cubic-bezier(.16,1,.3,1)'});
  }

  function closeAll() {
    stack.length=0;
    modal.classList.remove('dn-under');
    renderNav();
    window.closeMd?.('md-detail');
  }

  function navTo(depth) {
    depth=Math.max(0,Math.min(depth,stack.length));
    if(depth===0) { closeAll(); return; }
    if(depth===stack.length) return;
    stack.length=depth;
    const entry=stack[depth-1];
    orig[entry.fn]?.(entry.arg);
    box.scrollTop=entry.scroll||0;
    renderNav();
    slide(-1);
  }
  window.detailNavBack=()=>navTo(stack.length-1);
  window.detailNavTo=navTo;

  foot.addEventListener('click',e=>{
    if(!e.target.closest('[data-dn-edit]')) return;
    const entry=stack[stack.length-1];
    if(!entry) return;
    const rec=META[entry.fn].find(entry.arg);
    if(entry.fn==='detailPddk' && rec && !isPddkAktif(rec)) return;
    entry.scroll=box.scrollTop;
    EDITABLE[entry.fn]?.(entry.arg);
  });
  nav.addEventListener('click',e=>{
    const chip=e.target.closest('[data-depth]');
    if(chip) navTo(Number(chip.dataset.depth));
  });

  const formIds=['md-pddk','md-kk'];
  const forms=formIds.map(id=>document.getElementById(id)).filter(Boolean);
  let formOpen=false;
  const syncForms=()=>{
    const open=forms.some(el=>el.classList.contains('open'));
    if(open===formOpen) return;
    formOpen=open;
    if(open) modal.classList.add('dn-under');
    else {
      modal.classList.remove('dn-under');
      const entry=stack[stack.length-1];
      if(entry && isOpen()) { orig[entry.fn]?.(entry.arg); renderNav(); }
    }
  };
  const observer=new MutationObserver(syncForms);
  forms.forEach(el=>observer.observe(el,{attributes:true,attributeFilter:['class']}));

  Object.keys(META).forEach(fn=>{
    const original=window[fn];
    if(typeof original!=='function') return;
    orig[fn]=original;
    window[fn]=arg=>{
      const fresh=!isOpen()||stack.length===0;
      const current=stack[stack.length-1];
      if(!fresh && current) current.scroll=box.scrollTop;
      original(arg);
      if(!isOpen()) { stack.length=0; renderNav(); return; }
      const same=fresh?-1:stack.findIndex(entry=>entry.fn===fn&&entry.arg===arg);
      if(same>=0) {
        stack.length=same+1;
        box.scrollTop=stack[same].scroll||0;
        renderNav(); slide(-1); return;
      }
      if(fresh) stack.length=0;
      const meta=META[fn];
      const rec=meta.find(arg);
      stack.push({fn,arg,kind:meta.kind,label:rec?(meta.label(rec)||''):'',scroll:0});
      if(stack.length>3) stack.shift();
      box.scrollTop=0;
      renderNav();
      slide(fresh?0:1);
    };
  });

  const originalClose=window.closeMd;
  window.closeMd=id=>{
    if(id==='md-detail') { stack.length=0; modal.classList.remove('dn-under'); renderNav(); }
    originalClose?.(id);
  };
}
