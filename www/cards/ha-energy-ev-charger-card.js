const VERSION = '2.2.3';

const C = {
  sol: '#E9A936',
  red: '#3478D4',
  casa: '#269B6B',
  coche: '#8E6CC8',
  venta: '#2A9D8F',
  aviso: '#E8890C',
  mal: '#D95757',
  neutro: '#718092',
};

const MODOS = [
  { k: 'Excedente solar', icon: 'mdi:solar-power-variant', c: C.sol, c2: C.sol, corto: 'Solo con sol sobrante' },
  { k: 'Solar + red', icon: 'mdi:solar-power', c: C.sol, c2: C.red, corto: 'Sol, y red hasta 6 A' },
  { k: 'Carga rápida', icon: 'mdi:lightning-bolt', c: C.red, c2: C.red, corto: 'Al máximo, sol y red' },
  { k: 'Manual', icon: 'mdi:hand-back-right', c: C.neutro, c2: C.neutro, corto: 'Tú arrancas y paras' },
];

const FASE = {
  arrancando: ['mdi:timer-play-outline', C.casa],
  parando: ['mdi:timer-pause-outline', C.aviso],
  subiendo: ['mdi:arrow-up-bold-circle-outline', C.casa],
  bajando: ['mdi:arrow-down-bold-circle-outline', C.aviso],
  cargando: ['mdi:ev-station', C.casa],
  esperando_sol: ['mdi:weather-sunset', C.neutro],
  esperando_red: ['mdi:transmission-tower', C.aviso],
  coche_lleno: ['mdi:battery-check', C.casa],
  sin_coche: ['mdi:power-plug-off-outline', C.neutro],
  bloqueando: ['mdi:lock-clock', C.neutro],
  manual: ['mdi:hand-back-right', C.neutro],
  observacion: ['mdi:eye-outline', C.aviso],
  detenido: ['mdi:alert-octagon-outline', C.mal],
};

const ORDEN = {
  cargar: ['mdi:play', C.casa, 'Cargar'],
  parar: ['mdi:pause', C.mal, 'Parar'],
  consigna: ['mdi:tune-vertical', C.red, 'Consigna'],
  bloquear: ['mdi:lock-outline', C.neutro, 'Bloquear'],
  desbloquear: ['mdi:lock-open-variant-outline', C.casa, 'Desbloquear'],
};

const DECISION = {
  cargar: ['Cargar', C.casa],
  parar: ['Parar', C.aviso],
  esperando: ['Esperar', C.neutro],
  manual: ['Sin regulación automática', C.neutro],
  sin_datos: ['Sin datos: no actúa', C.mal],
};

const PF = {
  W: 360,
  H: 250,
  nodos: [
    { k: 'solar', x: 0, y: 14, icon: 'mdi:white-balance-sunny', c: C.sol, lab: 'Solar', more: 'fv' },
    { k: 'red', x: 0, y: 160, icon: 'mdi:transmission-tower', c: C.red, lab: 'Red', more: 'red_compra' },
    { k: 'casa', x: 248, y: 14, icon: 'mdi:home-lightning-bolt', c: C.casa, lab: 'Casa', more: null },
    { k: 'coche', x: 248, y: 160, icon: 'mdi:car-electric', c: C.coche, lab: 'Coche', more: 'potencia' },
  ],
  nw: 112,
  nh: 76,
  flujos: [
    { k: 'sh', d: 'M 112 42 C 170 28, 190 28, 248 42', c: C.sol, m: 'sol', lx: 180, ly: 24, tit: 'Solar → Casa' },
    { k: 'sc', d: 'M 112 64 C 180 64, 180 188, 248 188', c: C.sol, m: 'sol', lx: 158, ly: 88, tit: 'Solar → Coche' },
    { k: 'sr', d: 'M 56 90 C 56 112, 56 138, 56 160', c: C.venta, m: 'venta', lx: 56, ly: 125, tit: 'Solar → Red (venta)' },
    { k: 'rh', d: 'M 112 186 C 180 186, 180 62, 248 62', c: C.red, m: 'red', lx: 158, ly: 162, tit: 'Red → Casa' },
    { k: 'rc', d: 'M 112 208 C 170 222, 190 222, 248 208', c: C.red, m: 'red', lx: 180, ly: 226, tit: 'Red → Coche' },
  ],
};
const PF_MIN = 0.03;
const pfDur = (kw) => (kw >= 3 ? '1.2s' : kw >= 1.5 ? '1.9s' : kw >= 0.5 ? '2.8s' : '4.2s');
const pfAncho = (kw) => (kw >= 3 ? 6 : kw >= 1.5 ? 4.5 : kw >= 0.5 ? 3.5 : 2.5);

const CARGA_EV = {
  0: 'Cargando', 1: 'Carga finalizada', 2: 'Carga en pausa', 3: 'Desenchufado', 4: 'Fallo de carga',
  5: 'Carga lenta', 6: 'Carga rápida', 7: 'Descargando', 8: 'Enchufado sin cargar',
  9: 'Carga lenta (objetivo alcanzado)', 10: 'Cargando (objetivo alcanzado)', 11: 'Carga rápida (objetivo alcanzado)',
  12: 'Enchufado', 13: 'Carga AC', 14: 'Carga DC', 15: 'Calibrando batería', 16: 'Desconocido',
};
const SIN_DATO = ['unknown', 'unavailable', 'none', ''];
const PEND_MAX = 360;
const SIN_CONF_MAX = 600;

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const fmt = (v, dec = 1) =>
  v === null || v === undefined || !Number.isFinite(v)
    ? '—'
    : new Intl.NumberFormat('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(v);

const nf = (v) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const x = parseFloat(v);
  return Number.isFinite(x) ? x : null;
};

const fecha = (v) => {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};

const hace = (d) => {
  if (!d) return '—';
  const s = Math.max(0, Math.round((Date.now() - d.getTime()) / 1000));
  if (s < 90) return `${s} s`;
  if (s < 7200) return `${Math.round(s / 60)} min`;
  return `${Math.round(s / 3600)} h`;
};

