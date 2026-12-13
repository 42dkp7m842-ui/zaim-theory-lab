import {mergeLearning} from './sync-merge.mjs';
const firebaseConfig = {
 apiKey: 'AIzaSyAEsP_gIHzvL_IlalGgobI6PrMS-DHB__g',
 authDomain: 'learning-lab-sync.firebaseapp.com',
 projectId: 'learning-lab-sync',
 appId: '1:540438162675:web:46781e2b6226ddcde7db86'
};
const ownerUid='mSfrjoVothZeXox5dvUahlMR5Q42';
const syncLimit=3*1024*1024;
export function capacityWarning(bytes,limit){
 if(bytes>=limit*.9)return '90％以上';
 if(bytes>=limit*.7)return '70％以上';
 return '';
}
const adapters = window.LearningSyncAdapter;
if(adapters) start(adapters);
function start(adapter){
const root = document.createElement('details');
root.style.cssText='margin:16px auto;padding:12px;max-width:720px;border:1px solid currentColor;border-radius:12px;position:relative';
const summary = document.createElement('summary');summary.textContent='端末間の同期・バックアップ';root.append(summary);
const panel = document.createElement('div');panel.style.cssText='display:grid;gap:8px;margin-top:12px';root.append(panel);
const add=(tag,text)=>{const el=document.createElement(tag);el.textContent=text||'';panel.append(el);return el;};
const status=add('p','未接続：端末内保存を継続しています。');
const usage=add('small','使用量は同期データの概算。正確な無料枠はFirebase Consoleで確認してください。');
const projectUsage=add('small');
let lastUsageCheck=0;
async function refreshUsage(){
 if(!user||Date.now()-lastUsageCheck<3600000)return;
 lastUsageCheck=Date.now();
 const summaries=await Promise.all(['uscpa','english','fluency','theory'].map(scope=>
   sdk.getDocFromServer(sdk.doc(firestore,'users',user.uid,'learningApps',scope))));
 const used=summaries.reduce((sum,doc)=>sum+(doc.exists()?doc.data().bytes:0),0);
 const limit=1024**3;
 const warn=capacityWarning(used,limit);
 projectUsage.textContent='4アプリの同期本文の合計 '+(used/1024/1024).toFixed(2)+' MiB / 無料保存枠 1 GiB（概算。インデックス等を除く）'+(warn?'。容量警告：'+warn:'');
 if(warn)root.open=true;
}
const email=add('input');email.type='email';email.placeholder='メールアドレス';email.autocomplete='username';
const password=add('input');password.type='password';password.placeholder='パスワード';password.autocomplete='current-password';
const button=(label,fn)=>{const b=add('button',label);b.type='button';b.addEventListener('click',()=>Promise.resolve().then(fn).catch(showError));return b;};
const connect=button('接続・ログイン',login);
const syncButton=button('同期を開始／今すぐ同期',()=>{if(busy)return;pending=null;return sync(true);});
const applyButton=button('クラウドの変更を取り込む',()=>applyPending(false));
applyButton.hidden=true;
const backupButton=button('端末バックアップを保存',downloadBackup);
const restoreInput=add('input');restoreInput.type='file';restoreInput.accept='.json,application/json';restoreInput.setAttribute('aria-label','端末バックアップのファイル');
button('選択したバックアップを復元',restoreBackup);
const logoutButton=button('同期停止・ログアウト',logout);
const consoleLink=add('a','Firebase Consoleで容量を確認');consoleLink.href='https://console.firebase.google.com/';consoleLink.target='_blank';consoleLink.rel='noopener noreferrer';
// Mount sync UI in stable, padded layout slots; do not put it in a rerendered view.
root.id='learning-sync-panel';
root.style.cssText += ';box-sizing:border-box;width:100%;max-width:none;margin:0 0 16px;padding:14px;background:var(--surface,var(--paper,transparent));border-color:var(--border,var(--line,currentColor));overflow-wrap:anywhere';
summary.style.cssText='cursor:pointer;min-height:44px;display:list-item;padding:10px 0;font-weight:750;line-height:1.5;box-sizing:border-box';
panel.style.minWidth='0';
for(const el of panel.querySelectorAll('button,input')){
 el.style.cssText += ';box-sizing:border-box;min-height:44px;width:100%;min-width:0;max-width:100%;font:inherit;font-size:16px;white-space:normal;padding:10px 12px;border-radius:10px;border:1px solid var(--border,var(--line,currentColor));background:var(--surface,var(--paper,transparent));color:inherit';
}
syncButton.style.fontWeight='750';
syncButton.style.background='var(--accent,var(--blue,currentColor))';
syncButton.style.color='var(--on,var(--sync-on,#102246))';
const layoutByScope={
 uscpa:{anchor:'.layout > #app',nav:'#nav',active:'[data-nav="progress"][aria-current="page"]',padding:'.layout'},
 english:{anchor:'.shell > #app',nav:'.nav',active:'[data-page="settings"].active',padding:'.shell'},
 fluency:{anchor:'main > #view',nav:'main > nav',active:'[data-v="tools"][aria-current="true"]',padding:'main'},
 theory:{anchor:'#main',nav:'#nav',active:'[data-tab="settings"].active',padding:'#main'}
};
const layout=layoutByScope[adapter.scope];
const anchor=layout&&document.querySelector(layout.anchor);
const nav=layout&&document.querySelector(layout.nav);
const style=document.createElement('style');
style.textContent='#learning-sync-panel[hidden],#learning-sync-panel [hidden]{display:none!important} #learning-sync-panel :is(button,input,summary){touch-action:manipulation;scroll-margin-bottom:16px} #learning-sync-panel button:focus-visible,#learning-sync-panel summary:focus-visible{outline:2px solid currentColor;outline-offset:2px}';
if(anchor&&nav){
 if(adapter.scope==='theory'){
  root.style.width='calc(100% - 32px)';
  root.style.maxWidth='818px';
  root.style.margin='20px auto 0';
 }
 if(adapter.scope==='uscpa'){
  syncButton.style.background='var(--blue)';
  syncButton.style.color='var(--surface)';
 }
 if(adapter.scope==='english'){
  syncButton.style.background='var(--accent,#a2e5db)';
  syncButton.style.color='#102a31';
 }
 if(adapter.scope==='theory'){
  syncButton.style.background='var(--soft)';
  syncButton.style.color='var(--ink)';
 }
 style.textContent+=' @media(max-width:900px){'+layout.padding+'{padding-bottom:calc(140px + env(safe-area-inset-bottom, 0px))}html{scroll-padding-bottom:calc(140px + env(safe-area-inset-bottom, 0px))}}';
 anchor.before(root);
 root.open=true;
 let wasVisible;
 const updateVisibility=()=>{
  const visible=!!nav.querySelector(layout.active);
  root.hidden=!visible;
  if(visible&&wasVisible===false)window.scrollTo(0,0);
  wasVisible=visible;
 };
 updateVisibility();
 new MutationObserver(updateVisibility).observe(nav,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-current','class']});
}else{
 root.style.maxWidth='720px';
 root.style.margin='16px auto calc(140px + env(safe-area-inset-bottom, 0px))';
 root.style.width='calc(100% - 32px)';
 document.body.append(root);
}
document.head.append(style);
function loginFields(signedIn){ for(const el of [email,password,connect])el.hidden=signedIn; logoutButton.hidden=!signedIn; }
loginFields(false);
let sdk,auth,firestore,user,active=false,busy=false,pending=null,lastRun=0,config,namespace,epoch=0;
let unsubscribe=null,knownRevision=null,observedRevision=null,attemptedRevision=null;
const headerCheck=document.querySelector('#learning-cloud-check'),headerStatus=document.querySelector('#learning-cloud-status');
const enc=new TextEncoder();
const bytes=x=>enc.encode(JSON.stringify(x)).length;
status.setAttribute('role','status');
status.setAttribute('aria-live','polite');
function updateHeader(){
 if(!headerCheck)return;
 const changed=!!pending||!!observedRevision&&observedRevision!==knownRevision;
 headerCheck.disabled=busy||!!window.__learningSyncReloading;
 headerCheck.dataset.state=busy?'busy':pending?.type==='conflict'?'conflict':changed?'changed':!user||!active?'inactive':status.textContent.startsWith('同期済み')?'synced':'ready';
 headerCheck.textContent=busy?'同期中…':pending?.type==='conflict'?'同期の競合を確認':changed?'クラウド更新あり':'クラウド確認';
 headerCheck.title=status.textContent;
 if(headerStatus)headerStatus.textContent=busy?'同期中…':!user?'未接続':!navigator.onLine?'オフライン':pending?.type==='conflict'?'競合あり':changed?'更新あり':!active?'同期開始待ち':status.textContent.startsWith('同期済み')?'同期済み':'接続済み';
}
function showSyncPanel(){
 const b=document.querySelector(adapter.scope==='uscpa'?'#nav [data-nav="progress"]':'#nav [data-tab="settings"]');
 if(b&&!document.querySelector(layout.active))b.click();
 root.open=true;root.scrollIntoView({block:'start',behavior:'smooth'});
}
async function checkFromHeader(){
 if(busy||window.__learningSyncReloading)return;
 if(document.querySelector('dialog[open],[aria-modal="true"]')||composing||document.activeElement?.matches?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])')){message('入力を完了してから更新してください。');return;}
 showSyncPanel();
 if(!user||!active||pending?.type==='initial'||pending?.type==='conflict')return;
 if(!navigator.onLine){message('オフラインです。接続後に再度同期してください。');return;}
 if(pending?.type==='apply'){await applyPending(false);return;}
 await sync(true);
}
if(headerCheck)headerCheck.addEventListener('click',()=>checkFromHeader().catch(showError));
function stopWatch(){if(unsubscribe)unsubscribe();unsubscribe=null;knownRevision=observedRevision=attemptedRevision=null}
async function watchRemote(){
 if(!headerCheck||!user)return;
 stopWatch();const id=user.uid,e=epoch;
 const baseline=await idb(key()+':baseline');
 if(!user||user.uid!==id||epoch!==e)return;
 knownRevision=baseline?.revision??null;
 const meta=sdk.doc(firestore,'users',id,'learningApps',adapter.scope);
 unsubscribe=sdk.onSnapshot(meta,{includeMetadataChanges:true},snap=>{
  if(epoch!==e||snap.metadata.fromCache||snap.metadata.hasPendingWrites)return;
  observedRevision=snap.exists()?snap.data().revision:null;
  updateHeader();
  if(active&&observedRevision&&observedRevision!==knownRevision&&observedRevision!==attemptedRevision&&!busy&&!pending&&document.visibilityState==='visible'&&Date.now()>=retryAfter){
   attemptedRevision=observedRevision;lastRun=0;auto();
  }
 },()=>{message('更新通知を取得できません。クラウド確認で同期できます。')});
}
const message=s=>{status.textContent=s;applyButton.hidden=!(pending&&['initial','apply'].includes(pending.type));updateHeader();};
const canonical=x=>x===undefined?'~undefined':Array.isArray(x)?'['+x.map(canonical).join(',')+']':x!==null&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
const same=(a,b)=>canonical(a)===canonical(b);
let retryAfter = 0;
let lastCheckedLocal=null;
function showError(e){
 if(e?.code === 'resource-exhausted') retryAfter = Date.now() + 60 * 60 * 1000;
message('同期停止・端末保存は継続：'+(e?.code==='resource-exhausted'?'無料枠または通信上限に達した可能性があります。':(e?.message||String(e))));}
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open('learning-sync-preview-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('private');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
async function idb(key,value,write=false){const db=await openDB();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('private',write?'readwrite':'readonly');const st=tx.objectStore('private');const req=write?st.put(value,key):st.get(key);let result;req.onsuccess=()=>{result=req.result;};tx.oncomplete=()=>resolve(result);tx.onabort=tx.onerror=()=>reject(tx.error||req.error);});}finally{db.close();}}
const key=()=>namespace+':'+adapter.scope;
async function initFirebase(c){
  if(!c||typeof c.projectId!=='string'||typeof c.apiKey!=='string'||typeof c.appId!=='string'||typeof c.authDomain!=='string')throw Error('Firebaseの公開Web設定JSONが必要です。');
  if(sdk&&config.projectId!==c.projectId)throw Error('別プロジェクトに変更する場合は再読み込みしてください。');
  if(!sdk){
    const base='https://www.gstatic.com/firebasejs/12.11.0/';
    const [a,b,d]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
    const app=a.initializeApp(c,'learning-sync-preview');
    auth=b.getAuth(app);firestore=d.getFirestore(app);sdk={...b,...d};config=c;
    await auth.authStateReady();
  }
  return auth;
}
async function login(){
 if(user)throw Error('別のアカウントを利用する前にログアウトしてください。');
 const c=firebaseConfig;await initFirebase(c);
 await sdk.setPersistence(auth,sdk.browserLocalPersistence);
 if(!email.value||!password.value)throw Error('メールアドレスとパスワードを入力してください。');
 const credential=await sdk.signInWithEmailAndPassword(auth,email.value,password.value);password.value='';
 if(credential.user.uid!==ownerUid){await sdk.signOut(auth);throw Error('このアカウントでは同期を利用できません。');}
 loginFields(true);user=credential.user;namespace=config.projectId+':'+user.uid;epoch++;active=false;
 await idb('firebase-public-config',c,true);
 await watchRemote();
 message('ログイン済み。初回はiPhone側のバックアップを保存してから同期を開始してください。');
}
async function restoreConnection(){
 try{const c=await idb('firebase-public-config');if(c?.projectId!==firebaseConfig.projectId)return;if(!navigator.onLine)return;await initFirebase(firebaseConfig);if(auth.currentUser?.uid===ownerUid){loginFields(true);user=auth.currentUser;namespace=config.projectId+':'+user.uid;active=!!(await idb(key()+':active'));await watchRemote();message(active?'接続済み：端末内保存を優先します。':'ログイン済み：同期開始待ち');if(active)sync(false).catch(showError);}}catch(e){showError(e);}
}
function readLocal(){
 const data=adapter.read();
 if(!data||typeof data!=='object'||Array.isArray(data))throw Error('端末データを読み取れません。');
 const size=bytes(data);
 usage.textContent='このアプリの同期対象：約 '+(size/1024).toFixed(1)+' KiB（全体のDB容量・インデックスは含まない）';
 const warning=capacityWarning(size,syncLimit);
 if(warning)usage.textContent+='。このアプリの転送上限3 MiBの'+warning+'を使用しています。';
 if(size>syncLimit)throw Error('安全上の1回の同期容量上限（3MiB）を超えました。端末バックアップを保存してください。');
 return JSON.parse(JSON.stringify(data));
}
async function sync(manual=false){
 if(busy||!user||!navigator.onLine||window.__learningSyncReloading)return;
 if(pending&&pending.type!=='apply')return;
 if(!manual&&(!active||Date.now()<retryAfter))return;
 if(!manual&&Date.now()-lastRun<30000)return;
 if(auth.currentUser?.uid!==user.uid)throw Error('ログイン状態が変わりました。');
 busy=true;lastRun=Date.now();const e=epoch, k=key(), uid=user.uid;
 message('同期中… 端末内保存は継続します。');
 try{
 const local=readLocal();
 const base=await idb(k+':baseline');
 const meta=sdk.doc(firestore,'users',uid,'learningApps',adapter.scope);
 const part=i=>sdk.doc(firestore,'users',uid,'learningApps',adapter.scope,'chunks',String(i));
 const result=await sdk.runTransaction(firestore,async tx=>{
   const header=await tx.get(meta);
   let remote=null, oldParts=[], rev=null;
   if(header.exists()){
     const h=header.data();rev=h.revision;
     if(h.schema!==1||!Number.isInteger(h.parts)||h.parts<1||h.parts>40||typeof rev!=='string')throw Error('クラウド形式が不正です。');
     if(base?.revision===rev){
       remote=base.value;
       oldParts=split(remote);
       if(oldParts.length!==h.parts)throw Error('クラウド容量情報の不一致。');
     }else{
       const docs=await Promise.all(Array.from({length:h.parts},(_,i)=>tx.get(part(i))));
       oldParts=docs.map(d=>{if(!d.exists()||typeof d.data().text!=='string')throw Error('クラウドの一部が欠損しています。');return d.data().text;});
       remote=JSON.parse(oldParts.join(''));
     }
     if(!adapter.validate(remote))throw Error('クラウドデータ形式が一致しません。');
   }
   if(!adapter.validate(local))throw Error('端末データ形式が一致しません。');
   if(remote===null&&base)throw Error('クラウドに以前の記録がありません。自動上書きを停止しました。');
   if(remote!==null&&!base&&!same(local,remote))return {type:'initial',remote,revision:rev,local};
   const merged=remote===null?{value:local,conflicts:[]}:mergeLearning(base?.value??remote,local,remote);
   if(merged.conflicts.length)return {type:'conflict',remote,revision:rev,local,conflicts:merged.conflicts};
   if(!same(merged.value,local))return {type:'apply',remote,revision:rev,local,value:merged.value};
   if(remote!==null&&same(remote,local))return {type:'done',revision:rev,value:local};
   if(!manual&&!active)throw Error('初回同期の承認が必要です。');
   const pieces=split(local);if(pieces.length>40)throw Error('分割数が上限を超えました。');
   const revision=crypto.randomUUID();
   for(let i=0;i<pieces.length;i++)if(pieces[i]!==oldParts[i])tx.set(part(i),{text:pieces[i]});
   for(let i=pieces.length;i<oldParts.length;i++)tx.delete(part(i));
   tx.set(meta,{schema:1,revision,parts:pieces.length,bytes:bytes(local),updatedAt:sdk.serverTimestamp()});
   return {type:'done',revision,value:local};
 });
 if(e!==epoch)return;
 lastCheckedLocal=local;
 retryAfter=0;
 if(result.type==='done'){
   pending=null;knownRevision=result.revision;
   await idb(k+':baseline',{revision:result.revision,value:result.value},true);
   await idb(k+':active',true,true);active=true;
   refreshUsage().catch(()=>{projectUsage.textContent='プロジェクト容量を取得できませんでした。';});
   message(same(readLocal(),result.value)?'同期済み '+new Date().toLocaleString('ja-JP'):'同期中に端末データが変更されました。次回同期で送信します。');
 }else{
   pending=result;
   if(result.type==='apply'&&active&&canAutoApply()){
     busy=false;
     return await applyPending(true);
   }
   root.open=true;
   if(result.type==='conflict')message('同時変更を検出。双方を保持し同期を停止：'+result.conflicts.slice(0,6).join(', ')+'。バックアップを保存し、手動で確認してください。');
   else message(result.type==='initial'?'別端末のデータがあります。バックアップ後に取り込むか確認してください。':'クラウドに更新があります。学習・入力の区切りで自動反映します。');
 }
 }finally{busy=false;updateHeader();}
}
function split(v){const s=JSON.stringify(v),parts=[];for(let i=0;i<s.length;){let end=Math.min(i+100000,s.length);const code=s.charCodeAt(end-1);if(end<s.length&&code>=0xD800&&code<=0xDBFF)end--;parts.push(s.slice(i,end));i=end;}return parts;}
async function downloadBackup(){
 const entries=adapter.backup();
 const blob=new Blob([JSON.stringify({format:'learning-sync-local-backup-v1',scope:adapter.scope,at:new Date().toISOString(),entries,remotePending:pending?.remote??null},null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=adapter.scope+'-local-backup-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
 message('バックアップのダウンロードを開始しました。ファイルの保存を確認してください。');
}
async function applyPending(automatic=false){
 if(!pending||!user||busy)return;
 if(pending.type==='conflict'){message('競合の自動解決は行いません。両方のデータを含むバックアップを保存してください。');return;}
 const p=pending;if(!same(readLocal(),p.local)){pending=null;message('端末データが変わりました。次の同期で再確認します。');lastRun=0;return;}
 if(automatic&&(!active||p.type!=='apply'||!canAutoApply()))return;
 if(!automatic&&!confirm(p.type==='initial'?'初回取り込みでは端末の同期対象をクラウドのデータに置き換えます。iPhoneの登録済みデータがクラウド側にあることを必ず確認してください。端末の旧データは保護用バックアップに保存します。続行しますか？':'端末データをバックアップしてクラウドの変更を取り込みます。学習画面を再読み込みします。続行しますか？'))return;
 busy=true;updateHeader();const k=key();let unlock=()=>{};
 try{
 const raw=adapter.backup();
 await idb(k+':before-apply:'+Date.now(),raw,true);
 if(!same(readLocal(),p.local)){pending=null;lastRun=0;message('端末の更新を検出。次の同期で再確認します。');return;}
 const header=await sdk.getDocFromServer(sdk.doc(firestore,'users',user.uid,'learningApps',adapter.scope));if(!header.exists()||header.data().revision!==p.revision){pending=null;lastRun=0;message('クラウドが更新されました。再度同期してください。');return;}
 const target=p.value??p.remote;
 if(!adapter.validate(target))throw Error('データ形式の不一致');
 // Preserve the exact cloud baseline; merged local differences can be sent on the next sync.
 const prior=await idb(k+':baseline');
 // Pause auto sync while two separate storage systems are updated.
 await idb(k+':active',false,true);
 const changed=!same(readLocal(),p.local);
 if(changed||(automatic&&!canAutoApply())){
   await idb(k+':active',active,true);
   if(changed){pending=null;lastRun=0;}
   message('端末の操作を優先。次の安全なタイミングで自動同期します。');return;
 }
 // Prevent any new input during the short asynchronous dictionary/storage update.
 unlock=lockForImport();
 window.__learningSyncReloading=true;
 try{await adapter.apply(target);await idb(k+':baseline',{revision:p.revision,value:p.remote},true);await idb(k+':active',true,true);}catch(err){try{await adapter.restore(raw);await idb(k+':baseline',prior??null,true);}catch{}window.__learningSyncReloading=false;throw err;}
 pending=null;knownRevision=p.revision;
 message('同期済み：クラウドの変更を反映しました。');
 location.reload();
 }catch(err){window.__learningSyncReloading=false;active=false;await idb(k+':active',false,true).catch(()=>{});throw err;}finally{if(!window.__learningSyncReloading)unlock();busy=false;updateHeader();}
}
async function restoreBackup(){
 if(busy)throw Error('同期処理中です。');
 const file=restoreInput.files?.[0];if(!file)throw Error('バックアップファイルを選択してください。');
 const raw=JSON.parse(await file.text());if(raw.format!=='learning-sync-local-backup-v1'||raw.scope!==adapter.scope||!raw.entries)throw Error('別アプリまたは不正なバックアップです。');
 if(!confirm('現在の端末データを保護用バックアップに保存し、同期を停止して復元しますか？'))return;
 const current=adapter.backup();busy=true;try{await idb('manual-restore:'+adapter.scope+':'+Date.now(),current,true);const restoredKey=firebaseConfig.projectId+':'+ownerUid+':'+adapter.scope;await idb(restoredKey+':active',false,true);await idb(restoredKey+':baseline',null,true);pending=null;active=false;if(JSON.stringify(adapter.backup())!==JSON.stringify(current))throw Error('端末データが変わりました。復元を中止しました。');window.__learningSyncReloading=true;await adapter.restore(raw.entries);location.reload();}catch(e){window.__learningSyncReloading=false;throw e;}finally{busy=false;}
}
async function logout(){
 if(busy)throw Error('同期処理中です。');
 if(!user)return;
 if(!confirm('同期を停止します。端末内の学習データは保持されます。'))return;
 await idb(key()+':active',false,true);active=false;epoch++;stopWatch();pending=null;lastCheckedLocal=null;await sdk.signOut(auth);user=null;loginFields(false);message('ログアウト済み。端末保存を継続します。');
}
// A fresh launch or a quiet non-study screen is a safe point for a reload.
// Do not interrupt an open question, recording, draft, file chooser or input.
const safePages={
 uscpa:'#nav [data-nav="progress"][aria-current="page"]',
 english:'.nav [data-page="home"].active,.nav [data-page="settings"].active',
 fluency:'main nav [data-v="home"][aria-current="true"],main nav [data-v="tools"][aria-current="true"],main nav [data-v="insight"][aria-current="true"]',
 theory:'#nav [data-tab="home"].active,#nav [data-tab="settings"].active,#nav [data-tab="stats"].active'
};
let interacted=false,lastInteraction=0,composing=false;
const touch=()=>{interacted=true;lastInteraction=Date.now();};
for(const event of ['pointerdown','keydown','input','change','scroll']){
 window.addEventListener(event,touch,{capture:true,passive:true});
}
window.addEventListener('compositionstart',()=>{composing=true;touch();},true);
window.addEventListener('compositionend',()=>{composing=false;touch();},true);
function canAutoApply(){
 if(document.visibilityState!=='visible'||composing)return false;
 if(document.querySelector('dialog[open],[aria-modal="true"]'))return false;
 if(document.activeElement?.matches?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])'))return false;
 if(!interacted)return true;
 return Date.now()-lastInteraction>=1800&&!!document.querySelector(safePages[adapter.scope]);
}
function lockForImport(){
 const overlay=document.createElement('div');
 overlay.setAttribute('role','status');
 overlay.textContent='学習データを安全に同期しています…';
 overlay.style.cssText='position:fixed;inset:0;z-index:2147483647;background:rgba(10,20,30,.85);color:white;display:grid;place-items:center;text-align:center;padding:24px;font-size:16px;pointer-events:auto;touch-action:none';
 const blocked=Array.from(document.body.children||[]).filter(el=>!['SCRIPT','STYLE','LINK'].includes(el.tagName)).map(el=>[el,el.inert]);
 document.body.append(overlay);
 for(const [el] of blocked)el.inert=true;
 return ()=>{for(const [el,previous] of blocked)el.inert=previous;overlay.remove();};
}
function auto(force=false){
 if(!active||!user||busy||window.__learningSyncReloading)return;
 if(!navigator.onLine){message('オフライン：端末保存を継続。接続後に自動同期します。');return;}
 if(pending&&pending.type!=='apply')return;
 if(document.visibilityState!=='visible')return;
 if(force&&pending?.type==='apply'&&canAutoApply()&&Date.now()-lastRun>=5000)lastRun=0;
 sync(false).catch(showError);
}
window.addEventListener('online',()=>{if(!user)restoreConnection();else auto();});
window.addEventListener('offline',()=>{if(active)message('オフライン：端末保存を継続。接続後に自動同期します。');});
// Send changed records promptly, without extra Firestore reads for unchanged data.
function sendDirty(force=false){
 if(!active||!user||busy||window.__learningSyncReloading||!navigator.onLine||Date.now()<retryAfter)return;
 if(pending&&pending.type!=='apply')return;
 if(!force&&(document.visibilityState!=='visible'||Date.now()-lastInteraction<1800||Date.now()-lastRun<8000))return;
 try{
   if(lastCheckedLocal!==null&&same(readLocal(),lastCheckedLocal))return;
   lastRun=0;
   sync(false).catch(showError);
 }catch(e){showError(e);}
}
function resumeSync(){
 if(active&&!busy&&Date.now()-lastRun>=5000)lastRun=0;
 auto(true);
}
window.addEventListener('focus',resumeSync);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')resumeSync();else sendDirty(true);});
setInterval(()=>sendDirty(),10000);
setInterval(()=>auto(),45000);
// No network requests for this timer unless a deferred update reaches a safe point.
setInterval(()=>{if(pending?.type==='apply'&&canAutoApply())auto(true);},2500);
updateHeader();restoreConnection();
}
