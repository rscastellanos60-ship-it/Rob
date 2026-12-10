/*
 * paneles.js — Paneles interactivos al estilo "panel de indicadores":
 * botones de filtro (año / empresa / dirección y meses), tarjetas con íconos,
 * barras por mes, real vs meta, medidor y anillos.
 *
 *  - Panel de SST              (archivo TH-ST-FO-082)
 *  - Panel de Gestión Humana   (bases: planta, retiros, vacantes)
 *  - Panel de Desarrollo       (inducción y desempeño)
 */
(function (global) {
  'use strict';

  const MES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
  const MES_LARGO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  /* ---------- utilidades de interfaz ---------- */
  function h(tag, attrs, ...children) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(n.style, v);
      else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat()) if (c != null && c !== false) n.append(c.nodeType ? c : document.createTextNode(String(c)));
    return n;
  }

  const ICONOS = {
    casco: '<path d="M12 4a7 7 0 0 0-7 7v1h14v-1a7 7 0 0 0-7-7zm-1.5-.8V7h3V3.2a7.6 7.6 0 0 0-3 0zM3 13h18v2.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 15.5z"/><path d="M8 17h8v1.5a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 18.5z" opacity=".55"/>',
    botiquin: '<path d="M9 3h6a2 2 0 0 1 2 2v2h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h3V5a2 2 0 0 1 2-2zm0 4h6V5H9zm1.5 4v2.5H8v3h2.5V19h3v-2.5H16v-3h-2.5V11z"/>',
    calendario: '<path d="M7 2h2v2h6V2h2v2h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2zM5 9v11h14V9zm4.4 2.6L12 14.2l2.6-2.6 1.4 1.4-2.6 2.6 2.6 2.6-1.4 1.4-2.6-2.6-2.6 2.6L8 17.6l2.6-2.6L8 12.4z"/>',
    termometro: '<path d="M10 3a2.5 2.5 0 0 1 5 0v9.3a5 5 0 1 1-5 0zm2.5 6a1 1 0 0 0-1 1v4.2a2.5 2.5 0 1 0 2 0V10a1 1 0 0 0-1-1z"/><path d="M17 5h4v2h-4zm0 4h3v2h-3z" opacity=".6"/>',
    escudo: '<path d="M12 2 4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5zm-1.2 14.2-3.5-3.5 1.4-1.4 2.1 2.1 4.8-4.8 1.4 1.4z"/>',
    personas: '<circle cx="8" cy="5" r="2.3"/><circle cx="16.5" cy="6" r="2"/><path d="M5 9h6a2 2 0 0 1 2 2v4h-1.6v7H8.9v-5H7.1v5H4.6v-7H3v-4a2 2 0 0 1 2-2zm9.6 1.2h3.8a1.8 1.8 0 0 1 1.8 1.8v3.6h-1.4V22h-2.2v-5.4h-.8V22h-1.6v-6.4H14v-4h.6z"/>',
    salida: '<path d="M4 3h10v2H6v14h8v2H4zm12.2 4.2L21 12l-4.8 4.8-1.4-1.4 2.4-2.4H9v-2h8.2l-2.4-2.4z"/>',
    vacante: '<circle cx="9" cy="7" r="3.5"/><path d="M2 20c0-3.6 3.1-6 7-6s7 2.4 7 6v1H2zm16-11h2v3h3v2h-3v3h-2v-3h-3v-2h3z"/>',
    rotacion: '<path d="M12 4V1L8 5l4 4V6a6 6 0 0 1 6 6c0 1-.25 1.95-.7 2.78l1.46 1.46A8 8 0 0 0 20 12a8 8 0 0 0-8-8zm-6 8c0-1 .25-1.95.7-2.78L5.24 7.76A8 8 0 0 0 4 12a8 8 0 0 0 8 8v3l4-4-4-4v3a6 6 0 0 1-6-6z"/>',
    birrete: '<path d="M12 3 1 9l11 6 9-4.9V17h2V9zM5 13.2v4L12 21l7-3.8v-4L12 17z"/>',
    check: '<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm-1.3 14.6-4.2-4.2 1.4-1.4 2.8 2.8 5.8-5.8 1.4 1.4z"/>',
    reloj: '<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8zm1-13h-2v6l5 3 1-1.6-4-2.4z"/>',
    equis: '<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm3.6 12.2-1.4 1.4L12 13.4l-2.2 2.2-1.4-1.4 2.2-2.2-2.2-2.2 1.4-1.4 2.2 2.2 2.2-2.2 1.4 1.4-2.2 2.2z"/>',
    estrella: '<path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/>',
    menos: '<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm5 11H7v-2h10z"/>',
    filtro: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
  };
  function icono(name, size = 22) {
    const s = document.createElement('span');
    s.className = 'pi-ico';
    s.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICONOS[name] || ''}</svg>`;
    return s;
  }

  function tokens() {
    const cs = getComputedStyle(document.documentElement);
    const v = (n) => cs.getPropertyValue(n).trim();
    return {
      text: v('--text'), text2: v('--text-2'), muted: v('--muted'), grid: v('--grid'), surface: v('--surface'),
      s: [1, 2, 3, 4, 5, 6].map((i) => v('--series-' + i)), other: v('--series-other'),
      up: v('--up'), down: v('--down'), font: v('--font') || 'system-ui',
    };
  }
  const COLOR = { verde: 0, oro: 1, azul: 2, lima: 3, violeta: 4, rojo: 5 };
  const serie = (t, name) => t.s[COLOR[name]];
  function alpha(color, a) {
    if (!color || color[0] !== '#') return color;
    const n = parseInt(color.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  const nf = (d) => new Intl.NumberFormat('es-CO', { maximumFractionDigits: d, minimumFractionDigits: 0 });
  const fmtN = (v, d = 0) => (v == null || isNaN(v) ? '—' : nf(d).format(v));
  const fmtP = (v, d = 1) => (v == null || isNaN(v) ? '—' : new Intl.NumberFormat('es-CO', { style: 'percent', maximumFractionDigits: d, minimumFractionDigits: 0 }).format(v));

  let registerChart = (canvas, cfgFn) => new Chart(canvas, cfgFn());
  const active = []; // gráficos del panel visible (se destruyen al cambiar un filtro)
  function chart(holder, height, cfgFn) {
    const wrap = h('div', { class: 'pi-chart', style: { height: height + 'px' } });
    const canvas = h('canvas', { role: 'img' });
    wrap.append(canvas);
    holder.append(wrap);
    active.push(registerChart(canvas, cfgFn));
    return canvas;
  }
  function destroyCharts() {
    while (active.length) {
      const e = active.pop();
      try {
        (e && e.chart ? e.chart : e).destroy();
      } catch (err) {
        /* ya destruido */
      }
    }
  }

  // Valor al final de cada barra
  const etiquetas = {
    id: 'piLabels',
    afterDatasetsDraw(c, _a, o) {
      if (!o || !o.enabled) return;
      const t = tokens();
      const ctx = c.ctx;
      ctx.save();
      ctx.font = `650 11px ${t.font}`;
      c.data.datasets.forEach((ds, di) => {
        const meta = c.getDatasetMeta(di);
        if (meta.hidden || meta.type === 'line') return;
        meta.data.forEach((bar, i) => {
          const v = ds.data[i];
          if (v == null || (o.skipZero && v === 0)) return;
          const text = o.format ? o.format(v) : fmtN(v);
          const p = bar.getProps(['x', 'y', 'base', 'width', 'height'], true);
          ctx.fillStyle = t.text2;
          const stacked = c.options.scales && c.options.scales.x && c.options.scales.x.stacked;
          if (stacked && c.options.indexAxis === 'y') {
            // apiladas: número dentro del segmento, solo si cabe
            const w = Math.abs(p.x - p.base);
            if (w < ctx.measureText(text).width + 8) return;
            ctx.fillStyle = '#fff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(text, (p.x + p.base) / 2, p.y);
          } else if (c.options.indexAxis === 'y') {
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(text, Math.max(p.x, p.base) + 5, p.y);
          } else {
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.fillText(text, p.x, Math.min(p.y, p.base) - 4);
          }
        });
      });
      ctx.restore();
    },
  };

  // Texto en el centro de medidores y anillos
  const centro = {
    id: 'piCenter',
    afterDraw(c, _a, o) {
      if (!o || !o.text) return;
      const arc = c.getDatasetMeta(0).data[0];
      if (!arc) return;
      const { x, y, innerRadius, outerRadius } = arc.getProps(['x', 'y', 'innerRadius', 'outerRadius'], true);
      const t = tokens();
      const ctx = c.ctx;
      const size = Math.max(16, Math.min(34, innerRadius * 0.42));
      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = t.text;
      ctx.font = `760 ${size}px ${t.font}`;
      ctx.textBaseline = o.half ? 'alphabetic' : 'middle';
      ctx.fillText(o.text, x, o.half ? y - 6 : y - (o.sub ? size * 0.2 : 0));
      if (o.sub) {
        ctx.fillStyle = t.muted;
        ctx.font = `600 ${Math.max(10, size * 0.38)}px ${t.font}`;
        ctx.textBaseline = 'top';
        ctx.fillText(o.sub, x, o.half ? y + 2 : y + size * 0.42);
      }
      if (o.half && o.ends) {
        ctx.fillStyle = t.muted;
        ctx.font = `600 11px ${t.font}`;
        ctx.textBaseline = 'top';
        ctx.fillText(o.ends[0], x - (innerRadius + outerRadius) / 2, y + 4);
        ctx.fillText(o.ends[1], x + (innerRadius + outerRadius) / 2, y + 4);
      }
      ctx.restore();
    },
  };

  // Etiquetas largas en dos líneas
  function partir(l, max = 18) {
    const words = String(l).split(' ');
    if (String(l).length <= max || words.length < 2) return l;
    let a = '';
    while (words.length && (a + ' ' + words[0]).trim().length <= Math.max(max, words[0].length)) a = (a + ' ' + words.shift()).trim();
    return words.length ? [a, words.join(' ')] : a;
  }

  // Ancho del eje de categorías según la etiqueta más larga (evita que se corten)
  const ajustarEje = (labels) => (scale) => {
    const ctx = scale.ctx;
    ctx.save();
    ctx.font = `600 11.5px ${tokens().font}`;
    const w = Math.max(0, ...labels.flatMap((l) => [].concat(partir(l))).map((l) => ctx.measureText(String(l)).width));
    ctx.restore();
    scale.width = Math.min(w + 14, scale.chart.width * 0.48);
  };

  /* ---------- componentes ---------- */
  function tarjeta(title, extra, span) {
    const card = h('article', { class: 'card pi-card', style: { gridColumn: `span ${span || 4}` } },
      h('div', { class: 'pi-card__head' }, h('h3', { class: 'pi-card__title' }, title), extra || null));
    const body = h('div', { class: 'pi-card__body' });
    card.append(body);
    card._body = body;
    return card;
  }

  function kpi({ icon, color, value, label, sub }) {
    return h('div', { class: `card pi-kpi pi-kpi--${color}` },
      h('div', { class: 'pi-kpi__icon' }, icono(icon, 30)),
      h('div', { class: 'pi-kpi__text' },
        h('div', { class: 'pi-kpi__value' }, value),
        h('div', { class: 'pi-kpi__label' }, label),
        sub ? h('div', { class: 'pi-kpi__sub' }, sub) : null));
  }

  function botones(options, value, onChange, label, opts = {}) {
    const g = h('div', { class: 'pi-seg' + (opts.months ? ' pi-seg--months' : ''), role: 'group', 'aria-label': label });
    options.forEach((o) => {
      const b = h('button', { type: 'button', class: 'pi-btn', 'aria-pressed': String(o.value === value), disabled: o.disabled || null, title: o.title || null }, o.label);
      b.addEventListener('click', () => onChange(o.value));
      g.append(b);
    });
    return g;
  }

  function leyenda(items) {
    return h('div', { class: 'pi-legend' }, ...items.map((i) => h('span', { class: 'pi-legend__item' },
      i.icon ? icono(i.icon, 14) : h('span', { class: 'pi-legend__sw' + (i.line ? ' pi-legend__sw--line' : ''), style: { background: i.color } }), i.label)));
  }

  // Barras horizontales por mes (una o varias series)
  function barrasMes(card, { labels, series, highlight, format, height, stacked }) {
    const t = tokens();
    if (series.length > 1) card._body.append(leyenda(series.map((s) => ({ label: s.name, color: s.color }))));
    chart(card._body, height || Math.max(260, labels.length * 28 + 40), () => ({
      type: 'bar',
      data: {
        labels: labels.map((l) => partir(l)),
        datasets: series.map((s) => ({
          label: s.name,
          data: s.values,
          backgroundColor: labels.map((_, i) => (highlight == null || highlight === i ? s.color : alpha(s.color, 0.38))),
          borderRadius: stacked ? 0 : 4,
          borderSkipped: 'start',
          borderWidth: stacked ? { right: 2 } : 0,
          borderColor: t.surface,
          categoryPercentage: 0.78,
          barPercentage: series.length > 1 && !stacked ? 0.92 : 0.78,
          maxBarThickness: 26,
        })),
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 350 },
        layout: { padding: { right: 34 } },
        scales: {
          x: { display: false, stacked: !!stacked, beginAtZero: true, grace: '8%' },
          y: { stacked: !!stacked, grid: { display: false }, border: { display: false }, afterFit: ajustarEje(labels), ticks: { color: t.text2, font: { size: 11.5, weight: '600' } } },
        },
        plugins: {
          legend: { display: false },
          tooltip: { mode: 'index', intersect: false, callbacks: { label: (c) => ` ${c.dataset.label}: ${format ? format(c.raw) : fmtN(c.raw, 2)}` } },
          piLabels: { enabled: true, format: format || ((v) => fmtN(v, 1)), skipZero: !!stacked },
        },
      },
      plugins: [etiquetas],
    }));
  }

  // Columnas real vs meta: verde si cumple, rojo si no; línea con la meta
  function realVsMeta(card, { labels, values, metas, better, format, highlight }) {
    const t = tokens();
    const hasMeta = metas.some((m) => m != null);
    const ok = (v, m) => m == null || v == null || (better === 'lower' ? v <= m + 1e-12 : v >= m - 1e-12);
    const color = (v, i) => {
      const base = !hasMeta ? t.s[0] : ok(v, metas[i]) ? t.up : t.down;
      return highlight == null || highlight === i ? base : alpha(base, 0.45);
    };
    card._body.append(leyenda(hasMeta
      ? [{ icon: 'check', label: 'Cumple la meta' }, { icon: 'equis', label: 'No cumple' }, { line: true, color: t.text, label: 'Meta' }]
      : [{ color: t.s[0], label: 'Resultado del mes' }]));
    chart(card._body, 270, () => ({
      type: 'bar',
      data: {
        labels,
        datasets: [
          { type: 'bar', label: 'Resultado', data: values, backgroundColor: values.map(color), borderRadius: 4, borderSkipped: 'start', maxBarThickness: 34, order: 2 },
          hasMeta ? { type: 'line', label: 'Meta', data: metas, borderColor: t.text, backgroundColor: t.text, borderWidth: 2, pointRadius: 0, pointHoverRadius: 3, stepped: 'middle', order: 1 } : null,
        ].filter(Boolean),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 350 },
        interaction: { mode: 'index', intersect: false },
        scales: {
          x: { grid: { display: false }, border: { color: t.grid }, ticks: { color: t.text2, font: { size: 11 } } },
          y: { beginAtZero: true, grace: '10%', grid: { color: t.grid }, border: { display: false }, ticks: { color: t.text2, font: { size: 11 }, maxTicksLimit: 6, callback: (v) => format(v) } },
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (c) => ` ${c.dataset.label}: ${format(c.raw)}`,
              afterBody: (items) => {
                const i = items[0] && items[0].dataIndex;
                if (!hasMeta || values[i] == null || metas[i] == null) return '';
                return ok(values[i], metas[i]) ? '✓ Cumple la meta' : '✗ No cumple la meta';
              },
            },
          },
        },
      },
    }));
  }

  // Medidor semicircular (como "Capacitaciones realizadas")
  function medidor(card, { value, meta, better = 'higher', note }) {
    const t = tokens();
    const v = value == null ? 0 : Math.max(0, Math.min(1, value));
    const cumple = meta == null ? null : better === 'lower' ? value <= meta : value >= meta;
    const color = cumple == null ? t.s[2] : cumple ? t.up : t.down;
    chart(card._body, 190, () => ({
      type: 'doughnut',
      data: { labels: ['Resultado', 'Restante'], datasets: [{ data: [v, 1 - v], backgroundColor: [color, alpha(t.muted, 0.18)], borderWidth: 0 }] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        rotation: -90,
        circumference: 180,
        cutout: '74%',
        layout: { padding: { bottom: 18, left: 18, right: 18 } },
        animation: { duration: 500 },
        plugins: { legend: { display: false }, tooltip: { enabled: false }, piCenter: { text: fmtP(value, 1), sub: meta != null ? 'Meta ' + fmtP(meta, 0) : '', half: true, ends: ['0 %', '100 %'] } },
      },
      plugins: [centro],
    }));
    if (cumple != null) card._body.append(h('div', { class: 'pi-status pi-status--' + (cumple ? 'ok' : 'no') }, icono(cumple ? 'check' : 'equis', 16), cumple ? 'Cumple la meta' : 'Por debajo de la meta'));
    if (note) card._body.append(h('p', { class: 'pi-note' }, note));
  }

  // Anillo con porcentaje (como "Inspecciones realizadas")
  function anillo(card, { value, sub, color, meta, better = 'higher' }) {
    const t = tokens();
    const v = value == null ? 0 : Math.max(0, Math.min(1, value));
    const cumple = meta == null || value == null ? null : better === 'lower' ? value <= meta : value >= meta;
    const c = color || (cumple == null ? t.s[1] : cumple ? t.up : t.down);
    chart(card._body, 190, () => ({
      type: 'doughnut',
      data: { labels: ['Resultado', 'Restante'], datasets: [{ data: [v, 1 - v], backgroundColor: [c, alpha(t.muted, 0.18)], borderWidth: 0 }] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '72%',
        animation: { duration: 500 },
        plugins: { legend: { display: false }, tooltip: { enabled: false }, piCenter: { text: fmtP(value, 1), sub } },
      },
      plugins: [centro],
    }));
    if (cumple != null) card._body.append(h('div', { class: 'pi-status pi-status--' + (cumple ? 'ok' : 'no') }, icono(cumple ? 'check' : 'equis', 16), (cumple ? 'Cumple la meta ' : 'No cumple la meta ') + fmtP(meta, 0)));
  }

  // Anillo con varias categorías y leyenda
  function torta(card, { labels, values }) {
    const t = tokens();
    const total = values.reduce((a, b) => a + (b || 0), 0);
    const colors = labels.map((_, i) => (i < 6 ? t.s[i] : t.other));
    card._body.append(leyenda(labels.map((l, i) => ({ label: `${l} · ${fmtN(values[i])}`, color: colors[i] }))));
    chart(card._body, 170, () => ({
      type: 'doughnut',
      data: { labels, datasets: [{ data: values, backgroundColor: colors, borderColor: t.surface, borderWidth: 2 }] },
      options: { responsive: true, maintainAspectRatio: false, cutout: '64%', plugins: { legend: { display: false }, piCenter: { text: fmtN(total), sub: 'Total' } } },
      plugins: [centro],
    }));
  }

  function listaEstados(items) {
    return h('ul', { class: 'pi-list' }, ...items.map((i) => h('li', { class: 'pi-list__item pi-list__item--' + i.state }, icono(i.state === 'ok' ? 'check' : i.state === 'no' ? 'equis' : 'menos', 16), h('span', {}, i.label), i.value != null ? h('b', {}, i.value) : null)));
  }

  function encabezado(title, sub) {
    return h('header', { class: 'pi-hero' },
      h('div', { class: 'pi-hero__text' }, h('div', { class: 'eyebrow eyebrow--light' }, 'Panel interactivo'), h('h1', { class: 'pi-hero__title' }, title), sub ? h('p', { class: 'pi-hero__sub' }, sub) : null));
  }

  const st = { sst: {}, gh: {}, dev: {} };
  const ym = (k) => ({ y: Math.floor(k / 100), m: (k % 100) - 1 });

  /* =======================================================================
     Panel de SST
     ======================================================================= */
  function renderSST(root, data, ui) {
    const s = st.sst;
    if (!s.year || !data.years.includes(s.year)) s.year = data.years[0];
    const I = data.ind;
    const Y = (k) => (I[k] && I[k].byYear[s.year]) || null;
    const F = Y('frecuencia'), SV = Y('severidad'), EG = Y('ausEG'), MO = Y('mortalidad'), PL = Y('plan'), LE = Y('legales'), EM = Y('emergencias');
    const at = (blk, m, k) => (blk && blk.months && blk.months[m] ? blk.months[m][k] : null);
    const hasData = (m) => (F ? (at(F, m, 'trab') || 0) > 0 : PL ? at(PL, m, 'ejec') != null : false);
    const months = MES.map((_, m) => m).filter(hasData);
    const last = months.length ? months[months.length - 1] : 11;
    if (s.month == null || (s.month >= 0 && !hasData(s.month))) s.month = last;
    const m = s.month < 0 ? last : s.month;
    const yearMode = s.month < 0;
    const upTo = (fn) => months.filter((x) => x <= m).reduce((a, x) => a + (fn(x) || 0), 0);
    const per = yearMode ? `Año ${s.year} (enero a ${MES_LARGO[last]})` : `${MES_LARGO[m]} de ${s.year}`;

    root.append(encabezado('Panel de indicadores de SST', `Seguridad y Salud en el Trabajo · ${per}`));

    // Filtros
    const rerender = () => ui.rerender();
    root.append(h('div', { class: 'card pi-filters' },
      h('div', { class: 'pi-filters__group' }, h('span', { class: 'pi-filters__label' }, 'Año'),
        botones(data.years.map((y) => ({ value: y, label: String(y) })), s.year, (v) => { s.year = v; s.month = null; rerender(); }, 'Año')),
      h('div', { class: 'pi-filters__group' }, h('span', { class: 'pi-filters__label' }, 'Mes'),
        botones([{ value: -1, label: 'AÑO' }].concat(MES.map((l, i) => ({ value: i, label: l, disabled: !hasData(i), title: hasData(i) ? null : 'Sin datos' }))), s.month, (v) => { s.month = v; rerender(); }, 'Mes', { months: true }))));

    // Indicadores
    const atMes = yearMode ? at(F, last, 'atAcum') : at(F, m, 'atMes');
    const dias = yearMode ? upTo((x) => at(SV, x, 'dias')) : at(SV, m, 'dias');
    const ausDias = yearMode ? upTo((x) => at(EG, x, 'dias')) : at(EG, m, 'dias');
    root.append(h('div', { class: 'pi-kpis' },
      kpi({ icon: 'botiquin', color: 'rojo', value: fmtN(atMes), label: yearMode ? 'Accidentes de trabajo en el año' : 'Accidentes de trabajo', sub: per }),
      kpi({ icon: 'casco', color: 'oro', value: fmtN(at(F, m, 'atAcum')), label: 'Accidentes acumulados', sub: `Enero a ${MES_LARGO[m]}` }),
      kpi({ icon: 'calendario', color: 'azul', value: fmtN(dias), label: 'Días perdidos por accidente', sub: yearMode ? 'Total del año' : per }),
      kpi({ icon: 'termometro', color: 'violeta', value: fmtN(ausDias), label: 'Días de ausencia por enfermedad común', sub: yearMode ? 'Total del año' : per }),
      kpi({ icon: 'escudo', color: 'verde', value: fmtN(at(MO, m, 'mortAcum') ?? 0), label: 'Accidentes mortales', sub: `Acumulado ${s.year}` })));

    const grid = h('div', { class: 'pi-grid' });
    root.append(grid);
    const hl = yearMode ? null : m;

    // Accidentes vs días perdidos
    const c1 = tarjeta('Accidentes vs días perdidos', null, 4);
    grid.append(c1);
    barrasMes(c1, {
      labels: MES,
      series: [
        { name: 'Accidentes de trabajo', values: MES.map((_, i) => (hasData(i) ? at(F, i, 'atMes') : null)), color: serie(tokens(), 'rojo') },
        { name: 'Días perdidos', values: MES.map((_, i) => (hasData(i) ? at(SV, i, 'dias') : null)), color: serie(tokens(), 'oro') },
      ],
      highlight: hl,
    });

    // Ausentismo por enfermedad común
    const c2 = tarjeta('Días de ausencia por enfermedad común', null, 3);
    grid.append(c2);
    barrasMes(c2, { labels: MES, series: [{ name: 'Días de ausencia', values: MES.map((_, i) => (at(EG, i, 'dias'))), color: serie(tokens(), 'azul') }], highlight: hl });

    // Real vs meta con selector de indicador
    const OPC = [
      { key: 'frecuencia', label: 'Frecuencia AT', blk: F, val: 'indAcum', better: 'lower', base: 'trab' },
      { key: 'severidad', label: 'Severidad AT', blk: SV, val: 'indAcum', better: 'lower' },
      { key: 'ausEG', label: 'Ausentismo', blk: EG, val: 'ind', better: 'lower', base: 'dias' },
      { key: 'plan', label: 'Plan de trabajo', blk: PL, val: 'ind', better: 'higher', base: 'ejec' },
      { key: 'legales', label: 'Requisitos legales', blk: LE, val: 'ind', better: 'higher', base: 'prog' },
    ].filter((o) => o.blk);
    if (!OPC.some((o) => o.key === s.metaKey)) s.metaKey = OPC[0] && OPC[0].key;
    const op = OPC.find((o) => o.key === s.metaKey);
    if (op) {
      const sel = botones(OPC.map((o) => ({ value: o.key, label: o.label })), s.metaKey, (v) => { s.metaKey = v; rerender(); }, 'Indicador');
      sel.classList.add('pi-seg--small');
      const c3 = tarjeta('Índice real vs meta', sel, 5);
      grid.append(c3);
      const values = MES.map((_, i) => {
        if (!hasData(i)) return null;
        const r = op.blk.months[i];
        if (!r) return null;
        if (op.base && (r[op.base] == null || (op.key === 'legales' && !r.prog))) return null;
        return r[op.val];
      });
      const metas = MES.map((_, i) => {
        const r = op.blk.months[i];
        return r && r.meta != null ? r.meta : op.blk.meta;
      });
      realVsMeta(c3, { labels: MES, values, metas, better: op.better, format: (v) => fmtP(v, 1), highlight: hl });
      c3._body.append(h('p', { class: 'pi-note' }, op.better === 'lower' ? 'Menor es mejor: cumple cuando el resultado está por debajo de la meta.' : 'Mayor es mejor: cumple cuando el resultado alcanza la meta.'));
    }

    // Plan de trabajo (acumulado)
    if (PL) {
      const prog = upTo((x) => (at(PL, x, 'ejec') != null ? at(PL, x, 'prog') : 0));
      const ejec = upTo((x) => at(PL, x, 'ejec'));
      const c4 = tarjeta('Cumplimiento del plan de trabajo', null, 4);
      grid.append(c4);
      medidor(c4, { value: prog ? ejec / prog : null, meta: PL.meta, note: `${fmtN(ejec)} de ${fmtN(prog)} actividades ejecutadas · enero a ${MES_LARGO[m]}` });
    }
    // Plan de emergencias
    if (EM && EM.items) {
      const prog = EM.items.reduce((a, i) => a + (i.prog || 0), 0);
      const ejec = EM.items.reduce((a, i) => a + (i.ejec || 0), 0);
      const c5 = tarjeta('Plan de emergencias', null, 4);
      grid.append(c5);
      anillo(c5, { value: prog ? ejec / prog : EM.total && EM.total.ind, sub: `${ejec} de ${prog}`, meta: EM.meta });
      c5._body.append(listaEstados(EM.items.map((i) => ({ label: i.label, state: i.prog ? (i.ejec >= i.prog ? 'ok' : 'no') : 'na' }))));
    }
    // Requisitos legales (acumulado)
    if (LE) {
      const sus = upTo((x) => at(LE, x, 'prog'));
      const cum = upTo((x) => at(LE, x, 'ejec'));
      const c6 = tarjeta('Requisitos legales', null, 4);
      grid.append(c6);
      anillo(c6, { value: sus ? cum / sus : null, sub: `${cum} de ${sus}`, meta: LE.meta });
      c6._body.append(h('p', { class: 'pi-note' }, `Requisitos legales y acuerdos cumplidos frente a los suscritos · enero a ${MES_LARGO[m]}.`));
    }

    // Semáforo de objetivos
    if (data.objetivos.length) {
      const c7 = tarjeta('Semáforo de indicadores del SG-SST', h('span', { class: 'pill' }, 'Hoja OBJETIVOS'), 12);
      grid.append(c7);
      const rows = data.objetivos.map((o) => {
        const cumple = o.result == null || o.meta == null ? null : o.better === 'lower' ? o.result <= o.meta + 1e-12 : o.result >= o.meta - 1e-12;
        return h('tr', {},
          h('td', {}, h('span', { class: 'pi-sem pi-sem--' + (cumple == null ? 'na' : cumple ? 'ok' : 'no') }, icono(cumple == null ? 'menos' : cumple ? 'check' : 'equis', 18))),
          h('td', {}, o.label, h('div', { class: 'pi-muted' }, o.proceso || '')),
          h('td', { class: 'num' }, fmtP(o.meta, 1)),
          h('td', { class: 'num' }, o.error ? 'Sin dato' : fmtP(o.result, 1)),
          h('td', {}, o.better === 'lower' ? 'Menor es mejor' : 'Mayor es mejor'),
          h('td', {}, cumple == null ? 'Sin dato' : cumple ? 'Cumple' : 'No cumple'));
      });
      c7._body.append(h('div', { class: 'table-scroll pi-table' }, h('table', { class: 'data' },
        h('thead', {}, h('tr', {}, h('th', {}, ''), h('th', {}, 'Indicador'), h('th', { class: 'num' }, 'Meta'), h('th', { class: 'num' }, 'Resultado'), h('th', {}, 'Criterio'), h('th', {}, 'Estado'))),
        h('tbody', {}, ...rows))));
    }
    root.append(h('p', { class: 'pi-foot' }, 'Fuente: formato TH-ST-FO-082 «Tabla de indicadores». Frecuencia y severidad se muestran acumuladas en el año; los meses sin datos se dejan en blanco.'));
  }

  /* =======================================================================
     Panel de Gestión Humana
     ======================================================================= */
  function renderGH(root, data, ui, config) {
    const s = st.gh;
    const months = data.months;
    if (!s.empresa) s.empresa = 'TODAS';
    if (s.month == null || !months.includes(s.month)) s.month = months[months.length - 1];
    const { y, m } = ym(s.month);
    const yMonths = months.filter((k) => Math.floor(k / 100) === y);
    const pass = (e) => s.empresa === 'TODAS' || e === s.empresa;
    const hc = data.hc.filter((x) => pass(x.empresa));
    const ret = data.retiros.filter((x) => pass(x.empresa));
    const ans = data.ans.filter((x) => pass(x.empresa));
    const planta = (k) => hc.filter((x) => x.m === k && (x.estado === 'titular' || x.estado === 'extrahc')).length;
    const vac = (k) => hc.filter((x) => x.m === k && x.estado === 'vacante').length;
    const retM = (k, vol) => ret.filter((x) => x.m === k && (vol == null || x.voluntario === vol)).length;
    const rot = (k) => (planta(k) ? retM(k) / planta(k) : null);
    const keyOf = (i) => y * 100 + i + 1;
    const hasM = (i) => yMonths.includes(keyOf(i));
    const per = `${MES_LARGO[m]} de ${y}`;
    const nombreEmp = (e) => ({ TODAS: 'Todas', FEDEPALMA: 'Fedepalma', APSCOLOMBIA: 'APS Colombia', FONDODEEMPLEADOS: 'Fondo de Empleados' }[e] || e);

    root.append(encabezado('Panel de indicadores de Gestión Humana', `Planta, retiros y vacantes · ${nombreEmp(s.empresa)} · ${per}`));
    const rerender = () => ui.rerender();
    root.append(h('div', { class: 'card pi-filters' },
      h('div', { class: 'pi-filters__group' }, h('span', { class: 'pi-filters__label' }, 'Empresa'),
        botones(['TODAS'].concat(data.empresas).map((e) => ({ value: e, label: nombreEmp(e) })), s.empresa, (v) => { s.empresa = v; rerender(); }, 'Empresa')),
      h('div', { class: 'pi-filters__group' }, h('span', { class: 'pi-filters__label' }, 'Mes ' + y),
        botones(MES.map((l, i) => ({ value: keyOf(i), label: l, disabled: !hasM(i) })), s.month, (v) => { s.month = v; rerender(); }, 'Mes', { months: true }))));

    const acum = yMonths.filter((k) => k <= s.month).reduce((a, k) => a + retM(k), 0);
    root.append(h('div', { class: 'pi-kpis' },
      kpi({ icon: 'personas', color: 'verde', value: fmtN(planta(s.month)), label: 'Personas en planta', sub: 'Titulares y extra HC' }),
      kpi({ icon: 'vacante', color: 'oro', value: fmtN(vac(s.month)), label: 'Cargos vacantes', sub: per }),
      kpi({ icon: 'salida', color: 'rojo', value: fmtN(retM(s.month)), label: 'Retiros del mes', sub: `${retM(s.month, true)} voluntarios` }),
      kpi({ icon: 'salida', color: 'violeta', value: fmtN(acum), label: 'Retiros acumulados', sub: `Enero a ${MES_LARGO[m]}` }),
      kpi({ icon: 'rotacion', color: 'azul', value: fmtP(rot(s.month), 1), label: 'Rotación del mes', sub: 'Retiros / personas en planta' })));

    const grid = h('div', { class: 'pi-grid' });
    root.append(grid);
    const hl = m;
    const c1 = tarjeta('Retiros voluntarios vs otros retiros', null, 4);
    grid.append(c1);
    barrasMes(c1, {
      labels: MES,
      series: [
        { name: 'Voluntarios', values: MES.map((_, i) => (hasM(i) ? retM(keyOf(i), true) : null)), color: serie(tokens(), 'rojo') },
        { name: 'Otros retiros', values: MES.map((_, i) => (hasM(i) ? retM(keyOf(i), false) : null)), color: serie(tokens(), 'oro') },
      ],
      highlight: hl,
    });
    const c2 = tarjeta('Personas en planta', null, 3);
    grid.append(c2);
    barrasMes(c2, { labels: MES, series: [{ name: 'Personas', values: MES.map((_, i) => (hasM(i) ? planta(keyOf(i)) : null)), color: serie(tokens(), 'azul') }], highlight: hl });

    const metaRot = config && config.metas && config.metas.rotacionMensual != null ? +config.metas.rotacionMensual : null;
    const c3 = tarjeta(metaRot != null ? 'Rotación mensual real vs meta' : 'Rotación mensual', null, 5);
    grid.append(c3);
    realVsMeta(c3, { labels: MES, values: MES.map((_, i) => (hasM(i) ? rot(keyOf(i)) : null)), metas: MES.map(() => metaRot), better: 'lower', format: (v) => fmtP(v, 1), highlight: hl });
    if (metaRot == null) c3._body.append(h('p', { class: 'pi-note' }, 'Para ver el cumplimiento, define la meta mensual en data/config.json → "metas": { "rotacionMensual": 0.02 }.'));

    // Vacantes: último estado de cada requerimiento hasta el mes elegido
    const latest = new Map();
    ans.filter((x) => x.m <= s.month && Math.floor(x.m / 100) === y).forEach((x) => {
      const prev = latest.get(x.key);
      if (!prev || x.m >= prev.m) latest.set(x.key, x);
    });
    const L = Array.from(latest.values());
    const cumple = L.filter((x) => x.ans === 'cumple').length, noCumple = L.filter((x) => x.ans === 'no cumple').length;
    const contratadas = L.filter((x) => /contratad/.test(x.estatus)).length, proceso = L.filter((x) => /proceso/.test(x.estatus)).length;
    const metaAns = config && config.metas && config.metas.ans != null ? +config.metas.ans : null;
    const c4 = tarjeta('Oportunidad de contratación (ANS)', null, 4);
    grid.append(c4);
    medidor(c4, { value: cumple + noCumple ? cumple / (cumple + noCumple) : null, meta: metaAns, note: `${cumple} de ${cumple + noCumple} vacantes contratadas dentro del ANS · enero a ${MES_LARGO[m]}` });
    const c5 = tarjeta('Vacantes contratadas', null, 4);
    grid.append(c5);
    anillo(c5, { value: contratadas + proceso ? contratadas / (contratadas + proceso) : null, sub: `${contratadas} de ${contratadas + proceso}` });
    c5._body.append(listaEstados([{ label: 'Contratadas', value: contratadas, state: 'ok' }, { label: 'En proceso', value: proceso, state: 'na' }]));
    const sedes = {};
    hc.filter((x) => x.m === s.month && (x.estado === 'titular' || x.estado === 'extrahc')).forEach((x) => (sedes[x.sede || 'Sin sede'] = (sedes[x.sede || 'Sin sede'] || 0) + 1));
    const sk = Object.keys(sedes).sort((a, b) => sedes[b] - sedes[a]);
    const c6 = tarjeta('Personas por sede', null, 4);
    grid.append(c6);
    torta(c6, { labels: sk, values: sk.map((k) => sedes[k]) });
    root.append(h('p', { class: 'pi-foot' }, 'Fuente: bases del tablero (BD HC, Retiros para Rotación y BD Cobertura ANS). Solo se muestran cifras agregadas.'));
  }

  /* =======================================================================
     Panel de Desarrollo (inducción y desempeño)
     ======================================================================= */
  const DIR_CORTO = {
    'Presidencia': 'Presidencia',
    'Dirección de Servicios Corporativos': 'Servicios Corporativos',
    'Dirección de Palmicultores y Gestión de Núcleos': 'Palmicultores y Núcleos',
    'Dirección de Gestión de Fondos y Conocimiento': 'Fondos y Conocimiento',
    'Dirección de Sostenibilidad y Acceso a Mercados': 'Sostenibilidad y Mercados',
  };
  const corto = (d) => DIR_CORTO[d] || d;

  function renderDev(root, ind, des, ui) {
    const s = st.dev;
    if (!s.dir) s.dir = 'TODAS';
    const dirs = Array.from(new Set([].concat(des ? des.rows.map((r) => r.unidad) : [], ind ? ind.rows.map((r) => r.unidad) : []))).filter((d) => DIR_CORTO[d]).sort();
    const pass = (u) => s.dir === 'TODAS' || u === s.dir;
    const I = ind ? ind.rows.filter((r) => pass(r.unidad)) : [];
    const D = des ? des.rows.filter((r) => pass(r.unidad)) : [];
    const rerender = () => ui.rerender();

    root.append(encabezado('Panel de indicadores de Desarrollo', `Inducción y evaluación de desempeño${des ? ' · ' + des.periodo : ''} · ${s.dir === 'TODAS' ? 'Todas las direcciones' : corto(s.dir)}`));
    root.append(h('div', { class: 'card pi-filters' },
      h('div', { class: 'pi-filters__group' }, h('span', { class: 'pi-filters__label' }, 'Dirección'),
        botones([{ value: 'TODAS', label: 'Todas' }].concat(dirs.map((d) => ({ value: d, label: corto(d) }))), s.dir, (v) => { s.dir = v; rerender(); }, 'Dirección'))));

    const okInd = I.filter((r) => r.ok).length;
    const calif = D.filter((r) => r.estado === 'Calificada');
    const pend = D.filter((r) => r.estado === 'Pendiente').length, noEnt = D.filter((r) => r.estado === 'No entregada').length;
    const res = calif.map((r) => r.resultado).filter((v) => v != null);
    const prom = res.length ? res.reduce((a, b) => a + b, 0) / res.length : null;
    root.append(h('div', { class: 'pi-kpis' },
      ind ? kpi({ icon: 'vacante', color: 'verde', value: fmtP(I.length ? okInd / I.length : null, 0), label: 'Ingresos con inducción', sub: `${fmtN(okInd)} de ${fmtN(I.length)} personas` }) : null,
      des ? kpi({ icon: 'check', color: 'azul', value: fmtN(calif.length), label: 'Evaluaciones calificadas', sub: `de ${fmtN(D.length)} evaluaciones` }) : null,
      des ? kpi({ icon: 'reloj', color: 'oro', value: fmtN(pend), label: 'Pendientes', sub: 'Sin calificación' }) : null,
      des ? kpi({ icon: 'equis', color: 'rojo', value: fmtN(noEnt), label: 'No entregadas', sub: 'No entregaron el informe' }) : null,
      des ? kpi({ icon: 'estrella', color: 'violeta', value: fmtP(prom, 1), label: 'Resultado promedio', sub: 'De las evaluaciones calificadas' }) : null));

    const grid = h('div', { class: 'pi-grid' });
    root.append(grid);
    if (ind) {
      const year = Math.max(...ind.rows.map((r) => (r.m ? Math.floor(r.m / 100) : 0)));
      const c1 = tarjeta(`Ingresos e inducción por mes · ${year}`, null, 4);
      grid.append(c1);
      const byM = (i, ok) => I.filter((r) => r.m === year * 100 + i + 1 && r.ok === ok).length;
      barrasMes(c1, {
        labels: MES,
        series: [
          { name: 'Con inducción', values: MES.map((_, i) => byM(i, true)), color: serie(tokens(), 'verde') },
          { name: 'Pendiente', values: MES.map((_, i) => byM(i, false)), color: serie(tokens(), 'oro') },
        ],
        stacked: true,
      });
    }
    if (des) {
      const NIV = ['Extraordinario', 'Superior', 'Cumple', 'Cumple parcialmente avanzado', 'Cumple parcialmente', 'No cumple'];
      const t = tokens();
      const labels = NIV.concat(['Pendiente', 'No entregada']);
      const vals = NIV.map((n) => calif.filter((r) => r.nivel === n).length).concat([pend, noEnt]);
      const c2 = tarjeta('Niveles de cumplimiento', null, 4);
      grid.append(c2);
      c2._body.append(leyenda([{ label: 'Calificadas', color: t.s[0] }, { label: 'Pendientes', color: t.s[1] }, { label: 'No entregadas', color: t.s[5] }]));
      const colors = labels.map((_, i) => (i < NIV.length ? t.s[0] : i === NIV.length ? t.s[1] : t.s[5]));
      chart(c2._body, 290, () => ({
        type: 'bar',
        data: { labels: labels.map((l) => partir(l)), datasets: [{ label: 'Personas', data: vals, backgroundColor: colors, borderRadius: 4, borderSkipped: 'start', maxBarThickness: 24 }] },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          layout: { padding: { right: 30 } },
          scales: { x: { display: false, beginAtZero: true }, y: { grid: { display: false }, border: { display: false }, afterFit: ajustarEje(labels), ticks: { color: t.text2, font: { size: 11.5, weight: '600' } } } },
          plugins: { legend: { display: false }, piLabels: { enabled: true, format: (v) => fmtN(v) } },
        },
        plugins: [etiquetas],
      }));
      // Por dirección
      const c3 = tarjeta('Evaluaciones por dirección', null, 4);
      grid.append(c3);
      const ds = (s.dir === 'TODAS' ? dirs : [s.dir]);
      barrasMes(c3, {
        labels: ds.map(corto),
        series: [
          { name: 'Calificadas', values: ds.map((d) => D.filter((r) => r.unidad === d && r.estado === 'Calificada').length), color: t.s[0] },
          { name: 'Pendientes', values: ds.map((d) => D.filter((r) => r.unidad === d && r.estado === 'Pendiente').length), color: t.s[1] },
          { name: 'No entregadas', values: ds.map((d) => D.filter((r) => r.unidad === d && r.estado === 'No entregada').length), color: t.s[5] },
        ],
        stacked: true,
        height: 290,
      });
    }
    if (ind) {
      const c4 = tarjeta('Cumplimiento de inducción', null, 4);
      grid.append(c4);
      medidor(c4, { value: I.length ? okInd / I.length : null, meta: 1, note: `${okInd} de ${I.length} personas que ingresaron recibieron la inducción.` });
    }
    if (des) {
      const c5 = tarjeta('Evaluaciones calificadas', null, 4);
      grid.append(c5);
      anillo(c5, { value: D.length ? calif.length / D.length : null, sub: `${calif.length} de ${D.length}`, color: tokens().s[2] });
      c5._body.append(listaEstados([{ label: 'Calificadas', value: calif.length, state: 'ok' }, { label: 'Pendientes', value: pend, state: 'na' }, { label: 'No entregadas', value: noEnt, state: 'no' }]));
      const motivos = {};
      D.filter((r) => r.estado !== 'Calificada').forEach((r) => (motivos[r.motivo] = (motivos[r.motivo] || 0) + 1));
      const mk = Object.keys(motivos).sort((a, b) => motivos[b] - motivos[a]);
      const c6 = tarjeta('Motivos de las evaluaciones sin calificación', null, 4);
      grid.append(c6);
      const max = Math.max(1, ...mk.map((k) => motivos[k]));
      c6._body.append(mk.length
        ? h('ul', { class: 'pi-bars' }, ...mk.map((k) => h('li', {}, h('div', { class: 'pi-bars__row' }, h('span', {}, k), h('b', {}, motivos[k])), h('div', { class: 'pi-bars__track' }, h('span', { style: { width: (100 * motivos[k]) / max + '%' } })))))
        : h('p', { class: 'pi-note' }, 'Todas las evaluaciones tienen calificación.'));
    }
    root.append(h('p', { class: 'pi-foot' }, 'Fuente: base de inducción y resultados de desempeño. Las personas sin calificación se cuentan como «Pendiente» o, si no entregaron la evaluación, como «No entregada».'));
  }

  /* ---------- punto de entrada ---------- */
  function render(node, kind, panels, ui) {
    destroyCharts();
    node.innerHTML = '';
    const root = h('div', { class: 'pi' });
    node.append(root);
    const api = { rerender: () => render(node, kind, panels, ui), config: ui.config };
    try {
      if (kind === 'sst') renderSST(root, panels.sst, api);
      else if (kind === 'gh') renderGH(root, panels.bases, api, ui.config);
      else if (kind === 'dev') renderDev(root, panels.induccion, panels.desempeno, api);
    } catch (e) {
      console.error(e);
      root.append(h('div', { class: 'notice notice--error' }, 'No se pudo armar el panel: ' + e.message));
    }
  }

  global.Paneles = {
    render,
    setRegister: (fn) => (registerChart = fn),
    titles: { sst: 'Panel de SST', gh: 'Panel de Gestión Humana', dev: 'Panel de Desarrollo' },
  };
})(window);
