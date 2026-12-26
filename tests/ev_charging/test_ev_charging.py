
import copy
import unittest
from datetime import timedelta

import ha_sim as H
from ha_sim import E

P1, P2, P3, P4 = ("01", "02",
                  "03", "04")
TODOS = (P1, P2, P3, P4)
_RUTAS = {}


def paquete(cambios):
    if cambios not in _RUTAS:
        _RUTAS[cambios] = H.ruta_paquete(cambios)
    return _RUTAS[cambios]


class Instalacion:
    """Modelo físico sencillo: red = casa + coche − FV (kW, positivo = compra). El Wallbox informa al momento."""

    def __init__(self, cambios, modo="Carga rápida"):
        self.m = H.Mundo(paquete(cambios))
        self.casa, self.fv = 0.5, 0.0
        self.inverter_ok = True
        self.inverter_presente = True
        self.pico = 0.0
        m = self.m
        for eid, v in {"input_select.cargador_modo": modo, "input_select.cargador_fases": "Monofásica",
                       "input_boolean.cargador_ordenes": "on", "input_number.cargador_corriente_maxima": 16,
                       "input_number.cargador_reserva": 0.1, "input_number.cargador_histeresis": 1,
                       "input_number.cargador_estabilizacion": 3, "input_number.cargador_umbral_mixto": 0.3,
                       "input_number.cargador_umbral_mixto_parada": 0.1, "input_number.cargador_compra_maxima_red": 3.0,
                       "input_number.cargador_corriente_manual": 10, "input_number.cargador_precio_red": 0.2}.items():
            m.poner(eid, v)
        m.poner(E["consigna"], 6, {"max": 32, "min": 6})
        m.poner(E["estado_wb"], "Charging")
        m.poner(E["pausa"], "on")
        m.poner(E["cerradura"], "unlocked")
        m.poner(E["eco"], "off", {"options": ["off", "eco_mode", "full_solar"]})
        m.fuentes = self._fuentes
        self._fuentes(m)
        m.recalcular()

    def coche_kw(self):
        m = self.m
        return int(m.st[E["consigna"]].state) * 230 / 1000 if m.st[E["estado_wb"]].state == "Charging" else 0.0

    def _fuentes(self, m):
        ck = self.coche_kw()
        m.poner(E["potencia_wb"], round(ck, 2), {"unit_of_measurement": "kW"})
        red = round(self.casa + self.pico + ck - self.fv, 3)
        if not self.inverter_presente:
            for eid in (E["red"], E["fv"], "sensor.red_importando", "sensor.red_exportando"):
                m.poner(eid, "unavailable", reportado=self.inverter_ok)
            return
        if self.inverter_ok:
            m.poner(E["red"], red, {"unit_of_measurement": "kW"})
            m.poner(E["fv"], self.fv, {"unit_of_measurement": "kW"})
            m.poner("sensor.red_importando", round(max(red, 0), 3))
            m.poner("sensor.red_exportando", round(max(-red, 0), 3))


    def minutos(self, n, gestor=True, regulador=False):
        """Avanza n minutos; cada minuto ejecuta el gestor (y el regulador si se pide), como hace HA."""
        res = []
        for _ in range(n):
            self.m.avanzar(60)
            if regulador:
                self.m.ejecutar_automatizacion("ha_energy_cargador_regular_excedente")
            if gestor:
                res.append(self.m.ejecutar_automatizacion("ha_energy_cargador_gestor"))
            self.m.recalcular()
        return res

    def decision(self):
        return self.m.st["sensor.cargador_decision"].state

    def reanudaciones(self):
        return [c for c in self.m.llamadas if c[0] in ("switch.turn_on", "lock.unlock")]

    def pausa_por_red(self):
        """Lleva la instalación a una pausa del gestor por la compra máxima (origen «red»)."""
        self.casa = 3.5
        for _ in range(6):
            self.minutos(1)
            if self.m.st[E["estado_wb"]].state == "Paused":
                break
        o = self.m.st["sensor.cargador_ultima_orden"]
        assert self.m.st[E["estado_wb"]].state == "Paused" and o.attributes["origen"] == "red", "no se pausó por la red"
        self.m.llamadas.clear()


