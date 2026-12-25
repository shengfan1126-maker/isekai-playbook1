/* isekai-playbook1｜pagetest.js：假網頁測試（不開瀏覽器）。
   用假的 document 載入 index.html 的全部程式，然後亂按畫面上的按鈕（面板、選單、彈出頁）和打字，
   檢查：沒有程式錯誤、畫面上沒有 undefined／NaN、存檔讀得回來、玩得過第 3 天。
   node pagetest.js [局數] [每局按幾下] */
const fs=require("fs"),vm=require("vm"),path=require("path");
const RUNS=+process.argv[2]||6,CLICKS=+process.argv[3]||900;
const html=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
const STATIC=new Set([...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]));
const scripts=[...html.matchAll(/<script src="([^"?]+)/g)].map(m=>m[1]);

function makeDom(){
  const els={},dyn={};let gen=0;
  const attrsOf=tag=>{const d={};for(const m of tag.matchAll(/data-([a-z0-9]+)="([^"]*)"/g))d[m[1]]=m[2].replace(/&quot;/g,'"').replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&");return d};
  function stub(id,tag){
    const o={id,_html:"",value:"",style:{},hidden:false,disabled:/\sdisabled/.test(tag||""),dataset:attrsOf(tag||""),files:[],checked:/\schecked/.test(tag||""),_q:[],
      textContent:"",onclick:null,onchange:null,
      classList:{_s:new Set(),add(c){this._s.add(c)},remove(c){this._s.delete(c)},contains(c){return this._s.has(c)},toggle(c,v){(v??!this._s.has(c))?this._s.add(c):this._s.delete(c)}},
      click(){},appendChild(){},remove(){},
      querySelectorAll(sel){let re;
        if(sel==="button")re=/<button\b[^>]*>/g;
        else if(sel.startsWith(".")){const c=sel.slice(1);re=new RegExp(`<[a-z]+\\b[^>]*class="[^"]*\\b${c}\\b[^"]*"[^>]*>`,"g")}
        else{const a=/^\[(data-[a-z0-9]+)\]$/.exec(sel)[1];re=new RegExp(`<[a-z]+\\b[^>]*\\b${a}="[^"]*"[^>]*>`,"g")}
        const list=[...o._html.matchAll(re)].map(m=>stub(null,m[0]));o._q.push(...list);return list}};
    Object.defineProperty(o,"innerHTML",{get(){return o._html},set(v){
      for(const k of Object.keys(dyn))if(o._html.includes(`id="${k}"`))delete dyn[k];
      o._html=String(v);o._q=[];gen++}});
    return o;
  }
  STATIC.forEach(id=>els[id]=stub(id,""));
  const tagFor=id=>{for(const e of Object.values(els)){const m=new RegExp(`<[a-z]+\\b[^>]*id="${id}"[^>]*>`).exec(e._html);if(m)return m[0]}return null};
  const document={getElementById(id){if(els[id])return els[id];const t=tagFor(id);if(!t)return null;return dyn[id]||(dyn[id]=stub(id,t))},
    createElement(){return stub(null,"")},body:{appendChild(){}}};
  const clickables=()=>{const out=[];
    const vis=e=>!e.id||!["sheet","setsheet"].includes(e.id)||e.classList.contains("on");
    for(const e of Object.values(els)){out.push(...e._q.filter(b=>b.onclick&&!b.disabled).map(b=>({b,where:e.id})))}
    for(const [id,d] of Object.entries(dyn))if(d.onclick&&!/\sdisabled/.test(tagFor(id)||""))out.push({b:d,where:"#"+id});
    return out};
  return {els,document,clickables};
}
function boot(store){
  const D=makeDom();
  const ctx={console,Math,JSON,Date,setTimeout:()=>0,clearTimeout(){},Promise,URL:{createObjectURL:()=>"",revokeObjectURL(){}},Blob:function(){},FileReader:function(){},
    fetch:async()=>{throw new Error("測試不連網")},AbortController:function(){this.signal={};this.abort=()=>{}},TextDecoder,
    history:{state:null,pushState(s){this.state=s},back(){this.state=null}},window:{addEventListener(){}},
    localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=String(v),removeItem:k=>delete store[k]},document:D.document};
  vm.createContext(ctx);
  for(const f of scripts)vm.runInContext(fs.readFileSync(path.join(__dirname,f),"utf8"),ctx,{filename:f});
  return {ctx,D};
}
const BAD=/undefined|NaN|\[object|null(?![a-z])/;
const SAYS=["去河邊","去森林","睡覺","吃饭","探索","打怪","休息","过到有事","打工","去边境村","我想偷偷跟踪勇者"];
let fails=0,maxDay=0;
for(let r=0;r<RUNS;r++){
  const store={};let {ctx,D}=boot(store);const run=c=>vm.runInContext(c,ctx);
  let i=0;
  try{
    for(;i<CLICKS;i++){
      const S=run("S");if(S.phase==="end")break;
      if(i===CLICKS>>1){({ctx,D}=boot(store));if(run("S.day")!==S.day)throw new Error("存檔讀回來不一樣")}
      if(Math.random()<0.08&&D.els.say._html.includes('id="sayt"')&&!run("busyNow()")){
        ctx.document.getElementById("sayt").value=SAYS[Math.floor(Math.random()*SAYS.length)];ctx.document.getElementById("sayb").onclick();continue}
      let cs=D.clickables();
      const sheetOn=D.els.sheet.classList.contains("on");
      if(sheetOn){const inSheet=cs.filter(c=>c.where==="sbody"||["#sx","#sx0","#retire","#brk","#ff1","#ff2","#integ"].includes(c.where));
        cs=inSheet.filter(c=>!["#retire","#brk"].includes(c.where));if(Math.random()<0.35)cs=cs.filter(c=>c.where==="#sx")}
      else{const pan=cs.filter(c=>c.where==="panel"||/^#(d|lskip|hintoff|reroll|cjobok|dm|again|endbook)/.test(c.where));
        cs=pan.length?pan:cs.filter(c=>c.where==="menu")}
      if(!cs.length)throw new Error("沒有按鈕可以按（卡住）");
      // 判定卡的下拉選單（技能、用掉的東西、人情、危機）；有時開著判定卡跑去翻背包、賣東西
      if(run("!!S.draft")&&!sheetOn&&Math.random()<0.3){
        const id=["dsk","ditem","dowe","dclk"][Math.floor(Math.random()*4)],m=new RegExp(`<select id="${id}">(.*?)</select>`).exec(D.els.panel._html);
        if(m){const op=[...m[1].matchAll(/<option(?: value="([^"]*)")?[^>]*>([^<]*)/g)].map(x=>x[1]??x[2]);const el=ctx.document.getElementById(id);el.value=op[Math.floor(Math.random()*op.length)];el.onchange();continue}}
      if(run("!!S.draft")&&!sheetOn&&Math.random()<0.15)cs=D.clickables().filter(c=>c.where==="menu");
      // 判定卡：先多付一點再確定
      const pk=cs.filter(c=>c.b.dataset.inc);if(pk.length&&Math.random()<0.6){pk[Math.floor(Math.random()*pk.length)].b.onclick();continue}
      if(run('S.ev&&S.ev.id==="goddess_first"')&&Math.random()<0.95)cs=cs.filter(c=>c.b.dataset.ev!=="1");   // 對女神動手＝馬上結局，少選一點才走得遠
      cs[Math.floor(Math.random()*cs.length)].b.onclick();
      const S2=run("S");
      for(const id of["status","panel","menu","logbox","sbody"]){const h=D.els[id]._html;if(BAD.test(h.replace(/value=""/g,""))){const m=BAD.exec(h);throw new Error(`${id} 出現怪字：…${h.slice(Math.max(0,m.index-80),m.index+30)}`)}}
      if(/程式出錯/.test(D.els.panel._html))throw new Error(/程式出錯[^<]*/.exec(D.els.panel._html)[0]);
      if(S2.hp<0||S2.slot<0||S2.slot>7||S2.pending.length>10||S2.party.filter(id=>!S2.people[id].legend).length>3||!Number.isFinite(S2.silver)||Object.values(S2.items).some(n=>!(n>0)))throw new Error("數值出界 "+JSON.stringify([S2.hp,S2.slot,S2.pending.length,S2.party.length,S2.silver,S2.items]));
    }
    const S=run("S");maxDay=Math.max(maxDay,S.day);
    console.log(`第 ${r+1} 局：按了 ${i} 下，到第 ${S.day} 天 ${run("SLOTS[S.slot]")}，${run("grade()")} 級 BP ${S.bp}，事件 ${S.stats.events}，${S.ended?"結局 "+S.ended.k:"還在玩"}`);
  }catch(e){fails++;console.log(`✘ 第 ${r+1} 局第 ${i} 下：${e.stack.split("\n").slice(0,3).join(" | ")}`)}
}
console.log(fails?`✘ ${fails} 局出錯`:`✔ 假網頁測試通過（最遠到第 ${maxDay} 天）`);
process.exitCode=fails?1:0;
