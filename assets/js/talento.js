/* Panel de Talento y Compensación: resumen de los reportes diarios de Kactus (ver kactus.js).
 * Solo usa cifras agregadas: no hay salarios individuales ni datos de contacto. */
(function (global) {
  'use strict';
  if (!global.Paneles) return;
  const U = global.Paneles.ui;
  const { h, icono, ICONOS, tokens, alpha, fmtN, fmtP, chart, etiquetas, partir, ajustarEje, tarjeta, botones, leyenda, barrasMes, torta, listaEstados, encabezado, tabla, pictograma, ordenar, MES, MES_LARGO } = U;

  Object.assign(ICONOS, {
    dinero: '<path d="M3 6h18v12H3zm2 2v8h14V8zm7 1.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM6 9h2v2H6zm10 4h2v2h-2z"/>',
    gota: '<path d="M12 2.5S5.5 10 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 10 12 2.5 12 2.5zm-3 12a3 3 0 0 0 3 3v1.6A4.6 4.6 0 0 1 7.4 14.5z"/>',
    bebe: '<circle cx="12" cy="6" r="3.2"/><path d="M7 11h10a2 2 0 0 1 2 2v1.5h-2.2V22h-2.6v-4h-.4v4h-2.6v-4h-.4v4H8.2v-7.5H6V13a2 2 0 0 1 1-2z"/>',
    balanza: '<path d="M11 3h2v2.1l5.6 1.4-.5 1.9L13 7.2V19h4v2H7v-2h4V7.2L5.9 8.4l-.5-1.9L11 5.1zM6 9.5 9 15a3 3 0 0 1-6 0zm0 3L4.6 15h2.8zM18 9.5l3 5.5a3 3 0 0 1-6 0zm0 3L16.6 15h2.8z"/>',
    alerta: '<path d="M12 2 1 21h22zm-1 7h2v6h-2zm0 8h2v2h-2z"/>',
    mapa: '<path d="M9 3 3 5.5v15.5l6-2.5 6 2.5 6-2.5V3l-6 2.5zm0 2.2 6 2.5v11.1l-6-2.5z"/>',
    pastel: '<path d="M12 2c1 1.2 1.5 2.2 1.5 3a1.5 1.5 0 0 1-3 0c0-.8.5-1.8 1.5-3zm-1 5h2v3h5a2 2 0 0 1 2 2v2.2c-1 .9-2 .9-3 0-1 .9-2 .9-3 0-1 .9-2 .9-3 0-1 .9-2 .9-3 0-1 .9-2 .9-3 0V12a2 2 0 0 1 2-2h5zm-7 9.4c1.2.6 2.3.6 3.5 0 1.2.6 2.3.6 3.5 0 1.2.6 2.3.6 3.5 0 1.2.6 2.3.6 3.5 0 .5.3 1 .4 1.5.5V22H4z"/>',
    tendencia: '<path d="M3 17.6 9 11.6l4 4 6.6-6.6L22 11.4V5h-6.4l2.4 2.4L13 12.4l-4-4-7.4 7.4z"/>',
    contrato: '<path d="M6 2h9l5 5v15H6zm8 1.5V8h4.5zM8.5 11h9v1.6h-9zm0 3.2h9v1.6h-9zm0 3.2h6v1.6h-6z"/>',
  });

  const EMP = [['FEDEPALMA', 'Fedepalma'], ['CENIPALMA', 'Cenipalma'], ['TODAS', 'Todas las empresas']];
  const TABS = [
    ['resumen', 'Resumen ejecutivo'],
    ['planta', 'Planta'],
    ['perfil', 'Perfil del talento'],
    ['compensacion', 'Compensación'],
    ['retiros', 'Retiros'],
    ['vacaciones', 'Vacaciones y contratos'],
    ['familia', 'Familia y bienestar'],
  ];
  const st = (U.estado.talento = U.estado.talento || {});

  /* ---------- formatos y piezas propias ---------- */
  const mill = (v, d = 1) => (v == null ? '—' : '$ ' + fmtN(v / 1e6, d) + ' M');
  const pesos = (v) => (v == null ? '—' : '$ ' + fmtN(v, 0));
  const corto = (u) => String(u || '').replace(/^(Dirección|Unidad|Gerencia) de /, '').replace(/^Dirección /, '');
  const fechaLarga = (iso) => {
    if (!iso) return '';
    const [y, m, d] = iso.split('-').map(Number);
    return `${d} de ${MES_LARGO[m - 1]} de ${y}`;
  };
  const sumV = (o) => Object.values(o || {}).reduce((a, b) => a + (b || 0), 0);
  const vacio = (card, txt) => card._body.append(h('p', { class: 'pi-note' }, txt || 'Sin datos en los reportes para esta empresa.'));
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // KPI con número que «cuenta» hasta su valor
  function kpiVivo({ icon, color, value, format, label, sub }) {
    const v = h('div', { class: 'pi-kpi__value' }, value == null ? '—' : format(reduce ? value : 0));
    if (value != null && !reduce) {
      const t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - t0) / 900);
        const e = 1 - Math.pow(1 - k, 3);
        v.textContent = format(k === 1 ? value : value * e);
        if (k < 1 && v.isConnected !== false) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
    return h('div', { class: `card pi-kpi pi-kpi--${color}` },
      h('div', { class: 'pi-kpi__icon' }, icono(icon, 30)),
      h('div', { class: 'pi-kpi__text' }, v, h('div', { class: 'pi-kpi__label' }, label), sub ? h('div', { class: 'pi-kpi__sub' }, sub) : null));
  }

  // Columnas verticales (una o varias series; opcionalmente una línea)
  function columnas(card, { labels, series, stacked, format, highlight, height, linea, formatLinea }) {
    const t = tokens();
    const items = series.map((s) => ({ label: s.name, color: s.color }));
    if (linea) items.push({ label: linea.name, color: linea.color, line: true });
    if (items.length > 1) card._body.append(leyenda(items));
    chart(card._body, height || 260, () => ({
      type: 'bar',
      data: {
        labels,
        datasets: series.map((s) => ({
          label: s.name,
          data: s.values,
          backgroundColor: labels.map((_, i) => (highlight == null || highlight === i ? s.color : alpha(s.color, 0.42))),
          borderRadius: stacked ? 0 : 4,
          borderSkipped: 'start',
          maxBarThickness: 38,
          yAxisID: 'y',
          order: 2,
        })).concat(linea ? [{ type: 'line', label: linea.name, data: linea.values, borderColor: linea.color, backgroundColor: linea.color, borderWidth: 2.5, pointRadius: 3, tension: 0.3, yAxisID: 'y2', order: 1, spanGaps: true }] : []),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 450 },
        interaction: { mode: 'index', intersect: false },
        scales: {
          x: { stacked: !!stacked, grid: { display: false }, border: { color: t.grid }, ticks: { color: t.text2, font: { size: 11 }, maxRotation: 0, autoSkip: true } },
          y: { stacked: !!stacked, beginAtZero: true, grace: '10%', grid: { color: t.grid }, border: { display: false }, ticks: { color: t.text2, font: { size: 11 }, maxTicksLimit: 5, callback: (v) => (format ? format(v) : fmtN(v)) } },
          y2: { display: !!linea, position: 'right', beginAtZero: true, grid: { display: false }, border: { display: false }, ticks: { color: t.text2, font: { size: 11 }, maxTicksLimit: 5, callback: (v) => (formatLinea ? formatLinea(v) : fmtN(v)) } },
        },
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${c.dataset.type === 'line' ? (formatLinea || fmtN)(c.raw) : (format || fmtN)(c.raw)}` } },
          piLabels: { enabled: !stacked && labels.length <= 14, format: format || ((v) => fmtN(v)) },
        },
      },
      plugins: [etiquetas],
    }));
  }

  // Rango intercuartil (25 %–75 %) con la mediana: muestra dispersión sin exponer a nadie
  function rangos(card, { items, height }) {
    const t = tokens();
    const ok = items.filter((x) => x.med != null);
    if (!ok.length) return vacio(card, 'No hay grupos con suficientes personas para mostrar.');
    card._body.append(leyenda([{ label: 'Entre el 25 % y el 75 % de las personas', color: alpha(t.s[2], 0.55) }, { label: 'Mediana', color: t.s[1] }]));
    const labels = ok.map((x) => x.label);
    chart(card._body, height || Math.max(220, ok.length * 34 + 50), () => ({
      type: 'bar',
      data: {
        labels: labels.map((l) => partir(l)),
        datasets: [
          { type: 'bar', label: 'Rango', data: ok.map((x) => [x.p25, x.p75]), backgroundColor: alpha(t.s[2], 0.55), borderRadius: 6, borderSkipped: false, maxBarThickness: 18, order: 2 },
          { type: 'scatter', label: 'Mediana', data: ok.map((x, i) => ({ x: x.med, y: i })), backgroundColor: t.s[1], borderColor: t.surface, borderWidth: 2, pointRadius: 6, pointStyle: 'rectRot', order: 1 },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 450 },
        scales: {
          x: { grid: { color: t.grid }, border: { display: false }, ticks: { color: t.text2, font: { size: 11 }, maxTicksLimit: 6, callback: (v) => mill(v, 0) } },
          y: { type: 'category', grid: { display: false }, border: { display: false }, afterFit: ajustarEje(labels), ticks: { color: t.text2, font: { size: 11.5, weight: '600' } } },
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (it) => labels[it[0].dataIndex] || labels[it[0].raw && it[0].raw.y],
              label: (c) => {
                const x = ok[c.dataset.type === 'scatter' ? c.raw.y : c.dataIndex];
                return c.dataset.type === 'scatter' ? ` Mediana: ${pesos(x.med)}` : ` 25 %: ${pesos(x.p25)} · 75 %: ${pesos(x.p75)} · ${x.n} personas`;
              },
            },
          },
        },
      },
    }));
  }

  // Pirámide de edades (hombres a la izquierda, mujeres a la derecha)
  function piramide(card, data) {
    const t = tokens();
    const orden = ['60 o más', '55-59', '50-54', '45-49', '40-44', '35-39', '30-34', '25-29', '18-24'];
    const labels = orden.filter((k) => data[k]);
    if (!labels.length) return vacio(card);
    card._body.append(leyenda([{ label: 'Hombres', color: t.s[1] }, { label: 'Mujeres', color: t.s[0] }]));
    chart(card._body, Math.max(260, labels.length * 32 + 40), () => ({
      type: 'bar',
      data: {
        labels: labels.map((l) => l + ' años'),
        datasets: [
          { label: 'Hombres', data: labels.map((k) => -(data[k].Hombres || 0)), backgroundColor: t.s[1], borderRadius: 4, borderSkipped: false, barPercentage: 0.92, categoryPercentage: 0.9 },
          { label: 'Mujeres', data: labels.map((k) => data[k].Mujeres || 0), backgroundColor: t.s[0], borderRadius: 4, borderSkipped: false, barPercentage: 0.92, categoryPercentage: 0.9 },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 500 },
        scales: {
          x: { stacked: true, grid: { color: t.grid }, border: { display: false }, ticks: { color: t.text2, font: { size: 11 }, callback: (v) => fmtN(Math.abs(v)) } },
          y: { stacked: true, grid: { display: false }, border: { display: false }, ticks: { color: t.text2, font: { size: 11.5, weight: '600' } } },
        },
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${fmtN(Math.abs(c.raw))}` } }, piLabels: { enabled: true, format: (v) => fmtN(Math.abs(v)), skipZero: true } },
      },
      plugins: [etiquetas],
    }));
  }

  // Mapa de calor mes × año
  function calor(card, data) {
    const years = Object.keys(data || {}).sort();
    if (!years.length) return vacio(card);
    const max = Math.max(1, ...years.flatMap((y) => data[y]));
    const grid = h('div', { class: 'tl-heat', role: 'table', 'aria-label': 'Salidas por mes y año' },
      h('span', { class: 'tl-heat__corner' }),
      ...MES.map((m) => h('span', { class: 'tl-heat__head' }, m)),
      ...years.flatMap((y) => [h('span', { class: 'tl-heat__year' }, y)].concat(data[y].map((v, i) => h('span', { class: 'tl-heat__cell', title: `${MES_LARGO[i]} de ${y}: ${v} salidas`, style: `--k:${(v / max).toFixed(3)}` }, v ? String(v) : '')))));
    card._body.append(h('div', { class: 'tl-heat-wrap' }, grid), h('div', { class: 'tl-heat__scale' }, h('span', {}, 'Menos'), h('i'), h('span', {}, 'Más')));
  }

  // Hallazgo destacado
  function hallazgo({ icon, tono, titulo, texto, valor }) {
    return h('article', { class: 'card tl-insight tl-insight--' + (tono || 'info') },
      h('div', { class: 'tl-insight__icon' }, icono(icon, 22)),
      h('div', { class: 'tl-insight__body' }, valor ? h('div', { class: 'tl-insight__value' }, valor) : null, h('h3', {}, titulo), h('p', {}, texto)));
  }

  const barrasH = (card, obj, opt = {}) => {
    const keys = ordenar(obj || {}, opt.orden).filter((k) => (obj[k] || 0) > 0 || opt.ceros);
    if (!keys.length) return vacio(card);
    barrasMes(card, { labels: keys.map(opt.label || ((k) => k)), series: [{ name: opt.name || 'Personas', values: keys.map((k) => obj[k]), color: opt.color || tokens().s[0] }], format: opt.format, height: opt.height || Math.max(170, keys.length * 32 + 30) });
  };
  const tortaTop = (card, obj, n = 6) => {
    const keys = ordenar(obj || {}).filter((k) => obj[k] > 0);
    if (!keys.length) return vacio(card);
    const top = keys.slice(0, n - 1), resto = keys.slice(n - 1);
    const labels = top.concat(resto.length ? ['Otras'] : []);
    torta(card, { labels, values: top.map((k) => obj[k]).concat(resto.length ? [resto.reduce((a, k) => a + obj[k], 0)] : []) });
  };

  /* ---------- render ---------- */
  function render(root, panels, ui) {
    const K = panels.kactus;
    if (!st.emp) st.emp = 'FEDEPALMA';
    if (!st.tab) st.tab = 'resumen';
    const E = (K && K.empresas[st.emp]) || {};
    const rerender = () => ui.rerender();
    const t = tokens();
    const empNombre = EMP.find((e) => e[0] === st.emp)[1];

    root.append(encabezado('Panel de Talento y Compensación', `Reportes diarios de Kactus · corte ${fechaLarga(K.corte)} · ${empNombre}`));
    const tabs = botones(TABS.map(([k, l]) => ({ value: k, label: l })), st.tab, (v) => { st.tab = v; rerender(); }, 'Sección');
    tabs.classList.add('pi-tabs');
    root.append(h('div', { class: 'card pi-filters' },
      h('div', { class: 'pi-filters__group' }, h('span', { class: 'pi-filters__label' }, 'Empresa'), botones(EMP.map(([v, l]) => ({ value: v, label: l })), st.emp, (v) => { st.emp = v; rerender(); }, 'Empresa')),
      h('div', { class: 'pi-filters__group pi-filters__group--tabs' }, tabs)));

    const kpis = h('div', { class: 'pi-kpis' });
    const grid = h('div', { class: 'pi-grid' });
    root.append(kpis, grid);
    const add = (title, span, extra) => {
      const c = tarjeta(title, extra || null, span);
      grid.append(c);
      return c;
    };
    const seccion = (txt) => grid.append(h('h2', { class: 'block-title pi-block tl-span' }, txt));
    const nota = (txt) => root.append(h('p', { class: 'pi-foot' }, txt));
    const P = E.perfil, C = E.compensacion, R = E.retiros, V = E.vacaciones, PL = E.planta, CT = E.contratos, F = E.familia, UB = E.ubicacion;

    /* ----- Resumen ejecutivo ----- */
    if (st.tab === 'resumen') {
      const prox31 = CT ? CT.proximos.filter((c) => c.fecha.slice(0, 7) === K.corte.slice(0, 7)).length : null;
      kpis.append(
        kpiVivo({ icon: 'personas', color: 'verde', value: P ? P.n : PL ? PL.provistas : null, format: (v) => fmtN(v), label: 'Personas activas', sub: PL ? `${fmtN(PL.vacantes)} plazas vacantes de ${fmtN(PL.plazas)}` : null }),
        kpiVivo({ icon: 'dinero', color: 'oro', value: C ? C.general.total : null, format: (v) => mill(v, 0), label: 'Masa salarial mensual', sub: C ? `Salario mediano ${mill(C.general.med)}` : null }),
        kpiVivo({ icon: 'salida', color: 'rojo', value: R ? (R.tasa[R.anio] || {}).salidas : null, format: (v) => fmtN(v), label: `Salidas en ${R ? R.anio : ''}`, sub: R ? `${fmtN((R.tasa[R.anio] || {}).voluntarias)} renuncias voluntarias · sin pasantes ni aprendices` : null }),
        kpiVivo({ icon: 'sombrilla', color: 'azul', value: V ? V.pasivo : null, format: (v) => mill(v, 0), label: 'Pasivo de vacaciones', sub: V ? `${fmtN(V.dias)} días pendientes` : null }));
      seccion('Hallazgos clave');
      const ins = h('div', { class: 'tl-insights tl-span' });
      grid.append(ins);
      if (CT && CT.proximos.length) ins.append(hallazgo({ icon: 'contrato', tono: 'alerta', valor: fmtN(CT.proximos.length), titulo: 'Contratos que vencen en 60 días', texto: `${prox31 ? fmtN(prox31) + ' vencen este mes. ' : ''}Revisa la lista en «Vacaciones y contratos» para decidir renovaciones a tiempo.` }));
      if (C && C.brecha && !C.brecha.oculto) {
        const b = C.brecha.brechaMed;
        ins.append(hallazgo({ icon: 'balanza', tono: Math.abs(b) <= 0.05 ? 'ok' : 'alerta', valor: fmtP(Math.abs(b), 1), titulo: b > 0 ? 'Brecha salarial a favor de los hombres' : b < 0 ? 'Brecha salarial a favor de las mujeres' : 'Sin brecha salarial', texto: `Salario mediano: mujeres ${mill(C.brecha.mujeres.med)} y hombres ${mill(C.brecha.hombres.med)}. Compara por nivel en «Compensación».` }));
      }
      if (P && P.lideres.n) ins.append(hallazgo({ icon: 'mujer', tono: P.lideres.mujeres / P.lideres.n >= 0.4 ? 'ok' : 'alerta', valor: fmtP(P.lideres.mujeres / P.lideres.n, 0), titulo: 'Mujeres en cargos de liderazgo', texto: `${P.lideres.mujeres} de ${P.lideres.n} cargos de coordinación, jefatura, gerencia o dirección.` }));
      if (R && R.tempranas.de) ins.append(hallazgo({ icon: 'reloj', tono: R.tempranas.n / R.tempranas.de > 0.3 ? 'riesgo' : 'info', valor: fmtP(R.tempranas.n / R.tempranas.de, 0), titulo: 'Salidas antes del primer año', texto: `${R.tempranas.n} de ${R.tempranas.de} salidas de los últimos 3 años (sin pasantes ni aprendices) ocurrieron en el primer año: revisar selección e inducción.` }));
      if (V && V.mas30) ins.append(hallazgo({ icon: 'sombrilla', tono: 'alerta', valor: fmtN(V.mas30), titulo: 'Personas con más de 30 días de vacaciones', texto: `Acumulan un pasivo estimado de ${mill(V.pasivo, 0)} en total. Programar sus vacaciones reduce el pasivo.` }));
      if (C && C.incremento.med != null) ins.append(hallazgo({ icon: 'tendencia', tono: 'info', valor: fmtP(C.incremento.med, 1), titulo: `Incremento salarial mediano ${C.anio}`, texto: `Calculado sobre ${fmtN(C.incremento.n)} personas que tenían salario en ${C.anio - 1} y en ${C.anio}.` }));
      if (R && R.reingresos) ins.append(hallazgo({ icon: 'rotacion', tono: 'info', valor: fmtN(R.reingresos), titulo: 'Personas que volvieron', texto: 'Personas activas hoy que se habían retirado antes (reingresos).' }));
      if (F && F.menores12) ins.append(hallazgo({ icon: 'bebe', tono: 'info', valor: fmtN(F.menores12), titulo: 'Hijos menores de 12 años', texto: `De ${fmtN(F.conHijos)} colaboradores con hijos. Útil para planear actividades de bienestar y fin de año.` }));
      // vistazo
      if (R) {
        const ys = Object.keys(R.porAnio).sort().slice(-10);
        const c = add('Salidas por año (sin pasantes, aprendices ni cambios de contrato)', 7);
        columnas(c, { labels: ys, series: [{ name: 'Salidas', values: ys.map((y) => sumV(R.porAnio[y]) - (R.porAnio[y]['Cambio de contrato'] || 0) - (R.porAnio[y]['Formación (pasantía/aprendizaje)'] || 0)), color: t.s[5] }], highlight: ys.length - 1, height: 230 });
      }
      if (P) {
        const c = add('Mujeres y hombres', 5);
        pictograma(c, { mujeres: P.genero.Mujeres || 0, hombres: P.genero.Hombres || 0, compact: true });
      }
      nota('Cifras agregadas de los reportes de Kactus. Por privacidad no se muestran salarios individuales; los grupos de menos de 3 personas no muestran cifras salariales.');
    }

    /* ----- Planta ----- */
    if (st.tab === 'planta') {
      if (!PL) return vacio(add('Planta', 12), 'Falta el reporte de planta de personal.');
      kpis.append(
        kpiVivo({ icon: 'organigrama', color: 'azul', value: PL.plazas, format: (v) => fmtN(v), label: 'Plazas en la planta', sub: 'Provistas y vacantes' }),
        kpiVivo({ icon: 'personas', color: 'verde', value: PL.provistas, format: (v) => fmtN(v), label: 'Plazas provistas', sub: `Ocupación ${fmtP(PL.plazas ? PL.provistas / PL.plazas : null, 1)}` }),
        kpiVivo({ icon: 'vacante', color: 'oro', value: PL.vacantes, format: (v) => fmtN(v), label: 'Plazas vacantes', sub: 'Por proveer' }),
        kpiVivo({ icon: 'personas', color: 'violeta', value: PL.jefes.promedio, format: (v) => fmtN(v, 1), label: 'Personas por jefe', sub: `Promedio · ${PL.jefes.total} jefes` }));
      const us = Object.keys(PL.porUnidad).sort((a, b) => PL.porUnidad[b].provistas + PL.porUnidad[b].vacantes - (PL.porUnidad[a].provistas + PL.porUnidad[a].vacantes));
      const c1 = add('Plazas por unidad', 7);
      barrasMes(c1, { labels: us.map(corto), series: [{ name: 'Provistas', values: us.map((u) => PL.porUnidad[u].provistas), color: t.s[0] }, { name: 'Vacantes', values: us.map((u) => PL.porUnidad[u].vacantes), color: t.s[1] }], stacked: true, height: Math.max(220, us.length * 34 + 40) });
      const c2 = add('Tipo de contrato (plazas provistas)', 5);
      tortaTop(c2, PL.contrato);
      const c3 = add('Personas por sede', 6);
      barrasH(c3, PL.porSede, { color: t.s[2] });
      const c4 = add('¿Cuántas personas tiene a cargo cada jefe?', 6);
      barrasH(c4, PL.jefes.rangos, { orden: Object.keys(PL.jefes.rangos), name: 'Jefes', color: t.s[4], label: (k) => k + ' personas' });
      c4._body.append(h('p', { class: 'pi-note' }, `Mediana: ${fmtN(PL.jefes.mediana)} personas por jefe. El equipo más grande tiene ${fmtN(PL.jefes.max)}.`));
      const ests = Object.keys(PL.estados);
      if (ests.length > 2) {
        const c5 = add('Estado de las plazas', 12);
        barrasH(c5, PL.estados, { color: t.s[3] });
      }
      nota('Fuente: reporte de planta de personal de Kactus. Una plaza es «provista» cuando tiene una persona asignada.');
    }

    /* ----- Perfil ----- */
    if (st.tab === 'perfil') {
      if (!P) return vacio(add('Perfil', 12), 'Falta el reporte consolidado.');
      kpis.append(
        kpiVivo({ icon: 'personas', color: 'verde', value: P.n, format: (v) => fmtN(v), label: 'Colaboradores', sub: `${fmtP(P.n ? (P.genero.Mujeres || 0) / P.n : null, 0)} mujeres` }),
        kpiVivo({ icon: 'reloj', color: 'azul', value: P.edadProm, format: (v) => fmtN(v, 1) + ' años', label: 'Edad promedio' }),
        kpiVivo({ icon: 'calendario', color: 'oro', value: P.antigProm, format: (v) => fmtN(v, 1) + ' años', label: 'Antigüedad promedio' }),
        kpiVivo({ icon: 'birrete', color: 'violeta', value: P.n ? P.posgrado / P.n : null, format: (v) => fmtP(v, 0), label: 'Con posgrado', sub: `${fmtN(P.posgrado)} personas` }));
      const c1 = add('Pirámide de edades', 6);
      piramide(c1, P.piramide);
      const c2 = add('Mujeres en cargos de liderazgo', 6);
      pictograma(c2, { mujeres: P.lideres.mujeres, hombres: P.lideres.n - P.lideres.mujeres });
      c2._body.append(h('p', { class: 'pi-note' }, 'Cargos de coordinación, jefatura, gerencia, dirección y presidencia.'));
      const c3 = add('Generaciones', 4);
      const gk = ['Baby boomers', 'Generación X', 'Millennials', 'Generación Z'].filter((k) => P.generacion[k]);
      torta(c3, { labels: gk, values: gk.map((k) => P.generacion[k]) });
      const c4 = add('Nivel académico', 4);
      barrasH(c4, P.nivel, { orden: ['Doctorado', 'Maestría', 'Especialización', 'Profesional', 'Tecnólogo', 'Técnico', 'Bachiller', 'Sin dato'], color: t.s[4] });
      const c5 = add('Antigüedad', 4);
      barrasH(c5, P.antiguedad, { orden: ['Menos de 1 año', '1 a 3 años', '3 a 5 años', '5 a 10 años', '10 a 15 años', '15 a 20 años', 'Más de 20 años'], color: t.s[2] });
      const us = Object.keys(P.porUnidadGenero).sort((a, b) => sumV(P.porUnidadGenero[b]) - sumV(P.porUnidadGenero[a]));
      const c6 = add('Mujeres y hombres por unidad', 7);
      barrasMes(c6, { labels: us.map(corto), series: [{ name: 'Mujeres', values: us.map((u) => P.porUnidadGenero[u].Mujeres), color: t.s[0] }, { name: 'Hombres', values: us.map((u) => P.porUnidadGenero[u].Hombres), color: t.s[1] }], stacked: true, height: Math.max(220, us.length * 34 + 40) });
      const ys = Object.keys(P.ingresosPorAnio);
      const c7 = add('Año de ingreso del equipo actual', 5);
      columnas(c7, { labels: ys, series: [{ name: 'Personas', values: ys.map((y) => P.ingresosPorAnio[y]), color: t.s[3] }], highlight: ys.length - 1, height: 240 });
      const mesHoy = +K.corte.slice(5, 7) - 1;
      const c8 = add('Cumpleaños por mes', 6, h('span', { class: 'pill pill--brand' }, icono('pastel', 14), ` ${P.cumpleanos[mesHoy]} en ${MES_LARGO[mesHoy]}`));
      columnas(c8, { labels: MES, series: [{ name: 'Cumpleaños', values: P.cumpleanos, color: t.s[1] }], highlight: mesHoy, height: 220 });
      const c9 = add('Fondo de pensiones', 3);
      tortaTop(c9, P.fondos);
      const c10 = add('EPS', 3);
      tortaTop(c10, P.eps);
      const c11 = add('Profesiones más comunes', 6);
      barrasH(c11, P.profesiones, { color: t.s[2] });
      const c12 = add('Distribución por sede', 6);
      barrasH(c12, P.porSede, { color: t.s[0] });
      nota('Fuente: reporte consolidado de Kactus (personas activas).');
    }

    /* ----- Compensación ----- */
    if (st.tab === 'compensacion') {
      if (!C) return vacio(add('Compensación', 12), 'Falta el reporte de salarios de activos.');
      const G = C.general;
      kpis.append(
        kpiVivo({ icon: 'dinero', color: 'oro', value: G.total, format: (v) => mill(v, 0), label: 'Masa salarial mensual', sub: `${fmtN(C.n)} personas con salario ${C.anio}` }),
        kpiVivo({ icon: 'balanza', color: 'verde', value: G.med, format: (v) => mill(v, 2), label: 'Salario mediano', sub: `Promedio ${mill(G.prom, 2)}` }),
        kpiVivo({ icon: 'tendencia', color: 'azul', value: C.incremento.med, format: (v) => fmtP(v, 1), label: `Incremento mediano ${C.anio}`, sub: `Frente a ${C.anio - 1}` }),
        kpiVivo({ icon: 'personas', color: 'violeta', value: K.smmlv ? C.bandas['1 a 2 SMMLV'] + (C.bandas['Hasta 1 SMMLV'] || 0) : null, format: (v) => fmtN(v), label: 'Ganan hasta 2 SMMLV', sub: K.smmlv ? `SMMLV ${pesos(K.smmlv)}` : null }));
      if (!st.metr) st.metr = 'med';
      // Bandas salariales
      if (K.smmlv) {
        const bk = Object.keys(C.bandas);
        const c1 = add('Distribución salarial en salarios mínimos', 7);
        columnas(c1, { labels: bk.map((k) => k.replace(' SMMLV', '')), series: [{ name: 'Personas', values: bk.map((k) => C.bandas[k]), color: t.s[2] }], height: 250 });
        c1._body.append(h('p', { class: 'pi-note' }, 'Cada barra agrupa a las personas según cuántos salarios mínimos (SMMLV) devengan.'));
      }
      // Brecha de género
      const c2 = add('Brecha salarial de género', 5);
      const B = C.brecha;
      if (B.oculto) vacio(c2, 'No hay suficientes personas de cada género para comparar.');
      else {
        const b = B.brechaMed;
        c2._body.append(h('div', { class: 'tl-gap' },
          h('div', { class: 'tl-gap__big tl-gap__big--' + (Math.abs(b) <= 0.05 ? 'ok' : 'warn') }, fmtP(Math.abs(b), 1)),
          h('p', {}, b > 0.0005 ? 'menos ganan las mujeres que los hombres (mediana)' : b < -0.0005 ? 'más ganan las mujeres que los hombres (mediana)' : 'sin diferencia en la mediana'),
          ...[['Mujeres', B.mujeres, t.s[0]], ['Hombres', B.hombres, t.s[1]]].map(([l, s, col]) => h('div', { class: 'tl-gap__row' },
            h('span', { class: 'tl-gap__label' }, icono(l === 'Mujeres' ? 'mujer' : 'hombre', 16), l),
            h('span', { class: 'tl-gap__track' }, h('i', { style: { width: (100 * s.med) / Math.max(B.mujeres.med, B.hombres.med) + '%', background: col } })),
            h('b', {}, mill(s.med, 2))))));
        c2._body.append(h('p', { class: 'pi-note' }, `Promedio: mujeres ${mill(B.mujeres.prom, 2)} · hombres ${mill(B.hombres.prom, 2)}. La brecha cambia según el nivel del cargo: compárala abajo.`));
      }
      // Brecha por nivel académico y por liderazgo
      const brechaChart = (title, obj, orden, span) => {
        const keys = (orden || Object.keys(obj)).filter((k) => obj[k] && !obj[k].oculto);
        const c = add(title, span);
        if (!keys.length) return vacio(c, 'No hay grupos con al menos 3 mujeres y 3 hombres.');
        barrasMes(c, { labels: keys.map(corto), series: [{ name: 'Mujeres', values: keys.map((k) => obj[k].mujeres.med), color: t.s[0] }, { name: 'Hombres', values: keys.map((k) => obj[k].hombres.med), color: t.s[1] }], format: (v) => mill(v, 1), height: Math.max(200, keys.length * 56 + 40) });
        c._body.append(h('p', { class: 'pi-note' }, 'Salario mediano. Solo grupos con al menos 3 mujeres y 3 hombres.'));
      };
      brechaChart('Brecha por nivel académico', C.brechaPorNivel, ['Doctorado', 'Maestría', 'Especialización', 'Profesional', 'Tecnólogo', 'Técnico', 'Bachiller'], 6);
      brechaChart('Brecha en cargos de liderazgo y otros cargos', C.brechaLiderazgo, ['Cargos de liderazgo', 'Otros cargos'], 6);
      // Por unidad: mediana o promedio
      const sel = botones([{ value: 'med', label: 'Mediana' }, { value: 'prom', label: 'Promedio' }, { value: 'total', label: 'Masa salarial' }], st.metr, (v) => { st.metr = v; rerender(); }, 'Medida');
      sel.classList.add('pi-seg--small');
      const uk = Object.keys(C.porUnidad).filter((k) => !C.porUnidad[k].oculto && C.porUnidad[k].n).sort((a, b) => C.porUnidad[b][st.metr] - C.porUnidad[a][st.metr]);
      const c3 = add('Salario por unidad', 7, sel);
      barrasMes(c3, { labels: uk.map(corto), series: [{ name: st.metr === 'total' ? 'Masa salarial' : st.metr === 'med' ? 'Salario mediano' : 'Salario promedio', values: uk.map((k) => C.porUnidad[k][st.metr]), color: t.s[1] }], format: (v) => mill(v, st.metr === 'total' ? 0 : 1), height: Math.max(220, uk.length * 32 + 40) });
      const c4 = add('Dispersión salarial por unidad', 5);
      rangos(c4, { items: uk.map((k) => ({ label: corto(k), ...C.porUnidad[k] })) });
      // Evolución
      const ys = Object.keys(C.evolucion).sort();
      const c5 = add('Incremento salarial mediano por año', 7);
      columnas(c5, { labels: ys, series: [{ name: 'Incremento mediano', values: ys.map((y) => C.evolucion[y].incMed), color: t.s[3] }], format: (v) => fmtP(v, 1), height: 250 });
      c5._body.append(h('p', { class: 'pi-note' }, 'Aumento mediano de un año a otro entre las personas activas hoy que tenían salario en ambos años.'));
      const ik = Object.keys(C.incremento.rangos);
      const c6 = add(`¿Cuánto subió el salario en ${C.anio}?`, 5);
      barrasH(c6, C.incremento.rangos, { orden: ik, ceros: true, color: t.s[2] });
      if (C.cargos.length) {
        const c7 = add('Rango salarial de los cargos con más personas', 7);
        rangos(c7, { items: C.cargos.map((c) => ({ label: c.cargo, ...c })) });
      }
      const ak = ['Menos de 1 año', '1 a 3 años', '3 a 5 años', '5 a 10 años', '10 a 15 años', '15 a 20 años', 'Más de 20 años'].filter((k) => C.porAntig[k] && !C.porAntig[k].oculto);
      const c8 = add('Salario mediano según antigüedad', C.cargos.length ? 5 : 6);
      if (ak.length) columnas(c8, { labels: ak.map((k) => partir(k, 10)), series: [{ name: 'Salario mediano', values: ak.map((k) => C.porAntig[k].med), color: t.s[4] }], format: (v) => mill(v, 1), height: 250 });
      else vacio(c8);
      const tk = Object.keys(C.porTipo).filter((k) => !C.porTipo[k].oculto);
      const c9 = add('Tipo de salario', C.cargos.length ? 12 : 6);
      c9._body.append(listaEstados(tk.map((k) => ({ label: `${k}: ${fmtN(C.porTipo[k].n)} personas · mediana ${mill(C.porTipo[k].med, 2)}`, state: 'na' })).concat([
        { label: `Pasantes con apoyo de sostenimiento: ${fmtN(C.pasantes.n)} · ${mill(C.pasantes.total, 1)} al mes`, state: 'na' },
        { label: `Rodamiento: ${fmtN(C.rodamiento.n)} personas · ${mill(C.rodamiento.total, 1)} al mes`, state: 'na' },
      ])));
      nota('Fuente: reporte de salarios de activos de Kactus. Salario mensual del año en curso (básico o integral; sin pasantes). Para proteger la privacidad no se muestran salarios individuales, mínimos ni máximos, y los grupos de menos de 3 personas se ocultan.');
    }

    /* ----- Retiros ----- */
    if (st.tab === 'retiros') {
      if (!R) return vacio(add('Retiros', 12), 'Falta el reporte de retirados.');
      const anio = R.anio;
      const ta = R.tasa[anio] || {};
      kpis.append(
        kpiVivo({ icon: 'salida', color: 'rojo', value: ta.salidas, format: (v) => fmtN(v), label: `Salidas en ${anio}`, sub: 'Sin pasantes, aprendices ni cambios de contrato' }),
        kpiVivo({ icon: 'personas', color: 'oro', value: ta.voluntarias, format: (v) => fmtN(v), label: 'Renuncias voluntarias', sub: ta.salidas ? fmtP(ta.voluntarias / ta.salidas, 0) + ' de las salidas' : null }),
        kpiVivo({ icon: 'rotacion', color: 'azul', value: ta.tasa, format: (v) => fmtP(v, 1), label: 'Rotación anual aproximada', sub: 'Salidas del año ÷ personas activas hoy' }),
        kpiVivo({ icon: 'reloj', color: 'violeta', value: R.tempranas.de ? R.tempranas.n / R.tempranas.de : null, format: (v) => fmtP(v, 0), label: 'Se van antes del año', sub: 'Últimos 3 años' }));
      if (!st.formacion) st.formacion = 'no';
      const sel = botones([{ value: 'no', label: 'Sin pasantes ni aprendices' }, { value: 'si', label: 'Todos' }], st.formacion, (v) => { st.formacion = v; rerender(); }, 'Incluir formación');
      sel.classList.add('pi-seg--small');
      const ys = Object.keys(R.porAnio).sort();
      const grupos = R.grupos.filter((g) => g !== 'Cambio de contrato' && (st.formacion === 'si' || g !== 'Formación (pasantía/aprendizaje)'));
      const colG = { 'Renuncia voluntaria': t.s[5], 'Fin de contrato': t.s[1], Despido: t.s[4], 'Período de prueba': t.s[2], 'Formación (pasantía/aprendizaje)': t.s[3], Otros: t.other };
      const c1 = add(`Salidas por año y motivo (${R.desde}–${anio})`, 12, sel);
      columnas(c1, { labels: ys, series: grupos.map((g) => ({ name: g, values: ys.map((y) => R.porAnio[y][g]), color: colG[g] || t.other })), stacked: true, height: 300 });
      const c2 = add('Mapa de calor: salidas por mes', 7);
      calor(c2, R.calor);
      const c3 = add(`${anio} frente a ${anio - 1}`, 5);
      columnas(c3, { labels: MES, series: [{ name: String(anio), values: R.porMes[anio], color: t.s[5] }, { name: String(anio - 1), values: R.porMes[anio - 1], color: alpha(t.s[5], 0.35) }], height: 250 });
      const c4 = add(`Motivos de retiro en ${anio}`, 6);
      barrasH(c4, R.motivosAnio, { color: t.s[5], name: 'Salidas' });
      const c5 = add('¿Cuánto tiempo estuvieron antes de irse?', 6);
      barrasH(c5, R.estancia, { orden: Object.keys(R.estancia), ceros: true, color: t.s[4], name: 'Salidas' });
      c5._body.append(h('p', { class: 'pi-note' }, 'Salidas de los últimos 3 años, sin pasantes ni aprendices.'));
      const c6 = add(`Salidas por unidad en ${anio}`, 7);
      barrasH(c6, R.unidadAnio, { color: t.s[1], name: 'Salidas', label: corto });
      const tk = Object.keys(R.tasa).sort();
      const c7 = add('Rotación anual aproximada', 5);
      columnas(c7, { labels: tk, series: [{ name: 'Salidas', values: tk.map((y) => R.tasa[y].salidas), color: alpha(t.s[5], 0.8) }], linea: { name: 'Rotación', values: tk.map((y) => R.tasa[y].tasa), color: t.text }, formatLinea: (v) => fmtP(v, 0), height: 250 });
      nota(`Fuente: reporte de retirados de Kactus (${R.desde} a hoy). Los «cambios de contrato» (ingreso a planta, sustitución patronal, cesión) no se cuentan como salidas. La rotación es aproximada porque usa el número de personas activas hoy; la rotación oficial del indicador está en el Panel de Gestión Humana.`);
    }

    /* ----- Vacaciones y contratos ----- */
    if (st.tab === 'vacaciones') {
      kpis.append(
        kpiVivo({ icon: 'sombrilla', color: 'azul', value: V ? V.dias : null, format: (v) => fmtN(v), label: 'Días de vacaciones pendientes', sub: V ? `Promedio ${fmtN(V.promedio, 1)} días por persona` : null }),
        kpiVivo({ icon: 'alerta', color: 'rojo', value: V ? V.mas30 : null, format: (v) => fmtN(v), label: 'Con más de 30 días', sub: 'Más de dos períodos acumulados' }),
        kpiVivo({ icon: 'dinero', color: 'oro', value: V ? V.pasivo : null, format: (v) => mill(v, 0), label: 'Pasivo estimado', sub: 'Días pendientes × salario diario' }),
        kpiVivo({ icon: 'contrato', color: 'violeta', value: CT ? CT.proximos.length : null, format: (v) => fmtN(v), label: 'Contratos que vencen', sub: 'En los próximos 60 días' }));
      if (V) {
        const rk = Object.keys(V.rangos);
        const c1 = add('Días de vacaciones pendientes por persona', 5);
        barrasH(c1, V.rangos, { orden: rk, color: t.s[2], label: (k) => k });
        const uk = Object.keys(V.porUnidad).sort((a, b) => V.porUnidad[b].dias - V.porUnidad[a].dias);
        const c2 = add('Pasivo de vacaciones por unidad', 7);
        const maxD = Math.max(1, ...uk.map((k) => V.porUnidad[k].dias / V.porUnidad[k].n));
        tabla(c2, {
          headers: ['Unidad', 'Personas', 'Días', 'Más de 30', 'Pasivo'],
          rows: uk.map((k) => {
            const u = V.porUnidad[k];
            return [h('span', { class: 'tl-heatcell', style: `--k:${(u.dias / u.n / maxD).toFixed(2)}` }, corto(k)), fmtN(u.n), fmtN(u.dias), fmtN(u.mas30), mill(u.valor, 1)];
          }),
          total: ['Total', fmtN(V.n), fmtN(V.dias), fmtN(V.mas30), mill(V.pasivo, 1)],
          resaltar: 4,
          numeric: [1, 2, 3, 4],
        });
      }
      if (CT) {
        const mk = Object.keys(CT.porMes);
        const c3 = add('Vencimientos de contrato por mes', 6);
        columnas(c3, { labels: mk.map((k) => MES[+k.slice(5, 7) - 1] + ' ' + k.slice(2, 4)), series: [{ name: 'Contratos', values: mk.map((k) => CT.porMes[k]), color: t.s[4] }], highlight: 0, height: 240 });
        const c4 = add('Tipo de contrato', 6);
        tortaTop(c4, CT.tipos);
        const c5 = add(`Contratos que vencen en los próximos 60 días (${CT.proximos.length})`, 12);
        if (!CT.proximos.length) vacio(c5, 'Ningún contrato vence en los próximos 60 días.');
        else {
          const hoy = new Date(K.corte + 'T00:00:00Z');
          tabla(c5, {
            headers: ['Vence', 'Faltan', 'Nombre', 'Cargo', 'Unidad', 'Contrato'],
            rows: CT.proximos.map((c) => {
              const dias = Math.round((new Date(c.fecha + 'T00:00:00Z') - hoy) / 864e5);
              return [fechaLarga(c.fecha), h('span', { class: 'tl-chip tl-chip--' + (dias <= 15 ? 'no' : dias <= 30 ? 'warn' : 'ok') }, dias + ' días'), c.nombre, c.cargo, corto(c.unidad), c.tipo];
            }),
          });
        }
      }
      nota('Fuentes: reportes de vacaciones disponibles y de salarios de activos de Kactus. El pasivo es una estimación (días pendientes × salario mensual ÷ 30).');
    }

    /* ----- Familia y bienestar ----- */
    if (st.tab === 'familia') {
      kpis.append(
        kpiVivo({ icon: 'personas', color: 'verde', value: F ? F.conHijos : null, format: (v) => fmtN(v), label: 'Colaboradores con hijos', sub: F ? fmtP(F.colaboradores ? F.conHijos / F.colaboradores : null, 0) + ' del equipo' : null }),
        kpiVivo({ icon: 'bebe', color: 'oro', value: F ? F.hijos : null, format: (v) => fmtN(v), label: 'Hijos registrados', sub: F ? `${fmtN(F.menores18)} menores de edad` : null }),
        kpiVivo({ icon: 'estrella', color: 'azul', value: F ? F.menores12 : null, format: (v) => fmtN(v), label: 'Menores de 12 años', sub: 'Para actividades de fin de año' }),
        kpiVivo({ icon: 'personas', color: 'violeta', value: F ? F.conyuges : null, format: (v) => fmtN(v), label: 'Con cónyuge registrado' }));
      if (F) {
        const c1 = add('Edad de los hijos', 6);
        barrasH(c1, F.hijosPorRango, { orden: Object.keys(F.hijosPorRango), ceros: true, color: t.s[1], name: 'Hijos' });
        const c2 = add('Número de hijos por colaborador', 3);
        const hk = ['0', '1', '2', '3 o más'].filter((k) => F.hijosPorPersona[k]);
        torta(c2, { labels: hk.map((k) => (k === '0' ? 'Sin hijos' : k === '1' ? '1 hijo' : k + ' hijos')), values: hk.map((k) => F.hijosPorPersona[k]) });
        const c3 = add('Madres y padres', 3);
        pictograma(c3, { mujeres: F.conHijosGenero.Mujeres || 0, hombres: F.conHijosGenero.Hombres || 0, compact: true });
      }
      if (UB) {
        const sk = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];
        const tot = sumV(UB.sangre);
        if (tot) {
          const c4 = add('Grupo sanguíneo (para la brigada de emergencias)', 6);
          c4._body.append(h('div', { class: 'tl-blood' }, ...sk.map((k) => h('div', { class: 'tl-blood__item' + (k.endsWith('-') ? ' is-neg' : '') },
            icono('gota', 26), h('b', {}, k), h('span', {}, fmtN(UB.sangre[k] || 0)), h('small', {}, fmtP((UB.sangre[k] || 0) / tot, 0))))));
          c4._body.append(h('p', { class: 'pi-note' }, `Los grupos negativos (${fmtN(sk.filter((k) => k.endsWith('-')).reduce((a, k) => a + (UB.sangre[k] || 0), 0))} personas) son donantes escasos: conviene tenerlos identificados en la brigada.`));
        }
        const c5 = add('Departamento de residencia', 6);
        barrasH(c5, UB.departamentos, { color: t.s[2] });
        const c6 = add('Municipios de residencia', 6);
        barrasH(c6, UB.municipios, { color: t.s[0] });
      }
      if (P) {
        const c7 = add('Cumpleaños por mes', 6);
        const mesHoy = +K.corte.slice(5, 7) - 1;
        columnas(c7, { labels: MES, series: [{ name: 'Cumpleaños', values: P.cumpleanos, color: t.s[1] }], highlight: mesHoy, height: 230 });
      }
      nota('Fuentes: reportes de familiares, directorio y administración de Kactus. Solo cifras agregadas: no se publican nombres de familiares, direcciones, teléfonos ni cuentas bancarias.');
    }
  }

  global.Paneles.registrar('talento', { title: 'Panel de Talento y Compensación', render });
})(window);