const dur = (min) => (min === null ? '—' : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}`);
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

const cuenta = (d) => {
  if (!d) return null;
  const s = Math.round((d.getTime() - Date.now()) / 1000);
  return s <= 0 ? 'ya' : mmss(s);
};

const ym = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

class HaEnergyEvChargerCard extends HTMLElement {
  static getStubConfig() {
    return { entities: {}, scripts: {} };
  }

  setConfig(config) {
    if (!config || typeof config !== 'object') throw new Error('HA Energy Cargador: configuración no válida');
    if (!config.entities || typeof config.entities !== 'object') throw new Error('HA Energy Cargador: falta «entities»');
    if (!config.entities.modo) throw new Error('HA Energy Cargador: falta «entities.modo»');
    this._config = config;
    this._e = { ...config.entities };
    this._s = { ...(config.scripts || {}) };
    this._refs = null;
    this._verTodo = false;
    this._slots = null;
    if (!this.shadowRoot) {
      this.attachShadow({ mode: 'open' });
      const r = this.shadowRoot;
      r.innerHTML = `<style>${CSS}</style><ha-card><div class="raiz"></div></ha-card><dialog class="dlg"></dialog>`;
      this._raiz = r.querySelector('.raiz');
      this._dlg = r.querySelector('dialog');
      this._dlg.addEventListener('cancel', (ev) => { ev.preventDefault(); this._cerrar(); });
      r.addEventListener('click', (ev) => this._onTap(ev));
      r.addEventListener('keydown', (ev) => {
        const t = ev.composedPath()[0];
        if ((ev.key === 'Enter' || ev.key === ' ') && !(t && t.tagName === 'BUTTON')) this._onTap(ev);
      });
      r.addEventListener('pointerdown', () => { this._dedo = true; });
      const suelta = () => {
        this._dedo = false;
        if (this._debe) setTimeout(() => this._render(), 60);
      };
      r.addEventListener('pointerup', suelta);
      r.addEventListener('pointercancel', suelta);
    }
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    const refs = Object.values(this._e).map((id) => hass.states[id]);
    if (this._refs && refs.length === this._refs.length && refs.every((r, i) => r === this._refs[i])) return;
    this._refs = refs;
    this._pedir();
  }

  connectedCallback() {
    clearInterval(this._timer);
    this._timer = setInterval(() => this._pedir(), 15000);
  }

  disconnectedCallback() {
    clearInterval(this._timer);
  }

  getCardSize() {
    return 16;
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

  _a(k, attr) {
    const s = this._st(k);
    return s ? s.attributes[attr] : undefined;
  }

  _tap(key) {
    return key && this._e[key] ? ` data-more="${esc(key)}" role="button" tabindex="0"` : '';
  }

  _onTap(ev) {
    const el = ev.composedPath().find((n) => n.dataset && (n.dataset.more || n.dataset.act));
    if (!el || el.dataset.act === 'caja') return;
    ev.preventDefault();
    if (el.dataset.more) {
      const entityId = this._e[el.dataset.more];
      if (entityId) this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId }, bubbles: true, composed: true }));
      return;
    }
    const act = el.dataset.act;
    if (act === 'modo') this._pedirModo(el.dataset.arg);
    else if (act === 'pausar') {
      this._abrir({
        titulo: '¿Parar la carga?',
        texto: 'El cargador pasa a modo Manual y no vuelve a cargar hasta «Cargar ahora» o hasta elegir otro modo.',
        boton: 'Parar', color: C.mal, icon: 'mdi:pause', ejecutar: () => this._script('pausar', 'pausar'),
      });
    } else if (act === 'reanudar') {
      const a = this._n('corriente_manual');
      this._abrir({
        titulo: '¿Cargar ahora?',
        texto: `El cargador pasa a modo Manual y carga ya, con sol o con red${a !== null ? `, a ${Math.round(a)} A` : ''}. `
          + 'Si se compra a la red más de lo permitido en Ajustes, el gestor baja la corriente o pausa.',
        boton: 'Cargar ahora', color: C.casa, icon: 'mdi:play', ejecutar: () => this._script('reanudar', 'reanudar'),
      });
    } else if (act === 'menos' || act === 'mas') this._corriente(act === 'mas' ? 1 : -1);
    else if (act === 'si') this._aceptar();
    else if (act === 'no') this._cerrar();
    else if (act === 'todo') { this._verTodo = !this._verTodo; this._render(); }
    else if (act === 'ajustes') this._navegar('ajustes');
  }

  _pedirModo(modo) {
    const m = MODOS.find((x) => x.k === modo);
    if (!m || this._v('modo') === modo) return;
    const textos = {
      'Carga rápida': 'Carga al máximo permitido, con sol y con red, en cuanto el coche esté enchufado. El gestor respeta la compra máxima de red.',
      'Excedente solar': 'Solo con sol: arranca cuando sobra energía para 6 A, ajusta la corriente al excedente y pausa si deja de sobrar.',
      'Solar + red': 'Nada a la red: arranca cuando sobra sol, completa los 6 A con red y para cuando el excedente baja del mínimo.',
      Manual: 'El gestor deja de regular con el sol: tú arrancas y paras con «Cargar ahora» y «Parar». Solo protege la compra máxima de red.',
    };
    const obs = this._v('ordenes') === 'off'
      ? '<br><br><b>Observación:</b> «Permitir órdenes» está desactivado; el modo cambia pero no se envía ninguna orden al Wallbox.'
      : '';
    this._abrir({
      titulo: `¿Activar ${modo}?`,
      texto: esc(textos[modo]) + obs,
      html: true,
      boton: 'Activar', color: m.c2 === m.c ? m.c : C.red, icon: m.icon,
      ejecutar: () => this._llamar('input_select', 'select_option', { entity_id: this._e.modo, option: modo },
        { tipo: 'modo', modo, texto: `Activando ${modo}…` }),
    });
  }

  _script(clave, tipo) {
    const id = this._s[clave];
    if (!id || !id.startsWith('script.')) return this._error(`Falta «scripts.${clave}» en la configuración`);
    return this._llamar('script', id.slice(7), {}, {
      tipo, texto: tipo === 'pausar' ? 'Orden de parar enviada · el Wallbox tarda hasta 90 s' : 'Orden de cargar enviada · el Wallbox tarda 1–3 min',
    });
  }

  _corriente(paso) {
    const id = this._e.corriente_manual;
    const s = this._st('corriente_manual');
    if (!id || !s) return;
    const min = nf(s.attributes.min) ?? 6;
    const max = nf(s.attributes.max) ?? 32;
    const step = nf(s.attributes.step) ?? 1;
    const base = this._localA ?? nf(s.state) ?? min;
    const v = Math.min(max, Math.max(min, base + paso * step));
    if (v === base) return;
    this._localA = v;
    clearTimeout(this._localT);
    this._localT = setTimeout(() => { this._localA = null; this._render(); }, 8000);
    this._render();
    this._hass.callService('input_number', 'set_value', { entity_id: id, value: v })
      .catch((e) => this._error(e && e.message ? e.message : 'no se pudo cambiar la corriente'));
  }

  _llamar(dominio, servicio, datos, pend) {
    this._pend = { ...pend, desde: Date.now() };
    this._err = null;
    this._render();
    return this._hass.callService(dominio, servicio, datos).catch((e) => {
      this._pend = null;
      this._error(e && e.message ? e.message : 'la orden no se pudo enviar');
    });
  }

  _error(txt) {
    this._err = txt;
    clearTimeout(this._errT);
    this._errT = setTimeout(() => { this._err = null; this._render(); }, 12000);
    this._render();
  }

  _abrir(c) {
    this._confirm = c;
    this._dlg.innerHTML = this._dialogo();
    if (!this._dlg.open) this._dlg.showModal();
    const b = this._dlg.querySelector('[data-act="si"]');
    if (b) b.focus();
  }

  _cerrar() {
    this._confirm = null;
    if (this._dlg.open) this._dlg.close();
    this._dlg.innerHTML = '';
  }

  _aceptar() {
    const c = this._confirm;
    this._cerrar();
    if (c && c.ejecutar) c.ejecutar();
  }

  _navegar(sub) {
    const base = window.location.pathname.split('/').filter(Boolean)[0];
    if (!base) return;
    window.history.pushState(null, '', `/${base}/${sub}`);
    window.dispatchEvent(new CustomEvent('location-changed', { bubbles: true, composed: true }));
  }

  _revisarPend() {
    const p = this._pend;
    if (!p) return null;
    const wb = this._v('estado_wallbox');
    const hecho = (p.tipo === 'modo' && this._v('modo') === p.modo)
      || (p.tipo === 'pausar' && wb !== null && wb !== 'Charging')
      || (p.tipo === 'reanudar' && wb === 'Charging');
    if (hecho || Date.now() - p.desde > PEND_MAX * 1000) {
      this._pend = null;
      return null;
    }
    return p;
  }

  _ordenEnCurso() {
    const wb = this._v('estado_wallbox');
    if (wb === null) return null;
    const hecho = (tipo) => (tipo === 'pausar' ? wb !== 'Charging' : ['Charging', 'Waiting for car demand', 'Scheduled'].includes(wb));
    const p = this._revisarPend();
    if (p && (p.tipo === 'pausar' || p.tipo === 'reanudar')) return { tipo: p.tipo, desde: p.desde, estado: 'curso' };
    const uo = this._st('ultima_orden');
    const t = fecha(this._v('ultima_orden'));
    if (!uo || !t) return null;
    const acc = String(uo.attributes.accion || '');
    const tipo = acc === 'parar' ? 'pausar' : acc === 'cargar' ? 'reanudar' : null;
    const s = (Date.now() - t.getTime()) / 1000;
    if (!tipo || s < 0 || s > SIN_CONF_MAX || hecho(tipo)) return null;
    return { tipo, desde: t.getTime(), estado: s <= PEND_MAX ? 'curso' : 'sin' };
  }

  _online() {
    const p = this._st('potencia');
    if (!p || this._v('potencia') === null) return { ok: false, txt: 'sin datos', d: p ? fecha(p.last_changed) : null };
    const dg = this._v('diagnostico');
    if (dg && (dg.includes('Wallbox: potencia') || dg.includes('Wallbox sin configurar'))) {
      const sd = this._st('diagnostico');
      return { ok: false, txt: 'sin actualizar', d: sd ? fecha(sd.last_changed) : null };
    }
    return { ok: true };
  }

  _balance() {
    const fv = this._n('fv');
    const imp = this._n('red_compra');
    const exp = this._n('red_venta');
    const w = this._n('potencia');
    const cs = this._n('coche_solar');
    const cr = this._n('coche_red');
    const f = {
      sr: exp,
      sc: cs,
      rc: cr,
      sh: fv !== null && exp !== null && cs !== null ? Math.max(0, fv - exp - cs) : null,
      rh: imp !== null && cr !== null ? Math.max(0, imp - cr) : null,
    };
    const we = this._n('coche_efectiva') ?? w;
    const casa = f.sh !== null && f.rh !== null ? f.sh + f.rh
      : fv !== null && imp !== null && exp !== null && we !== null ? Math.max(0, fv + imp - exp - we) : null;
    const reparto = cs !== null && cr !== null ? cs + cr : null;
    const dif = reparto !== null && w !== null ? reparto - w : null;
    const desfase = dif !== null && Math.abs(dif) > Math.max(0.15, 0.1 * w);
    return { fv, imp, exp, w, cs, cr, f, casa, reparto, dif, desfase };
  }

  _aviso() {
    const st = this._v('estado');
    const modo = this._v('modo');
    const wbs = this._v('estado_wallbox');
    const e = this._n('excedente_medio');
    const m = nf(this._a('objetivo', 'potencia_minima_kw'));
    const haySol = e !== null && m !== null && e >= m;
    const con = this._v('conectado') === 'on';
    const dec = this._v('decision');
    if (st === 'Detenido') return { c: C.mal, i: 'mdi:alert-octagon-outline', t: 'Gestor detenido: revisa el sistema', x: `${this._a('estado', 'motivo') || ''}. No se envía ninguna orden al Wallbox y la consigna se queda donde estaba.` };
    if (!con) return haySol ? { c: C.casa, i: 'mdi:white-balance-sunny', t: 'Hay sol: enchufa el coche', x: `Sobran ${fmt(e, 2)} kW (media de 2 min), suficiente para cargar.` } : null;
    if (modo === 'Manual' && haySol && wbs !== 'Charging' && dec !== 'parar' && dec !== 'cargar') {
      return { c: C.casa, i: 'mdi:solar-power-variant', t: 'Hay sol: puedes elegir un modo solar', x: `Sobran ${fmt(e, 2)} kW (media de 2 min), suficiente para cargar a 6 A.` };
    }
    return null;
  }

  _cabecera() {
    const on = this._online();
    const wb = this._v('estado_wallbox');
    const con = this._v('conectado') === 'on';
    const cocheV = this._v('coche');
    const coche = ['vehículo', 'Otro coche', 'Identificando'].includes(cocheV) ? cocheV : null;
    const kw = this._n('potencia');

    let titulo; let icon; let color;
    if (!on.ok) { titulo = 'Wallbox sin comunicación'; icon = 'mdi:cloud-off-outline'; color = C.mal; }
    else if (wb === 'Charging') { titulo = 'Cargando'; icon = 'mdi:ev-station'; color = C.coche; }
    else if (wb === 'Paused') { titulo = 'En pausa'; icon = 'mdi:pause-circle-outline'; color = C.aviso; }
    else if (wb === 'Error') { titulo = 'Error del Wallbox'; icon = 'mdi:alert-octagon-outline'; color = C.mal; }
    else if (con) { titulo = 'Enchufado, sin cargar'; icon = 'mdi:ev-plug-type2'; color = C.neutro; }
    else if (wb === 'Locked') { titulo = 'Bloqueado · sin coche'; icon = 'mdi:lock-outline'; color = C.neutro; }
    else { titulo = 'Sin coche'; icon = 'mdi:power-plug-off-outline'; color = C.neutro; }

    const wbTxt = this._a('estado', 'wallbox');
    const veh = con ? `${coche === 'Identificando' ? 'Identificando el coche' : coche ? `${coche} conectado` : 'Coche conectado'}` : 'Ningún coche conectado';
    const sub = esc(veh) + (wb === 'Charging' || wb === 'Paused' || !on.ok ? '' : ` · Wallbox: ${esc(wbTxt || wb || 'sin datos')}`);

    const chips = [];
    chips.push(on.ok
      ? `<span class="chip"${this._tap('diagnostico') || this._tap('potencia')} style="--c:${C.casa}"><i class="punto"></i>Wallbox en línea</span>`
      : `<span class="chip fuerte"${this._tap('diagnostico') || this._tap('potencia')} style="--c:${C.mal}"><i class="punto"></i>Wallbox ${on.txt}${on.d ? ` · desde hace ${hace(on.d)}` : ''}</span>`);

    let ev = '';
    if (this._e.ev_bateria) {
      const soc = this._n('ev_bateria');
      const km = this._n('ev_autonomia');
      const gs = this._st('ev_estado_carga');
      const evV = this._v('ev_estado_carga');
      const evTxt = evV !== null && CARGA_EV[evV] !== undefined ? CARGA_EV[evV]
        : gs && evV !== null && this._hass.formatEntityState ? this._hass.formatEntityState(gs) : (evV || 'estado sin datos');
      const sb = this._st('ev_bateria');
      const socD = sb ? fecha(sb.last_reported || sb.last_updated) : null;
      const batC = soc === null ? C.neutro : soc < 20 ? C.mal : soc < 40 ? C.aviso : C.casa;
      ev = `<div class="ev"${this._tap('ev_bateria')}>
        <div class="evt"><ha-icon icon="mdi:car-electric-outline"></ha-icon><span>Vehículo eléctrico</span><small>hace ${hace(socD)}</small></div>
        <div class="evv"><b>${soc !== null ? Math.round(soc) : '—'}<small> %</small></b><span>${km !== null ? `${Math.round(km)} km` : '— km'}</span></div>
        <div class="bat"><i style="width:${soc !== null ? Math.min(100, Math.max(0, soc)) : 0}%;background:${batC}"></i></div>
        <div class="evs">${esc(evTxt)}</div>
      </div>`;
    }

    const av = this._aviso();
    const aviso = av ? `<div class="aviso" style="--c:${av.c}"><ha-icon icon="${av.i}"></ha-icon>
        <div><b>${esc(av.t)}</b><span>${esc(av.x)}</span></div></div>` : '';

    return `<section class="p hero">
      <div class="h-st">
        <div class="sico" style="--c:${color}"${this._tap('estado_wallbox')}><ha-icon icon="${icon}"></ha-icon></div>
        <div class="h-tx"><div class="t1">${esc(titulo)}</div><div class="t2">${sub}</div></div>
      </div>
      <div class="h-chips">${chips.join('')}</div>
      <div class="h-kw"${this._tap('potencia')}>
        <div class="kwv">${kw !== null ? fmt(kw, 2) : '—'}<span>kW</span></div>
        <div class="kwl">Potencia de carga · medida</div>
      </div>
      ${ev ? `<div class="h-ev">${ev}</div>` : ''}
      ${aviso ? `<div class="h-av">${aviso}</div>` : ''}
    </section>`;
  }

  _control() {
    const modo = this._v('modo');
    const pend = this._revisarPend();
    const wb = this._v('estado_wallbox');
    const con = this._v('conectado') === 'on';
    const modos = MODOS.map((m) => {
      const act = modo === m.k;
      const yendo = pend && pend.tipo === 'modo' && pend.modo === m.k;
      return `<button class="modo${act ? ' on' : ''}${yendo ? ' yendo' : ''}" style="--c:${m.c};--c2:${m.c2}" ${act ? 'aria-pressed="true" disabled' : `data-act="modo" data-arg="${esc(m.k)}"`}>
        <span class="mi"><ha-icon icon="${yendo ? 'mdi:timer-sand' : m.icon}"></ha-icon></span>
        <span class="mt"><b>${esc(m.k)}</b><small>${esc(m.corto)}</small></span>
        ${act ? '<span class="mok"><ha-icon icon="mdi:check"></ha-icon>Activo</span>' : ''}</button>`;
    }).join('');

    let accion = '';
    const oc = this._ordenEnCurso();
    if (oc && oc.estado === 'curso') {
      const parar = oc.tipo === 'pausar';
      accion = `<button class="accion curso" style="--c:${parar ? C.mal : C.casa}" disabled aria-busy="true"><ha-icon icon="mdi:timer-sand"></ha-icon><span><b>${parar ? 'Parando…' : 'Arrancando…'}</b><small>Orden enviada hace ${hace(new Date(oc.desde))} · el Wallbox tarda ${parar ? 'hasta 90 s' : '1–3 min'} en reflejarlo</small></span></button>`;
    } else if (wb === 'Charging') {
      accion = `<button class="accion" style="--c:${C.mal}" data-act="pausar"><ha-icon icon="mdi:stop-circle-outline"></ha-icon><span><b>Detener la carga</b><small>Pasa a Manual</small></span></button>`;
    } else if (con && wb !== null) {
      accion = `<button class="accion" style="--c:${C.casa}" data-act="reanudar"><ha-icon icon="mdi:play-circle-outline"></ha-icon><span><b>Cargar ahora</b><small>Pasa a Manual · con sol o con red</small></span></button>`;
    }

    let manual = '';
    if (modo === 'Manual' && this._e.corriente_manual) {
      const s = this._st('corriente_manual');
      const a = this._localA ?? (s ? nf(s.state) : null);
      const min = s ? nf(s.attributes.min) : null;
      const max = s ? nf(s.attributes.max) : null;
      manual = `<div class="amp">
        <div class="amp-t"><b>Corriente en Manual</b><small>Se aplica 5 s después del último toque; el gestor la recorta si se compra de más a la red</small></div>
        <div class="ctl">
          <button class="pm" data-act="menos" aria-label="Bajar 1 A" ${a !== null && min !== null && a <= min ? 'disabled' : ''}><ha-icon icon="mdi:minus"></ha-icon></button>
          <span class="av"${this._tap('corriente_manual')}>${a !== null ? Math.round(a) : '—'}<small> A</small></span>
          <button class="pm" data-act="mas" aria-label="Subir 1 A" ${a !== null && max !== null && a >= max ? 'disabled' : ''}><ha-icon icon="mdi:plus"></ha-icon></button>
        </div></div>`;
    }

    const notas = [];
    if (oc && oc.estado === 'sin') {
      notas.push(`<div class="nota" style="--c:${C.aviso}"><ha-icon icon="mdi:alert-outline"></ha-icon>El Wallbox no ha confirmado ${oc.tipo === 'pausar' ? 'la parada' : 'el arranque'} (orden de hace ${hace(new Date(oc.desde))}) · puedes reintentarlo</div>`);
    }
    if (pend && pend.tipo !== 'pausar' && pend.tipo !== 'reanudar') notas.push(`<div class="nota" style="--c:${C.red}"><ha-icon icon="mdi:timer-sand"></ha-icon>${esc(pend.texto)}</div>`);
    if (this._err) notas.push(`<div class="nota" style="--c:${C.mal}"><ha-icon icon="mdi:alert-circle-outline"></ha-icon>No se pudo: ${esc(this._err)}</div>`);

    return `<section class="p a-control">
      <div class="ph"><span class="phi" style="--c:${C.coche}"><ha-icon icon="mdi:ev-station"></ha-icon></span><h2>Control de carga</h2></div>
      <div class="modos">${modos}</div>
      ${accion}${manual}${notas.join('')}
      <button class="enl" data-act="ajustes"><ha-icon icon="mdi:cog-outline"></ha-icon>Límites, permisos y regulación en Ajustes<ha-icon icon="mdi:chevron-right"></ha-icon></button>
    </section>`;
  }

  _flujo() {
    const slot = this._slots.flujo;
    if (!this._pf || !slot.contains(this._pf.raiz)) {
      const uid = Math.random().toString(36).slice(2, 8);
      const marcas = [['sol', C.sol], ['red', C.red], ['venta', C.venta]].map(([k, c]) =>
        `<marker id="m-${k}-${uid}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto">
          <path d="M 1 1 L 9 5 L 1 9" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></marker>`).join('');
      const svg = PF.flujos.map((f) => (f.k === 'rh' ? `<path class="halo" d="${f.d}"></path>` : '')
        + `<path class="ln" data-f="${f.k}" d="${f.d}" stroke="${f.c}" marker-end="url(#m-${f.m}-${uid})"><title>${f.tit}</title></path>`
        + `<circle class="dot" data-f="${f.k}" r="4" fill="${f.c}"><animateMotion dur="2.8s" repeatCount="indefinite" path="${f.d}"></animateMotion></circle>`).join('');
      const pct = (v, t) => `${(v / t) * 100}%`;
      const nodos = PF.nodos.map((n) => `<div class="nd" data-n="${n.k}"${this._tap(n.more)}
          style="left:${pct(n.x, PF.W)};top:${pct(n.y, PF.H)};width:${pct(PF.nw, PF.W)};height:${pct(PF.nh, PF.H)};--c:${n.c}">
          <div class="ndh"><span class="ndi"><ha-icon icon="${n.icon}"></ha-icon></span><span class="ndn">${esc(n.lab)}</span></div>
          <div class="ndv">—</div><div class="nds"></div></div>`).join('');
      const etiquetas = PF.flujos.map((f) => `<span class="fx" data-f="${f.k}" data-t="${esc(f.tit)}" style="left:${pct(f.lx, PF.W)};top:${pct(f.ly, PF.H)};--c:${f.c}"></span>`).join('');
      slot.innerHTML = `<section class="p a-flujo">
        <div class="ph"><span class="phi" style="--c:${C.sol}"><ha-icon icon="mdi:transit-connection-variant"></ha-icon></span><h2>Flujo de energía</h2>
          <span class="tag">Solar, red y coche medidos · casa calculada</span></div>
        <div class="fl"><svg viewBox="0 0 ${PF.W} ${PF.H}" aria-hidden="true"><defs>${marcas}</defs>${svg}</svg>${nodos}${etiquetas}</div>
        <div class="flpie"></div></section>`;
      const q = (sel) => slot.querySelector(sel);
      this._pf = { raiz: q('section'), pie: q('.flpie'), pieHtml: null, n: {}, ln: {}, dot: {}, anim: {}, fx: {} };
      PF.nodos.forEach((n) => { this._pf.n[n.k] = q(`.nd[data-n="${n.k}"]`); });
      PF.flujos.forEach((f) => {
        this._pf.ln[f.k] = q(`.ln[data-f="${f.k}"]`);
        this._pf.dot[f.k] = q(`.dot[data-f="${f.k}"]`);
        this._pf.anim[f.k] = this._pf.dot[f.k].querySelector('animateMotion');
        this._pf.fx[f.k] = q(`.fx[data-f="${f.k}"]`);
      });
    }
    const pf = this._pf;
    const b = this._balance();

    PF.flujos.forEach((f) => {
      const kw = b.f[f.k];
      const on = kw !== null && kw >= PF_MIN;
      const ln = pf.ln[f.k];
      ln.classList.toggle('on', on);
      const ancho = String(on ? pfAncho(kw) : 1.5);
      if (ln.getAttribute('stroke-width') !== ancho) ln.setAttribute('stroke-width', ancho);
      pf.dot[f.k].style.display = on ? '' : 'none';
      if (on) {
        const d = pfDur(kw);
        if (pf.anim[f.k].getAttribute('dur') !== d) pf.anim[f.k].setAttribute('dur', d);
      }
      const txt = on ? fmt(kw, 2) : '';
      if (pf.fx[f.k].textContent !== txt) pf.fx[f.k].textContent = txt;
      pf.fx[f.k].classList.toggle('on', on);
    });

    const nodo = (k, val, sub, activo) => {
      const el = pf.n[k];
      const v = val === null ? '—' : `${fmt(val, 2)}<small> kW</small>`;
      const vEl = el.querySelector('.ndv');
      if (vEl.innerHTML !== v) vEl.innerHTML = v;
      const sEl = el.querySelector('.nds');
      if (sEl.innerHTML !== sub) sEl.innerHTML = sub;
      el.classList.toggle('off', !activo);
    };
    nodo('solar', b.fv, b.fv === null ? 'sin datos' : b.fv >= PF_MIN ? 'produciendo · medido' : 'sin producción', b.fv !== null && b.fv >= PF_MIN);
    let rc = C.neutro; let ri = 'mdi:transmission-tower'; let rs = 'sin datos'; let rv = null; let rm = 'red_compra';
    if (b.imp !== null && b.exp !== null) {
      if (b.imp >= PF_MIN) { rc = C.red; ri = 'mdi:transmission-tower-import'; rs = 'compra · medido'; rv = b.imp; }
      else if (b.exp >= PF_MIN) { rc = C.venta; ri = 'mdi:transmission-tower-export'; rs = 'venta · medido'; rv = b.exp; rm = 'red_venta'; }
      else { rs = 'sin intercambio'; rv = 0; }
    }
    const rn = pf.n.red;
    rn.style.setProperty('--c', rc);
    const ric = rn.querySelector('ha-icon');
    if (ric.getAttribute('icon') !== ri) ric.setAttribute('icon', ri);
    if (this._e[rm]) rn.dataset.more = rm;
    nodo('red', rv, rs, rv !== null && rv >= PF_MIN);
    nodo('casa', b.casa, 'calculado', b.casa !== null && b.casa >= PF_MIN);
    const cocheSub = b.w === null ? 'sin datos' : b.w >= PF_MIN ? 'total · medido' : 'sin carga';
    nodo('coche', b.w, cocheSub, b.w !== null && b.w >= PF_MIN);

    const ex = this._n('excedente_medio');
    const tot = b.reparto ?? 0;
    const pS = b.reparto !== null && tot > 0.05 ? (b.cs / tot) * 100 : null;
    const pie = `<div class="rep">
        <div class="rept"><span>Procedencia de la carga del coche</span><b>${pS !== null ? `${Math.round(pS)} % sol · ${Math.round(100 - pS)} % red` : 'sin carga'}</b></div>
        <div class="barra">${pS !== null ? `<i style="width:${pS}%;background:${C.sol}"></i><i style="width:${100 - pS}%;background:${C.red}"></i>` : ''}</div>
      </div>
      <div class="kgrid k3">
        <div class="k"${this._tap('coche_solar')}><div class="kv" style="color:${C.sol}">${fmt(b.cs, 2)}<small> kW</small></div><div class="kl">Del sol al coche</div></div>
        <div class="k"${this._tap('coche_red')}><div class="kv" style="color:${C.red}">${fmt(b.cr, 2)}<small> kW</small></div><div class="kl">De la red al coche</div></div>
        <div class="k"${this._tap('excedente_medio')}><div class="kv" style="color:${ex === null ? 'inherit' : ex > 0.05 ? C.casa : C.mal}">${fmt(ex, 2)}<small> kW</small></div><div class="kl">Excedente solar · media 2 min</div></div>
      </div>
      ${b.desfase ? `<div class="nota" style="--c:${C.aviso}"><ha-icon icon="mdi:scale-unbalanced"></ha-icon>El reparto usa la potencia efectiva tras la última orden (${fmt(b.reparto, 2)} kW) y la medida del Wallbox es ${fmt(b.w, 2)} kW: la nube de Wallbox informa con hasta 90 s de retraso.</div>` : ''}
      <div class="pie">Reparto sol/red, casa y flujos hacia la casa: calculados por HA, no medidos por separado.</div>`;
    if (pf.pieHtml !== pie) { pf.pie.innerHTML = pie; pf.pieHtml = pie; }
  }

  _gestor() {
    const st = this._v('estado');
    const fase = this._a('proxima', 'fase');
    const accionTxt = this._a('proxima', 'accion') || 'Sin datos';
    const cuando = fecha(this._v('proxima'));
    const [icon, color] = FASE[fase] || ['mdi:robot-outline', C.neutro];
    const motivo = this._a('decision', 'motivo') || (st === 'Detenido' ? this._a('estado', 'motivo') : '') || '';
    const cons = this._n('consigna');
    const obj = this._n('objetivo');
    const modo = this._v('modo');
    const solar = modo === 'Excedente solar' || modo === 'Solar + red';
    const cl = cuenta(cuando);

    let tag = '<span class="tag">informativo</span>';
    if (st === 'Observación' || fase === 'observacion') tag = `<span class="tag fuerte" style="--c:${C.aviso}">Observación · no envía órdenes</span>`;
    else if (st === 'Detenido') tag = `<span class="tag fuerte" style="--c:${C.mal}">Detenido</span>`;

    const dec = this._v('decision');
    const [dTxt, dC] = DECISION[dec] || [dec || 'Sin datos', C.neutro];
    const decision = `<div class="dec"${this._tap('decision')}><span>Decisión actual</span><b style="--c:${dC}"><i class="punto"></i>${esc(dTxt)}</b></div>`;

    const difA = obj !== null && cons !== null ? Math.round(obj) - Math.round(cons) : null;
    const k = (key, v, l, s2 = '') => `<div class="k"${this._tap(key)}><div class="kv">${v}</div><div class="kl">${l}</div>${s2}</div>`;
    const corr = `<div class="kgrid k2">
      ${k('objetivo', `${obj !== null ? Math.round(obj) : '—'}<small> A</small>`, 'Objetivo del gestor', '<div class="ant">lo que pondría ahora</div>')}
      ${k('consigna', `${cons !== null ? Math.round(cons) : '—'}<small> A</small>`, 'Consigna aplicada',
        `<div class="ant">${difA === null ? 'en el Wallbox' : difA === 0 ? 'en el Wallbox · coincide' : `en el Wallbox · ${difA > 0 ? '+' : ''}${difA} A al objetivo`}</div>`)}
    </div>`;

    const uo = this._st('ultima_orden');
    const uoD = fecha(this._v('ultima_orden'));
    let ultima = '<div class="orden vacia">Sin órdenes registradas</div>';
    if (uo && uoD) {
      const acc = String(uo.attributes.accion || '');
      const [oi, oc, ot] = ORDEN[acc] || ['mdi:send-outline', C.neutro, acc || 'Orden'];
      const amp = uo.attributes.amperios ? `${esc(uo.attributes.amperios)} A` : '';
      ultima = `<div class="orden"${this._tap('ultima_orden')} style="--c:${oc}">
        <span class="oi"><ha-icon icon="${oi}"></ha-icon></span>
        <span class="ot"><b>${esc(ot)}${amp ? ' · ' + amp : ''}</b><small>${uo.attributes.origen === 'red' ? 'Por la compra de red · ' : ''}hace ${hace(uoD)}</small></span>
        <span class="ochip">Enviada</span></div>`;
    }

    return `<section class="p a-gestor">
      <div class="ph"><span class="phi" style="--c:${C.red}"><ha-icon icon="mdi:robot-outline"></ha-icon></span><h2>Gestor automático</h2>${tag}</div>
      ${decision}
      <div class="prox"${this._tap('proxima')} style="--c:${color}">
        <div class="prox-t"><span class="pi"><ha-icon icon="${icon}"></ha-icon></span>
          <div><small>Próxima orden</small><b>${esc(accionTxt)}</b></div>
          ${cl ? `<div class="cd">${cl === 'ya' ? 'ya' : cl}<small>${cl !== 'ya' ? 'min' : ''}</small></div>` : '<div class="cd" title="sensor.cargador_proxima_accion queda «desconocido» cuando no hay hora prevista: depende del sol, de la red o de una persona"><small>sin hora prevista</small></div>'}</div>
        ${motivo ? `<div class="prox-m"><b>Motivo:</b> ${esc(motivo)}</div>` : ''}
      </div>
      ${corr}
      ${this._temporizadores(solar)}
      <div class="sub">Última orden enviada</div>
      ${ultima}
    </section>`;
  }

  _temporizadores(solar) {
    const out = [];
    const barra = (lab, sub, hecho, total, c, resto) => {
      const pc = total > 0 ? Math.min(100, Math.max(0, (hecho / total) * 100)) : 100;
      return `<div class="tm"><div class="tml"><span><b>${lab}</b><small>${sub}</small></span><b>${resto}</b></div>
        <div class="barra fina"><i style="width:${pc}%;background:${c}"></i></div></div>`;
    };
    if (solar) {
      const key = this._v('modo') === 'Excedente solar' ? 'excedente_suficiente' : 'excedente_mixto';
      const b = this._st(key);
      const desde = b ? fecha(b.last_changed) : null;
      if (b && desde && this._v(key) !== null) {
        const estab = (this._n('estabilizacion') ?? 3) * 60;
        const t = (Date.now() - desde.getTime()) / 1000;
        const on = b.state === 'on';
        const queda = Math.round(estab - t);
        if (queda > 0) {
          out.push(barra(on ? 'Sobra energía' : 'Deja de sobrar energía', `estabilización: confirma «${on ? 'cargar' : 'parar'}» al terminar`,
            t, estab, on ? C.casa : C.aviso, mmss(queda)));
        }
      }
    }
    const wb = this._st('estado_wallbox');
    const desdeC = wb ? fecha(wb.last_changed) : null;
    if (solar && wb && desdeC && wb.state === 'Charging') {
      const tc = (Date.now() - desdeC.getTime()) / 1000;
      const queda = Math.round(600 - tc);
      if (queda > 0) out.push(barra('Carga mínima', 'hasta entonces no se pausa', tc, 600, C.red, mmss(queda)));
    }
    const libre = fecha(this._a('proxima', 'orden_libre'));
    const ql = libre ? Math.round((libre.getTime() - Date.now()) / 1000) : 0;
    if (ql > 0) out.push(barra('Siguiente orden posible', 'el gestor espera entre órdenes', 150 - ql, 150, C.neutro, mmss(ql)));
    return out.length ? `<div class="sub">En espera</div>${out.join('')}` : '';
  }

  _sesion() {
    const ss = this._n('sesion_solar');
    const sr = this._n('sesion_red');
    const tot = ss !== null && sr !== null ? ss + sr : null;
    const pS = tot !== null && tot > 0.05 ? (ss / tot) * 100 : null;
    const con = this._v('conectado') === 'on';
    const ini = this._st('sesion_inicio');
    const iniD = con && ini ? fecha(ini.state) : null;
    const min = iniD ? Math.max(0, Math.floor((Date.now() - iniD.getTime()) / 60000)) : null;
    const ea = this._n('energia_anadida');
    const esEv = !!ini && ini.attributes.coche === 'vehículo';
    const k0 = ini ? nf(ini.attributes.km0) : null;
    const s0 = ini ? nf(ini.attributes.soc0) : null;
    const k1 = this._n('ev_autonomia');
    const s1 = this._n('ev_bateria');
    const kmG = esEv && k0 !== null && k1 !== null ? Math.round(k1 - k0) : null;
    const k = (key, v, l, c = '') => `<div class="k"${this._tap(key)}><div class="kv"${c ? ` style="color:${c}"` : ''}>${v}</div><div class="kl">${l}</div></div>`;
    const u = (x, d, un) => (x !== null ? `${fmt(x, d)}<small> ${un}</small>` : '—');

    const auto = esEv
      ? k('ev_autonomia', kmG !== null ? `${kmG > 0 ? '+' : ''}${kmG}<small> km</small>` : '—',
        `${kmG !== null && kmG < 0 ? 'Autonomía perdida' : kmG === 0 ? 'Autonomía sin cambios' : 'Autonomía ganada'} · el vehículo${s0 !== null && s1 !== null ? ` · ${Math.round(s0)} → ${Math.round(s1)} %` : ''}`)
      : '';

    const er = this._n('energia_red_wallbox');
    const erFiable = er !== null && !(er > 0 && ea !== null && Math.abs(er - ea) < 0.01);
    const cw = this._n('coste_wallbox');
    const ref = [];
    if (this._e.energia_red_wallbox && erFiable) ref.push(`${fmt(er, 2)} kWh de red`);
    if (this._e.coste_wallbox && cw !== null && cw > 0) ref.push(`${fmt(cw, 2)} €`);

    return `<section class="p a-sesion">
      <div class="ph"><span class="phi" style="--c:${C.coche}"><ha-icon icon="mdi:battery-charging-medium"></ha-icon></span><h2>Sesión actual</h2>
        <span class="tag">${con ? 'desde que se enchufó' : 'última sesión'}</span></div>
      <div class="big">
        <div${this._tap('sesion_solar')}><div class="bigv">${fmt(tot, 2)}<small> kWh</small></div><div class="kl">Energía cargada · calculada</div></div>
        <div class="bigp" style="color:${C.sol}">${pS !== null ? Math.round(pS) : '—'}<small> % sol</small></div>
      </div>
      <div class="barra">${pS !== null ? `<i style="width:${pS}%;background:${C.sol}"></i><i style="width:${100 - pS}%;background:${C.red}"></i>` : ''}</div>
      <div class="kgrid">
        ${k('sesion_solar', u(ss, 2, 'kWh'), 'Del sol', C.sol)}
        ${k('sesion_red', u(sr, 2, 'kWh'), 'Comprada a la red', C.red)}
        ${k('sesion_coste', u(this._n('sesion_coste'), 2, '€'), 'Coste estimado')}
        ${k('sesion_ahorro', u(this._n('sesion_ahorro'), 2, '€'), 'Ahorro solar', C.casa)}
        ${k('sesion_inicio', dur(min), 'Duración')}
        ${k('energia_anadida', u(ea, 2, 'kWh'), 'Añadida al coche · Wallbox')}
        ${auto}
      </div>
      ${ref.length ? `<div class="pie">Según la app Wallbox: ${ref.join(' · ')}.</div>` : ''}
    </section>`;
  }

  _mes(k, anterior) {
    if (!this._e[k]) return null;
    return anterior ? nf(this._a(k, 'last_period')) : this._n(k);
  }

  _lista() {
    const l = this._a('historial', 'cargas');
    return Array.isArray(l) ? l : [];
  }

  _resumen() {
    const p = this._n('precio') ?? 0;
    const hoyS = this._n('solar_hoy');
    const hoyR = this._n('red_hoy');
    const hoyT = hoyS !== null && hoyR !== null ? hoyS + hoyR : null;
    const l = this._lista();
    const ahora = new Date();
    const mA = ym(ahora);
    const mB = ym(new Date(ahora.getFullYear(), ahora.getMonth(), 0));
    const col = (ant) => {
      const s = this._mes('solar_mes', ant) ?? 0;
      const r = this._mes('red_mes', ant) ?? 0;
      return {
        t: s + r, s, r,
        g: (this._mes('ev_solar_mes', ant) ?? 0) + (this._mes('ev_red_mes', ant) ?? 0),
        km: this._mes('ev_km_mes', ant) ?? 0,
        mk: this._mes('ev_kwh_publica_mes', ant) ?? 0,
        me: this._mes('ev_coste_publica_mes', ant) ?? 0,
        gr: this._mes('ev_red_mes', ant) ?? 0,
        n: l.filter((c) => String(c.fin || '').slice(0, 7) === (ant ? mB : mA)).length,
      };
    };
    const a = col(false);
    const b = col(true);
    const cu = (() => { const x = this._a('ev_coste_publica_mes', 'unit_of_measurement') || '€'; return x === 'EUR' ? '€' : x; })();
    const c100 = this._n('ev_coste_100_km');
    const nomA = ahora.toLocaleString('es-ES', { month: 'long' });
    const nomB = new Date(ahora.getFullYear(), ahora.getMonth() - 1, 1).toLocaleString('es-ES', { month: 'long' });
    const ant = (cond, txt) => `<div class="ant">${esc(nomB)} · ${cond ? txt : '—'}</div>`;
    const t = (key, v, l2, prev, c = '') => `<div class="k"${this._tap(key)}><div class="kv"${c ? ` style="color:${c}"` : ''}>${v}</div><div class="kl">${l2}</div>${prev}</div>`;
    const pc = (x) => (x.t > 0.05 ? Math.round((x.s / x.t) * 100) : null);
    const tiles = [
      t('solar_mes', `${fmt(a.t, 1)}<small> kWh</small>`, 'Energía cargada', ant(b.t > 0.05, `${fmt(b.t, 1)} kWh`)),
      t('solar_mes', pc(a) !== null ? `${pc(a)}<small> %</small>` : '—', 'Del sol', ant(pc(b) !== null, `${pc(b)} %`), C.sol),
      t('red_mes', `${fmt(a.r * p, 2)}<small> €</small>`, 'Electricidad pagada', ant(b.t > 0.05, `${fmt(b.r * p, 2)} €`), C.red),
      t('solar_mes', `${fmt(a.s * p, 2)}<small> €</small>`, 'Ahorro solar', ant(b.t > 0.05, `${fmt(b.s * p, 2)} €`), C.casa),
      t('historial', `${a.n}`, 'Cargas', ant(b.n > 0, `${b.n}`)),
    ];
    if (this._e.ev_km_mes) tiles.push(t('ev_km_mes', `${Math.round(a.km)}<small> km</small>`, 'vehículo · km recorridos', ant(b.km > 0, `${Math.round(b.km)} km`)));
    if (this._e.ev_solar_mes) tiles.push(t('ev_solar_mes', `${fmt(a.g, 1)}<small> kWh</small>`, 'vehículo · cargado en casa', ant(b.g > 0.05, `${fmt(b.g, 1)} kWh`)));
    const tot100 = (x) => (x.km >= 10 && (x.me > 0 || x.gr > 0) ? ((x.gr * p + x.me) / x.km) * 100 : null);
    if (this._e.ev_coste_100_km) {
      tiles.push(t('ev_coste_100_km', c100 !== null ? `${fmt(c100, 2)}<small> €</small>` : '—', 'vehículo · coste por 100 km en casa (est.)',
        this._e.ev_coste_publica_mes ? `<div class="ant">Total casa + públicas · ${tot100(a) !== null ? `${fmt(tot100(a), 2)} ${cu}` : '—'}</div>` : ''));
    }
    if (this._e.ev_kwh_publica_mes) {
      tiles.push(t('ev_kwh_publica_mes', a.mk > 0 ? `${fmt(a.mk, 1)}<small> kWh</small>` : '—', `vehículo · cargas públicas${a.me > 0 ? ' · ' + fmt(a.me, 2) + ' ' + cu : ''}`,
        ant(b.mk > 0, `${fmt(b.mk, 1)} kWh${b.me > 0 ? ' · ' + fmt(b.me, 2) + ' ' + cu : ''}`)));
    }
    return `<section class="p a-resumen">
      <div class="ph"><span class="phi" style="--c:${C.sol}"><ha-icon icon="mdi:calendar-month-outline"></ha-icon></span><h2>Resumen</h2>
        <span class="tag">calculado · sol a 0 €</span></div>
      <div class="hoy"${this._tap('solar_hoy')}>
        <div><small>Hoy</small><b>${fmt(hoyT, 1)}<small> kWh</small></b></div>
        <div class="hoyd"><span style="color:${C.sol}">☀ ${fmt(hoyS, 1)}</span><span style="color:${C.red}">⚡ ${fmt(hoyR, 1)}</span>
          <b>${hoyT !== null && hoyT > 0.05 ? Math.round((hoyS / hoyT) * 100) + ' % sol' : '—'}</b></div>
      </div>
      <div class="sub mes">${esc(nomA)} <span>· mes en curso, comparado con ${esc(nomB)}</span></div>
      <div class="kgrid">${tiles.join('')}</div>
      <div class="pie">€ con el precio de red de Ajustes; el sol cuenta 0 €. El vehículo solo suma lo que HA identificó como vehículo; «cargas públicas» depende de lo que aporte tu integración.</div>
    </section>`;
  }

  _historial() {
    if (!this._e.historial) return '';
    const l = this._lista();
    const cab = `<div class="ph"><span class="phi" style="--c:${C.neutro}"><ha-icon icon="mdi:history"></ha-icon></span><h2>Historial</h2>
      <span class="tag">€ = pagado a la red</span></div>`;
    if (!l.length) return `<section class="p a-historial">${cab}<div class="vacio">Aún no hay cargas: se apuntan al desenchufar.</div></section>`;
    const n = this._verTodo ? l.length : Math.min(5, l.length);
    const items = l.slice(0, n).map((c) => {
      const so = nf(c.sol) ?? 0;
      const tt = so + (nf(c.red) ?? 0);
      const fin = fecha(c.fin);
      const ini = fecha(c.inicio);
      const mins = fin && ini ? Math.round((fin - ini) / 60000) : null;
      const s0 = nf(c.soc0); const s1 = nf(c.soc1);
      const k0 = nf(c.km0); const k1 = nf(c.km1);
      const eur = nf(c.eur);
      const rend = nf(c.rend);
      const pS = tt > 0.05 ? (so / tt) * 100 : null;
      const f = fin ? fin.toLocaleString('es-ES', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';
      const extra = [
        s0 !== null && s1 !== null ? `🔋 ${Math.round(s0)} → ${Math.round(s1)} %` : null,
        k0 !== null && k1 !== null ? `${k1 - k0 >= 0 ? '+' : ''}${Math.round(k1 - k0)} km` : null,
        rend !== null ? `rend. ${Math.round(rend)} %` : null,
      ].filter(Boolean).join(' · ');
      const esG = c.coche === 'vehículo';
      return `<div class="hc">
        <div class="hc1"><span class="hf">${esc(f)}</span><span class="hcar" style="--c:${esG ? C.coche : C.neutro}">${esc(c.coche || '—')}</span></div>
        <div class="hc2"><b>${fmt(tt, 1)}<small> kWh</small></b><span>${dur(mins)}</span><span>${eur !== null ? fmt(eur, 2) + ' €' : '—'}</span></div>
        <div class="hc3"><div class="barra fina">${pS !== null ? `<i style="width:${pS}%;background:${C.sol}"></i><i style="width:${100 - pS}%;background:${C.red}"></i>` : ''}</div>
          <span style="color:${C.sol}">${pS !== null ? Math.round(pS) + ' % sol' : '—'}</span></div>
        ${extra ? `<div class="hc4">${extra}</div>` : ''}
      </div>`;
    }).join('');
    const mas = l.length > 5 ? `<button class="mas" data-act="todo">${this._verTodo ? 'Ver menos' : `Ver las ${l.length}`}</button>` : '';
    return `<section class="p a-historial">${cab}<div class="hist">${items}</div>${mas}
      <div class="pie">Batería y km según el vehículo al enchufar y desenchufar. Rend. = kWh en la batería ÷ kWh del Wallbox.</div></section>`;
  }

  _dialogo() {
    const c = this._confirm;
    if (!c) return '';
    return `<div class="velo" data-act="no"></div>
      <div class="caja" data-act="caja" style="--c:${c.color}" aria-label="${esc(c.titulo)}">
        <div class="dt">${c.icon ? `<span class="phi" style="--c:${c.color}"><ha-icon icon="${c.icon}"></ha-icon></span>` : ''}${esc(c.titulo)}</div>
        <div class="dx">${c.html ? c.texto : esc(c.texto)}</div>
        <div class="db">
          <button class="no" data-act="no">Cancelar</button>
          <button class="si" data-act="si">${esc(c.boton)}</button>
        </div>
      </div>`;
  }

  _render() {
    this._debe = false;
    if (!this._raiz) return;
    if (!this._hass || !this._config) {
      this._slots = null;
      this._raiz.innerHTML = '<div class="vacio">Cargando…</div>';
      return;
    }
    if (!this._slots) {
      const ks = ['control', 'flujo', 'gestor', 'sesion', 'resumen', 'historial'];
      this._raiz.innerHTML = `<div class="slot" data-k="cab"></div><div class="main">${ks.map((k) => `<div class="slot" data-k="${k}"></div>`).join('')}</div>`;
      this._slots = {};
      this._html = {};
      this._raiz.querySelectorAll('.slot').forEach((n) => { this._slots[n.dataset.k] = n; });
    }
    const put = (k, h) => {
      if (this._html[k] !== h) { this._slots[k].innerHTML = h; this._html[k] = h; }
    };
    try {
      put('cab', this._cabecera());
      put('control', this._control());
      this._flujo();
      put('gestor', this._gestor());
      put('sesion', this._sesion());
      put('resumen', this._resumen());
      put('historial', this._historial());
    } catch (e) {
      put('cab', `<section class="p"><div class="vacio">HA Energy Cargador: error al pintar (${esc(e.message)}).</div></section>`);
    }
  }
}

const CSS = `
:host { display: block;
  --lc-panel: var(--ha-card-background, var(--card-background-color, #fff));
  --lc-tile: color-mix(in srgb, var(--primary-text-color) 4%, var(--lc-panel));
  --lc-tile2: color-mix(in srgb, var(--primary-text-color) 7%, var(--lc-panel));
  --lc-sombra: 0 1px 2px rgba(16, 24, 40, .05), 0 4px 14px rgba(16, 24, 40, .05);
  --lc-r: 18px; }
ha-card { background: none; border: none; box-shadow: none; overflow: visible; container-type: inline-size; }
.vacio { padding: 16px; color: var(--secondary-text-color); font-size: 13px; }
[role="button"] { cursor: pointer; }
[role="button"]:focus-visible, button:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
button { font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
button:disabled { cursor: default; }
small { font-weight: 400; font-size: max(12px, .85em); }
.kv, .kwv, .bigv, .bigp, .cd, .ndv, .av, .evv b, .hc2 b, .hoy b { font-variant-numeric: tabular-nums; }

.raiz { display: flex; flex-direction: column; gap: 12px; }
.slot { display: contents; }
.p { background: var(--lc-panel); border-radius: var(--lc-r); box-shadow: var(--lc-sombra); padding: 16px; min-width: 0;
  border: 1px solid color-mix(in srgb, var(--primary-text-color) 6%, transparent); }
.main { display: grid; gap: 12px; grid-template-columns: minmax(0, 1fr);
  grid-template-areas: "control" "flujo" "gestor" "sesion" "resumen" "historial"; }
.a-control { grid-area: control; } .a-flujo { grid-area: flujo; } .a-gestor { grid-area: gestor; }
.a-sesion { grid-area: sesion; } .a-resumen { grid-area: resumen; } .a-historial { grid-area: historial; }
.ph { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
.ph h2 { margin: 0; font-size: 16px; font-weight: 600; color: var(--primary-text-color); letter-spacing: -.01em; }
.phi { width: 32px; height: 32px; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; flex: none;
  background: color-mix(in srgb, var(--c) 14%, transparent); color: var(--c); }
.phi ha-icon { --mdc-icon-size: 19px; }
.tag.fuerte { color: var(--primary-text-color); font-weight: 600; background: color-mix(in srgb, var(--c) 16%, transparent); }
.tag { margin-left: auto; font-size: 12px; color: var(--secondary-text-color); padding: 3px 9px; border-radius: 999px; background: var(--lc-tile); }
.sub { font-size: 12px; font-weight: 600; color: var(--secondary-text-color); margin: 16px 0 8px; letter-spacing: .02em; }
.pie { font-size: 12px; color: var(--secondary-text-color); margin-top: 12px; line-height: 1.45; }

.kgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 7.5em), 1fr)); gap: 8px; }
.kgrid.k3 { grid-template-columns: repeat(auto-fit, minmax(min(100%, 6.5em), 1fr)); margin-top: 12px; }
.k { background: var(--lc-tile); border-radius: 12px; padding: 10px 12px; min-width: 0; }
.kv { font-size: 20px; font-weight: 600; color: var(--primary-text-color); line-height: 1.15; overflow-wrap: break-word; }
.kv small { font-size: 12px; color: var(--secondary-text-color); }
.kl { font-size: 12px; color: var(--secondary-text-color); margin-top: 3px; line-height: 1.3; }
.ant { font-size: 12px; color: var(--secondary-text-color); margin-top: 6px; opacity: .85; }
.ant::first-letter, .sub.mes::first-letter { text-transform: uppercase; }
.sub.mes { color: var(--primary-text-color); font-size: 13px; }
.sub.mes span { font-weight: 400; color: var(--secondary-text-color); }
.kgrid.k2 { grid-template-columns: repeat(auto-fit, minmax(min(100%, 8em), 1fr)); margin-top: 10px; }
.mini, .barra { display: flex; overflow: hidden; border-radius: 999px; background: var(--lc-tile2); }
.mini { height: 4px; margin-top: 8px; }
.barra { height: 10px; }
.barra.fina { height: 6px; }
.mini i, .barra i { display: block; height: 100%; transition: width .6s; }
.nota { display: flex; gap: 8px; align-items: flex-start; margin-top: 10px; padding: 9px 11px; border-radius: 12px; font-size: 12.5px; line-height: 1.4;
  color: var(--primary-text-color); background: color-mix(in srgb, var(--c) 11%, transparent); }
