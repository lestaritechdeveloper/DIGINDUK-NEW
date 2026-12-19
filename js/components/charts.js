/* ========================================================
   DIGINDUK — CHARTS ENGINE
   ======================================================== */

import { S, CHART_MODES, BAR_MODES, VITAL_PERIOD, setVitalPeriod as setVitalPeriodState } from '../state/store.js';
import { fmtTgl, calcAge, kkHasActiveMember } from '../utils/formatters.js';
import { escapeHtml } from '../utils/dom.js';

export function getContrastText(color) {
  if(!color || typeof color !== 'string') return '#fff';
  const hex = color.trim().replace(/^#/, '');
  const hex3 = hex.length === 3;
  const r = parseInt(hex3 ? hex[0]+hex[0] : hex.slice(0,2), 16);
  const g = parseInt(hex3 ? hex[1]+hex[1] : hex.slice(2,4), 16);
  const b = parseInt(hex3 ? hex[2]+hex[2] : hex.slice(4,6), 16);
  const yiq = (r*299 + g*587 + b*114) / 1000;
  return yiq >= 150 ? '#111' : '#fff';
}
window.getContrastText = getContrastText;

export function animDonut(canvasId, values, colors, labels, legId, totalId, totalVal) {
  const canvas = document.getElementById(canvasId);
  if(!canvas) return;
  canvas.dataset.values = JSON.stringify(values);
  canvas.dataset.labels = JSON.stringify(labels);
  canvas.dataset.colors = JSON.stringify(colors);

  /* Correct DPR pattern:
     - Store logical size from HTML attributes
     - Set canvas.width/height to PHYSICAL pixels (logical × dpr)
     - CSS keeps it at logical size
     - Draw at logical coords (ctx.scale handles the rest)
     This makes the chart crisp at any browser zoom level.    */
  // Keep original logical size stable; avoid compounding DPR resize on re-render.
  if(!canvas.dataset.baseW) canvas.dataset.baseW = String(parseInt(canvas.getAttribute('width')) || 130);
  if(!canvas.dataset.baseH) canvas.dataset.baseH = String(parseInt(canvas.getAttribute('height')) || 130);
  const logW = parseInt(canvas.dataset.baseW) || 130;
  const logH = parseInt(canvas.dataset.baseH) || 130;
  const dpr  = Math.min(window.devicePixelRatio || 1, 3);

  canvas.width        = logW * dpr;
  canvas.height       = logH * dpr;
  canvas.style.width  = logW + 'px';
  canvas.style.height = logH + 'px';

  const ctx = canvas.getContext('2d', {alpha: true});
  ctx.setTransform(1,0,0,1,0,0); // reset before scaling
  ctx.scale(dpr, dpr);           // draw in logical pixels

  const cx    = logW / 2;
  const cy    = logH / 2;
  const r     = Math.min(logW, logH) / 2 - 5;
  const inner = r * 0.54;

  const tot     = values.reduce((a,b)=>a+b,0) || 1;
  const targets = values.map(v => (v / tot) * 2 * Math.PI);

  const isDark  = document.documentElement.getAttribute('data-theme') === 'dark';
  const bgColor = isDark ? '#18181b' : '#ffffff';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const powerSaving = document.documentElement.getAttribute('data-perf') === 'lite';
  const duration = (reduceMotion || powerSaving) ? 0 : 750;
  const t0 = performance.now();

  if(canvas._rafId) { cancelAnimationFrame(canvas._rafId); canvas._rafId = null; }

  function draw(now) {
    const elapsed  = now - t0;
    const progress = Math.min(elapsed / duration, 1);
    const ease     = 1 - Math.pow(1 - progress, 3);

    ctx.clearRect(0, 0, logW, logH);

    let angle = -Math.PI / 2;
    const gap = 0.03; // modern slice gap
    values.forEach((v, i) => {
      if(v === 0) return;
      const slice = targets[i] * ease;
      const actualSlice = slice > gap ? slice - gap : slice;

      const startAngle = angle;
      const endAngle = angle + actualSlice;
      const midAngle = startAngle + actualSlice / 2;
      const labelRadius = inner + (r - inner) * 0.55;
      const lx = cx + Math.cos(midAngle) * labelRadius;
      const ly = cy + Math.sin(midAngle) * labelRadius;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = colors[i];
      ctx.fill();

      // Angka dipindahkan ke legend, tidak ditampilkan di dalam slice lagi

      angle += slice;
    });

    // Donut hole
    ctx.beginPath();
    ctx.arc(cx, cy, inner, 0, 2 * Math.PI);
    ctx.fillStyle = bgColor;
    ctx.fill();

    if(progress < 1) {
      canvas._rafId = requestAnimationFrame(draw);
    } else {
      canvas._rafId = null;
    }
  }
  if(duration === 0) draw(performance.now() + 1);
  else canvas._rafId = requestAnimationFrame(draw);

  if(totalId) {
    const el = document.getElementById(totalId);
    if(el) el.textContent = (totalVal !== undefined && totalVal !== null) ? totalVal : tot;
  }
  if(canvasId === 'c-agama') {
    const mode = CHART_MODES[canvasId] || 'number';
    const breakdown = document.getElementById('c-agama-breakdown');
    if(breakdown) {
      breakdown.innerHTML = labels.map((label,i) => {
        if(values[i] <= 0) return '';
        const displayVal = mode === 'percentage' ? `${((values[i]/tot)*100).toFixed(1)}%` : `${values[i]}`;
        return `<div class="agama-breakdown-item" data-agama="${escapeHtml(label)}">
          <span class="agama-breakdown-dot" style="background:${colors[i]}"></span>
          <span class="agama-breakdown-name">${escapeHtml(label)}</span>
          <strong class="agama-breakdown-value">${displayVal}</strong>
        </div>`;
      }).join('');
    }
  }
  if(legId) {
    const el = document.getElementById(legId);
    if(el) {
      // Store data values for toggle functionality
      el.dataset.values = JSON.stringify(values);
      el.dataset.labels = JSON.stringify(labels);
      el.dataset.colors = JSON.stringify(colors);
      
      const mode = CHART_MODES[canvasId] || 'number';
      el.innerHTML = labels.map((l,i) => {
        if(values[i] <= 0) return '';
        const pct = ((values[i] / tot) * 100).toFixed(1);
        const displayVal = mode === 'number' ? `${values[i]}` : `${pct}%`;
        return `<div class="donut-legend-item">
          <div class="donut-dot" style="background:${colors[i]}"></div>
          <span class="donut-pill">${escapeHtml(l)}</span>
          <span class="donut-pct">${displayVal}</span>
        </div>`;
      }).join('');
      if(canvasId === 'c-goldar' && canvas.dataset.outsideLabel) {
        const outsideValue = parseInt(canvas.dataset.outsideValue || '0') || 0;
        const outsideTotal = parseInt(canvas.dataset.outsideTotal || String(tot)) || tot;
        const outsidePct = ((outsideValue / outsideTotal) * 100).toFixed(1);
        const outsideDisplay = mode === 'number' ? `${outsideValue}` : `${outsidePct}%`;
        el.insertAdjacentHTML('beforeend', `<div class="donut-legend-item">
          <div class="donut-dot" style="background:#8e8e93"></div>
          <span class="donut-pill">${escapeHtml(canvas.dataset.outsideLabel)}</span>
          <span class="donut-pct">${outsideDisplay}</span>
        </div>`);
      }
    }
  }
}
window.animDonut = animDonut;

export function animBar(containerId, items) {
  const el = document.getElementById(containerId); if(!el) return;
  if(!items || items.length === 0) {
    el.innerHTML = '<div class="empty" style="padding:16px"><div class="empty-sub">Belum ada data</div></div>';
    return;
  }
  const max = Math.max(...items.map(i=>i.val), 1);
  const tot = items.reduce((a,b)=>a+b.val,0) || 1;
  
  // Store data for toggle functionality
  el.dataset.items = JSON.stringify(items);
  el.dataset.max = max;
  el.dataset.tot = tot;
  
  const mode = CHART_MODES[containerId] || 'number';
  el.innerHTML = items.map(item => {
    const displayVal = mode === 'number' ? `${item.val}` : `${((item.val/tot)*100).toFixed(1)}%`;
    return `
    <div class="bar-row">
      <div class="bar-lbl" style="font-size:10px">${escapeHtml(item.lbl)}</div>
      <div class="bar-track">
        <div class="bar-fill" data-w="${Math.round(item.val/max*100)}" style="background:${item.col}"></div>
      </div>
      <div class="bar-val">${displayVal}</div>
    </div>`;
  }).join('');

  // Double rAF ensures layout is done before triggering transition
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      el.querySelectorAll('.bar-fill').forEach(fill => {
        fill.style.width = fill.dataset.w + '%';
      });
    });
  });
}
window.animBar = animBar;