class CargaRapida(unittest.TestCase):
    PARCHES = (P1,)

    def nueva(self):
        return Instalacion(self.PARCHES, "Carga rápida")

    def test_compra_superior_al_limite_pausa_por_la_red(self):
        i = self.nueva()
        i.casa = 3.5
        i.minutos(1)
        self.assertEqual(i.m.st["binary_sensor.cargador_red_excedida"].state, "on")
        self.assertEqual(i.reanudaciones() + [c for c in i.m.llamadas if c[0] == "switch.turn_off"], [], "sin pausa antes de 2 min")
        i.minutos(3)
        pausas = [c for c in i.m.llamadas if c[0] == "switch.turn_off"]
        self.assertEqual(len(pausas), 1)
        self.assertEqual(i.m.st["sensor.cargador_ultima_orden"].attributes["origen"], "red")

    def test_perdida_de_datos_estando_pausado_no_reanuda(self):
        i = self.nueva()
        i.pausa_por_red()
        i.casa = 0.3
        i.inverter_presente = False
        i.minutos(15)
        self.assertEqual(i.reanudaciones(), [])
        self.assertEqual(i.decision(), "parar")

    def test_datos_obsoletos_no_reanudan(self):
        i = self.nueva()
        i.pausa_por_red()
        i.casa = 0.3
        i.minutos(1)
        i.inverter_ok = False
        i.minutos(10)
        self.assertEqual(i.reanudaciones(), [])

    def test_recuperacion_con_compra_todavia_excesiva_no_reanuda(self):
        i = self.nueva()
        i.pausa_por_red()
        i.inverter_presente = False
        i.minutos(5)
        i.inverter_presente = True
        i.casa = 3.5
        i.minutos(10)
        self.assertEqual(i.reanudaciones(), [])
        self.assertEqual(i.decision(), "parar")

    def test_reanuda_con_compra_dentro_del_limite_y_estable(self):
        i = self.nueva()
        i.pausa_por_red()
        i.casa = 0.3
        i.minutos(3)
        self.assertEqual(i.reanudaciones(), [])
        i.minutos(4)
        self.assertEqual(len(i.reanudaciones()), 1)
        self.assertEqual(i.m.st[E["estado_wb"]].state, "Charging")

    def test_comprobacion_final_justo_antes_de_la_orden(self):
        i = self.nueva()
        i.pausa_por_red()
        i.casa = 0.3
        for _ in range(8):
            i.minutos(1, gestor=False)
        self.assertEqual(i.decision(), "cargar")
        i.casa = 3.5
        i._fuentes(i.m)
        i.m.calcular("binary_sensor.cargador_red_excedida")
        i.m.ejecutar_automatizacion("ha_energy_cargador_gestor")
        self.assertEqual(i.reanudaciones(), [])
        self.assertEqual(i.m.ordenes_wallbox(), [], "tampoco cambia la consigna")

    def test_reinicio_estando_pausado_por_la_red_no_reanuda_sin_datos(self):
        i = self.nueva()
        i.pausa_por_red()
        i.m.reiniciar()
        i.inverter_presente = False
        i.minutos(10)
        self.assertEqual(i.reanudaciones(), [])


    def test_sin_red_cargando_no_sube_y_baja_a_6_A(self):
        i = self.nueva()
        i.m.poner(E["consigna"], 12, {"max": 32, "min": 6})
        i.m.st[E["consigna"]].last_changed -= timedelta(minutes=30)
        i.inverter_presente = False
        i.minutos(8, regulador=True)
        consignas = [int(c[2]["value"]) for c in i.m.llamadas if c[0] == "number.set_value"]
        self.assertTrue(consignas and all(a <= 12 for a in consignas), consignas)
        self.assertEqual(consignas[-1], 6, "sin datos de la red, la consigna baja a 6 A")
        self.assertEqual([c for c in i.m.llamadas if c[0] == "switch.turn_off"], [], "sin dato medido no se pausa")

    def test_sin_wallbox_no_se_envia_nada(self):
        i = self.nueva()
        i.casa = 3.5
        i.m.fuentes = lambda m: (H.Mundo.poner(m, E["estado_wb"], "unavailable"), i._fuentes(m))
        i.minutos(6, regulador=True)
        self.assertEqual(i.m.ordenes_wallbox(), [])

    def test_arranque_sin_pausa_previa_sin_datos_de_red_sigue_como_antes(self):
        """Fuera del alcance del cambio: sin pausa por la red, «Carga rápida» arranca a 6 A sin datos de la red."""
        i = self.nueva()
        i.m.poner(E["estado_wb"], "Paused")
        i.m.poner(E["pausa"], "off")
        i.inverter_presente = False
        i.minutos(4)
        self.assertEqual(len(i.reanudaciones()), 1)
        self.assertEqual(i.m.st[E["consigna"]].state, "6")