.nota ha-icon { --mdc-icon-size: 18px; color: var(--c); flex: none; }

.hero { display: grid; gap: 12px 16px; grid-template-columns: minmax(0, 1fr) auto;
  grid-template-areas: "st kw" "chips chips" "ev ev" "av av"; }
.h-st { grid-area: st; display: flex; align-items: center; gap: 12px; min-width: 0; }
.sico { width: 48px; height: 48px; min-width: 44px; min-height: 44px; border-radius: 14px; flex: none; display: flex; align-items: center; justify-content: center;
  background: color-mix(in srgb, var(--c) 14%, transparent); color: var(--c); }
.sico ha-icon { --mdc-icon-size: 28px; }
.t1 { font-size: 19px; font-weight: 600; color: var(--primary-text-color); line-height: 1.2; letter-spacing: -.01em; }
.t2 { font-size: 13px; color: var(--secondary-text-color); margin-top: 2px; }
.h-chips { grid-area: chips; display: flex; flex-wrap: wrap; gap: 6px; }
.chip { display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 999px; font-size: 12.5px;
  color: var(--primary-text-color); background: var(--lc-tile); box-sizing: border-box; }
.chip[role="button"], .tag[role="button"] { min-height: 44px; display: inline-flex; align-items: center; box-sizing: border-box; }
.chip ha-icon { --mdc-icon-size: 16px; color: var(--c); }
.chip .punto { width: 8px; height: 8px; border-radius: 50%; background: var(--c); box-shadow: 0 0 0 3px color-mix(in srgb, var(--c) 22%, transparent); }
.chip.fuerte { background: color-mix(in srgb, var(--c) 16%, transparent); font-weight: 600; }
.h-kw { grid-area: kw; text-align: right; align-self: center; }
.kwv { font-size: 46px; font-weight: 600; line-height: 1; letter-spacing: -.03em; color: var(--primary-text-color); white-space: nowrap; }
.kwv span { font-size: 17px; font-weight: 500; letter-spacing: 0; margin-left: 4px; color: var(--secondary-text-color); }
.kwl { font-size: 12px; color: var(--secondary-text-color); margin-top: 4px; }
.h-ev { grid-area: ev; }
.ev { background: var(--lc-tile); border-radius: 14px; padding: 10px 12px; }
.evt { display: flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 600; color: var(--primary-text-color); }
.evt ha-icon { --mdc-icon-size: 18px; color: ${C.coche}; }
.evt small { margin-left: auto; color: var(--secondary-text-color); font-size: 12px; }
.evv { display: flex; align-items: baseline; justify-content: space-between; margin: 4px 0 6px; }
.evv b { font-size: 24px; font-weight: 600; color: var(--primary-text-color); }
.evv b small { font-size: 13px; color: var(--secondary-text-color); }
.evv span { font-size: 15px; font-weight: 600; color: var(--primary-text-color); }
.bat { height: 8px; border-radius: 999px; overflow: hidden; background: var(--lc-tile2); }
.bat i { display: block; height: 100%; border-radius: 999px; }
.evs { font-size: 12px; color: var(--secondary-text-color); margin-top: 6px; }
.h-av { grid-area: av; }
.aviso { display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; border-radius: 14px; font-size: 12.5px; line-height: 1.4;
  color: var(--secondary-text-color); background: color-mix(in srgb, var(--c) 10%, transparent); }
.aviso ha-icon { --mdc-icon-size: 22px; color: var(--c); flex: none; }
.aviso b { display: block; font-size: 14px; color: var(--primary-text-color); margin-bottom: 1px; }

.modos { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 9em), 1fr)); gap: 8px; }
.modo { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 8px; text-align: left; min-height: 96px;
  padding: 12px; border-radius: 14px; border: 1.5px solid transparent; background: var(--lc-tile); transition: background .2s, border-color .2s; }
.modo:not(:disabled):hover { background: var(--lc-tile2); }
.modo:not(:disabled):active { transform: scale(.98); }
.mi { width: 36px; height: 36px; border-radius: 11px; display: flex; align-items: center; justify-content: center;
  background: linear-gradient(135deg, color-mix(in srgb, var(--c) 18%, transparent), color-mix(in srgb, var(--c2) 18%, transparent)); color: var(--c); }
