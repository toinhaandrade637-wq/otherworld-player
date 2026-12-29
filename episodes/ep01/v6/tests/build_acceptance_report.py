"""Build an evidence-driven EP01 gate summary. A fixture, render, or partial
run can never mark the full game / formal acceptance as passed.
Run from anywhere; optional --game lets the ongoing actual browser proof
be checked without changing game state. Visual judgement remains explicit.
"""
import argparse,json,math,gzip
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];E=ROOT/'evidence'
ap=argparse.ArgumentParser()
ap.add_argument('--game',type=Path,default=E/'continuous-full/continuous-three-final-proof.json.gz')
ap.add_argument('--output',type=Path,default=E/'acceptance-status.json')
a=ap.parse_args()
def load(p):
 try:
  if p.suffix=='.gz':return json.loads(gzip.decompress(p.read_bytes()).decode())
  if not p.exists() and p.with_suffix(p.suffix+'.gz').is_file():return json.loads(gzip.decompress(p.with_suffix(p.suffix+'.gz').read_bytes()).decode())
  return json.loads(p.read_text())
 except(FileNotFoundError,json.JSONDecodeError):return {}
def get(p,*keys,default=None):
 for k in keys:
  if not isinstance(p,dict) or k not in p:return default
  p=p[k]
 return p
def gate(id,title,status,measured,requirement,evidence):
 return dict(id=id,title=title,status=status,measured=measured,requirement=requirement,evidence=evidence)
def yes(x):return 'passed' if x else 'not_passed'
doors=load(E/'closed-door-and-seat/ep01-world5-static-proof.json') or load(E/'entry-door/ep01-entry3-static-proof.json')
walk=load(E/'closed-door-and-seat/live-portal-proof.json') or load(E/'entry-door/walk-ui-proof.json')
whole=load(E/'whole-room/integrated-proof.json')
micro=load(E/'micro-contact/ab-proof.json')
game=load(a.game)
cp=game.get('checkpoints',{});actions=game.get('actions',[]);samples=game.get('contactSamples',[])
def rule(k):return cp.get(k,{}).get('rule',{})
r0=rule('full_start');first=rule('first_actual_slot');second=rule('second_actual_slot');third=rule('third_actual_slot');end=rule('six_actual_palms')
ticks=[x for x in actions if 'tick' in x and isinstance(x.get('t'),(int,float))]
times=[x['t'] for x in actions if isinstance(x.get('t'),(int,float))]
resources=[p.get('resource',{}).get('ok') for p in cp.values() if isinstance(p,dict) and 'resource' in p]
slot_flags=[first.get('chips')==[True,False,False],second.get('chips')==[True,True,False],third.get('chips')==[True,True,True]]
sole_game_ok=bool(game and r0.get('phase')=='prep' and r0.get('chips')==[False]*3 and all(slot_flags)
 and end.get('phase')=='success' and end.get('keyInserted') and end.get('palmCount')==6 and end.get('elapsed',math.inf)<=1800
 and len(times)>1 and all(x<=y+1e-7 for x,y in zip(times,times[1:])) and resources and all(resources)
 and not game.get('pageErrors') and not cp.get('failure'))
