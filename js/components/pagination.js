/* ========================================================
   DIGINDUK — PAGINATION COMPONENT
   ======================================================== */

import { S, setKKP, setPP } from '../state/store.js';

export function renderPag(elId, current, total, handlerName, totalRecords) {
  const el = document.getElementById(elId); if(!el) return;
  const totalLabel = (totalRecords !== undefined) ? `<div class="pag-total" style="grid-column:3">Total: <strong>${totalRecords.toLocaleString('id-ID')}</strong> data</div>` : '';
  if(total <= 1) { el.innerHTML = totalLabel; return; }
  let html = `<div class="pag-info">Hal. ${current} dari ${total}</div><div class="pag-btns">`;
  html += `<button type="button" class="pg" onclick="window.${handlerName}(${current-1})" ${current===1?'disabled':''}>‹</button>`;
  for(let i=1;i<=total;i++){
    if(total>7&&i>2&&i<total-1&&Math.abs(i-current)>1){if(i===3||i===total-2)html+='<span style="padding:4px 2px;color:var(--text3)">…</span>';continue;}
    html+=`<button type="button" class="pg${i===current?' active':''}" onclick="window.${handlerName}(${i})">${i}</button>`;
  }
  html+=`<button type="button" class="pg" onclick="window.${handlerName}(${current+1})" ${current===total?'disabled':''}>›</button></div>${totalLabel}`;
  el.innerHTML=html;
}
window.renderPag = renderPag;

export const pagGoto_kk = function(p) { setKKP(p); window.renderKK?.(); };
window.pagGoto_kk = pagGoto_kk;

export const pagGoto_pddk = function(p) { setPP(p); window.renderPddk?.(); };
window.pagGoto_pddk = pagGoto_pddk;
