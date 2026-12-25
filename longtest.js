/* isekai-playbook1｜longtest.js：長局機器人（v0.20）。
   node longtest.js [每種金手指幾局] [最多幾天]：16 種金手指都玩，會自己買裝備、學技能、接委託、救人、找鑰匙、打女神，或活到第 365 天。
   每一步檢查：數值、東西的數量、事件一定有得選、死人不會出現在事件裡、文字沒有怪字、不會卡住。最後印升級的快慢和結局。 */
const fs=require("fs"),vm=require("vm"),path=require("path");
const N=+process.argv[2]||2,DAYS=+process.argv[3]||366;
const store={};const G={console,Math,JSON,Date,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=String(v),removeItem:k=>delete store[k]}};
vm.createContext(G);for(const f of["data.js","engine.js","story.js"])vm.runInContext(fs.readFileSync(path.join(__dirname,f),"utf8"),G,{filename:f});
const run=c=>vm.runInContext(c,G),J=JSON.stringify;let seed=1;const R=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff},any=a=>a[Math.floor(R()*a.length)];
let lastLog=0;
function check(){
  const S=run("S"),bad=[],num=(n,v,a,b)=>{if(!(Number.isFinite(v)&&v>=a&&v<=b))bad.push(n+" "+v)};
  num("hp",S.hp,1,run("hpMax()"));num("mp",S.mp,0,run("mpMax()"));num("slot",S.slot,0,7);num("silver",S.silver,0,1e12);num("honor",S.honor,0,100);num("bp",S.bp,1,99);num("pending",S.pending.length,0,10);
  num("隊伍",S.party.filter(id=>!S.people[id].legend).length,0,3);
  for(const k in S.items)if(!(Number.isInteger(S.items[k])&&S.items[k]>0))bad.push(`東西 ${k}=${S.items[k]}`);
  if(!run('broken("bag")')&&Object.keys(S.items).length>run("ITEM_CAP"))bad.push("背包超過");
  S.party.forEach(id=>{const p=S.people[id];if(!p.alive)bad.push("隊伍裡有死人 "+p.n);if(p.captive)bad.push("隊伍裡有被關的 "+p.n);if(p.at!==S.at)bad.push("隊友不在身邊 "+p.n)});
  S.clocks.forEach(c=>{if(!(c.fill>=0&&c.fill<=c.seg))bad.push("鐘 "+c.key+c.fill)});S.pending.forEach(k=>{if(!S.clocks.some(c=>c.key===k))bad.push("沒有這個鐘 "+k)});
  if(S.ev&&!S.ended){if(!run("evChoices()").some(c=>!c.why))bad.push("事件沒得選 "+S.ev.id);const w=S.ev.who&&S.people[S.ev.who];if(w&&!w.alive)bad.push(`死人的事件 ${S.ev.id}`)}
  Object.values(S.people).forEach(p=>{if(p.n==="某某"||!run(`PLACES[${J(p.at)}]`))bad.push("人 "+p.n+p.at)});
  S.log.filter(l=>l.n>lastLog).forEach(l=>{if(/undefined|NaN|\[object|\{[a-z]+\}|null|某人|。。|，，/.test(l.t))bad.push("怪字「"+l.t.slice(0,120)+"」")});lastLog=S.logN||0;
  if(bad.length)throw new Error(bad.join("；"));
}
const act=c=>run(c);
function pay(){
  const S=run("S"),q=S.draft.q;
  if(run('broken("stop")')&&R()<0.5)return act("S.draft.stop=1;commitDraft()");
  if(run('broken("tongue")')&&S.fight&&S.fight.mon&&!run(`MONS[${J(S.fight.mon)}].story`)&&R()<0.3)act('S.fight.parley=1;S.draft.q.act="talk";S.draft.sk=pickSkill("talk")');
  const r=act(`autoPay(${R()<0.2?1:0})`);
  if(r.err){const o=run("payOptions()"),y=S.draft.pay;let left=o.p.need-run("paidCount()");
    if(left>0&&o.items.length){y.item=any(o.items);left--}if(left>0&&o.owe.length){y.owe=any(o.owe);left--}if(left>0&&o.clocks.length){y.clock=o.clocks[0].key;y.clockN=Math.min(left,run("payOptions().clockMax"));left-=y.clockN}
    if(left>0&&!S.flags.demonDuel&&R()<0.6){act("cancelDraft()");return S.ev?act(`chooseEv(evChoices().filter(c=>!c.why).slice(-1)[0].i)`):0}}
  act("commitDraft()");
}
const goto=to=>act(`travelTo(${J(to)})`);
function free(S,plan){
  const pl=run("PLACES[S.at]"),g=run("gi(grade())"),mx=run("hpMax()");
  if(S.hp<mx*0.45){if(S.items["治療藥水"]&&R()<0.5)return act("drink()");return act("sleepNow();afterAct()")}
  if(S.slot>=6)return act("sleepNow();afterAct()");
  if(pl.temple&&S.tags.includes("重傷"))return act(`heal("重傷",${S.silver>=100?'"gold"':'"owe"'})`);
  if(S.tags.includes("疲累")&&R()<0.5)return act("rest()");
  if(pl.shop){for(const k of["iron","leather","camp_kit","potion","gryphon","house"]){const it=run(`SHOP.find(x=>x.k==="${k}")`);if(it.only&&it.only!==S.at)continue;if(run(`ownWhy(SHOP.find(x=>x.k==="${k}"))`)||S.items[it.n])continue;if(S.silver>=it.p*(k==="house"?1.2:1))act(`buy("${k}")`)}
    for(const it of Object.keys(S.items)){if(S.cores[it]&&S.gear.w&&S.silver>=10&&run(`gi(S.cores[${J(it)}].lv)>gi(S.gear.w)`)){act(`forge(${J(it)})`);return}
      if(/素材|石頭|木材|魔核/.test(it)&&R()<0.7)act(`sell(${J(it)})`)}}
  if(pl.board){act("turnIn()");const b=run("genBoard()");if(b.length)act(`takeJob(${J(any(b).id)})`);act("afterAct()");if(run("S.ev||S.draft||S.ended"))return}
  if(run("trialOpen()"))return act("trialAgain()");
  if(run("keysN()")>=5&&S.hp>mx*0.9)return act("enterGate()");
  if(run('broken("devour")')){const c=Object.keys(S.items).find(k=>S.cores[k]);if(c){const r=act(`absorb(${J(c)})`);if(!r.err)return}}
  if(run('broken("revive")')){const d=run("classmates().filter(p=>!p.alive)");if(d.length){const r=act(`revive(${J(d[0].id)})`);if(!r.err)return}}
  const tl=run("teachList()").filter(x=>run('broken("copy")||broken("money")')||S.silver>=run(`TEACH_BY_LV[Math.min(gi("${x.s.lv}"),gi(skCap()))]`));
  if(tl.length&&R()<0.6)return act(`teach(${J(tl[0].p.id)},${J(tl[0].s.n)},"gold")`);
  const sk=S.skills.map((s,i)=>[s,i]),lvs=[...new Set(S.skills.map(s=>s.lv))].find(l=>S.skills.filter(s=>s.lv===l).length>=5);
  if(lvs&&R()<0.2){const r=act(`integrate(${J(sk.filter(x=>x[0].lv===lvs).slice(-3).map(x=>x[1]))})`);if(!r.err)return}
  const hp=run("here()").filter(p=>!p.captive);
  const nt=hp.find(p=>!p.met&&p.world);if(nt)return act(`talkTo(${J(nt.id)})`);
  const inv=hp.find(p=>!p.world&&p.rel>=4);if(inv&&S.party.length<2&&R()<0.6)return act(`invite(${J(inv.id)})`);
  if(S.party.length&&R()<0.15)return act(`talkTo(${J(any(S.party))})`);
  if(S.party.length&&R()<0.003)return act(`dismiss(${J(any(S.party))})`);
  if(hp.length&&R()<0.1)return act(`talkTo(${J(any(hp).id)})`);
  if(R()<0.01)return act('fastForward("ff")');if(pl.inn&&S.silver<20&&R()<0.2)return act('fastForward("work")');
  // 往哪走：先附近，再照等級往外；鑰匙亮了、D 級以上就去找鑰匙
  const job=S.jobs.find(j=>!j.done&&j.kind==="kill"&&j.got<j.n);
  if(job){if((pl.mons||[]).includes(job.what)){const n0=S.fight;act("hunt()");const f=run("S.fight");if(f&&!run("S.jobs").some(j=>!j.done&&j.what===f.mon&&j.got<j.n))throw new Error("接了委託，打怪卻不是目標："+f.mon);return}
    if(R()<0.4)return goto(any(run("Object.keys(PLACES)").filter(k=>(run(`PLACES["${k}"].mons`)||[]).includes(job.what))))}
  if(pl.mons&&R()<0.3)return act("hunt()");if(R()<0.35)return act("explore()");
  const F=["forest","river","village","ruin","bandit","deep","village"];const far=["port","reef","cape","fort","tundra","glacier","gravev","battlefield","stones","minetown","ash","volcano","rainv","highland","cloud","capital"];
  if(g<2&&!(g===1&&R()<0.15))return goto(any(F));
  const LV={port:2,reef:2,cape:2,gravev:2,battlefield:2,fort:3,tundra:3,minetown:3,ash:3,rainv:3,highland:4,glacier:4,stones:4,volcano:5,cloud:4,capital:1};
  if(R()<0.35)goto(any(far.filter(k=>LV[k]<=g+1)));
}
const T={},ends={},errs=[];let games=0;const reach={E:[],D:[],C:[],B:[],A:[],S:[]};const miss={},fst={};let keyG=0,key5=0,items=0,steps=0;
for(const g of run("GIFTS.map(g=>g.k)"))for(let k=0;k<N;k++){
  seed=(games+1)*7919;games++;run(`newGame(${games*104729})`);lastLog=0;let guard=0,same=0,sig="",S=run("S"),gr="F",maxKinds=0;const plan={};
  try{
    act(`chooseJob(S.offer[${games%9}])`);act(`chooseGift("${g}","會說話的墮天使")`);
    while(!run("S.ended")&&run("S.day")<=DAYS&&guard++<40000){S=run("S");
      if(S.draft)pay();
      else if(S.loot){const r=act(`takeLoot(${Math.floor(R()*S.loot.opts.length)})`);if(r&&r.err)act("skipLoot()");if(!run("S.loot"))act("afterAct()")}
      else if(S.flags.pickFaction)act(`pickFaction("${any(["破關","勇者","獨行"])}")`);
      else if(S.ev){const id=S.ev.id;if(id==="goddess_first")act("chooseEv(0)");else{const c=any(run("evChoices()").filter(c=>!c.why));act(`chooseEv(${c.i})`)}}
      else free(S,plan);
      if(run("grade()")!==gr){gr=run("grade()");if(reach[gr])reach[gr].push(run("S.day"))}
      check();const s2=J([run("S.day"),run("S.slot"),run("S.at"),run("S.logN"),!!run("S.draft"),!!run("S.ev")]);if(s2===sig){if(++same>60)throw new Error("卡住 "+s2)}else{same=0;sig=s2}
      // 存檔再讀回來要一樣
      if(guard%997===0){const a=run("JSON.stringify(S)");run(`S=JSON.parse(${J(a)})`)}
      maxKinds=Math.max(maxKinds,Object.keys(run("S.items")).length)}
    if(guard>=40000)throw new Error("跑太久");
  }catch(e){errs.push(`${g}#${k} 第 ${run("S.day")} 天 ${run("S.at")}：${e.message}｜${(e.stack||"").split("\n").slice(1,4).map(x=>x.trim()).join(" ← ")}`)}
  S=run("S");steps+=guard;items=Math.max(items,maxKinds);const e=S.ended?S.ended.k:"還在玩";ends[e]=(ends[e]||0)+1;const kn=run("keysN()");if(kn)keyG++;if(kn>=5)key5++;
  const K0=S.keys||{};for(const x of run('Object.keys(KEY_NAMES)'))if(kn&&!K0[x])miss[x]=(miss[x]||0)+1;for(const f in S.firsts)fst[f]=(fst[f]||0)+1;
  (T[g]=T[g]||[]).push(`${e}@${S.day} ${run("grade()")}${S.bp} 鑰匙${kn}`);
}
const med=a=>a.length?a.slice().sort((x,y)=>x-y)[a.length>>1]:"-";
for(const g in T)console.log(g.padEnd(10)+T[g].slice(0,6).join("｜"));
console.log(`升級（中位數第幾天／幾局到過）：${Object.keys(reach).map(k=>`${k} ${med(reach[k])}（${reach[k].length}/${games}）`).join("、")}`);
console.log(`拿到鑰匙 ${keyG}/${games} 局、五把 ${key5} 局｜背包最多 ${items} 種｜共 ${steps} 步｜結局 ${J(ends)}`);
console.log(`沒拿到的鑰匙 ${J(miss)}\n拿過的第一次（幾局）：${run('FIRST_KINDS').map(k=>k+' '+run('GRADES').map(g=>g+(fst[k+g]||0)).join(' ')).join('｜')}`);
errs.slice(0,12).forEach(e=>console.log("✘ "+e));console.log(errs.length?`✘ ${errs.length}/${games} 局出錯`:`✔ ${games} 局長局全部通過`);process.exitCode=errs.length?1:0;
