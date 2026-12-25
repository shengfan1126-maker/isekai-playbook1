/* isekai-playbook1｜ui.js：畫面。只管顯示和按鈕；數字、判定、事件都在 engine.js。
   設定頁、彈出頁、存檔匯出匯入照搬劇本 2（isekai-playbook7）。 */
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"]/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[m]));
const SAVE_KEY="isekai1_save";
let toast="",busy=false,giftArm=null,retireArm=false,breakArm=false;
const narrOn=()=>ls.g("isekai1_narr")!=="0";

function save(){ls.s(SAVE_KEY,JSON.stringify(S))}
function load(){try{const t=ls.g(SAVE_KEY);if(t){const o=JSON.parse(t);if(o&&o.ver===VER){S=o;return true}}}catch(e){}return false}

/* ───── 狀態 ───── */
const BAD_SHOW=["疲累","重傷","單手","跛腳","瞎了一隻眼","變醜"];
const BAD_HINT={疲累:"沒住旅館、沒有露宿裝備、或整夜沒睡就會累；按「休息」或好好睡一晚就消",重傷:"要到神殿治"};
function renderStatus(){
  if(!S.job){$("status").innerHTML=`<div class="row"><span>第 <b>${S.day}</b> 天 ${SLOTS[S.slot]}</span><span>${esc(PLACES[S.at].n)}</span></div>`;return}
  const t=titleOf(S.bp),bad=S.tags.filter(x=>BAD_SHOW.includes(x));
  const left=Math.max(0,DAYS_TO_DEMON-S.day);
  $("status").innerHTML=`<div class="row"><span>第 <b>${S.day}</b> 天・${SLOTS[S.slot]}</span><span>${esc(PLACES[S.at].n)}</span><span class="note">魔王復活倒數 ${left} 天</span></div>
  <div class="row"><span><b>${grade()}</b> 級 BP <b>${S.bp}</b>${t?`（${t}）`:""}</span><span>HP <b>${S.hp}</b>/${hpMax()}</span><span>MP <b>${inf()?"∞":S.mp}</b>/${inf()?"∞":mpMax()}</span><span>${broken("money")?"錢 ∞":money(S.silver)}</span><span>幸運 ${S.luck} 顆骰</span>${S.flags.keyOn?`<span>鑰匙 ${keysN()}／5</span>`:""}</div>
  <div class="note">${esc(S.job)}・${esc(S.gift?S.gift.n:"")}・${alignTag()}・榮譽 ${S.honor}${S.faction?`・${FACTIONS[S.faction].n}`:""}・隊伍 ${S.party.length?partyP().map(p=>esc(p.n)).join("、"):"一個人"}</div>
  ${bad.length?`<div class="note bad-t">${bad.map(x=>`〔${x}〕${BAD_HINT[x]?`<small>${BAD_HINT[x]}</small>`:""}`).join(" ")}</div>`:""}`;
}
const LOG_CLS={story:"story",sys:"act",news:"letter",you:"act",narr:"narr"};
function renderLog(){
  $("logbox").innerHTML=S.log.slice(-160).reverse().map(e=>`<div class="l ${LOG_CLS[e.who]||"act"}"><small>第${e.d}天 ${SLOTS[e.s]||""}</small>${esc(e.t)}</div>`).join("");
}