def pico_de_consumo(cambios):
    """Solar + red, coche enchufado y bloqueado, sol estable 8 min (≈ 1,2 kW de excedente) y un pico de consumo de
    6 kW durante 20 s: red_cabe se apaga un instante; la media de 2 min apenas cambia y el sensor de sol sigue
    encendido. Devuelve la instalación justo después del pico, sin órdenes registradas."""
    i = Instalacion(cambios, "Solar + red")
    i.m.poner(E["estado_wb"], "Locked, car connected")
    i.m.poner(E["cerradura"], "locked")
    i.m.evento("ha_energy_cargador_orden", {"accion": "parar", "origen": "sol"})
    i.casa, i.fv = 0.5, 1.7
    i.minutos(8, gestor=False)
    i.pico = 6.0
    i.m.avanzar(20)
    assert i.m.st["binary_sensor.cargador_red_cabe"].state == "off"
    assert i.m.st["binary_sensor.cargador_excedente_mixto"].state == "on"
    i.pico = 0.0
    i.m.llamadas.clear()
    return i


class SolarRed(unittest.TestCase):
    PARCHES = (P2,)

    def nueva(self, excedente=1.5):
        """Coche enchufado y en pausa tras una parada solar; FV que deja «excedente» kW sin el coche."""
        i = Instalacion(self.PARCHES, "Solar + red")
        i.m.poner(E["estado_wb"], "Paused")
        i.m.poner(E["pausa"], "off")
        i.m.evento("ha_energy_cargador_orden", {"accion": "parar", "origen": "sol"})
        i.casa, i.fv = 0.5, 0.5 + excedente
        i.m.recalcular()
        return i

    def sin_sol(self, i):
        i.fv = 0.4
        i.minutos(6)
        i.m.llamadas.clear()

    def test_lectura_aislada_no_arranca(self):
        i = self.nueva()
        self.sin_sol(i)
        i.fv = 2.5
        i.minutos(1)
        i.fv = 0.4
        i.minutos(8)
        self.assertEqual(i.reanudaciones(), [])

    def test_excedente_estable_arranca_tras_la_estabilizacion(self):
        i = self.nueva()
        self.sin_sol(i)
        i.fv = 2.5
        i.minutos(4)
        self.assertEqual(i.reanudaciones(), [], "aún dentro de la estabilización + 60 s de decisión")
        i.minutos(4)
        self.assertEqual(len(i.reanudaciones()), 1)

    def test_fluctuaciones_alrededor_del_umbral(self):
        i = self.nueva()
        self.sin_sol(i)
        visto = set()
        for k in range(12):
            i.fv = 1.5 if k % 2 == 0 else 0.0
            for _ in range(2):
                i.minutos(1)
                visto.add(i.m.st["binary_sensor.cargador_excedente_mixto"].state)
        self.assertEqual(visto, {"on", "off"}, "el sensor de sol debe oscilar en la prueba")
        self.assertEqual(i.reanudaciones(), [])

    def test_pico_de_consumo_no_salta_la_estabilizacion(self):
        """Fallo original: con sol estable desde hace rato, un pico de consumo apaga red_cabe un instante; al volver,
        la decisión usaba el reloj antiguo del sensor de sol y reanudaba al minuto. Ahora espera la estabilización."""
        i = pico_de_consumo(self.PARCHES)
        i.minutos(2)
        self.assertEqual(i.reanudaciones(), [], "red_cabe acaba de volver: falta la estabilización")
        i.minutos(4)
        self.assertEqual(len(i.reanudaciones()), 1)

    def test_perdida_y_recuperacion_de_comunicacion(self):
        i = self.nueva()
        self.sin_sol(i)
        i.fv = 2.5
        i.minutos(2)
        i.inverter_ok = False
        i.minutos(6)
        self.assertEqual(i.reanudaciones(), [])
        self.assertEqual(i.decision(), "sin_datos")
        i.inverter_ok = True
        i.minutos(3)
        self.assertEqual(i.reanudaciones(), [], "tras recuperar los datos vuelve a contar la estabilización")
        i.minutos(5)
        self.assertEqual(len(i.reanudaciones()), 1)

    def test_reinicio_durante_la_estabilizacion(self):
        i = self.nueva()
        self.sin_sol(i)
        i.fv = 2.5
        i.minutos(2)
        i.m.reiniciar()
        i.minutos(3)
        self.assertEqual(i.reanudaciones(), [], "el reloj empieza de cero tras el reinicio")
        i.minutos(5)
        self.assertEqual(len(i.reanudaciones()), 1)

    def test_comprobacion_final_antes_de_reanudar(self):
        i = self.nueva()
        self.sin_sol(i)
        i.fv = 2.5
        for _ in range(8):
            i.minutos(1, gestor=False)
        self.assertEqual(i.decision(), "cargar")
        i.m.poner("binary_sensor.cargador_red_cabe", "off")
        i.m.ejecutar_automatizacion("ha_energy_cargador_gestor")
        self.assertEqual(i.m.ordenes_wallbox(), [])

    def test_sin_permiso_de_ordenes_no_hace_nada(self):
        i = self.nueva()
        i.m.poner("input_boolean.cargador_ordenes", "off")
        i.fv = 2.5
        i.minutos(10)
        self.assertEqual(i.m.ordenes_wallbox(), [])


