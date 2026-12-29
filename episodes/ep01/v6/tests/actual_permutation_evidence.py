"""Validate the output of independent full free-order browser sessions.
This reads only evidence, not gameplay. It does not replace browser runs or
require that an earlier build's pass be inherited by later source changes.
"""
import gzip, json, math
from pathlib import Path
from itertools import permutations
ORDERS = tuple(''.join(x) for x in permutations('123'))

def read(path):
    path=Path(path)
    return json.loads(gzip.decompress(path.read_bytes()) if path.suffix=='.gz' else path.read_bytes())

def assess(d):
    order = d.get('order')
    checks={}
    cp=d.get('checkpoints',{})
    a=d.get('actions',[])
    samples=d.get('contactSamples',[])
    def rule(key): return cp.get(key,{}).get('rule',{})
    checks['known_order']=order in ORDERS
    checks['real_full_start']=rule('full_start').get('phase')=='prep' and rule('full_start').get('chips')==[False]*3
    checks['scope']=d.get('scope','').startswith('one full-start game, requested free-order permutation and six palms; no director or state injection')
    checks['one_clock']=bool(a) and all(x<=y+1e-7 for x,y in zip(
        [x['t'] for x in a if isinstance(x.get('t'),(int,float))],
        [x['t'] for x in a if isinstance(x.get('t'),(int,float))][1:]))
    checks['three_ordered_steps']=order in ORDERS and all(rule(f'permutation_step_{i}').get('chips')==[str(j) in order[:i] for j in range(1,4)] for i in range(1,4))
    end=rule('six_actual_palms')
    checks['actual_stop']=end.get('phase')=='success' and end.get('chips')==[True]*3 and end.get('keyInserted') and end.get('palmCount')==6 and 0<end.get('elapsed',math.inf)<=1800
    slot=[x for x in a if 'physicalSlot' in x]
    seen=list(dict.fromkeys(str(x['physicalSlot']) for x in slot))
    checks['real_slot_geometry']=len(slot)>=3 and ''.join(seen)==order and all(math.dist((x['world'][0],x['world'][2]),x['anchor'])<.0008 and abs(x['world'][1]-x['y'])<.0008 for x in slot)
    k=next((x['actualKeyTip'] for x in a if 'actualKeyTip' in x),None)
    checks['real_key_geometry']=bool(k and math.dist(k['tip'],k['target'])<.0008 and abs(k['yaw']+math.pi/2)<.01)
    hands=[abs(h['error']) for row in samples for h in row.get('hands',[]) if isinstance(h.get('error'),(float,int))]
    gaps=[x['minGap'] for x in a if 'tick' in x and isinstance(x.get('minGap'),(float,int)) and x['minGap']>=0]
    checks['sampled_contact_and_collision']=bool(hands and gaps) and max(hands)<=.002001 and min(gaps)>=.0259
    resources=[s.get('resource',{}).get('ok') for s in cp.values() if 'resource' in s]
    checks['resources']=bool(resources) and all(resources) and all(not x.get('resourceFailures') for x in a if 'tick' in x)
    checks['no_failure_or_page_error']=not d.get('pageErrors') and 'failure' not in cp
    proof=next((x['actualDefaultCatAndGrade'] for x in a if 'actualDefaultCatAndGrade' in x),{})
    checks['actual_shortcoat_loaded']=proof.get('morph',{}).get('protectedSkinUnchanged') is True
    # Do not use director-only or near-paw proxy proof: require actual same-game states recorded.
    checks['real_exact_paw_stages']=all(x in cp for x in ('third_exact_press','third_exact_half','third_exact_clear'))
    return {'order':order,'validated':all(checks.values()),'checks':checks,'terminalSeconds':end.get('elapsed'),'actions':len(a),'sampledMaxHandGapM':max(hands,default=None),'sampledMinActorGapM':min(gaps,default=None)}

if __name__=='__main__':
    import sys
    print(json.dumps([assess(read(p)) for p in sys.argv[1:]],ensure_ascii=False,indent=2))
