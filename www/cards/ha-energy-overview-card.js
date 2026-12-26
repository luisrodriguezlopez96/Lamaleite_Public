const VERSION = '2.0.2';

const POS = { solar: [57, 25], casa: [44, 50], red: [14, 58], wallbox: [60, 63], coche: [74, 45] };

const C = {
  solar: '#E9A936',
  import: '#3478D4',
  export: '#269B6B',
  house: '#718092',
  car: '#8B6CD9',
  ok: '#269B6B',
  warn: '#E9A936',
  bad: '#d95757',
  frio: '#5AB0F0',
};

const WEATHER = {
  'clear-night': ['Despejado', 'mdi:weather-night'],
  cloudy: ['Nublado', 'mdi:weather-cloudy'],
  exceptional: ['Excepcional', 'mdi:alert-circle-outline'],
  fog: ['Niebla', 'mdi:weather-fog'],
  hail: ['Granizo', 'mdi:weather-hail'],
  lightning: ['Tormenta', 'mdi:weather-lightning'],
  'lightning-rainy': ['Tormenta con lluvia', 'mdi:weather-lightning-rainy'],
  partlycloudy: ['Parcialmente nublado', 'mdi:weather-partly-cloudy'],
  pouring: ['Lluvia intensa', 'mdi:weather-pouring'],
  rainy: ['Lluvioso', 'mdi:weather-rainy'],
  snowy: ['Nieve', 'mdi:weather-snowy'],
  'snowy-rainy': ['Aguanieve', 'mdi:weather-snowy-rainy'],
  sunny: ['Soleado', 'mdi:weather-sunny'],
  windy: ['Viento', 'mdi:weather-windy'],
  'windy-variant': ['Viento y nubes', 'mdi:weather-windy-variant'],
};

const CIERRE = { locked: 'Cerrado', unlocked: 'Abierto', open: 'Abierto', locking: 'Cerrando…', unlocking: 'Abriendo…', jammed: 'Atascado' };

const SIN_DATO = ['unknown', 'unavailable', 'none', ''];

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const fmt = (v, dec = 1) =>
  v === null || v === undefined
    ? '—'
    : new Intl.NumberFormat('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(v);

const hhmm = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
};

