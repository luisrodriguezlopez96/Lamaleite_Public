"""Modelo de la demo: balance, integrales y coherencia entre entidades. Requiere playwright y Edge o Chrome."""
import functools, http.server, os, pathlib, threading, unittest
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
HORAS = [8 * 60, 12 * 60, 14 * 60 + 39, 18 * 60 + 30, 23 * 60 + 30]

LEER = """([esc, min]) => {
  const X = SIM, A = DEMO_APP;
  X.escenario(esc); A.irA(min);
  const g = (id) => { const s = A.getState(id); if (!s) throw new Error('falta ' + id); return s.state; };
  const v = (id) => { const s = g(id); return s === 'unavailable' ? 0 : Number(s); };
  const d0 = X.mDe(X.HOY), malos = [];
  const suma = { sol: 0, casa: 0, imp: 0, exp: 0, cs: 0, cr: 0 };
  let soc = null, bat = true, noche = 0;
  for (let m = d0; m <= X.M; m++) {
    const f = X.flujo(m);
    if (Math.abs(f.sol + f.imp - f.casa - f.coche - f.exp) > 0.01) malos.push(m - d0);
    const s = X.solDe(X.nDia(X.HOY)), q = m - d0;
    if ((q < s.sale || q > s.pone) && f.sol > 0) noche++;
    if (m < X.M) { suma.sol += f.sol; suma.casa += f.casa + f.coche; suma.imp += f.imp; suma.exp += f.exp; suma.cs += f.cs; suma.cr += f.coche - f.cs; }
  }
  Object.keys(suma).forEach((k) => { suma[k] /= 60; });
  const huella = JSON.stringify([X.S.soc, X.S.st, X.S.A, X.flujo(X.M)]);
  // Un rato más de tiempo vivo: la batería no baja mientras carga.
  for (let i = 0; i < 45; i++) { const c = X.S.st === 'Charging'; soc = X.S.soc; X.tic(); if (c && X.S.st === 'Charging' && X.S.soc < soc) bat = false; }
  X.escenario(esc); A.irA(min);
  return { malos, suma, bat, noche, repetible: huella === JSON.stringify([X.S.soc, X.S.st, X.S.A, X.flujo(X.M)]), min: X.minDia(X.T), clock: document.getElementById('demo-clock').textContent,
    sol: v('sensor.solar_power'), total: v('sensor.home_consumption'), coche: v('sensor.ev_charger_power'), imp: v('sensor.red_importando'), exp: v('sensor.red_exportando'),
    cs: v('sensor.cargador_coche_solar'), cr: v('sensor.cargador_coche_red'), A: v('number.ev_charger_max_current'), st: g('sensor.ev_charger_status'), modo: g('input_select.cargador_modo'),
    hoy: { sol: v('sensor.solar_energy_today'), casa: v('sensor.home_energy_today'), imp: v('sensor.energia_red_importada_hoy'), exp: v('sensor.energia_red_exportada_hoy'), cs: v('sensor.cargador_solar_hoy'), cr: v('sensor.cargador_red_hoy') } };
}"""


class Demo(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        class Mudo(http.server.SimpleHTTPRequestHandler):
            def log_message(self, *a): pass
        cls.srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Mudo, directory=str(ROOT)))
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()
        cls.pw = sync_playwright().start()
        cls.nav = cls.pw.chromium.launch(channel=os.environ.get('CANAL', 'msedge'))
        cls.pag = cls.nav.new_context(locale='es-ES', timezone_id=os.environ.get('ZONA', 'Europe/Madrid')).new_page()
        cls.errores = []
        cls.pag.on('pageerror', lambda e: cls.errores.append(str(e)))
        cls.pag.goto(f'http://127.0.0.1:{cls.srv.server_port}/examples/demo/demo.html')
        cls.pag.wait_for_function('window.DEMO_APP')

    @classmethod
    def tearDownClass(cls):
        cls.nav.close(); cls.pw.stop(); cls.srv.shutdown(); cls.srv.server_close()

    def test_horas_y_escenarios(self):
        for esc in ['soleado', 'nublado', 'nocturna', 'sincoche', 'averia']:
            for m in HORAS:
                with self.subTest(esc=esc, hora=f'{m // 60:02d}:{m % 60:02d}'):
                    r = self.pag.evaluate(LEER, [esc, m])
                    self.assertEqual(r['min'], m)
                    self.assertEqual(r['malos'], [])
                    self.assertAlmostEqual(r['sol'] + r['imp'], r['total'] + r['exp'], delta=0.011)
                    self.assertAlmostEqual(r['cs'], min(r['coche'], max(0, r['sol'] - (r['total'] - r['coche']))), delta=0.011)
                    self.assertAlmostEqual(r['cs'] + r['cr'], r['coche'], delta=0.011)
                    for k, v in r['suma'].items():
                        self.assertAlmostEqual(v, r['hoy'][k], delta=0.01, msg=k)
                    self.assertEqual(r['noche'], 0)
                    self.assertTrue(r['bat'])
                    self.assertTrue(r['repetible'])
                    if r['st'] == 'Charging':
                        self.assertAlmostEqual(r['coche'], r['A'] * 0.23, delta=0.12)
                    else:
                        self.assertEqual(r['coche'], 0)
        self.assertEqual(self.errores, [])

    def test_apertura(self):
        self.pag.reload(); self.pag.wait_for_function('window.DEMO_APP')
        r = self.pag.evaluate("['solar_power','ev_charger_power','home_consumption'].map(k => Number(DEMO_APP.getState('sensor.' + k).state))")
        self.assertAlmostEqual(r[0], 3.12, delta=0.15)
        self.assertAlmostEqual(r[1], 2.69, delta=0.25)
        self.assertAlmostEqual(r[2] - r[1], 0.42, delta=0.1)


if __name__ == '__main__':
    unittest.main()
