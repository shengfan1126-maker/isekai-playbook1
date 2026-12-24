/* isekai-playbook1｜ai.js：本遊戲自己的 AI 部分。
   1. aiParse：程式認不出玩家打的話，才問 AI「這句話是哪種行動」。AI 只選行動、不判成敗、不給東西、不改數字。
   2. aiNarrate：照程式的結果寫 3 句以內的旁白（可以不開）。不能加任何新的人、東西、數字。 */

function aiContext(){
  const L=[];
  L.push(`第 ${S.day} 天 ${SLOTS[S.slot]}，在${PLACES[S.at].n}（${PLACES[S.at].d}）`);
  L.push(`你：${grade()} 級，職業 ${S.job||"未定"}，HP ${S.hp}/${hpMax()}，MP ${S.mp}/${mpMax()}，錢 ${money(S.silver)}`);
  L.push(`標籤：${S.tags.join("、")}`);
  L.push(`技能：${S.skills.map(s=>s.n).join("、")||"無"}`);
  L.push(`背包：${Object.keys(S.items).join("、")||"無"}`);
  L.push(`這裡的人：${here().map(p=>p.n).join("、")||"沒有"}；隊伍：${partyP().map(p=>p.n).join("、")||"一個人"}`);
  L.push(`隔壁：${roads(S.at).map(r=>PLACES[r.to].n).join("、")}；所有地點：${Object.values(PLACES).map(p=>p.n).join("、")}`);
  return L.join("\n");
}
const PARSE_SYS=`你是文字冒險遊戲的「規則翻譯員」。把玩家的話翻成一個 JSON，交給程式判定。你不判定成敗、不給東西、不改數字、不寫故事。
只輸出 JSON：{"act":"move|sleep|eat|rest|explore|hunt|talk|invite|teach|ff|work|retire|free","to":"地點名","who":"人名","way":"fight|talk|sneak|search|heal|craft|animal|magic|lead","lv":"F|E|D|C|B|A|S","say":"一句繁體中文重述玩家要做的事"}
- 換地方＝move（to 填地點名，遠的也可以，程式會自己找路）；睡到明天＝sleep；吃飯＝eat；休息＝rest；四處看看、採集＝explore；找怪打＝hunt；
  跟某人說話＝talk、找某人入隊＝invite、跟某人學技能＝teach（who 只能填「這裡的人」或隊伍裡的人）；過到有事＝ff；打工＝work；退休＝retire。
- 其他想做的事（用技能、做奇怪的事、對付某個東西）＝free：way 填最接近的做法，lv 填這件事有多難（普通的事填你的等級，明顯很難就高一級）。
- 名稱一律照清單原字，不要自創人名、地點、物品。`;
async function aiParse(text){
  const msgs=[{role:"system",content:PARSE_SYS},{role:"user",content:`【現況】\n${aiContext()}\n\n【玩家】${text}`}];
  const res=await callModel(msgs,800,r=>{const o=parseObjs(r.txt).find(x=>x&&x.act);if(!o)throw new Error("沒有照格式回 JSON");return o});
  const j=res.val,acts=["move","sleep","eat","rest","explore","hunt","talk","invite","teach","ff","work","retire","free"];
  const a={act:acts.includes(j.act)?j.act:"free",say:String(j.say||text).slice(0,40)};
  if(a.act==="move"){const k=Object.keys(PLACES).find(x=>String(j.to||"").includes(PLACES[x].n)||(j.to&&PLACES[x].n.includes(String(j.to))));if(k)a.to=k;else a.act="free"}
  if(["talk","invite","teach"].includes(a.act)){const p=here().concat(partyP()).find(x=>String(j.who||"").includes(x.n));if(p)a.who=p.id;else a.act="free"}
  if(a.act==="free"){a.way=ACTS[j.way]?j.way:"search";a.lv=GRADES.includes(j.lv)?j.lv:grade()}
  return a;
}
const NARR_SYS=`你是「校車轉生」的旁白。主角和全班同學坐的大巴翻進了異世界。
用繁體中文寫 1～3 句，描述剛剛發生的事。只能描述【結果】裡寫到的東西：不要加任何新的物品、數字、人物、技能；不要替玩家決定下一步；不要寫選項。
文風（設計/08）：異世界是奇幻、西幻材質（帳冊、旅館、神殿、木柵堡壘、燉菜麵包）；同學是現實世界的大學生，說話像現在的大學生。
不准中式奇幻：江湖腔、好漢、兄弟們、義氣、大俠、姑娘、在下、師兄、修練內力、客棧、山寨、銀兩、符咒、丹藥。不用義大利語取名。
少形容詞，多具體的名詞和動作；不複述玩家的話；不以稱呼開頭；結尾停在壓力上，不給選單；破折號最多一個。`;
/* 同學卡給 AI 演（Michael 12-24 19:39）：只給玩家現在該知道的部分 */
function cardText(p){
  if(!p||!p.exp)return "";const e=p.exp,P=personaOf(p),eye=hasTag("鑑定眼");
  const L=[`${p.n}（${p.g}，${p.world?"這個世界的人，看不見自己的面板":"主角的大學同學，成年人"}）`,`職業 ${p.job}・${pGrade(p)} 級`,`個性：${P.k}（說話：${P.say}；壓力大時：${P.stress}）`,`對主角：${REL[p.rel]}`];
  if(p.debt)L.push(`跟主角的舊帳：${p.debt}`);
  if(p.scar)L.push(`外表：${p.scar}`);
  if(p.rel>=3||eye)L.push(`想要：${e.want}（可以說出來）`);else L.push(`想要：${e.want}（還不肯說，只能暗示）`);
  if(e.know)L.push(`心結：${e.knot}（已經說過）`);
  if(p.rel>=4||eye)L.push(`怕：${p.fear}；底線：${p.bottom}`);
  return L.join("\n");
}
async function aiNarrate(said,result,prev,card){
  const msgs=[{role:"system",content:NARR_SYS+'\n有【同學卡】時照卡演這個人：可以寫他一兩句對白，口氣照個性；卡是給你看的，不准讓他用卡上的詞形容自己，也不准把卡上的腔調寫成舞台指示，個性從他做什麼看出來；話說一半；卡上寫「還不肯說」的不能說破；大部分同學是普通人；個性是中二宅的就照中二演。\n上一段旁白寫過的事不要再寫。只輸出 JSON：{"story":"故事內容"}'},{role:"user",content:`${prev?`【上一段旁白】${prev}\n`:""}${card?`【同學卡】\n${card}\n`:""}【玩家說】${said||"（用按鈕行動）"}\n【結果】${result}`}];
  const res=await callModel(msgs,600,r=>{const o=parseObjs(r.txt).find(x=>x&&x.story);if(o)return String(o.story);if(/[\u4e00-\u9fff]/.test(r.txt)&&!r.txt.includes("{"))return r.txt;throw new Error("沒有故事")});
  return res.val;
}