.mi ha-icon { --mdc-icon-size: 21px; }
.mt b { display: block; font-size: 14px; font-weight: 600; color: var(--primary-text-color); }
.mt small { display: block; font-size: 12px; color: var(--secondary-text-color); margin-top: 1px; }
.modo.on { border-color: var(--c2); background: linear-gradient(135deg, color-mix(in srgb, var(--c) 12%, var(--lc-panel)), color-mix(in srgb, var(--c2) 12%, var(--lc-panel))); }
.modo.yendo { border-style: dashed; border-color: var(--c2); }
.mok { position: absolute; top: 10px; right: 10px; display: inline-flex; align-items: center; gap: 2px; padding: 2px 8px 2px 5px; border-radius: 999px;
  font-size: 12px; font-weight: 600; color: #fff; background: var(--c2); }
.mok ha-icon { --mdc-icon-size: 13px; }
.accion { display: flex; align-items: center; gap: 12px; width: 100%; margin-top: 10px; padding: 13px 14px; border-radius: 14px; text-align: left;
  border: 1.5px solid color-mix(in srgb, var(--c) 35%, transparent); background: color-mix(in srgb, var(--c) 10%, var(--lc-panel)); color: var(--c); }
.accion ha-icon { --mdc-icon-size: 28px; }
.accion b { display: block; font-size: 15px; }
.accion small { font-size: 12px; color: var(--secondary-text-color); }
.accion:active { transform: scale(.99); }
.accion.curso { border-style: dashed; cursor: progress; opacity: .9; }
.accion.curso ha-icon { animation: lc-gira 2s linear infinite; }
@keyframes lc-gira { to { transform: rotate(360deg); } }
.enl { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 44px; margin-top: 12px; padding: 9px 4px; border: none; background: none;
  font-size: 12.5px; color: var(--secondary-text-color); text-align: left; }
.enl ha-icon { --mdc-icon-size: 17px; }
.enl ha-icon:last-child { margin-left: auto; }
.enl:hover { color: var(--primary-text-color); }
.amp { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 10px; padding: 10px 12px; border-radius: 14px; background: var(--lc-tile); }
.amp-t b { display: block; font-size: 14px; color: var(--primary-text-color); }
.amp-t small { font-size: 12px; color: var(--secondary-text-color); }
.ctl { display: flex; align-items: center; gap: 6px; flex: none; }
.pm { width: 44px; height: 44px; border-radius: 50%; border: none; background: var(--lc-panel); box-shadow: var(--lc-sombra);
  display: flex; align-items: center; justify-content: center; }
.pm:disabled { opacity: .35; }
.av { min-width: 52px; text-align: center; font-size: 24px; font-weight: 600; color: var(--primary-text-color); }
.av small { font-size: 13px; color: var(--secondary-text-color); }

.a-flujo { container-type: inline-size; }
.fl { position: relative; width: 100%; max-width: max(560px, 36em); margin: 4px auto 6px; aspect-ratio: 360 / 250; }
.fl svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.halo { fill: none; stroke: var(--lc-panel); stroke-width: 9; stroke-linecap: round; }
.ln { fill: none; stroke-linecap: round; opacity: .22; stroke-dasharray: 2 5; transition: opacity .4s, stroke-width .4s; }
.ln.on { opacity: .5; stroke-dasharray: none; }
.ln:not(.on) { marker-end: none; }
.nd { position: absolute; box-sizing: border-box; border-radius: 16px; padding: 7px 9px; display: flex; flex-direction: column; justify-content: center;
  background: var(--lc-panel); box-shadow: var(--lc-sombra); border: 1.5px solid color-mix(in srgb, var(--c) 45%, transparent);
  transition: opacity .4s, border-color .4s; }
.nd.off { opacity: .62; border-style: dashed; border-color: color-mix(in srgb, var(--c) 30%, transparent); }
.ndh { display: flex; align-items: center; gap: 5px; }
.ndi { width: 22px; height: 22px; border-radius: 7px; display: flex; align-items: center; justify-content: center;
  background: color-mix(in srgb, var(--c) 15%, transparent); color: var(--c); flex: none; }
.ndi ha-icon { --mdc-icon-size: 15px; }
.ndn { font-size: 12px; font-weight: 600; color: var(--primary-text-color); }
.ndv { font-size: 18px; font-weight: 600; color: var(--primary-text-color); line-height: 1.15; margin-top: 3px; white-space: nowrap; }
.ndv small { font-size: 12px; color: var(--secondary-text-color); }
.nds { font-size: 12px; color: var(--secondary-text-color); line-height: 1.25; }
.fx { position: absolute; transform: translate(-50%, -50%); font-size: 12px; font-weight: 600; padding: 1px 6px; border-radius: 999px;
  color: var(--c); background: var(--lc-panel); box-shadow: 0 0 0 1px color-mix(in srgb, var(--c) 30%, transparent); white-space: nowrap;
  opacity: 0; transition: opacity .3s; pointer-events: none; }
.fx.on { opacity: 1; }
.rep { margin-top: 6px; }
.rept { display: flex; justify-content: space-between; gap: 8px; font-size: 12.5px; color: var(--secondary-text-color); margin-bottom: 6px; }
.rept b { color: var(--primary-text-color); }

.dec { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 8px; min-height: 44px; font-size: 12.5px; color: var(--secondary-text-color); }
.dec b { display: inline-flex; align-items: center; gap: 7px; font-size: 13.5px; color: var(--primary-text-color); padding: 4px 11px; border-radius: 999px;
  background: color-mix(in srgb, var(--c) 13%, transparent); }
.dec .punto { width: 8px; height: 8px; border-radius: 50%; background: var(--c); }
.prox-m b { color: var(--primary-text-color); font-weight: 600; }
.prox { border-radius: 14px; padding: 12px; background: color-mix(in srgb, var(--c) 10%, var(--lc-panel));
  border: 1.5px solid color-mix(in srgb, var(--c) 30%, transparent); margin-bottom: 10px; }
.prox-t { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.pi { width: 40px; height: 40px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex: none;
  background: color-mix(in srgb, var(--c) 18%, transparent); color: var(--c); }
.pi ha-icon { --mdc-icon-size: 24px; }
.prox-t > div:nth-child(2) { min-width: 0; flex: 1 1 8em; }
.prox-t .cd { margin-left: auto; }
.prox-t small { display: block; font-size: 12px; color: var(--secondary-text-color); }
.prox-t b { display: block; font-size: 16px; color: var(--primary-text-color); }
.cd { font-size: 26px; font-weight: 600; color: var(--c); white-space: nowrap; }
.cd small { font-size: 12px; margin-left: 2px; color: var(--secondary-text-color); }
.prox-m { font-size: 12.5px; color: var(--secondary-text-color); margin-top: 8px; line-height: 1.4; }
.esc { position: relative; height: 6px; margin-top: 9px; border-radius: 999px;
  background: linear-gradient(90deg, color-mix(in srgb, ${C.mal} 55%, transparent) 0 50%, color-mix(in srgb, ${C.casa} 55%, transparent) 50% 100%); }
.esc i { position: absolute; top: -3px; width: 4px; height: 12px; margin-left: -2px; border-radius: 2px; background: var(--primary-text-color); }
.tm { background: var(--lc-tile); border-radius: 12px; padding: 9px 12px; margin-bottom: 6px; }
.tml { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; font-size: 13px; color: var(--primary-text-color); margin-bottom: 7px; }
.tml small { display: block; font-size: 12px; color: var(--secondary-text-color); }
.orden { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 12px; background: var(--lc-tile); }
.orden.vacia { font-size: 12.5px; color: var(--secondary-text-color); }
.oi { width: 32px; height: 32px; border-radius: 10px; display: flex; align-items: center; justify-content: center; flex: none;
  background: color-mix(in srgb, var(--c) 16%, transparent); color: var(--c); }
.oi ha-icon { --mdc-icon-size: 18px; }
.ot { flex: 1; min-width: 0; }
.ot b { display: block; font-size: 14px; color: var(--primary-text-color); }
.ot small { font-size: 12px; color: var(--secondary-text-color); }
.ochip { font-size: 12px; font-weight: 600; padding: 2px 8px; border-radius: 999px; color: var(--c); background: color-mix(in srgb, var(--c) 14%, transparent); }

.big { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; margin-bottom: 10px; }
.bigv { font-size: 34px; font-weight: 600; line-height: 1; letter-spacing: -.02em; color: var(--primary-text-color); }
.bigv small, .bigp small { font-size: 14px; color: var(--secondary-text-color); letter-spacing: 0; }
.bigp { font-size: 26px; font-weight: 600; line-height: 1; }
.a-sesion .barra { margin-bottom: 12px; }
.hoy { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 12px; border-radius: 14px; margin-bottom: 8px;
  background: color-mix(in srgb, ${C.sol} 10%, var(--lc-panel)); }
.hoy small { display: block; font-size: 12px; color: var(--secondary-text-color); }
.hoy b { font-size: 22px; font-weight: 600; color: var(--primary-text-color); }
.hoy b small { display: inline; font-size: 12px; }
.hoyd { display: flex; gap: 10px; align-items: baseline; font-size: 13px; font-weight: 600; flex-wrap: wrap; justify-content: flex-end; }
.hoyd b { font-size: 13px; }

.hist { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 14.5em), 1fr)); gap: 8px; }
.hc { background: var(--lc-tile); border-radius: 14px; padding: 10px 12px; }
.hc1 { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.hf { font-size: 12px; color: var(--secondary-text-color); text-transform: capitalize; }
.hcar { font-size: 12px; font-weight: 600; padding: 2px 8px; border-radius: 999px; color: var(--c); background: color-mix(in srgb, var(--c) 14%, transparent); }
.hc2 { display: flex; align-items: baseline; gap: 12px; margin: 6px 0 8px; font-size: 12.5px; color: var(--secondary-text-color); }
.hc2 b { font-size: 20px; font-weight: 600; color: var(--primary-text-color); margin-right: auto; }
.hc2 b small { font-size: 12px; color: var(--secondary-text-color); }
.hc3 { display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 600; }
.hc3 .barra { flex: 1; }
.hc4 { font-size: 12px; color: var(--secondary-text-color); margin-top: 6px; }
.mas { margin-top: 10px; min-height: 44px; padding: 9px 16px; border-radius: 999px; border: none; background: var(--lc-tile); font-size: 13px; font-weight: 600; }

.dlg { padding: 0; border: none; background: transparent; max-width: none; max-height: none; width: 100%; height: 100%;
  margin: 0; display: none; align-items: flex-end; justify-content: center; }
.dlg[open] { display: flex; }
.dlg::backdrop { background: rgba(15, 20, 30, .42); }
.velo { position: absolute; inset: 0; }
.caja { position: relative; width: min(440px, 100%); padding: 20px 20px calc(18px + env(safe-area-inset-bottom));
  border-radius: 22px 22px 0 0; background: var(--lc-panel); color: var(--primary-text-color); box-shadow: 0 -8px 30px rgba(0, 0, 0, .18); }
.dt { display: flex; align-items: center; gap: 10px; font-size: 18px; font-weight: 600; }
.dx { font-size: 14px; line-height: 1.5; color: var(--secondary-text-color); margin: 12px 0 18px; }
.dx b { color: var(--primary-text-color); }
.db { display: flex; gap: 10px; }
.db button { flex: 1; min-height: 48px; border-radius: 14px; font-size: 15px; font-weight: 600; }
.db .no { background: var(--lc-tile); border: none; }
.db .si { background: var(--c); color: #fff; border: none; }

@media (min-width: 700px) {
  .dlg { align-items: center; }
  .caja { border-radius: 22px; padding-bottom: 18px; }
}
@container (min-width: 720px) and (min-width: 40em) {
  .main { grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-areas: "flujo flujo" "control gestor" "sesion resumen" "historial historial"; }
  .hero { grid-template-columns: minmax(0, 1fr) minmax(220px, 280px) auto; grid-template-areas: "st ev kw" "chips ev kw" "av av av"; align-items: center; }
}
@container (min-width: 1100px) and (min-width: 60em) {
  .main { grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr) minmax(0, 1fr);
    grid-template-areas: "control flujo gestor" "sesion resumen historial"; }
  .a-historial .hist { grid-template-columns: minmax(0, 1fr); }
  .kwv { font-size: 52px; }
}
@container (max-width: 400px) {
  .p { padding: 14px 12px; }
  .kwv { font-size: 38px; }
  .t1 { font-size: 17px; }
  .sico { width: 42px; height: 42px; }
  .kgrid.k3 .kv { font-size: 16px; }
  .modo { min-height: 88px; padding: 10px; }
  .tag { margin-left: 0; }
}
@container (max-width: 320px) {
  .kgrid.k3 { grid-template-columns: minmax(0, 1fr); }
}
@container (max-width: 22em) {
  .hero { grid-template-columns: minmax(0, 1fr); grid-template-areas: "st" "kw" "chips" "ev" "av"; }
  .h-kw { text-align: left; }
}
@container (max-width: 28em) {
  .fl { aspect-ratio: auto; max-width: none; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 8em), 1fr)); gap: 8px; }
  .fl svg { display: none; }
  .nd { position: static; width: auto !important; height: auto !important; min-width: 0; }
  .fx { position: static; transform: none; grid-column: 1 / -1; justify-self: start; display: none; padding: 4px 10px; white-space: normal; }
  .fx.on { display: block; }
  .fx.on::before { content: attr(data-t) " · "; font-weight: 500; color: var(--secondary-text-color); }
  .fx.on::after { content: " kW"; }
}
`;

const C_COSTE = '#5B6B82';

const WB_ES = {
  Charging: 'Cargando', Discharging: 'Descargando', Paused: 'En pausa', Scheduled: 'Programada',
  'Waiting for car demand': 'Esperando al coche', Waiting: 'En espera', Disconnected: 'Desconectado', Error: 'Error',
  Ready: 'Listo, sin coche', Locked: 'Bloqueado', 'Locked, car connected': 'Bloqueado, coche conectado',
  Updating: 'Actualizando', 'Waiting in queue by Power Sharing': 'En cola (Power Sharing)',
  'Waiting in queue by Power Boost': 'En cola (Power Boost)', 'Waiting MID failed': 'Fallo MID',
  'Waiting MID safety margin exceeded': 'Margen MID superado', 'Waiting in queue by Eco-Smart': 'En cola (Eco-Smart)',
  Unknown: 'Desconocido',
};

const HORA = (d) => d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
const HORA_S = (d) => d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const DIA = (d) => d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
const mismoDia = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const nombreDia = (d) => {
  const hoy = new Date();
  const ayer = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 1);
  return mismoDia(d, hoy) ? 'Hoy' : mismoDia(d, ayer) ? 'Ayer' : DIA(d);
};
const SIN = (s) => s === null || s === undefined || SIN_DATO.includes(String(s).toLowerCase());

const pasoEje = (bruto) => {
  if (!(bruto > 0)) return 1;
  const e = 10 ** Math.floor(Math.log10(bruto));
  const f = bruto / e;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e;
};

const serieHist = (lista, attr) => {
  const out = [];
  let a = null;
  (lista || []).forEach((x) => {
    const t = (x.lu || x.lc || 0) * 1000;
    if (!t) return;
    if (x.a) a = x.a;
    const raw = attr ? (SIN(x.s) ? null : a ? a[attr] : null) : x.s;
    out.push({ t, v: nf(raw), s: x.s, a: x.a || a });
  });
  return out;
};

const valorEn = (pts, t) => {
  let r = null;
  for (let i = 0; i < pts.length && pts[i].t <= t; i += 1) r = pts[i];
  return r ? r.v : null;
};

const tramos = (pts, ini, fin) => {
  const out = [];
  let cur = null;
  let i = pts.findIndex((p) => p.t >= ini);
  if (i < 0) i = pts.length;
  const p0 = pts[i - 1];
  if (p0 && p0.v !== null) cur = [{ t: ini, v: p0.v }];
  for (; i < pts.length && pts[i].t <= fin; i += 1) {
    const p = pts[i];
    if (p.v === null) {
      if (cur) { cur.push({ t: p.t, v: cur[cur.length - 1].v }); out.push(cur); cur = null; }
    } else {
      if (!cur) cur = [];
      cur.push(p);
    }
  }
  if (cur) { cur.push({ t: fin, v: cur[cur.length - 1].v }); out.push(cur); }
  return out;
};

const graficaTiempo = ({ W, H, ini, fin, series, dec = 1, marcas = [], unidad = '' }) => {
  const padL = 40; const padR = 10; const top = 18; const bot = 22;
  const vis = series.filter((s) => !s.oculta);
  const vals = [0];
  vis.forEach((s) => tramos(s.puntos, ini, fin).forEach((tr) => tr.forEach((p) => vals.push(s.neg ? -p.v : p.v))));
  let ymax = Math.max(...vals);
  let ymin = Math.min(...vals);
  if (ymax - ymin < 1e-9) ymax = ymin + 1;
  const paso = pasoEje((ymax - ymin) / 3);
  ymax = Math.ceil(ymax / paso - 1e-9) * paso;
  ymin = Math.floor(ymin / paso + 1e-9) * paso;
  const X = (t) => padL + ((t - ini) / (fin - ini)) * (W - padL - padR);
  const Y = (v) => top + (1 - (v - ymin) / (ymax - ymin)) * (H - top - bot);
  const f1 = (n) => n.toFixed(1);
  let g = '';
  for (let v = ymin; v <= ymax + 1e-9; v += paso) {
    g += `<line class="gl${Math.abs(v) < 1e-9 ? ' cero' : ''}" x1="${padL}" x2="${W - padR}" y1="${f1(Y(v))}" y2="${f1(Y(v))}"></line>`
      + `<text x="${padL - 5}" y="${f1(Y(v) + 3.5)}" text-anchor="end">${fmt(Math.abs(v) < 1e-9 ? 0 : v, paso < 1 ? Math.max(dec, 1) : 0)}</text>`;
  }
  const horas = (fin - ini) / 3600e3;
  const pxH = (W - padL - padR) / horas;
  const cada = [0.5, 1, 2, 3, 4, 6, 12].find((c) => c * pxH >= 90) || 12;
  const ms = cada * 3600e3;
  const tz = new Date(ini).getTimezoneOffset() * 60e3;
  for (let t = Math.ceil((ini - tz) / ms) * ms + tz; t <= fin; t += ms) {
    const x = X(t);
    const anc = x > W - padR - 24 ? 'end' : x < padL + 24 ? 'start' : 'middle';
    g += `<line class="gt" x1="${f1(x)}" x2="${f1(x)}" y1="${top}" y2="${H - bot}"></line>`
      + `<text x="${f1(x)}" y="${H - 6}" text-anchor="${anc}">${HORA(new Date(t))}</text>`;
  }
  let cuerpo = '';
  vis.forEach((s) => {
    tramos(s.puntos, ini, fin).forEach((tr) => {
      const yv = (p) => f1(Y(s.neg ? -p.v : p.v));
      let d = `M ${f1(X(tr[0].t))} ${yv(tr[0])}`;
      for (let i = 1; i < tr.length; i += 1) {
        d += s.tipo === 'linea' ? ` L ${f1(X(tr[i].t))} ${yv(tr[i])}` : ` H ${f1(X(tr[i].t))} V ${yv(tr[i])}`;
      }
      if (s.tipo === 'area') {
        cuerpo += `<path d="${d} V ${f1(Y(0))} H ${f1(X(tr[0].t))} Z" fill="${s.color}" fill-opacity=".18" stroke="none"></path>`;
      }
      cuerpo += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.tipo === 'area' ? 1.4 : 2}"${s.dash ? ' stroke-dasharray="5 4"' : ''} stroke-linejoin="round"></path>`;
    });
  });
  const grupos = [];
  marcas.filter((m) => m.t >= ini && m.t <= fin).sort((a, b) => a.t - b.t).forEach((m) => {
    const x = X(m.t);
    const gr = grupos[grupos.length - 1];
    if (gr && x - gr.x < 26) gr.m.push(m); else grupos.push({ x, m: [m] });
  });
  const mk = grupos.map((gr) => {
    const lineas = gr.m.map((m) => `<line x1="${f1(X(m.t))}" x2="${f1(X(m.t))}" y1="${top}" y2="${H - bot}" stroke="${m.color}" stroke-opacity=".35" stroke-dasharray="2 3"></line>`).join('');
    const sim = gr.m.filter((m, i) => i === 0 || m.g !== gr.m[i - 1].g);
    const vis = sim.slice(0, 2);
    const txt = vis.map((m, i) => `<text x="${f1(gr.x)}" y="${top}" dy="${(0.9 + i * 1.1).toFixed(1)}em" text-anchor="middle" fill="${m.color}" class="mkt">${m.g}</text>`).join('')
      + (gr.m.length > vis.length ? `<text x="${f1(gr.x)}" y="${top}" dy="${(0.9 + vis.length * 1.1).toFixed(1)}em" text-anchor="middle" class="mkt">+${gr.m.length - vis.length}</text>` : '');
    return `<g class="mk">${lineas}${txt}</g>`;
  }).join('');
  if (unidad) {
    const der = grupos.some((gr) => gr.x < padL + 40);
    g += `<text x="${der ? W - padR - 4 : padL + 4}" y="${top}" dy="1em" text-anchor="${der ? 'end' : 'start'}" class="un">${esc(unidad)}</text>`;
  }
  return {
    html: `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${g}${cuerpo}${mk}<line class="cur" x1="-10" x2="-10" y1="${top}" y2="${H - bot}"></line></svg>`,
    esc: { ini, fin, padL, padR, W },
  };
};

const graficaBarras = ({ W, H, dias, color, dec = 1, unidad = '' }) => {
  const padL = 40; const padR = 8; const top = 18; const bot = 22;
  const vals = dias.map((x) => x.v).filter((v) => v !== null && v > 0);
  const paso = pasoEje(Math.max(...vals, 0.01) / 3);
  const ymax = Math.max(paso, Math.ceil(Math.max(...vals, 0) / paso - 1e-9) * paso);
  const Y = (v) => top + (1 - v / ymax) * (H - top - bot);
  const bw = (W - padL - padR) / dias.length;
  const f1 = (n) => n.toFixed(1);
  let g = '';
  for (let v = 0; v <= ymax + 1e-9; v += paso) {
    g += `<line class="gl${v === 0 ? ' cero' : ''}" x1="${padL}" x2="${W - padR}" y1="${f1(Y(v))}" y2="${f1(Y(v))}"></line>`
      + `<text x="${padL - 5}" y="${f1(Y(v) + 3.5)}" text-anchor="end">${fmt(v, paso < 1 ? 1 : 0)}</text>`;
  }
  if (unidad) g += `<text x="${padL + 4}" y="${top}" dy="1em" text-anchor="start" class="un">${esc(unidad)}</text>`;
  const cadaEt = Math.ceil(dias.length / Math.max(2, Math.floor((W - padL) / 96)));
  dias.forEach((x, i) => {
    const cx = padL + bw * (i + 0.5);
    if (x.v === null) {
      g += `<rect x="${f1(cx - bw * 0.3)}" y="${f1(top)}" width="${f1(bw * 0.6)}" height="${f1(H - top - bot)}" class="nodato"></rect>`;
    } else if (x.v > 0.005) {
      g += `<rect x="${f1(cx - bw * 0.34)}" y="${f1(Y(x.v))}" width="${f1(Math.max(2, bw * 0.68))}" height="${f1(Math.max(1, Y(0) - Y(x.v)))}" rx="${Math.min(4, bw * 0.2).toFixed(1)}" fill="${color}"></rect>`;
    } else {
      g += `<circle cx="${f1(cx)}" cy="${f1(Y(0) - 3)}" r="1.8" class="sincarga"></circle>`;
    }
    if ((dias.length - 1 - i) % cadaEt === 0) {
      const anc = cx > W - padR - 24 ? 'end' : cx < padL + 24 ? 'start' : 'middle';
      g += `<text x="${f1(cx)}" y="${H - 6}" text-anchor="${anc}">${x.d.getDate()}/${x.d.getMonth() + 1}</text>`;
    }
  });
  return {
    html: `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${g}<rect class="curb" x="${padL}" y="${top}" width="${f1(bw)}" height="${f1(H - top - bot)}" style="display:none"></rect></svg>`,
    esc: { padL, padR, W, n: dias.length, bw },
  };
};

const ACT_CLAVES = ['modo', 'ordenes', 'estado_wallbox', 'consigna', 'cerradura', 'ultima_orden', 'diagnostico',
  'sc_carga_rapida', 'sc_preparar_solar', 'sc_aplicar_manual', 'sc_pausar', 'sc_reanudar'];
const CONFIRMA_MAX = 360;
const CONFIRMA_ANTES = 15;
const TIPO_EV = {
  enviada: ['Orden enviada', C.red],
  aplicada: ['Aplicada en el Wallbox', C.coche],
  estado: ['Estado del Wallbox', C.casa],
  modo: ['Configuración', C.sol],
  script: ['Script', C.neutro],
  incidencia: ['Incidencia', C.mal],
};

const origenTxt = (x) => {
  if (x.context_user_id) return 'Una persona (panel o app de HA)';
  if (x.context_event_type === 'automation_triggered') return `Automatización «${x.context_name || x.context_entity_id || '—'}»`;
  if (x.context_event_type === 'script_started') return `Script «${x.context_name || x.context_entity_id || '—'}»`;
  if (x.context_domain && x.context_service) return `Servicio ${x.context_domain}.${x.context_service}`;
  return '';
};

async function leerActividad(hass, e, horas) {
  const fin = new Date();
  const ini = new Date(fin.getTime() - horas * 3600e3);
  const clave = {};
  ACT_CLAVES.forEach((k) => { if (e[k]) clave[e[k]] = k; });
  const ids = Object.keys(clave);
  if (!ids.length) return [];
  const [log, hist] = await Promise.all([
    hass.callWS({ type: 'logbook/get_events', start_time: ini.toISOString(), end_time: fin.toISOString(), entity_ids: ids }),
    e.ultima_orden
      ? hass.callWS({
        type: 'history/history_during_period', start_time: ini.toISOString(), end_time: fin.toISOString(),
        entity_ids: [e.ultima_orden], minimal_response: false, no_attributes: false, significant_changes_only: false,
      })
      : Promise.resolve({}),
  ]);
  const attrOrden = {};
  ((hist && hist[e.ultima_orden]) || []).forEach((x) => { if (x.a) attrOrden[x.s] = x.a; });
  const prev = {};
  const evs = [];
  const vistas = new Set();
  (Array.isArray(log) ? log : []).slice().sort((a, b) => a.when - b.when).forEach((x) => {
    const k = clave[x.entity_id];
    if (!k) return;
    const t = x.when * 1000;
    if (t < ini.getTime()) return;
    const s = x.state;
    const antes = prev[k];
    if (s !== undefined) prev[k] = s;
    let ev = null;
    const org = origenTxt(x);
    if (SIN(s) && k !== 'ultima_orden' && !k.startsWith('sc_')) {
      ev = { tipo: 'incidencia', icon: 'mdi:lan-disconnect', titulo: `Sin datos: ${x.name || k}`, final: 'No disponible' };
    } else if (k === 'modo') {
      const m = MODOS.find((z) => z.k === s);
      ev = { tipo: 'modo', icon: m ? m.icon : 'mdi:swap-horizontal', titulo: `Modo: ${s}`, final: antes ? `antes ${antes}` : '' };
    } else if (k === 'ordenes') {
      ev = s === 'on'
        ? { tipo: 'modo', icon: 'mdi:shield-check-outline', titulo: 'Órdenes al Wallbox permitidas', final: 'Gestor activo' }
        : { tipo: 'modo', icon: 'mdi:eye-outline', titulo: 'Órdenes desactivadas', final: 'Observación' };
    } else if (k === 'estado_wallbox') {
      const txt = WB_ES[s] || s;
      let titulo = `Wallbox: ${txt}`;
      let icon = 'mdi:ev-station';
      if (s === 'Charging') { titulo = 'Carga iniciada'; icon = 'mdi:play-circle-outline'; }
      else if (antes === 'Charging') { titulo = `Carga detenida · ${txt}`; icon = 'mdi:stop-circle-outline'; }
      else if (s === 'Error') icon = 'mdi:alert-octagon-outline';
      ev = { tipo: s === 'Error' ? 'incidencia' : 'estado', icon, titulo, final: `Informa el Wallbox: ${txt}` };
    } else if (k === 'consigna') {
      const v = nf(s);
      const a0 = nf(antes);
      ev = {
        tipo: 'aplicada', icon: a0 !== null && v !== null && v < a0 ? 'mdi:arrow-down-bold-circle-outline' : 'mdi:arrow-up-bold-circle-outline',
        titulo: `Consigna ${v !== null ? Math.round(v) : s} A`, final: a0 !== null ? `antes ${Math.round(a0)} A` : '', v,
      };
    } else if (k === 'cerradura') {
      ev = s === 'locked'
        ? { tipo: 'aplicada', icon: 'mdi:lock-outline', titulo: 'Cargador bloqueado', final: 'Bloqueado' }
        : s === 'unlocked'
          ? { tipo: 'aplicada', icon: 'mdi:lock-open-variant-outline', titulo: 'Cargador desbloqueado', final: 'Desbloqueado' }
          : null;
    } else if (k === 'ultima_orden') {
      const tO = fecha(s);
      if (SIN(s) || vistas.has(s) || !tO || Math.abs(t - tO.getTime()) > 60e3) return;
      vistas.add(s);
      const a = attrOrden[s] || {};
      const acc = String(a.accion || '');
      const [oi, , ot] = ORDEN[acc] || ['mdi:send-outline', C.neutro, acc || 'Orden'];
      ev = {
        tipo: 'enviada', icon: oi, titulo: `${ot}${a.amperios && acc !== 'parar' ? ` · ${a.amperios} A` : ''}`,
        final: a.origen === 'red' ? 'por la compra máxima de red' : '', accion: acc, amperios: nf(a.amperios),
        previo: a.wallbox_previo || null, resultado: a.resultado || null, seg: nf(a.confirmada_s),
      };
    } else if (k === 'diagnostico') {
      ev = s === 'OK'
        ? { tipo: 'estado', icon: 'mdi:check-circle-outline', titulo: 'Fuentes de datos: OK', final: 'Recuperado' }
        : { tipo: 'incidencia', icon: 'mdi:alert-circle-outline', titulo: 'Fallo en las fuentes de datos', final: s };
    } else if (k.startsWith('sc_')) {
      if (s === 'off') return;
      const ult = evs[evs.length - 1];
      if (ult && ult.k === k && t - ult.t < 3000) return;
      ev = { tipo: 'script', icon: 'mdi:script-text-play-outline', titulo: `Script: ${x.name || k}`, final: x.message || 'ejecutado' };
    }
    if (!ev) return;
    ev.t = t;
    ev.k = k;
    ev.origen = org || (['estado_wallbox', 'consigna', 'cerradura'].includes(k) ? 'Leído de la nube Wallbox' : '');
    evs.push(ev);
  });
  const grupo = (a) => (a === 'consigna' ? 'c' : a === 'cargar' || a === 'parar' ? 'm' : a);
  evs.forEach((ev, i) => {
    if (ev.tipo !== 'enviada') return;
    const sig = evs.find((z, j) => j > i && z.tipo === 'enviada' && grupo(z.accion) === grupo(ev.accion));
    const lim = Math.min(ev.t + CONFIRMA_MAX * 1000, sig ? sig.t : Infinity);
    const enVentana = (z, j) => j !== i && z.t >= ev.t - CONFIRMA_ANTES * 1000 && z.t <= lim;
    const servidor = {
      confirmada: ['ok', `Confirmada por el Wallbox${ev.seg !== null ? ` a los ${Math.max(1, Math.round(ev.seg))} s` : ''}`],
      ya_aplicada: ['ok', 'Ya estaba así: el Wallbox no tenía que cambiar'],
      aplicada_sin_carga: ['parcial', 'Aplicada, pero el coche no pide carga (lleno o con su programación)'],
      sin_confirmar: ['no', 'Sin confirmación del Wallbox en 6 min'],
    }[ev.resultado];
    if (servidor) { ev.conf = { c: servidor[0], txt: servidor[1] }; return; }
    if (ev.accion === 'parar' && ev.previo && ev.previo !== 'Charging') {
      ev.conf = { c: 'ok', txt: `Ya no cargaba (${WB_ES[ev.previo] || ev.previo})` }; return;
    }
    const ok = evs.find((z, j) => enVentana(z, j) && (
      (ev.accion === 'cargar' && z.k === 'estado_wallbox' && z.titulo === 'Carga iniciada')
      || (ev.accion === 'parar' && z.k === 'estado_wallbox' && z.titulo.startsWith('Carga detenida'))
      || (ev.accion === 'parar' && z.k === 'estado_wallbox' && /^Wallbox: (En pausa|Esperando al coche|Programada)/.test(z.titulo))
      || (ev.accion === 'consigna' && z.k === 'consigna' && ev.amperios !== null && z.v === ev.amperios)
      || (ev.accion === 'bloquear' && z.titulo === 'Cargador bloqueado')
      || (ev.accion === 'desbloquear' && z.titulo === 'Cargador desbloqueado')));
    const parcial = !ok && ev.accion === 'cargar' && evs.find((z, j) => enVentana(z, j) && (
      z.titulo === 'Cargador desbloqueado' || (z.k === 'estado_wallbox' && /Esperando al coche|Programada/.test(z.titulo))));
    if (ok) ev.conf = { c: 'ok', txt: `Confirmada por el Wallbox a los ${Math.max(1, Math.round((ok.t - ev.t) / 1000))} s` };
    else if (parcial) ev.conf = { c: 'parcial', txt: 'Aplicada (desbloqueado o en espera), pero el coche no ha empezado a cargar' };
    else if (sig && sig.t < ev.t + CONFIRMA_MAX * 1000) ev.conf = { c: 'pend', txt: 'Sustituida por una orden posterior antes de confirmarse' };
    else if (Date.now() < lim) ev.conf = { c: 'pend', txt: 'Pendiente de confirmar (la nube tarda hasta 90 s)' };
    else if (['cargar', 'parar', 'consigna', 'bloquear', 'desbloquear'].includes(ev.accion)) ev.conf = { c: 'no', txt: 'Sin confirmación del Wallbox en 6 min' };
  });
  return evs.reverse();
}

