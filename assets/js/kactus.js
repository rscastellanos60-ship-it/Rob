/* Reportes diarios de Kactus (carpeta de red): lectura y resumen agregado.
 *
 * Los reportes llegan como «.xls» pero en realidad son texto separado por tabulaciones,
 * con celdas en Latin-1 y algunas en UTF-8. Este módulo:
 *   1. lee cada reporte y reconoce de cuál se trata por sus columnas;
 *   2. arma un RESUMEN AGREGADO solo de Fedepalma (las filas de otras empresas se descartan).
 *
 * Privacidad: el resumen no guarda cédulas, direcciones, teléfonos, cuentas bancarias,
 * correos, nombres de familiares ni NINGUNA cifra de salarios (ni individual ni agregada):
 * del reporte de salarios de activos solo se usan el tipo y la fecha de vencimiento del
 * contrato y el conteo de personas. La única lista con nombres es la de contratos que
 * vencen en los próximos 60 días (nombre, cargo, unidad y fecha), para poder gestionarlos.
 */
(function (global) {
  'use strict';

  // Solo Fedepalma: los datos de Cenipalma y de las demás empresas no se procesan ni se publican
  const EMPRESAS = ['FEDEPALMA'];

  /* ---------- lectura ---------- */
  const dUtf8 = new TextDecoder('utf-8', { fatal: true });
  const dLatin = new TextDecoder('windows-1252');
  function celda(bytes) {
    let ascii = true;
    for (let i = 0; i < bytes.length; i++) if (bytes[i] > 127) { ascii = false; break; }
    if (ascii) return dLatin.decode(bytes);
    try {
      return dUtf8.decode(bytes);
    } catch (e) {
      return dLatin.decode(bytes);
    }
  }

  // Devuelve { headers, rows } con cada fila como objeto { COLUMNA: texto }
  function leer(buffer) {
    const b = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    const lines = [];
    let start = 0;
    for (let i = 0; i < b.length; i++) {
      if (b[i] === 13 && b[i + 1] === 10) {
        lines.push(b.subarray(start, i));
        start = i + 2;
        i++;
      }
    }
    if (start < b.length) lines.push(b.subarray(start));
    const split = (line) => {
      const out = [];
      let s = 0;
      for (let i = 0; i <= line.length; i++) {
        if (i === line.length || line[i] === 9) {
          out.push(celda(line.subarray(s, i)).replace(/[\r\n]+/g, ' ').trim());
          s = i + 1;
        }
      }
      return out;
    };
    if (!lines.length) return { headers: [], rows: [] };
    const headers = split(lines[0]).map((x) => norm(x).replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, ''));
    const rows = [];
    let acc = null;
    for (let i = 1; i < lines.length; i++) {
      let f = split(lines[i]);
      if (acc) {
        // una celda con salto de línea partió el registro: se une con el anterior
        acc[acc.length - 1] += ' ' + f[0];
        f = acc.concat(f.slice(1));
        acc = null;
      }
      if (f.length < headers.length && i < lines.length - 1) {
        acc = f;
        continue;
      }
      if (f.every((x) => !x)) continue;
      const o = {};
      headers.forEach((h, j) => (o[h] = f[j] == null ? '' : f[j]));
      rows.push(o);
    }
    return { headers, rows };
  }

  function norm(s) {
    return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
  }

  // Tipo de reporte según sus columnas
  const FIRMAS = {
    planta: ['ID_PLANTA', 'PROVISTO', 'CARGO_NUEVO_2023'],
    salarios: ['ANO_2026', 'TIPO_SALARIO', 'VALOR_RODAMIENTO_POR_USO'],
    consolidado: ['FECHA_NACIMIENTO', 'NIVEL_ACADEMICO', 'FONDO_PENSIONES'],
    retirados: ['FECHA_DEJACION', 'MOTIVO_DEJACION'],
    vacaciones: ['DIAS_CONS', 'ALERTA'],
    familiares: ['TIPO_RELACION', 'RANGO_EDAD'],
    directorio: ['GRUPO_SANGUINEO', 'CELULAR'],
    administracion: ['NUMERO_CUENTA', 'NOMBRE_ENTIDAD', 'DEPARTAMENTO'],
  };
  const NOMBRES = {
    planta: 'Planta de personal',
    salarios: 'Salarios de activos',
    consolidado: 'Consolidado',
    retirados: 'Retirados',
    vacaciones: 'Disponible de vacaciones',
    familiares: 'Familiares',
    directorio: 'Directorio',
    administracion: 'Administración',
  };
  function tipo(headers) {
    const set = new Set(headers.map((h) => h.replace(/^A(N|Ñ)O_/, 'ANO_')));
    for (const [k, cols] of Object.entries(FIRMAS)) if (cols.every((c) => set.has(c))) return k;
    return null;
  }
  // ¿Parece un reporte de Kactus? (texto con tabulaciones, no un Excel binario)
  function esReporte(buffer) {
    const b = new Uint8Array(buffer, 0, Math.min(2000, buffer.byteLength));
    if (b[0] === 0xd0 && b[1] === 0xcf) return false; // Excel 97-2003 real
    if (b[0] === 0x50 && b[1] === 0x4b) return false; // xlsx (zip)
    let tabs = 0;
    for (let i = 0; i < b.length && b[i] !== 10; i++) if (b[i] === 9) tabs++;
    return tabs >= 4;
  }
  // Fecha de corte a partir del nombre (ReporteX__20261216094415.xls)
  function fechaDeNombre(name) {
    const m = /__(\d{4})(\d{2})(\d{2})/.exec(name || '');
    return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
  }

  /* ---------- utilidades ---------- */
  const MINUS = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e', 'o', 'u', 'en', 'a', 'al', 'por', 'para', 'con', 'el']);
  const SIGLAS = new Set(['SST', 'TI', 'SIG', 'APS', 'FFP', 'FEP', 'EPS', 'AFP', 'II', 'III', 'IV', 'I', 'GH', 'RSE', 'ODS', 'BPA', 'CEPC', 'POA', 'SISPA']);
  function titulo(s) {
    const t = String(s || '').replace(/\s+/g, ' ').trim();
    if (!t || t === '0') return '';
    return t.split(' ').map((w, i) => {
      if (SIGLAS.has(w.toUpperCase())) return w.toUpperCase();
      const l = w.toLocaleLowerCase('es');
      if (i > 0 && MINUS.has(l)) return l;
      return l.charAt(0).toLocaleUpperCase('es') + l.slice(1);
    }).join(' ').replace(/\bD\.c\.?/g, 'D. C.').replace(/\bBogota\b/g, 'Bogotá');
  }
  const num = (v) => {
    const s = String(v == null ? '' : v).trim().replace(/\s/g, '');
    if (!s) return null;
    const n = Number(s.includes(',') && !s.includes('.') ? s.replace(',', '.') : s);
    return isFinite(n) ? n : null;
  };
  function fecha(s) {
    const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(String(s || '').trim());
    if (!m) return null;
    const d = new Date(Date.UTC(+m[3], +m[2] - 1, +m[1]));
    return isNaN(d) ? null : d;
  }
  const anios = (a, b) => (b - a) / (365.25 * 864e5);
  const iso = (d) => d.toISOString().slice(0, 10);
  const cuenta = (arr, f) => {
    const o = {};
    for (const x of arr) {
      const k = f(x);
      if (k != null && k !== '') o[k] = (o[k] || 0) + 1;
    }
    return o;
  };
  const sum = (a) => a.reduce((s, x) => s + x, 0);
  function cuantil(sorted, q) {
    if (!sorted.length) return null;
    const p = (sorted.length - 1) * q, i = Math.floor(p);
    return sorted[i] + (sorted[Math.min(i + 1, sorted.length - 1)] - sorted[i]) * (p - i);
  }
  const grupoEmpresa = (e) => {
    const n = norm(e);
    return n === 'FEDEPALMA' || n === 'CENIPALMA' ? n : 'OTRAS';
  };
  const enEmpresa = (emp) => (r) => emp === 'TODAS' || grupoEmpresa(r.EMPRESA) === emp;

  // Unidad (dirección) con nombre legible
  function unidad(s) {
    const t = titulo(s);
    return t || 'Sin unidad';
  }
  function sede(s) {
    const t = titulo(s);
    return t || 'Sin sede';
  }
  const genero = (s) => {
    const n = norm(s);
    return n.startsWith('F') ? 'Mujeres' : n.startsWith('M') ? 'Hombres' : null;
  };
  const LIDER = /\b(PRESIDENTE|VICEPRESIDENTE|DIRECTOR|DIRECTORA|GERENTE|SUBDIRECTOR|COORDINADOR|COORDINADORA|JEFE|LIDER)\b/;
  const esLider = (cargo) => LIDER.test(norm(cargo));

  const RANGO_EDAD = [[18, 24], [25, 29], [30, 34], [35, 39], [40, 44], [45, 49], [50, 54], [55, 59], [60, 120]];
  const rangoEdad = (e) => {
    if (e == null) return null;
    const r = RANGO_EDAD.find(([a, b]) => e >= a && e <= b) || (e < 18 ? RANGO_EDAD[0] : null);
    return r ? (r[0] === 60 ? '60 o más' : `${r[0]}-${r[1]}`) : null;
  };
  const ANTIG = [['Menos de 1 año', 0, 1], ['1 a 3 años', 1, 3], ['3 a 5 años', 3, 5], ['5 a 10 años', 5, 10], ['10 a 15 años', 10, 15], ['15 a 20 años', 15, 20], ['Más de 20 años', 20, 99]];
  const rangoAntig = (y) => (y == null ? null : (ANTIG.find(([, a, b]) => y >= a && y < b) || ANTIG[ANTIG.length - 1])[0]);
  function generacion(y) {
    if (!y) return null;
    if (y <= 1964) return 'Baby boomers';
    if (y <= 1980) return 'Generación X';
    if (y <= 1996) return 'Millennials';
    return 'Generación Z';
  }
  const NIVEL_ORDEN = ['Bachiller', 'Técnico', 'Tecnólogo', 'Profesional', 'Especialización', 'Maestría', 'Doctorado', 'Sin datos'];
  function nivelAcad(s) {
    const n = norm(s);
    if (!n || n === '0') return 'Sin datos';
    if (/DOCTOR|PH ?D/.test(n)) return 'Doctorado';
    if (/MAESTR|MAGIST/.test(n)) return 'Maestría';
    if (/ESPECIALI/.test(n)) return 'Especialización';
    if (/TECNOLOG/.test(n)) return 'Tecnólogo';
    if (/TECNIC/.test(n)) return 'Técnico';
    if (/PROFESION|UNIVERSIT|PREGRADO/.test(n)) return 'Profesional';
    if (/BACHILL|SECUNDAR|PRIMAR/.test(n)) return 'Bachiller';
    return titulo(s);
  }
  function fondo(s) {
    const n = norm(s);
    if (!n || n === '0') return 'Sin datos';
    if (/COLPENSIONES/.test(n)) return 'Colpensiones';
    if (/PORVENIR/.test(n)) return 'Porvenir';
    if (/PROTECCION/.test(n)) return 'Protección';
    if (/COLFONDOS/.test(n)) return 'Colfondos';
    if (/SKANDIA|OLD MUTUAL/.test(n)) return 'Skandia';
    if (/PENSIONAD/.test(n)) return 'Pensionado';
    return titulo(s.replace(/\s*-?\s*AFP\s*$/i, ''));
  }
  function eps(s) {
    const n = norm(s).replace(/\s*-?\s*EPS\s*/g, ' ').replace(/\s+/g, ' ').trim();
    if (!n || n === '0') return 'Sin datos';
    if (/SANITAS/.test(n)) return 'Sanitas';
    if (/NUEVA/.test(n)) return 'Nueva EPS';
    if (/SALUD TOTAL/.test(n)) return 'Salud Total';
    if (/SURA/.test(n)) return 'Sura';
    if (/COMPENSAR/.test(n)) return 'Compensar';
    if (/FAMISANAR/.test(n)) return 'Famisanar';
    if (/COOSALUD/.test(n)) return 'Coosalud';
    if (/MUTUAL/.test(n)) return 'Mutual Ser';
    if (/ALIANSALUD/.test(n)) return 'Aliansalud';
    if (/SANIDAD|POLICIA|MILITAR/.test(n)) return 'Régimen especial';
    return titulo(n);
  }
  function contrato(s) {
    const n = norm(s);
    if (!n || n === '0') return 'Sin datos';
    if (/INDEFINIDO/.test(n)) return 'Indefinido';
    if (/FIJO/.test(n)) return 'Término fijo';
    if (/OBRA|LABOR/.test(n)) return 'Obra o labor';
    if (/PASANT|ESTUDIANTE/.test(n)) return 'Pasantía';
    if (/APRENDIZ/.test(n)) return 'Aprendizaje';
    if (/PRUEBA/.test(n)) return 'Período de prueba';
    return titulo(s);
  }
  function tipoSalario(s) {
    const n = norm(s);
    if (/INTEGRAL/.test(n)) return 'Salario integral';
    if (/PASANT/.test(n)) return 'Apoyo de pasantía';
    if (/SOSTENIMIENTO|APRENDIZ/.test(n)) return 'Cuota de sostenimiento';
    if (/SALARIO|SICO/.test(n)) return 'Salario básico';
    return titulo(s) || 'Sin datos';
  }

  // Profesión sin distinción de género («Abogada» y «Abogado» → Derecho)
  const TILDES = { Ingenieria: 'Ingeniería', Administracion: 'Administración', Contaduria: 'Contaduría', Publica: 'Pública', Comunicacion: 'Comunicación', Economia: 'Economía', Psicologia: 'Psicología', Biologia: 'Biología', Microbiologia: 'Microbiología', Agronomica: 'Agronómica', Agricola: 'Agrícola', Quimica: 'Química', Electronica: 'Electrónica', Mecanica: 'Mecánica', Ambiental: 'Ambiental', Informatica: 'Informática', Estadistica: 'Estadística', Geologia: 'Geología', Biotecnologia: 'Biotecnología', Ecologia: 'Ecología', Logistica: 'Logística', Politica: 'Política', Politicas: 'Políticas', Ciencia: 'Ciencia', Gestion: 'Gestión', Produccion: 'Producción', Diseno: 'Diseño', Matematicas: 'Matemáticas', Fisica: 'Física', Tecnologia: 'Tecnología', Medicina: 'Medicina', Agronomia: 'Agronomía', Topografia: 'Topografía', Catastral: 'Catastral' };
  function profesion(s) {
    let n = norm(s).replace(/\s+-\s+.*$/, '').replace(/[.,]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!n || n === '0' || n === 'N A' || n === 'NA') return null;
    const R = [
      [/^ABOGAD[OA]\b.*/, 'DERECHO'],
      [/^(ADMINISTRADOR|ADMINISTRADORA|ADMINISTRACION) DE EMPRESAS.*/, 'ADMINISTRACION DE EMPRESAS'],
      [/^(CONTADOR|CONTADORA|CONTADURIA) PUBLIC[OA]?.*/, 'CONTADURIA PUBLICA'],
      [/^COMUNICADOR[A]? SOCIAL.*|^COMUNICACION SOCIAL.*/, 'COMUNICACION SOCIAL'],
      [/^ECONOMISTA.*/, 'ECONOMIA'],
      [/^PSICOLOG[OA].*/, 'PSICOLOGIA'],
      [/^MICROBIOLOG[OA].*/, 'MICROBIOLOGIA'],
      [/^BIOLOG[OA]\b.*/, 'BIOLOGIA'],
      [/^QUIMIC[OA]\b.*/, 'QUIMICA'],
      [/^AGRONOM[OA]\b.*/, 'AGRONOMIA'],
      [/^ZOOTECNISTA.*/, 'ZOOTECNIA'],
      [/^ESTADISTIC[OA]\b.*/, 'ESTADISTICA'],
      [/^MEDIC[OA] VETERINARI[OA].*/, 'MEDICINA VETERINARIA'],
      [/^INGENIER[OA] AGRONOM[OA].*/, 'INGENIERIA AGRONOMICA'],
      [/^INGENIER[OA] AGRICOLA.*/, 'INGENIERIA AGRICOLA'],
      [/^INGENIER[OA] (.*)/, 'INGENIERIA $1'],
      [/^TECNOLOG[OA] EN (.*)/, 'TECNOLOGIA EN $1'],
      [/^TECNIC[OA] EN (.*)/, 'TECNICO EN $1'],
    ];
    for (const [re, to] of R) if (re.test(n)) {
      n = n.replace(re, to);
      break;
    }
    return titulo(n).split(' ').map((w) => TILDES[w] || w).join(' ');
  }

  // Motivos de retiro agrupados. «Cambio de contrato» no es una salida real.
  const GRUPOS_MOTIVO = ['Renuncia voluntaria', 'Fin de contrato', 'Despido', 'Período de prueba', 'Formación (pasantía/aprendizaje)', 'Otros', 'Cambio de contrato'];
  function grupoMotivo(s) {
    const n = norm(s);
    if (/RENUNCIA/.test(n)) return 'Renuncia voluntaria';
    if (/PRUEBA/.test(n)) return 'Período de prueba';
    if (/JUSTA CAUSA/.test(n)) return 'Despido';
    if (/PASANTIA|APRENDIZAJE/.test(n)) return 'Formación (pasantía/aprendizaje)';
    if (/VENCIMIENTO|OBRA|LABOR|FINALIZACION/.test(n)) return 'Fin de contrato';
    if (/CUBRIR VACANTE|AUMENTO AUTORIZADO|SUSTITUCION|CESION|ASCENSO/.test(n)) return 'Cambio de contrato';
    return 'Otros';
  }
  function motivoLegible(s) {
    const n = norm(s);
    if (!n) return 'Sin motivo registrado';
    if (/PRUEBA/.test(n)) return 'Terminación en período de prueba';
    if (/OBRA/.test(n)) return 'Terminación de obra o labor';
    return titulo(s);
  }
  const ANTIG_SALIDA = [['Menos de 3 meses', 0, 0.25], ['3 a 6 meses', 0.25, 0.5], ['6 a 12 meses', 0.5, 1], ['1 a 2 años', 1, 2], ['2 a 5 años', 2, 5], ['5 a 10 años', 5, 10], ['Más de 10 años', 10, 99]];

  /* ---------- resumen ---------- */
  // reportes: { planta: {rows}, salarios: {rows}, ... } — los que haya
  function resumir(reportes, opts = {}) {
    const corte = opts.corte ? new Date(opts.corte + 'T00:00:00Z') : new Date();
    const R = (k) => (reportes[k] ? reportes[k].rows : null);
    const sal = R('salarios');
    const out = {
      version: 1,
      corte: iso(corte),
      generado: new Date().toISOString(),
      reportes: Object.keys(reportes),
      empresas: {},
    };
    const cons = R('consolidado');

    for (const emp of EMPRESAS) {
      const f = enEmpresa(emp);
      const E = {};
      if (R('planta')) E.planta = planta(R('planta').filter(f));
      if (cons) E.perfil = perfil(cons.filter(f), corte);
      if (R('retirados')) E.retiros = retiros(R('retirados').filter(f), corte, cons ? cons.filter(f) : null, sal ? sal.filter(f) : null);
      if (R('vacaciones')) E.vacaciones = vacaciones(R('vacaciones').filter(f));
      if (sal) E.contratos = contratos(sal.filter(f), corte);
      if (R('familiares')) E.familia = familia(R('familiares').filter(f), cons ? cons.filter(f).length : null);
      if (R('directorio') || R('administracion')) E.ubicacion = ubicacion(R('directorio') ? R('directorio').filter(f) : [], R('administracion') ? R('administracion').filter(f) : []);
      out.empresas[emp] = E;
    }
    return out;
  }

  function planta(rows) {
    const provisto = (r) => /^PROVISTO/.test(norm(r.PROVISTO));
    const plazas = rows;
    const prov = plazas.filter(provisto);
    const vac = plazas.filter((r) => !provisto(r));
    const porUnidad = {};
    for (const r of plazas) {
      const u = unidad(r.UNIDAD);
      porUnidad[u] = porUnidad[u] || { provistas: 0, vacantes: 0 };
      porUnidad[u][provisto(r) ? 'provistas' : 'vacantes']++;
    }
    // personas a cargo por jefe (sin nombres)
    const jefes = cuenta(prov, (r) => norm(r.APELLIDOS_NOMBRES_JEFE) || null);
    const spans = Object.values(jefes).sort((a, b) => a - b);
    const SPAN = [['1 a 2', 1, 2], ['3 a 5', 3, 5], ['6 a 10', 6, 10], ['11 a 20', 11, 20], ['Más de 20', 21, 1e9]];
    return {
      plazas: plazas.length,
      provistas: prov.length,
      vacantes: vac.length,
      estados: cuenta(plazas, (r) => titulo(r.ESTADO) || 'Sin estado'),
      porUnidad,
      porSede: cuenta(prov, (r) => sede(r.SEDE === '0' ? '' : r.SEDE)),
      vacantesPorSede: cuenta(vac, (r) => sede(r.SEDE === '0' ? '' : r.SEDE)),
      contrato: cuenta(prov, (r) => contrato(r.TIPO_CONTRATO)),
      jefes: { total: spans.length, promedio: spans.length ? +(sum(spans) / spans.length).toFixed(1) : null, mediana: spans.length ? cuantil(spans, 0.5) : null, max: spans.length ? spans[spans.length - 1] : null, rangos: Object.fromEntries(SPAN.map(([l, a, b]) => [l, spans.filter((s) => s >= a && s <= b).length])) },
    };
  }

  function perfil(rows, corte) {
    const P = rows.map((r) => {
      const nac = fecha(r.FECHA_NACIMIENTO), ing = fecha(r.FECHA_INGRESO);
      const edad = num(r.EDAD) != null ? num(r.EDAD) : nac ? Math.floor(anios(nac, corte)) : null;
      return { g: genero(r.GENERO), edad, anioNac: nac ? nac.getUTCFullYear() : null, mesNac: nac ? nac.getUTCMonth() : null, antig: ing ? anios(ing, corte) : null, anioIng: ing ? ing.getUTCFullYear() : null, nivel: nivelAcad(r.NIVEL_ACADEMICO), unidad: unidad(r.UNIDAD), sede: sede(r.SEDE), lider: esLider(r.CARGO), r };
    });
    const piramide = {};
    for (const p of P) {
      const k = rangoEdad(p.edad);
      if (!k || !p.g) continue;
      piramide[k] = piramide[k] || { Mujeres: 0, Hombres: 0 };
      piramide[k][p.g]++;
    }
    const porUnidadGenero = {};
    for (const p of P) {
      if (!p.g) continue;
      porUnidadGenero[p.unidad] = porUnidadGenero[p.unidad] || { Mujeres: 0, Hombres: 0 };
      porUnidadGenero[p.unidad][p.g]++;
    }
    const nivelPorUnidad = {};
    for (const p of P) {
      nivelPorUnidad[p.unidad] = nivelPorUnidad[p.unidad] || {};
      nivelPorUnidad[p.unidad][p.nivel] = (nivelPorUnidad[p.unidad][p.nivel] || 0) + 1;
    }
    const lideres = P.filter((p) => p.lider);
    const edades = P.map((p) => p.edad).filter((e) => e != null);
    const antig = P.map((p) => p.antig).filter((e) => e != null);
    const posgrado = P.filter((p) => ['Especialización', 'Maestría', 'Doctorado'].includes(p.nivel)).length;
    const profesiones = cuenta(rows, (r) => profesion(r.PROFESION));
    const anioActual = corte.getUTCFullYear();
    const ingresos = {};
    for (let y = anioActual - 9; y <= anioActual; y++) ingresos[y] = P.filter((p) => p.anioIng === y).length;
    return {
      n: P.length,
      genero: cuenta(P, (p) => p.g),
      piramide,
      edadProm: edades.length ? +(sum(edades) / edades.length).toFixed(1) : null,
      antigProm: antig.length ? +(sum(antig) / antig.length).toFixed(1) : null,
      antiguedad: cuenta(P, (p) => rangoAntig(p.antig)),
      generacion: cuenta(P, (p) => generacion(p.anioNac)),
      nivel: cuenta(P, (p) => p.nivel),
      nivelPorUnidad,
      posgrado,
      profesiones: Object.fromEntries(Object.entries(profesiones).sort((a, b) => b[1] - a[1]).slice(0, 12)),
      fondos: cuenta(rows, (r) => fondo(r.FONDO_PENSIONES)),
      eps: cuenta(rows, (r) => eps(r.EPS)),
      cumpleanos: Array.from({ length: 12 }, (_, i) => P.filter((p) => p.mesNac === i).length),
      nacionalidad: cuenta(rows, (r) => (/COLOMBIAN/.test(norm(r.NACIONALIDAD)) ? 'Colombiana' : norm(r.NACIONALIDAD) && norm(r.NACIONALIDAD) !== '0' ? 'Extranjera' : 'Sin datos')),
      porSede: cuenta(P, (p) => p.sede),
      porUnidadGenero,
      lideres: { n: lideres.length, mujeres: lideres.filter((p) => p.g === 'Mujeres').length },
      padres: cuenta(rows, (r) => (norm(r.MA_PA) === 'MA' ? 'Madres' : norm(r.MA_PA) === 'PA' ? 'Padres' : null)),
      ingresosPorAnio: ingresos,
    };
  }

  function retiros(rows, corte, activos, sal) {
    const anio = corte.getUTCFullYear();
    const X = rows.map((r) => {
      const d = fecha(r.FECHA_DEJACION), ing = fecha(r.FECHA_INGRESO);
      return { d, y: d ? d.getUTCFullYear() : null, m: d ? d.getUTCMonth() : null, grupo: grupoMotivo(r.MOTIVO_DEJACION), motivo: motivoLegible(r.MOTIVO_DEJACION), estancia: d && ing ? anios(ing, d) : null, unidad: unidad(r.NIVEL1), contrato: contrato(r.TIPO_CONTRATO), sede: sede(r.TIPO_NOMINA), nombre: norm(r.NOMBRE_COMPLETO) };
    }).filter((x) => x.y && x.d <= corte);
    const reales = X.filter((x) => x.grupo !== 'Cambio de contrato');
    const anios_ = Array.from(new Set(X.map((x) => x.y))).sort();
    const porAnio = {};
    for (const y of anios_) porAnio[y] = Object.fromEntries(GRUPOS_MOTIVO.map((g) => [g, X.filter((x) => x.y === y && x.grupo === g).length]));
    // mapa de calor mes × año (salidas reales)
    const calor = {};
    for (const y of anios_.slice(-8)) calor[y] = Array.from({ length: 12 }, (_, m) => reales.filter((x) => x.y === y && x.m === m).length);
    const ult3 = reales.filter((x) => x.y >= anio - 2 && x.grupo !== 'Formación (pasantía/aprendizaje)');
    const estancia = Object.fromEntries(ANTIG_SALIDA.map(([l, a, b]) => [l, ult3.filter((x) => x.estancia != null && x.estancia >= a && x.estancia < b).length]));
    // tasa aproximada: salidas (sin formación) del año / personas activas hoy con salario
    const hc = sal ? sal.filter((r) => /^Salario/.test(tipoSalario(r.TIPO_SALARIO))).length : activos ? activos.length : null;
    const tasa = {};
    for (const y of anios_.slice(-6)) {
      const n = reales.filter((x) => x.y === y && x.grupo !== 'Formación (pasantía/aprendizaje)').length;
      tasa[y] = { salidas: n, voluntarias: reales.filter((x) => x.y === y && x.grupo === 'Renuncia voluntaria').length, tasa: hc ? +(n / hc).toFixed(4) : null };
    }
    // reingresos: personas activas hoy que ya se habían retirado antes
    let reingresos = null;
    if (activos) {
      const set = new Set(activos.map((r) => norm(r.APELLIDOS_NOMBRES || r.NOMBRE_COMPLETO)));
      reingresos = new Set(reales.filter((x) => x.grupo !== 'Formación (pasantía/aprendizaje)' && set.has(x.nombre)).map((x) => x.nombre)).size;
    }
    const delAnio = reales.filter((x) => x.y === anio);
    const anioAnt = reales.filter((x) => x.y === anio - 1);
    const top = (arr, f, n = 12) => Object.fromEntries(Object.entries(cuenta(arr, f)).sort((a, b) => b[1] - a[1]).slice(0, n));
    return {
      anio,
      desde: anios_[0],
      total: reales.length,
      grupos: GRUPOS_MOTIVO,
      porAnio,
      calor,
      porMes: { [anio]: Array.from({ length: 12 }, (_, m) => delAnio.filter((x) => x.m === m).length), [anio - 1]: Array.from({ length: 12 }, (_, m) => anioAnt.filter((x) => x.m === m).length) },
      motivosAnio: top(delAnio, (x) => x.motivo),
      motivos3: top(reales.filter((x) => x.y >= anio - 2), (x) => x.motivo),
      unidadAnio: top(delAnio, (x) => x.unidad, 15),
      contratoAnio: top(delAnio, (x) => x.contrato),
      estancia,
      tempranas: { n: ult3.filter((x) => x.estancia != null && x.estancia < 1).length, de: ult3.length },
      tasa,
      reingresos,
    };
  }

  function vacaciones(rows) {
    const V = rows.map((r) => {
      const dias = num(r.DIAS_CONS) || 0;
      return { dias, alerta: titulo(String(r.ALERTA || '').replace(/_/g, ' ')) || 'Sin alerta', unidad: unidad(r.UNIDAD), sede: sede(r.SEDE) };
    });
    const R = [['Saldo negativo', -1e9, 0], ['0 a 15 días', 0, 15.0001], ['15 a 30 días', 15.0001, 30.0001], ['30 a 45 días', 30.0001, 45.0001], ['45 a 60 días', 45.0001, 60.0001], ['Más de 60 días', 60.0001, 1e9]];
    const porUnidad = {};
    for (const v of V) {
      const u = (porUnidad[v.unidad] = porUnidad[v.unidad] || { n: 0, dias: 0, mas30: 0 });
      u.n++;
      u.dias += Math.max(0, v.dias);
      if (v.dias > 30) u.mas30++;
    }
    for (const u of Object.values(porUnidad)) u.dias = Math.round(u.dias);
    return {
      n: V.length,
      dias: Math.round(sum(V.map((v) => Math.max(0, v.dias)))),
      promedio: V.length ? +(sum(V.map((v) => Math.max(0, v.dias))) / V.length).toFixed(1) : null,
      mas30: V.filter((v) => v.dias > 30).length,
      negativos: V.filter((v) => v.dias < 0).length,
      rangos: Object.fromEntries(R.map(([l, a, b]) => [l, V.filter((v) => v.dias >= a && v.dias < b).length])),
      alertas: cuenta(V, (v) => v.alerta),
      porUnidad,
    };
  }

  function contratos(rows, corte) {
    const C = rows.map((r) => ({ venc: fecha(r.FECHA_VENCIMIENTO), tipo: contrato(r.TIPO_CONTRATO), nombre: titulo(r.NOMBRE_COMPLETO), cargo: titulo(r.CARGO), unidad: unidad(r.UNIDAD) }));
    const futuros = C.filter((c) => c.venc && c.venc >= corte);
    const porMes = {};
    for (let i = 0; i < 12; i++) {
      const d = new Date(Date.UTC(corte.getUTCFullYear(), corte.getUTCMonth() + i, 1));
      const k = d.toISOString().slice(0, 7);
      porMes[k] = futuros.filter((c) => c.venc.toISOString().slice(0, 7) === k).length;
    }
    const limite = new Date(corte.getTime() + 60 * 864e5);
    const proximos = futuros.filter((c) => c.venc <= limite).sort((a, b) => a.venc - b.venc).map((c) => ({ nombre: c.nombre, cargo: c.cargo, unidad: c.unidad, tipo: c.tipo, fecha: iso(c.venc) }));
    return {
      tipos: cuenta(C, (c) => c.tipo),
      conVencimiento: C.filter((c) => c.venc).length,
      porMes,
      proximos,
      porUnidad60: cuenta(proximos, (c) => c.unidad),
    };
  }

  function familia(rows, nColab) {
    const porPersona = new Map();
    for (const r of rows) {
      if (!r.IDENTIFICACION) continue;
      const p = porPersona.get(r.IDENTIFICACION) || { hijos: [], conyuge: false, g: genero(r.SEXO) };
      const rel = norm(r.TIPO_RELACION);
      if (/^HIJ/.test(rel)) p.hijos.push(num(r.EDAD));
      if (/CONYU|COMPAN|ESPOS/.test(rel)) p.conyuge = true;
      porPersona.set(r.IDENTIFICACION, p);
    }
    const P = Array.from(porPersona.values());
    const hijos = P.flatMap((p) => p.hijos);
    const RH = [['0 a 5 años', 0, 6], ['6 a 11 años', 6, 12], ['12 a 17 años', 12, 18], ['18 a 25 años', 18, 26], ['Mayores de 25', 26, 200]];
    const conHijos = P.filter((p) => p.hijos.length);
    return {
      colaboradores: nColab || P.length,
      registrados: P.length,
      conHijos: conHijos.length,
      conHijosGenero: cuenta(conHijos, (p) => p.g),
      hijos: hijos.length,
      menores18: hijos.filter((e) => e != null && e < 18).length,
      menores12: hijos.filter((e) => e != null && e < 12).length,
      hijosPorRango: Object.fromEntries(RH.map(([l, a, b]) => [l, hijos.filter((e) => e != null && e >= a && e < b).length])),
      hijosPorPersona: cuenta(P, (p) => (p.hijos.length >= 3 ? '3 o más' : String(p.hijos.length))),
      conyuges: P.filter((p) => p.conyuge).length,
    };
  }

  function ubicacion(dir, adm) {
    const sangre = cuenta(dir, (r) => {
      const t = norm(r.GRUPO_SANGUINEO).replace(/\s/g, '');
      return /^(A|B|AB|O)[+-]$/.test(t) ? t : null;
    });
    const top = (o, n) => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n));
    return {
      sangre,
      departamentos: top(cuenta(adm, (r) => titulo(r.DEPARTAMENTO) || null), 15),
      municipios: top(cuenta(adm.length ? adm : dir, (r) => titulo(r.MUNICIPIO || r.CIUDAD) || null), 15),
    };
  }

  const sinValores = (v) => {
    const { pasivo, pasivoN, ...resto } = v;
    resto.porUnidad = Object.fromEntries(Object.entries(resto.porUnidad || {}).map(([k, u]) => [k, { n: u.n, dias: u.dias, mas30: u.mas30 }]));
    return resto;
  };

  // Combina un resumen parcial nuevo con uno anterior (reemplaza las secciones que trae)
  function combinar(anterior, nuevo) {
    if (!anterior) return nuevo;
    const out = { ...anterior, corte: nuevo.corte, generado: nuevo.generado, reportes: Array.from(new Set([...(anterior.reportes || []), ...nuevo.reportes])), empresas: {} };
    delete out.smmlv; // versiones anteriores traían cifras salariales: no se conservan
    for (const e of EMPRESAS) {
      out.empresas[e] = { ...(anterior.empresas[e] || {}), ...(nuevo.empresas[e] || {}) };
      delete out.empresas[e].compensacion;
      if (out.empresas[e].vacaciones) out.empresas[e].vacaciones = sinValores(out.empresas[e].vacaciones);
    }
    return out;
  }

  // Lee varios archivos { name, buffer } y devuelve { resumen, reconocidos, ignorados }
  function procesar(files, opts = {}) {
    const reportes = {};
    const reconocidos = [], ignorados = [];
    let corte = opts.corte || null;
    for (const f of files) {
      try {
        const t = leer(f.buffer);
        const k = tipo(t.headers);
        if (!k) {
          ignorados.push(f.name);
          continue;
        }
        reportes[k] = t;
        reconocidos.push({ archivo: f.name, tipo: k, nombre: NOMBRES[k], filas: t.rows.length });
        const fc = fechaDeNombre(f.name);
        if (fc && (!corte || fc > corte)) corte = fc;
      } catch (e) {
        ignorados.push(f.name);
      }
    }
    if (!reconocidos.length) return { resumen: null, reconocidos, ignorados };
    return { resumen: resumir(reportes, { ...opts, corte }), reconocidos, ignorados };
  }

  global.Kactus = { leer, tipo, esReporte, procesar, resumir, combinar, NOMBRES, EMPRESAS };
})(typeof window !== 'undefined' ? window : globalThis);
