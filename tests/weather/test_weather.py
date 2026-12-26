"""Plantillas de packages/weather.yaml y de la identificación del coche, con datos ficticios.

No sustituye a Home Assistant: reproduce solo las funciones de plantilla que se usan aquí.
"""
import datetime as dt
import pathlib
import unittest

import yaml
from jinja2.nativetypes import NativeEnvironment

ROOT = pathlib.Path(__file__).resolve().parents[2]
TZ = dt.timezone.utc
NOW = dt.datetime(2030, 3, 10, 9, 0, tzinfo=TZ)
YESTERDAY = '2030-03-09'


def is_number(value):
    try:
        float(value)
        return True
    except (TypeError, ValueError):
        return False


class Fake:
    def __init__(self, states=None, attrs=None, now=NOW):
        self.states, self.attrs = states or {}, attrs or {}
        env = NativeEnvironment()
        env.filters['is_number'] = is_number
        env.tests['is_number'] = is_number
        env.globals.update(
            now=lambda: now, timedelta=dt.timedelta,
            states=lambda e: self.states.get(e, 'unknown'),
            state_attr=lambda e, a: self.attrs.get(e, {}).get(a),
            is_state=lambda e, v: self.states.get(e, 'unknown') == v,
            has_value=lambda e: self.states.get(e, 'unknown') not in ('unknown', 'unavailable'),
            as_datetime=lambda s: dt.datetime.fromisoformat(s),
            as_local=lambda d: d.astimezone(TZ))
        self.env = env

    def render(self, template, **variables):
        return self.env.from_string(template).render(**variables)


def load(package):
    return yaml.safe_load((ROOT / 'packages' / package).read_text(encoding='utf-8'))


def find(package, name):
    for block in load(package)['template']:
        for item in block.get('sensor', []):
            if item.get('name') == name:
                return block, item
    raise KeyError(name)


class DailyRain(unittest.TestCase):
    def new_rows(self, last_reset, total='12.4'):
        block, _ = find('weather.yaml', 'Lluvia ayer')
        step = next(a['variables'] for a in block['actions'] if 'nuevos' in a.get('variables', {}))
        fake = Fake(attrs={
            'sensor.rain_day_meter': {'last_period': total, 'last_reset': last_reset},
            'sensor.weather_station_day_range': {'previous_date': YESTERDAY, 'previous_max': 15.0, 'previous_min': 4.0}})
        return fake.render(step['nuevos'], ayer=YESTERDAY)

    def test_midnight_reset_records_yesterday(self):
        self.assertEqual(self.new_rows('2030-03-10T00:00:00+00:00'),
                         [{'f': YESTERDAY, 'pp': 12.4, 'tmax': 15.0, 'tmin': 4.0}])

    def test_meter_created_today_records_nothing(self):
        self.assertEqual(self.new_rows('2030-03-10T08:30:00+00:00', '0'), [])

    def test_missed_reset_records_nothing(self):
        self.assertEqual(self.new_rows('2030-03-09T00:00:00+00:00'), [])

    def test_never_reset_records_nothing(self):
        self.assertEqual(self.new_rows(None), [])


class DayRange(unittest.TestCase):
    def test_new_day_moves_values_to_previous(self):
        _, item = find('weather.yaml', 'Weather station day range')
        fake = Fake(states={'sensor.weather_station_temperature': '6.5'})
        this = type('This', (), {'attributes': {'date': YESTERDAY, 'max': 15.0, 'min': 4.0}})()
        got = {k: fake.render(v, this=this) for k, v in item['attributes'].items()}
        self.assertEqual((got['max'], got['min'], got['previous_max'], got['previous_min']), (6.5, 6.5, 15.0, 4.0))
        self.assertEqual(str(got['previous_date']), YESTERDAY)


class Adapter(unittest.TestCase):
    def test_missing_source_is_unavailable_not_zero(self):
        _, item = find('weather.yaml', 'Weather station temperature')
        self.assertFalse(Fake().render(item['availability']))
        self.assertTrue(Fake(states={'sensor.raw_temperature': '0'}).render(item['availability']))


class Vehicle(unittest.TestCase):
    def state(self, **states):
        _, item = find('ev_charging.yaml', 'Cargador coche')
        return Fake(states={k.replace('__', '.'): v for k, v in states.items()}).render(item['state'])

    def test_states(self):
        plug = 'binary_sensor__cargador_coche_conectado'
        self.assertEqual(self.state(**{plug: 'off'}), 'Sin coche')
        self.assertEqual(self.state(**{plug: 'on'}), 'vehículo')
        self.assertEqual(self.state(**{plug: 'on', 'binary_sensor__ev_en_casa': 'off'}), 'Otro coche')


if __name__ == '__main__':
    unittest.main()
