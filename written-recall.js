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
 window.addEventListener('recall-ready',()=>{
 const records=state?.records||{};
 put('ranks',['S','A','B','C','D'].map(rank=>{const group=cards.filter(c=>c.rank===rank), learned=group.filter(c=>records[c.id]?.streak>=3&&records[c.id]?.interval>=14),due=group.filter(c=>records[c.id]?.reviews&&records[c.id].due<=today);return rank+'　定着 '+learned.length+' / '+group.length+'問'+(group.length?'（'+Math.round(100*learned.length/group.length)+'%）':'')+' ／ 復習期限 '+due.length+'問'}).join('\n'));
 put('stages',[['cloze','認識・穴埋め'],['recall','想起'],['write','記述']].map(([mode,label])=>{const latest=new Map((state?.logs||[]).filter(x=>x.mode===mode).map(x=>[x.id,x.grade]));return label+'　'+(latest.size?[...latest.values()].filter(x=>x>=2).length+' / '+latest.size+'問で直近の自己評価が良好':'評価未取得')}).join('\n'));
 });
})();

{
 const b=document.createElement('button');b.textContent='LIFE OS用の集計JSONを保存';document.body.append(b);
 b.onclick=()=>{const summary={format:'life-os-summary-v1',app:'財表理論',date:today,lines:cards.length?$('ranks').textContent.split('\n'):['教材未取得']};
 const u=URL.createObjectURL(new Blob([JSON.stringify(summary)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='life-os-summary-'+today+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),5000)};
}
