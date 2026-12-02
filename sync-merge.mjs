export function mergeLearning(base, local, remote) {
  const missing = Symbol("missing"), conflicts = [];
  const obj = x => x !== missing && x !== null && typeof x === "object" && !Array.isArray(x);
  const own = (x,k) => obj(x) && Object.prototype.hasOwnProperty.call(x,k) ? x[k] : missing;
  const stable = v => v === missing ? "~missing" : Array.isArray(v) ? "["+v.map(stable).join(",")+"]" : obj(v) ? "{"+Object.keys(v).sort().map(k=>JSON.stringify(k)+":"+stable(v[k])).join(",")+"}" : JSON.stringify(v);
  const eq = (a,b) => stable(a)===stable(b);
  const idArray = x => Array.isArray(x) && x.every(v=>obj(v)&&typeof v.id==="string") && new Set(x.map(v=>v.id)).size===x.length;
  const mapArray = x => Object.fromEntries(x.map(v=>[v.id,v]));
  const recurse = (b,l,r,path) => {
    if(eq(l,r))return l;
    if(eq(b,l))return r;
    if(eq(b,r))return l;
    if(obj(l)&&obj(r)&&(obj(b)||b===missing)){
      const result=Object.create(null);
      for(const k of new Set([...Object.keys(l),...Object.keys(r),...(obj(b)?Object.keys(b):[])])){
        const v=recurse(own(b,k),own(l,k),own(r,k),path.concat(k));
        if(v!==missing)result[k]=v;
      }
      return result;
    }
    // Only vocabulary arrays have ID-keyed, order-independent records.
    if(["words","phrases"].includes(path.at(-1))&&idArray(b)&&idArray(l)&&idArray(r)){
      const merged=recurse(mapArray(b),mapArray(l),mapArray(r),path.concat("byId"));
      return Object.values(merged);
    }
    // Keep concurrent history additions only when both extend the same exact base.
    if(["logs","log","fsrsLog","measurements","exams","toeicScores"].includes(path.at(-1))&&Array.isArray(b)&&Array.isArray(l)&&Array.isArray(r)&&l.length>=b.length&&r.length>=b.length&&b.every((v,i)=>eq(v,l[i])&&eq(v,r[i]))){
      const left=l.slice(b.length),right=r.slice(b.length);
      // Legacy logs may lack event IDs. Equal suffix events may be separate reviews.
      // Preserve both copies rather than discard; identical full lists handled above.
      return b.concat(left,right);
    }
    conflicts.push(path.join(".")||"(root)");
    return l;
  };
  return {value:recurse(base,local,remote,[]),conflicts};
}