export function animLollipop(containerId, items) {
  const el = document.getElementById(containerId); if(!el) return;
  if(!items || items.length === 0) {
    el.innerHTML = '<div class="empty" style="padding:16px"><div class="empty-sub">Belum ada data</div></div>';
    return;
  }
  const max = Math.max(...items.map(i=>i.val), 1);
  const tot = items.reduce((a,b)=>a+b.val,0) || 1;

  el.dataset.items = JSON.stringify(items);
  el.dataset.max = max;
  el.dataset.tot = tot;

  const mode = CHART_MODES[containerId] || 'number';
  el.innerHTML = items.map(item => {
    const displayVal = mode === 'number' ? `${item.val}` : `${((item.val/tot)*100).toFixed(1)}%`;
    return `
    <div class="lollipop-row">
      <div class="lollipop-lbl" title="${escapeHtml(item.lbl)}">${escapeHtml(item.lbl)}</div>
      <div class="lollipop-track">
        <div class="lollipop-line" data-w="${Math.round(item.val/max*100)}" style="--lollipop-color:${item.col}">
          <div class="lollipop-dot"></div>
        </div>
      </div>
      <div class="bar-val">${displayVal}</div>
    </div>`;
  }).join('');

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      el.querySelectorAll('.lollipop-line').forEach(line => {
        line.style.width = line.dataset.w + '%';
      });
    });
  });
}
window.animLollipop = animLollipop;

export function animAgeHistogram(containerId, items) {
  const el = document.getElementById(containerId); if(!el) return;
  if(!items || items.length === 0) {
    el.innerHTML = '<div class="empty" style="padding:16px"><div class="empty-sub">Belum ada data</div></div>';
    return;
  }
  const max = Math.max(...items.map(i=>i.val), 1);
  const tot = items.reduce((a,b)=>a+b.val,0) || 1;
  const largest = items.reduce((a,b)=>b.val>a.val?b:a, items[0]);

  el.dataset.items = JSON.stringify(items);
  el.dataset.max = max;
  el.dataset.tot = tot;

  const mode = CHART_MODES[containerId] || 'number';
  el.innerHTML = items.map(item => {
    const displayVal = mode === 'number' ? `${item.val}` : `${((item.val/tot)*100).toFixed(1)}%`;
    const height = Math.max(item.val/max*100, item.val > 0 ? 4 : 1);
    const highlighted = item === largest ? ' is-largest' : '';
    return `
    <div class="age-column${highlighted}">
      <div class="age-value">${displayVal}</div>
      <div class="age-plot">
        <div class="age-bar" data-h="${height.toFixed(1)}" style="--age-color:${item.col};height:0%"></div>
      </div>
      <div class="age-label" title="${escapeHtml(item.lbl)}">${escapeHtml(item.lbl)}</div>
    </div>`;
  }).join('');

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      el.querySelectorAll('.age-bar').forEach(bar => {
        bar.style.height = bar.dataset.h + '%';
      });
    });
  });
}
window.animAgeHistogram = animAgeHistogram;

export function animEducationHistogram(containerId, items) {
  const el = document.getElementById(containerId); if(!el) return;
  if(!items || items.length === 0) {
    el.innerHTML = '<div class="empty" style="padding:16px"><div class="empty-sub">Belum ada data</div></div>';
    return;
  }
  const max = Math.max(...items.map(i=>i.val), 1);
  const tot = items.reduce((a,b)=>a+b.val,0) || 1;
  const largest = items.reduce((a,b)=>b.val>a.val?b:a, items[0]);
  el.dataset.items = JSON.stringify(items);
  el.dataset.max = max;
  el.dataset.tot = tot;

  const mode = CHART_MODES[containerId] || 'number';
  el.innerHTML = items.map(item => {
    const displayVal = mode === 'number' ? `${item.val}` : `${((item.val/tot)*100).toFixed(1)}%`;
    const height = Math.max(item.val/max*100, item.val > 0 ? 4 : 1);
    const shortLabel = item.lbl
      .replace('Akademi/Diploma III/S. Muda','D3/S. Muda')
      .replace('Diploma IV/Strata I','D4/S1')
      .replace('Belum Tamat SD/Sederajat','Belum Tamat SD')
      .replace('Tamat SD/Sederajat','SD')
      .replace('SLTP/Sederajat','SMP')
      .replace('SLTA/Sederajat','SMA')
      .replace('Tidak/Belum Sekolah','Tidak Sekolah');
    return `
    <div class="education-column${item === largest ? ' is-largest' : ''}">
      <div class="education-value">${displayVal}</div>
      <div class="education-plot"><div class="education-bar" data-h="${height.toFixed(1)}" style="--education-color:${item.col};height:0%"></div></div>
      <div class="education-label" title="${escapeHtml(item.lbl)}">${escapeHtml(shortLabel)}</div>
    </div>`;
  }).join('');

  requestAnimationFrame(() => requestAnimationFrame(() => {
    el.querySelectorAll('.education-bar').forEach(bar => { bar.style.height = bar.dataset.h + '%'; });
  }));
}
window.animEducationHistogram = animEducationHistogram;

export const toggleBarMode = (containerId, cardEl) => {
  const mode = CHART_MODES[containerId];
  CHART_MODES[containerId] = (mode === 'number') ? 'percentage' : 'number';
  updateBarDisplay(containerId);
  if(cardEl) {
    const tooltip = cardEl.querySelector('.chart-mode-tooltip');
    if(tooltip) {
      tooltip.textContent = `Mode: Tampil ${CHART_MODES[containerId] === 'number' ? 'Jumlah' : 'Persentase'}`;
      tooltip.style.opacity = '1';
      setTimeout(() => { tooltip.style.opacity = '0'; }, 2000);
    }
  }
};
window.toggleBarMode = toggleBarMode;