/* ───── 中間的面板：現在要你決定的事 ───── */
function busyNow(){return !!(S.draft||S.ev||S.loot||S.flags.pickFaction||S.phase!=="play"||busy)}
function renderPanel(){
  const P=$("panel");let h="";
  if(S.phase==="job"){
    const grp=[["基礎",0],["進階",3],["特殊",6]];
    h=`<div class="box"><b>〔系統〕選你的職業</b><div class="note">面板上浮出 10 個職業：3 基礎、3 進階、3 特殊，最後一格自己寫（程式照名字猜標籤）。不喜歡就換一批。</div>
      ${grp.map(([g,i])=>`<div class="lbl">${g}</div><div class="chips">${S.offer.slice(i,i+3).map(n=>{const j=jobByName(n);return `<button data-job="${esc(n)}">${esc(n)}<br><small>${esc(j.tags.join("、"))}</small></button>`}).join("")}</div>`).join("")}
      <div style="margin:8px 0"></div>
      <button id="reroll" ${(S.flags.reroll||0)>=10?"disabled":""}>${(S.flags.reroll||0)>=10?"換一批（10 次用完了）":`換一批（所有職業裡抽，還能換 ${10-(S.flags.reroll||0)} 次）`}</button>
      <div class="lbl">第 10 個：自己寫</div><input id="cjob" maxlength="10" placeholder="例如：幸運盜賊、鑑定師"><button id="cjobok" style="margin-top:4px">用這個</button></div>`;
  }else if(S.phase==="gift"){
    h=`<div class="box"><b>〔系統〕選一個金手指</b>${S.inherit?`<div class="note">再開一輪：神兵會跟著你。上一輪的金手指是「${esc((GIFTS.find(x=>x.k===S.inherit.gift)||{}).n||"")}」，可以照樣選。</div>`:""}<div class="note">最後三個是「破壞型」：${esc(BROKEN_WARN)}</div>
      ${GIFTS.map(g=>`<div class="rr"><span><b>${esc(g.n)}</b>${g.broken?" ⚠":""}<br><small class="note">${esc(g.d)}</small>${g.ask&&giftArm===g.k?`<br><input id="gask" maxlength="16" placeholder="召喚什麼？例：會說話的墮天使">`:""}</span><button data-gift="${g.k}" class="${g.broken?"bad":""}">${giftArm===g.k?"確定拿":"選"}</button></div>`).join("")}</div>`;
  }else if(S.phase==="demon"){
    h=`<div class="box enc"><b>魔王復活了。</b><div class="note">第 ${DAYS_TO_DEMON} 天到了。天空裂開，九翼女神的光開始搖晃。</div>
      <div class="btnrow"><button id="dm1">面對魔王</button><button id="dm2">逃，躲起來</button></div></div>`;
  }else if(S.phase==="end"){
    const e=ENDINGS.find(x=>x.k===S.ended.k);
    h=`<div class="box enc"><b>結局：${esc(e.n)}</b>（${esc(e.line)}線，第 ${S.ended.day} 天）<div style="margin:6px 0;white-space:pre-wrap">${esc(fill(END_TXT[S.ended.k]||"",{p:S.ended.who}))}</div>
      <div class="btnrow"><button id="endbook">結局簿</button><button id="again">再玩一次</button></div></div>`;
  }else if(S.draft)h=draftHtml();
  else if(S.loot){const L=S.loot;
    h=`<div class="box"><b>戰利品：選 ${L.n} 樣</b>${L.opts.map((o,i)=>`<div class="rr"><span>${esc(o.n)}<br><small class="note">${esc(o.d)}</small></span><button data-loot="${i}">拿</button></div>`).join("")}<button id="lskip">${L.n>1?"剩下的都不要":"都不要"}</button></div>`;
  }else if(S.flags.pickFaction){
    h=`<div class="box"><b>你要跟哪一派？</b>${Object.keys(FACTIONS).map(k=>`<div class="rr"><span>${esc(FACTIONS[k].n)}<br><small class="note">${esc(FACTIONS[k].want)}</small></span><button data-fac="${k}">跟</button></div>`).join("")}</div>`;
  }else if(S.ev){
    const E=EVENTS[S.ev.id];
    h=`<div class="box enc"><b>【${esc(E.n)}】</b><div class="note">幸運骰 ${S.ev.dice.join("、")}：${VER_NAME[S.ev.ver]}</div>
      ${evChoices().map(c=>`<button class="evb" data-ev="${c.i}" ${c.why?"disabled":""}>${esc(c.t)}${c.judge?"（要判定）":""}${c.why?`<br><small>${esc(c.why)}</small>`:""}</button>`).join("")}</div>`;
  }
  if(toast)h+=`<div class="toast">${esc(toast)}</div>`;
  h=hintHTML()+h;
  P.innerHTML=h;bindPanel();hintBind();
}
function draftHtml(){
  const d=S.draft,o=payOptions(),p=o.p,y=d.pay,paid=paidCount();
  const res=paid>=p.need+1?"大成功":paid>=p.need?"成功":"失敗";
  const sks=S.skills.map((s,i)=>({s,i})).filter(x=>usesLeft(x.s)>0);
  const step=(k,label,max)=>`<div class="step"><span>${label}</span><button data-dec="${k}">−</button><span>${y[k]}</span><button data-inc="${k}" ${y[k]>=max?"disabled":""}>＋</button></div>`;
  return `<div class="box${d.q.fight?" enc":""}"><b>${esc(d.q.why||ACTS[d.q.act])}</b>　<span class="note">做法：${ACTS[d.q.act]}・對手 ${d.q.lv} 級</span>
    <div class="arts">${p.lines.map(([t,n])=>`<div>${esc(t)}　${n>0?"+"+n:n<0?n:""}</div>`).join("")||"<div>沒有優勢也沒有劣勢</div>"}</div>
    <label class="ck">用技能 <select id="dsk"><option value="">不用</option>${sks.map(x=>`<option value="${x.i}" ${d.sk===x.i?"selected":""}>${esc(x.s.n)}（${x.s.lv}，${x.s.acts.join("、")}，今天還能用 ${usesLeft(x.s)} 次）</option>`).join("")}</select></label>
    <div class="lbl">${p.need===0?"<b>不用付代價，直接按確定就會成功。</b>想要大成功才多付 1 項。":`要付 <b>${p.need}</b> 項代價才會成功（多付 1 項＝大成功）`}</div>
    ${p.need>0?`<div class="btnrow"><button id="dauto">自動付（${p.need} 項，成功）</button><button id="dauto1">自動付（${p.need+1} 項，大成功）</button></div>`:""}
    ${step("mp",`MP（一項 2 點，剩 ${S.mp}）`,o.mpMaxN)}
    ${step("hp",`HP（一項 ${p.unit} 點，剩 ${S.hp}）`,o.hpMaxN)}
    ${step("slot","多花時段",3)}
    ${o.items.length?`<label class="ck">用掉 <select id="ditem"><option value="">不用</option>${o.items.map(k=>`<option ${y.item===k?"selected":""}>${esc(k)}</option>`).join("")}</select></label>`:""}
    ${o.owe.length?`<label class="ck">欠人情 <select id="dowe"><option value="">不欠</option>${o.owe.map(id=>`<option value="${id}" ${y.owe===id?"selected":""}>${esc(S.people[id].n)}</option>`).join("")}</select></label>`:""}
    ${o.clocks.length?`<label class="ck">讓危機走 <select id="dclk"><option value="">不要</option>${o.clocks.map(c=>`<option value="${c.key}" ${y.clock===c.key?"selected":""}>${esc(EVENTS[c.ev].n)}（${c.fill}/${c.seg}）</option>`).join("")}</select></label>${y.clock?step("clockN","走幾格",o.clockMax):""}`:""}
    <div class="lbl">付了 ${paid} 項 → <b class="${res==="失敗"?"bad-t":""}">${res}</b>${p.need>=1?`<br>失敗：${d.q.fight?`挨一下（HP −${p.unit}），HP 不夠就倒下`:"事情照它自己的方向走"}`:""}</div>
    ${S.fight&&!S.fight.parley&&broken("tongue")&&MONS[S.fight.mon]&&!MONS[S.fight.mon].story?`<button id="dparley">改用說的（全語言：談成了就不用打）</button>`:""}
    ${broken("stop")?`<button id="dstop" class="bad">時間停止（直接大成功）</button>`:""}
    <div class="btnrow"><button class="pri" id="dok">確定：${res}</button><button id="dno">${d.q.fight&&S.fight&&S.fight.src&&S.fight.src.opening?"不打了":"返回"}</button></div></div>`;
}
function bindPanel(){
  const P=$("panel");
  P.querySelectorAll("[data-job]").forEach(b=>b.onclick=()=>act(()=>chooseJob(b.dataset.job)));
  if($("reroll"))$("reroll").onclick=()=>act(()=>{if((S.flags.reroll||0)>=10)return;S.offer=offerJobs();S.flags.reroll=(S.flags.reroll||0)+1});
  if($("cjobok"))$("cjobok").onclick=()=>{const v=toTrad($("cjob").value).trim();if(!v){toast="先寫職業名";return refresh()}act(()=>chooseJob(v))};
  P.querySelectorAll("[data-gift]").forEach(b=>b.onclick=()=>{const k=b.dataset.gift,g=GIFTS.find(x=>x.k===k);
    if((g.broken||g.ask)&&giftArm!==k){giftArm=k;toast=g.broken?BROKEN_WARN:"寫下你要召喚什麼，再按一次。";return refresh()}
    const ask=g.ask&&$("gask")?toTrad($("gask").value):"";giftArm=null;act(()=>chooseGift(k,ask))});
  if($("dm1"))$("dm1").onclick=()=>act(()=>demonChoice(true));
  if($("dm2"))$("dm2").onclick=()=>act(()=>demonChoice(false));
  if($("again"))$("again").onclick=()=>{newGame();toast="";refresh()};
  if($("endbook"))$("endbook").onclick=sheetEnds;
  P.querySelectorAll("[data-loot]").forEach(b=>b.onclick=()=>act(()=>{const r=takeLoot(+b.dataset.loot);if(!S.loot)afterAct();return r}));
  if($("lskip"))$("lskip").onclick=()=>act(()=>{skipLoot();afterAct()});
  P.querySelectorAll("[data-fac]").forEach(b=>b.onclick=()=>act(()=>pickFaction(b.dataset.fac)));
  P.querySelectorAll("[data-ev]").forEach(b=>b.onclick=()=>act(()=>chooseEv(+b.dataset.ev)));
  if(S.draft){const y=S.draft.pay;
    P.querySelectorAll("[data-inc]").forEach(b=>b.onclick=()=>{y[b.dataset.inc]++;refresh()});
    P.querySelectorAll("[data-dec]").forEach(b=>b.onclick=()=>{const k=b.dataset.dec;y[k]=Math.max(k==="clockN"?1:0,y[k]-1);refresh()});
    const au=n=>()=>{toast="";const r=autoPay(n);if(r.err)toast=r.err;refresh()};if($("dauto"))$("dauto").onclick=au(0);if($("dauto1"))$("dauto1").onclick=au(1);
    if($("dsk"))$("dsk").onchange=()=>{const v=$("dsk").value;S.draft.sk=v===""?null:+v;refresh()};
    if($("ditem"))$("ditem").onchange=()=>{y.item=$("ditem").value||null;refresh()};
    if($("dowe"))$("dowe").onchange=()=>{y.owe=$("dowe").value||null;refresh()};
    if($("dclk"))$("dclk").onchange=()=>{y.clock=$("dclk").value||null;y.clockN=y.clock?1:0;refresh()};
    $("dok").onclick=()=>act(()=>commitDraft());
    if($("dparley"))$("dparley").onclick=()=>{S.fight.parley=1;S.draft.q.act="talk";S.draft.q.why=`跟${S.fight.name}談判`;S.draft.sk=pickSkill("talk");refresh()};
    if($("dstop"))$("dstop").onclick=()=>act(()=>{S.draft.stop=1;return commitDraft()});
    $("dno").onclick=()=>act(()=>cancelDraft());
  }
}

