const VERSION = '1.0.1';

const C = {
  solar: '#E9A936',
  solarTxt: '#8A5A00',
  red: '#3478D4',
  venta: '#269B6B',
  casa: '#718092',
  coche: '#8B6CD9',
  ok: '#269B6B',
  aviso: '#C77700',
  mal: '#D95757',
};

const RELLENO = {
  [C.solar]: ['#E9A936', '#172536'],
  [C.red]: ['#2B64B3', '#ffffff'],
  [C.ok]: ['#1E7D56', '#ffffff'],
  [C.mal]: ['#B93A3A', '#ffffff'],
  [C.casa]: ['#56636F', '#ffffff'],
};
const relleno = (c) => { const [bg, fg] = RELLENO[c] || [c, '#ffffff']; return `--bg-b:${bg};--fg-b:${fg}`; };

const MODOS = [
  {
    k: 'Excedente solar', titulo: 'SOLO SOL', emoji: '☀️', icon: 'mdi:solar-power-variant', c: C.solar,
    desc: 'Usa solo la energía solar que sobra en casa. No completa con electricidad de la red.',
    confirma: 'El coche cargará solo cuando sobre energía solar en casa y se parará cuando deje de sobrar. '
      + 'No completa con electricidad de la red. Elegir este modo no empieza la carga al momento: '
      + 'el gestor espera unos minutos a que el sol se mantenga.',
  },
  {
    k: 'Solar + red', titulo: 'SOLAR + RED', emoji: '☀️', icon: 'mdi:solar-power', c: C.solar,
    desc: 'Aprovecha la energía solar y usa electricidad de la red cuando hace falta para mantener la carga.',
    confirma: 'El coche empieza a cargar cuando sobra sol. Si el sol baja, completa con electricidad de la red '
      + 'para mantener la carga al mínimo, y se para cuando deja de sobrar sol. Elegir este modo no empieza la '
      + 'carga al momento: el gestor decide en unos minutos.',
  },
  {
    k: 'Carga rápida', titulo: 'CARGA RÁPIDA', emoji: '⚡', icon: 'mdi:lightning-bolt', c: C.red,
    desc: 'Carga al máximo permitido, con energía solar y con la red.',
    confirma: 'Carga al máximo permitido, con energía solar y con electricidad de la red. Si el coche está '
      + 'enchufado y la carga en pausa, se reanuda ahora. Nunca se pasa de la compra máxima de red de la casa.',
  },
  {
    k: 'Manual', titulo: 'MANUAL', emoji: '✋', icon: 'mdi:hand-back-right', c: C.casa,
    desc: 'El gestor deja de regular. Tú decides con «Cargar ahora» y «Detener la carga».',
    confirma: 'El gestor deja de regular con el sol. La carga no empieza ni se para sola: usa «Cargar ahora» y '
      + '«Detener la carga». Si ahora está cargando, sigue cargando. Solo se pausa si la casa compra a la red '
      + 'más de lo permitido.',
  },
];

const TIEMPO = {
  'clear-night': ['Despejado', 'mdi:weather-night'],
  cloudy: ['Nublado', 'mdi:weather-cloudy'],
  exceptional: ['Tiempo excepcional', 'mdi:alert-circle-outline'],
  fog: ['Niebla', 'mdi:weather-fog'],
  hail: ['Granizo', 'mdi:weather-hail'],
  lightning: ['Tormenta', 'mdi:weather-lightning'],
  'lightning-rainy': ['Tormenta con lluvia', 'mdi:weather-lightning-rainy'],
  partlycloudy: ['Parcialmente nublado', 'mdi:weather-partly-cloudy'],
  pouring: ['Lluvia intensa', 'mdi:weather-pouring'],
  rainy: ['Lluvia', 'mdi:weather-rainy'],
  snowy: ['Nieve', 'mdi:weather-snowy'],
  'snowy-rainy': ['Aguanieve', 'mdi:weather-snowy-rainy'],
  sunny: ['Soleado', 'mdi:weather-sunny'],
  windy: ['Viento', 'mdi:weather-windy'],
  'windy-variant': ['Viento y nubes', 'mdi:weather-windy-variant'],
};

const CARGA_EV = {
  0: 'Cargando', 1: 'Carga finalizada', 2: 'Carga en pausa', 3: 'Desenchufado', 4: 'Fallo de carga',
  5: 'Carga lenta', 6: 'Carga rápida', 7: 'Descargando', 8: 'Enchufado sin cargar',
  9: 'Carga lenta (objetivo alcanzado)', 10: 'Cargando (objetivo alcanzado)', 11: 'Carga rápida (objetivo alcanzado)',
  12: 'Enchufado', 13: 'Carga AC', 14: 'Carga DC', 15: 'Calibrando batería', 16: 'Desconocido',
};

