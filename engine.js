/* isekai-playbook1｜engine.js：規則全部在這裡（不碰畫面）。核心三件：代價、判定、事件。
   沒有屬性、判定不擲骰；唯一的骰子是幸運（BitD 運氣擲骰）。clock 規則見 設計/05_clock規則.md。 */
let S=null;

/* ───── 亂數（存在存檔裡：隨機只發生一次，重讀不會變） ───── */
function rng(){S.r=(S.r+0x6D2B79F5)|0;let t=S.r;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
const rint=(a,b)=>a+Math.floor(rng()*(b-a+1));
const pick=a=>a[Math.floor(rng()*a.length)];
function wpick(o){const ks=Object.keys(o),tot=ks.reduce((s,k)=>s+o[k],0);let x=rng()*tot;for(const k of ks){x-=o[k];if(x<0)return k}return ks[ks.length-1]}
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

/* ───── 等級、HP、MP ───── */
const gradeOfBp=bp=>{let g=0;BP_AT.forEach((t,i)=>{if(bp>=t)g=i});return GRADES[g]};
const grade=()=>gradeOfBp(S.bp);
const hpMax=()=>25+8*gi(grade());
const mpMax=()=>8+2*gi(grade());
const titleOf=bp=>{let t="";TITLES.forEach(([b,n])=>{if(bp>=b)t=n});return t};
const money=s=>{s=Math.max(0,Math.round(s));const g=Math.floor(s/100),v=s%100;return g&&v?`${g} 金 ${v} 銀`:g?`${g} 金`:`${v} 銀`};
const broken=k=>S.gift&&S.gift.k===k;
const hasTag=t=>S.tags.includes(t);
const canBeast=()=>hasTag("動物溝通")||broken("tongue");
const inf=()=>broken("infmp");
/* 背包：沒有「無限攜帶」最多 20 樣；同樣的東西疊在一起只算一樣（v0.20，Muse 10:00） */
const itemCount=()=>Object.keys(S.items).length;
const bagFull=n=>!broken("bag")&&!(S.items[n]>0)&&itemCount()>=ITEM_CAP;
function addItem(n,c){c=c||1;if(bagFull(n)){log(`背包滿了（最多 ${ITEM_CAP} 樣），${n}放不下。`,"sys");return false}S.items[n]=(S.items[n]||0)+c;return true}

/* ───── 紀錄、廣播 ───── */
function log(t,who){S.logN=(S.logN||0)+1;S.log.push({n:S.logN,d:S.day,s:S.slot,t,who:who||"sys"});if(S.log.length>400)S.log.splice(0,S.log.length-400)}
function news(t,kind){S.news.push({d:S.day,t,kind:kind||"廣播",seen:false});log(`〔${kind||"廣播"}〕${t}`,"news")}
const fill=(t,ctx)=>{let r=String(t||"").replace(/\{p\}/g,ctx&&ctx.p?ctx.p:"某人").replace(/\{hero\}/g,(personByRole("hero")||{}).n||"勇者");
  const w=ctx&&ctx.p&&Object.values(S.people).find(x=>x.n===ctx.p);if(w&&w.g==="女")r=r.replace(/(^|[^其])他(?!們)/g,"$1她");return r};

/* ───── 開新遊戲 ───── */
function newGame(seed){
  S={ver:VER,r:(seed??Math.floor(Math.random()*2**31))|0,day:1,slot:4,phase:"job",at:"camp",
    hp:25,mp:8,bp:5,luck:2,silver:5,honor:50,law:0,job:null,gift:null,tags:["異界人"],skills:[],items:{},gear:{w:null,a:0},
    people:{},party:[],clocks:[],pending:[],ev:null,draft:null,firsts:{},visited:{camp:1},news:[],log:[],talked:{},taught:{},owe:{},
    split:false,faction:null,board:[],jobs:[],offer:[],ended:null,flags:{},cores:{},fight:null,loot:null,stats:{events:0,menu:0,judges:0,ff:0}};
  genClass();
  S.offer=offerJobs();
  try{const ih=JSON.parse(localStorage.getItem("isekai1_inherit")||"null");if(ih){S.inherit=ih;localStorage.removeItem("isekai1_inherit")}}catch(e){}   // 打倒魔王的願望：再開一輪
  OPENING.forEach(t=>log(t,"story"));
  log("〔系統〕面板打開了：選你的職業。","sys");
}
/* 職業：一次給 10 個＝3 基礎、3 進階、3 特殊（JRPG 特有＋特殊）、1 自選留白（Michael 定的列表結構）；可以重抽 */
function offerJobs(){const d=(a,n)=>shuffle(a).slice(0,n).map(j=>j.n);return d(JOBS.基礎,3).concat(d(JOBS.進階,3),d(JOBS.JRPG.concat(JOBS.特殊),3))}
const jobByName=n=>ALL_JOBS.find(j=>j.n===n);
function mkSkill(n,acts,lv){return{n,acts:acts.slice(),lv:lv||"F",used:0}}
function chooseJob(name,customTags){
  let j=jobByName(name);
  if(!j){const t=customTags&&customTags.length?customTags:guessTags(name);j={n:name,tags:t,sk:[[name,...tagActs(t)]]}}
  S.job=j.n;S.tags=uniq(S.tags.concat(j.tags));S.skills=j.sk.map(s=>mkSkill(s[0],s.slice(1).length?s.slice(1):["戰鬥"],"F"));
  S.phase="gift";log(`〔系統〕職業：${j.n}。`,"sys");
}
function guessTags(name){const out=[];ALL_JOBS.forEach(j=>{if(name.includes(j.n))out.push(...j.tags)});
  if(/盜|賊|偷/.test(name))out.push("手腳快");if(/鑑定/.test(name))out.push("鑑定眼");if(/劍|騎士|戰/.test(name))out.push("武器熟練");
  if(/考古|學者|博/.test(name))out.push("腦子好");if(/背包/.test(name))out.push("無限背包");return uniq(out.length?out:["自創職業"])}
const uniq=a=>[...new Set(a)];
const tagActs=t=>{const a=uniq(t.flatMap(x=>(TAG_ACT[x]||"").split(" ").filter(Boolean)).map(k=>ACTS[k]));return a.length?a:["找東西"]};
function chooseGift(k,ask){
  const g=GIFTS.find(x=>x.k===k)||GIFTS.find(x=>x.k==="none");S.gift={k:g.k,n:g.n,broken:!!g.broken};
  if(g.k==="luck")S.luck=4;if(g.k==="eye")S.tags.push("鑑定眼");if(g.k==="tongue")S.tags.push("萬用語言","動物溝通");
  if(g.k==="money")S.silver=999999;
  if(g.k==="devour"){S.honor=40;classmates().forEach(p=>{if(p.role!=="friend")p.rel=Math.min(p.rel,1)})}   // 黑化開局：同學一開始就提防你
  if(g.k==="summon"){const nm=String(ask||"").trim().slice(0,16)||"無名的傳奇";
    S.people.summon={id:"summon",n:nm,g:"男",job:"召喚來的傳奇",bp:50,persona:"傳奇",tag:"傳奇",lean:"獨行",world:1,legend:1,at:S.at,rel:5,relFill:0,exp:null,alive:true,role:"summon",dark:0};
    expand(S.people.summon);S.people.summon.exp.tags=["傳奇"];S.people.summon.exp.skills=[{n:"傳奇之力",acts:Object.values(ACTS),lv:"A"}];S.people.summon.exp.want="跟著召喚它的人";S.party.push("summon");
    log(`你召喚了「${nm}」。他看了看四周，又看了看你。`,"story")}
  if(g.k==="omni"){Object.keys(PLACES).forEach(k=>S.visited[k]=1)}
  log(`〔系統〕金手指：${g.n}。${g.broken?"（遊戲會崩壞。）":""}`,"sys");
  if(S.inherit){S.gear.w="S";S.gear.magic="神兵";log(`〔再開一輪〕你手上握著上一輪的神兵（S 級）。${S.inherit.gift?`上一輪的金手指：${(GIFTS.find(x=>x.k===S.inherit.gift)||{}).n||""}。`:""}`,"sys")}
  S.phase="play";startAttack();
}

/* ───── 35 個同學：開局抽一次就凍結；有互動才展開 ───── */
const REL=["敵意","警戒","陌生","友好","信賴","夥伴","伴侶"];
const REL_SEG={2:4,3:6,4:8,5:8};   // 陌生→友好 4、友好→信賴 6、信賴→夥伴 8、夥伴→伴侶 8（要先知道心結）
function genClass(){
  const used=new Set();
  const parts={};const nm=g=>{for(let i=0;i<300;i++){const a=pick(SURNAMES),b=pick(g==="女"?GIVEN_F:GIVEN_M);if(!used.has(a)&&!used.has(b)){used.add(a);used.add(b);parts[a+b]=[a,b];return a+b}}
    const a=SURNAMES.find(x=>!used.has(x))||pick(SURNAMES),b=pick(g==="女"?GIVEN_F:GIVEN_M);used.add(a);parts[a+b]=[a,b];return a+b};   // 同性別太多、名字用完了：姓不重複就好（v0.20）   // 姓、名都不重複
  for(let i=0;i<35;i++){
    const g=rng()<0.5?"女":"男", job=pick(ALL_JOBS).n;
    S.people["p"+i]=Object.assign({id:"p"+i,n:nm(g),g,job,bp:rint(3,8),at:"camp",rel:2,relFill:0,exp:null,alive:true,role:null},card());
  }
  const ids=Object.keys(S.people);
  const setRole=(i,role,o)=>Object.assign(S.people[ids[i]],{role},o);
  setRole(0,"friend",Object.assign(card(pick(["老好人","聖母心","嘴巴壞","冷靜派"])),{g:"女",rel:4,job:"牧師",lean:"聖母",debt:"你抄了他三年的作業，還欠他一頓烤肉"}));   // 青梅竹馬：開場關係就很高
  setRole(1,"bully",Object.assign(card("不良"),{g:"男",lean:"盜賊團",bp:7,dark:1,debt:"大二那年他堵過你，逼你幫他寫報告"}));
  setRole(2,"hero",Object.assign(card("愛出頭"),{g:"男",job:"勇者",lean:"勇者",bp:10,dark:2}));
  setRole(3,"nice",Object.assign(card("老好人"),{g:"男",lean:"留守"}));
  [0,1,2,3].forEach(i=>{const p=S.people[ids[i]];(parts[p.n]||[]).forEach(x=>used.delete(x));p.n=nm(p.g)});
  // 世界 NPC（Muse 的例子）：有面板但自己看不見；不屬於班上，不分派
  S.people.qm={id:"qm",n:NPC_NAMES[0],g:"男",job:"軍需官",bp:25,persona:"冷靜派",tag:"冷靜",lean:"留守",world:1,at:"village",rel:2,relFill:0,exp:null,alive:true,role:"qm",
    debt:null,fear:"稅吏",bottom:"不賒帳",scar:"左手少了兩根指頭",want0:"把店盤掉，回王都"};
  WORLD_NPCS.forEach(n=>{const P=PERSONAS.find(x=>x.k===n.persona);S.people[n.id]={id:n.id,n:n.n,g:n.g,job:n.job,bp:n.bp,persona:n.persona,tag:P?P.tags[0]:"冷靜",lean:"留守",world:1,at:n.at,rel:2,relFill:0,exp:null,alive:true,role:"npc",debt:null,want0:n.want,npc:n.id}});
}
/* 同學卡：個性、標籤、派、舊帳、怕、底線（Muse 的同學卡欄位） */
function card(k){const P=PERSONAS.find(x=>x.k===k)||pick(PERSONAS.filter(x=>!x.special));
  return {persona:P.k,tag:pick(P.tags),lean:rng()<0.5?pick(P.lean):wpick(LEAN_W),debt:pick(DEBTS),fear:pick(FEARS),bottom:pick(BOTTOMS).t,dark:DARK_START[P.k]||0}}
/* 黑化鐘（Michael 12-24 20:25）：每個同學一個，8 格。被背叛、看著同伴倒下、心結被戳到就走；
   第 365 天魔王復活時，最滿的那個（6 格以上）吞了魔王＝第三個壞結局。中二、聖母、勇者起點高。 */
const DARK_SEG=8,DARK_START={中二宅:2,聖母心:2};
function darken(p,n){
  if(!p||p.world||!p.alive||!n)return;const d0=p.dark||0;p.dark=Math.max(0,Math.min(DARK_SEG,d0+n));
  if(d0<4&&p.dark>=4)news(`${p.n}最近不太對勁。`,"傳聞");
  if(d0<6&&p.dark>=6)news(`有人說，${p.n}身上開始有黑色的氣息。`,"傳聞");
  if(d0<8&&p.dark>=8)news(`${p.n}已經不跟任何人說話了。`,"傳聞");
}
const darkTop=()=>classmates().filter(p=>p.alive).sort((a,b)=>(b.dark||0)-(a.dark||0))[0];
const personaOf=p=>PERSONAS.find(x=>x.k===p.persona)||PERSONAS[15];
const classmates=()=>Object.values(S.people).filter(p=>!p.world);
const personByRole=r=>S&&Object.values(S.people).find(p=>p.role===r);
const pGrade=p=>gradeOfBp(p.bp);
const here=()=>Object.values(S.people).filter(p=>p.alive&&p.at===S.at&&!S.party.includes(p.id));
const partyP=()=>S.party.map(id=>S.people[id]).filter(Boolean);
function expand(p){
  if(p.exp)return;
  const wn=p.npc&&WORLD_NPCS.find(x=>x.id===p.npc);
  const j=wn?{tags:[],sk:wn.sk}:jobByName(p.job)||(p.role==="qm"?{tags:["冷靜"],sk:[["戰場包紮","治療"],["估價","找東西"]]}:{tags:[],sk:[["徒手格鬥","戰鬥"]]});
  p.exp={want:p.want0||(rng()<0.5?FACTIONS[p.lean].want:pick(WANTS)),knot:pick(KNOTS),know:false,tags:uniq([p.tag,...j.tags]),
    skills:j.sk.map(s=>({n:s[0],acts:s.slice(1),lv:pGrade(p)}))};
  if(p.role==="bully")addClock("bully_food",{who:p.id});
  if(p.role==="friend")addClock("childhood",{who:p.id});
}
function relStep(p,n){p.rel=Math.max(0,Math.min(6,p.rel+n));p.relFill=0}

/* ───── clock（兩種鐘：危機／進度；走滿＝事件；有互動才推進） ───── */
function addClock(evId,o){
  o=o||{};const E=EVENTS[evId];if(!E)return null;
  const key=evId+(o.who?":"+o.who:"");
  let c=S.clocks.find(x=>x.key===key);if(c)return c;
  if(E.need&&!(hasTag(E.need)))return null;
  const on=E.on==="person"||E.on==="party"?{t:E.on,id:o.who}:E.on.startsWith("place:")?{t:"place",id:E.on.slice(6)}:E.on.startsWith("person:")?{t:"person",id:o.who||(personByRole(E.on.slice(7))||{}).id}:{t:"thing"};
  c={key,ev:evId,who:o.who||(on.t==="person"?on.id:null),kind:E.kind,seg:o.seg||E.seg,fill:0,rate:E.rate,on,omened:false,done:false,full:false,born:S.day,touch:S.day};
  S.clocks.push(c);return c;
}
const clockByEv=(ev,who)=>S.clocks.find(c=>c.ev===ev&&(!who||c.who===who)&&!c.done);
function clockActive(c){
  if(c.done)return false;
  if(c.on.t==="place")return S.at===c.on.id;
  if(c.on.t==="person"){const p=S.people[c.on.id];return !!p&&p.alive&&(S.party.includes(p.id)||p.at===S.at)}
  if(c.on.t==="party")return S.party.includes(c.on.id);
  const E=EVENTS[c.ev];if(E.where)return PLACES[S.at].kind===E.where;
  return true;
}
function tick(c,n,why){
  if(!c||c.done||c.full)return;
  c.fill=Math.min(c.seg,c.fill+n);c.touch=S.day;
  const E=EVENTS[c.ev],who=c.who&&S.people[c.who];
  if(!c.omened&&c.fill*2>=c.seg&&c.fill<c.seg&&E.omen){c.omened=true;news(fill(E.omen,{p:who&&who.n}),c.ev==="ransom"?"廣播":"傳聞")}
  if(c.fill>=c.seg){c.full=true;queueEvent(c)}
}
function queueEvent(c){if(!S.pending.includes(c.key)&&S.pending.length<10)S.pending.push(c.key)}   // 等你的事件最多 10 個；滿了先等
function refillQueue(){S.clocks.filter(c=>c.full&&!c.done&&!S.pending.includes(c.key)).forEach(queueEvent)}
/* 運氣擲骰：n 顆 d6 取最高；0 顆＝擲 2 顆取最低 */
function fortune(n){
  const d=[];const k=n<=0?2:n;for(let i=0;i<k;i++)d.push(rint(1,6));
  const top=n<=0?Math.min(...d):Math.max(...d), six=n<=0?0:d.filter(x=>x===6).length;
  return {dice:d,top,res:six>=2?"great":top===6?"good":top>=4?"normal":"bad",ticks:six>=2?5:top===6?3:top>=4?2:1};
}
const VER_NAME={great:"大好",good:"好",normal:"普通",bad:"壞"};
/* 接觸時補完（遠方的 clock 停住，見面時一次補算；走滿的變背景事件、了結） */
function catchUp(filter){
  S.clocks.filter(c=>!c.done&&c.ev!=="ransom"&&filter(c)).forEach(c=>{      // 被抓的同學不會「在背景解決」：人還關著，去了就是要處理
    const weeks=Math.floor((S.day-c.touch)/7);if(weeks<1||!c.rate){c.touch=S.day;return}
    let add=0;for(let i=0;i<Math.min(weeks,4);i++)add+=fortune(c.rate).ticks;
    c.fill=Math.min(c.seg,c.fill+add);c.touch=S.day;
    if(c.fill>=c.seg){c.done=true;c.full=true;S.pending=S.pending.filter(k=>k!==c.key);
      const E=EVENTS[c.ev],who=c.who&&S.people[c.who];news(`你不在的時候：${E.n}${who?`（${who.n}）`:""}已經發生了。`,"傳聞")}
  });
}

/* ───── 事件：程式照卡記帳，AI 照卡演戲 ───── */
function eventReady(c){
  if(c.done||!c.full)return false;
  if(c.on.t==="place")return S.at===c.on.id;
  if(c.on.t==="person"){const p=S.people[c.on.id];return !!p&&p.alive&&(p.at===S.at||S.party.includes(p.id))}
  const E=EVENTS[c.ev];if(E.at==="beast")return S.at===S.flags.beastAt;if(E.where)return PLACES[S.at].kind===E.where;
  return true;
}
function maybeFire(){
  if(S.ev||S.draft||S.ended||S.phase!=="play")return false;
  const key=S.pending.find(k=>{const c=S.clocks.find(x=>x.key===k);if(!c||!eventReady(c))return false;const E=EVENTS[c.ev];if(E.anyone&&!here().length)return false;return true});
  if(!key)return false;
  const c=S.clocks.find(x=>x.key===key);
  const f=fortune(S.luck);if(broken("luck")&&(f.res==="normal"||f.res==="bad"))f.res="good";
  if(EVENTS[c.ev].anyone){const p=pick(here());expand(p);c.who=p.id}
  S.ev={key,id:c.ev,who:c.who,ver:f.res,dice:f.dice};S.stats.events++;
  const E=EVENTS[c.ev],who=c.who&&S.people[c.who];
  log(`【${E.n}】${fill(E.fires?pick(E.fires):E.fire,{p:who&&who.n})}${E.ver[f.res]?" "+fill(E.ver[f.res],{p:who&&who.n}):""}（幸運骰 ${f.dice.join("、")}：${VER_NAME[f.res]}）`,"story");
  if(f.res==="great"&&E.gift&&addItem(E.gift))log(`拿到了：${E.gift}。`,"sys");
  return true;
}
/* 開頭寫「免費」的就真的免費（E.free＝哪一種開頭）；這一手要多少錢 */
const evCost=ch=>ch.cost&&ch.cost.gold&&!broken("money")&&!(S.ev&&EVENTS[S.ev.id].free===S.ev.ver)?ch.cost.gold:0;
function evChoices(){
  if(!S.ev)return[];const E=EVENTS[S.ev.id];
  return E.ch.map((ch,i)=>{let why="";
    const cost=evCost(ch);if(S.silver<cost)why=`錢不夠（要 ${money(cost)}，你有 ${money(S.silver)}）`;
    if(ch.eff&&ch.eff.item&&cost&&bagFull(ch.eff.item))why=why||"背包滿了";
    if(ch.eff&&ch.eff.item_out&&!(S.items[ch.eff.item_out]>0))why=`沒有${ch.eff.item_out}`;
    if(ch.req)why=why||reqWhy(ch.req);
    return {i,t:ch.t+(ch.judge&&ch.judge.lv==="@trial"?`（${evLv("@trial")} 級的試煉）`:"")+(cost?`（${money(cost)}）`:ch.cost&&ch.cost.gold&&!broken("money")?"（這次免費）":""),why,judge:!!(ch.judge||ch.fight)}});
}
function chooseEv(i){
  if(!S.ev)return;const E=EVENTS[S.ev.id],ch=E.ch[i];if(!ch)return;
  const c=evChoices()[i];if(c.why)return {err:c.why};
  if(!ch.judge&&!ch.fight)S.silver-=evCost(ch);
  log(`你選了：${ch.t}`,"you");
  if(ch.fight){startFight(ch.fight==="不良"?{person:S.ev.who||(personByRole("bully")||{}).id}:{mon:ch.fight},{ev:i});return {judge:true}}
  if(ch.judge){const lv=bumpLv(evLv(ch.judge.lv),S.ev.ver);openDraft({act:ch.judge.act,lv,why:ch.t,ev:i});return {judge:true}}
  finishEv(i,"成功");return {ok:true};
}
const bumpLv=(lv,ver)=>ver==="bad"?GRADES[Math.min(6,gi(lv)+1)]:lv;
function finishEv(i,res){
  const E=EVENTS[S.ev.id],ch=E.ch[i],eff=ch.eff||{},who=S.ev.who&&S.people[S.ev.who],ctx={p:who&&who.n};
  const c=S.clocks.find(x=>x.key===S.ev.key);
  if(res==="失敗"){if(c){if(E.retry){c.fill=E.back||0;c.full=false;c.omened=false}else c.done=true;S.pending=S.pending.filter(k=>k!==c.key)}const lose=ch.lose;S.ev=null;
    if(lose){if(lose.note)log(lose.note,"story");if(lose.reopen)S.flags.reopen=lose.reopen;if(lose.end){endGame(lose.end);return}afterAct();return}
    log(E.retry?"沒做到。之後還有機會再來。":"沒做到。事情照它自己的方向走了。","sys");afterAct();return}
  if(ch.judge||ch.fight)S.silver=Math.max(0,S.silver-evCost(ch));
  applyEff(eff,{who,ctx,great:res==="大成功"||S.ev.ver==="great"});
  if(c&&!eff.calm&&(eff.close||c.kind==="danger"||E.ch.length===1)){c.done=true}   // calm＝隊友留下了：不滿的鐘歸零，之後還會再走
  if(c&&!c.done){c.fill=E.back||0;c.full=false;c.omened=false}      // 沒關掉的：重新累積，之後還能再來
  if(c)S.pending=S.pending.filter(k=>k!==c.key);
  const evId=S.ev.id;S.ev=null;
  if(eff.join===1){S.flags.pickFaction=1}
  const st=storyEff(eff,who);if(st==="end")return;
  afterAct(evId);
}
function applyEff(eff,o){
  const who=o.who,ctx=o.ctx||{};
  if(eff.note)log(fill(eff.note,ctx),"story");
  if(eff.rel&&who)relStep(who,eff.rel);
  if(eff.relup&&who){relStep(who,1);log(`${who.n}跟你的關係：${REL[who.rel]}。`,"sys")}
  if(eff.know&&who&&who.exp)who.exp.know=true;
  if(eff.honor){const h0=S.honor;S.honor=Math.max(0,Math.min(100,S.honor+eff.honor));if(S.honor!==h0)log(`（榮譽 ${S.honor>h0?"+":""}${S.honor-h0} → ${S.honor}）`,"sys")}
  if(eff.law)S.law+=eff.law;
  if(eff.gold)S.silver+=eff.gold;
  if(eff.bp)first(eff.bp[0],evLv(eff.bp[1]));
  if(eff.tag&&!hasTag(eff.tag))S.tags.push(eff.tag);
  if(eff.item)addItem(eff.item);
  if(eff.item_out&&S.items[eff.item_out]>0){S.items[eff.item_out]--;if(!S.items[eff.item_out])delete S.items[eff.item_out]}
  if(eff.learn)learn(eff.learn[0],eff.learn.slice(1),o.great?GRADES[Math.min(gi(grade())+1,6)]:grade());
  if(eff.hp)S.hp=Math.max(1,Math.min(hpMax(),S.hp+eff.hp));
  if(eff.news)news(fill(eff.news,ctx));
  if(eff.clock){const c=clockByEv(eff.clock.id,eff.clock.who)||addClock(eff.clock.id,{who:eff.clock.who||(who&&who.id)});if(c)tick(c,eff.clock.add||1)}
  if(eff.owe&&who)S.owe[who.id]=(S.owe[who.id]||0)-1;
  if(o.who===undefined&&eff.owe&&S.ev&&S.ev.who)S.owe[S.ev.who]=(S.owe[S.ev.who]||0)-1;           // 負數＝他欠你
  if(eff.lead){S.flags.lead=1;classmates().filter(p=>p.alive&&(p.lean==="留守"||p.lean==="聖母")).forEach(p=>{if(p.rel<3)p.rel=3})}
  if(eff.split)doSplit(!!eff.lead);
  if(eff.join&&eff.join!==1)joinFaction(eff.join);
  if(eff.flag)S.flags[eff.flag]=1;
  if(eff.dark){const w=who||(S.ev&&S.ev.who&&S.people[S.ev.who]);darken(w,eff.dark)}
  if(eff.small&&grade()==="F"){const h0=S.honor;S.honor=Math.min(100,S.honor+1);if(S.honor!==h0)log(`（幫了個小忙，榮譽 +1 → ${S.honor}；到 E 級以後小忙就不加了）`,"sys")}   // Michael 12-24 20:08
  if(eff.rescue){const p=classmates().find(x=>x.alive&&!x.role&&!x.captive&&x.at!==S.at&&!S.party.includes(x.id));if(p){p.at=S.at;expand(p);p.rel=Math.max(p.rel,4);
    const room=S.party.filter(id=>!S.people[id].legend).length<3;if(room)S.party.push(p.id);log(fill(`他是{p}。他現在信賴你${room?"，跟著你走（入隊了）":"（隊伍滿了，他留在這裡）"}。`,{p:p.n}),"sys")}}
  if(eff.free&&who){who.at=S.at;who.captive=false;news(eff.free===2?`${who.n}被搶回來了。`:`${who.n}被贖回來了。`)}
  if(eff.calm&&who){const c=clockByEv("grudge",who.id);if(c){c.fill=0;c.full=false;c.omened=false}}
  if(eff.leave&&who){S.party=S.party.filter(id=>id!==who.id);who.at=pick(["village","forest","camp"])}
  if(o.great&&eff.gold)S.silver+=Math.round(eff.gold*(S.ev&&EVENTS[S.ev.id].dbl&&S.ev.ver==="great"?1:0.5));   // dbl＝開頭說「報酬加倍」的就真的加倍
}

/* ───── BP：只從「第一次」來（五類 × 七級，每格只給一次） ───── */
function first(kind,lv){
  const k=kind+lv;if(S.firsts[k])return 0;
  const before=grade();S.firsts[k]=S.day;const add=BP_GIVE[gi(lv)];S.bp=Math.min(99,S.bp+add);
  log(`〔系統〕第一次「${kind}」${lv} 級：BP +${add}（${S.bp}）。`,"sys");
  if(grade()!==before){S.hp=hpMax();S.mp=mpMax();news(`有人升到了 ${grade()} 級。`);log(`〔系統〕你升到 ${grade()} 級。HP、MP 回滿；技能上限變成 ${GRADES[Math.min(6,gi(grade())+1)]}。`,"sys")}
  const t=titleOf(S.bp);if(t&&t!==S.flags.title){S.flags.title=t;news(`有人得到了「${t}」的稱號。`)}
  const tr=clockByEv("trial");if(tr)tick(tr,2);      // 試煉鐘：變強就會亮
  storyOnBp();
  return add;
}

/* ───── 技能 ───── */
const skCap=()=>GRADES[Math.min(6,gi(grade())+1)];
function learn(n,acts,lv){
  lv=GRADES[Math.min(gi(lv||"F"),gi(skCap()))];
  const have=S.skills.find(s=>s.n===n);
  if(have){if(gi(lv)>gi(have.lv)){have.lv=lv;log(`〔系統〕${n} 升到 ${lv}。`,"sys")}else log(`〔系統〕${n}你已經會了。`,"sys");return}
  S.skills.push(mkSkill(n,acts.length?acts:["戰鬥"],lv));log(`〔系統〕學會了「${n}」（${lv}）。`,"sys");
}
const usesLeft=s=>3-(s.used||0);
function integrate(idx){   // 整合：3 個同階 → 高一階（必成；代價是欄位）
  const sk=idx.map(i=>S.skills[i]).filter(Boolean);
  if(sk.length!==3)return {err:"要勾 3 個技能"};
  if(new Set(sk.map(s=>s.lv)).size!==1)return {err:"要同一個等級"};
  const lv=GRADES[gi(sk[0].lv)+1];if(!lv||gi(lv)>gi(skCap()))return {err:`超過技能上限（${skCap()}）`};
  const acts=uniq([].concat(...sk.map(s=>s.acts)));const n=sk[0].n+"・極";
  S.skills=S.skills.filter((s,i)=>!idx.includes(i));S.skills.push(mkSkill(n,acts,lv));
  log(`〔系統〕整合：${sk.map(s=>s.n).join("＋")} → ${n}（${lv}）。`,"sys");useSlot(1);return {ok:true};
}

/* ───── 判定：程式算優勢 → 玩家選付幾項代價 ───── */
const TAG_ACT={力氣大:"fight",武器熟練:"fight",身手好:"fight sneak",說話好聽:"talk lead",正直:"talk",追蹤:"search",手腳快:"sneak",天生魔力:"magic",
 腦子好:"search magic",懂藥草:"heal craft",看得穿謊話:"talk",預感:"search",會詛咒:"magic",勇氣:"fight lead",動物溝通:"animal",會殺價:"talk",
 長得好看:"talk",野性:"fight animal",不起眼:"sneak",誰都不防:"talk sneak",神的庇護:"heal",親近自然:"search animal",會騎馬:"fight",
 愛出頭:"lead",冷靜:"search",手巧:"craft",運動好:"fight sneak",溫柔:"talk heal",嘴巴壞:"",老好人:"talk",鑑定眼:"search",萬用語言:"talk",狼的朋友:"animal",看過石碑:"magic"};
const BAD_TAG={疲累:"all",重傷:"all",單手:"fight craft",跛腳:"fight sneak",瞎了一隻眼:"fight search",變醜:"talk"};
const actOk=(tag,act)=>(TAG_ACT[tag]||"").split(" ").includes(act);
function plan(q){
  const lines=[];let net=0;
  const og=q.lv?gi(q.lv):gi(grade()), mg=gi(grade());
  if(og>mg){net-=og-mg;lines.push([`對手 ${q.lv} 級，比你高 ${og-mg} 級`,-(og-mg)])}
  else if(og<mg){net+=1;lines.push([`對手比你低`,1])}
  const sk=q.sk!=null&&S.skills[q.sk];
  if(sk&&usesLeft(sk)>0&&(sk.acts.includes(ACTS[q.act])||sk.acts.includes(q.act))){net+=1;lines.push([`用【${sk.n}】（對路）`,1])}
  if(q.pack){net-=1;lines.push(["對方人多",-1])}
  const tg=S.tags.find(t=>actOk(t,q.act));if(tg){net+=1;lines.push([`標籤〔${tg}〕`,1])}
  if(q.act==="fight"&&S.gear.w&&gi(S.gear.w)>=og){net+=1;lines.push(["武器夠力",1])}
  const mate=partyP().find(p=>p.exp&&p.exp.tags.some(t=>actOk(t,q.act)));if(mate){net+=1;lines.push([`隊友 ${mate.n}`,1])}
  let bad=0;S.tags.forEach(t=>{const b=BAD_TAG[t];if(b&&(b==="all"||b.split(" ").includes(q.act))&&bad<2){bad++;net-=1;lines.push([`〔${t}〕`,-1])}});
  if(q.great){net+=1;lines.push(["運氣很好",1])}
  if(q.act==="fight"&&broken("eye")){net+=2;lines.push(["鑑定眼：看穿弱點",2])}
  if(q.act==="fight"&&S.fight&&S.fight.mon==="魔王"&&S.flags.vesperaAlly){net+=1;lines.push(["維斯佩拉站在你旁邊",1])}
  if(q.act==="fight"&&S.fight&&S.fight.mon==="九翼女神"&&keysN()>=5){net+=1;lines.push(["你知道她的真名",1])}
  if(net>2){lines.push([`優勢最多 +2`,2-net]);net=2}
  const need=Math.max(0,2-net);   // v0.4：基準 2 項（Muse 測：原本 1 項，幾乎都零代價）
  const need2=(q.act==="fight"&&og>=mg-1)?Math.max(1,need):need;   // v0.10（Michael 12-24 22:09 選 B）：戰鬥至少付 1 項，對手比你低 2 級以上才免費
  if(need2>need)lines.push(["打架至少付 1 項（對手比你低 2 級以上才免費）",0]);
  return {lines,net,need:need2,unit:Math.max(1,Math.ceil((25+8*og)/4*(S.gear.a?0.75:1))),og};
}
function openDraft(q){
  if(q.ev!=null&&S.ev&&S.ev.ver==="great")q.great=true;
  S.draft={q,sk:pickSkill(q.act),pay:{hp:0,mp:0,slot:0,item:null,owe:null,clock:null,clockN:0}};S.stats.judges++;
}
function pickSkill(act){let best=null;S.skills.forEach((s,i)=>{if(usesLeft(s)>0&&(s.acts.includes(ACTS[act])||s.acts.includes(act))&&best==null)best=i});return best}
function draftPlan(){const d=S.draft;return plan({...d.q,sk:d.sk})}
function payOptions(){
  const p=draftPlan(),d=S.draft;
  const items=Object.keys(S.items).filter(k=>S.items[k]>0);
  const owe=uniq(partyP().concat(here()).filter(x=>x.exp&&!x.captive).map(x=>x.id));
  const clocks=S.clocks.filter(c=>!c.done&&!c.full&&c.kind==="danger"&&(clockActive(c)||(S.ev&&c.key===S.ev.key)));
  const clk=clocks.find(c=>c.key===d.pay.clock);
  return {clockMax:clk?Math.min(3,clk.seg-clk.fill):3,hpMaxN:Math.max(0,Math.floor((S.hp-1)/p.unit)),mpMaxN:inf()?9:Math.floor(S.mp/2),items,owe,clocks,p};
}
function paidCount(){const y=S.draft.pay;return y.hp+y.mp+y.slot+(y.item?1:0)+(y.owe?1:0)+(y.clock?y.clockN:0)}
/* 自動付：先用 MP，再用 HP（留一半以上），再花時段，最後才動剩下的 HP。extra＝多付幾項（1＝大成功）。v0.20，Muse 10:00：每場都要連點三下 */
function autoPay(extra){
  if(!S.draft)return {err:"沒有要付的"};const o=payOptions(),y=S.draft.pay;Object.assign(y,{hp:0,mp:0,slot:0,item:null,owe:null,clock:null,clockN:0});
  let left=o.p.need+(extra||0);const take=(k,n)=>{n=Math.max(0,Math.min(n,left));y[k]+=n;left-=n};
  take("mp",o.mpMaxN);take("hp",Math.min(o.hpMaxN,Math.floor((S.hp-hpMax()/2)/o.p.unit)));take("slot",3);take("hp",o.hpMaxN-y.hp);
  return left>0?{err:"MP、HP、時段全用上還是不夠，要再用東西、人情，或讓危機走"}:{ok:true};
}
function resolveDraft(){
  const d=S.draft,p=draftPlan(),y=d.pay;
  if(y.item&&!(S.items[y.item]>0))y.item=null;       // 選了之後又把它賣掉、丟掉
  if(y.clock)y.clockN=Math.min(y.clockN,payOptions().clockMax);
  let paid=paidCount(),res=paid>=p.need+1?"大成功":paid>=p.need?"成功":"失敗";
  if(d.stop&&broken("stop")){res="大成功";log("〔時間停止〕世界停住了。你慢慢地把事情做完。","sys")}
  if(d.sk!=null&&S.skills[d.sk])S.skills[d.sk].used=(S.skills[d.sk].used||0)+1;
  if(y.hp)S.hp-=y.hp*p.unit;if(y.mp&&!inf())S.mp-=y.mp*2;
  if(y.item){S.items[y.item]--;if(!S.items[y.item])delete S.items[y.item]}
  if(y.owe){S.owe[y.owe]=(S.owe[y.owe]||0)+1;if(S.party.includes(y.owe)){const c=clockByEv("grudge",y.owe);if(c)tick(c,1)}}
  if(y.clock){const c=S.clocks.find(x=>x.key===y.clock);if(c)tick(c,y.clockN)}
  const costs=[y.hp?`HP −${y.hp*p.unit}`:"",y.mp?`MP −${y.mp*2}`:"",y.slot?`多花 ${y.slot} 個時段`:"",y.item?`用掉${y.item}`:"",y.owe?`欠${S.people[y.owe].n}人情`:"",y.clock?`${EVENTS[(S.clocks.find(x=>x.key===y.clock)||{}).ev]?.n||"危機"}走 ${y.clockN} 格`:""].filter(Boolean);
  log(`判定：${d.q.why||ACTS[d.q.act]}——要付 ${p.need} 項，付了 ${paid} 項${costs.length?"（"+costs.join("、")+"）":""} → ${res}`,"sys");
  S.draft=null;
  if(y.slot)useSlot(y.slot,true);
  return res;
}

/* ───── 打架：一場一次結算；頭目三段 ───── */
function startFight(o,src){
  let name,lv,boss=false,coin=false,kind="",talk=false;
  if(o.person){const p=S.people[o.person];name=p.n;lv=pGrade(p);kind="人";talk=true}
  else{const m=MONS[o.mon];name=o.mon;lv=m.lv;boss=!!m.boss;coin=!!m.coin;kind=m.kind;talk=!!m.talk;
    if(o.elite===undefined)o.elite=!m.boss&&!m.story&&rng()<0.2;      // 精英怪（魔物篇就有；v0.14 補上，Michael 12-25 00:28）：高一級、錢三倍、戰利品多一樣
    if(o.elite){lv=GRADES[Math.min(6,gi(lv)+1)];name="精英・"+name}}
  if(src&&src.ev!=null&&S.ev)lv=bumpLv(lv,S.ev.ver);
  S.fight={name,lv,boss,coin,kind,talk,person:o.person||null,mon:o.mon||null,elite:!!o.elite,stage:1,of:boss?3:1,src:src||null};
  log(`${name}（${lv} 級${boss?"，頭目：三段":""}${o.elite?"，精英：比一般的高一級":""}）。${o.mon?MONS[o.mon].d:""}`,"story");
  openDraft({act:"fight",lv,why:`打${name}${boss?`（第 1／3 段）`:""}`,fight:1,pack:o.mon?!!MONS[o.mon].pack:false,ev:src&&src.ev});
}
function afterFightJudge(res){
  const f=S.fight;
  if(f.parley&&res!=="失敗"){log(`你跟${f.name}談了起來。談成了，對方退開了。`,"story");const src=f.src;S.fight=null;if(src&&src.ev!=null&&S.ev)finishEv(src.ev,res);else useSlot(1);return}
  if(res==="失敗"&&f.src&&f.src.ev!=null&&S.ev){const ch=EVENTS[S.ev.id].ch[f.src.ev];if(ch&&ch.lose){S.fight=null;finishEv(f.src.ev,"失敗");return}}
  if(res==="失敗"){
    const p=plan({act:"fight",lv:f.lv});const dmg=p.unit;
    if(S.hp-dmg<=0&&!broken("deathless")){knockedOut(f.name);return}
    if(S.hp-dmg<=0){S.hp=1;log("你本來該死的，可是沒死。","story");const src=f.src;S.fight=null;if(src&&src.ev!=null&&S.ev)finishEv(src.ev,"失敗");else useSlot(1);return}
    S.hp-=dmg;log(`你沒打贏，挨了一下（HP −${dmg}），退了回來。`,"story");
    const src=f.src;S.fight=null;if(src&&src.ev!=null&&S.ev)finishEv(src.ev,"失敗");else if(src&&src.opening)afterAct();else useSlot(1);return;
  }
  if(f.stage<f.of){f.stage++;log(`第 ${f.stage-1} 段過了。`,"story");openDraft({act:"fight",lv:f.lv,why:`打${f.name}（第 ${f.stage}／3 段）`,fight:1,ev:f.src&&f.src.ev});return}
  log(`你打倒了${f.name}。`,"story");
  first("戰鬥",f.lv);
  if(broken("devour")){const m=f.mon&&MONS[f.mon],sk=m?m.core:(f.person&&S.people[f.person].exp?(()=>{const x=S.people[f.person].exp.skills[0];return x?[x.n,...x.acts]:null})():null);if(sk){log(`〔吞噬〕你吸收了${f.name}的力量。`,"sys");learn(sk[0],sk.slice(1),f.lv)}}
  if(f.mon&&!MONS[f.mon].story){const drop=COIN_DROP[gi(f.lv)]*(MONS[f.mon].pack?2:1)*(f.elite?3:1);S.silver+=drop;log(`撿到 ${money(drop)}。`,"sys");
    S.loot={mon:f.mon,lv:f.lv,n:broken("loot")?3:Math.min(3,(res==="大成功"?2:1)+(f.elite?1:0)),opts:lootOpts(f.mon,f.lv)};
    if(broken("loot")){const r=`${f.lv} 級的稀有素材`;if(addItem(r))log(`〔戰利品磁石〕多掉了一樣：${r}。`,"sys")}
    boardProgress("kill",f.mon);}
  const src=f.src;S.fight=null;
  if(src&&src.ev!=null&&S.ev)finishEv(src.ev,res);else if(src&&src.opening)afterAct();else useSlot(1);
}
function lootOpts(mon,lv){const m=MONS[mon],hi=lv!==m.lv?`（${lv}）`:"";     // 精英、變強的：名字後面寫等級，不跟普通的混在一起（v0.20：之前後拿的會蓋掉先拿的等級）
  return [{k:"mat",n:`${mon.replace("群","")}的素材${hi}`,d:`可以賣 ${money(COIN_DROP[gi(lv)])}`},
          {k:"core",n:`${mon.replace("群","")}的魔核${hi}`,d:broken("devour")?`吸收一次學會【${m.core[0]}】（${lv}）`:`跟武器一起拿給鐵匠，做成 ${lv} 級的魔法武器`},
          {k:"meat",n:"肉",d:"可以交換、送人"}];}
function takeLoot(i){
  const L=S.loot;if(!L)return;const o=L.opts[i];if(!o)return;
  if(!addItem(o.n))return {err:`背包滿了（最多 ${ITEM_CAP} 樣）。先到「背包」丟掉一些，或這份戰利品不要了`};if(o.k==="core")S.cores=Object.assign(S.cores||{},{[o.n]:{sk:MONS[L.mon].core,lv:L.lv}});
  log(`拿了：${o.n}。`,"sys");L.opts.splice(i,1);L.n--;if(L.n<=0||!L.opts.length)S.loot=null;
}
function skipLoot(){if(!S.loot)return;S.loot=null;log("剩下的戰利品你沒有拿。","sys")}
function discard(item){if(!(S.items[item]>0))return {err:"沒有這個東西"};S.items[item]--;if(!S.items[item])delete S.items[item];log(`丟掉了一份${item}。`,"sys");return {ok:true,msg:`丟掉了一份${item}`}}
function absorb(item){const c=(S.cores||{})[item];if(!c||!(S.items[item]>0))return {err:"沒有這個魔核"};
  if(!broken("devour"))return {err:"一般人吸收不了魔核（要「拆解（吞噬）」）。拿去給鐵匠做魔法武器，或拿去賣。"};
  const have=S.skills.find(s=>s.n===c.sk[0]);if(have&&gi(have.lv)>=gi(GRADES[Math.min(gi(c.lv),gi(skCap()))]))return {err:`「${c.sk[0]}」你已經會了，吸收也沒用。魔核可以拿去店裡賣。`};
  S.items[item]--;if(!S.items[item])delete S.items[item];learn(c.sk[0],c.sk.slice(1),c.lv);useSlot(1);return {ok:true}}
function knockedOut(by){   // Claude 定（v0.1）：HP 歸零＝倒下，不是死；醒來在營地或村子，多一條「重傷」
  partyP().forEach(p=>{log(fill(`你倒下的時候，{p}${personaOf(p).stress}。`,{p:p.n}),"story");darken(p,1)});
  S.fight=null;S.draft=null;S.hp=1;if(!hasTag("重傷"))S.tags.push("重傷");
  if(!S.flags.metGoddess){S.flags.metGoddess=1;log(`你被${by}打倒了。……你死了。`,"story");S.tags=S.tags.filter(t=>t!=="重傷");S.hp=Math.ceil(hpMax()/2);forceEvent("goddess_first");
    if(S.ev){const c=S.clocks.find(x=>x.key===S.ev.key);if(c)c.done=true;S.pending=S.pending.filter(k=>k!==S.ev.key);S.ev=null}afterAct();return}
  const to=S.visited.village?"village":"camp";S.at=to;S.party.forEach(id=>S.people[id].at=to);
  log(`你被${by}打倒了。醒來的時候，人在${PLACES[to].n}。身上多了〔重傷〕（要神殿或治療職業才能治）。`,"story");
  if(S.ev){const c=S.clocks.find(x=>x.key===S.ev.key);if(c)c.done=true;S.pending=S.pending.filter(k=>k!==S.ev.key);S.ev=null}
  nextDay(true);afterAct();
}

/* ───── 時間：8 個時段，不分類；有互動的 clock 才隨時間走 ───── */
function useSlot(n,quiet){
  for(let i=0;i<n;i++){S.slot++;if(S.slot>=8){nextDay(false);if(S.ended)return}}
  if(!quiet)afterAct();
}
function sleepNow(){
  const pl=PLACES[S.at];let good=true,txt="";
  if(pl.sleep==="bus")txt="你在大巴的座位上睡了一晚。";
  else if(pl.inn){if(S.silver>=PRICES.inn||broken("money")){if(!broken("money"))S.silver-=PRICES.inn;txt=`你在旅館的通鋪睡了一晚（${PRICES.inn} 銀）。`}else{good=false;txt="沒錢住旅館，你縮在屋簷下睡。"}}
  else if(S.items["露宿裝備"]>0)txt="你搭起露宿裝備，睡得還可以。";
  else{good=false;txt="你在野地裡睡，石頭頂著背，一直醒來。"}
  log(txt,"story");nextDay(true,good);
}
/* 系統的試煉：E～A 每一級一次，你到了那一級、前一級過了才會再亮（v0.20：之前只有 E 級，BP 全拿滿也只有 69，永遠到不了 S 級）。S 級是大神殿的那一個 */
const trialLv=()=>{const g=["E","D","C","B","A"].find(x=>!S.firsts["試煉"+x]);return g&&(g==="E"||gi(g)<=gi(grade()))?g:""};
const evLv=lv=>lv==="@trial"?trialLv()||"E":lv;
function nextDay(slept,good){
  // 一天結束：有互動的 clock 擲運氣骰往前走
  S.clocks.filter(c=>!c.done&&!c.full&&c.rate>0&&clockActive(c)).forEach(c=>tick(c,fortune(c.rate).ticks));
  S.day++;S.slot=0;S.talked={};S.skills.forEach(s=>s.used=0);
  S.tags=S.tags.filter(t=>t!=="疲累");
  if(slept){S.hp=hpMax()-(hasTag("重傷")?Math.floor(hpMax()/2):0);S.mp=mpMax();if(good===false)S.tags.push("疲累")}
  else{S.tags.push("疲累");log("你一整夜沒睡。","sys")}
  S.board=[];
  // 全班分裂是必須的（Claude 定：第 3 天結束還沒分，就在背景分）
  if(!S.split&&S.day>=4)doSplit(false,true);
  if(S.day>=4&&trialLv()&&!clockByEv("trial")){const c=addClock("trial");if(c&&c.done)Object.assign(c,{done:false,full:false,omened:false,fill:0})}
  // 黑化鐘：被關著的每兩天走一格；分裂之後每 7 天，狠的派系一半機會、其他一成機會走一格（世界自己在走，最多到 5）
  classmates().forEach(p=>{if(!p.alive)return;if(p.captive&&S.day%2===0)darken(p,1);
    if(S.split&&S.day%7===0&&(p.dark||0)<5&&!S.party.includes(p.id)&&rng()<(["獵殺","盜賊團","打架"].includes(p.lean)?0.5:0.1))darken(p,1)});   // 世界自己走最多到 5；6 格以上要有事（被關、被背叛、事件）
  storyDay();storyDeaths();
  if(S.day>=DAYS_TO_DEMON&&!S.ended){S.flags.demon=1}
  refillQueue();
}

/* ───── 全班分裂（各派照自己的欲求散開） ───── */
function doSplit(led,bg){
  if(S.split)return;S.split=true;
  classmates().forEach(p=>{if(!p.alive||S.party.includes(p.id))return;
    if(led&&(p.lean==="留守"||p.lean==="聖母"))return;
    const to=FACTIONS[p.lean].to;p.at=to||pick(["village","river","forest","ruin"]);
    if(p.lean==="獵殺"||p.lean==="盜賊團")darken(p,1);});
  const n=k=>classmates().filter(p=>p.lean===k).length;
  news(`全班分裂了：${Object.keys(FACTIONS).filter(k=>n(k)).map(k=>`${FACTIONS[k].n} ${n(k)} 人`).join("、")}。`);
  if(bg)log("〔廣播〕你不在的時候，營地分成好幾派散開了。","news");
  const c=clockByEv("camp_chaos");if(c){c.done=true;S.pending=S.pending.filter(k=>k!==c.key)}
  // 分裂之後：盜賊團抓了一個同學去換錢（贖金事件掛在強盜木堡）
  const vic=classmates().find(p=>p.alive&&!p.role&&!S.party.includes(p.id)&&p.lean==="留守");
  if(vic){vic.at="bandit";vic.captive=true;const r=addClock("ransom",{who:vic.id});if(r){r.on={t:"place",id:"bandit"};tick(r,2);tick(r,2)}}
  addClock("hero_recruit");
}
function joinFaction(k){S.faction=k;log(`你加入了${FACTIONS[k].n}。`,"sys");const to=FACTIONS[k].to;if(to&&to!==S.at)log(`他們要去${PLACES[to].n}。`,"sys")}

/* ───── 開場：哥布林／野獸襲擊（第一個事件，也是教學） ───── */
function startAttack(){
  const mon=rng()<0.5?"哥布林群":"野狼群";S.flags.attack=mon;
  log(`草叢裡衝出一群${mon.replace("群","")}，直撲大巴。有人尖叫，有人往車裡躲。`,"story");
  const ids=["friend","bully","hero"].map(r=>personByRole(r));
  ids.forEach(p=>expand(p));
  log(`${ids[2].n}（勇者）拔出劍衝了出去；${ids[1].n}把擋路的人推開，自己先躲；${ids[0].n}拉住你的袖子——她是你的青梅竹馬。`,"story");
  S.flags.opening=1;
  startFight({mon,elite:false},{opening:1});
}
function afterOpening(){
  S.flags.opening=0;
  addClock("camp_chaos");addClock("camp_wild");addClock("camp_daily");addClock("road_meet");
  if(canBeast())addClock("beast_talk");
  log("〔系統〕從現在開始，想做什麼都可以。打怪、救同學、逃跑，都是你自己的事。","sys");
}

/* ───── 行動（每個時段什麼都能做） ───── */
const roads=a=>ROADS.filter(r=>r[0]===a||r[1]===a).map(r=>({to:r[0]===a?r[1]:r[0],n:r[2]}));
function move(to){
  const r=roads(S.at).find(x=>x.to===to);if(!r)return {err:"從這裡過不去"};
  S.stats.menu++;
  if(r.n>=8){const d0=S.day,from=PLACES[S.at].n,kit=S.items["露宿裝備"]>0;for(let i=0;i<Math.floor(r.n/8);i++){nextDay(true,S.items["露宿裝備"]>0);if(S.ended)return {ok:true};if(S.flags.demon)break}log(`你從${from}出發，第 ${d0} 天走到第 ${S.day} 天，路上睡了 ${S.day-d0} 晚${kit?"，露宿裝備派上了用場":"。沒有露宿裝備，睡得很差"}。`,"story")}
  S.at=to;S.party.forEach(id=>S.people[id].at=to);
  log(`你走到了${PLACES[to].n}${r.n>1&&r.n<8?`（花了 ${r.n} 個時段）`:""}。${PLACES[to].d}`,"story");
  S.visited[to]=1;if(["荒野","木堡","角"].includes(PLACES[to].kind))first("探索",PLACES[to].lv);   // v0.9：走進城鎮不算探索
  catchUp(c=>(c.on.t==="place"&&c.on.id===to)||(c.on.t==="person"&&S.people[c.on.id]&&S.people[c.on.id].at===to));
  arrive(to);
  if(r.n>=8&&rng()<0.4){log("走到最後一段路，你發現有東西一路跟著你。","story");startFight({mon:pick(["野狼群","強盜","哥布林群"])});return {fight:true}}
  if(r.n>=8)afterAct();else useSlot(r.n);return {ok:true};
}
/* 打字「去＋地點」：不相鄰就照最短的路一站一站走；路上有事就停下來（Muse 測試報告 21:01） */
function travelTo(to){
  if(!PLACES[to])return {err:"沒有這個地方"};if(to===S.at)return {err:"你就在這裡"};
  if(roads(S.at).find(x=>x.to===to))return move(to);
  const prev={[S.at]:null},q=[S.at];
  while(q.length){const a=q.shift();if(a===to)break;roads(a).forEach(r=>{if(!(r.to in prev)){prev[r.to]=a;q.push(r.to)}})}
  if(!(to in prev))return {err:"不知道怎麼走過去"};
  const path=[];for(let x=to;x!==S.at;x=prev[x])path.unshift(x);
  log(`你決定去${PLACES[to].n}：${path.map(x=>PLACES[x].n).join("→")}。`,"sys");
  for(const x of path){const r=move(x);if(r&&r.err)return r;if(S.ended||S.fight||S.draft||S.ev||S.loot||S.phase!=="play"){if(S.at!==to)log(`你在${PLACES[S.at].n}停了下來。`,"sys");return {ok:true}}}
  return {ok:true};
}
function arrive(to){
  if(to==="river")addClock("old_sword");
  if(to==="ruin")addClock("stone");
  if(to==="village"){addClock("board_help");addClock("caravan")}
  if(to==="forest")addClock("hurt_mate");
  if(to==="bandit"){const c=clockByEv("qm_deliver");if(c)tick(c,1)}
  if(to==="forest"&&canBeast())addClock("beast_talk");
  storyArrive(to);
}
function explore(){
  S.stats.menu++;const pl=PLACES[S.at];
  if(storyAgain(S.at)){log(`你在${pl.n}又找了一遍。`,"story");useSlot(1);return {ok:true}}
  const ptc=S.clocks.find(c=>!c.done&&!c.full&&c.kind==="prog"&&c.on.t==="place"&&c.on.id===S.at);
  if(ptc){const E=EVENTS[ptc.ev];tick(ptc,2);log(ptc.full?`你在${pl.n}找到了：${E.n}。`:`你在${pl.n}四處看看。${E.omen||"好像有什麼事。"}（${E.n} ${ptc.fill}/${ptc.seg}）`,"story");useSlot(1);return {ok:true}}
  const finds0=S.at==="river"?"藥草":S.at==="forest"||S.at==="deep"?"木材":"石頭";
  const gatherJob=S.jobs.some(j=>!j.done&&j.kind==="gather"&&j.what===finds0);   // v0.17：接了採集委託，探索多半撿得到（Muse 08:32：委託靠運氣卡住）
  if(pl.mons&&rng()<(gatherJob?0.2:0.5)){const want=pl.mons.filter(m=>jobWant(m));startFight({mon:want.length&&rng()<0.7?pick(want):pick(pl.mons)});return {fight:true}}
  if(["村","城"].includes(pl.kind)){const np=here().find(p=>p.npc&&!p.met);
    if(np){log(fill(`你在${pl.n}逛了一圈。${np.job}{p}好像有話想說。（「人」裡找他說話）`,{p:np.n}),"story");useSlot(1);return {ok:true}}
    const kh=keyHintAt(S.at);if(kh&&rng()<0.5){log(`你在${pl.n}逛了一圈。${kh}`,"story");useSlot(1);return {ok:true}}
    const heard=S.heard||(S.heard=[]);const left=TOWN_RUMORS.filter(t=>!heard.includes(t));
    if(left.length){const t=pick(left);heard.push(t);log(`你在${pl.n}逛了一圈。${t}`,"story")}else log(`你在${pl.n}逛了一圈，聽到的都是講過的事。`,"story");useSlot(1);return {ok:true}}
  const finds=S.at==="river"?"藥草":S.at==="forest"||S.at==="deep"?"木材":"石頭";
  if(!addItem(finds)){useSlot(1);return {ok:true}}log(`你在${pl.n}四處看看，撿到一份${finds}。`,"story");boardProgress("gather",finds);useSlot(1);return {ok:true};
}
/* 接了討伐、還沒打夠的：在牠會出沒的地方按「打怪」一定找得到（v0.20，Muse 10:00：之前只有六成） */
const jobWant=m=>S.jobs.some(j=>!j.done&&j.kind==="kill"&&j.what===m&&j.got<j.n);
function hunt(){
  const pl=PLACES[S.at];if(!pl.mons)return {err:"這裡沒有可以打的東西"};
  S.stats.menu++;const want=pl.mons.filter(m=>jobWant(m));
  startFight({mon:want.length?pick(want):pick(pl.mons)});return {fight:true};
}
/* 話從卡長出來（Michael 12-24 19:39）：態度一句、想要一句、舊帳或身上的鐘一句 */
function talkLines(p,firstTime){
  const P=personaOf(p),L=[],st=STANCE[p.rel]||STANCE[2];
  L.push(`${firstTime?"你第一次好好跟{p}說話。{p}"+P.say+"，":"{p}"}${pick(Array.isArray(st)?st:[st])}。`);
  // 想要：友好以上說一次就記住；之後偶爾提，不每次講
  if(p.exp.want&&(p.rel>=3||hasTag("鑑定眼"))&&(!p.saidWant||rng()<0.15)){p.saidWant=1;L.push(pick(WANT_SAY).replace("{w}",p.exp.want))}
  else if(!p.saidWant&&firstTime&&rng()<0.5)L.push(pick(WANT_HINT));
  const c=S.clocks.find(x=>x.who===p.id&&!x.done&&x.fill>0&&EVENTS[x.ev].omen&&x.ev!=="rel_up");
  if(c)L.push(EVENTS[c.ev].omen);
  else if((p.dark||0)>=4)L.push((p.dark||0)>=6?"{p}說話的時候，眼睛裡好像有什麼黑色的東西。":"{p}的眼神有點陰。");
  else if(p.scar&&firstTime)L.push(`你注意到他${p.scar}。他頭上浮著面板：${pGrade(p)} 級。他自己看不見。`);
  else if(p.debt&&firstTime)L.push(`你想起來：${p.debt}。`);
  else if(!firstTime){const told=S.told||(S.told=[]);const nw=S.news.slice(-5).filter(n=>!n.t.includes(p.n)&&!told.includes(n.t));const t=pick(NOW_SAY.filter(x=>!(x.includes("{day}")&&S.day<3)&&!(x.includes("待得有點煩")&&S.day<5)&&!(x.includes("守夜")&&S.day<2)));
    const n1=nw.length?pick(nw).t:"";if(n1){told.push(n1);if(told.length>40)told.shift()}
    if(!t.includes("{news}")||n1)L.push(t.replace("{news}",n1).replace("{day}",S.day).replace("{at}",PLACES[p.at].n))}
  if(p.rel>=4&&!p.exp.know&&!p.world&&rng()<0.3){p.exp.know=true;L.push(`{p}說了一件沒跟別人說過的事：他${p.exp.knot.replace("他／她","他")}。`)}
  // 第二句以後不再叫全名（Muse 21:01／00:22：每句都重複全名）
  let out=L.join(""),n=0;out=out.replace(/\{p\}/g,()=>n++===0?"{p}":"他");return out;
}
function qmTalk(p){
  if(!S.flags.qm_asked){S.flags.qm_asked=1;const c=addClock("qm_debt",{who:p.id});if(c){c.fill=c.seg;c.full=true;queueEvent(c)}return}
  if(S.flags.qm_done&&!S.flags.qm_paid){S.flags.qm_paid=1;S.gear.w=gi(S.gear.w||"F")>=gi("E")?S.gear.w:"E";relStep(p,1);
    log("你把話帶到了。老軍需官點點頭，從櫃台後面拿出一把劍：「說好的。」（武器換成 E 級）","story")}
}
function talkTo(id){
  const p=S.people[id];if(!p||!p.alive)return {err:"人不在"};
  if(p.at!==S.at&&!S.party.includes(id))return {err:`${p.n}不在這裡`};
  if(p.captive)return {err:`${p.n}被關著`};
  S.stats.menu++;
  const firstTime=!p.met;p.met=1;expand(p);   // v0.19：看「說過話沒有」，不看卡展開沒有（鑑定眼一打開「人」就展開，害人家第一次的話都沒講）
  S.lastTalk=id;S.lastTalkN=(S.logN||0)+1;
  log(fill(talkLines(p,firstTime),{p:p.n}),"story");
  if(p.role==="qm")qmTalk(p);
  if(p.npc&&firstTime){const wn=WORLD_NPCS.find(x=>x.id===p.npc);if(wn&&wn.tell){log(fill(wn.tell,{p:p.n}),"story");(S.heard||(S.heard=[])).push(wn.tell)}}
  if(!S.talked["d"+id]&&p.rel>=3&&(p.dark||0)>=3){S.talked["d"+id]=1;darken(p,-1);log(fill("{p}跟你說完話，臉色好了一點。",{p:p.n}),"story")}
  if(!S.talked[id]&&p.rel>=2&&(p.rel<5||(p.rel===5&&p.exp.know))){S.talked[id]=1;p.relFill++;
    const need=REL_SEG[p.rel]||8;log(`（${p.n}：${REL[p.rel]}，往下一階 ${Math.min(p.relFill,need)}/${need}）`,"sys");if(p.relFill>=need){const c=addClock("rel_up",{who:id});if(c){c.seg=need;c.fill=need;c.full=true;queueEvent(c)}}}
  if(p.role==="friend"){const c=clockByEv("childhood",id);if(c)tick(c,1)}
  useSlot(1);return {ok:true};
}
function eatWith(id){if(!["早飯","晚飯"].includes(SLOTS[S.slot]))return {err:"現在不是吃飯時間"};log("吃飽了。","sys");if(id)return talkTo(id);useSlot(1);return {ok:true}}
function invite(id){
  const p=S.people[id];if(!p||p.at!==S.at)return {err:"人不在"};
  if(S.party.filter(id=>!S.people[id].legend).length>=3)return {err:"隊伍最多 3 個人"};
  if(p.captive)return {err:`${p.n}被關著`};
  if(p.world)return {err:`${p.n}走不開`};
  if(p.rel<4)return {err:`${p.n}對你還只是「${REL[p.rel]}」，要到「信賴」才會答應`};
  const B=BOTTOMS.find(b=>b.t===p.bottom);if(B&&B.chk==="badname"&&S.honor<35)return {err:fill(`{p}搖頭：他${p.bottom}。（你的榮譽 ${S.honor}）`,{p:p.n})};
  S.party.push(id);expand(p);const gc=addClock("grudge",{who:id});if(gc&&gc.done)Object.assign(gc,{done:false,full:false,omened:false,fill:0});log(`${p.n}加入了你的隊伍。`,"sys");useSlot(1);return {ok:true};
}
function dismiss(id){if(S.people[id]&&S.people[id].legend)return {err:"他是你召喚來的，不會離開"};S.party=S.party.filter(x=>x!==id);const p=S.people[id];darken(p,1);if(p)log(`${p.n}離開了隊伍，留在${PLACES[S.at].n}。`,"sys");return {ok:true}}
function teachList(){
  // v0.17：付學費一定學得到（Michael：付學費一定可以學到技能），陌生以上就行；欠人情要友好
  return here().concat(partyP()).filter(p=>p.exp&&!p.captive&&(p.rel>=2||broken("copy"))).flatMap(p=>p.exp.skills.filter(s=>!S.taught[p.id+s.n]&&!S.skills.find(x=>x.n===s.n)).map(s=>({p,s})));
}
/* 學費照「學到的等級」算：老師再強，學到的也不會超過你的技能上限 */
const teachPrice=s=>TEACH_BY_LV[Math.min(gi(s.lv),gi(skCap()))];
function teach(pid,skn,how){   // 去學：付學費一定學到（學費＝老師的欲求）
  const p=S.people[pid],s=p&&p.exp&&p.exp.skills.find(x=>x.n===skn);if(!s)return {err:"他不會這個"};
  const fee=teachPrice(s);if(broken("copy"))how="copy";
  else if(how==="gold"){if(S.silver<fee&&!broken("money"))return {err:`錢不夠（學費 ${money(fee)}，你有 ${money(S.silver)}）`};if(!broken("money"))S.silver-=fee}
  else{if(p.rel<3)return {err:`${p.n}跟你還不熟，不肯讓你欠人情（要「友好」）；付學費就行`};S.owe[pid]=(S.owe[pid]||0)+1}
  S.taught[pid+skn]=1;learn(s.n,s.acts,s.lv);first("人",pGrade(p));
  log(how==="copy"?`你看${p.n}用了一次【${s.n}】，就學會了。`:`${p.n}教你【${s.n}】。學費：${how==="gold"?money(fee):"欠他一個人情"}。`,"story");useSlot(1);return {ok:true};
}
function rest(){S.stats.menu++;const h=Math.ceil(hpMax()/4);S.hp=Math.min(hpMax(),S.hp+h);const tired=hasTag("疲累");S.tags=S.tags.filter(t=>t!=="疲累");log(`你休息了一會兒（HP +${h}${tired?"，〔疲累〕消了":""}）。`,"sys");useSlot(1);return {ok:true}}

/* 村子：旅館、店、神殿、委託板 */
/* 已經有一樣好的：不讓你白花錢（v0.20：之前買鐵劍會把更好的武器換掉） */
const ownWhy=it=>it.gear&&S.gear.w&&gi(S.gear.w)>=gi(it.gear)?`你的武器（${S.gear.w} 級）不比它差`:it.armor&&S.gear.a?"你已經穿著皮甲":it.k==="house"&&S.flags.house?"你已經有房子了":"";
function buy(k){const it=SHOP.find(x=>x.k===k);const pl=PLACES[S.at];if(!it||!pl.shop)return {err:"這裡沒有店"};if(it.only&&it.only!==S.at)return {err:"這裡不賣"};
  if(S.silver<it.p&&!broken("money"))return {err:`錢不夠，沒買成：${it.n}要 ${money(it.p)}，你有 ${money(S.silver)}`};
  const own=ownWhy(it);if(own)return {err:own};
  if(!it.gear&&!it.armor&&it.k!=="house"&&bagFull(it.n))return {err:`背包滿了（最多 ${ITEM_CAP} 樣），沒買成`};if(!broken("money"))S.silver-=it.p;
  if(it.gear)S.gear.w=it.gear;else if(it.armor)S.gear.a=1;else if(it.k==="house")S.flags.house=1;else addItem(it.n);
  log(`買了${it.n}（${money(it.p)}）。`,"sys");return {ok:true,msg:`買了${it.n}（−${money(it.p)}）`}}
function drink(){if(!(S.items["治療藥水"]>0))return {err:"沒有藥水"};S.items["治療藥水"]--;if(!S.items["治療藥水"])delete S.items["治療藥水"];S.hp=Math.min(hpMax(),S.hp+Math.ceil(hpMax()/2));log("喝了治療藥水。","sys");return {ok:true}}
/* 賣價：素材＝那一級掉的錢、魔核兩倍、稀有素材五倍、店裡買的半價、其他（肉、木材、藥草……）1 銀。v0.19：之前只有素材賣得掉 */
function itemPrice(item){
  const it=SHOP.find(x=>x.n===item);if(it)return Math.max(1,Math.floor(it.p/2));
  const c=(S.cores||{})[item];if(c)return COIN_DROP[gi(c.lv)]*2;
  const r=/^([FEDCBAS]) 級的稀有素材$/.exec(item);if(r)return COIN_DROP[gi(r[1])]*5;
  const m=/(.+)的素材(?:（([FEDCBAS])）)?$/.exec(item);if(m){if(m[2])return COIN_DROP[gi(m[2])];const mon=Object.keys(MONS).find(k=>k.replace("群","")===m[1]);return COIN_DROP[gi(mon?MONS[mon].lv:"F")]}
  return 1;
}
function sell(item){if(!PLACES[S.at].shop)return {err:"這裡沒有店"};if(!(S.items[item]>0))return {err:"沒有這個東西"};const p=itemPrice(item);
  S.items[item]--;if(!S.items[item])delete S.items[item];S.silver+=p;log(`賣了${item}（${money(p)}）。`,"sys");return {ok:true,msg:`賣了${item}，+${money(p)}`}}
function heal(tag,how){const pl=PLACES[S.at];if(!pl.temple)return {err:"這裡沒有神殿"};if(!hasTag(tag))return {err:"你沒有這個傷"};
  if(how==="gold"){if(S.silver<PRICES.heal_tag&&!broken("money"))return {err:`錢不夠（${money(PRICES.heal_tag)}）`};if(!broken("money"))S.silver-=PRICES.heal_tag}
  else{S.owe.temple=(S.owe.temple||0)+1}
  S.tags=S.tags.filter(t=>t!==tag);log(`神殿的祭司${NPC_NAMES[(Object.keys(PLACES).indexOf(S.at)*5+3)%NPC_NAMES.length]}治好了〔${tag}〕。${how==="gold"?"":"你欠神殿一個人情。"}`,"story");useSlot(1);return {ok:true}}
/* 委託板：接著還沒交的、交完 5 天內的同一件不再出現 */
const boardOk=b=>!S.jobs.find(j=>j.base===b.id&&!j.done)&&!(S.jobDone&&S.jobDone[b.id]!=null&&S.day-S.jobDone[b.id]<5);
function genBoard(){
  if(S.board.length&&S.boardAt===S.at)return S.board;S.boardAt=S.at;const lv="F";
  if(S.at==="capital"){S.board=[{id:"c1",t:"討伐：深林的灰熊",kind:"kill",what:"灰熊",n:1,lv:"E",pay:BOARD_PAY[1]*2},
    {id:"c2",t:"討伐：深林的霍布哥布林",kind:"kill",what:"霍布哥布林",n:1,lv:"E",pay:BOARD_PAY[1]*2},
    {id:"c3",t:"討伐：木堡的強盜",kind:"kill",what:"強盜",n:2,lv:"E",pay:BOARD_PAY[2]}].filter(boardOk);return S.board}
  if(S.at!=="village"){   // v0.11：其他城鎮——附近荒野的魔物
    const near=roads(S.at).map(r=>r.to).filter(k=>PLACES[k].mons);const ms=uniq(near.flatMap(k=>PLACES[k].mons.filter(m=>!MONS[m].story)));
    S.board=ms.slice(0,3).map((m,i)=>({id:S.at+i,t:`討伐：${PLACES[near.find(k=>PLACES[k].mons.includes(m))].n}的${m}`,kind:"kill",what:m,n:1,lv:MONS[m].lv,pay:BOARD_PAY[gi(MONS[m].lv)]})).filter(boardOk);return S.board}
  S.board=[{id:"b1",t:"討伐：森林裡的野狼",kind:"kill",what:"野狼群",n:1,lv,pay:BOARD_PAY[0]},
           {id:"b2",t:"採集：河邊的藥草 2 份",kind:"gather",what:"藥草",n:2,lv,pay:BOARD_PAY[0]},
           {id:"b3",t:"討伐：遺跡附近的狗頭人",kind:"kill",what:"狗頭人",n:1,lv:"E",pay:BOARD_PAY[1]}].filter(boardOk);
  return S.board;
}
function takeJob(id){const b=S.board.find(x=>x.id===id);if(!b)return {err:"沒有這件"};if(S.jobs.filter(j=>!j.done).length>=2)return {err:"同時最多接 2 件"};
  S.jobs.push({...b,base:b.id,id:b.id+S.day,got:b.kind==="gather"?(S.items[b.what]||0):0,done:false});S.board=S.board.filter(x=>x.id!==id);log(`接了委託：${b.t}。`,"sys");return {ok:true}}
function boardProgress(kind,what){S.jobs.filter(j=>!j.done&&j.kind===kind&&(j.what===what)).forEach(j=>{if(kind==="kill"&&j.got>=j.n)return;j.got=kind==="gather"?(S.items[what]||0):j.got+1;
  log(`〔委託〕${j.t}：${Math.min(j.got,j.n)}/${j.n}${j.got>=j.n?"，做完了，回有委託板的地方交":""}。`,"sys")})}
function turnIn(){const pl=PLACES[S.at];if(!pl.board)return {err:"這裡沒有委託板"};let n=0;
  S.jobs.filter(j=>!j.done).forEach(j=>{const ok=j.kind==="gather"?(S.items[j.what]||0)>=j.n:j.got>=j.n;if(!ok)return;
    if(j.kind==="gather"){S.items[j.what]-=j.n;if(!S.items[j.what])delete S.items[j.what]}
    j.done=true;(S.jobDone||(S.jobDone={}))[j.base]=S.day;S.silver+=j.pay;S.honor=Math.min(100,S.honor+2);first("委託",j.lv);log(`交了委託：${j.t}（${money(j.pay)}）。`,"sys");n++});
  return n?{ok:true}:{err:"還沒有做完的委託"}}

/* ───── 快進：說一句話就結算，不給週曆 ───── */
function fastForward(kind){
  S.stats.ff++;const start=S.day;let guard=0;
  if(kind==="work"){if(!PLACES[S.at].inn)return {err:"要在有旅館的地方才能打工"};
    for(let i=0;i<7;i++){S.silver+=3;sleepNow();if(S.ended||S.flags.demon||S.pending.some(k=>{const c=S.clocks.find(x=>x.key===k);return c&&eventReady(c)}))break}
    log(`你打了 ${S.day-start} 天工（每天 3 銀，住旅館 1 銀）。`,"sys");afterAct();return {ok:true}}
  // 過到有事：一直過日子，直到有事件、有新的傳聞，或 30 天
  const seen=S.news.length;
  while(guard++<30&&!S.ended){sleepNow();
    if(S.pending.some(k=>{const c=S.clocks.find(x=>x.key===k);return c&&eventReady(c)})||S.news.length>seen||S.flags.demon)break}
  log(`過了 ${S.day-start} 天。`,"sys");afterAct();return {ok:true};
}

/* ───── 結局 ───── */
function retire(){const k=S.flags.house?"rich":(S.silver<500&&!broken("money"))?"wander":"plain";endGame(k);return {ok:true}}   // Michael 21:57：平凡（隨時）、流浪者（貧窮）、富裕（有房子）；「貧窮」＝不到 5 金（Claude 定）
function endGame(k,who){S.ended={k,day:S.day,who:who&&who.n};S.phase="end";const e=ENDINGS.find(x=>x.k===k);log(`${fill(END_TXT[k]||"",{p:S.ended.who})}\n〔結局〕${e.n}。`,"story");
  try{const m=JSON.parse(localStorage.getItem("isekai1_ends")||"{}");if(!m[k])m[k]=S.day;localStorage.setItem("isekai1_ends",JSON.stringify(m))}catch(e){}}

/* ───── 每個行動之後：看有沒有事件要發生 ───── */
function afterAct(){
  if(S.ended)return;
  refillQueue();
  if(S.flags.opening&&!S.fight&&!S.draft){afterOpening()}
  if(S.flags.demon&&!S.ended&&!S.flags.demonDuel){storyDemon();if(S.ended)return}
  maybeFire();
}

/* ───── 陣營標籤（從帳本算：善惡看榮譽－惡名，守序混亂看守約守法） ───── */
function alignTag(){const ge=S.honor>=65?"善良":S.honor<=35?"邪惡":"中立",lc=S.law>=2?"守序":S.law<=-2?"混亂":"中立";return ge===lc?"絕對中立":lc+ge}

/* ───── 打字：程式先認，認不出來才給 AI ───── */
const PLACE_ALIAS={port:["灰帆港","港"],reef:["霧礁海岸","霧礁","海岸"],cape:["世界盡頭的海岬","海岬"],fort:["霜牆要塞","要塞"],tundra:["凍原"],glacier:["冰川"],gravev:["守墓村"],battlefield:["古戰場","戰場"],stones:["死亡石陣","石陣"],
 minetown:["黑岩礦鎮","礦鎮"],ash:["灰燼荒地","荒地"],volcano:["火山中央","火山"],rainv:["雨牧村"],highland:["雷鳴高原","高原"],cloud:["閃電之雲","雷雲"],deep:["深林"],camp:["營地","大巴"],forest:["黑松","森林"],river:["銀溪","河"],village:["邊境村","村"],ruin:["遺跡","石碑"],bandit:["強盜木堡","木堡","強盜窩"],capital:["王都"]};
const S2T={吗:"嗎",说:"說",话:"話",聊:"聊",学:"學",战:"戰",斗:"鬥",猎:"獵",觉:"覺",睡:"睡",饭:"飯",饱:"飽",队:"隊",请:"請",邀:"邀",门:"門",开:"開",遗迹:"遺跡",遗:"遺",迹:"跡",边:"邊",村:"村",营:"營",地:"地",森:"森",林:"林",河:"河",们:"們",这:"這",里:"裡",过:"過",天:"天",钱:"錢",卖:"賣",买:"買",药:"藥",治:"治",疗:"療",退:"退",休:"休",寻:"尋",找:"找",东:"東",西:"西",探:"探",索:"索",采:"採",集:"集",打:"打",怪:"怪",跟:"跟",去:"去",到:"到",吃:"吃",点:"點",时:"時",间:"間",快:"快",进:"進",王:"王",都:"都",寨:"寨",深:"深",
 雾:"霧",礁:"礁",尽:"盡",头:"頭",霜:"霜",墙:"牆",冻:"凍",战:"戰",场:"場",阵:"陣",矿:"礦",镇:"鎮",烬:"燼",灰:"灰",鸣:"鳴",闪:"閃",电:"電",云:"雲",狩:"狩",调:"調",
 铃:"鈴",桥:"橋",渡:"渡",冈:"岡",长:"長",后:"後",远:"遠",齐:"齊",斋:"齋",優:"優",优:"優",飒:"颯",阳:"陽",凑:"湊",诚:"誠",辉:"輝",莲:"蓮",樱:"櫻",叶:"葉",绫:"綾",绪:"緒",实:"實",纱:"紗",爱:"愛",结:"結",启:"啟",织:"織",凉:"涼",达:"達",枫:"楓",遥:"遙",丽:"麗",罗:"羅",兰:"蘭",艾:"艾",伦:"倫",贝:"貝",温:"溫",奥:"奧",玛:"瑪",欧:"歐",盖:"蓋",尔:"爾",伊:"伊"};
const toTrad=t=>[...String(t||"")].map(c=>S2T[c]||c).join("");
function localParse(text){
  const t=toTrad(text).trim();if(!t)return null;
  const placeHit=(Object.keys(PLACE_ALIAS).flatMap(k=>PLACE_ALIAS[k].filter(a=>t.includes(a)).map(a=>[k,a.length])).sort((a,b)=>b[1]-a[1])[0]||[])[0];   // 對到最長的名字：「守墓村」不會變成「村」
  if(/^(去|到|走去|前往|回)/.test(t)&&placeHit)return {act:"move",to:placeHit};
  if(/睡/.test(t))return {act:"sleep"};
  if(/吃/.test(t))return {act:"eat"};
  if(/退休/.test(t))return {act:"retire"};
  if(/過到有事|快進|跳過/.test(t))return {act:"ff"};
  if(/打工/.test(t))return {act:"work"};
  if(/休息/.test(t))return {act:"rest"};
  const p=Object.values(S.people).find(x=>x.alive&&t.includes(toTrad(x.n)));   // 名字也轉一次：「優斗」的斗會被轉成鬥
  if(p&&/學/.test(t))return {act:"teach",who:p.id};
  if(p&&/隊|一起|跟我走/.test(t))return {act:"invite",who:p.id};
  if(p)return {act:"talk",who:p.id};
  if(/打|狩獵|打獵|戰鬥|殺/.test(t))return {act:"hunt"};
  if(/採|撿|找東西/.test(t))return {act:"explore"};
  if(/探索|看看|逛|調查/.test(t))return {act:"explore"};
  return null;
}
function doAct(a){
  if(!a)return {err:"聽不懂"};
  switch(a.act){
    case"move":return travelTo(a.to);case"sleep":sleepNow();afterAct();return {ok:true};case"eat":return eatWith(a.who);
    case"retire":return retire();case"ff":return fastForward("ff");case"work":return fastForward("work");case"rest":return rest();
    case"talk":return talkTo(a.who);case"invite":return invite(a.who);case"hunt":return hunt();case"explore":return explore();
    case"teach":{const l=teachList().find(x=>x.p.id===a.who);return l?teach(a.who,l.s.n,S.silver>=teachPrice(l.s)||broken("money")?"gold":"owe"):{err:"沒有可以跟他學的（要先跟他說過話、他在這裡、而且他會你不會的）"}}
  }
  return {err:"聽不懂"};
}
if(typeof module!=="undefined")module.exports={};

/* ───── 判定卡的出口（畫面和機器人共用） ───── */
function commitDraft(){
  if(!S.draft)return null;const q=S.draft.q;const res=resolveDraft();
  if(S.fight)afterFightJudge(res);else if(q.ev!=null&&S.ev)finishEv(q.ev,res);
  else if(q.free){log(res==="失敗"?`沒做成：${q.why}。`:`${res==='大成功'?'做得很漂亮':'做到了'}：${q.why}。`,"story");useSlot(1)}
  else afterAct();
  return res;
}
/* 自由行動：玩家打的話，程式只認「用什麼做法、對手多強」，照樣付代價判定（v0.1：成功只記一句，不給東西） */
function freeAct(act,why,lv){if(!ACTS[act])act="search";S.stats.menu++;openDraft({act,lv:GRADES.includes(lv)?lv:grade(),why:String(why||ACTS[act]).slice(0,40),free:1});return {judge:true}}
function cancelDraft(){   // 返回：換別的做法（不扣東西）
  if(!S.draft)return;S.draft=null;
  if(S.fight){if(S.fight.stage>1){log("你退開了，這一場沒打完。","sys")}S.fight=null}
  afterAct();
}
function pickFaction(k){if(!FACTIONS[k])return;joinFaction(k);S.flags.pickFaction=0;afterAct()}
function breakWorld(){if(!S.gift||!S.gift.broken)return {err:"你沒有破壞型的金手指"};endGame("broken");return {ok:true}}
function demonChoice(face){endGame(face?"demon1":"demon2")}
