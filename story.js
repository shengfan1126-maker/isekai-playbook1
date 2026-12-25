/* isekai-playbook1｜story.js：校車篇的「大事」——維斯佩拉、女神、五把鑰匙、魔王、結局。
   全部照 Michael 12-24 21:21～23:58 定的（設計/07_結局.md 第九節、設計/06 第十四節）。
   事件用同一套事件卡格式（EVENTS），多了幾個效果：
   end＝結局、next＝馬上接下一個事件、key＝拿到一把鑰匙、die＝死一次（見女神）、ally＝跟維斯佩拉合作。
   ch.lose＝這個選項打輸／判定失敗時的效果；ch.req＝要有條件才能選（partner 有伴侶、allclass 全班都在、fly 能飛）。 */

Object.assign(EVENTS,{
 /* BP 10：維斯佩拉出現（Michael 21:21）；劇情殺（22:01）：第一次死掉就見到女神 */
 vespera_kill:{n:"維斯佩拉",on:"thing",kind:"prog",seg:1,rate:0,omen:"",
  fire:"黑色的翅膀遮住了天空。維斯佩拉落在你面前，看了一眼你的面板：「聖者候補？……女神要見你。」她朝你伸出手。",
  ver:{great:"她好像有點滿意。",good:"她的表情很平靜。",normal:"她皺了一下眉。",bad:"她看你的眼神像在看一隻蟲。"},
  ch:[{t:"「見她？怎麼見——」",eff:{die:1}},{t:"往後退",eff:{die:1}}]},
 goddess_first:{n:"女神",on:"thing",kind:"prog",seg:1,rate:0,omen:"",
  fire:"你死了。四周一片白。九對光的翅膀在你面前張開——是九翼女神。她把手放在你的胸口：「鑰匙。」",
  ver:{great:"她的聲音很溫柔。",good:"她的聲音很遠。",normal:"她沒有看你的臉。",bad:"她的手很冷。"},
  ch:[{t:"讓她把手放著",eff:{flag:"keyOn",note:"胸口亮了一下。你醒了過來，躺在原來的地方。面板上多了一行：〔鑰匙 0／5〕。"}},
      {t:"對女神動手",eff:{end:"reckless"}}]},
 /* 到王都要不要找她是玩家的事，廣播提示（21:23）；合作＝傳統派、真的能變強的路線（21:25～21:26） */
 vespera_meet:{n:"王都的使徒",on:"place:capital",kind:"prog",seg:2,rate:0,omen:"",
  fire:"大神殿的迴廊上，維斯佩拉靠著柱子等你。勇者那一群人已經在她身後了。「魔王會在第 365 天醒來。要不要一起？」",
  ver:{great:"她說話的時候在笑。",good:"她說得很直接。",normal:"她說得很快，好像沒什麼耐心。",bad:"她身後的勇者看你的眼神不太友善。"},
  ch:[{t:"合作",eff:{ally:1,tag:"使徒的同伴",honor:5,close:1,note:"維斯佩拉點點頭：「那就變強。到時候站在我旁邊。」"}},
      {t:"不要",eff:{close:1,note:"她聳聳肩，轉身走了。"}}]},

 /* 五把鑰匙（敘事詩，Michael 23:41 定稿）。要先死過一次、鑰匙被女神啟動才拿得到。 */
 key_cape:{n:"世界盡頭的海岬",on:"place:cape",kind:"prog",seg:2,rate:0,omen:"",
  fire:"海岬最外面的岩石上嵌著一把發光的鑰匙，浪一直打上來。",
  ver:{great:"剛好退潮。",good:"浪不算大。",normal:"浪很大，岩石很滑。",bad:"霧裡有東西在看著你。"},
  ch:[{t:"爬下去拿",judge:{act:"sneak",lv:"C"},eff:{key:"cape",close:1}},
      {t:"把鑰匙敲下來（引來水鬼）",fight:"水鬼",eff:{key:"cape",close:1}},
      {t:"先不拿",eff:{note:"你先退開了。鑰匙還在那裡。"}}]},
 key_beast:{n:"末日之獸的頭頂",on:"thing",at:"beast",kind:"prog",seg:2,rate:0,omen:"",
  fire:"地在震。末日之獸從霧裡走出來，像一座會走路的山。牠的頭頂上，有一把鑰匙在發光。",
  ver:{great:"牠好像在睡。",good:"牠還沒注意到你。",normal:"牠在吃東西。",bad:"牠轉過頭來了。"},
  ch:[{t:"趁牠沒注意，爬上去拿",judge:{act:"sneak",lv:"A"},eff:{key:"beast",close:1}},
      {t:"打倒牠",fight:"末日之獸",eff:{key:"beast",close:1}},
      {t:"先不拿",eff:{note:"你先退開了。鑰匙還在那裡。"}}]},
 key_stones:{n:"死亡石陣的中央",on:"place:stones",kind:"prog",seg:2,rate:0,omen:"",
  fire:"石陣中央的地上插著一把鑰匙。你一靠近，四周的石頭開始低聲說話。",
  ver:{great:"石頭的聲音很溫和。",good:"聲音很小。",normal:"聲音越來越吵。",bad:"有一塊石頭睜開了眼睛。"},
  ch:[{t:"跟石陣裡的亡魂說話",judge:{act:"talk",lv:"B"},eff:{key:"stones",close:1}},
      {t:"用魔法壓住它們",judge:{act:"magic",lv:"B"},eff:{key:"stones",close:1}},
      {t:"打倒守著它的石像鬼",fight:"石像鬼",eff:{key:"stones",close:1}},
      {t:"先不拿",eff:{note:"你先退開了。鑰匙還在那裡。"}}]},
 key_volcano:{n:"火山中央的熔岩",on:"place:volcano",kind:"prog",seg:2,rate:0,omen:"",
  fire:"熔岩在下面翻動。一把鑰匙浮在熔岩上，燒不掉。",
  ver:{great:"熔岩剛好退下去一點。",good:"熱，但還忍得住。",normal:"熱得眼睛都睜不開。",bad:"熔岩巨人從熔岩裡站了起來。"},
  ch:[{t:"伸手進去拿",judge:{act:"magic",lv:"A"},eff:{key:"volcano",hp:-15,close:1}},
      {t:"打倒熔岩巨人",fight:"熔岩巨人",eff:{key:"volcano",close:1}},
      {t:"先不拿",eff:{note:"你先退開了。鑰匙還在那裡。"}}]},
 key_cloud:{n:"閃電之雲的高空",on:"place:cloud",kind:"prog",seg:2,rate:0,omen:"",
  fire:"雷雲的正中間很安靜。一把鑰匙懸在那裡，閃電繞著它轉。",
  ver:{great:"雷剛好停了。",good:"風不算大。",normal:"雷一直在耳邊炸開。",bad:"雷鳥在雲裡盤旋。"},
  ch:[{t:"穿過閃電去拿",judge:{act:"magic",lv:"A"},eff:{key:"cloud",close:1}},
      {t:"打倒守著它的雷鳥",fight:"雷鳥",eff:{key:"cloud",close:1}},
      {t:"先不拿",eff:{note:"你先退開了。鑰匙還在那裡。"}}]},
 /* 五把集齊→金大門→晉見女神（決戰）；打贏→管理員 */
 goddess_duel:{n:"晉見女神",on:"thing",kind:"prog",seg:1,rate:0,omen:"",
  fire:"你穿過金色的大門。九翼女神坐在光的正中央。「你湊齊了。那你也知道我的名字了。」",
  ver:{great:"她的翅膀收了起來。",good:"她站了起來。",normal:"她連坐姿都沒換。",bad:"她身後的光刺得你睜不開眼。"},
  ch:[{t:"跟女神決戰",fight:"九翼女神",eff:{next:"admin"},lose:{end:"collected"}},
      {t:"轉身離開",eff:{note:"你退回門外。金色的大門還在空中，等你。"}}]},
 admin:{n:"管理員",on:"thing",kind:"prog",seg:1,rate:0,omen:"",
  fire:"女神後面還有一扇門。門後面坐著一個看起來很累的人。「我累啦，你想不想接手？」",
  ver:{great:"他看起來鬆了一口氣。",good:"他在笑。",normal:"他打了個呵欠。",bad:"他看你的眼神很冷。"},
  ch:[{t:"接手",eff:{end:"admin"}},
      {t:"替他做事（成為新的神）",eff:{end:"servant"}},
      {t:"打倒他",fight:"管理員",eff:{end:"beatadmin"},lose:{end:"collected"}}]},
 /* S 級→女神的試煉→回家（20:08） */
 goddess_trial:{n:"女神的試煉",on:"place:capital",kind:"prog",seg:1,rate:0,omen:"",
  fire:"大神殿最深處的門開了。裡面的光問你：「你想回去嗎？」",
  ver:{great:"光很溫暖。",good:"光很安靜。",normal:"光有點刺眼。",bad:"光裡有很多人的影子，都是以前沒回去的人。"},
  ch:[{t:"接受試煉",fight:"女神的試煉",eff:{bp:["試煉","S"],next:"go_home"},lose:{note:"你被光推了出來。試煉的門還開著。",reopen:"goddess_trial"}},
      {t:"還不要",eff:{note:"你轉身離開。門還開著。",reopen:"goddess_trial"}}]},
 go_home:{n:"回家",on:"thing",kind:"prog",seg:1,rate:0,omen:"",
  fire:"試煉過了。光裡出現一條路，盡頭是出發那天的山路。",
  ver:{great:"你聽得到大巴的引擎聲。",good:"路很亮。",normal:"路很長。",bad:"路的盡頭有點模糊。"},
  ch:[{t:"一個人回家",eff:{end:"home"}},
      {t:"和伴侶們回家",req:"partner",eff:{end:"home2"}},
      {t:"帶全班回家",req:"allclass",eff:{end:"homeall"}},
      {t:"還不回去",eff:{note:"路慢慢暗了下去。你知道，它還會再出現。",reopen:"goddess_trial"}}]},
 /* 第 365 天：強迫對決魔王（21:26）；打贏許一個願，願望有限（21:57） */
 demon_duel:{n:"魔王復活",on:"thing",kind:"danger",seg:1,rate:0,omen:"",
  fire:"第 365 天。天空裂開，魔王醒了。祂直接站到了你面前。",
  ver:{great:"維斯佩拉的翅膀從你身後張開。",good:"你的手沒有抖。",normal:"你聽得到自己的心跳。",bad:"四周所有的光都在往祂那邊倒。"},
  ch:[{t:"迎戰魔王",fight:"魔王",eff:{next:"wish"},lose:{end:"demon1"}}]},
 wish:{n:"許願",on:"thing",kind:"prog",seg:1,rate:0,omen:"",
  fire:"魔王倒下了。九翼女神的聲音從天上落下來：「你可以許一個願。只有一個。」",
  ver:{great:"她的聲音在笑。",good:"她的聲音很近。",normal:"她的聲音很遠。",bad:"她好像不太高興。"},
  ch:[{t:"再開一輪（帶著神兵和金手指）",eff:{end:"again",inherit:1}},
      {t:"見女神後面的管理員",eff:{next:"admin"}},
      {t:"一個人回家（順便問攻略）",eff:{guide:1,end:"home"}},
      {t:"帶伴侶回家（順便問攻略）",req:"partner",eff:{guide:1,end:"home2"}}]}
});
const KEY_NAMES={cape:"世界盡頭的海岬",beast:"末日之獸的頭頂",stones:"死亡石陣的中央",volcano:"火山中央的熔岩",cloud:"閃電之雲的高空"};
const KEY_INFO={cape:{npc:"sailor",way:["port","reef","cape"]},beast:{npc:"sentry",way:["fort","tundra","glacier"]},stones:{npc:"marta",way:["gravev","battlefield","stones"]},
 volcano:{npc:"miner",way:["minetown","ash","volcano"]},cloud:{npc:"shep",way:["rainv","highland","cloud"]}};
