const VERSION = '1.6.0';

const C = {
  sol: '#E9A936',
  red: '#3478D4',
  venta: '#269B6B',
  casa: '#718092',
  coche: '#E07B39',
  mal: '#D95757',
  ac: '#B7791F',
  sin: '#A0A7B1',
};

const PF_NODOS = [
  { k: 'solar', x: 160, y: 56, icon: 'mdi:white-balance-sunny', c: C.sol, lab: 'Solar · medida', more: 'fv', arriba: true },
  { k: 'red', x: 44, y: 140, icon: 'mdi:transmission-tower', c: C.casa, lab: 'Red', more: 'red_signo' },
  { k: 'casa', x: 276, y: 140, icon: 'mdi:home-lightning-bolt', c: 'var(--primary-text-color)', lab: 'Casa sin coche (calc.)', more: 'cargas' },
  { k: 'coche', x: 160, y: 206, icon: 'mdi:car-electric', c: C.coche, lab: 'Coche · medido', more: null },
];
const PF_FLUJOS = [
  { k: 'sr', d: 'M 148 88 Q 148 132 76 132', c: C.venta, calc: false },
  { k: 'sh', d: 'M 172 88 Q 172 132 244 132', c: C.sol, calc: true },
  { k: 'sc', d: 'M 160 88 L 160 174', c: C.sol, calc: true },
  { k: 'rh', d: 'M 76 148 L 244 148', c: C.red, calc: true },
  { k: 'rc', d: 'M 66 163 Q 80 206 128 206', c: C.red, calc: true },
];
const PF_MIN = 0.02;
const pfDur = (kw) => (kw >= 3 ? '1.2s' : kw >= 1.5 ? '2s' : kw >= 0.5 ? '3s' : '4.5s');

const SIN_DATO = ['unknown', 'unavailable', 'none', ''];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const KS = ['fv', 'imp', 'exp', 'cg', 'cs', 'cr', 'cw', 'cost', 'comp'];

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const fmt = (v, dec = 1) =>
  v === null || v === undefined || !Number.isFinite(v)
    ? '—'
    : new Intl.NumberFormat('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec, signDisplay: 'negative' }).format(v);

const nf = (v) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const x = parseFloat(v);
  return Number.isFinite(x) ? x : null;
};

const fecha = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};

const hace = (d) => {
  if (!d) return '—';
  const s = Math.max(0, Math.round((Date.now() - d.getTime()) / 1000));
  if (s < 90) return `${s} s`;
  if (s < 7200) return `${Math.round(s / 60)} min`;
  if (s < 172800) return `${Math.round(s / 3600)} h`;
  return `${Math.round(s / 86400)} días`;
};

const hm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dia0 = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const masDias = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const fd = (k) => { const d = new Date(`${k}T12:00:00`); return `${DIAS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}`; };
const totales = (t, n) => ({ ...t, n, cons: Math.max(0, t.imp + t.fv - t.exp), auto: Math.max(0, t.fv - t.exp) });
const pct = (a, b) => (a !== null && a !== undefined && b !== null && b !== undefined && b > 0 ? (a / b) * 100 : null);
const kwh = (v) => `${fmt(v, v !== null && v !== undefined && Math.abs(v) >= 100 ? 0 : 1)}<small> kWh</small>`;
const euros = (v) => `${fmt(v, 2)}<small> €</small>`;

const delta = (a, b, alReves = false) => {
  if (a === null || a === undefined || b === null || b === undefined || b < 0.05) return '';
  const d = ((a - b) / b) * 100;
  if (Math.abs(d) < 0.5) return '<span class="dl0">= igual</span>';
  const bueno = alReves ? d < 0 : d > 0;
  return `<span class="${bueno ? 'dlok' : 'dlmal'}">${d > 0 ? '▲' : '▼'} ${fmt(Math.abs(d), 0)} %</span>`;
};
const deltaPts = (a, b) => {
  if (a === null || b === null) return '';
  const d = a - b;
  if (Math.abs(d) < 0.5) return '<span class="dl0">= igual</span>';
  return `<span class="${d > 0 ? 'dlok' : 'dlmal'}">${d > 0 ? '▲' : '▼'} ${fmt(Math.abs(d), 0)} pt</span>`;
};
const etiqueta = (tipo) => {
  const t = { med: ['Medido', C.venta], calc: ['Calculado', C.red], est: ['Estimado', C.coche], ha: ['Panel Energía', C.casa], sig: ['Calculado por el inversor', C.ac], rec: ['Incluye datos reconstruidos', C.mal] }[tipo];
  return `<span class="tag" style="--c:${t[1]}">${t[0]}</span>`;
};

const TIPOS_EST = {
  reconstruido: { l: 'Reparto horario estimado', t: 'Horas reconstruidas: el total del día es el de la app del inversor; su reparto por horas es ESTIMADO (uniforme).' },
  desplazado: { l: 'Horas desplazadas', t: 'Contadores parados: la energía de varias horas aparece de golpe en una sola. El total del día es el real; el reparto por horas, no.' },
  hueco: { l: 'Hueco sin corregir', t: 'Hueco de datos: la energía del hueco cae en otro día, así que los totales diarios de este tramo NO son los reales.' },
};
const EST_RECT = ` fill-opacity="0.35" stroke="${C.mal}" stroke-width="1" stroke-dasharray="2 2" vector-effect="non-scaling-stroke"`;
const EST_LEY = `<span class="est" style="--c:${C.mal}">Reconstruido o desplazado (no es la curva medida)</span>`;
const SIN_CONSUMO = 'Sin consumo registrado: posibles contadores parados (detectado, no declarado)';
const UMBRAL_PARADA = 0.005;
const NOTA_COCHE = 'Total del coche: energía añadida MEDIDA por el Wallbox (su contador, el mismo que usa el panel Energía), cuando hay estadística en todos los días del periodo; el reparto sol/red es CALCULADO con la proporción de las integrales de HA del mismo periodo. Sin esa estadística se usa la integral de HA de la potencia del Wallbox (estimada unos minutos tras cada orden). El contador del Wallbox llega por la nube con retraso, así que el final de una sesión puede caer en la hora o el día siguiente y la cifra puede diferir algo del historial del Cargador, que ajusta cada sesión a ese contador. No se aplica ningún factor de corrección.';
const INTEGRA_MAX_MS = 120000;

class HaEnergySolarCard extends HTMLElement {
  static getStubConfig() {
    return { entities: {} };
  }

  setConfig(config) {
    if (!config || typeof config !== 'object') throw new Error('HA Energy Solar: configuración no válida');
    if (!config.entities || typeof config.entities !== 'object') throw new Error('HA Energy Solar: falta «entities»');
    if (!config.entities.fv) throw new Error('HA Energy Solar: falta «entities.fv»');
    this._config = config;
    this._e = { ...config.entities };
    const vista = config.vista || 'ahora';
    if (!['ahora', 'historico', 'inversor'].includes(vista)) throw new Error('HA Energy Solar: «vista» debe ser ahora, historico o inversor');
    this._tab = vista;
    this._cab = config.cabecera !== false;
    this._est = (Array.isArray(config.periodos_estimados) ? config.periodos_estimados : [])
      .map((x) => ({ ini: new Date(x && x.desde), fin: new Date(x && x.hasta), tipo: TIPOS_EST[x && x.tipo] ? x.tipo : 'reconstruido', nota: x && x.nota ? String(x.nota) : '' }))
      .filter((x) => !isNaN(x.ini) && !isNaN(x.fin) && x.fin > x.ini);
    this._span = this._span || 12;
    this._per = this._per || { tipo: 'mes', off: 0 };
    this._ro = {};
    this._refs = null;
    this._slots = null;
    this._charts = {};
    if (!this.shadowRoot) {
      this.attachShadow({ mode: 'open' });
      const r = this.shadowRoot;
      r.innerHTML = `<style>${CSS}</style><ha-card><div class="raiz"></div></ha-card>`;
      this._raiz = r.querySelector('.raiz');
      r.addEventListener('click', (ev) => this._onTap(ev));
      r.addEventListener('keydown', (ev) => {
        const t = ev.composedPath()[0];
        if ((ev.key === 'Enter' || ev.key === ' ') && !(t && t.tagName === 'BUTTON')) this._onTap(ev);
      });
      r.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse') this._leerGrafica(ev); });
      r.addEventListener('pointerdown', () => { this._dedo = true; });
      const suelta = () => {
        this._dedo = false;
        if (this._debe) setTimeout(() => this._render(), 60);
      };
      r.addEventListener('pointerup', suelta);
      r.addEventListener('change', (ev) => {
        const t = ev.composedPath()[0];
        if (t && t.dataset && t.dataset.act === 'fecha' && t.value) this._abrirDia(t.value);
      });
      r.addEventListener('pointercancel', suelta);
    }
    this._render();
  }

  set hass(hass) {
    const primera = !this._hass;
    this._hass = hass;
    if (primera) this._leerTodo();
    const refs = Object.values(this._e).map((id) => hass.states[id]);
    if (this._refs && refs.length === this._refs.length && refs.every((r, i) => r === this._refs[i])) return;
    this._refs = refs;
    this._pedir();
  }

  connectedCallback() {
    clearInterval(this._timer);
    this._timer = setInterval(() => {
      this._tick = (this._tick || 0) + 1;
      if (this._tick % 8 === 0 && this._tab !== 'historico') this._leerHistoria();
      if (this._tick % 40 === 0 && this._tab !== 'inversor') this._leerEstadisticas();
      if (this._tick % 120 === 0 && this._tab === 'ahora') this._leerPrevision();
      this._pedir();
    }, 15000);
    if (this._hass) this._leerTodo();
  }

  async _leerTodo() {
    if (this._tab !== 'historico') this._leerHistoria();
    if (this._tab === 'ahora') this._leerPrevision();
    if (this._tab !== 'inversor') {
      await this._leerPrefs();
      this._leerEstadisticas();
    }
  }

  disconnectedCallback() {
    clearInterval(this._timer);
  }

  getCardSize() {
    return 14;
  }

  getGridOptions() {
    return { columns: 'full' };
  }

  _pedir() {
    if (this._dedo || this._espera) { this._debe = true; return; }
    this._render();
    this._espera = setTimeout(() => {
      this._espera = null;
      if (this._debe) this._pedir();
    }, 1500);
  }

  _st(k) {
    const id = this._e[k];
    return id && this._hass ? this._hass.states[id] : undefined;
  }

  _v(k) {
    const s = this._st(k);
    return s && !SIN_DATO.includes(String(s.state).toLowerCase()) ? s.state : null;
  }

  _n(k) {
    return nf(this._v(k));
  }

  _kwh(k) {
    const v = this._n(k);
    if (v === null) return null;
    const u = this._st(k).attributes.unit_of_measurement;
    return u === 'MWh' ? v * 1000 : u === 'Wh' ? v / 1000 : v;
  }

  _cargas() {
    const v = this._n('cargas');
    return v !== null && v >= 0 ? v : null;
  }

  _casaSinCoche(w, balance) {
    const cg = this._cargas();
    const base = cg !== null ? cg : balance;
    return base !== null && base !== undefined && w !== null && w !== undefined ? Math.max(0, base - w) : null;
  }

  _txt(k) {
    const s = this._st(k);
    if (!s || this._v(k) === null) return null;
    return this._hass.formatEntityState ? this._hass.formatEntityState(s) : s.state;
  }

  _tap(key) {
    return this._e[key] ? ` data-more="${esc(key)}" role="button" tabindex="0"` : '';
  }

  async _leerHistoria() {
    const claves = ['fv_1min', 'compra_1min', 'venta_1min', 'cargas_1min', 'coche', 'ac_1min', 'temp_1min', 'radiacion'].filter((k) => this._e[k]);
    if (!claves.length || !this._hass || this._leyendoH) return;
    this._leyendoH = true;
    try {
      const fin = Date.now();
      const ini = fin - 24 * 3600000;
      const r = await this._hass.callWS({
        type: 'history/history_during_period',
        start_time: new Date(ini).toISOString(),
        end_time: new Date(fin).toISOString(),
        entity_ids: claves.map((k) => this._e[k]),
        minimal_response: true,
        no_attributes: true,
        significant_changes_only: false,
      });
      const h = { ini, fin };
      claves.forEach((k) => {
        h[k] = ((r && r[this._e[k]]) || [])
          .map((x) => ({ v: parseFloat(x.s), t: (x.lu || x.lc || 0) * 1000 }))
          .filter((x) => x.t > 0)
          .map((x) => ({ v: Number.isFinite(x.v) ? x.v : null, t: Math.max(x.t, ini) }));
      });
      this._hist = h;
    } catch (e) {
      this._hist = { error: true };
    } finally {
      this._leyendoH = false;
      this._pedir();
    }
  }

  async _leerPrefs() {
    if (!this._hass || this._en !== undefined) return;
    try {
      const [p, info] = await Promise.all([
        this._hass.callWS({ type: 'energy/get_prefs' }),
        this._hass.callWS({ type: 'energy/info' }).catch(() => ({})),
      ]);
      const cs = (info && info.cost_sensors) || {};
      const en = { cost: null, comp: null, compCfg: { tipo: 'ninguna' }, costCfg: { tipo: 'ninguno' }, devices: [] };
      ((p && p.energy_sources) || []).filter((s) => s && s.type === 'grid').forEach((g) => {
        const desde = Array.isArray(g.flow_from) ? g.flow_from : g.stat_energy_from ? [g] : [];
        const hacia = Array.isArray(g.flow_to) ? g.flow_to : g.stat_energy_to ? [g] : [];
        desde.filter((f) => f.stat_energy_from === this._e.imp_total).forEach((f) => {
          en.cost = f.stat_cost || cs[f.stat_energy_from] || null;
          en.costCfg = f.entity_energy_price ? { tipo: 'entidad' } : nf(f.number_energy_price) !== null ? { tipo: 'fijo', v: nf(f.number_energy_price) } : f.stat_cost ? { tipo: 'estadistica' } : { tipo: 'ninguno' };
        });
        hacia.filter((f) => f.stat_energy_to === this._e.exp_total).forEach((f) => {
          const fijo = nf(f.number_energy_price);
          en.compCfg = f.entity_energy_price ? { tipo: 'entidad' } : fijo !== null ? { tipo: 'fijo', v: fijo } : f.stat_compensation ? { tipo: 'estadistica' } : { tipo: 'ninguna' };
          en.comp = en.compCfg.tipo === 'ninguna' ? null : f.stat_compensation || cs[f.stat_energy_to] || null;
        });
      });
      en.devices = ((p && p.device_consumption) || []).filter((d) => d && d.stat_consumption)
        .map((d) => ({ id: d.stat_consumption, nombre: d.name || d.stat_consumption, dentro: d.included_in_stat || null }));
      this._en = en;
    } catch (e) {
      this._en = null;
    }
  }

  _idsStats() {
    const en = this._en || {};
    const ids = { fv: this._e.fv_total, imp: this._e.imp_total, exp: this._e.exp_total, cg: this._e.cargas_total, cs: this._e.coche_solar_total, cr: this._e.coche_red_total, cw: this._e.coche_wallbox_total, cost: en.cost, comp: en.comp };
    (en.devices || []).forEach((d, i) => { ids[`dev${i}`] = d.id; });
    return ids;
  }

  _pideStats(period, ini, fin = new Date()) {
    return this._hass.callWS({
      type: 'recorder/statistics_during_period',
      start_time: ini.toISOString(),
      end_time: fin.toISOString(),
      statistic_ids: [...new Set(Object.values(this._idsStats()).filter(Boolean))],
      period,
      types: ['change'],
      units: { energy: 'kWh' },
    });
  }

  _mapaStats(r, clave) {
    const out = {};
    Object.entries(this._idsStats()).forEach(([k, id]) => {
      (r && id && r[id] ? r[id] : []).forEach((x) => {
        const d = fecha(x.start);
        const c = nf(x.change);
        if (!d || c === null) return;
        const key = clave(d);
        out[key] = out[key] || {};
        out[key][k] = (out[key][k] || 0) + c;
      });
    });
    return out;
  }

  async _leerEstadisticas() {
    if (!this._e.fv_total || !this._hass || this._leyendoS) return;
    this._leyendoS = true;
    try {
      const hoy = dia0(new Date());
      const [rh, rd] = await Promise.all([
        this._pideStats('hour', masDias(hoy, -1)),
        this._pideStats('day', new Date(hoy.getFullYear() - 2, 0, 1)),
      ]);
      let hasta = null;
      ((rh && rh[this._e.fv_total]) || []).forEach((x) => {
        const f = fecha(x.end) || (fecha(x.start) ? new Date(fecha(x.start).getTime() + 3600000) : null);
        if (f && (!hasta || f > hasta)) hasta = f;
      });
      this._stats = {
        horas: this._mapaStats(rh, (d) => `${ymd(d)} ${d.getHours()}`),
        dias: this._mapaStats(rd, ymd),
        hasta,
        leido: new Date(),
      };
    } catch (e) {
      this._stats = { error: true };
    } finally {
      this._leyendoS = false;
      this._pedir();
    }
  }

