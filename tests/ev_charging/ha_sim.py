
from __future__ import annotations

import ast
import os
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import jinja2
import yaml
from jinja2 import filters as jf

TZ = ZoneInfo("Europe/Madrid")
_SIN = object()
E = {
    "estado_wb": "sensor.ev_charger_status",
    "potencia_wb": "sensor.ev_charger_power",
    "consigna": "number.ev_charger_max_current",
    "pausa": "switch.ev_charger_pause_resume",
    "cerradura": "lock.ev_charger",
    "eco": "select.ev_charger_solar_mode",
    "red": "sensor.grid_power",
    "fv": "sensor.solar_power",
}


class ErrorScript(Exception):
    """stop con error: true, o un servicio que falla sin continue_on_error."""


class Estado:
    def __init__(self, entity_id, state, attributes, t):
        self.entity_id = entity_id
        self.state = str(state)
        self.attributes = dict(attributes or {})
        self.last_changed = self.last_updated = self.last_reported = t
        self.domain = entity_id.split(".")[0]

    def __repr__(self):
        return f"<{self.entity_id}={self.state}>"


class _Dominio:
    def __init__(self, mundo, dominio):
        self._m, self._d = mundo, dominio

    def __getattr__(self, obj):
        return self._m.st.get(f"{self._d}.{obj}")


class _States:
    def __init__(self, mundo):
        self._m = mundo

    def __call__(self, eid):
        s = self._m.st.get(eid)
        return s.state if s else "unknown"

    def __getattr__(self, dominio):
        return _Dominio(self._m, dominio)

    def __getitem__(self, eid):
        return self._m.st.get(eid)


def _num(v):
    try:
        float(v)
        return not isinstance(v, bool)
    except (TypeError, ValueError):
        return False


def _float(v, default=_SIN):
    try:
        return float(v)
    except (TypeError, ValueError):
        if default is _SIN:
            raise ValueError(f"float sin valor por defecto: {v!r}")
        return default


def _int(v, default=_SIN, base=10):
    r = jf.do_int(v, default=_SIN, base=base)
    if r is _SIN:
        if default is _SIN:
            raise ValueError(f"int sin valor por defecto: {v!r}")
        return default
    return r


def _as_datetime(v, default=_SIN):
    try:
        d = v if isinstance(v, datetime) else datetime.fromisoformat(str(v))
        return d if d.tzinfo else d.replace(tzinfo=timezone.utc)
    except (TypeError, ValueError):
        if default is _SIN:
            return None
        return default


def _bool(v, default=_SIN):
    if isinstance(v, bool):
        return v
    s = str(v).strip().lower()
    if s in ("true", "on", "yes", "1", "enable"):
        return True
    if s in ("false", "off", "no", "0", "disable", "none"):
        return False
    if default is _SIN:
        raise ValueError(f"bool: {v!r}")
    return default


def _nativo(texto):
    t = texto.strip()
    try:
        return ast.literal_eval(t)
    except (ValueError, SyntaxError, MemoryError, RecursionError):
        return texto


def _verdad(texto) -> bool:
    v = _nativo(texto) if isinstance(texto, str) else texto
    if isinstance(v, bool):
        return v
    return str(v).strip().lower() in ("true", "on", "yes", "1")


def _cargar_yaml(ruta):
    class L(yaml.SafeLoader):
        pass
    L.add_multi_constructor("!", lambda l, s, n: None)
    with open(ruta, encoding="utf-8") as f:
        return yaml.load(f, Loader=L)


