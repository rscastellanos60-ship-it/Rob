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
  // Mayúscula inicial conservando tildes; conectores en minúscula ("Dirección de Servicios")
  const MENORES = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e', 'o', 'en', 'a', 'al', 'por', 'para', 'con']);
  const titleCase = (s) =>
    String(s ?? '').trim().replace(/\s+/g, ' ').toLowerCase()
      .split(' ')
      .map((w, i) => (i > 0 && MENORES.has(w) ? w : w.replace(/^(\p{L})/u, (m) => m.toUpperCase())))
      .join(' ');

  // Normalizadores de categorías escritas de varias formas
  const canon = {
    nivelAcad(s) {
      const n = norm(s);
      if (!n) return 'Sin datos';
      if (/doctor/.test(n)) return 'Doctorado';
      if (/magist|maestr/.test(n)) return 'Maestría';
      if (/especiali/.test(n)) return 'Especialización';
      if (/profesional/.test(n)) return 'Profesional';
      if (/tecnolog/.test(n)) return 'Tecnólogo';
      if (/tecnic/.test(n)) return 'Técnico';
      if (/bachiller/.test(n)) return 'Bachiller';
      return titleCase(s);
    },
    salario(s) {
      const n = norm(s);
      if (/integral/.test(n)) return 'Salario integral';
      if (/basico/.test(n)) return 'Salario básico';
      if (/pasant|apoyo/.test(n)) return 'Apoyo de pasantía';
      return n ? titleCase(s) : 'Sin datos';
    },
    genero(s) {
      const n = norm(s);
      if (n === 'f' || n.startsWith('fem') || n.startsWith('muj')) return 'Femenino';
      if (n === 'm' || n.startsWith('masc') || n.startsWith('hom')) return 'Masculino';
      return 'Sin datos';
    },
    generacion(s) {
      const n = norm(String(s).replace(/\u00a0/g, ' '));
      if (/millen/.test(n)) return 'Millennials';
      if (/generacion x/.test(n)) return 'Generación X';
      if (/generacion z/.test(n)) return 'Generación Z';
      if (/baby/.test(n)) return 'Baby boomers';
      if (/alfa/.test(n)) return 'Generación Alfa';
      return n ? titleCase(s) : 'Sin datos';
    },
    equidad(s) {
      const n = norm(s);
      if (/gerencial/.test(n)) return 'Gerencial';
      if (/directiv/.test(n)) return 'Directivo';
      if (/profesional/.test(n)) return 'Profesional';
      if (/asistencial/.test(n)) return 'Asistencial';
      if (/estudiante/.test(n)) return 'Estudiante';
      return 'Sin clasificar';
    },
    contrato(s) {
      const n = norm(s);
      if (/obra/.test(n)) return 'Obra o labor';
      if (/indefinido/.test(n)) return 'Indefinido';
      if (/fijo/.test(n)) return 'Término fijo';
      if (/aprendiz/.test(n)) return 'Aprendizaje';
      if (/pasant|estudiante/.test(n)) return 'Pasantía';
      if (/temporal/.test(n)) return 'Temporal';
      if (/vacante/.test(n)) return 'Vacante';
      return n ? titleCase(s) : 'Sin datos';
    },
  };

  function parseBases(wb) {
    const out = { kind: 'bases', months: [], empresas: [], areas: [], hc: [], retiros: [], ans: [], personas: [] };
    // Planta (BD HC): una fila por cargo y mes
    const hcName = findSheet(wb, /^bd hc$/, { hidden: true });
    if (hcName) {
      const ws = wb.Sheets[hcName];
      const hr = headerRow(ws, [/^mes$/, /^estado$/]);
      if (hr) {
        const c = (re) => colOf(hr, re);
        const cMes = c(/^mes$/), cEst = c(/^estado$/), cEmp = c(/^estructura empresa/), cSede = c(/^sede/), cDir = c(/^direccion$/), cArea = c(/^area$/);
        const cCargo = c(/^cargo$/), cNom = c(/^nombre$/), cCon = c(/^tipo de contrato$/), cRec = c(/^tipo de recurso$/), cNiv = c(/^nivel$/);
        const v = (r, col) => (col >= 0 ? txt(cellAt(ws, r, col)) : '');
        for (let r = hr.r + 1; r <= hr.r2; r++) {
          const m = monthKey(dateOf(cellAt(ws, r, cMes)));
          if (!m) continue;
          const nombre = v(r, cNom);
          out.hc.push({
            m,
            empresa: empresaKey(v(r, cEmp)),
            estado: norm(v(r, cEst)),
            sede: titleCase(v(r, cSede)),
            area: direccionKey(v(r, cDir)),
            seccion: titleCase(v(r, cArea)),
            cargo: titleCase(v(r, cCargo)),
            nombre: nombre && !/vacante/i.test(nombre) ? titleCase(nombre) : '',
            contrato: canon.contrato(v(r, cCon)),
            recurso: v(r, cRec) ? v(r, cRec).replace(/\s+/g, ' ') : '',
            nivel: titleCase(v(r, cNiv)),
          });
        }
      }
    }
    // Listado de personal (base "de Omar"): una fila por persona y mes
    const lpName = findSheet(wb, /^listado de personal/, { hidden: true });
    if (lpName) {
      const ws = wb.Sheets[lpName];
      const hr = headerRow(ws, [/^codigo$/, /^genero$/]);
      if (hr) {
        const c = (re) => colOf(hr, re);
        const cMes = c(/^codigo$/), cNom = c(/^apellidos y nombres$/), cCargo = c(/^cargo$/), cUni = c(/^unidad$/), cSede = c(/^sede$/);
        const cAcad = c(/^nivel academico$/), cSal = c(/^tipo de salario$/), cEdad = c(/^edad$/), cGen = c(/^genero$/), cGener = c(/^generacion$/);
        const cAnt = c(/^rango de antiguedad$/), cReg = c(/^regimen pensional$/), cPre = c(/^prepensionados$/), cEq = c(/^equidad$/), cTel = c(/^teletrabajo$/);
        const v = (r, col) => (col >= 0 ? txt(cellAt(ws, r, col)) : '');
        for (let r = hr.r + 1; r <= hr.r2; r++) {
          const m = monthKey(dateOf(cellAt(ws, r, cMes)));
          if (!m) continue; // filas "Inicial" y vacías
          out.personas.push({
            m,
            nombre: titleCase(v(r, cNom)),
            cargo: titleCase(v(r, cCargo)),
            area: direccionKey(v(r, cUni)),
            sede: titleCase(v(r, cSede)),
            acad: canon.nivelAcad(v(r, cAcad)),
            salario: canon.salario(v(r, cSal)),
            edad: num(cellAt(ws, r, cEdad)),
            genero: canon.genero(v(r, cGen)),
            generacion: canon.generacion(v(r, cGener)),
            antiguedad: v(r, cAnt) || 'Sin datos',
            regimen: v(r, cReg) || 'Sin datos',
            prepensionado: /prepension/.test(norm(v(r, cPre))),
            equidad: canon.equidad(v(r, cEq)),
            teletrabajo: v(r, cTel) || 'Sin datos',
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
        const c = (re) => colOf(hr, re);
        const cMes = c(/^mes$/), cEmp = c(/^empresa$/), cTip = c(/^tipologia$/), cMot = c(/^nom_mdej$/), cRot = c(/^rotacion$/), cUni = c(/^unidad$/);
        for (let r = hr.r + 1; r <= hr.r2; r++) {
          const m = monthKey(dateOf(cellAt(ws, r, cMes)));
          if (!m) continue;
          const tipo = txt(cellAt(ws, r, cTip >= 0 ? cTip : cMot));
          const rot = cRot >= 0 ? num(cellAt(ws, r, cRot)) : 1;
          out.retiros.push({
            m,
            empresa: empresaKey(txt(cellAt(ws, r, cEmp))),
            area: cUni >= 0 ? direccionKey(txt(cellAt(ws, r, cUni))) : 'Sin dirección',
            voluntario: /renuncia voluntaria/.test(norm(tipo)),
            rotacion: rot == null ? true : rot >= 1, // 1 = cuenta para la rotación (hoja Parámetros)
            tipo: titleCase(tipo).replace(/\s*\/\/\s*/g, ' / '),
          });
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
        const cFase = c(/^fase del proceso$/), cGest = c(/^gestionado$/), cDir = c(/^direccion$/), cCargo = c(/^cargo$/), cDias = c(/^tiempo dias$/), cBase = c(/^ans base$/);
        for (let r = hr.r + 1; r <= hr.r2; r++) {
          const m = monthKey(dateOf(cellAt(ws, r, cCorte)));
          if (!m) continue;
          out.ans.push({
            m,
            key: txt(cellAt(ws, r, cReq)) + '|' + txt(cellAt(ws, r, cHc)),
            empresa: empresaKey(txt(cellAt(ws, r, cEmp))),
            area: cDir >= 0 ? direccionKey(txt(cellAt(ws, r, cDir))) : 'Sin dirección',
            cargo: cCargo >= 0 ? titleCase(txt(cellAt(ws, r, cCargo))) : '',
            estatus: norm(txt(cellAt(ws, r, cEst))),
            ans: norm(txt(cellAt(ws, r, cInd))),
            fase: cFase >= 0 ? txt(cellAt(ws, r, cFase)) || 'Sin fase' : 'Sin fase',
            gestionado: cGest >= 0 ? titleCase(txt(cellAt(ws, r, cGest))) || 'Sin asignar' : 'Sin asignar',
            dias: cDias >= 0 ? num(cellAt(ws, r, cDias)) : null,
            ansBase: cBase >= 0 ? num(cellAt(ws, r, cBase)) : null,
          });
        }
      }
    }
    // APS Colombia no hace parte del tablero de Gestión Humana
    const esAps = (x) => x.empresa === 'APSCOLOMBIA' || x.area === 'APS Colombia';
    for (const k of ['hc', 'retiros', 'ans', 'personas']) out[k] = out[k].filter((x) => !esAps(x));
    out.months = Array.from(new Set(out.hc.map((x) => x.m).concat(out.personas.map((x) => x.m)))).sort();
    const counts = {};
    out.hc.forEach((x) => (counts[x.empresa] = (counts[x.empresa] || 0) + 1));
    out.empresas = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
    const ac = {};
    out.hc.forEach((x) => (ac[x.area] = (ac[x.area] || 0) + 1));
    out.personas.forEach((x) => (ac[x.area] = (ac[x.area] || 0) + 1));
    // Presidencia primero y Procesos de Apoyo Transversal segundo; luego por tamaño
    const PRIMERO = ['Presidencia', 'Procesos de Apoyo Transversal'];
    const rank = (a) => (PRIMERO.includes(a) ? PRIMERO.indexOf(a) : 99);
    out.areas = Object.keys(ac).filter((a) => a !== 'Sin dirección').sort((a, b) => rank(a) - rank(b) || ac[b] - ac[a]);
    return out;
  }

  /* =======================================================================
     Excel principal: vacaciones, ausentismo, encuesta de retiro y clima
     ======================================================================= */
  function parseMain(wb) {
    const out = { kind: 'main', vacaciones: [], ausentismo: [], encuesta: [], engagement: null, dsc: null, prepensionados: [] };
    try {
      out.dsc = parseRotacionDSC(wb);
    } catch (e) {
      out.dsc = null;
    }
    // Prepensionados con nombre por mes (BD Maestra), para el Dashboard
    const mae = findSheet(wb, /^bd maestra$/, { hidden: true });
    if (mae) {
      const ws = wb.Sheets[mae];
      const hr = headerRow(ws, [/^codigo$/, /^prepensionados$/, /^apellidos y nombres$/]);
      if (hr) {
        const cMes = colOf(hr, /^codigo$/), cPre = colOf(hr, /^prepensionados$/), cNom = colOf(hr, /^apellidos y nombres$/), cUni = colOf(hr, /^unidad$/), cEdad = colOf(hr, /^edad$/), cReg = colOf(hr, /^regimen pensional$/), cEmp = colOf(hr, /^empresa$/);
        for (let r = hr.r + 1; r <= hr.r2; r++) {
          if (!/^prepensionad/.test(norm(txt(cellAt(ws, r, cPre))))) continue;
          if (cEmp >= 0 && empresaKey(txt(cellAt(ws, r, cEmp))) === 'APSCOLOMBIA') continue;
          const m = monthKey(dateOf(cellAt(ws, r, cMes)));
          if (!m) continue;
          out.prepensionados.push({ m, nombre: titleCase(txt(cellAt(ws, r, cNom))), edad: cEdad >= 0 ? num(cellAt(ws, r, cEdad)) : null, regimen: cReg >= 0 ? titleCase(txt(cellAt(ws, r, cReg))) : '', area: cUni >= 0 ? direccionKey(txt(cellAt(ws, r, cUni))) : '' });
        }
      }
    }
    const vac = findSheet(wb, /^bd vacaciones$/, { hidden: true });
    if (vac) {
      const ws = wb.Sheets[vac];
      const hr = headerRow(ws, [/^mes$/, /^acumulado dias$/]);
      if (hr) {
        const cMes = colOf(hr, /^mes$/), cDias = colOf(hr, /^acumulado dias$/), cCla = colOf(hr, /^clasificacion$/), cNom = colOf(hr, /^nombres$/), cApe = colOf(hr, /^apellidos$/);
        for (let r = hr.r + 1; r <= hr.r2; r++) {
          const m = monthKey(dateOf(cellAt(ws, r, cMes)));
          if (!m) continue;
          out.vacaciones.push({ m, dias: num(cellAt(ws, r, cDias)) || 0, clasif: (txt(cellAt(ws, r, cCla)) || 'Sin datos').replace('perído', 'período'), nombre: titleCase(`${txt(cellAt(ws, r, cApe))} ${txt(cellAt(ws, r, cNom))}`) });
        }
      }
    }
    const aus = findSheet(wb, /^bd ausentismo$/, { hidden: true });
    if (aus) {
      const ws = wb.Sheets[aus];
      const hr = headerRow(ws, [/^mes$/, /^total horas$/]);
      if (hr) {
        const cMes = colOf(hr, /^mes$/), cH = colOf(hr, /^total horas$/), cD = colOf(hr, /^dias reales$/), cMot = colOf(hr, /^descripcion de motivo$/);
        for (let r = hr.r + 1; r <= hr.r2; r++) {
          const m = monthKey(dateOf(cellAt(ws, r, cMes)));
          if (!m) continue;
          out.ausentismo.push({ m, horas: num(cellAt(ws, r, cH)) || 0, dias: num(cellAt(ws, r, cD)) || 0, motivo: titleCase(txt(cellAt(ws, r, cMot)) || 'Sin motivo') });
        }
      }
    }
    const enc = findSheet(wb, /encuesta r voluntaria|encuesta de retiro/, { hidden: true });
    if (enc) {
      const ws = wb.Sheets[enc];
      const hr = headerRow(ws, [/motivo entrevista/]);
      if (hr) {
        const cEnc = colOf(hr, /razon principal/), cReal = colOf(hr, /motivo de retiro real/), cEnt = colOf(hr, /motivo entrevista/);
        for (let r = hr.r + 1; r <= hr.r2; r++) {
          const e = txt(cellAt(ws, r, cEnc)), re = txt(cellAt(ws, r, cReal)), en = txt(cellAt(ws, r, cEnt));
          if (!e && !re && !en) continue;
          out.encuesta.push({ encuesta: re || e, entrevista: en });
        }
      }
    }
    // Clima: eNPS, engagement y agotamiento por dirección y año
    const eng = findSheet(wb, /^engagement$/, { hidden: true });
    if (eng) {
      const ws = wb.Sheets[eng];
      const { r2, c2 } = realRange(ws);
      let r0 = -1;
      for (let r = 0; r <= Math.min(r2, 6) && r0 < 0; r++)
        for (let c = 0; c <= c2; c++) if (/enps/.test(norm(txt(cellAt(ws, r, c))))) r0 = r;
      if (r0 >= 0) {
        const cols = [];
        let grupo = '';
        for (let c = 1; c <= c2; c++) {
          const g = txt(cellAt(ws, r0, c));
          if (g) grupo = g;
          const y = num(cellAt(ws, r0 + 1, c));
          if (grupo && y) cols.push({ c, grupo: /enps/i.test(grupo) ? 'eNPS' : /engagement/i.test(grupo) ? 'Engagement' : /agotamiento/i.test(grupo) ? 'Agotamiento' : grupo, year: y });
        }
        const rows = [];
        for (let r = r0 + 2; r <= r2; r++) {
          const name = txt(cellAt(ws, r, 0));
          if (!name) continue;
          rows.push({ area: /^fedepalma$/i.test(name) ? 'Fedepalma' : direccionKey(name), values: Object.fromEntries(cols.map((k) => [`${k.grupo}|${k.year}`, num(cellAt(ws, r, k.c))])) });
        }
        out.engagement = { years: Array.from(new Set(cols.map((k) => k.year))).sort(), grupos: Array.from(new Set(cols.map((k) => k.grupo))), rows };
      }
    }
    return out;
  }

  // Rotación de la Dirección de Servicios Corporativos (hoja Indicadores): retiros y personal por mes
  function parseRotacionDSC(wb) {
    const name = findSheet(wb, /^indicadores$/, { hidden: true });
    if (!name) return null;
    const ws = wb.Sheets[name];
    const { r2, c2 } = realRange(ws);
    let r0 = -1, c0 = -1;
    for (let r = 0; r <= r2 && r0 < 0; r++)
      for (let c = 0; c <= c2; c++) if (/^rotacion direccion de servicios corporativos/.test(norm(txt(cellAt(ws, r, c))))) {
        r0 = r;
        c0 = c;
        break;
      }
    if (r0 < 0) return null;
    const hr = r0 + 1;
    const colH = (re) => {
      for (let c = c0; c <= Math.min(c2, c0 + 10); c++) if (re.test(norm(txt(cellAt(ws, hr, c))))) return c;
      return -1;
    };
    const cRet = colH(/retiros/), cProm = colH(/promedio/), cInd = colH(/^indice/), cMeta = colH(/^meta/);
    const meses = [];
    let anio = null, metaAnual = null, indiceAnual = null;
    for (let r = hr + 1; r <= Math.min(r2, hr + 30); r++) {
      const cl = cellAt(ws, r, c0);
      if (!cl || cl.v == null) continue;
      if (typeof cl.v === 'number' && cl.v > 1900 && cl.v < 2200) {
        anio = cl.v;
        metaAnual = num(cellAt(ws, r, cMeta));
        indiceAnual = num(cellAt(ws, r, cInd));
        break;
      }
      if (/trimestre/.test(norm(txt(cl)))) continue;
      const d = dateOf(cl);
      if (!d) continue;
      meses.push({ m: monthKey(d), retiros: num(cellAt(ws, r, cRet)), promedio: num(cellAt(ws, r, cProm)), indice: num(cellAt(ws, r, cInd)), meta: num(cellAt(ws, r, cMeta)) });
    }
    if (!meses.length) return null;
    anio = anio || Math.floor(meses[0].m / 100);
    // índice por trimestre: retiros del trimestre / personal promedio del trimestre
    const trimestres = [0, 1, 2, 3].map((q) => {
      const ms = meses.filter((x) => Math.floor(((x.m % 100) - 1) / 3) === q && x.retiros != null && x.promedio);
      if (!ms.length) return { q: q + 1, indice: null, retiros: null, meses: 0 };
      const ret = ms.reduce((a, x) => a + x.retiros, 0), prom = ms.reduce((a, x) => a + x.promedio, 0) / ms.length;
      return { q: q + 1, indice: prom ? ret / prom : null, retiros: ret, meses: ms.length };
    });
    return { anio, meses, trimestres, metaAnual, indiceAnual };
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
    if (/apoyo transversal/.test(n)) return 'Procesos de Apoyo Transversal';
    if (/^aps/.test(n)) return 'APS Colombia';
    if (/fondo ?de ?empleados/.test(n)) return 'Fondo de Empleados';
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
    const cNom = colOf(hr, /^apellidos y nombres$/), cCargo = colOf(hr, /^cargo$/);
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
      out.rows.push({ unidad: direccionKey(unidad), nivel, resultado: nivel ? resultado : null, estado, motivo, nombre: cNom >= 0 ? titleCase(txt(cellAt(ws, r, cNom))) : '', cargo: cCargo >= 0 ? titleCase(txt(cellAt(ws, r, cCargo))) : '' });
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

  global.PanelesDatos = { detect, parse, parseMain, norm, MESES };
})(window);