const htmlActividad = (evs, { limite, tipos }) => {
  const lista = evs.filter((ev) => !tipos || tipos.includes(ev.tipo));
  if (!lista.length) return '<div class="vacio">Sin actividad en el periodo.</div>';
  let dia = '';
  return lista.slice(0, limite).map((ev) => {
    const d = new Date(ev.t);
    const nd = nombreDia(d);
    const cab = nd !== dia ? `<div class="tl-dia">${esc(nd)}</div>` : '';
    dia = nd;
    const [tt, tc] = TIPO_EV[ev.tipo] || ['', C.neutro];
    const conf = ev.conf ? `<span class="cf ${ev.conf.c}">${esc(ev.conf.txt)}</span>` : '';
    return `${cab}<div class="tl" style="--c:${tc}">
      <span class="tl-h">${HORA(d)}</span>
      <span class="tl-i"><ha-icon icon="${ev.icon}"></ha-icon></span>
      <div class="tl-t"><div class="tl-1"><b>${esc(ev.titulo)}</b><span class="tl-k">${esc(tt)}</span></div>
        ${ev.final ? `<div class="tl-2">${esc(ev.final)}</div>` : ''}
        ${ev.origen ? `<div class="tl-2 o">${esc(ev.origen)}</div>` : ''}${conf}</div>
    </div>`;
  }).join('') + (lista.length > limite ? `<div class="tl-mas">${lista.length - limite} eventos más antiguos</div>` : '');
};

class LcBase extends HTMLElement {
  static getStubConfig() {
    return { entities: {} };
  }

  setConfig(config) {
    if (!config || typeof config !== 'object' || !config.entities || typeof config.entities !== 'object') {
      throw new Error('HA Energy Cargador: falta «entities»');
    }
    this._config = config;
    this._e = { ...config.entities };
    this._refs = null;
    if (!this.shadowRoot) {
      this.attachShadow({ mode: 'open' });
      const r = this.shadowRoot;
      r.innerHTML = `<style>${CSS}${CSS2}</style><ha-card><div class="raiz"></div></ha-card><dialog class="dlg"></dialog>`;
      this._raiz = r.querySelector('.raiz');
      this._dlg = r.querySelector('dialog');
      this._dlg.addEventListener('cancel', (ev) => { ev.preventDefault(); this._cerrar(); });
      r.addEventListener('click', (ev) => this._clic(ev));
      r.addEventListener('keydown', (ev) => {
        const t = ev.composedPath()[0];
        if (t && t.tagName === 'INPUT') { if (ev.key === 'Enter') t.blur(); return; }
        if ((ev.key === 'Enter' || ev.key === ' ') && t && t.tagName !== 'BUTTON' && t.tagName !== 'SUMMARY') this._clic(ev);
      });
      r.addEventListener('pointerdown', () => { this._dedo = true; });
      const suelta = () => { this._dedo = false; if (this._debe) setTimeout(() => this._pedir(), 60); };
      r.addEventListener('pointerup', suelta);
      r.addEventListener('pointercancel', suelta);
      this._iniciar(r);
    }
    this._slots = null;
    this._render();
  }

  set hass(hass) {
    const primera = !this._hass;
    this._hass = hass;
    if (primera) this._primera();
    const refs = Object.values(this._e).map((id) => hass.states[id]);
    if (this._refs && refs.length === this._refs.length && refs.every((x, i) => x === this._refs[i])) return;
    this._refs = refs;
    this._pedir();
  }

  connectedCallback() {
    clearInterval(this._timer);
    this._timer = setInterval(() => this._latido(), 15000);
    if (this._hass) this._primera();
  }

  disconnectedCallback() {
    clearInterval(this._timer);
    this._parar();
  }

  getGridOptions() {
    return { columns: 'full' };
  }

  _iniciar() {}

  _primera() {}

  _latido() { this._pedir(); }

  _parar() {}

  _pedir() {
    if (this._dedo || this._espera) { this._debe = true; return; }
    this._render();
    this._espera = setTimeout(() => { this._espera = null; if (this._debe) this._pedir(); }, 1500);
  }

  _st(k) { const id = this._e[k]; return id && this._hass ? this._hass.states[id] : undefined; }

  _v(k) { const s = this._st(k); return s && !SIN(s.state) ? s.state : null; }

  _n(k) { return nf(this._v(k)); }

  _a(k, attr) { const s = this._st(k); return s ? s.attributes[attr] : undefined; }

  _tap(key) { return key && this._e[key] ? ` data-more="${esc(key)}" role="button" tabindex="0"` : ''; }

  _nombre(k, def) {
    const s = this._st(k);
    return (s && s.attributes.friendly_name) || def || k;
  }

  _clic(ev) {
    const el = ev.composedPath().find((n) => n.dataset && (n.dataset.more || n.dataset.act));
    if (!el || el.dataset.act === 'caja') return;
    if (el.dataset.more) {
      ev.preventDefault();
      const entityId = this._e[el.dataset.more];
      if (entityId) this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId }, bubbles: true, composed: true }));
      return;
    }
    const act = el.dataset.act;
    if (act === 'si') { ev.preventDefault(); this._aceptar(); return; }
    if (act === 'no') { ev.preventDefault(); this._cerrar(); return; }
    this._accion(act, el, ev);
  }

  _accion() {}

  _abrir(c) {
    this._confirm = c;
    this._dlg.innerHTML = `<div class="velo" data-act="no"></div>
      <div class="caja" data-act="caja" style="--c:${c.color}" aria-label="${esc(c.titulo)}">
        <div class="dt">${c.icon ? `<span class="phi" style="--c:${c.color}"><ha-icon icon="${c.icon}"></ha-icon></span>` : ''}${esc(c.titulo)}</div>
        <div class="dx">${esc(c.texto)}</div>
        <div class="db"><button class="no" data-act="no">Cancelar</button><button class="si" data-act="si">${esc(c.boton)}</button></div>
      </div>`;
    if (!this._dlg.open) this._dlg.showModal();
    const b = this._dlg.querySelector('[data-act="si"]');
    if (b) b.focus();
  }

  _cerrar() {
    this._confirm = null;
    if (this._dlg.open) this._dlg.close();
    this._dlg.innerHTML = '';
  }

  _aceptar() {
    const c = this._confirm;
    this._cerrar();
    if (c && c.ejecutar) c.ejecutar();
  }

  _aviso(k, tipo, txt, ms = 6000) {
    this._fb = this._fb || {};
    this._fb[k] = { tipo, txt };
    clearTimeout((this._fbT = this._fbT || {})[k]);
    if (ms) this._fbT[k] = setTimeout(() => { delete this._fb[k]; this._pedir(); }, ms);
    this._pedir();
  }

  _fbHtml(k) {
    const f = this._fb && this._fb[k];
    if (!f) return '';
    const [c, i] = f.tipo === 'ok' ? [C.casa, 'mdi:check-circle-outline'] : f.tipo === 'error' ? [C.mal, 'mdi:alert-circle-outline'] : [C.red, 'mdi:timer-sand'];
    return `<div class="fb" style="--c:${c}"><ha-icon icon="${i}"></ha-icon>${esc(f.txt)}</div>`;
  }

  _servicio(k, dominio, servicio, datos, txtOk) {
    this._aviso(k, 'pend', 'Enviando…', 0);
    return this._hass.callService(dominio, servicio, datos)
      .then(() => this._aviso(k, 'ok', txtOk || 'Hecho'))
      .catch((err) => this._aviso(k, 'error', `No se pudo: ${err && err.message ? err.message : 'error desconocido'}`, 12000));
  }

  _render() {
    this._debe = false;
    if (!this._raiz) return;
    if (!this._hass || !this._config) { this._slots = null; this._raiz.innerHTML = '<div class="vacio">Cargando…</div>'; return; }
    let bloques;
    try {
      bloques = this._bloques();
    } catch (err) {
      this._slots = null;
      this._raiz.innerHTML = `<section class="p"><div class="vacio">HA Energy Cargador: error al pintar (${esc(err.message)}).</div></section>`;
      return;
    }
    if (!this._slots) {
      this._raiz.innerHTML = `<div class="rej ${this._rejilla()}">${bloques.map(([k]) => `<div class="slot2 a-${k}" data-k="${k}"></div>`).join('')}</div>`;
      this._slots = {};
      this._html = {};
      this._raiz.querySelectorAll('.slot2').forEach((n) => { this._slots[n.dataset.k] = n; });
      this._montado();
    }
    const foco = this.shadowRoot.activeElement;
    bloques.forEach(([k, h]) => {
      const slot = this._slots[k];
      if (!slot || this._html[k] === h) return;
      if (foco && foco.tagName === 'INPUT' && slot.contains(foco)) { this._debe = true; return; }
      slot.innerHTML = h;
      this._html[k] = h;
    });
    this._pintado();
  }

  _montado() {}

  _pintado() {}
}

class HaEnergyEvChargerGraficasCard extends LcBase {
  _iniciar(r) {
    this._h = 12;
    this._dias = 30;
    this._oculto = new Set();
    this._filtro = 'todo';
    this._limite = 40;
    this._anchos = {};
    this._ro = new ResizeObserver((lista) => {
      let cambio = false;
      lista.forEach((x) => {
        const k = x.target.dataset.k;
        const w = Math.floor(x.contentRect.width);
        if (w > 0 && this._anchos[k] !== w) { this._anchos[k] = w; cambio = true; }
      });
      if (cambio) this._pedir();
    });
    r.addEventListener('pointermove', (ev) => this._mover(ev));
    r.addEventListener('pointerleave', () => this._salir(), true);
    r.addEventListener('pointerout', (ev) => { if (!ev.relatedTarget) this._salir(); });
  }

  _montado() {
    this._ro.disconnect();
    Object.values(this._slots).forEach((s) => this._ro.observe(s));
  }

  getCardSize() { return 20; }

  _primera() { this._leerTodo(); }

  _latido() {
    this._tick = (this._tick || 0) + 1;
    if (this._tick % 8 === 0) this._leer12();
    if (this._tick % 8 === 4) this._leerLog();
    if (this._tick % 120 === 0) this._leer30();
    this._pedir();
  }

  _leerTodo() { this._leer12(); this._leer30(); this._leerLog(); }

  async _leer12() {
    if (!this._hass || this._l12) return;
    this._l12 = true;
    try {
      const fin = Date.now();
      const ini = fin - 12 * 3600e3;
      const rango = { start_time: new Date(ini).toISOString(), end_time: new Date(fin).toISOString(), significant_changes_only: false };
      const sinAttr = ['red_compra_1min', 'red_venta_1min', 'potencia', 'excedente_1min', 'consigna'].filter((k) => this._e[k]);
      const conAttr = ['objetivo', 'ultima_orden'].filter((k) => this._e[k]);
      const [a, b] = await Promise.all([
        sinAttr.length ? this._hass.callWS({ type: 'history/history_during_period', ...rango, entity_ids: sinAttr.map((k) => this._e[k]), minimal_response: true, no_attributes: true }) : {},
        conAttr.length ? this._hass.callWS({ type: 'history/history_during_period', ...rango, entity_ids: conAttr.map((k) => this._e[k]), minimal_response: false, no_attributes: false }) : {},
      ]);
      const d = { ini, fin };
      sinAttr.forEach((k) => { d[k] = serieHist(a[this._e[k]]); });
      if (this._e.objetivo) {
        d.objetivo = serieHist(b[this._e.objetivo]);
        d.nec6 = serieHist(b[this._e.objetivo], 'potencia_minima_kw');
      }
      if (this._e.ultima_orden) {
        d.ordenes = (b[this._e.ultima_orden] || []).filter((x) => x.a && fecha(x.s) && fecha(x.s).getTime() >= ini)
          .map((x) => ({ t: fecha(x.s).getTime(), accion: String(x.a.accion || ''), amperios: nf(x.a.amperios), origen: x.a.origen || '' }));
      }
      this._d12 = d;
      this._e12 = null;
    } catch (err) {
      this._e12 = err && err.message ? err.message : 'error';
    } finally {
      this._l12 = false;
      this._pedir();
    }
  }

