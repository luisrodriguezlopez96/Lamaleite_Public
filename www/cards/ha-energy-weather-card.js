const VERSION = '2.1.2';

const C = {
  lluvia: '#3478D4',
  hum: '#5AB0F0',
  sol: '#E3B505',
  fv: '#E9A936',
  temp: '#E07B39',
  max: '#D9542B',
  min: '#E8955A',
  gris: '#718092',
  ok: '#269B6B',
  mal: '#D95757',
  naranja: '#E8743B',
  hielo: '#5AB0F0',
  noche: '#3B4A8C',
  tormenta: '#6A5ACD',
};

const WEATHER = {
  'clear-night': ['Despejado', 'mdi:weather-night'],
  cloudy: ['Nublado', 'mdi:weather-cloudy'],
  exceptional: ['Excepcional', 'mdi:alert-circle-outline'],
  fog: ['Niebla', 'mdi:weather-fog'],
  hail: ['Granizo', 'mdi:weather-hail'],
  lightning: ['Tormenta', 'mdi:weather-lightning'],
  'lightning-rainy': ['Tormenta con lluvia', 'mdi:weather-lightning-rainy'],
  partlycloudy: ['Intervalos nubosos', 'mdi:weather-partly-cloudy'],
  pouring: ['Lluvia intensa', 'mdi:weather-pouring'],
  rainy: ['Lluvia', 'mdi:weather-rainy'],
  snowy: ['Nieve', 'mdi:weather-snowy'],
  'snowy-rainy': ['Aguanieve', 'mdi:weather-snowy-rainy'],
  sunny: ['Despejado', 'mdi:weather-sunny'],
  windy: ['Viento', 'mdi:weather-windy'],
  'windy-variant': ['Viento y nubes', 'mdi:weather-windy-variant'],
};
const NOCHE = { sunny: 'mdi:weather-night', partlycloudy: 'mdi:weather-night-partly-cloudy' };
const SOLEADO = ['sunny', 'partlycloudy'];
const TONO = {
  sunny: C.sol, partlycloudy: C.sol, 'clear-night': C.noche,
  rainy: C.lluvia, pouring: C.lluvia, 'lightning-rainy': C.tormenta, lightning: C.tormenta,
  snowy: C.hielo, 'snowy-rainy': C.hielo, hail: C.hielo, fog: C.gris, cloudy: C.gris,
  windy: C.gris, 'windy-variant': C.gris, exceptional: C.mal,
};

const SIN_DATO = ['unknown', 'unavailable', 'none', ''];
const LLUVIA_MIN = 0.2;
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const VISTAS = ['ahora', 'solar', 'webcam', 'historico'];

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (v, dec = 1) =>
  v === null || v === undefined || !Number.isFinite(v)
    ? '—'
    : new Intl.NumberFormat('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec, signDisplay: 'negative' }).format(v);
const nf = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : parseFloat(v);
  return Number.isFinite(n) ? n : null;
};
const fecha = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};
const pad = (n) => String(n).padStart(2, '0');
const sumar = (l) => l.reduce((a, b) => a + b, 0);
const media = (l) => (l.length ? sumar(l) / l.length : null);

let TZ;
const FMT = {};
function fP() {
  const k = String(TZ);
  if (!FMT[k]) {
    const o = { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
    try {
      FMT[k] = new Intl.DateTimeFormat('en-GB', { ...o, timeZone: TZ });
    } catch (e) {
      FMT[k] = new Intl.DateTimeFormat('en-GB', o);
    }
  }
  return FMT[k];
}
function P(t) {
  const o = {};
  for (const p of fP().formatToParts(new Date(t))) o[p.type] = p.value;
  return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour % 24, mi: +o.minute };
}
const ymd = (t) => { const p = P(t); return `${p.y}-${pad(p.m)}-${pad(p.d)}`; };
const hm = (t) => { const p = P(t); return `${pad(p.h)}:${pad(p.mi)}`; };
function dia0(t) {
  const p = P(t);
  let m = Date.UTC(p.y, p.m - 1, p.d) - (Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi) - Math.floor(t / 60000) * 60000);
  const q = P(m);
  if (q.h !== 0 || q.mi !== 0) m = Date.UTC(p.y, p.m - 1, p.d) - (Date.UTC(q.y, q.m - 1, q.d, q.h, q.mi) - m);
  return m;
}
const ymdP = (s) => s.split('-').map(Number);
const ymdAdd = (s, n) => { const [y, m, d] = ymdP(s); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const ymdT = (s) => { const [y, m, d] = ymdP(s); return dia0(Date.UTC(y, m - 1, d, 12)); };
const ymdDif = (a, b) => { const [y1, m1, d1] = ymdP(a); const [y2, m2, d2] = ymdP(b); return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000); };
const diaSem = (s) => { const [y, m, d] = ymdP(s); return DIAS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]; };
const ddmm = (s) => `${s.slice(8, 10)}/${s.slice(5, 7)}`;
const ddmmaa = (s) => `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;
const fechaHora = (t) => `${ddmm(ymd(t))} ${hm(t)}`;
const hace = (ms) => {
  if (ms === null || !Number.isFinite(ms)) return '—';
  const m = Math.max(0, Math.round(ms / 60000));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}`;
  return `${Math.floor(h / 24)} días`;
};

const MG10 = { nombre: 'Estación meteorológica', periodo: 10, retraso: 15, sondeo: 5 };
const MG10_NORMAL = MG10.periodo + MG10.retraso + MG10.sondeo;
const MG10_OBSOLETA = MG10_NORMAL + 3 * MG10.periodo;
const DIARIO_ULTIMA_DESCARGA = 12 * 60 + 30;

function frescuraMG(lecturaMs, ahoraMs) {
  if (lecturaMs === null || lecturaMs === undefined || !Number.isFinite(lecturaMs)) return { clase: 'sindatos', edad: null, t: null };
  const edad = Math.max(0, ahoraMs - lecturaMs);
  const min = edad / 60000;
  return { clase: min <= MG10_NORMAL ? 'actual' : min <= MG10_OBSOLETA ? 'retrasada' : 'obsoleta', edad, t: lecturaMs };
}

function frescuraDiaria(validadoHasta, ahoraMs) {
  if (!validadoHasta || !/^\d{4}-\d\d-\d\d$/.test(String(validadoHasta))) return { clase: 'sindatos', pendiente: false, faltan: null };
  const ayer = ymdAdd(ymd(ahoraMs), -1);
  const faltan = Math.max(0, ymdDif(validadoHasta, ayer));
  if (faltan === 0) return { clase: 'actual', pendiente: false, faltan };
  const p = P(ahoraMs);
  if (faltan === 1) return p.h * 60 + p.mi < DIARIO_ULTIMA_DESCARGA ? { clase: 'actual', pendiente: true, faltan } : { clase: 'retrasada', pendiente: false, faltan };
  return { clase: 'obsoleta', pendiente: false, faltan };
}

function hidroInicio(diaS) {
  const [y, m] = ymdP(diaS);
  return `${m >= 10 ? y : y - 1}-10-01`;
}

const WC_LIMITE_MS = 30000;

const FR_TXT = { actual: 'Actual', retrasada: 'Retrasada', obsoleta: 'Obsoleta', sindatos: 'Sin datos' };
const frChip = (clase) => `<span class="fr ${clase}">${FR_TXT[clase] || ''}</span>`;

function estadoWebcam(w, ahoraMs, min) {
  const vieja = w.ok !== null && ahoraMs - w.ok > (min * 2 + 5) * 60000;
  const fallo = w.err !== null && (w.ok === null || w.err > w.ok);
  const badge = w.cargando ? ['', 'actualizando…'] : fallo ? ['mal', w.ok === null ? 'sin imagen' : 'error de conexión'] : vieja ? ['vieja', 'imagen antigua'] : w.ok !== null ? ['ok', 'imagen fija'] : ['', ''];
  return { vieja, fallo, sinImagen: w.ok === null, badge };
}

function sensacion(t, vKmh, hr) {
  if (t === null) return null;
  if (vKmh !== null && t <= 10 && vKmh > 4.8) {
    const p = Math.pow(vKmh, 0.16);
    return 13.12 + 0.6215 * t - 11.37 * p + 0.3965 * t * p;
  }
  if (hr !== null && t >= 27 && hr >= 40) {
    const f = t * 1.8 + 32;
    const hi = -42.379 + 2.04901523 * f + 10.14333127 * hr - 0.22475541 * f * hr - 0.00683783 * f * f
      - 0.05481717 * hr * hr + 0.00122874 * f * f * hr + 0.00085282 * f * hr * hr - 0.00000199 * f * f * hr * hr;
    return (hi - 32) / 1.8;
  }
  return t;
}