/* ───── 打字 ───── */
function renderSay(){
  if(S.phase!=="play"){$("say").innerHTML="";return}
  const on=AI.on(),dis=busyNow()?"disabled":"",keep=$("sayt")?$("sayt").value||"":"";      // 重畫時不清掉打到一半的字
  $("say").innerHTML=`<textarea id="sayt" rows="2" placeholder="${on?`想做什麼都可以，用一句話說。例如：去河邊／跟${esc((personByRole("friend")||{}).n||"她")}說話／我想偷偷跟蹤勇者`:"沒設定 AI：只認「去河邊、睡覺、吃飯、休息、探索、打怪、人名、過到有事、打工」"}" ${dis}></textarea>
   <div class="row2"><button class="pri" id="sayb" ${dis}>${busy?"AI 想一下…":"送出"}</button>
   <span class="note">${on?"程式先認；認不出來才問 AI。成敗都是程式算。":"還沒設定 AI（⚙）：只認「去＋地點、睡、吃、休息、探索、打怪、人名、過到有事、打工」，其他用按鈕。"}</span></div>`;
  $("sayt").value=keep;$("sayb").onclick=sendSay;
}
async function sendSay(){
  const t=($("sayt").value||"").trim();if(!t||busy)return;
  const a=localParse(t);
  if(a){$("sayt").value="";if(a.act==="retire")return sheetPanel();if(a.act==="work"||a.act==="ff")return sheetFF();return act(()=>doAct(a),t)}
  if(!AI.on()){toast="聽不懂。沒有 AI 時只認簡單的話，其他用下面的按鈕。";return refresh()}
  busy=true;refresh();
  try{const r=await aiParse(t);busy=false;if($("sayt"))$("sayt").value="";
    if(r.act==="retire")return sheetPanel();if(r.act==="work"||r.act==="ff")return sheetFF();
    act(()=>r.act==="free"?freeAct(r.way,r.say,r.lv):doAct(r),t);
  }catch(e){busy=false;toast="AI 沒回應："+(e.message||e);refresh()}
}

/* ───── 每個動作都走這裡：做 → 存 → 畫 → 旁白 ───── */
let narrFrom=0;
function act(fn,said){
  toast="";narrFrom=S.logN||0;
  try{const r=fn();if(r&&r.err)toast=r.err}catch(e){toast="程式出錯："+(e.message||e);console.error(e)}
  refresh();narrate(said);
}
async function narrate(said){
  const S0=S;
  if(!AI.on()||!narrOn())return;
  const fresh=S.log.filter(l=>(l.n||0)>narrFrom&&l.who!=="narr");if(!fresh.length)return;
  if(!fresh.some(l=>l.who==="story"))return;           // 只有系統訊息的不寫
  const anchor=fresh[fresh.length-1],prev=(S.log.filter(l=>l.who==="narr").slice(-1)[0]||{}).t||"";
  const card=S.lastTalk&&(S.lastTalkN||0)>narrFrom?cardText(S.people[S.lastTalk]):"";
  try{const t=await aiNarrate(said,fresh.slice(-8).map(l=>l.t).join("\n"),prev,card);if(!t||t===prev||S!==S0)return;
    const i=S.log.indexOf(anchor),e={n:anchor.n,d:anchor.d,s:anchor.s,t,who:"narr"};
    if(i<0)S.log.push(e);else S.log.splice(i+1,0,e);save();renderLog()}catch(e){}
}