  _horasDia(k) {
    const s = this._stats;
    const hoy = dia0(new Date());
    if ((k === ymd(hoy) || k === ymd(masDias(hoy, -1))) && s && !s.error) {
      const out = {};
      for (let h = 0; h < 24; h += 1) if (s.horas[`${k} ${h}`]) out[h] = s.horas[`${k} ${h}`];
      return out;
    }
    this._hd = this._hd || {};
    const x = this._hd[k];
    if (x) return x.cargando ? null : x.error ? { error: true } : x.horas;
    this._leerHorasDia(k);
    return null;
  }

  async _leerHorasDia(k) {
    if (!this._hass || !this._e.fv_total) return;
    this._hd[k] = { cargando: true };
    try {
      const d0 = new Date(`${k}T00:00:00`);
      const r = await this._pideStats('hour', d0, masDias(d0, 1));
      this._hd[k] = { horas: this._mapaStats(r, (d) => d.getHours()) };
    } catch (e) {
      this._hd[k] = { error: true };
    } finally {
      this._pedir();
    }
  }

  _diaCompleto(k) {
    const d0 = new Date(`${k}T00:00:00`);
    if (this._estRango(d0, masDias(d0, 1)).some((x) => x.tipo === 'hueco')) return false;
    const h = this._horasDia(k);
    if (!h) return null;
    if (h.error) return false;
    const esperadas = Math.round((masDias(d0, 1) - d0) / 3600000);
    const hs = Object.keys(h).map(Number).filter((x) => h[x].fv !== undefined).sort((a, b) => a - b);
    if (hs.length < esperadas) return false;
    const parada = (x) => !x || (x.fv || 0) + (x.imp || 0) - (x.exp || 0) <= UMBRAL_PARADA;
    if (parada(h[hs[0]]) || parada(h[hs[hs.length - 1]])) return false;
    const kp = ymd(masDias(d0, -1));
    const hp = this._horasDia(kp);
    if (hp === null) return null;
    if (!hp.error) {
      const ult = Object.keys(hp).map(Number).sort((a, b) => b - a)[0];
      if (ult !== undefined && parada(hp[ult])) return false;
    }
    return true;
  }

  _estRango(ini, fin) {
    return (this._est || []).filter((x) => x.ini < fin && x.fin > ini);
  }

