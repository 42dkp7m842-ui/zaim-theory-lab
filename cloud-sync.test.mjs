import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {mergeLearning} from './sync-merge.mjs';

const uid='mSfrjoVothZeXox5dvUahlMR5Q42';
const original=readFileSync(new URL('./cloud-sync.mjs',import.meta.url),'utf8');
const source=original.replace(/^import .*?;\n/,'').replace('export function capacityWarning','function capacityWarning')
 .replace(/await Promise\.all\(\[import\(base.*?\]\)/,'[firebase,firebase,firebase]');
const settle=()=>new Promise(resolve=>setImmediate(resolve));
async function device(cloud,local,cache=new Map()){
 const elements=[],events={};
 let reloads=0,fail=false,calls=0,persistence='',safe=false,now=Date.now();
 class Clock extends Date{static now(){return now;}}
 const timers={};
 const app={scope:'uscpa',read:()=>structuredClone(local),validate:value=>!!value?.state,
    backup:()=>structuredClone(local),apply:value=>Object.assign(local,structuredClone(value)),restore:value=>Object.assign(local,value)};
 const sdk={initializeApp:()=>({}),getAuth:()=>({authStateReady:async()=>{},currentUser:{uid}}),getFirestore:()=>({}),
    setPersistence:async(a,v)=>{persistence=v;},browserLocalPersistence:'local',signInWithEmailAndPassword:async()=>({user:{uid}}),
    doc:(_, ...path)=>path.join('/'),serverTimestamp:()=>1,
    getDocFromServer:async path=>({exists:()=>cloud.has(path),data:()=>cloud.get(path)}),
    runTransaction:async(_,fn)=>{calls++;if(fail)throw Object.assign(Error('quota'),{code:'resource-exhausted'});
      const writes=new Map(),result=await fn({get:async path=>({exists:()=>cloud.has(path),data:()=>cloud.get(path)}),
        set:(k,v)=>writes.set(k,v),delete:k=>writes.set(k,null)});
      for(const [key,value] of writes)value===null?cloud.delete(key):cloud.set(key,value);
      return result;
    }};
 const doc={visibilityState:'visible',activeElement:null,head:{append(){}},body:{append(){},children:[]},
    addEventListener:(k,fn)=>events['document:'+k]=fn,
    querySelector:selector=>safe&&selector.includes('[data-nav="progress"]')?{}:null,
    createElement:tag=>{const el={tag,style:{cssText:''},append(){},remove(){},querySelectorAll:()=>[],setAttribute(){},addEventListener:(name,fn)=>{el[name]=fn;}};elements.push(el);return el;}};
 const indexedDB={open(){const req={result:{close(){},transaction(){const tx={objectStore(){return {
   put:(v,k)=>{cache.set(k,structuredClone(v));queueMicrotask(()=>tx.oncomplete());return {};},
   get:k=>{const read={result:cache.get(k)};queueMicrotask(()=>{read.onsuccess();tx.oncomplete();});return read;}
 };}};return tx;}}};queueMicrotask(()=>req.onsuccess());return req;}};
 const navigator={onLine:true};
 const ctx=vm.createContext({firebase:sdk,mergeLearning,navigator,window:{LearningSyncAdapter:app,addEventListener:(k,fn)=>events[k]=fn},
   document:doc,Date:Clock,crypto:{randomUUID},location:{reload:()=>reloads++},indexedDB,TextEncoder,confirm:()=>true,
   setInterval(fn,ms){timers[ms]=fn;}});
 vm.runInContext(source,ctx);await settle();
 const click=async label=>{await elements.find(el=>el.tag==='button'&&el.textContent===label).click();await settle();};
 const login=async()=>{for(const el of elements.filter(e=>['email','password'].includes(e.type)))el.value='test';await click('接続・ログイン');};
 return {local,navigator,click,login,cache,events,doc,advance:ms=>{now+=ms;},safe:v=>{safe=v;},tick:async ms=>{timers[ms]();await settle();},get calls(){return calls;},get reloads(){return reloads;},get persistence(){return persistence;},
  failQuota:()=>{fail=true;},status:()=>elements.find(el=>el.tag==='p').textContent,threshold:(v,l)=>ctx.capacityWarning(v,l)};
}
test('first sync, explicit import, saved session, and automatic reverse delivery',async()=>{
 const cloud=new Map(),a=await device(cloud,{state:{count:3}});
 await a.login();assert.equal(a.persistence,'local');await a.click('同期を開始／今すぐ同期');
 const b=await device(cloud,{state:{count:0}});await b.login();await b.click('同期を開始／今すぐ同期');
 assert.equal(b.local.state.count,0);await b.click('クラウドの変更を取り込む');assert.equal(b.local.state.count,3);
 const resumed=await device(cloud,b.local,b.cache);b.local.state.count=4;await resumed.click('同期を開始／今すぐ同期');
 const received=await device(cloud,a.local,a.cache);assert.equal(a.local.state.count,4);assert.equal(received.reloads,1);
});
test('offline and exhausted quota preserve local changes and cloud revision',async()=>{
 const cloud=new Map(),a=await device(cloud,{state:{count:3}});await a.login();await a.click('同期を開始／今すぐ同期');
 const before=JSON.stringify([...cloud]);a.navigator.onLine=false;a.local.state.count=5;const calls=a.calls;
 await a.click('同期を開始／今すぐ同期');assert.equal(a.calls,calls);
 a.navigator.onLine=true;a.failQuota();await a.click('同期を開始／今すぐ同期');assert.match(a.status(),/無料枠/);
 assert.equal(JSON.stringify([...cloud]),before);assert.equal(a.local.state.count,5);
 assert.deepEqual([69,70,89,90].map(n=>a.threshold(n,100)),['','70％以上','70％以上','90％以上']);
});

test('study is not interrupted; a pending remote update is automatically rechecked and applied at a safe screen',async()=>{
 const cloud=new Map(),a=await device(cloud,{state:{count:3}});
 await a.login();await a.click('同期を開始／今すぐ同期');
 const b=await device(cloud,{state:{count:3}});await b.login();await b.click('同期を開始／今すぐ同期');
 b.events.pointerdown();a.local.state.count=4;await a.click('同期を開始／今すぐ同期');
 b.advance(46000);await b.tick(45000);
 assert.equal(b.local.state.count,3);assert.equal(b.reloads,0);assert.match(b.status(),/自動反映/);
 b.safe(true);b.doc.activeElement={matches:()=>true};b.advance(6000);await b.tick(2500);
 assert.equal(b.reloads,0);
 b.doc.activeElement=null;await b.tick(2500);
 assert.equal(b.local.state.count,4);assert.equal(b.reloads,1);
});
test('changed data is sent without pressing sync and unchanged data does not trigger dirty traffic',async()=>{
 const cloud=new Map(),a=await device(cloud,{state:{count:3}});
 await a.login();await a.click('同期を開始／今すぐ同期');
 const calls=a.calls;a.advance(10000);await a.tick(10000);assert.equal(a.calls,calls);
 a.local.state.count=8;a.advance(10000);await a.tick(10000);
 assert.equal(a.calls,calls+1);assert.match(a.status(),/同期済み/);
 const b=await device(cloud,{state:{count:8}});await b.login();await b.click('同期を開始／今すぐ同期');
 assert.equal(b.local.state.count,8);
});
test('simultaneous conflicting changes remain untouched until manual review',async()=>{
 const cloud=new Map(),a=await device(cloud,{state:{count:3}});
 await a.login();await a.click('同期を開始／今すぐ同期');
 const b=await device(cloud,{state:{count:3}});await b.login();await b.click('同期を開始／今すぐ同期');
 a.local.state.count=4;await a.click('同期を開始／今すぐ同期');
 b.local.state.count=5;b.safe(true);b.advance(46000);await b.tick(45000);
 assert.match(b.status(),/同時変更/);assert.equal(b.local.state.count,5);assert.equal(b.reloads,0);
 const calls=b.calls;b.advance(46000);await b.tick(45000);assert.equal(b.calls,calls);
});
