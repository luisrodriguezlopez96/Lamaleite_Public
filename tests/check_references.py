#!/usr/bin/env python3
"""Cruza las entidades referenciadas en paquetes y dashboards con las que definen los paquetes.

Lo que no define ningún paquete es "externo": lo aporta tu instalación y tienes que mapearlo.
Ejecutar: python3 tests/check_references.py [--list]
"""
import pathlib, re, sys, unicodedata
import yaml

ROOT = pathlib.Path(__file__).resolve().parent.parent
DOMAINS = ('sensor', 'binary_sensor', 'input_number', 'input_boolean', 'input_select', 'input_datetime', 'input_text',
           'input_button', 'script', 'automation', 'timer', 'counter', 'number', 'switch', 'lock', 'select', 'device_tracker', 'weather', 'sun')
REF = re.compile(r"(?<![\w.])(%s)\.([a-z0-9_]+)(?![\w(*])" % '|'.join(DOMAINS))
# Llamadas a servicios y expresiones que no son entidades.
NOT_ENTITIES = {'turn_on', 'turn_off', 'toggle', 'set_value', 'select_option', 'trigger', 'reload', 'get_forecasts', 'press', 'lock', 'unlock', 'start', 'cancel'}


def slug(text):
    text = unicodedata.normalize('NFKD', text).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '_', text).strip('_')


def defined():
    out = set()
    for path in sorted((ROOT / 'packages').glob('*.yaml')):
        data = yaml.safe_load(path.read_text(encoding='utf-8')) or {}
        for domain, body in data.items():
            if domain.startswith('input_') or domain in ('script', 'timer', 'counter', 'utility_meter'):
                real = 'sensor' if domain == 'utility_meter' else domain
                out |= {f'{real}.{k}' for k in body}
            elif domain == 'automation':
                out |= {f"automation.{slug(a.get('alias', a.get('id', '')))}" for a in body}
            elif domain == 'template':
                for block in body:
                    for kind in ('sensor', 'binary_sensor'):
                        for item in block.get(kind, []):
                            out.add(item.get('default_entity_id') or f"{kind}.{slug(item['name'])}")
            elif domain in ('sensor', 'binary_sensor', 'sql'):
                for item in body:
                    if 'name' in item:
                        out.add(f"{'sensor' if domain == 'sql' else domain}.{slug(item['name'])}")
    return out


def referenced():
    refs = {}
    for folder in ('packages', 'dashboards'):
        for path in sorted((ROOT / folder).glob('*.yaml')):
            text = '\n'.join(l for l in path.read_text(encoding='utf-8').splitlines() if not l.lstrip().startswith('#'))
            for domain, name in REF.findall(text):
                if name in NOT_ENTITIES or name.endswith('_'):
                    continue
                refs.setdefault(f'{domain}.{name}', set()).add(f'{folder}/{path.name}')
    return refs


def main():
    have, refs = defined(), referenced()
    external = {e: f for e, f in refs.items() if e not in have}
    print(f'definidas: {len(have)} · referenciadas: {len(refs)} · externas: {len(external)}')
    if '--list' in sys.argv:
        for entity in sorted(external):
            print(f'  {entity}  <- {", ".join(sorted(external[entity]))}')
    declared = set(yaml.safe_load((ROOT / 'examples' / 'external-entities.yaml').read_text(encoding='utf-8')))
    missing = sorted(set(external) - declared)
    for entity in missing:
        print(f'SIN DEFINIR ni declarar: {entity}  <- {", ".join(sorted(external[entity]))}')
    return 1 if missing else 0


if __name__ == '__main__':
    sys.exit(main())
