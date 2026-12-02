import {mergeLearning} from './sync-merge.mjs';
import assert from 'node:assert/strict';
const cases=[["independent",{"a":1,"b":2},{"a":3,"b":2},{"a":1,"b":4},0,{"a":3,"b":4}],["conflict",{"a":1},{"a":2},{"a":3},1,{"a":2}],["deletion",{"a":1,"b":2},{"b":2},{"a":1,"b":3},0,{"b":3}],["delete edit conflict",{"a":1},{},{"a":3},1,{}],["words",{"words":[{"id":"a","n":1}]},{"words":[{"id":"a","n":1},{"id":"b","n":2}]},{"words":[{"id":"a","n":1},{"id":"c","n":3}]},0,{"words":[{"id":"a","n":1},{"id":"b","n":2},{"id":"c","n":3}]}],["history",{"logs":[1]},{"logs":[1,2]},{"logs":[1,3]},0,{"logs":[1,2,3]}],["history truncation",{"logs":[1,2]},{"logs":[2]},{"logs":[1,2,3]},1,{"logs":[2]}]];
for(const [name,b,l,r,n,v] of cases){const x=mergeLearning(b,l,r);assert.equal(x.conflicts.length,n,name);assert.equal(JSON.stringify(x.value),JSON.stringify(v),name);}
console.log(cases.length+' merge tests passed');
