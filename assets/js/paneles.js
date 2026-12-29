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
  let active = []; // gráficos del panel visible (se destruyen al cambiar un filtro)
  // Dibuja gráficos que no pertenecen a un panel (p. ej. en el Dashboard): no se destruyen al redibujar un panel
  function fuera(fn) {
    const prev = active;
    active = [];
    try {
      return fn();
    } finally {
      active = prev;
    }
  }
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
    // Días perdidos: siempre el acumulado del año hasta el mes elegido (así se reporta el indicador)
    const dias = upTo((x) => at(SV, x, 'dias'));
    const diasMes = at(SV, m, 'dias');
    const ausDias = yearMode ? upTo((x) => at(EG, x, 'dias')) : at(EG, m, 'dias');
    root.append(h('div', { class: 'pi-kpis' },
      kpi({ icon: 'botiquin', color: 'rojo', value: fmtN(atMes), label: yearMode ? 'Accidentes de trabajo en el año' : 'Accidentes de trabajo', sub: per }),
      kpi({ icon: 'casco', color: 'oro', value: fmtN(at(F, m, 'atAcum')), label: 'Accidentes acumulados', sub: `Enero a ${MES_LARGO[m]}` }),
      kpi({ icon: 'calendario', color: 'azul', value: fmtN(dias), label: 'Días perdidos por accidente en el año', sub: yearMode ? `Enero a ${MES_LARGO[last]}` : `Enero a ${MES_LARGO[m]} · ${fmtN(diasMes || 0)} en ${MES_LARGO[m]}` }),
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
          h('td', { class: 'num' }, o.error ? 'Sin datos' : fmtP(o.result, 1)),
          h('td', {}, o.better === 'lower' ? 'Menor es mejor' : 'Mayor es mejor'),
          h('td', {}, cumple == null ? 'Sin datos' : cumple ? 'Cumple' : 'No cumple'));
      });
      c7._body.append(h('div', { class: 'table-scroll pi-table' }, h('table', { class: 'data' },
        h('thead', {}, h('tr', {}, h('th', {}, ''), h('th', {}, 'Indicador'), h('th', { class: 'num' }, 'Meta'), h('th', { class: 'num' }, 'Resultado'), h('th', {}, 'Criterio'), h('th', {}, 'Estado'))),
        h('tbody', {}, ...rows))));
    }
    root.append(h('p', { class: 'pi-foot' }, 'Fuente: formato TH-ST-FO-082 «Tabla de indicadores». Frecuencia y severidad se muestran acumuladas en el año; los meses sin datos se dejan en blanco.'));
  }

  /* ---------- componentes adicionales ---------- */
  ICONOS.mujer = '<circle cx="12" cy="3.6" r="2.3"/><path d="M10.2 7.2h3.6c.63 0 1.18.42 1.35 1.03L17.2 15h-2.7v7h-1.7v-7h-1.6v7H9.5v-7H6.8l2.05-6.77c.17-.61.72-1.03 1.35-1.03z"/>';
  ICONOS.hombre = '<circle cx="12" cy="3.6" r="2.3"/><path d="M9.6 7.2h4.8c.88 0 1.6.72 1.6 1.6V15h-1.9v7h-1.65v-6.2h-.9V22H9.9v-7H8V8.8c0-.88.72-1.6 1.6-1.6z"/>';
  ICONOS.organigrama = '<path d="M9.5 2h5v4.5h-1.6V9H19v3.5h1.5V17h-4.5v-4.5H17V11h-4.1v1.5h1.6V17h-5v-4.5h1.6V11H7v1.5h1.5V17H4v-4.5h1V9h6.1V6.5H9.5z"/>';
  ICONOS.maletin = '<path d="M9 3h6a2 2 0 0 1 2 2v2h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h3V5a2 2 0 0 1 2-2zm0 4h6V5H9z"/>';
  ICONOS.casa = '<path d="M12 3 2 11h3v10h5v-6h4v6h5V11h3z"/>';
  ICONOS.sombrilla = '<path d="M12 2a9 9 0 0 1 9 9h-8v9h3v2H8v-2h3v-9H3a9 9 0 0 1 9-9z"/>';
  ICONOS.lista = '<path d="M4 5h2v2H4zm4 0h12v2H8zm-4 6h2v2H4zm4 0h12v2H8zm-4 6h2v2H4zm4 0h12v2H8z"/>';

  // Pictograma de 10 figuras (cada una = 10 %) con mujeres y hombres
  function pictograma(card, { mujeres, hombres, compact }) {
    const t = tokens();
    const total = mujeres + hombres;
    if (!total) {
      card._body.append(h('p', { class: 'pi-note' }, 'Sin datos'));
      return;
    }
    const items = [
      { label: 'Mujeres', kind: 'mujer', n: mujeres, color: t.s[0] },
      { label: 'Hombres', kind: 'hombre', n: hombres, color: t.s[1] },
    ];
    const nM = Math.round((mujeres / total) * 10);
    const picto = h('div', { class: 'gender__picto', role: 'img', 'aria-label': items.map((x) => `${x.label} ${fmtP(x.n / total, 0)}`).join(', ') });
    for (let i = 0; i < 10; i++) {
      const it = i < nM ? items[0] : items[1];
      const f = h('span', { class: 'gender__fig', style: { color: it.color } });
      f.innerHTML = `<svg viewBox="6.3 1 11.4 21.4" fill="currentColor" aria-hidden="true">${ICONOS[it.kind]}</svg>`;
      picto.append(f);
    }
    const bar = h('div', { class: 'gender__bar', 'aria-hidden': 'true' }, ...items.map((x) => h('span', { style: { width: (100 * x.n) / total + '%', background: x.color } })));
    const stats = h('div', { class: 'gender__stats' }, ...items.map((x) => h('div', { class: 'gender__stat' },
      h('span', { class: 'gender__badge', style: { background: x.color } }, icono(x.kind, 22)),
      h('div', {}, h('div', { class: 'gender__value' }, fmtN(x.n), h('span', { class: 'gender__pct' }, ' · ' + fmtP(x.n / total, 1))), h('div', { class: 'gender__label' }, x.label)))));
    card._body.append(h('div', { class: 'gender' + (compact ? ' gender--compact' : '') }, picto, bar, stats));
  }

  // Tabla simple; `resaltar` = índice de la columna que va en color
  function tabla(card, { headers, rows, resaltar, total, numeric = [] }) {
    const isNum = (i) => numeric.includes(i);
    const th = headers.map((x, i) => h('th', { class: (isNum(i) ? 'num ' : '') + (i === resaltar ? 'pi-col-hl' : '') }, x));
    const tr = rows.map((r) => h('tr', {}, ...r.map((v, i) => h('td', { class: (isNum(i) ? 'num ' : '') + (i === resaltar ? 'pi-col-hl' : '') }, v))));
    if (total) tr.push(h('tr', { class: 'is-total' }, ...total.map((v, i) => h('td', { class: (isNum(i) ? 'num ' : '') + (i === resaltar ? 'pi-col-hl' : '') }, v))));
    card._body.append(h('div', { class: 'table-scroll pi-table' }, h('table', { class: 'data' }, h('thead', {}, h('tr', {}, ...th)), h('tbody', {}, ...tr))));
  }

  // Ventana emergente
  function ventana(title, contenido) {
    const cerrar = () => {
      dlg.close();
      dlg.remove();
    };
    const dlg = h('dialog', { class: 'pi-dialog', 'aria-label': title },
      h('div', { class: 'pi-dialog__head' }, h('h3', {}, title), h('button', { type: 'button', class: 'icon-btn icon-btn--plain', 'aria-label': 'Cerrar', onclick: cerrar }, '✕')),
      h('div', { class: 'pi-dialog__body' }, contenido));
    dlg.addEventListener('click', (e) => e.target === dlg && cerrar());
    dlg.addEventListener('cancel', () => setTimeout(() => dlg.remove(), 0));
    document.body.append(dlg);
    dlg.showModal();
  }

  const contar = (arr, f) => {
    const o = {};
    arr.forEach((x) => {
      const k = f(x);
      if (k != null) o[k] = (o[k] || 0) + 1;
    });
    return o;
  };
  const ordenar = (o, orden) => {
    const keys = Object.keys(o);
    if (orden) return orden.filter((k) => keys.includes(k)).concat(keys.filter((k) => !orden.includes(k)).sort((a, b) => o[b] - o[a]));
    return keys.sort((a, b) => o[b] - o[a]);
  };
  // Barras horizontales de categorías (una serie)
  function barrasCat(card, o, { color, orden, format, height } = {}) {
    const keys = ordenar(o, orden);
    if (!keys.length) {
      card._body.append(h('p', { class: 'pi-note' }, 'Sin datos'));
      return;
    }
    barrasMes(card, { labels: keys, series: [{ name: 'Personas', values: keys.map((k) => o[k]), color: color || tokens().s[0] }], format, height: height || Math.max(170, keys.length * 34 + 30) });
  }

  /* =======================================================================
     Panel de Gestión Humana (bases): pestañas en el orden acordado
     ======================================================================= */
  const PESTANAS = [
    ['mapa', 'Mapa social'],
    ['estructura', 'Estructura'],
    ['admin', 'Administración de personal'],
    ['rotacion', 'Rotación general'],
    ['seleccion', 'Selección'],
  ];
  const ORDEN_ANTIG = ['Menor 1 año', 'Entre 1 y 5 años', 'Entre 5 y 10 años', 'Entre 10 y 15 años', 'Entre 15 y 20 años', 'Mayor 20 años'];
  const ORDEN_ACAD = ['Bachiller', 'Técnico', 'Tecnólogo', 'Profesional', 'Especialización', 'Maestría', 'Doctorado', 'Sin datos'];
  const ORDEN_GEN = ['Baby boomers', 'Generación X', 'Millennials', 'Generación Z', 'Generación Alfa'];

  function renderGH(root, data, ui, config, main, kactus) {
    const s = st.gh;
    const months = data.months;
    if (!s.tab) s.tab = 'mapa';
    if (!s.area) s.area = 'TODAS';
    if (s.month == null || !months.includes(s.month)) s.month = months[months.length - 1];
    const { y, m } = ym(s.month);
    const keyOf = (i) => y * 100 + i + 1;
    const yMonths = months.filter((k) => Math.floor(k / 100) === y);
    const hasM = (i) => yMonths.includes(keyOf(i));
    const enArea = (a) => s.area === 'TODAS' || a === s.area;
    const per = `${MES_LARGO[m]} de ${y}`;
    const rerender = () => ui.rerender();
    const metas = (config && config.metas) || {};

    root.append(encabezado('Panel de indicadores de Gestión Humana', `${PESTANAS.find((p) => p[0] === s.tab)[1]} · ${s.area === 'TODAS' ? 'Todas las áreas' : corto(s.area)} · ${per}`));
    const tabs = botones(PESTANAS.map(([k, l]) => ({ value: k, label: l })), s.tab, (v) => { s.tab = v; rerender(); }, 'Sección');
    tabs.classList.add('pi-tabs');
    root.append(h('div', { class: 'card pi-filters' },
      h('div', { class: 'pi-filters__group pi-filters__group--tabs' }, tabs),
      h('div', { class: 'pi-filters__group' }, h('span', { class: 'pi-filters__label' }, 'Mes ' + y),
        botones(MES.map((l, i) => ({ value: keyOf(i), label: l, disabled: !hasM(i) })), s.month, (v) => { s.month = v; rerender(); }, 'Mes', { months: true })),
      h('div', { class: 'pi-filters__group' }, h('span', { class: 'pi-filters__label' }, 'Área'),
        botones([{ value: 'TODAS', label: 'Todas' }].concat(data.areas.map((a) => ({ value: a, label: corto(a) }))), s.area, (v) => { s.area = v; rerender(); }, 'Área'))));

    const grid = h('div', { class: 'pi-grid' });
    const kpis = h('div', { class: 'pi-kpis' });
    root.append(kpis, grid);
    const add = (card) => (grid.append(card), card);
    const subtema = (txt) => grid.append(h('h2', { class: 'block-title pi-block tl-span' }, txt));
    const chip = (ok, txt) => h('span', { class: 'tl-chip tl-chip--' + (ok == null ? 'warn' : ok ? 'ok' : 'no') }, txt);
    const t = tokens();

    const personas = data.personas.filter((p) => p.m === s.month && enArea(p.area));
    const hcMes = (k) => data.hc.filter((x) => x.m === k && enArea(x.area));
    const planta = (k) => hcMes(k).filter((x) => x.estado === 'titular' || x.estado === 'extrahc').length;

    if (s.tab === 'mapa') {
      const muj = personas.filter((p) => p.genero === 'Femenino').length, hom = personas.filter((p) => p.genero === 'Masculino').length;
      const directivos = personas.filter((p) => p.equidad === 'Gerencial' || p.equidad === 'Directivo');
      const mujDir = directivos.filter((p) => p.genero === 'Femenino').length;
      const edades = personas.map((p) => p.edad).filter((v) => v != null);
      kpis.append(
        kpi({ icon: 'personas', color: 'verde', value: fmtN(personas.length), label: 'HC del mes', sub: 'Personas en el listado de personal' }),
        kpi({ icon: 'mujer', color: 'oro', value: fmtP(personas.length ? muj / personas.length : null, 1), label: 'Mujeres', sub: `${muj} de ${personas.length}` }),
        kpi({ icon: 'estrella', color: 'violeta', value: fmtP(directivos.length ? mujDir / directivos.length : null, 1), label: 'Mujeres de coordinador en adelante', sub: `${mujDir} de ${directivos.length} cargos` }),
        kpi({ icon: 'reloj', color: 'azul', value: edades.length ? fmtN(edades.reduce((a, b) => a + b, 0) / edades.length, 0) + ' años' : '—', label: 'Edad promedio', sub: per }));
      const c1 = add(tarjeta('Distribución por género', null, 6));
      pictograma(c1, { mujeres: muj, hombres: hom });
      const c2 = add(tarjeta('Equidad de género: coordinador en adelante', null, 6));
      pictograma(c2, { mujeres: mujDir, hombres: directivos.length - mujDir });
      c2._body.append(h('p', { class: 'pi-note' }, 'Cargos gerenciales y directivos según la clasificación de equidad de la base de personal.'));
      const c3 = add(tarjeta('Por generación', null, 4));
      const gen = contar(personas, (p) => p.generacion);
      const gk = ordenar(gen, ORDEN_GEN);
      torta(c3, { labels: gk, values: gk.map((k) => gen[k]) });
      const c4 = add(tarjeta('Antigüedad de los trabajadores', null, 4));
      barrasCat(c4, contar(personas, (p) => p.antiguedad), { orden: ORDEN_ANTIG, color: t.s[2] });
      const c5 = add(tarjeta('Tipo de salario', null, 4));
      const sal = contar(personas, (p) => p.salario);
      const sk = ordenar(sal);
      torta(c5, { labels: sk, values: sk.map((k) => sal[k]) });
      // Formación: reporte consolidado de Kactus (Fedepalma), con el filtro de área
      const perfilK = kactus && kactus.empresas && kactus.empresas.FEDEPALMA && kactus.empresas.FEDEPALMA.perfil;
      const nivel = perfilK ? (s.area === 'TODAS' ? perfilK.nivel : (perfilK.nivelPorUnidad || {})[s.area]) : null;
      const nTot = nivel ? Object.values(nivel).reduce((a, b) => a + b, 0) : 0;
      const nPos = nivel ? ['Especialización', 'Maestría', 'Doctorado'].reduce((a, k) => a + (nivel[k] || 0), 0) : 0;
      const c6 = add(tarjeta('Formación académica', null, 6));
      if (nTot) {
        barrasCat(c6, nivel, { orden: ORDEN_ACAD, color: t.s[4] });
        c6._body.append(h('p', { class: 'pi-note' }, `${fmtN(nPos)} de ${fmtN(nTot)} personas con posgrado (${fmtP(nPos / nTot, 0)}).`));
      } else c6._body.append(h('p', { class: 'pi-note' }, 'Sin datos'));
      const c7 = add(tarjeta('Distribución geográfica', null, 6));
      barrasCat(c7, contar(personas, (p) => p.sede || 'Sin sede'), { color: t.s[0] });
      root.append(h('p', { class: 'pi-foot' }, `Fuente: listado de personal del mes. Formación académica: reporte consolidado de Kactus${kactus && kactus.corte ? ' (corte ' + kactus.corte.split('-').reverse().join('/') + ')' : ''}.`));
    }

    if (s.tab === 'estructura') {
      const rows = hcMes(s.month);
      const tit = rows.filter((x) => x.estado === 'titular').length, ext = rows.filter((x) => x.estado === 'extrahc').length, vac = rows.filter((x) => x.estado === 'vacante').length;
      const total = tit + ext + vac;
      kpis.append(
        kpi({ icon: 'personas', color: 'verde', value: fmtN(tit), label: 'Titulares', sub: per }),
        kpi({ icon: 'vacante', color: 'oro', value: fmtN(vac), label: 'Vacantes', sub: per }),
        kpi({ icon: 'estrella', color: 'violeta', value: fmtN(ext), label: 'Extra HC', sub: per }),
        kpi({ icon: 'organigrama', color: 'azul', value: fmtN(total), label: 'Total HC', sub: `Ocupación ${fmtP(total ? (tit + ext) / total : null, 0)}` }));
      const c1 = add(tarjeta('Ejecución HC por mes', null, 7));
      barrasMes(c1, {
        labels: MES,
        series: [
          { name: 'Titulares', values: MES.map((_, i) => (hasM(i) ? hcMes(keyOf(i)).filter((x) => x.estado === 'titular').length : null)), color: t.s[0] },
          { name: 'Extra HC', values: MES.map((_, i) => (hasM(i) ? hcMes(keyOf(i)).filter((x) => x.estado === 'extrahc').length : null)), color: t.s[4] },
          { name: 'Vacantes', values: MES.map((_, i) => (hasM(i) ? hcMes(keyOf(i)).filter((x) => x.estado === 'vacante').length : null)), color: t.s[1] },
        ],
        stacked: true,
        highlight: m,
      });
      const c2 = add(tarjeta('Tipo de recurso HC', null, 5));
      const rec = contar(rows.filter((x) => x.recurso), (x) => x.recurso);
      if (Object.keys(rec).length) barrasCat(c2, rec, { color: t.s[2] });
      else c2._body.append(h('p', { class: 'pi-note' }, 'Sin datos'));
      // Tabla por dirección con el total resaltado
      const c3 = add(tarjeta('HC por dirección', null, 7));
      const dirs = ordenar(contar(rows, (x) => x.area));
      const fila = (d) => {
        const r = rows.filter((x) => x.area === d);
        const a = r.filter((x) => x.estado === 'titular').length, b = r.filter((x) => x.estado === 'extrahc').length, c = r.filter((x) => x.estado === 'vacante').length;
        return [corto(d), fmtN(a), fmtN(b), fmtN(c), fmtN(a + b + c)];
      };
      tabla(c3, { headers: ['Dirección', 'Titulares', 'Extra HC', 'Vacantes', 'Total HC'], rows: dirs.map(fila), total: ['Total', fmtN(tit), fmtN(ext), fmtN(vac), fmtN(total)], resaltar: 4, numeric: [1, 2, 3, 4] });
      // Tipo de contrato + ventana de obra o labor
      const obra = rows.filter((x) => x.contrato === 'Obra o labor');
      const btn = obra.length ? h('button', { type: 'button', class: 'btn btn--sm' }, icono('lista', 14), `Ver obra o labor (${obra.length})`) : null;
      const c4 = add(tarjeta('Tipo de contrato', btn, 5));
      barrasCat(c4, contar(rows.filter((x) => x.estado !== 'vacante'), (x) => x.contrato), { color: t.s[3] });
      if (btn)
        btn.addEventListener('click', () => {
          const tb = h('table', { class: 'data' },
            h('thead', {}, h('tr', {}, h('th', {}, 'Nombre'), h('th', {}, 'Cargo'), h('th', {}, 'Área'), h('th', {}, 'Dirección'))),
            h('tbody', {}, ...obra.map((x) => h('tr', {}, h('td', {}, x.nombre || 'Sin nombre en la base HC'), h('td', {}, x.cargo), h('td', {}, x.seccion), h('td', {}, corto(x.area))))));
          ventana(`Personas por obra o labor · ${per}`, h('div', { class: 'table-scroll' }, tb));
        });
      root.append(h('p', { class: 'pi-foot' }, 'Fuente: base HC del mes (titulares, extra HC y vacantes).'));
    }

    if (s.tab === 'rotacion') {
      const ret = data.retiros.filter((r) => enArea(r.area));
      const retM = (k, f = () => true) => ret.filter((r) => r.m === k && f(r)).length;
      const rotM = (k) => (planta(k) ? retM(k, (r) => r.rotacion) / planta(k) : null);
      const hasta = (k) => yMonths.filter((x) => x <= k);
      const rotAcum = (k) => {
        const ms = hasta(k);
        const prom = ms.reduce((a, x) => a + planta(x), 0) / (ms.length || 1);
        return prom ? ms.reduce((a, x) => a + retM(x, (r) => r.rotacion), 0) / prom : null;
      };
      const meta = metas.rotacion != null ? +metas.rotacion : 0.05;
      const acum = rotAcum(s.month);
      kpis.append(
        kpi({ icon: 'salida', color: 'rojo', value: fmtN(retM(s.month)), label: 'Retiros del mes', sub: `${retM(s.month, (r) => r.voluntario)} voluntarios` }),
        kpi({ icon: 'rotacion', color: 'oro', value: fmtN(retM(s.month, (r) => r.rotacion)), label: 'Cuentan para rotación', sub: per }),
        kpi({ icon: 'rotacion', color: 'azul', value: fmtP(rotM(s.month), 1), label: 'Rotación del mes', sub: `Head count del mes: ${fmtN(planta(s.month))}` }),
        kpi({ icon: acum != null && acum <= meta ? 'check' : 'equis', color: acum != null && acum <= meta ? 'verde' : 'rojo', value: fmtP(acum, 1), label: 'Rotación general acumulada', sub: `Meta: máximo ${fmtP(meta, 0)}` }));
      const c1 = add(tarjeta(`Rotación general acumulada vs meta (máximo ${fmtP(meta, 0)})`, null, 7));
      realVsMeta(c1, { labels: MES, values: MES.map((_, i) => (hasM(i) ? rotAcum(keyOf(i)) : null)), metas: MES.map(() => meta), better: 'lower', format: (v) => fmtP(v, 1), highlight: m });
      c1._body.append(h('p', { class: 'pi-note' }, 'Total de retiros que cuentan para rotación (enero al mes) dividido entre el HC promedio del período.'));
      const c2 = add(tarjeta('Retiros por mes', null, 5));
      barrasMes(c2, {
        labels: MES,
        series: [
          { name: 'Cuentan para rotación', values: MES.map((_, i) => (hasM(i) ? retM(keyOf(i), (r) => r.rotacion) : null)), color: t.s[5] },
          { name: 'No cuentan', values: MES.map((_, i) => (hasM(i) ? retM(keyOf(i), (r) => !r.rotacion) : null)), color: t.s[1] },
        ],
        stacked: true,
        highlight: m,
      });
      const cHc = add(tarjeta('Head count y rotación por mes', null, 12));
      const filasHc = yMonths.filter((k) => k <= s.month).map((k) => [MES_LARGO[ym(k).m][0].toUpperCase() + MES_LARGO[ym(k).m].slice(1), fmtN(planta(k)), fmtN(retM(k)), fmtN(retM(k, (r) => r.rotacion)), fmtP(rotM(k), 1), (() => { const a = rotAcum(k); return chip(a == null ? null : a <= meta, fmtP(a, 1)); })()]);
      tabla(cHc, { headers: ['Mes', 'Head count', 'Retiros', 'Cuentan para rotación', 'Rotación del mes', 'Rotación acumulada'], rows: filasHc, resaltar: 1, numeric: [1, 2, 3, 4, 5] });
      const c3 = add(tarjeta(`Análisis de retiros: causales (enero a ${MES_LARGO[m]})`, null, 6));
      barrasCat(c3, contar(ret.filter((r) => r.m <= s.month && Math.floor(r.m / 100) === y), (r) => r.tipo), { color: t.s[5] });
      const enc = (main && main.encuesta) || [];
      const c4 = add(tarjeta('Encuesta de retiro: motivos', null, 6));
      const em = contar(enc.filter((e) => e.encuesta), (e) => e.encuesta);
      if (Object.keys(em).length) barrasCat(c4, em, { color: t.s[2] });
      else c4._body.append(h('p', { class: 'pi-note' }, 'Sin datos'));
      const en = contar(enc.filter((e) => e.entrevista), (e) => e.entrevista);
      c4._body.append(h('h4', { class: 'pi-subtitle' }, 'Entrevista de retiro'));
      if (Object.keys(en).length) barrasCat(c4, en, { color: t.s[4] });
      else c4._body.append(h('p', { class: 'pi-note' }, 'Sin datos'));
      root.append(h('p', { class: 'pi-foot' }, 'Fuente: base de retiros para rotación (columna Rotación 0/1) y base HC. La encuesta de retiro se muestra sin totales.'));
    }

    if (s.tab === 'seleccion') {
      const ans = data.ans.filter((a) => enArea(a.area) && Math.floor(a.m / 100) === y);
      const latest = new Map();
      ans.filter((a) => a.m <= s.month).forEach((a) => {
        const prev = latest.get(a.key);
        if (!prev || a.m >= prev.m) latest.set(a.key, a);
      });
      const L = Array.from(latest.values());
      const proceso = L.filter((a) => /proceso/.test(a.estatus)), contratadas = L.filter((a) => /contratad/.test(a.estatus));
      const cumple = L.filter((a) => a.ans === 'cumple').length, noCumple = L.filter((a) => a.ans === 'no cumple').length;
      const mesAnt = yMonths.filter((k) => k < s.month).pop();
      kpis.append(
        kpi({ icon: 'vacante', color: 'oro', value: fmtN(proceso.length), label: 'Vacantes en proceso', sub: `Al cierre de ${MES_LARGO[m]}` }),
        kpi({ icon: 'check', color: 'verde', value: fmtN(contratadas.length), label: 'Vacantes contratadas', sub: `Enero a ${MES_LARGO[m]}` }),
        kpi({ icon: 'reloj', color: 'azul', value: fmtP(cumple + noCumple ? cumple / (cumple + noCumple) : null, 1), label: 'Cumplimiento del ANS', sub: `${cumple} de ${cumple + noCumple} contratadas a tiempo` }),
        kpi({ icon: 'lista', color: 'violeta', value: fmtN(ans.filter((a) => a.m === s.month).length), label: 'Vacantes gestionadas en el mes', sub: per }));
      const c1 = add(tarjeta('Estado actual de las vacantes en proceso', null, 6));
      const fases = contar(proceso, (a) => a.fase);
      barrasCat(c1, fases, { orden: Object.keys(fases).sort(), color: t.s[1] });
      const c2 = add(tarjeta('Gestionado por: mes actual vs mes anterior', null, 6));
      const gk = Array.from(new Set(ans.filter((a) => a.m === s.month || a.m === mesAnt).map((a) => a.gestionado))).sort();
      if (gk.length)
        barrasMes(c2, {
          labels: gk,
          series: [
            { name: MES_LARGO[m], values: gk.map((g) => ans.filter((a) => a.m === s.month && a.gestionado === g).length), color: t.s[0] },
            mesAnt ? { name: MES_LARGO[ym(mesAnt).m], values: gk.map((g) => ans.filter((a) => a.m === mesAnt && a.gestionado === g).length), color: alpha(t.s[0], 0.45) } : null,
          ].filter(Boolean),
          height: Math.max(180, gk.length * 46 + 40),
        });
      else c2._body.append(h('p', { class: 'pi-note' }, 'Sin datos'));
      const c3 = add(tarjeta('Oportunidad de contratación (ANS)', null, 6));
      medidor(c3, { value: cumple + noCumple ? cumple / (cumple + noCumple) : null, meta: metas.ans != null ? +metas.ans : null, note: `Vacantes contratadas dentro del tiempo del ANS · enero a ${MES_LARGO[m]}` });
      const c4 = add(tarjeta('Vacantes contratadas vs en proceso', null, 6));
      anillo(c4, { value: contratadas.length + proceso.length ? contratadas.length / (contratadas.length + proceso.length) : null, sub: `${contratadas.length} de ${contratadas.length + proceso.length}` });
      c4._body.append(listaEstados([{ label: 'Contratadas', value: contratadas.length, state: 'ok' }, { label: 'En proceso', value: proceso.length, state: 'na' }]));
      // ANS mes a mes: de las vacantes contratadas en cada mes, cuántas cumplieron el tiempo
      const metaAns = metas.ans != null ? +metas.ans : null;
      const ansMes = (k) => {
        const r = ans.filter((a) => a.m === k && /contratad/.test(a.estatus) && (a.ans === 'cumple' || a.ans === 'no cumple'));
        return r.length ? r.filter((a) => a.ans === 'cumple').length / r.length : null;
      };
      const c5 = add(tarjeta('Cumplimiento del ANS por mes', null, 6));
      realVsMeta(c5, { labels: MES, values: MES.map((_, i) => (hasM(i) && keyOf(i) <= s.month ? ansMes(keyOf(i)) : null)), metas: MES.map(() => metaAns), better: 'higher', format: (v) => fmtP(v, 0), highlight: m });
      const c6 = add(tarjeta('ANS por responsable', null, 6));
      const resp = Array.from(new Set(contratadas.map((a) => a.gestionado))).sort();
      if (resp.length)
        tabla(c6, {
          headers: ['Responsable', 'Contratadas', 'A tiempo', 'Cumplimiento'],
          rows: resp.map((g) => {
            const r = contratadas.filter((a) => a.gestionado === g), ok = r.filter((a) => a.ans === 'cumple').length, ev = r.filter((a) => a.ans === 'cumple' || a.ans === 'no cumple').length;
            return [g, fmtN(r.length), fmtN(ok), metaAns == null || !ev ? h('b', {}, ev ? fmtP(ok / ev, 0) : '—') : chip(ok / ev >= metaAns, fmtP(ok / ev, 0))];
          }),
          resaltar: 3,
          numeric: [1, 2, 3],
        });
      else c6._body.append(h('p', { class: 'pi-note' }, 'Sin datos'));
      const c7 = add(tarjeta(`Vacantes contratadas y su ANS (${contratadas.length})`, null, 12));
      if (contratadas.length)
        tabla(c7, {
          headers: ['Cargo', 'Dirección', 'Responsable', 'Días', 'ANS (días)', 'Resultado'],
          rows: contratadas
            .slice()
            .sort((a, b) => { const r = (x) => (x.ans === 'no cumple' ? 0 : x.ans === 'cumple' ? 1 : 2); return r(a) - r(b) || (b.dias || 0) - (a.dias || 0); })
            .map((a) => [a.cargo, corto(a.area), a.gestionado, a.dias != null ? fmtN(a.dias) : '—', a.ansBase != null ? fmtN(a.ansBase) : '—', chip(a.ans === 'cumple' ? true : a.ans === 'no cumple' ? false : null, a.ans === 'cumple' ? 'Cumple' : a.ans === 'no cumple' ? 'No cumple' : 'Sin dato')]),
          numeric: [3, 4],
        });
      else c7._body.append(h('p', { class: 'pi-note' }, 'Sin datos'));
      root.append(h('p', { class: 'pi-foot' }, 'Fuente: base de cobertura ANS (último estado de cada requerimiento hasta el mes elegido).'));
    }

    if (s.tab === 'admin') {
      const pre = personas.filter((p) => p.prepensionado).sort((a, b) => (b.edad || 0) - (a.edad || 0));
      const ultimo = (arr) => {
        const ks = Array.from(new Set(arr.map((x) => x.m))).filter((k) => k <= s.month).sort();
        return ks.length ? ks[ks.length - 1] : null;
      };
      const vac = (main && main.vacaciones) || [], aus = (main && main.ausentismo) || [];
      const mVac = ultimo(vac), mAus = ultimo(aus);
      const vacMes = vac.filter((v) => v.m === mVac), ausMes = aus.filter((a) => a.m === mAus);
      const tele = personas.filter((p) => /vigente/i.test(p.teletrabajo)).length;
      const etiqueta = (k) => (k ? `${MES_LARGO[ym(k).m]} de ${ym(k).y}` : 'sin datos');
      // Ausentismo por motivo en porcentaje del total de horas del mes
      const mot = {};
      ausMes.forEach((a) => (mot[a.motivo] = (mot[a.motivo] || 0) + a.horas));
      const totAus = Object.values(mot).reduce((a, b) => a + b, 0);
      const esVac = (k) => /vacacion/i.test(k);
      const topK = Object.keys(mot).filter((k) => !esVac(k)).sort((a, b) => mot[b] - mot[a]);
      const top = topK[0];
      const pctTop = top && totAus ? mot[top] / totAus : null;
      const muchos = vacMes.filter((v) => /3 per|mas de 3|más de 3/i.test(v.clasif)).sort((a, b) => b.dias - a.dias);
      kpis.append(
        kpi({ icon: 'reloj', color: 'violeta', value: fmtN(pre.length), label: 'Prepensionados', sub: per }),
        kpi({ icon: 'sombrilla', color: 'oro', value: fmtN(vacMes.reduce((a, v) => a + v.dias, 0)), label: 'Días de vacaciones acumulados', sub: `${vacMes.length} personas · ${muchos.length} con 3 o más períodos` }),
        kpi({ icon: 'calendario', color: 'rojo', value: fmtP(pctTop, 0), label: top ? `Ausentismo por ${top.toLowerCase()}` : 'Ausentismo', sub: `Tipo que más se genera · ${etiqueta(mAus)}` }),
        kpi({ icon: 'casa', color: 'azul', value: fmtN(tele), label: 'Personas en teletrabajo', sub: 'Con acuerdo vigente' }));

      subtema('Prepensionados');
      const c1 = add(tarjeta(`Prepensionados (${pre.length})`, null, 7));
      if (pre.length) tabla(c1, { headers: ['Nombre', 'Edad', 'Régimen pensional', 'Dirección'], rows: pre.map((p) => [p.nombre, p.edad != null ? fmtN(p.edad) : '—', p.regimen, corto(p.area)]), numeric: [1] });
      else c1._body.append(h('p', { class: 'pi-note' }, 'Sin datos'));
      const c2 = add(tarjeta('Régimen pensional', null, 5));
      const reg = contar(personas, (p) => p.regimen);
      const rk = ordenar(reg);
      torta(c2, { labels: rk, values: rk.map((k) => reg[k]) });

      subtema('Vacaciones');
      const c3 = add(tarjeta('Vacaciones: días acumulados por mes', null, 6));
      barrasMes(c3, { labels: MES, series: [{ name: 'Días acumulados', values: MES.map((_, i) => { const r = vac.filter((v) => v.m === keyOf(i)); return r.length ? r.reduce((a, v) => a + v.dias, 0) : null; }), color: t.s[1] }], highlight: mVac ? ym(mVac).m : null });
      const pc = contar(vacMes, (v) => v.clasif);
      c3._body.append(listaEstados(ordenar(pc, ['Menor a un período', '1 período', '2 período', '3 período', 'Más de 3 períodos']).map((k) => ({ label: k.replace(/^(\d) período$/, (x, n) => (n === '1' ? x : `${n} períodos`)), value: pc[k], state: /más de|3 per/i.test(k) ? 'no' : 'na' }))));
      const c3b = add(tarjeta(`Personas con 3 o más períodos de vacaciones (${muchos.length})`, null, 6));
      if (muchos.length) tabla(c3b, { headers: ['Nombre', 'Días acumulados', 'Períodos'], rows: muchos.map((v) => [v.nombre, fmtN(v.dias, 1), chip(false, v.clasif.replace(/^3 período$/, '3 períodos'))]), resaltar: 1, numeric: [1] });
      else c3b._body.append(h('p', { class: 'pi-note' }, 'Sin datos'));

      subtema('Ausentismo');
      const c4 = add(tarjeta('Tipo de ausentismo que más se genera', null, 5));
      if (top) {
        c4._body.append(
          h('div', { class: 'gh-top' },
            h('div', { class: 'gh-top__value' }, fmtP(pctTop, 0)),
            h('div', {}, h('b', {}, top), h('p', {}, `del total de horas de ausentismo de ${etiqueta(mAus)} (sin contar vacaciones)`))));
        c4._body.append(listaEstados(topK.slice(1, 4).map((k) => ({ label: k, value: fmtP(mot[k] / totAus, 0), state: 'na' }))));
      } else c4._body.append(h('p', { class: 'pi-note' }, 'Sin datos'));
      const c5 = add(tarjeta(`Ausentismo por motivo · ${etiqueta(mAus)}`, null, 7));
      if (totAus) barrasCat(c5, Object.fromEntries(Object.entries(mot).map(([k, v]) => [k, v / totAus])), { color: t.s[5], format: (v) => fmtP(v, 1) });
      else c5._body.append(h('p', { class: 'pi-note' }, 'Sin datos'));

      subtema('Teletrabajo');
      const c6 = add(tarjeta('Teletrabajo: número de personas', null, 12));
      barrasCat(c6, contar(personas, (p) => p.teletrabajo), { color: t.s[2] });
      root.append(h('p', { class: 'pi-foot' }, 'Fuentes: listado de personal (prepensionados, régimen pensional y teletrabajo; con filtro de área), base de vacaciones y consulta de ausentismo de Kactus del tablero principal (sin filtro de área; se muestra el último mes disponible).'));
    }
  }

  /* =======================================================================
     Panel de Desarrollo: inducción y entrenamiento primero, luego desempeño,
     reconocimiento y clima
     ======================================================================= */
  const DIR_CORTO = {
    'Presidencia': 'Presidencia',
    'Dirección de Servicios Corporativos': 'Servicios Corporativos',
    'Dirección de Palmicultores y Gestión de Núcleos': 'Palmicultores y Núcleos',
    'Dirección de Gestión de Fondos y Conocimiento': 'Fondos y Conocimiento',
    'Dirección de Sostenibilidad y Acceso a Mercados': 'Sostenibilidad y Mercados',
    'Procesos de Apoyo Transversal': 'Apoyo Transversal',
  };
  const corto = (d) => DIR_CORTO[d] || d;

  function renderDev(root, ind, des, ui, main) {
    const s = st.dev;
    if (!s.dir) s.dir = 'TODAS';
    if (!s.clima) s.clima = 'eNPS';
    const dirs = Array.from(new Set([].concat(des ? des.rows.map((r) => r.unidad) : [], ind ? ind.rows.map((r) => r.unidad) : []))).filter((d) => DIR_CORTO[d]).sort();
    const pass = (u) => s.dir === 'TODAS' || u === s.dir;
    const I = ind ? ind.rows.filter((r) => pass(r.unidad)) : [];
    const D = des ? des.rows.filter((r) => pass(r.unidad)) : [];
    const rerender = () => ui.rerender();
    const t = tokens();
    const seccion = (titulo) => root.append(h('h2', { class: 'block-title pi-block' }, titulo));

    root.append(encabezado('Panel de indicadores de Desarrollo', `Inducción y entrenamiento, desempeño${des ? ' (' + des.periodo + ')' : ''}, reconocimiento y clima · ${s.dir === 'TODAS' ? 'Todas las direcciones' : corto(s.dir)}`));
    root.append(h('div', { class: 'card pi-filters' },
      h('div', { class: 'pi-filters__group' }, h('span', { class: 'pi-filters__label' }, 'Dirección'),
        botones([{ value: 'TODAS', label: 'Todas' }].concat(dirs.map((d) => ({ value: d, label: corto(d) }))), s.dir, (v) => { s.dir = v; rerender(); }, 'Dirección'))));

    const okInd = I.filter((r) => r.ok).length;
    const calif = D.filter((r) => r.estado === 'Calificada');
    const pend = D.filter((r) => r.estado === 'Pendiente').length, noEnt = D.filter((r) => r.estado === 'No entregada').length;
    const res = calif.map((r) => r.resultado).filter((v) => v != null);
    const prom = res.length ? res.reduce((a, b) => a + b, 0) / res.length : null;
    root.append(h('div', { class: 'pi-kpis' },
      ind ? kpi({ icon: 'vacante', color: 'verde', value: fmtP(I.length ? okInd / I.length : null, 0), label: 'Inducción y entrenamiento', sub: `${fmtN(okInd)} de ${fmtN(I.length)} ingresos` }) : null,
      des ? kpi({ icon: 'check', color: 'azul', value: fmtN(calif.length), label: 'Evaluaciones calificadas', sub: `de ${fmtN(D.length)} evaluaciones` }) : null,
      des ? kpi({ icon: 'reloj', color: 'oro', value: fmtN(pend), label: 'Pendientes', sub: 'Sin calificación' }) : null,
      des ? kpi({ icon: 'equis', color: 'rojo', value: fmtN(noEnt), label: 'No entregadas', sub: 'No entregaron el informe' }) : null,
      des ? kpi({ icon: 'estrella', color: 'violeta', value: fmtP(prom, 1), label: 'Resultado promedio', sub: 'De las evaluaciones calificadas' }) : null));

    // 1. Inducción y entrenamiento
    if (ind) {
      seccion('1. Inducción y entrenamiento');
      const g1 = h('div', { class: 'pi-grid' });
      root.append(g1);
      const year = Math.max(...ind.rows.map((r) => (r.m ? Math.floor(r.m / 100) : 0)));
      const byM = (i, ok) => I.filter((r) => r.m === year * 100 + i + 1 && r.ok === ok).length;
      const c1 = tarjeta(`Cumplimiento mensual · ${year}`, null, 6);
      g1.append(c1);
      realVsMeta(c1, { labels: MES, values: MES.map((_, i) => { const n = byM(i, true) + byM(i, false); return n ? byM(i, true) / n : null; }), metas: MES.map(() => 1), better: 'higher', format: (v) => fmtP(v, 0) });
      const c2 = tarjeta(`Ingresos e inducción por mes · ${year}`, null, 3);
      g1.append(c2);
      barrasMes(c2, { labels: MES, series: [{ name: 'Con inducción', values: MES.map((_, i) => byM(i, true)), color: t.s[0] }, { name: 'Pendiente', values: MES.map((_, i) => byM(i, false)), color: t.s[1] }], stacked: true });
      const c3 = tarjeta('Cumplimiento acumulado', null, 3);
      g1.append(c3);
      medidor(c3, { value: I.length ? okInd / I.length : null, meta: 1, note: `${okInd} de ${I.length} personas que ingresaron recibieron la inducción.` });
    }

    // 2. Resultados globales de desempeño
    if (des) {
      seccion(`2. Resultados globales de desempeño · ${des.periodo}`);
      const g2 = h('div', { class: 'pi-grid' });
      root.append(g2);
      const NIV = ['Extraordinario', 'Superior', 'Cumple', 'Cumple parcialmente avanzado', 'Cumple parcialmente', 'No cumple'];
      const labels = NIV.concat(['Pendiente', 'No entregada']);
      const vals = NIV.map((n) => calif.filter((r) => r.nivel === n).length).concat([pend, noEnt]);
      const c2 = tarjeta('Niveles de cumplimiento', null, 4);
      g2.append(c2);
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
      const c3 = tarjeta('Evaluaciones por dirección', null, 4);
      g2.append(c3);
      const ds = s.dir === 'TODAS' ? dirs : [s.dir];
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
      const c5 = tarjeta('Evaluaciones calificadas', null, 4);
      g2.append(c5);
      anillo(c5, { value: D.length ? calif.length / D.length : null, sub: `${calif.length} de ${D.length}`, color: t.s[2] });
      c5._body.append(listaEstados([{ label: 'Calificadas', value: calif.length, state: 'ok' }, { label: 'Pendientes', value: pend, state: 'na' }, { label: 'No entregadas', value: noEnt, state: 'no' }]));
      const motivos = contar(D.filter((r) => r.estado !== 'Calificada'), (r) => r.motivo);
      const mk = ordenar(motivos);
      const c6 = tarjeta('Motivos de las evaluaciones sin calificación', null, 12);
      g2.append(c6);
      const max = Math.max(1, ...mk.map((k) => motivos[k]));
      c6._body.append(mk.length
        ? h('ul', { class: 'pi-bars pi-bars--cols' }, ...mk.map((k) => h('li', {}, h('div', { class: 'pi-bars__row' }, h('span', {}, k), h('b', {}, motivos[k])), h('div', { class: 'pi-bars__track' }, h('span', { style: { width: (100 * motivos[k]) / max + '%' } })))))
        : h('p', { class: 'pi-note' }, 'Todas las evaluaciones tienen calificación.'));

      // 3. Ranking de reconocimiento
      seccion('3. Ranking de reconocimiento');
      const top = calif.filter((r) => r.resultado != null).sort((a, b) => b.resultado - a.resultado).slice(0, 10);
      const c7 = tarjeta(`Mejores resultados de desempeño · top ${top.length}`, null, 12);
      root.append(h('div', { class: 'pi-grid' }, c7));
      if (top.length)
        tabla(c7, { headers: ['#', 'Nombre', 'Cargo', 'Dirección', 'Nivel', 'Resultado'], rows: top.map((r, i) => [String(i + 1), r.nombre, r.cargo, corto(r.unidad), r.nivel, fmtP(r.resultado, 1)]), resaltar: 5, numeric: [0, 5] });
      else c7._body.append(h('p', { class: 'pi-note' }, 'Sin datos'));
    }

    // 4. Clima: eNPS, engagement (gestión de desempeño) y agotamiento (sentido de pertenencia)
    const eng = main && main.engagement;
    if (eng && eng.rows.length) {
      seccion('4. Clima laboral: eNPS, engagement y agotamiento');
      const sel = botones(eng.grupos.map((g) => ({ value: g, label: g })), s.clima, (v) => { s.clima = v; rerender(); }, 'Indicador de clima');
      sel.classList.add('pi-seg--small');
      const c8 = tarjeta('Resultados por dirección y año', sel, 12);
      root.append(h('div', { class: 'pi-grid' }, c8));
      const rows = eng.rows.filter((r) => s.dir === 'TODAS' || r.area === s.dir || r.area === 'Fedepalma');
      const years = eng.years.filter((yy) => eng.rows.some((r) => r.values[`${s.clima}|${yy}`] != null));
      const pct = s.clima === 'eNPS';
      barrasMes(c8, {
        labels: rows.map((r) => corto(r.area)),
        series: years.map((yy, i) => ({ name: String(yy), values: rows.map((r) => r.values[`${s.clima}|${yy}`]), color: [t.s[2], t.s[0], t.s[1]][i % 3] })),
        format: (v) => (pct ? fmtP(v, 0) : fmtN(v, 2)),
        height: Math.max(240, rows.length * 56 + 40),
      });
      c8._body.append(h('p', { class: 'pi-note' }, s.clima === 'Agotamiento' ? 'Agotamiento: menor es mejor.' : s.clima === 'Engagement' ? 'Engagement: mayor es mejor (escala de 1 a 5).' : 'eNPS: mayor es mejor.'));
    }
    root.append(h('p', { class: 'pi-foot' }, 'Fuente: base de inducción, resultados de desempeño y hoja Engagement del tablero. Las personas sin calificación se cuentan como «Pendiente» o, si no entregaron la evaluación, como «No entregada».'));
  }

  /* ---------- punto de entrada ---------- */
  const EXTRA = {}; // paneles registrados desde otros archivos (p. ej. talento.js)
  function render(node, kind, panels, ui) {
    destroyCharts();
    node.innerHTML = '';
    const root = h('div', { class: 'pi' });
    node.append(root);
    const api = { rerender: () => render(node, kind, panels, ui), config: ui.config };
    try {
      if (kind === 'sst') renderSST(root, panels.sst, api);
      else if (kind === 'gh') renderGH(root, panels.bases, api, ui.config, panels.main, panels.kactus);
      else if (kind === 'dev') renderDev(root, panels.induccion, panels.desempeno, api, panels.main);
      else if (EXTRA[kind]) EXTRA[kind].render(root, panels, api);
    } catch (e) {
      console.error(e);
      root.append(h('div', { class: 'notice notice--error' }, 'No se pudo armar el panel: ' + e.message));
    }
  }

  const titles = { sst: 'Panel de SST', gh: 'Panel de Gestión Humana', dev: 'Panel de Desarrollo' };
  global.Paneles = {
    render,
    setRegister: (fn) => (registerChart = fn),
    titles,
    registrar(kind, def) {
      EXTRA[kind] = def;
      titles[kind] = def.title;
    },
    // piezas compartidas para los paneles de otros archivos
    ui: { fuera, h, icono, ICONOS, tokens, alpha, fmtN, fmtP, chart, etiquetas, centro, partir, ajustarEje, tarjeta, kpi, botones, leyenda, barrasMes, realVsMeta, medidor, anillo, torta, listaEstados, encabezado, tabla, ventana, pictograma, contar, ordenar, barrasCat, MES, MES_LARGO, estado: st },
  };
})(window);