class ManualEcoSmart(unittest.TestCase):
    PARCHES = (P3,)

    def nueva(self, eco="eco_mode"):
        i = Instalacion(self.PARCHES, "Manual")
        i.m.poner(E["consigna"], 6, {"max": 32, "min": 6})
        if eco is None:
            del i.m.st[E["eco"]]
        else:
            i.m.poner(E["eco"], eco)
        i.m.recalcular()
        i.m.llamadas.clear()
        return i

    def orden(self, i):
        return [c[0] for c in i.m.ordenes_wallbox()]

    def test_con_eco_smart_encendido_lo_apaga_y_despues_aplica(self):
        i = self.nueva("eco_mode")
        i.m.ejecutar_script("cargador_aplicar_manual")
        self.assertEqual(self.orden(i), ["select.select_option", "number.set_value"])
        self.assertEqual(i.m.st[E["eco"]].state, "off")
        self.assertEqual(i.m.st[E["consigna"]].state, "10")

    def test_eco_smart_tarda_en_reflejarse(self):
        i = self.nueva("full_solar")
        i.m.efectos["select.select_option"] = lambda m, eid, d: m.diferir(40, lambda: m.poner(eid, "off"))
        i.m.ejecutar_script("cargador_aplicar_manual")
        self.assertEqual(self.orden(i), ["select.select_option", "number.set_value"])

    def test_con_eco_smart_apagado_solo_aplica(self):
        i = self.nueva("off")
        i.m.ejecutar_script("cargador_aplicar_manual")
        self.assertEqual(self.orden(i), ["number.set_value"])

    def test_error_al_desactivar(self):
        i = self.nueva("eco_mode")
        i.m.fallos["select.select_option"] = RuntimeError("HTTP 429 de la nube Wallbox")
        with self.assertRaises(H.ErrorScript):
            i.m.ejecutar_script("cargador_aplicar_manual")
        self.assertNotIn("number.set_value", self.orden(i))
        self.assertEqual(len(i.m.notificaciones), 1)
        self.assertIn("Eco-Smart", i.m.notificaciones[0]["message"])

    def test_no_se_apaga_en_2_min(self):
        i = self.nueva("eco_mode")
        i.m.efectos["select.select_option"] = lambda m, eid, d: None
        t0 = i.m.t
        with self.assertRaises(H.ErrorScript):
            i.m.ejecutar_script("cargador_aplicar_manual")
        self.assertGreaterEqual((i.m.t - t0).total_seconds(), 120)
        self.assertNotIn("number.set_value", self.orden(i))

    def test_estado_no_disponible(self):
        for valor in ("unavailable", "unknown"):
            i = self.nueva(valor)
            with self.assertRaises(H.ErrorScript):
                i.m.ejecutar_script("cargador_aplicar_manual")
            self.assertEqual(self.orden(i), [], "ni intenta apagarlo ni aplica la consigna")
            self.assertEqual(len(i.m.notificaciones), 1)

    def test_sin_la_entidad_eco_smart_sigue_como_antes(self):
        i = self.nueva(None)
        i.m.ejecutar_script("cargador_aplicar_manual")
        self.assertEqual(self.orden(i), ["number.set_value"])

    def test_la_consigna_solo_con_las_condiciones_de_seguridad(self):
        i = self.nueva("eco_mode")
        i.m.poner("input_boolean.cargador_ordenes", "off")
        i.m.ejecutar_script("cargador_aplicar_manual")
        i.m.poner("input_boolean.cargador_ordenes", "on")
        i.m.poner(E["estado_wb"], "unavailable")
        i.m.recalcular()
        i.m.ejecutar_script("cargador_aplicar_manual")
        i.m.poner(E["estado_wb"], "Charging")
        i.m.poner("input_select.cargador_modo", "Carga rápida")
        i.m.ejecutar_script("cargador_aplicar_manual")
        self.assertEqual(self.orden(i), [], "sin permiso, con fallo del Wallbox o fuera de Manual no escribe nada")

    def test_cargar_ahora_no_arranca_si_eco_smart_no_se_apaga(self):
        i = self.nueva("eco_mode")
        i.m.poner(E["estado_wb"], "Paused")
        i.m.poner(E["pausa"], "off")
        i.m.fallos["select.select_option"] = RuntimeError("sin conexión")
        i.m.ejecutar_script("cargador_reanudar")
        self.assertEqual(i.reanudaciones(), [])

    def test_cargar_ahora_con_eco_smart_apagado_arranca(self):
        i = self.nueva("eco_mode")
        i.m.poner(E["estado_wb"], "Paused")
        i.m.poner(E["pausa"], "off")
        i.m.ejecutar_script("cargador_reanudar")
        self.assertEqual(self.orden(i), ["select.select_option", "number.set_value", "switch.turn_on"])

    def test_cargar_ahora_en_observacion_sigue_disponible(self):
        i = self.nueva("eco_mode")
        i.m.poner("input_boolean.cargador_ordenes", "off")
        i.m.poner(E["estado_wb"], "Paused")
        i.m.poner(E["pausa"], "off")
        i.m.ejecutar_script("cargador_reanudar")
        self.assertEqual(self.orden(i), ["switch.turn_on"], "permiso apagado: no toca Eco-Smart ni la consigna")

    def test_entradas_a_manual_por_reinicio_o_restauracion_no_dan_ordenes(self):
        i = self.nueva("eco_mode")
        modo = i.m.st["input_select.cargador_modo"]
        restaurado = {"from_state": None, "to_state": modo}
        sin_persona = {"from_state": copy.copy(modo), "to_state": type("S", (), {"state": "Manual",
                       "context": type("C", (), {"user_id": None})()})()}
        for trig in (restaurado, sin_persona):
            self.assertEqual(i.m.ejecutar_automatizacion("ha_energy_cargador_corriente_manual", trig), "condicion")
            self.assertEqual(i.m.ejecutar_automatizacion("ha_energy_cargador_modo", trig), "condicion")
        self.assertEqual(self.orden(i), [])

    def test_entrada_a_manual_por_una_persona(self):
        i = self.nueva("eco_mode")
        persona = {"from_state": copy.copy(i.m.st["input_select.cargador_modo"]),
                   "to_state": type("S", (), {"state": "Manual", "context": type("C", (), {"user_id": "u1"})()})()}
        i.m.ejecutar_automatizacion("ha_energy_cargador_corriente_manual", persona)
        self.assertEqual(self.orden(i), ["select.select_option", "number.set_value"])

    def test_parar_pasa_a_manual_sin_reanudar(self):
        i = self.nueva("eco_mode")
        i.m.poner("input_select.cargador_modo", "Carga rápida")
        i.m.ejecutar_script("cargador_pausar")
        self.assertEqual(i.m.st["input_select.cargador_modo"].state, "Manual")
        self.assertEqual(self.orden(i), ["switch.turn_off"])


