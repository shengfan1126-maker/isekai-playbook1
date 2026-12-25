/* isekai-playbook1｜sim.js：機器人試玩（不開瀏覽器）。
   node sim.js [局數] [天數]：三種玩法各跑幾局——solo 第一天就一個人走、small 帶 2～3 個人、lead 留下來帶全班。
   每一步檢查：沒有程式錯誤、數值在範圍內、不會卡住；最後印出事件數、選單數、判定數（時間花在事件還是選單）。 */
const fs=require("fs"),vm=require("vm"),path=require("path");
const N=+process.argv[2]||10, DAYS=+process.argv[3]||5;
function load(){
  const store={};const ctx={console,Math,JSON,Date,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=String(v),removeItem:k=>delete store[k]}};
  vm.createContext(ctx);
  for(const f of["data.js","engine.js","story.js"])vm.runInContext(fs.readFileSync(path.join(__dirname,f),"utf8"),ctx,{filename:f});
  return ctx;
}
const G=load();
const run=(code)=>vm.runInContext(code,G);
const GS=()=>run("S");
function check(tag){
  const S=GS(),bad=[];
  if(S.hp<0||S.hp>run("hpMax()")+1)bad.push("hp "+S.hp);
  if(S.mp<0||S.mp>run("mpMax()"))bad.push("mp "+S.mp);
  if(S.slot<0||S.slot>7)bad.push("slot "+S.slot);
  if(S.pending.length>10)bad.push("pending "+S.pending.length);
  if(S.party.filter(id=>!S.people[id].legend).length>3)bad.push("party "+S.party.length);
  if(S.silver<0)bad.push("silver "+S.silver);
  if(S.honor<0||S.honor>100)bad.push("honor");
  S.clocks.forEach(c=>{if(c.fill<0||c.fill>c.seg)bad.push("clock "+c.key)});
  const txt=JSON.stringify(S.log.slice(-5));if(/undefined|NaN|\[object/.test(txt))bad.push("怪字 "+txt.slice(0,200));
  if(bad.length)throw new Error(tag+"："+bad.join("；"));
}
function payDraft(){
  const o=run("payOptions()"),need=o.p.need,y=GS().draft.pay;
  let left=need+(Math.random()<0.3?1:0);
  const mp=Math.min(o.mpMaxN,left);y.mp=mp;left-=mp;
  const hp=Math.min(o.hpMaxN>1?o.hpMaxN-1:0,left);y.hp=hp;left-=hp;
  if(left>0&&o.clocks.length){y.clock=o.clocks[0].key;y.clockN=Math.min(3,left);left-=y.clockN}
  if(left>0&&o.items.length){y.item=o.items[0];left--}
  if(left>0){y.slot=Math.min(2,left);left-=y.slot}
}
function step(style){
  const S=GS();
  if(S.phase==="job"){run(`chooseJob(S.offer[0])`);return "job"}
  if(S.phase==="gift"){run(`chooseGift("${style==="solo"?"bag":style==="small"?"tongue":"luck"}")`);return "gift"}
  if(S.phase==="demon"){run("demonChoice(false)");return "demon"}
  if(S.ended)return "end";
  if(S.draft){payDraft();run("commitDraft()");return "judge"}
  if(S.loot){const r=run("takeLoot(0)");if(r&&r.err)run("skipLoot()");return "loot"}
  if(S.flags.pickFaction){run(`pickFaction("留守")`);return "faction"}
  if(S.ev&&["goddess_first","vespera_kill","wish","admin","go_home","goddess_duel","demon_duel"].includes(S.ev.id)){run("chooseEv(0)");return "ev"}
  if(S.ev){const ch=run("evChoices()").filter(c=>!c.why);const c=ch[Math.floor(Math.random()*ch.length)]||{i:0};const r=run(`chooseEv(${c.i})`);if(r&&r.err)run(`chooseEv(${ch.length?ch[0].i:0})`);return "ev"}
  // 自由行動
  const r=Math.random(),at=S.at;
  if(S.slot>=6&&r<0.7){run("sleepNow();afterAct()");return "sleep"}
  if(style==="solo"){
    if(at==="camp")return act(`move("${Math.random()<0.5?"forest":"river"}")`);
    if(at==="village"&&r<0.2){run("genBoard()");const b=S.board[0];if(b)run(`takeJob("${b.id}")`);run("turnIn()");if(S.silver>=5&&!S.items["露宿裝備"])run(`buy("camp_kit")`)}
    if(r<0.35)return act("explore()");if(r<0.6&&run("PLACES[S.at].mons"))return act("hunt()");
    const rs=run("roads(S.at)");return act(`move("${rs[Math.floor(Math.random()*rs.length)].to}")`);
  }
  if(style==="small"){
    const f=run(`personByRole("friend")`);
    if(f&&!S.party.includes(f.id)&&f.at===S.at&&S.party.length<3)return act(`invite("${f.id}")`);
    const h=run("here()").filter(p=>p.rel>=4&&!p.captive);if(h.length&&S.party.length<3&&r<0.2)return act(`invite("${h[0].id}")`);
    if(r<0.25&&S.party.length)return act(`talkTo("${S.party[0]}")`);
    if(r<0.5)return act("explore()");if(r<0.65&&run("PLACES[S.at].mons"))return act("hunt()");
    const rs=run("roads(S.at)");return act(`move("${rs[Math.floor(Math.random()*rs.length)].to}")`);
  }
  // lead：留在營地帶全班
  if(at!=="camp"){const rs=run("roads(S.at)");const back=rs.find(x=>x.to==="camp");return act(`move("${back?"camp":rs[0].to}")`)}
  const ppl=run("here()").filter(p=>!p.captive);
  if(["早飯","晚飯"].includes(run("SLOTS[S.slot]"))&&ppl.length)return act(`eatWith("${ppl[Math.floor(Math.random()*ppl.length)].id}")`);
  if(r<0.55&&ppl.length)return act(`talkTo("${ppl[Math.floor(Math.random()*ppl.length)].id}")`);
  if(r<0.8)return act("explore()");
  return act(`move("forest")`);
}
function act(code){const res=run(code);return res&&res.err?"err":"act"}
const stats={};
for(const style of["solo","small","lead"]){
  const agg={runs:0,days:0,events:0,menu:0,judges:0,ends:{},split:0,bp:0,errs:[]};
  for(let k=0;k<N;k++){
    run(`newGame(${k*7919+style.length})`);let guard=0,stuck=0,last="";
    try{
      while(GS().day<=DAYS&&!GS().ended&&guard++<3000){
        const sig=JSON.stringify([GS().day,GS().slot,GS().phase,!!GS().ev,!!GS().draft,!!GS().loot,GS().at,GS().log.length]);
        step(style);check(style+"#"+k+" 第"+GS().day+"天");
        if(sig===last){if(++stuck>40)throw new Error("卡住了："+sig)}else{stuck=0;last=sig}
      }
      if(guard>=3000)throw new Error("跑太久");
    }catch(e){agg.errs.push(`${style}#${k}：${e.message}`)}
    const S=GS();agg.runs++;agg.days+=S.day;agg.events+=S.stats.events;agg.menu+=S.stats.menu;agg.judges+=S.stats.judges;agg.split+=S.split?1:0;agg.bp+=S.bp;
    if(S.ended)agg.ends[S.ended.k]=(agg.ends[S.ended.k]||0)+1;
  }
  stats[style]=agg;
  const a=agg;
  console.log(`${style}：${a.runs} 局，到第 ${DAYS} 天｜每局事件 ${(a.events/a.runs).toFixed(1)}、選單行動 ${(a.menu/a.runs).toFixed(1)}、判定 ${(a.judges/a.runs).toFixed(1)}｜分裂 ${a.split}/${a.runs}｜平均 BP ${(a.bp/a.runs).toFixed(1)}｜結局 ${JSON.stringify(a.ends)}`);
  a.errs.slice(0,5).forEach(e=>console.log("  ✘ "+e));
}
const errN=Object.values(stats).reduce((s,a)=>s+a.errs.length,0);
console.log(errN?`✘ 有 ${errN} 局出錯`:"✔ 全部跑完，沒有錯誤");
process.exitCode=errN?1:0;