const hace = (ms) => {
  const min = Math.max(0, Math.round(ms / 60000));
  if (min < 60) return `hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 48) return `hace ${h} h`;
  return `hace ${Math.floor(h / 24)} días`;
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

class HaEnergyOverviewCard extends HTMLElement {
  static getStubConfig() {
    return { entities: {}, navegacion: {} };
  }

  setConfig(config) {
    if (!config || typeof config !== 'object') throw new Error('HA Energy Overview: configuración no válida');
    if (config.entities && typeof config.entities !== 'object') throw new Error('HA Energy Overview: «entities» debe ser un mapa');
    this._config = config;
    this._e = { sol: 'sun.sun', ...(config.entities || {}) };
    this._navs = config.navegacion || {};
    this._pos = { ...POS };
    for (const [k, v] of Object.entries(config.posiciones || {})) {
      if (Array.isArray(v) && v.length === 2 && v.every((n) => Number.isFinite(n) && n >= 0 && n <= 100)) this._pos[k] = v;
    }
    this._refs = null;
    if (!this.shadowRoot) {
      this.attachShadow({ mode: 'open' });
      this.shadowRoot.addEventListener('click', (ev) => this._onTap(ev));
      this.shadowRoot.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') this._onTap(ev);
      });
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
    const tick = () => {
      this._render();
      this._timer = setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
    };
    this._timer = setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
    this._suscribir();
  }

  disconnectedCallback() {
    clearTimeout(this._timer);
    this._desuscribir();
    if (this._raf) {
      (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame : clearTimeout)(this._raf);
      this._raf = null;
    }
  }

  getCardSize() {
    return 12;
  }

  getGridOptions() {
    return { columns: 'full' };
  }

  _suscribir() {
    const id = this._e && this._e.tiempo;
    if (!id || this._sub || !this.isConnected || !this._hass || !this._hass.connection) return;
    this._sub = this._hass.connection
      .subscribeMessage(
        (msg) => {
          this._fc = Array.isArray(msg && msg.forecast) ? msg.forecast : null;
          this._render();
        },
        { type: 'weather/subscribe_forecast', entity_id: id, forecast_type: 'hourly' },
      )
      .catch(() => {
        this._fc = null;
        return null;
      });
  }

  _desuscribir() {
    if (!this._sub) return;
    this._sub.then((u) => typeof u === 'function' && u()).catch(() => {});
    this._sub = null;
  }

  _st(k) {
    const id = this._e[k];
    return id && this._hass ? this._hass.states[id] : undefined;
  }

  _has(k) {
    const s = this._st(k);
    return !!s && !SIN_DATO.includes(String(s.state).toLowerCase());
  }

  _is(k, v) {
    return this._has(k) && this._st(k).state === v;
  }

  _num(k) {
    if (!this._has(k)) return null;
    const v = parseFloat(this._st(k).state);
    return Number.isFinite(v) ? v : null;
  }

  _kwh(k) {
    let v = this._num(k);
    if (v === null) return null;
    const u = this._st(k).attributes.unit_of_measurement || '';
    if (u === 'Wh') v /= 1000;
    else if (u === 'MWh') v *= 1000;
    return v;
  }

  _kw(k, negativoEsSinDato = false) {
    let v = this._num(k);
    if (v === null) return null;
    if ((this._st(k).attributes.unit_of_measurement || '') === 'W') v /= 1000;
    if (negativoEsSinDato && v < 0) return null;
    return v;
  }

  _attr(k, a) {
    const s = this._st(k);
    return s ? s.attributes[a] : undefined;
  }

  _txt(k) {
    if (!this._has(k)) return null;
    const s = this._st(k);
    try {
      if (typeof this._hass.formatEntityState === 'function') return this._hass.formatEntityState(s);
    } catch (e) {
    }
    return s.state;
  }

  _onTap(ev) {
    const el = ev.composedPath().find((n) => n.dataset && (n.dataset.nav || n.dataset.more || n.dataset.scroll));
    if (!el) return;
    ev.preventDefault();
    ev.stopPropagation();
    if (el.dataset.scroll) {
      const dest = this.shadowRoot.querySelector('.' + el.dataset.scroll);
      if (dest) dest.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (el.dataset.more) {
      const entityId = this._e[el.dataset.more];
      if (entityId)
        this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId }, bubbles: true, composed: true }));
      return;
    }
    let path = this._navs[el.dataset.nav];
    if (!path) return;
    if (!path.startsWith('/')) path = window.location.pathname.replace(/\/[^/]*$/, '/') + path;
    window.history.pushState(null, '', path);
    window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
  }

  _tap(attr, key) {
    if (attr === 'nav' && !this._navs[key]) return '';
    if (attr === 'more' && !this._e[key]) return '';
    return ` data-${attr}="${esc(key)}" role="button" tabindex="0"`;
  }

  _datos() {
    const d = {};
    const now = new Date();
    d.now = now;
    const h = now.getHours();
    d.saludo = h < 14 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches';
    d.hora = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    const f = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).format(now);
    d.fecha = f.charAt(0).toUpperCase() + f.slice(1);

    const sol = this._st('sol');
    d.deDia = sol ? sol.state === 'above_horizon' : h >= 8 && h < 18;
    d.amanecer = sol ? hhmm(sol.attributes.next_rising) : '—';
    d.ocaso = sol ? hhmm(sol.attributes.next_setting) : '—';

    const w = this._st('tiempo');
    d.wOk = this._has('tiempo');
    [d.wTxt, d.wIcon] = d.wOk ? WEATHER[w.state] || [w.state, 'mdi:weather-partly-cloudy'] : ['Tiempo sin datos', 'mdi:weather-cloudy-alert'];
    const tP = this._num('station_temperatura');
    d.tMedida = tP !== null;
    d.temp = tP !== null ? tP : d.wOk && typeof w.attributes.temperature === 'number' ? w.attributes.temperature : null;
    d.tUnit = tP !== null ? '°C' : (d.wOk && w.attributes.temperature_unit) || '°C';
    d.tempTxt = d.temp === null ? '—' : `${fmt(d.temp, d.tMedida ? 1 : 0)}\u00a0${d.tUnit}`;
    d.viento = this._num('station_viento');
    d.humedad = this._num('station_humedad');
    d.radiacion = this._num('station_radiacion');
    d.minima = this._num('minima_prevista');
    d.minimaHora = d.minima !== null ? hhmm(this._attr('minima_prevista', 'hora')) : '—';
    d.tFuente = d.temp === null ? '' : d.tMedida ? ' · Estación' : ' · Met.no (previsto)';
    d.heladaMedida = this._has('riesgo_helada') && this._st('riesgo_helada').state === 'helada_medida';
    d.lluviaHoy = this._num('lluvia_hoy');
    d.lluviaPrev = this._lluviaPrevista(now);
    const alerta = this._st('aviso_oficial');
    d.alerta = null;
    if (alerta && alerta.state === 'on') {
      const lv = String(alerta.attributes.awareness_level || '').toLowerCase();
      const col = lv.includes('red') ? 'rojo' : lv.includes('orange') ? 'naranja' : lv.includes('yellow') ? 'amarillo' : '';
      d.alerta = { col, txt: `Aviso ${col ? col + ' ' : ''}oficial: ${alerta.attributes.headline || alerta.attributes.event || 'aviso vigente'}` };
    }

    d.solar = this._kw('solar');
    d.casa = this._kw('consumo', true);
    d.imp = this._kw('red_importando');
    d.exp = this._kw('red_exportando');
    d.redOk = d.imp !== null && d.exp !== null;
    d.exc = this._kw('excedente');
    d.solarOn = d.solar !== null && d.solar > 0.02;
    d.wb = this._kw('wallbox_potencia');
    d.hayWb = !!(this._e.wallbox_potencia || this._e.wallbox_estado);
    d.wbSinCom = !!this._e.wallbox_estado && this._st('wallbox_estado') && this._st('wallbox_estado').state === 'unavailable';
    const wbEstado = this._has('wallbox_estado') ? this._st('wallbox_estado').state : null;
    d.cargando = wbEstado !== null ? wbEstado === 'Charging' : d.wb !== null && d.wb > 0.05;
    const wbEf = this._kw('wallbox_efectiva');
    d.wbCasa = wbEf !== null ? wbEf : d.wb;
    d.casaSinWb = d.casa !== null && d.wbCasa !== null ? Math.max(0, d.casa - d.wbCasa) : null;

    d.redTxt = 'Sin datos';
    d.redEtq = 'Red';
    d.redCol = C.house;
    d.redIcon = 'mdi:transmission-tower';
    d.redVal = '—';
    if (d.redOk) {
      if (d.imp > 0.02) [d.redTxt, d.redEtq, d.redVal, d.redCol, d.redIcon] = [`Compra ${fmt(d.imp, 2)}\u00a0kW`, 'Comprando a la red', `${fmt(d.imp, 2)}\u00a0kW`, C.import, 'mdi:transmission-tower-import'];
      else if (d.exp > 0.02) [d.redTxt, d.redEtq, d.redVal, d.redCol, d.redIcon] = [`Vende ${fmt(d.exp, 2)}\u00a0kW`, 'Vendiendo a la red', `${fmt(d.exp, 2)}\u00a0kW`, C.export, 'mdi:transmission-tower-export'];
      else [d.redTxt, d.redEtq, d.redVal] = ['Sin intercambio', 'Red · sin intercambio', '0,00 kW'];
    }
    d.redOn = d.redOk && (d.imp > 0.02 || d.exp > 0.02);

    d.estTxt = this._has('cargador_estado') ? this._st('cargador_estado').state : null;
    d.wbTxt = this._attr('cargador_estado', 'wallbox');
    d.modo = this._has('cargador_modo') ? this._st('cargador_modo').state : null;
    d.fases = this._has('cargador_fases') ? this._st('cargador_fases').state : null;
    d.cocheWb = this._has('cargador_coche') ? this._st('cargador_coche').state : null;
    d.enchufado = !!d.cocheWb && d.cocheWb !== 'Sin coche';
    const prox = this._st('cargador_proxima_accion');
    d.accion = null;
    if (prox && prox.attributes.accion && prox.attributes.fase !== 'sin_coche') {
      const cuando = this._has('cargador_proxima_accion') ? hhmm(prox.state) : null;
      d.accion = prox.attributes.accion + (cuando && cuando !== '—' ? ' · ' + cuando : '');
    }
    d.sesion = null;
    if (d.cargando) {
      const ss = this._num('sesion_solar');
      const sr = this._num('sesion_red');
      const sc = this._num('sesion_coste');
      const p = [ss !== null ? `☀ ${fmt(ss, 1)}\u00a0kWh` : '', sr !== null ? `red ${fmt(sr, 1)}\u00a0kWh` : '', sc !== null ? `≈ ${fmt(sc, 2)} €` : ''].filter(Boolean);
      if (p.length) d.sesion = 'Sesión: ' + p.join(' · ');
    }

    d.soc = this._num('coche_soc');
    d.auton = this._num('coche_autonomia');
    d.socCol = d.soc === null ? C.house : d.soc >= 50 ? C.ok : d.soc >= 20 ? C.warn : C.bad;
    d.evCargando = this._is('coche_carga_activa', 'on');
    d.evKw = this._kw('coche_potencia_carga');
    d.evFin = this._has('coche_fin_carga') ? hhmm(this._st('coche_fin_carga').state) : '—';
    d.evCargaTxt = d.evCargando
      ? 'Cargando' + (d.evKw !== null && d.evKw > 0 ? ' ' + fmt(d.evKw, 1) + ' kW' : '') + (d.evFin !== '—' ? ' · fin ' + d.evFin : '')
      : null;
    const lockS = this._has('coche_cierre') ? this._st('coche_cierre').state : null;
    d.evCierre = lockS ? CIERRE[lockS] || lockS : null;
    d.evAbierto = lockS === 'unlocked' || lockS === 'open';
    d.evVentanas = this._has('coche_ventanas') ? (this._is('coche_ventanas', 'on') ? 'cerradas' : 'abiertas') : null;
    let donde = null;
    if (this._has('coche_ubicacion')) {
      const t = this._st('coche_ubicacion').state;
      donde = t === 'home' ? 'en casa' : t === 'not_home' ? 'fuera de casa' : 'en ' + t;
    }
    d.evEstado = this._e.coche_en_marcha || donde
      ? [this._e.coche_en_marcha ? (this._is('coche_en_marcha', 'on') ? 'En marcha' : 'Aparcado') : '', donde || ''].filter(Boolean).join(' ')
      : null;
    if (d.evEstado) d.evEstado = d.evEstado.charAt(0).toUpperCase() + d.evEstado.slice(1);
    d.evAvisosN = this._num('vehicle_avisos');
    const la = this._attr('vehicle_avisos', 'avisos');
    d.evAvisosL = Array.isArray(la) ? la : [];
    const ult = this._attr('coche_info', 'last_message_received');
    const ultD = ult ? new Date(/^\d+$/.test(String(ult)) ? Number(ult) * (String(ult).length <= 10 ? 1000 : 1) : String(ult)) : null;
    d.evEdadMs = ultD && !Number.isNaN(ultD.getTime()) ? Date.now() - ultD.getTime() : null;

    d.solarHoy = this._kwh('solar_hoy');
    d.casaHoy = this._kwh('consumo_hoy');
    d.autosuf = this._num('autosuficiencia');
    d.redHoy = this._kwh('red_importada_hoy');
    d.vendidaHoy = this._kwh('red_exportada_hoy');
    d.cocheSolarHoy = this._kwh('coche_solar_hoy');
    const precio = Number(this._config.precio_compra_kwh);
    const iva = Number(this._config.iva_pct ?? 0);
    d.costeRedHoy = d.redHoy !== null && Number.isFinite(precio) && precio > 0 && Number.isFinite(iva) ? d.redHoy * precio * (1 + iva / 100) : null;

    const PLANTA = { standby: 'en espera', running: 'en marcha', fault: 'fallo', shutdown: 'apagada', environmental_abnormality: 'anomalía ambiental' };
    const pl = this._has('planta_estado') ? this._st('planta_estado').state : null;
    d.planta = pl !== null && PLANTA[pl] ? PLANTA[pl] : this._txt('planta_estado');
    d.plantaSinCom = !!this._e.planta_estado && !this._has('planta_estado');
    const rc = this._has('red_conexion') ? String(this._st('red_conexion').state).toLowerCase() : null;
    d.redConTxt = rc === null ? null : rc === 'on_grid' ? 'Conectada' : this._txt('red_conexion');
    d.fueraDeRed = rc !== null && (rc.includes('off_grid') || rc.includes('off grid'));
    d.internet = this._has('internet') ? this._st('internet').state === 'on' : null;
    d.monedero = this._num('monedero');
    d.monederoUnit = this._attr('monedero', 'unit_of_measurement') || '€';
    return d;
  }

  _lluviaPrevista(now) {
    if (!Array.isArray(this._fc) || !this._fc.length) return null;
    const t0 = now.getTime();
    const horas = this._fc
      .map((x) => ({ t: Date.parse(x.datetime), mm: typeof x.precipitation === 'number' ? x.precipitation : null }))
      .filter((x) => Number.isFinite(x.t) && x.t >= t0 - 3600000 && x.t <= t0 + 12 * 3600000);
    if (!horas.length || horas.every((x) => x.mm === null)) return null;
    const total = horas.reduce((s, x) => s + (x.mm || 0), 0);
    const primera = horas.find((x) => (x.mm || 0) >= 0.1);
    if (!primera) return { lluvia: false, txt: 'Sin lluvia prevista en 12 h' };
    const ya = primera.t <= t0;
    return { lluvia: true, txt: `${ya ? 'Lluvia ahora' : 'Lluvia desde las ' + hhmm(primera.t)} · ${fmt(total, 1)} mm en 12 h` };
  }

  _situacion(d) {
    const kw = (v) => fmt(v, 2) + '\u00a0kW';
    if (d.solar === null && !d.redOk)
      return { c: C.bad, icon: 'mdi:lan-disconnect', titulo: 'Sistema sin comunicación', dato: '—',
        texto: 'Inversor no da potencia solar ni de red: los valores de la portada no están al día.',
        motivo: d.internet === false ? 'El router indica que no hay Internet.' : '', nav: 'sistema' };
    if (d.fueraDeRed)
      return { c: C.bad, icon: 'mdi:transmission-tower-off', titulo: 'Planta fuera de red', dato: d.redConTxt || '—',
        texto: 'Inversor indica que la instalación no está conectada a la red eléctrica.', nav: 'energia' };
    if (d.cargando) {
      const deRed = d.redOk && d.imp > 0.05;
      return {
        c: C.car, icon: 'mdi:ev-plug-type2',
        titulo: !d.redOk ? 'Coche cargando' : deRed ? 'Coche cargando con red' : 'Coche cargando con excedente',
        dato: d.wb !== null ? kw(d.wb) : 'Cargando',
        texto: !d.redOk ? 'Sin datos de la red: no se sabe de dónde sale la energía.'
          : deRed ? `Se compran ${kw(d.imp)} a la red${d.solarOn ? `; el sol aporta ${kw(d.solar)}` : ''}.`
          : `El sol (${kw(d.solar ?? 0)}) cubre la casa y el coche${d.exp > 0.05 ? ` y aún se venden ${kw(d.exp)}` : ''}.`,
        motivo: [d.modo ? `Modo «${d.modo}»` : '', d.accion].filter(Boolean).join(' · '),
        nav: 'cargador',
      };
    }
    if (!d.redOk)
      return { c: C.house, icon: 'mdi:help-circle-outline', titulo: 'Red sin datos', dato: d.solar === null ? '—' : kw(d.solar),
        texto: 'Se conoce la producción solar, pero no si se compra o se vende energía.', nav: 'energia' };
    if (d.exp > 0.05) {
      const r = { c: C.export, icon: 'mdi:transmission-tower-export', titulo: 'Exportando excedente', dato: kw(d.exp) + ' a la red',
        texto: `El sol produce ${kw(d.solar ?? 0)} y la casa usa ${d.casa === null ? '—' : kw(d.casa)}.`, nav: 'energia' };
      const minCoche = d.fases === 'Monofásica' ? 1.4 : d.fases === 'Trifásica' ? 4.1 : null;
      if (d.enchufado && d.modo === 'Excedente solar') {
        r.texto += minCoche !== null && d.exp < minCoche
          ? ` El cargador está en «Excedente solar» y arrancará cuando sobren ≈ ${fmt(minCoche, 1)}\u00a0kW.`
          : ' El cargador está en «Excedente solar» y debería arrancar en breve.';
        r.nav = 'cargador';
      } else if (d.enchufado && (minCoche === null || d.exp >= minCoche)) {
        r.reco = 'Cargar el coche en modo «Excedente solar»';
        r.motivo = `Hay coche enchufado (${d.cocheWb}) y se venden ${kw(d.exp)}` + (minCoche !== null ? `, más que el mínimo de 6 A (≈ ${fmt(minCoche, 1)}\u00a0kW, ${d.fases.toLowerCase()}).` : '.');
        r.nav = 'cargador';
      } else if (d.exp >= 0.5) {
        r.reco = d.exp < 1.5 ? 'Buen momento para la lavadora o el lavavajillas'
          : d.exp < 3 ? 'Da para la lavadora y el lavavajillas a la vez, o el horno'
          : 'Sobra mucho: se pueden juntar varios aparatos grandes';
        r.motivo = 'Este panel no contempla batería: lo que no se consume se muestra como venta a la red.';
      }
      return r;
    }
    if (d.imp > 0.05) {
      if (d.solarOn) {
        const pct = d.casa ? clamp((d.solar / d.casa) * 100, 0, 100) : null;
        return { c: C.import, icon: 'mdi:transmission-tower-import', titulo: 'Comprando energía de la red', dato: kw(d.imp),
          texto: `El sol (${kw(d.solar)}) no llega para todo${pct !== null ? `: cubre ≈ ${fmt(pct, 0)}\u00a0% del consumo` : ''}.`, nav: 'energia' };
      }
      if (d.deDia && d.radiacion !== null && d.radiacion >= 200 && d.solar !== null)
        return { c: C.warn, icon: 'mdi:solar-power-variant-outline', titulo: 'Planta fotovoltaica parada', dato: kw(d.imp) + ' de la red',
          texto: `La planta no produce y la estación mide ${fmt(d.radiacion, 0)} W/m².`,
          motivo: d.planta ? `Estado de la planta: ${d.planta}` : '', nav: 'energia' };
      return { c: C.import, icon: d.deDia ? 'mdi:weather-cloudy' : 'mdi:weather-night', titulo: d.deDia ? 'Sin producción solar' : 'Noche · consumo de la red',
        dato: kw(d.imp), texto: 'Todo el consumo se compra a la red.', nav: 'energia' };
    }
    if (d.solarOn)
      return { c: C.solar, icon: 'mdi:white-balance-sunny', titulo: 'Consumo cubierto por el sol', dato: kw(d.solar),
        texto: 'La producción iguala al consumo: no se compra ni se vende.', nav: 'energia' };
    return { c: C.house, icon: 'mdi:power-plug-outline', titulo: 'Sin intercambio con la red', dato: d.casa === null ? '—' : kw(d.casa),
      texto: 'Ahora no se compra ni se vende energía.', nav: 'energia' };
  }

  _avisos(d) {
    const l = [];
    if (d.internet === false) l.push({ nivel: 'bad', icon: 'mdi:wan', txt: 'Sin conexión a Internet (router): Wallbox y el vehículo no se actualizan', nav: 'sistema' });
    if (d.fueraDeRed) l.push({ nivel: 'bad', icon: 'mdi:transmission-tower-off', txt: 'Planta fuera de red: ' + (d.redConTxt || '—'), nav: 'energia' });
    if (this._e.solar && d.solar === null) l.push({ nivel: 'warn', icon: 'mdi:solar-power-variant', txt: 'Inversor sin datos de potencia FV', nav: 'energia' });
    else if (this._e.red_importando && !d.redOk) l.push({ nivel: 'warn', icon: 'mdi:transmission-tower', txt: 'Sin datos de la red (compra/venta)', nav: 'energia' });
    if (d.wbSinCom) l.push({ nivel: 'warn', icon: 'mdi:ev-station', txt: 'Wallbox sin comunicación', nav: 'cargador' });
    const diag = this._st('cargador_diagnostico');
    if (diag && this._has('cargador_diagnostico') && diag.state !== 'OK' && d.modo && d.modo !== 'Manual')
      l.push({ nivel: 'warn', icon: 'mdi:ev-station', txt: 'Cargador detenido: ' + diag.state, nav: 'cargador' });
    if (this._e.vehicle_avisos) {
      if (d.evAvisosN === null) l.push({ nivel: 'warn', icon: 'mdi:car-wrench', txt: 'Avisos del vehículo sin datos', nav: 'coche_estado' });
      else if (d.evAvisosN > 0) l.push({ nivel: 'bad', icon: 'mdi:car-wrench', txt: 'vehículo: ' + (d.evAvisosL.length ? d.evAvisosL.join(', ') : 'revisar avisos'), nav: 'coche_estado' });
    }
    if (this._e.coche_soc && d.soc === null) l.push({ nivel: 'info', icon: 'mdi:car-electric', txt: 'el vehículo sin datos de batería', nav: 'coche' });
    if (d.alerta) l.push({ nivel: d.alerta.col === 'rojo' || d.alerta.col === 'naranja' ? 'bad' : 'warn', icon: 'mdi:alert', txt: d.alerta.txt, nav: 'tiempo' });
    return l;
  }

  _line(de, a, on, color, kw) {
    const [x1, y1] = this._pos[de];
    const [x2, y2] = this._pos[a];
    const [ax, ay, bx, by] = [x1 * 16, y1 * 9, x2 * 16, y2 * 9];
    const p = `M${ax} ${ay} Q${(ax + bx) / 2} ${Math.min(ay, by) - 60} ${bx} ${by}`;
    if (!on) return `<path class="ln" d="${p}"></path>`;
    const dur = clamp(3.2 - (kw || 0) * 0.45, 0.7, 3.2);
    const delay = -(Date.now() % (dur * 1000));
    return `<path class="ln" d="${p}"></path>
      <path class="ln on" d="${p}" style="--c:${color};--dur:${dur.toFixed(2)}s;animation-delay:${delay}ms"></path>`;
  }

  _node(k, color, on) {
    if (!this._pos[k]) return '';
    const [x, y] = this._pos[k];
    return `<circle class="nd${on ? ' on' : ''}" cx="${x * 16}" cy="${y * 9}" r="22" style="--c:${color}"></circle>`;
  }

  _lbl(k, color, valor, on) {
    if (!this._pos[k]) return '';
    const [x, y] = this._pos[k];
    return `<span class="lb lb-${k}${on ? ' on' : ''}" style="left:${x}%;top:${y}%;--c:${color}">${esc(valor)}</span>`;
  }

  _spot(k, icon, color, valor, etiqueta, activo, tap, extra = []) {
    const [x, y] = this._pos[k];
    return `<div class="hs${activo ? '' : ' idle'}${extra.length ? ' multi' : ''}" style="left:${x}%;top:${y}%;--c:${color}"${tap}>
      <span class="dot"><ha-icon icon="${icon}"></ha-icon></span>
      <span class="htxt"><b>${valor}</b><small>${etiqueta}</small>${extra.map((t) => `<small class="x">${t}</small>`).join('')}</span>
    </div>`;
  }

  _tile(k, icon, color, valor, etiqueta, activo, tap, extra = []) {
    const txt = !/^[—\d]/.test(String(valor)) ? ' txt' : '';
    return `<div class="tile t-${k}${activo ? '' : ' idle'}${txt}" style="--c:${color}"${tap}>
      <span class="tl"><span class="dot"><ha-icon icon="${icon}"></ha-icon></span><small>${etiqueta}</small></span>
      <b>${valor}</b>${extra.map((t) => `<small class="x">${t}</small>`).join('')}
    </div>`;
  }

  _fact(icon, txt, opts = {}) {
    if (txt === null || txt === undefined || txt === '') return '';
    return `<li${opts.cls ? ` class="${opts.cls}"` : ''}${opts.tap || ''}><ha-icon icon="${icon}"${opts.color ? ` style="color:${opts.color}"` : ''}></ha-icon><span>${txt}</span></li>`;
  }

  _modHead(icon, titulo, nav) {
    return `<div class="mh"><ha-icon icon="${icon}"></ha-icon><span>${titulo}</span>${this._navs[nav] ? '<span class="go" aria-hidden="true">›</span>' : ''}</div>`;
  }

  _render() {
    if (this._raf) return;
    const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (f) => setTimeout(f, 16);
    this._raf = raf(() => {
      this._raf = null;
      this._draw();
    });
  }

  _put(html) {
    if (!this.shadowRoot || html === this._html) return;
    this._html = html;
    this.shadowRoot.innerHTML = html;
  }

  _draw() {
    if (!this.shadowRoot || !this._config) return;
    if (!this._hass) {
      this._put(`<style>${CSS}</style><ha-card><div class="loading">Cargando…</div></ha-card>`);
      return;
    }
    const d = this._datos();
    const sit = this._situacion(d);
    const avisos = this._avisos(d);
    const kw2 = (v) => (v === null ? '—' : fmt(v, 2) + '\u00a0kW');

    const solarExtra = this._e.excedente && d.solarOn
      ? [d.exc === null ? 'Excedente —' : d.exc > 0.05 ? 'Sobran ' + fmt(d.exc, 2) + ' kW' : 'Sin excedente'] : [];
    const casaExtra = this._e.wallbox_potencia ? ['Casa ' + (d.casaSinWb === null ? '—' : '≈\u00a0' + fmt(d.casaSinWb, 2) + ' kW')] : [];
    const wbVal = d.wbSinCom ? 'Sin conexión'
      : d.cargando ? (d.wb !== null ? kw2(d.wb) : 'Cargando')
      : esc(d.wbTxt || (d.enchufado ? 'Enchufado' : 'Sin coche'));
    const wbEtq = (d.cargando ? 'Cargando' : 'Coche') + (d.enchufado ? ' · ' + esc(d.cocheWb) : '');
    const wbExtra = [d.accion ? esc(d.accion) : '', d.sesion ? esc(d.sesion) : ''].filter(Boolean);
    const vSolar = ['solar', 'mdi:white-balance-sunny', C.solar, kw2(d.solar), 'Solar', d.solarOn, this._tap('more', 'solar'), solarExtra];
    const vCasa = ['casa', 'mdi:home-lightning-bolt', C.house, kw2(d.casa), 'Consumo total', d.casa !== null, this._tap('more', 'consumo'), casaExtra];
    const vWb = d.hayWb ? ['wallbox', d.cargando ? 'mdi:ev-plug-type2' : 'mdi:ev-station', C.car, wbVal, wbEtq, d.cargando, this._tap('nav', 'cargador'), wbExtra] : null;
    const spots = [
      vSolar, vCasa,
      ['red', d.redIcon, d.redCol, esc(d.redTxt), 'Red', d.redOn, this._tap('more', d.redOk && d.exp > 0.02 ? 'red_exportando' : 'red_importando')],
      this._e.coche_soc ? ['coche', 'mdi:car-electric', d.socCol, d.soc === null ? '—' : fmt(d.soc, 0) + ' %',
        d.auton === null ? 'vehículo' : 'vehículo · ' + fmt(d.auton, 0) + ' km', d.soc !== null, this._tap('nav', 'coche'), d.evCargaTxt ? [esc(d.evCargaTxt)] : []] : null,
      vWb,
    ].filter(Boolean);
    const tiles = [
      vSolar.slice(0, 7), vCasa,
      ['red', d.redIcon, d.redCol, d.redVal, d.redEtq, d.redOn, this._tap('more', d.redOk && d.exp > 0.02 ? 'red_exportando' : 'red_importando')],
      vWb,
    ].filter(Boolean);
    const wbOn = d.cargando && d.wb !== null && d.wb > 0.05;
    const kw1 = (v) => (v === null ? '—' : fmt(v, 1) + '\u00a0kW');
    const labels = [
      this._lbl('solar', C.solar, kw1(d.solar), d.solarOn),
      this._lbl('casa', C.house, kw1(d.casa), d.casa !== null),
      this._lbl('red', d.redCol, !d.redOk ? '—' : d.imp > 0.02 ? kw1(d.imp) : d.exp > 0.02 ? kw1(d.exp) : '0 kW', d.redOn),
      d.hayWb ? this._lbl('wallbox', C.car, d.wbSinCom ? 'Sin conexión' : d.cargando ? (d.wb !== null ? kw1(d.wb) : 'Cargando') : 'Sin carga', wbOn) : '',
    ].join('');
    const overlay = `
      <svg viewBox="0 0 1600 900" aria-hidden="true">
        ${this._line('solar', 'casa', d.solarOn, C.solar, d.solar)}
        ${d.redOk && d.imp > 0.02 ? this._line('red', 'casa', true, C.import, d.imp) : this._line('casa', 'red', d.redOn, C.export, d.exp)}
        ${d.hayWb ? this._line('casa', 'wallbox', wbOn, C.car, d.wb) : ''}
        ${this._node('solar', C.solar, d.solarOn)}${this._node('casa', C.house, d.casa !== null)}
        ${this._node('red', d.redCol, d.redOn)}${d.hayWb ? this._node('wallbox', C.car, wbOn) : ''}
      </svg>
      ${spots.map((a) => this._spot(...a)).join('')}
      ${labels}`;

    const hoy = [
      this._e.solar_hoy ? { k: 'solar_hoy', icon: 'mdi:solar-power', c: C.solar, v: fmt(d.solarHoy, 1), u: 'kWh', t: 'producidos' } : null,
      this._e.consumo_hoy ? { k: 'consumo_hoy', icon: 'mdi:home-lightning-bolt-outline', c: C.house, v: fmt(d.casaHoy, 1), u: 'kWh', t: 'consumidos' } : null,
      this._e.autosuficiencia ? { k: 'autosuficiencia', icon: 'mdi:leaf', c: C.ok, v: d.autosuf === null ? '—' : fmt(d.autosuf, 0), u: '%', t: 'autosuficiencia' } : null,
      this._e.red_importada_hoy ? { k: 'red_importada_hoy', icon: 'mdi:transmission-tower-import', c: C.import, v: fmt(d.redHoy, 1), u: 'kWh', t: 'comprados',
        nota: d.costeRedHoy === null ? '' : `≈ ${fmt(d.costeRedHoy, 2)} € (estimado)` } : null,
      this._e.red_exportada_hoy ? { k: 'red_exportada_hoy', icon: 'mdi:transmission-tower-export', c: C.export, v: fmt(d.vendidaHoy, 1), u: 'kWh', t: 'vendidos' } : null,
      this._e.coche_solar_hoy ? { k: 'coche_solar_hoy', icon: 'mdi:car-electric', c: C.car, v: fmt(d.cocheSolarHoy, 1), u: 'kWh', t: 'de sol al coche' } : null,
    ].filter(Boolean);
    const strip = hoy.map((x) => `<span${this._tap('more', x.k)}><ha-icon icon="${x.icon}" style="color:${x.c}"></ha-icon><b>${x.v} ${x.u}</b> ${x.t}${x.nota ? ` <i>${esc(x.nota)}</i>` : ''}</span>`).join('');
    const hoyCards = hoy.map((x) => `<div class="kc"${this._tap('more', x.k)} style="--c:${x.c}">
        <ha-icon icon="${x.icon}"></ha-icon><b>${x.v}<small>${x.u}</small></b><span>${x.t}</span>${x.nota ? `<em>${esc(x.nota)}</em>` : ''}</div>`).join('');

    const peor = avisos.some((a) => a.nivel === 'bad') ? 'bad' : avisos.some((a) => a.nivel === 'warn') ? 'warn' : 'info';
    const badge = avisos.length
      ? `<div class="abadge ${peor}" data-scroll="avisos" role="button" tabindex="0"><ha-icon icon="mdi:alert-circle"></ha-icon>${avisos.length} ${avisos.length === 1 ? 'aviso' : 'avisos'}</div>`
      : '';
    const img = d.deDia ? this._config.imagen_dia : this._config.imagen_noche;
    const imgM = this._config.imagen_movil || img;
    const posImg = this._config.posicion_imagen || 'center 50%';
    const py = (() => { const m = String(posImg).trim().split(/\s+/)[1]; const v = parseFloat(m); return m && m.endsWith('%') && Number.isFinite(v) ? clamp(v, 0, 100) / 100 : 0.5; })();
    const hmax = this._config.altura_maxima || 'calc(100dvh - var(--header-height, 56px) - 150px)';
    const picStyle = img
      ? `--img:url('${esc(img)}');--img-m:url('${esc(imgM)}');--pos:${esc(posImg)};--pos-m:${esc(this._config.posicion_imagen_movil || '50% 50%')}`
      : '';

    const ev = this._e.coche_soc ? `
    <section class="mod ev"${this._tap('nav', 'coche')}>
      ${this._modHead('mdi:car-electric', 'Vehículo eléctrico', 'coche')}
      <div class="evrow">
        <div class="soc" style="--c:${d.socCol};--p:${d.soc === null ? 0 : clamp(d.soc, 0, 100)}"><b>${d.soc === null ? '—' : fmt(d.soc, 0)}<small>%</small></b></div>
        <div class="big"><b>${d.auton === null ? '—' : fmt(d.auton, 0)}<small> km</small></b><span>de autonomía</span></div>
      </div>
      <ul class="facts">
        ${this._fact(d.evCargando ? 'mdi:battery-charging' : 'mdi:battery-outline', esc(d.evCargaTxt || (d.cargando && /ev/i.test(d.cocheWb || '') ? 'Cargando en el Wallbox' : 'No está cargando')), { color: d.evCargando ? C.car : '' })}
        ${this._fact(d.evAbierto ? 'mdi:lock-open-variant' : 'mdi:car-info', esc([d.evEstado, d.evCierre, d.evVentanas === 'abiertas' ? 'ventanas abiertas' : ''].filter(Boolean).join(' · ')), { color: d.evAbierto || d.evVentanas === 'abiertas' ? C.warn : '' })}
        ${this._e.vehicle_avisos ? this._fact('mdi:car-wrench', d.evAvisosN === null ? 'Avisos sin datos' : d.evAvisosN > 0 ? `${fmt(d.evAvisosN, 0)} ${d.evAvisosN === 1 ? 'aviso' : 'avisos'} de mantenimiento` : 'Sin avisos de mantenimiento', { color: d.evAvisosN > 0 ? C.bad : '' }) : ''}
        ${d.evEdadMs !== null && d.evEdadMs > 3600000 ? this._fact('mdi:clock-alert-outline', `Último dato del vehículo ${hace(d.evEdadMs)}`, { cls: 'muted' }) : ''}
      </ul>
    </section>` : '';

    const helada = d.minima !== null && d.minima <= 0;
    const met = this._e.tiempo || this._e.station_temperatura ? `
    <section class="mod met"${this._tap('nav', 'tiempo')}>
      ${this._modHead('mdi:weather-partly-cloudy', 'Tiempo', 'tiempo')}
      <div class="wnow"><ha-icon icon="${esc(d.wIcon)}"></ha-icon><div class="big"><b>${esc(d.tempTxt)}</b><span>${esc(d.wTxt)}${esc(d.tFuente)}</span></div></div>
      <ul class="facts">
        ${this._fact(d.lluviaPrev && d.lluviaPrev.lluvia ? 'mdi:weather-pouring' : 'mdi:umbrella-closed-outline', d.lluviaPrev ? esc(d.lluviaPrev.txt) : null, { color: d.lluviaPrev && d.lluviaPrev.lluvia ? C.import : '' })}
        ${this._e.lluvia_hoy ? this._fact('mdi:water', `${d.lluviaHoy === null ? '—' : fmt(d.lluviaHoy, 1)} mm de lluvia hoy`) : ''}
        ${d.viento !== null || d.humedad !== null ? this._fact('mdi:weather-windy', [d.viento !== null ? `Viento ${fmt(d.viento, 0)}\u00a0km/h` : '', d.humedad !== null ? `humedad ${fmt(d.humedad, 0)}\u00a0%` : ''].filter(Boolean).join(' · ')) : ''}
        ${d.heladaMedida ? this._fact('mdi:snowflake-alert', 'Helada medida en la estación', { color: C.frio, cls: 'strong' }) : ''}
        ${d.minima !== null ? this._fact('mdi:snowflake-thermometer', `${helada ? 'Helada prevista: ' : 'Mínima prevista '}${fmt(d.minima, 1)}\u00a0°C${d.minimaHora !== '—' ? ' a las ' + d.minimaHora : ''} (Met.no)`, { color: helada ? C.frio : '', cls: helada ? 'strong' : '' }) : ''}
        ${this._fact('mdi:weather-sunset', `Sol ${d.amanecer} – ${d.ocaso}`, { cls: 'muted' })}
      </ul>
    </section>` : '';

    const estCol = ['Solar · regulando', 'Carga rápida'].includes(d.estTxt) ? C.ok : ['Detenido', 'Solar · excedente insuficiente'].includes(d.estTxt) ? C.bad : '';
    const viv = `
    <section class="mod viv">
      ${this._modHead('mdi:home-outline', 'Vivienda', '')}
      <ul class="facts">
        ${this._e.planta_estado ? this._fact('mdi:solar-panel', `Planta FV: <b>${esc(d.planta || 'sin datos')}</b>`, { tap: this._tap('more', 'planta_estado'), color: d.plantaSinCom ? C.warn : C.solar }) : ''}
        ${this._e.red_conexion ? this._fact('mdi:transmission-tower', `Red eléctrica: <b>${esc(d.redConTxt || 'sin datos')}</b>`, { tap: this._tap('more', 'red_conexion'), color: d.fueraDeRed ? C.bad : C.import }) : ''}
        ${this._e.internet ? this._fact(d.internet === false ? 'mdi:wan' : 'mdi:router-wireless', `Internet: <b>${d.internet === null ? 'sin datos' : d.internet ? 'conectado' : 'sin conexión'}</b>`, { tap: this._tap('more', 'internet'), color: d.internet === false ? C.bad : C.ok }) : ''}
        ${this._e.cargador_estado ? this._fact('mdi:ev-station', `Cargador: <b>${esc(d.estTxt || 'sin datos')}</b>${d.modo ? ' · ' + esc(d.modo) : ''}`, { tap: this._tap('nav', 'cargador'), color: estCol || C.car }) : ''}
        ${this._e.monedero ? this._fact('mdi:wallet-outline', `Monedero virtual: <b>${d.monedero === null ? '—' : fmt(d.monedero, 2) + ' ' + esc(d.monederoUnit)}</b>${d.monedero === 0 ? ' · sin rellenar' : ''}`, { tap: this._tap('more', 'monedero') }) : ''}
      </ul>
    </section>`;

    const avisosHtml = avisos.length
      ? `<section class="avisos"><div class="kicker">Avisos ahora</div>${avisos.map((a) => `<div class="alert ${a.nivel}"${this._tap('nav', a.nav)}>
          <ha-icon icon="${a.icon}"></ha-icon><span>${esc(a.txt)}</span></div>`).join('')}</section>`
      : `<div class="avisos okline"><ha-icon icon="mdi:check-circle"></ha-icon><span>Sin incidencias ahora</span></div>`;

    const accesos = [
      ['energia', 'mdi:solar-power-variant', 'Solar', C.solar],
      ['cargador', 'mdi:ev-station', 'Cargador', C.car],
      ['coche', 'mdi:car-electric', 'vehículo', C.ok],
      ['viajes', 'mdi:map-marker-path', 'Viajes', C.house],
      ['tiempo', 'mdi:weather-partly-cloudy', 'Meteo', C.import],
      ['sistema', 'mdi:server', 'Sistema', C.house],
    ].filter((a) => this._navs[a[0]]);
    const nav = accesos.length
      ? `<nav class="accesos">${accesos.map(([k, i, t, c]) => `<a class="acc" style="--c:${c}"${this._tap('nav', k)}><ha-icon icon="${i}"></ha-icon><span>${t}</span></a>`).join('')}</nav>`
      : '';

    this._put(`
<style>${CSS}</style>
<ha-card>
  <header class="hero" style="--hmax:${esc(hmax)}">
    <div class="pic ${d.deDia ? 'day' : 'night'}${img ? ' photo' : ''}" style="${picStyle}">
      <div class="stage" style="top:calc((100% - 56.25cqi) * ${py})">${overlay}</div>
      ${strip ? `<div class="hoy">${strip}</div>` : ''}
    </div>
    <div class="head">
      <div class="clock">${d.hora}</div>
      <div class="sal"><h1>${d.saludo}</h1>
      <div class="fecha">${esc(d.fecha)}</div></div>
      <div class="wchip"${this._tap('nav', 'tiempo')}>
        <ha-icon icon="${esc(d.wIcon)}"></ha-icon>
        <span class="wtx"><b>${esc(d.tempTxt)}</b><small>${esc(d.wTxt)}${esc(d.tFuente)}</small></span>
      </div>
      ${badge}
    </div>
  </header>
  <div class="body">
    <section class="sit" style="--c:${sit.c}"${this._tap('nav', sit.nav)}>
      <span class="dot"><ha-icon icon="${sit.icon}"></ha-icon></span>
      <div class="stx">
        <div class="kicker">Ahora</div>
        <b class="st">${esc(sit.titulo)}</b>
        ${sit.dato && sit.dato !== '—' ? `<div class="sd">${esc(sit.dato)}</div>` : ''}
        <p>${esc(sit.texto)}</p>
        ${sit.reco ? `<div class="reco"><ha-icon icon="mdi:lightbulb-on-outline"></ha-icon><span><b>${esc(sit.reco)}</b>${sit.motivo ? `<small>Motivo: ${esc(sit.motivo)}</small>` : ''}</span></div>`
          : sit.motivo ? `<small class="mot">${esc(sit.motivo)}</small>` : ''}
      </div>
    </section>
    <section class="ahora">
      <div class="kicker">Energía ahora <span>kW</span></div>
      <div class="tiles">${tiles.map((a) => this._tile(...a)).join('')}</div>
    </section>
    ${hoy.length ? `<section class="hoyb"><div class="kicker">Hoy <span>kWh acumulados</span></div><div class="kcs">${hoyCards}</div></section>` : ''}
    ${ev}
    ${met}
    ${viv}
    ${avisosHtml}
    ${nav}
  </div>
</ha-card>`);
  }
}

const CSS = `
:host { display: block; }
ha-card { overflow: hidden; container-type: inline-size; }
.loading { padding: 24px; color: var(--secondary-text-color); }
[role="button"] { cursor: pointer; }
[role="button"]:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; border-radius: 10px; }
.kicker { font-size: 12px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--secondary-text-color); }
.kicker span { font-weight: 500; letter-spacing: .02em; text-transform: none; opacity: .8; margin-left: 4px; }
small { display: block; font-size: max(12px, .85em); color: var(--secondary-text-color); }

