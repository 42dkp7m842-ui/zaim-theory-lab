import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('./sync-adapter.js',import.meta.url),'utf8');
function fixture(){
 const values=new Map([['study','{"reviews":2}'],['option','0.9'],['other','private']]);
 let fail=false;
 const localStorage={
   getItem:key=>values.get(key)??null,
   removeItem:key=>values.delete(key),
   setItem(key,value){
     if(fail&&key==='option'){fail=false;throw Error('storage full');}
     values.set(key,value);
   }
 };
 const window={};
 runInNewContext(source,{window,localStorage});
 const adapter=window.makeLearningSyncAdapter('test','study',()=>JSON.parse(values.get('study')),['option'],value=>Number.isInteger(value?.reviews));
 return {adapter,values,failNext:()=>{fail=true;}};
}
test('restores exact local backup and preserves other apps',()=>{
 const {adapter,values}=fixture();
 const backup=adapter.backup();
 adapter.apply({state:{reviews:3},extras:{}});
 adapter.restore(backup);
 assert.equal(values.get('study'),'{"reviews":2}');
 assert.equal(values.get('option'),'0.9');
 assert.equal(values.get('other'),'private');
});
test('rolls back a partial local write',()=>{
 const {adapter,values,failNext}=fixture();
 const before=[...values];
 failNext();
 assert.throws(()=>adapter.apply({state:{reviews:4},extras:{option:1}}),/storage full/);
 assert.deepEqual([...values],before);
});
test('rejects wrong state and unexpected backup keys before writing',()=>{
 const {adapter,values}=fixture();
 const before=[...values];
 assert.throws(()=>adapter.restore({study:'{"reviews":"invalid"}'}));
 assert.throws(()=>adapter.restore({study:'{"reviews":1}',other:'oops'}));
 assert.deepEqual([...values],before);
});
