// Casa ficticia de la demo. Un único modelo, minuto a minuto y con semilla fija, del que sale todo:
// estados, historial, estadísticas, registro y previsión. Se carga antes que las tarjetas porque
// sustituye el reloj de la página: para ellas, «ahora» es la hora simulada.
(() => {
  'use strict';

  /* ---------- Reloj ---------- */
  const D0 = window.Date;
  const MIN = 60000;
  const HORA = 3600000;
  const TICK_MS = 3000; // cada 3 s reales pasa 1 min simulado
  let T = 0;
  let real0 = performance.now();
  const ahora = () => T + Math.min(1, (performance.now() - real0) / TICK_MS) * (MIN - 1);
  window.Date = class Date extends D0 {
    constructor(...a) { if (a.length) super(...a); else super(ahora()); }
    static now() { return Math.floor(ahora()); }
  };

  // Todo va en hora de pared: el visitante ve la hora de Madrid esté donde esté.
  const INI = new D0(2025, 10, 1).getTime();
  const HOY = new D0(2026, 11, 26).getTime();
  const CAP = Math.round((HOY - INI) / MIN) + 40 * 1440;
  const nDia = (t) => { const d = new D0(t); return Math.round(D0.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); };
  const dia0 = (n) => { const u = new D0(n * 86400000); return new D0(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()).getTime(); };
  const minDia = (t) => { const d = new D0(t); return d.getHours() * 60 + d.getMinutes(); };
  const N_HOY = nDia(HOY);
  const N_INI = nDia(INI);

  /* ---------- Azar con semilla ---------- */
  const rnd = (s, i) => {
    let x = Math.imul((i | 0) ^ Math.imul(s, 0x9E3779B1), 0x85EBCA6B);
    x = Math.imul(x ^ (x >>> 13), 0xC2B2AE35);
    x ^= x >>> 16;
    return (x >>> 0) / 4294967296;
  };
  const ruido = (s, x) => { const i = Math.floor(x); const f = x - i; const g = f * f * (3 - 2 * f); return rnd(s, i) * (1 - g) + rnd(s, i + 1) * g; };
  const lim = (v, a, b) => Math.min(b, Math.max(a, v));
  const r2 = (v) => Math.round(v * 100) / 100;

  /* ---------- Sol y cielo (interior de Galicia, coordenadas aproximadas) ---------- */
  const RAD = Math.PI / 180;
  const LAT = 42.5 * RAD;
  const KWP = 6.2;
  // Desplazan el ruido de hoy para que la demo abra a las 14:39 con la lectura que cuenta la landing.
  const FASE_SOL = 438;
  const FASE_CASA = 1127;
  const solCache = {};
  function solDe(n) {
    if (solCache[n]) return solCache[n];
    const u = new D0(n * 86400000);
    const y = u.getUTCFullYear();
    const doy = n - D0.UTC(y, 0, 1) / 86400000 + 1;
    const ultDom = (m) => { const f = new D0(D0.UTC(y, m + 1, 0)); return f / 86400000 - f.getUTCDay(); };
    const verano = n >= ultDom(2) && n < ultDom(9);
    const dec = -23.44 * RAD * Math.cos((2 * Math.PI * (doy + 10)) / 365);
    const b = (2 * Math.PI * (doy - 81)) / 364;
    const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
    const medio = 720 + (verano ? 120 : 60) + 33 - eot;
    const h = Math.acos((Math.sin(-0.833 * RAD) - Math.sin(LAT) * Math.sin(dec)) / (Math.cos(LAT) * Math.cos(dec))) / RAD * 4;
    return (solCache[n] = { doy, dec, medio, sale: Math.round(medio - h), pone: Math.round(medio + h) });
  }
  function altura(n, min) {
    const s = solDe(n);
    const w = ((min - s.medio) / 4) * RAD;
    return { se: Math.sin(LAT) * Math.sin(s.dec) + Math.cos(LAT) * Math.cos(s.dec) * Math.cos(w), w, dec: s.dec };
  }

  const ESCENARIOS = {
    soleado: { nombre: 'Día soleado', min: 879, nubes: 0.07, modo: 'Solar + red', plan: [[590, 'enchufa']] },
    nublado: { nombre: 'Día nublado', min: 879, nubes: 0.68, modo: 'Solar + red', plan: [[590, 'enchufa']] },
    nocturna: { nombre: 'Carga nocturna', min: 1410, nubes: 0.3, modo: 'Carga rápida', plan: [[600, 'sale', 60], [1300, 'vuelve'], [1305, 'enchufa']] },
    sincoche: { nombre: 'Sin coche', min: 879, nubes: 0.07, modo: 'Solar + red', plan: [[555, 'sale', 70]] },
    averia: { nombre: 'Cargador sin conexión', min: 879, nubes: 0.07, modo: 'Solar + red', plan: [[590, 'enchufa'], [862, 'corte']] },
  };
  let esc = 'soleado';

  const nubesDia = (n) => {
    if (n === N_HOY) return ESCENARIOS[esc].nubes;
    const est = Math.cos((2 * Math.PI * (solDe(n).doy - 15)) / 365); // más nubes en invierno
    return lim((rnd(1, n) * 0.65 + ruido(4, n / 4) * 0.6) * 1.25 - 0.17 + 0.17 * est, 0.03, 1);
  };
  const baseCache = {};
  const base = (n) => (n === N_HOY ? nubesDia(n) : (baseCache[n] ??= nubesDia(n)));
  // «prevision» quita la variación rápida: es lo que sabría un modelo meteorológico.
  function nubes(n, min, prevision) {
    const b = base(n);
    const x = n * 1440 + min + (n === N_HOY ? FASE_SOL : 0);
    const k = 3.4 * b * (1 - b) + 0.08;
    return lim(b + (ruido(2, x / 100) - 0.5) * 0.7 * k + (prevision ? 0 : (ruido(3, x / 9) - 0.5) * 0.4 * k), 0, 1);
  }
  function radiacion(n, min, prevision) {
    const { se } = altura(n, min);
    if (se <= 0.005) return 0;
    const c = nubes(n, min, prevision);
    return 1098 * se * Math.exp(-0.057 / se) * (1 - 0.88 * Math.pow(c, 1.15));
  }
  function fv(n, min, prevision) {
    if (min < solDe(n).sale || min > solDe(n).pone) return 0;
    const { se, w, dec } = altura(n, min);
    if (se <= 0.01) return 0;
    const c = nubes(n, min, prevision);
    const incl = 30 * RAD;
    const inc = Math.sin(dec) * Math.sin(LAT - incl) + Math.cos(dec) * Math.cos(LAT - incl) * Math.cos(w);
    const difusa = 0.15 + 0.85 * c;
    const plano = (1 - difusa) * lim(inc / se, 0, 4) + difusa * 0.95;
    const horizonte = lim((se - 0.03) / 0.1, 0, 1); // montes alrededor
    return r2(Math.min(5, KWP * 0.85 * (radiacion(n, min, prevision) / 1000) * plano * horizonte));
  }

  /* ---------- Casa ---------- */
  const casaCache = {};
  const planCasa = (n) => (casaCache[n] ??= {
    desayuno: 450 + rnd(30, n) * 50, comida: 795 + rnd(31, n) * 15, cena: 1245 + rnd(32, n) * 35,
    lavadora: n === N_HOY ? 680 : rnd(33, n) < 0.42 ? 630 + rnd(34, n) * 330 : -999,
    lavavajillas: rnd(35, n) < 0.55 ? 1330 + rnd(36, n) * 25 : -999, termo: 330 + rnd(37, n) * 30,
  });
  function casa(n, min) {
    const p = planCasa(n);
    const x = n * 1440 + min + (n === N_HOY ? FASE_CASA : 0);
    const en = (ini, dur) => min >= ini && min < ini + dur;
    let v = 0.15 + ruido(40, x / 25) * 0.09;
    if ((x + 27) % 48 < 20) v += 0.1; // nevera
    if (min >= 1080 || min < 20) v += 0.16 + ruido(41, x / 40) * 0.14; // luces y televisión
    else if (min > 480) v += ruido(42, x / 50) * 0.1;
    if (en(p.termo, 38)) v += 1.4;
    if (en(p.desayuno, 14)) v += 1.1;
    if (en(p.comida, 40) && ruido(43, x / 2.5) > 0.42) v += 1.7; // la placa enciende y apaga
    if (en(p.cena, 35) && ruido(44, x / 2.5) > 0.42) v += 1.5;
    if (en(p.lavadora, 80)) v += min < p.lavadora + 18 ? 1.9 : 0.22;
    if (en(p.lavavajillas, 85)) { const q = min - p.lavavajillas; v += q < 14 || q > 72 ? 1.8 : 0.08; }
    return r2(v);
  }

  /* ---------- Meteorología ---------- */
  const lluviaH = (n, min) => {
    const c = nubes(n, min, true);
    if (c < 0.74) return 0;
    const v = Math.pow((c - 0.74) / 0.26, 1.2) * 4.4 * Math.max(0, ruido(50, (n * 1440 + min) / 70) - 0.3);
    return v < 0.1 ? 0 : v;
  };
  const llCache = {};
  function lluviaDia(n, hasta = 1440) {
    if (hasta === 1440 && n !== N_HOY && llCache[n] !== undefined) return llCache[n];
    let s = 0;
    for (let m = 0; m + 10 <= hasta; m += 10) s += lluviaH(n, m) / 6;
    s = Math.round(s * 10) / 10;
    if (hasta === 1440 && n !== N_HOY) llCache[n] = s;
    return s;
  }
  // Nubosidad media sin escalón a medianoche: pasa de un día al siguiente de mediodía a mediodía.
  const baseSuave = (n, min) => { const f = min / 1440 - 0.5; const k = f < 0 ? -f : f; return base(n) * (1 - k) + base(f < 0 ? n - 1 : n + 1) * k; };
  function temperatura(n, min, prevision) {
    const f = n + min / 1440;
    const media = 13.6 + 5.6 * Math.cos((2 * Math.PI * (solDe(n).doy - 212)) / 365) + (ruido(5, f / 3) - 0.5) * 5;
    const amp = 2 + 2.8 * (1 - baseSuave(n, min));
    return media + amp * Math.cos(((min - 915) / 1440) * 2 * Math.PI) + (prevision ? 0 : (ruido(6, (n * 1440 + min) / 60) - 0.5) * 0.8);
  }
  const humedad = (n, min) => lim(84 + 9 * baseSuave(n, min) - 3.6 * (2 + 2.8 * (1 - baseSuave(n, min))) * Math.cos(((min - 915) / 1440) * 2 * Math.PI) + (ruido(7, (n * 1440 + min) / 90) - 0.5) * 6, 35, 99);
  const viento = (n, min) => 3 + 9 * baseSuave(n, min) * ruido(8, (n + min / 1440) / 2) + 5 * ruido(9, (n * 1440 + min) / 45);
  const suelo = (n, min) => 13.4 + 5 * Math.cos((2 * Math.PI * (solDe(n).doy - 222)) / 365) + (ruido(5, (n - 1) / 3) - 0.5) * 2.4 + 0.5 * Math.cos(((min - 1050) / 1440) * 2 * Math.PI);
  function sueloHumedad(n) {
    let s = 24;
    for (let i = 1; i <= 12; i += 1) s += lluviaDia(n - i) * 0.32 * Math.pow(0.85, i);
    return lim(s, 14, 46);
  }
  function cielo(n, min) {
    const s = solDe(n);
    const mm = lluviaH(n, min);
    if (mm > 0) return mm > 2 ? 'pouring' : 'rainy';
    const c = nubes(n, min, true);
    if (c > 0.68) return 'cloudy';
    if (c > 0.3) return 'partlycloudy';
    return min >= s.sale && min <= s.pone ? 'sunny' : 'clear-night';
  }

  /* ---------- Coche: a dónde va cada día ---------- */
  const KM_PCT = 0.3; // % de batería por km (60 kWh, 18 kWh/100 km)
  const KWH_BAT = 60;
  const KM_SOC = 100 / KM_PCT / 100;
  function plan(n) {
    if (n === N_HOY) return ESCENARIOS[esc].plan;
    if (n === N_HOY - 1) return [[720, 'sale', null], [1150, 'vuelve']]; // Navidad: vuelve al 50 % y no se enchufa
    const w = (n + 4) % 7;
    const r = rnd(20, n);
    const km = rnd(21, n);
    if (w >= 1 && w <= 5 && r < 0.5) {
      const v = Math.round(1035 + r * 90);
      return [[Math.round(465 + r * 50), 'sale', 24 + km * 24], [v, 'vuelve'], [v + 6, 'enchufa']];
    }
    const l = [[540, 'vuelve'], [585, 'enchufa']];
    if (r > 0.6) l.push([1015, 'sale', 8 + km * 26], [1170, 'vuelve'], [1176, 'enchufa']);
    return l;
  }

  /* ---------- Gestor de carga: misma lógica y umbrales que packages/ev_charging.yaml ---------- */
  const AJUSTES = {
    modo: 'Solar + red', ordenes: true, fases: 'Monofásica', imax: 16, compra: 4.5, reserva: 0.1, hist: 1, estab: 3,
    uOn: 0.7, uOff: 0.3, manual: 10, precio: 0.15, eco: 'off', silenciar: false, regulador: true, gestor: true, autoModo: true,
  };
  const KW_A = 0.2242; // kW reales por amperio y fase; el gestor calcula con 230 V, como el paquete
  const CONECTADO = ['Charging', 'Paused', 'Waiting for car demand', 'Locked, car connected'];
  const TOPE_SOC = 85;

  const serie = { sol: new Float32Array(CAP), casa: new Float32Array(CAP), coche: new Float32Array(CAP), cons: new Uint8Array(CAP), obj: new Uint8Array(CAP), exc: new Float32Array(CAP) };
  const CL = ['sol', 'casa', 'coche', 'cs', 'imp', 'exp'];
  const horas = {};
  CL.forEach((k) => { horas[k] = new Float64Array(CAP / 60 + 2); });
  const flujo = (i) => {
    const sol = serie.sol[i]; const ca = serie.casa[i]; const co = serie.coche[i];
    const cs = Math.min(co, Math.max(0, sol - ca));
    const neto = sol - ca - co;
    return { sol, casa: ca, coche: co, cs, imp: Math.max(0, -neto), exp: Math.max(0, neto) };
  };

  let S; // estado mutable del cargador, el coche y los ajustes
  let M = 0; // minuto actual: índice en las series
  let eventos = [];
  const tDe = (m) => INI + m * MIN;
  const mDe = (t) => Math.floor((t - INI) / MIN);

  function evento(id, s, extra) {
    if (tDe(M) < HOY - 4 * 24 * HORA) return;
    eventos.push({ id, t: tDe(M), s: String(s), ...extra });
  }
  const PERSONA = { context_user_id: 'demo' };
  const AUTO = (n) => ({ context_event_type: 'automation_triggered', context_name: n });
  function poner(k, v) { if (S[k] !== v) { S[k] = v; S[`${k}T`] = tDe(M); return true; } return false; }
  function estado(v) { if (poner('st', v)) evento('sensor.ev_charger_status', v); }
  function consigna(a, quien) { if (poner('A', a)) evento('number.ev_charger_max_current', a, quien); }
  function cerradura(b, quien) { if (poner('lock', b)) evento('lock.ev_charger', b ? 'locked' : 'unlocked', quien); }
  function orden(accion, quien, extra = {}) {
    const t = tDe(M);
    S.uo = { t, accion, resultado: 'confirmada', confirmada_s: 18 + Math.round(rnd(60, M) * 40), wallbox_previo: S.st, ...extra };
    evento('sensor.cargador_ultima_orden', new D0(t).toISOString(), { a: S.uo, ...quien });
  }
  function ponerModo(m, quien) { if (S.aj.modo !== m) { S.aj.modo = m; evento('input_select.cargador_modo', m, quien); } }
  const conectado = () => CONECTADO.includes(S.st);
  const kmDe = (soc) => soc * KM_SOC;

  function acum(k, m) {
    const h = Math.floor(m / 60);
    let s = horas[k][h];
    for (let i = h * 60; i < m; i += 1) s += flujo(i)[k] / 60;
    return s;
  }

  function enchufar() {
    if (!S.casa || conectado()) return;
    S.ses = { t: tDe(M), m: M, cs0: acum('cs', M), co0: acum('coche', M), soc0: S.soc };
    estado(S.lock ? 'Locked, car connected' : 'Paused');
  }
  function sesion(m = M) {
    const s = S.ses;
    if (!s) return { sol: 0, red: 0 };
    const fin = s.fin ?? m;
    const sol = acum('cs', fin) - s.cs0;
    return { sol, red: Math.max(0, acum('coche', fin) - s.co0 - sol) };
  }
  function desenchufar() {
    if (!conectado()) return;
    const { sol, red } = sesion();
    S.ses.fin = M;
    if (sol + red >= 0.1) {
      const p = S.aj.precio;
      S.cargas = [{
        inicio: new D0(S.ses.t).toISOString(), fin: new D0(tDe(M)).toISOString(), coche: 'vehículo', sol: r2(sol), red: r2(red),
        eur: r2(red * p), ahorro: r2(sol * p), factor: 1, soc0: Math.round(S.ses.soc0), soc1: Math.round(S.soc),
        km0: Math.round(kmDe(S.ses.soc0)), km1: Math.round(kmDe(S.soc)), rend: 92,
      }, ...S.cargas].slice(0, 20);
    }
    estado('Ready');
  }

  function calcular(m) {
    const a = S.aj;
    const f = a.fases === 'Trifásica' ? 3 : 1;
    const disp = r2(serie.sol[m] - serie.casa[m]);
    const e = r2((disp + (m ? serie.sol[m - 1] - serie.casa[m - 1] : disp)) / 2);
    const kwA = 0.23 * f;
    const limite = Math.floor((a.compra + Math.min(e, disp)) / kwA);
    const raw = a.modo === 'Carga rápida' ? a.imax : a.modo === 'Manual' ? a.manual
      : a.modo === 'Solar + red' ? Math.ceil((e - 0.05) / kwA) : Math.floor((e - a.reserva) / kwA);
    return { f, e, limite, obj: lim(Math.min(raw, limite), 0, a.imax), minKw: r2(6 * kwA + a.reserva), reaKw: r2((6 + a.hist) * kwA + a.reserva) };
  }

  function decidir(c, imp) {
    const a = S.aj;
    const t = tDe(M);
    const cargando = S.st === 'Charging';
    poner('suf', S.suf ? c.obj >= 6 : c.e >= c.reaKw);
    poner('mix', S.mix ? c.e >= Math.min(a.uOff, a.uOn - 0.05) : c.e >= a.uOn);
    poner('cabeB', c.limite >= 6 + a.hist);
    poner('exced', imp > a.compra);
    const estab = a.estab * MIN;
    const exceso = S.exced && t - S.excedT >= 2 * MIN && S.A <= 6;
    const cabe = S.cabeB && !S.exced && t - S.cabeBT >= estab;
    const porRed = S.uo && S.uo.accion === 'parar' && S.uo.origen === 'red';
    const crudo = a.modo === 'Excedente solar' ? 'suf' : 'mix';
    let d;
    if (!a.ordenes) d = 'manual';
    else if (a.modo === 'Manual') {
      d = exceso ? 'parar' : ['parar', 'cargar'].includes(S.dec) && porRed && !cargando && conectado() ? (cabe ? 'cargar' : 'parar') : 'manual';
    } else if (a.modo === 'Carga rápida') {
      d = exceso ? 'parar' : cargando || cabe ? 'cargar' : (porRed && S.st === 'Paused') || S.dec === 'parar' ? 'parar' : 'esperando';
    } else if (a.fases === 'Sin confirmar') d = 'sin_datos';
    else if (a.modo === 'Solar + red' && exceso) d = 'parar';
    else if (a.modo === 'Solar + red' && !cargando && !cabe) d = S.dec === 'parar' ? 'parar' : 'esperando';
    else if (t - S[`${crudo}T`] >= estab) d = S[crudo] ? 'cargar' : 'parar';
    else d = ['cargar', 'parar'].includes(S.dec) ? S.dec : 'esperando';
    poner('dec', d);
    return { exceso, sol: S[crudo] };
  }

  const NOM_G = 'Cargador · arrancar, parar y bloquear';
  const NOM_R = 'Cargador · regular la corriente con el excedente';
  function gestionar(c, x) {
    const a = S.aj;
    const t = tDe(M);
    if (!a.ordenes) return;
    const quien = AUTO(NOM_G);
    const directo = a.modo === 'Carga rápida' || a.modo === 'Manual';
    if (a.gestor && t - S.gT >= 150000) {
      if (S.st === 'Ready' && !S.lock) { S.gT = t; orden('bloquear', quien); cerradura(true, quien); estado('Locked'); return; }
      if (conectado() && S.dec === 'cargar' && t - S.decT >= MIN && (directo || x.sol) && ['Paused', 'Locked, car connected'].includes(S.st)
          && (a.modo !== 'Solar + red' || (S.mix && S.cabeB && !S.exced))) {
        S.gT = t;
        arrancar(directo ? Math.max(6, c.obj) : 6, quien);
        return;
      }
      if (S.dec === 'parar' && S.st === 'Charging' && (x.exceso || (t - S.stT >= 10 * MIN && !x.sol && a.modo !== 'Manual'))) {
        S.gT = t; orden('parar', quien, { origen: x.exceso ? 'red' : 'sol' }); estado('Paused'); return;
      }
    }
    if (a.regulador && S.st === 'Charging' && (directo || a.fases !== 'Sin confirmar')) {
      const cons = Math.max(6, c.obj);
      const d = cons - S.A;
      const quieto = t - Math.max(S.AT, S.rT);
      const h = a.modo === 'Excedente solar' ? a.hist : 1;
      if ((d >= h && quieto >= a.estab * MIN) || (d <= -1 && quieto >= 3 * MIN)) {
        S.rT = t; orden('consigna', AUTO(NOM_R), { amperios: cons }); consigna(cons, AUTO(NOM_R));
      }
    }
  }
  function arrancar(amp, quien) {
    orden('cargar', quien, { amperios: amp });
    consigna(amp, quien);
    cerradura(false, quien);
    estado(S.soc >= TOPE_SOC ? 'Waiting for car demand' : 'Charging');
  }

  /* ---------- Un minuto ---------- */
  function minuto(n, min) {
    if (M % 60 === 0) CL.forEach((k) => { horas[k][M / 60] = S.ac[k]; });
    for (const [cuando, que, km] of S.plan) {
      if (cuando !== min) continue;
      if (que === 'sale' && S.casa) {
        desenchufar();
        S.casa = false;
        S.soc = km === null ? 50 : Math.max(12, S.soc - km * KM_PCT);
        if (n < N_HOY) ponerModo('Solar + red', PERSONA);
      } else if (que === 'vuelve') S.casa = true;
      else if (que === 'corte') { S.corte = true; estado('unavailable'); }
      else if (que === 'enchufa') {
        if (n < N_HOY && S.casa && !conectado()) ponerModo(min > 1000 && S.soc < 38 ? 'Carga rápida' : 'Solar + red', PERSONA);
        enchufar();
      }
    }
    serie.sol[M] = fv(n, min);
    serie.casa[M] = casa(n, min);
    const c = calcular(M);
    serie.coche[M] = S.st === 'Charging' ? r2(S.A * KW_A * c.f) : 0;
    serie.cons[M] = S.A;
    serie.obj[M] = c.obj;
    serie.exc[M] = c.e;
    const f = flujo(M);
    CL.forEach((k) => { S.ac[k] += f[k] / 60; });
    if (S.corte) poner('dec', 'sin_datos'); else gestionar(c, decidir(c, f.imp));
    if (f.coche) {
      S.soc += (f.coche / 60) * 0.92 / KWH_BAT * 100;
      if (S.soc >= TOPE_SOC && S.st === 'Charging') estado('Waiting for car demand');
    }
  }
  // Simula hasta que «ahora» sea t. El minuto en curso ya tiene potencia, pero aún no suma energía.
  function avanzar(t) {
    const fin = Math.min(mDe(t), CAP - 1);
    let n = -1; let t0 = 0; let t1 = 0;
    while (M < fin) {
      M += 1;
      const x = tDe(M);
      if (x >= t1 || n < 0) { n = nDia(x); t0 = dia0(n); t1 = dia0(n + 1); S.plan = plan(n); }
      if (x === HOY) { S.plan = plan(n); foto = null; foto = JSON.stringify(S); }
      minuto(n, (x - t0) / MIN);
    }
    T = tDe(M);
    real0 = performance.now();
  }

  let foto = null; // estado a las 00:00 de hoy: desde aquí se rehace el día al cambiar de escenario o de hora
  const T0 = INI - MIN;
  S = {
    aj: { ...AJUSTES }, st: 'Locked', stT: T0, lock: true, lockT: T0, A: 6, AT: T0, suf: false, sufT: T0, mix: false, mixT: T0,
    cabeB: true, cabeBT: T0, exced: false, excedT: T0, dec: 'esperando', decT: T0, gT: T0, rT: T0, uo: null, casa: true, soc: 60,
    ses: null, cargas: [], plan: [], ac: Object.fromEntries(CL.map((k) => [k, 0])),
  };
  M = -1;

  function rehacer(min, ajustes) {
    S = JSON.parse(foto);
    S.aj = { ...S.aj, ...ajustes };
    S.plan = plan(N_HOY);
    eventos = eventos.filter((x) => x.t < HOY);
    M = mDe(HOY);
    minuto(N_HOY, 0);
    avanzar(HOY + min * MIN);
  }
  function escenario(k) {
    esc = ESCENARIOS[k] ? k : 'soleado';
    rehacer(ESCENARIOS[esc].min, { ...AJUSTES, modo: ESCENARIOS[esc].modo });
  }
  function irA(min) {
    if (HOY + min * MIN > tDe(M)) avanzar(HOY + min * MIN);
    else rehacer(min, S.aj);
  }

  /* ---------- Órdenes de una persona ---------- */
  function servicio(dominio, srv, d) {
    if (S.corte && (dominio === 'script' || ['number', 'lock', 'select'].includes(dominio))) throw new Error('el cargador no responde');
    const a = S.aj;
    const id = d.entity_id || `${dominio}.${srv}`;
    const NUM = {
      'input_number.cargador_corriente_maxima': 'imax', 'input_number.cargador_compra_maxima_red': 'compra', 'input_number.cargador_reserva': 'reserva',
      'input_number.cargador_histeresis': 'hist', 'input_number.cargador_estabilizacion': 'estab', 'input_number.cargador_umbral_mixto': 'uOn',
      'input_number.cargador_umbral_mixto_parada': 'uOff', 'input_number.cargador_corriente_manual': 'manual', 'input_number.cargador_precio_red': 'precio',
    };
    const BOOL = {
      'input_boolean.cargador_ordenes': 'ordenes', 'input_boolean.cargador_avisos_silenciar': 'silenciar',
      'automation.cargador_regular_la_corriente_con_el_excedente': 'regulador', 'automation.cargador_arrancar_parar_y_bloquear': 'gestor',
      'automation.cargador_aplicar_el_modo_elegido': 'autoModo',
    };
    const c = () => calcular(M);
    const fijar = (amp, quien) => { if (S.A !== amp) { orden('consigna', quien, { amperios: amp }); consigna(amp, quien); } };
    const script = (n) => {
      evento(`script.${n}`, 'on', PERSONA);
      const quien = { context_event_type: 'script_started', context_name: n.replace('cargador_', '').replace(/_/g, ' ') };
      if (n === 'cargador_pausar') {
        ponerModo('Manual', PERSONA);
        if (S.st === 'Charging') { orden('parar', quien); estado('Paused'); }
      } else if (n === 'cargador_reanudar') {
        ponerModo('Manual', PERSONA);
        if (['Paused', 'Locked, car connected'].includes(S.st)) arrancar(a.ordenes ? Math.max(6, c().obj) : S.A, quien);
      } else if (n === 'cargador_carga_rapida' && a.modo === 'Carga rápida' && a.ordenes) {
        const amp = Math.max(6, c().obj);
        if (S.st === 'Paused' && S.cabeB) arrancar(amp, quien); else fijar(amp, quien);
      } else if (n === 'cargador_preparar_solar' && ['Excedente solar', 'Solar + red'].includes(a.modo) && a.ordenes) fijar(6, quien);
      else if (n === 'cargador_aplicar_manual' && a.modo === 'Manual' && a.ordenes) fijar(Math.max(6, c().obj), quien);
    };
    if (dominio === 'script') script(srv === 'turn_on' ? id.slice(7) : srv);
    else if (id === 'input_select.cargador_modo') {
      ponerModo(d.option, PERSONA);
      if (a.autoModo && !S.corte) script({ 'Carga rápida': 'cargador_carga_rapida', Manual: 'cargador_aplicar_manual' }[d.option] || 'cargador_preparar_solar');
    } else if (id === 'input_select.cargador_fases') a.fases = d.option;
    else if (NUM[id]) { a[NUM[id]] = Number(d.value); if (NUM[id] === 'manual' && !S.corte) script('cargador_aplicar_manual'); }
    else if (BOOL[id]) {
      a[BOOL[id]] = srv === 'toggle' ? !a[BOOL[id]] : srv === 'turn_on';
      evento(id, a[BOOL[id]] ? 'on' : 'off', PERSONA);
    } else if (id === 'number.ev_charger_max_current') consigna(Number(d.value), PERSONA);
    else if (id === 'select.ev_charger_solar_mode') a.eco = d.option;
    else if (id === 'lock.ev_charger') {
      const cerrar = srv === 'lock';
      cerradura(cerrar, PERSONA);
      if (cerrar && conectado()) estado('Locked, car connected');
      else if (cerrar) estado('Locked');
      else if (S.st === 'Locked, car connected') estado('Paused');
      else if (S.st === 'Locked') estado('Ready');
    } else return false;
    avanzar(tDe(M + 1)); // el efecto se ve en el momento
    return true;
  }

  avanzar(HOY + ESCENARIOS.soleado.min * MIN);

  window.SIM = {
    HOY, INI, MIN, HORA, TICK_MS, ESCENARIOS, N_INI, D0,
    nDia, dia0, minDia, solDe, altura, nubes, base, radiacion, fv, lluviaH, lluviaDia, temperatura, humedad, viento, suelo, sueloHumedad, cielo, ruido,
    serie, flujo, acum, sesion, conectado, kmDe, calcular: () => calcular(M), mDe, tDe, KWH_BAT, TOPE_SOC,
    get S() { return S; }, get M() { return M; }, get T() { return T; }, get esc() { return esc; }, get eventos() { return eventos; },
    tic: () => avanzar(tDe(M + 1)), escenario, irA, servicio,
  };
})();
