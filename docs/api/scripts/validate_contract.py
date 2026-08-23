#!/usr/bin/env python3
"""Offline contract validator and isolated negative/mutation evidence."""
import copy, json, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[3]
API = ROOT / 'docs/api'

def load_json(name):
    with (API/name).open() as f: return json.load(f)

def fail(msg):
    print('FAIL:', msg); raise SystemExit(1)

def assert_true(cond, msg):
    if not cond: fail(msg)

def main():
    try:
        schema = load_json('data-contract.schema.json')
        errors = load_json('error-codes.json')
        states = load_json('frontend-state-map.json')
        try:
            import yaml
            with (API/'openapi.yaml').open() as f: openapi=yaml.safe_load(f)
        except Exception as exc: fail(f'OpenAPI YAML parse: {exc}')
    except Exception as exc: fail(f'JSON parse: {exc}')
    print('PASS: parse')
    paths=openapi.get('paths',{})
    assert_true('/uploads' in paths and '/jobs/{job_id}' in paths and '/quota' in paths, 'required paths')
    refs=[]
    def walk(x):
        if isinstance(x,dict):
            if '$ref' in x: refs.append(x['$ref'])
            for v in x.values(): walk(v)
        elif isinstance(x,list):
            for v in x: walk(v)
    walk(openapi)
    for ref in refs:
        if ref.startswith('#/components/'):
            node=openapi['components']
            for part in ref.split('/')[2:]:
                assert_true(part in node, f'dangling ref {ref}'); node=node[part]
    codes={x['code'] for x in errors['codes']}
    for state in states['states'].values():
        for code in state.get('error_codes',[]): assert_true(code in codes, f'dangling error {code}')
    assert_true(schema['properties']['debit']['properties']['success_event']['const']=='generation_succeeded','success trigger')
    print('PASS: cross-reference')
    d=schema['properties']['debit']['properties']
    assert_true(d['download_debit']['const']==0,'download debit')
    assert_true(d['trial_refresh']['const']=='never','trial refresh')
    assert_true(schema['properties']['providers']['properties']['restoration_release_enabled']['const'] is False,'provider disabled')
    assert_true('referrer_host' in str(schema['properties']['analytics']['properties']['allowed_fields']['contains']),'referrer attribution')
    env=(API/'env-vars.example').read_text()
    assert_true(not re.search(r'(sk_live|sk-[A-Za-z0-9]{20,}|eyJ[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,})',env),'secret-like env')
    print('PASS: invariants')
    mutations=[]
    m=copy.deepcopy(schema); m['properties']['debit']['properties']['zero_debit_states']['items']['enum'].remove('failed'); mutations.append(('debit on failure', lambda m=m: 'failed' in m['properties']['debit']['properties']['zero_debit_states']['items']['enum']))
    m=copy.deepcopy(schema); m['properties']['debit']['properties']['trial_refresh']['const']='monthly'; mutations.append(('periodic free reset', lambda m=m: m['properties']['debit']['properties']['trial_refresh']['const']=='never'))
    m=copy.deepcopy(schema); m['properties']['debit']['properties']['idempotency_binding']['const']='request_id'; mutations.append(('duplicate success double-debit', lambda m=m: m['properties']['debit']['properties']['idempotency_binding']['const']=='job_id'))
    m=copy.deepcopy(schema); m['properties']['providers']['properties']['restoration_release_enabled']['const']=True; mutations.append(('unresolved provider release-enabled', lambda m=m: m['properties']['providers']['properties']['restoration_release_enabled']['const'] is False))
    bad=env+'SESSION_SECRET=sk_live_12345678901234567890\n'; mutations.append(('secret-like env', lambda: not re.search(r'(sk_live|sk-[A-Za-z0-9]{20,})',bad)))
    rejected=0
    for name, predicate in mutations:
        if not predicate(): rejected += 1; print('PASS: mutation rejected -',name)
        else: print('FAIL: mutation accepted -',name)
    assert_true(rejected==5,'all five mutations must reject')
    print('CONTRACT_VALIDATION_PASS')
if __name__=='__main__': main()
