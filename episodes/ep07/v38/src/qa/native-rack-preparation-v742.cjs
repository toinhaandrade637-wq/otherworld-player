#!/usr/bin/env node
/* Static contract QA for the formal six-key preparation stage. */
const assert=require('node:assert/strict'),fs=require('node:fs');
const main=fs.readFileSync(require('node:path').join(__dirname,'..','main.js'),'utf8');
const html=fs.readFileSync(require('node:path').join(__dirname,'..','..','index.html'),'utf8');
const custody=fs.readFileSync(require('node:path').join(__dirname,'..','formal-custody-v742.js'),'utf8');
const ledger=fs.readFileSync(require('node:path').join(__dirname,'..','native-key-ledger-v42.js'),'utf8');
const transfer=fs.readFileSync(require('node:path').join(__dirname,'..','native-key-transfer-v742.js'),'utf8');
for(const needle of [
  "startFormalNativePreparation()",
  "EP07ShipWaterSwap?.createSubset",
  "queue:EP07Game.PAIRS.map",
  "formalCustody.nativeIssue",
  "formalCustody.nativeStep",
  "nativeKeyRackStatus",
  "formalNativePreparation=()=>",
  "nativeRackGripHomeWorld",
  "const lift=p.issued"
])assert(main.includes(needle),`main missing ${needle}`);
for(const needle of ['native-key-ledger-v42.js','key-custody-limb-v40.js','native-key-rack-v45.js','native-key-transfer-v742.js'])assert(html.includes(needle),`index missing ${needle}`);
for(const needle of ['startTransit','seat','advance','present','receive','rollback'])assert(custody.includes(needle),`custody missing ${needle}`);
for(const needle of ['rack.begin','rack.sample','ledger.begin','ledger.receive','shuttle.finishNative','ledger.returned'])assert(transfer.includes(needle),`transfer missing ${needle}`);
assert(/queue:EP07Game\.PAIRS\.map\(\(p,i\)=>\(\{id:'K'\+\(i\+1\)/.test(main),'six-key queue is not canonical pair order');
assert(!/key\.clone\(|clone\(key/.test(transfer),'native transfer must not clone source key');
console.log('native-rack-preparation-v742 QA passed');
