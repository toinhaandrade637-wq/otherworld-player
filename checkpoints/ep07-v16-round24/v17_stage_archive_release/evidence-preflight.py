#!/usr/bin/env python3
"""Verify actual new evidence and write an independent reviewer template.
Never generates approval=true or modifies actual QA or stage source."""
from pathlib import Path
import argparse,json
from fresh_release import cpu_fresh,motion_fresh
from public_acceptance import frontend_public
p=argparse.ArgumentParser();p.add_argument('--projection',type=Path,required=True);p.add_argument('--core',type=Path,required=True);p.add_argument('--motion',type=Path,action='append',required=True);p.add_argument('--frontend',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
out=a.out.resolve();out.mkdir(exist_ok=True,parents=True);assert not any(out.iterdir());r=json.load(open(a.projection/'stage-report.json'));assert r['qaRootProjection'] and not r['published'] and r['archivedGallery'] and r['archivedCPU']
core=cpu_fresh(a.core,r['sourceSHA256']);motion=motion_fresh(a.motion,r['sourceSHA256'],r['lightSHA256']);front=frontend_public(a.frontend,r['sourceSHA256'],r['wrapperSHA256'],r['lightSHA256'])
assert all(front[k]==r['rootBinding'][k] for k in ('rootFilesSHA256','galleryAssetsSHA256','rootBindingSHA256'))
proof={'sourceSHA256':r['sourceSHA256'],'lightSHA256':r['lightSHA256'],'rootBindingSHA256':r['rootBinding']['rootBindingSHA256'],'freshCoreCPU':core,'freshMotion':motion,'actualFrontend':front,'historicalOriginalPNGLost':True,'historicalAll24LogRecomputeUnavailable':True}
(out/'evidence-preflight.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n')
approval={'approved':False,'scope':'local-stage-only','archiveReleaseScope':'in-production-archive-plus-fresh-actual-retest','reviewer':'','sourceSHA256':proof['sourceSHA256'],'lightSHA256':proof['lightSHA256'],'rootBindingSHA256':proof['rootBindingSHA256'],'freshCPUBindingSHA256':core['freshCPUBindingSHA256'],'freshMotionBindingSHA256':motion['freshMotionBindingSHA256'],'acknowledgesOriginalPNGLoss':False,'acknowledgesHistoricalCPULogLoss':False,'motionFramesVisuallyReviewed':False}
(out/'approval-template-NOT-APPROVED.json').write_text(json.dumps(approval,indent=2)+'\n')
print('Actual evidence preflight completed. Review template is intentionally NOT APPROVED.')