  async _leer30() {
    if (!this._hass || this._l30 || !(this._e.energia_anadida || this._e.coste_wallbox)) return;
    this._l30 = true;
    try {
      const hoy = new Date();
      const ini = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 29);
      const ids = ['energia_anadida', 'coste_wallbox'].filter((k) => this._e[k]);
      const r = await this._hass.callWS({
        type: 'recorder/statistics_during_period', start_time: ini.toISOString(), end_time: hoy.toISOString(),
        statistic_ids: ids.map((k) => this._e[k]), period: 'day', types: ['change'],
      });
      const dias = [];
      for (let i = 0; i < 30; i += 1) dias.push({ d: new Date(ini.getFullYear(), ini.getMonth(), ini.getDate() + i), energia_anadida: null, coste_wallbox: null });
      ids.forEach((k) => {
        ((r && r[this._e[k]]) || []).forEach((x) => {
          const t = typeof x.start === 'number' ? x.start : Date.parse(x.start);
          const d = new Date(t);
          const dia = dias.find((z) => mismoDia(z.d, d));
          if (dia && Number.isFinite(x.change)) dia[k] = x.change;
        });
      });
      this._d30 = dias;
      this._e30 = null;
    } catch (err) {
      this._e30 = err && err.message ? err.message : 'error';
    } finally {
      this._l30 = false;
      this._pedir();
    }
  }

  async _leerLog() {
    if (!this._hass || this._lLog) return;
    this._lLog = true;
    try {
      this._log = await leerActividad(this._hass, this._e, 48);
      this._logT = Date.now();
      this._eLog = null;
    } catch (err) {
      this._eLog = err && err.message ? err.message : 'error';
    } finally {
      this._lLog = false;
      this._pedir();
    }
  }

  _accion(act, el) {
    if (act === 'h') { this._h = Number(el.dataset.arg); this._pedir(); }
    else if (act === 'dias') { this._dias = Number(el.dataset.arg); this._pedir(); }
    else if (act === 'serie') {
      const k = el.dataset.arg;
      if (this._oculto.has(k)) this._oculto.delete(k); else this._oculto.add(k);
      this._pedir();
    } else if (act === 'filtro') { this._filtro = el.dataset.arg; this._limite = 40; this._pedir(); }
    else if (act === 'mas') { this._limite += 60; this._pedir(); }
    else if (act === 'recargar') this._leerTodo();
  }

  _rejilla() { return 'r-graf'; }

  _bloques() {
    return [['h12', this._b12()], ['d30', this._b30()], ['log', this._bLog()]];
  }

  _selector(act, valores, actual, fmtTxt) {
    return `<div class="seg" role="tablist">${valores.map((v) => `<button role="tab" aria-selected="${v === actual}" class="${v === actual ? 'on' : ''}" data-act="${act}" data-arg="${v}">${fmtTxt(v)}</button>`).join('')}</div>`;
  }

  _leyenda(series) {
    return `<div class="ley2">${series.map((s) => `<button class="ls${this._oculto.has(s.k) ? ' off' : ''}" data-act="serie" data-arg="${s.k}" style="--c:${s.color}" aria-pressed="${!this._oculto.has(s.k)}">
      <i class="${s.dash ? 'dash' : s.tipo === 'area' ? 'area' : ''}"></i>${esc(s.nombre)}</button>`).join('')}</div>`;
  }

  _b12() {
    const d = this._d12;
    const cab = `<div class="ph"><span class="phi" style="--c:${C.red}"><ha-icon icon="mdi:chart-timeline-variant"></ha-icon></span><h2>Últimas ${this._h} horas</h2>
      ${this._selector('h', [3, 6, 12], this._h, (v) => `${v} h`)}
      <button class="ref" data-act="recargar" aria-label="Actualizar"><ha-icon icon="mdi:refresh"></ha-icon></button></div>`;
    if (!d) return `<section class="p">${cab}<div class="vacio">${this._e12 ? `No se pudo leer el historial: ${esc(this._e12)}` : 'Leyendo el historial…'}</div></section>`;
    const W = Math.max(260, (this._anchos.h12 || 700) - 34);
    const fin = d.fin;
    const ini = fin - this._h * 3600e3;
    const oc = (k) => this._oculto.has(k);
    const sRed = [
      { k: 'compra', nombre: 'Compra de red', color: C.red, tipo: 'area', puntos: d.red_compra_1min || [], oculta: oc('compra') },
      { k: 'venta', nombre: 'Venta a la red (hacia abajo)', color: C.venta, tipo: 'area', puntos: d.red_venta_1min || [], neg: true, oculta: oc('venta') },
    ];
    const sCoche = [
      { k: 'exc', nombre: 'Excedente solar (media 2 min)', color: C.sol, tipo: 'area', puntos: d.excedente_1min || [], oculta: oc('exc') },
      { k: 'nec', nombre: 'Necesario para 6 A', color: C.mal, tipo: 'escalon', dash: true, puntos: d.nec6 || [], oculta: oc('nec') },
      { k: 'coche', nombre: 'Coche (Wallbox, medida)', color: C.coche, tipo: 'escalon', puntos: d.potencia || [], oculta: oc('coche') },
    ];
    const sA = [
      { k: 'obj', nombre: 'Objetivo del gestor', color: C.red, tipo: 'escalon', dash: true, puntos: d.objetivo || [], oculta: oc('obj') },
      { k: 'cons', nombre: 'Consigna aplicada', color: C.coche, tipo: 'escalon', puntos: d.consigna || [], oculta: oc('cons') },
    ];
    const marcas = (d.ordenes || []).map((o) => {
      const prevA = valorEn(d.consigna || [], o.t - 1000);
      if (o.accion === 'cargar') return { t: o.t, g: '▶', color: C.casa };
      if (o.accion === 'parar') return { t: o.t, g: '■', color: C.mal };
      if (o.accion === 'consigna') return { t: o.t, g: prevA !== null && o.amperios !== null && o.amperios < prevA ? '▼' : '▲', color: C.red };
      if (o.accion === 'bloquear' || o.accion === 'desbloquear') return { t: o.t, g: '●', color: C.neutro };
      return null;
    }).filter(Boolean);
    const compact = W < 520;
    const H = compact ? 150 : 175;
    const gR = graficaTiempo({ W, H, ini, fin, series: sRed, dec: 1, unidad: 'kW' });
    const gC = graficaTiempo({ W, H, ini, fin, series: sCoche, dec: 1, unidad: 'kW' });
    const gA = graficaTiempo({ W, H: compact ? 130 : 150, ini, fin, series: sA, dec: 0, unidad: 'A', marcas });
    this._esc = { red: { ...gR.esc, series: sRed }, coche: { ...gC.esc, series: sCoche }, amp: { ...gA.esc, series: sA } };

    const enVentana = (pts) => {
      const out = [];
      tramos(pts || [], ini, fin).forEach((tr) => tr.forEach((p) => out.push(p.v)));
      return out;
    };
    const pico = (pts) => { const v = enVentana(pts); return v.length ? Math.max(...v) : null; };
    const tiempo = (pts, cond) => {
      let s = 0;
      tramos(pts || [], ini, fin).forEach((tr) => { for (let i = 0; i < tr.length - 1; i += 1) if (cond(tr[i].v)) s += tr[i + 1].t - tr[i].t; });
      return s / 60000;
    };
    const nOrd = (d.ordenes || []).filter((o) => o.t >= ini).length;
    const kpi = (v, l, c = '') => `<div class="k"><div class="kv"${c ? ` style="color:${c}"` : ''}>${v}</div><div class="kl">${l}</div></div>`;
    const u = (x, un) => (x !== null ? `${fmt(x, 2)}<small> ${un}</small>` : '—');
    const tc = tiempo(d.potencia, (v) => v >= 0.05);
    const tCompra = tiempo(d.red_compra_1min, (v) => v >= 0.05);
    const tVenta = tiempo(d.red_venta_1min, (v) => v >= 0.05);
    const kpis = `<div class="kgrid kp">
      ${kpi(u(pico(d.red_compra_1min), 'kW'), `Pico de compra · ${dur(Math.round(tCompra))} comprando`, C.red)}
      ${kpi(u(pico(d.red_venta_1min), 'kW'), `Pico de venta · ${dur(Math.round(tVenta))} vendiendo`, C.venta)}
      ${kpi(u(pico(d.potencia), 'kW'), `Máximo del coche · ${dur(Math.round(tc))} cargando`, C.coche)}
      ${kpi(`${nOrd}`, 'Órdenes del gestor')}
    </div>`;
    const caja = (key, titulo, sub, g, series, extra = '') => `<div class="gbloque">
        <div class="gtit"><b>${titulo}</b><span>${sub}</span></div>
        ${this._leyenda(series)}${extra}
        <div class="gw" data-g="${key}">${g.html}<div class="tt"></div></div>
      </div>`;
    const marcasLey = marcas.length ? '<div class="mley">▲ sube · ▼ baja · ▶ arranca · ■ para · ● bloqueo: órdenes del gestor</div>' : '';
    return `<section class="p">${cab}
      ${kpis}
      ${caja('red', 'Compra y venta de red', 'Medido por el inversor · copia de 1 min', gR, sRed)}
      ${caja('coche', 'Coche frente al excedente solar', 'Coche: Wallbox (medido) · excedente: calculado por HA', gC, sCoche)}
      ${caja('amp', 'Corriente: objetivo frente a consigna', 'Objetivo: cálculo del gestor · consigna: la que tiene el Wallbox', gA, sA, marcasLey)}
      <div class="pie">Datos del historial de HA (se guardan ${esc(String(this._config.dias_historial || 10))} días), leídos a las ${HORA(new Date(d.fin))}; se actualizan cada 2 min. Toca o pasa el ratón por una gráfica para ver los valores exactos.</div>
    </section>`;
  }

  _b30() {
    const cab = `<div class="ph"><span class="phi" style="--c:${C.coche}"><ha-icon icon="mdi:calendar-month-outline"></ha-icon></span><h2>Últimos ${this._dias} días</h2>
      ${this._selector('dias', [7, 14, 30], this._dias, (v) => `${v} d`)}</div>`;
    if (!this._d30) return `<section class="p">${cab}<div class="vacio">${this._e30 ? `No se pudieron leer las estadísticas: ${esc(this._e30)}` : 'Leyendo las estadísticas…'}</div></section>`;
    const dias = this._d30.slice(30 - this._dias);
    const W = Math.max(240, (this._anchos.d30 || 700) - 34);
    const dosCol = W >= 640;
    const Wg = dosCol ? Math.floor((W - 16) / 2) : W;
    const unC = (() => { const x = this._a('coste_wallbox', 'unit_of_measurement') || '€'; return x === 'EUR' ? '€' : x; })();
    const de = (k) => dias.map((x) => ({ d: x.d, v: x[k] }));
    const suma = (k) => dias.reduce((s, x) => (x[k] !== null && x[k] > 0 ? s + x[k] : s), 0);
    const conDato = (k) => dias.filter((x) => x[k] !== null).length;
    const anom = dias.filter((x) => (x.energia_anadida !== null && x.energia_anadida < -0.01) || (x.coste_wallbox !== null && x.coste_wallbox < -0.01)).length;
    const eT = suma('energia_anadida');
    const cT = suma('coste_wallbox');
    const nE = conDato('energia_anadida');
    const conCarga = dias.filter((x) => x.energia_anadida !== null && x.energia_anadida > 0.05).length;
    const sinCarga = dias.filter((x) => x.energia_anadida !== null && x.energia_anadida <= 0.05).length;
    const sinDatos = dias.length - nE;
    const costeFiable = !(eT > 1 && cT < 0.005);
    const gE = graficaBarras({ W: Wg, H: 170, dias: de('energia_anadida'), color: C.coche, unidad: 'kWh' });
    const gK = graficaBarras({ W: Wg, H: 170, dias: costeFiable ? de('coste_wallbox') : dias.map((x) => ({ d: x.d, v: null })), color: C_COSTE, unidad: unC });
    this._esc30 = { e: { ...gE.esc, dias }, k: { ...gK.esc, dias }, un: unC };
    const kpi = (v, l, c = '') => `<div class="k"><div class="kv"${c ? ` style="color:${c}"` : ''}>${v}</div><div class="kl">${l}</div></div>`;
    const kpis = `<div class="kgrid kp">
      ${kpi(nE ? `${fmt(eT, 1)}<small> kWh</small>` : '—', 'Energía cargada en el periodo', C.coche)}
      ${kpi(nE ? `${fmt(eT / nE, 1)}<small> kWh</small>` : '—', `Media diaria · ${conCarga ? `${fmt(eT / conCarga, 1)} kWh por día con carga` : 'sin cargas'}`)}
      ${kpi(this._e.coste_wallbox && costeFiable ? `${fmt(cT, 2)}<small> ${esc(unC)}</small>` : '—', costeFiable ? `Coste en el periodo · media ${conDato('coste_wallbox') ? fmt(cT / conDato('coste_wallbox'), 2) : '—'} ${esc(unC)}/día` : 'Coste: la app Wallbox no lo calcula (no disponible)', C_COSTE)}
      ${kpi(`${conCarga}<small> / ${dias.length}</small>`, `Días con carga · ${sinCarga} sin carga${sinDatos ? ` · ${sinDatos} sin datos` : ''}`)}
    </div>`;
    const caja = (key, titulo, sub, g) => `<div class="gbloque"><div class="gtit"><b>${titulo}</b><span>${sub}</span></div>
      <div class="gw" data-g="${key}">${g.html}<div class="tt"></div></div></div>`;
    return `<section class="p">${cab}${kpis}
      <div class="g2${dosCol ? ' dos' : ''}">
        ${caja('e30', 'Energía cargada por día', 'Contador del Wallbox (energía añadida)', gE)}
        ${caja('k30', 'Coste por día', 'Coste que calcula la app Wallbox', gK)}
      </div>
      ${!costeFiable ? `<div class="nota" style="--c:${C.aviso}"><ha-icon icon="mdi:alert-outline"></ha-icon>El Wallbox registra energía pero su coste sale 0 (aunque tiene precio configurado): es un coste no disponible, no un coste real de 0 €. El coste calculado por HA está en la pestaña Cargador.</div>` : ''}
      ${anom ? `<div class="nota" style="--c:${C.aviso}"><ha-icon icon="mdi:alert-outline"></ha-icon>${anom} día(s) con un cambio negativo del contador (reinicio): no se suman.</div>` : ''}
      <div class="pie">Estadísticas diarias de HA (se conservan sin límite). Barra gris clara: día sin datos registrados; punto: día sin carga. Solo datos del Wallbox; el reparto sol/red y el coste de HA están en la pestaña Cargador.</div>
    </section>`;
  }

  _bLog() {
    const filtros = [['todo', 'Todo'], ['ordenes', 'Órdenes'], ['estado', 'Estados'], ['modo', 'Modo'], ['incidencia', 'Incidencias']];
    const tipos = { todo: null, ordenes: ['enviada', 'aplicada', 'script'], estado: ['estado'], modo: ['modo'], incidencia: ['incidencia'] }[this._filtro];
    const cab = `<div class="ph"><span class="phi" style="--c:${C.neutro}"><ha-icon icon="mdi:timeline-clock-outline"></ha-icon></span><h2>Actividad · 48 h</h2></div>
      <div class="seg chips">${filtros.map(([k, t]) => `<button class="${k === this._filtro ? 'on' : ''}" data-act="filtro" data-arg="${k}">${t}</button>`).join('')}</div>`;
    let cuerpo;
    if (!this._log) cuerpo = `<div class="vacio">${this._eLog ? `No se pudo leer el registro: ${esc(this._eLog)}` : 'Leyendo el registro…'}</div>`;
    else {
      cuerpo = `<div class="tlw">${htmlActividad(this._log, { limite: this._limite, tipos })}</div>`
        + (this._log.filter((ev) => !tipos || tipos.includes(ev.tipo)).length > this._limite ? '<button class="mas" data-act="mas">Ver más</button>' : '');
    }
    return `<section class="p">${cab}${cuerpo}
      <div class="pie"><b>Orden enviada</b>: la registra el gestor o un script. <b>Aplicada</b>: la nube Wallbox ya muestra el cambio. <b>Estado</b>: lo que informa el Wallbox. Una orden solo cuenta como confirmada si el Wallbox refleja el cambio en 6 min.</div>
    </section>`;
  }

  _mover(ev) {
    const gw = ev.composedPath().find((n) => n.classList && n.classList.contains('gw'));
    if (!gw) { this._salir(); return; }
    const svg = gw.querySelector('svg');
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const k = gw.dataset.g;
    if (k === 'e30' || k === 'k30') { this._moverBarras(gw, k, x); return; }
    const e = this._esc && this._esc[k];
    if (!e) return;
    const t = e.ini + ((x - e.padL) / (e.W - e.padL - e.padR)) * (e.fin - e.ini);
    if (t < e.ini || t > e.fin) { this._salir(); return; }
    const X = (tt) => e.padL + ((tt - e.ini) / (e.fin - e.ini)) * (e.W - e.padL - e.padR);
    this.shadowRoot.querySelectorAll('.gw[data-g="red"], .gw[data-g="coche"], .gw[data-g="amp"]').forEach((g) => {
      const l = g.querySelector('.cur');
      if (l) { l.setAttribute('x1', X(t).toFixed(1)); l.setAttribute('x2', X(t).toFixed(1)); }
      const tt = g.querySelector('.tt');
      if (tt && g !== gw) tt.style.display = 'none';
    });
    const filas = e.series.filter((s) => !s.oculta).map((s) => {
      const v = valorEn(s.puntos, t);
      return `<div><i style="background:${s.color}"></i>${esc(s.nombre)}<b>${v === null ? 'sin dato' : `${fmt(v, k === 'amp' ? 0 : 2)} ${k === 'amp' ? 'A' : 'kW'}`}</b></div>`;
    });
    if (k === 'amp') {
      const o = valorEn(e.series[0].puntos, t);
      const c = valorEn(e.series[1].puntos, t);
      if (o !== null && c !== null) filas.push(`<div class="dif">Diferencia<b>${Math.round(o) === Math.round(c) ? 'coinciden' : `${Math.round(o - c) > 0 ? '+' : ''}${Math.round(o - c)} A`}</b></div>`);
      const ord = (this._d12.ordenes || []).filter((z) => Math.abs(z.t - t) <= (e.fin - e.ini) / 120);
      ord.forEach((z) => { const [, , ot] = ORDEN[z.accion] || [0, 0, z.accion]; filas.push(`<div class="dif">Orden ${HORA(new Date(z.t))}<b>${esc(ot)}${z.amperios && z.accion !== 'parar' ? ` ${z.amperios} A` : ''}</b></div>`); });
    }
    this._tooltip(gw, x, `<div class="tth">${HORA_S(new Date(t))}</div>${filas.join('')}`);
  }

  _moverBarras(gw, k, x) {
    const e = this._esc30 && this._esc30[k === 'e30' ? 'e' : 'k'];
    if (!e) return;
    const i = Math.floor((x - e.padL) / e.bw);
    if (i < 0 || i >= e.n) { this._salir(); return; }
    const r = gw.querySelector('.curb');
    if (r) { r.setAttribute('x', (e.padL + i * e.bw).toFixed(1)); r.style.display = ''; }
    const dia = e.dias[i];
    const fila = (lab, v, un, dec, c) => `<div><i style="background:${c}"></i>${lab}<b>${v === null ? 'sin datos' : v <= 0.005 && v >= -0.005 ? 'sin carga' : `${fmt(v, dec)} ${esc(un)}`}</b></div>`;
    this._tooltip(gw, x, `<div class="tth">${esc(DIA(dia.d))}</div>
      ${fila('Energía (Wallbox)', dia.energia_anadida, 'kWh', 2, C.coche)}
      ${fila('Coste (app Wallbox)', dia.coste_wallbox, this._esc30.un, 2, C_COSTE)}`);
  }

  _tooltip(gw, x, html) {
    const tt = gw.querySelector('.tt');
    if (!tt) return;
    tt.innerHTML = html;
    tt.style.display = 'block';
    const w = gw.clientWidth;
    const tw = tt.offsetWidth;
    tt.style.left = `${Math.max(0, Math.min(w - tw, x + 12 + tw > w ? x - tw - 12 : x + 12))}px`;
  }

  _salir() {
    if (!this.shadowRoot) return;
    this.shadowRoot.querySelectorAll('.gw .tt').forEach((t) => { t.style.display = 'none'; });
    this.shadowRoot.querySelectorAll('.gw .cur').forEach((l) => { l.setAttribute('x1', '-10'); l.setAttribute('x2', '-10'); });
    this.shadowRoot.querySelectorAll('.gw .curb').forEach((r) => { r.style.display = 'none'; });
  }
}

const CONF_TOGGLE = {
  ordenes: '¿Cambiar «Permitir órdenes al Wallbox»? Apagado = observación; encendido = el gestor puede regular, arrancar, pausar y bloquear.',
  aut_regulador: '¿Activar o desactivar el regulador de corriente?',
  aut_modo: '¿Activar o desactivar «Aplicar el modo al elegirlo»?',
  aut_fuentes: '¿Activar o desactivar el aviso de fuente sin datos?',
  aut_gestor: '¿Activar o desactivar el gestor de arranque, parada y bloqueo?',
  aut_avisos: '¿Activar o desactivar los avisos del cargador al móvil?',
};

const FUENTES = [
  { k: 'wb_potencia', nombre: 'Wallbox · potencia', lim: 300, icon: 'mdi:ev-station', c: C.coche },
  { k: 'estado_wallbox', nombre: 'Wallbox · estado', lim: 300, icon: 'mdi:ev-plug-type2', c: C.coche },
  { k: 'sig_red', nombre: 'Inversor · red (compra y venta)', lim: 120, icon: 'mdi:transmission-tower', c: C.red },
  { k: 'sig_fv', nombre: 'Inversor · fotovoltaica', lim: 120, icon: 'mdi:solar-power-variant', c: C.sol },
];

class HaEnergyEvChargerAjustesCard extends LcBase {
  _iniciar(r) {
    this._loc = {};
    this._abiertos = new Set();
    r.addEventListener('toggle', (ev) => {
      const d = ev.target;
      if (!d || !d.dataset || !d.dataset.det) return;
      if (d.open) this._abiertos.add(d.dataset.det); else this._abiertos.delete(d.dataset.det);
    }, true);
    r.addEventListener('change', (ev) => {
      const t = ev.composedPath()[0];
      if (t && t.dataset && t.dataset.in) this._entrada(t.dataset.in, t.value);
    });
  }

  getCardSize() { return 24; }

  _primera() { this._suscribir(); this._leerLog(); }

  _latido() {
    this._tick = (this._tick || 0) + 1;
    if (this._tick % 8 === 0) this._leerLog();
    this._pedir();
  }

  _parar() {
    if (this._unsub) { this._unsub.then((f) => f && f()).catch(() => {}); this._unsub = null; }
  }

  connectedCallback() {
    super.connectedCallback();
    if (this._hass && !this._unsub) this._suscribir();
  }

  _suscribir() {
    if (!this._hass || this._unsub) return;
    const ids = FUENTES.map((f) => this._e[f.k]).filter(Boolean);
    if (!ids.length) return;
    const tpl = `{%- set ids = ${JSON.stringify(ids)} -%}{"now": {{ as_timestamp(now()) }}, "e": {
      {%- for id in ids -%}{%- set e = (expand(id) | first) if expand(id) else none -%}
      {{ id | tojson }}: {"s": {{ (e.state if e else none) | tojson }}, "lr": {{ (as_timestamp(e.last_reported) if e else none) | tojson }}, "lc": {{ (as_timestamp(e.last_changed) if e else none) | tojson }}}{{ ',' if not loop.last }}
      {%- endfor -%}}}`;
    this._unsub = this._hass.connection.subscribeMessage((msg) => {
      try {
        this._fresco = { ...JSON.parse(msg.result), recibido: Date.now() };
        this._eFresco = null;
      } catch (err) {
        this._eFresco = 'respuesta no válida';
      }
      this._pedir();
    }, { type: 'render_template', template: tpl, report_errors: true });
    this._unsub.catch((err) => { this._eFresco = err && err.message ? err.message : 'sin permiso'; this._unsub = null; this._pedir(); });
  }

  async _leerLog() {
    if (!this._hass || this._lLog) return;
    this._lLog = true;
    try {
      this._log = await leerActividad(this._hass, this._e, 24);
      this._eLog = null;
    } catch (err) {
      this._eLog = err && err.message ? err.message : 'error';
    } finally {
      this._lLog = false;
      this._pedir();
    }
  }

  _accion(act, el) {
    const k = el.dataset.k;
    if (act === 'pm') this._paso(k, Number(el.dataset.d));
    else if (act === 'toggle') this._toggle(k);
    else if (act === 'fase') this._fase(el.dataset.arg);
    else if (act === 'lock') this._lock();
  }

  _limites(k) {
    const s = this._st(k);
    if (!s) return null;
    const min = nf(s.attributes.min);
    const max = nf(s.attributes.max);
    const step = nf(s.attributes.step) || 1;
    const dec = Math.max(0, Math.min(3, -Math.floor(Math.log10(step) + 1e-9)));
    return { min, max, step, dec, unidad: s.attributes.unit_of_measurement || '' };
  }

  _redondear(v, l) {
    const n = Math.round((v - (l.min ?? 0)) / l.step) * l.step + (l.min ?? 0);
    return Number(n.toFixed(l.dec));
  }

  _paso(k, dir) {
    const l = this._limites(k);
    if (!l) return;
    const base = this._loc[k] ?? this._n(k);
    if (base === null) return;
    let v = this._redondear(base + dir * l.step, l);
    if (l.min !== null) v = Math.max(l.min, v);
    if (l.max !== null) v = Math.min(l.max, v);
    if (v === base) { this._aviso(k, 'error', dir > 0 ? `Máximo admitido: ${fmt(l.max, l.dec)} ${l.unidad}` : `Mínimo admitido: ${fmt(l.min, l.dec)} ${l.unidad}`, 4000); return; }
    this._loc[k] = v;
    this._aviso(k, 'pend', 'Se guarda al dejar de tocar…', 0);
    clearTimeout((this._locT = this._locT || {})[k]);
    this._locT[k] = setTimeout(() => this._guardar(k), 1200);
  }

  _entrada(k, txt) {
    const l = this._limites(k);
    if (!l) return;
    const v0 = parseFloat(String(txt).replace(',', '.'));
    if (!Number.isFinite(v0)) { this._aviso(k, 'error', 'Valor no válido', 5000); this._html = {}; return; }
    if ((l.min !== null && v0 < l.min) || (l.max !== null && v0 > l.max)) {
      this._aviso(k, 'error', `Fuera de rango: admite de ${fmt(l.min, l.dec)} a ${fmt(l.max, l.dec)} ${l.unidad}`, 6000);
      this._html = {};
      return;
    }
    this._loc[k] = this._redondear(v0, l);
    this._guardar(k);
  }

  _guardar(k) {
    const v = this._loc[k];
    if (v === undefined) return;
    this._servicio(k, 'input_number', 'set_value', { entity_id: this._e[k], value: v }, 'Guardado: el gestor lo usa desde ya')
      .finally(() => { delete this._loc[k]; this._pedir(); });
  }

  _toggle(k) {
    const s = this._st(k);
    if (!s) return;
    const dom = this._e[k].split('.')[0];
    const on = s.state === 'on';
    const ejecutar = () => this._servicio(k, dom, on ? 'turn_off' : 'turn_on', { entity_id: this._e[k] }, on ? 'Desactivado' : 'Activado');
    if (!CONF_TOGGLE[k]) { ejecutar(); return; }
    this._abrir({
      titulo: `¿${on ? 'Desactivar' : 'Activar'} «${this._etiqueta(k)}»?`, texto: CONF_TOGGLE[k],
      boton: on ? 'Desactivar' : 'Activar', color: on ? C.mal : C.casa, icon: on ? 'mdi:toggle-switch-off-outline' : 'mdi:toggle-switch-outline', ejecutar,
    });
  }

  _fase(op) {
    if (this._v('fases') === op) return;
    this._abrir({
      titulo: `¿Cambiar las fases a «${op}»?`,
      texto: op === 'Sin confirmar'
        ? 'Con «Sin confirmar» el gestor no calcula ni ajusta la corriente solar hasta que se indiquen las fases.'
        : `El gestor calculará la corriente con ${op === 'Trifásica' ? '3 fases (A = kW × 1000 ÷ 690)' : '1 fase (A = kW × 1000 ÷ 230)'}. Debe coincidir con la instalación real del Wallbox.`,
      boton: 'Cambiar', color: C.aviso, icon: 'mdi:sine-wave',
      ejecutar: () => this._servicio('fases', 'input_select', 'select_option', { entity_id: this._e.fases, option: op }, `Fases: ${op}`),
    });
  }

  _lock() {
    const s = this._st('cerradura');
    if (!s) return;
    const bloq = s.state === 'locked';
    this._abrir({
      titulo: bloq ? '¿Desbloquear el Wallbox?' : '¿Bloquear el Wallbox?',
      texto: '¿Bloquear o desbloquear el Wallbox? Desbloqueado, cualquier coche enchufado puede cargar.',
      boton: bloq ? 'Desbloquear' : 'Bloquear', color: C.mal, icon: bloq ? 'mdi:lock-open-variant-outline' : 'mdi:lock-outline',
      ejecutar: () => this._servicio('cerradura', 'lock', bloq ? 'unlock' : 'lock', { entity_id: this._e.cerradura }, bloq ? 'Desbloqueo enviado' : 'Bloqueo enviado'),
    });
  }

  _etiqueta(k) {
    return {
      ordenes: 'Permitir órdenes al Wallbox', aut_regulador: 'Regulador solar (cada minuto)', aut_modo: 'Aplicar el modo al elegirlo',
      aut_fuentes: 'Avisar si falta una fuente 3 min', aut_gestor: 'Arrancar, parar y bloquear (cada minuto)', aut_avisos: 'Avisos al móvil',
      silenciar: 'Silenciar avisos al móvil',
    }[k] || this._nombre(k);
  }

  _rejilla() { return 'r-aj'; }

  _bloques() {
    return [['inst', this._bInst()], ['reg', this._bReg()], ['perm', this._bPerm()], ['diag', this._bDiag()]];
  }

  _det(id, titulo, html) {
    return `<details data-det="${id}"${this._abiertos.has(id) ? ' open' : ''}><summary>${titulo}</summary><div class="detx">${html}</div></details>`;
  }

