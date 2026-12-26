// Datos 100 % inventados para la demostración y las pruebas de humo de las tarjetas.
// Iconos Material Design (Pictogrammers, Apache 2.0) desde CDN: no se redistribuyen aquí.
// Sin conexión, la demo funciona sin iconos.
window.MDI = await import('https://cdn.jsdelivr.net/npm/@mdi/js@7.4.47/+esm').catch(() => ({}));

(() => {
  customElements.define('ha-icon', class extends HTMLElement {
    static get observedAttributes() { return ['icon']; }
    constructor() { super(); this.attachShadow({ mode: 'open' }); }
    connectedCallback() { this._draw(); }
    attributeChangedCallback() { this._draw(); }
    _draw() {
      const name = this.getAttribute('icon') || '';
      const d = window.MDI['mdi' + name.replace('mdi:', '').split('-').map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join('')];
      this.shadowRoot.innerHTML = '<style>:host{display:inline-flex;width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px);flex:none;vertical-align:middle}svg{width:100%;height:100%;fill:currentColor}</style>'
        + (d ? `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>` : '');
    }
  });
  customElements.define('ha-card', class extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' }).innerHTML = '<style>:host{display:block;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:14px}</style><slot></slot>';
    }
  });

  const now = new Date().toISOString();
  const states = {};
  const set = (id, state, attributes = {}) => { states[id] = { entity_id: id, state: String(state), attributes, last_changed: now, last_updated: now, last_reported: now }; };
  const kw = { unit_of_measurement: 'kW' }, kwh = { unit_of_measurement: 'kWh' }, pct = { unit_of_measurement: '%' };
  const known = {
    'sensor.cargador_ultima_orden': [now, { accion: 'arrancar' }], 'sensor.cargador_corriente_objetivo': [10, { unit_of_measurement: 'A' }],
    'binary_sensor.cargador_coche_conectado': ['on'], 'sensor.cargador_proxima_accion': ['Mantener la carga'], 'sensor.cargador_decision': ['Cargando con sol y red'],
    'sensor.inverter_status': ['Produciendo'], 'sensor.inverter_grid_connection': ['Conectado'], 'sensor.inverter_mode': ['Autoconsumo'],
    'binary_sensor.inverter_online': ['on'], 'binary_sensor.router_estado_wan': ['on'], 'sensor.inverter_active_power': [3.1, kw],
    'sensor.solar_string_power': [3.3, kw], 'sensor.inverter_temperature': [38, { unit_of_measurement: '°C' }], 'sensor.lluvia_hoy': [0, { unit_of_measurement: 'mm' }],
    'sensor.weather_station_wind_speed': [7, { unit_of_measurement: 'km/h', lectura: now }], 'sensor.minima_prevista_24_h': [8, { unit_of_measurement: '°C' }],
    'sensor.solar_power': [3.2, kw], 'sensor.home_consumption': [2.9, kw], 'sensor.grid_power': [-0.3, kw],
    'sensor.grid_import_power': [0, kw], 'sensor.grid_export_power': [0.3, kw], 'sensor.red_importando': [0, kw], 'sensor.red_exportando': [0.3, kw],
    'sensor.ev_charger_power': [2.3, kw], 'sensor.cargador_potencia_wallbox_efectiva': [2.3, kw], 'sensor.ev_charger_status': ['Charging'], 'sensor.ev_charging_status': ['Cargando'],
    'number.ev_charger_max_current': [10, { min: 6, max: 32, unit_of_measurement: 'A' }], 'sensor.ev_battery_level': [62, pct], 'sensor.ev_range': [240, { unit_of_measurement: 'km' }],
    'input_select.cargador_modo': ['Solar + red', { options: ['Manual', 'Carga rápida', 'Excedente solar', 'Solar + red'] }],
    'input_select.cargador_fases': ['Monofásica', { options: ['Sin confirmar', 'Monofásica', 'Trifásica'] }],
    'sensor.cargador_diagnostico': ['OK'], 'sensor.cargador_estado': ['Cargando'], 'sensor.cargador_coche': ['Conectado'],
    'sensor.solar_energy_today': [14.6, kwh], 'sensor.home_energy_today': [11.2, kwh], 'sensor.energia_fv_hoy': [14.6, kwh],
    'sensor.energia_red_importada_hoy': [1.4, kwh], 'sensor.energia_red_exportada_hoy': [4.8, kwh],
    'sensor.solar_autosuficiencia_hoy': [87, pct], 'sensor.solar_autoconsumo_hoy': [67, pct], 'sensor.solar_excedente': [0.3, kw],
    'weather.home': ['partlycloudy', { temperature: 17, temperature_unit: '°C', humidity: 58, wind_speed: 9, wind_speed_unit: 'km/h' }],
    'sun.sun': ['above_horizon', { elevation: 32, next_rising: now, next_setting: now }],
    'sensor.weather_station_temperature': [16.8, { unit_of_measurement: '°C', lectura: now }], 'sensor.weather_station_humidity': [57, { unit_of_measurement: '%', lectura: now }],
    'sensor.weather_station_solar_radiation': [520, { unit_of_measurement: 'W/m²', lectura: now }],
  };
  const boards = window.DEMO_BOARDS;
  Object.values(boards).flat().forEach((c) => Object.values(c.entities || {}).forEach((id) => {
    const [domain] = id.split('.');
    const def = { binary_sensor: ['off'], input_boolean: ['on'], automation: ['on'], script: ['off'], lock: ['unlocked'], switch: ['on'],
      input_number: [0.15, { min: 0, max: 32, step: 0.1 }], sensor: [1], number: [1], select: ['off'], input_select: ['—', { options: [] }], device_tracker: ['home'] }[domain] || ['unknown'];
    const [s, a] = known[id] || def;
    set(id, s, a);
  }));
  Object.entries(known).forEach(([id, [s, a]]) => set(id, s, a));

  const hass = {
    states, themes: { darkMode: false }, language: 'es', panels: {}, user: { is_admin: false },
    locale: { language: 'es' }, config: { time_zone: 'UTC', elevation: 100, unit_system: { temperature: '°C' } },
    formatEntityState: (s) => s.state,
    callService: async () => {},
    callWS: async (msg) => (msg.type === 'call_service' ? { response: {} } : {}),
    connection: { subscribeMessage: async () => () => {}, sendMessagePromise: async () => ({}), subscribeEvents: async () => () => {} },
  };
  (document.readyState === 'complete' ? (f) => f() : (f) => window.addEventListener('load', f))(() => {
    const name = new URLSearchParams(location.search).get('board') || 'overview';
    const host = document.getElementById('cards');
    (boards[name] || boards.overview).forEach((cfg) => {
      const el = document.createElement(cfg.type.replace('custom:', ''));
      try { el.setConfig(cfg); el.hass = hass; host.appendChild(el); } catch (e) { console.error(cfg.type, e.message); }
    });
  });
})();