/* ───── 選單 ───── */
function renderMenu(){
  const m=$("menu");
  if(S.phase!=="play"){m.innerHTML=`<button data-k="ends">結局簿</button><button data-k="help">教學</button>`;bindMenu();return}
  const pl=PLACES[S.at],lock=busyNow(),meal=["早飯","晚飯"].includes(SLOTS[S.slot]);
  const B=[["explore","探索"],...(pl.mons?[["hunt","打怪"]]:[]),["move","移動"],["people",`人 ${here().length+S.party.length}`],
    ["rest","休息"],["sleep","睡覺"],...(meal?[["eat","吃飯"]]:[]),...(pl.shop||pl.temple||pl.board?[["town",pl.n]]:[]),["ff","快進"],
    ["bag","背包"],["skills","技能"],["panel","系統面板"],["map","地圖"],["ends","結局簿"],["help","教學"]];
  const info=["bag","skills","panel","map","ends","help","people","town"];
  m.innerHTML=B.map(([k,t])=>`<button data-k="${k}" ${lock&&!info.includes(k)?"disabled":""}>${esc(t)}</button>`).join("");
  bindMenu();
}
function bindMenu(){$("menu").querySelectorAll("button").forEach(x=>x.onclick=()=>menuClick(x.dataset.k))}
function menuClick(k){
  toast="";
  const A={explore:()=>explore(),hunt:()=>hunt(),rest:()=>rest(),sleep:()=>{sleepNow();afterAct()},eat:()=>eatWith()};
  if(A[k])return act(A[k]);
  ({move:sheetMove,people:sheetPeople,town:sheetTown,ff:sheetFF,bag:sheetBag,skills:sheetSkills,panel:sheetPanel,map:sheetMap,ends:sheetEnds,help:sheetHelp}[k]||(()=>{}))();
}
function refresh(){save();renderStatus();renderPanel();renderSay();renderMenu();renderLog()}

/* ───── 彈出頁（照搬劇本 2：上下都有關閉；手機「上一頁」只關這一頁） ───── */
function sheetHist(){try{if(!(history.state&&history.state.sh))history.pushState({sh:1},"")}catch(e){}}
function dropHist(){try{if(history.state&&history.state.sh)history.back()}catch(e){}}
let sheetFn=null;
function sheet(html,fn){sheetFn=fn||null;$("sbody").innerHTML=`<div class="sxtop"><button class="close2" id="sx0">✕ 關閉</button></div>`+html+`<button class="close" id="sx">關閉</button>`;
  if(!$("sheet").classList.contains("on")){$("sheet").classList.add("on");sheetHist()}$("sx").onclick=closeSheet;$("sx0").onclick=closeSheet}
function closeSheet(fromBack){retireArm=false;integSel=[];$("sheet").classList.remove("on");if(fromBack!==true)dropHist();refresh()}
/* 在彈出頁裡做事：做完關掉（會花時間、可能跳事件的）或重畫這一頁（買東西這類） */
function sAct(fn,stay){toast="";narrFrom=S.logN||0;let r;try{r=fn()}catch(e){r={err:"程式出錯："+(e.message||e)};console.error(e)}
  if(r&&r.err){toast=r.err;if(stay&&sheetFn){renderStatus();return sheetFn(r.err)}return closeSheet()}
  if(stay&&sheetFn&&!busyNow()){save();renderStatus();sheetFn();if(r&&r.msg)$("smsg").innerHTML=`<div class="toast ok">${esc(r.msg)}。現在有 ${broken("money")?"∞":money(S.silver)}</div>`;return}closeSheet();narrate()}
const sNote=msg=>`<div id="smsg">${msg?`<div class="toast">${esc(msg)}</div>`:""}</div>`;
const lockNote=()=>busyNow()?`<div class="note bad-t">先處理眼前的事（面板上的事件或判定）。</div>`:"";