route_min=min([x['minGap'] for x in ticks if isinstance(x.get('minGap'),(int,float)) and x['minGap']>=0] or [0])
contacts=[abs(h['error']) for s in samples for h in s.get('hands',[]) if isinstance(h.get('error'),(int,float))]
slotproof=[x for x in actions if x.get('physicalSlot')]
keyproof=next((x['actualKeyTip'] for x in actions if 'actualKeyTip' in x),None)
slots_phys_ok=len(slotproof)==3 and [x['physicalSlot'] for x in slotproof]==[1,2,3] and all(math.dist([x['world'][0],x['world'][2]],x['anchor'])<.0008 and abs(x['world'][1]-x['y'])<.0008 for x in slotproof)
key_phys_ok=bool(keyproof and math.dist(keyproof['tip'],keyproof['target'])<.0008 and abs(keyproof['yaw']+math.pi/2)<.01)
sole_game_ok=sole_game_ok and slots_phys_ok and key_phys_ok and bool(contacts) and max(contacts)<=.002001 and route_min>=.0259
gates=[]
gates.append(gate('entry','门原址、实体门洞与入口净空',('passed' if get(walk,'entryDoorWalk','defaultClosed',default=False) and get(walk,'entryDoorWalk','restoredClosed',default=False) and doors.get('doorCenter')==[7.932,0,3.6] and doors.get('strictMinWidth',0)>=1.35 and doors.get('clearHeight',0)>=2.2 and not get(doors,'path','failures',default=[1]) and not get(doors,'robotAudit','failures',default=[1]) and get(walk,'entryDoorWalk','clockUnchanged',default=False) and len(get(walk,'entryDoorWalk','closedRay','sight',default=[]))==8 and all(x=='eastDoorSplitMotif' for x in get(walk,'entryDoorWalk','closedRay','sight',default=[])) and .42<get(walk,'orangeChairSeat','seatHeight',default=0)<.49 and not get(walk,'orangeChairSeat','hipBlocked',default=[1]) and not get(walk,'orangeChairSeat','footBlocked',default=[1]) else 'partial'),{'entry':doors.get('metrics'),'widthM':doors.get('strictMinWidth'),'sweepClearanceM':doors.get('minimumSweepDistance'),'actualPortalWalkM':get(walk,'entryDoorWalk','length'),'actualClosedMotif':get(walk,'entryDoorWalk','closedRay'),'actualSeat':walk.get('orangeChairSeat')},'原中心不动；闭合原图案完整、默认关；实际开门核对门洞/扫掠，橙椅真实可坐且不挡门','evidence/closed-door-and-seat'))
gates.append(gate('walk','整屋真实观察动线',yes(len(whole.get('stations',[]))>=19 and get(whole,'walk','walkLength',default=0)>40 and get(whole,'live','preservesLive',default=False) and not whole.get('errors') and walk.get('routeButtonEntryExit') and not walk.get('errors')),{'stations':len(whole.get('stations',[])),'routeM':get(whole,'walk','walkLength'),'portalInputs':len(walk.get('motions',[])),'observedClockStep':whole.get('actorCamera')},'真实机位、全屋路径、人高与3cm碰撞、不改变游戏状态','evidence/whole-room/integrated-proof.json'))
# Actual R7 human input / moving door proof, independent of old room path.
door_dynamic=load(E/'round7-candidate/door-real-input/door-real-input-proof.json')
door_milestones={m['name']:m['value'] for m in door_dynamic.get('milestones',[])}
door_ok=(door_dynamic.get('status')=='PASS' and not door_dynamic.get('errors') and door_dynamic.get('clockAndRuleUnchanged') and get(door_milestones,'closed-real-mesh','state','degrees')==0 and get(door_milestones,'actual-opened-leaves','state','degrees')==92 and get(door_milestones,'actual-closed-again','state','degrees')==0 and get(door_milestones,'actual-foyer-depth','p',default=None) is not None)
gates.append(gate('door-dynamic','原蛇纹、真实门扫掠与人高开闭',yes(door_ok) if door_dynamic else 'pending',{'actualHumanInputVerified':bool(door_ok),'actualFoyer':get(door_milestones,'actual-foyer-depth','p'),'clockUnchanged':door_dynamic.get('clockAndRuleUnchanged'),'note':'真实输入穿门返闭已验；全站位UI及目标GPU仍有独立门槛；前厅负clearance是室内边界旧诊断'},'真实关闭挡人、扫掠拒绝、退让开门、真实键鼠前厅和返回关门，同原徽与原时钟','evidence/round7-candidate/door-real-input/door-real-input-proof.json'))
gates.append(gate('software-performance','实际目标设备交互性能','pending',{'softwareInputVerified':bool(walk),'windowsGpuVerified':False},'需目标Windows/GPU实际连续键鼠帧率和输入延迟，不用软件浏览器一次按钮测试代替','evidence/entry-door/walk-ui-proof.json'))
gates.append(gate('props','实物构造与微距接触材质','partial',{'sameCameraAB':len(micro) if isinstance(micro,list) else 0,'materialClasses':whole.get('materialCount'),'knownRemaining':'玻璃实反射、布面手部穿透、橙椅真实坐姿、门纹及完整参考审查'},'材料符合实物逻辑，所有光路真实，曝光/反射与支撑真实；不允许靠阴影遮穿模','tests/MICRO_CONTACT_SCOPE.md'))
gates.append(gate('light','灯光与完整画面质感','partial',{'knownDefect':'面积光候选已因错误粉椅遮挡拒绝，当前仍未达照片/影视级'},'同机位真实A/B、真实阴影与反射、视觉细节逐件对照参考，人工复审所有异常','tests/LIGHTING_CANDIDATE_REVIEW.md'))
gates.append(gate('actors','六人物动线与剧本物证','partial',{'knownRemaining':'导演双鞋手锚、脚背截鞋、不同朝向猫初始压芯、深色传统狸花短毛及布面手穿透'},'关键每一物件归属可追溯，真实手掌毫米接触，真实脚底/体碰撞及原剧本物证','tests/ROUND3_ENTRY_AND_PHYSICS.md'))
gates.append(gate('canonical','一次真实起跑三芯至六掌',yes(sole_game_ok) if end else 'in_progress',{'slots':[first.get('elapsed'),second.get('elapsed'),third.get('elapsed')],'slotBits':[first.get('chips'),second.get('chips'),third.get('chips')],'terminalSeconds':end.get('elapsed'),'palmCount':end.get('palmCount'),'maxSampledPalmErrorM':max(contacts) if contacts else None,'minSampledActorGapM':route_min,'actions':len(actions),'contactSamples':len(samples),'noPageErrors':not game.get('pageErrors'),'physicalSlots':slotproof,'physicalKey':keyproof},'一次真实起跑，无重置/赠芯/导演或注入，三个真实槽、钥与六本人掌，1800秒内；同一资源连续','evidence/continuous-full/continuous-three-final-proof.json.gz'))
# Each result belongs only to its frozen source manifest, never an
# automatic pass for a different visual/game build.
from actual_permutation_evidence import assess as assess_order, read as read_order
orders=[]
for proof_path in sorted((E/'free-orders').glob('*/actual-order-*-proof.json.gz')):
 try:
  result=assess_order(read_order(proof_path))
  manifest=load(proof_path.parent/'frozen-source-manifest.json')
  result['sourceManifestPresent']=bool(manifest)
  if result['validated'] and manifest:orders.append(result)
 except (ValueError,KeyError,TypeError, OSError):continue