const BEAST_ROAM=["tundra","glacier"];

/* 不管在哪裡都馬上發生的事件（排在最前面） */
function forceEvent(id,who){
  const E=EVENTS[id];if(!E)return;const key=id+":f"+S.day+":"+(S.logN||0);
  const c={key,ev:id,who:who||null,kind:E.kind,seg:1,fill:1,rate:0,on:{t:"thing"},omened:true,done:false,full:true,born:S.day,touch:S.day,forced:1};
  S.clocks.push(c);S.pending.unshift(key);if(S.pending.length>10)S.pending.pop();   // 擠掉的還是滿的，之後會自己排回來
}
const keysN=()=>Object.keys(S.keys||{}).length;
const hasFly=()=>hasTag("飛行")||S.items["獅鷲哨"]>0||!!(S.people.summon&&S.people.summon.alive);
const partnerOk=()=>classmates().some(p=>p.alive&&p.rel>=6);
const allClassOk=()=>classmates().every(p=>p.alive&&!p.captive);
function reqWhy(r){
  if(r==="partner"&&!partnerOk())return "你還沒有伴侶";
  if(r==="allclass"&&!allClassOk()){const d=classmates().filter(p=>!p.alive).length,c=classmates().filter(p=>p.captive).length;return `全班要都在：還有 ${d} 個人死了、${c} 個人被關著`}
  if(r==="fly"&&!hasFly())return "要能飛才上得去";
  return "";
}