function sheetMove(msg){
  const rs=roads(S.at);
  sheet(`<h3>移動</h3><div class="note">從${esc(PLACES[S.at].n)}可以去：</div>${lockNote()}${sNote(msg)}`+rs.map(r=>{const P=PLACES[r.to];
    return `<div class="rr"><span><b>${S.visited[r.to]?esc(P.n):esc(P.n)+"（沒去過）"}</b> ${P.lv} 級<br><small class="note">${r.n>=8?`走 ${Math.floor(r.n/8)} 天，路上睡 ${Math.floor(r.n/8)} 晚`:`花 ${r.n} 個時段`}</small></span><button data-to="${r.to}" ${busyNow()?"disabled":""}>去</button></div>`}).join(""),sheetMove);
  $("sbody").querySelectorAll("[data-to]").forEach(b=>b.onclick=()=>sAct(()=>move(b.dataset.to)));
}
function relLine(p){const need=REL_SEG[p.rel];return `${REL[p.rel]}${need&&p.rel>=2&&p.rel<6?`（${p.relFill}/${need}）`:""}`}
function sheetPeople(msg){
  const tl=teachList(),hp=here(),pt=partyP();
  const row=(p,inParty)=>{if(p.exp==null&&broken("eye"))expand(p);const e=p.exp,canT=tl.some(x=>x.p.id===p.id),eye=broken("eye");
    const card=[e?`個性：${esc(p.persona)}`:"",e&&p.debt?`舊帳：${esc(p.debt)}`:"",e&&(p.rel>=3||eye)?`想要：${esc(e.want)}`:"",e&&(p.rel>=4||eye)&&p.fear?`怕：${esc(p.fear)}`:"",e&&(p.rel>=4||eye)&&p.bottom?`底線：${esc(p.bottom)}`:"",e&&(e.know||eye)?`心結：${esc(e.knot)}`:"",eye?`黑化 ${p.dark||0}／8`:""].filter(Boolean).join("・");
    return `<div class="rr"><span><b>${esc(p.n)}</b> ${esc(p.job)}・${pGrade(p)} 級 BP ${p.bp}${p.world?"（世界的人，看不見自己的面板）":""}${p.captive?"・<b>被關著</b>":""}${(p.dark||0)>=4?"・<b>不太對勁</b>":""}<br><small class="note">${relLine(p)}${(S.owe[p.id]||0)>0?`・你欠他 ${S.owe[p.id]}`:(S.owe[p.id]||0)<0?`・他欠你 ${-S.owe[p.id]}`:""}${card?"<br>"+card:e?"":"<br>還沒好好說過話"}</small></span>
      <span>${p.captive?"":`<button data-talk="${p.id}">說話</button>`}${!inParty&&!p.captive&&!p.world&&p.rel>=4&&S.party.filter(id=>!S.people[id].legend).length<3?`<button data-inv="${p.id}">入隊</button>`:""}${canT?`<button data-teach="${p.id}">學</button>`:""}${inParty&&!p.legend?`<button data-dis="${p.id}">離隊</button>`:""}</span></div>`};
  const cls=classmates().filter(p=>p.alive),dead=classmates().filter(p=>!p.alive),far=broken("far")||broken("omni");
  sheet(`<h3>人</h3>${lockNote()}${sNote(msg)}<div class="note">同學的面板互相看得見：職業、BP 都是公開的。說話一天每人算一次關係進度；到「信賴」才肯入隊（最多 3 人）。說過話的人，他會你不會的，付學費就能學。</div>
    ${pt.length?`<div class="lbl">隊伍</div>`+pt.map(p=>row(p,true)).join(""):""}
    <div class="lbl">這裡（${esc(PLACES[S.at].n)}）</div>${hp.map(p=>row(p,false)).join("")||`<div class="note">沒有人。</div>`}
    <details class="tut"><summary>全班面板（${cls.length} 人）</summary><div class="tutb">${cls.map(p=>`<div class="note"><b>${esc(p.n)}</b> ${esc(p.job)}・${pGrade(p)} 級 BP ${p.bp}・${REL[p.rel]}・${S.party.includes(p.id)?"在隊上":p.at===S.at?"在這裡":far||p.exp||!S.split?esc(PLACES[p.at].n):"不知道在哪"}${p.captive?"（被關著）":""}</div>`).join("")}</div></details>
    ${dead.length?`<div class="lbl">死去的同學</div>`+dead.map(p=>`<div class="rr"><span>${esc(p.n)}・第 ${p.deadDay||"?"} 天</span>${broken("revive")?`<button data-rev="${p.id}">復活</button>`:""}</span></div>`).join(""):""}`,sheetPeople);
  const B=$("sbody"),dis=busyNow();
  B.querySelectorAll("[data-talk]").forEach(b=>{b.disabled=dis;b.onclick=()=>sAct(()=>talkTo(b.dataset.talk))});
  B.querySelectorAll("[data-inv]").forEach(b=>{b.disabled=dis;b.onclick=()=>sAct(()=>invite(b.dataset.inv))});
  B.querySelectorAll("[data-rev]").forEach(b=>{b.disabled=dis;b.onclick=()=>sAct(()=>revive(b.dataset.rev))});
  B.querySelectorAll("[data-dis]").forEach(b=>{b.disabled=dis;b.onclick=()=>sAct(()=>dismiss(b.dataset.dis),true)});
  B.querySelectorAll("[data-teach]").forEach(b=>{b.disabled=dis;b.onclick=()=>sheetTeach(b.dataset.teach)});
}
function sheetTeach(pid){
  const p=S.people[pid],L=teachList().filter(x=>x.p.id===pid);
  sheet(`<h3>跟${esc(p.n)}學</h3><div class="note">付學費一定學得到（陌生以上就行）。學費照學到的等級算；或欠他一個人情（要「友好」，他會記得）。你有 ${broken("money")?"∞":money(S.silver)}。技能上限：${skCap()}。</div>`+
    L.map(x=>`<div class="rr"><span><b>${esc(x.s.n)}</b>（${x.s.lv}）<br><small class="note">${esc(x.s.acts.join("、"))}</small></span><span><button data-g="${esc(x.s.n)}" ${S.silver<teachPrice(x.s)&&!broken("money")&&!broken("copy")?"disabled":""}>${broken("copy")?"看一次就會":money(teachPrice(x.s))}</button><button data-o="${esc(x.s.n)}">欠人情</button></span></div>`).join(""));
  $("sbody").querySelectorAll("[data-g]").forEach(b=>b.onclick=()=>sAct(()=>teach(pid,b.dataset.g,"gold")));
  $("sbody").querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>sAct(()=>teach(pid,b.dataset.o,"owe")));
}
function sheetTown(msg){
  const pl=PLACES[S.at],dis=busyNow()?"disabled":"";let h=`<h3>${esc(pl.n)}</h3>${lockNote()}${sNote(msg)}<div class="note">你有 ${broken("money")?"∞":money(S.silver)}。（1 金＝100 銀）</div>`;
  if(pl.shop)h+=`<div class="lbl">雜貨店</div>`+SHOP.filter(it=>!it.only||it.only===S.at).map(it=>{const own=ownWhy(it),poor=S.silver<it.p&&!broken("money");return `<div class="rr"><span><b>${esc(it.n)}</b> ${money(it.p)}<br><small class="note">${esc(own||it.d)}</small></span><button data-buy="${it.k}" ${own||poor?"disabled":""}>${own?"不用買":poor?"錢不夠":"買"}</button></div>`}).join("")+
    (Object.keys(S.items).length?`<div class="lbl">賣東西</div>`:"")+Object.keys(S.items).map(k=>`<div class="rr"><span>${esc(k)} ×${S.items[k]}　<small class="note">${money(itemPrice(k))}</small></span><button data-sell="${esc(k)}">賣</button></div>`).join("");
  if(pl.temple){const bad=S.tags.filter(t=>BAD_SHOW.includes(t)&&t!=="疲累");
    h+=`<div class="lbl">神殿</div>`+(bad.length?bad.map(t=>`<div class="rr"><span>治〔${esc(t)}〕</span><span><button data-heal="${esc(t)}" ${dis}>${money(PRICES.heal_tag)}</button><button data-healo="${esc(t)}" ${dis}>欠神殿人情</button></span></div>`).join(""):`<div class="note">你身上沒有要治的傷。</div>`);}
  if(trialOpen())h+=`<div class="lbl">大神殿最深處</div><div class="rr"><span>女神的試煉：門還開著</span><button data-trial="1" ${dis}>進去</button></div>`;
  if(pl.board){genBoard();const mine=S.jobs.filter(j=>!j.done);
    h+=`<div class="lbl">委託板（同時最多接 2 件）</div>`+S.board.map(b=>`<div class="rr"><span>${esc(b.t)}（${b.lv}）<br><small class="note">報酬 ${money(b.pay)}${b.kind==="kill"?`・去${Object.keys(PLACES).filter(k=>(PLACES[k].mons||[]).includes(b.what)).map(k=>PLACES[k].n).join("或")}打`:""}</small></span><button data-job2="${b.id}">接</button></div>`).join("")+
      (mine.length?`<div class="note">接了：${mine.map(j=>`${esc(j.t)}（${j.kind==="gather"?Math.min(j.n,S.items[j.what]||0):j.got}/${j.n}）`).join("；")}</div><button data-turn="1">交委託</button>`:"");}
  sheet(h,sheetTown);
  const B=$("sbody");
  B.querySelectorAll("[data-buy]").forEach(b=>b.onclick=()=>sAct(()=>buy(b.dataset.buy),true));
  B.querySelectorAll("[data-sell]").forEach(b=>b.onclick=()=>sAct(()=>sell(b.dataset.sell),true));
  B.querySelectorAll("[data-heal]").forEach(b=>b.onclick=()=>sAct(()=>heal(b.dataset.heal,"gold")));
  B.querySelectorAll("[data-healo]").forEach(b=>b.onclick=()=>sAct(()=>heal(b.dataset.healo,"owe")));
  B.querySelectorAll("[data-job2]").forEach(b=>b.onclick=()=>sAct(()=>takeJob(b.dataset.job2),true));
  B.querySelectorAll("[data-trial]").forEach(b=>b.onclick=()=>sAct(()=>trialAgain()));
  B.querySelectorAll("[data-turn]").forEach(b=>b.onclick=()=>sAct(()=>turnIn(),true));
}
function sheetFF(){
  const inn=PLACES[S.at].inn,dis=busyNow()?"disabled":"";
  sheet(`<h3>快進</h3><div class="note">一句話就過去，不用一個時段一個時段按。路上有事件、有新傳聞就停下來。</div>${lockNote()}
    <div class="btnrow"><button id="ff1" ${dis}>過到有事（最多 30 天）</button></div>
    <div class="btnrow"><button id="ff2" ${!inn||busyNow()?"disabled":""}>打工 7 天${inn?"（每天 3 銀，住旅館 1 銀）":"（要在有旅館的地方）"}</button></div>`);
  $("ff1").onclick=()=>sAct(()=>fastForward("ff"));$("ff2").onclick=()=>sAct(()=>fastForward("work"));
}
function sheetBag(msg){
  const ks=Object.keys(S.items);
  sheet(`<h3>背包</h3>${sNote(msg)}<div class="note">武器：${S.gear.w?`${S.gear.magic?`魔法武器【${esc(S.gear.magic)}】`:"鐵劍"}（${S.gear.w}）`:"沒有"}・防具：${S.gear.a?"皮甲":"沒有"}・${broken("bag")?"帶多少都行":`${itemCount()}／${ITEM_CAP} 樣`}${S.flags.house?"・有一間宅邸":""}${S.items["獅鷲哨"]?"・能飛":""}</div>`+
    (ks.length?ks.map(k=>`<div class="rr"><span>${esc(k)} ×${S.items[k]}</span><span>${k==="治療藥水"?`<button data-drink="1">喝</button>`:""}${S.cores&&S.cores[k]&&broken("devour")?`<button data-abs="${esc(k)}" ${busyNow()?"disabled":""}>吸收</button>`:""}${S.cores&&S.cores[k]&&PLACES[S.at].shop&&S.gear.w?`<button data-forge="${esc(k)}" ${busyNow()?"disabled":""}>做魔法武器</button>`:""}<button data-drop="${esc(k)}">丟</button></span></div>`).join(""):`<div class="note">空的。</div>`)+
    `<div class="note" style="margin-top:8px">什麼都可以拿去有店的地方賣；魔核跟武器一起拿給鐵匠（有店的地方，${money(FORGE_PRICE)}），做成魔法武器${broken("devour")?"，或直接吸收學技能":""}；肉、藥草可以在判定時當代價用掉。</div>`,sheetBag);
  const B=$("sbody");
  B.querySelectorAll("[data-drop]").forEach(b=>b.onclick=()=>sAct(()=>discard(b.dataset.drop),true));
  B.querySelectorAll("[data-drink]").forEach(b=>b.onclick=()=>sAct(()=>drink(),true));
  B.querySelectorAll("[data-abs]").forEach(b=>b.onclick=()=>sAct(()=>absorb(b.dataset.abs)));
  B.querySelectorAll("[data-forge]").forEach(b=>b.onclick=()=>sAct(()=>forge(b.dataset.forge)));
}
let integSel=[];
function sheetSkills(msg){
  sheet(`<h3>技能</h3>${sNote(msg)}<div class="note">技能上限 ${skCap()}（你的等級＋1）。每個技能一天最多用 3 次；做法對路才算優勢。勾 3 個同等級的可以「整合」成高一級的（花 1 個時段）。</div>`+
    S.skills.map((s,i)=>`<label class="ck"><input type="checkbox" data-i="${i}" ${integSel.includes(i)?"checked":""}><span><b>${esc(s.n)}</b>（${s.lv}）${esc(s.acts.join("、"))}・今天還能用 ${usesLeft(s)} 次</span></label>`).join("")+
    `<button id="integ" ${integSel.length===3&&!busyNow()?"":"disabled"}>整合勾選的 3 個</button>
    <div class="lbl">標籤</div><div class="note">${S.tags.map(t=>`〔${esc(t)}〕`).join("")}</div>`,sheetSkills);
  $("sbody").querySelectorAll("[data-i]").forEach(c=>c.onchange=()=>{const i=+c.dataset.i;integSel=c.checked?integSel.concat(i).slice(-3):integSel.filter(x=>x!==i);sheetSkills()});
  $("integ").onclick=()=>{const sel=integSel;integSel=[];sAct(()=>integrate(sel))};
}
function clockWhere(c){if(c.on&&c.on.t==="place")return PLACES[c.on.id].n;const p=c.who&&S.people[c.who];if(p)return S.party.includes(p.id)?"有空的時候":PLACES[p.at].n;return "那裡"}
function sheetPanel(){
  const clocks=S.clocks.filter(c=>!c.done&&(c.fill>0||c.full));
  const nw=S.news.slice(-15).reverse();
  const fk=FIRST_KINDS.map(k=>`<tr><td>${k}</td>${GRADES.map(g=>`<td>${S.firsts[k+g]?"✔":"·"}</td>`).join("")}</tr>`).join("");
  sheet(`<h3>系統面板</h3>
    <div class="note">${grade()} 級・BP ${S.bp}${titleOf(S.bp)?`・稱號「${titleOf(S.bp)}」（只看 BP，不看榮譽）`:""}・陣營 ${alignTag()}・榮譽 ${S.honor}／100（50 是中立）</div>
    <div class="bar"><i style="width:${S.honor}%"></i></div>
    <div class="lbl">正在走的鐘</div><div class="note">⚠ 危機鐘、◇ 進度鐘。只有跟你有關的才會走（你在那裡、那個人在你身邊），每天睡醒擲骰往前走，你做的事也會推它。走滿＝事件，你到場就發生。</div>${clocks.length?clocks.map(c=>`<div class="note">${c.kind==="danger"?"⚠ ":"◇ "}${esc(EVENTS[c.ev].n)}${c.who&&S.people[c.who]?`（${esc(S.people[c.who].n)}）`:""}：${c.full?`滿了，等你到${clockWhere(c)}`:`${c.fill}/${c.seg}`}</div>`).join(""):`<div class="note">沒有。</div>`}
    <div class="lbl">廣播與傳聞</div>${nw.map(n=>`<div class="note">第${n.d}天〔${esc(n.kind)}〕${esc(n.t)}</div>`).join("")||`<div class="note">還沒有。</div>`}
    <div class="lbl">第一次（BP 只從這裡來）</div><div class="note">每格給：${GRADES.map((g,i)=>`${g} ${BP_GIVE[i]}`).join("、")}。戰鬥＝打倒那一級的對手；委託＝交掉那一級的委託；人＝跟那一級的人學到技能；探索＝走進那一級的荒野、木堡、角落（城鎮、村子不算）；試煉＝過那一級的試煉。</div><table><tr><th></th>${GRADES.map(g=>`<th>${g}</th>`).join("")}</tr>${fk}</table>
    ${S.flags.keyOn?`<div class="lbl">鑰匙 ${keysN()}／5</div><div class="note">${Object.keys(KEY_NAMES).map(k=>S.keys&&S.keys[k]?`✔ ${KEY_NAMES[k]}`:keyKnown(k)?`□ ${KEY_NAMES[k]}（${keyWay(k)}）`:`□ ？？？（到${PLACES[KEY_INFO[k].way[0]].area}的${PLACES[KEY_INFO[k].way[0]].n}，找${S.people[KEY_INFO[k].npc].job}說話）`).join("<br>")}<br>沒拿成可以再去一次，或在那裡「探索」。</div>${keysN()>=5?`<button id="gate" class="pri" ${busyNow()?"disabled":""}>穿過金大門（晉見女神）</button>`:""}`:""}
    ${broken("far")||broken("omni")?`<div class="lbl">千里眼</div><div class="note">末日之獸在：${S.flags.beastAt?esc(PLACES[S.flags.beastAt].n):"？"}；五把鑰匙：世界盡頭的海岬、末日之獸的頭頂、死亡石陣、火山中央、閃電之雲。</div>`:""}
    ${S.jobs.filter(j=>!j.done).length?`<div class="lbl">接了的委託</div>`+S.jobs.filter(j=>!j.done).map(j=>`<div class="note">${esc(j.t)}：${j.kind==="gather"?Math.min(j.n,S.items[j.what]||0):j.got}/${j.n}${j.kind==="kill"?`・去${Object.keys(PLACES).filter(k=>(PLACES[k].mons||[]).includes(j.what)).map(k=>PLACES[k].n).join("或")}打`:"・在野外探索時撿"}；做完回有委託板的地方交</div>`).join(""):""}
    <div class="lbl">退休</div><div class="note">隨時都能退休：有房子（王都的宅邸）→「富裕」；不到 5 金 →「流浪者」；其他 →「平凡的一生」。</div>
    <button id="retire" class="bad">${retireArm?"再按一次：確定退休（遊戲結束）":"退休"}</button>
    ${broken("omni")?`<div class="lbl">全知全能：前往任何結局</div>${ENDINGS.map(e=>`<button data-omni="${e.k}" class="bad" style="margin:2px">${esc(e.n)}</button>`).join("")}`:""}`,sheetPanel);
  if($("gate"))$("gate").onclick=()=>sAct(()=>enterGate());
  $("sbody").querySelectorAll("[data-omni]").forEach(b=>b.onclick=()=>sAct(()=>omniEnd(b.dataset.omni)));
  $("retire").onclick=()=>{if(!retireArm){retireArm=true;return sheetPanel()}retireArm=false;sAct(()=>retire())};
}
function sheetMap(){
  const pl=k=>`<li>${S.at===k?"📍":""}${S.visited[k]?`<b>${esc(PLACES[k].n)}</b>（${PLACES[k].lv}）`:"？？？"}</li>`;
  const area=a=>Object.keys(PLACES).filter(k=>PLACES[k].area===a);
  sheet(`<h3>地圖</h3><div class="tutb"><ul><li>世界<ul><li>Atales 大陸<ul><li>Atales 帝國<ul>
    ${uniq(Object.values(PLACES).map(p=>p.area)).map(ar=>`<li>${ar}<ul>${area(ar).map(pl).join("")}</ul></li>`).join("")}</ul></li></ul></li></ul></li></ul></div>
    <div class="note">王都在中間，往五個方向各有一區：西方海岸、北方凍原、東方墓原、南方火山、雷雲高原。</div>
    <div class="note">走過的路：${ROADS.filter(r=>S.visited[r[0]]&&S.visited[r[1]]).map(r=>`${PLACES[r[0]].n}—${PLACES[r[1]].n}`).join("、")||"還沒有"}。「？？？」是還沒去過的地方，從「移動」看得到名字。</div>`);
}
function sheetEnds(){
  let m={};try{m=JSON.parse(localStorage.getItem("isekai1_ends")||"{}")}catch(e){}
  const lines=uniq(ENDINGS.map(e=>e.line));
  sheet(`<h3>結局簿</h3><div class="note">拿到的結局會記在這台裝置。</div>`+lines.map(l=>`<div class="lbl">${esc(l)}</div>`+ENDINGS.filter(e=>e.line===l).map(e=>`<div class="note">${m[e.k]?`✔ <b>${esc(e.n)}</b>（第 ${m[e.k]} 天）`:`□ ${esc(e.n)}`}・${esc(e.need)}</div>`).join("")).join(""));
}
/* 教學頁的內容（TUTORIAL）和第一次才跳的提示（HINTS）在 guide.js */
function sheetHelp(){sheet(`<h3>教學</h3><div class="note">隨時都能從右上角「教學」或選單「教學」打開。</div>`+TUTORIAL.map(([t,h],i)=>`<details class="tut"${i<2?" open":""}><summary>${t}</summary><div class="tutb">${h}</div></details>`).join("")+`<button id="hintagain" style="margin-top:8px">重新顯示遊戲中的提示</button>`,sheetHelp);
  if($("hintagain"))$("hintagain").onclick=()=>{hintReset();closeSheet()}}