const cardinal = (g) => (g === null ? '' : ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'][Math.round((((g % 360) + 360) % 360) / 45) % 8]);

function escala(min, max, nt = 4) {
  if (!Number.isFinite(min) || !Number.isFinite(max)) { min = 0; max = 1; }
  if (max - min < 1e-9) { min -= 1; max += 1; }
  const paso0 = (max - min) / nt;
  const mag = Math.pow(10, Math.floor(Math.log10(paso0)));
  const paso = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((p) => p >= paso0 - 1e-12);
  const lo = Math.floor(min / paso + 1e-9) * paso;
  const hi = Math.ceil(max / paso - 1e-9) * paso;
  const ticks = [];
  for (let v = lo; v <= hi + paso * 1e-6; v += paso) ticks.push(Math.round(v * 1e6) / 1e6);
  return { lo, hi, ticks, paso };
}

function tramos(l, ini, fin, paso, tope = Infinity) {
  const n = Math.round((fin - ini) / (paso * 60000));
  const out = new Array(n).fill(null);
  if (!l || !l.length) return out;
  let j = 0;
  let cur = null;
  for (let i = 0; i < n; i += 1) {
    let s = 0;
    let c = 0;
    for (let m = 0; m < paso; m += 1) {
      const t = ini + (i * paso + m) * 60000;
      if (t > tope) break;
      while (j < l.length && l[j].t <= t) { cur = l[j].v; j += 1; }
      if (cur !== null) { s += cur; c += 1; }
    }
    out[i] = c ? s / c : null;
  }
  return out;
}

const AYUDA = {
  temperatura: ['Temperatura del aire', 'Medida a 1,5 m en la estación meteorológica, media de 10 min.', 'temperatura'],
  sensacion: ['Sensación térmica (calculada)', 'Calculada con la temperatura, el viento y la humedad medidos: viento con frío si hace ≤ 10 °C y sopla a más de 4,8 km/h; índice de calor si hace ≥ 27 °C y la humedad es ≥ 40 %. En el resto de casos es igual a la temperatura. No es una medida.', 'temperatura'],
  maxmin: ['Máxima y mínima de hoy', 'Desde las 00:00, con las lecturas de 10 min que guarda HA. Son orientativas: el valor del día se cierra mañana (pestaña Histórico).', 'temperatura'],
  ayer: ['Comparación con ayer', 'Diferencia con la lectura de la estación más cercana a hace 24 h (como mucho ±40 min). Si no hay lectura cercana, no se muestra.', 'temperatura'],
  cielo: ['Estado del cielo (Met.no)', 'Lo da el modelo Met.no para la ubicación de Home Assistant. Es una estimación del modelo, no una observación de la estación.', 'tiempo'],
  humedad: ['Humedad relativa', 'Medida a 1,5 m en la estación, media de 10 min.', 'humedad'],
  viento: ['Viento medio', 'Velocidad media de 10 min a 2 m en la estación. La flecha indica hacia dónde sopla; el texto, de dónde viene.', 'viento'],
  racha: ['Racha máxima', 'Racha máxima de los últimos 10 min a 2 m en la estación.', 'racha'],
  lluvia_hoy: ['Lluvia de hoy (aproximada)', 'Suma de las lecturas de 10 min desde las 00:00. Si HA estuvo parado faltan lecturas; el total del día aparece mañana en «Ayer» (Histórico).', 'lluvia_hoy'],
  rocio: ['Punto de rocío', 'Medido (calculado por la estación) a 1,5 m. Cuanto más cerca de la temperatura, más probables son el rocío y la niebla.', 'rocio'],
  radiacion: ['Radiación solar global', 'Medida en horizontal en la estación (W/m²), media de 10 min. No es la radiación en el plano de los paneles.', 'radiacion'],
  suelo_temperatura: ['Temperatura del suelo', 'Medida a 10 cm de profundidad en la estación, media de 10 min.', 'suelo_temperatura'],
  suelo_humedad: ['Humedad del suelo', 'Contenido volumétrico de agua medido a 20 cm de profundidad en la estación (%).', 'suelo_humedad'],
  lluvia_prev: ['Lluvia en las próximas horas', 'Previsión horaria de Met.no: primera hora con al menos 0,2 mm y total de las próximas 12 h. Es una previsión del modelo, no una medida.', 'tiempo'],
  sol_prev: ['Previsión solar', 'Media de la nubosidad prevista por Met.no en las horas de luz. Solo se muestra si la previsión cubre al menos el 80 % de esas horas. Es orientativa: no hay una previsión de producción FV instalada.', 'tiempo'],
  coche: ['Cargar el coche con sol', 'Solo aparece si Met.no prevé poca nubosidad (media < 35 %) y casi nada de lluvia (< 0,5 mm) durante las horas de luz, y si la previsión cubre al menos el 80 % de esas horas. No es una previsión de producción: la confirma el panel Solar.', 'tiempo'],
  fv_ahora: ['Condiciones para la FV ahora', 'Radiación medida ahora en la estación y, si está disponible, potencia FV del inversor. Se considera favorable con ≥ 400 W/m² (criterio propio).', 'radiacion'],
  tender: ['Tender la ropa', 'Criterio propio: de día con al menos 3 h de luz por delante, sin lluvia medida ahora ni prevista en 6 h (Met.no) y humedad < 75 %.', 'humedad'],
  avisos: ['Avisos oficiales', 'Entidad de avisos (p. ej. MeteoAlarm). Si hay varios avisos a la vez, solo se ve uno.', 'avisos'],
  helada: ['Helada', 'Mínima prevista por Met.no en las próximas 24 h para la ubicación de HA. Es una previsión, no una medida.', 'minima_prevista'],
};

class HaEnergyWeatherCard extends HTMLElement {
  static getStubConfig() {
    return { vista: 'ahora', entities: { tiempo: 'weather.home', sol: 'sun.sun' } };
  }

  setConfig(config) {
    if (!config || typeof config !== 'object') throw new Error('HA Energy Meteo: configuración no válida');
    const vista = config.vista || 'ahora';
    if (!VISTAS.includes(vista)) throw new Error(`HA Energy Meteo: «vista» debe ser ${VISTAS.join(', ')}`);
    if (vista === 'webcam' && !config.imagen) throw new Error('HA Energy Meteo: la vista webcam necesita «imagen»');
    if (vista !== 'webcam' && (!config.entities || typeof config.entities !== 'object')) throw new Error('HA Energy Meteo: falta «entities»');
    this._config = config;
    this._vista = vista;
    this._e = { ...(config.entities || {}) };
    if (vista === 'ahora' || vista === 'solar') this._e.sol = this._e.sol || 'sun.sun';
    this._horas = Math.min(48, Math.max(6, Number(config.horas) || 24));
    this._ndias = Math.min(10, Math.max(3, Number(config.dias) || 7));
    this._sel = this._sel || { lluvia: '30', temp: '30', suelo: '7', rad: '30' };
    this._ro = {};
    this._charts = {};
    this._refs = null;
    this._slots = null;
    this._wc = null;
    if (!this.shadowRoot) {
      this.attachShadow({ mode: 'open' });
      const r = this.shadowRoot;
      r.innerHTML = `<style>${CSS}</style><ha-card><div class="raiz"></div><div class="tip" role="dialog" hidden></div></ha-card>`;
      this._card = r.querySelector('ha-card');
      this._raiz = r.querySelector('.raiz');
      this._tipEl = r.querySelector('.tip');
      r.addEventListener('click', (ev) => this._onTap(ev));
      r.addEventListener('keydown', (ev) => {
        const t = ev.composedPath()[0];
        if (ev.key === 'Escape') this._cerrarTip();
        else if ((ev.key === 'Enter' || ev.key === ' ') && !(t && (t.tagName === 'BUTTON' || t.tagName === 'A'))) this._onTap(ev);
      });
      r.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse') this._leerGrafica(ev); });
      r.addEventListener('pointerdown', () => { this._dedo = Date.now(); });
      const suelta = () => {
        this._dedo = 0;
        if (this._debe) setTimeout(() => this._render(), 60);
      };
      r.addEventListener('pointerup', suelta);
      r.addEventListener('pointercancel', suelta);
      if (typeof ResizeObserver !== 'undefined') {
        this._rsz = new ResizeObserver((ents) => {
          const w = Math.round(ents[0].contentRect.width);
          if (!w || Math.abs(w - (this._anchoPx || 0)) < 24) return;
          this._anchoPx = w;
          this._html = {};
          this._pedir();
        });
        this._rsz.observe(this._card);
      }
    }
    this._render();
  }

  set hass(hass) {
    const primera = !this._hass;
    this._hass = hass;
    TZ = (hass.config && hass.config.time_zone) || undefined;
    if (primera) this._leerTodo();
    const refs = Object.values(this._e).map((id) => hass.states[id]);
    if (this._refs && refs.length === this._refs.length && refs.every((r, i) => r === this._refs[i])) return;
    this._refs = refs;
    this._pedir();
  }

  connectedCallback() {
    clearInterval(this._timer);
    this._timer = setInterval(() => this._latido(), 30000);
    if (!this._vis) {
      this._vis = () => { if (!document.hidden && this._vista === 'webcam') this._wcCargar(false); };
      document.addEventListener('visibilitychange', this._vis);
    }
    if (this._hass) this._leerTodo();
  }

  disconnectedCallback() {
    clearInterval(this._timer);
    this._desuscribir();
    if (this._vis) document.removeEventListener('visibilitychange', this._vis);
    this._vis = null;
  }

  getCardSize() {
    return { ahora: 12, solar: 7, webcam: 5, historico: 24 }[this._vista] || 8;
  }

  getGridOptions() {
    return { columns: 'full' };
  }

  _latido() {
    this._tick = (this._tick || 0) + 1;
    const v = this._vista;
    if (v === 'ahora' && this._tick % 20 === 0) this._leerHistAhora();
    if (v === 'solar' && this._tick % 6 === 0) this._leerHistSolar();
    if (v === 'historico') {
      if (this._tick % 20 === 0) this._leer72();
      if (this._tick % 60 === 0) this._leerStats();
    }
    if (v === 'webcam') this._wcCargar(false);
    this._pedir();
  }

  _leerTodo() {
    const v = this._vista;
    if (v === 'ahora') { this._suscribir(); this._leerHistAhora(); }
    if (v === 'solar') this._leerHistSolar();
    if (v === 'historico') { this._suscribir(); this._leer72(); this._leerStats(); }
  }

  _pedir() {
    if ((this._dedo && Date.now() - this._dedo < 4000) || this._espera) { this._debe = true; return; }
    this._render();
    this._espera = setTimeout(() => {
      this._espera = null;
      if (this._debe) this._pedir();
    }, 800);
  }

  _st(k) {
    const id = this._e[k];
    return id && this._hass ? this._hass.states[id] : undefined;
  }

  _has(k) {
    const s = this._st(k);
    return !!s && !SIN_DATO.includes(String(s.state).toLowerCase());
  }

  _num(k) {
    return this._has(k) ? nf(this._st(k).state) : null;
  }

  _kw(k) {
    const v = this._num(k);
    if (v === null) return null;
    const u = this._st(k).attributes.unit_of_measurement;
    return u === 'W' ? v / 1000 : u === 'MW' ? v * 1000 : v;
  }

  _kwh(k) {
    const v = this._num(k);
    if (v === null) return null;
    const u = this._st(k).attributes.unit_of_measurement;
    return u === 'MWh' ? v * 1000 : u === 'Wh' ? v / 1000 : v;
  }

  _estado(k) {
    if (!this._e[k]) return 'nocfg';
    const s = this._st(k);
    if (!s) return 'noexiste';
    const v = String(s.state).toLowerCase();
    if (v === 'unavailable') return 'sincom';
    if (SIN_DATO.includes(v)) return 'sindato';
    return 'ok';
  }

  _suscribir() {
    const id = this._e.tiempo;
    if (!id || !this._hass || !this._hass.connection || this._subs || !this.isConnected) return;
    this._subs = {};
    this._prev = this._prev || {};
    for (const tipo of ['hourly', 'daily']) {
      this._subs[tipo] = this._hass.connection
        .subscribeMessage(
          (msg) => {
            this._prev[tipo] = Array.isArray(msg && msg.forecast) ? msg.forecast : [];
            this._prev['t_' + tipo] = Date.now();
            this._pedir();
          },
          { type: 'weather/subscribe_forecast', entity_id: id, forecast_type: tipo },
        )
        .catch(() => {
          this._prev[tipo] = null;
          this._pedir();
          return null;
        });
    }
  }

  _desuscribir() {
    if (!this._subs) return;
    for (const p of Object.values(this._subs)) p.then((u) => typeof u === 'function' && u()).catch(() => {});
    this._subs = null;
  }

  _hist(ids, ini, fin, conAtributos = false) {
    return this._hass.callWS({
      type: 'history/history_during_period',
      start_time: new Date(ini).toISOString(),
      end_time: new Date(fin).toISOString(),
      entity_ids: ids,
      minimal_response: !conAtributos,
      no_attributes: !conAtributos,
      significant_changes_only: false,
    });
  }

  _serie(r, id, ini, attr = null) {
    return ((r && r[id]) || [])
      .map((x) => ({ v: nf(attr ? x.a && x.a[attr] : x.s), t: Math.max(ini, (x.lu || x.lc || 0) * 1000) }))
      .filter((x) => x.t > 0);
  }

  async _leerHistAhora() {
    const id = this._e.temperatura;
    if (!id || !this._hass || this._leyendoA) return;
    this._leyendoA = true;
    try {
      const ahora = Date.now();
      const ini = Math.min(ahora - (24 * 60 + 40) * 60000, dia0(ahora) - 3600000);
      const r = await this._hist([id], ini, ahora);
      const pts = this._serie(r, id, ini).filter((p) => p.v !== null);
      const obj = ahora - 86400000;
      let ayer = null;
      let mejor = Infinity;
      for (const p of pts) {
        const d = Math.abs(p.t - obj);
        if (d < mejor) { mejor = d; ayer = p.v; }
      }
      if (mejor > 40 * 60000) ayer = null;
      const m0 = dia0(ahora);
      const antes = pts.filter((p) => p.t < m0).pop();
      const hoy = pts.filter((p) => p.t >= m0);
      if (antes) hoy.unshift({ v: antes.v, t: m0 });
      let max = null;
      let min = null;
      hoy.forEach((p) => {
        if (!max || p.v > max.v) max = p;
        if (!min || p.v < min.v) min = p;
      });
      this._hA = { ayer, max, min };
    } catch (e) {
      this._hA = { error: true };
    } finally {
      this._leyendoA = false;
      this._pedir();
    }
  }

  async _leerHistSolar() {
    const ks = ['radiacion', 'fv_1min'].filter((k) => this._e[k]);
    if (!ks.length || !this._hass || this._leyendoS) return;
    this._leyendoS = true;
    try {
      const fin = Date.now();
      const ini = dia0(fin);
      const r = await this._hist(ks.map((k) => this._e[k]), ini, fin);
      const h = { ini, fin };
      ks.forEach((k) => {
        let l = this._serie(r, this._e[k], ini);
        if (k === 'fv_1min') {
          const u = this._st('fv_1min') && this._st('fv_1min').attributes.unit_of_measurement;
          if (u === 'W') l = l.map((p) => ({ ...p, v: p.v === null ? null : p.v / 1000 }));
        }
        h[k] = l;
      });
      this._hS = h;
    } catch (e) {
      this._hS = { error: true };
    } finally {
      this._leyendoS = false;
      this._pedir();
    }
  }

  async _leer72() {
    if (!this._hass || this._leyendo72 || !this._e.temperatura) return;
    this._leyendo72 = true;
    try {
      const fin = Date.now();
      const ini = Math.floor(fin / 3600000) * 3600000 - 48 * 3600000;
      const ids = ['temperatura', 'humedad'].filter((k) => this._e[k]).map((k) => this._e[k]);
      const [r, rw] = await Promise.all([
        this._hist(ids, ini, fin),
        this._e.tiempo ? this._hist([this._e.tiempo], ini, fin, true).catch(() => null) : Promise.resolve(null),
      ]);
      this._h72 = {
        ini,
        fin,
        temperatura: this._serie(r, this._e.temperatura, ini),
        humedad: this._e.humedad ? this._serie(r, this._e.humedad, ini) : [],
        metno: rw ? this._serie(rw, this._e.tiempo, ini, 'temperature') : null,
      };
    } catch (e) {
      this._h72 = { error: true };
    } finally {
      this._leyendo72 = false;
      this._pedir();
    }
  }

  _pideStats(ids, period, ini, fin, types, units) {
    const m = { type: 'recorder/statistics_during_period', start_time: new Date(ini).toISOString(), end_time: new Date(fin).toISOString(), statistic_ids: ids, period, types };
    if (units) m.units = units;
    return this._hass.callWS(m);
  }

  async _leerStats() {
    if (!this._hass || this._leyendoE) return;
    this._leyendoE = true;
    try {
      const ahora = Date.now();
      const hoy0 = dia0(ahora);
      const ini = ymdT(ymdAdd(ymd(ahora), -400));
      const med = ['temperatura', 'suelo_temperatura', 'suelo_humedad', 'radiacion'].filter((k) => this._e[k]);
      const hor = ['suelo_temperatura', 'suelo_humedad'].filter((k) => this._e[k]);
      const [rd, rf, rh, rr] = await Promise.all([
        med.length ? this._pideStats(med.map((k) => this._e[k]), 'day', ini, hoy0, ['mean', 'min', 'max']) : null,
        this._e.fv_total ? this._pideStats([this._e.fv_total], 'day', ini, hoy0, ['change'], { energy: 'kWh' }) : null,
        hor.length ? this._pideStats(hor.map((k) => this._e[k]), 'hour', ymdT(ymdAdd(ymd(ahora), -7)), ahora, ['mean', 'min', 'max']) : null,
        this._e.radiacion ? this._pideStats([this._e.radiacion], 'hour', ymdT(ymdAdd(ymd(ahora), -92)), hoy0, ['mean']) : null,
      ]);
      const dia = {};
      med.forEach((k) => {
        const mapa = new Map();
        ((rd && rd[this._e[k]]) || []).forEach((x) => {
          const d = fecha(x.start);
          if (!d) return;
          mapa.set(ymd(d.getTime()), { mean: nf(x.mean), min: nf(x.min), max: nf(x.max) });
        });
        dia[k] = mapa;
      });
      if (this._e.fv_total) {
        const mapa = new Map();
        ((rf && rf[this._e.fv_total]) || []).forEach((x) => {
          const d = fecha(x.start);
          const c = nf(x.change);
          if (d && c !== null) mapa.set(ymd(d.getTime()), c);
        });
        dia.fv = mapa;
      }
      const hora = {};
      hor.forEach((k) => {
        hora[k] = ((rh && rh[this._e[k]]) || [])
          .map((x) => ({ t: fecha(x.start), mean: nf(x.mean), min: nf(x.min), max: nf(x.max) }))
          .filter((x) => x.t)
          .map((x) => ({ ...x, t: x.t.getTime() }));
      });
      const irr = new Map();
      ((rr && this._e.radiacion && rr[this._e.radiacion]) || []).forEach((x) => {
        const d = fecha(x.start);
        const m = nf(x.mean);
        if (!d || m === null) return;
        const k = ymd(d.getTime());
        const a = irr.get(k) || { kwh: 0, n: 0 };
        a.kwh += Math.max(0, m) / 1000;
        a.n += 1;
        irr.set(k, a);
      });
      this._E = { dia, hora, irr, t: ahora };
    } catch (e) {
      this._E = { error: true };
    } finally {
      this._leyendoE = false;
      this._pedir();
    }
  }

  _diasDisponibles(claves) {
    if (!this._E || this._E.error) return 0;
    let primero = null;
    claves.forEach((k) => {
      const m = this._E.dia[k];
      if (!m) return;
      for (const f of m.keys()) if (!primero || f < primero) primero = f;
    });
    return primero ? ymdDif(primero, ymd(Date.now())) : 0;
  }

  _periodos(disp, base = ['7', '30', '90', '365']) {
    const lim = { 7: 0, 30: 7, 90: 31, 365: 92 };
    return base.filter((p) => disp > lim[p]);
  }

  _onTap(ev) {
    const camino = ev.composedPath();
    const enTip = camino.includes(this._tipEl);
    const act = camino.find((n) => n.dataset && n.dataset.act);
    if (act) {
      ev.preventDefault();
      this._accion(act.dataset.act, act.dataset.arg, act);
      return;
    }
    const tip = camino.find((n) => n.dataset && n.dataset.tip);
    if (tip) {
      ev.preventDefault();
      if (this._tipK === tip.dataset.tip) this._cerrarTip();
      else this._abrirTip(tip.dataset.tip, tip);
      return;
    }
    const more = camino.find((n) => n.dataset && n.dataset.more);
    if (more) {
      ev.preventDefault();
      this._masInfo(more.dataset.more);
      return;
    }
    if (!enTip) this._cerrarTip();
    if (camino.some((n) => n.dataset && n.dataset.ch)) this._leerGrafica(ev);
  }

  _accion(act, arg, el) {
    if (act === 'per') {
      const [b, v] = String(arg).split(':');
      this._sel = { ...this._sel, [b]: v };
      this._ro = {};
      this._render();
    } else if (act === 'hz') {
      this._hzSel = this._hzSel === Number(arg) ? null : Number(arg);
      this._render();
    } else if (act === 'more') {
      this._cerrarTip();
      this._masInfo(arg);
    } else if (act === 'ir') {
      window.history.pushState(null, '', arg);
      window.dispatchEvent(new CustomEvent('location-changed', { bubbles: true, composed: true }));
    } else if (act === 'cerrar') {
      this._cerrarTip();
    } else if (act === 'wc') {
      this._wcCargar(true);
    }
  }

  _masInfo(k) {
    const entityId = this._e[k] || k;
    if (entityId) this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId }, bubbles: true, composed: true }));
  }

  _tip(k) {
    return AYUDA[k] ? ` data-tip="${esc(k)}" role="button" tabindex="0"` : '';
  }

  _more(k) {
    return this._e[k] ? ` data-more="${esc(k)}" role="button" tabindex="0"` : '';
  }

  _abrirTip(k, el) {
    this._tipK = k;
    this._tipAncla = el;
    this._pintarTip();
  }

  _cerrarTip() {
    if (!this._tipK) return;
    this._tipK = null;
    this._tipEl.hidden = true;
  }

  _pintarTip() {
    const k = this._tipK;
    const a = AYUDA[k];
    if (!k || !a) { this._cerrarTip(); return; }
    const [titulo, texto, more] = a;
    const s = more ? this._st(more) : null;
    let pie = '';
    if (s) {
      const est = this._estado(more);
      const cuando = fecha(s.last_changed);
      pie = est === 'sincom' ? `Sin comunicación desde ${cuando ? fechaHora(cuando.getTime()) : '—'}.`
        : est === 'sindato' ? 'Sin dato ahora mismo.'
          : `Estado cambiado hace ${hace(cuando ? Date.now() - cuando.getTime() : null)}.`;
    }
    this._tipEl.innerHTML = `<div class="tt"><b>${esc(titulo)}</b><button class="x" data-act="cerrar" aria-label="Cerrar">✕</button></div>
      <div class="td">${esc(texto)}</div>${pie ? `<div class="tp">${esc(pie)}</div>` : ''}
      ${more && this._e[more] ? `<button class="lk" data-act="more" data-arg="${esc(more)}">Ver historial ›</button>` : ''}`;
    this._tipEl.hidden = false;
    const el = this._tipAncla;
    if (!el || !el.getBoundingClientRect || !this._card.getBoundingClientRect) return;
    const rc = this._card.getBoundingClientRect();
    const re = el.getBoundingClientRect();
    const w = Math.min(300, rc.width - 16);
    let x = re.left - rc.left + re.width / 2 - w / 2;
    x = Math.max(8, Math.min(rc.width - w - 8, x));
    this._tipEl.style.width = `${w}px`;
    this._tipEl.style.left = `${x}px`;
    this._tipEl.style.top = `${re.bottom - rc.top + 6}px`;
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
    const xs = ((ev.clientX - r.left) / r.width) * meta.W;
    const i = Math.min(meta.n - 1, Math.max(0, Math.floor((xs - meta.L) / meta.pw)));
    if (this._ro[ch.dataset.ch] === i) return;
    this._ro[ch.dataset.ch] = i;
    const ro = ch.querySelector('.ro');
    const cur = ch.querySelector('.cur');
    if (ro) ro.innerHTML = meta.txt(i);
    if (cur) { cur.setAttribute('x', (meta.L + i * meta.pw).toFixed(1)); cur.style.display = ''; }
  }

  _ancho(completo) {
    const w = this._anchoPx || 360;
    const cols = this._vista === 'historico' && !completo && w >= 860 ? 2 : 1;
    return Math.max(260, Math.round(w / cols - 32));
  }

  _graf(id, o) {
    const W = this._ancho(o.ancho);
    const H = o.H || 170;
    const n = o.n;
    if (!n || !o.series.some((s) => s.vals.some((v) => v !== null))) return `<div class="vacio">${esc(o.vacio || 'Sin datos en este periodo.')}</div>`;
    const ejes = {};
    ['izq', 'der'].forEach((lado) => {
      const ss = o.series.filter((s) => (s.eje || 'izq') === lado);
      if (!ss.length) return;
      const cfg = o[lado] || {};
      const vals = [].concat(...ss.map((s) => [...s.vals, ...(s.vals2 || [])])).filter((v) => v !== null && Number.isFinite(v));
      let mn = vals.length ? Math.min(...vals) : 0;
      let mx = vals.length ? Math.max(...vals) : 1;
      if (cfg.cero) mn = Math.min(0, mn);
      if (cfg.minMax !== undefined) mx = Math.max(mx, cfg.minMax);
      const e = escala(cfg.min !== undefined ? cfg.min : mn, cfg.max !== undefined ? cfg.max : mx);
      ejes[lado] = { ...e, u: cfg.u || '', dec: cfg.dec ?? (e.paso < 1 ? 1 : 0), c: cfg.c };
    });
    const L = ejes.izq ? 38 : 8;
    const R = ejes.der ? 38 : 8;
    const T = 18;
    const B = 20;
    const pw = (W - L - R) / n;
    const X = (i) => L + (i + 0.5) * pw;
    const Y = (lado, v) => { const e = ejes[lado] || ejes.izq || ejes.der; return T + (1 - (v - e.lo) / (e.hi - e.lo || 1)) * (H - T - B); };
    const base = ejes.izq ? 'izq' : 'der';
    let svg = '';
    ejes[base].ticks.forEach((v) => {
      svg += `<line x1="${L}" x2="${W - R}" y1="${Y(base, v).toFixed(1)}" y2="${Y(base, v).toFixed(1)}" class="gl"></line>`;
    });
    ['izq', 'der'].forEach((lado) => {
      const e = ejes[lado];
      if (!e) return;
      e.ticks.forEach((v) => {
        svg += `<text x="${lado === 'izq' ? L - 5 : W - R + 5}" y="${(Y(lado, v) + 3.5).toFixed(1)}" text-anchor="${lado === 'izq' ? 'end' : 'start'}"${e.c ? ` style="fill:${e.c}"` : ''}>${fmt(v, e.dec)}</text>`;
      });
      svg += `<text class="eu" x="${lado === 'izq' ? L + 3 : W - R - 3}" y="${T - 5}" text-anchor="${lado === 'izq' ? 'start' : 'end'}"${e.c ? ` style="fill:${e.c}"` : ''}>${esc(e.u)}</text>`;
    });
    (o.huecos || []).forEach((i) => {
      svg += `<rect x="${(L + i * pw).toFixed(1)}" y="${T}" width="${pw.toFixed(2)}" height="${H - T - B}" class="hueco"></rect>`;
    });
    if (o.ahora !== undefined && o.ahora !== null) {
      const xa = L + o.ahora * pw;
      svg += `<rect x="${xa.toFixed(1)}" y="${T}" width="${Math.max(0, W - R - xa).toFixed(1)}" height="${H - T - B}" class="fut"></rect>`;
      svg += `<line x1="${xa.toFixed(1)}" x2="${xa.toFixed(1)}" y1="${T - 4}" y2="${H - B}" class="ahora"></line>${xa > W * 0.6 ? `<text x="${(xa - 4).toFixed(1)}" y="${T + 11}" text-anchor="end" class="ta">ahora</text>` : `<text x="${(xa + 4).toFixed(1)}" y="${T + 11}" class="ta">ahora · previsión →</text>`}`;
    }
    const sel = this._ro[id];
    const okSel = sel !== undefined && sel < n;
    svg += `<rect class="cur" y="${T}" height="${H - T - B}" x="${okSel ? (L + sel * pw).toFixed(1) : 0}" width="${pw.toFixed(2)}" style="${okSel ? '' : 'display:none'}"></rect>`;
    const camino = (vals, lado) => {
      let d = '';
      let pen = false;
      vals.forEach((v, i) => {
        if (v === null) { pen = false; return; }
        d += `${pen ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(lado, v).toFixed(1)} `;
        pen = true;
      });
      return d;
    };
    const segmentos = (vals, vals2 = null) => {
      const out = [];
      let cur = [];
      vals.forEach((v, i) => {
        const ok = v !== null && (!vals2 || vals2[i] !== null);
        if (ok) cur.push(i);
        else if (cur.length) { out.push(cur); cur = []; }
      });
      if (cur.length) out.push(cur);
      return out;
    };
    o.series.forEach((s) => {
      const lado = s.eje || 'izq';
      const e = ejes[lado];
      if (s.tipo === 'barra') {
        const y0 = Y(lado, Math.max(e.lo, 0));
        s.vals.forEach((v, i) => {
          if (v === null) return;
          const y = Y(lado, v);
          const h = Math.max(v > 0 ? 1.5 : 0, y0 - y);
          svg += `<rect x="${(L + i * pw + pw * 0.14).toFixed(1)}" y="${(y0 - h).toFixed(1)}" width="${Math.max(1, pw * 0.72).toFixed(2)}" height="${h.toFixed(1)}" rx="1.5" fill="${s.c}"${s.op ? ` fill-opacity="${s.op}"` : ''}></rect>`;
        });
      } else if (s.tipo === 'banda') {
        segmentos(s.vals, s.vals2).forEach((seg) => {
          const arriba = seg.map((i) => `${X(i).toFixed(1)} ${Y(lado, s.vals[i]).toFixed(1)}`);
          const abajo = seg.slice().reverse().map((i) => `${X(i).toFixed(1)} ${Y(lado, s.vals2[i]).toFixed(1)}`);
          svg += `<path d="M${arriba.join(' L')} L${abajo.join(' L')} Z" fill="${s.c}" fill-opacity="${s.op || 0.16}" stroke="none"></path>`;
        });
      } else {
        if (s.tipo === 'area') {
          const y0 = Y(lado, Math.max(e.lo, 0));
          segmentos(s.vals).forEach((seg) => {
            svg += `<path d="M${X(seg[0]).toFixed(1)} ${y0.toFixed(1)} ${seg.map((i) => `L${X(i).toFixed(1)} ${Y(lado, s.vals[i]).toFixed(1)}`).join(' ')} L${X(seg[seg.length - 1]).toFixed(1)} ${y0.toFixed(1)} Z" fill="${s.c}" fill-opacity="${s.op || 0.22}" stroke="none"></path>`;
          });
        }
        svg += `<path d="${camino(s.vals, lado)}" fill="none" stroke="${s.c}" stroke-width="${s.w || 2}" stroke-linejoin="round" stroke-linecap="round"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}></path>`;
        s.vals.forEach((v, i) => {
          if (v !== null && (i === 0 || s.vals[i - 1] === null) && (i === n - 1 || s.vals[i + 1] === null)) {
            svg += `<circle cx="${X(i).toFixed(1)}" cy="${Y(lado, v).toFixed(1)}" r="2.2" fill="${s.c}"></circle>`;
          }
        });
      }
    });
    (o.labs || []).forEach(([i, t]) => {
      const x = X(i);
      const anc = x < L + 20 ? 'start' : x > W - R - 20 ? 'end' : 'middle';
      svg += `<text x="${x.toFixed(1)}" y="${H - 5}" text-anchor="${anc}">${esc(t)}</text>`;
    });
    this._charts[id] = { n, L, pw, W, txt: o.txt };
    const ley = (o.ley || []).map((l) => `<span class="l-${l.t || 'linea'}" style="--c:${l.c}">${esc(l.n)}</span>`).join('');
    return `<div class="ch" data-ch="${id}">
      <svg class="graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.titulo || 'Gráfica')}">${svg}</svg>
      ${ley ? `<div class="ley">${ley}</div>` : ''}
      <div class="ro">${okSel ? o.txt(sel) : '<span class="hint">Toca o pasa el ratón por la gráfica para leer un valor</span>'}</div></div>`;
  }

  _chips(bloque, opciones, nota = '') {
    const sel = this._sel[bloque];
    return `<div class="chips" role="group">${opciones.map(([v, t]) => `<button class="chip${sel === v ? ' on' : ''}" data-act="per" data-arg="${bloque}:${v}" aria-pressed="${sel === v}">${esc(t)}</button>`).join('')}</div>${nota}`;
  }

  _periodoValido(bloque, ops) {
    if (!ops.length) return null;
    if (!ops.includes(this._sel[bloque])) this._sel = { ...this._sel, [bloque]: ops.includes('30') ? '30' : ops[ops.length - 1] };
    return this._sel[bloque];
  }

  _lectura() {
    const t = this._st('temperatura');
    const l = t && t.attributes.lectura;
    if (l) return fecha(l);
    const ll = this._st('lluvia_hoy');
    const i = ll && ll.attributes.instante;
    return i ? fecha(String(i).endsWith('Z') || /[+-]\d\d:\d\d$/.test(i) ? i : i + 'Z') : null;
  }

  _sol() {
    const s = this._st('sol');
    if (!s) return null;
    const sale = fecha(s.attributes.next_rising);
    const pone = fecha(s.attributes.next_setting);
    if (!sale || !pone) return null;
    const ahora = Date.now();
    const dia = s.state === 'above_horizon';
    let a = sale.getTime();
    let o = pone.getTime();
    let manana = false;
    if (dia) a -= 86400000;
    else if (ymd(a) !== ymd(ahora)) manana = true;
    const luz = o > a ? (o - a) / 3600000 : null;
    return { sale: a, pone: o, dia, manana, luz };
  }

  _esDeDia(t, sol) {
    const mins = (x) => { const p = P(x); return p.h * 60 + p.mi; };
    const m = mins(t) + 30;
    return m >= mins(sol.sale) && m <= mins(sol.pone);
  }

  _horasPrev(desde, hasta) {
    const h = this._prev && this._prev.hourly;
    if (!Array.isArray(h)) return null;
    return h.filter((x) => {
      const d = fecha(x.datetime);
      return d && d.getTime() + 3600000 > desde && d.getTime() < hasta;
    });
  }

  _lluviaEn(n) {
    const prox = this._horasPrev(Date.now(), Date.now() + n * 3600000);
    if (!prox || !prox.length) return null;
    const v = prox.map((x) => nf(x.precipitation)).filter((x) => x !== null);
    return v.length ? sumar(v) : null;
  }

  _diaSolar(sol) {
    if (!sol) return null;
    const ahora = Date.now();
    let ini;
    let fin;
    let cuando;
    if (sol.dia && sol.pone - ahora > 2 * 3600000) { ini = ahora; fin = sol.pone; cuando = 'Resto de hoy'; }
    else if (sol.dia) { ini = sol.sale + 86400000; fin = sol.pone + 86400000; cuando = 'Mañana'; }
    else { ini = sol.sale; fin = sol.pone; cuando = sol.manana ? 'Mañana' : 'Hoy'; }
    const horas = this._horasPrev(ini, fin);
    if (!horas || !horas.length) return null;
    const esperadas = Math.max(1, Math.round((fin - ini) / 3600000));
    const nubes = horas.map((x) => nf(x.cloud_coverage)).filter((v) => v !== null);
    if (nubes.length < esperadas * 0.8) return { cuando, insuficiente: true };
    const pp = horas.map((x) => nf(x.precipitation)).filter((v) => v !== null);
    const m = media(nubes);
    const lluvia = pp.length ? sumar(pp) : null;
    const [txt, col, icon] = m < 35 ? ['poco nuboso', C.sol, 'mdi:white-balance-sunny']
      : m < 70 ? ['sol a ratos', C.sol, 'mdi:weather-partly-cloudy'] : ['cubierto', C.gris, 'mdi:weather-cloudy'];
    return { cuando, media: m, lluvia, txt, col, icon, horas: nubes.length };
  }

  _hero(sol) {
    const w = this._st('tiempo');
    const cond = w && !SIN_DATO.includes(w.state) ? w.state : null;
    const [condTxt, condIcon0] = WEATHER[cond] || ['Sin dato de Met.no', 'mdi:weather-cloudy-alert'];
    const condIcon = sol && !sol.dia && NOCHE[cond] ? NOCHE[cond] : condIcon0;
    const t = this._num('temperatura');
    const hr = this._num('humedad');
    const v = this._num('viento');
    const st = sensacion(t, v, hr);
    const tono = t === null ? C.gris : TONO[cond] || C.temp;
    const hA = this._hA;
    const dif = hA && !hA.error && hA.ayer !== null && t !== null ? t - hA.ayer : null;
    const ubic = this._config.ubicacion || 'Estación';
    const alt = this._config.altitud === undefined ? null : this._config.altitud;

    const fr = this._fr();
    const fresco = this._frescoHTML(fr);
    const vieja = fr.clase === 'obsoleta';
    const actual = fr.clase === 'actual';

    const linea = [];
    if (st !== null && t !== null) {
      const por = Math.abs(st - t) >= 1 ? (st < t ? ' por el viento' : ' por la humedad') : '';
      linea.push(`<span class="dato"${this._tip('sensacion')}>Sensación <b>${fmt(st, 0)}°</b><small>${por || ' calculada'}${actual ? '' : ' · con la última lectura'}</small></span>`);
    }
    if (hA && !hA.error && hA.max) {
      linea.push(`<span class="dato"${this._tip('maxmin')}>Hoy <b style="color:${C.max}">▲ ${fmt(hA.max.v, 1)}°</b><small> ${hm(hA.max.t)}</small> <b style="color:${C.min}">▼ ${fmt(hA.min.v, 1)}°</b><small> ${hm(hA.min.t)}</small></span>`);
    }
    if (dif !== null && actual) {
      linea.push(`<span class="dato"${this._tip('ayer')}>${Math.abs(dif) < 0.5 ? '<b>Igual</b> que' : `<b style="color:${dif > 0 ? C.max : C.lluvia}">${dif > 0 ? '+' : '−'}${fmt(Math.abs(dif), 1)}°</b>`} ayer a esta hora</span>`);
    }

    return `<section class="b hero a-hero" style="--tono:${tono}">
      <div class="top">
        <div class="loc"><ha-icon icon="mdi:map-marker-radius-outline"></ha-icon><span><b>${esc(ubic)}</b>${alt === null ? '' : ` · ${esc(alt)} m`}</span><span class="fuente">estación meteorológica · medido</span></div>
        <div class="fresco">${fresco}</div>
      </div>
      <div class="main">
        <div class="temp${vieja ? ' viejo' : ''}"${this._more('temperatura')} aria-label="${actual ? 'Temperatura actual' : 'Temperatura de la última lectura, no actual'}">${t === null ? '—' : fmt(t, 1)}<span class="u">°C</span></div>
        <div class="cielo"${this._tip('cielo')}>
          <ha-icon icon="${condIcon}" style="color:${TONO[cond] || C.gris}"></ha-icon>
          <span>${esc(condTxt)}</span><small>cielo según Met.no</small>
        </div>
      </div>
      ${linea.length ? `<div class="linea">${linea.join('')}</div>` : ''}
      ${this._pastillas(sol, hr, v, !actual)}
    </section>`;
  }

  _fr() {
    const est = this._estado('temperatura');
    const l = this._lectura();
    const r = frescuraMG(l ? l.getTime() : null, Date.now());
    if (est !== 'ok') return { ...r, clase: 'sindatos', est };
    return { ...r, est };
  }

  _frescoHTML(fr) {
    const fuente = '<span class="frf">Estación</span>';
    if (fr.clase === 'sindatos') {
      const porque = fr.est === 'sincom' ? 'Estación no responde o no envía la temperatura'
        : fr.est === 'noexiste' ? 'entidad no encontrada' : fr.est === 'nocfg' ? 'sin entidad configurada'
          : fr.t === null ? 'sin hora de lectura' : 'sin lectura válida';
      const ult = fr.t !== null ? ` · última lectura recibida: ${fechaHora(fr.t)} (hace ${hace(fr.edad)})` : '';
      return `${frChip('sindatos')} <span class="bad"><ha-icon icon="mdi:lan-disconnect"></ha-icon>${porque}</span>${ult}`;
    }
    const cuando = ymd(fr.t) === ymd(Date.now()) ? hm(fr.t) : fechaHora(fr.t);
    if (fr.clase === 'actual') return `${frChip('actual')} Lectura de las <b>${cuando}</b> · hace ${hace(fr.edad)} · ${fuente}`;
    const det = fr.clase === 'retrasada'
      ? `más antigua de lo habitual (lo normal es ≤ ${MG10_NORMAL} min)`
      : 'los valores no son actuales';
    return `${frChip(fr.clase)} <span class="${fr.clase === 'obsoleta' ? 'bad' : 'warn'}"><ha-icon icon="mdi:clock-alert-outline"></ha-icon>Lectura de las ${cuando} (hace ${hace(fr.edad)}): ${det}</span> · ${fuente}`;
  }

  _pastillas(sol, hr, v, vieja = false) {
    const out = [];
    const pill = (k, col, icon, html, extra = '') => `<div class="pill${extra}" style="--c:${col}"${this._tip(k)}><ha-icon icon="${icon}"></ha-icon><span>${html}</span></div>`;
    const a = this._st('avisos');
    if (a) {
      if (a.state === 'on') {
        const l = String(a.attributes.awareness_level || '').toLowerCase();
        const nv = l.includes('red') ? 'rojo' : l.includes('orange') ? 'naranja' : l.includes('yellow') ? 'amarillo' : '';
        const col = nv === 'rojo' ? C.mal : nv === 'naranja' ? C.naranja : C.sol;
        const hasta = fecha(a.attributes.expires);
        out.push(pill('avisos', col, 'mdi:alert', `<b>Aviso ${esc(nv)}</b> · ${esc(a.attributes.event || 'Oficial')}${hasta ? ' · hasta ' + esc(`${diaSem(ymd(hasta.getTime()))} ${hm(hasta.getTime())}`) : ''}`, ' fuerte'));
      } else if (a.state !== 'off') {
        out.push(pill('avisos', C.gris, 'mdi:alert-outline', 'Avisos oficiales sin datos'));
      }
    }
    const minima = this._num('minima_prevista');
    if (minima !== null && minima <= 2) {
      const sm = this._st('minima_prevista');
      const mh = fecha(sm.attributes.hora);
      const bajo = sm.attributes.horas_bajo_cero;
      out.push(pill('helada', C.hielo, 'mdi:snowflake', `<b>${minima <= 0 ? 'Helada prevista' : 'Riesgo de helada'}</b> · mín. prevista ${fmt(minima, 1)} °C${mh ? ' hacia las ' + hm(mh.getTime()) : ''}${minima <= 0 && bajo ? ` · ${esc(bajo)} h bajo cero` : ''} <small>Met.no</small>`, minima <= 0 ? ' fuerte' : ''));
    }
    const tMed = vieja ? null : this._num('temperatura');
    if (tMed !== null && tMed <= 0) out.push(pill('temperatura', C.hielo, 'mdi:snowflake-alert', `<b>Helando ahora</b> · ${fmt(tMed, 1)} °C <small>Estación · medido</small>`, ' fuerte'));
    const ll10 = vieja ? null : this._num('lluvia_10min');
    const prox = this._horasPrev(Date.now(), Date.now() + 12 * 3600000);
    let prev = null;
    if (prox && prox.length) {
      const pp = prox.map((x) => nf(x.precipitation));
      const tot = pp.filter((x) => x !== null);
      const i = pp.findIndex((x) => x !== null && x >= LLUVIA_MIN);
      const prob = prox.map((x) => nf(x.precipitation_probability)).filter((x) => x !== null);
      prev = { total: tot.length ? sumar(tot) : null, desde: i >= 0 ? fecha(prox[i].datetime) : null, prob: prob.length ? Math.max(...prob) : null };
    }
    if (ll10 !== null && ll10 > 0) {
      out.push(pill('lluvia_hoy', C.lluvia, 'mdi:weather-pouring', `<b>Lloviendo ahora</b> · ${fmt(ll10, 1)} mm en 10 min${prev && prev.total !== null && prev.total >= LLUVIA_MIN ? ` · ${fmt(prev.total, 1)} mm previstos en 12 h` : ''}`));
    } else if (prev && prev.total !== null) {
      if (prev.desde) {
        const ya = prev.desde.getTime() <= Date.now();
        const hoyMismo = ymd(prev.desde.getTime()) === ymd(Date.now());
        out.push(pill('lluvia_prev', C.lluvia, 'mdi:umbrella-outline', `<b>${ya ? 'Lluvia prevista ya' : `Lluvia ${hoyMismo ? 'hacia las' : 'mañana hacia las'} ${hm(prev.desde.getTime())}`}</b> · ${fmt(prev.total, 1)} mm en 12 h${prev.prob !== null ? ` · prob. máx. ${fmt(prev.prob, 0)} %` : ''} <small>Met.no</small>`));
      } else {
        out.push(pill('lluvia_prev', C.ok, 'mdi:umbrella-closed-variant', `Sin lluvia prevista en 12 h <small>Met.no</small>`));
      }
    }
    const rad = vieja ? null : this._num('radiacion');
    if (sol && sol.dia && rad !== null) {
      const fv = this._e.fv ? this._kw('fv') : null;
      if (rad >= 400) out.push(pill('fv_ahora', C.ok, 'mdi:solar-power-variant', `<b>Buen sol ahora</b> · ${fmt(rad, 0)} W/m²${fv !== null ? ` · FV ${fmt(fv, 1)} kW` : ''}`));
      else if (rad < 150) out.push(pill('fv_ahora', C.gris, 'mdi:weather-cloudy', `Poca radiación ahora · ${fmt(rad, 0)} W/m²${fv !== null ? ` · FV ${fmt(fv, 1)} kW` : ''}`));
    }
    const ds = this._diaSolar(sol);
    if (ds && !ds.insuficiente) {
      out.push(pill('sol_prev', ds.col, ds.icon, `<b>${esc(ds.cuando)}:</b> ${esc(ds.txt)} · nubes ${fmt(ds.media, 0)} % <small>Met.no</small>`));
      if (this._config.consejos !== false && ds.media < 35 && ds.lluvia !== null && ds.lluvia < 0.5) {
        const coche = this._config.coche || 'el coche';
        out.push(pill('coche', C.ok, 'mdi:car-electric-outline', `Previsión favorable para cargar ${esc(coche)} con sol ${ds.cuando === 'Mañana' ? 'mañana' : 'hoy'}`, ' consejo'));
      }
    } else if (ds && ds.insuficiente) {
      out.push(pill('sol_prev', C.gris, 'mdi:weather-sunny-off', `${esc(ds.cuando)}: previsión solar insuficiente`));
    }
    if (this._config.consejos !== false) {
      const seco6 = this._lluviaEn(6);
      if (!vieja && sol && sol.dia && sol.pone - Date.now() > 3 * 3600000 && hr !== null && hr < 75
          && seco6 !== null && seco6 < LLUVIA_MIN && (ll10 === null || ll10 === 0)) {
        out.push(pill('tender', C.ok, 'mdi:tshirt-crew-outline', `Buen momento para tender${v !== null && v >= 10 ? ': con viento, seca rápido' : ''}`, ' consejo'));
      }
    }
    return out.length ? `<div class="pills">${out.join('')}</div>` : '';
  }

  _medidas() {
    const fr = this._fr();
    const vieja = fr.clase === 'obsoleta';
    const it = (k, icon, col, label, valor, unidad, sub = '') => {
      if (!this._e[k]) return '';
      const est = this._estado(k);
      const malo = est !== 'ok';
      const sb = malo ? (est === 'sincom' ? 'sin comunicación' : est === 'noexiste' ? 'entidad no encontrada' : 'sin dato') : sub;
      return `<div class="it${malo ? ' off' : vieja ? ' viejo' : ''}"${this._tip(k)}>
        <ha-icon icon="${icon}" style="color:${malo ? C.gris : col}"></ha-icon>
        <div class="ix"><div class="il">${label}</div><div class="iv">${malo ? '—' : valor}${!malo && unidad ? `<small>${unidad}</small>` : ''}</div>${sb ? `<div class="is${malo ? ' bad' : ''}">${sb}</div>` : ''}</div>
      </div>`;
    };
    const t = this._num('temperatura');
    const vt = this._st('viento');
    const dir = vt ? nf(vt.attributes.direccion) : null;
    const card = vt && vt.attributes.direccion_cardinal ? String(vt.attributes.direccion_cardinal).split('·')[0].trim() : cardinal(dir);
    const flecha = dir !== null ? `<ha-icon class="flecha" icon="mdi:navigation" style="transform:rotate(${(dir + 180) % 360}deg)"></ha-icon>` : '';
    const rocio = this._num('rocio');
    const ll10 = this._num('lluvia_10min');
    const atm = [
      it('humedad', 'mdi:water-percent', C.hum, 'Humedad', fmt(this._num('humedad'), 0), '%'),
      it('viento', 'mdi:weather-windy', C.gris, 'Viento', `${fmt(this._num('viento'), 0)}`, 'km/h', dir !== null ? `${flecha}del ${esc(card)} · ${fmt(dir, 0)}°` : ''),
      it('racha', 'mdi:weather-windy-variant', C.gris, 'Racha', fmt(this._num('racha'), 0), 'km/h', 'máx. 10 min'),
      it('lluvia_hoy', 'mdi:weather-pouring', C.lluvia, 'Lluvia hoy', fmt(this._num('lluvia_hoy'), 1), 'mm', `aprox.${ll10 !== null ? ` · 10 min: ${fmt(ll10, 1)} mm` : ''}`),
      it('rocio', 'mdi:water-thermometer-outline', C.hum, 'Punto de rocío', fmt(rocio, 1), '°C', rocio !== null && t !== null ? `${fmt(t - rocio, 1)}° bajo el aire` : ''),
      it('radiacion', 'mdi:white-balance-sunny', C.sol, 'Radiación', fmt(this._num('radiacion'), 0), 'W/m²', 'global horizontal'),
    ].join('');
    const suelo = [
      it('suelo_temperatura', 'mdi:thermometer-low', C.temp, 'Temperatura', fmt(this._num('suelo_temperatura'), 1), '°C', 'a −10 cm'),
      it('suelo_humedad', 'mdi:sprout-outline', C.hum, 'Humedad', fmt(this._num('suelo_humedad'), 0), '%', 'a −20 cm'),
    ].join('');
    if (!atm && !suelo) return '';
    const cuando = fr.t !== null && fr.clase !== 'actual' && fr.clase !== 'sindatos'
      ? ` · lectura de las ${ymd(fr.t) === ymd(Date.now()) ? hm(fr.t) : fechaHora(fr.t)} ${frChip(fr.clase)}` : '';
    return `<section class="b a-med">
      ${atm ? `<div class="grupo"><div class="st">Atmósfera<span>Estación · medido${cuando}</span></div><div class="lista">${atm}</div></div>` : ''}
      ${suelo ? `<div class="grupo suelo"><div class="st">Suelo<span>Estación · medido${cuando}</span></div><div class="lista">${suelo}</div></div>` : ''}
    </section>`;
  }

  _horasHTML(sol) {
    if (!this._e.tiempo) return '';
    const st = (extra = '') => `<div class="st">Próximas horas<span>previsión Met.no${extra}</span></div>`;
    const hh = this._prev && this._prev.hourly;
    if (hh === undefined) return `<section class="b a-horas">${st()}<div class="vacio">Cargando la previsión…</div></section>`;
    if (hh === null) return `<section class="b a-horas">${st()}<div class="vacio">Previsión horaria no disponible.</div></section>`;
    const ahora = Date.now();
    const lista = hh.filter((x) => { const d = fecha(x.datetime); return d && d.getTime() + 3600000 > ahora; }).slice(0, this._horas);
    if (!lista.length) return `<section class="b a-horas">${st()}<div class="vacio">La previsión no trae horas futuras.</div></section>`;
    const w = this._st('tiempo');
    const uP = (w && w.attributes.precipitation_unit) || 'mm';
    const uV = (w && w.attributes.wind_speed_unit) || 'km/h';
    const n = lista.length;
    const ts = lista.map((x) => fecha(x.datetime).getTime());
    const T = lista.map((x) => nf(x.temperature));
    const PP = lista.map((x) => nf(x.precipitation));
    const PR = lista.map((x) => nf(x.precipitation_probability));
    const NU = lista.map((x) => nf(x.cloud_coverage));
    const VV = lista.map((x) => nf(x.wind_speed));
    const VB = lista.map((x) => nf(x.wind_bearing));
    const hayPr = PR.some((v) => v !== null);
    const hayNu = NU.some((v) => v !== null);
    const hayV = VV.some((v) => v !== null);
    const tv = T.filter((v) => v !== null);
    const tmax = tv.length ? Math.max(...tv) : null;
    const tmin = tv.length ? Math.min(...tv) : null;
    const iMax = T.indexOf(tmax);
    const iMin = T.indexOf(tmin);
    const maxP = Math.max(1, ...PP.filter((v) => v !== null));
    const sel = this._hzSel !== null && this._hzSel !== undefined && this._hzSel < n ? this._hzSel : null;
    const cls = (i) => {
      const p = P(ts[i]);
      return `c${p.h === 0 && i > 0 ? ' d0' : ''}${sol && !this._esDeDia(ts[i], sol) ? ' n' : ''}${sel === i ? ' sel' : ''}`;
    };
    const fila = (nombre, f) => `<div class="hr hr-${nombre}">${lista.map((x, i) => `<div class="${cls(i)}" data-act="hz" data-arg="${i}">${f(x, i)}</div>`).join('')}</div>`;
    const filas = [];
    filas.push(fila('h', (x, i) => {
      const p = P(ts[i]);
      return i === 0 ? '<b>Ahora</b>' : p.h === 0 ? `<b>${diaSem(ymd(ts[i]))}</b>` : `${pad(p.h)}h`;
    }));
    filas.push(fila('i', (x, i) => {
      const de = sol ? this._esDeDia(ts[i], sol) : true;
      const ic = (!de && NOCHE[x.condition]) || (WEATHER[x.condition] || [])[1] || 'mdi:weather-cloudy';
      const col = de && SOLEADO.includes(x.condition) ? C.sol : ['rainy', 'pouring', 'lightning-rainy'].includes(x.condition) ? C.lluvia : '';
      return `<ha-icon icon="${ic}"${col ? ` style="color:${col}"` : ''} title="${esc((WEATHER[x.condition] || ['—'])[0])}"></ha-icon>`;
    }));
    filas.push(fila('t', (x, i) => (T[i] === null ? '—' : `<span${i === iMax ? ` class="tx" style="color:${C.max}"` : i === iMin ? ` class="tx" style="color:${C.min}"` : ''}>${fmt(T[i], 0)}°</span>`)));
    let curva = '';
    if (tv.length >= 2) {
      const rango = tmax - tmin || 1;
      const Yc = (v) => 4 + (1 - (v - tmin) / rango) * 26;
      let d = '';
      let pen = false;
      T.forEach((v, i) => {
        if (v === null) { pen = false; return; }
        d += `${pen ? 'L' : 'M'}${(i + 0.5) * 10} ${Yc(v).toFixed(1)} `;
        pen = true;
      });
      curva = `<div class="hr hr-curva"><svg viewBox="0 0 ${n * 10} 34" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="none" stroke="${C.temp}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"></path></svg></div>`;
    }
    filas.push(curva);
    filas.push(fila('p', (x, i) => {
      const p = PP[i];
      if (p === null) return '<span class="nd">—</span>';
      return `<div class="pb"><i style="height:${p > 0 ? Math.max(8, (p / maxP) * 100) : 0}%"></i></div><span class="pv">${p >= 0.1 ? fmt(p, p < 10 ? 1 : 0) : ''}</span>`;
    }));
    if (hayPr) filas.push(fila('pr', (x, i) => (PR[i] === null ? '' : `<span${PR[i] >= 50 ? ' class="alto"' : ''}>${fmt(PR[i], 0)}%</span>`)));
    if (hayNu) filas.push(fila('n', (x, i) => (NU[i] === null ? '<span class="nd">—</span>' : `<span class="nb" style="--a:${(NU[i] / 100).toFixed(2)}">${fmt(NU[i], 0)}</span>`)));
    if (hayV) filas.push(fila('v', (x, i) => (VV[i] === null ? '<span class="nd">—</span>' : `${VB[i] !== null ? `<ha-icon class="fl" icon="mdi:navigation" style="transform:rotate(${(VB[i] + 180) % 360}deg)"></ha-icon>` : ''}${fmt(VV[i], 0)}`)));
    const etiquetas = [['h', ''], ['i', ''], ['t', '°C'], tv.length >= 2 ? ['curva', ''] : null, ['p', uP],
      hayPr ? ['pr', 'prob.'] : null, hayNu ? ['n', 'nubes %'] : null, hayV ? ['v', uV] : null]
      .filter(Boolean).map(([k, x]) => `<div class="lb lb-${k}">${esc(x)}</div>`).join('');
    let ro = '<span class="hint">Toca una hora para ver el detalle</span>';
    if (sel !== null) {
      const x = lista[sel];
      const extra = [];
      if (PP[sel] !== null) extra.push(`lluvia ${fmt(PP[sel], 1)} ${uP}`);
      if (PR[sel] !== null) extra.push(`probabilidad ${fmt(PR[sel], 0)} %`);
      if (NU[sel] !== null) extra.push(`nubes ${fmt(NU[sel], 0)} %`);
      if (VV[sel] !== null) extra.push(`viento ${fmt(VV[sel], 0)} ${uV}${VB[sel] !== null ? ' del ' + cardinal(VB[sel]) : ''}`);
      if (nf(x.wind_gust_speed) !== null) extra.push(`rachas ${fmt(nf(x.wind_gust_speed), 0)} ${uV}`);
      if (nf(x.humidity) !== null) extra.push(`humedad ${fmt(nf(x.humidity), 0)} %`);
      ro = `<b>${diaSem(ymd(ts[sel]))} ${hm(ts[sel])}</b> · ${esc((WEATHER[x.condition] || ['—'])[0])} · ${T[sel] === null ? '—' : fmt(T[sel], 1) + ' °C'}${extra.length ? ' · ' + extra.join(' · ') : ''}`;
    }
    const recibida = this._prev.t_hourly ? ` · recibida ${hm(this._prev.t_hourly)}` : '';
    return `<section class="b a-horas">
      ${st(` · ${uP} = cantidad${hayPr ? ' · % = probabilidad' : ''}${recibida}`)}
      <div class="hz"><div class="hzl" aria-hidden="true">${etiquetas}</div>
        <div class="hzs" data-scroll="horas"><div class="hzi" style="--n:${n}">${filas.join('')}</div></div></div>
      <div class="hzro">${ro}</div>
    </section>`;
  }

  _diasHTML() {
    if (!this._e.tiempo) return '';
    const dd0 = this._prev && this._prev.daily;
    if (!Array.isArray(dd0) || !dd0.length) {
      return dd0 === null ? `<section class="b a-dias"><div class="st">Próximos días<span>previsión Met.no</span></div><div class="vacio">Previsión diaria no disponible.</div></section>` : '';
    }
    const dd = dd0.slice(0, this._ndias);
    const w = this._st('tiempo');
    const uP = (w && w.attributes.precipitation_unit) || 'mm';
    const uV = (w && w.attributes.wind_speed_unit) || 'km/h';
    const maxs = dd.map((x) => nf(x.temperature)).filter((x) => x !== null);
    const mins = dd.map((x) => nf(x.templow)).filter((x) => x !== null);
    const todos = [...maxs, ...mins];
    if (!todos.length) return '';
    const lo = Math.min(...todos);
    const hi = Math.max(...todos);
    const rango = hi - lo || 1;
    const hoyS = ymd(Date.now());
    const filas = dd.map((x) => {
      const d = fecha(x.datetime);
      const s = d ? ymd(d.getTime()) : null;
      const nombre = !s ? '—' : s === hoyS ? 'Hoy' : s === ymdAdd(hoyS, 1) ? 'Mañana' : diaSem(s);
      const tmax = nf(x.temperature);
      const tmin = nf(x.templow);
      const p = nf(x.precipitation);
      const pr = nf(x.precipitation_probability);
      const vv = nf(x.wind_speed);
      const [txt, ic] = WEATHER[x.condition] || ['—', 'mdi:weather-cloudy'];
      const det = [];
      if (p !== null && p >= 0.1) det.push(`<span class="dp"><ha-icon icon="mdi:water"></ha-icon>${fmt(p, p < 10 ? 1 : 0)} ${uP}${pr !== null ? ` · ${fmt(pr, 0)} %` : ''}</span>`);
      else if (p !== null) det.push('<span class="dsec">sin lluvia</span>');
      if (vv !== null && vv >= 25) det.push(`<span class="dv"><ha-icon icon="mdi:weather-windy"></ha-icon>${fmt(vv, 0)} ${uV}</span>`);
      const izq = tmin === null ? 0 : ((tmin - lo) / rango) * 100;
      const der = tmax === null ? 100 : ((tmax - lo) / rango) * 100;
      return `<div class="dia"${this._more('tiempo')}>
        <div class="dn"><b>${esc(nombre)}</b><small>${s ? ddmm(s) : ''}</small></div>
        <ha-icon class="dic" icon="${ic}"${SOLEADO.includes(x.condition) ? ` style="color:${C.sol}"` : ['rainy', 'pouring', 'lightning-rainy'].includes(x.condition) ? ` style="color:${C.lluvia}"` : ''}></ha-icon>
        <div class="dsum"><span>${esc(txt)}</span>${det.join('')}</div>
        <div class="dmin">${tmin === null ? '—' : fmt(tmin, 0) + '°'}</div>
        <div class="bar"><i style="left:${izq.toFixed(1)}%;width:${Math.max(3, der - izq).toFixed(1)}%"></i></div>
        <div class="dmax">${tmax === null ? '—' : fmt(tmax, 0) + '°'}</div>
      </div>`;
    }).join('');
    return `<section class="b a-dias">
      <div class="st">Próximos días<span>previsión Met.no · mín. y máx.</span></div>
      <div class="dias">${filas}</div>
    </section>`;
  }

  _solBar(sol) {
    if (!sol) return '';
    const luz = sol.luz !== null ? `${Math.floor(sol.luz)} h ${pad(Math.round((sol.luz % 1) * 60))} min de luz` : '';
    const ahora = Date.now();
    const pct = sol.dia ? Math.min(100, Math.max(0, ((ahora - sol.sale) / (sol.pone - sol.sale)) * 100)) : null;
    return `<section class="b a-sol"${this._more('sol')}>
      <div class="solbar">
        <span><ha-icon icon="mdi:weather-sunset-up" style="color:${C.sol}"></ha-icon><span><b>${hm(sol.sale)}</b><small>amanecer${sol.manana ? ' (mañana)' : ''}</small></span></span>
        <span class="luz"><span class="lb2">${esc(luz)}</span>${pct !== null ? `<span class="prog"><i style="width:${pct.toFixed(1)}%"></i></span>` : ''}</span>
        <span><span class="der"><b>${hm(sol.pone)}</b><small>atardecer${sol.manana ? ' (mañana)' : ''}</small></span><ha-icon icon="mdi:weather-sunset-down" style="color:${C.sol}"></ha-icon></span>
      </div>
    </section>`;
  }

  _solarHTML() {
    const sol = this._sol();
    const rad = this._num('radiacion');
    const fv = this._e.fv ? this._kw('fv') : null;
    const fvHoy = this._e.fv_hoy ? this._kwh('fv_hoy') : null;
    const h = this._hS;
    let picoFv = null;
    let picoRad = null;
    if (h && !h.error) {
      (h.fv_1min || []).forEach((p) => { if (p.v !== null && (!picoFv || p.v > picoFv.v)) picoFv = p; });
      (h.radiacion || []).forEach((p) => { if (p.v !== null && (!picoRad || p.v > picoRad.v)) picoRad = p; });
    }
    const lect = this._lectura();
    const frR = lect ? frescuraMG(lect.getTime(), Date.now()) : { clase: 'sindatos' };
    const estFv = this._estado('fv');
    const kp = (icon, col, valor, u, lab, sub, k = null) => `<div class="kp"${k ? this._more(k) : ''}><ha-icon icon="${icon}" style="color:${col}"></ha-icon>
      <div><div class="kpv">${valor}${valor !== '—' && u ? `<small> ${u}</small>` : ''}</div><div class="kpl">${lab}</div>${sub ? `<div class="kps">${sub}</div>` : ''}</div></div>`;
    const kps = [
      kp('mdi:white-balance-sunny', C.sol, frR.clase === 'obsoleta' ? `<span class="viejo">${fmt(rad, 0)}</span>` : fmt(rad, 0), 'W/m²', frR.clase === 'actual' ? 'Radiación ahora' : 'Radiación (última lectura)',
        lect ? `Estación · medida ${ymd(lect.getTime()) === ymd(Date.now()) ? hm(lect.getTime()) : fechaHora(lect.getTime())}${frR.clase !== 'actual' ? ' ' + frChip(frR.clase) : ''}` : 'Estación · medida · hora de la lectura desconocida', 'radiacion'),
      this._e.fv ? kp('mdi:solar-power-variant', C.fv, fmt(fv, 2), 'kW', 'Potencia FV ahora', estFv === 'sincom' ? '<span class="bad">sin comunicación con el inversor</span>' : 'Inversor · lado DC', 'fv') : '',
      this._e.fv_hoy ? kp('mdi:counter', C.fv, fmt(fvHoy, 1), 'kWh', 'Producción hoy', 'contador desde las 00:00', 'fv_hoy') : '',
      this._e.fv_1min ? kp('mdi:chart-bell-curve-cumulative', C.fv, picoFv ? fmt(picoFv.v, 2) : '—', 'kW', 'Pico FV hoy', picoFv ? `a las ${hm(picoFv.t)} · media de 1 min` : 'sin datos de hoy', 'fv_1min') : '',
      this._e.radiacion ? kp('mdi:weather-sunny-alert', C.sol, picoRad ? fmt(picoRad.v, 0) : '—', 'W/m²', 'Pico de radiación hoy', picoRad ? `a las ${hm(picoRad.t)}` : 'sin datos de hoy', 'radiacion') : '',
    ].join('');

    const hoy0 = dia0(Date.now());
    let ini = hoy0 + 6 * 3600000;
    let fin = hoy0 + 22 * 3600000;
    if (sol) {
      const sale = sol.manana ? sol.sale - 86400000 : sol.sale;
      const pone = sol.manana ? sol.pone - 86400000 : sol.pone;
      ini = Math.max(hoy0, Math.floor((sale - 3600000) / 3600000) * 3600000);
      fin = Math.min(hoy0 + 86400000, Math.ceil((pone + 3600000) / 3600000) * 3600000);
    }
    const paso = 10;
    let graf;
    if (!h) graf = '<div class="vacio">Leyendo el historial de hoy…</div>';
    else if (h.error) graf = '<div class="vacio">No se pudo leer el historial de hoy.</div>';
    else {
      const ahora = Date.now();
      const R = tramos(h.radiacion, ini, fin, paso, ahora);
      const F = tramos(h.fv_1min, ini, fin, paso, ahora);
      const n = R.length;
      const labs = [];
      for (let i = 0; i < n; i += 1) {
        const t = ini + i * paso * 60000;
        const p = P(t);
        if (p.mi === 0 && p.h % 3 === 0) labs.push([i, `${pad(p.h)}h`]);
      }
      graf = this._graf('solar', {
        n,
        H: 200,
        titulo: 'Radiación medida y potencia FV de hoy',
        izq: { u: 'W/m²', min: 0, minMax: 200, c: '#B08C00' },
        der: { u: 'kW', min: 0, minMax: 1, dec: 1, c: '#B7791F' },
        series: [
          { tipo: 'area', vals: R, c: C.sol, eje: 'izq', w: 1.4, op: 0.22 },
          { tipo: 'linea', vals: F, c: C.fv, eje: 'der', w: 2.6 },
        ],
        labs,
        ley: [{ n: 'Radiación global horizontal · Estación (W/m², eje izq.)', c: C.sol, t: 'area' }, { n: 'Potencia FV DC · Inversor (kW, eje der.)', c: C.fv }],
        txt: (i) => `<b>${hm(ini + i * paso * 60000)}–${hm(ini + (i + 1) * paso * 60000)}</b> <span style="--c:${C.sol}">Radiación ${fmt(R[i], 0)} W/m²</span> <span style="--c:${C.fv}">FV ${fmt(F[i], 2)} kW</span> <small>medias de ${paso} min</small>`,
      });
    }
    const solarPath = this._config.solar_path;
    return `<section class="b solar">
      <div class="st2"><div class="stt">Meteorología y producción FV<span>hoy</span></div>
        ${solarPath ? `<button class="lk" data-act="ir" data-arg="${esc(solarPath)}">Balance en Solar ›</button>` : ''}</div>
      <div class="kpis">${kps}</div>
      ${graf}
      <div class="nota"><ha-icon icon="mdi:information-outline"></ha-icon><span>La radiación se mide en horizontal en la estación, no en el plano de los paneles. Esta gráfica sirve para ver cómo afectan las nubes a la producción real, no para calcular el rendimiento de los paneles. Las escalas de los dos ejes son independientes.</span></div>
    </section>`;
  }

  _wcMin() {
    return Math.max(5, Number(this._config.refresco) || 30);
  }

  _wcURL(forzar) {
    const per = this._wcMin() * 60000;
    const t = forzar ? Date.now() : Math.floor(Date.now() / per);
    const base = String(this._config.imagen);
    return `${base}${base.includes('?') ? '&' : '?'}t=${t}`;
  }

  _wcInit() {
    const c = this._config;
    const titulo = c.titulo || 'Webcam';
    this._raiz.innerHTML = `<section class="b wc">
      <div class="st2"><div class="stt">${esc(titulo)}${c.fuente ? `<span>${esc(c.fuente)}</span>` : ''}</div><span class="wbadge"></span></div>
      <div class="wimg">
        <img alt="${esc(titulo)}" decoding="async">
        <div class="wfallo" hidden><ha-icon icon="mdi:image-off-outline"></ha-icon><b>Imagen no disponible</b><span class="wfm"></span>
          <button class="chip" data-act="wc">Reintentar</button></div>
      </div>
      <div class="wpie"><span class="westado">Cargando la imagen…</span></div>
      <div class="wlinks">
        ${c.enlace ? `<a class="lk" href="${esc(c.enlace)}" target="_blank" rel="noopener noreferrer">Webcam original ↗</a>` : ''}
        ${c.directo ? `<a class="lk" href="${esc(c.directo)}" target="_blank" rel="noopener noreferrer">Emisión en directo ↗</a>` : ''}
        <button class="lk wrei" data-act="wc" hidden>Reintentar ahora</button>
      </div>
      ${c.atribucion ? `<div class="wat">${esc(c.atribucion)}</div>` : ''}
      <div class="nota"><ha-icon icon="mdi:information-outline"></ha-icon><span>Imagen fija de la cámara: se pide como mucho una vez cada ~${this._wcMin()} min, solo con la página visible, y si falla no se reintenta sola hasta el siguiente periodo. La <b>hora de captura</b> va impresa en la propia imagen; la web de origen no deja leerla desde el panel, así que aquí solo se indica cuándo se descargó.</span></div>
    </section>`;
    this._wc = {
      img: this._raiz.querySelector('img'),
      fallo: this._raiz.querySelector('.wfallo'),
      fm: this._raiz.querySelector('.wfm'),
      estado: this._raiz.querySelector('.westado'),
      badge: this._raiz.querySelector('.wbadge'),
      rei: this._raiz.querySelector('.wrei'),
      url: null,
      ok: null,
      err: null,
      tipoErr: null,
      cargando: false,
      intento: 0,
    };
    this._wcCargar(true);
  }

  _wcCargar(forzar) {
    const w = this._wc;
    if (this._vista !== 'webcam' || !w || w.cargando) return;
    if (!forzar && typeof document !== 'undefined' && document.hidden) return;
    const url = this._wcURL(forzar && w.ok !== null);
    if (!forzar && url === w.url) return;
    w.url = url;
    w.cargando = true;
    const n = (w.intento += 1);
    const im = new Image();
    const fin = (ok, tipo) => {
      if (n !== w.intento || !w.cargando) return;
      clearTimeout(w.limite);
      w.cargando = false;
      im.onload = null;
      im.onerror = null;
      if (ok) {
        w.img.src = url;
        w.ok = Date.now();
        w.err = null;
        w.tipoErr = null;
      } else {
        w.err = Date.now();
        w.tipoErr = tipo;
        im.src = '';
      }
      this._wcPintar();
    };
    im.onload = () => fin(im.naturalWidth === undefined || im.naturalWidth > 0, 'vacia');
    im.onerror = () => fin(false, typeof navigator !== 'undefined' && navigator.onLine === false ? 'sinred' : 'error');
    w.limite = setTimeout(() => fin(false, 'timeout'), WC_LIMITE_MS);
    im.src = url;
    this._wcPintar();
  }

  _wcPintar() {
    const w = this._wc;
    if (!w) return;
    const ahora = Date.now();
    const e = estadoWebcam(w, ahora, this._wcMin());
    const motivo = { timeout: `el servidor no respondió en ${WC_LIMITE_MS / 1000} s`, sinred: 'este dispositivo no tiene conexión',
      vacia: 'la respuesta no era una imagen válida', error: 'error al descargarla (el navegador no indica si fue un error HTTP o de red)' }[w.tipoErr] || 'error al descargarla';
    w.fallo.hidden = !(e.fallo && e.sinImagen);
    if (!w.fallo.hidden) w.fm.textContent = `Último intento: ${hm(w.err)} · ${motivo}.`;
    if (w.rei) w.rei.hidden = !(e.fallo && !e.sinImagen) || w.cargando;
    let txt;
    if (w.ok !== null) {
      txt = `Descargada a las ${hm(w.ok)} (hace ${hace(ahora - w.ok)}) · se renueva cada ~${this._wcMin()} min`;
      if (e.fallo) txt += ` · <span class="bad">falló la última descarga (${hm(w.err)}, ${esc(motivo)}): se muestra la anterior</span>`;
      else if (e.vieja) txt += ` · <span class="warn">la imagen mostrada es antigua</span>`;
    } else txt = e.fallo ? `<span class="bad">No se pudo descargar la imagen: ${esc(motivo)}.</span>` : 'Cargando la imagen…';
    w.estado.innerHTML = txt;
    w.badge.className = `wbadge${e.badge[0] ? ' ' + e.badge[0] : ''}`;
    w.badge.textContent = e.badge[1];
  }

  _kpi(valor, u, lab, sub = '', k = null, col = null) {
    return `<div class="kp2"${k ? this._more(k) : ''}><div class="kpv"${col ? ` style="color:${col}"` : ''}>${valor}${valor !== '—' && u ? `<small> ${u}</small>` : ''}</div><div class="kpl">${lab}</div>${sub ? `<div class="kps">${sub}</div>` : ''}</div>`;
  }

  _mm(k) {
    return fmt(this._num(k), 1);
  }

  _lluviaHTML() {
    const s30 = this._st('lluvia_30');
    const dias = (s30 && Array.isArray(s30.attributes.dias) && s30.attributes.dias) || [];
    const mapa = new Map(dias.filter((d) => d && d.f).map((d) => [d.f, d]));
    const ultimoSerie = dias.length ? dias.map((d) => d.f).sort().pop() : null;
    const hoyS = ymd(Date.now());
    const ayerS = ymdAdd(hoyS, -1);
    const ultimo = (s30 && s30.attributes.validado_hasta) || ultimoSerie;
    const fd = frescuraDiaria(ultimo, Date.now());
    let alerta = '';
    if (fd.clase === 'sindatos') alerta = `<div class="aviso" style="--c:#E8743B"><ha-icon icon="mdi:alert-outline"></ha-icon><div>${frChip('sindatos')} <b>Sin datos diarios de la estación</b>Diagnóstico: docs/troubleshooting.md.</div></div>`;
    else if (fd.clase !== 'actual') alerta = `<div class="aviso" style="--c:#E8743B"><ha-icon icon="mdi:alert-outline"></ha-icon><div>${frChip(fd.clase)} <b>Datos diarios ${fd.clase === 'obsoleta' ? 'sin actualizar' : 'con retraso'}</b>Último día registrado: ${ddmm(ultimo)}. ${fd.clase === 'obsoleta' ? `Faltan ${fd.faltan} días hasta ayer.` : `Estación aún no ha publicado el ${ddmm(ayerS)}.`}</div></div>`;
    const dl = this._num('dias_lluvia');
    const sh = this._st('lluvia_hoy');
    const hoyVal = sh && sh.attributes.fecha && sh.attributes.fecha !== hoyS ? null : this._num('lluvia_hoy');
    let subHoy = 'aproximado';
    if (hoyVal === null) subHoy = sh && sh.attributes.fecha === hoyS ? 'sin lecturas de hoy todavía' : 'sin dato';
    else {
      const n = nf(sh.attributes.lecturas);
      const i = sh.attributes.instante ? fecha(/[zZ]|[+-]\d\d:\d\d$/.test(sh.attributes.instante) ? sh.attributes.instante : sh.attributes.instante + 'Z') : null;
      if (n !== null && i && ymd(i.getTime()) === hoyS) {
        const esperadas = Math.floor((i.getTime() - dia0(Date.now())) / 600000);
        if (esperadas > n) subHoy = `aprox. · faltan ${esperadas - n} de ${esperadas} lecturas`;
      }
    }
    const sa = this._st('lluvia_ayer');
    let ayerVal;
    if (sa && sa.attributes.fecha !== undefined) ayerVal = sa.attributes.fecha === ayerS ? this._num('lluvia_ayer') : null;
    else { const d = mapa.get(ayerS); ayerVal = d ? nf(d.pp) : null; }
    const subAyer = ayerVal !== null ? `cerrado · ${ddmm(ayerS)}` : fd.pendiente ? `${ddmm(ayerS)} · pendiente de cerrar` : `${ddmm(ayerS)} · sin dato`;
    const subPer = (k, extra = '') => {
      const s = this._st(k);
      const dc = s ? nf(s.attributes.dias_con_dato) : null;
      const dp = s ? nf(s.attributes.dias_periodo) : null;
      const hasta = s && s.attributes.hasta;
      const falta = dc !== null && dp !== null && dc < dp ? ` · <span class="warn">faltan ${dp - dc} d</span>` : '';
      return `${extra}${hasta ? `hasta ${ddmm(hasta)}` : 'hasta ayer'}${falta}`;
    };
    const H = hidroInicio(hoyS);
    const sHt = this._st('lluvia_hidro');
    const sHa = this._st('lluvia_hidro_ayer');
    const iniTot = (sHt && sHt.attributes.inicio) || (sHa && sHa.attributes.inicio) || null;
    const hidroTot = iniTot && iniTot !== H ? '—' : this._mm('lluvia_hidro');
    const sinHoy = (k) => { const x = this._st(k); return x && x.attributes.incluye_hoy === false; };
    const faltaBase = (k) => {
      const x = this._st(k);
      const dc = x ? nf(x.attributes.dias_con_dato) : null;
      const dp = x ? nf(x.attributes.dias_periodo) : null;
      return dc !== null && dp !== null && dc < dp ? ` · <span class="warn">faltan ${dp - dc} d</span>` : '';
    };
    const sMes = this._st('lluvia_mes');
    const mesTot = sMes && sMes.attributes.desde && sMes.attributes.desde !== hoyS.slice(0, 8) + '01' ? '—' : this._mm('lluvia_mes');
    const kps = [
      this._kpi(fmt(hoyVal, 1), 'mm', 'Hoy*', subHoy, 'lluvia_hoy', C.lluvia),
      this._kpi(fmt(ayerVal, 1), 'mm', 'Ayer', subAyer, 'lluvia_ayer', C.lluvia),
      this._kpi(this._mm('lluvia_7'), 'mm', '7 días', subPer('lluvia_7'), 'lluvia_7', C.lluvia),
      this._kpi(this._mm('lluvia_30'), 'mm', '30 días', subPer('lluvia_30'), 'lluvia_30', C.lluvia),
      this._kpi(mesTot, 'mm', 'Este mes', `${sinHoy('lluvia_mes') ? 'sin la lluvia de hoy (aún sin lecturas)' : 'incluye hoy*'}${mesTot === '—' ? '' : faltaBase('lluvia_mes_ayer')}`, 'lluvia_mes', C.lluvia),
      this._kpi(hidroTot, 'mm', 'Año hidrológico', hidroTot === '—' && iniTot && iniTot !== H ? `desde ${ddmmaa(H)} · pendiente de recalcular` : `desde ${ddmmaa(H)} · ${sinHoy('lluvia_hidro') ? 'sin la lluvia de hoy' : 'incluye hoy*'}${hidroTot === '—' ? '' : faltaBase('lluvia_hidro_ayer')}`, 'lluvia_hidro', C.lluvia),
      this._kpi(dl === null ? '—' : fmt(dl, 0), dl === 1 ? 'día' : 'días', 'Días de lluvia', '≥ 1 mm · últimos 30 días', 'dias_lluvia', C.lluvia),
    ].join('');
    const sumaDias = (desde, n) => {
      const v = [];
      for (let i = 0; i < n; i += 1) { const d = mapa.get(ymdAdd(desde, i)); if (!d || nf(d.pp) === null) return null; v.push(nf(d.pp)); }
      return sumar(v);
    };
    const s7 = sumaDias(ymdAdd(ayerS, -6), 7);
    const s7a = sumaDias(ymdAdd(ayerS, -13), 7);
    const cmp = s7 !== null && s7a !== null ? `<div class="cmp">Últimos 7 días: <b>${fmt(s7, 1)} mm</b> · 7 días anteriores (${ddmm(ymdAdd(ayerS, -13))}–${ddmm(ymdAdd(ayerS, -7))}): <b>${fmt(s7a, 1)} mm</b></div>` : '';

    const per = this._sel.lluvia;
    let graf;
    if (!dias.length) graf = '<div class="vacio">Sin serie diaria.</div>';
    else if (per === 'sem') {
      const sem = [];
      for (let w = 0; w < 4; w += 1) {
        const desde = ymdAdd(ayerS, -27 + w * 7);
        const v = [];
        let faltan = 0;
        for (let i = 0; i < 7; i += 1) { const d = mapa.get(ymdAdd(desde, i)); const pp = d ? nf(d.pp) : null; if (pp === null) faltan += 1; else v.push(pp); }
        sem.push({ desde, hasta: ymdAdd(desde, 6), val: v.length ? sumar(v) : null, faltan });
      }
      graf = this._graf('lluvia', {
        n: 4,
        titulo: 'Lluvia por semanas',
        izq: { u: 'mm/semana', min: 0, minMax: 5 },
        series: [{ tipo: 'barra', vals: sem.map((x) => x.val), c: C.lluvia }],
        huecos: sem.map((x, i) => (x.val === null ? i : null)).filter((x) => x !== null),
        labs: sem.map((x, i) => [i, `${ddmm(x.desde)}–${ddmm(x.hasta)}`]),
        txt: (i) => `<b>${ddmm(sem[i].desde)}–${ddmm(sem[i].hasta)}</b> ${sem[i].val === null ? 'sin datos' : `<span style="--c:${C.lluvia}">${fmt(sem[i].val, 1)} mm</span>`}${sem[i].faltan ? ` <small class="bad">incompleta: ${sem[i].faltan} día(s) sin dato</small>` : ''}`,
      });
    } else {
      const n = Number(per) || 30;
      const fechas = Array.from({ length: n }, (_, i) => ymdAdd(ayerS, i - n + 1));
      const vals = fechas.map((f) => (mapa.get(f) ? nf(mapa.get(f).pp) : null));
      const paso = n <= 7 ? 1 : 5;
      graf = this._graf('lluvia', {
        n,
        titulo: 'Lluvia diaria',
        izq: { u: 'mm/día', min: 0, minMax: 5 },
        series: [{ tipo: 'barra', vals, c: C.lluvia }],
        huecos: vals.map((v, i) => (v === null ? i : null)).filter((x) => x !== null),
        labs: fechas.map((f, i) => [i, n <= 7 ? `${diaSem(f)} ${f.slice(8)}` : ddmm(f)]).filter((x, i) => n <= 7 || (n - 1 - i) % paso === 0),
        txt: (i) => `<b>${diaSem(fechas[i])} ${ddmm(fechas[i])}</b> ${vals[i] === null ? '<span class="bad">sin dato (no significa sin lluvia)</span>' : `<span style="--c:${C.lluvia}">${fmt(vals[i], 1)} mm</span>`}`,
      });
    }
    const top = [...mapa.values()].filter((d) => d.f >= ymdAdd(ayerS, -29) && nf(d.pp) !== null && nf(d.pp) > 0)
      .sort((a, b) => nf(b.pp) - nf(a.pp)).slice(0, 3);
    const tops = top.length ? `<div class="tops"><span class="tl">Días más lluviosos (30 días):</span>${top.map((d) => `<span class="tp"><b>${fmt(nf(d.pp), 1)} mm</b> ${diaSem(d.f)} ${ddmm(d.f)}</span>`).join('')}</div>` : '';
    return `<section class="b h-lluvia">
      <div class="st"><ha-icon icon="mdi:weather-pouring" style="color:${C.lluvia}"></ha-icon>Lluvia<span>Estación · Estación</span></div>
      ${alerta}
      <div class="kps2">${kps}</div>
      ${cmp}
      <div class="st2 sub"><div class="stt2">${per === 'sem' ? 'Acumulado semanal · 4 semanas' : `Lluvia diaria · ${per} días`}</div>${this._chips('lluvia', [['7', '7 d'], ['30', '30 d'], ['sem', 'Semanas']])}</div>
      ${graf}
      ${tops}
      <details class="mas"><summary>Calidad de los datos</summary>
        <p>*«Hoy» suma las lecturas de 10 min desde las 00:00 y es un valor aproximado; «Este mes» y «Año hidrológico» lo incluyen.</p>
        <p>Último día cerrado: ${ultimo ? ddmm(ultimo) : '—'} ${frChip(fd.clase)}. HA calcula los datos diarios a las 00:05. «Ayer» es el día natural de ayer: si no hay dato se muestra «—», nunca otro día.</p>
        <p>Un día rayado es un día <b>sin dato</b>, no un día sin lluvia. La serie diaria solo cubre los últimos 31 días: no hay periodos diarios más largos.</p>
      </details>
    </section>`;
  }

  _hidroHTML() {
    const s = this._st('lluvia_hidro_ayer');
    const hoyS = ymd(Date.now());
    const H = hidroInicio(hoyS);
    const cab = (txt) => `<div class="st"><ha-icon icon="mdi:calendar-month-outline" style="color:${C.lluvia}"></ha-icon>Año hidrológico<span>${txt}</span></div>`;
    const inicio = s && s.attributes.inicio;
    if (inicio && inicio !== H) {
      return `<section class="b h-hidro">${cab(`desde ${ddmmaa(H)}`)}<div class="vacio">${frChip('sindatos')} Los datos guardados son del año hidrológico que empezó el ${ddmmaa(inicio)}. El actual empezó el ${ddmmaa(H)}: se recalcula a las 00:00:30 y en la próxima descarga.</div></section>`;
    }
    if (hoyS === H) {
      return `<section class="b h-hidro">${cab(`desde ${ddmmaa(H)}`)}<div class="kps2 k3">${this._kpi(this._mm('lluvia_hidro_ayer'), 'mm', 'Acumulado hasta ayer', 'el año hidrológico empieza hoy', 'lluvia_hidro_ayer', C.lluvia)}</div><div class="pie">El año hidrológico empieza el 1 de octubre: hoy solo cuenta la lluvia de hoy (aproximada, en «Lluvia»). Los meses aparecen cuando haya días registrados.</div></section>`;
    }
    const meses = (s && Array.isArray(s.attributes.meses) && s.attributes.meses) || [];
    if (!inicio && !meses.length) return `<section class="b h-hidro">${cab('por meses')}<div class="vacio">Sin datos mensuales.</div></section>`;
    const k0 = (inicio || meses[0].mes + '-01').slice(0, 7);
    const kFin = ymdAdd(hoyS, -1).slice(0, 7);
    const claves = [];
    let [y, m] = k0.split('-').map(Number);
    while (`${y}-${pad(m)}` <= kFin && claves.length < 12) { claves.push(`${y}-${pad(m)}`); m += 1; if (m > 12) { m = 1; y += 1; } }
    const mapa = new Map(meses.map((x) => [x.mes, nf(x.pp)]));
    const vals = claves.map((k) => (mapa.has(k) ? mapa.get(k) : null));
    const ayerM = ymdAdd(hoyS, -1);
    const diasMes = new Map(meses.map((x) => [x.mes, nf(x.dias)]));
    const faltanMes = claves.map((k) => {
      const n = diasMes.get(k);
      if (n === null || n === undefined) return 0;
      const [yy, mm] = k.split('-').map(Number);
      const total = k === ayerM.slice(0, 7) ? Number(ayerM.slice(8)) : new Date(Date.UTC(yy, mm, 0)).getUTCDate();
      return Math.max(0, total - n);
    });
    let acc = 0;
    const acum = vals.map((v) => { if (v === null) return null; acc += v; return acc; });
    const incompleto = vals.map((v, i) => vals.slice(0, i + 1).some((x, j) => x === null || faltanMes[j] > 0));
    const enCurso = kFin === hoyS.slice(0, 7);
    const maxI = vals.reduce((b, v, i) => (v !== null && (b < 0 || v > vals[b]) ? i : b), -1);
    const nom = (k) => MESES[Number(k.slice(5)) - 1];
    const graf = this._graf('hidro', {
      n: claves.length,
      titulo: 'Lluvia mensual del año hidrológico',
      izq: { u: 'mm/mes', min: 0, minMax: 10 },
      der: { u: 'mm acumulados', min: 0, c: '#1F4E8C' },
      series: [
        { tipo: 'barra', vals, c: C.lluvia, op: 0.85 },
        { tipo: 'linea', vals: acum, c: '#1F4E8C', eje: 'der', w: 2, dash: '5 3' },
      ],
      huecos: vals.map((v, i) => (v === null ? i : null)).filter((x) => x !== null),
      labs: claves.map((k, i) => [i, nom(k) + (enCurso && i === claves.length - 1 ? '*' : '')]),
      ley: [{ n: 'Lluvia del mes (eje izq.)', c: C.lluvia, t: 'barra' }, { n: 'Acumulado del año hidrológico (eje der.)', c: '#1F4E8C', t: 'dash' }],
      txt: (i) => `<b>${nom(claves[i])} ${claves[i].slice(0, 4)}</b>${enCurso && i === claves.length - 1 ? ' <small>(hasta ayer)</small>' : ''} ${vals[i] === null ? '<span class="bad">sin datos</span>' : `<span style="--c:${C.lluvia}">${fmt(vals[i], 1)} mm</span>${faltanMes[i] ? ` <small class="bad">${faltanMes[i]} día(s) sin dato</small>` : ''}`} ${acum[i] === null ? '' : `<span style="--c:#1F4E8C">acumulado ${fmt(acum[i], 1)} mm</span>${incompleto[i] ? ' <small class="bad">incompleto: faltan datos</small>' : ''}`}`,
    });
    return `<section class="b h-hidro">
      <div class="st"><ha-icon icon="mdi:calendar-month-outline" style="color:${C.lluvia}"></ha-icon>Año hidrológico<span>${inicio ? `desde ${ddmmaa(inicio)}` : ''} · hasta ayer</span></div>
      <div class="kps2 k3">
        ${this._kpi(this._mm('lluvia_hidro_ayer'), 'mm', 'Acumulado hasta ayer', (() => {
    const dc = nf(s.attributes.dias_con_dato);
    const dp = nf(s.attributes.dias_periodo);
    const vh = s.attributes.validado_hasta;
    return `datos${vh ? ` hasta ${ddmm(vh)}` : ''}${dc !== null && dp !== null && dc < dp ? ` · <span class="warn">faltan ${dp - dc} d</span>` : ''}`;
  })(), 'lluvia_hidro_ayer', C.lluvia)}
        ${maxI >= 0 ? this._kpi(fmt(vals[maxI], 1), 'mm', 'Mes más lluvioso', `${nom(claves[maxI])} ${claves[maxI].slice(0, 4)}${enCurso && maxI === claves.length - 1 ? ' (en curso)' : ''}`, null, C.lluvia) : ''}
        ${(() => {
    const m = this._st('lluvia_mes_ayer');
    const otro = m && m.attributes.desde && m.attributes.desde !== hoyS.slice(0, 8) + '01';
    return this._kpi(otro ? '—' : this._mm('lluvia_mes_ayer'), 'mm', 'Mes en curso', otro ? 'pendiente de recalcular' : 'hasta ayer', 'lluvia_mes_ayer', C.lluvia);
  })()}
      </div>
      ${graf}
      <div class="pie">${enCurso ? '*Mes en curso, hasta ayer. ' : ''}El año hidrológico empieza el 1 de octubre. Las barras rayadas son meses sin datos.</div>
    </section>`;
  }

  _tmaxminHTML() {
    const s30 = this._st('lluvia_30');
    const dias = (s30 && Array.isArray(s30.attributes.dias) && s30.attributes.dias) || [];
    const val = new Map(dias.filter((d) => d && d.f).map((d) => [d.f, { max: nf(d.tmax), min: nf(d.tmin) }]));
    const disp = this._diasDisponibles(['temperatura']);
    const ops = ['7', '30'].concat(this._periodos(disp, ['90', '365']));
    const per = this._periodoValido('temp', ops);
    const ayerS = ymdAdd(ymd(Date.now()), -1);
    const n = Number(per);
    const desdeLTS = per === '90' || per === '365';
    const fechas = Array.from({ length: n }, (_, i) => ymdAdd(ayerS, i - n + 1));
    const fuente = desdeLTS ? (this._E && !this._E.error ? this._E.dia.temperatura || new Map() : null) : val;
    let cuerpo;
    if (desdeLTS && !this._E) cuerpo = '<div class="vacio">Leyendo las estadísticas…</div>';
    else if (desdeLTS && this._E.error) cuerpo = '<div class="vacio">No se pudieron leer las estadísticas.</div>';
    else {
      const mx = fechas.map((f) => (fuente.get(f) ? fuente.get(f).max : null));
      const mn = fechas.map((f) => (fuente.get(f) ? fuente.get(f).min : null));
      let iMx = -1;
      let iMn = -1;
      mx.forEach((v, i) => { if (v !== null && (iMx < 0 || v > mx[iMx])) iMx = i; });
      mn.forEach((v, i) => { if (v !== null && (iMn < 0 || v < mn[iMn])) iMn = i; });
      const mxs = mx.filter((v) => v !== null);
      const mns = mn.filter((v) => v !== null);
      let cmp = '';
      if (!desdeLTS) {
        const ventana = (desde) => {
          const a = [];
          const b = [];
          for (let i = 0; i < 7; i += 1) { const d = val.get(ymdAdd(desde, i)); if (!d || d.max === null || d.min === null) return null; a.push(d.max); b.push(d.min); }
          return { max: media(a), min: media(b) };
        };
        const u = ventana(ymdAdd(ayerS, -6));
        const a = ventana(ymdAdd(ayerS, -13));
        if (u && a) {
          const dd = (x, y) => { const d = x - y; return `<b style="color:${d > 0.2 ? C.max : d < -0.2 ? C.lluvia : 'inherit'}">${d > 0 ? '+' : d < 0 ? '−' : '±'}${fmt(Math.abs(d), 1)}°</b>`; };
          cmp = `<div class="cmp">Últimos 7 días frente a los 7 anteriores: media de máximas ${fmt(u.max, 1)}° (${dd(u.max, a.max)}), media de mínimas ${fmt(u.min, 1)}° (${dd(u.min, a.min)})</div>`;
        }
      }
      const kps = `<div class="kps2">
        ${this._kpi(iMx >= 0 ? fmt(mx[iMx], 1) : '—', '°C', 'Máxima del periodo', iMx >= 0 ? `${diaSem(fechas[iMx])} ${ddmm(fechas[iMx])}` : '', null, C.max)}
        ${this._kpi(iMn >= 0 ? fmt(mn[iMn], 1) : '—', '°C', 'Mínima del periodo', iMn >= 0 ? `${diaSem(fechas[iMn])} ${ddmm(fechas[iMn])}` : '', null, C.min)}
        ${this._kpi(fmt(media(mxs), 1), '°C', 'Media de máximas', `${mxs.length} de ${n} días con dato`)}
        ${this._kpi(fmt(media(mns), 1), '°C', 'Media de mínimas', `${mns.length} de ${n} días con dato`)}
      </div>`;
      const paso = n <= 7 ? 1 : n <= 30 ? 5 : n <= 90 ? 15 : 30;
      const graf = this._graf('temp', {
        n,
        titulo: 'Temperaturas máximas y mínimas diarias',
        izq: { u: '°C', c: C.temp },
        series: [
          { tipo: 'banda', vals: mx, vals2: mn, c: C.temp, op: 0.14 },
          { tipo: 'linea', vals: mx, c: C.max, w: n > 90 ? 1.4 : 2 },
          { tipo: 'linea', vals: mn, c: C.min, w: n > 90 ? 1.4 : 2 },
        ],
        huecos: mx.map((v, i) => (v === null && mn[i] === null ? i : null)).filter((x) => x !== null),
        labs: fechas.map((f, i) => [i, n <= 7 ? `${diaSem(f)} ${f.slice(8)}` : ddmm(f)]).filter((x, i) => n <= 7 || (n - 1 - i) % paso === 0),
        ley: [{ n: 'Máxima', c: C.max }, { n: 'Mínima', c: C.min }, { n: 'Oscilación del día', c: C.temp, t: 'banda' }],
        txt: (i) => `<b>${diaSem(fechas[i])} ${ddmm(fechas[i])}</b> ${mx[i] === null && mn[i] === null ? '<span class="bad">sin dato</span>' : `<span style="--c:${C.max}">máx. ${fmt(mx[i], 1)} °C</span> <span style="--c:${C.min}">mín. ${fmt(mn[i], 1)} °C</span>${mx[i] !== null && mn[i] !== null ? ` <small>oscilación ${fmt(mx[i] - mn[i], 1)}°</small>` : ''}`}`,
      });
      const pie = desdeLTS
        ? `Estadísticas de HA: máximo y mínimo de las lecturas de 10 min (medias); pueden diferir algo del dato diario. Datos desde ${disp > 0 ? ddmmaa(ymdAdd(ymd(Date.now()), -disp)) : '—'}${disp < n ? ': el periodo está incompleto' : ''}.`
        : 'Máximas y mínimas diarias calculadas por HA, hasta el último día completo.';
      cuerpo = `${kps}${cmp}${graf}<div class="pie">${pie}</div>`;
    }
    const nombres = { 7: '7 d', 30: '30 d', 90: '90 d', 365: 'Año' };
    return `<section class="b h-temp">
      <div class="st"><ha-icon icon="mdi:thermometer" style="color:${C.temp}"></ha-icon>Temperatura<span>Estación · medido</span></div>
      <div class="st2 sub"><div class="stt2">Máximas y mínimas diarias</div>${this._chips('temp', ops.map((o) => [o, nombres[o]]))}</div>
      ${cuerpo}
    </section>`;
  }

  _t72HTML() {
    const h = this._h72;
    let cuerpo;
    if (!h) cuerpo = '<div class="vacio">Leyendo el historial…</div>';
    else if (h.error) cuerpo = '<div class="vacio">No se pudo leer el historial.</div>';
    else {
      const paso = 30;
      const ini = h.ini;
      const fin = ini + 72 * 3600000;
      const ahora = Date.now();
      const Tm = tramos(h.temperatura, ini, fin, paso, ahora);
      const Hm = tramos(h.humedad, ini, fin, paso, ahora);
      const Mp = h.metno ? tramos(h.metno, ini, fin, paso, ahora) : new Array(Tm.length).fill(null);
      const fc = ((this._prev && this._prev.hourly) || [])
        .map((x) => ({ t: fecha(x.datetime), v: nf(x.temperature) }))
        .filter((x) => x.t && x.v !== null)
        .map((x) => ({ t: x.t.getTime(), v: x.v }));
      const Mf = Tm.map((_, i) => {
        const t = ini + (i + 0.5) * paso * 60000;
        if (t < ahora - paso * 60000) return null;
        for (let j = 0; j < fc.length - 1; j += 1) {
          if (fc[j].t <= t && fc[j + 1].t >= t) return fc[j].v + ((fc[j + 1].v - fc[j].v) * (t - fc[j].t)) / (fc[j + 1].t - fc[j].t || 1);
        }
        return null;
      });
      const n = Tm.length;
      const iAhora = (ahora - ini) / (paso * 60000);
      const labs = [];
      for (let i = 0; i < n; i += 1) {
        const p = P(ini + i * paso * 60000);
        if (p.mi === 0 && p.h % 12 === 0) labs.push([i, p.h === 0 ? diaSem(ymd(ini + i * paso * 60000)) : '12h']);
      }
      const pares = Tm.map((v, i) => (v !== null && Mp[i] !== null ? v - Mp[i] : null)).filter((v) => v !== null);
      const dm = media(pares);
      const elev = this._hass && this._hass.config ? this._hass.config.elevation : null;
      const altTxt = elev === 0 ? ' con altitud 0 m (Ajustes → Sistema → General): así sus temperaturas salen unos 0,6 °C más altas por cada 100 m de altitud real'
        : typeof elev === 'number' ? ` a ${fmt(elev, 0)} m` : '';
      cuerpo = `${this._graf('t72', {
        n,
        H: 210,
        titulo: 'Temperatura medida en la estación frente a Met.no, con humedad',
        izq: { u: '°C', c: C.temp },
        der: { u: 'HR %', min: 0, max: 100, c: '#2F86C9' },
        series: [
          { tipo: 'linea', vals: Hm, c: C.hum, eje: 'der', w: 1.3 },
          { tipo: 'linea', vals: Mp, c: C.gris, w: 1.8, dash: '5 3' },
          { tipo: 'linea', vals: Mf, c: C.gris, w: 1.8, dash: '2 3' },
          { tipo: 'linea', vals: Tm, c: C.temp, w: 2.6 },
        ],
        ahora: iAhora,
        labs,
        ley: [
          { n: 'Estación · medida (°C)', c: C.temp },
          { n: 'Met.no · valor del modelo (°C)', c: C.gris, t: 'dash' },
          { n: 'Met.no · previsión (°C)', c: C.gris, t: 'dot' },
          { n: 'Humedad Estación · medida (%, eje der.)', c: C.hum },
        ],
        txt: (i) => {
          const t = ini + i * paso * 60000;
          const fut = t + paso * 60000 > ahora;
          return `<b>${diaSem(ymd(t))} ${hm(t)}</b>${fut ? ' <small>(previsión)</small>' : ''} <span style="--c:${C.temp}">Estación ${fmt(Tm[i], 1)} °C</span> <span style="--c:${C.gris}">Met.no ${fmt(Mp[i] !== null ? Mp[i] : Mf[i], 1)} °C${Mp[i] === null && Mf[i] !== null ? ' (previsto)' : ''}</span> <span style="--c:${C.hum}">HR ${fmt(Hm[i], 0)} %</span> <small>medias de ${paso} min</small>`;
        },
      })}
      ${dm !== null ? `<div class="cmp">En las últimas 48 h, Estación estuvo de media <b>${fmt(Math.abs(dm), 1)}°</b> ${dm >= 0 ? 'por encima' : 'por debajo'} de Met.no.</div>` : ''}
      <div class="pie">La medida es de la estación; Met.no calcula para la ubicación de HA${altTxt}, no para el punto exacto de la estación. Son normales diferencias de varios grados, sobre todo con inversión térmica por la noche. A la derecha de «ahora» todo es previsión.</div>`;
    }
    return `<section class="b h-t72">
      <div class="st"><ha-icon icon="mdi:compare-horizontal" style="color:${C.temp}"></ha-icon>Estación frente a Met.no<span>48 h medidas + 24 h de previsión</span></div>
      ${cuerpo}
    </section>`;
  }

  _sueloHTML() {
    const disp = this._diasDisponibles(['suelo_temperatura', 'suelo_humedad']);
    const E = this._E;
    const head = `<div class="st"><ha-icon icon="mdi:sprout-outline" style="color:${C.ok}"></ha-icon>Suelo<span>Estación · medido</span></div>`;
    if (!E) return `<section class="b h-suelo">${head}<div class="vacio">Leyendo las estadísticas…</div></section>`;
    if (E.error) return `<section class="b h-suelo">${head}<div class="vacio">No se pudieron leer las estadísticas.</div></section>`;
    const ops = this._periodos(Math.max(disp, (E.hora.suelo_temperatura || []).length ? 1 : 0));
    const per = this._periodoValido('suelo', ops);
    if (!per) return `<section class="b h-suelo">${head}<div class="vacio">Aún no hay estadísticas del suelo.</div></section>`;
    const n = Number(per);
    const horario = n === 7;
    let ejeX;
    let serie;
    let labs = [];
    let etiqueta;
    if (horario) {
      const fin = Math.floor(Date.now() / 3600000) * 3600000;
      const ini = fin - 7 * 24 * 3600000;
      const N = 7 * 24;
      ejeX = Array.from({ length: N }, (_, i) => ini + i * 3600000);
      const idx = (l) => { const m = new Map((l || []).map((x) => [x.t, x])); return ejeX.map((t) => m.get(t) || null); };
      serie = { t: idx(E.hora.suelo_temperatura), h: idx(E.hora.suelo_humedad) };
      const corto = this._ancho() < 520;
      ejeX.forEach((t, i) => { const p = P(t); if (p.h === 0) labs.push([i, corto ? String(p.d) : `${diaSem(ymd(t))} ${p.d}`]); });
      etiqueta = (i) => `${diaSem(ymd(ejeX[i]))} ${ddmm(ymd(ejeX[i]))} ${hm(ejeX[i])}`;
    } else {
      const ayerS = ymdAdd(ymd(Date.now()), -1);
      ejeX = Array.from({ length: n }, (_, i) => ymdAdd(ayerS, i - n + 1));
      const idx = (m) => ejeX.map((f) => (m && m.get(f)) || null);
      serie = { t: idx(E.dia.suelo_temperatura), h: idx(E.dia.suelo_humedad) };
      const paso = n <= 30 ? 5 : n <= 90 ? 15 : 30;
      labs = ejeX.map((f, i) => [i, ddmm(f)]).filter((x, i) => (n - 1 - i) % paso === 0);
      etiqueta = (i) => `${diaSem(ejeX[i])} ${ddmm(ejeX[i])}`;
    }
    const N = ejeX.length;
    const v = (l, k) => l.map((x) => (x ? x[k] : null));
    const ext = (l, k, f) => { let b = -1; l.forEach((x, i) => { if (x && x[k] !== null && (b < 0 || f(x[k], l[b][k]))) b = i; }); return b; };
    const tMx = ext(serie.t, 'max', (a, b) => a > b);
    const tMn = ext(serie.t, 'min', (a, b) => a < b);
    const hMx = ext(serie.h, 'max', (a, b) => a > b);
    const hMn = ext(serie.h, 'min', (a, b) => a < b);
    const cuando = (i) => (i < 0 ? '' : horario ? `${diaSem(ymd(ejeX[i]))} ${hm(ejeX[i])}` : `${diaSem(ejeX[i])} ${ddmm(ejeX[i])}`);
    const evo = (l) => { const m = v(l, 'mean'); const a = m.find((x) => x !== null); const b = [...m].reverse().find((x) => x !== null); return a !== undefined && b !== undefined && a !== null && b !== null ? b - a : null; };
    const eT = evo(serie.t);
    const eH = evo(serie.h);
    const signo = (d, dec, u) => (d === null ? '' : `${d > 0 ? '+' : d < 0 ? '−' : '±'}${fmt(Math.abs(d), dec)}${u} en el periodo`);
    const kps = `<div class="kps2">
      ${this._kpi(fmt(this._num('suelo_temperatura'), 1), '°C', 'Temperatura ahora', 'a −10 cm', 'suelo_temperatura', C.temp)}
      ${this._kpi(tMx >= 0 ? fmt(serie.t[tMx].max, 1) : '—', '°C', 'Máx. / mín.', tMx >= 0 ? `mín. ${fmt(serie.t[tMn].min, 1)} °C · ${signo(eT, 1, '°')}` : '', null, C.temp)}
      ${this._kpi(fmt(this._num('suelo_humedad'), 0), '%', 'Humedad ahora', 'a −20 cm', 'suelo_humedad', C.hum)}
      ${this._kpi(hMx >= 0 ? fmt(serie.h[hMx].max, 0) : '—', '%', 'Máx. / mín.', hMx >= 0 ? `mín. ${fmt(serie.h[hMn].min, 0)} % · ${signo(eH, 0, ' pt')}` : '', null, C.hum)}
    </div>`;
    const huecos = serie.t.map((x, i) => (!x && !serie.h[i] ? i : null)).filter((x) => x !== null);
    const g1 = this._graf('sueloT', {
      n: N,
      H: 150,
      titulo: 'Temperatura del suelo a −10 cm',
      izq: { u: '°C', c: C.temp },
      series: [
        { tipo: 'banda', vals: v(serie.t, 'max'), vals2: v(serie.t, 'min'), c: C.temp, op: 0.15 },
        { tipo: 'linea', vals: v(serie.t, 'mean'), c: C.temp, w: 2 },
      ],
      huecos,
      labs,
      ley: [{ n: `Media ${horario ? 'horaria' : 'diaria'} (°C)`, c: C.temp }, { n: 'Mín.–máx.', c: C.temp, t: 'banda' }],
      txt: (i) => `<b>${etiqueta(i)}</b> ${serie.t[i] ? `<span style="--c:${C.temp}">media ${fmt(serie.t[i].mean, 1)} °C</span> <small>mín. ${fmt(serie.t[i].min, 1)} · máx. ${fmt(serie.t[i].max, 1)}</small>` : '<span class="bad">sin datos</span>'}`,
    });
    const g2 = this._graf('sueloH', {
      n: N,
      H: 150,
      titulo: 'Humedad del suelo a −20 cm',
      izq: { u: '%', c: '#2F86C9' },
      series: [
        { tipo: 'banda', vals: v(serie.h, 'max'), vals2: v(serie.h, 'min'), c: C.hum, op: 0.18 },
        { tipo: 'linea', vals: v(serie.h, 'mean'), c: C.hum, w: 2 },
      ],
      huecos,
      labs,
      ley: [{ n: `Media ${horario ? 'horaria' : 'diaria'} (%)`, c: C.hum }, { n: 'Mín.–máx.', c: C.hum, t: 'banda' }],
      txt: (i) => `<b>${etiqueta(i)}</b> ${serie.h[i] ? `<span style="--c:${C.hum}">media ${fmt(serie.h[i].mean, 1)} %</span> <small>mín. ${fmt(serie.h[i].min, 1)} · máx. ${fmt(serie.h[i].max, 1)}</small>` : '<span class="bad">sin datos</span>'}`,
    });
    const nombres = { 7: '7 d', 30: '30 d', 90: '90 d', 365: 'Año' };
    return `<section class="b h-suelo">${head}
      <div class="st2 sub"><div class="stt2">${horario ? 'Medias horarias' : 'Medias diarias'} · ${per === '365' ? 'último año' : per + ' días'}</div>${this._chips('suelo', ops.map((o) => [o, nombres[o]]))}</div>
      ${kps}
      <div class="sub2">Temperatura a −10 cm</div>${g1}
      <div class="sub2">Humedad a −20 cm</div>${g2}
      <div class="pie">Estadísticas de HA de las lecturas de 10 min${disp > 0 ? `, disponibles desde el ${ddmmaa(ymdAdd(ymd(Date.now()), -disp))}` : ''}. Los huecos rayados son periodos sin datos; no se rellenan.</div>
    </section>`;
  }

  _radHTML() {
    const E = this._E;
    const head = `<div class="st"><ha-icon icon="mdi:solar-power-variant" style="color:${C.fv}"></ha-icon>Radiación y producción FV<span>días completos, hasta ayer</span></div>`;
    if (!E) return `<section class="b h-rad">${head}<div class="vacio">Leyendo las estadísticas…</div></section>`;
    if (E.error) return `<section class="b h-rad">${head}<div class="vacio">No se pudieron leer las estadísticas.</div></section>`;
    const disp = this._diasDisponibles(['radiacion', 'fv']);
    const ops = this._periodos(disp);
    const per = this._periodoValido('rad', ops);
    if (!per) return `<section class="b h-rad">${head}<div class="vacio">Aún no hay estadísticas.</div></section>`;
    const n = Number(per);
    const ayerS = ymdAdd(ymd(Date.now()), -1);
    const fechas = Array.from({ length: n }, (_, i) => ymdAdd(ayerS, i - n + 1));
    const horario = n <= 90;
    const horasDia = (f) => Math.round((ymdT(ymdAdd(f, 1)) - ymdT(f)) / 3600000);
    const irr = fechas.map((f) => {
      if (horario) { const x = E.irr.get(f); return x ? { v: x.kwh, n: x.n, esp: horasDia(f) } : null; }
      const d = E.dia.radiacion && E.dia.radiacion.get(f);
      return d && d.mean !== null ? { v: (Math.max(0, d.mean) * horasDia(f)) / 1000, n: null, esp: horasDia(f), est: true } : null;
    });
    const fv = fechas.map((f) => (E.dia.fv && E.dia.fv.has(f) ? Math.max(0, E.dia.fv.get(f)) : null));
    const vi = irr.map((x) => (x ? x.v : null));
    const sumI = vi.filter((x) => x !== null);
    const sumF = fv.filter((x) => x !== null);
    const iMaxI = vi.reduce((b, v, i) => (v !== null && (b < 0 || v > vi[b]) ? i : b), -1);
    const iMaxF = fv.reduce((b, v, i) => (v !== null && (b < 0 || v > fv[b]) ? i : b), -1);
    const incompletos = irr.filter((x) => x && x.n !== null && x.n < x.esp).length;
    let cmp = '';
    if (n <= 30) {
      const tot = (desde) => {
        let a = 0;
        let b = 0;
        for (let i = 0; i < n; i += 1) {
          const f = ymdAdd(desde, i);
          const x = E.irr.get(f);
          const y = E.dia.fv && E.dia.fv.get(f);
          if (!x || x.n < horasDia(f) || y === undefined || y === null) return null;
          a += x.kwh;
          b += Math.max(0, y);
        }
        return { i: a, f: b };
      };
      const ya = tot(fechas[0]);
      const an = tot(ymdAdd(fechas[0], -n));
      if (ya && an && an.i > 0 && an.f > 0) {
        const pc = (x, y) => { const d = ((x - y) / y) * 100; return `<b>${d > 0 ? '+' : d < 0 ? '−' : '±'}${fmt(Math.abs(d), 0)} %</b>`; };
        cmp = `<div class="cmp">Frente a los ${n} días anteriores (${ddmm(ymdAdd(fechas[0], -n))}–${ddmm(ymdAdd(fechas[0], -1))}): irradiación ${pc(ya.i, an.i)}, producción FV ${pc(ya.f, an.f)}</div>`;
      }
    }
    const kps = `<div class="kps2">
      ${this._kpi(sumI.length ? fmt(sumar(sumI), 1) : '—', 'kWh/m²', 'Irradiación del periodo', `${sumI.length} de ${n} días con dato`, 'radiacion', '#B08C00')}
      ${this._kpi(sumF.length ? fmt(sumar(sumF), sumar(sumF) >= 100 ? 0 : 1) : '—', 'kWh', 'Producción FV del periodo', `${sumF.length} de ${n} días con dato`, 'fv_total', '#B7791F')}
      ${this._kpi(iMaxI >= 0 ? fmt(vi[iMaxI], 2) : '—', 'kWh/m²', 'Día más soleado', iMaxI >= 0 ? `${diaSem(fechas[iMaxI])} ${ddmm(fechas[iMaxI])}` : '')}
      ${this._kpi(iMaxF >= 0 ? fmt(fv[iMaxF], 1) : '—', 'kWh', 'Día de más producción', iMaxF >= 0 ? `${diaSem(fechas[iMaxF])} ${ddmm(fechas[iMaxF])}` : '')}
    </div>`;
    const paso = n <= 7 ? 1 : n <= 30 ? 5 : n <= 90 ? 15 : 30;
    const labs = fechas.map((f, i) => [i, n <= 7 ? `${diaSem(f)} ${f.slice(8)}` : ddmm(f)]).filter((x, i) => n <= 7 || (n - 1 - i) % paso === 0);
    const txtDia = (i) => {
      const x = irr[i];
      return `<b>${diaSem(fechas[i])} ${ddmm(fechas[i])}</b> <span style="--c:${C.sol}">Irradiación ${x ? fmt(x.v, 2) + ' kWh/m²' : 'sin dato'}${x && x.n !== null && x.n < x.esp ? ` (${x.n} de ${x.esp} h)` : ''}${x && x.est ? ' (est.)' : ''}</span> <span style="--c:${C.fv}">FV ${fv[i] === null ? 'sin dato' : fmt(fv[i], 1) + ' kWh'}</span>`;
    };
    const g1 = this._graf('irr', {
      n,
      H: 140,
      titulo: 'Irradiación horizontal diaria',
      izq: { u: 'kWh/m²', min: 0, minMax: 1, dec: 1, c: '#B08C00' },
      series: [{ tipo: 'barra', vals: vi, c: C.sol }],
      huecos: vi.map((v, i) => (v === null ? i : null)).filter((x) => x !== null),
      labs,
      txt: txtDia,
    });
    const g2 = this._graf('fvd', {
      n,
      H: 140,
      titulo: 'Producción FV diaria',
      izq: { u: 'kWh', min: 0, minMax: 2, c: '#B7791F' },
      series: [{ tipo: 'barra', vals: fv, c: C.fv }],
      huecos: fv.map((v, i) => (v === null ? i : null)).filter((x) => x !== null),
      labs,
      txt: txtDia,
    });
    const nombres = { 7: '7 d', 30: '30 d', 90: '90 d', 365: 'Año' };
    return `<section class="b h-rad">${head}
      <div class="st2 sub"><div class="stt2">${per === '365' ? 'Último año' : `Últimos ${per} días`}</div>${this._chips('rad', ops.map((o) => [o, nombres[o]]))}</div>
      ${kps}${cmp}
      <div class="dos2">
        <div><div class="sub2"><span class="sw" style="--c:${C.sol}"></span>Irradiación global horizontal · Estación (kWh/m² por día)</div>${g1}</div>
        <div><div class="sub2"><span class="sw" style="--c:${C.fv}"></span>Producción FV real · inversor (kWh por día)</div>${g2}</div>
      </div>
      <div class="nota"><ha-icon icon="mdi:information-outline"></ha-icon><span>Radiación horizontal medida en la estación frente a la producción real del inversor. No se miden en el mismo plano ni en el mismo punto: la comparación muestra la tendencia, no el rendimiento de los paneles.
        ${horario ? 'Irradiación = suma de las medias horarias de radiación' : 'Irradiación estimada = media diaria × horas del día'} (estadísticas de HA)${incompletos ? `; ${incompletos} día(s) con horas sin datos, marcados en la lectura` : ''}. Producción = variación diaria del contador acumulado del inversor. Datos desde el ${disp > 0 ? ddmmaa(ymdAdd(ymd(Date.now()), -disp)) : '—'}.</span></div>
    </section>`;
  }

  _bloques() {
    if (this._vista === 'ahora') return ['hero', 'horas', 'med', 'dias', 'sol'];
    if (this._vista === 'solar') return ['solar'];
    return ['lluvia', 'hidro', 'temp', 't72', 'suelo', 'rad'];
  }

  _render() {
    this._debe = false;
    if (!this._raiz || !this._config) return;
    if (this._vista === 'webcam') {
      if (!this._wc || !this._raiz.contains(this._wc.img)) this._wcInit();
      else this._wcPintar();
      return;
    }
    if (!this._hass) {
      this._slots = null;
      this._raiz.innerHTML = '<div class="vacio">Cargando…</div>';
      return;
    }
    const ks = this._bloques();
    if (!this._slots || this._slotsVista !== this._vista) {
      this._raiz.innerHTML = `<div class="rejilla r-${this._vista}">${ks.map((k) => `<div class="slot" data-k="${k}"></div>`).join('')}</div>`;
      this._slots = {};
      this._html = {};
      this._slotsVista = this._vista;
      this._raiz.querySelectorAll('.slot').forEach((nodo) => { this._slots[nodo.dataset.k] = nodo; });
    }
    this._html = this._html || {};
    const put = (k, h) => {
      if (this._html[k] === h || !this._slots[k]) return;
      const sc = this._slots[k].querySelector('[data-scroll]');
      const x = sc ? sc.scrollLeft : 0;
      this._slots[k].innerHTML = h;
      this._html[k] = h;
      const sc2 = this._slots[k].querySelector('[data-scroll]');
      if (sc2 && x) sc2.scrollLeft = x;
    };
    try {
      if (this._vista === 'ahora') {
        const sol = this._sol();
        put('hero', this._hero(sol));
        put('horas', this._horasHTML(sol));
        put('med', this._medidas());
        put('dias', this._diasHTML());
        put('sol', this._solBar(sol));
      } else if (this._vista === 'solar') {
        put('solar', this._solarHTML());
      } else {
        put('lluvia', this._lluviaHTML());
        put('hidro', this._hidroHTML());
        put('temp', this._tmaxminHTML());
        put('t72', this._t72HTML());
        put('suelo', this._sueloHTML());
        put('rad', this._radHTML());
      }
    } catch (e) {
      this._raiz.innerHTML = `<div class="vacio">HA Energy Meteo: error al pintar (${esc(e.message)}).</div>`;
      this._slots = null;
    }
    if (this._tipK) this._pintarTip();
  }
}

