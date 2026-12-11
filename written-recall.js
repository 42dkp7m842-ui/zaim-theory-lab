(() => {
 let deadline=0,timer=0;
 function stop(){clearInterval(timer);deadline=0}
 function tick(){
 if(!deadline)return;
 const seconds=Math.max(0,Math.ceil((deadline-Date.now())/1000));
 put('clock','残り '+Math.floor(seconds/60)+'分 '+seconds%60+'秒');
 if(!seconds){stop();$('answer').readOnly=true;$('compare').click();put('clock','時間終了・答案確定')}
 }
 function question(){stop();$('answer').readOnly=false;
 const minutes=+$('duration').value;put('clock','');if(minutes){deadline=Date.now()+minutes*60000;timer=setInterval(tick,250);tick()}
 $('peer').replaceChildren(new Option('比較する理論を選ぶ',''));put('peer-answer','');
 for(const c of cards.filter(c=>c.id!==current?.id&&c.chapter===current?.chapter))$('peer').add(new Option(c.question,c.id));$('peer').disabled=true;
 }
 $('peer').onchange=()=>{const c=cards.find(x=>String(x.id)===$('peer').value);const merged=c?{...c,...state?.edits?.[c.id]}:null;put('peer-answer',merged?(merged.verbatimAnswer?.trim()?'登録済み原文\n'+merged.verbatimAnswer:'原文未照合\n'+merged.answer):'')};
 $('compare').addEventListener('click',()=>{if(current){$('peer').disabled=false;if(deadline){stop();$('answer').readOnly=true;put('clock','答案確定')}}});
 $('answer').addEventListener('beforeinput',e=>{if(deadline&&Date.now()>=deadline){e.preventDefault();tick()}});
 $('rank').addEventListener('change',()=>{if(!current){stop();put('clock','');$('peer').replaceChildren();put('peer-answer','')}});
 $('duration').onchange=()=>{if(current)question()};
 window.addEventListener('recall-question',question);
function evidenceById(logs,today){
 const result=new Map();
 for(const l of logs||[]){if(!l||!['recall','write'].includes(l.mode)||!Number.isInteger(l.grade)||l.grade<0||l.grade>3||!l.date||l.date>today)continue;
 let days=result.get(l.id);if(!days)result.set(l.id,days=new Map());
 const prev=days.get(l.date);if(!prev||(l.time||0)>=(prev.time||0))days.set(l.date,l);
 }
 return result;
}
function retentionState(record,days,today){
 if(!record?.reviews)return 'new';
 const recent=[...(days?.values()||[])].sort((a,b)=>b.date.localeCompare(a.date));
 if(record.lastGrade<2||(record.lapses>=2&&record.streak<3)||(recent.length&&recent[0].grade<2))return 'weak';
 let successful=0;for(const l of recent){if(l.grade<2)break;successful++}
 if(record.streak>=3&&record.interval>=14&&successful>=3){
 return !record.due||record.due<=today?'check':'solid';
 }
 return 'learning';
}


 function renderLevels(){
 const records=state?.records||{},evidence=evidenceById(state?.logs||[],today);
 put('ranks',['S','A','B','C','D'].map(rank=>{const group=cards.filter(c=>c.rank===rank), learned=group.filter(c=>retentionState(records[c.id],evidence.get(c.id),today)==='solid'),due=group.filter(c=>records[c.id]?.reviews&&records[c.id].due<=today);return rank+'　定着 '+learned.length+' / '+group.length+'問'+(group.length?'（'+Math.round(100*learned.length/group.length)+'%）':'')+' ／ 復習期限 '+due.length+'問'}).join('\n'));
 put('stages',[['cloze','認識・穴埋め'],['recall','想起'],['write','記述']].map(([mode,label])=>{const latest=new Map((state?.logs||[]).filter(x=>x.mode===mode).map(x=>[x.id,x.grade]));return label+'　'+(latest.size?[...latest.values()].filter(x=>x>=2).length+' / '+latest.size+'問で直近の自己評価が良好':'評価未取得')}).join('\n'));
 }
 window.addEventListener('recall-ready',renderLevels);
 if(cards.length){renderLevels();if(current)question()}
})();

{
 const b=document.createElement('button');b.textContent='LIFE OS用の集計JSONを保存';document.body.append(b);
 b.onclick=()=>{const summary={format:'life-os-summary-v1',app:'財表理論',date:today,lines:cards.length?$('ranks').textContent.split('\n'):['教材未取得']};
 const u=URL.createObjectURL(new Blob([JSON.stringify(summary)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='life-os-summary-'+today+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),5000)};
}

(() => {
 let questions=[],end=0,interval;
 const start=$('exam-start'),submit=$('exam-submit'),fields=$('exam-questions');
 function finish(){
 if(!end)return;clearInterval(interval);end=0;
 const results=questions.map((card,i)=>{
 const input=fields.querySelectorAll('textarea')[i];input.readOnly=true;
 const reference=card.verbatimAnswer?.trim()?card.verbatimAnswer:card.answer;
 const status=input.value===reference?'一言一句一致':normalize(input.value)===normalize(reference)?'空白・全半角の正規化後に一致':'相違あり';
 const keys=card.keywords||[],missing=keys.filter(k=>!normalize(input.value).includes(normalize(k)));
 return [(i+1)+'問目　'+status,'未検出キーワード　'+(missing.join('、')||'なし'),card.verbatimAnswer?.trim()?'登録済み原文':'登録済み答案・原文未照合',reference].join('\n');
 });
 put('exam-results',results.join('\n\n'));put('exam-time','提出済み');start.disabled=false;submit.disabled=true;
 }
 function clock(){const secs=Math.max(0,Math.ceil((end-Date.now())/1000));if(!secs){finish();return}put('exam-time','残り '+Math.floor(secs/60)+'分 '+secs%60+'秒')}
 start.onclick=()=>{
 const pool=cards.filter(c=>$('rank').value==='all'||c.rank===$('rank').value);if(!pool.length){put('exam-time','対象教材がありません');return}
 questions=[];while(pool.length&&questions.length<3){const card=pool.splice(Math.floor(Math.random()*pool.length),1)[0];questions.push({...card,...state?.edits?.[card.id]})}
 fields.replaceChildren();for(const [i,c] of questions.entries()){const label=document.createElement('label'),input=document.createElement('textarea');label.textContent=(i+1)+'問目　'+c.question;input.maxLength=12000;label.append(input);fields.append(label)}
 end=Date.now()+15*60000;clock();interval=setInterval(clock,250);submit.disabled=false;start.disabled=true;put('exam-results','');fields.scrollIntoView({block:'start'});
 };
 submit.onclick=finish;fields.addEventListener('beforeinput',e=>{if(end&&Date.now()>=end){e.preventDefault();finish()}});
})();