function exportText(){return S.log.map(l=>`第${l.d}天 ${SLOTS[l.s]||""}｜${l.t}`).join("\n")}

/* ───── 設定（照搬劇本 2） ───── */
function modeUI(){
  $("mseg").querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.m===MODE));
  $("autobox").hidden=MODE==="list";$("listbox").hidden=MODE!=="list";
  let c=null;try{c=JSON.parse(ls.g("mowu_free3")||"null")}catch(e){}
  const good=ls.g("mowu_good");
  $("autoinfo").innerHTML=`遊戲只用 OpenRouter 上價格為 0 的免費聊天模型，不會花你的點數。每回合最多試 3 個，成功的記下來下次先用。`+(good?`<br>上次成功：<b>${esc(shortName(good))}</b>`:"")+(c&&c.list?`<br>目前名單：${c.list.length} 個`:"");
}
function provUI(){
  $("pseg").querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.p===PROV));
  $("gembox").hidden=PROV==="or";$("orbox").hidden=PROV==="gemini";
  let c=null;try{c=JSON.parse(ls.g("mowu_gem")||"null")}catch(e){}
  const good=ls.g("mowu_gem_good");
  $("geminfo").innerHTML=`遊戲自己挑 Gemini 模型，flash 系列優先。<b>不花錢的前提：</b>這把 key 所在的 Google 專案沒有開計費。`+(good?`<br>上次成功：<b>${esc(good)}</b>`:"")+(c&&c.list?`<br>目前名單：${c.list.length} 個`:"");
  $("narrseg").querySelectorAll("button").forEach(b=>b.classList.toggle("on",(b.dataset.n==="1")===narrOn()));
}
function snoteSet(t,bad){$("snote").textContent=t;$("snote").style.color=bad?"var(--bad)":""}
let newgArmed=false,newgTimer=null;
function disarmNewg(){newgArmed=false;$("newg").textContent="重新開始";snoteSet("")}
function keepKey(k,el){const v=el.value.trim();if(v==="清除"){ls.d(k);el.value="";return}if(v)ls.s(k,v);else if(ls.g(k))el.value=ls.g(k)}
function closeSet(fromBack){disarmNewg();keepKey("or_key",EL.key);keepKey("gm_key",EL.gkey);ls.s("or_model",EL.model.value.trim());$("setsheet").classList.remove("on");if(fromBack!==true)dropHist();refresh()}
function download(blob,name){const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
function initSettings(){
  $("mseg").querySelectorAll("button").forEach(b=>b.onclick=()=>{MODE=b.dataset.m;ls.s("mowu_mode",MODE);modeUI()});
  $("pseg").querySelectorAll("button").forEach(b=>b.onclick=()=>{PROV=b.dataset.p;ls.s("mowu_prov",PROV);provUI()});
  $("narrseg").querySelectorAll("button").forEach(b=>b.onclick=()=>{ls.s("isekai1_narr",b.dataset.n);provUI()});
  $("regem").onclick=async()=>{const b=$("regem");keepKey("gm_key",EL.gkey);b.disabled=true;b.textContent="抓取中…";
    try{await gemModels(true)}catch(e){snoteSet("抓不到："+(e.message||e),1)}b.disabled=false;b.textContent="重新抓 Gemini 模型名單";provUI()};
  $("refree").onclick=async()=>{const b=$("refree");b.disabled=true;b.textContent="抓取中…";
    try{await cachedList("free",true);ls.s("mowu_bad","{}")}catch(e){snoteSet("抓不到："+(e.message||e),1)}b.disabled=false;b.textContent="重新抓免費模型名單";modeUI()};
  $("bhelp").onclick=sheetHelp;
  $("bset").onclick=()=>{modeUI();provUI();snoteSet("");$("setsheet").classList.add("on");sheetHist()};
  $("setdone0").onclick=()=>closeSet();
  $("setdone").onclick=closeSet;
  $("setsheet").onclick=e=>{if(e.target===$("setsheet"))closeSet()};
  $("sheet").onclick=e=>{if(e.target===$("sheet"))closeSheet()};
  $("pickfree").onclick=async()=>{const b=$("pickfree");b.disabled=true;b.textContent="查詢中…";
    try{const r=await fetch("https://openrouter.ai/api/v1/models");const all=(await r.json()).data||[];
      const free=all.filter(m=>{const p=m.pricing||{};return parseFloat(p.prompt||"1")===0&&parseFloat(p.completion||"1")===0}).sort((a,b)=>outCap(b)-outCap(a));
      if(!free.length)throw new Error("沒查到免費模型");
      const have=EL.model.value.split(/[\n,]/).map(s=>s.trim());
      $("freelist").innerHTML=`<div class="note" style="margin-top:6px">點一下加進上面的清單。</div><div class="mlist">`+
        free.map(m=>`<div class="mrow${have.includes(m.id)?" has":""}" data-id="${esc(m.id)}"><span class="nm2"><span class="t1">${esc(m.name||m.id)}</span><span class="t2">${esc(m.id)}</span></span></div>`).join("")+`</div>`;
      $("freelist").querySelectorAll(".mrow").forEach(el=>el.onclick=()=>{const cur=EL.model.value.split(/[\n,]/).map(s=>s.trim()).filter(Boolean);
        if(!cur.includes(el.dataset.id)){EL.model.value=cur.concat(el.dataset.id).join("\n");el.classList.add("has")}});
    }catch(e){$("freelist").innerHTML=`<div class="note" style="color:var(--bad)">查不到：${esc(e.message||e)}</div>`}
    b.disabled=false;b.textContent="列出現在免費的模型"};
  $("exp").onclick=()=>download(new Blob([JSON.stringify(S)],{type:"application/json"}),`校車轉生_第${S.day}天.json`);
  $("expst").onclick=()=>download(new Blob(["\ufeff"+exportText()],{type:"text/plain;charset=utf-8"}),`校車轉生_紀錄_第${S.day}天.txt`);
  $("imp").onclick=()=>$("impfile").click();
  $("impfile").onchange=()=>{const f=$("impfile").files[0];if(!f)return;const rd=new FileReader();
    rd.onload=()=>{try{const o=JSON.parse(rd.result);if(!o||o.ver!==VER||!o.people)throw 0;S=o;busy=false;save();closeSet()}
      catch(e){snoteSet("這不是這個版本的存檔。",1)}$("impfile").value=""};rd.readAsText(f)};
  $("newg").onclick=()=>{
    if(!newgArmed){newgArmed=true;$("newg").textContent="再按一次，確定清除進度";snoteSet("目前的進度會被清掉。想留著就先按「匯出存檔」。",1);
      clearTimeout(newgTimer);newgTimer=setTimeout(disarmNewg,5000);return}
    disarmNewg();newGame();busy=false;toast="";closeSet()};
  window.addEventListener("popstate",()=>{if($("setsheet").classList.contains("on"))closeSet(true);else if($("sheet").classList.contains("on"))closeSheet(true)});
}
initSettings();
if(!load())newGame();
refresh();