const CSS = `
:host { display: block; }
ha-card { overflow: hidden; container-type: inline-size; position: relative; }
.vacio { padding: 14px 0; color: var(--secondary-text-color); font-size: 13px; }
[role="button"] { cursor: pointer; }
[role="button"]:focus-visible, button:focus-visible, a:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; border-radius: 10px; }
button { font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.bad { color: ${C.mal}; font-weight: 600; }
.warn { color: #B7791F; font-weight: 600; }
.bad ha-icon, .warn ha-icon { --mdc-icon-size: 16px; vertical-align: -3px; margin-right: 4px; }

.rejilla { display: grid; grid-template-columns: minmax(0, 1fr); }
.slot { display: contents; }
.b { padding: 14px 16px 16px; border-bottom: 1px solid var(--divider-color); min-width: 0; }
.st { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 12px; font-weight: 600; letter-spacing: .05em; text-transform: uppercase; color: var(--secondary-text-color); margin-bottom: 10px; }
.st ha-icon { --mdc-icon-size: 18px; }
.st span { font-weight: 400; text-transform: none; letter-spacing: 0; opacity: .85; }
.st span::before { content: '· '; }
.st2 { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }
.st2.sub { margin: 14px 0 8px; }
.stt { font-size: 15px; font-weight: 600; color: var(--primary-text-color); }
.stt span { font-size: 12px; font-weight: 400; color: var(--secondary-text-color); margin-left: 8px; }
.stt2 { font-size: 13.5px; font-weight: 600; color: var(--primary-text-color); }
.sub2 { display: flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 600; color: var(--primary-text-color); margin: 14px 0 4px; }
.sw { width: 12px; height: 12px; border-radius: 3px; background: var(--c); flex: none; }
.chips { display: inline-flex; gap: 4px; flex-wrap: wrap; }
.chip { padding: 5px 12px; min-height: 34px; min-width: 44px; border-radius: 999px; border: 1px solid var(--divider-color); background: transparent;
  font-size: 12.5px; font-weight: 500; color: var(--primary-text-color); }
.chip.on { background: var(--primary-text-color); color: var(--card-background-color, #fff); border-color: var(--primary-text-color); }
.lk { border: none; background: none; padding: 4px 2px; font-size: 13px; font-weight: 600; color: var(--primary-color); text-decoration: none; min-height: 32px; display: inline-flex; align-items: center; }
.pie { font-size: 12px; color: var(--secondary-text-color); margin-top: 8px; line-height: 1.45; }
.cmp { font-size: 12.5px; color: var(--secondary-text-color); margin: 8px 0 2px; line-height: 1.5; }
.cmp b { color: var(--primary-text-color); }
.nota { display: flex; gap: 8px; align-items: flex-start; margin-top: 12px; padding: 9px 11px; border-radius: 10px; font-size: 12px; line-height: 1.45;
  color: var(--secondary-text-color); background: color-mix(in srgb, var(--primary-text-color) 4%, transparent); }
.nota ha-icon { --mdc-icon-size: 18px; flex: none; color: ${C.gris}; }
.aviso { display: flex; gap: 10px; align-items: flex-start; margin: 0 0 10px; padding: 10px 12px; border-radius: 12px; font-size: 12.5px;
  color: var(--secondary-text-color); background: color-mix(in srgb, var(--c) 13%, transparent); border-left: 4px solid var(--c); }
.aviso ha-icon { --mdc-icon-size: 22px; color: var(--c); flex: none; }
.aviso b { display: block; font-size: 14px; color: var(--primary-text-color); }
details.mas { margin-top: 10px; font-size: 12px; color: var(--secondary-text-color); }
details.mas summary { cursor: pointer; font-weight: 600; color: var(--primary-text-color); min-height: 28px; display: flex; align-items: center; }
details.mas p { margin: 4px 0; line-height: 1.45; }

.tip { position: absolute; z-index: 5; padding: 10px 12px 8px; border-radius: 12px; font-size: 12.5px; line-height: 1.45;
  background: var(--card-background-color, #fff); color: var(--primary-text-color); box-shadow: 0 6px 24px rgba(0,0,0,.18); border: 1px solid var(--divider-color); }
.tip[hidden] { display: none; }
.tt { display: flex; justify-content: space-between; gap: 8px; align-items: center; }
.tt .x { border: none; background: none; font-size: 14px; color: var(--secondary-text-color); min-width: 32px; min-height: 32px; }
.td { color: var(--secondary-text-color); margin-top: 2px; }
.tp { margin-top: 6px; font-size: 12px; color: var(--secondary-text-color); }

.hero { padding: 16px 16px 14px;
  background: linear-gradient(160deg, color-mix(in srgb, var(--tono) 20%, transparent) 0%, color-mix(in srgb, var(--tono) 4%, transparent) 75%); }
.top { display: flex; flex-direction: column; gap: 2px; }
.loc { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 13px; color: var(--primary-text-color); }
.loc ha-icon { --mdc-icon-size: 18px; color: var(--secondary-text-color); }
.fuente { font-size: 12px; color: var(--secondary-text-color); padding: 1px 7px; border-radius: 999px; background: color-mix(in srgb, var(--primary-text-color) 6%, transparent); }
.fresco { font-size: 12.5px; color: var(--secondary-text-color); }
.fresco b { color: var(--primary-text-color); }
button.chip, summary { min-height: 44px; min-width: 44px; box-sizing: border-box; }
.main { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin: 6px 0 4px; }
.temp { font-size: 76px; line-height: 1; font-weight: 300; letter-spacing: -3px; color: var(--primary-text-color); white-space: nowrap; }
.temp .u { font-size: 26px; font-weight: 400; letter-spacing: 0; margin-left: 2px; vertical-align: top; color: var(--secondary-text-color); }
.cielo { display: flex; flex-direction: column; align-items: center; text-align: center; font-size: 13px; color: var(--primary-text-color); max-width: 130px; min-width: 0; overflow-wrap: anywhere; }
.cielo ha-icon { --mdc-icon-size: 60px; }
.cielo small { font-size: 12px; color: var(--secondary-text-color); }
.linea { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 13.5px; color: var(--secondary-text-color); margin-top: 4px; }
.dato b { font-weight: 600; color: var(--primary-text-color); }
.dato small { font-size: 12px; }
.pills { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
.pill { display: flex; align-items: center; gap: 6px; padding: 6px 11px 6px 9px; min-height: 22px; border-radius: 999px; font-size: 12.5px; line-height: 1.3;
  color: var(--primary-text-color); background: color-mix(in srgb, var(--c) 13%, var(--card-background-color, transparent));
  border: 1px solid color-mix(in srgb, var(--c) 35%, transparent); }
.pill ha-icon { --mdc-icon-size: 17px; color: var(--c); flex: none; }
.pill b { font-weight: 600; }
.pill small { font-size: 12px; color: var(--secondary-text-color); margin-left: 2px; }
.pill.fuerte { background: var(--c); color: #fff; border-color: var(--c); }
.pill.fuerte ha-icon, .pill.fuerte small { color: #fff; }
.pill.consejo { background: transparent; border-style: dashed; }

.a-med { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
.grupo .st { margin-bottom: 4px; }
.lista { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 14px; }
.it { display: flex; gap: 10px; align-items: flex-start; padding: 9px 2px; border-bottom: 1px dashed var(--divider-color); min-width: 0; }
.it > ha-icon { --mdc-icon-size: 22px; flex: none; margin-top: 2px; }
.ix { min-width: 0; }
.il { font-size: 12px; color: var(--secondary-text-color); }
.iv { font-size: 19px; font-weight: 600; color: var(--primary-text-color); white-space: nowrap; line-height: 1.25; }
.iv small { font-size: 12px; font-weight: 400; color: var(--secondary-text-color); margin-left: 3px; }
.is { font-size: 12px; color: var(--secondary-text-color); display: flex; align-items: center; gap: 3px; }
.it.off .iv { color: var(--secondary-text-color); }
.flecha { --mdc-icon-size: 14px; color: ${C.gris}; }
.suelo .lista { grid-template-columns: repeat(2, minmax(0, 1fr)); }

.hz { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: start; }
.hzl { display: flex; flex-direction: column; padding-right: 6px; border-right: 1px solid var(--divider-color); }
.lb { font-size: 12px; color: var(--secondary-text-color); display: flex; align-items: center; justify-content: flex-end; white-space: nowrap; }
.hzs { overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: thin; -webkit-overflow-scrolling: touch; scroll-snap-type: x proximity; }
.hzi { display: flex; flex-direction: column; width: max(100%, calc(var(--n) * 50px)); }
.hr { display: flex; }
.hr > .c { flex: 1 1 0; min-width: 0; display: flex; align-items: center; justify-content: center; gap: 1px; scroll-snap-align: start; cursor: pointer; }
.hr > .c.n { background: color-mix(in srgb, ${C.noche} 6%, transparent); }
.hr > .c.d0 { box-shadow: inset 1px 0 0 var(--divider-color); }
.hr > .c.sel { background: color-mix(in srgb, var(--primary-color) 12%, transparent); }
.hr-h, .lb-h { height: 1.85em; font-size: 12px; color: var(--secondary-text-color); }
.hr-h b { color: var(--primary-text-color); text-transform: capitalize; }
.hr-i, .lb-i { height: 32px; }
.hr-i ha-icon { --mdc-icon-size: 24px; color: var(--secondary-text-color); }
.hr-t, .lb-t { height: 1.6em; font-size: 14px; font-weight: 600; color: var(--primary-text-color); }
.tx { font-weight: 700; }
.hr-curva, .lb-curva { height: 34px; }
.hr-curva svg { width: 100%; height: 34px; display: block; }
.hr-p, .lb-p { height: 40px; }
.hr-p .c { flex-direction: column; justify-content: flex-end; }
.pb { width: 12px; height: 24px; display: flex; align-items: flex-end; background: color-mix(in srgb, ${C.lluvia} 9%, transparent); border-radius: 3px; overflow: hidden; }
.pb i { display: block; width: 100%; background: ${C.lluvia}; border-radius: 3px 3px 0 0; }
.pv { font-size: 12px; color: ${C.lluvia}; font-weight: 600; min-height: 14px; }
.hr-pr, .lb-pr { height: 1.7em; font-size: 12px; color: ${C.lluvia}; }
.hr-pr .alto { font-weight: 700; }
.hr-n, .lb-n { height: 24px; }
.nb { font-size: 12px; color: var(--primary-text-color); padding: 1px 4px; border-radius: 4px; background: color-mix(in srgb, ${C.gris} calc(var(--a) * 55%), transparent); }
.hr-v, .lb-v { height: 1.85em; font-size: 12px; color: var(--secondary-text-color); }
.fl { --mdc-icon-size: 11px; color: ${C.gris}; }
.nd { color: var(--secondary-text-color); font-size: 12px; }
.hzro { min-height: 20px; margin-top: 8px; font-size: 12.5px; color: var(--primary-text-color); line-height: 1.45; }
.hint { color: var(--secondary-text-color); }

.dias { display: flex; flex-direction: column; }
.dia { display: grid; grid-template-columns: 62px 30px minmax(0, 1fr) 34px minmax(70px, 1.1fr) 34px; align-items: center; gap: 8px; padding: 7px 4px;
  border-bottom: 1px dashed var(--divider-color); }
.dia:last-child { border-bottom: none; }
.dn { display: flex; flex-direction: column; line-height: 1.2; }
.dn b { font-size: 14px; color: var(--primary-text-color); text-transform: capitalize; }
.dn small { font-size: 12px; color: var(--secondary-text-color); }
.dic { --mdc-icon-size: 26px; color: var(--secondary-text-color); }
.dsum { display: flex; flex-wrap: wrap; gap: 2px 8px; align-items: center; font-size: 12.5px; color: var(--primary-text-color); min-width: 0; }
.dp, .dv { display: inline-flex; align-items: center; gap: 2px; font-size: 12px; }
.dp { color: ${C.lluvia}; font-weight: 600; }
.dv { color: ${C.gris}; }
.dp ha-icon, .dv ha-icon { --mdc-icon-size: 13px; }
.dsec { font-size: 12px; color: var(--secondary-text-color); }
.dmin, .dmax { font-size: 14px; text-align: right; color: var(--secondary-text-color); }
.dmax { text-align: left; color: var(--primary-text-color); font-weight: 600; }
.bar { position: relative; height: 7px; border-radius: 4px; background: color-mix(in srgb, var(--primary-text-color) 8%, transparent); }
.bar i { position: absolute; top: 0; bottom: 0; border-radius: 4px; background: linear-gradient(90deg, ${C.min}, ${C.max}); }

.solbar { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 12px; font-size: 13px; color: var(--primary-text-color); }
.solbar > span { display: flex; align-items: center; gap: 6px; }
.solbar span span { display: flex; flex-direction: column; line-height: 1.2; }
.solbar small { font-size: 12px; color: var(--secondary-text-color); }
.solbar .der { text-align: right; align-items: flex-end; }
.solbar ha-icon { --mdc-icon-size: 24px; }
.luz { flex-direction: column; align-items: stretch !important; text-align: center; }
.lb2 { font-size: 12px; color: var(--secondary-text-color); }
.prog { display: block !important; height: 5px; border-radius: 3px; margin-top: 4px; background: color-mix(in srgb, ${C.sol} 18%, transparent); overflow: hidden; }
.prog i { display: block; height: 100%; background: ${C.sol}; border-radius: 3px; }

.kpis { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-bottom: 12px; }
.kp { display: flex; gap: 10px; align-items: flex-start; padding: 10px; border-radius: 12px; background: color-mix(in srgb, var(--primary-text-color) 4%, transparent); min-width: 0; }
.kp > ha-icon { --mdc-icon-size: 24px; flex: none; margin-top: 2px; }
.kpv { font-size: 21px; font-weight: 500; color: var(--primary-text-color); white-space: nowrap; line-height: 1.2; }
.kpv small { font-size: 12px; font-weight: 400; color: var(--secondary-text-color); }
.kpl { font-size: 12px; color: var(--primary-text-color); }
.kps { font-size: 12px; color: var(--secondary-text-color); line-height: 1.35; }
.kps2 { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 8px; }
.kp2 { padding: 9px 10px; border-radius: 12px; background: color-mix(in srgb, var(--primary-text-color) 4%, transparent); min-width: 0; }
.tops { display: flex; flex-wrap: wrap; gap: 4px 12px; align-items: baseline; font-size: 12.5px; color: var(--secondary-text-color); margin-top: 8px; }
.tops .tl { font-weight: 600; }
.tops b { color: ${C.lluvia}; }

.ch { position: relative; }
.graf { width: 100%; height: auto; display: block; overflow: visible; touch-action: pan-y; }
.graf text { font-size: 12px; fill: var(--secondary-text-color); }
.graf .eu { font-size: 12px; font-weight: 600; }
.graf .gl { stroke: var(--divider-color); stroke-width: 1; stroke-dasharray: 3 3; }
.graf .cur { fill: var(--primary-text-color); opacity: .08; }
.graf .hueco { fill: color-mix(in srgb, var(--secondary-text-color) 9%, transparent); stroke: none; }
.graf .fut { fill: color-mix(in srgb, var(--primary-text-color) 4%, transparent); }
.graf .ahora { stroke: var(--secondary-text-color); stroke-width: 1; stroke-dasharray: 2 3; }
.graf .ta { font-size: 12px; }
.ley { display: flex; flex-wrap: wrap; gap: 4px 14px; margin-top: 6px; font-size: 12px; color: var(--secondary-text-color); }
.ley span::before { content: ''; display: inline-block; width: 14px; height: 3px; margin-right: 5px; vertical-align: middle; background: var(--c); border-radius: 2px; }
.ley .l-dash::before { background: repeating-linear-gradient(90deg, var(--c) 0 5px, transparent 5px 8px); }
.ley .l-dot::before { background: repeating-linear-gradient(90deg, var(--c) 0 2px, transparent 2px 5px); }
.ley .l-area::before, .ley .l-barra::before { height: 10px; width: 12px; opacity: .7; }
.ley .l-banda::before { height: 10px; width: 12px; opacity: .25; }
.ro { min-height: 20px; margin-top: 6px; font-size: 12.5px; color: var(--primary-text-color); display: flex; flex-wrap: wrap; gap: 2px 10px; align-items: baseline; }
.ro span[style]::before { content: ''; display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 4px; background: var(--c); }
.ro small { color: var(--secondary-text-color); }
.dos2 { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px 20px; }

.wc .st2 { margin-bottom: 8px; }
.wimg { position: relative; width: 100%; aspect-ratio: 16 / 9; max-height: 62vh; border-radius: 12px; overflow: hidden; background: color-mix(in srgb, var(--primary-text-color) 6%, transparent); }
.wimg img { width: 100%; height: 100%; object-fit: cover; display: block; }
.wimg img:not([src]) { visibility: hidden; }
.wfallo { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; text-align: center; padding: 12px;
  font-size: 12.5px; color: var(--secondary-text-color); background: color-mix(in srgb, var(--card-background-color, #fff) 85%, transparent); }
.wfallo[hidden] { display: none; }
.wfallo ha-icon { --mdc-icon-size: 34px; }
.wfallo b { color: var(--primary-text-color); font-size: 14px; }
.wpie { font-size: 12px; color: var(--secondary-text-color); margin-top: 8px; line-height: 1.45; }
.wlinks { display: flex; flex-wrap: wrap; gap: 4px 16px; margin-top: 2px; }
.wbadge { font-size: 12px; padding: 2px 8px; border-radius: 999px; color: var(--secondary-text-color); background: color-mix(in srgb, var(--primary-text-color) 6%, transparent); }
.wbadge:empty { display: none; }
.wbadge.ok { color: ${C.ok}; background: color-mix(in srgb, ${C.ok} 12%, transparent); }
.wbadge.vieja { color: #B7791F; background: color-mix(in srgb, ${C.sol} 18%, transparent); }
.wbadge.mal { color: ${C.mal}; background: color-mix(in srgb, ${C.mal} 12%, transparent); }
.wat { font-size: 12px; color: var(--secondary-text-color); margin-top: 4px; }
.wrei[hidden] { display: none; }
.fr { display: inline-block; font-size: 12px; font-weight: 700; letter-spacing: .02em; padding: 1px 7px; border-radius: 999px; vertical-align: 1px; text-transform: none; }
.fr.actual { color: ${C.ok}; background: color-mix(in srgb, ${C.ok} 13%, transparent); }
.fr.retrasada { color: #B7791F; background: color-mix(in srgb, ${C.sol} 20%, transparent); }
.fr.obsoleta, .fr.sindatos { color: ${C.mal}; background: color-mix(in srgb, ${C.mal} 12%, transparent); }
.frf { white-space: nowrap; }
.viejo { opacity: .55; }
.it.viejo .iv { opacity: .55; }
.temp.viejo { opacity: .55; }

.r-ahora .a-hero { order: 1; } .r-ahora .a-horas { order: 2; } .r-ahora .a-med { order: 3; } .r-ahora .a-dias { order: 4; } .r-ahora .a-sol { order: 5; }
@container (min-width: 640px) {
  .kpis { grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); }
  .a-med { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 20px; }
  .lista { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .suelo .lista { grid-template-columns: minmax(0, 1fr); }
  .temp { font-size: 88px; }
}
@container (min-width: 860px) {
  .r-ahora { grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); }
  .r-ahora .a-hero { grid-column: 1; grid-row: 1; border-right: 1px solid var(--divider-color); }
  .r-ahora .a-med { grid-column: 2; grid-row: 1; grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .r-ahora .a-med .lista { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .r-ahora .a-med .suelo .lista { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .r-ahora .a-horas, .r-ahora .a-dias, .r-ahora .a-sol { grid-column: 1 / -1; }
  .r-historico { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .r-historico .h-lluvia, .r-historico .h-temp, .r-historico .h-suelo { border-right: 1px solid var(--divider-color); }
  .r-historico .h-rad { grid-column: 1 / -1; }
  .dos2 { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
}
@container (min-width: 1200px) {
  .lista { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@container (max-width: 420px) {
  .b { padding: 12px 12px 14px; }
  .temp { font-size: 66px; }
  .cielo ha-icon { --mdc-icon-size: 48px; }
  .dia { grid-template-columns: 54px 26px 28px minmax(0, 1fr) 30px; grid-template-areas: "dn ic mn bar mx" "dn ic sm sm sm"; row-gap: 2px; gap: 6px; }
  .dn { grid-area: dn; } .dic { grid-area: ic; } .dsum { grid-area: sm; font-size: 12px; } .dmin { grid-area: mn; } .bar { grid-area: bar; } .dmax { grid-area: mx; }
  .kpv { font-size: 19px; }
  .kps2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .iv { font-size: 17px; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition: none !important; animation: none !important; scroll-behavior: auto !important; }
}
`;

if (!customElements.get('ha-energy-weather-card')) {
  customElements.define('ha-energy-weather-card', HaEnergyWeatherCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: 'ha-energy-weather-card',
    name: 'HA Energy Meteo',
    description: 'Meteorología de la estación y Met.no (vista ahora, solar, webcam o historico).',
  });
  console.info(`%c HA-ENERGY-WEATHER-CARD %c v${VERSION} `, 'background:#3478D4;color:#fff', 'background:#333;color:#fff');
}