  _estHoras(k) {
    const out = new Map();
    const d0 = new Date(`${k}T00:00:00`);
    if (!this._estRango(d0, masDias(d0, 1)).length) return out;
    for (let h = 0; h < 24; h += 1) {
      const a = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate(), h);
      const b = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate(), h + 1);
      const x = this._estRango(a, b)[0];
      if (x) out.set(h, x);
    }
    return out;
  }

  _estDiaTxt(k) {
    const d0 = new Date(`${k}T00:00:00`);
    const l = this._estRango(d0, masDias(d0, 1));
    return [...new Set(l.map((x) => TIPOS_EST[x.tipo].l))].join(' · ');
  }

  _estHueco(k) {
    const d0 = new Date(`${k}T00:00:00`);
    return this._estRango(d0, masDias(d0, 1)).some((x) => x.tipo === 'hueco');
  }

  _estLista(l) {
    const f = (d) => `${d.getDate()}/${d.getMonth() + 1} ${hm(d)}`;
    return l.map((x) => `<li><b>${f(x.ini)} → ${f(x.fin)}</b> · ${TIPOS_EST[x.tipo].l}: ${TIPOS_EST[x.tipo].t}${x.nota ? ` ${esc(x.nota)}` : ''}</li>`).join('');
  }

  _suma(desde, hasta, extra = null) {
    const s = this._stats;
    if (!s || s.error) return null;
    const t = { fv: 0, imp: 0, exp: 0 };
    const dias = {};
    let n = 0;
    const suma = (x) => {
      KS.concat(Object.keys(x).filter((k) => k.startsWith('dev'))).forEach((k) => {
        if (x[k] === undefined) return;
        t[k] = (t[k] || 0) + x[k];
        dias[k] = (dias[k] || 0) + 1;
      });
    };
    for (let d = new Date(desde); d < hasta; d = masDias(d, 1)) {
      const x = s.dias[ymd(d)];
      if (!x || (x.fv === undefined && x.imp === undefined && x.exp === undefined)) continue;
      n += 1;
      suma(x);
    }
    if (extra && Object.keys(extra).length) { suma(extra); n += 1; }
    if (!n) return null;
    return { ...totales(t, n), dias };
  }

  _sumaHoras(horas, hasta) {
    if (!horas || horas.error) return null;
    const t = {};
    let hay = false;
    for (let h = 0; h < hasta; h += 1) {
      const x = horas[h];
      if (!x) continue;
      hay = true;
      Object.entries(x).forEach(([k, v]) => { t[k] = (t[k] || 0) + v; });
    }
    return hay ? t : null;
  }

  async _leerPrevision() {
    if (!this._hass || this._leyendoP) return;
    this._leyendoP = true;
    try {
      const r = await this._hass.callWS({ type: 'energy/solar_forecast' });
      const horas = {};
      let hay = false;
      Object.values(r || {}).forEach((ent) => {
        Object.entries((ent && ent.wh_hours) || {}).forEach(([iso, wh]) => {
          const d = fecha(iso); const v = nf(wh);
          if (!d || v === null) return;
          hay = true;
          const k = `${ymd(d)} ${d.getHours()}`;
          horas[k] = (horas[k] || 0) + v / 1000;
        });
      });
      this._prev = hay ? { horas } : null;
    } catch (e) {
      this._prev = null;
    } finally {
      this._leyendoP = false;
      this._pedir();
    }
  }

  _prevDia(d, clave) {
    const e = this._kwh(clave);
    if (e !== null) return e;
    if (!this._prev) return null;
    let t = 0; let hay = false;
    for (let h = 0; h < 24; h += 1) {
      const v = this._prev.horas[`${ymd(d)} ${h}`];
      if (v !== undefined) { t += v; hay = true; }
    }
    return hay ? t : null;
  }

  _integra(k, desde) {
    const l = this._hist && this._hist[k];
    if (!l || !l.length) return null;
    const ahora = Date.now();
    let tot = 0; let hay = false;
    for (let i = 0; i < l.length; i += 1) {
      const t0 = Math.max(l[i].t, desde);
      const t1 = Math.min(i + 1 < l.length ? l[i + 1].t : ahora, ahora, l[i].t + INTEGRA_MAX_MS);
      if (t1 <= t0 || l[i].v === null || l[i].v < 0) continue;
      tot += l[i].v * ((t1 - t0) / 3600000);
      hay = true;
    }
    return hay ? tot : null;
  }

  _diaSolar() {
    const l = this._hist && this._hist.fv_1min;
    if (!l || !l.length) return null;
    const m0 = dia0(new Date()).getTime();
    let pico = null; let tp = null; let ini = null; let fin = null;
    l.forEach((p) => {
      if (p.t < m0 || p.v === null) return;
      if (pico === null || p.v > pico) { pico = p.v; tp = p.t; }
      if (p.v >= 0.05) { if (ini === null) ini = p.t; fin = p.t; }
    });
    const fvAhora = this._n('fv');
    return { pico, tp: tp ? new Date(tp) : null, ini: ini ? new Date(ini) : null, fin: fin ? new Date(fin) : null, sigue: fvAhora !== null && fvAhora >= 0.05 };
  }

  _mediaDias(n) {
    const s = this._stats;
    if (!s || s.error) return null;
    const hoy = dia0(new Date());
    let t = 0; let c = 0;
    for (let i = 1; i <= n; i += 1) {
      const x = s.dias[ymd(masDias(hoy, -i))];
      if (x && x.fv !== undefined) { t += x.fv; c += 1; }
    }
    return c >= 3 ? { media: t / c, dias: c } : null;
  }

  _records() {
    const s = this._stats;
    if (!s || s.error) return null;
    const hoyK = ymd(new Date());
    const dias = Object.entries(s.dias).filter(([k, x]) => k !== hoyK && x.fv !== undefined && x.imp !== undefined && x.exp !== undefined);
    if (!dias.length) return null;
    const primero = Object.keys(s.dias).sort()[0];
    const elige = (orden) => {
      const lista = [...dias].sort(orden).slice(0, 6);
      const saltados = [];
      for (const [k, x] of lista) {
        const ok = this._diaCompleto(k);
        if (ok === null) return { leyendo: true };
        if (ok) return { k, x, saltados };
        saltados.push(k);
      }
      return { saltados, nada: true };
    };
    const meses = {};
    Object.entries(s.dias).forEach(([k, x]) => {
      if (x.fv === undefined) return;
      const m = k.slice(0, 7);
      meses[m] = meses[m] || { v: 0, n: 0 };
      meses[m].v += x.fv; meses[m].n += 1;
    });
    let mes = null;
    Object.entries(meses).forEach(([k, v]) => { if (!mes || v.v > mes.v) mes = { k, v: v.v, n: v.n }; });
    return {
      primero,
      dia: elige((a, b) => b[1].fv - a[1].fv),
      venta: elige((a, b) => b[1].exp - a[1].exp),
      compraMin: elige((a, b) => a[1].imp - b[1].imp),
      mes,
      mesActual: hoyK.slice(0, 7),
    };
  }

  _dinero(auto, imp) {
    const p = this._n('precio');
    if (p === null) return null;
    return { p, ahorro: auto !== null && auto !== undefined ? auto * p : null, coste: imp !== null && imp !== undefined ? imp * p : null };
  }

  _precioHATxt() {
    const c = this._en && this._en.costCfg;
    if (c && c.tipo === 'fijo') return `${fmt(c.v, 3)} €/kWh fijos del panel Energía`;
    if (c && c.tipo === 'entidad') return 'precio por entidad del panel Energía, el vigente en cada hora';
    return 'precio del panel Energía en cada hora';
  }

  _compensacion(t) {
    const en = this._en;
    if (!t) return null;
    if (en && en.comp && t.dias && t.dias.comp) return { v: t.comp, txt: 'según el panel Energía', tipo: 'ha' };
    if (en && en.compCfg.tipo === 'fijo') return { v: t.exp * en.compCfg.v, txt: `${fmt(en.compCfg.v, 3)} €/kWh del panel Energía`, tipo: 'calc' };
    if (en && en.compCfg.tipo === 'ninguna') return { v: 0, txt: 'el panel Energía no contabiliza compensación', tipo: 'ha' };
    if (en && en.compCfg.tipo === 'entidad') return null;
    return { v: 0, txt: 'venta a 0 € (sin compensación configurada)', tipo: 'calc' };
  }

  _onTap(ev) {
    const el = ev.composedPath().find((n) => n.dataset && (n.dataset.more || n.dataset.act || n.dataset.ch));
    if (!el) return;
    if (el.dataset.ch) { this._leerGrafica(ev); return; }
    ev.preventDefault();
    if (el.dataset.more) {
      const entityId = this._e[el.dataset.more];
      if (entityId) this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId }, bubbles: true, composed: true }));
      return;
    }
    const { act, arg } = el.dataset;
    if (act === 'span') { this._span = Number(arg); delete this._ro.curva; this._render(); }
    else if (act === 'cmp') { this._cmp = arg; this._render(); }
    else if (act === 'per') { this._per = { tipo: arg, off: 0 }; delete this._ro.periodo; this._render(); }
    else if (act === 'ant') { this._per = { ...this._per, off: this._per.off - 1 }; delete this._ro.periodo; this._render(); }
    else if (act === 'sig') { this._per = { ...this._per, off: Math.min(0, this._per.off + 1) }; delete this._ro.periodo; this._render(); }
    else if (act === 'dia') this._abrirDia(arg);
    else if (act === 'ir') this._navegar(arg);
  }

  _abrirDia(k) {
    const d = new Date(`${k}T00:00:00`);
    if (Number.isNaN(d.getTime())) return;
    const hoy = dia0(new Date());
    const limite = new Date(hoy.getFullYear() - 2, 0, 1);
    if (d > hoy || d < limite) return;
    this._per = { tipo: 'dia', off: Math.round((dia0(d) - hoy) / 86400000) };
    delete this._ro.periodo;
    this._render();
    const sel = this.shadowRoot && this.shadowRoot.querySelector('.slot[data-k="periodo"]');
    if (sel && sel.scrollIntoView) sel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  _navegar(path) {
    if (!path) return;
    window.history.pushState(null, '', path);
    window.dispatchEvent(new CustomEvent('location-changed', { bubbles: true, composed: true }));
  }

  _leerGrafica(ev) {
    const camino = ev.composedPath();
    if (camino.some((n) => n.classList && n.classList.contains('ro'))) return;
    const ch = camino.find((n) => n.dataset && n.dataset.ch);
    if (!ch) return;
    const meta = this._charts[ch.dataset.ch];
    const svg = ch.querySelector('svg');
    if (!meta || !svg || !meta.n) return;
    const r = svg.getBoundingClientRect();
    if (!r.width) return;
    const f = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
    const i = Math.min(meta.n - 1, Math.max(0, Math.floor(f * meta.n)));
    if (this._ro[ch.dataset.ch] === i) return;
    this._ro[ch.dataset.ch] = i;
    const ro = ch.querySelector('.ro');
    const cur = ch.querySelector('.cur');
    if (ro) ro.innerHTML = meta.txt(i);
    if (cur) { cur.setAttribute('x', meta.x(i)); cur.setAttribute('width', meta.w); cur.style.display = ''; }
  }

  _ticks(W, Y, H, ymax, ymin, dec) {
    const vals = [ymax / 1.08, ymax / 2.16];
    if (ymin < 0) vals.push(ymin / 1.08);
    return {
      lin: vals.map((v) => `<line x1="0" x2="${W}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="gl"></line>`).join(''),
      lab: vals.map((v) => `<span class="yl" style="top:${((Y(v) / H) * 100).toFixed(1)}%">${v < 0 ? '−' : ''}${fmt(Math.abs(v), dec(Math.abs(v)))}</span>`).join(''),
    };
  }

  _lienzo(W, H, svg, lab) {
    return `<div class="gw" style="height:${Math.round(H * 1.35)}px"><svg class="graf" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img">${svg}</svg><div class="ax">${lab}</div></div>`;
  }

  _barras(id, buckets, { H = 120, etiquetas = null, lineas = [], unidad = 'kWh' } = {}) {
    const W = 320; const top = 8; const bot = 16;
    if (!buckets.length) return '<div class="vacio">Sin estadísticas en este periodo.</div>';
    const sumU = buckets.map((b) => b.up.reduce((a, x) => a + (x.v || 0), 0));
    const sumD = buckets.map((b) => (b.down || []).reduce((a, x) => a + (x.v || 0), 0));
    const ymax = Math.max(0.1, ...sumU, ...[].concat(...lineas.map((l) => l.vals.filter((v) => v !== null)))) * 1.08;
    const ymin = -Math.max(0, ...sumD) * 1.08;
    const Y = (v) => top + (1 - (v - ymin) / (ymax - ymin)) * (H - top - bot);
    const n = buckets.length;
    const bw = W / n;
    const g = Math.min(3, bw * 0.25);
    let barras = '';
    buckets.forEach((b, i) => {
      let acc = 0;
      b.up.forEach((x) => {
        if (!x.v) return;
        barras += `<rect x="${(i * bw + g / 2).toFixed(1)}" y="${Y(acc + x.v).toFixed(1)}" width="${(bw - g).toFixed(1)}" height="${(Y(acc) - Y(acc + x.v)).toFixed(1)}" fill="${x.c}" rx="1"${b.est ? EST_RECT : ''}></rect>`;
        acc += x.v;
      });
      acc = 0;
      (b.down || []).forEach((x) => {
        if (!x.v) return;
        barras += `<rect x="${(i * bw + g / 2).toFixed(1)}" y="${Y(-acc).toFixed(1)}" width="${(bw - g).toFixed(1)}" height="${(Y(-acc - x.v) - Y(-acc)).toFixed(1)}" fill="${x.c}" rx="1"${b.est ? EST_RECT : ''}></rect>`;
        acc += x.v;
      });
    });
    const ln = lineas.map((l) => {
      let d = ''; let pen = false;
      l.vals.forEach((v, i) => {
        if (v === null) { pen = false; return; }
        d += `${pen ? 'L' : 'M'} ${((i + 0.5) * bw).toFixed(1)} ${Y(v).toFixed(1)} `; pen = true;
      });
      return `<path d="${d}" fill="none" stroke="${l.c}" stroke-width="1.6" stroke-dasharray="3 2" vector-effect="non-scaling-stroke"></path>`;
    }).join('');
    const ticks = this._ticks(W, Y, H, ymax, ymin, (v) => (v >= 10 ? 0 : 1));
    const labs = (etiquetas || []).map(([i, t]) => `<span class="xl xc" style="left:${(((i + 0.5) * bw) / W * 100).toFixed(1)}%">${esc(t)}</span>`).join('');
    this._charts[id] = { n, w: bw.toFixed(1), x: (i) => (i * bw).toFixed(1), txt: (i) => buckets[i].txt };
    const sel = this._ro[id];
    const okSel = sel !== undefined && sel < n;
    return `<div class="ch" data-ch="${id}">
      ${this._lienzo(W, H, `${ticks.lin}<rect class="cur" y="0" height="${H - bot}" x="${okSel ? (sel * bw).toFixed(1) : 0}" width="${bw.toFixed(1)}" style="${okSel ? '' : 'display:none'}"></rect>
        ${barras}${ln}<line x1="0" x2="${W}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" class="cero"></line>`, `<span class="un">${esc(unidad)}</span>${ticks.lab}${labs}`)}
      <div class="ro">${okSel ? buckets[sel].txt : '<span class="hint">Toca una barra para ver su valor</span>'}</div></div>`;
  }

  _tramos(k, ini, fin, paso, transform = null) {
    const l = this._hist && this._hist[k];
    const n = Math.ceil((fin - ini) / (paso * 60000));
    const out = new Array(n).fill(null);
    if (!l || !l.length) return out;
    let j = 0; let cur = null;
    for (let i = 0; i < n; i += 1) {
      let s = 0; let c = 0;
      for (let m = 0; m < paso; m += 1) {
        const t = ini + (i * paso + m) * 60000;
        if (t > fin) break;
        while (j < l.length && l[j].t <= t) { cur = l[j].v; j += 1; }
        const v = cur === null ? null : transform ? transform(cur) : cur;
        if (v !== null) { s += v; c += 1; }
      }
      out[i] = c ? s / c : null;
    }
    return out;
  }

  _curva(id, horas, series, { H = 150, unidad = 'kW', dec = 2 } = {}) {
    const W = 320; const top = 8; const bot = 16;
    const h = this._hist;
    if (!h) return '<div class="vacio">Leyendo el historial…</div>';
    if (h.error) return '<div class="vacio">No se pudo leer el historial.</div>';
    const fin = Date.now();
    const ini = fin - horas * 3600000;
    const paso = horas <= 6 ? 2 : horas <= 12 ? 5 : 10;
    const datos = series.map((s) => this._tramos(s.k, ini, fin, paso, s.tf).map((v) => (v === null ? null : s.neg ? -v : v)));
    const n = datos[0].length;
    const todos = [].concat(...datos).filter((v) => v !== null);
    if (!todos.length) return '<div class="vacio">Sin historial en este periodo.</div>';
    const ymax = Math.max(unidad === 'kW' ? 0.5 : 1, ...todos) * 1.08;
    const ymin = Math.min(0, ...todos) * 1.08;
    const X = (i) => ((i + 0.5) / n) * W;
    const Y = (v) => top + (1 - (v - ymin) / (ymax - ymin)) * (H - top - bot);
    const camino = (d) => {
      let s = ''; let pen = false;
      d.forEach((v, i) => { if (v === null) { pen = false; return; } s += `${pen ? 'L' : 'M'} ${X(i).toFixed(1)} ${Y(v).toFixed(1)} `; pen = true; });
      return s;
    };
    const areas = (d) => {
      let s = ''; let tramo = [];
      const cierra = () => {
        if (tramo.length) {
          s += `M ${X(tramo[0][0]).toFixed(1)} ${Y(0).toFixed(1)} ${tramo.map(([i, v]) => `L ${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ')} L ${X(tramo[tramo.length - 1][0]).toFixed(1)} ${Y(0).toFixed(1)} Z `;
        }
        tramo = [];
      };
      d.forEach((v, i) => { if (v === null) cierra(); else tramo.push([i, v]); });
      cierra();
      return s;
    };
    const cuerpo = series.map((s, j) => (s.area
      ? `<path d="${areas(datos[j])}" fill="${s.c}" fill-opacity=".2" stroke="none"></path><path d="${camino(datos[j])}" fill="none" stroke="${s.c}" stroke-width="1.6" vector-effect="non-scaling-stroke"></path>`
      : `<path d="${camino(datos[j])}" fill="none" stroke="${s.c}" stroke-width="2"${s.dash ? ' stroke-dasharray="4 3"' : ''} vector-effect="non-scaling-stroke"></path>`)).join('');
    const ticks = this._ticks(W, Y, H, ymax, ymin, () => 1);
    const labs = [0, 1, 2, 3].map((q) => {
      const t = new Date(ini + (q * horas * 3600000) / 4);
      return `<span class="xl" style="left:${(q * 25).toFixed(1)}%">${hm(t)}</span>`;
    }).join('');
    const txt = (i) => {
      const t = new Date(ini + (i + 0.5) * paso * 60000);
      return `<b>${hm(t)}</b> ${series.map((s, j) => {
        const v = datos[j][i];
        return `<span style="--c:${s.c}">${esc(s.nombre)} ${v === null ? '—' : `${s.neg && v < 0 ? '−' : ''}${fmt(Math.abs(v), dec)}`}</span>`;
      }).join('')} <small>${unidad} · media ${paso} min</small>`;
    };
    this._charts[id] = { n, w: (W / n).toFixed(2), x: (i) => ((i / n) * W).toFixed(1), txt };
    const sel = this._ro[id];
    const okSel = sel !== undefined && sel < n;
    return `<div class="ch" data-ch="${id}">
      ${this._lienzo(W, H, `${ticks.lin}<rect class="cur" y="0" height="${H - bot}" x="${okSel ? ((sel / n) * W).toFixed(1) : 0}" width="${(W / n).toFixed(2)}" style="${okSel ? '' : 'display:none'}"></rect>
        ${cuerpo}<line x1="0" x2="${W}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" class="cero"></line>`, `<span class="un">${esc(unidad)}</span>${ticks.lab}${labs}`)}
      <div class="ley">${series.map((s) => `<span${s.dash ? ' class="dash"' : ''} style="--c:${s.c}">${esc(s.nombre)}${s.ley ? ` ${s.ley}` : ''}</span>`).join('')}</div>
      <div class="ro">${okSel ? txt(sel) : '<span class="hint">Toca o pasa el ratón por la gráfica para leer un momento</span>'}</div></div>`;
  }

  _sankey(cols, enlaces) {
    const W = 360; const H = 190; const nw = 10; const gap = 10;
    const total = Math.max(...cols.map((col) => col.reduce((a, n) => a + n.v, 0)));
    const maxN = Math.max(...cols.map((c) => c.length));
    const esc_ = (H - gap * (maxN - 1)) / total;
    cols = cols.map((col) => col.filter((n) => n.v > 0.005)).filter((col) => col.length);
    if (cols.length < 2) return '<div class="vacio">Sin energía en este periodo.</div>';
    const pos = {};
    const xs = cols.map((_, i) => [0, 0.4, 0.68][i] * W);
    cols.forEach((col, i) => {
      let y = 0;
      col.forEach((n) => { const h = Math.max(1.5, n.v * esc_); pos[n.k] = { x: xs[i], y, h, out: 0, in: 0, n, col: i }; y += h + gap; });
    });
    let links = '';
    enlaces.forEach((l) => {
      if (!(l.v > 0) || !pos[l.de] || !pos[l.a]) return;
      const a = pos[l.de]; const b = pos[l.a];
      const h = l.v * esc_;
      const y0 = a.y + a.out + h / 2; const y1 = b.y + b.in + h / 2;
      a.out += h; b.in += h;
      const x0 = a.x + nw; const x1 = b.x; const m = (x0 + x1) / 2;
      links += `<path d="M ${x0.toFixed(1)} ${y0.toFixed(1)} C ${m.toFixed(1)} ${y0.toFixed(1)} ${m.toFixed(1)} ${y1.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${l.c}" stroke-width="${Math.max(1, h).toFixed(1)}" fill="none" opacity="${l.dash ? '.18' : '.35'}"><title>${esc(l.t || '')}</title></path>`;
    });
    let nodos = '';
    Object.values(pos).forEach((p) => {
      const tx = p.x + nw + 4;
      const anchor = 'start';
      const cy = p.y + p.h / 2;
      nodos += `<rect x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" width="${nw}" height="${p.h.toFixed(1)}" rx="2" fill="${p.n.c}"${p.n.dash ? ' fill-opacity=".45"' : ''}></rect>`;
      const etiquetaTxt = `<tspan class="sv">${fmt(p.n.v, p.n.v >= 100 ? 0 : 1)} kWh</tspan><tspan x="${tx.toFixed(1)}" dy="1.2em">${esc(p.n.lab)}</tspan>`;
      nodos += `<text x="${tx.toFixed(1)}" y="${(cy - 2).toFixed(1)}" text-anchor="${anchor}">${etiquetaTxt}</text>`;
    });
    const ley = Object.values(pos).map((p) => `<li style="--c:${p.n.c}"><i></i><span>${esc(p.n.lab)}</span><b>${fmt(p.n.v, p.n.v >= 100 ? 0 : 1)} kWh</b></li>`).join('');
    return `<svg class="sk" viewBox="-2 -4 ${W + 4} ${H + 18}" role="img" aria-label="Flujos de energía del periodo">${links}${nodos}</svg><ul class="skley">${ley}</ul>`;
  }

  _cabecera() {
    const fvS = this._st('fv');
    const fv = this._n('fv');
    const sinCom = fvS && String(fvS.state) === 'unavailable';
    const imp = this._n('red_compra');
    const exp = this._n('red_venta');
    const cas = this._cargas();
    let titulo; let icon; let color;
    if (fv === null) { titulo = sinCom ? 'Sin comunicación con el inversor' : 'Inversor sin lectura'; icon = 'mdi:lan-disconnect'; color = C.mal; }
    else if (fv >= PF_MIN) { titulo = 'Produciendo'; icon = 'mdi:white-balance-sunny'; color = C.sol; }
    else { titulo = 'Sin producción solar'; icon = 'mdi:weather-night'; color = C.casa; }

    let red = 'red sin datos';
    if (imp !== null && exp !== null) {
      red = imp > PF_MIN ? `comprando <b style="color:${C.red}">${fmt(imp, 2)} kW</b>`
        : exp > PF_MIN ? `vendiendo <b style="color:${C.venta}">${fmt(exp, 2)} kW</b>` : 'sin intercambio con la red';
    }
    const sub = `Casa ${cas !== null ? fmt(cas, 2) + ' kW (calculado por el inversor)' : '—'} · ${red}`;

    const chips = [];
    const est = this._txt('estado');
    const con = this._txt('conexion');
    if (this._e.estado) chips.push(`<span class="pill"${this._tap('estado')} style="--c:${est ? C.venta : C.mal}"><ha-icon icon="mdi:solar-power"></ha-icon>${esc(est || 'Estado sin datos')}</span>`);
    if (this._e.conexion) chips.push(`<span class="pill"${this._tap('conexion')} style="--c:${con ? C.red : C.mal}"><ha-icon icon="mdi:transmission-tower"></ha-icon>${esc(con || 'Red sin datos')}</span>`);
    const comS = this._st('comunicacion');
    if (comS && String(comS.state) === 'off') {
      const desde = fecha(comS.last_changed);
      chips.push(`<span class="pill"${this._tap('comunicacion')} style="--c:${C.mal}"><ha-icon icon="mdi:lan-disconnect"></ha-icon>Sin lectura del inversor${desde ? ` desde ${desde.toDateString() === new Date().toDateString() ? '' : `${desde.getDate()}/${desde.getMonth() + 1} `}${hm(desde)}` : ''}</span>`);
    } else if (fvS) {
      const ult = ['fv', 'red_signo', 'cargas'].map((k) => this._st(k)).filter(Boolean)
        .map((x) => fecha(x.last_reported || x.last_updated)).filter(Boolean)
        .reduce((a, b) => (b > a ? b : a), null);
      chips.push(`<span class="pill"${this._tap('fv')} style="--c:${fv !== null ? C.casa : C.mal}"><ha-icon icon="mdi:update"></ha-icon>Lectura de hace ${hace(ult)}</span>`);
    }

    const aviso = fv === null && fvS ? `<div class="aviso" style="--c:${C.mal}"><ha-icon icon="mdi:alert-outline"></ha-icon>
        <div><b>${sinCom ? 'Sin comunicación con el inversor' : 'Inversor sin lectura'}</b>
        <div>Potencia FV ${sinCom ? 'no disponible' : 'desconocida'}. Último cambio de estado: ${fecha(fvS.last_changed) ? fecha(fvS.last_changed).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—'}.
        Revisa la conexión con el inversor.</div></div></div>` : '';
    if (!this._cab) return aviso ? `<div class="solo">${aviso}</div>` : '';

    return `
      <div class="hero" style="--tono:${color}">
        <div class="top">
          <div class="estado"${this._tap('estado')}>
            <ha-icon icon="${icon}" style="color:${color}"></ha-icon>
            <div><div class="t1">${esc(titulo)}</div><div class="t2">${sub}</div></div>
          </div>
          <div class="kw"${this._tap('fv')}>${fv !== null ? fmt(fv, 2) : '—'}<span class="u">kW</span><div class="kwl">solar</div></div>
        </div>
        <div class="pills">${chips.join('')}</div>
        ${aviso}
      </div>`;
  }

  _flujo() {
    const slot = this._slots.flujo;
    if (!this._pf || !slot.contains(this._pf.raiz)) {
      const conCoche = !!this._e.coche;
      const nodosDef = PF_NODOS.filter((n) => conCoche || n.k !== 'coche');
      const flujosDef = PF_FLUJOS.filter((f) => conCoche || (f.k !== 'sc' && f.k !== 'rc'));
      const svg = flujosDef.map((f) => `<path class="ln${f.calc ? ' calc' : ''}" data-f="${f.k}" d="${f.d}" stroke="${f.c}"></path>`
        + `<circle class="dot" data-f="${f.k}" r="4.5" fill="${f.c}"><animateMotion dur="3s" repeatCount="indefinite" path="${f.d}"></animateMotion></circle>`).join('');
      const nodos = nodosDef.map((n) => {
        const tap = n.k === 'coche' ? (this._config.cargador_path ? ` data-act="ir" data-arg="${esc(this._config.cargador_path)}" role="button" tabindex="0"` : this._tap('coche')) : n.more ? this._tap(n.more) : '';
        return `<div class="pn${n.arriba ? ' arriba' : ''}${n.k === 'casa' ? ' calc' : ''}" data-n="${n.k}"${tap}
          style="left:${(n.x / 320) * 100}%;top:${(n.y / 250) * 100}%;--c:${n.c}">
          <ha-icon icon="${n.icon}"></ha-icon><div class="pv">—</div><div class="pl">${esc(n.lab)}</div></div>`;
      }).join('');
      slot.innerHTML = `<section class="b a-flujo">
        <div class="st">Flujo ahora<span>kW en directo</span></div>
        <div class="pf"><svg viewBox="0 0 320 250" aria-hidden="true">${svg}</svg>${nodos}</div>
        <div class="leyf"><span class="lm">medido</span><span class="lc">reparto calculado</span><span style="--c:${C.red}" class="lp">compra</span><span style="--c:${C.venta}" class="lp">venta</span></div>
        <div class="pfpie"></div></section>`;
      const q = (sel) => slot.querySelector(sel);
      this._pf = { raiz: q('section'), pie: q('.pfpie'), pieHtml: null, n: {}, ln: {}, dot: {}, anim: {}, flujos: flujosDef };
      nodosDef.forEach((n) => { this._pf.n[n.k] = q(`.pn[data-n="${n.k}"]`); });
      flujosDef.forEach((f) => {
        this._pf.ln[f.k] = q(`.ln[data-f="${f.k}"]`);
        this._pf.dot[f.k] = q(`.dot[data-f="${f.k}"]`);
        this._pf.anim[f.k] = this._pf.dot[f.k].querySelector('animateMotion');
      });
    }
    const pf = this._pf;
    const fv = this._n('fv');
    const imp = this._n('red_compra');
    const exp = this._n('red_venta');
    const wMed = this._e.coche ? this._n('coche') : 0;
    const wEf = this._e.coche && this._e.coche_efectiva ? this._n('coche_efectiva') : null;
    const w = wEf !== null ? wEf : wMed;
    const efS = this._st('coche_efectiva');
    const wEst = wEf !== null && !!efS && [true, 'true', 'True'].includes(efS.attributes.estimada);
    let cs = this._n('coche_solar');
    let cr = this._n('coche_red');
    if (w !== null && w < PF_MIN) { cs = 0; cr = 0; }
    if (!this._e.coche) { cs = 0; cr = 0; }

    const flujo = {
      sr: exp,
      sc: cs,
      rc: cr,
      sh: fv !== null && exp !== null && cs !== null ? Math.max(0, fv - exp - cs) : null,
      rh: imp !== null && cr !== null ? Math.max(0, imp - cr) : null,
    };
    const balance = fv !== null && imp !== null && exp !== null ? Math.max(0, fv + imp - exp) : null;
    const casa = this._casaSinCoche(w, balance);
    pf.flujos.forEach((f) => {
      const kw = flujo[f.k];
      const on = kw !== null && kw >= PF_MIN;
      pf.ln[f.k].classList.toggle('on', on);
      pf.dot[f.k].style.display = on ? '' : 'none';
      if (on) {
        const d = pfDur(kw);
        if (pf.anim[f.k].getAttribute('dur') !== d) pf.anim[f.k].setAttribute('dur', d);
      }
    });
    const kwTxt = (v) => (v === null ? '—' : `${fmt(v, 2)}<small> kW</small>`);
    const pon = (k, html) => {
      if (!pf.n[k]) return;
      const el = pf.n[k].querySelector('.pv');
      if (el.innerHTML !== html) el.innerHTML = html;
    };
    pon('solar', kwTxt(fv));
    pon('casa', kwTxt(casa));
    pon('coche', kwTxt(w));
    pf.n.solar.classList.toggle('apagado', !(fv !== null && fv >= PF_MIN));
    if (pf.n.coche) {
      pf.n.coche.classList.toggle('apagado', !(w !== null && w >= PF_MIN));
      const lc = wEst ? 'Coche · estimado (orden reciente)' : 'Coche · medido';
      const el = pf.n.coche.querySelector('.pl');
      if (el.textContent !== lc) el.textContent = lc;
    }

    let rc = C.casa; let ri = 'mdi:transmission-tower'; let rl = 'Red · medida'; let rv = null;
    if (imp !== null && exp !== null) {
      if (imp >= PF_MIN) { rc = C.red; ri = 'mdi:transmission-tower-import'; rl = 'Compra · medida'; rv = imp; }
      else if (exp >= PF_MIN) { rc = C.venta; ri = 'mdi:transmission-tower-export'; rl = 'Venta · medida'; rv = exp; }
      else rv = 0;
    }
    const rn = pf.n.red;
    rn.style.setProperty('--c', rc);
    const ric = rn.querySelector('ha-icon');
    if (ric.getAttribute('icon') !== ri) ric.setAttribute('icon', ri);
    rn.querySelector('.pl').textContent = rl;
    pon('red', kwTxt(rv));

    const cas = this._cargas();
    const ex = this._n('excedente');
    const dato = (key, v, l, c, tag = '') => `<div class="d"${key ? this._tap(key) : ''}><div class="dv"${c ? ` style="color:${c}"` : ''}>${v}</div><div class="dl">${l}${tag}</div></div>`;
    const dif = cas !== null && balance !== null ? cas - balance : null;
    const comp = `<div class="chk">
        ${dato('cargas', cas !== null ? fmt(cas, 2) + ' kW' : '—', 'Casa total · Inversor', null, ` ${etiqueta('sig')}`)}
        ${dato(null, balance !== null ? fmt(balance, 2) + ' kW' : '—', 'Balance FV + compra − venta', null, ` ${etiqueta('calc')}`)}
        ${dato(null, dif !== null ? `${dif > 0.005 ? '+' : dif < -0.005 ? '−' : ''}${fmt(Math.abs(dif), 2)} kW` : '—', 'Diferencia')}
      </div>
      <div class="pie">Las dos cifras incluyen el coche. La del inversor la calcula el propio equipo con su sensor de red y el inversor: no es un medidor de consumo independiente, así que esta comparación solo comprueba la coherencia de los datos, no el medidor. «Casa sin coche» del diagrama = cargas del inversor − coche (si no hay cargas, el balance − coche). La diferencia viene sobre todo de que cada valor llega en un instante distinto (sondeo del inversor ~5 s); la FV del inversor ya es potencia AC, así que las pérdidas del inversor no se ven aquí. No se fuerza la igualdad.</div>`;
    let coche = '';
    if (this._e.coche && this._v('coche') !== null) {
      const sh = this._n('coche_solar_hoy'); const rh = this._n('coche_red_hoy');
      const ir = this._config.cargador_path ? ` data-act="ir" data-arg="${esc(this._config.cargador_path)}" role="button" tabindex="0"` : '';
      coche = `<div class="coche"${ir}>
          <ha-icon icon="mdi:ev-station" style="color:${w !== null && w >= PF_MIN ? C.coche : 'var(--disabled-text-color, #999)'}"></ha-icon>
          <div><b>Coche · ${esc(this._v('gestor') || 'gestor sin datos')}</b>
          <div>Hoy ☀️ ${fmt(sh, 1)} + red ${fmt(rh, 1)} kWh (reparto calculado)${wEst && wMed !== null ? ` · ahora ${fmt(w, 2)} kW estimados tras la última orden; la nube del Wallbox aún dice ${fmt(wMed, 2)} kW` : ''}${ir ? ' · abrir el Cargador' : ''}</div>
          <div class="dl0" title="${esc(NOTA_COCHE)}">Reparto calculado por el Cargador; el total medido por el Wallbox llega por la nube con retraso.</div></div>
          ${ir ? '<ha-icon class="chev" icon="mdi:chevron-right"></ha-icon>' : ''}</div>`;
    }
    const pie = `${comp}
      <div class="datos d2">
        ${dato('excedente', ex !== null ? fmt(ex, 2) + ' kW' : '—', 'Excedente', ex !== null && ex > PF_MIN ? C.venta : null, ` ${etiqueta('est')}`)}
        ${dato('red_signo', imp !== null && exp !== null ? (imp > PF_MIN ? '+' + fmt(imp, 2) : exp > PF_MIN ? '−' + fmt(exp, 2) : '0,00') + ' kW' : '—', 'Red · + compra / − venta', null, ` ${etiqueta('med')}`)}
      </div>${coche}`;
    if (pf.pieHtml !== pie) { pf.pie.innerHTML = pie; pf.pieHtml = pie; }
  }

  _datosHoy() {
    const p = this._kwh('fv_hoy');
    const i = this._kwh('imp_hoy');
    const e = this._kwh('exp_hoy');
    const cons = p !== null && i !== null && e !== null ? Math.max(0, i + p - e) : null;
    const auto = p !== null && e !== null ? Math.max(0, p - e) : null;
    const s = this._stats;
    const ahora = new Date();
    const hoy0 = dia0(ahora);
    const ayer = masDias(hoy0, -1);
    let ayerHasta = null; let ayerTot = null; let ayerCompleto = null;
    const horasHoy = []; const horasAyer = []; const horasPrev = [];
    if (s && !s.error) {
      const hh = ahora.getHours(); const frac = ahora.getMinutes() / 60;
      let a = 0; let t = 0; let hay = false; let nh = 0;
      for (let h = 0; h < 24; h += 1) {
        const x = s.horas[`${ymd(ayer)} ${h}`];
        const y = s.horas[`${ymd(ahora)} ${h}`];
        horasAyer.push(x && x.fv !== undefined ? x.fv : null);
        horasHoy.push(h <= hh && y && y.fv !== undefined ? y.fv : null);
        if (x && x.fv !== undefined) {
          hay = true; nh += 1;
          t += x.fv;
          if (h < hh) a += x.fv;
          else if (h === hh) a += x.fv * frac;
        }
      }
      if (hay) { ayerHasta = a; ayerTot = t; ayerCompleto = nh >= 23; }
      const dAyer = s.dias[ymd(ayer)];
      if (dAyer && dAyer.fv !== undefined) ayerTot = dAyer.fv;
    }
    for (let h = 0; h < 24; h += 1) {
      const v = this._prev ? this._prev.horas[`${ymd(ahora)} ${h}`] : undefined;
      horasPrev.push(v === undefined ? null : v);
    }
    let costeHA = null; let compHA;
    if (s && !s.error && this._en) {
      const d = s.dias[ymd(hoy0)];
      if (this._en.cost && d && d.cost !== undefined) costeHA = d.cost;
      if (this._en.comp && d && d.comp !== undefined) compHA = d.comp;
    }
    return { p, i, e, cons, auto, ayerHasta, ayerTot, ayerCompleto, horasHoy, horasAyer, horasPrev, costeHA, compHA, hoy0 };
  }

  _hoy(D) {
    const { p, i, e, cons, auto } = D;
    const asuf = this._n('autosuficiencia') ?? (cons !== null && cons > 0 ? pct(auto, cons) : null);
    const acon = this._n('autoconsumo') ?? (p !== null && p > 0 ? pct(auto, p) : null);
    const kwp = nf(this._config.kwp);
    const cmed = this._kwh('cargas_diaria');
    const manana = masDias(D.hoy0, 1);
    const prevHoy = this._prevDia(D.hoy0, 'prevision_hoy');
    const prevMan = this._prevDia(manana, 'prevision_manana');
    const ahora = new Date();

    const ds = this._diaSolar();
    const horario = ds && ds.ini
      ? `desde las ${hm(ds.ini)}${ds.sigue ? '' : ds.fin ? ` hasta las ${hm(ds.fin)}` : ''}`
      : 'aún sin producción hoy';
    const pico = ds && ds.pico !== null && ds.pico >= 0.05 ? `pico <b>${fmt(ds.pico, 2)} kW</b> a las ${hm(ds.tp)}${kwp ? ` (${Math.round((ds.pico / kwp) * 100)} % del pico nominal)` : ''}` : 'pico —';
    const med = this._mediaDias(14);
    const ref = prevHoy !== null ? { v: prevHoy, l: 'de la previsión' } : med ? { v: med.media, l: `de la media de ${med.dias} días` } : null;
    const avance = ref && p !== null && ref.v > 0.1 ? (p / ref.v) * 100 : null;
    const prevTxt = prevHoy !== null || prevMan !== null
      ? `<div class="prev"><ha-icon icon="mdi:weather-partly-cloudy"></ha-icon><span>Previsión · hoy <b>${fmt(prevHoy, 1)} kWh</b> · mañana <b>${fmt(prevMan, 1)} kWh</b></span></div>`
      : '';

    const tile = (key, v, l, extra = '', c = null, cls = '') => `<div class="kp ${cls}"${key ? this._tap(key) : ''}><div class="kpv"${c ? ` style="color:${c}"` : ''}>${v}</div><div class="kpl">${l}</div>${extra ? `<div class="kpd">${extra}</div>` : ''}</div>`;
    const pctBar = (titulo, v, c1, c2, l1, l2, a1, a2, ayuda) => `<div class="pb" title="${esc(ayuda)}">
        <div class="pbh"><span>${titulo}</span><b>${v !== null ? Math.round(v) + ' %' : '—'}</b></div>
        <div class="barra">${v !== null ? `<i style="width:${Math.min(100, v)}%;background:${c1}"></i><i style="width:${Math.max(0, 100 - v)}%;background:${c2}"></i>` : ''}</div>
        <div class="pbl"><span style="--c:${c1}">${l1} ${fmt(a1, 1)}</span><span style="--c:${c2}">${l2} ${fmt(a2, 1)} kWh</span></div></div>`;

    return `<section class="b a-hoy">
      <div class="st">Hoy<span>kWh · contadores de HA sobre los acumulados del inversor</span></div>
      <div class="hin">
        <div>
          <div class="grp">Producción solar</div>
          <div class="kps k3">
            ${tile('fv_hoy', `<span style="color:${C.sol}">${kwh(p)}</span>`, `Hoy${kwp && p !== null ? ` · ${fmt(p / kwp, 2)} kWh/kWp` : ''}`, '', null, 'kp1')}
            ${tile(null, kwh(D.ayerHasta), `Ayer hasta las ${hm(ahora)}`, delta(p, D.ayerHasta) || '&nbsp;')}
            ${tile(null, kwh(D.ayerTot), 'Ayer · día completo', D.ayerCompleto === false ? '<span class="dl0">estadística incompleta</span>' : '&nbsp;')}
          </div>
          <div class="sub">${pico} · ${horario}${avance !== null ? ` · llevas <b>${Math.round(avance)} %</b> ${ref.l} (${fmt(ref.v, 1)} kWh)` : ''}</div>
          ${prevTxt}
          <div class="grp">Consumo de la casa <small>(incluye el coche)</small></div>
          <div class="kps k2">
            ${tile(null, kwh(cons), `Calculado ${etiqueta('calc')}`, '<span class="dl0">compra + producción − venta</span>')}
            ${this._e.cargas_diaria ? tile('cargas_diaria', kwh(cmed), `Inversor ${etiqueta('sig')}`, '<span class="dl0">contador de cargas del equipo · no es un medidor de hogar</span>') : ''}
          </div>
        </div>
        <div>
          <div class="grp">Red</div>
          <div class="kps k3">
            ${tile('imp_hoy', `<span style="color:${C.red}">${kwh(i)}</span>`, 'Compra')}
            ${tile('exp_hoy', `<span style="color:${C.venta}">${kwh(e)}</span>`, 'Venta')}
            ${tile(null, i !== null && e !== null ? `${i - e > 0.05 ? '+' : i - e < -0.05 ? '−' : ''}${kwh(Math.abs(i - e))}` : '—', 'Neto (compra − venta)')}
          </div>
          <div class="grp">Uso de la energía</div>
          ${pctBar('Autosuficiencia', asuf, C.sol, C.red, 'sol', 'red', auto, i, 'Parte del consumo cubierta con energía solar: (producción − venta) / consumo')}
          ${pctBar('Energía solar autoconsumida', acon, C.sol, C.venta, 'en casa', 'vendida', auto, e, 'Parte de la producción usada en casa: (producción − venta) / producción')}
        </div>
      </div>
    </section>`;
  }

  _dineroBloque(D) {
    const din = this._dinero(D.auto, D.i);
    const mon = this._n('monedero');
    const comp = this._compensacion(D.e !== null ? { exp: D.e, comp: D.compHA, dias: { comp: D.compHA !== undefined ? 1 : 0 } } : null);
    const tile = (key, v, l, extra, c = null) => `<div class="kp"${key ? this._tap(key) : ''}><div class="kpv"${c ? ` style="color:${c}"` : ''}>${v}</div><div class="kpl">${l}</div><div class="kpd2">${extra}</div></div>`;
    return `<section class="b a-dinero">
      <div class="st">Economía de hoy<span>importes estimados, no facturados</span></div>
      <div class="kps k4">
        ${tile('precio', din ? euros(din.coste) : '—', 'Coste estimado de electricidad importada', din ? `${fmt(D.i, 1)} kWh × ${fmt(din.p, 3)} €/kWh (precio de red del Cargador)${D.costeHA !== null ? `<br>Panel Energía (${this._precioHATxt()}, horas cerradas): ${fmt(D.costeHA, 2)} €. No se fuerza que coincidan.` : ''}` : 'sin precio configurado', C.red)}
        ${tile(null, din ? euros(din.ahorro) : '—', 'Ahorro solar estimado', din ? `${fmt(D.auto, 1)} kWh autoconsumidos × ${fmt(din.p, 3)} €/kWh` : 'sin precio configurado', C.venta)}
        ${tile(null, comp ? euros(comp.v) : '—', 'Compensación por excedentes', comp ? esc(comp.txt) : 'precio por entidad sin estadística')}
        ${this._e.monedero ? tile('monedero', mon === null ? '—' : mon === 0 ? `${euros(0)}<small> · sin rellenar (Ajustes)</small>` : euros(mon), 'Monedero virtual', mon === 0 ? 'Vale 0: nunca se ha rellenado. Edítalo en su «más información» (toca aquí) o en Ajustes → Dispositivos y servicios → Ayudantes. Saldo económico, no es una batería.' : 'Saldo económico, no es una batería · toca para editar') : ''}
      </div>
    </section>`;
  }

  _horasBloque(D) {
    const { horasHoy, horasAyer, horasPrev } = D;
    const hEt = [[0, '0 h'], [6, '6'], [12, '12'], [18, '18'], [23, '23']];
    const lineas = [{ vals: horasAyer, c: 'var(--secondary-text-color)' }];
    if (horasPrev.some((v) => v !== null)) lineas.push({ vals: horasPrev, c: C.coche });
    const graf = horasAyer.some((v) => v !== null) || horasHoy.some((v) => v !== null)
      ? this._barras('horas', horasHoy.map((v, h) => ({
        up: [{ v: v || 0, c: C.sol }],
        txt: `<b>${h}:00–${h + 1}:00</b> <span style="--c:${C.sol}">hoy ${v === null ? '—' : fmt(v, 2)}</span> <span style="--c:var(--secondary-text-color)">ayer ${horasAyer[h] === null ? '—' : fmt(horasAyer[h], 2)}</span>${horasPrev[h] !== null ? ` <span style="--c:${C.coche}">previsión ${fmt(horasPrev[h], 2)}</span>` : ''} <small>kWh</small>`,
      })), { H: 120, etiquetas: hEt, lineas })
      + `<div class="ley"><span style="--c:${C.sol}">Hoy (horas cerradas)</span><span class="dash" style="--c:var(--secondary-text-color)">Ayer</span>${lineas.length > 1 ? `<span class="dash" style="--c:${C.coche}">Previsión</span>` : ''}</div>`
      : `<div class="vacio">${this._stats ? 'Sin estadísticas por hora.' : 'Leyendo las estadísticas…'}</div>`;
    return `<section class="b a-horas"><div class="st">Producción por horas<span>kWh · estadísticas del panel Energía</span></div>${graf}</section>`;
  }

  _curvaAhora() {
    const spans = [6, 12, 24].map((h) => `<button class="chip${this._span === h ? ' on' : ''}" data-act="span" data-arg="${h}">${h} h</button>`).join('');
    const series = [
      { k: 'fv_1min', nombre: 'Solar', c: C.sol, area: true },
      { k: 'compra_1min', nombre: 'Compra de red', c: C.red, area: true, ley: '(+)' },
      { k: 'venta_1min', nombre: 'Venta a red', c: C.venta, area: true, neg: true, ley: '(−, bajo cero)' },
      { k: 'cargas_1min', nombre: 'Casa', c: C.casa, tf: (v) => (v >= 0 ? v : null) },
      { k: 'coche', nombre: 'Coche', c: C.coche },
    ].filter((s) => this._e[s.k]);
    return `<section class="b a-curva">
      <div class="st st2"><span class="stt">Potencia · últimas ${this._span} h</span><span class="chips">${spans}</span></div>
      ${this._curva('curva', this._span, series, { H: 150 })}
    </section>`;
  }

  _rango() {
    const { tipo, off } = this._per;
    const hoy = dia0(new Date());
    let ini; let fin; let nombre;
    if (tipo === 'dia') {
      ini = masDias(hoy, off); fin = masDias(ini, 1);
      nombre = off === 0 ? 'Hoy' : off === -1 ? 'Ayer' : `${DIAS[ini.getDay()]} ${ini.getDate()} ${MESES[ini.getMonth()]} ${ini.getFullYear()}`;
    } else if (tipo === 'semana') {
      fin = masDias(hoy, 1 + off * 7); ini = masDias(fin, -7);
      nombre = off === 0 ? 'Últimos 7 días' : `${ini.getDate()} ${MESES[ini.getMonth()]} – ${masDias(fin, -1).getDate()} ${MESES[masDias(fin, -1).getMonth()]}`;
    } else if (tipo === 'mes') {
      ini = new Date(hoy.getFullYear(), hoy.getMonth() + off, 1); fin = new Date(ini.getFullYear(), ini.getMonth() + 1, 1);
      nombre = `${MESES[ini.getMonth()]} ${ini.getFullYear()}`;
    } else {
      ini = new Date(hoy.getFullYear() + off, 0, 1); fin = new Date(ini.getFullYear() + 1, 0, 1);
      nombre = `${ini.getFullYear()}`;
    }
    const anio = this._cmp === 'anio';
    const menos1 = (d) => new Date(d.getFullYear() - 1, d.getMonth(), d.getDate());
    let iniA; let finA;
    if (anio) { iniA = menos1(ini); finA = menos1(fin); }
    else if (tipo === 'dia') { iniA = masDias(ini, -1); finA = ini; }
    else if (tipo === 'semana') { finA = ini; iniA = masDias(ini, -7); }
    else if (tipo === 'mes') { iniA = new Date(ini.getFullYear(), ini.getMonth() - 1, 1); finA = ini; }
    else { iniA = new Date(ini.getFullYear() - 1, 0, 1); finA = ini; }
    const limite = new Date(hoy.getFullYear() - 2, 0, 1);
    const prevIni = tipo === 'dia' ? masDias(ini, -1) : tipo === 'semana' ? masDias(ini, -7) : tipo === 'mes' ? new Date(ini.getFullYear(), ini.getMonth() - 1, 1) : new Date(ini.getFullYear() - 1, 0, 1);
    const enCurso = ini <= hoy && fin > hoy;
    return { tipo, ini, fin, iniA, finA, nombre, anio, enCurso, hoy, puedeAtras: prevIni >= limite };
  }

  _ctxPeriodo() {
    const s = this._stats;
    const r = this._rango();
    if (!s || s.error) return { r, s };
    const dia = r.tipo === 'dia';
    const a = this._suma(r.ini, r.fin);
    let b = null; let bPend = false;
    const hh = s.hasta && dia0(s.hasta).getTime() === r.hoy.getTime() ? s.hasta.getHours() : new Date().getHours();
    if (r.enCurso) {
      const nDias = Math.round((r.hoy - r.ini) / 86400000);
      const ultimo = masDias(r.iniA, nDias);
      if (ultimo < r.finA) {
        const hU = this._horasDia(ymd(ultimo));
        if (hU === null) bPend = true;
        const parcial = this._sumaHoras(hU, hh);
        b = bPend ? null : this._suma(r.iniA, ultimo, parcial);
      } else b = this._suma(r.iniA, r.finA);
    } else b = this._suma(r.iniA, r.finA);
    const hA = dia ? this._horasDia(ymd(r.ini)) : null;
    const hB = dia ? this._horasDia(ymd(r.iniA)) : null;
    const hoyCuenta = r.enCurso && hh > 0 ? 1 : 0;
    const nA = r.enCurso ? Math.round((r.hoy - r.ini) / 86400000) + hoyCuenta : Math.round((r.fin - r.ini) / 86400000);
    const nB = r.enCurso ? Math.min(Math.round((r.finA - r.iniA) / 86400000), Math.round((r.hoy - r.ini) / 86400000) + hoyCuenta) : Math.round((r.finA - r.iniA) / 86400000);
    const cobA = a ? a.n : 0;
    const cobB = b ? b.n : 0;
    const bInc = !!b && cobB < nB;
    return { r, s, a, b: bInc ? null : b, bInc, cobA, cobB, nA, nB, bPend, dia, hA, hB, hh };
  }

  _selector(r) {
    return `<div class="persel">
        <span class="chips">${[['dia', 'Día'], ['semana', '7 días'], ['mes', 'Mes'], ['anio', 'Año']].map(([k, t]) => `<button class="chip${r.tipo === k ? ' on' : ''}" data-act="per" data-arg="${k}">${t}</button>`).join('')}</span>
        <span class="nav"><button class="pm" data-act="ant" aria-label="Periodo anterior" ${r.puedeAtras ? '' : 'disabled'}><ha-icon icon="mdi:chevron-left"></ha-icon></button>
        <b>${esc(r.nombre)}</b>${r.tipo === 'dia' ? `<input class="fecha" type="date" data-act="fecha" aria-label="Elegir día" value="${ymd(r.ini)}" min="${ymd(new Date(new Date().getFullYear() - 2, 0, 1))}" max="${ymd(new Date())}">` : ''}
        <button class="pm" data-act="sig" aria-label="Periodo siguiente" ${this._per.off < 0 ? '' : 'disabled'}><ha-icon icon="mdi:chevron-right"></ha-icon></button></span>
        <span class="chips cmpsel"><span class="cl">Comparar con</span>${[['ant', 'el anterior'], ['anio', 'hace un año']].map(([k, t]) => `<button class="chip${(this._cmp || 'ant') === k ? ' on' : ''}" data-act="cmp" data-arg="${k}">${t}</button>`).join('')}</span>
      </div>`;
  }

  _periodo(X) {
    const { r, s } = X;
    const selector = this._selector(r);
    if (!s) return `<section class="b h-periodo">${selector}<div class="vacio">Leyendo las estadísticas…</div></section>`;
    if (s.error) return `<section class="b h-periodo">${selector}<div class="vacio">No se pudieron leer las estadísticas.</div></section>`;
    const { a, b, dia } = X;
    const kwp = nf(this._config.kwp);
    const precio = this._n('precio');
    const unidades = (v, u) => (u === '%' ? `${Math.round(v)}<small> %</small>` : u === '€' ? euros(v) : u === 'kWh/kWp' ? `${fmt(v, 1)}<small> kWh/kWp</small>` : u === 'kWh/día' ? `${fmt(v, 1)}<small> kWh/día</small>` : kwh(v));
    const tarjeta = (l, v, prev, { c = null, alReves = false, unidad = 'kWh', cls = '', nota = '', pts = false } = {}) => `<div class="kp ${cls}">
        <div class="kpv"${c ? ` style="color:${c}"` : ''}>${v === null || v === undefined ? '—' : unidades(v, unidad)}</div>
        <div class="kpl">${l}</div><div class="kpd">${pts ? deltaPts(v ?? null, prev ?? null) : delta(v ?? null, prev ?? null, alReves)}${nota ? ` <span class="dl0">${nota}</span>` : ''}</div></div>`;
    const f = (x, k) => (x ? x[k] : null);
    const asuf = a ? pct(a.auto, a.cons) : null; const asufB = b ? pct(b.auto, b.cons) : null;
    const acon = a ? pct(a.auto, a.fv) : null; const aconB = b ? pct(b.auto, b.fv) : null;
    const medA = a && a.n ? a.fv / a.n : null; const medB = b && b.n ? b.fv / b.n : null;
    const euro = (x, k) => (x && precio !== null ? x[k] * precio : null);
    const cgOk = a && a.dias.cg === a.n;
    const conQue = dia ? (r.anio ? 'el mismo día de hace un año' : 'el día anterior') : r.anio ? 'el mismo periodo de hace un año' : 'el periodo anterior';
    const hasta = s.hasta ? `${s.hasta.getDate()} ${MESES[s.hasta.getMonth()]} ${hm(s.hasta)}` : null;
    return `<section class="b h-periodo">
      ${selector}
      <div class="grupos">
        <div class="gr">
          <div class="grp">Balance energético</div>
          <div class="kps k2">
            ${tarjeta('Producción solar', f(a, 'fv'), f(b, 'fv'), { c: C.sol, cls: 'kp1' })}
            ${tarjeta('Consumo de la casa', f(a, 'cons'), f(b, 'cons'), { alReves: true, cls: 'kp1', nota: cgOk ? `Inversor ${fmt(a.cg, a.cg >= 100 ? 0 : 1)}` : '' })}
            ${tarjeta('Compra de red', f(a, 'imp'), f(b, 'imp'), { c: C.red, alReves: true, cls: 'kp1' })}
            ${tarjeta('Venta a red', f(a, 'exp'), f(b, 'exp'), { c: C.venta, cls: 'kp1' })}
          </div>
        </div>
        <div class="gr">
          <div class="grp">Eficiencia</div>
          <div class="kps k2">
            ${tarjeta('Autosuficiencia', asuf, asufB, { unidad: '%', pts: true })}
            ${tarjeta('Energía solar autoconsumida', acon, aconB, { unidad: '%', pts: true })}
            ${tarjeta('Producción media', dia ? null : medA, dia ? null : medB, { c: C.sol, unidad: 'kWh/día', nota: dia ? 'solo en periodos de varios días' : '' })}
            ${kwp ? tarjeta('Rendimiento', a ? a.fv / kwp : null, b ? b.fv / kwp : null, { unidad: 'kWh/kWp' }) : ''}
          </div>
        </div>
        <div class="gr">
          <div class="grp">Economía <small>(estimada)</small></div>
          <div class="kps k1">
            ${precio !== null ? tarjeta('Ahorro solar estimado', euro(a, 'auto'), euro(b, 'auto'), { c: C.venta, unidad: '€' }) : ''}
            ${precio !== null ? tarjeta('Coste estimado de electricidad importada', euro(a, 'imp'), euro(b, 'imp'), { c: C.red, alReves: true, unidad: '€' }) : ''}
          </div>
          ${precio !== null ? `<div class="pie">Coste = ${fmt(a ? a.imp : null, 1)} kWh importados × ${fmt(precio, 3)} €/kWh; ahorro = solar autoconsumida × el mismo precio. Es el <b>precio de red actual del Cargador</b> aplicado a todo el periodo, aunque en días pasados pudo ser otro: no es lo facturado. El coste del panel Energía (${this._precioHATxt()}) está en «Desglose de fuentes»; no se fuerza que coincidan.</div>` : '<div class="vacio">Sin precio configurado.</div>'}
        </div>
      </div>
      <div class="pie">▲▼ frente a ${conQue}${r.enCurso ? (dia ? `, con las mismas horas cerradas (hasta las ${X.hh}:00)` : `, con los mismos días y hasta la misma hora (${X.hh}:00): periodo en curso`) : ''}${b ? '' : X.bPend ? ': leyendo el periodo de comparación…' : X.bInc ? `: no se compara porque ese periodo solo tiene estadísticas de ${X.cobB} de ${X.nB} días` : ': sin datos para comparar'}.
        ${a && X.cobA < X.nA ? `<b style="color:${C.mal}">Este periodo solo tiene estadísticas de ${X.cobA} de ${X.nA} días.</b>` : ''}
        ${this._estRango(r.ini, r.fin).length ? `<b style="color:${C.mal}">Incluye estadísticas corregidas o desplazadas (detalle en «Desglose de fuentes»).</b>` : ''}
        Fuente: estadísticas de los contadores acumulados del inversor (las del panel Energía)${hasta ? `, hasta ${hasta}` : ''}.${a && !dia ? ` ${a.n} días con datos.` : ''}</div>
    </section>`;
  }

  _flujosBloque(X) {
    const { a, s } = X;
    const tit = '<div class="st">Flujos de energía<span>kWh del periodo</span></div>';
    if (!s || s.error || !a) return `<section class="b h-flujos">${tit}<div class="vacio">${!s ? 'Leyendo…' : 'Sin datos en este periodo.'}</div></section>`;
    const en = this._en || {};
    const dentro = [];
    let notaCoche = '';
    if ((en.devices || []).length) {
      en.devices.forEach((d, i) => { const v = a[`dev${i}`]; if (v !== undefined && a.dias[`dev${i}`]) dentro.push({ k: `dev${i}`, lab: d.nombre, v, c: C.coche }); });
    } else if (this._cochePeriodo(a)) {
      const cp = this._cochePeriodo(a);
      dentro.push({ k: 'coche', lab: cp.medido ? 'Coche (Wallbox)' : 'Coche (calc.)', v: cp.total, c: C.coche, dash: !cp.medido });
      notaCoche = `Coche: ${cp.red !== null ? `${fmt(cp.sol, 1)} kWh de sol + ${fmt(cp.red, 1)} de red; ` : ''}${cp.txt}${cp.completo ? '' : ' (el resto va en «sin seguimiento»)'}. ${NOTA_COCHE}`;
    }
    let seguido = dentro.reduce((t, d) => t + d.v, 0);
    let aviso = '';
    if (seguido > a.cons + 0.05) {
      aviso = `<div class="pie" style="color:${C.mal}">Los consumos con seguimiento (${fmt(seguido, 1)} kWh) superan el consumo calculado (${fmt(a.cons, 1)} kWh): revisar los datos. No se dibujan para no falsear el balance.</div>`;
      dentro.length = 0; seguido = 0;
    }
    const sinSeg = Math.max(0, a.cons - seguido);
    const cols = [
      [{ k: 'sol', lab: 'Solar', v: a.fv, c: C.sol }, { k: 'red', lab: 'Compra de red', v: a.imp, c: C.red }],
      [{ k: 'casa', lab: 'Consumo casa', v: a.cons, c: C.casa }, { k: 'venta', lab: 'Venta a red', v: a.exp, c: C.venta }],
      [...dentro, { k: 'sin', lab: 'Sin seguimiento', v: sinSeg, c: C.sin, dash: true }],
    ];
    const enl = [
      { de: 'sol', a: 'casa', v: a.auto, c: C.sol, t: `Solar → casa ${fmt(a.auto, 1)} kWh` },
      { de: 'red', a: 'casa', v: a.imp, c: C.red, t: `Red → casa ${fmt(a.imp, 1)} kWh` },
      { de: 'sol', a: 'venta', v: a.exp, c: C.venta, t: `Solar → venta ${fmt(a.exp, 1)} kWh` },
      ...dentro.map((d) => ({ de: 'casa', a: d.k, v: d.v, c: d.c, dash: d.dash, t: `${d.lab} ${fmt(d.v, 1)} kWh` })),
      { de: 'casa', a: 'sin', v: sinSeg, c: C.sin, dash: true, t: `Sin seguimiento ${fmt(sinSeg, 1)} kWh` },
    ];
    const barras = `<div class="sub">Producción ${fmt(a.fv, 1)} kWh → casa ${fmt(a.auto, 1)} · venta ${fmt(a.exp, 1)}</div>
      <div class="barra">${a.fv > 0 ? `<i style="width:${(a.auto / a.fv) * 100}%;background:${C.sol}"></i><i style="width:${(a.exp / a.fv) * 100}%;background:${C.venta}"></i>` : ''}</div>
      <div class="sub">Consumo ${fmt(a.cons, 1)} kWh ← sol ${fmt(a.auto, 1)} · red ${fmt(a.imp, 1)}</div>
      <div class="barra">${a.cons > 0 ? `<i style="width:${(a.auto / a.cons) * 100}%;background:${C.sol}"></i><i style="width:${(a.imp / a.cons) * 100}%;background:${C.red}"></i>` : ''}</div>`;
    return `<section class="b h-flujos">${tit}
      ${this._sankey(cols, enl)}
      ${aviso}
      <div class="pie">Sin batería: la venta solo puede salir del sol y el consumo es solar autoconsumida + compra. «Sin seguimiento detallado» es la parte del consumo que ningún medidor separa${dentro.length ? '' : ' (hoy, toda la casa)'}. ${notaCoche}</div>
      ${barras}
    </section>`;
  }

  _cochePeriodo(a) {
    if (!a) return null;
    const nInt = Math.max(a.dias.cs || 0, a.dias.cr || 0);
    const cs = a.cs || 0; const cr = a.cr || 0;
    const intT = cs + cr;
    const nW = this._e.coche_wallbox_total ? a.dias.cw || 0 : 0;
    if (nW && nW === a.n) {
      const total = Math.max(0, a.cw || 0);
      const okR = nInt === a.n && intT > 0.005;
      const sol = okR ? total * (cs / intT) : null;
      const red = okR ? total - sol : null;
      const rep = okR ? `reparto sol/red con la proporción de las integrales de HA (${fmt(intT, 2)} kWh integrados)`
        : total < 0.005 ? 'sin carga en el periodo' : 'sin reparto sol/red: faltan las integrales de HA en algún día';
      return { total, sol, red, medido: true, completo: true, txt: `energía medida por el Wallbox; ${rep}` };
    }
    if (!nInt) return null;
    const falta = this._e.coche_wallbox_total ? ` · el contador del Wallbox solo tiene estadística de ${nW} de ${a.n} días, así que se usa la integral` : '';
    return { total: intT, sol: cs, red: cr, medido: false, completo: nInt === a.n,
      txt: `integral de HA, reparto calculado por el gestor del Cargador${nInt < a.n ? ` · solo ${nInt} de ${a.n} días` : ''}${falta}` };
  }

  _fuentesBloque(X) {
    const { a, s } = X;
    const tit = '<div class="st">Desglose de fuentes<span>kWh y € del periodo</span></div>';
    if (!s || s.error || !a) return `<section class="b h-fuentes">${tit}<div class="vacio">${!s ? 'Leyendo…' : 'Sin datos en este periodo.'}</div></section>`;
    const en = this._en || {};
    const precio = this._n('precio');
    const fila = (fuente, v, coste, tipo, nota = '', neg = false) => `<div class="tf">
        <div class="tfn">${fuente} ${etiqueta(tipo)}${nota ? `<div class="tfx">${nota}</div>` : ''}</div>
        <div class="tfv">${v === null || v === undefined ? '—' : `${neg && v < 0 ? '−' : ''}${fmt(Math.abs(v), 2)}`}<small> kWh</small></div>
        <div class="tfc">${coste}</div></div>`;
    const costeHA = en.cost && a.dias.cost ? a.cost : null;
    const cobCoste = costeHA !== null && a.dias.cost < a.n ? `solo ${a.dias.cost} de ${a.n} días` : '';
    const comp = this._compensacion(a);
    const est = precio !== null ? a.imp * precio : null;
    const cgOk = a.dias.cg === a.n;
    const C_ = this._cochePeriodo(a);
    const coche = C_ ? C_.total : null;
    const estL = this._estRango(X.r.ini, X.r.fin);
    const tagE = estL.length ? ` ${etiqueta('rec')}` : '';
    const avisoE = estL.length ? `<div class="pie" style="color:${C.mal}"><b>Este periodo incluye estadísticas corregidas o desplazadas.</b> En esos tramos los totales diarios de producción, compra y venta son los reales (en los reconstruidos, los de la app del inversor), salvo en un hueco; el reparto por horas no es la curva medida.<ul class="estl">${this._estLista(estL)}</ul></div>` : '';
    const eur = (v) => (v === null || v === undefined ? '' : `${fmt(v, 2)} €`);
    return `<section class="b h-fuentes">${tit}
      <div class="tabla">
        <div class="tf th"><div>Fuente</div><div>Energía</div><div>Coste</div></div>
        <div class="tsec">Datos originales del inversor · contadores acumulados</div>
        ${fila(`Producción fotovoltaica${tagE}`, a.fv, '', 'med', tagE ? 'Incluye tramos corregidos (ver aviso).' : '')}
        ${fila(`Importada de la red${tagE}`, a.imp, costeHA !== null ? `${eur(costeHA)}<small>panel Energía</small>` : '', 'med', costeHA !== null ? `Coste según el panel Energía, con ${this._precioHATxt()}${cobCoste ? ` · ${cobCoste}` : ''}. Si HA estuvo parado, esas horas no se valoran.` : '')}
        ${fila(`Exportada a la red${tagE}`, a.exp, comp ? `${eur(comp.v)}<small>compensación</small>` : '', 'med', comp ? esc(comp.txt) : '')}
        ${this._e.cargas_total ? fila(`Consumo de cargas${tagE}`, cgOk ? a.cg : null, '', 'sig', cgOk ? 'Contador del equipo, calculado por el inversor con su sensor de red y el inversor (no hay medidor de hogar). No forma parte del panel Energía. Incluye el coche.' : 'Sin estadística en todos los días del periodo.') : ''}
        <div class="tsec">Valores derivados</div>
        ${fila('Neto de red (compra − venta)', a.imp - a.exp, '', 'calc', '', true)}
        ${fila('Solar autoconsumida (producción − venta)', a.auto, precio !== null ? `${eur(a.auto * precio)}<small>ahorro est.</small>` : '', 'calc')}
        ${fila('Consumo de la casa (producción + compra − venta)', a.cons, '', 'calc', 'Incluye el coche.')}
        ${cgOk ? fila('Diferencia: cargas del inversor − consumo calculado', a.cg - a.cons, '', 'calc', 'Las dos cifras salen de las mismas medidas (FV y red): no es un contraste independiente. Fuera de los tramos corregidos coinciden en ±0,02 kWh por día; una diferencia mayor indica estadísticas corregidas en un contador y no en el otro.', true) : ''}
        ${coche !== null ? fila(C_.medido ? 'Coche · Wallbox (energía añadida)' : 'Coche (sol + red)', coche, precio !== null && C_.red !== null ? `${eur(C_.red * precio)}<small>red al coche est.</small>` : '', C_.medido ? 'med' : 'est', `${C_.red !== null ? `☀️ ${fmt(C_.sol, 2)} + red ${fmt(C_.red, 2)} kWh, ` : ''}${C_.txt}. ${NOTA_COCHE}`) : ''}
        ${coche !== null && C_.completo ? fila('Casa sin el coche', Math.max(0, a.cons - coche), '', 'calc', C_.medido ? 'Consumo calculado − energía del Wallbox.' : 'Consumo calculado − integral del coche.') : ''}
        <div class="tsec">Totales del periodo</div>
        ${fila('Coste estimado de la importación', a.imp, precio !== null ? `<b>${eur(est)}</b><small>precio del Cargador</small>` : '—', 'est', precio !== null ? `${fmt(precio, 3)} €/kWh actuales del Cargador para todo el periodo.` : '')}
        ${costeHA !== null ? fila(`Coste de la importación · panel Energía${tagE}`, a.imp, `<b>${eur(costeHA)}</b><small>panel Energía</small>`, 'ha', `${this._precioHATxt()}${cobCoste ? ` · ${cobCoste}` : ''}. Distinto del precio del Cargador: no se fuerza que coincidan.`) : ''}
      </div>
      ${avisoE}
    </section>`;
  }

  _grafBloque(X) {
    const { r, s, dia } = X;
    if (!s || s.error) return '';
    if (dia) {
      const inf = this._informeDia(r, X.hA, X.hB);
      return `<section class="b h-graf">${inf.graf}${inf.datos}</section>`;
    }
    const buckets = []; const et = [];
    if (r.tipo === 'anio') {
      for (let m = 0; m < 12; m += 1) {
        const i0 = new Date(r.ini.getFullYear(), m, 1); const i1 = new Date(r.ini.getFullYear(), m + 1, 1);
        const bm = this._bucket(this._suma(i0, i1), `${MESES[m]} ${r.ini.getFullYear()}`);
        if (this._estRango(i0, i1).length) bm.txt += ` <small style="color:${C.mal}">incluye días con datos reconstruidos o desplazados</small>`;
        buckets.push(bm);
        if (m % 2 === 0) et.push([m, MESES[m]]);
      }
    } else {
      let i = 0;
      for (let d = new Date(r.ini); d < r.fin; d = masDias(d, 1), i += 1) {
        buckets.push(this._bucketEst(this._bucket(this._suma(d, masDias(d, 1)), `${DIAS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]}`, ymd(d)), ymd(d)));
        if (r.tipo === 'semana' || d.getDate() === 1 || d.getDate() % 7 === 1) et.push([i, r.tipo === 'semana' ? DIAS[d.getDay()] : String(d.getDate())]);
      }
    }
    return `<section class="b h-graf"><div class="st">Consumo y venta · ${r.tipo === 'anio' ? 'por mes' : 'por día'}<span>kWh</span></div>
      ${this._barras('periodo', buckets, { H: 140, etiquetas: et })}
      <div class="ley"><span style="--c:${C.sol}">Consumo con sol</span><span style="--c:${C.red}">Consumo de red</span><span style="--c:${C.venta}">Energía exportada (bajo cero)</span>${buckets.some((b) => b.est) ? EST_LEY : ''}</div></section>`;
  }

  _informeDia(r, hA, hB) {
    const okH = (x) => x && !x.error;
    const hoy = ymd(r.ini) === ymd(new Date());
    const st = `<div class="st">Hora a hora<span>kWh${hoy ? ' · horas cerradas' : ''}</span></div>`;
    if (!hA) return { datos: '', graf: `${st}<div class="vacio">Leyendo las estadísticas por hora…</div>` };
    if (hA.error) return { datos: '', graf: `${st}<div class="vacio">No se pudieron leer las estadísticas por hora.</div>` };
    const horas = Object.keys(hA).map(Number).sort((x, y) => x - y);
    if (!horas.length) return { datos: '', graf: `${st}<div class="vacio">Sin estadísticas por hora este día.</div>` };
    const kwp = nf(this._config.kwp);
    const nomB = r.anio ? 'hace un año' : 'día anterior';
    const estA = this._estHoras(ymd(r.ini));
    const estB = this._estHoras(ymd(r.iniA));
    const detA = this._horasSinConsumo(r.ini, hA, estA);
    const detB = okH(hB) ? this._horasSinConsumo(r.iniA, hB, estB) : new Set();
    const buckets = []; const compara = [];
    for (let h = 0; h < 24; h += 1) {
      const x = hA[h] ? totales({ fv: hA[h].fv || 0, imp: hA[h].imp || 0, exp: hA[h].exp || 0 }, 1) : null;
      const y = okH(hB) && hB[h] && !estB.has(h) && !detB.has(h) ? hB[h].fv || 0 : null;
      compara.push(y);
      const bk = this._bucket(x, `${h}:00–${h + 1}:00`);
      if (y !== null) bk.txt += ` <span style="--c:var(--secondary-text-color)">producción ${nomB} ${fmt(y, 2)}</span>`;
      if (estA.has(h)) { bk.est = true; bk.txt += ` <small style="color:${C.mal}">${TIPOS_EST[estA.get(h).tipo].l}: no es la curva medida</small>`; }
      else if (detA.has(h)) { bk.est = true; bk.txt += ` <small style="color:${C.mal}">${SIN_CONSUMO}</small>`; }
      buckets.push(bk);
    }
    const horasO = horas.filter((h) => !estA.has(h) && !detA.has(h));
    const max = (k) => horasO.reduce((m, h) => ((hA[h][k] || 0) > (m ? hA[m.h][k] || 0 : -1) ? { h } : m), null);
    const pmax = max('fv'); const cmax = max('imp'); const vmax = max('exp');
    const conSol = horasO.filter((h) => (hA[h].fv || 0) >= 0.05);
    const tiposA = [...new Set([...estA.values()])];
    const nMarc = estA.size + detA.size;
    const sinEst = nMarc ? ` <small>(sin las ${nMarc} h ${estA.size === 24 ? 'del día' : 'marcadas'})</small>` : '';
    const tramo = (h) => `${h}–${h + 1} h`;
    const fila = (l, v) => `<div class="fila"><span>${l}</span><b>${v}</b></div>`;
    const fvPico = pmax ? hA[pmax.h].fv || 0 : 0;
    const esperadas = Math.round((r.fin - r.ini) / 3600000);
    const datos = `${estA.size ? `<div class="pie" style="color:${C.mal}"><b>${estA.size === 24 ? 'Todas las horas de este día' : `${estA.size} h de este día`} tienen datos reconstruidos o desplazados</b> (barras translúcidas): no son la curva medida.<ul class="estl">${this._estLista(tiposA)}</ul></div>` : ''}
      ${detA.size ? `<div class="pie" style="color:${C.mal}"><b>${detA.size} h sin consumo registrado</b> (${[...detA].sort((x, y) => x - y).map(tramo).join(', ')}): posibles contadores parados (detectado, no declarado en «periodos_estimados»). Se dibujan translúcidas y no cuentan para las cifras horarias; su energía suele aparecer de golpe en la primera hora con lectura.</div>` : ''}
      <div class="filas" style="margin-top:10px">
        ${fila(`☀️ Hora de más producción${sinEst}`, pmax && fvPico >= 0.05 ? `${tramo(pmax.h)} · ${fmt(fvPico, 2)} kWh${kwp ? ` (${Math.round((fvPico / kwp) * 100)} % del pico)` : ''}` : '—')}
        ${fila(`Horas con producción${sinEst}`, conSol.length ? `${conSol.length} h · de ${conSol[0]} a ${conSol[conSol.length - 1] + 1} h` : '—')}
        ${fila(`🔌 Hora de más compra${sinEst}`, cmax && (hA[cmax.h].imp || 0) >= 0.05 ? `${tramo(cmax.h)} · ${fmt(hA[cmax.h].imp, 2)} kWh` : '—')}
        ${fila(`↗️ Hora de más venta${sinEst}`, vmax && (hA[vmax.h].exp || 0) >= 0.05 ? `${tramo(vmax.h)} · ${fmt(hA[vmax.h].exp, 2)} kWh` : '—')}
        ${!hoy && horas.length < esperadas ? fila('Estadística horaria', `<span style="color:${C.mal}">${horas.length} de ${esperadas} h</span>`) : ''}
        ${detA.size ? fila('Horas sin consumo registrado (detectadas)', `<span style="color:${C.mal}">${detA.size} h</span>`) : ''}
      </div>
      <div class="pie">Horas con producción: al menos 0,05 kWh en la hora. Con contadores parados (HA o el inversor sin comunicar), la energía de esas horas aparece de golpe en la primera hora con lectura.</div>`;
    const lineas = compara.some((v) => v !== null) ? [{ vals: compara, c: 'var(--secondary-text-color)' }] : [];
    const hEt = [[0, '0 h'], [6, '6'], [12, '12'], [18, '18'], [23, '23']];
    const graf = `${st}
        ${this._barras('periodo', buckets, { H: 140, etiquetas: hEt, lineas })}
        <div class="ley"><span style="--c:${C.sol}">Consumo con sol</span><span style="--c:${C.red}">Consumo de red</span><span style="--c:${C.venta}">Energía exportada (bajo cero)</span>${lineas.length ? `<span class="dash" style="--c:var(--secondary-text-color)">Producción ${nomB}${estB.size || detB.size ? ' (sin sus horas marcadas)' : ''}</span>` : ''}${nMarc ? EST_LEY : ''}</div>`;
    return { datos, graf };
  }

  _horasSinConsumo(d0, horas, est) {
    const out = new Set();
    if (!horas || horas.error) return out;
    const ahora = Date.now();
    Object.keys(horas).map(Number).forEach((h) => {
      if (est.has(h)) return;
      const fin = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate(), h + 1).getTime();
      if (fin > ahora) return;
      const x = horas[h];
      if ((x.fv || 0) + (x.imp || 0) - (x.exp || 0) <= UMBRAL_PARADA) out.add(h);
    });
    return out;
  }

  _recordsBloque() {
    const r = this._records();
    if (!r) return `<section class="b h-records"><div class="st">Récords</div><div class="vacio">${this._stats ? 'Sin estadísticas diarias.' : 'Leyendo…'}</div></section>`;
    const fm = (k) => `${MESES[Number(k.slice(5, 7)) - 1]} ${k.slice(0, 4)}`;
    const item = (icon, c, l, rec, campo) => {
      if (rec.leyendo) return `<div class="rec"><ha-icon icon="${icon}" style="color:${c}"></ha-icon><div><div class="rv">…</div><div class="rl2">${l} · comprobando días completos</div></div></div>`;
      if (rec.nada) return `<div class="rec"><ha-icon icon="${icon}" style="color:${c}"></ha-icon><div><div class="rv">—</div><div class="rl2">${l} · sin días completos entre los candidatos</div></div></div>`;
      const salto = rec.saltados.length ? `<div class="rl3">Descartado${rec.saltados.length > 1 ? 's' : ''} por datos incompletos: ${rec.saltados.map(fd).join(', ')}</div>` : '';
      const et = this._estDiaTxt(rec.k);
      const estR = et ? `<div class="rl3" style="color:${C.mal}">${et}: total del día real, reparto por horas no medido</div>` : '';
      return `<div class="rec" data-act="dia" data-arg="${rec.k}" role="button" tabindex="0" title="Ver el informe de ese día"><ha-icon icon="${icon}" style="color:${c}"></ha-icon>
        <div><div class="rv">${kwh(rec.x[campo])}</div><div class="rl2">${l} · ${fd(rec.k)}</div>${estR}${salto}</div></div>`;
    };
    return `<section class="b h-records">
      <div class="st">Récords<span>desde ${fd(r.primero)}</span></div>
      <div class="recs">
        ${item('mdi:trophy-outline', C.sol, 'Mejor día de producción', r.dia, 'fv')}
        ${r.mes ? `<div class="rec"><ha-icon icon="mdi:calendar-star" style="color:${C.sol}"></ha-icon><div><div class="rv">${kwh(r.mes.v)}</div><div class="rl2">Mejor mes de producción · ${fm(r.mes.k)}${r.mes.k === r.mesActual ? ' (en curso)' : ''} · ${r.mes.n} días con datos</div></div></div>` : ''}
        ${item('mdi:transmission-tower-export', C.venta, 'Día de más venta', r.venta, 'exp')}
        ${item('mdi:leaf', C.venta, 'Día de menos compra', r.compraMin, 'imp')}
      </div>
      <div class="pie">Solo días cerrados con estadística completa y sin contadores parados en el cambio de día; los días de un hueco sin corregir no cuentan. Toca un récord diario para abrir su informe.</div>
    </section>`;
  }

  _bucketEst(bk, k) {
    const et = this._estDiaTxt(k);
    if (et) { bk.est = true; bk.txt += ` <small style="color:${C.mal}">${et}: ${this._estHueco(k) ? 'el total de este día NO es el real' : 'total del día real, horas no medidas'}</small>`; }
    return bk;
  }

  _bucket(x, nombre, k = null) {
    const lk = k ? ` <button class="lk" data-act="dia" data-arg="${k}">Informe del día ›</button>` : '';
    if (!x) return { up: [], down: [], txt: `<b>${esc(nombre)}</b> sin datos` };
    return {
      up: [{ v: x.auto, c: C.sol }, { v: x.imp, c: C.red }],
      down: [{ v: x.exp, c: C.venta }],
      txt: `<b>${esc(nombre)}</b> <span style="--c:${C.sol}">producción ${fmt(x.fv, 2)}</span> <span style="--c:${C.casa}">consumo ${fmt(x.cons, 2)}</span> <span style="--c:${C.red}">compra ${fmt(x.imp, 2)}</span> <span style="--c:${C.venta}">venta ${fmt(x.exp, 2)}</span> <small>kWh</small>${lk}`,
    };
  }

  _fijas() {
    const s = this._stats;
    if (!s || s.error) return `<section class="b h-d30"><div class="st">Producción solar · últimos 30 días</div><div class="vacio">${s ? 'No se pudieron leer las estadísticas.' : 'Leyendo…'}</div></section><section class="b h-m13"><div class="st">Producción solar · últimos 13 meses</div></section>`;
    const hoy = dia0(new Date());
    const d30 = []; const e30 = [];
    let tot30 = 0;
    for (let i = 29; i >= 0; i -= 1) {
      const d = masDias(hoy, -i);
      const x = s.dias[ymd(d)];
      const v = x && x.fv !== undefined ? x.fv : null;
      if (v !== null) tot30 += v;
      d30.push(this._bucketEst({ up: [{ v: v || 0, c: C.sol }], txt: `<b>${DIAS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]}</b> <span style="--c:${C.sol}">${v === null ? 'sin datos' : fmt(v, 2) + ' kWh'}</span>${i === 0 ? ' <small>(hoy, horas cerradas)</small>' : ''} <button class="lk" data-act="dia" data-arg="${ymd(d)}">Informe del día ›</button>` }, ymd(d)));
      if (d.getDate() === 1 || i === 29 || i === 0) e30.push([29 - i, i === 0 ? 'hoy' : `${d.getDate()}/${d.getMonth() + 1}`]);
    }
    const m13 = []; const e13 = [];
    for (let i = 12; i >= 0; i -= 1) {
      const m0 = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
      const x = this._suma(m0, new Date(m0.getFullYear(), m0.getMonth() + 1, 1));
      m13.push({ up: [{ v: x ? x.fv : 0, c: C.sol }], txt: `<b>${MESES[m0.getMonth()]} ${m0.getFullYear()}</b> <span style="--c:${C.sol}">${x ? fmt(x.fv, 1) + ' kWh' : 'sin datos'}</span>${x ? ` <small>${x.n} días con datos</small>` : ''}${i === 0 ? ' <small>(mes en curso)</small>' : ''}${this._estRango(m0, new Date(m0.getFullYear(), m0.getMonth() + 1, 1)).length ? ` <small style="color:${C.mal}">incluye días con datos reconstruidos o desplazados</small>` : ''}` });
      if (i % 3 === 0) e13.push([12 - i, `${MESES[m0.getMonth()]}${m0.getMonth() === 0 || i === 12 ? ' ' + String(m0.getFullYear()).slice(2) : ''}`]);
    }
    return `<section class="b h-d30">
      <div class="st">Producción solar · últimos 30 días<span>kWh · fija · total ${fmt(tot30, 0)} kWh</span></div>
      ${this._barras('d30', d30, { H: 110, etiquetas: e30 })}
      ${d30.some((b) => b.est) ? `<div class="ley">${EST_LEY}</div>` : ''}
    </section>
    <section class="b h-m13">
      <div class="st">Producción solar · últimos 13 meses<span>kWh · fija</span></div>
      ${this._barras('m13', m13, { H: 110, etiquetas: e13 })}
    </section>`;
  }

  _inversor() {
    const dc = this._n('fv');
    const ac = this._n('ac');
    const cad = this._e.fv_dc ? this._n('fv_dc') : null;
    const ef = cad !== null && dc !== null && dc >= 0.3 ? (cad / dc) * 100 : null;
    const efNo = cad === null || dc === null ? 'sin lectura de la cadena o de la FV' : dc < 0.3 ? (dc < PF_MIN ? 'inversor sin producción' : 'producción por debajo de 0,3 kW: el cociente no es fiable') : '';
    const t = this._n('temp');
    const kwp = nf(this._config.kwp);
    const g = this._n('radiacion');
    const m0 = dia0(new Date()).getTime();
    const eFv = this._integra('fv_1min', m0);
    const hRad = this._integra('radiacion', m0);
    const indice = kwp && eFv !== null && hRad !== null && hRad > 200 ? (eFv / (kwp * (hRad / 1000))) * 100 : null;
    const dato = (key, v, l, c, nota = '') => `<div class="d"${key ? this._tap(key) : ''}><div class="dv"${c ? ` style="color:${c}"` : ''}>${v}</div><div class="dl">${l}${nota ? `<div class="dn">${nota}</div>` : ''}</div></div>`;
    const series = [
      { k: 'fv_1min', nombre: 'FV', c: C.sol, area: true },
      { k: 'ac_1min', nombre: 'Salida AC', c: C.ac },
      kwp ? { k: 'radiacion', nombre: 'Potencial estimado por radiación', c: C.casa, dash: true, tf: (v) => (v >= 0 ? (kwp * v) / 1000 : null) } : null,
    ].filter((s) => s && this._e[s.k]);
    const curvaT = this._e.temp_1min
      ? `<div class="st" style="margin-top:14px">Temperatura del inversor · 24 h</div>${this._curva('temp', 24, [{ k: 'temp_1min', nombre: 'Temperatura', c: C.mal }], { H: 90, unidad: '°C', dec: 1 })}`
      : '';
    return `<section class="b i-pot">
      <div class="st">Potencia del inversor<span>medida · en directo</span></div>
      <div class="datos">
        ${dato('fv', dc !== null ? fmt(dc, 2) + ' kW' : '—', 'Potencia FV', C.sol, 'según el inversor; equivale a la salida AC')}
        ${dato('ac', ac !== null ? fmt(ac, 2) + ' kW' : '—', 'Salida AC del inversor', C.ac)}
        ${this._e.fv_dc ? dato('fv_dc', cad !== null ? fmt(cad, 2) + ' kW' : '—', 'FV cadena (DC)', C.sol, 'pv1, antes del inversor') : ''}
        ${this._e.fv_dc ? dato(null, ef !== null ? fmt(ef, 1) + ' %' : '—', 'FV cadena (DC) / FV (calc.)', null, ef !== null ? 'con FV ≥ 0,3 kW; por encima de 100 % = pérdidas del inversor' : `no disponible: ${efNo}`) : ''}
        ${this._e.temp ? dato('temp', t !== null ? fmt(t, 1) + ' °C' : '—', 'Temperatura interna') : ''}
        ${this._e.radiacion ? dato('radiacion', g !== null ? Math.round(g) + ' W/m²' : '—', 'Radiación ahora', null, 'estación meteorológica') : ''}
        ${this._e.radiacion && kwp ? dato(null, indice !== null ? Math.round(indice) + ' %' : '—', 'Producción frente a la radiación hoy', null, indice !== null ? 'orientativo' : 'orientativo · falta radiación suficiente') : ''}
        ${kwp ? dato(null, dc !== null ? Math.round((dc / kwp) * 100) + ' %' : '—', 'Potencia sobre el pico nominal', null, `${fmt(kwp, 2)} kWp (configuración de la tarjeta)`) : ''}
      </div>
      ${this._e.radiacion && kwp ? `<div class="pie">La radiación es la de la estación de referencia (horizontal), no la de un sensor en los paneles. «Potencial estimado» = ${fmt(kwp, 2)} kWp × radiación / 1000 W/m², sin pérdidas: en invierno los paneles inclinados pueden superar el 100 %.</div>` : ''}
    </section>
    <section class="b i-curva">
      <div class="st">Curva solar · últimas 24 h<span>kW · copias de 1 min${kwp && this._e.radiacion ? ' · radiación de la estación' : ''}</span></div>
      ${this._curva('inv', 24, series, { H: 140 })}
      ${curvaT}
    </section>`;
  }

  _contadores() {
    const fila = (key, l) => (this._e[key] ? `<div class="fila"${this._tap(key)}><span>${l}</span><b>${esc(this._txt(key) || '—')}</b></div>` : '');
    const grupo = (tit, nota, filas) => (filas.trim() ? `<div class="cgrp"><div class="sub2">${tit}</div><div class="cnota">${nota}</div>${filas}</div>` : '');
    return `<section class="b i-cont">
      <div class="st">Contadores<span>tal como los publican; cada grupo tiene su propio reinicio</span></div>
      <div class="cgrid">
        ${grupo('Inversor · diarios que reinicia el equipo', 'Se ponen a cero según el reloj del inversor.', fila('fv_diaria', 'Producción FV') + fila('cargas_diaria', 'Consumo de cargas'))}
        ${grupo('Inversor · diarios que reinicia Home Assistant', 'La integración los pone a cero a las 00:00 de HA.', fila('imp_diaria', 'Importada de la red') + fila('exp_diaria', 'Exportada a la red'))}
        ${grupo('Contadores diarios de HA (utility_meter)', 'Calculados por energy.yaml sobre los acumulados; reinicio a las 00:00. Son los de «Hoy».', fila('fv_hoy', 'Producción FV') + fila('imp_hoy', 'Importada de la red') + fila('exp_hoy', 'Exportada a la red'))}
        ${grupo('Acumulados · fuente del panel Energía', 'No se reinician. Sus estadísticas alimentan el panel Energía y el Histórico.', fila('fv_total', 'Producción FV') + fila('imp_total', 'Importada de la red') + fila('exp_total', 'Exportada a la red'))}
        ${grupo('Acumulado informativo', 'No forma parte de los contadores del panel Energía.', fila('cargas_total', 'Consumo de cargas'))}
      </div>
    </section>`;
  }

  _equipo() {
    const fila = (key, l) => {
      const s = this._st(key);
      if (!this._e[key]) return '';
      return `<div class="fila"${this._tap(key)}><span>${l}<small>${s ? ' · cambió hace ' + hace(fecha(s.last_changed)) : ''}</small></span><b>${esc(this._txt(key) || '—')}</b></div>`;
    };
    return `<section class="b i-eq">
      <div class="st">Estado del equipo<span>solo lectura</span></div>
      ${fila('estado', 'Funcionamiento')}${fila('conexion', 'Conexión a la red')}${fila('ems', 'Modo de trabajo')}
      <div class="pie">Sin vista de batería: no se muestra SOC, carga ni descarga. El monedero es un saldo económico, no energía almacenada.</div>
    </section>`;
  }

  _render() {
    this._debe = false;
    if (!this._raiz) return;
    if (!this._hass || !this._config) {
      this._slots = null;
      this._raiz.innerHTML = '<div class="vacio">Cargando…</div>';
      return;
    }
    const ks = {
      ahora: ['flujo', 'hoy', 'curva', 'horas', 'dinero'],
      historico: ['periodo', 'flujos', 'fuentes', 'graf', 'records', 'fijas'],
      inversor: ['inversor', 'contadores', 'equipo'],
    }[this._tab];
    if (!this._slots || this._slotsTab !== this._tab) {
      this._raiz.innerHTML = `<div class="slot" data-k="cab"></div><div class="rejilla r-${this._tab}">${ks.map((k) => `<div class="slot" data-k="${k}"></div>`).join('')}</div>`;
      this._slots = {};
      this._html = {};
      this._pf = null;
      this._slotsTab = this._tab;
      this._raiz.querySelectorAll('.slot').forEach((n) => { this._slots[n.dataset.k] = n; });
    }
    const put = (k, h) => {
      if (this._html[k] !== h) { this._slots[k].innerHTML = h; this._html[k] = h; }
    };
    try {
      put('cab', this._cabecera());
      if (this._tab === 'ahora') {
        this._flujo();
        const D = this._datosHoy();
        put('hoy', this._hoy(D)); put('curva', this._curvaAhora()); put('horas', this._horasBloque(D)); put('dinero', this._dineroBloque(D));
      } else if (this._tab === 'historico') {
        const X = this._ctxPeriodo();
        put('periodo', this._periodo(X)); put('flujos', this._flujosBloque(X)); put('fuentes', this._fuentesBloque(X));
        put('graf', this._grafBloque(X)); put('records', this._recordsBloque()); put('fijas', this._fijas());
      } else { put('inversor', this._inversor()); put('contadores', this._contadores()); put('equipo', this._equipo()); }
    } catch (e) {
      put('cab', `<div class="vacio">HA Energy Solar: error al pintar (${esc(e.message)}).</div>`);
    }
  }
}