export const updateBarDisplay = (containerId) => {
  const el = document.getElementById(containerId);
  if(!el || !el.dataset.items) return;
  
  const items = JSON.parse(el.dataset.items);
  const tot = parseFloat(el.dataset.tot) || 1;
  const max = parseFloat(el.dataset.max) || 1;
  const mode = CHART_MODES[containerId];
  
  const valElements = el.querySelectorAll('.bar-val');
  valElements.forEach((el, i) => {
    if(items[i]) {
      const displayVal = mode === 'number' ? `${items[i].val}` : `${((items[i].val/tot)*100).toFixed(1)}%`;
      el.textContent = displayVal;
    }
  });
  el.querySelectorAll('.age-value').forEach((valueEl, i) => {
    if(items[i]) {
      valueEl.textContent = mode === 'number' ? `${items[i].val}` : `${((items[i].val/tot)*100).toFixed(1)}%`;
    }
  });
  el.querySelectorAll('.education-value').forEach((valueEl, i) => {
    if(items[i]) {
      valueEl.textContent = mode === 'number' ? `${items[i].val}` : `${((items[i].val/tot)*100).toFixed(1)}%`;
    }
  });
}
window.updateBarDisplay = updateBarDisplay;

export const toggleChartMode = (chartId, cardEl) => {
  const mode = CHART_MODES[chartId];
  CHART_MODES[chartId] = (mode === 'number') ? 'percentage' : 'number';
  updateChartLegend(chartId);
  if(cardEl) {
    const tooltip = cardEl.querySelector('.chart-mode-tooltip');
    if(tooltip) {
      tooltip.textContent = `Mode: Tampil ${CHART_MODES[chartId] === 'number' ? 'Jumlah' : 'Persentase'}`;
      tooltip.style.opacity = '1';
      setTimeout(() => { tooltip.style.opacity = '0'; }, 2000);
    }
  }
};
window.toggleChartMode = toggleChartMode;

export const updateChartLegend = (chartId) => {
  if(chartId === 'c-gender') { renderGenderIcons(); return; }
  if(chartId === 'c-kawin') { renderKawinTiles(); return; }
  if(chartId === 'c-agama') {
    const canvas = document.getElementById('c-agama');
    if(!canvas?.dataset.values) return;
    const values = JSON.parse(canvas.dataset.values);
    const labels = JSON.parse(canvas.dataset.labels);
    const colors = JSON.parse(canvas.dataset.colors);
    const tot = values.reduce((sum,value)=>sum+value,0) || 1;
    const mode = CHART_MODES[chartId];
    const breakdown = document.getElementById('c-agama-breakdown');
    if(breakdown) breakdown.innerHTML = labels.map((label,i) => {
      if(values[i] <= 0) return '';
      const displayVal = mode === 'percentage' ? `${((values[i]/tot)*100).toFixed(1)}%` : `${values[i]}`;
      return `<div class="agama-breakdown-item" data-agama="${escapeHtml(label)}">
        <span class="agama-breakdown-dot" style="background:${colors[i]}"></span>
        <span class="agama-breakdown-name">${escapeHtml(label)}</span>
        <strong class="agama-breakdown-value">${displayVal}</strong>
      </div>`;
    }).join('');
    return;
  }
  if(chartId === 'c-goldar') {
    const canvas = document.getElementById('c-goldar');
    const leg = document.getElementById('c-goldar-leg');
    if(!canvas?.dataset.values || !leg) return;
    const values = JSON.parse(canvas.dataset.values);
    const labels = JSON.parse(canvas.dataset.labels);
    const colors = JSON.parse(canvas.dataset.colors);
    const mode = CHART_MODES[chartId];
    const tot = values.reduce((sum,value)=>sum+value,0) || 1;
    leg.innerHTML = labels.map((label,i) => {
      if(values[i] <= 0) return '';
      const displayVal = mode === 'number' ? `${values[i]}` : `${((values[i]/tot)*100).toFixed(1)}%`;
      return `<div class="donut-legend-item"><div class="donut-dot" style="background:${colors[i]}"></div><span class="donut-pill">${escapeHtml(label)}</span><span class="donut-pct">${displayVal}</span></div>`;
    }).join('');
    if(canvas.dataset.outsideLabel) {
      const outsideValue = parseInt(canvas.dataset.outsideValue || '0') || 0;
      const outsideTotal = parseInt(canvas.dataset.outsideTotal || String(tot)) || tot;
      const outsidePct = ((outsideValue/outsideTotal)*100).toFixed(1);
      leg.insertAdjacentHTML('beforeend', `<div class="donut-legend-item"><div class="donut-dot" style="background:#8e8e93"></div><span class="donut-pill">${escapeHtml(canvas.dataset.outsideLabel)}</span><span class="donut-pct">${mode === 'number' ? outsideValue : outsidePct+'%'}</span></div>`);
    }
    return;
  }
  const legId = `${chartId}-leg`;
  const leg = document.getElementById(legId);
  if(!leg || !leg.dataset.values) return;
  
  const values = JSON.parse(leg.dataset.values);
  const labels = JSON.parse(leg.dataset.labels);
  const colors = JSON.parse(leg.dataset.colors);
  const mode = CHART_MODES[chartId];
  const tot = values.reduce((a,b)=>a+b,0) || 1;
  
  leg.innerHTML = labels.map((l,i) => {
    if(values[i] <= 0) return '';
    const pct = ((values[i] / tot) * 100).toFixed(1);
    const displayVal = mode === 'number' ? `${values[i]}` : `${pct}%`;
    return `<div class="donut-legend-item">
      <div class="donut-dot" style="background:${colors[i]}"></div>
      <span class="donut-pill">${escapeHtml(l)}</span>
      <span class="donut-pct">${displayVal}</span>
    </div>`;
  }).join('');
};
window.updateChartLegend = updateChartLegend;

export function _curveThrough(ctx, pts) {
  const n = pts.length;
  if(n < 2) return;
  if(n === 2) { ctx.lineTo(pts[1].x, pts[1].y); return; }
  const dx = [], s = [];
  for(let i = 0; i < n - 1; i++) { dx[i] = pts[i+1].x - pts[i].x; s[i] = (pts[i+1].y - pts[i].y) / dx[i]; }
  const m = new Array(n);
  m[0] = s[0]; m[n-1] = s[n-2];
  for(let i = 1; i < n - 1; i++) m[i] = (s[i-1] * s[i] <= 0) ? 0 : (s[i-1] + s[i]) / 2;
  for(let i = 0; i < n - 1; i++) {
    if(s[i] === 0) { m[i] = 0; m[i+1] = 0; continue; }
    const aa = m[i] / s[i], bb = m[i+1] / s[i], q = aa*aa + bb*bb;
    if(q > 9) { const t = 3 / Math.sqrt(q); m[i] = t * aa * s[i]; m[i+1] = t * bb * s[i]; }
  }
  for(let i = 0; i < n - 1; i++) {
    const k = dx[i] / 3;
    ctx.bezierCurveTo(pts[i].x + k, pts[i].y + m[i]*k, pts[i+1].x - k, pts[i+1].y - m[i+1]*k, pts[i+1].x, pts[i+1].y);
  }
}