.hero { position: relative; overflow: hidden; height: min(56.25cqi, var(--hmax)); min-height: 360px; }
.pic { position: absolute; inset: 0; background-size: cover; }
.pic.day { background-color: #2a63a8; background-image: linear-gradient(135deg, #2a63a8, #7fb6e3); }
.pic.night { background-color: #0b1622; background-image: linear-gradient(135deg, #0b1622, #1c3a63); }
.pic.photo { background-image: var(--img); background-position: var(--pos); }
.pic.night.photo::after { content: ""; position: absolute; inset: 0; pointer-events: none; background: rgba(8,16,32,.5); }
.hero::before { content: ""; position: absolute; inset: 0; pointer-events: none; z-index: 1;
  background: radial-gradient(ellipse 50% 62% at 100% 0%, rgba(8,16,28,.62), rgba(8,16,28,0) 72%); }
.stage { position: absolute; left: 0; width: 100%; aspect-ratio: 16 / 9; z-index: 2; }
.stage svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.ln { fill: none; stroke: rgba(255,255,255,.38); stroke-width: 5; stroke-linecap: round; }
.ln.on { stroke: var(--c); stroke-width: 6; stroke-dasharray: 16 18; animation: dash var(--dur) linear infinite;
  filter: drop-shadow(0 0 4px var(--c)); }
@keyframes dash { to { stroke-dashoffset: -34; } }
@keyframes dashm { to { stroke-dashoffset: -56; } }
.nd, .lb { display: none; }

.head { position: absolute; top: 4%; right: 3.5%; z-index: 3; text-align: right; color: #fff; text-shadow: 0 1px 10px rgba(0,0,0,.55); }
.clock { font-size: clamp(40px, 7.4cqi, 100px); font-weight: 700; line-height: 1.12; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
h1 { margin: 6px 0 2px; font-size: clamp(22px, 3.2cqi, 42px); font-weight: 650; letter-spacing: -.02em; color: #fff; line-height: 1.1; }
.fecha { font-size: clamp(13px, 1.5cqi, 19px); font-weight: 500; opacity: .95; margin-bottom: 10px; }
.wchip { display: inline-flex; align-items: center; gap: 8px; padding: 6px 14px 6px 10px; border-radius: 999px;
  background: rgba(10,18,28,.45); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(255,255,255,.22); color: #fff; font-size: clamp(13px, 1.4cqi, 17px); font-weight: 500; text-shadow: none;
  min-height: 44px; box-sizing: border-box; }
.wchip ha-icon { --mdc-icon-size: 20px; }
.wtx b { font-weight: 650; }
.wtx small { display: inline; font-size: inherit; color: inherit; }
.wtx small::before { content: " · "; }
.abadge { display: inline-flex; align-items: center; gap: 5px; margin: 8px 0 0 6px; padding: 5px 12px 5px 8px; border-radius: 999px;
  font-size: 13px; font-weight: 600; color: #fff; text-shadow: none; background: var(--c); --c: ${C.import}; min-height: 44px; box-sizing: border-box; }
.abadge.warn { --c: #c98a1c; }
.abadge.bad { --c: ${C.bad}; }
.abadge ha-icon { --mdc-icon-size: 18px; }

.hs { position: absolute; transform: translate(-50%, -50%); display: flex; align-items: center; gap: 9px;
  padding: 4px 14px 4px 4px; border-radius: 999px; white-space: nowrap; color: #fff;
  background: rgba(10,18,28,.68); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(255,255,255,.22); box-shadow: 0 4px 16px rgba(0,0,0,.3); }
.hs .dot { width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; background: var(--c); color: #fff; flex: none; }
.hs .dot ha-icon { --mdc-icon-size: 21px; }
.hs.idle .dot { background: rgba(255,255,255,.22); }
.hs b { display: block; font-size: clamp(14px, 1.35cqi, 18px); font-weight: 700; line-height: 1.15; font-variant-numeric: tabular-nums; }
.hs small { display: block; font-size: 12px; color: rgba(255,255,255,.82); }
.hs.multi { border-radius: 22px; align-items: flex-start; padding-top: 6px; padding-bottom: 6px; }
.hs small.x { margin-top: 2px; color: #fff; font-size: 12px; }

.hoy { position: absolute; z-index: 3; left: 50%; bottom: 3.5%; transform: translateX(-50%); display: flex; flex-wrap: wrap;
  justify-content: center; gap: 0 22px; width: max-content; max-width: 94%; box-sizing: border-box;
  padding: 0 20px; border-radius: 16px; color: rgba(255,255,255,.86); font-size: clamp(12px, 1.2cqi, 15px);
  background: rgba(10,18,28,.68); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); border: 1px solid rgba(255,255,255,.22); }
.hoy span { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; min-height: 44px; }
.hoy b { color: #fff; font-weight: 650; font-variant-numeric: tabular-nums; }
.hoy i { font-style: normal; opacity: .8; }
.hoy ha-icon { --mdc-icon-size: 18px; }

.body { display: grid; gap: 12px; padding: 14px; grid-template-columns: 1.35fr 1fr 1fr 1fr; align-items: stretch; }
.ahora, .hoyb { display: none; }
.avisos, .accesos { grid-column: 1 / -1; }
.sit, .mod, .ahora, .hoyb, section.avisos { border: 1px solid var(--divider-color); border-radius: 16px; padding: 14px 16px; min-width: 0;
  background: var(--card-background-color, var(--ha-card-background)); box-sizing: border-box; }

.sit { display: flex; gap: 14px; align-items: flex-start; border-color: color-mix(in srgb, var(--c) 50%, transparent);
  background: color-mix(in srgb, var(--c) 11%, var(--card-background-color, transparent)); }
.sit .dot { width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; flex: none; background: var(--c); color: #fff; }
.sit .dot ha-icon { --mdc-icon-size: 24px; }
.stx { min-width: 0; flex: 1; }
.st { display: block; margin-top: 2px; font-size: 18px; font-weight: 700; line-height: 1.2; color: var(--primary-text-color); }
.sd { margin-top: 2px; font-size: 26px; font-weight: 750; line-height: 1.15; color: var(--c); font-variant-numeric: tabular-nums; letter-spacing: -.01em; }
.sit p { margin: 6px 0 0; font-size: 14px; line-height: 1.4; color: var(--primary-text-color); }
.reco { display: flex; gap: 8px; align-items: flex-start; margin-top: 10px; padding: 8px 10px; border-radius: 12px;
  background: color-mix(in srgb, var(--c) 14%, transparent); }
.reco ha-icon { --mdc-icon-size: 20px; color: var(--c); flex: none; margin-top: 1px; }
.reco b { display: block; font-size: 14px; color: var(--primary-text-color); line-height: 1.3; }
.reco small { margin-top: 3px; line-height: 1.35; }
.mot { margin-top: 8px; line-height: 1.35; }

.mh { display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--secondary-text-color); }
.mh ha-icon { --mdc-icon-size: 18px; }
.mh span:first-of-type { flex: 1; }
.mh .go { font-size: 22px; line-height: 1; font-weight: 400; letter-spacing: 0; }
.big b { display: block; font-size: 26px; font-weight: 700; line-height: 1.1; color: var(--primary-text-color); font-variant-numeric: tabular-nums; }
.big b small { display: inline; font-size: 15px; font-weight: 600; color: var(--secondary-text-color); }
.big span { display: block; font-size: 13px; color: var(--secondary-text-color); }
.evrow, .wnow { display: flex; align-items: center; gap: 14px; margin: 12px 0 10px; }
.soc { --s: 64px; width: var(--s); height: var(--s); border-radius: 50%; flex: none; display: grid; place-items: center;
  background: conic-gradient(var(--c) calc(var(--p) * 1%), var(--divider-color) 0); }
.soc::before { content: ""; grid-area: 1 / 1; width: calc(var(--s) - 14px); height: calc(var(--s) - 14px); border-radius: 50%;
  background: var(--card-background-color, var(--ha-card-background, #fff)); }
.soc b { grid-area: 1 / 1; position: relative; font-size: 18px; font-weight: 750; color: var(--c); }
.soc b small { display: inline; font-size: 12px; color: inherit; }
.wnow ha-icon { --mdc-icon-size: 44px; color: ${C.solar}; flex: none; }
.facts { list-style: none; margin: 0; padding: 0; display: grid; gap: 7px; }
.facts li { display: flex; align-items: flex-start; gap: 8px; font-size: 14px; line-height: 1.35; color: var(--primary-text-color); min-width: 0; }
.facts li span { min-width: 0; overflow-wrap: break-word; }
.facts li[role="button"] { min-height: 44px; align-items: center; }
.facts li b { font-weight: 650; }
.facts ha-icon { --mdc-icon-size: 18px; flex: none; color: var(--secondary-text-color); margin-top: 1px; }
.facts li.muted { color: var(--secondary-text-color); font-size: 13px; }
.facts li.strong { font-weight: 650; }
.viv .facts { margin-top: 12px; gap: 0; }

section.avisos .kicker { margin-bottom: 4px; }
.alert { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 12px; margin-top: 6px; min-height: 24px;
  font-size: 14px; color: var(--primary-text-color); --c: ${C.house}; background: color-mix(in srgb, var(--c) 13%, transparent); }
.alert ha-icon { --mdc-icon-size: 20px; color: var(--c); flex: none; }
.alert.warn { --c: ${C.warn}; }
.alert.bad { --c: ${C.bad}; }
.alert.info { --c: ${C.import}; }
.okline { display: inline-flex; align-items: center; gap: 6px; justify-self: start; padding: 6px 12px 6px 8px; border-radius: 999px;
  font-size: 13px; font-weight: 600; color: ${C.ok}; background: color-mix(in srgb, ${C.ok} 12%, transparent); }
.okline ha-icon { --mdc-icon-size: 18px; }

.accesos { display: flex; flex-wrap: wrap; gap: 8px; }
.acc { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 16px 0 12px; border-radius: 12px; box-sizing: border-box;
  border: 1px solid var(--divider-color); color: var(--primary-text-color); font-size: 14px; font-weight: 600; text-decoration: none;
  background: color-mix(in srgb, var(--c) 8%, var(--card-background-color, transparent)); }
.acc ha-icon { --mdc-icon-size: 20px; color: var(--c); }
.acc:hover { border-color: var(--c); }

.tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 7.5em), 1fr)); gap: 8px; margin-top: 8px; }
.tile { display: flex; flex-direction: column; gap: 2px; min-width: 0; padding: 10px 12px; border-radius: 14px; box-sizing: border-box;
  border: 1px solid color-mix(in srgb, var(--c) 35%, var(--divider-color)); background: color-mix(in srgb, var(--c) 10%, transparent); }
.tile .tl { display: flex; align-items: center; gap: 8px; min-width: 0; }
.tile .tl small { font-size: 12px; font-weight: 600; color: var(--secondary-text-color); line-height: 1.2; }
.tile .dot { width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; flex: none; background: var(--c); color: #fff; }
.tile .dot ha-icon { --mdc-icon-size: 17px; }
.tile.idle { background: transparent; }
.tile.idle .dot { background: color-mix(in srgb, var(--secondary-text-color) 40%, transparent); }
.tile > b { display: block; margin-top: 4px; font-size: 20px; font-weight: 750; line-height: 1.15; color: var(--primary-text-color); font-variant-numeric: tabular-nums; }
.tile.txt > b { font-size: 16px; font-weight: 650; }
.tile.t-red > b { color: var(--c); }
.tile.idle.t-red > b { color: var(--primary-text-color); }
.tile small.x { font-size: 12px; line-height: 1.3; color: var(--secondary-text-color); }
.kcs { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 6.5em), 1fr)); gap: 8px; margin-top: 8px; }
.kc { display: flex; flex-direction: column; min-width: 0; padding: 9px 10px; border-radius: 12px; background: color-mix(in srgb, var(--c) 9%, transparent); }
.kc ha-icon { --mdc-icon-size: 18px; color: var(--c); }
.kc b { margin-top: 4px; font-size: 18px; font-weight: 750; line-height: 1.1; color: var(--primary-text-color); font-variant-numeric: tabular-nums; }
.kc b small { display: inline; margin-left: 3px; font-size: 12px; font-weight: 600; }
.kc span { font-size: 12px; color: var(--secondary-text-color); line-height: 1.25; }
.kc em { font-style: normal; font-size: 12px; color: var(--secondary-text-color); margin-top: 2px; line-height: 1.25; }

@container (min-width: 641px) and (min-width: 46em) {
  .okline { grid-column: 1 / 2; align-self: center; }
  .okline + .accesos { grid-column: 2 / -1; justify-content: flex-end; }
}
@container (max-width: 1280px) {
  .body { grid-template-columns: 1fr 1fr; }
  .okline, .okline + .accesos { grid-column: 1 / -1; justify-content: flex-start; }
}

@container (min-width: 641px) and (max-width: 1000px) and (min-width: 46em) {
  .hs, .hs.multi { gap: 6px; padding: 3px 10px 3px 3px; border-radius: 999px; align-items: center; min-height: 44px; box-sizing: border-box; }
  .hs small.x, .head h1, .hero .hoy { display: none; }
  .hs .dot { width: 34px; height: 34px; }
  .hs .dot ha-icon { --mdc-icon-size: 18px; }
  .hs b { font-size: 13px; }
  .hs small { font-size: 12px; }
  .clock { font-size: 40px; }
  .fecha { font-size: 13px; margin-bottom: 6px; }
  .wchip { font-size: 13px; padding: 5px 10px; }
  .hero { min-height: 0; }
  .sit, .hoyb { grid-column: 1 / -1; }
  .hoyb { display: block; }
  .viv { grid-column: 1 / -1; }
  .viv .facts { grid-template-columns: 1fr 1fr; column-gap: 16px; }
  .okline, .okline + .accesos { grid-column: 1 / -1; justify-content: flex-start; }
}
@container (min-width: 1001px) and (max-width: 66em) {
  .head h1 { display: none; }
}
@media (orientation: landscape) and (max-height: 520px) { .hero { height: 56.25cqi; } }

@container (max-width: 640px) or (max-width: 46em) {
  .hero { height: auto; min-height: 0; overflow: visible; display: flex; flex-direction: column; gap: 10px; padding: 12px 12px 0; }
  .hero::before, .hs, .hero .hoy { display: none; }
  .head { order: -1; position: static; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px;
    text-align: left; color: var(--primary-text-color); text-shadow: none; }
  .clock { flex: none; font-size: 38px; }
  .sal { flex: 1 1 5em; min-width: 0; }
  .head h1 { margin: 0; font-size: 17px; color: var(--primary-text-color); }
  .fecha { margin: 0; font-size: 13px; color: var(--secondary-text-color); opacity: 1; }
  .wchip { flex: 0 1 auto; margin-left: auto; gap: 8px; padding: 6px 12px 6px 8px; border-radius: 14px; border: none;
    background: color-mix(in srgb, var(--primary-text-color) 7%, transparent); color: var(--primary-text-color); backdrop-filter: none; }
  .wchip ha-icon { --mdc-icon-size: 28px; color: ${C.solar}; }
  .wtx { display: flex; flex-direction: column; }
  .wtx b { font-size: 17px; line-height: 1.15; }
  .wtx small { font-size: 12px; color: var(--secondary-text-color); max-width: 8em; line-height: 1.2; }
  .wtx small::before { content: none; }
  .abadge { flex-basis: 100%; justify-content: flex-start; margin: 0; max-width: max-content; }
  .pic { position: relative; inset: auto; aspect-ratio: 16 / 9; border-radius: 18px; overflow: hidden; }
  .pic.photo { background-image: var(--img-m, var(--img)); background-position: var(--pos-m); }
  .stage { top: 0 !important; left: 0; width: 100%; height: 100%; }
  .ln { stroke-width: 9; }
  .ln.on { stroke-width: 11; stroke-dasharray: 26 30; animation-name: dashm; }
  .nd { display: block; fill: rgba(255,255,255,.55); stroke: rgba(255,255,255,.9); stroke-width: 5; }
  .nd.on { fill: var(--c); }
  .lb { display: block; position: absolute; transform: translate(-50%, calc(-100% - 9px)); padding: 2px 7px; border-radius: 999px;
    white-space: nowrap; font-size: 12px; font-weight: 700; line-height: 1.35; color: #fff; font-variant-numeric: tabular-nums;
    background: rgba(10,18,28,.72); border: 1.5px solid color-mix(in srgb, var(--c) 85%, #fff); box-shadow: 0 2px 6px rgba(0,0,0,.3); }
  .lb:not(.on) { border-color: rgba(255,255,255,.45); color: rgba(255,255,255,.9); }
  .lb-solar { transform: translate(10px, -50%); }
  .lb-wallbox { transform: translate(-50%, 9px); }
  .lb-red { transform: translate(-22%, 9px); }
  .body { grid-template-columns: 1fr 1fr; gap: 10px; padding: 10px 12px 14px; }
  .sit, .ahora, .hoyb, .viv, .avisos, .accesos { grid-column: 1 / -1; }
  .ahora, .hoyb { display: block; padding: 12px; }
  .sit { padding: 14px; gap: 12px; }
  .sit .dot { width: 36px; height: 36px; }
  .sit .dot ha-icon { --mdc-icon-size: 20px; }
  .st { font-size: 17px; }
  .sd { font-size: 24px; }
  .mod { padding: 12px; }
  .evrow, .wnow { gap: 10px; margin: 10px 0 8px; }
  .soc { --s: 52px; }
  .soc b { font-size: 15px; }
  .wnow ha-icon { --mdc-icon-size: 34px; }
  .big b { font-size: 21px; }
  .big span { font-size: 12px; }
  .facts { gap: 6px; }
  .facts li { font-size: 13px; }
  .ev .facts li.muted, .met .facts li.muted { display: none; }
  .accesos { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 5em), 1fr)); gap: 8px; }
  .acc { flex-direction: column; justify-content: center; gap: 4px; min-height: 60px; padding: 8px 4px; font-size: 12.5px; }
  .acc ha-icon { --mdc-icon-size: 22px; }
}
@container (max-width: 360px) or (max-width: 22em) {
  .ev, .met { grid-column: 1 / -1; }
}
@container (max-width: 330px) {
  .wchip { margin-left: 0; }
  .wtx small { max-width: none; }
}
@container (max-width: 240px) {
  .body { grid-template-columns: 1fr; }
}

@media (prefers-reduced-motion: reduce) {
  .ln.on { animation: none; stroke-dasharray: none; }
}
`;

if (!customElements.get('ha-energy-overview-card')) {
  customElements.define('ha-energy-overview-card', HaEnergyOverviewCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: 'ha-energy-overview-card',
    name: 'HA Energy Overview',
    description: 'Portada de HA Energy: foto con flujos de energía, situación actual, resumen de hoy, vehículo, tiempo, vivienda, avisos y accesos.',
  });
  console.info(`%c HA-ENERGY-OVERVIEW-CARD %c v${VERSION} `, 'background:#269B6B;color:#fff', 'background:#333;color:#fff');
}