const CSS = `
:host { display: block; }
ha-card { display: block; overflow: hidden; container-type: inline-size; }
.vacio { padding: 12px 0; color: var(--secondary-text-color); font-size: 13px; }
[role="button"] { cursor: pointer; }
[role="button"]:focus-visible, button:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; border-radius: 10px; }
button { font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
button:disabled { cursor: default; opacity: .35; }

.hero { padding: 16px 16px 12px; border-bottom: 1px solid var(--divider-color);
  background: linear-gradient(160deg, color-mix(in srgb, var(--tono) 22%, transparent) 0%, color-mix(in srgb, var(--tono) 4%, transparent) 70%); }
.top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 12px; }
.estado { display: flex; gap: 12px; align-items: center; min-width: 0; }
.estado > ha-icon { --mdc-icon-size: 40px; flex: none; }
.t1 { font-size: 20px; font-weight: 600; color: var(--primary-text-color); line-height: 1.2; }
.t2 { font-size: 13px; color: var(--secondary-text-color); margin-top: 2px; }
.kw { font-size: 44px; font-weight: 300; line-height: 1; letter-spacing: -1px; color: var(--primary-text-color); text-align: right; white-space: nowrap; }
.kw .u { font-size: 16px; font-weight: 400; letter-spacing: 0; margin-left: 3px; color: var(--secondary-text-color); }
.kwl { font-size: 12px; letter-spacing: 0; color: var(--secondary-text-color); margin-top: 2px; }
.pills { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
.pill { display: flex; align-items: center; gap: 6px; padding: 5px 10px 5px 8px; border-radius: 999px; font-size: 12.5px;
  color: var(--primary-text-color); background: color-mix(in srgb, var(--c) 14%, var(--card-background-color, transparent));
  border: 1px solid color-mix(in srgb, var(--c) 35%, transparent); }
.pill ha-icon { --mdc-icon-size: 16px; color: var(--c); flex: none; }
.aviso { display: flex; gap: 10px; align-items: flex-start; margin-top: 12px; padding: 10px 12px; border-radius: 12px; font-size: 12.5px;
  color: var(--secondary-text-color); background: color-mix(in srgb, var(--c) 13%, var(--ha-card-background, var(--card-background-color, transparent)));
  border-left: 4px solid var(--c); }
.aviso ha-icon { --mdc-icon-size: 22px; color: var(--c); flex: none; }
.aviso b { display: block; font-size: 14px; color: var(--primary-text-color); margin-bottom: 1px; }
.solo { padding: 4px 16px 12px; border-bottom: 1px solid var(--divider-color); }

.slot { display: contents; }
.rejilla { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1px; background: var(--divider-color); grid-auto-flow: row dense; }
.b { padding: 14px 16px 16px; min-width: 0; background: var(--ha-card-background, var(--card-background-color, #fff)); }
.st { font-size: 12px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: var(--secondary-text-color); margin-bottom: 10px; }
.st span { font-weight: 400; text-transform: none; letter-spacing: 0; opacity: .8; margin-left: 6px; }
.st2 { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
.st2 .stt { margin: 0; opacity: 1; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; }
.st2 .chips { margin: 0; opacity: 1; }
.grp { font-size: 12.5px; font-weight: 600; color: var(--primary-text-color); margin: 12px 0 6px; }
.grp:first-child { margin-top: 0; }
.grp small { font-weight: 400; color: var(--secondary-text-color); }
.chips { display: inline-flex; gap: 4px; flex-wrap: wrap; }
.chip { padding: 5px 12px; min-height: 36px; border-radius: 999px; border: 1px solid var(--divider-color); background: transparent;
  font-size: 12.5px; font-weight: 500; text-transform: none; letter-spacing: 0; color: var(--primary-text-color); }
.chip.on { background: var(--primary-text-color); color: var(--card-background-color, #fff); border-color: var(--primary-text-color); }
.tag { display: inline-block; font-size: 12px; font-weight: 600; letter-spacing: .02em; padding: 0 5px; border-radius: 6px; vertical-align: 1px;
  color: var(--c); background: color-mix(in srgb, var(--c) 13%, transparent); white-space: normal; max-width: 100%; text-transform: none; }
small { font-size: max(12px, .85em); }
button.chip, .persel button, summary { min-height: 44px; min-width: 44px; box-sizing: border-box; }

.pf { position: relative; width: 100%; max-width: 400px; margin: 0 auto 4px; aspect-ratio: 320 / 250; }
.pf svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.ln { fill: none; stroke-width: 2.2; stroke-linecap: round; opacity: .14; transition: opacity .4s; }
.ln.calc { stroke-dasharray: 5 4; }
.ln.on { opacity: .6; }
.pn { position: absolute; width: 20%; aspect-ratio: 1; transform: translate(-50%, -50%); box-sizing: border-box; border-radius: 50%;
  border: 2.5px solid var(--c); background: var(--ha-card-background, var(--card-background-color, #fff));
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; transition: border-color .4s; }
.pn.calc { border-style: dashed; }
.pn ha-icon { --mdc-icon-size: 22px; color: var(--c); }
.pn.apagado { opacity: .7; }
.pn.apagado ha-icon { opacity: .5; }
.pv { font-size: 13.5px; font-weight: 600; color: var(--primary-text-color); line-height: 1.1; white-space: nowrap; }
.pv small { font-size: 12px; font-weight: 400; color: var(--secondary-text-color); }
.pl { position: absolute; top: calc(100% + 3px); font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; }
.pn.arriba .pl { top: auto; bottom: calc(100% + 3px); }
.pn[data-n="casa"] .pl { right: -6px; text-align: right; }
.pn[data-n="red"] .pl { left: -6px; }
.leyf { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 14px; font-size: 12px; color: var(--secondary-text-color); margin: 6px 0 4px; }
.leyf span::before { content: ''; display: inline-block; width: 18px; height: 0; margin-right: 5px; vertical-align: middle; border-top: 2.5px solid var(--secondary-text-color); }
.leyf .lc::before { border-top-style: dashed; }
.leyf .lp::before { width: 10px; border-top-color: var(--c); border-top-width: 4px; border-radius: 2px; }

.datos { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 12px; margin-top: 8px; }
.datos.d2 { margin-top: 4px; }
.chk { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px 10px; margin-top: 8px; padding: 6px 8px; border-radius: 12px;
  background: color-mix(in srgb, var(--primary-text-color) 4%, transparent); }
.d { padding: 6px 2px; min-width: 0; }
.dv { font-size: 16px; font-weight: 600; color: var(--primary-text-color); overflow-wrap: anywhere; }
.dl { font-size: 12px; color: var(--secondary-text-color); }
.dn { font-size: 12px; opacity: .85; margin-top: 1px; }
.coche { display: flex; align-items: center; gap: 10px; margin-top: 10px; padding: 8px 10px; border-radius: 12px; font-size: 12.5px;
  color: var(--secondary-text-color); background: color-mix(in srgb, ${C.coche} 9%, transparent); }
.coche > ha-icon { --mdc-icon-size: 26px; flex: none; }
.coche b { display: block; font-size: 14px; color: var(--primary-text-color); }
.coche .chev { margin-left: auto; color: var(--secondary-text-color); }

.hin { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px 20px; }
.dlok { color: ${C.venta}; font-weight: 600; white-space: nowrap; }
.dlmal { color: ${C.mal}; font-weight: 600; white-space: nowrap; }
.dl0 { color: var(--secondary-text-color); font-weight: 400; }
.sub { font-size: 12.5px; color: var(--secondary-text-color); margin: 8px 0 4px; }
.sub b { color: var(--primary-text-color); }
.sub2 { font-size: 12px; font-weight: 600; color: var(--primary-text-color); margin: 0 0 2px; }
.barra { display: flex; height: 8px; border-radius: 4px; overflow: hidden; background: color-mix(in srgb, var(--primary-text-color) 9%, transparent); }
.barra i { display: block; height: 100%; }
.pb { margin: 8px 0 10px; }
.pbh { display: flex; justify-content: space-between; align-items: baseline; font-size: 13px; color: var(--secondary-text-color); margin-bottom: 4px; }
.pbh b { font-size: 18px; font-weight: 600; color: var(--primary-text-color); }
.pbl { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; color: var(--secondary-text-color); margin-top: 3px; }
.pbl span::before { content: ''; display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 4px; background: var(--c); }
.filas { margin: 8px 0 10px; }
.fila { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; padding: 6px 2px; font-size: 13px;
  color: var(--secondary-text-color); border-bottom: 1px dashed var(--divider-color); }
.fila:last-child { border-bottom: none; }
.fila b { color: var(--primary-text-color); text-align: right; font-weight: 600; }
.fila small { color: var(--secondary-text-color); }

.ch { position: relative; }
.gw { position: relative; }
.graf { width: 100%; height: 100%; display: block; overflow: visible; touch-action: pan-y; }
.ax { position: absolute; inset: 0; pointer-events: none; font-size: 12px; color: var(--secondary-text-color); }
.ax .yl { position: absolute; right: 0; transform: translateY(-105%); background: color-mix(in srgb, var(--ha-card-background, var(--card-background-color, #fff)) 70%, transparent); padding: 0 2px; }
.ax .un { position: absolute; left: 0; top: -2px; font-weight: 600; }
.ax .xl { position: absolute; bottom: -3px; white-space: nowrap; }
.ax .xc { transform: translateX(-50%); }
.graf .gl { stroke: var(--divider-color); stroke-width: 1; stroke-dasharray: 3 3; vector-effect: non-scaling-stroke; }
.graf .cero { stroke: var(--secondary-text-color); stroke-width: 1; opacity: .6; vector-effect: non-scaling-stroke; }
.graf .cur { fill: var(--primary-text-color); opacity: .08; }
.ley { display: flex; flex-wrap: wrap; gap: 4px 12px; margin-top: 6px; font-size: 12px; color: var(--secondary-text-color); }
.ley span::before { content: ''; display: inline-block; width: 12px; height: 3px; margin-right: 5px; vertical-align: middle; background: var(--c); border-radius: 2px; }
.ley span.dash::before { background: repeating-linear-gradient(90deg, var(--c) 0 4px, transparent 4px 7px); }
.ley span.est::before { height: 9px; background: color-mix(in srgb, var(--c) 30%, transparent); border: 1px dashed var(--c); }
.estl { margin: 4px 0 0; padding-left: 18px; }
.estl li { margin: 2px 0; }
.ro { min-height: 20px; margin-top: 6px; font-size: 12.5px; color: var(--primary-text-color); display: flex; flex-wrap: wrap; gap: 2px 10px; align-items: baseline; }
.ro span[style]::before { content: ''; display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 4px; background: var(--c); }
.ro small, .ro .hint { color: var(--secondary-text-color); }

.sk { width: 100%; height: auto; display: block; max-height: 300px; overflow: visible; }
.sk text { font-size: 12px; fill: var(--secondary-text-color); }
.sk .sv { font-weight: 600; fill: var(--primary-text-color); }
.skley { display: none; list-style: none; margin: 8px 0 0; padding: 0; gap: 4px; font-size: 14px; color: var(--secondary-text-color); }
.skley li { display: flex; align-items: baseline; gap: 8px; }
.skley i { flex: none; width: 10px; height: 10px; border-radius: 3px; background: var(--c); }
.skley b { margin-left: auto; color: var(--primary-text-color); font-weight: 600; white-space: nowrap; }
@container (max-width: 480px) { .sk text { display: none; } .skley { display: grid; } }

.persel { display: flex; justify-content: space-between; align-items: center; gap: 8px 12px; flex-wrap: wrap; margin-bottom: 12px; }
.nav { display: flex; align-items: center; gap: 6px; }
.nav b { min-width: 110px; text-align: center; font-size: 15px; text-transform: capitalize; color: var(--primary-text-color); }
.pm { width: 40px; height: 40px; border-radius: 50%; border: 1px solid var(--divider-color); background: var(--card-background-color, transparent);
  display: flex; align-items: center; justify-content: center; }
.grupos { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px 20px; }
.gr { min-width: 0; }
.kps { display: grid; gap: 8px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.kps.k1 { grid-template-columns: minmax(0, 1fr); }
.kps.k3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.kps.k4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.prev { display: flex; align-items: center; gap: 8px; margin: 8px 0 2px; padding: 8px 10px; border-radius: 10px; font-size: 12.5px;
  color: var(--secondary-text-color); background: color-mix(in srgb, ${C.coche} 10%, transparent); }
.prev ha-icon { --mdc-icon-size: 20px; color: ${C.coche}; flex: none; }
.prev b { color: var(--primary-text-color); }
.cmpsel { align-items: center; }
.lk { border: none; background: none; padding: 0 2px; font-size: 12px; font-weight: 600; color: var(--primary-color); min-height: 28px; }
.fecha { font: inherit; font-size: 13px; color: inherit; background: transparent; border: 1px solid var(--divider-color); border-radius: 8px;
  padding: 3px 6px; min-height: 34px; margin-left: 6px; color-scheme: light dark; }
.cl { font-size: 12px; color: var(--secondary-text-color); margin-right: 2px; align-self: center; }
.recs { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
.rec { display: flex; gap: 8px; align-items: flex-start; padding: 8px 10px; border-radius: 12px; background: color-mix(in srgb, var(--primary-text-color) 4%, transparent); min-width: 0; }
.rec ha-icon { --mdc-icon-size: 22px; flex: none; }
.rv { font-size: 17px; font-weight: 600; color: var(--primary-text-color); white-space: nowrap; }
.rv small { font-size: 12px; font-weight: 400; color: var(--secondary-text-color); }
.rl2 { font-size: 12px; color: var(--secondary-text-color); }
.rl3 { font-size: 12px; color: var(--secondary-text-color); opacity: .85; margin-top: 2px; }

.kp { padding: 10px 12px; border-radius: 12px; background: color-mix(in srgb, var(--primary-text-color) 4%, transparent); min-width: 0; }
.kpv { font-size: 19px; font-weight: 500; color: var(--primary-text-color); overflow-wrap: anywhere; }
.kpv small { font-size: 12px; font-weight: 400; color: var(--secondary-text-color); }
.kp1 .kpv { font-size: 26px; font-weight: 400; }
.kpl { font-size: 12.5px; color: var(--secondary-text-color); margin-top: 1px; }
.kpd { font-size: 12px; min-height: 16px; margin-top: 3px; }
.kpd2 { font-size: 12px; color: var(--secondary-text-color); margin-top: 4px; line-height: 1.35; }
.pie { font-size: 12px; color: var(--secondary-text-color); margin-top: 8px; line-height: 1.4; }

.tabla { font-size: 13px; }
.tf { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(72px, auto); gap: 2px 12px; align-items: baseline; padding: 7px 2px;
  border-bottom: 1px dashed var(--divider-color); color: var(--primary-text-color); }
.tf.th { font-size: 12px; color: var(--secondary-text-color); font-weight: 600; border-bottom: 1px solid var(--divider-color); padding-top: 0; }
.tf.th div:not(:first-child) { text-align: right; }
.tfn { min-width: 0; }
.tfx { font-size: 12px; color: var(--secondary-text-color); margin-top: 2px; }
.tfv { text-align: right; white-space: nowrap; font-weight: 600; }
.tfv small, .tfc small { font-weight: 400; color: var(--secondary-text-color); }
.tfc { text-align: right; white-space: nowrap; }
.tfc small { display: block; font-size: 12px; }
.tsec { font-size: 12px; font-weight: 600; color: var(--secondary-text-color); margin: 12px 0 2px; text-transform: uppercase; letter-spacing: .03em; }

.cgrid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px 24px; }
.cgrp { min-width: 0; }
.cnota { font-size: 12px; color: var(--secondary-text-color); margin-bottom: 2px; }

@container (min-width: 680px) {
  .rejilla { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .a-curva, .h-periodo, .h-flujos, .h-graf, .i-curva { grid-column: 1 / -1; }
  .grupos { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .grupos .gr:last-child { grid-column: 1 / -1; }
  .grupos .gr:last-child .kps.k1 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .h-fuentes, .h-records { grid-column: 1 / -1; }
  .recs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .cgrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .i-cont { grid-column: 1 / -1; }
}
@container (min-width: 1040px) {
  .rejilla { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .a-flujo { grid-column: 1; }
  .a-hoy { grid-column: 2 / span 2; }
  .hin { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .a-curva { grid-column: 1 / span 2; }
  .a-horas { grid-column: 3; }
  .a-dinero { grid-column: 1 / -1; }
  .kps.k4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .grupos { grid-template-columns: 1.15fr 1.15fr 1fr; }
  .grupos .gr:last-child { grid-column: auto; }
  .grupos .gr:last-child .kps.k1 { grid-template-columns: minmax(0, 1fr); }
  .h-flujos { grid-column: 1 / span 2; }
  .h-fuentes { grid-column: 3; grid-row: span 2; }
  .h-graf { grid-column: 1 / span 2; }
  .h-d30 { grid-column: 1; }
  .h-m13 { grid-column: 2; }
  .h-records { grid-column: 3; }
  .recs { grid-template-columns: minmax(0, 1fr); }
  .i-pot { grid-column: 1; }
  .i-curva { grid-column: 2 / span 2; }
  .i-cont { grid-column: 1 / span 2; }
  .i-eq { grid-column: 3; }
}
@container (max-width: 420px) {
  .kw { font-size: 36px; }
  .t1 { font-size: 18px; }
  .estado > ha-icon { --mdc-icon-size: 32px; }
  .pn ha-icon { --mdc-icon-size: 18px; }
  .pv { font-size: 12px; }
  .b { padding: 12px 12px 14px; }
  .kps.k3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .kps.k3 > .kp1 { grid-column: 1 / -1; }
  .chk { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .chk > .d:last-child { grid-column: 1 / -1; }
  .kp1 .kpv { font-size: 22px; }
  .persel { justify-content: center; }
  .tf { grid-template-columns: minmax(0, 1fr) auto; }
  .tf .tfc { grid-column: 2; }
  .tf.th div:last-child { display: none; }
  .kps.k3 { grid-template-columns: minmax(0, 1fr); }
  .chk { grid-template-columns: minmax(0, 1fr); }
  .chk > .d:last-child { grid-column: auto; }
}
`;

if (!customElements.get('ha-energy-solar-card')) {
  customElements.define('ha-energy-solar-card', HaEnergySolarCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: 'ha-energy-solar-card',
    name: 'HA Energy Solar',
    description: 'Fotovoltaica (vista ahora, historico o inversor): flujo, hoy frente a ayer, histórico con flujos y desglose de fuentes, récords e inversor.',
  });
  console.info(`%c HA-ENERGY-SOLAR-CARD %c v${VERSION} `, 'background:#E9A936;color:#fff', 'background:#333;color:#fff');
}