  _param(k, p) {
    const s = this._st(k);
    if (!s) return `<div class="par"><div class="par-h"><b>${esc(p.nombre)}</b></div><div class="vacio">Falta «${esc(k)}» en la configuración o la entidad no existe.</div></div>`;
    const l = this._limites(k);
    const v = this._loc[k] ?? this._n(k);
    const pend = this._loc[k] !== undefined;
    return `<div class="par${pend ? ' pend' : ''}">
      <div class="par-h"><span class="ed"><ha-icon icon="mdi:pencil-outline"></ha-icon>Editable</span><b>${esc(p.nombre)}</b></div>
      <div class="par-d">${esc(p.corto)}</div>
      <div class="step">
        <button class="pm" data-act="pm" data-k="${k}" data-d="-1" aria-label="Bajar" ${v !== null && l.min !== null && v <= l.min ? 'disabled' : ''}><ha-icon icon="mdi:minus"></ha-icon></button>
        <label class="valor"><input data-in="${k}" type="text" inputmode="decimal" value="${v !== null ? fmt(v, l.dec) : ''}" aria-label="${esc(p.nombre)}"><span>${esc(l.unidad)}</span></label>
        <button class="pm" data-act="pm" data-k="${k}" data-d="1" aria-label="Subir" ${v !== null && l.max !== null && v >= l.max ? 'disabled' : ''}><ha-icon icon="mdi:plus"></ha-icon></button>
      </div>
      <div class="rng">Admite ${fmt(l.min, l.dec)}–${fmt(l.max, l.dec)} ${esc(l.unidad)} · paso ${fmt(l.step, l.dec)}${pend ? ' · <b>sin guardar</b>' : ''}</div>
      ${this._fbHtml(k)}${p.aviso || ''}
      ${this._det(`p-${k}`, 'Qué hace y qué pasa si lo cambias', `<p><b>Efecto:</b> ${p.efecto}</p><p><b>Si lo cambias:</b> ${p.cambio}</p>`)}
    </div>`;
  }

  _info(k, etiqueta, valor, sub = '', c = '') {
    return `<div class="inf"${this._tap(k)}><span class="ro"><ha-icon icon="mdi:information-outline"></ha-icon>Solo lectura</span>
      <div class="kv"${c ? ` style="color:${c}"` : ''}>${valor}</div><div class="kl">${esc(etiqueta)}</div>${sub ? `<div class="ant">${sub}</div>` : ''}</div>`;
  }

  _bInst() {
    const fases = this._v('fases');
    const ops = this._a('fases', 'options') || ['Monofásica', 'Trifásica', 'Sin confirmar'];
    const limInst = this._n('corriente_maxima');
    const topeWb = nf(this._a('consigna', 'max'));
    const maxEf = nf(this._a('objetivo', 'maximo_a'));
    const limRed = nf(this._a('objetivo', 'limite_red_a'));
    const cm = this._n('compra_maxima');
    const exc = this._v('red_excedida');
    const escala = Math.max(32, limInst || 0, topeWb || 0);
    const barra = (lab, v, c, sub, fija) => `<div class="lim${fija ? ' fija' : ''}">
      <div class="lim-t"><span>${lab}</span><b>${v !== null ? `${Math.round(v)} A` : '—'}</b></div>
      <div class="lim-b"><i style="width:${v !== null ? Math.max(0, Math.min(100, (v / escala) * 100)) : 0}%;background:${c}"></i></div>
      <div class="lim-s">${sub}${fija ? ' · <b>es el que limita</b>' : ''}</div></div>`;
    const fijaInst = limInst !== null && topeWb !== null && limInst <= topeWb;
    const fasesBtns = `<div class="seg fases">${ops.map((o) => `<button class="${o === fases ? 'on' : ''}${o === 'Sin confirmar' ? ' alerta' : ''}" data-act="fase" data-arg="${esc(o)}" ${o === fases ? 'aria-pressed="true"' : ''}>${esc(o)}</button>`).join('')}</div>`;
    return `<section class="p">
      <div class="ph"><span class="phi" style="--c:${C.red}"><ha-icon icon="mdi:home-lightning-bolt-outline"></ha-icon></span><h2>Instalación eléctrica</h2></div>
      <div class="par ancho">
        <div class="par-h"><span class="ed"><ha-icon icon="mdi:pencil-outline"></ha-icon>Editable · pide confirmación</span><b>Fases de la instalación</b></div>
        ${fasesBtns}
        ${fases === 'Monofásica' || fases === 'Trifásica' ? `<div class="fb" style="--c:${C.casa}"><ha-icon icon="mdi:check-circle-outline"></ha-icon>Fases confirmadas: ${esc(fases)}.</div>`
    : `<div class="fb" style="--c:${C.mal}"><ha-icon icon="mdi:alert-circle-outline"></ha-icon>Fases sin confirmar: el modo solar no regula hasta indicarlas.</div>`}
        ${this._fbHtml('fases')}
      </div>
      <div class="sub">Máximo efectivo de carga</div>
      <div class="maxef">
        ${barra('Límite de la instalación', limInst, C.red, 'Lo marcan la línea, el diferencial y el ICP (editable abajo)', fijaInst)}
        ${barra('Tope del Wallbox', topeWb, C.coche, 'Máximo que admite su consigna (lo publica el Wallbox)', !fijaInst && topeWb !== null)}
        <div class="res"${this._tap('objetivo')}><ha-icon icon="mdi:arrow-right-bold"></ha-icon>Máximo efectivo <b>${maxEf !== null ? `${maxEf} A` : '—'}</b><span>= el menor de los dos</span></div>
      </div>
      ${this._det('maxef', 'Cómo se calcula', `<p>El gestor nunca pide más que el <b>menor</b> entre el límite de la instalación y el tope que publica el Wallbox. Después la consigna se recorta además por la compra máxima de red: ahora caben <b>${limRed !== null ? `${limRed} A` : '—'}</b> sin comprar más de ${cm !== null ? `${fmt(cm, 1)} kW` : '—'} (excedente actual incluido). Nunca se envía menos de 6 A en los modos automáticos.</p>`)}
      <div class="pgrid">
        ${this._param('corriente_maxima', {
    nombre: 'Límite de la instalación', corto: 'Intensidad máxima que admite la línea del cargador.',
    efecto: 'Es uno de los dos topes del máximo efectivo; en «Carga rápida» la consigna es ese máximo.',
    cambio: 'Subirlo por encima de lo que soporta la instalación puede hacer saltar el diferencial o el ICP. Bajarlo limita todas las cargas.',
  })}
        ${this._param('compra_maxima', {
    nombre: 'Compra máxima de la red', corto: 'Lo que no se supera es la compra (casa + coche − FV).',
    efecto: 'Con sol el coche puede pasar de ese valor. Si a 6 A se sigue comprando de más durante 2 min, se pausa («Carga rápida» y «Solar + red»); en Manual también recorta la corriente.',
    cambio: 'Más alto: cargas más rápidas pero riesgo de que salte el ICP con la casa encendida. Más bajo: más pausas por la red.',
  })}
      </div>
      <div class="kgrid">
        ${this._info('red_excedida', 'Compra por encima del máximo', exc === 'on' ? 'Sí' : exc === 'off' ? 'No' : '—', 'Indicador calculado por HA', exc === 'on' ? C.mal : exc === 'off' ? C.casa : '')}
        ${this._e.potencia_maxima_wallbox ? this._info('potencia_maxima_wallbox', 'Potencia máxima disponible (Wallbox)', this._st('potencia_maxima_wallbox') && this._hass.formatEntityState ? esc(this._hass.formatEntityState(this._st('potencia_maxima_wallbox'))) : esc(this._v('potencia_maxima_wallbox') ?? '—'), 'Dato informativo del Wallbox') : ''}
      </div>
    </section>`;
  }

  _bReg() {
    const n = this._v('fases') === 'Trifásica' ? 3 : 1;
    const minKw = nf(this._a('objetivo', 'potencia_minima_kw'));
    const reaKw = nf(this._a('objetivo', 'potencia_reanudar_kw'));
    const ua = this._n('umbral_mixto');
    const up0 = this._n('umbral_mixto_parada');
    const upEf = ua !== null && up0 !== null ? Math.min(up0, ua - 0.05) : null;
    const ex = this._n('excedente_medio');
    const modo = this._v('modo');
    const escala = (titulo, on, off, labOn, labOff, activo) => {
      if (on === null || off === null) return `<div class="umb"><div class="umb-t"><b>${titulo}</b></div><div class="vacio">Sin datos (¿fases sin confirmar?)</div></div>`;
      const top = Math.max(on, ex ?? 0, 0.5) * 1.3;
      const P = (v) => Math.max(0, Math.min(100, (v / top) * 100));
      return `<div class="umb${activo ? ' activo' : ''}">
        <div class="umb-t"><b>${titulo}</b>${ex !== null ? `<span class="exn">● ahora ${fmt(ex, 2)} kW</span>` : ''}${activo ? '<span class="tag fuerte" style="--c:' + C.casa + '">modo actual</span>' : ''}</div>
        <div class="umb-b">
          <i class="z-off" style="width:${P(off)}%"></i><i class="z-h" style="left:${P(off)}%;width:${P(on) - P(off)}%"></i><i class="z-on" style="left:${P(on)}%"></i>
          <span class="m" style="left:${P(off)}%;--p:${(P(off) / 100).toFixed(3)}"><em>${labOff} ${fmt(off, 2)}</em></span>
          <span class="m" style="left:${P(on)}%;--p:${(P(on) / 100).toFixed(3)}"><em>${labOn} ${fmt(on, 2)}</em></span>
          ${ex !== null ? `<span class="ex" style="left:${P(Math.max(0, ex))}%" title="Excedente medio ahora"></span>` : ''}
        </div>
        <div class="umb-l"><span><i class="z-off"></i>para</span><span><i class="z-h"></i>mantiene lo que esté haciendo</span><span><i class="z-on"></i>arranca</span><span>kW de excedente medio</span></div>
      </div>`;
    };
    const avisoParada = ua !== null && up0 !== null && up0 > ua - 0.05
      ? `<div class="fb" style="--c:${C.aviso}"><ha-icon icon="mdi:alert-outline"></ha-icon>Mayor o igual que el arranque − 0,05: el paquete usa ${fmt(upEf, 2)} kW.</div>` : '';
    return `<section class="p">
      <div class="ph"><span class="phi" style="--c:${C.sol}"><ha-icon icon="mdi:tune"></ha-icon></span><h2>Regulación solar</h2></div>
      <div class="umbs">
        ${escala('Excedente solar', reaKw, minKw, 'arranca', 'para', modo === 'Excedente solar')}
        ${escala('Solar + red', ua, upEf, 'arranca', 'para', modo === 'Solar + red')}
      </div>
      ${this._det('umbrales', 'Cómo funcionan los umbrales', `<p><b>Excedente solar:</b> «para» = lo necesario para 6 A (6 × 230 × ${n} ÷ 1000 + reserva); «arranca» = 6 A + histéresis + reserva. <b>Solar + red:</b> los dos umbrales que se configuran abajo; el de parada se limita a arranque − 0,05 kW para que siempre haya histéresis.</p><p>Entre las dos líneas el gestor mantiene lo que esté haciendo, así una nube corta no arranca y para la carga sin parar. Además, el cambio debe durar el tiempo de estabilización.</p>`)}
      <div class="pgrid">
        ${this._param('reserva', {
    nombre: 'Reserva de potencia', corto: 'Solo «Excedente solar»: margen que se resta al excedente medio. Recomendado 0,3 kW.',
    efecto: `La corriente es (excedente − reserva) × 1000 ÷ (230 × ${n}), redondeada hacia abajo. 6 A exigen ${minKw !== null ? `${fmt(minKw, 2)} kW` : '—'} de excedente medio.`,
    cambio: 'Más reserva: arranca más tarde y carga a menos amperios, casi sin comprar. Menos reserva: aprovecha más sol, pero con nubes puede comprar a la red.',
  })}
        ${this._param('histeresis', {
    nombre: 'Histéresis', corto: 'Solo «Excedente solar»: subida mínima de consigna y margen para volver a arrancar.',
    efecto: `Solo sube la consigna si el objetivo supera a la actual en esos amperios. Para reanudar exige 6 A + histéresis (${reaKw !== null ? `${fmt(reaKw, 2)} kW` : '—'} ahora).`,
    cambio: 'Mayor: menos órdenes a la nube y carga más estable, pero sigue al sol con retraso. Menor: sigue mejor al sol con más órdenes.',
  })}
        ${this._param('estabilizacion', {
    nombre: 'Tiempo de estabilización', corto: 'Tiempo entre subidas y el que debe durar el sol (o su falta) para arrancar o parar.',
    efecto: 'La decisión de cargar o parar solo se toma si el excedente se mantiene por encima o por debajo del umbral durante este tiempo. Mínimo 3 min (2 sondeos de la nube Wallbox).',
    cambio: 'Mayor: menos arranques y paradas, reacción más lenta. Menor: reacciona antes, con riesgo de oscilar cuando hay nubes.',
  })}
        ${this._param('umbral_mixto', {
    nombre: 'Arranque de «Solar + red»', corto: 'Excedente medio a partir del que «Solar + red» arranca.',
    efecto: '«Solar + red» no usa reserva ni histéresis: arranca con este excedente, completa los 6 A con red, sube 1 A en cuanto vende más de 0,05 kW y baja solo si con 1 A menos seguiría comprando.',
    cambio: 'Más alto: arranca solo con más sol (menos red). Más bajo: arranca antes y usa más red.',
  })}
        ${this._param('umbral_mixto_parada', {
    nombre: 'Parada de «Solar + red»', corto: 'Por debajo de este excedente medio, «Solar + red» para.',
    efecto: 'Se limita a arranque − 0,05 kW: entre los dos valores el estado se mantiene.', aviso: avisoParada,
    cambio: 'Más alto: para antes y compra menos. Más bajo: sigue cargando con poco sol y más red.',
  })}
        ${this._param('precio', {
    nombre: 'Precio de la electricidad', corto: 'Solo para los costes y el ahorro que calcula HA.',
    efecto: 'No cambia ninguna decisión del regulador. No afecta a las cifras de la app Wallbox.',
    cambio: 'Los costes y ahorros que se calculan a partir de ahora usan el nuevo precio; los resúmenes que multiplican kWh por el precio lo aplican también a lo ya cargado.',
  })}
      </div>
      ${this._det('fijos', 'Valores fijos del paquete (no editables)', '<div class="chips2"><span>Tensión 230 V</span><span>Mínimo 6 A</span><span>Media del excedente 2 min</span><span>Regulador cada minuto</span><span>Bajadas cada ≥ 3 min</span><span>Una orden cada 150 s</span><span>Wallbox «sin actualizar» a los 5 min</span><span>Inversor «sin actualizar» a los 2 min</span></div>')}
    </section>`;
  }

  _switch(k, sub = '') {
    const s = this._st(k);
    if (!s) return '';
    const on = s.state === 'on';
    const sinDato = SIN(s.state);
    const lt = fecha(s.attributes.last_triggered);
    const pide = CONF_TOGGLE[k] ? '<ha-icon class="cand" icon="mdi:shield-lock-outline" title="Pide confirmación"></ha-icon>' : '';
    return `<div class="sw">
      <div class="sw-t"${this._tap(k)}><b>${esc(this._etiqueta(k))}${pide}</b><small>${sub || (lt ? `Última ejecución: hace ${hace(lt)} · ${HORA(lt)}` : this._e[k].startsWith('automation.') ? 'Sin ejecuciones registradas' : '')}</small></div>
      <button class="tg${on ? ' on' : ''}" role="switch" aria-checked="${on}" data-act="toggle" data-k="${k}" ${sinDato ? 'disabled' : ''} aria-label="${esc(this._etiqueta(k))}"><i></i></button>
    </div>${this._fbHtml(k)}`;
  }

  _bPerm() {
    const ord = this._v('ordenes');
    const scripts = ['sc_carga_rapida', 'sc_preparar_solar', 'sc_aplicar_manual', 'sc_pausar', 'sc_reanudar'].filter((k) => this._st(k));
    const nomSc = { sc_carga_rapida: 'Carga rápida (máximo y reanudar)', sc_preparar_solar: 'Preparar solar (6 A, Eco-Smart apagado)', sc_aplicar_manual: 'Aplicar la corriente de Manual', sc_pausar: 'Parar (pasa a Manual)', sc_reanudar: 'Cargar ahora (pasa a Manual)' };
    const scHtml = scripts.map((k) => {
      const s = this._st(k);
      const lt = fecha(s.attributes.last_triggered);
      const run = s.state === 'on';
      return `<div class="scr"${this._tap(k)}><span class="sci" style="--c:${run ? C.casa : C.neutro}"><ha-icon icon="${run ? 'mdi:play-circle' : (s.attributes.icon || 'mdi:script-text-outline')}"></ha-icon></span>
        <span class="sct"><b>${esc(nomSc[k])}</b><small>${run ? 'Ejecutándose' : 'Inactivo'} · ${lt ? `última vez hace ${hace(lt)} (${DIA(lt)} ${HORA(lt)})` : 'nunca'}</small></span><ha-icon class="chev" icon="mdi:chevron-right"></ha-icon></div>`;
    }).join('');
    const lk = this._st('cerradura');
    const bloq = lk && lk.state === 'locked';
    const lkTxt = !lk ? '—' : bloq ? 'Bloqueado' : lk.state === 'unlocked' ? 'Desbloqueado' : WB_ES[lk.state] || lk.state;
    const tot = (k) => (this._n(k) !== null ? `${fmt(this._n(k), 1)}<small> kWh</small>` : '—');
    const ordenes24 = this._log ? htmlActividad(this._log, { limite: 15, tipos: ['enviada', 'aplicada', 'script'] }) : `<div class="vacio">${this._eLog ? `No se pudo leer el registro: ${esc(this._eLog)}` : 'Leyendo…'}</div>`;
    return `<section class="p">
      <div class="ph"><span class="phi" style="--c:${C.mal}"><ha-icon icon="mdi:shield-lock-outline"></ha-icon></span><h2>Permisos y control</h2></div>
      <div class="nota" style="--c:${C.aviso}"><ha-icon icon="mdi:alert-outline"></ha-icon><span>Controles sensibles: los marcados con <ha-icon icon="mdi:shield-lock-outline" style="--mdc-icon-size:14px"></ha-icon> piden confirmación. Apagar un automatismo lo detiene en cualquier modo.</span></div>
      <div class="grp"><div class="grp-t"><ha-icon icon="mdi:key-outline"></ha-icon>Permiso</div>
        <div class="perm${ord === 'on' ? ' on' : ''}">${this._switch('ordenes', ord === 'on' ? 'Encendido: el gestor puede regular, arrancar, pausar y bloquear.' : ord === 'off' ? 'Apagado: modo observación; el gestor calcula pero no escribe en el Wallbox.' : 'Sin datos')}</div>
      </div>
      <div class="grp"><div class="grp-t"><ha-icon icon="mdi:robot-outline"></ha-icon>Automatizaciones</div>
        ${['aut_regulador', 'aut_modo', 'aut_gestor', 'aut_fuentes', 'aut_avisos'].map((k) => this._switch(k)).join('')}
        ${this._switch('silenciar', 'Interruptor sin confirmación: corta los avisos del cargador al móvil')}
      </div>
      <div class="grp"><div class="grp-t"><ha-icon icon="mdi:script-text-outline"></ha-icon>Scripts <small>los lanzan la pestaña Cargador y las automatizaciones · tocar abre su ficha</small></div>${scHtml || '<div class="vacio">Sin scripts configurados.</div>'}</div>
      <div class="grp"><div class="grp-t"><ha-icon icon="mdi:lock-outline"></ha-icon>Seguridad</div>
        <button class="lock${bloq ? ' on' : ''}" data-act="lock" ${!lk || SIN(lk.state) ? 'disabled' : ''}>
          <span class="lki"><ha-icon icon="${bloq ? 'mdi:lock' : 'mdi:lock-open-variant'}"></ha-icon></span>
          <span class="lkt"><b>Bloqueo del cargador · ${esc(lkTxt)}</b><small>${bloq ? 'Toca para desbloquear (pide confirmación)' : 'Toca para bloquear (pide confirmación)'}</small></span></button>
        ${this._fbHtml('cerradura')}
      </div>
      <div class="grp"><div class="grp-t"><ha-icon icon="mdi:information-outline"></ha-icon>Estados informativos</div>
        <div class="kgrid">${this._info('energia_solar_total', 'Energía solar al coche · total', tot('energia_solar_total'), 'Calculada por HA', C.sol)}${this._info('energia_red_total', 'Energía de red al coche · total', tot('energia_red_total'), 'Calculada por HA', C.red)}</div>
      </div>
      <div class="grp"><div class="grp-t"><ha-icon icon="mdi:history"></ha-icon>Órdenes · últimas 24 h <small>cronología completa en Gráficas</small></div><div class="tlw">${ordenes24}</div></div>
    </section>`;
  }

