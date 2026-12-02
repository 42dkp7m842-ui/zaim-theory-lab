/* Adapter helper: only listed localStorage keys are read or written. */
window.makeLearningSyncAdapter=function(scope,stateKey,getState,extraKeys,validState,custom){
 const clone=x=>JSON.parse(JSON.stringify(x));
 const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const keys=[stateKey,...extraKeys];
 function rawBackup(){const out=Object.create(null);for(const k of keys)out[k]=k===stateKey?JSON.stringify(getState()):localStorage.getItem(k);return out;}
 function writeRaw(entries){
   const prev=Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]));
   try{for(const k of keys){if(!Object.prototype.hasOwnProperty.call(entries,k))continue;const v=entries[k];if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}}
   catch(e){for(const k of keys){try{if(prev[k]===null)localStorage.removeItem(k);else localStorage.setItem(k,prev[k]);}catch{}}throw e;}
 }
 function read(){const extras=Object.create(null);for(const k of extraKeys){const raw=localStorage.getItem(k);if(raw!==null){try{extras[k]=JSON.parse(raw);}catch{extras[k]=raw;}}}
  return {state:clone(custom?custom.project(getState()):getState()),extras};
 }
 function validate(v){return isObj(v)&&Object.keys(v).length===2&&isObj(v.extras)&&Object.keys(v.extras).every(k=>extraKeys.includes(k))&&validState(v.state);}
 function apply(v){if(!validate(v))throw Error('同期データ形式が不正です。');const out=Object.create(null);out[stateKey]=JSON.stringify(custom?custom.merge(getState(),v.state):v.state);
  for(const k of extraKeys)out[k]=Object.prototype.hasOwnProperty.call(v.extras,k)?JSON.stringify(v.extras[k]):null;
  writeRaw(out);
 }
 function restore(entries){
   if(!isObj(entries)||!Object.keys(entries).every(k=>keys.includes(k))||!Object.prototype.hasOwnProperty.call(entries,stateKey)||typeof entries[stateKey]!=='string'||!Object.values(entries).every(v=>v===null||typeof v==='string'))throw Error('バックアップ形式が不正です。');
   const restored=JSON.parse(entries[stateKey]);
   if(!validState(custom?custom.project(restored):restored))throw Error('バックアップのデータ形式が一致しません。');
   writeRaw(entries);
 }
 return {scope,read,validate,apply,backup:rawBackup,restore};
};