historic=(['123'] if sole_game_ok else [])+[a['order'] for a in orders]
gates.append(gate('free-orders','全部六种实际自由取芯顺序','partial',{'controllerPreflight':6,'historicalActualFullPermutations':sorted(set(historic)),'actualRuns':orders,'note':'不同frozen源的真实验收不继承给新候选；当前正式六序须在最终一致源上复核，控制器预飞与分场夹具不算真实局'},'123/132/213/231/312/321分别真实完成，不能把夹具算验收','evidence/free-orders'))
# Current integration must pass separate ownership/geometry/visual gates.
matrix=load(E/'free-orders/six-actual-permutations-versioned-matrix.json')
door8=load(E/'round8-door-candidate/v4-actual-webgl-proof.json.gz')
materials8=load(E/'round8-material-candidate/actual-grade56-567-webgl-proof.json.gz')
mechanics8=load(E/'round8-mechanics/scope.json')
gates.append(gate('r8-object-lifecycle','道具全流转与实时实体所有权','partial',{'historicalVersionedRuns':len(matrix.get('rows',[])),'independentLocalMechanicsEvidence':bool(mechanics8),'unresolved':['软布重抓及长度约束','真实归鞋全身与衣物','导演拾取支撑姿态','统一源完整六序道具网格覆盖']},'每件使用道具初始→掌触拾取/交接→支撑和载运→合法使用/释放→最终实际落点，人物手脚身体无违规穿透与瞬移，唯一可见实体及真实所有权','tests/R8_FULL_QUALITY_GATE.md'))
gates.append(gate('r8-combined-visual','统一当前源实际整屋质感和物理动线','partial',{'doorV4TechnicalEvidence':door8.get('status'),'materialABTechnicalEvidence':materials8.get('status'),'note':'独立真实A/B不是当前全部组合通过；织物摩尔纹候选拒绝，隐藏承重铰接、实鞋归还、猫全动画、实际指针和目标设备待复验'},'最终一致源全屋真实自主步行及材质实景核验、近景可审查、零关键错误、用户满意','tests/R8_FULL_QUALITY_GATE.md'))
ui8=load(E/'round8-ui-candidate/actual-after-fix-proof.json.gz')
gates.append(gate('r8-ui-candidate','真实点地行走、按键和不同窗口独立复验',yes(ui8.get('status')=='PASS' and not ui8.get('errors')) if ui8 else 'pending',{'candidate':ui8.get('candidate'),'sourceManifestSHA256':ui8.get('sourceManifestSHA256'),'scope':'isolated current R8 UI candidate, not later final source matrix'},'真实前3地面点/物理轴阻挡/同局第4点击行走/障碍恢复；普通RAF真实键鼠、松键停止及可见UI入口/退出，800×450、1280×720、390×844','evidence/round8-ui-candidate/actual-after-fix-proof.json.gz'))
v4ui=load(E/'round8-door-candidate/actual-portal/door-real-input-proof.json')
v4gallery=load(E/'round8-default-real/21-station-versioned-proof.json')
gates.append(gate('r8-door-input','当前V4真实门实体键鼠开闭与前厅返程',yes(v4ui.get('status')=='PASS' and v4ui.get('clockAndRuleUnchanged') and not v4ui.get('errors')) if v4ui else 'pending',{'actualMilestones':len(v4ui.get('milestones',[])),'note':'当前整合候选单项真实输入；初次仅等待lastStop而超时，实际前向体积探针及持续W主轴停止复跑通过'},'实体关门挡人、扫掠拒绝、开门后实际键鼠前厅纵深往返、关闭后同UUID与射线及主钟复核','evidence/round8-door-candidate/actual-portal/door-real-input-proof.json'))
gates.append(gate('r8-gallery','当前默认21真实机位分批实际图','partial',{'actualStationCount':v4gallery.get('completeStationCount',0),'scope':v4gallery.get('scope')},'同实际场景、统一候选源并区分分批证据；目标设备连续运行性能、人工视觉及全部实体还需最终验收','evidence/round8-default-real/21-station-versioned-proof.json'))
out={'scope':'evidence checklist, not visual acceptance score','formalAcceptance':'not_ready' if any(x['status']!='passed' for x in gates) else 'review_required','explanation':'必须全部重要门槛通过且人工视觉审查满意，不能以部分通过的平均分替代。','gates':gates}
a.output.parent.mkdir(parents=True,exist_ok=True)
a.output.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(out,ensure_ascii=False,indent=2))