export function animLineChart(canvasId, labels, datasets, legId) {
  const canvas = document.getElementById(canvasId);
  if(!canvas) return;

  const dpr    = Math.min(window.devicePixelRatio || 1, 3);
  let logW     = canvas.offsetWidth;
  let logH     = canvas.offsetHeight;

  // Canvas belum punya ukuran nyata (mis. parent masih transisi display) —
  // tunggu satu frame lalu coba lagi, alih-alih menggambar di kanvas 0x0.
  if(logW < 10 || logH < 10) {
    requestAnimationFrame(() => animLineChart(canvasId, labels, datasets, legId));
    return;
  }

  canvas.width        = logW * dpr;
  canvas.height       = logH * dpr;
  // Do NOT set canvas.style.width/height here — CSS controls visual size
  // Setting style.height here overrides CSS !important rules on some browsers

  const ctx = canvas.getContext('2d');
  ctx.setTransform(1,0,0,1,0,0);
  ctx.scale(dpr, dpr);

  const isDark   = document.documentElement.getAttribute('data-theme') === 'dark';
  const textCol  = isDark ? '#71717a' : '#8e8e93';
  const gridCol  = isDark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.05)';

  // Padding proporsional terhadap tinggi canvas, bukan nilai fixed —
  // mencegah area grafik mengecil/hilang saat canvas pendek (mis. 180px)
  const padL = 36, padR = 14;
  const padT = Math.max(12, logH * 0.08);
  const padB = Math.max(28, logH * 0.18);
  const W    = Math.max(10, logW - padL - padR);
  const H    = Math.max(10, logH - padT - padB);

  const allVals = datasets.flatMap(d => d.values);
  const maxVal  = Math.max(...allVals, 1);
  const steps   = 4;

  const xPos = (i) => padL + (labels.length < 2 ? W / 2 : (i / (labels.length - 1)) * W);
  const yPos = (v) => padT + H - (v / maxVal) * H;

  // Duration varies with data length for feel
  const duration = 800;
  const t0 = performance.now();
  if(canvas._lcRafId) { cancelAnimationFrame(canvas._lcRafId); canvas._lcRafId = null; }

  function draw(now) {
    const progress = Math.min((now - t0) / duration, 1);
    const ease     = 1 - Math.pow(1 - progress, 3);

    ctx.clearRect(0, 0, logW, logH);

    // Grid lines + Y labels
    ctx.textAlign    = 'right';
    ctx.textBaseline = 'middle';
    ctx.font         = `600 10px Figtree, sans-serif`;
    ctx.fillStyle    = textCol;
    for(let s = 0; s <= steps; s++) {
      const v    = Math.round((maxVal / steps) * s);
      const y    = yPos(v);
      ctx.strokeStyle = gridCol;
      ctx.lineWidth   = 1;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + W, y); ctx.stroke();
      ctx.fillStyle = textCol;
      ctx.fillText(v, padL - 5, y);
    }

    // X labels
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle    = textCol;
    labels.forEach((lbl, i) => {
      ctx.fillText(lbl, xPos(i), padT + H + 8);
    });

    // Draw each dataset as animated line + area fill
    datasets.forEach(ds => {
      if(!ds.values.length) return;
      const pts = ds.values.map((v, i) => ({ x: xPos(i), y: yPos(v * ease) }));

      // Area fill with stronger gradient
      ctx.beginPath();
      ctx.moveTo(pts[0].x, padT + H);
      ctx.lineTo(pts[0].x, pts[0].y);
      _curveThrough(ctx, pts);
      ctx.lineTo(pts[pts.length-1].x, padT + H);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, padT, 0, padT + H);
      grad.addColorStop(0, ds.color + '40');
      grad.addColorStop(0.6, ds.color + '15');
      grad.addColorStop(1, ds.color + '00');
      ctx.fillStyle = grad;
      ctx.fill();

      // Glow line
      ctx.beginPath();
      ctx.strokeStyle = ds.color + '30';
      ctx.lineWidth   = 6;
      ctx.lineJoin    = 'round';
      ctx.lineCap     = 'round';
      ctx.moveTo(pts[0].x, pts[0].y); _curveThrough(ctx, pts);
      ctx.stroke();

      // Main line
      ctx.beginPath();
      ctx.strokeStyle = ds.color;
      ctx.lineWidth   = 2.5;
      ctx.lineJoin    = 'round';
      ctx.lineCap     = 'round';
      ctx.moveTo(pts[0].x, pts[0].y); _curveThrough(ctx, pts);
      ctx.stroke();

      // Dots with glow
      pts.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = ds.color;
        ctx.fill();
        ctx.strokeStyle = isDark ? '#18181b' : '#ffffff';
        ctx.lineWidth   = 2.5;
        ctx.stroke();
      });
    });

    if(progress < 1) canvas._lcRafId = requestAnimationFrame(draw);
    else canvas._lcRafId = null;
  }
  canvas._lcRafId = requestAnimationFrame(draw);

  // Legend
  if(legId) {
    const el = document.getElementById(legId);
    if(el) el.innerHTML = datasets.map(ds => `
      <div style="display:flex;align-items:center;gap:5px">
        <div style="width:10px;height:10px;border-radius:50%;background:${ds.color};flex-shrink:0"></div>
        <span style="color:var(--text2)">${ds.label}</span>
      </div>`).join('');
  }
}
window.animLineChart = animLineChart;

export function buildVitalByYear() {
  const yearSet = new Set();
  S.kelahiran.forEach(k => { if(k.tanggalLahir) yearSet.add(new Date(k.tanggalLahir).getFullYear()); });
  S.kematian.forEach(k  => { if(k.tanggalMeninggal) yearSet.add(new Date(k.tanggalMeninggal).getFullYear()); });
  if(!yearSet.size) return null;
  const years = [...yearSet].sort();
  const lahir = years.map(y => S.kelahiran.filter(k => k.tanggalLahir && new Date(k.tanggalLahir).getFullYear() === y).length);
  const mati  = years.map(y => S.kematian.filter( k => k.tanggalMeninggal && new Date(k.tanggalMeninggal).getFullYear() === y).length);
  return { labels: years.map(String), lahir, mati };
}
window.buildVitalByYear = buildVitalByYear;

export function buildVitalByMonth(tahun) {
  const bulanNama = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Ags','Sep','Okt','Nov','Des'];
  const lahir = Array(12).fill(0);
  const mati  = Array(12).fill(0);
  S.kelahiran.forEach(k => {
    if(k.tanggalLahir) { const d = new Date(k.tanggalLahir); if(d.getFullYear() === tahun) lahir[d.getMonth()]++; }
  });
  S.kematian.forEach(k => {
    if(k.tanggalMeninggal) { const d = new Date(k.tanggalMeninggal); if(d.getFullYear() === tahun) mati[d.getMonth()]++; }
  });
  return { labels: bulanNama, lahir, mati };
}
window.buildVitalByMonth = buildVitalByMonth;

