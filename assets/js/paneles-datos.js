/*
 * paneles-datos.js — Lee los archivos que alimentan los paneles interactivos.
 *
 *  - sst:        TH-ST-FO-082 tabla de indicadores de SST (una hoja por indicador,
 *                con tablas mensuales por año y su meta) + hoja OBJETIVOS.
 *  - bases:      Bases del tablero de Gestión Humana (BD HC, Retiros para Rotación,
 *                BD Cobertura ANS). Solo se calculan cifras agregadas.
 *  - induccion:  Base de inducción (cumplimiento por persona que ingresó).
 *  - desempeno:  Resultados de evaluación de desempeño del trimestre.
 *
 * No se conservan nombres, documentos ni correos: solo conteos y porcentajes.
 */
(function (global) {
  'use strict';

  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const enc = (r, c) => XLSX.utils.encode_cell({ r, c });
  const cellAt = (ws, r, c) => ws[enc(r, c)];
  const txt = (cl) => (cl && cl.v != null && cl.t !== 'e' ? String(cl.v).trim() : '');
  function num(cl) {
    if (!cl || cl.t === 'e' || cl.v == null) return null;
    if (typeof cl.v === 'number') return isFinite(cl.v) ? cl.v : null;
    if (typeof cl.v === 'string') {
      const s = cl.v.trim();
      if (!s) return null;
      const n = Number(s.replace('%', '').replace(',', '.'));
      if (isNaN(n)) return null;
      return s.includes('%') ? n / 100 : n;
    }
    return null;
  }
  function dateOf(cl) {
    if (!cl || cl.v == null) return null;
    if (cl.v instanceof Date) return cl.v;
    if (typeof cl.v === 'number' && cl.v > 20000 && cl.v < 80000) {
      const d = XLSX.SSF.parse_date_code(cl.v);
      return d ? new Date(d.y, d.m - 1, d.d) : null;
    }
    if (typeof cl.v === 'string') {
      const m = norm(cl.v).match(/^(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)[a-z]*[-/ ]?(\d{2,4})$/);
      if (m) {
        const y = +m[2] < 100 ? 2000 + +m[2] : +m[2];
        return new Date(y, ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'].indexOf(m[1]), 1);
      }
      const d = new Date(cl.v);
      return isNaN(d) ? null : d;
    }
    return null;
  }
  const monthKey = (d) => (d ? d.getFullYear() * 100 + d.getMonth() + 1 : null); // 202607

  // Rango real de la hoja (algunas declaran 1.048.576 filas)
  function realRange(ws) {
    let r2 = 0, c2 = 0;
    for (const k in ws) {
      if (k[0] === '!') continue;
      const a = XLSX.utils.decode_cell(k);
      if (a.r > r2) r2 = a.r;
      if (a.c > c2) c2 = a.c;
    }
    return { r2, c2 };
  }

  const visibleSheets = (wb) => wb.SheetNames.filter((n, i) => !(((wb.Workbook || {}).Sheets || [])[i] || {}).Hidden);
  const findSheet = (wb, re, opts = {}) => (opts.hidden ? wb.SheetNames : visibleSheets(wb)).find((n) => re.test(norm(n)));

  /* =======================================================================
     Detección del tipo de archivo (solo con los nombres de las hojas)
     ======================================================================= */
  function detect(sheetNames) {
    const names = sheetNames.map(norm);
    const has = (re) => names.some((n) => re.test(n));
    const kinds = [];
    const isMainDashboard = has(/^dashboard$/);
    if (has(/frecuencia\s*at/) && has(/severidad/)) kinds.push('sst');
    if (!isMainDashboard && has(/^bd hc$/) && (has(/retiros/) || has(/cobertura/))) kinds.push('bases');
    if (!isMainDashboard && has(/induccion/)) kinds.push('induccion');
    if (!isMainDashboard && has(/desempe/)) kinds.push('desempeno');
    return kinds;
  }

  /* =======================================================================
     SST — tablas mensuales por año
     ======================================================================= */
  function yearTables(ws) {
    const { r2, c2 } = realRange(ws);
    const tables = [];
    for (let r = 0; r <= Math.min(r2, 500); r++) {
      for (let c = 0; c <= Math.min(c2, 30); c++) {
        const t = norm(txt(cellAt(ws, r, c)));
        if (t !== 'periodo' && !t.startsWith('criterios verificacion') && t !== 'estandar') continue;
        const headers = [];
        for (let cc = c + 1; cc <= c + 16; cc++) {
          const h = norm(txt(cellAt(ws, r, cc)));
          if (h) headers.push({ c: cc, h });
        }
        let year = null;
        for (let rr = r - 1; rr >= r - 3 && !year; rr--)
          for (let cc = c; cc >= Math.max(0, c - 3) && !year; cc--) {
            const v = num(cellAt(ws, rr, cc));
            if (v && v > 2000 && v < 2100) year = v;
          }
        for (let rr = r - 1; rr >= Math.max(0, r - 8) && !year; rr--) {
          const v = num(cellAt(ws, rr, 0));
          if (v && v > 2000 && v < 2100) year = v;
        }
        let meta = null;
        for (let rr = r - 3; rr < r && meta == null; rr++)
          for (let cc = 0; cc <= c + 16 && meta == null; cc++)
            if (norm(txt(cellAt(ws, rr, cc))) === 'meta') meta = num(cellAt(ws, rr, cc + 1));
        const rows = [];
        let total = null;
        for (let rr = r + 1; rr <= r + 22; rr++) {
          const label = txt(cellAt(ws, rr, c));
          if (!label) {
            if (rows.length) break;
            continue;
          }
          const values = {};
          headers.forEach((h) => (values[h.c] = num(cellAt(ws, rr, h.c))));
          const n = norm(label);
          if (n.startsWith('total')) {
            total = values;
            break;
          }
          rows.push({ label, month: MESES.indexOf(n), values });
        }
        tables.push({ year, headers, rows, total, meta });
      }
    }
    return tables;
  }

  const col = (table, re) => (table.headers.find((h) => re.test(h.h)) || {}).c;

  const SST_SPECS = {
    frecuencia: { sheet: /^frecuencia\s*at/, cols: { atMes: /no at en el mes/, atAcum: /at acumulad/, trab: /trabajadores promedio en el mes/, indMes: /frecuencia.*por mes/, indAcum: /frecuencia.*acumulad/, meta: /^meta$/ } },
    severidad: { sheet: /^severidad\s*at/, cols: { dias: /dias de trabajo perdidos/, diasAcum: /ausentismo acumulad/, indMes: /severidad.*por mes/, indAcum: /severidad.*acumulad/, meta: /^meta$/ } },
    mortalidad: { sheet: /mort/, cols: { mortMes: /mortales que se presentaron/, mortAcum: /mortales acumulad/, ind: /^mortalidad/, meta: /^meta$/ } },
    ausEG: { sheet: /^ausentismo\s*eg/, cols: { dias: /dias de ausencia/, ind: /^ausentismo/, meta: /^meta$/ } },
    ausEL: { sheet: /^ausentismo\s*el/, cols: { dias: /dias de ausencia/, ind: /^ausentismo/, meta: /^meta$/ } },
    plan: { sheet: /^plan de trabajo$/, cols: { prog: /programadas/, ejec: /ejecutadas/, ind: /% cumplimiento/, meta: /^meta$/ } },
    legales: { sheet: /^requisitos legales/, cols: { prog: /suscritos/, ejec: /cumplidos/, ind: /% cumplimiento/, meta: /^meta$/ } },
    emergencias: { sheet: /^plan de emergencias/, cols: { prog: /programadas/, ejec: /ejecutadas/, ind: /% cumplimiento/, meta: /^meta$/ }, items: true },
  };

  function parseSST(wb) {
    const ind = {};
    const years = new Set();
    for (const [key, spec] of Object.entries(SST_SPECS)) {
      const name = findSheet(wb, spec.sheet);
      if (!name) continue;
      const byYear = {};
      for (const t of yearTables(wb.Sheets[name])) {
        if (!t.year || byYear[t.year]) continue;
        const cols = Object.fromEntries(Object.entries(spec.cols).map(([k, re]) => [k, col(t, re)]));
        const pick = (values) => Object.fromEntries(Object.entries(cols).map(([k, c]) => [k, c != null ? values[c] : null]));
        const entry = { meta: t.meta, total: t.total ? pick(t.total) : null };
        if (spec.items) entry.items = t.rows.map((r) => ({ label: r.label, ...pick(r.values) }));
        else {
          entry.months = new Array(12).fill(null);
          t.rows.forEach((r) => r.month >= 0 && (entry.months[r.month] = pick(r.values)));
        }
        byYear[t.year] = entry;
        years.add(t.year);
      }
      ind[key] = { sheet: name, byYear };
    }
    return { kind: 'sst', years: Array.from(years).sort((a, b) => b - a), ind, objetivos: parseObjetivos(wb) };
  }

  // Hoja OBJETIVOS: indicador, meta y resultado del año
  function parseObjetivos(wb) {
    const name = findSheet(wb, /^objetivos$/);
    if (!name) return [];
    const ws = wb.Sheets[name];
    const { r2, c2 } = realRange(ws);
    let hr = -1, cInd = -1, cMeta = -1, cRes = -1, cProc = -1;
    for (let r = 0; r <= Math.min(r2, 20) && hr < 0; r++)
      for (let c = 0; c <= c2; c++)
        if (norm(txt(cellAt(ws, r, c))).startsWith('indicador de gestion')) {
          hr = r;
          cInd = c;
        }
    if (hr < 0) return [];
    for (let c = 0; c <= c2; c++) {
      const h = norm(txt(cellAt(ws, hr, c)));
      if (h === 'meta') cMeta = c;
      if (h.startsWith('resultado')) cRes = c;
      if (h === 'proceso') cProc = c;
    }
    const out = [];
    for (let r = hr + 1; r <= r2; r++) {
      const label = txt(cellAt(ws, r, cInd));
      if (!label || norm(txt(cellAt(ws, r, cMeta))) === 'valor') continue;
      const lower = /frecuencia|severidad|mortalidad|incidencia|prevalencia|ausentismo/.test(norm(label));
      const resCell = cellAt(ws, r, cRes);
      out.push({
        label: label.replace(/\s+/g, ' '),
        proceso: cProc >= 0 ? txt(cellAt(ws, r, cProc)) : '',
        meta: num(cellAt(ws, r, cMeta)),
        result: num(resCell),
        error: !!(resCell && resCell.t === 'e'),
        better: lower ? 'lower' : 'higher',
      });
    }
    return out;
  }

  /* =======================================================================
     Bases de Gestión Humana
     ======================================================================= */
  function headerRow(ws, required) {
    const { r2, c2 } = realRange(ws);
    for (let r = 0; r <= Math.min(r2, 8); r++) {
      const map = {};
      for (let c = 0; c <= c2; c++) {
        const h = norm(txt(cellAt(ws, r, c)));
        if (h && !(h in map)) map[h] = c;
      }
      if (required.every((re) => Object.keys(map).some((k) => re.test(k)))) return { r, map, r2 };
    }
    return null;
  }
  const colOf = (hr, re) => {
    const k = Object.keys(hr.map).find((x) => re.test(x));
    return k == null ? -1 : hr.map[k];
  };
  function empresaKey(s) {
    const n = norm(s).replace(/\s/g, '');
    if (!n) return 'SIN EMPRESA';
    if (n.includes('fedepalma')) return 'FEDEPALMA';
    if (n.startsWith('aps')) return 'APSCOLOMBIA';
    if (n.includes('fondo')) return 'FONDODEEMPLEADOS';
    if (n.includes('cenipalma')) return 'CENIPALMA';
    if (n.includes('temporal')) return 'TEMPORAL';
    return String(s).trim().toUpperCase();
  }
  const titleCase = (s) => norm(s).replace(/\b\p{L}/gu, (m) => m.toUpperCase());

  function parseBases(wb) {
    const out = { kind: 'bases', months: [], empresas: [], hc: [], retiros: [], ans: [] };
    // Planta (BD HC): una fila por cargo y mes
    const hcName = findSheet(wb, /^bd hc$/, { hidden: true });
    if (hcName) {
      const ws = wb.Sheets[hcName];
      const hr = headerRow(ws, [/^mes$/, /^estado$/]);
      if (hr) {
        const cMes = colOf(hr, /^mes$/), cEst = colOf(hr, /^estado$/), cEmp = colOf(hr, /^estructura empresa/), cSede = colOf(hr, /^sede/);
        for (let r = hr.r + 1; r <= hr.r2; r++) {
          const m = monthKey(dateOf(cellAt(ws, r, cMes)));
          if (!m) continue;
          out.hc.push({
            m,
            empresa: empresaKey(txt(cellAt(ws, r, cEmp))),
            estado: norm(txt(cellAt(ws, r, cEst))),
            sede: cSede >= 0 ? titleCase(txt(cellAt(ws, r, cSede))) : '',
          });
        }
      }
    }
    // Retiros (preferir la base de rotación; si no, retiros generales)
    const retName = findSheet(wb, /retiros para rotacion/, { hidden: true }) || findSheet(wb, /retiros generales/, { hidden: true });
    if (retName) {
      const ws = wb.Sheets[retName];
      const hr = headerRow(ws, [/^mes$/]);
      if (hr) {
        const cMes = colOf(hr, /^mes$/), cEmp = colOf(hr, /^empresa$/), cTip = colOf(hr, /^tipologia$/), cMot = colOf(hr, /^nom_mdej$/);
        for (let r = hr.r + 1; r <= hr.r2; r++) {
          const m = monthKey(dateOf(cellAt(ws, r, cMes)));
          if (!m) continue;
          const tipo = txt(cellAt(ws, r, cTip >= 0 ? cTip : cMot));
          out.retiros.push({ m, empresa: empresaKey(txt(cellAt(ws, r, cEmp))), voluntario: /renuncia voluntaria/.test(norm(tipo)), tipo: titleCase(tipo) });
        }
      }
    }
    // Cobertura de vacantes (ANS)
    const ansName = findSheet(wb, /cobertura ans/, { hidden: true });
    if (ansName) {
      const ws = wb.Sheets[ansName];
      const hr = headerRow(ws, [/^mes corte$/, /^estatus$/]);
      if (hr) {
        const c = (re) => colOf(hr, re);
        const cCorte = c(/^mes corte$/), cEst = c(/^estatus$/), cInd = c(/^indicador tiempo$/), cReq = c(/^requerimiento/), cHc = c(/^id hc$/), cEmp = c(/^empresa$/);
        for (let r = hr.r + 1; r <= hr.r2; r++) {
          const m = monthKey(dateOf(cellAt(ws, r, cCorte)));
          if (!m) continue;
          out.ans.push({
            m,
            key: txt(cellAt(ws, r, cReq)) + '|' + txt(cellAt(ws, r, cHc)),
            empresa: empresaKey(txt(cellAt(ws, r, cEmp))),
            estatus: norm(txt(cellAt(ws, r, cEst))),
            ans: norm(txt(cellAt(ws, r, cInd))),
          });
        }
      }
    }
    out.months = Array.from(new Set(out.hc.map((x) => x.m))).sort();
    const counts = {};
    out.hc.forEach((x) => (counts[x.empresa] = (counts[x.empresa] || 0) + 1));
    out.empresas = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
    return out;
  }

  /* =======================================================================
     Desarrollo: inducción y desempeño
     ======================================================================= */
  function parseInduccion(wb) {
    for (const name of visibleSheets(wb)) {
      const ws = wb.Sheets[name];
      const hr = headerRow(ws, [/cumplimiento de induccion/]);
      if (!hr) continue;
      const cOk = colOf(hr, /cumplimiento de induccion/), cIng = colOf(hr, /fecha de ingreso/), cUni = colOf(hr, /^unidad$/), cEmp = colOf(hr, /^empresa/);
      const rows = [];
      for (let r = hr.r + 1; r <= hr.r2; r++) {
        const unidad = txt(cellAt(ws, r, cUni)), ok = norm(txt(cellAt(ws, r, cOk)));
        const ingreso = dateOf(cellAt(ws, r, cIng));
        if (!unidad && !ok && !ingreso) continue;
        rows.push({ m: monthKey(ingreso), unidad: direccionKey(unidad), empresa: empresaKey(txt(cellAt(ws, r, cEmp))), ok: /^(ok|si|cumple|realizad|complet)/.test(ok) });
      }
      return { kind: 'induccion', rows };
    }
    return { kind: 'induccion', rows: [] };
  }

  // Las direcciones vienen escritas de varias formas: se agrupan por palabras clave
  function direccionKey(s) {
    const n = norm(s);
    if (!n || n === 'na' || n === 'n/a') return 'Sin dirección';
    if (/presidencia/.test(n)) return 'Presidencia';
    if (/servicios c/.test(n)) return 'Dirección de Servicios Corporativos';
    if (/palmicultor|nucleos/.test(n)) return 'Dirección de Palmicultores y Gestión de Núcleos';
    if (/gestion de fondos|conocimiento/.test(n)) return 'Dirección de Gestión de Fondos y Conocimiento';
    if (/sostenibilidad|mercados/.test(n)) return 'Dirección de Sostenibilidad y Acceso a Mercados';
    return titleCase(s);
  }

  const NIVELES = [
    ['Extraordinario', /extraordinari/],
    ['Superior', /^superior/],
    ['Cumple parcialmente avanzado', /parcialmente avanzado/],
    ['Cumple parcialmente', /parcialmente/],
    ['No cumple', /^no cumple/],
    ['Cumple', /^cumple$/],
  ];

  function parseDesempeno(wb) {
    const name = findSheet(wb, /desempe/) || visibleSheets(wb)[0];
    const ws = wb.Sheets[name];
    const hr = headerRow(ws, [/nivel de cumplimiento/]);
    const out = { kind: 'desempeno', periodo: titleCase(name.replace(/desempe[nñ]o\s*-?\s*/i, '')) || name, rows: [] };
    if (!hr) return out;
    const cNiv = colOf(hr, /nivel de cumplimiento/), cRes = colOf(hr, /^resultado/), cUni = colOf(hr, /^unidad$/), cInf = colOf(hr, /^informe$/);
    for (let r = hr.r + 1; r <= hr.r2; r++) {
      const unidad = txt(cellAt(ws, r, cUni));
      const nivelRaw = txt(cellAt(ws, r, cNiv));
      const informe = norm(txt(cellAt(ws, r, cInf)));
      if (!unidad && !nivelRaw && !informe) continue;
      const nn = norm(nivelRaw);
      const nivel = (NIVELES.find(([, re]) => re.test(nn)) || [null])[0];
      let resultado = num(cellAt(ws, r, cRes));
      if (resultado != null && resultado > 10) resultado = resultado / 100; // 111,11 escrito como porcentaje
      // Sin calificación: "No entregada" si no entregó el informe; si no, "Pendiente"
      const estado = nivel ? 'Calificada' : /no entrego/.test(informe) ? 'No entregada' : 'Pendiente';
      let motivo = null;
      if (!nivel) motivo = !nn || nn === 'p' ? (estado === 'No entregada' ? 'No entregó la evaluación' : 'Pendiente de calificación') : nivelRaw.length > 70 ? 'Objetivos o ponderación por ajustar' : nivelRaw;
      out.rows.push({ unidad: direccionKey(unidad), nivel, resultado: nivel ? resultado : null, estado, motivo });
    }
    return out;
  }

  function parse(kind, wb) {
    if (kind === 'sst') return parseSST(wb);
    if (kind === 'bases') return parseBases(wb);
    if (kind === 'induccion') return parseInduccion(wb);
    if (kind === 'desempeno') return parseDesempeno(wb);
    return null;
  }

  global.PanelesDatos = { detect, parse, norm, MESES };
})(window);