  _bDiag() {
    const f = this._fresco;
    const extra = f ? Math.max(0, (Date.now() - f.recibido) / 1000) : 0;
    const filas = FUENTES.filter((x) => this._e[x.k]).map((x) => {
      const r = f && f.e ? f.e[this._e[x.k]] : null;
      let estado; let c; let icon;
      let edad = null;
      if (!f) { estado = this._eFresco ? 'No se pudo comprobar' : 'Comprobando…'; c = C.neutro; icon = 'mdi:help-circle-outline'; }
      else if (!r || r.s === null) { estado = 'Error · no existe'; c = C.mal; icon = 'mdi:close-circle-outline'; }
      else if (SIN(r.s)) { estado = 'Error · sin datos'; c = C.mal; icon = 'mdi:close-circle-outline'; }
      else {
        edad = r.lr !== null ? f.now - r.lr + extra : null;
        if (edad === null) { estado = 'Sin lectura'; c = C.neutro; icon = 'mdi:help-circle-outline'; }
        else if (edad > x.lim) { estado = 'Sin actualizar'; c = C.mal; icon = 'mdi:clock-alert-outline'; }
        else if (edad > x.lim / 2) { estado = 'Advertencia · lenta'; c = C.aviso; icon = 'mdi:clock-outline'; }
        else { estado = 'Correcto'; c = C.casa; icon = 'mdi:check-circle'; }
      }
      const lr = r && r.lr ? new Date(r.lr * 1000) : null;
      const lc = r && r.lc ? new Date(r.lc * 1000) : null;
      const pc = edad !== null ? Math.min(100, (edad / x.lim) * 100) : 0;
      return `<div class="src" style="--c:${c}"${this._tap(x.k)}>
        <div class="src-h"><span class="srci" style="--c:${x.c}"><ha-icon icon="${x.icon}"></ha-icon></span><b>${esc(x.nombre)}</b>
          <span class="est"><ha-icon icon="${icon}"></ha-icon>${esc(estado)}</span></div>
        <div class="src-d">
          <div><small>Antigüedad</small><b>${edad !== null ? (edad < 120 ? `${Math.round(edad)} s` : `${Math.round(edad / 60)} min`) : '—'}</b></div>
          <div><small>Última lectura</small><b>${lr ? HORA_S(lr) : '—'}</b></div>
          <div><small>Último cambio</small><b>${lc ? `hace ${hace(lc)}` : '—'}</b></div>
        </div>
        <div class="src-b"><i style="width:${pc}%"></i><span style="left:50%"></span></div>
        <div class="src-l">Límite ${x.lim >= 120 ? `${x.lim / 60} min` : `${x.lim} s`}${r && !SIN(r.s) && x.k !== 'estado_wallbox' ? ` · valor ${esc(r.s)}` : r && x.k === 'estado_wallbox' ? ` · ${esc(WB_ES[r.s] || r.s || '—')}` : ''}</div>
      </div>`;
    }).join('');
    const dg = this._v('diagnostico');
    const reg = this._st('aut_regulador');
    const regLt = reg ? fecha(reg.attributes.last_triggered) : null;
    const cons = this._st('consigna');
    const consLc = cons ? fecha(cons.last_changed) : null;
    const eco = this._st('eco_smart');
    const ecoV = eco ? eco.state : null;
    let ecoHtml;
    if (!this._e.eco_smart) ecoHtml = '';
    else if (!eco || SIN(ecoV)) ecoHtml = `<div class="chk" style="--c:${C.neutro}"><ha-icon icon="mdi:minus-circle-outline"></ha-icon><div><b>Eco-Smart de Wallbox: no disponible</b><small>Sin Eco-Smart o sin plan Power Boost: no compite con el gestor.</small></div></div>`;
    else if (ecoV === 'off') ecoHtml = `<div class="chk" style="--c:${C.casa}"><ha-icon icon="mdi:check-circle"></ha-icon><div><b>Eco-Smart de Wallbox: apagado</b><small>Correcto: un solo regulador controla la carga.</small></div></div>`;
    else ecoHtml = `<div class="chk" style="--c:${C.mal}"><ha-icon icon="mdi:alert-octagon"></ha-icon><div><b>Eco-Smart de Wallbox: ${esc(ecoV)}</b><small>Compite con el gestor: dos reguladores a la vez. Elegir un modo en la pestaña Cargador lo apaga (aquí no se cambia).</small></div></div>`;
    const dec = this._v('decision');
    const [dTxt, dC] = DECISION[dec] || [dec || 'Sin datos', C.neutro];
    const prox = this._a('proxima', 'accion');
    const cuando = fecha(this._v('proxima'));
    const fila = (k, lab, val, sub = '', c = '') => `<div class="ri"${this._tap(k)}><small>${lab}</small><b${c ? ` style="color:${c}"` : ''}>${val}</b>${sub ? `<span>${sub}</span>` : ''}</div>`;
    return `<section class="p">
      <div class="ph"><span class="phi" style="--c:${C.casa}"><ha-icon icon="mdi:stethoscope"></ha-icon></span><h2>Diagnóstico</h2>
        <span class="tag fuerte" style="--c:${dg === 'OK' ? C.casa : dg ? C.mal : C.neutro}"${this._tap('diagnostico')}>${dg === 'OK' ? 'Todas las fuentes responden' : dg ? 'Hay fallos' : 'Sin datos'}</span></div>
      ${dg && dg !== 'OK' ? `<div class="nota" style="--c:${C.mal}"><ha-icon icon="mdi:alert-circle-outline"></ha-icon>${esc(dg)}</div>` : ''}
      ${this._eFresco ? `<div class="nota" style="--c:${C.aviso}"><ha-icon icon="mdi:alert-outline"></ha-icon>No se pudo leer la última lectura de las fuentes (${esc(this._eFresco)}).</div>` : ''}
      <div class="sub">Fuentes de datos</div>
      <div class="srcs">${filas}</div>
      ${this._det('fresco', 'Lectura frente a cambio', '<p><b>Última lectura</b>: el último sondeo recibido, aunque el valor no cambie. <b>Último cambio</b>: la última vez que cambió el valor; un valor estable puede llevar horas sin cambiar y estar al día. El estado se calcula con la última lectura: correcto hasta la mitad del límite, advertencia hasta el límite y «sin actualizar» después (el gestor solo usa el límite). Wallbox sondea la nube cada 90 s (límite 5 min); el inversor, por su conexión local (límite 2 min).</p>')}
      <div class="sub">Regulador</div>
      <div class="ris">
        ${fila('decision', 'Decisión actual', esc(dTxt), esc(this._a('decision', 'motivo') || ''), dC)}
        ${fila('proxima', 'Próxima acción', esc(prox || '—'), cuando ? `${HORA(cuando)} · ${cuenta(cuando) === 'ya' ? 'ya' : `en ${cuenta(cuando)}`}` : '')}
        ${fila('aut_regulador', 'Regulador · última ejecución', regLt ? `hace ${hace(regLt)}` : '—', regLt ? `${DIA(regLt)} ${HORA_S(regLt)} · se ejecuta cada minuto` : '')}
        ${fila('consigna', 'Último cambio de consigna', consLc ? `hace ${hace(consLc)}` : '—', consLc ? `${DIA(consLc)} ${HORA(consLc)} · ahora ${cons && !SIN(cons.state) ? `${Math.round(nf(cons.state))} A` : '—'}` : '')}
        ${fila('estado', 'Gestor', esc(this._v('estado') || '—'), `Wallbox: ${esc(this._a('estado', 'wallbox') || this._v('estado_wallbox') || '—')}`)}
      </div>
      ${ecoHtml}
    </section>`;
  }
}

const CSS2 = `
.rej { display: grid; gap: 12px; grid-template-columns: minmax(0, 1fr); }
.slot2 { min-width: 0; }
.slot2 > .p { height: 100%; box-sizing: border-box; }
.seg { display: inline-flex; gap: 2px; padding: 3px; border-radius: 12px; background: var(--lc-tile); margin-left: auto; flex-wrap: wrap; }
.seg button { border: none; background: none; padding: 7px 12px; min-height: 44px; min-width: 44px; border-radius: 9px; font-size: 13px; font-weight: 600; color: var(--secondary-text-color); }
.seg button.on { background: var(--lc-panel); color: var(--primary-text-color); box-shadow: var(--lc-sombra); }
.seg.chips { margin: 0 0 10px; }
.ref { border: none; background: var(--lc-tile); width: 44px; height: 44px; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; color: var(--secondary-text-color); }
.kgrid.kp { grid-template-columns: repeat(auto-fit, minmax(min(100%, 9em), 1fr)); margin-bottom: 14px; }
.gbloque { margin-top: 14px; }
.gtit { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; margin-bottom: 4px; }
.gtit b { font-size: 14px; color: var(--primary-text-color); }
.gtit span { font-size: 12px; color: var(--secondary-text-color); }
.ley2 { display: flex; flex-wrap: wrap; gap: 4px; margin: 4px 0 2px; }
.ls { display: inline-flex; align-items: center; gap: 6px; border: none; background: var(--lc-tile); border-radius: 999px; padding: 5px 10px; min-height: 44px; font-size: 12px; color: var(--primary-text-color); }
.ls i { width: 14px; height: 3px; border-radius: 2px; background: var(--c); }
.ls i.area { height: 9px; opacity: .55; }
.ls i.dash { background: repeating-linear-gradient(90deg, var(--c) 0 4px, transparent 4px 7px); }
.ls.off { opacity: .45; text-decoration: line-through; }
.mley { font-size: 12px; color: var(--secondary-text-color); margin: 2px 0; }
.gw { position: relative; touch-action: pan-y; }
.gw svg { display: block; overflow: visible; }
.gw text { font-size: 12px; fill: var(--secondary-text-color); }
.gw text.un { font-weight: 600; }
.gw text.mkt { font-size: 12px; font-weight: 700; }
.gw .gl { stroke: var(--divider-color, rgba(0,0,0,.12)); stroke-width: 1; stroke-dasharray: 3 3; }
.gw .gl.cero { stroke-dasharray: none; stroke-opacity: .9; }
.gw .gt { stroke: var(--divider-color, rgba(0,0,0,.12)); stroke-width: 1; stroke-opacity: .5; }
.gw .cur { stroke: var(--primary-text-color); stroke-width: 1; stroke-opacity: .5; pointer-events: none; }
.gw .curb { fill: var(--primary-text-color); fill-opacity: .07; pointer-events: none; }
.gw .nodato { fill: var(--secondary-text-color); fill-opacity: .08; }
.gw .sincarga { fill: var(--secondary-text-color); fill-opacity: .45; }
.tt { display: none; position: absolute; top: 4px; z-index: 2; min-width: 170px; max-width: 260px; padding: 8px 10px; border-radius: 12px; pointer-events: none;
  background: var(--lc-panel); box-shadow: 0 6px 20px rgba(0,0,0,.16); font-size: 12px; color: var(--primary-text-color); }
.tt .tth { font-weight: 700; margin-bottom: 4px; }
.tt div:not(.tth) { display: flex; align-items: center; gap: 6px; margin-top: 2px; }
.tt i { width: 8px; height: 8px; border-radius: 50%; flex: none; }
.tt b { margin-left: auto; padding-left: 10px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.tt .dif { color: var(--secondary-text-color); border-top: 1px dashed var(--divider-color, rgba(0,0,0,.12)); padding-top: 3px; }
.g2 { display: grid; gap: 0 16px; grid-template-columns: minmax(0, 1fr); }
.g2.dos { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.tlw { position: relative; }
.tl-dia { font-size: 12px; font-weight: 700; color: var(--secondary-text-color); margin: 12px 0 6px; text-transform: capitalize; }
.tl { display: grid; grid-template-columns: 44px 30px minmax(0, 1fr); gap: 8px; align-items: start; padding: 6px 0; position: relative; }
.tl::before { content: ''; position: absolute; left: 66px; top: 34px; bottom: -6px; width: 2px; background: var(--lc-tile2); }
.tl:last-child::before { display: none; }
.tl-h { font-size: 12px; color: var(--secondary-text-color); padding-top: 6px; font-variant-numeric: tabular-nums; }
.tl-i { width: 30px; height: 30px; border-radius: 10px; display: flex; align-items: center; justify-content: center; background: color-mix(in srgb, var(--c) 15%, transparent); color: var(--c); position: relative; z-index: 1; }
.tl-i ha-icon { --mdc-icon-size: 17px; }
.tl-1 { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 8px; }
.tl-1 b { font-size: 13.5px; color: var(--primary-text-color); }
.tl-k { font-size: 12px; font-weight: 600; padding: 1px 7px; border-radius: 999px; color: var(--c); background: color-mix(in srgb, var(--c) 12%, transparent); }
.tl-2 { font-size: 12px; color: var(--secondary-text-color); margin-top: 1px; }
.tl-2.o { font-style: italic; }
.cf { display: inline-block; margin-top: 4px; font-size: 12px; font-weight: 600; padding: 2px 8px; border-radius: 999px; }
.cf.ok { color: ${C.casa}; background: color-mix(in srgb, ${C.casa} 13%, transparent); }
.cf.pend { color: ${C.red}; background: color-mix(in srgb, ${C.red} 13%, transparent); }
.cf.no { color: ${C.aviso}; background: color-mix(in srgb, ${C.aviso} 15%, transparent); }
.cf.parcial { color: ${C.sol}; background: color-mix(in srgb, ${C.sol} 15%, transparent); }
.tl-mas { font-size: 12px; color: var(--secondary-text-color); margin-top: 8px; }
.pgrid { display: grid; gap: 10px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 15.5em), 1fr)); margin-top: 12px; }
.par { background: var(--lc-tile); border-radius: 14px; padding: 12px; min-width: 0; border: 1.5px solid transparent; }
.par.pend { border-color: color-mix(in srgb, ${C.red} 45%, transparent); }
.par.ancho { margin-bottom: 4px; }
.par-h { display: flex; flex-direction: column; gap: 4px; }
.par-h b { font-size: 14px; color: var(--primary-text-color); }
.ed, .ro { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 600; letter-spacing: .02em; text-transform: uppercase; }
.ed { color: var(--primary-color); }
.ro { color: var(--secondary-text-color); }
.ed ha-icon, .ro ha-icon { --mdc-icon-size: 13px; }
.par-d { font-size: 12px; color: var(--secondary-text-color); margin: 4px 0 10px; line-height: 1.4; }
.step { display: flex; align-items: center; gap: 8px; }
.step .pm { flex: none; }
.valor { flex: 1; display: flex; align-items: center; justify-content: center; gap: 4px; min-width: 0; min-height: 44px; box-sizing: border-box; padding: 0 8px; border-radius: 12px; background: var(--lc-panel);
  border: 1.5px solid color-mix(in srgb, var(--primary-color) 35%, transparent); }
.valor input { width: 100%; min-width: 0; min-height: 44px; padding: 0; border: none; background: none; font: inherit; font-size: 22px; font-weight: 600; text-align: right; color: var(--primary-text-color); outline: none; font-variant-numeric: tabular-nums; }
.valor span { font-size: 13px; color: var(--secondary-text-color); flex: none; }
.valor:focus-within { border-color: var(--primary-color); }
.rng { font-size: 12px; color: var(--secondary-text-color); margin-top: 6px; }
.fb { display: flex; align-items: center; gap: 6px; margin-top: 8px; font-size: 12px; font-weight: 600; color: var(--c); }
.fb ha-icon { --mdc-icon-size: 16px; flex: none; }
details { margin-top: 8px; }
summary { cursor: pointer; font-size: 12.5px; font-weight: 600; color: var(--primary-color); padding: 4px 0; list-style: none; min-height: 44px;
  box-sizing: border-box; display: flex; align-items: center; }
summary::-webkit-details-marker { display: none; }
summary::before { content: '▸'; margin-right: .35em; }
details[open] summary::before { content: '▾'; }
.detx { font-size: 12.5px; color: var(--secondary-text-color); line-height: 1.5; }
.detx p { margin: 6px 0; }
.detx b { color: var(--primary-text-color); }
.chips2 { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
.chips2 span { font-size: 12px; padding: 4px 10px; border-radius: 999px; background: var(--lc-tile); color: var(--primary-text-color); }
.seg.fases { margin: 8px 0 0; width: 100%; box-sizing: border-box; }
.seg.fases button { flex: 1 0 auto; }
.seg.fases button.alerta.on { color: ${C.mal}; }
.maxef { display: grid; gap: 10px; }
.lim { background: var(--lc-tile); border-radius: 12px; padding: 10px 12px; border: 1.5px solid transparent; }
.lim.fija { border-color: color-mix(in srgb, ${C.red} 40%, transparent); }
.lim-t { display: flex; justify-content: space-between; font-size: 13px; color: var(--primary-text-color); }
.lim-b { height: 8px; border-radius: 999px; background: var(--lc-tile2); margin: 7px 0 5px; overflow: hidden; }
.lim-b i { display: block; height: 100%; border-radius: 999px; }
.lim-s { font-size: 12px; color: var(--secondary-text-color); }
.res { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-height: 44px; box-sizing: border-box; padding: 10px 12px; border-radius: 12px; font-size: 13.5px; color: var(--primary-text-color);
  background: color-mix(in srgb, ${C.casa} 12%, var(--lc-panel)); }
.res b { font-size: 18px; }
.res span { font-size: 12px; color: var(--secondary-text-color); }
.res ha-icon { color: ${C.casa}; --mdc-icon-size: 18px; }
.inf { background: var(--lc-tile); border-radius: 12px; padding: 10px 12px; min-width: 0; margin-top: 10px; }
.inf .kv { margin-top: 4px; }
.umbs { display: grid; gap: 10px; }
.umb { background: var(--lc-tile); border-radius: 14px; padding: 12px 12px 10px; border: 1.5px solid transparent; }
.umb.activo { border-color: color-mix(in srgb, ${C.casa} 40%, transparent); }
.umb-t { display: flex; align-items: center; gap: 8px; font-size: 13.5px; color: var(--primary-text-color); }
.umb-t .tag { margin-left: auto; }
.umb-b { position: relative; height: 12px; border-radius: 999px; background: var(--lc-tile2); margin: 30px 0 26px; }
.umb-b > i { position: absolute; top: 0; bottom: 0; }
.umb-b .z-off { left: 0; border-radius: 999px 0 0 999px; background: color-mix(in srgb, ${C.mal} 40%, transparent); }
.umb-b .z-h { background: repeating-linear-gradient(45deg, color-mix(in srgb, ${C.aviso} 45%, transparent) 0 5px, transparent 5px 9px); }
.umb-b .z-on { right: 0; border-radius: 0 999px 999px 0; background: color-mix(in srgb, ${C.casa} 45%, transparent); }
.umb-b .m { position: absolute; top: -6px; bottom: -6px; width: 2px; margin-left: -1px; background: var(--primary-text-color); }
.umb-b .m em { position: absolute; left: 0; transform: translateX(calc(var(--p, .5) * -100%)); white-space: nowrap; font-style: normal; font-size: 12px; color: var(--primary-text-color); }
.umb-b .m em { top: -18px; }
.umb-b .m:first-of-type em { top: auto; bottom: -18px; }
.umb-b .ex { position: absolute; top: 50%; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; background: ${C.sol}; box-shadow: 0 0 0 3px var(--lc-panel); }
.exn { font-size: 12px; font-weight: 700; color: ${C.sol}; }
.umb-l { display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 12px; color: var(--secondary-text-color); }
.umb-l i { display: inline-block; width: 12px; height: 8px; border-radius: 3px; margin-right: 4px; vertical-align: middle; }
.umb-l i.z-off { background: color-mix(in srgb, ${C.mal} 40%, transparent); }
.umb-l i.z-h { background: repeating-linear-gradient(45deg, color-mix(in srgb, ${C.aviso} 45%, transparent) 0 3px, transparent 3px 5px); }
.umb-l i.z-on { background: color-mix(in srgb, ${C.casa} 45%, transparent); }
.umb-l span:last-child { margin-left: auto; }
.grp { margin-top: 14px; }
.grp-t { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 12.5px; font-weight: 700; color: var(--secondary-text-color); margin-bottom: 6px; letter-spacing: .02em; }
.grp-t ha-icon { --mdc-icon-size: 16px; }
.grp-t small { font-weight: 400; }
.sw { display: flex; align-items: center; gap: 12px; padding: 9px 12px; border-radius: 12px; background: var(--lc-tile); margin-bottom: 6px; }
.sw-t { flex: 1; min-width: 0; }
.sw-t[role="button"] { min-height: 44px; display: flex; flex-direction: column; justify-content: center; }
.sw-t b { display: flex; align-items: center; gap: 6px; font-size: 13.5px; color: var(--primary-text-color); }
.sw-t small { display: block; font-size: 12px; color: var(--secondary-text-color); margin-top: 1px; }
.cand { --mdc-icon-size: 14px; color: var(--secondary-text-color); }
.perm .sw { background: color-mix(in srgb, ${C.aviso} 12%, var(--lc-panel)); }
.perm.on .sw { background: color-mix(in srgb, ${C.casa} 12%, var(--lc-panel)); }
.tg { flex: none; position: relative; width: 56px; height: 44px; border-radius: 999px; border: none; background: none; padding: 0; }
.tg::before { content: ''; position: absolute; left: 3px; right: 3px; top: 7px; bottom: 7px; border-radius: 999px; background: var(--lc-tile2); transition: background .2s; }
.tg i { position: absolute; top: 10px; left: 6px; width: 24px; height: 24px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.25); transition: left .2s; }
.tg.on::before { background: ${C.casa}; }
.tg.on i { left: 26px; }
.tg:disabled { opacity: .4; }
.scr { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border-radius: 12px; background: var(--lc-tile); margin-bottom: 6px; }
.sci { width: 30px; height: 30px; border-radius: 10px; display: flex; align-items: center; justify-content: center; flex: none; color: var(--c); background: color-mix(in srgb, var(--c) 14%, transparent); }
.sci ha-icon { --mdc-icon-size: 17px; }
.sct { flex: 1; min-width: 0; }
.sct b { display: block; font-size: 13px; color: var(--primary-text-color); }
.sct small { font-size: 12px; color: var(--secondary-text-color); }
.chev { color: var(--secondary-text-color); --mdc-icon-size: 18px; }
.lock { display: flex; align-items: center; gap: 12px; width: 100%; text-align: left; padding: 12px; border-radius: 14px; border: 1.5px solid color-mix(in srgb, ${C.mal} 30%, transparent);
  background: color-mix(in srgb, ${C.mal} 7%, var(--lc-panel)); }
.lock.on { background: color-mix(in srgb, ${C.mal} 14%, var(--lc-panel)); }
.lki { width: 40px; height: 40px; border-radius: 12px; display: flex; align-items: center; justify-content: center; color: ${C.mal}; background: color-mix(in srgb, ${C.mal} 15%, transparent); flex: none; }
.lkt b { display: block; font-size: 14px; color: var(--primary-text-color); }
.lkt small { font-size: 12px; color: var(--secondary-text-color); }
.srcs { display: grid; gap: 8px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 15em), 1fr)); }
.src { background: var(--lc-tile); border-radius: 14px; padding: 10px 12px; border-left: 4px solid var(--c); }
.src-h { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.src-h b { font-size: 13px; color: var(--primary-text-color); flex: 1; min-width: 120px; }
.srci { width: 26px; height: 26px; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: var(--c); background: color-mix(in srgb, var(--c) 14%, transparent); flex: none; }
.srci ha-icon { --mdc-icon-size: 15px; }
.est { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 700; color: var(--c); }
.est ha-icon { --mdc-icon-size: 15px; }
.src-d { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 5.5em), 1fr)); gap: 6px; margin: 8px 0 6px; }
.src-d small { display: block; font-size: 12px; color: var(--secondary-text-color); }
.src-d b { font-size: 13px; color: var(--primary-text-color); font-variant-numeric: tabular-nums; }
.src-b { position: relative; height: 5px; border-radius: 999px; background: var(--lc-tile2); }
.src-b i { display: block; height: 100%; border-radius: 999px; background: var(--c); }
.src-b span { position: absolute; top: -2px; width: 1px; height: 9px; background: var(--secondary-text-color); opacity: .5; }
.src-l { font-size: 12px; color: var(--secondary-text-color); margin-top: 5px; }
.ris { display: grid; gap: 8px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 12.5em), 1fr)); }
.ri { background: var(--lc-tile); border-radius: 12px; padding: 9px 12px; min-width: 0; }
.ri small { display: block; font-size: 12px; color: var(--secondary-text-color); }
.ri b { display: block; font-size: 15px; color: var(--primary-text-color); margin-top: 2px; }
.ri span { display: block; font-size: 12px; color: var(--secondary-text-color); margin-top: 2px; line-height: 1.35; }
.chk { display: flex; gap: 10px; align-items: flex-start; margin-top: 10px; padding: 10px 12px; border-radius: 12px; background: color-mix(in srgb, var(--c) 11%, var(--lc-panel)); }
.chk ha-icon { color: var(--c); flex: none; }
.chk b { display: block; font-size: 13.5px; color: var(--primary-text-color); }
.chk small { font-size: 12px; color: var(--secondary-text-color); }
@container (min-width: 900px) and (min-width: 50em) {
  .r-graf { grid-template-columns: minmax(0, 2fr) minmax(300px, 1fr); grid-template-areas: "h12 log" "d30 log"; }
  .r-graf .a-h12 { grid-area: h12; } .r-graf .a-d30 { grid-area: d30; } .r-graf .a-log { grid-area: log; }
  .r-graf .a-log > .p { max-height: 1400px; overflow: auto; }
  .r-aj { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@container (max-width: 400px) {
  .seg button { padding: 7px 9px; }
  .src-d b { font-size: 12px; }
  .tl { grid-template-columns: 40px 28px minmax(0, 1fr); gap: 6px; }
  .tl::before { left: 59px; }
}
`;

if (!customElements.get('ha-energy-ev-charger-card')) {
  customElements.define('ha-energy-ev-charger-card', HaEnergyEvChargerCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: 'ha-energy-ev-charger-card',
    name: 'HA Energy Cargador',
    description: 'Wallbox y vehículo: estado, control con confirmación, flujo de energía, gestor, sesión, resumen e historial.',
  });
  console.info(`%c HA-ENERGY-EV-CHARGER-CARD %c v${VERSION} `, 'background:#8E6CC8;color:#fff', 'background:#333;color:#fff');
}
if (!customElements.get('ha-energy-ev-charger-graficas-card')) {
  customElements.define('ha-energy-ev-charger-graficas-card', HaEnergyEvChargerGraficasCard);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: 'ha-energy-ev-charger-graficas-card', name: 'HA Energy Cargador · Gráficas', description: 'Últimas horas, 30 días del Wallbox y actividad del cargador.' });
}
if (!customElements.get('ha-energy-ev-charger-ajustes-card')) {
  customElements.define('ha-energy-ev-charger-ajustes-card', HaEnergyEvChargerAjustesCard);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: 'ha-energy-ev-charger-ajustes-card', name: 'HA Energy Cargador · Ajustes', description: 'Instalación, regulación solar, permisos y diagnóstico del cargador.' });
}