export function renderDashVitalChart() {
  const titleEl = document.getElementById('c-vital-title');
  const emptyEl = document.getElementById('c-vital-empty');
  const chartEl = document.getElementById('c-vital-chart');
  const barsEl  = document.getElementById('c-vital-bars');
  const lineEl  = document.getElementById('c-vital-line');
  const legEl   = document.getElementById('c-vital-legend');

  const data = VITAL_PERIOD === 'bulanan'
    ? buildVitalByMonth(new Date().getFullYear())
    : buildVitalByYear();

  const segEl = document.querySelector('#c-vital-card .b-seg');
  if(segEl) segEl.dataset.active = VITAL_PERIOD;
  document.querySelectorAll('#c-vital-card .b-seg button').forEach(btn => {
    const on = btn.dataset.p === VITAL_PERIOD;
    btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', on);
  });

  if(titleEl) {
    titleEl.textContent = VITAL_PERIOD === 'bulanan'
      ? `Tren Kelahiran & Kematian per Bulan \u2014 ${new Date().getFullYear()}`
      : 'Tren Kelahiran & Kematian per Tahun';
  }

  // Legend
  if(legEl) legEl.innerHTML = `
    <span style="display:flex;align-items:center;gap:5px;font-size:11px;font-weight:800">
      <span style="width:10px;height:10px;border-radius:3px;background:#34c759;display:inline-block;flex-shrink:0"></span>Kelahiran
    </span>
    <span style="display:flex;align-items:center;gap:5px;font-size:11px;font-weight:800">
      <span style="width:10px;height:10px;border-radius:3px;background:#ff3b30;display:inline-block;flex-shrink:0"></span>Kematian
    </span>`;

  const isEmpty = !data || (data.lahir.every(v=>v===0) && data.mati.every(v=>v===0));
  if(isEmpty) {
    if(emptyEl) emptyEl.style.display='block';
    if(chartEl) chartEl.style.display='none';
    return;
  }
  if(emptyEl) emptyEl.style.display='none';
  if(chartEl) chartEl.style.display='block';

  if(VITAL_PERIOD === 'bulanan') {
    if(barsEl) barsEl.style.display = 'none';
    if(lineEl) {
      lineEl.style.display = 'block';
      setTimeout(() => {
        animLineChart('c-vital-line', data.labels,
          [
            { label: 'Kelahiran', values: data.lahir, color: '#34c759' },
            { label: 'Kematian',  values: data.mati,  color: '#ff3b30' },
          ],
          'c-vital-legend'
        );
      }, 60);
    }
    return;
  }

  if(lineEl) lineEl.style.display = 'none';
  if(barsEl) barsEl.style.display = 'block';
  if(!barsEl) return;

  const allVals = [...data.lahir, ...data.mati];
  const maxVal  = Math.max(...allVals, 1);
  const steps   = 4;
  const chartH  = 160; // px — area batang (tidak termasuk label X dan padding atas)

  // Grid lines HTML
  const gridLines = Array.from({length:steps+1}, (_,i)=>{
    const v = Math.round(maxVal*(steps-i)/steps);
    return `<div class="vital-grid-line" data-v="${v}"></div>`;
  }).join('');

  // Columns HTML
  const cols = data.labels.map((lbl, i) => {
    const lVal = data.lahir[i] || 0;
    const mVal = data.mati[i]  || 0;
    const lH   = Math.round((lVal/maxVal)*chartH);
    const mH   = Math.round((mVal/maxVal)*chartH);
    return `<div class="vital-col" style="position:relative;--k:${i}">
      <div class="vital-tip">${lbl}<br>
        <span style="color:#34c759">▲ ${lVal} lahir</span><br>
        <span style="color:#ff6b6b">▼ ${mVal} meninggal</span>
      </div>
      <div class="vital-bars-wrap" style="height:${chartH}px;align-items:flex-end">
        <div class="vital-bar vital-bar-l" style="height:${lH}px" title="${lVal} kelahiran"></div>
        <div class="vital-bar vital-bar-m" style="height:${mH}px" title="${mVal} kematian"></div>
      </div>
      <div class="vital-x-lbl">${lbl}</div>
    </div>`;
  }).join('');

  barsEl.innerHTML = `
    <div style="position:relative">
      <div class="vital-grid-wrap">${gridLines}</div>
      <div class="vital-chart" style="height:${chartH+28}px">${cols}</div>
    </div>`;

  // Animasi: set height ke 0 dulu, lalu ke nilai aslinya setelah paint
  const bars = barsEl.querySelectorAll('.vital-bar');
  bars.forEach(b => { b._targetH = b.style.height; b.style.height='0px'; });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    bars.forEach(b => { b.style.height = b._targetH; });
  }));
}
window.renderDashVitalChart = renderDashVitalChart;

export const toggleVitalPeriod = (cardEl) => {
  const next = (VITAL_PERIOD === 'tahunan') ? 'bulanan' : 'tahunan';
  setVitalPeriodState(next);
  renderDashVitalChart();
  if(cardEl) {
    const tooltip = cardEl.querySelector('.chart-mode-tooltip');
    if(tooltip) {
      tooltip.textContent = `Tampil Per ${next === 'tahunan' ? 'Tahun' : 'Bulan'}`;
      tooltip.style.opacity = '1';
      setTimeout(() => { tooltip.style.opacity = '0'; }, 2000);
    }
  }
};
window.toggleVitalPeriod = toggleVitalPeriod;

function _parseYMD(s) { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], +m[2]-1, +m[3]) : null; }
const _sg = n => n > 0 ? `+${n}` : (n < 0 ? `\u2212${-n}` : '0');