class ProximaAccion(unittest.TestCase):
    PARCHES = (P4,)

    def info(self, i):
        return i.m.proxima_accion()

    def test_espera_normal(self):
        i = Instalacion(self.PARCHES, "Solar + red")
        i.m.poner(E["estado_wb"], "Paused")
        i.m.poner(E["pausa"], "off")
        i.fv = 0.3
        i.minutos(6, gestor=False)
        r = self.info(i)
        self.assertEqual((r["fase"], r["accion"]), ("esperando_sol", "Esperando a que sobre energía"))

    def test_pausa_por_red_cargando(self):
        i = Instalacion(self.PARCHES, "Carga rápida")
        i.casa = 3.5
        i.minutos(3, gestor=False)
        self.assertEqual(i.decision(), "parar")
        r = self.info(i)
        self.assertEqual((r["fase"], r["accion"]), ("parando", "Pausa: la red supera la compra máxima"))

    def test_pausado_por_red(self):
        i = Instalacion(self.PARCHES, "Carga rápida")
        i.pausa_por_red()
        i.minutos(1, gestor=False)
        r = self.info(i)
        self.assertEqual(r["fase"], "esperando_red")
        self.assertTrue(r["accion"].startswith("Pausado por la red"), r)
        i.inverter_presente = False
        i.minutos(1, gestor=False)
        self.assertIn("sin datos fiables de la red", self.info(i)["accion"])

    def test_solar_red_esperando_a_que_quepa(self):
        i = pico_de_consumo(self.PARCHES)
        r = self.info(i)
        self.assertEqual(r["fase"], "esperando_red")
        self.assertTrue(r["accion"].startswith("Esperando a que quepan 6 A"), r)

    def test_bloqueo(self):
        i = Instalacion(self.PARCHES, "Solar + red")
        i.m.poner(E["estado_wb"], "Locked, car connected")
        i.m.poner(E["cerradura"], "locked")
        i.fv = 0.3
        i.minutos(6, gestor=False)
        self.assertIn("cargador bloqueado", self.info(i)["accion"])
        i.m.poner(E["estado_wb"], "Ready")
        i.m.poner(E["cerradura"], "unlocked")
        i.m.recalcular()
        r = self.info(i)
        self.assertEqual((r["fase"], r["accion"]), ("bloqueando", "Bloquea el cargador"))

    def test_reanudacion(self):
        i = Instalacion(self.PARCHES, "Solar + red")
        i.m.poner(E["estado_wb"], "Paused")
        i.m.poner(E["pausa"], "off")
        i.fv = 2.5
        i.minutos(5, gestor=False)
        self.assertEqual(i.decision(), "cargar")
        r = self.info(i)
        self.assertEqual((r["fase"], r["accion"]), ("arrancando", "Reanuda la carga"))

    def test_sin_datos(self):
        i = Instalacion(self.PARCHES, "Solar + red")
        i.inverter_presente = False
        i.minutos(2, gestor=False)
        r = self.info(i)
        self.assertEqual((r["fase"], r["accion"]), ("detenido", "Detenido: sin datos"))

    def test_carga_rapida_regulando(self):
        i = Instalacion(self.PARCHES, "Carga rápida")
        i.minutos(2, gestor=False)
        self.assertEqual((self.info(i)["fase"], self.info(i)["accion"]), ("subiendo", "Sube a 10 A"))
        i.m.poner(E["consigna"], 10)
        i.minutos(1, gestor=False)
        self.assertEqual(self.info(i)["accion"], "Cargando a 10 A (carga rápida)")

    def test_solo_informa_no_cambia_nada_mas(self):
        """El cambio solo toca el bloque de la próxima acción: el resto del paquete queda idéntico."""
        orig = H.Mundo(paquete(())).paquete
        nuevo = H.Mundo(paquete(self.PARCHES)).paquete
        quitar = lambda p: [b for b in p["template"] if not any(s.get("unique_id") == "ha_energy_cargador_proxima_accion"
                                                              for s in b.get("sensor", []) or [])]
        self.assertEqual(quitar(orig), quitar(nuevo))
        for k in ("script", "automation", "input_select", "input_number", "input_boolean", "sensor", "utility_meter"):
            self.assertEqual(orig.get(k), nuevo.get(k), k)