/* 故事效果：finishEv 之前呼叫；回傳 true＝事件已經接手（結局或接下一個） */
function storyEff(eff,who){
  if(eff.key){S.keys=S.keys||{};if(!S.keys[eff.key]){S.keys[eff.key]=S.day;log(`〔系統〕拿到鑰匙：${KEY_NAMES[eff.key]}（${keysN()}／5）。`,"sys");
    if(keysN()>=5){news("天空裂開一道金光：一扇金色的大門浮在空中。","廣播");log("〔系統〕五把鑰匙集齊了。系統面板可以「穿過金大門」。","sys")}}}
  if(eff.ally){S.flags.vesperaAlly=1;const h=personByRole("hero");if(h&&h.alive)news(`${h.n}和勇者那一群人跟維斯佩拉站在一起了。`,"傳聞")}
  if(eff.inherit){try{localStorage.setItem("isekai1_inherit",JSON.stringify({gift:S.gift&&S.gift.k,weapon:S.gear.w||"E",day:S.day}))}catch(e){}}
  if(eff.guide)log("你順便問了攻略。女神說：「"+ENDINGS.map(e=>`${e.n}：${e.need}`).join("；")+"。」","story");
  if(eff.reopen)S.flags.reopen=eff.reopen;     // 下次到那裡再開
  if(eff.die){storyDie();return "die"}
  if(eff.end){endGame(eff.end);return "end"}
  if(eff.next){forceEvent(eff.next);return "next"}
  return "";
}
/* 死一次：沒見過女神→見女神；死亡免疫→死不了 */
function storyDie(){
  if(S.gift&&S.gift.k==="deathless"){log("維斯佩拉的手穿過你的胸口。……你沒死。她皺起眉頭，什麼也沒說，飛走了。","story");return}
  if(!S.flags.metGoddess){S.flags.metGoddess=1;log("維斯佩拉的手穿過你的胸口。不痛，只是很冷。「別怕。死一次，才見得到她。」你倒下去的時候，她就站在旁邊看著。","story");forceEvent("goddess_first");return}
  log("她的手停在你的胸口前面。「……已經亮了。你見過她了。」維斯佩拉把手收回去，「那就不用我動手了。王都見。」","story");   // v0.18：已經死過一次、見過女神的，不再殺一次
}
/* 在 first()（拿到 BP）之後：BP 10 維斯佩拉、S 級女神的試煉 */
function storyOnBp(){
  if(S.bp>=7&&!S.flags.vesperaOmen){S.flags.vesperaOmen=1;news("有人在夜空裡看到黑色的翅膀。聽說女神的使徒在找升得快的人。","傳聞")}
  if(S.bp>=10&&!S.flags.vesperaSeen){S.flags.vesperaSeen=1;forceEvent("vespera_kill");
    news("女神的使徒維斯佩拉在王都的大神殿。聽說她在找能一起對付魔王的人。","廣播");addClock("vespera_meet")}
  if(grade()==="S"&&!S.flags.trialOpen){S.flags.trialOpen=1;news("王都大神殿最深處的門開了：九翼女神的試煉。","廣播");const c=addClock("goddess_trial");if(c){c.fill=c.seg;c.full=true;queueEvent(c)}}
}
/* 到一個角：鑰匙被啟動了才有事件 */
/* 還沒解決的大事可以再試（v0.19：之前鑰匙、救人失敗一次就永遠沒了）。走到那裡、或在那裡探索就會再出現 */
function refire(ev,who){const c=addClock(ev,{who});if(!c||(c.full&&!c.done))return false;c.done=false;c.fill=c.seg;c.full=true;queueEvent(c);return true}
function storyAgain(at){
  if(S.flags.keyOn){const k=Object.keys(KEY_INFO).find(x=>x!=="beast"&&KEY_INFO[x].way.slice(-1)[0]===at);
    if(k&&!(S.keys&&S.keys[k])&&!(k==="cloud"&&!hasFly()))return refire("key_"+k);
    if(S.flags.beastAt===at&&!(S.keys&&S.keys.beast))return refire("key_beast")}
  if(at==="bandit"){const c=S.clocks.find(x=>x.ev==="ransom"&&x.done&&S.people[x.who]&&S.people[x.who].alive&&S.people[x.who].captive);
    if(c){c.done=false;c.fill=c.seg;c.full=true;queueEvent(c);return true}}
  return false;
}
/* 女神的試煉：失敗、或說「還不要」，人在王都就能從大神殿再進去（v0.20：之前要先離開王都再回來） */
const trialOpen=()=>S.at==="capital"&&S.flags.reopen==="goddess_trial";
function trialAgain(){if(!trialOpen())return {err:"門沒有開"};S.flags.reopen=0;refire("goddess_trial");afterAct();return {ok:true}}
/* 五把鑰匙在哪：在附近的城鎮跟那個人說過話（或有千里眼、全知全能）才知道 */
const keyKnown=k=>broken("far")||broken("omni")||!!(S.people[KEY_INFO[k].npc]&&S.people[KEY_INFO[k].npc].met);
const keyWay=k=>KEY_INFO[k].way.map(x=>PLACES[x].n).join("→");
function keyHintAt(at){
  if(!S.flags.keyOn)return "";const k=Object.keys(KEY_INFO).find(x=>KEY_INFO[x].way[0]===at);
  if(!k||(S.keys&&S.keys[k])||!keyKnown(k))return "";
  return `你想起那句歌：「${KEY_NAMES[k]}」。鑰匙在那裡，路是：${keyWay(k)}。`;
}
function storyArrive(to){
  if(S.flags.reopen){const E=EVENTS[S.flags.reopen];if(E&&E.on==="place:"+to){const c=S.clocks.find(x=>x.ev===S.flags.reopen);if(c){c.done=false;c.full=true;c.fill=c.seg;queueEvent(c)}S.flags.reopen=0}}
  const K={cape:"key_cape",stones:"key_stones",volcano:"key_volcano",cloud:"key_cloud"}[to];
  if(K){if(!S.flags.keyOn){log("這裡有什麼在呼喚你，可是你聽不懂。（好像要先「被啟動」才行）","story");return}
    if(to==="cloud"&&!hasFly()){log("雷雲就在頭頂，可是腳走不上去。（要能飛：獅鷲哨、會飛的召喚、或〔飛行〕）","story");return}
    }
  storyAgain(to);
  if(BEAST_ROAM.includes(to)&&S.flags.beastAt===to){log("地面在震。末日之獸就在這附近。","story")}
}
/* 每天：末日之獸在凍原、冰川之間走動 */
function storyDay(){
  if(!S.flags.beastAt||S.day%3===0){const b=pick(BEAST_ROAM);if(b!==S.flags.beastAt){S.flags.beastAt=b;if(S.day>1&&(S.visited.fort||S.visited.tundra))news(`霜牆要塞的哨兵說：末日之獸往${PLACES[b].n}去了。`,"傳聞")}}
}
/* 第 365 天：強迫對決 */
function storyDemon(){
  const t=darkTop();if(t&&(t.dark||0)>=6){endGame("demon3",t);return}
  if(!S.flags.demonDuel){S.flags.demonDuel=1;forceEvent("demon_duel")}
}
/* 穿過金大門 */
function enterGate(){if(keysN()<5)return {err:"鑰匙還不夠"};if(S.ev||S.draft)return {err:"先處理眼前的事"};forceEvent("goddess_duel");afterAct();return {ok:true}}
/* 全知全能：直接去任何結局 */
function omniEnd(k){if(!(S.gift&&S.gift.k==="omni"))return {err:"你沒有全知全能"};if(!ENDINGS.find(e=>e.k===k))return {err:"沒有這個結局"};endGame(k);return {ok:true}}
/* 復活魔法：一天一次 */
function revive(pid){
  const p=S.people[pid];if(!p||p.alive)return {err:"他沒有死"};
  if(!(S.gift&&S.gift.k==="revive"))return {err:"你不會復活魔法"};
  if(S.flags.revivedDay===S.day)return {err:"今天已經用過了"};
  S.flags.revivedDay=S.day;p.alive=true;p.captive=false;p.at=S.at;p.dark=Math.max(0,(p.dark||0)-2);expand(p);relStep(p,1);
  news(`${p.n}活過來了。`,"傳聞");log(fill(`你把手放在{p}的胸口。{p}咳了一聲，睜開眼睛。`,{p:p.n}),"story");useSlot(1);return {ok:true};
}
/* 做魔法武器：白字武器＋魔核＋10 銀 */
function forge(item){
  const c=(S.cores||{})[item];if(!c||!(S.items[item]>0))return {err:"沒有這個魔核"};
  if(!PLACES[S.at].shop)return {err:"要在有店的地方（找鐵匠）"};if(!S.gear.w)return {err:"要先有一把武器"};
  if(S.silver<FORGE_PRICE&&!broken("money"))return {err:`錢不夠（${money(FORGE_PRICE)}）`};if(!broken("money"))S.silver-=FORGE_PRICE;
  S.items[item]--;if(!S.items[item])delete S.items[item];
  const lv=gi(c.lv)>gi(S.gear.w)?c.lv:S.gear.w;S.gear.w=lv;S.gear.magic=c.sk[0];
  log(`鐵匠艾德溫把${item}嵌進你的武器。武器變成 ${lv} 級，帶著【${c.sk[0]}】的力量。`,"story");useSlot(1);return {ok:true};
}
/* 同學會死（Claude 定，v0.11）：被關 40 天以上；分裂後每 7 天，狠的派系 3% */
function die1(p){p.alive=false;p.deadDay=S.day;S.clocks.filter(c=>c.who===p.id&&!c.done).forEach(c=>{c.done=true;S.pending=S.pending.filter(k=>k!==c.key)})}   // 人死了，他身上的事也了結
function storyDeaths(){
  classmates().forEach(p=>{if(!p.alive)return;
    if(p.captive){p.heldDays=(p.heldDays||0)+1;if(p.heldDays>=40){p.captive=false;die1(p);news(`${p.n}死在強盜木堡裡了。`,"廣播");return}}
    if(S.split&&S.day%7===0&&!S.party.includes(p.id)&&["獵殺","打架"].includes(p.lean)&&rng()<0.03){die1(p);news(`${p.n}死了。聽說是在野外出的事。`,"廣播")}});
}