const SIN_DATO = ['unknown', 'unavailable', 'none', ''];
const PEND_MAX = 180000;
const UMBRAL = 0.05;

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const fmt = (v, dec = 1) =>
  v === null || v === undefined || !Number.isFinite(v)
    ? 'Sin datos'
    : new Intl.NumberFormat('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(v);

const hora = (t) => {
  const d = new Date(t);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
};

const hace = (ms) => {
  if (ms === null || !Number.isFinite(ms)) return null;
  const m = Math.max(0, Math.round(ms / 60000));
  if (m < 1) return 'ahora mismo';
  if (m < 60) return `hace ${m}\u00a0min`;
  const h = Math.round(m / 60);
  if (h < 48) return `hace ${h}\u00a0h`;
  return `hace ${Math.round(h / 24)}\u00a0días`;
};

class HaEnergySimpleCard extends HTMLElement {
  setConfig(config) {
    if (!config || typeof config.entities !== 'object') throw new Error('Falta «entities» en la configuración');
    this._e = { ...config.entities };
    this._s = { ...(config.scripts || {}) };
    this._nav = { ...(config.navegacion || {}) };
    this._refs = null;
    this._html = {};
    if (!this.shadowRoot) {
      this.attachShadow({ mode: 'open' });
      this.shadowRoot.innerHTML = `<style>${ESTILO}</style>
        <div class="wrap"><div class="cols">
          <div class="col c1"><div data-b="a" class="b ba"></div><div data-b="c" class="b bc"></div></div>
          <div class="col c2"><div data-b="e" class="b be"></div><div data-b="b" class="b bb"></div><div data-b="d" class="b bd"></div></div>
        </div></div>
        <dialog aria-labelledby="dlg-t" aria-describedby="dlg-x"></dialog>`;
      this._dlg = this.shadowRoot.querySelector('dialog');
      this.shadowRoot.addEventListener('click', (ev) => this._onClick(ev));
      this._dlg.addEventListener('close', () => { if (!this._dlg.open) this._confirm = null; });
    }
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._suscribir();
    const refs = Object.values(this._e || {}).map((id) => hass.states[id]);
    if (this._refs && refs.length === this._refs.length && refs.every((r, i) => r === this._refs[i])) return;
    this._refs = refs;
    this._render();
  }

  connectedCallback() {
    clearTimeout(this._timer);
    const tick = () => { this._render(); this._timer = setTimeout(tick, 60000); };
    this._timer = setTimeout(tick, 60000);
    this._suscribir();
  }

  disconnectedCallback() {
    clearTimeout(this._timer);
    clearTimeout(this._errT);
    this._desuscribir();
  }

  getCardSize() { return 20; }

  getGridOptions() { return { columns: 'full' }; }

  _suscribir() {
    const id = this._e && this._e.tiempo;
    if (!id || this._sub || !this.isConnected || !this._hass || !this._hass.connection) return;
    try {
      this._sub = this._hass.connection
        .subscribeMessage((msg) => {
          this._fc = Array.isArray(msg && msg.forecast) ? msg.forecast : null;
          this._render();
        }, { type: 'weather/subscribe_forecast', entity_id: id, forecast_type: 'hourly' })
        .catch(() => { this._fc = null; return null; });
    } catch (e) {
      this._sub = null;
    }
  }

  _desuscribir() {
    if (!this._sub) return;
    this._sub.then((u) => typeof u === 'function' && u()).catch(() => {});
    this._sub = null;
  }

  _st(k) {
    const id = this._e && this._e[k];
    return id && this._hass && this._hass.states ? this._hass.states[id] : undefined;
  }

  _has(k) {
    const s = this._st(k);
    return !!s && !SIN_DATO.includes(String(s.state).toLowerCase());
  }

  _v(k) { return this._has(k) ? String(this._st(k).state) : null; }

  _a(k, a) {
    const s = this._st(k);
    return s && s.attributes ? s.attributes[a] : undefined;
  }

  _n(k) {
    if (!this._has(k)) return null;
    const v = parseFloat(this._st(k).state);
    return Number.isFinite(v) ? v : null;
  }

  _kw(k, negativoSinDato = false) {
    let v = this._n(k);
    if (v === null) return null;
    if ((this._a(k, 'unit_of_measurement') || '') === 'W') v /= 1000;
    if (negativoSinDato && v < 0) return null;
    return v;
  }

  _kwh(k) {
    let v = this._n(k);
    if (v === null) return null;
    const u = this._a(k, 'unit_of_measurement') || '';
    if (u === 'Wh') v /= 1000;
    else if (u === 'MWh') v *= 1000;
    return v;
  }

  _txt(k) {
    const s = this._st(k);
    if (!s || !this._has(k)) return null;
    try {
      if (this._hass && typeof this._hass.formatEntityState === 'function') {
        const t = this._hass.formatEntityState(s);
        if (t) return String(t);
      }
    } catch (e) {  }
    return String(s.state);
  }

  _datos() {
    const d = {};
    const now = Date.now();
    d.modo = this._v('modo');
    d.ordenes = this._v('ordenes');
    d.wb = this._v('estado_wallbox');
    d.wbKw = this._kw('potencia');
    d.conectado = this._v('conectado');
    d.diag = this._v('diagnostico');
    d.fase = this._a('proxima', 'fase') || null;
    const cu = this._v('proxima');
    d.cuando = cu && !Number.isNaN(Date.parse(cu)) ? Date.parse(cu) : null;
    d.cocheSol = this._kw('coche_solar');
    d.cocheRed = this._kw('coche_red');
    d.cargando = d.wb === 'Charging';
    d.wbSinCom = !!this._e.estado_wallbox && (d.wb === null || (!!this._e.potencia && d.wbKw === null)
      || (!!d.diag && (d.diag.includes('Wallbox: potencia') || d.diag.includes('Wallbox sin configurar'))));
    d.wbError = d.wb === 'Error';
    d.diagOtros = d.diag && d.diag !== 'OK'
      ? d.diag.split(' · ').filter((x) => !x.startsWith('Wallbox')) : [];

    d.soc = this._n('ev_bateria');
    d.km = this._n('ev_autonomia');
    const ult = this._a('ev_info', 'last_message_received');
    const ultD = ult ? new Date(/^\d+$/.test(String(ult)) ? Number(ult) * (String(ult).length <= 10 ? 1000 : 1) : String(ult)) : null;
    d.evEdad = ultD && !Number.isNaN(ultD.getTime()) ? now - ultD.getTime() : null;
    const cable = this._v('ev_conector');
    d.evCable = cable === null ? null : cable === 'plugged' ? 'Enchufado' : cable === 'unplugged' ? 'Sin enchufar' : this._txt('ev_conector');
    d.evCarga = this._v('ev_carga_activa');
    const ec = this._v('ev_estado_carga');
    d.evEstadoCarga = ec !== null && /^\d+$/.test(ec) ? (CARGA_EV[Number(ec)] || `Código ${ec}`) : this._txt('ev_estado_carga');

    d.fv = this._kw('fv', true);
    d.consumo = this._kw('consumo', true);
    d.compra = this._kw('red_compra');
    d.venta = this._kw('red_venta');
    d.redOk = d.compra !== null && d.venta !== null;
    d.fvHoy = this._kwh('fv_hoy');
    d.consumoHoy = this._kwh('consumo_hoy');
    d.compraHoy = this._kwh('compra_hoy');
    d.ventaHoy = this._kwh('venta_hoy');
    d.cocheSolHoy = this._kwh('coche_solar_hoy');

    d.temp = this._n('temperatura');
    d.tempFuente = 'estación';
    if (d.temp === null && this._has('tiempo')) {
      const t = parseFloat(this._a('tiempo', 'temperature'));
      if (Number.isFinite(t)) { d.temp = t; d.tempFuente = 'Met.no'; }
    }
    d.cielo = this._v('tiempo');
    const r24 = this._rango24(now);
    d.min24 = r24 ? r24.min : this._n('minima_24h');
    d.max24 = r24 ? r24.max : null;

    d.internet = this._e.internet ? (this._has('internet') ? this._v('internet') === 'on' : null) : true;
    const rc = this._has('red_conexion') ? String(this._v('red_conexion')).toLowerCase() : null;
    d.fueraDeRed = rc !== null && (rc.includes('off_grid') || rc.includes('off grid'));
    const alerta = this._st('aviso_oficial');
    d.alerta = null;
    if (alerta && alerta.state === 'on') {
      const lv = String(alerta.attributes.awareness_level || '').toLowerCase();
      const col = lv.includes('red') ? 'rojo' : lv.includes('orange') ? 'naranja' : lv.includes('yellow') ? 'amarillo' : '';
      d.alerta = { col, txt: alerta.attributes.headline || alerta.attributes.event || 'Aviso meteorológico vigente' };
    }
    return d;
  }

  _rango24(now) {
    if (!Array.isArray(this._fc) || !this._fc.length) return null;
    const t = this._fc
      .filter((x) => { const h = Date.parse(x.datetime); return Number.isFinite(h) && h >= now - 3600000 && h <= now + 24 * 3600000; })
      .map((x) => x.temperature)
      .filter((x) => typeof x === 'number' && Number.isFinite(x));
    return t.length ? { min: Math.min(...t), max: Math.max(...t) } : null;
  }

  _estadoCargador(d) {
    const kw = d.wbKw !== null ? `${fmt(d.wbKw, 1)}\u00a0kW` : null;
    if (d.wbSinCom) return { tono: 'mal', icon: 'mdi:cloud-off-outline', titulo: 'No se puede conectar con el cargador',
      texto: d.internet === false ? 'No hay Internet en casa: el cargador no responde.' : 'Los datos del cargador no llegan. Los botones pueden no funcionar hasta que vuelva la conexión.' };
    if (d.wbError) return { tono: 'mal', icon: 'mdi:alert-octagon-outline', titulo: 'El cargador indica un error',
      texto: 'Revisa el cargador o su aplicación. Mientras tanto, el coche no carga.' };
    if (d.cargando) {
      let titulo = 'Cargando';
      let texto = kw ? `El coche está recibiendo ${kw}.` : 'El cargador no da la potencia en este momento.';
      if (d.cocheSol !== null && d.cocheRed !== null) {
        const sol = d.cocheSol > UMBRAL;
        const red = d.cocheRed > UMBRAL;
        if (sol && red) { titulo = 'Cargando con sol y red'; texto = `Utilizando también electricidad de la red: ≈\u00a0${fmt(d.cocheSol, 1)}\u00a0kW del sol y ≈\u00a0${fmt(d.cocheRed, 1)}\u00a0kW de la red.`; }
        else if (red) { titulo = 'Cargando con electricidad de la red'; texto = kw ? `El coche recibe ${kw}, todo comprado a la red (≈).` : texto; }
        else if (sol) { titulo = 'Cargando con energía solar'; texto = kw ? `El coche recibe ${kw}, todo del sol (≈).` : texto; }
      } else texto += ' No se puede calcular ahora cuánto viene del sol.';
      if (d.fase === 'parando') texto += ` Se parará ${d.cuando ? `hacia las ${hora(d.cuando)} ` : ''}si no vuelve a sobrar energía.`;
      return { tono: 'ok', icon: 'mdi:ev-station', titulo, texto };
    }
    if (d.conectado === 'off') return { tono: 'neutro', icon: 'mdi:power-plug-off-outline', titulo: 'Coche no enchufado',
      texto: 'Enchufa el coche para poder cargar.' };
    if (d.conectado === null) return { tono: 'aviso', icon: 'mdi:help-circle-outline', titulo: 'No podemos confirmar si el coche está enchufado',
      texto: 'El cargador no da su estado ahora.' };
    if (d.wb === 'Waiting for car demand' || d.wb === 'Scheduled' || d.fase === 'coche_lleno')
      return { tono: 'ok', icon: 'mdi:battery-check', titulo: 'El coche no pide carga',
        texto: 'Puede estar lleno o tener una carga programada en el propio coche.' };
    if (d.ordenes === 'off')
      return { tono: 'neutro', icon: 'mdi:pause-circle-outline', titulo: 'Carga detenida',
        texto: 'El control automático está desactivado. Para cargar, pulsa «Cargar ahora».' };
    if (d.fase === 'detenido' || (d.diagOtros.length && (d.modo === 'Excedente solar' || d.modo === 'Solar + red')))
      return { tono: 'aviso', icon: 'mdi:help-circle-outline', titulo: 'No podemos confirmar el estado de la instalación',
        texto: 'Faltan datos de las placas o de la red, así que la carga solar no arranca sola. Puedes usar «Cargar ahora».' };
    if (d.fase === 'arrancando') return { tono: 'ok', icon: 'mdi:timer-play-outline', titulo: 'La carga va a empezar',
      texto: d.cuando ? `El gestor empezará a cargar hacia las ${hora(d.cuando)}.` : 'El gestor empezará a cargar en unos minutos.' };
    if (d.fase === 'esperando_sol' && d.modo === 'Manual') return { tono: 'aviso', icon: 'mdi:transmission-tower', titulo: 'Carga en pausa por la red',
      texto: 'La casa está comprando a la red todo lo permitido. Seguirá sola cuando haya margen.' };
    if (d.fase === 'esperando_sol') return { tono: 'neutro', icon: 'mdi:weather-sunset', titulo: 'Esperando a que haya suficiente sol',
      texto: 'Empezará sola cuando sobre energía solar. Si tienes prisa, elige otro modo o pulsa «Cargar ahora».' };
    if (d.fase === 'esperando_red') return { tono: 'aviso', icon: 'mdi:transmission-tower', titulo: 'Esperando margen en la red de casa',
      texto: 'La casa ya compra a la red todo lo permitido. La carga empezará cuando haya margen.' };
    if (d.modo === 'Manual' || d.fase === 'manual') return { tono: 'neutro', icon: 'mdi:pause-circle-outline', titulo: 'Carga detenida',
      texto: 'En modo MANUAL la carga no empieza sola. Pulsa «Cargar ahora» para empezar.' };
    if (d.wb === 'Paused') return { tono: 'neutro', icon: 'mdi:pause-circle-outline', titulo: 'Carga en pausa', texto: 'El coche está enchufado y la carga en pausa.' };
    return { tono: 'neutro', icon: 'mdi:ev-plug-type2', titulo: 'Coche enchufado, sin cargar', texto: 'El coche está enchufado y no está cargando.' };
  }

  _avisos(d) {
    const l = new Map();
    const add = (k, tono, icon, txt) => { if (!l.has(k)) l.set(k, { tono, icon, txt }); };
    if (d.internet === false) add('internet', 'mal', 'mdi:wan', 'Sin Internet en casa: el cargador y el coche no se actualizan.');
    if (d.fueraDeRed) add('red', 'mal', 'mdi:transmission-tower-off', 'La instalación indica que la casa no está conectada a la red eléctrica.');
    if (this._e.fv && d.fv === null) add('inversor_ok', 'aviso', 'mdi:solar-power-variant', 'No llegan los datos de las placas solares.');
    else if (this._e.red_compra && !d.redOk) add('inversor_ok', 'aviso', 'mdi:transmission-tower', 'No llegan los datos de la red eléctrica.');
    if (d.wbSinCom) add('wallbox', 'mal', 'mdi:ev-station', 'No se puede conectar con el cargador.');
    else if (d.wbError) add('wallbox', 'mal', 'mdi:alert-octagon-outline', 'El cargador indica un error.');
    if (!d.wbSinCom && d.diagOtros.length && d.modo !== 'Manual' && d.modo !== 'Carga rápida')
      add('gestor', 'aviso', 'mdi:ev-station', 'La carga solar automática está parada porque faltan datos de la instalación. Detalle en el panel Cargador.');
    if (d.alerta) add('aemet', d.alerta.col === 'rojo' || d.alerta.col === 'naranja' ? 'mal' : 'aviso', 'mdi:alert',
      `Aviso meteorológico${d.alerta.col ? ' ' + d.alerta.col : ''} de oficial: ${d.alerta.txt}`);
    return [...l.values()];
  }

  _render() {
    if (!this.shadowRoot || !this._e) return;
    let d;
    try {
      d = this._datos();
    } catch (e) {
      d = null;
    }
    const bloques = d
      ? { a: this._bCargador(d), b: this._bEnergia(d), c: this._bCoche(d), d: this._bTiempo(d), e: this._bAvisos(d) }
      : { a: `<section class="card"><p class="nota">No se han podido leer los datos.</p></section>`, b: '', c: '', d: '', e: '' };
    const activo = this.shadowRoot.activeElement;
    const foco = activo && activo.dataset ? activo.dataset.k : null;
    for (const [k, html] of Object.entries(bloques)) {
      if (this._html[k] === html) continue;
      this._html[k] = html;
      const el = this.shadowRoot.querySelector(`[data-b="${k}"]`);
      if (el) el.innerHTML = html;
    }
    if (foco && this.shadowRoot.activeElement !== activo) {
      const b = this.shadowRoot.querySelector(`[data-k="${foco}"]`);
      if (b && typeof b.focus === 'function') b.focus();
    }
  }

  _enlace(clave, texto) {
    const ruta = this._nav[clave];
    if (!ruta) return '';
    const panel = String(ruta).split('/').filter(Boolean)[0];
    const pan = this._hass && this._hass.panels;
    if (pan && typeof pan === 'object' && Object.keys(pan).length && panel && !pan[panel]) return '';
    return `<a class="enlace" href="${esc(ruta)}" data-act="nav" data-arg="${esc(ruta)}" data-k="nav-${esc(clave)}">
      <ha-icon icon="mdi:arrow-right-circle-outline" aria-hidden="true"></ha-icon><span>${esc(texto)}</span></a>`;
  }

  _cab(id, icon, color, titulo) {
    return `<h2 id="${id}"><span class="ico" style="--c:${color}" aria-hidden="true"><ha-icon icon="${icon}"></ha-icon></span><span>${esc(titulo)}</span></h2>`;
  }

  _bCargador(d) {
    this._revisarPend(d);
    const st = this._estadoCargador(d);
    const tonoC = { ok: C.ok, aviso: C.aviso, mal: C.mal, neutro: C.casa }[st.tono];
    const tonoTxt = { ok: 'Correcto', aviso: 'Atención', mal: 'Problema', neutro: 'Información' }[st.tono];
    const modoAct = MODOS.find((m) => m.k === d.modo);

    const potencia = `<div class="dato"><span class="et">Potencia de carga</span>
      <span class="val">${d.wbKw === null ? 'Sin datos' : `${fmt(d.wbKw, 1)}\u00a0kW`}</span></div>`;
    const modoTxt = `<div class="dato"><span class="et">Modo elegido</span>
      <span class="val">${modoAct ? `${esc(modoAct.titulo)}` : d.modo === null ? 'Sin datos' : esc(d.modo)}</span></div>`;

    const soc = d.soc;
    const barra = soc === null ? '' : `<div class="barra" role="presentation"><span style="width:${Math.max(0, Math.min(100, soc))}%;background:${soc < 20 ? C.mal : C.coche}"></span></div>`;
    const viejo = d.evEdad !== null && d.evEdad > 3600000 ? `<p class="nota">Dato del coche ${esc(hace(d.evEdad))}.</p>` : '';
    const ev = (this._e.ev_bateria || this._e.ev_autonomia) ? `<div class="ev">
        <div class="ev-t"><ha-icon icon="mdi:car-electric" style="color:${C.coche}" aria-hidden="true"></ha-icon><span>Vehículo eléctrico</span></div>
        <div class="ev-v"><span class="val grande">${soc === null ? 'Sin datos' : `${fmt(soc, 0)}\u00a0%`}</span>
          <span class="val">${d.km === null ? 'Autonomía sin datos' : `${fmt(d.km, 0)}\u00a0km de autonomía`}</span></div>
        ${barra}${viejo}</div>` : '';

    let accion = '';
    const pend = this._pend;
    if (pend && (pend.tipo === 'pausar' || pend.tipo === 'reanudar')) {
      accion = `<p class="pend" role="status"><ha-icon icon="mdi:timer-sand" aria-hidden="true"></ha-icon>${esc(pend.texto)}</p>`;
    } else if (d.cargando && this._s.pausar) {
      accion = `<button class="accion" style="${relleno(C.mal)}" data-act="pausar" data-k="pausar">
        <ha-icon icon="mdi:stop-circle-outline" aria-hidden="true"></ha-icon><span><b>Detener la carga</b><small>El cargador pasa a MANUAL</small></span></button>`;
    } else if (d.conectado === 'on' && d.wb !== null && !d.wbSinCom && this._s.reanudar) {
      accion = `<button class="accion" style="${relleno(C.ok)}" data-act="reanudar" data-k="reanudar">
        <ha-icon icon="mdi:play-circle-outline" aria-hidden="true"></ha-icon><span><b>Cargar ahora</b><small>Con sol o con red · pasa a MANUAL</small></span></button>`;
    }

    const sinModo = d.modo === null;
    const modos = MODOS.map((m) => {
      const act = d.modo === m.k;
      const yendo = pend && pend.tipo === 'modo' && pend.modo === m.k;
      return `<button class="modo${act ? ' on' : ''}" style="--c:${m.c}" aria-pressed="${act}" data-k="modo-${esc(m.k)}"
          ${act ? '' : sinModo ? 'disabled' : `data-act="modo" data-arg="${esc(m.k)}"`}>
        <span class="mi" aria-hidden="true"><ha-icon icon="${yendo ? 'mdi:timer-sand' : m.icon}"></ha-icon></span>
        <span class="mt"><b>${esc(m.titulo)} <span aria-hidden="true">${m.emoji}</span></b><small>${esc(m.desc)}</small>
          ${act ? '<span class="activo"><ha-icon icon="mdi:check-circle" aria-hidden="true"></ha-icon>Modo activo</span>' : ''}
          ${yendo ? '<span class="activo yendo">Cambiando…</span>' : ''}</span></button>`;
    }).join('');

    const sinModoTxt = sinModo ? `<p class="aviso-linea" role="note"><ha-icon icon="mdi:help-circle-outline" aria-hidden="true"></ha-icon>
          <span>No se puede leer el modo del cargador ahora mismo. Los botones de modo están desactivados hasta que vuelva el dato.</span></p>` : '';
    const obs = d.ordenes === 'off'
      ? `<p class="aviso-linea" role="note"><ha-icon icon="mdi:eye-outline" aria-hidden="true"></ha-icon>
          <span>El control automático está desactivado: elegir un modo no envía órdenes al cargador. «Cargar ahora» y «Detener la carga» sí funcionan.</span></p>` : '';
    const err = this._err ? `<p class="error" role="alert"><ha-icon icon="mdi:alert-circle-outline" aria-hidden="true"></ha-icon><span>No se pudo enviar la orden: ${esc(this._err)}</span></p>` : '';

    return `<section class="card principal" aria-labelledby="t-a">
      ${this._cab('t-a', 'mdi:ev-station', C.coche, 'Cargador del coche')}
      <div class="estado" style="--c:${tonoC}">
        <span class="ico grande" aria-hidden="true"><ha-icon icon="${st.icon}"></ha-icon></span>
        <div><p class="tono">${tonoTxt}</p><p class="titulo" role="status">${esc(st.titulo)}</p><p class="texto">${esc(st.texto)}</p></div>
      </div>
      <div class="datos">${potencia}${modoTxt}</div>
      ${ev}
      ${err}
      ${accion}
      <h3 id="t-modos">¿Cómo quieres cargar?</h3>
      ${sinModoTxt}${obs}
      <div class="modos" role="group" aria-labelledby="t-modos">${modos}</div>
      ${this._enlace('cargador', 'Abrir el panel completo del Cargador')}
    </section>`;
  }

  _bEnergia(d) {
    const kw = (v) => (v === null ? 'Sin datos' : `${fmt(v, 1)}\u00a0kW`);
    let redTit = 'Red eléctrica';
    let redVal = 'Sin datos';
    let redCol = C.casa;
    let redIco = 'mdi:transmission-tower';
    if (d.redOk) {
      if (d.compra > UMBRAL) { redTit = 'Comprando de la red'; redVal = kw(d.compra); redCol = C.red; redIco = 'mdi:transmission-tower-import'; }
      else if (d.venta > UMBRAL) { redTit = 'Vendiendo a la red'; redVal = kw(d.venta); redCol = C.venta; redIco = 'mdi:transmission-tower-export'; }
      else { redTit = 'Sin comprar ni vender'; redVal = kw(0); }
    }
    const ficha = (icon, color, titulo, valor, extra = '') => `<div class="ficha" style="--c:${color}">
      <span class="ico" aria-hidden="true"><ha-icon icon="${icon}"></ha-icon></span>
      <div><p class="et">${esc(titulo)}</p><p class="val grande">${esc(valor)}</p>${extra}</div></div>`;
    const cocheExtra = d.cargando && d.wbKw !== null
      ? `<p class="nota">Incluye el coche: ${esc(kw(d.wbKw))}</p>` : '<p class="nota">Toda la casa, coche incluido</p>';
    const fichas = ficha('mdi:solar-power-variant', C.solar, 'Sol produciendo', kw(d.fv))
      + ficha('mdi:home-lightning-bolt-outline', C.casa, 'Consumo total', kw(d.consumo), cocheExtra)
      + ficha(redIco, redCol, redTit, redVal);

    let reparto = '';
    if (d.consumo !== null && d.redOk && d.consumo > UMBRAL) {
      const red = Math.min(Math.max(d.compra, 0), d.consumo);
      const sol = d.consumo - red;
      const ps = Math.round((sol / d.consumo) * 100);
      reparto = `<div class="reparto">
        <p class="et">De dónde sale lo que se consume ahora (≈)</p>
        <div class="barra doble" role="img" aria-label="Del sol ${ps} por ciento, de la red ${100 - ps} por ciento">
          <span style="width:${ps}%;background:${C.solar}"></span><span style="width:${100 - ps}%;background:${C.red}"></span></div>
        <div class="leyenda"><span><i style="background:${C.solar}"></i>Del sol ${ps}\u00a0%</span><span><i style="background:${C.red}"></i>De la red ${100 - ps}\u00a0%</span></div>
      </div>`;
    }

    const fila = (icon, color, txt, v, nota = '') => `<li><span class="li-t"><ha-icon icon="${icon}" style="color:${color}" aria-hidden="true"></ha-icon>${esc(txt)}</span>
      <span class="li-v">${v === null ? 'Sin datos' : `${fmt(v, 1)}\u00a0kWh`}${nota}</span></li>`;
    const hoy = `<h3>Hoy</h3><ul class="lista">
      ${this._e.fv_hoy ? fila('mdi:solar-power-variant', C.solar, 'Energía solar producida', d.fvHoy) : ''}
      ${this._e.consumo_hoy ? fila('mdi:home-lightning-bolt-outline', C.casa, 'Consumo total (coche incluido)', d.consumoHoy) : ''}
      ${this._e.compra_hoy ? fila('mdi:transmission-tower-import', C.red, 'Comprado a la red', d.compraHoy) : ''}
      ${this._e.venta_hoy ? fila('mdi:transmission-tower-export', C.venta, 'Vendido a la red', d.ventaHoy) : ''}
      ${this._e.coche_solar_hoy && d.cocheSolHoy !== null ? fila('mdi:car-electric', C.coche, 'Sol que ha ido al coche', d.cocheSolHoy, ' <small>(cálculo)</small>') : ''}
    </ul>`;

    return `<section class="card" aria-labelledby="t-b">
      ${this._cab('t-b', 'mdi:home-lightning-bolt', C.solar, 'Energía de casa')}
      <div class="fichas">${fichas}</div>
      ${reparto}
      ${hoy}
      ${this._enlace('energia', 'Abrir el panel completo de Energía')}
    </section>`;
  }

  _bCoche(d) {
    const fila = (txt, v) => `<li><span class="li-t">${esc(txt)}</span><span class="li-v">${esc(v ?? 'Sin datos')}</span></li>`;
    const carga = d.evCarga === null ? (d.evEstadoCarga || null) : d.evCarga === 'on' ? 'Cargando' : (d.evEstadoCarga || 'No está cargando');
    return `<section class="card" aria-labelledby="t-c">
      ${this._cab('t-c', 'mdi:car-electric', C.coche, 'Vehículo eléctrico')}
      <ul class="lista">
        ${this._e.ev_conector ? fila('Cable (según el coche)', d.evCable) : ''}
        ${this._e.ev_carga_activa || this._e.ev_estado_carga ? fila('Carga (según el coche)', carga) : ''}
        ${this._e.ev_info ? fila('Última actualización', d.evEdad === null ? null : hace(d.evEdad)) : ''}
      </ul>
      <p class="nota">La batería y la autonomía están arriba, en el cargador.</p>
      ${this._enlace('coche', 'Abrir el panel completo del vehículo')}
    </section>`;
  }

  _bTiempo(d) {
    const [cielo, icon] = TIEMPO[d.cielo] || [d.cielo ? d.cielo : 'Sin datos', 'mdi:weather-partly-cloudy'];
    const t = (v) => (v === null ? 'Sin datos' : `${fmt(v, 0)}\u00a0°C`);
    let helada = '';
    if (d.min24 !== null && d.min24 <= 2) helada = `<p class="aviso-linea"><ha-icon icon="mdi:snowflake" aria-hidden="true"></ha-icon><span>${d.min24 <= 0 ? 'Se espera helada' : 'Puede helar en el suelo'} en las próximas 24\u00a0h.</span></p>`;
    return `<section class="card" aria-labelledby="t-d">
      ${this._cab('t-d', icon, C.red, 'Tiempo')}
      <div class="tiempo">
        <p class="val enorme">${t(d.temp)}</p>
        <div><p class="titulo">${esc(cielo)}</p><p class="nota">${d.temp === null ? '' : d.tempFuente === 'estación' ? 'Medida en la estación' : 'Según la previsión de Met.no'}</p></div>
      </div>
      <ul class="lista">
        <li><span class="li-t">Mínima próximas 24\u00a0h</span><span class="li-v">${t(d.min24)}</span></li>
        <li><span class="li-t">Máxima próximas 24\u00a0h</span><span class="li-v">${t(d.max24)}</span></li>
      </ul>
      ${helada}
      ${this._enlace('tiempo', 'Abrir el panel completo de Meteorología')}
    </section>`;
  }

  _bAvisos(d) {
    const l = this._avisos(d);
    if (!l.length) return `<section class="card discreto" aria-labelledby="t-e">
      <h2 id="t-e" class="ok"><ha-icon icon="mdi:check-circle-outline" style="color:${C.ok}" aria-hidden="true"></ha-icon><span>Avisos: todo en orden</span></h2>
    </section>`;
    const col = { mal: C.mal, aviso: C.aviso };
    return `<section class="card" aria-labelledby="t-e">
      ${this._cab('t-e', 'mdi:alert-outline', C.aviso, l.length === 1 ? '1 aviso' : `${l.length} avisos`)}
      <ul class="avisos">${l.map((a) => `<li style="--c:${col[a.tono]}"><ha-icon icon="${a.icon}" aria-hidden="true"></ha-icon><span>${esc(a.txt)}</span></li>`).join('')}</ul>
    </section>`;
  }

  _onClick(ev) {
    const el = ev.composedPath().find((x) => x && x.dataset && x.dataset.act);
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'nav') { ev.preventDefault(); this._navegar(el.dataset.arg); return; }
    if (act === 'modo') this._pedirModo(el.dataset.arg);
    else if (act === 'pausar') this._abrir({
      titulo: '¿Detener la carga?', color: C.mal, boton: 'Detener la carga', icon: 'mdi:stop-circle-outline',
      texto: 'La carga se detiene y el cargador pasa a modo MANUAL: no volverá a cargar solo hasta que pulses «Cargar ahora» o elijas otro modo. El cargador tarda hasta 2 minutos en responder.',
      ejecutar: () => this._script('pausar', { tipo: 'pausar', texto: 'Orden de detener enviada. El cargador tarda hasta 2 minutos en responder.' }),
    });
    else if (act === 'reanudar') this._abrir({
      titulo: '¿Cargar ahora?', color: C.ok, boton: 'Cargar ahora', icon: 'mdi:play-circle-outline',
      texto: 'El coche empieza a cargar ya, con energía solar o con electricidad de la red, y el cargador pasa a modo MANUAL. Si la casa compra a la red más de lo permitido, el gestor baja la potencia o hace una pausa. El cargador tarda 1–3 minutos en empezar.',
      ejecutar: () => this._script('reanudar', { tipo: 'reanudar', texto: 'Orden de cargar enviada. El cargador tarda 1–3 minutos en empezar.' }),
    });
    else if (act === 'si') this._aceptar();
    else if (act === 'no') this._cerrar();
  }

  _pedirModo(modo) {
    const m = MODOS.find((x) => x.k === modo);
    if (!m || !this._e.modo) return;
    const obs = this._v('ordenes') === 'off'
      ? ' Ahora el control automático está desactivado: el modo cambia, pero no se envía ninguna orden al cargador.' : '';
    this._abrir({
      titulo: `¿Cambiar a ${m.titulo}?`, color: m.c, boton: `Cambiar a ${m.titulo}`, icon: m.icon,
      texto: m.confirma + obs,
      ejecutar: () => this._llamar('input_select', 'select_option', { entity_id: this._e.modo, option: modo },
        { tipo: 'modo', modo, texto: `Cambiando a ${m.titulo}…` }),
    });
  }

  _script(clave, pend) {
    const id = this._s[clave];
    if (!id || !String(id).startsWith('script.')) return this._error(`falta «scripts.${clave}» en la configuración`);
    return this._llamar('script', String(id).slice(7), {}, pend);
  }

  _llamar(dominio, servicio, datos, pend) {
    if (!this._hass || typeof this._hass.callService !== 'function') return this._error('Home Assistant no está disponible');
    this._pend = { ...pend, desde: Date.now(), wb: this._v('estado_wallbox') };
    this._err = null;
    this._render();
    return Promise.resolve()
      .then(() => this._hass.callService(dominio, servicio, datos))
      .catch((e) => {
        this._pend = null;
        this._error(e && e.message ? e.message : 'la orden no se pudo enviar');
      });
  }

  _revisarPend(d) {
    const p = this._pend;
    if (!p) return;
    const hecho = Date.now() - p.desde > PEND_MAX
      || (p.tipo === 'modo' && d.modo === p.modo)
      || (p.tipo === 'pausar' && d.wb !== null && d.wb !== 'Charging')
      || (p.tipo === 'reanudar' && d.wb === 'Charging');
    if (hecho) this._pend = null;
  }

  _error(txt) {
    this._err = txt;
    clearTimeout(this._errT);
    this._errT = setTimeout(() => { this._err = null; this._render(); }, 15000);
    this._render();
  }

  _abrir(c) {
    this._confirm = c;
    this._dlg.innerHTML = `<div class="dlg" style="--c:${c.color};${relleno(c.color)}">
      <h2 id="dlg-t"><ha-icon icon="${c.icon}" aria-hidden="true"></ha-icon><span>${esc(c.titulo)}</span></h2>
      <p id="dlg-x">${esc(c.texto)}</p>
      <div class="botones">
        <button class="no" data-act="no">Cancelar</button>
        <button class="si" data-act="si">${esc(c.boton)}</button>
      </div></div>`;
    if (!this._dlg.open && typeof this._dlg.showModal === 'function') this._dlg.showModal();
    const b = this._dlg.querySelector('[data-act="no"]');
    if (b && typeof b.focus === 'function') b.focus();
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

  _navegar(ruta) {
    if (!ruta) return;
    window.history.pushState(null, '', ruta);
    window.dispatchEvent(new CustomEvent('location-changed', { bubbles: true, composed: true }));
  }
}

const ESTILO = `
:host { display: block; --fg: var(--primary-text-color, #172536); --fg2: var(--secondary-text-color, #5b6878);
  --bg: var(--card-background-color, #fff); --borde: var(--divider-color, #e4eaf0); }
* { box-sizing: border-box; }
.wrap { container-type: inline-size; max-width: 90rem; margin: 0 auto; padding: 8px; }
.cols { display: flex; flex-direction: column; gap: 1rem; }
.col { display: contents; }
.ba { order: 1; } .bb { order: 2; } .bc { order: 3; } .bd { order: 4; } .be { order: 5; }
.b:empty { display: none; }
@container (min-width: 52rem) {
  .cols { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); align-items: start; gap: 1rem; }
  .col { display: flex; flex-direction: column; gap: 1rem; min-width: 0; }
}
.card { background: var(--bg); color: var(--fg); border: 1px solid var(--borde); border-radius: 1rem;
  padding: 1rem; box-shadow: 0 1px 3px rgba(23,37,54,.06); min-width: 0; overflow-wrap: break-word; hyphens: manual; }
.card.principal { border-top: 0.35rem solid ${C.coche}; }
.card.discreto { padding: 0.75rem 1rem; }
h2 { display: flex; align-items: center; gap: 0.6rem; margin: 0 0 0.85rem; font-size: 1.25rem; line-height: 1.3; font-weight: 700; }
h2.ok { margin: 0; font-size: 1.05rem; font-weight: 600; color: var(--fg2); }
h3 { margin: 1.1rem 0 0.6rem; font-size: 1.1rem; line-height: 1.3; }
p { margin: 0; }
.ico { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 2.4rem; height: 2.4rem;
  border-radius: 50%; color: var(--c); background: color-mix(in srgb, var(--c) 15%, transparent); }
.ico.grande { width: 3.2rem; height: 3.2rem; }
ha-icon { --mdc-icon-size: 1.5em; flex: none; }
.ico.grande ha-icon { --mdc-icon-size: 1.9rem; }
.estado { display: flex; gap: 0.85rem; align-items: flex-start; padding: 0.9rem; border-radius: 0.85rem;
  background: color-mix(in srgb, var(--c) 10%, transparent); border-left: 0.35rem solid var(--c); }
.estado .tono { font-size: 0.95rem; font-weight: 700; color: var(--fg2); text-transform: uppercase; letter-spacing: 0.03em; }
.titulo { font-size: 1.35rem; font-weight: 700; line-height: 1.25; }
.texto { margin-top: 0.3rem; font-size: 1rem; line-height: 1.4; }
.datos { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr)); gap: 0.6rem; margin-top: 0.85rem; }
.dato, .ev { background: var(--secondary-background-color, #f8fafc); border-radius: 0.75rem; padding: 0.7rem 0.85rem; min-width: 0; }
.et { display: block; font-size: 0.95rem; color: var(--fg2); line-height: 1.3; }
.val { display: block; font-size: 1.15rem; font-weight: 700; line-height: 1.3; }
.val.grande { font-size: 1.6rem; }
.val.enorme { font-size: clamp(2rem, 14cqi, 2.6rem); line-height: 1.1; }
.ev { margin-top: 0.6rem; }
.ev-t { display: flex; align-items: center; gap: 0.5rem; font-weight: 600; font-size: 1rem; }
.ev-v { display: flex; flex-wrap: wrap; align-items: baseline; column-gap: 1rem; row-gap: 0.2rem; margin-top: 0.3rem; }
.barra { display: flex; height: 0.75rem; border-radius: 0.4rem; overflow: hidden; background: var(--borde); margin-top: 0.5rem; }
.barra span { display: block; height: 100%; }
.nota { font-size: 0.95rem; color: var(--fg2); line-height: 1.35; margin-top: 0.3rem; }
button, a.enlace { font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
button:focus-visible, a.enlace:focus-visible { outline: 3px solid var(--primary-color, #3478d4); outline-offset: 2px; }
.accion { display: flex; align-items: center; gap: 0.75rem; width: 100%; min-height: max(48px, 3.5rem); margin-top: 0.85rem;
  padding: 0.75rem 1rem; border-radius: 0.85rem; border: 2px solid var(--bg-b); background: var(--bg-b); color: var(--fg-b); text-align: left; }
.accion ha-icon { --mdc-icon-size: 2rem; }
.accion b { display: block; font-size: 1.2rem; line-height: 1.25; }
.accion small { display: block; font-size: 0.95rem; line-height: 1.3; opacity: 0.95; }
.modos { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); gap: 0.65rem; }
.modo { display: flex; align-items: flex-start; gap: 0.75rem; min-height: max(48px, 3rem); width: 100%; padding: 0.85rem;
  border-radius: 0.85rem; border: 2px solid var(--borde); background: var(--bg); text-align: left; min-width: 0; }
.modo .mi { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 2.6rem; height: 2.6rem;
  border-radius: 50%; color: var(--c); background: color-mix(in srgb, var(--c) 15%, transparent); }
.modo .mt { min-width: 0; }
.modo b { display: block; font-size: 1.1rem; line-height: 1.25; letter-spacing: 0.02em; }
.modo small { display: block; margin-top: 0.25rem; font-size: 1rem; line-height: 1.4; color: var(--fg); }
.modo:disabled { opacity: 0.6; cursor: not-allowed; }
.modo.on { border-width: 3px; border-color: var(--c); background: color-mix(in srgb, var(--c) 12%, var(--bg)); cursor: default; }
.modo.on .mi { background: var(--c); color: var(--bg); }
.activo { display: inline-flex; align-items: center; gap: 0.3rem; margin-top: 0.45rem; padding: 0.2rem 0.6rem; border-radius: 1rem;
  font-size: 0.95rem; font-weight: 700; background: var(--fg); color: var(--bg); }
.activo.yendo { background: var(--fg2); }
.activo ha-icon { --mdc-icon-size: 1.1rem; }
.aviso-linea, .error, .pend { display: flex; gap: 0.6rem; align-items: flex-start; margin: 0.6rem 0; padding: 0.7rem 0.85rem;
  border-radius: 0.75rem; font-size: 1rem; line-height: 1.4; }
.aviso-linea { background: color-mix(in srgb, ${C.aviso} 12%, transparent); }
.error { background: color-mix(in srgb, ${C.mal} 14%, transparent); }
.pend { background: var(--secondary-background-color, #f8fafc); margin-top: 0.85rem; }
a.enlace { display: flex; align-items: center; gap: 0.6rem; min-height: max(48px, 3rem); margin-top: 1rem; padding: 0.6rem 0.9rem;
  border-radius: 0.75rem; border: 1px solid var(--borde); text-decoration: none; font-weight: 600; font-size: 1rem;
  color: var(--primary-color, #3478d4); background: var(--secondary-background-color, #f8fafc); }
.fichas { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 13em), 1fr)); gap: 0.6rem; }
.ficha { display: flex; flex-direction: row; gap: 0.75rem; align-items: center; padding: 0.75rem; border-radius: 0.75rem; min-width: 0;
  background: color-mix(in srgb, var(--c) 9%, transparent); }
.ficha > div { min-width: 0; }
.reparto { margin-top: 0.85rem; }
.barra.doble { height: 1rem; margin-top: 0.4rem; }
.leyenda { display: flex; flex-wrap: wrap; gap: 0.3rem 1.2rem; margin-top: 0.4rem; font-size: 0.95rem; }
.leyenda i { display: inline-block; width: 0.8rem; height: 0.8rem; border-radius: 0.2rem; margin-right: 0.35rem; vertical-align: -0.05rem; }
.lista { list-style: none; margin: 0; padding: 0; }
.lista li { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 0.2rem 1rem;
  padding: 0.6rem 0; border-bottom: 1px solid var(--borde); font-size: 1rem; line-height: 1.35; }
.lista li:last-child { border-bottom: 0; }
.li-t { display: inline-flex; gap: 0.5rem; align-items: center; min-width: 0; }
.li-v { font-weight: 700; font-size: 1.1rem; }
.li-v small { font-weight: 400; font-size: 0.95rem; color: var(--fg2); }
.tiempo { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1rem; margin-bottom: 0.4rem; }
.avisos { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.5rem; }
.avisos li { display: flex; gap: 0.6rem; align-items: flex-start; padding: 0.7rem 0.85rem; border-radius: 0.75rem;
  border-left: 0.3rem solid var(--c); background: color-mix(in srgb, var(--c) 10%, transparent); font-size: 1rem; line-height: 1.4; }
.avisos li ha-icon { color: var(--c); }
dialog { border: 0; border-radius: 1rem; padding: 0; width: min(32rem, calc(100vw - 1.5rem)); max-height: calc(100dvh - 1.5rem);
  overflow: auto; background: var(--bg); color: var(--fg); box-shadow: 0 10px 40px rgba(0,0,0,.3); }
dialog::backdrop { background: rgba(23,37,54,.45); }
.dlg { padding: 1.1rem; border-top: 0.4rem solid var(--c); overflow-wrap: break-word; }
.dlg h2 ha-icon { color: var(--c); }
.dlg p { font-size: 1.05rem; line-height: 1.45; }
.botones { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 1.1rem; }
.botones button { flex: 1 1 10rem; min-height: max(48px, 3rem); padding: 0.6rem 1rem; border-radius: 0.75rem; font-weight: 700; font-size: 1.05rem; }
.botones .no { border: 2px solid var(--borde); background: var(--bg); }
.botones .si { border: 2px solid var(--bg-b); background: var(--bg-b); color: var(--fg-b); }
@container (max-width: 19rem) {
  h2 > .ico, .estado > .ico, .ficha > .ico, .accion > ha-icon, .modo > .mi, .ev-t > ha-icon, .li-t > ha-icon,
  .dlg h2 > ha-icon, a.enlace > ha-icon { display: none; }
  .val.grande { font-size: 1.5rem; }
  .card { padding: 12px 10px; border-radius: 12px; }
  .estado { padding: 10px; border-left-width: 5px; }
  .dato, .ev, .ficha, .modo, .accion, .aviso-linea, .error, .pend, .avisos li, a.enlace { padding: 10px; }
  .lista li { display: block; }
  .li-v { display: block; }
}
@media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
`;

if (!customElements.get('ha-energy-simple-card')) {
  customElements.define('ha-energy-simple-card', HaEnergySimpleCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: 'ha-energy-simple-card',
    name: 'HA Energy Sencillo',
    description: 'Panel sencillo y accesible para el móvil: cargador del coche, energía de casa, vehículo, tiempo y avisos.',
  });
  console.info(`%c HA-ENERGY-SIMPLE-CARD %c v${VERSION} `, 'background:#8B6CD9;color:#fff', 'background:#333;color:#fff');
}