P5 = "05-carga-rapida-script-pausa-red.patch"


def cambio_de_modo(i, modo, user_id="u1"):
    """Cambio del selector hecho por una persona (user_id) o sin persona (None): ejecuta las dos automatizaciones
    que escuchan el selector, como haría HA."""
    antes = copy.copy(i.m.st["input_select.cargador_modo"])
    i.m.poner("input_select.cargador_modo", modo)
    trig = {"from_state": antes, "to_state": type("S", (), {"state": modo,
            "context": type("C", (), {"user_id": user_id})()})()}
    i.m.ejecutar_automatizacion("ha_energy_cargador_modo", trig)
    i.m.ejecutar_automatizacion("ha_energy_cargador_corriente_manual", trig)
    i.m.recalcular()


class Transiciones(unittest.TestCase):
    PARCHES = TODOS

    def pausada(self):
        i = Instalacion(self.PARCHES, "Carga rápida")
        i.pausa_por_red()
        return i

    def test_pausa_por_red_a_solar_red_sin_sol_no_reanuda(self):
        i = self.pausada()
        i.casa, i.fv = 0.3, 0.0
        cambio_de_modo(i, "Solar + red")
        i.minutos(12)
        self.assertEqual(i.reanudaciones(), [])

    def test_pausa_por_red_a_manual_sin_datos_no_reanuda(self):
        i = self.pausada()
        i.inverter_presente = False
        cambio_de_modo(i, "Manual")
        i.minutos(12)
        self.assertEqual(i.reanudaciones(), [])

    def test_pausa_por_red_a_manual_con_red_estable_reanuda_tras_estabilizar(self):
        i = self.pausada()
        i.casa = 0.3
        cambio_de_modo(i, "Manual")
        i.minutos(3)
        self.assertEqual(i.reanudaciones(), [])
        i.minutos(6)
        self.assertEqual(len(i.reanudaciones()), 1)

    def test_pausa_por_red_a_excedente_solar_sin_datos_no_hace_nada(self):
        i = self.pausada()
        i.inverter_presente = False
        cambio_de_modo(i, "Excedente solar")
        i.minutos(12)
        self.assertEqual(i.reanudaciones(), [])


    def test_elegir_carga_rapida_con_red_estable_reanuda(self):
        i = self.pausada()
        i.casa = 0.3
        i.minutos(2)
        cambio_de_modo(i, "Manual")
        cambio_de_modo(i, "Carga rápida")
        self.assertEqual(len(i.reanudaciones()), 1)


