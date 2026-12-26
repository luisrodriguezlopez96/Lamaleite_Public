// Entorno local de demostración. No conecta con Home Assistant ni con dispositivos.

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
        const path = window.DEMO_ICONS[name.replace('mdi:', '')];
        this.shadowRoot.innerHTML = '<style>:host{display:inline-flex;width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px);flex:none;vertical-align:middle}svg{width:100%;height:100%;fill:currentColor}</style>'
          + (path ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>' : '');
      }
    });
  }

  if (!customElements.get('ha-card')) {
    customElements.define('ha-card', class extends HTMLElement {
      constructor() {
        super();
        this.attachShadow({ mode: 'open' }).innerHTML = '<style>:host{display:block;background:var(--card-background-color);border:1px solid var(--ha-card-border-color);border-radius:var(--ha-card-border-radius);box-shadow:var(--ha-card-box-shadow);overflow:hidden}</style><slot></slot>';
      }
    });
  }

  // Todos los valores salen del modelo (sim.js). Este archivo solo los presenta como lo haría Home Assistant.
  const X = window.SIM;
  const { HOY, INI, MIN, HORA } = X;
  const boards = window.DEMO_BOARDS;
  const states = {};
  const iso = (t) => new Date(t).toISOString();
  const seconds = (t) => t / 1000;
  const r1 = (v) => Math.round(v * 10) / 10;
  const r2 = (v) => Math.round(v * 100) / 100;
  const es = (v, dec) => v.toFixed(dec).replace('.', ',');
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (n) => { const u = new Date(n * 86400000); return `${u.getUTCFullYear()}-${pad(u.getUTCMonth() + 1)}-${pad(u.getUTCDate())}`; };
  const nDe = (y, m, d) => Date.UTC(y, m, d) / 86400000;

  /* ---------- Estados ---------- */
  const firmas = {};
  function put(id, value, attributes = {}, desde) {
    const t = iso(X.T);
    const state = String(value);
    const firma = state + JSON.stringify(attributes);
    const old = states[id];
    if (old && firmas[id] === firma) { old.last_reported = t; return; }
    firmas[id] = firma;
    states[id] = {
      entity_id: id, state, attributes,
      last_changed: desde ? iso(desde) : old && old.state === state ? old.last_changed : t,
      last_updated: t, last_reported: t,
    };
  }
  const get = (id) => states[id] || null;
  const u = (unit, extra) => ({ unit_of_measurement: unit, ...extra });

  const EST_WB = { Charging: 'Cargando', Paused: 'En pausa', 'Waiting for car demand': 'Esperando al coche', 'Locked, car connected': 'Bloqueado, coche conectado', Locked: 'Bloqueado', Ready: 'Listo, sin coche' };
  const TXT = {
    ...EST_WB, on: 'Encendido', off: 'Apagado', running: 'En marcha', standby: 'En espera', on_grid: 'Conectado a la red', self_consumption: 'Autoconsumo',
    charging: 'Cargando', not_charging: 'Sin cargar', full: 'Carga completa', plugged: 'Enchufado', unplugged: 'Sin enchufar', locked: 'Bloqueado', unlocked: 'Desbloqueado',
    sin_riesgo: 'Sin riesgo', riesgo: 'Riesgo', helada_prevista: 'Helada prevista', helada_medida: 'Helada medida', idle: 'En reposo', home: 'En casa', not_home: 'Fuera',
  };
  const formato = (e) => {
    if (!e) return '—';
    const uni = e.attributes.unit_of_measurement;
    if (e.attributes.device_class === 'timestamp') return new Date(e.state).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const v = Number(e.state);
    if (uni && Number.isFinite(v)) return `${v.toLocaleString('es-ES', { maximumFractionDigits: 2 })} ${uni}`;
    return TXT[e.state] || e.state;
  };

  // Decisión del gestor contada como en sensor.cargador_estado / _decision / _proxima_accion del paquete.
  function gestor() {
    const S = X.S; const a = S.aj; const t = X.T; const c = X.calcular();
    const con = X.conectado(); const cargando = S.st === 'Charging';
    const solar = a.modo === 'Excedente solar' || a.modo === 'Solar + red';
    const diag = S.corte ? 'Wallbox: potencia sin datos · Wallbox: estado sin datos' : a.fases === 'Sin confirmar' ? 'Fases de la instalación sin confirmar' : 'OK';
    const k = a.modo === 'Excedente solar' ? 'suf' : 'mix';
    const hay = S[k];
    const desdeHay = S[`${k}T`];

    let estado;
    if (a.modo === 'Manual') estado = 'Manual';
    else if (S.corte) estado = 'Detenido';
    else if (a.modo === 'Carga rápida') estado = a.ordenes ? 'Carga rápida' : 'Observación';
    else if (diag !== 'OK') estado = 'Detenido';
    else if (!a.ordenes) estado = 'Observación';
    else if (!cargando) estado = con ? 'Solar · coche sin cargar' : 'Solar · sin coche';
    else estado = hay ? 'Solar · regulando' : 'Solar · excedente insuficiente';

    const sol = r2(X.flujo(X.M).sol);
    const ek = `Sol ${es(sol, 2)} − casa ${es(Math.max(0, sol - c.e), 2)} = sobran ${es(c.e, 2)} kW`;
    const comp = es(a.compra, 1);
    const ob = Math.max(6, c.obj);
    let motivo;
    if (!a.ordenes) motivo = 'Observación: «Permitir órdenes» está apagado';
    else if (S.corte) motivo = 'Wallbox sin datos: el gestor no actúa';
    else if (a.modo === 'Manual') {
      motivo = S.dec === 'parar' ? `Manual: a 6 A se compran más de ${comp} kW; pausa hasta que vuelvan a caber 6 A`
        : S.dec === 'cargar' ? `Manual: ya caben 6 A sin pasar de ${comp} kW; reanuda la carga`
          : ob < a.manual ? `Manual: ${a.manual} A elegidos, ${ob} A para no comprar más de ${comp} kW`
            : `Manual: ${a.manual} A sin comprar más de ${comp} kW · arranca y para con los botones`;
    } else if (a.modo === 'Carga rápida') motivo = `Carga rápida: ${c.obj} A sin comprar más de ${comp} kW`;
    else if (diag !== 'OK') motivo = `Gestor detenido: ${diag}`;
    else if (a.modo === 'Excedente solar') motivo = `${ek} · arranca con ${es(c.reaKw, 2)} kW y para por debajo de ${es(c.minKw, 2)} kW`;
    else motivo = `${ek} · arranca con ${es(a.uOn, 2)} kW y para por debajo de ${es(a.uOff, 2)} kW`;

    const estab = a.estab * MIN;
    const libre = Math.max(S.gT + 150000, t);
    const minimo = cargando ? S.stT + 10 * MIN : 0;
    const cabeEn = S.cabeB ? Math.max(S.cabeBT + estab + MIN, libre) : null;
    const pausaRed = S.uo && S.uo.accion === 'parar' && S.uo.origen === 'red' && S.st === 'Paused';
    let p; // [fase, acción, cuándo]
    if (!a.ordenes) p = ['observacion', 'Observación: no da órdenes'];
    else if (S.corte) p = ['detenido', 'Detenido: Wallbox sin datos'];
    else if (!con) p = S.st === 'Ready' && !S.lock ? ['bloqueando', 'Bloquea el cargador', libre] : ['sin_coche', 'Sin coche'];
    else if (a.modo === 'Manual' && S.dec === 'parar') p = cargando ? ['parando', 'Pausa: la red supera la compra máxima', libre] : ['esperando_sol', 'Pausado por la red: reanuda cuando quepan 6 A'];
    else if (a.modo === 'Manual' && !cargando) p = S.dec === 'cargar' ? ['arrancando', 'Reanuda la carga', Math.max(S.decT + MIN, libre)] : ['manual', 'Esperando «Cargar ahora»'];
    else if (S.dec === 'sin_datos') p = ['detenido', 'Detenido: sin datos'];
    else if (cargando) {
      const d = ob - S.A;
      const ref = Math.max(S.AT, S.rT);
      const sufijo = a.modo === 'Manual' ? ' (manual)' : a.modo === 'Carga rápida' ? ' (carga rápida)' : '';
      if (S.dec === 'parar' && a.modo !== 'Excedente solar' && !(solar && !hay)) p = ['parando', 'Pausa: la red supera la compra máxima', libre];
      else if (solar && !hay) p = ['parando', 'Para si no vuelve a sobrar energía', Math.max(desdeHay + estab, minimo, libre)];
      else if (d >= (a.modo === 'Excedente solar' ? a.hist : 1)) p = ['subiendo', `${a.modo === 'Manual' ? 'Vuelve a' : 'Sube a'} ${ob} A`, Math.max(ref + estab, t)];
      else if (d <= -1) p = ['bajando', `Baja a ${ob} A${sufijo ? ' por la red' : ''}`, Math.max(ref + 3 * MIN, t)];
      else p = ['cargando', `Cargando a ${S.A} A${sufijo}`];
    } else if (S.st === 'Waiting for car demand') p = ['coche_lleno', 'El coche no pide carga'];
    else if (S.dec === 'parar' && pausaRed) p = ['esperando_red', 'Pausado por la red: reanuda cuando quepan 6 A', cabeEn];
    else if (S.dec === 'esperando' && (a.modo === 'Carga rápida' || (a.modo === 'Solar + red' && hay && !S.cabeB))) p = ['esperando_red', 'Esperando a que quepan 6 A en la compra máxima', cabeEn];
    else if (S.dec === 'cargar') p = ['arrancando', S.lock ? 'Desbloquea y empieza' : 'Reanuda la carga', Math.max(S.decT + MIN, libre)];
    else if (solar && hay) p = ['arrancando', 'Arranca si sigue sobrando energía', Math.max(desdeHay + estab + MIN, libre)];
    else p = ['esperando_sol', 'Esperando a que sobre energía'];
    if (S.lock && !cargando && con && !['observacion', 'arrancando'].includes(p[0])) p[1] += ' · cargador bloqueado';
    return { c, diag, estado, motivo, fase: p[0], accion: p[1], cuando: p[2], minimo: minimo > t ? minimo : null, libre: libre > t ? libre : null };
  }

  const extremos = {};
  function tempDia(n) { // máxima y mínima de las lecturas de 10 min
    const k = `${n}${X.esc}`;
    if (!extremos[k]) {
      const l = Array.from({ length: 144 }, (_, i) => r1(X.temperatura(n, i * 10)));
      extremos[k] = { tmax: Math.max(...l), tmin: Math.min(...l) };
    }
    return extremos[k];
  }
  function lluvias(n) {
    const f = new Date(n * 86400000);
    const y = f.getUTCFullYear(); const mes = f.getUTCMonth();
    const iniMes = nDe(y, mes, 1);
    const iniHidro = nDe(mes >= 9 ? y : y - 1, 9, 1);
    const suma = (d) => { let s = 0; for (let i = d; i < n; i += 1) s += X.lluviaDia(i); return r1(s); };
    const ayer = ymd(n - 1);
    const hoy = X.lluviaDia(n, X.minDia(X.T));
    const per = (d) => ({ desde: ymd(d), hasta: ayer, dias_periodo: n - d, dias_con_dato: n - d, validado_hasta: ayer });
    const dias = [];
    for (let i = n - 31; i < n; i += 1) dias.push({ f: ymd(i), pp: X.lluviaDia(i), ...tempDia(i) });
    const mm = (id, v, extra) => put(id, v, u('mm', extra));
    mm('sensor.lluvia_hoy', hoy, { fecha: ymd(n) });
    mm('sensor.lluvia_ayer', X.lluviaDia(n - 1), { fecha: ayer, validado_hasta: ayer });
    mm('sensor.lluvia_7_dias', suma(n - 7), per(n - 7));
    mm('sensor.lluvia_30_dias', suma(n - 30), { ...per(n - 30), dias });
    mm('sensor.lluvia_mes_hasta_ayer', suma(iniMes), per(iniMes));
    mm('sensor.lluvia_este_mes', r1(suma(iniMes) + hoy), { desde: ymd(iniMes), incluye_hoy: true });
    const meses = [];
    for (let i = iniHidro; i < n; i += 1) {
      const k = ymd(i).slice(0, 7);
      if (!meses.length || meses[meses.length - 1].mes !== k) meses.push({ mes: k, pp: 0, dias: 0 });
      const z = meses[meses.length - 1]; z.pp = r1(z.pp + X.lluviaDia(i)); z.dias += 1;
    }
    mm('sensor.lluvia_ano_hidrologico_hasta_ayer', suma(iniHidro), { ...per(iniHidro), inicio: ymd(iniHidro), meses });
    mm('sensor.lluvia_ano_hidrologico', r1(suma(iniHidro) + hoy), { inicio: ymd(iniHidro), incluye_hoy: true });
    put('sensor.dias_de_lluvia_30_dias', dias.slice(1).filter((d) => d.pp >= 1).length, u('días', { dias_periodo: 30, dias_con_dato: 30 }));
  }

  const RUMBOS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  function publicar() {
    const S = X.S; const a = S.aj; const t = X.T; const M = X.M;
    const n = X.nDia(t); const min = X.minDia(t);
    const m0 = X.mDe(X.dia0(n));
    const fecha = new Date(t);
    const mMes = X.mDe(new Date(fecha.getFullYear(), fecha.getMonth(), 1).getTime());
    const mMesAnt = X.mDe(new Date(fecha.getFullYear(), fecha.getMonth() - 1, 1).getTime());
    const f = X.flujo(M);
    const tot = (k, i = M) => X.acum(k, i);
    const casaTot = (i) => tot('casa', i) + tot('coche', i);
    const redCoche = (i) => tot('coche', i) - tot('cs', i);
    const kw = (id, v) => put(id, r2(v), u('kW'));
    const kwh = (id, v, extra) => put(id, r2(v), u('kWh', extra));

    /* Potencias */
    ['sensor.solar_power', 'sensor.solar_power_1_min', 'sensor.inverter_active_power', 'sensor.inverter_active_power_1_min'].forEach((id) => kw(id, f.sol));
    ['sensor.home_consumption', 'sensor.home_consumption_1_min'].forEach((id) => kw(id, f.casa + f.coche));
    ['sensor.grid_import_power', 'sensor.red_importando', 'sensor.red_importando_1_min'].forEach((id) => kw(id, f.imp));
    ['sensor.grid_export_power', 'sensor.red_exportando', 'sensor.red_exportando_1_min'].forEach((id) => kw(id, f.exp));
    kw('sensor.grid_power', f.imp - f.exp);
    kw('sensor.solar_excedente', f.exp);
    kw('sensor.solar_string_power', f.sol * 1.03);
    ['sensor.ev_charger_power', 'sensor.cargador_potencia_wallbox_efectiva', 'sensor.ev_charging_power'].forEach((id) => kw(id, f.coche));
    kw('sensor.cargador_coche_solar', f.cs);
    kw('sensor.cargador_coche_red', f.coche - f.cs);

    /* Energía: siempre la integral de las potencias anteriores */
    const sol = tot('sol') - tot('sol', m0); const imp = tot('imp') - tot('imp', m0); const exp = tot('exp') - tot('exp', m0);
    ['sensor.solar_energy_today', 'sensor.energia_fv_hoy'].forEach((id) => kwh(id, sol));
    kwh('sensor.home_energy_today', casaTot(M) - casaTot(m0));
    ['sensor.energia_red_importada_hoy', 'sensor.grid_import_energy_day'].forEach((id) => kwh(id, imp));
    ['sensor.energia_red_exportada_hoy', 'sensor.grid_export_energy_day'].forEach((id) => kwh(id, exp));
    kwh('sensor.solar_energy_total', tot('sol'));
    kwh('sensor.grid_import_energy_total', tot('imp'));
    kwh('sensor.grid_export_energy_total', tot('exp'));
    kwh('sensor.home_energy_total', casaTot(M));
    put('sensor.solar_autosuficiencia_hoy', Math.round((100 * (sol - exp)) / Math.max(0.01, imp + sol - exp)), u('%'));
    put('sensor.solar_autoconsumo_hoy', sol > 0.005 ? Math.round((100 * (sol - exp)) / sol) : 'unknown', u('%'));
    put('input_number.energy_credit_balance', 18.42, u('€', { min: 0, max: 5000, step: 0.01 }));

    /* Inversor */
    put('sensor.inverter_status', f.sol > 0 ? 'running' : 'standby');
    put('sensor.inverter_grid_connection', 'on_grid');
    put('sensor.inverter_mode', 'self_consumption');
    put('binary_sensor.inverter_online', 'on');
    put('binary_sensor.router_estado_wan', 'on');
    ['sensor.inverter_temperature', 'sensor.inversor_temperatura_1_min'].forEach((id) => put(id, valor('sensor.inverter_temperature', M), u('°C')));

    /* Gestor de carga */
    const g = gestor();
    const cargando = S.st === 'Charging'; const con = X.conectado();
    put('sensor.ev_charger_status', S.st, {}, S.stT);
    put('binary_sensor.cargador_coche_conectado', con ? 'on' : 'off');
    put('sensor.cargador_coche', con ? 'vehículo' : 'Sin coche');
    put('sensor.cargador_diagnostico', g.diag);
    put('sensor.cargador_estado', g.estado, { motivo: g.diag === 'OK' ? '' : g.diag, wallbox: EST_WB[S.st] || 'Sin datos' });
    put('sensor.cargador_decision', S.dec, { motivo: g.motivo }, S.decT);
    put('sensor.cargador_proxima_accion', g.cuando ? iso(g.cuando) : 'unknown', {
      fase: g.fase, accion: g.accion, minimo_carga: g.minimo && iso(g.minimo), orden_libre: g.libre && iso(g.libre),
    });
    put('sensor.cargador_corriente_objetivo', g.c.obj, u('A', {
      limite_red_a: g.c.limite, compra_maxima_kw: a.compra, tension_v: 230, fases: g.c.f, maximo_a: a.imax, potencia_minima_kw: g.c.minKw, potencia_reanudar_kw: g.c.reaKw,
    }));
    put('number.ev_charger_max_current', S.A, u('A', { min: 6, max: 32, step: 1 }), S.AT);
    put('sensor.cargador_ultima_orden', S.uo ? iso(S.uo.t) : 'unknown', S.uo ? { ...S.uo } : {});
    kw('sensor.cargador_excedente_medio', g.c.e);
    kw('sensor.cargador_excedente_medio_1_min', g.c.e);
    put('binary_sensor.cargador_excedente_suficiente', S.suf ? 'on' : 'off', {}, S.sufT);
    put('binary_sensor.cargador_excedente_mixto', S.mix ? 'on' : 'off', {}, S.mixT);
    put('binary_sensor.cargador_red_excedida', S.exced ? 'on' : 'off', {}, S.excedT);
    put('lock.ev_charger', S.lock ? 'locked' : 'unlocked', {}, S.lockT);
    put('select.ev_charger_solar_mode', a.eco, { options: ['off', 'eco_mode', 'full_green'] });
    kw('sensor.ev_charger_max_available', r2(0.23 * 32 * g.c.f));

    if (S.corte) {
      // Lo que se perdería al caer la nube del cargador: un dato que falta no es un cero.
      ['sensor.ev_charger_power', 'sensor.cargador_potencia_wallbox_efectiva', 'number.ev_charger_max_current', 'lock.ev_charger', 'binary_sensor.cargador_coche_conectado', 'sensor.cargador_coche',
        'sensor.cargador_coche_solar', 'sensor.cargador_coche_red'].forEach((id) => put(id, 'unavailable', {}, S.stT));
    }

    /* Equipo donde corre Home Assistant (panel Sistema) */
    const dia = X.nDia(X.T); const copia = X.dia0(dia) + (X.minDia(X.T) < 285 ? -1 : 0) * 24 * HORA + 285 * MIN;
    const sis = (id, nombre, icono, valor, extra) => put('sensor.' + id, valor, { friendly_name: nombre, icon: 'mdi:' + icono, ...extra });
    const lento = X.ruido(21, X.T / (20 * MIN));
    sis('bd_tamano', 'Tamaño de la base de datos', 'database', Math.round(412 + 3 * lento), u('MiB'));
    sis('bd_filas_totales', 'Filas totales', 'table-large', 297600 + Math.round(900 * lento), u('filas'));
    sis('bd_filas_ultima_hora', 'Filas en la última hora', 'database-plus', Math.round(1240 + 60 * lento), u('filas/h'));
    sis('system_monitor_processor_use', 'Uso del procesador', 'cpu-64-bit', Math.round(8 + 5 * Math.abs(X.ruido(22, X.T / (3 * MIN)))), u('%'));
    sis('system_monitor_memory_usage', 'Uso de memoria', 'memory', Math.round(43 + 2 * lento), u('%'));
    sis('system_monitor_disk_usage', 'Uso del disco', 'harddisk', 31, u('%'));
    sis('backup_last_successful_automatic_backup', 'Última copia correcta', 'cloud-check-outline', iso(copia), { device_class: 'timestamp' });
    sis('backup_next_scheduled_automatic_backup', 'Próxima copia', 'cloud-clock-outline', iso(copia + 24 * HORA), { device_class: 'timestamp' });
    sis('backup_backup_manager_state', 'Gestor de copias', 'cloud-outline', 'idle');

    /* Sesión y totales del coche */
    const s = X.sesion(); const p = a.precio;
    kwh('sensor.cargador_sesion_solar', s.sol);
    kwh('sensor.cargador_sesion_red', s.red);
    put('sensor.cargador_sesion_coste', r2(r2(s.red) * p), u('€'));
    put('sensor.cargador_sesion_ahorro_solar', r2(r2(s.sol) * p), u('€'));
    put('sensor.cargador_sesion_inicio', S.ses ? iso(S.ses.t) : 'unknown', S.ses ? { coche: 'vehículo', soc0: Math.round(S.ses.soc0), km0: Math.round(X.kmDe(S.ses.soc0)) } : {});
    kwh('sensor.ev_charger_session_energy', r2(s.sol) + r2(s.red));
    kwh('sensor.ev_charger_session_grid_energy', s.red);
    put('sensor.ev_charger_session_cost', r2(r2(s.red) * p), u('€'));
    kwh('sensor.cargador_solar_hoy', tot('cs') - tot('cs', m0));
    kwh('sensor.cargador_red_hoy', redCoche(M) - redCoche(m0));
    kwh('sensor.cargador_solar_mes', tot('cs') - tot('cs', mMes), { last_period: r2(tot('cs', mMes) - tot('cs', mMesAnt)) });
    kwh('sensor.cargador_red_mes', redCoche(M) - redCoche(mMes), { last_period: r2(redCoche(mMes) - redCoche(mMesAnt)) });
    kwh('sensor.cargador_energia_solar_al_coche', tot('cs'));
    kwh('sensor.cargador_energia_de_red_al_coche', redCoche(M));
    put('sensor.cargador_historial_de_cargas', S.cargas.length, { cargas: S.cargas });

    /* Ajustes, con los límites de packages/ev_charging.yaml */
    const num = (id, v, unit, min_, max, step) => put(`input_number.cargador_${id}`, v, u(unit, { min: min_, max, step }));
    put('input_select.cargador_modo', a.modo, { options: ['Manual', 'Carga rápida', 'Excedente solar', 'Solar + red'] });
    put('input_select.cargador_fases', a.fases, { options: ['Sin confirmar', 'Monofásica', 'Trifásica'] });
    put('input_boolean.cargador_ordenes', a.ordenes ? 'on' : 'off');
    put('input_boolean.cargador_avisos_silenciar', a.silenciar ? 'on' : 'off');
    num('corriente_maxima', a.imax, 'A', 6, 32, 1);
    num('corriente_manual', a.manual, 'A', 6, 32, 1);
    num('compra_maxima_red', a.compra, 'kW', 1, 15, 0.1);
    num('reserva', a.reserva, 'kW', 0.1, 1.5, 0.05);
    num('histeresis', a.hist, 'A', 1, 4, 1);
    num('estabilizacion', a.estab, 'min', 3, 15, 1);
    num('umbral_mixto', a.uOn, 'kW', 0.1, 1.5, 0.05);
    num('umbral_mixto_parada', a.uOff, 'kW', 0, 1.4, 0.05);
    num('precio_red', a.precio, '€/kWh', 0, 1, 0.001);
    const aut = (id, on, lt) => put(`automation.cargador_${id}`, on ? 'on' : 'off', lt > INI ? { last_triggered: iso(lt) } : {});
    aut('regular_la_corriente_con_el_excedente', a.regulador, S.rT);
    aut('arrancar_parar_y_bloquear', a.gestor, S.gT);
    aut('aplicar_el_modo_elegido', a.autoModo, 0);
    aut('aviso_de_fuente_sin_datos', !apagadas.has('automation.cargador_aviso_de_fuente_sin_datos'), 0);
    aut('avisos_al_movil', !apagadas.has('automation.cargador_avisos_al_movil'), S.stT);
    ['carga_rapida', 'preparar_solar', 'aplicar_manual', 'pausar', 'reanudar'].forEach((k) => {
      const ult = X.eventos.filter((e) => e.id === `script.cargador_${k}`).pop();
      put(`script.cargador_${k}`, 'off', ult ? { last_triggered: iso(ult.t) } : {});
    });

    /* Coche */
    const viaja = !S.casa;
    const falta = ((X.TOPE_SOC - S.soc) / 100) * X.KWH_BAT / 0.92;
    put('sensor.ev_battery_level', Math.round(S.soc), u('%'));
    put('sensor.ev_range', Math.round(X.kmDe(S.soc)), u('km'));
    put('binary_sensor.ev_charging_active', cargando ? 'on' : 'off');
    put('sensor.ev_charging_status', cargando ? 'charging' : S.soc >= X.TOPE_SOC ? 'full' : 'not_charging');
    put('sensor.ev_end_of_charge', cargando ? iso(t + (falta / f.coche) * HORA) : 'unknown');
    put('sensor.ev_charge_inlet_coupler', con ? 'plugged' : 'unplugged');
    put('sensor.ev_car', 'ok', { last_message_received: iso(t - (min % 5) * MIN) });
    put('lock.ev_lock', 'locked');
    put('binary_sensor.ev_windows_closed', 'on');
    put('binary_sensor.ev_en_marcha', 'off');
    put('device_tracker.ev_device_tracker', viaja ? 'not_home' : 'home');

    /* Tiempo: la estación publica cada 10 min */
    const e10 = min - (min % 10);
    const lectura = iso(t - (min % 10) * MIN);
    const est = (id, v, unit, extra) => put(`sensor.weather_station_${id}`, v, u(unit, { lectura, ...extra }));
    const temp = r1(X.temperatura(n, e10)); const hum = Math.round(X.humedad(n, e10));
    const dir = Math.round(200 + 90 * X.ruido(10, n + min / 1440));
    const vto = r1(X.viento(n, e10));
    const ga = Math.log(hum / 100) + (17.62 * temp) / (243.12 + temp);
    est('temperature', temp, '°C');
    est('humidity', hum, '%');
    est('dew_point', r1((243.12 * ga) / (17.62 - ga)), '°C');
    est('wind_speed', vto, 'km/h', { direccion: dir, direccion_cardinal: RUMBOS[Math.round(dir / 45) % 8] });
    est('wind_gust', r1(vto * 1.7 + 1.5), 'km/h');
    est('rain_10min', r1(X.lluviaH(n, e10) / 6), 'mm');
    est('solar_radiation', Math.round(X.radiacion(n, e10)), 'W/m²');
    est('soil_temperature', r1(X.suelo(n, e10)), '°C');
    est('soil_moisture', Math.round(X.sueloHumedad(n)), '%');
    put('weather.home', X.cielo(n, min), {
      temperature: r1(X.temperatura(n, min, true)), temperature_unit: '°C', humidity: hum, wind_speed: vto, wind_speed_unit: 'km/h', wind_bearing: dir,
      pressure: Math.round(1024 - 14 * X.base(n)), pressure_unit: 'hPa', precipitation_unit: 'mm',
    });
    const luz = X.solDe(n);
    const enDia = (q, z) => iso(X.dia0(q) + X.solDe(q)[z] * MIN);
    put('sun.sun', min >= luz.sale && min < luz.pone ? 'above_horizon' : 'below_horizon', {
      elevation: r1((Math.asin(X.altura(n, min).se) * 180) / Math.PI),
      next_rising: enDia(min < luz.sale ? n : n + 1, 'sale'), next_setting: enDia(min < luz.pone ? n : n + 1, 'pone'),
    });
    const prox = previsionHoras(24);
    const minima = prox.reduce((x, y) => (y.temperature < x.temperature ? y : x));
    put('sensor.minima_prevista_24_h', minima.temperature, u('°C', { hora: minima.datetime, horas_bajo_cero: prox.filter((x) => x.temperature <= 0).length }));
    put('sensor.riesgo_de_helada', temp <= 0 ? 'helada_medida' : minima.temperature <= 0 ? 'helada_prevista' : minima.temperature <= 3 ? 'riesgo' : 'sin_riesgo');
    put('binary_sensor.weather_alerts', 'off');
    lluvias(n);
  }

  /* ---------- Historial, estadísticas y previsión: las mismas series ---------- */
  const potencia = (k) => (m) => X.flujo(m)[k];
  const estacion = (fn, dec = 1) => (m) => { const t = X.tDe(m); const q = X.minDia(t); return Number(fn(X.nDia(t), q - (q % 10)).toFixed(dec)); };
  const VALOR = {
    'sensor.solar_power': potencia('sol'), 'sensor.inverter_active_power': potencia('sol'),
    'sensor.home_consumption': (m) => { const f = X.flujo(m); return f.casa + f.coche; },
    'sensor.red_importando': potencia('imp'), 'sensor.red_exportando': potencia('exp'), 'sensor.ev_charger_power': potencia('coche'),
    'sensor.cargador_excedente_medio': (m) => X.serie.exc[m], 'sensor.cargador_corriente_objetivo': (m) => X.serie.obj[m], 'number.ev_charger_max_current': (m) => X.serie.cons[m],
    'sensor.inverter_temperature': (m) => {
      const t = X.tDe(m); let s = 0; let c = 0;
      for (let i = Math.max(0, m - 20); i <= m; i += 4) { s += X.serie.sol[i]; c += 1; }
      return r1(X.temperatura(X.nDia(t), X.minDia(t)) + 7 + (s / c) * 5.5);
    },
    'sensor.weather_station_temperature': estacion(X.temperatura), 'sensor.weather_station_humidity': estacion(X.humedad, 0),
    'sensor.weather_station_solar_radiation': estacion(X.radiacion, 0), 'sensor.weather_station_wind_speed': estacion(X.viento),
    'sensor.weather_station_soil_temperature': estacion(X.suelo), 'sensor.weather_station_soil_moisture': estacion(X.sueloHumedad, 0),
  };
  const normal = (id) => id.replace('inversor_temperatura', 'inverter_temperature').replace(/_1_min$/, '');
  function valor(id, m) { return r2(VALOR[normal(id)](m)); }
  const CONTADOR = {
    'sensor.solar_energy_total': (m) => X.acum('sol', m), 'sensor.grid_import_energy_total': (m) => X.acum('imp', m), 'sensor.grid_export_energy_total': (m) => X.acum('exp', m),
    'sensor.home_energy_total': (m) => X.acum('casa', m) + X.acum('coche', m), 'sensor.ev_charger_session_energy': (m) => X.acum('coche', m),
    'sensor.cargador_energia_solar_al_coche': (m) => X.acum('cs', m), 'sensor.cargador_energia_de_red_al_coche': (m) => X.acum('coche', m) - X.acum('cs', m),
    'sensor.ev_charger_session_cost': (m) => (X.acum('coche', m) - X.acum('cs', m)) * X.S.aj.precio,
  };

  function historyResponse(msg) {
    const fin = Math.min(Date.parse(msg.end_time) || X.T, X.T);
    const ini = Math.max(Date.parse(msg.start_time) || fin - 24 * HORA, INI);
    const paso = fin - ini > 26 * HORA ? 10 : 1;
    const out = {};
    (msg.entity_ids || []).forEach((id) => {
      const l = [];
      const pon = (t, s, a) => l.push({ s: String(s), lu: seconds(t), lc: seconds(t), a });
      const ahora = get(id);
      if (VALOR[normal(id)]) {
        const attrs = id === 'sensor.cargador_corriente_objetivo' ? ahora.attributes : undefined;
        for (let m = X.mDe(ini); m <= X.mDe(fin); m += paso) pon(X.tDe(m), valor(id, m), attrs);
      } else if (id === 'weather.home') {
        for (let t = ini; t <= fin; t += 10 * MIN) {
          const n = X.nDia(t); const q = X.minDia(t);
          pon(t, X.cielo(n, q), { ...ahora.attributes, temperature: r1(X.temperatura(n, q, true)) });
        }
      } else {
        X.eventos.filter((e) => e.id === id && e.t >= ini && e.t <= fin).forEach((e) => pon(e.t, e.s, e.a || {}));
        if (!l.length && ahora) pon(ini, ahora.state, ahora.attributes);
      }
      out[id] = l;
    });
    return out;
  }

  function statisticsResponse(msg) {
    const period = msg.period || 'day';
    const fin = Math.min(Date.parse(msg.end_time) || X.T, X.T);
    const sig = (d) => (period === 'hour' ? new Date(d.getTime() + HORA)
      : period === 'month' ? new Date(d.getFullYear(), d.getMonth() + 1, 1)
        : period === 'year' ? new Date(d.getFullYear() + 1, 0, 1) : new Date(d.getFullYear(), d.getMonth(), d.getDate() + (period === 'week' ? 7 : 1)));
    const tramos = [];
    for (let d = new Date(Date.parse(msg.start_time)); d.getTime() < fin; d = sig(d)) if (sig(d).getTime() > INI) tramos.push([Math.max(d.getTime(), INI), sig(d).getTime()]);
    const out = {};
    (msg.statistic_ids || []).forEach((id) => {
      const cont = CONTADOR[id]; const val = VALOR[normal(id)];
      out[id] = !cont && !val ? [] : tramos.map(([a, b]) => {
        const m0 = X.mDe(a); const m1 = X.mDe(Math.min(b, fin));
        const fila = { start: iso(a), end: iso(b) };
        if (cont) return { ...fila, change: cont(m1) - cont(m0), sum: cont(m1), state: cont(m1) };
        const l = [];
        for (let m = m0; m < Math.max(m1, m0 + 1); m += period === 'hour' ? 10 : 30) l.push(valor(id, m));
        return { ...fila, mean: l.reduce((x, y) => x + y, 0) / l.length, min: Math.min(...l), max: Math.max(...l) };
      });
    });
    return out;
  }

  const NOMBRES = { 'input_select.cargador_modo': 'Modo de carga', 'input_boolean.cargador_ordenes': 'Permitir órdenes', 'sensor.ev_charger_status': 'Estado del cargador', 'number.ev_charger_max_current': 'Corriente máxima', 'lock.ev_charger': 'Bloqueo del cargador' };
  function logbookResponse(msg) {
    const ids = msg.entity_ids || [];
    const desde = Date.parse(msg.start_time) || X.T - 48 * HORA;
    return X.eventos.filter((e) => e.t >= desde && (!ids.length || ids.includes(e.id)))
      .map(({ id, t, s, a, ...ctx }) => ({ entity_id: id, when: seconds(t), state: s, name: NOMBRES[id] || id.split('.')[1].replace(/_/g, ' '), ...ctx }));
  }

  function previsionHoras(cuantas) {
    const t0 = Math.floor(X.T / HORA) * HORA;
    return Array.from({ length: cuantas }, (_, i) => {
      const t = t0 + i * HORA; const n = X.nDia(t); const min = X.minDia(t);
      const mm = r1(X.lluviaH(n, min + 30));
      return {
        datetime: iso(t), condition: X.cielo(n, min + 30), temperature: r1(X.temperatura(n, min, true)), humidity: Math.round(X.humedad(n, min)),
        precipitation: mm, precipitation_probability: mm ? 80 : Math.round(X.nubes(n, min, true) * 35), cloud_coverage: Math.round(X.nubes(n, min, true) * 100),
        wind_speed: r1(X.viento(n, min)), wind_bearing: Math.round(200 + 90 * X.ruido(10, n + min / 1440)), uv_index: 1,
      };
    });
  }
  function previsionDias() {
    const n0 = X.nDia(X.T);
    return Array.from({ length: 8 }, (_, i) => {
      const n = n0 + i; const mm = X.lluviaDia(n); const nub = X.base(n);
      const temps = Array.from({ length: 24 }, (_q, h) => X.temperatura(n, h * 60, true));
      return {
        datetime: iso(X.dia0(n) + 12 * HORA), condition: mm > 12 ? 'pouring' : mm >= 1 ? 'rainy' : nub > 0.68 ? 'cloudy' : nub > 0.3 ? 'partlycloudy' : 'sunny',
        temperature: r1(Math.max(...temps)), templow: r1(Math.min(...temps)), precipitation: mm, precipitation_probability: mm >= 1 ? 85 : Math.round(nub * 40),
        wind_speed: r1(X.viento(n, 840)), wind_bearing: Math.round(200 + 90 * X.ruido(10, n + 0.5)), humidity: Math.round(X.humedad(n, 840)),
      };
    });
  }
  const pronostico = (tipo) => ({ type: tipo, forecast: tipo === 'daily' ? previsionDias() : previsionHoras(48) });

  function solarForecast() {
    const wh = {};
    const n = X.nDia(X.T);
    [n, n + 1].forEach((q) => {
      for (let h = 0; h < 24; h += 1) {
        let s = 0;
        for (let m = 0; m < 60; m += 10) s += X.fv(q, h * 60 + m + 5, true) / 6;
        wh[iso(X.dia0(q) + h * HORA)] = Math.round(s * 1000);
      }
    });
    return { demo: { wh_hours: wh } };
  }

  function templateResult(template) {
    const match = template.match(/set ids = (\[[\s\S]*?\])\s*-%\}/);
    const e = {};
    (match ? JSON.parse(match[1]) : []).forEach((id) => {
      const x = get(id);
      e[id] = x ? { s: x.state, lr: seconds(Date.parse(x.last_reported)), lc: seconds(Date.parse(x.last_changed)) } : { s: null, lr: null, lc: null };
    });
    return { result: JSON.stringify({ now: seconds(Date.now()), e }) };
  }

  /* ---------- Objeto hass ---------- */
  const apagadas = new Set(); // automatizaciones de avisos: solo cambian su interruptor
  const subs = new Set();
  const hass = {
    states,
    themes: { darkMode: document.documentElement.classList.contains('oscuro') },
    language: 'es',
    panels: {},
    user: { is_admin: false },
    locale: { language: 'es' },
    // El reloj ya da la hora de pared de Madrid: las tarjetas deben formatear en la zona del navegador.
    config: { time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone, elevation: 100, unit_system: { temperature: '°C' } },
    formatEntityState: formato,
    callService: async (domain, service, data = {}) => {
      if (!X.servicio(domain, service, data) && data.entity_id && domain === 'automation') {
        const id = data.entity_id;
        if (service === 'turn_off' || (service === 'toggle' && !apagadas.has(id))) apagadas.add(id); else apagadas.delete(id);
      }
      refrescar();
      return { context: { id: 'demo' } };
    },
    callWS: async (message) => {
      switch (message && message.type) {
        case 'history/history_during_period': return historyResponse(message);
        case 'recorder/statistics_during_period': return statisticsResponse(message);
        case 'logbook/get_events': return logbookResponse(message);
        case 'energy/solar_forecast': return solarForecast();
        case 'energy/get_prefs': return {
          energy_sources: [{
            type: 'grid', flow_from: [{ stat_energy_from: 'sensor.grid_import_energy_total', number_energy_price: X.S.aj.precio }],
            flow_to: [{ stat_energy_to: 'sensor.grid_export_energy_total', number_energy_price: 0.06 }],
          }],
        };
        default: return {};
      }
    },
    connection: {
      subscribeMessage: (callback, message) => {
        const tipo = message && message.type;
        const s = tipo === 'weather/subscribe_forecast' ? { hora: true, enviar: () => callback(pronostico(message.forecast_type || 'hourly')) }
          : tipo === 'render_template' ? { enviar: () => callback(templateResult(message.template || '')) } : null;
        if (s) { subs.add(s); setTimeout(s.enviar, 20); }
        return Promise.resolve(() => subs.delete(s));
      },
      subscribeEvents: async () => () => {},
      sendMessagePromise: async () => ({}),
    },
  };

  /* ---------- Página ---------- */
  // Mínimo de la tarjeta «entities» de Home Assistant, para el panel Sistema.
  customElements.define('demo-entities-card', class extends HTMLElement {
    setConfig(cfg) { this._cfg = cfg; }
    set hass(h) {
      const fila = (id) => {
        const e = h.states[id];
        return `<li><ha-icon icon="${e.attributes.icon}"></ha-icon><span>${e.attributes.friendly_name}</span><b>${h.formatEntityState(e)}</b></li>`;
      };
      const html = `<style>h2{margin:0;padding:20px 16px 8px;font-size:22px;font-weight:400}ul{margin:0;padding:0 16px 12px;list-style:none}li{display:flex;align-items:center;gap:16px;min-height:44px}ha-icon{color:var(--secondary-text-color)}span{flex:1}b{font-weight:400;text-align:right}</style>
        <ha-card><h2>${this._cfg.title}</h2><ul>${this._cfg.entities.map(fila).join('')}</ul></ha-card>`;
      if (html === this._html) return;
      this._html = html;
      (this.shadowRoot || this.attachShadow({ mode: 'open' })).innerHTML = html;
    }
    connectedCallback() {}
    disconnectedCallback() {}
  });

  const modeNames = {
    overview: 'Vista general', energy: 'Energía', 'ev-charging': 'Recarga del vehículo eléctrico',
    weather: 'Meteorología', mobile: 'Vista sencilla', system: 'Sistema',
  };
  // Un panel con varias vistas enseña pestañas, como en dashboards/ev-charging.yaml.
  const VISTAS = {
    'ev-charging': [
      { path: 'ev', titulo: 'Recarga', icon: 'mdi:ev-station', es: (c) => !c.type.includes('ajustes') },
      { path: 'ajustes', titulo: 'Ajustes de recarga', icon: 'mdi:cog-outline', es: (c) => c.type.includes('ajustes') },
    ],
  };
  const MOMENTOS = { manana: 615, mediodia: 750, tarde: 879, noche: 1320 };
  const momento = (min) => (min >= 1230 || min < 420 ? 'noche' : min < 720 ? 'manana' : min < 840 ? 'mediodia' : 'tarde');
  const $ = (id) => document.getElementById(id);
  const tarjetas = () => [...document.querySelectorAll('#cards > *')].filter((el) => typeof el.setConfig === 'function');
  let currentBoard = 'overview';
  let vista = null;
  let precio = null;
  let relectura = 0;

  // Un solo precio en toda la demo: el de Ajustes. La Vista general lo recibe por configuración.
  const conPrecio = (cfg) => (cfg.precio_compra_kwh === undefined ? cfg : { ...cfg, precio_compra_kwh: X.S.aj.precio });

  function refrescar() {
    publicar();
    const min = X.minDia(X.T);
    $('demo-clock').textContent = `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
    if (document.activeElement !== $('demo-momento')) $('demo-momento').value = momento(min);
    $('demo-scenario').value = X.esc;
    tarjetas().forEach((el) => {
      if (precio !== X.S.aj.precio && el._demoCfg.precio_compra_kwh !== undefined) el.setConfig(conPrecio(el._demoCfg));
      el.hass = hass;
    });
    precio = X.S.aj.precio;
    subs.forEach((s) => { if (!s.hora || min % 60 === 0) s.enviar(); });
  }

  function tic() {
    if (document.hidden) return;
    X.tic();
    refrescar();
    // Las tarjetas releen sus gráficas cada varios minutos reales; aquí el tiempo corre más, así que se reconectan antes.
    relectura += 1;
    if (relectura % 10 === 0) tarjetas().forEach((el) => { el.disconnectedCallback(); el.connectedCallback(); });
  }

  function saltar(accion) {
    accion();
    refrescar();
    const y = window.scrollY;
    renderBoard(currentBoard, vista && vista.path);
    window.scrollTo(0, y);
  }

  function renderBoard(name, path) {
    currentBoard = modeNames[name] ? name : 'overview';
    const vistas = VISTAS[currentBoard];
    vista = vistas ? vistas.find((v) => v.path === path) || vistas[0] : null;
    $('page-title').textContent = modeNames[currentBoard];
    document.title = modeNames[currentBoard] + ' | Demo de Lamaleite';
    document.querySelectorAll('[data-board]').forEach((link) => {
      if (link.dataset.board === currentBoard) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    document.body.classList.toggle('con-pestanas', !!vistas);
    $('pestanas').innerHTML = (vistas || []).map((v) => `<a href="${urlDe(currentBoard, v.path)}" data-vista="${v.path}" title="${v.titulo}" aria-label="${v.titulo}"${v === vista ? ' aria-current="page"' : ''}><ha-icon icon="${v.icon}"></ha-icon></a>`).join('');

    const host = $('cards');
    host.className = 'cards-area ' + currentBoard;
    host.innerHTML = '';
    boards[currentBoard].filter((cfg) => !vista || vista.es(cfg)).forEach((cfg) => {
      const tag = cfg.type === 'entities' ? 'demo-entities-card' : String(cfg.type || '').replace('custom:', '');
      const error = (txt) => {
        const div = document.createElement('div');
        div.className = 'demo-error';
        div.textContent = txt;
        host.appendChild(div);
      };
      if (!customElements.get(tag)) { error('No se ha podido cargar la tarjeta: ' + tag); return; }
      const el = document.createElement(tag);
      try {
        el._demoCfg = JSON.parse(JSON.stringify(cfg));
        el.setConfig(conPrecio(el._demoCfg));
        host.appendChild(el);
        el.hass = hass;
      } catch (e) {
        error('Error al preparar ' + tag + ': ' + (e && e.message ? e.message : 'error desconocido'));
      }
    });
  }

  const basePath = window.location.pathname;
  const urlDe = (board, path) => basePath + '?board=' + encodeURIComponent(board) + (path && path !== VISTAS[board][0].path ? '&vista=' + path : '');
  const desdeUrl = () => { const q = new URLSearchParams(window.location.search); renderBoard(q.get('board'), q.get('vista')); };
  function goBoard(name, path) {
    const board = modeNames[name] ? name : 'overview';
    window.history.pushState(null, '', urlDe(board, path));
    renderBoard(board, path);
    window.scrollTo(0, 0);
  }

  /* Menú: en pantallas anchas se pliega; en el móvil es un cajón. */
  const raiz = document.documentElement;
  const recordar = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };
  const cajon = (abierto) => {
    raiz.classList.toggle('menu-abierto', abierto);
    $('abre-menu').setAttribute('aria-expanded', abierto);
    if (abierto) $('pliega').focus();
  };
  const controles = (abierto) => {
    document.body.classList.toggle('controles-abiertos', abierto);
    $('abre-controles').setAttribute('aria-expanded', abierto);
  };
  $('abre-menu').addEventListener('click', () => cajon(true));
  $('velo').addEventListener('click', () => cajon(false));
  $('pliega').addEventListener('click', () => {
    if (raiz.classList.contains('menu-abierto')) { cajon(false); $('abre-menu').focus(); return; }
    recordar('demo-menu', raiz.classList.toggle('plegado') ? 'plegado' : 'desplegado');
  });
  $('abre-controles').addEventListener('click', () => controles(!document.body.classList.contains('controles-abiertos')));
  window.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { cajon(false); controles(false); } });
  $('tema').addEventListener('click', () => {
    recordar('demo-tema', raiz.classList.toggle('oscuro') ? 'oscuro' : 'claro');
    hass.themes = { darkMode: raiz.classList.contains('oscuro') };
    renderBoard(currentBoard, vista && vista.path);
  });

  document.addEventListener('click', (ev) => {
    const link = ev.target.closest('[data-board], [data-vista]');
    if (!link || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    ev.preventDefault();
    cajon(false);
    goBoard(link.dataset.board || currentBoard, link.dataset.vista);
  });

  window.addEventListener('popstate', desdeUrl);

  // Las tarjetas navegan con rutas típicas de Home Assistant: aquí llevan al panel equivalente de la demo.
  window.addEventListener('location-changed', () => {
    const part = window.location.pathname.split('/').filter(Boolean).pop();
    const routes = { overview: ['overview'], energy: ['energy'], ev: ['ev-charging'], ajustes: ['ev-charging', 'ajustes'], weather: ['weather'], mobile: ['mobile'], system: ['system'] };
    const [board, path] = routes[part] || [currentBoard, vista && vista.path];
    window.history.replaceState(null, '', urlDe(board, path));
    if (routes[part]) { renderBoard(board, path); window.scrollTo(0, 0); }
  });

  window.DEMO_APP = { getState: get, hass, navigate: goBoard, irA: (min) => saltar(() => X.irA(min)), escenario: (k) => saltar(() => X.escenario(k)) };

  $('demo-scenario').addEventListener('change', (ev) => { window.DEMO_APP.escenario(ev.target.value); controles(false); });
  $('demo-momento').addEventListener('change', (ev) => { window.DEMO_APP.irA(MOMENTOS[ev.target.value]); ev.target.blur(); controles(false); });

  // La landing enlaza directamente a un escenario: ?escenario=nublado
  const inicial = new URLSearchParams(window.location.search).get('escenario');
  if (Object.hasOwn(X.ESCENARIOS, inicial || '')) X.escenario(inicial);
  refrescar();
  desdeUrl();
  window.setInterval(tic, X.TICK_MS);
})();