let _vitalBusy = false, _vitalPending = null;
export const setVitalPeriod = (p) => {
  if(_vitalBusy) { _vitalPending = p; return; }
  if(VITAL_PERIOD === p) return;
  const chart = document.getElementById('c-vital-chart'), titleEl = document.getElementById('c-vital-title');
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce || !chart || getComputedStyle(chart).display === 'none') { setVitalPeriodState(p); renderDashVitalChart(); return; }
  _vitalBusy = true;
  const seg = document.querySelector('#c-vital-card .b-seg'); if(seg) seg.dataset.active = p;
  document.querySelectorAll('#c-vital-card .b-seg button').forEach(b => { const on = b.dataset.p === p; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  const h0 = chart.offsetHeight;
  chart.style.height = h0 + 'px'; chart.classList.add('vt-hold', 'vt-out');
  if(titleEl) titleEl.classList.add('vt-title-out');
  setTimeout(() => {
    setVitalPeriodState(p);
    renderDashVitalChart();
    chart.classList.remove('vt-out');
    chart.style.height = 'auto'; const h1 = chart.offsetHeight;
    chart.style.height = h0 + 'px'; void chart.offsetHeight;
    chart.style.transition = 'height .6s cubic-bezier(.16,1,.3,1)';
    chart.style.height = h1 + 'px';
    chart.classList.add('vt-in');
    if(titleEl) { titleEl.classList.remove('vt-title-out'); titleEl.classList.add('vt-title-in'); }
    setTimeout(() => {
      chart.style.height = ''; chart.style.transition = ''; chart.classList.remove('vt-hold', 'vt-in');
      if(titleEl) titleEl.classList.remove('vt-title-in');
      _vitalBusy = false;
      const q = _vitalPending; _vitalPending = null;
      if(q && q !== VITAL_PERIOD) window.setVitalPeriod(q);
    }, 700);
  }, 280);
};
window.setVitalPeriod = setVitalPeriod;

const POP_N = 12, _MON = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Ags','Sep','Okt','Nov','Des'];
export function buildMonthlyNet(n = POP_N) {
  const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const months = Array.from({ length: n }, (_, i) => { const d = new Date(today.getFullYear(), today.getMonth() - (n - 1 - i), 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  const z = () => Array(n).fill(0), r = { months, lahir: z(), mati: z(), masuk: z(), keluar: z(), netL: z(), netP: z() }; const gq = x => x === 'P' ? 'netP' : (x === 'L' ? 'netL' : null);
  const slot = s => { const d = _parseYMD(s); if(!d || d > today) return -1; const i = (d.getFullYear() - months[0].y) * 12 + d.getMonth() - months[0].m; return (i >= 0 && i < n) ? i : -1; };
  S.kelahiran.forEach(k => { const i = slot(k.tanggalLahir); if(i < 0) return; r.lahir[i]++; const q = gq(k.jenisKelamin); if(q) r[q][i]++; });
  S.kematian.forEach(k => { const i = slot(k.tanggalMeninggal); if(i < 0) return; r.mati[i]++; const q = gq(k.jenisKelamin); if(q) r[q][i]--; });
  S.mobilitas.forEach(k => { const i = slot(k.tanggalPindah); if(i < 0) return; const ms = k.jenis === 'masuk'; (ms ? r.masuk : r.keluar)[i]++; const q = gq(k.jenisKelamin); if(q) r[q][i] += ms ? 1 : -1; });
  r.net = r.lahir.map((v, i) => v + r.masuk[i] - r.mati[i] - r.keluar[i]);
  return r;
}
let _popDone = false, _popRO = null, _popW = 0, _popRAF = 0, _popBack = 0;
export const renderPopGrowth = () => {
  const box = document.getElementById('pop-chart'); if(!box) return;
  const n = POP_N, L = n - 1, d = buildMonthlyNet(n), v = d.net, sum = v.reduce((a, b) => a + b, 0);
  const sgn = x => x > 0 ? 'up' : x < 0 ? 'dn' : 'eq';
  document.getElementById('pop-chip').className = 'pop-chip ' + sgn(sum);
  document.getElementById('pop-chip').innerHTML = `<span class="pop-arrow" aria-hidden="true">${sum > 0 ? '▲' : sum < 0 ? '▼' : '='}</span><b>${_sg(sum)}</b><span class="pop-chip-sub">Pertumbuhan bersih penduduk</span>`;
  document.getElementById('pop-sub').innerHTML = `<b class="${sgn(v[L])}">${_sg(v[L])}</b> bulan ini<i class="pop-sep" aria-hidden="true"></i><span>bulan lalu <b class="${sgn(v[L-1])}">${_sg(v[L-1])}</b></span>`;
  box.setAttribute('aria-label', `Pertumbuhan bersih penduduk per bulan selama ${n} bulan terakhir: total ${_sg(sum)}, bulan ini ${_sg(v[L])}. Gunakan panah kiri dan kanan untuk melihat tiap bulan.`);
  if(!_popRO && window.ResizeObserver) { _popRO = new ResizeObserver(() => { if(Math.abs(box.clientWidth - _popW) > 2) renderPopGrowth(); }); _popRO.observe(box); }
  const W = Math.round(box.clientWidth); if(W < 80) return;
  _popW = W; cancelAnimationFrame(_popRAF); clearTimeout(_popBack);
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const H = 122, padX = 8, padT = 54, padB = 10, f = q => q.toFixed(1);
  let lo = Math.min(0, ...v), hi = Math.max(0, ...v); if(hi - lo < 2) { hi += 1; lo -= 1; }
  const sp = hi - lo; lo -= sp * .08; hi += sp * .08;
  const X = i => padX + i / (n - 1) * (W - 2 * padX), Y = q => padT + (1 - (q - lo) / (hi - lo)) * (H - padT - padB), zy = Y(0);
  const pts = v.map((q, i) => ({ x: X(i), y: Y(q) })), parts = [`M${f(pts[0].x)} ${f(pts[0].y)}`];
  _curveThrough({ lineTo: (a, b) => parts.push(`L${f(a)} ${f(b)}`), bezierCurveTo: (a, b, c, e, g, k) => parts.push(`C${[a,b,c,e,g,k].map(f).join(' ')}`) }, pts);
  const line = parts.join(' '), area = `${line} L${f(pts[L].x)} ${f(zy)} L${f(pts[0].x)} ${f(zy)}Z`, zr = Math.min(1, Math.max(0, zy / H));
  const st = (c, o) => `<stop offset="${o[0]}" style="stop-color:var(--pop-${c});stop-opacity:${o[1]}"/>`;
  box.classList.toggle('is-static', _popDone);
  box.innerHTML = `<svg class="pop-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
    <defs>
      <linearGradient id="popFU" gradientUnits="userSpaceOnUse" x1="0" y1="${padT}" x2="0" y2="${f(zy)}">${st('up',[0,.34])}${st('up',[1,0])}</linearGradient>
      <linearGradient id="popFD" gradientUnits="userSpaceOnUse" x1="0" y1="${f(zy)}" x2="0" y2="${H - padB}">${st('dn',[0,0])}${st('dn',[1,.3])}</linearGradient>
      <linearGradient id="popLG" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${H}">${st('up',[0,1])}${st('up',[zr.toFixed(3),1])}${st('dn',[zr.toFixed(3),1])}${st('dn',[1,1])}</linearGradient>
      <clipPath id="popCU"><rect x="0" y="0" width="${W}" height="${f(zy)}"/></clipPath><clipPath id="popCD"><rect x="0" y="${f(zy)}" width="${W}" height="${f(H - zy)}"/></clipPath>
    </defs>
    <line class="pop-zero" x1="${padX}" x2="${W - padX}" y1="${f(zy)}" y2="${f(zy)}"/>
    <path class="pop-area" d="${area}" clip-path="url(#popCU)" fill="url(#popFU)"/><path class="pop-area" d="${area}" clip-path="url(#popCD)" fill="url(#popFD)"/>
    <path class="pop-line" id="pop-line" pathLength="1" d="${line}" stroke="url(#popLG)"/><path class="pop-spark" pathLength="1" d="${line}"/>
    <g transform="translate(${f(pts[L].x)} ${f(pts[L].y)})"><circle class="pop-halo ${sgn(v[L])}" r="5"/><circle class="pop-halo h2 ${sgn(v[L])}" r="5"/></g>
    <line class="pop-cross" id="pop-cross" x1="0" x2="0" y1="${padT - 4}" y2="${H - padB}"/><circle class="pop-act" id="pop-act" cx="0" cy="0" r="5"/>
  </svg>
  <div class="pop-tip" id="pop-tip" aria-live="off"></div>
  <div class="pop-axis" aria-hidden="true"><span>${_MON[d.months[0].m]} ${d.months[0].y}</span><span>${_MON[d.months[L].m]} ${d.months[L].y}</span></div>`;
  const lineEl = box.querySelector('#pop-line'), cross = box.querySelector('#pop-cross'), act = box.querySelector('#pop-act'), tip = box.querySelector('#pop-tip'), areas = box.querySelectorAll('.pop-area');
  let cur = -1;
  const show = (i, px, py) => {
    if(i !== cur) {
      cur = i; const m = d.months[i];
      tip.innerHTML = `<div class="pop-tip-h"><span>${_MON[m.m]} ${m.y}</span><b class="${sgn(v[i])}">${_sg(v[i])}</b></div><div class="pop-tip-b">Lahir <b>${d.lahir[i]}</b> · Masuk <b>${d.masuk[i]}</b> · Meninggal <b>${d.mati[i]}</b> · Keluar <b>${d.keluar[i]}</b></div>`;
      act.setAttribute('class', 'pop-act ' + sgn(v[i]));
    }
    const x = px ?? pts[i].x, y = py ?? pts[i].y, tw = tip.offsetWidth;
    cross.style.transform = `translateX(${f(x)}px)`; act.style.transform = `translate(${f(x)}px,${f(y)}px)`;
    tip.style.transform = `translateX(${f(Math.max(0, Math.min(W - tw, x - tw / 2)))}px)`;
  };
  const idxAt = cx => Math.max(0, Math.min(L, Math.round((cx - box.getBoundingClientRect().left - padX) / (W - 2 * padX) * L)));
  const finish = () => { cancelAnimationFrame(_popRAF); box.classList.remove('is-intro'); lineEl.style.strokeDashoffset = ''; areas.forEach(a => a.style.opacity = ''); _popDone = true; box.classList.add('is-static'); if(!reduce) box.classList.add('is-live'); show(L); };
  box.onpointermove = e => { if(box.classList.contains('is-intro')) finish(); clearTimeout(_popBack); show(idxAt(e.clientX)); };
  box.onpointerleave = () => { clearTimeout(_popBack); _popBack = setTimeout(() => show(L), 900); };
  box.onkeydown = e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if(e.key === 'Home') show(0); else if(e.key === 'End') show(L); else if(k) { if(box.classList.contains('is-intro')) finish(); show(Math.max(0, Math.min(L, (cur < 0 ? L : cur) + k))); } else return; e.preventDefault(); };
  box.onfocus = () => tip.setAttribute('aria-live', 'polite'); box.onblur = () => tip.setAttribute('aria-live', 'off');
  if(_popDone || reduce) { _popDone = true; box.classList.remove('is-intro'); if(!reduce) box.classList.add('is-live'); show(L); return; }
  box.classList.add('is-intro'); const total = lineEl.getTotalLength(), t0 = performance.now(), DUR = 1700;
  show(0, pts[0].x, pts[0].y);
  const step = now => {
    const t = Math.min(1, (now - t0) / DUR), p = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, pt = lineEl.getPointAtLength(total * p);
    lineEl.style.strokeDashoffset = 1 - p; areas.forEach(a => a.style.opacity = Math.min(1, p * p * 1.4));
    show(idxAt(box.getBoundingClientRect().left + pt.x), pt.x, pt.y);
    if(t < 1) _popRAF = requestAnimationFrame(step); else finish();
  };
  _popRAF = requestAnimationFrame(step);
};
window.renderPopGrowth = renderPopGrowth;

export function kkChangeMonth() {
  const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), y = today.getFullYear(), m = today.getMonth();
  const inMonth = d => !!d && d <= today && d.getFullYear() === y && d.getMonth() === m;
  const baru = new Set();
  S.mobilitas.forEach(k => { if(k.jenis === 'masuk' && k.alasanMasuk === 'Pembuatan KK Baru' && k.kkTarget && inMonth(_parseYMD(k.tanggalPindah))) baru.add(k.kkTarget); });
  const lastExit = {};
  const note = (noKK, s) => { const d = _parseYMD(s); if(!noKK || !d || d > today) return; if(!lastExit[noKK] || d > lastExit[noKK]) lastExit[noKK] = d; };
  S.mobilitas.forEach(k => { if(k.jenis === 'keluar') note(k.noKKLama, k.tanggalPindah); });
  S.kematian.forEach(k => note(k.noKK, k.tanggalMeninggal));
  let hilang = 0;
  Object.keys(lastExit).forEach(no => { if(inMonth(lastExit[no]) && S.penduduk.some(p => p.noKK === no) && !kkHasActiveMember(no)) hilang++; });
  return { baru: baru.size, hilang, net: baru.size - hilang, label: `${_MON[m]} ${y}` };
}

export function kkGrowth() {
  const c = kkChangeMonth(), cls = c.net > 0 ? 'up' : c.net < 0 ? 'dn' : 'eq';
  const tip = `Perubahan jumlah KK bulan ini (${c.label}) berdasarkan catatan Mobilitas dan Kematian: +${c.baru} KK baru lewat pindah masuk, −${c.hilang} KK yang seluruh anggotanya pindah keluar atau meninggal. KK yang dibuat atau dihapus langsung di menu Kartu Keluarga tidak dihitung.`;
  return { chip: `<div class="pop-chip ${cls}" title="${tip}" aria-label="${tip}"><span class="pop-arrow" aria-hidden="true">${c.net > 0 ? '▲' : c.net < 0 ? '▼' : '='}</span><b>${_sg(c.net)}</b><span class="pop-chip-sub">1 bulan terakhir</span></div>`, sub: '' };
}

export function eventMonthChip(records, dateField, label, tone) {
  const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const periodStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29);
  const periodEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const count = records.filter(record => {
    const date = _parseYMD(record[dateField]);
    return date && date >= periodStart && date < periodEnd;
  }).length;
  const cls = count ? tone : 'eq', marker = count ? '+' : '';
  const tip = `${label} dalam 30 hari terakhir hingga hari ini: ${count}.`;
  return `<div class="pop-chip ${cls}" title="${tip}" aria-label="${tip}"><span class="pop-arrow" aria-hidden="true">${marker}</span><b>${count}</b><span class="pop-chip-sub">30 hari terakhir</span></div>`;
}

let _gd = { lk: 0, pr: 0, tot: 0 }, _gdIO = null, _gdReady = false;
function _gdCount(el, to, fmt) {
  const from = parseFloat(el.dataset.v || '0'); el.dataset.v = to;
  cancelAnimationFrame(+el.dataset.raf || 0);
  if(from === to || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) { el.textContent = fmt(to); return; }
  const t0 = performance.now(), D = 900;
  const tick = now => { const p = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(from + (to - from) * e); if(p < 1) el.dataset.raf = requestAnimationFrame(tick); };
  el.dataset.raf = requestAnimationFrame(tick);
}

function _gdFit(el, text) {
  const info = el.parentElement, col = info.parentElement;
  const stacked = getComputedStyle(col).flexDirection === 'column';
  const avail = (stacked ? col.clientWidth - 22 : info.clientWidth) - 1;
  if(avail <= 0) return;
  const prev = el.textContent, ps = el.style.cssText;
  el.style.fontSize = ''; el.style.display = 'inline-block'; el.style.width = 'max-content'; el.textContent = text;
  const base = parseFloat(getComputedStyle(el).fontSize), w = el.offsetWidth;
  el.style.cssText = ps; el.textContent = prev;
  el.style.fontSize = (w > avail ? Math.max(14, Math.floor(base * avail / w * 2) / 2) : base) + 'px';
}
let _gdRO = null;
function _gdFitAll() { ['m', 'f'].forEach(k => { const el = document.getElementById(`gd-${k}-num`); if(el && el.dataset.final) _gdFit(el, el.dataset.final); }); }
export const renderGenderIcons = (lk, pr, tot) => {
  if(lk !== undefined) _gd = { lk, pr, tot };
  const card = document.getElementById('card-gender'); if(!card) return;
  if(!_gdReady) {
    if(card.offsetParent === null || !window.IntersectionObserver) { if(card.offsetParent !== null) _gdReady = true; }
    if(!_gdReady) { if(!_gdIO && window.IntersectionObserver) { _gdIO = new IntersectionObserver(es => { if(es.some(e => e.isIntersecting)) { _gdReady = true; _gdIO.disconnect(); renderGenderIcons(); } }); _gdIO.observe(card); } return; }
  }
  if(!_gdRO && window.ResizeObserver) { _gdRO = new ResizeObserver(_gdFitAll); _gdRO.observe(card); if(document.fonts && document.fonts.ready) document.fonts.ready.then(_gdFitAll); }
  const T = _gd.tot || (_gd.lk + _gd.pr), pctMode = CHART_MODES['c-gender'] === 'percentage';
  const d = buildMonthlyNet(), L = POP_N - 1, sgn = x => x > 0 ? 'up' : x < 0 ? 'dn' : 'eq';
  [['m', _gd.lk, d.netL[L], 'Laki-laki'], ['f', _gd.pr, d.netP[L], 'Perempuan']].forEach(([k, n, net, lbl]) => {
    const col = document.getElementById('gd-' + k), share = T ? n / T : 0;
    col.querySelector('.gd-liquid').style.setProperty('--lvl', (n > 0 ? Math.max(share, .05) : 0).toFixed(3));
    const numEl = document.getElementById(`gd-${k}-num`), finalTxt = pctMode ? (share * 100).toFixed(1) + '%' : String(n);
    numEl.dataset.final = finalTxt; _gdFit(numEl, finalTxt);
    _gdCount(numEl, pctMode ? share * 100 : n, pctMode ? v => v.toFixed(1) + '%' : v => String(Math.round(v)));
    const chip = document.getElementById(`gd-${k}-chip`);
    chip.className = 'pop-chip sm ' + sgn(net);
    chip.innerHTML = `<span class="pop-arrow" aria-hidden="true">${net > 0 ? '▲' : net < 0 ? '▼' : '='}</span><b>${_sg(net)}</b>`;
    chip.setAttribute('title', `Pertumbuhan bersih ${lbl.toLowerCase()} bulan ini: ${_sg(net)} (lahir + masuk − meninggal − keluar)`);
    chip.setAttribute('aria-label', `${lbl} bulan ini ${_sg(net)}`);
  });
};
window.renderGenderIcons = renderGenderIcons;

const KS_LBL = ['Belum Kawin', 'Kawin', 'Cerai Hidup', 'Cerai Mati'];
let _ks = [0, 0, 0, 0], _ksReady = false, _ksIO = null, _ksRO = null;
function _ksFit(el, text) {
  const tile = el.parentElement, cs = getComputedStyle(tile);
  const avail = tile.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 1;
  if(avail <= 0) return;
  const prev = el.textContent, ps = el.style.cssText;
  el.style.fontSize = ''; el.style.display = 'inline-block'; el.style.width = 'max-content'; el.textContent = text;
  const base = parseFloat(getComputedStyle(el).fontSize), w = el.offsetWidth;
  el.style.cssText = ps; el.textContent = prev;
  el.style.fontSize = (w > avail ? Math.max(14, Math.floor(base * avail / w * 2) / 2) : base) + 'px';
}
function _ksFitAll() { for(let i = 0; i < 4; i++) { const el = document.getElementById(`ks-${i}-num`); if(el && el.dataset.final) _ksFit(el, el.dataset.final); } }
export const renderKawinTiles = (vals) => {
  if(vals) _ks = vals.slice();
  const card = document.getElementById('card-kawin'), grid = document.getElementById('c-kawin'); if(!card || !grid) return;
  if(!_ksReady) {
    if(card.offsetParent !== null || !window.IntersectionObserver) _ksReady = true;
    else { if(!_ksIO) { _ksIO = new IntersectionObserver(es => { if(es.some(e => e.isIntersecting)) { _ksReady = true; _ksIO.disconnect(); renderKawinTiles(); } }); _ksIO.observe(card); } return; }
  }
  if(grid.classList.contains('is-pre')) { grid.classList.remove('is-pre'); grid.classList.add('is-in'); }
  if(!_ksRO && window.ResizeObserver) { _ksRO = new ResizeObserver(_ksFitAll); _ksRO.observe(card); if(document.fonts && document.fonts.ready) document.fonts.ready.then(_ksFitAll); }
  const sum = _ks.reduce((a, b) => a + b, 0), pct = CHART_MODES['c-kawin'] === 'percentage';
  _ks.forEach((n, i) => {
    const el = document.getElementById(`ks-${i}-num`), share = sum ? n / sum : 0, txt = pct ? (share * 100).toFixed(1) + '%' : String(n);
    el.dataset.final = txt; _ksFit(el, txt);
    _gdCount(el, pct ? share * 100 : n, pct ? v => v.toFixed(1) + '%' : v => String(Math.round(v)));
    el.parentElement.setAttribute('aria-label', `${KS_LBL[i]}: ${txt}`);
  });
};
window.renderKawinTiles = renderKawinTiles;

let _mb = { masuk: 0, keluar: 0 }, _mbReady = false, _mbIO = null, _mbRO = null;
function _mbFit(el, text) {
  const avail = el.clientWidth - 1; if(avail <= 0) return;
  const prev = el.textContent, ps = el.style.cssText;
  el.style.fontSize = ''; el.style.display = 'inline-block'; el.style.width = 'max-content'; el.textContent = text;
  const base = parseFloat(getComputedStyle(el).fontSize), w = el.offsetWidth;
  el.style.cssText = ps; el.textContent = prev;
  el.style.fontSize = (w > avail ? Math.max(13, Math.floor(base * avail / w * 2) / 2) : base) + 'px';
}
function _mbFitAll() { ['in', 'out'].forEach(k => { const el = document.getElementById(`mb-${k}-num`); if(el && el.dataset.final) _mbFit(el, el.dataset.final); }); }
export const renderMobTiles = (masuk, keluar) => {
  if(masuk !== undefined) _mb = { masuk, keluar };
  const card = document.getElementById('card-mob'), grid = document.getElementById('c-mob'); if(!card || !grid) return;
  if(!_mbReady) {
    if(card.offsetParent !== null || !window.IntersectionObserver) _mbReady = true;
    else { if(!_mbIO) { _mbIO = new IntersectionObserver(es => { if(es.some(e => e.isIntersecting)) { _mbReady = true; _mbIO.disconnect(); renderMobTiles(); } }); _mbIO.observe(card); } return; }
  }
  if(grid.classList.contains('is-pre')) { grid.classList.remove('is-pre'); grid.classList.add('is-in'); setTimeout(() => { grid.classList.remove('is-in'); grid.classList.add('is-set'); }, 1300); }
  if(!_mbRO && window.ResizeObserver) { _mbRO = new ResizeObserver(_mbFitAll); _mbRO.observe(card); if(document.fonts && document.fonts.ready) document.fonts.ready.then(_mbFitAll); }
  [['in', _mb.masuk, 'masuk'], ['out', _mb.keluar, 'keluar']].forEach(([k, n, lbl]) => {
    const el = document.getElementById(`mb-${k}-num`), txt = String(n);
    el.dataset.final = txt; _mbFit(el, txt);
    _gdCount(el, n, v => String(Math.round(v)));
    el.closest('.mb-tile').setAttribute('aria-label', `Pindah ${lbl}: ${txt}`);
  });
};
window.renderMobTiles = renderMobTiles;