class Mundo:
    """Estado simulado + paquete cargado. t = hora actual (UTC)."""

    def __init__(self, ruta_yaml: str, inicio: datetime | None = None):
        self.t = inicio or datetime(2026, 12, 25, 11, 0, tzinfo=timezone.utc)
        self.st: dict[str, Estado] = {}
        self.llamadas: list[tuple] = []
        self.notificaciones: list[dict] = []
        self.pendientes: list[tuple] = []
        self.fallos: dict[str, Exception] = {}
        self.efectos: dict[str, object] = {}
        self.muestras: list[tuple] = []
        self.scripts_en_curso: set[str] = set()
        self.reinicio_t: datetime | None = None
        self.fuentes = None
        self.env = self._entorno()
        p = _cargar_yaml(ruta_yaml)
        self.paquete = p
        self.scripts = p["script"]
        self.automatizaciones = {a["id"]: a for a in p["automation"]}
        self.plantillas: dict[str, dict] = {}
        self.proxima = None
        for bloque in p["template"]:
            for tipo in ("sensor", "binary_sensor"):
                for ent in bloque.get(tipo, []) or []:
                    eid = f"{tipo}.{ent['name'].lower().replace(' ', '_')}"
                    self.plantillas[eid] = {**ent, "_tipo": tipo, "_bloque": bloque}
                    if ent.get("unique_id") == "ha_energy_cargador_proxima_accion":
                        self.proxima = bloque


    def _entorno(self):
        env = jinja2.Environment(extensions=["jinja2.ext.loopcontrols"])
        states = _States(self)
        g = {
            "states": states,
            "is_state": lambda eid, v: (self.st.get(eid) is not None and
                                        (self.st[eid].state in v if isinstance(v, (list, tuple)) else self.st[eid].state == v)),
            "has_value": lambda eid: self.st.get(eid) is not None and self.st[eid].state not in ("unknown", "unavailable"),
            "state_attr": lambda eid, a: self.st[eid].attributes.get(a) if self.st.get(eid) else None,
            "is_number": _num,
            "expand": lambda *eids: [self.st[e] for e in eids if isinstance(e, str) and e in self.st],
            "now": lambda: self.t.astimezone(TZ),
            "utcnow": lambda: self.t,
            "timedelta": timedelta,
            "as_datetime": _as_datetime,
            "float": _float,
            "int": _int,
            "dict": dict,
            "namespace": jinja2.utils.Namespace,
        }
        env.globals.update(g)
        env.filters.update({"float": _float, "int": _int, "is_number": _num, "as_datetime": _as_datetime, "bool": _bool})
        env.tests.update({"is_number": _num})
        return env

    def render(self, plantilla, variables=None):
        if not isinstance(plantilla, str):
            return plantilla
        return self.env.from_string(plantilla).render(**(variables or {}))

    def valor(self, plantilla, variables=None):
        return _nativo(self.render(plantilla, variables)) if isinstance(plantilla, str) else plantilla


    def poner(self, eid, state, attributes=None, reportado=True, **kw):
        s = self.st.get(eid)
        state = str(state)
        if s is None:
            s = Estado(eid, state, attributes, self.t)
            self.st[eid] = s
        else:
            if s.state != state:
                s.last_changed = self.t
            if attributes is not None:
                s.attributes = dict(attributes)
            s.state = state
            s.last_updated = self.t
        if reportado:
            s.last_reported = self.t
        for k, v in kw.items():
            setattr(s, k, v)
        return s

    def avanzar(self, segundos: float, pasos: float = 20, recalcular: bool = True):
        """Avanza el reloj procesando efectos diferidos; recalcula las plantillas en cada paso."""
        fin = self.t + timedelta(seconds=segundos)
        while self.t < fin:
            self.t = min(fin, self.t + timedelta(seconds=pasos))
            self._pendientes()
            if self.fuentes:
                self.fuentes(self)
            if recalcular:
                self.recalcular()

    def _pendientes(self):
        listos = [p for p in self.pendientes if p[0] <= self.t]
        self.pendientes = [p for p in self.pendientes if p[0] > self.t]
        for _t, f in sorted(listos, key=lambda x: x[0]):
            f()

    def diferir(self, segundos, f):
        self.pendientes.append((self.t + timedelta(seconds=segundos), f))

    def reiniciar(self):
        """Reinicio de HA: los sensores de plantilla se recalculan desde cero (this.state desconocido) y todos los
        last_changed pasan a la hora de arranque. Restauran estado: input_*, ajustes y el sensor de última orden."""
        self.reinicio_t = self.t
        for eid, s in list(self.st.items()):
            if eid in self.plantillas and eid != "sensor.cargador_ultima_orden":
                del self.st[eid]
            else:
                s.last_changed = s.last_updated = self.t
        self.muestras.clear()


    ORDEN = ["sensor.cargador_diagnostico", "sensor.cargador_potencia_wallbox_efectiva", "sensor.cargador_excedente_disponible",
             "@media", "sensor.cargador_corriente_objetivo", "binary_sensor.cargador_coche_conectado",
             "binary_sensor.cargador_excedente_suficiente", "binary_sensor.cargador_excedente_mixto",
             "binary_sensor.cargador_red_cabe", "binary_sensor.cargador_red_excedida", "sensor.cargador_decision"]

    def recalcular(self):
        for eid in self.ORDEN:
            if eid == "@media":
                self._media()
            else:
                self.calcular(eid)

    def _media(self):
        e = self.st.get("sensor.cargador_excedente_disponible")
        if e is not None and _num(e.state) and e.last_reported == self.t:
            self.muestras.append((self.t, float(e.state)))
        self.muestras = [m for m in self.muestras if (self.t - m[0]).total_seconds() <= 120]
        if self.muestras:
            self.poner("sensor.cargador_excedente_medio", round(sum(m[1] for m in self.muestras) / len(self.muestras), 3))
        else:
            self.poner("sensor.cargador_excedente_medio", "unknown")

    def calcular(self, eid):
        ent = self.plantillas[eid]
        previo = self.st.get(eid)
        this = previo if previo is not None else Estado(eid, "unknown", {}, self.t)
        v = {"this": this}
        disp = True
        if "availability" in ent:
            disp = _verdad(self.render(ent["availability"], v))
        if not disp:
            estado = "unavailable"
        else:
            r = self.render(ent["state"], v).strip()
            estado = ("on" if _verdad(r) else "off") if ent["_tipo"] == "binary_sensor" else r
        attrs = {}
        if disp:
            for k, plantilla in (ent.get("attributes") or {}).items():
                if eid == "sensor.cargador_decision" and k == "motivo":
                    continue
                try:
                    attrs[k] = self.valor(plantilla, v)
                except Exception:
                    attrs[k] = None
        self.poner(eid, estado, attrs)
        return estado

    def proxima_accion(self) -> dict:
        info = self.proxima["actions"][0]["variables"]["info"]
        return self.valor(info)


    def servicio(self, nombre, eid=None, datos=None):
        self.llamadas.append((nombre, eid, dict(datos or {})))
        if nombre in self.fallos:
            raise self.fallos[nombre]
        if nombre in self.efectos:
            return self.efectos[nombre](self, eid, datos or {})
        if nombre == "number.set_value":
            self.poner(eid, int(float(datos["value"])))
        elif nombre == "switch.turn_on":
            self.poner(eid, "on")
            self.poner(E["estado_wb"], "Charging")
        elif nombre == "switch.turn_off":
            self.poner(eid, "off")
            self.poner(E["estado_wb"], "Paused")
        elif nombre == "lock.unlock":
            self.poner(eid, "unlocked")
            self.poner(E["estado_wb"], "Charging")
        elif nombre == "lock.lock":
            self.poner(eid, "locked")
        elif nombre == "select.select_option":
            self.poner(eid, datos["option"])
        elif nombre == "input_select.select_option":
            self.poner(eid, datos["option"])
        elif nombre == "persistent_notification.create":
            self.notificaciones.append(dict(datos or {}))
        elif nombre.startswith("script."):
            return self.ejecutar_script(nombre.split(".", 1)[1])
        else:
            raise AssertionError(f"servicio no simulado: {nombre}")

    def evento(self, tipo, datos):
        self.llamadas.append(("evento " + tipo, None, dict(datos)))
        if tipo == "ha_energy_cargador_orden":
            amp = datos.get("amperios")
            self.poner("sensor.cargador_ultima_orden", self.t.isoformat(),
                       {"accion": datos.get("accion", ""), "origen": datos.get("origen", ""),
                        "amperios": int(amp) if amp is not None else _int(self.st.get(E["consigna"]).state, 6)})

    def ordenes_wallbox(self):
        return [c for c in self.llamadas if c[0].split(".")[0] in ("number", "switch", "lock", "select")]


    def ejecutar_script(self, nombre, variables=None):
        sc = self.scripts[nombre]
        if nombre in self.scripts_en_curso:
            return "omitido"
        self.scripts_en_curso.add(nombre)
        try:
            return self.secuencia(sc["sequence"], dict(variables or {}))
        finally:
            self.scripts_en_curso.discard(nombre)

    def ejecutar_automatizacion(self, aid, trigger=None):
        a = self.automatizaciones[aid]
        eid_auto = "automation." + aid.replace("ha_energy_", "")
        alias_eid = {"ha_energy_cargador_gestor": "automation.cargador_arrancar_parar_y_bloquear",
                     "ha_energy_cargador_regular_excedente": "automation.cargador_regular_la_corriente_con_el_excedente"}.get(aid, eid_auto)
        this = self.st.get(alias_eid) or self.poner(alias_eid, "on", {"last_triggered": None})
        v = {"this": this, "trigger": trigger}
        for k, plantilla in (a.get("variables") or {}).items():
            v[k] = self.valor(plantilla, v)
        for c in a.get("conditions") or []:
            if not self.condicion(c, v):
                return "condicion"
        this.attributes["last_triggered"] = self.t.astimezone(TZ)
        return self.secuencia(a["actions"], v)

    def condicion(self, c, v) -> bool:
        if isinstance(c, str):
            return _verdad(self.render(c, v))
        tipo = c.get("condition")
        if tipo == "template":
            return _verdad(self.render(c["value_template"], v))
        if tipo == "state":
            eids = c["entity_id"] if isinstance(c["entity_id"], list) else [c["entity_id"]]
            esperado = c["state"] if isinstance(c["state"], list) else [c["state"]]
            return all(self.st.get(e) is not None and self.st[e].state in [str(x) for x in esperado] for e in eids)
        if tipo == "and":
            return all(self.condicion(x, v) for x in c["conditions"])
        if tipo == "or":
            return any(self.condicion(x, v) for x in c["conditions"])
        if tipo == "not":
            return not any(self.condicion(x, v) for x in c["conditions"])
        raise AssertionError(f"condición no simulada: {c}")

    def _datos(self, d, v):
        if isinstance(d, dict):
            return {k: self._datos(x, v) for k, x in d.items()}
        if isinstance(d, list):
            return [self._datos(x, v) for x in d]
        return self.valor(d, v) if isinstance(d, str) and "{" in d else d

    def secuencia(self, pasos, v):
        """Devuelve 'fin', 'parado' (condición falsa o stop sin error). stop con error lanza ErrorScript."""
        for p in pasos:
            r = self.paso(p, v)
            if r in ("parado",):
                return r
        return "fin"

    def paso(self, p, v):
        if isinstance(p, str) or "condition" in p:
            return None if self.condicion(p, v) else "parado"
        if "variables" in p:
            for k, plantilla in p["variables"].items():
                v[k] = self.valor(plantilla, v)
            return None
        if "if" in p:
            conds = p["if"] if isinstance(p["if"], list) else [p["if"]]
            rama = p.get("then") if all(self.condicion(c, v) for c in conds) else p.get("else")
            return self.secuencia(rama or [], v) if rama else None
        if "choose" in p:
            for op in p["choose"]:
                conds = op["conditions"] if isinstance(op["conditions"], list) else [op["conditions"]]
                if all(self.condicion(c, v) for c in conds):
                    return self.secuencia(op["sequence"], v)
            return self.secuencia(p["default"], v) if p.get("default") else None
        if "action" in p:
            datos = self._datos(p.get("data") or {}, v)
            objetivo = self._datos(p.get("target") or {}, v)
            eid = objetivo.get("entity_id")
            try:
                r = self.servicio(p["action"], eid, datos)
            except ErrorScript:
                if p.get("continue_on_error"):
                    return None
                raise
            except Exception as err:
                if p.get("continue_on_error"):
                    return None
                raise ErrorScript(f"{p['action']}: {err}") from err
            return None if r != "parado" else None
        if "event" in p:
            self.evento(p["event"], self._datos(p.get("event_data") or {}, v))
            return None
        if "wait_template" in p:
            limite = self.t + timedelta(**p.get("timeout", {"seconds": 0}))
            ok = _verdad(self.render(p["wait_template"], v))
            while not ok and self.t < limite:
                self.t = min(limite, self.t + timedelta(seconds=5))
                self._pendientes()
                ok = _verdad(self.render(p["wait_template"], v))
            v["wait"] = {"completed": ok}
            if not ok and not p.get("continue_on_timeout", True):
                return "parado"
            return None
        if "delay" in p:
            self.avanzar(timedelta(**p["delay"]).total_seconds(), recalcular=False)
            return None
        if "stop" in p:
            if p.get("error"):
                raise ErrorScript(p["stop"])
            return "parado"
        raise AssertionError(f"paso no simulado: {p}")


def ruta_paquete(parches=()):
    return os.path.join(os.path.dirname(__file__), "..", "..", "packages", "ev_charging.yaml")