class TransicionesConCambio05(Transiciones):
    PARCHES = TODOS + (P5,)


class Reinicios(unittest.TestCase):
    """Reinicio de HA con el selector restaurado (sin persona) y Inversor sin datos: ningún modo reanuda una carga
    en pausa ni desbloquea. Única excepción por diseño: «Carga rápida» sin pausa por la red arranca a 6 A."""
    PARCHES = TODOS

    def escenario(self, modo, origen):
        i = Instalacion(self.PARCHES, modo)
        i.m.poner(E["estado_wb"], "Paused")
        i.m.poner(E["pausa"], "off")
        i.m.evento("ha_energy_cargador_orden", {"accion": "parar", "origen": origen} if origen else {"accion": "parar"})
        i.minutos(3, gestor=False)
        i.m.reiniciar()
        i.inverter_presente = False
        cambio_de_modo(i, modo, user_id=None)
        i.m.llamadas.clear()
        i.minutos(12, regulador=True)
        return i

    def test_cada_modo(self):
        casos = [("Carga rápida", "red"), ("Solar + red", "red"), ("Solar + red", "sol"), ("Excedente solar", "sol"),
                 ("Manual", "red"), ("Manual", None)]
        for modo, origen in casos:
            with self.subTest(modo=modo, origen=origen):
                i = self.escenario(modo, origen)
                self.assertEqual(i.reanudaciones(), [])
                self.assertEqual(i.m.ordenes_wallbox(), [])

    def test_carga_rapida_sin_pausa_por_red_arranca_a_6_A(self):
        i = self.escenario("Carga rápida", "sol")
        self.assertEqual(len(i.reanudaciones()), 1)
        self.assertEqual(i.m.st[E["consigna"]].state, "6")


