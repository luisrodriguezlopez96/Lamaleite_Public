// Entorno local de demostración. No conecta con Home Assistant ni con dispositivos.
window.MDI = await import('https://cdn.jsdelivr.net/npm/@mdi/js@7.4.47/+esm').catch(() => ({}));

(() => {
  'use strict';

  if (!window.DEMO_BOARDS) {
    document.getElementById('cards').textContent = 'No se ha podido cargar la configuración de los paneles.';
    return;
  }

  if (!customElements.get('ha-icon')) {
    customElements.define('ha-icon', class extends HTMLElement {
      static get observedAttributes() { return ['icon']; }
      constructor() { super(); this.attachShadow({ mode: 'open' }); }
      connectedCallback() { this._draw(); }
      attributeChangedCallback() { this._draw(); }
      _draw() {
        const name = this.getAttribute('icon') || '';
        const key = 'mdi' + name.replace('mdi:', '').split('-').map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join('');
        const path = window.MDI[key];
        this.shadowRoot.innerHTML = '<style>:host{display:inline-flex;width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px);flex:none;vertical-align:middle}svg{width:100%;height:100%;fill:currentColor}</style>'
          + (path ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>' : '');
      }
    });
  }

  if (!customElements.get('ha-card')) {
    customElements.define('ha-card', class extends HTMLElement {
      constructor() {
        super();
        this.attachShadow({ mode: 'open' }).innerHTML = '<style>:host{display:block;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:14px;overflow:hidden}</style><slot></slot>';
      }
    });
  }

  const boards = window.DEMO_BOARDS;
  const states = {};
  const events = [];
  const nowMs = () => Date.now();
  const iso = (t) => new Date(t).toISOString();
  const seconds = (t) => Math.floor(t / 1000);
  const numberAttr = (unit, extra) => Object.assign({ unit_of_measurement: unit }, extra || {});
  const kw = numberAttr('kW');
  const kwh = numberAttr('kWh');
  const pct = numberAttr('%');
  const current = numberAttr('A', { min: 6, max: 32, step: 1 });
  let activeScenario = 'normal';
  let scenario = { home: 1.35, car: 2.3, connected: true, mode: 'Solar + red' };

  function put(id, value, attributes) {
    const old = states[id];
    states[id] = {
      entity_id: id,
      state: String(value),
      attributes: attributes ? Object.assign({}, attributes) : (old ? Object.assign({}, old.attributes) : {}),
      last_changed: old && old.state === String(value) ? old.last_changed : iso(nowMs()),
      last_updated: iso(nowMs()),
      last_reported: iso(nowMs())
    };
  }

  function get(id) { return states[id] || null; }

  function winterDate(date) {
    const m = date.getMonth();
    return m >= 9 || m <= 2;
  }

  function daylightFactor(t) {
    const d = new Date(t);
    const hour = d.getHours() + d.getMinutes() / 60;
    const sunrise = winterDate(d) ? 8.15 : 6.9;
    const sunset = winterDate(d) ? 17.85 : 21.0;
    const x = (hour - sunrise) / (sunset - sunrise);
    if (x <= 0 || x >= 1) return 0;
    return Math.pow(Math.sin(Math.PI * x), 1.35);
  }

  function pvAt(t) {
    return 5.25 * daylightFactor(t) * 0.86;
  }

  function houseAt(t) {
    const h = new Date(t).getHours();
    const base = scenario.home;
    const morning = h >= 7 && h <= 9 ? 0.45 : 0;
    const evening = h >= 19 && h <= 22 ? 0.65 : 0;
    return base + morning + evening;
  }

  function carAt() { return scenario.connected ? scenario.car : 0; }

  function valueAt(id, t) {
    const pv = pvAt(t);
    const car = carAt(t);
    const home = houseAt(t);
    const total = home + car;
    const balance = pv - total;
    const imp = Math.max(0, -balance);
    const exp = Math.max(0, balance);
    const h = new Date(t).getHours();
    const temperature = 14.8 + 4.1 * Math.sin(((h - 8) / 24) * Math.PI * 2);
    if (id === 'sensor.solar_power' || id === 'sensor.solar_power_1_min' || id === 'sensor.inverter_active_power' || id === 'sensor.inverter_active_power_1_min') return pv;
    if (id === 'sensor.home_consumption' || id === 'sensor.home_consumption_1_min') return total;
    if (id === 'sensor.red_importando' || id === 'sensor.red_importando_1_min' || id === 'sensor.grid_import_power') return imp;
    if (id === 'sensor.red_exportando' || id === 'sensor.red_exportando_1_min' || id === 'sensor.grid_export_power') return exp;
    if (id === 'sensor.grid_power') return imp - exp;
    if (id === 'sensor.solar_excedente') return exp;
    if (id === 'sensor.ev_charger_power' || id === 'sensor.cargador_potencia_wallbox_efectiva') return car;
    if (id === 'sensor.weather_station_temperature') return temperature;
    if (id === 'sensor.weather_station_humidity') return 61 - 8 * Math.sin(((h - 5) / 24) * Math.PI * 2);
    if (id === 'sensor.weather_station_wind_speed') return 7.5 + 2.4 * Math.sin((h / 24) * Math.PI * 2);
    if (id === 'sensor.weather_station_wind_gust') return 13 + 3 * Math.sin((h / 24) * Math.PI * 2);
    if (id === 'sensor.weather_station_solar_radiation') return pv * 155;
    if (id === 'sensor.inverter_temperature') return 29 + pv * 2.1;
    return null;
  }

  function seedDefaults() {
    const fallback = {
      binary_sensor: ['off', {}],
      input_boolean: ['off', {}],
      automation: ['on', {}],
      script: ['off', {}],
      lock: ['unlocked', {}],
      switch: ['on', {}],
      input_number: [0, { min: 0, max: 32, step: 0.1 }],
      sensor: [0, {}],
      number: [16, { min: 6, max: 32, step: 1, unit_of_measurement: 'A' }],
      select: ['off', { options: ['off', 'on'] }],
      input_select: ['—', { options: [] }],
      device_tracker: ['home', {}],
      weather: ['partlycloudy', {}]
    };
    Object.values(boards).flat().forEach((card) => {
      Object.values(card.entities || {}).forEach((id) => {
        if (get(id)) return;
        const domain = id.split('.')[0];
        const value = fallback[domain] || ['unknown', {}];
        put(id, value[0], value[1]);
      });
      Object.values(card.scripts || {}).forEach((id) => {
        if (!get(id)) put(id, 'off', {});
      });
    });
  }

  function setCommonStates() {
    const d = new Date();
    const hour = d.getHours();
    const pv = pvAt(nowMs());
    const car = carAt();
    const home = houseAt(nowMs());
    const total = home + car;
    const net = pv - total;
    const imp = Math.max(0, -net);
    const exp = Math.max(0, net);
    const sunUp = daylightFactor(nowMs()) > 0.02;
    const temp = 14.8 + 4.1 * Math.sin(((hour - 8) / 24) * Math.PI * 2);
    const rain = 0.4;

    put('sensor.solar_power', pv, kw);
    put('sensor.solar_power_1_min', pv, kw);
    put('sensor.solar_excedente', exp, kw);
    put('sensor.home_consumption', total, kw);
    put('sensor.home_consumption_1_min', total, kw);
    put('sensor.grid_power', imp - exp, kw);
    put('sensor.grid_import_power', imp, kw);
    put('sensor.grid_export_power', exp, kw);
    put('sensor.red_importando', imp, kw);
    put('sensor.red_exportando', exp, kw);
    put('sensor.red_importando_1_min', imp, kw);
    put('sensor.red_exportando_1_min', exp, kw);
    put('sensor.inverter_active_power', pv, kw);
    put('sensor.inverter_active_power_1_min', pv, kw);
    put('sensor.solar_string_power', pv * 1.04, kw);
    put('sensor.inverter_temperature', 29 + pv * 2.1, numberAttr('°C'));
    put('sensor.ev_charger_power', car, kw);
    put('sensor.cargador_potencia_wallbox_efectiva', car, kw);
    put('sensor.ev_charger_status', car > 0 ? 'Charging' : 'Paused', {});
    put('binary_sensor.ev_charging_active', car > 0 ? 'on' : 'off', {});
    put('binary_sensor.cargador_coche_conectado', 'on', {});
    put('sensor.ev_battery_level', 67, pct);
    put('sensor.ev_range', 286, numberAttr('km'));
    put('sensor.ev_charging_status', car > 0 ? 'Charging' : 'Paused', {});
    put('sensor.cargador_estado', car > 0 ? 'Cargando' : 'Pausado', {});
    put('sensor.cargador_coche', 'Conectado', {});
    put('sensor.cargador_proxima_accion', car > 0 ? 'Mantener la carga' : 'Esperar nueva orden', {});
    put('sensor.cargador_decision', car > 0 ? 'Carga en curso' : 'Carga detenida', {});
    put('sensor.cargador_diagnostico', 'OK', {});
    put('sensor.cargador_corriente_objetivo', car > 0 ? 10 : 0, numberAttr('A'));
    put('sensor.cargador_ultima_orden', iso(nowMs() - 2 * 3600000), { accion: car > 0 ? 'cargar' : 'parar' });
    put('sensor.cargador_excedente_medio', exp, kw);
    put('binary_sensor.cargador_excedente_suficiente', exp >= 1.4 ? 'on' : 'off', {});
    put('binary_sensor.cargador_excedente_mixto', exp >= 0.5 ? 'on' : 'off', {});
    put('sensor.cargador_coche_solar', Math.min(car, exp), kw);
    put('sensor.cargador_coche_red', Math.max(0, car - exp), kw);
    put('sensor.cargador_sesion_solar', 6.8, kwh);
    put('sensor.cargador_sesion_red', 2.1, kwh);
    put('sensor.cargador_sesion_coste', 0.42, numberAttr('€'));
    put('sensor.cargador_sesion_ahorro_solar', 1.12, numberAttr('€'));
    put('sensor.cargador_sesion_inicio', iso(nowMs() - 2.7 * 3600000), {});
    put('sensor.cargador_solar_hoy', 6.8, kwh);
    put('sensor.cargador_red_hoy', 2.1, kwh);
    put('sensor.cargador_solar_mes', 112.4, kwh);
    put('sensor.cargador_red_mes', 39.6, kwh);
    put('sensor.cargador_energia_solar_al_coche', 112.4, kwh);
    put('sensor.cargador_energia_de_red_al_coche', 39.6, kwh);
    put('sensor.cargador_historial_de_cargas', 8, numberAttr('sesiones'));
    put('sensor.ev_charger_session_energy', 8.9, kwh);
    put('sensor.ev_charger_session_grid_energy', 2.1, kwh);
    put('sensor.ev_charger_session_cost', 0.42, numberAttr('€'));

    put('input_select.cargador_modo', scenario.mode, { options: ['Manual', 'Carga rápida', 'Excedente solar', 'Solar + red'] });
    put('input_select.cargador_fases', 'Monofásica', { options: ['Sin confirmar', 'Monofásica', 'Trifásica'] });
    put('input_boolean.cargador_ordenes', 'off', {});
    put('input_number.cargador_corriente_manual', 16, current);
    put('input_number.cargador_corriente_maxima', 20, current);
    put('input_number.cargador_compra_maxima_red', 2.5, numberAttr('kW', { min: 0, max: 10, step: 0.1 }));
    put('input_number.cargador_precio_red', 0.19, numberAttr('€/kWh', { min: 0, max: 1, step: 0.01 }));
    put('input_number.cargador_estabilizacion', 90, numberAttr('s', { min: 10, max: 300, step: 5 }));
    put('input_number.cargador_reserva', 20, pct);
    put('input_number.cargador_histeresis', 0.2, numberAttr('kW'));
    put('input_number.cargador_umbral_mixto', 0.7, numberAttr('kW'));
    put('input_number.cargador_umbral_mixto_parada', 0.3, numberAttr('kW'));
    put('input_boolean.cargador_avisos_silenciar', 'off', {});
    put('select.ev_charger_solar_mode', 'on', { options: ['on', 'off'] });
    put('number.ev_charger_max_current', 16, current);
    put('lock.ev_charger', 'unlocked', {});

    put('sensor.solar_energy_today', 12.8, kwh);
    put('sensor.home_energy_today', 15.4, kwh);
    put('sensor.energia_fv_hoy', 12.8, kwh);
    put('sensor.energia_red_importada_hoy', 4.6, kwh);
    put('sensor.energia_red_exportada_hoy', 2.3, kwh);
    put('sensor.grid_import_energy_day', 4.6, kwh);
    put('sensor.grid_export_energy_day', 2.3, kwh);
    put('sensor.solar_energy_total', 5862.4, kwh);
    put('sensor.grid_import_energy_total', 2318.1, kwh);
    put('sensor.grid_export_energy_total', 1478.8, kwh);
    put('sensor.home_energy_total', 6240.6, kwh);
    put('sensor.solar_autosuficiencia_hoy', 71, pct);
    put('sensor.solar_autoconsumo_hoy', 78, pct);
    put('sensor.energy_credit_balance', 18.42, numberAttr('€'));
    put('input_number.energy_credit_balance', 18.42, numberAttr('€'));

    put('weather.home', 'partlycloudy', {
      temperature: Number(temp.toFixed(1)), temperature_unit: '°C',
      humidity: 61, wind_speed: 8.2, wind_speed_unit: 'km/h',
      wind_bearing: 245, pressure: 1014, pressure_unit: 'hPa'
    });
    put('sun.sun', sunUp ? 'above_horizon' : 'below_horizon', {
      elevation: sunUp ? Math.max(2, Math.round(daylightFactor(nowMs()) * 48)) : -8,
      next_rising: iso(nowMs() + 13 * 3600000), next_setting: iso(nowMs() + 2 * 3600000)
    });
    put('sensor.weather_station_temperature', Number(temp.toFixed(1)), numberAttr('°C', { lectura: iso(nowMs()) }));
    put('sensor.weather_station_humidity', 61, pct);
    put('sensor.weather_station_wind_speed', 8.2, numberAttr('km/h', { lectura: iso(nowMs()) }));
    put('sensor.weather_station_wind_gust', 14.6, numberAttr('km/h', { lectura: iso(nowMs()) }));
    put('sensor.weather_station_dew_point', 9.4, numberAttr('°C'));
    put('sensor.weather_station_rain_10min', 0, numberAttr('mm'));
    put('sensor.weather_station_radiation', pv * 155, numberAttr('W/m²'));
    put('sensor.weather_station_solar_radiation', pv * 155, numberAttr('W/m²', { lectura: iso(nowMs()) }));
    put('sensor.weather_station_soil_temperature', 12.2, numberAttr('°C'));
    put('sensor.weather_station_soil_moisture', 38, pct);
    put('sensor.lluvia_hoy', rain, numberAttr('mm'));
    put('sensor.minima_prevista_24_h', 8.6, numberAttr('°C'));
    put('sensor.riesgo_de_helada', 'Bajo', {});
    put('binary_sensor.weather_alerts', 'off', {});
    put('sensor.inverter_status', pv > 0.05 ? 'Produciendo' : 'En espera', {});
    put('sensor.inverter_grid_connection', 'Conectado', {});
    put('sensor.inverter_mode', 'Autoconsumo', {});
    put('binary_sensor.inverter_online', 'on', {});
    put('binary_sensor.router_estado_wan', 'on', {});
    put('input_number.energy_credit_balance', 18.42, numberAttr('€'));
  }

  function setScenario(key) {
    const presets = {
      normal: { home: 1.35, car: 2.3, connected: true, mode: 'Solar + red' },
      high: { home: 2.85, car: 3.2, connected: true, mode: 'Carga rápida' },
      paused: { home: 1.55, car: 0, connected: true, mode: 'Manual' }
    };
    activeScenario = presets[key] ? key : 'normal';
    scenario = presets[activeScenario];
    setCommonStates();
    refreshCards();
    const label = document.getElementById('scenario-status');
    if (label) label.textContent = document.getElementById('demo-scenario').selectedOptions[0].textContent;
  }

  function refreshCards() {
    document.querySelectorAll('#cards > *').forEach((el) => {
      if (typeof el.setConfig === 'function') {
        try { el.hass = hass; } catch (e) { /* Elemento aún no conectado. */ }
      }
    });
  }

  const modeNames = {
    overview: ['Vista general', 'Producción, consumo y estado de la instalación en una sola vista.'],
    energy: ['Energía', 'Producción fotovoltaica, demanda de la vivienda y balance con la red.'],
    'ev-charging': ['Recarga del vehículo eléctrico', 'Estado del cargador, estrategia de carga, sesiones y ajustes.'],
    weather: ['Meteorología', 'Condiciones actuales, evolución y relación con la producción solar.'],
    mobile: ['Vista móvil', 'Una lectura compacta de los datos más útiles para el día a día.']
  };
  let currentBoard = 'overview';

  function updateClock() {
    const el = document.getElementById('demo-clock');
    if (el) el.textContent = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  }

  function renderBoard(name) {
    currentBoard = modeNames[name] ? name : 'overview';
    const copy = modeNames[currentBoard];
    document.getElementById('page-title').textContent = copy[0];
    document.getElementById('page-description').textContent = copy[1];
    document.title = copy[0] + ' · Energy Dashboard Demo';
    document.body.classList.toggle('is-mobile-board', currentBoard === 'mobile');
    document.querySelectorAll('[data-board]').forEach((link) => {
      const active = link.dataset.board === currentBoard;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });

    const host = document.getElementById('cards');
    host.innerHTML = '';
    const configs = boards[currentBoard] || boards.overview;
    configs.forEach((cfg) => {
      const tag = String(cfg.type || '').replace('custom:', '');
      if (!customElements.get(tag)) {
        const error = document.createElement('div');
        error.className = 'demo-error';
        error.textContent = 'No se ha podido cargar la tarjeta: ' + tag;
        host.appendChild(error);
        return;
      }
      const el = document.createElement(tag);
      try {
        el.setConfig(JSON.parse(JSON.stringify(cfg)));
        host.appendChild(el);
        el.hass = hass;
      } catch (e) {
        const error = document.createElement('div');
        error.className = 'demo-error';
        error.textContent = 'Error al preparar ' + tag + ': ' + (e && e.message ? e.message : 'error desconocido');
        host.appendChild(error);
      }
    });
  }

  const basePath = window.location.pathname;
  function goBoard(name) {
    const board = modeNames[name] ? name : 'overview';
    window.history.pushState(null, '', basePath + '?board=' + encodeURIComponent(board));
    renderBoard(board);
  }

  document.querySelectorAll('[data-board]').forEach((link) => {
    link.addEventListener('click', (ev) => {
      ev.preventDefault();
      goBoard(link.dataset.board);
    });
  });

  window.addEventListener('popstate', () => {
    const name = new URLSearchParams(window.location.search).get('board') || 'overview';
    renderBoard(name);
  });

  // Las tarjetas navegan con rutas típicas de Home Assistant. Dentro de la demo
  // se convierten en pestañas locales para evitar salir a una ruta inexistente.
  window.addEventListener('location-changed', () => {
    const part = window.location.pathname.split('/').filter(Boolean).pop();
    const routes = { overview: 'overview', energy: 'energy', ev: 'ev-charging', 'ev-charging': 'ev-charging', weather: 'weather', mobile: 'mobile' };
    if (routes[part]) {
      window.history.replaceState(null, '', basePath + '?board=' + encodeURIComponent(routes[part]));
      renderBoard(routes[part]);
    }
  });

  document.getElementById('demo-scenario').addEventListener('change', (ev) => setScenario(ev.target.value));

  seedDefaults();
  setCommonStates();

  const hass = {
    states: states,
    themes: { darkMode: true },
    language: 'es',
    panels: {},
    user: { is_admin: false },
    locale: { language: 'es' },
    config: { time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Madrid', elevation: 100, unit_system: { temperature: '°C' } },
    formatEntityState: (entity) => entity && entity.state !== undefined ? String(entity.state) : '—',
    callService: async (domain, service, data) => {
      const entityId = data && data.entity_id;
      if (domain === 'input_select' && service === 'select_option' && entityId) {
        put(entityId, data.option, get(entityId) ? get(entityId).attributes : {});
        if (entityId === 'input_select.cargador_modo') {
          put('sensor.cargador_decision', 'Modo ' + data.option, {});
          put('sensor.cargador_proxima_accion', data.option === 'Manual' ? 'Esperando una orden manual' : 'Aplicar estrategia seleccionada', {});
        }
      } else if (domain === 'script' && service.indexOf('pausar') >= 0) {
        put('sensor.ev_charger_status', 'Paused', {});
        put('sensor.ev_charger_power', 0, kw);
        put('sensor.cargador_potencia_wallbox_efectiva', 0, kw);
        put('sensor.cargador_estado', 'Pausado', {});
        put('sensor.cargador_decision', 'Carga detenida', {});
        put('sensor.cargador_proxima_accion', 'Esperar nueva orden', {});
        put('binary_sensor.ev_charging_active', 'off', {});
        put('sensor.cargador_ultima_orden', iso(nowMs()), { accion: 'parar' });
      } else if (domain === 'script' && service.indexOf('reanudar') >= 0) {
        const amps = Number(get('input_number.cargador_corriente_manual')?.state || 16);
        const power = Math.max(1.4, Math.min(7.2, amps * 0.23));
        put('sensor.ev_charger_status', 'Charging', {});
        put('sensor.ev_charger_power', power, kw);
        put('sensor.cargador_potencia_wallbox_efectiva', power, kw);
        put('sensor.cargador_estado', 'Cargando', {});
        put('sensor.cargador_decision', 'Carga en curso', {});
        put('sensor.cargador_proxima_accion', 'Mantener la carga', {});
        put('binary_sensor.ev_charging_active', 'on', {});
        put('sensor.cargador_ultima_orden', iso(nowMs()), { accion: 'cargar' });
      } else if ((domain === 'input_number' || domain === 'number') && service === 'set_value' && entityId) {
        put(entityId, data.value, get(entityId) ? get(entityId).attributes : {});
        if (entityId === 'input_number.cargador_corriente_manual') put('sensor.cargador_corriente_objetivo', data.value, numberAttr('A'));
      } else if (domain === 'input_boolean' && entityId) {
        if (service === 'turn_on') put(entityId, 'on', {});
        else if (service === 'turn_off') put(entityId, 'off', {});
        else if (service === 'toggle') put(entityId, get(entityId)?.state === 'on' ? 'off' : 'on', {});
      } else if ((domain === 'lock' || domain === 'switch') && entityId) {
        put(entityId, service === 'lock' || service === 'turn_on' ? 'locked' : 'unlocked', {});
      }
      events.push({ entity_id: entityId || 'script.' + service, when: seconds(nowMs()), state: get(entityId)?.state || service, name: entityId || service, context_domain: domain, context_service: service });
      refreshCards();
      return { context: { id: 'demo-' + nowMs() } };
    },
    callWS: async (message) => {
      const type = message && message.type;
      if (type === 'history/history_during_period') return historyResponse(message);
      if (type === 'recorder/statistics_during_period') return statisticsResponse(message);
      if (type === 'logbook/get_events') return logbookResponse(message);
      if (type === 'energy/get_prefs' || type === 'energy/info') return {};
      if (type === 'energy/solar_forecast') return solarForecast();
      return {};
    },
    connection: {
      subscribeMessage: (callback, message) => {
        const type = message && message.type;
        if (type === 'weather/subscribe_forecast') {
          const forecast = makeForecast(message.forecast_type || 'hourly');
          window.setTimeout(() => callback({ forecast: forecast }), 20);
        } else if (type === 'render_template') {
          const result = templateResult(message.template || '');
          window.setTimeout(() => callback({ result: JSON.stringify(result) }), 20);
        }
        return Promise.resolve(() => {});
      },
      subscribeEvents: async () => () => {},
      sendMessagePromise: async () => ({})
    }
  };

  function historyResponse(message) {
    const ids = message.entity_ids || [];
    const start = Date.parse(message.start_time) || nowMs() - 24 * 3600000;
    const end = Date.parse(message.end_time) || nowMs();
    const span = Math.max(60000, end - start);
    const step = Math.max(10 * 60000, Math.ceil(span / (48 * 60000)) * 60000);
    const result = {};
    ids.forEach((id) => {
      const points = [];
      for (let t = start; t <= end; t += step) {
        let v = valueAt(id, t);
        const entity = get(id);
        if (v === null) v = entity ? Number(entity.state) : 0;
        if (id === 'weather.home') v = 'partlycloudy';
        const attrs = entity ? Object.assign({}, entity.attributes) : {};
        if (id === 'weather.home') {
          attrs.temperature = valueAt('sensor.weather_station_temperature', t);
          attrs.humidity = valueAt('sensor.weather_station_humidity', t);
        }
        points.push({ s: String(v), lu: seconds(t), lc: seconds(t), a: attrs });
      }
      if (points.length === 0 && get(id)) {
        const entity = get(id);
        points.push({ s: entity.state, lu: seconds(end), lc: seconds(end), a: Object.assign({}, entity.attributes) });
      }
      result[id] = points;
    });
    return result;
  }

  function statsValue(id, t, period) {
    const d = new Date(t);
    const month = d.getMonth();
    const seasonal = 0.78 + 0.22 * Math.sin(((month + 1) / 12) * Math.PI * 2 - 1);
    const hourPv = pvAt(t);
    const dailyPv = 11.8 * seasonal;
    const factor = period === 'hour' ? 1 / 24 : period === 'month' ? 30 : period === 'year' ? 365 : 1;
    let daily = dailyPv;
    if (id.indexOf('grid_import') >= 0 || id.indexOf('red_importada') >= 0) daily = 4.1;
    else if (id.indexOf('grid_export') >= 0 || id.indexOf('red_exportada') >= 0) daily = 2.6;
    else if (id.indexOf('home_energy') >= 0 || id.indexOf('energia_consumo') >= 0) daily = 15.4;
    else if (id.indexOf('coche_solar') >= 0 || id.indexOf('energia_solar_al_coche') >= 0) daily = 4.6;
    else if (id.indexOf('coche_red') >= 0 || id.indexOf('energia_de_red_al_coche') >= 0) daily = 1.8;
    else if (id.indexOf('charger_session_energy') >= 0 || id.indexOf('historial') >= 0) daily = 6.4;
    else if (id.indexOf('lluvia') >= 0 || id.indexOf('rain') >= 0) daily = 0.3;
    if (period === 'hour' && (id.indexOf('temperature') >= 0 || id.indexOf('humedad') >= 0)) {
      const h = d.getHours();
      const temp = 14.8 + 4.1 * Math.sin(((h - 8) / 24) * Math.PI * 2);
      if (id.indexOf('humedad') >= 0) return { mean: 61, min: 55, max: 68 };
      return { mean: temp, min: temp - 0.6, max: temp + 0.8 };
    }
    if (id.indexOf('temperature') >= 0 || id.indexOf('temperatura') >= 0) {
      const mean = 13.2 + 7.5 * Math.sin(((month - 1) / 12) * Math.PI * 2);
      return { mean: mean, min: mean - 4.2, max: mean + 5.3 };
    }
    if (id.indexOf('humidity') >= 0 || id.indexOf('humedad') >= 0 || id.indexOf('moisture') >= 0) {
      return { mean: 61, min: 48, max: 77 };
    }
    if (id.indexOf('radiation') >= 0 || id.indexOf('radiacion') >= 0) {
      const mean = period === 'hour' ? hourPv * 145 : 148;
      return { mean: mean, min: Math.max(0, mean - 45), max: mean + 110 };
    }
    if (id.indexOf('wind') >= 0 || id.indexOf('viento') >= 0) return { mean: 8.1, min: 2.4, max: 19.2 };
    return { change: Math.max(0, daily * factor * (0.9 + 0.2 * Math.sin((d.getDate() + 2) / 31 * Math.PI * 2))) };
  }

  function statisticsResponse(message) {
    const ids = message.statistic_ids || [];
    const period = message.period || 'day';
    const start = Date.parse(message.start_time) || nowMs() - 30 * 86400000;
    const end = Date.parse(message.end_time) || nowMs();
    const step = period === 'hour' ? 3600000 : period === 'month' ? 30 * 86400000 : period === 'year' ? 365 * 86400000 : 86400000;
    const count = Math.min(500, Math.max(1, Math.ceil((end - start) / step)));
    const result = {};
    ids.forEach((id) => {
      const rows = [];
      for (let i = 0; i < count; i += 1) {
        const t = start + i * step;
        if (t >= end) break;
        const values = statsValue(id, t, period);
        rows.push(Object.assign({ start: iso(t), end: iso(t + step) }, values));
      }
      result[id] = rows;
    });
    return result;
  }

  function logbookResponse(message) {
    const ids = message.entity_ids || [];
    const since = Date.parse(message.start_time) || nowMs() - 48 * 3600000;
    const base = [
      { entity_id: 'input_select.cargador_modo', when: seconds(nowMs() - 18 * 3600000), state: 'Excedente solar', name: 'Modo de carga' },
      { entity_id: 'input_boolean.cargador_ordenes', when: seconds(nowMs() - 16 * 3600000), state: 'off', name: 'Permitir órdenes' },
      { entity_id: 'sensor.ev_charger_status', when: seconds(nowMs() - 5 * 3600000), state: 'Charging', name: 'Estado del cargador' },
      { entity_id: 'input_select.cargador_modo', when: seconds(nowMs() - 3 * 3600000), state: scenario.mode, name: 'Modo de carga' },
      { entity_id: 'sensor.cargador_diagnostico', when: seconds(nowMs() - 50 * 60000), state: 'OK', name: 'Diagnóstico' }
    ];
    const recent = events.filter((event) => event.when * 1000 >= since);
    return base.concat(recent).filter((event) => (!ids.length || ids.indexOf(event.entity_id) >= 0) && event.when * 1000 >= since);
  }

  function makeForecast(type) {
    const daily = type === 'daily';
    const count = daily ? 5 : 24;
    const out = [];
    for (let i = 1; i <= count; i += 1) {
      const t = nowMs() + (daily ? i * 86400000 : i * 3600000);
      const d = new Date(t);
      const condition = i % 4 === 0 ? 'cloudy' : i % 5 === 0 ? 'rainy' : 'partlycloudy';
      const temp = 13 + 5 * Math.sin(((d.getHours() - 8) / 24) * Math.PI * 2) + (daily ? (i - 2) * 0.3 : 0);
      out.push({
        datetime: iso(t),
        condition: condition,
        temperature: Number(temp.toFixed(1)),
        templow: Number((temp - 4.5).toFixed(1)),
        precipitation: condition === 'rainy' ? 1.2 : 0,
        precipitation_probability: condition === 'rainy' ? 45 : condition === 'cloudy' ? 20 : 8,
        wind_speed: Number((7 + (i % 3) * 1.8).toFixed(1)),
        wind_bearing: 230 + i * 9,
        humidity: 56 + (i % 4) * 5,
        uv_index: daily ? 2 : 1
      });
    }
    return out;
  }

  function solarForecast() {
    const hours = {};
    const start = new Date();
    start.setMinutes(0, 0, 0);
    for (let i = 0; i < 48; i += 1) {
      const t = start.getTime() + i * 3600000;
      hours[iso(t)] = Math.round(pvAt(t) * 1000);
    }
    return { 'sensor.solar_energy_total': { wh_hours: hours } };
  }

  function templateResult(template) {
    const match = template.match(/set ids = (\[[\s\S]*?\])\s*-%\}/);
    let ids = [];
    if (match) {
      try { ids = JSON.parse(match[1]); } catch (e) { ids = []; }
    }
    const e = {};
    ids.forEach((id) => {
      const entity = get(id);
      e[id] = entity ? {
        s: entity.state,
        lr: seconds(Date.parse(entity.last_reported) || nowMs()),
        lc: seconds(Date.parse(entity.last_changed) || nowMs())
      } : { s: null, lr: null, lc: null };
    });
    return { now: seconds(nowMs()), e: e };
  }

  const hass = {
    states: states,
    themes: { darkMode: true },
    language: 'es',
    panels: {},
    user: { is_admin: false },
    locale: { language: 'es' },
    config: {
      time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Madrid',
      elevation: 100,
      unit_system: { temperature: '°C' }
    },
    formatEntityState: (entity) => entity && entity.state !== undefined ? String(entity.state) : '—',
    callService: async (domain, service, data) => {
      const entityId = data && data.entity_id;
      if (domain === 'input_select' && service === 'select_option' && entityId) {
        put(entityId, data.option, get(entityId) ? get(entityId).attributes : {});
        if (entityId === 'input_select.cargador_modo') {
          put('sensor.cargador_decision', 'Modo ' + data.option, {});
          put('sensor.cargador_proxima_accion', data.option === 'Manual' ? 'Esperando una orden manual' : 'Aplicar estrategia seleccionada', {});
        }
      } else if (domain === 'script' && service.indexOf('pausar') >= 0) {
        put('sensor.ev_charger_status', 'Paused', {});
        put('sensor.ev_charger_power', 0, kw);
        put('sensor.cargador_potencia_wallbox_efectiva', 0, kw);
        put('sensor.cargador_estado', 'Pausado', {});
        put('sensor.cargador_decision', 'Carga detenida', {});
        put('sensor.cargador_proxima_accion', 'Esperar nueva orden', {});
        put('binary_sensor.ev_charging_active', 'off', {});
        put('sensor.cargador_ultima_orden', iso(nowMs()), { accion: 'parar' });
      } else if (domain === 'script' && service.indexOf('reanudar') >= 0) {
        const amps = Number(get('input_number.cargador_corriente_manual')?.state || 16);
        const power = Math.max(1.4, Math.min(7.2, amps * 0.23));
        put('sensor.ev_charger_status', 'Charging', {});
        put('sensor.ev_charger_power', power, kw);
        put('sensor.cargador_potencia_wallbox_efectiva', power, kw);
        put('sensor.cargador_estado', 'Cargando', {});
        put('sensor.cargador_decision', 'Carga en curso', {});
        put('sensor.cargador_proxima_accion', 'Mantener la carga', {});
        put('binary_sensor.ev_charging_active', 'on', {});
        put('sensor.cargador_ultima_orden', iso(nowMs()), { accion: 'cargar' });
      } else if ((domain === 'input_number' || domain === 'number') && service === 'set_value' && entityId) {
        put(entityId, data.value, get(entityId) ? get(entityId).attributes : {});
        if (entityId === 'input_number.cargador_corriente_manual') put('sensor.cargador_corriente_objetivo', data.value, numberAttr('A'));
      } else if (domain === 'input_boolean' && entityId) {
        if (service === 'turn_on') put(entityId, 'on', {});
        else if (service === 'turn_off') put(entityId, 'off', {});
        else if (service === 'toggle') put(entityId, get(entityId)?.state === 'on' ? 'off' : 'on', {});
      } else if ((domain === 'lock' || domain === 'switch') && entityId) {
        put(entityId, service === 'lock' || service === 'turn_on' ? 'locked' : 'unlocked', {});
      }
      events.push({ entity_id: entityId || 'script.' + service, when: seconds(nowMs()), state: get(entityId)?.state || service, name: entityId || service, context_domain: domain, context_service: service });
      refreshCards();
      return { context: { id: 'demo-' + nowMs() } };
    },
    callWS: async (message) => {
      const type = message && message.type;
      if (type === 'history/history_during_period') return historyResponse(message);
      if (type === 'recorder/statistics_during_period') return statisticsResponse(message);
      if (type === 'logbook/get_events') return logbookResponse(message);
      if (type === 'energy/get_prefs' || type === 'energy/info') return {};
      if (type === 'energy/solar_forecast') return solarForecast();
      return {};
    },
    connection: {
      subscribeMessage: (callback, message) => {
        const type = message && message.type;
        if (type === 'weather/subscribe_forecast') {
          window.setTimeout(() => callback({ forecast: makeForecast(message.forecast_type || 'hourly') }), 20);
        } else if (type === 'render_template') {
          window.setTimeout(() => callback({ result: JSON.stringify(templateResult(message.template || '')) }), 20);
        }
        return Promise.resolve(() => {});
      },
      subscribeEvents: async () => () => {},
      sendMessagePromise: async () => ({})
    }
  };

  function refreshCards() {
    document.querySelectorAll('#cards > *').forEach((el) => {
      if (typeof el.setConfig === 'function') {
        try { el.hass = hass; } catch (e) { /* Ignorar tarjetas todavía en inicialización. */ }
      }
    });
  }

  window.DEMO_APP = {
    setScenario: setScenario,
    getState: get,
    refresh: refreshCards,
    navigate: goBoard
  };

  seedDefaults();
  setCommonStates();

  const scenarioSelect = document.getElementById('demo-scenario');
  scenarioSelect.addEventListener('change', (ev) => setScenario(ev.target.value));

  const queryBoard = new URLSearchParams(window.location.search).get('board') || 'overview';
  renderBoard(queryBoard);
  updateClock();
  window.setInterval(updateClock, 15000);
})();