class SinOrdenesInesperadas(unittest.TestCase):
    """Con «Permitir órdenes» apagado, nada automático escribe en el Wallbox: ni en cada modo, ni con sol, exceso de
    compra o sin datos, ni tras un reinicio, ni al cambiar de modo (una persona o una restauración)."""
    PARCHES = TODOS

    def test_observacion(self):
        for modo in ("Manual", "Carga rápida", "Excedente solar", "Solar + red"):
            for casa, fv, inversor_ok in ((0.5, 3.0, True), (3.5, 0.0, True), (0.5, 2.0, False)):
                with self.subTest(modo=modo, casa=casa, fv=fv, inversor_ok=inversor_ok):
                    i = Instalacion(self.PARCHES, modo)
                    i.m.poner("input_boolean.cargador_ordenes", "off")
                    i.m.poner(E["estado_wb"], "Paused")
                    i.m.poner(E["pausa"], "off")
                    i.m.poner(E["eco"], "eco_mode")
                    i.casa, i.fv, i.inverter_presente = casa, fv, inversor_ok
                    i.minutos(4, regulador=True)
                    i.m.reiniciar()
                    i.minutos(4, regulador=True)
                    for otro in ("Manual", "Carga rápida", "Solar + red", modo):
                        cambio_de_modo(i, otro, user_id=None)
                        cambio_de_modo(i, otro)
                    i.minutos(4, regulador=True)
                    self.assertEqual(i.m.ordenes_wallbox(), [])


class CargaRapidaConTodos(CargaRapida):
    PARCHES = TODOS


class SolarRedConTodos(SolarRed):
    PARCHES = TODOS


class ManualEcoSmartConTodos(ManualEcoSmart):
    PARCHES = TODOS


class ProximaAccionConTodos(ProximaAccion):
    PARCHES = TODOS

    def test_solo_informa_no_cambia_nada_mas(self):
        self.skipTest("solo tiene sentido con el cambio aislado")


if __name__ == "__main__":
    unittest.main()
