/* isekai-playbook1｜data.js：校車篇的固定資料（職業、金手指、地點、魔物、事件卡、物價）。
   規則見 設計/06_校車篇框架.md、05_clock規則.md、07_結局.md。只放資料，不放邏輯。 */
const APP_VER="0.4";
const VER="0.1";                    // 存檔格式
const GRADES=["F","E","D","C","B","A","S"];
const gi=g=>Math.max(0,GRADES.indexOf(g));
const SLOTS=["起床","早飯","上午","中午","下午","晚飯","守夜","睡前"];
const BP_AT=[1,10,20,30,40,50,70];  // F 1～9、E 10～、D 20～、C 30～、B 40～（聖者）、A 50～、S 70～；魔王 99
const BP_GIVE=[1,2,3,4,5,6,7];      // 「第一次」：F 給 1 … S 給 7
const FIRST_KINDS=["戰鬥","委託","人","探索","試煉"];
const TITLES=[[10,"聖者候補"],[40,"聖者"],[70,"八聖級"],[80,"至尊聖王級"]];
const DAYS_TO_DEMON=365;

/* 判定用的「做法」：技能、標籤靠這些字對路 */
const ACTS={fight:"戰鬥",talk:"說話",sneak:"潛行",search:"找東西",heal:"治療",craft:"手作",animal:"動物",magic:"魔法",lead:"帶人"};

/* ───── 職業池（12-24 14:12 定：PF 核心書／PF 進階／JRPG 特有／特殊；開場抽 3 個；不做火槍手） ───── */
const JOBS={
 基礎:[
  {n:"野蠻人",tags:["力氣大"],sk:[["狂暴","戰鬥"]]},
  {n:"吟遊詩人",tags:["說話好聽"],sk:[["鼓舞","說話","帶人"]]},
  {n:"牧師",tags:["神的庇護"],sk:[["治癒","治療"]]},
  {n:"德魯伊",tags:["親近自然"],sk:[["自然感知","找東西","動物"]]},
  {n:"戰士",tags:["武器熟練"],sk:[["斬擊","戰鬥"]]},
  {n:"武僧",tags:["身手好"],sk:[["拳腳","戰鬥","潛行"]]},
  {n:"聖武士",tags:["正直"],sk:[["聖擊","戰鬥","治療"]]},
  {n:"遊俠",tags:["追蹤"],sk:[["射擊","戰鬥","找東西"]]},
  {n:"盜賊",tags:["手腳快"],sk:[["開鎖","潛行","找東西"]]},
  {n:"術士",tags:["天生魔力"],sk:[["火花","魔法","戰鬥"]]},
  {n:"法師",tags:["腦子好"],sk:[["魔彈","魔法","戰鬥"]]}],
 進階:[
  {n:"煉金術士",tags:["懂藥草"],sk:[["調藥","手作","治療"]]},
  {n:"騎兵",tags:["會騎馬"],sk:[["衝鋒","戰鬥"]]},
  {n:"審判者",tags:["看得穿謊話"],sk:[["識謊","說話"]]},
  {n:"魔戰士",tags:["武器熟練"],sk:[["魔法劍","戰鬥","魔法"]]},
  {n:"神諭者",tags:["預感"],sk:[["啟示","找東西","魔法"]]},
  {n:"召喚師",tags:["天生魔力"],sk:[["召喚小獸","魔法","動物"]]},
  {n:"女巫",tags:["會詛咒"],sk:[["詛咒","魔法"]]}],
 JRPG:[
  {n:"勇者",tags:["勇氣"],sk:[["勇者之劍","戰鬥","帶人"]]},
  {n:"劍聖",tags:["武器熟練"],sk:[["一閃","戰鬥"]]},
  {n:"魔物使",tags:["動物溝通"],sk:[["馴服","動物"]]},
  {n:"商人",tags:["會殺價"],sk:[["議價","說話"]]},
  {n:"舞娘",tags:["長得好看"],sk:[["魅惑舞","說話"]]},
  {n:"賢者",tags:["腦子好"],sk:[["雙系魔法","魔法","治療"]]}],
 特殊:[
  {n:"野獸養大",tags:["動物溝通","野性"],sk:[["嗅覺","找東西","動物"]]},
  {n:"密探",tags:["不起眼"],sk:[["潛行","潛行","找東西"]]},
  {n:"村民A",tags:["不起眼","誰都不防"],sk:[["打聽","說話","找東西"]]}]
};
const ALL_JOBS=[].concat(...Object.values(JOBS));

/* ───── 金手指（無限背包最好；破壞型給選但先提醒） ───── */
const GIFTS=[
 {k:"bag",n:"無限背包",d:"東西想裝多少就裝多少。只拿掉麻煩，不拿掉決定。"},
 {k:"eye",n:"鑑定眼",d:"看得到別人的欲求（想要什麼）。"},
 {k:"beast",n:"動物溝通",d:"能跟動物說話；野獸的事件、技能都打得開。"},
 {k:"tongue",n:"萬用語言",d:"什麼語言都聽得懂、說得通。"},
 {k:"luck",n:"好運",d:"幸運多 1 顆骰子。"},
 {k:"none",n:"不要金手指",d:"什麼都不拿。"},
 {k:"money",n:"無限金錢",d:"錢花不完。",broken:1},
 {k:"stat",n:"無限能力值",d:"什麼判定都大成功。",broken:1},
 {k:"absorb",n:"吸收一切",d:"連女神都能吸收。",broken:1}
];
const BROKEN_WARN="遊戲會崩壞，這不是傳統 JRPG。確定要拿嗎？";

/* ───── 名字（35 人；全部成年：大學校外旅行） ───── */
const SURNAMES="陳林黃張李王吳劉蔡楊許鄭謝郭洪曾邱廖賴周徐蘇葉莊呂江何蕭羅高潘簡朱鍾彭".split("");
const GIVEN_M="家豪 冠宇 宗翰 承恩 柏翰 志明 俊傑 彥廷 子軒 建宏 哲瑋 宇翔 品睿 博文 文彬 信宏 致遠 書豪".split(" ");
const GIVEN_F="雅婷 怡君 佳穎 詩涵 欣怡 宜蓁 筱涵 雨潔 子晴 品妍 思妤 家瑜 郁婷 心怡 婉婷 芷若 曉雯 語彤".split(" ");
const PERSON_TAGS=["力氣大","膽小","愛出頭","溫柔","腦子好","不良","愛哭","冷靜","嘴巴壞","老好人","愛現","手巧","運動好","怕生","八卦"];
/* 派（像那篇遊戲島：各有欲求）。名字都是自創 */
const FACTIONS={
 破關:{n:"破關派",want:"打倒魔王、找到回家的方法",to:"ruin"},
 獵殺:{n:"獵殺派",want:"獵殺別人，搶技能和東西",to:"forest"},
 打架:{n:"打架派",want:"變強、找強的對手",to:"forest"},
 盜賊團:{n:"盜賊團",want:"有自己要找的東西，不擇手段",to:"bandit"},
 勇者:{n:"勇者派",want:"被王都招攬、受重用",to:"capital"},
 留守:{n:"留守派",want:"留在營地過日子，等人來救",to:"camp"},
 聖母:{n:"聖母派",want:"救所有的人",to:"camp"},
 獨行:{n:"獨行",want:"各走各的",to:null}
};
const LEAN_W={破關:4,獵殺:2,打架:3,盜賊團:2,勇者:5,留守:8,聖母:3,獨行:4};
const WANTS=["回家見家人","找到失散的朋友","變強","被人需要","有錢","有人保護","知道召喚的真相","一個安穩的地方","報仇","被認可"];
const KNOTS=["其實很怕死","在原來的世界欠了一個人一句對不起","覺得自己是累贅","以前被背叛過","家裡只剩他／她一個","喜歡某個人卻說不出口","偷偷做過一件壞事","不敢相信別人"];

/* ───── 地點（地圖是分支樹狀圖：世界 → Atales 大陸 → Atales 帝國 → 某處 → 荒野） ───── */
const PLACES={
 camp:{n:"大巴營地",lv:"F",area:"邊境地方",kind:"營地",sleep:"bus",d:"翻倒的大巴旁邊，大家圍著火堆。"},
 forest:{n:"黑松森林",lv:"F",area:"邊境地方",kind:"荒野",mons:["哥布林群","野狼群","巨鼠群","野豬群"],d:"樹很密，白天也暗。"},
 river:{n:"銀溪河邊",lv:"F",area:"邊境地方",kind:"荒野",mons:["巨鼠群","史萊姆"],d:"水很清，岸邊有人練劍的痕跡。"},
 village:{n:"邊境村",lv:"F",area:"邊境地方",kind:"村",inn:1,shop:1,temple:1,board:1,d:"幾十戶人家，有旅館、雜貨店和一間小神殿。"},
 ruin:{n:"石碑遺跡",lv:"E",area:"邊境地方",kind:"荒野",mons:["狗頭人","巨蜘蛛","哥布林群"],d:"倒塌的石柱之間立著一塊刻滿字的石碑。"},
 bandit:{n:"山寨",lv:"E",area:"邊境地方",kind:"山寨",mons:["強盜"],d:"山腰上的木柵，裡面住著一群強盜。"},
 deep:{n:"深林",lv:"E",area:"邊境地方",kind:"荒野",mons:["灰熊","巨蜘蛛","霍布哥布林"],d:"森林更深處，獸道很多。"},
 capital:{n:"王都",lv:"B",area:"王都地方",kind:"城",inn:1,shop:1,temple:1,board:1,d:"Atales 帝國的王都，城牆很高。"}
};
/* 路：花幾個時段 */
const ROADS=[["camp","forest",1],["camp","river",1],["river","village",1],["forest","bandit",1],["forest","ruin",1],["forest","deep",1],["village","ruin",2],["village","capital",16]];

/* ───── 魔物（只抄外形和能力；名字用民間傳說的，或自創） ───── */
const MONS={
 "哥布林群":{lv:"F",kind:"類人",talk:1,pack:1,core:["投石","戰鬥"],d:"矮小、綠皮膚，拿著生鏽的刀。"},
 "野狼群":{lv:"F",kind:"動物",pack:1,core:["嗅覺","找東西","動物"],d:"灰毛的狼，五六隻一起。"},
 "巨鼠群":{lv:"F",kind:"動物",pack:1,core:["啃咬","戰鬥"],d:"跟狗一樣大的老鼠。"},
 "野豬群":{lv:"F",kind:"動物",pack:1,core:["衝撞","戰鬥"],d:"獠牙很長。"},
 "史萊姆":{lv:"F",kind:"泥怪",core:["溶解","魔法"],d:"半透明的一團，會黏人。"},
 "狗頭人":{lv:"E",kind:"類人",talk:1,pack:1,core:["設陷阱","手作","潛行"],d:"像狗的小個子，很會挖洞設陷阱。"},
 "巨蜘蛛":{lv:"E",kind:"蟲",core:["吐絲","潛行"],d:"有人那麼大的蜘蛛。"},
 "灰熊":{lv:"E",kind:"動物",core:["怪力","戰鬥"],d:"站起來兩個人高。"},
 "強盜":{lv:"E",kind:"類人",talk:1,pack:1,coin:1,core:["威嚇","說話"],d:"拿刀的男人，五六個。"},
 "霍布哥布林":{lv:"E",kind:"類人",talk:1,core:["指揮","帶人"],d:"比哥布林高大，會帶隊。"},
 "獸群":{lv:"E",kind:"動物",pack:1,core:["群獵","戰鬥","動物"],d:"狼和野豬混在一起，眼睛在黑暗裡發光。"},
 "食人魔":{lv:"D",kind:"巨人",talk:1,boss:1,core:["巨棒橫掃","戰鬥"],d:"三公尺高，拿著一根樹幹。"}
};
/* 錢（v15 的經濟：只有銀和金，1 金＝100 銀）。這裡一律用「銀」記 */
const COIN_DROP=[1,2,5,15,50,200,1000];          // 打倒魔物掉的錢（F 1 銀……A 2 金）
const PRICES={inn:1,camp_kit:5,potion:5,iron:20,leather:15,heal_tag:100,teach:50};
const BOARD_PAY=[4,10,30,100,500,2000,10000];      // 委託報酬（F 3～5 銀、E 10 銀……）
const RETIRE_GOLD=5000;                            // 50 金
const SHOP=[
 {k:"camp_kit",n:"露宿裝備",p:5,d:"在野外睡也睡得好。"},
 {k:"potion",n:"治療藥水",p:5,d:"喝了 HP 回 1/2。"},
 {k:"iron",n:"鐵劍",p:20,d:"武器（E 級）。打架時算裝備。",gear:"E"},
 {k:"leather",n:"皮甲",p:15,d:"防具：挨打少痛一點（傷害 −1/4）。",armor:1}
];

/* ───── 事件卡（Muse 的模板＋Claude 補；程式照卡記帳，AI 照卡演戲）
   on: "place:xx" / "person:xx" / "thing"
   kind: danger 危機鐘 / prog 進度鐘；seg 段數；rate 隨時間擲幾顆骰；omen 走一半的傳聞；fire 滿了（三句話）
   ver: 好／普通／壞／大好的開頭；ch: 選項（t 文字、judge 要判定的做法＋對手等級、eff 結果）
   eff 可用：rel、honor、law、gold、bp、tag、untag、item、hp、news、clock、close、split、party、learn、end、note */
const EVENTS={
 camp_chaos:{n:"營地要分裂了",on:"place:camp",kind:"danger",seg:4,rate:1,omen:"營地裡有人開始吵了。",
  fire:"天亮的時候，營地分成好幾群人。有人說要去王都，有人說要留下來等救援，有人已經把刀拿在手上。",
  ver:{great:"大家吵到一半都轉頭看你，好像在等你說話。",good:"吵歸吵，還沒有人動手。",normal:"有人推了別人一把，火藥味很重。",bad:"有人已經受傷了，血滴在草地上。"},
  ch:[{t:"站出來，叫大家冷靜（帶頭）",judge:{act:"lead",lv:"E"},eff:{honor:5,lead:1,split:1,note:"你帶頭說了話。願意留下的人，開始看著你。"}},
      {t:"跟某一派走",eff:{split:1,join:1,note:"你選了一邊。"}},
      {t:"不管，讓他們自己分",eff:{split:1,note:"你沒有插手。各派各自散開了。"}}]},
 camp_wild:{n:"夜裡有東西在看",on:"place:camp",kind:"danger",seg:6,rate:1,omen:"夜裡有眼睛看著營地。",
  fire:"半夜，獸群從草叢裡衝進營地。火堆被踢散，有人在尖叫。",
  ver:{great:"你剛好醒著，第一個看到。",good:"有人守夜，及時喊了出來。",normal:"牠們已經衝到大巴旁邊了。",bad:"牠們先咬傷了一個守夜的同學。"},
  ch:[{t:"迎戰",fight:"獸群",eff:{honor:3,close:1}},
      {t:"把食物丟出去引開牠們",eff:{close:1,note:"獸群搶了食物，走了。營地少了很多存糧。",clock:{id:"camp_food",add:2}}},
      {t:"帶人躲進大巴",judge:{act:"lead",lv:"E"},eff:{close:1,note:"你們擠在大巴裡等到天亮。外面被翻得亂七八糟。"}}]},
 camp_food:{n:"營地斷糧",on:"place:camp",kind:"danger",seg:6,rate:1,omen:"營地裡有人在算還剩幾包餅乾。",
  fire:"大巴上的食物見底了。兩群人為了最後幾箱泡麵吵起來。",
  ver:{great:"有人說要聽你的分配。",good:"還有一點存糧，撐得住一兩天。",normal:"最後幾箱被人藏起來了。",bad:"有人已經兩天沒吃東西。"},
  ch:[{t:"組人去打獵，餵飽大家",judge:{act:"fight",lv:"F"},eff:{honor:5,close:1,note:"你帶回獵物，營地暫時不用餓肚子了。"}},
      {t:"出面分配剩下的糧食",judge:{act:"lead",lv:"F"},eff:{honor:3,close:1,note:"大家照你的分法排隊領。"}},
      {t:"把剩下的偷光，自己走人",eff:{honor:-15,law:-1,item:"存糧",close:1,news:"有人偷走了營地最後的存糧。",note:"你帶著存糧離開。背後的營地亂成一團。"}}]},
 bully_food:{n:"不良搶食物",on:"person:bully",kind:"danger",seg:4,rate:1,omen:"有人半夜在翻物資堆。",
  fire:"{p}帶著兩個跟班堵住你，要你把身上的東西交出來。",
  ver:{great:"他的跟班看起來不太想幫他。",good:"他還在虛張聲勢。",normal:"他手上拿著一根鐵管。",bad:"他已經先打了別人。"},
  ch:[{t:"打回去",fight:"不良",eff:{rel:-1,close:1}},
      {t:"給他，但他欠你一次",eff:{owe:"bully",close:1,note:"他拿了東西，丟下一句「算我欠你」。"}},
      {t:"去告訴勇者派的人",eff:{close:1,clock:{id:"dark_bully",add:2},note:"勇者派的人把他教訓了一頓。他看你的眼神變了。"}}]},
 dark_bully:{n:"同學黑化",on:"person:bully",kind:"danger",seg:8,rate:1,omen:"{p}開始一個人行動。",
  fire:"{p}對同學下手了。他帶走了一個人，說要拿去換錢。",
  ver:{great:"你剛好撞見。",good:"還追得上。",normal:"他已經走遠了。",bad:"被帶走的是你認識的人。"},
  ch:[{t:"追上去阻止",fight:"不良",eff:{honor:5,close:1}},
      {t:"跟他一起幹",eff:{honor:-10,law:-1,close:1,tag:"共犯",note:"你們把人賣給了山寨。你拿到一份錢。",gold:30}},
      {t:"看著，不管",eff:{close:1,news:"{p}把一個同學賣給了山寨。"}}]},
 childhood:{n:"青梅竹馬不安",on:"person:friend",kind:"prog",seg:4,rate:1,omen:"{p}守夜時一直看你。",
  fire:"{p}在火堆旁坐到你身邊，小聲說出她最怕的事。",
  ver:{great:"她說完靠在你肩上睡著了。",good:"她說得很慢，但說完了。",normal:"她說到一半就哭了。",bad:"她說完就走開了，好像後悔說出來。"},
  ch:[{t:"聽她說完",eff:{rel:1,know:1,close:1,note:"你知道了她的心結。"}},
      {t:"敷衍兩句",eff:{close:1,note:"她點點頭，沒再說話。"}}]},
 hero_recruit:{n:"勇者派招人",on:"place:camp",kind:"prog",seg:6,rate:1,omen:"勇者派開始點名分工了。",
  fire:"{hero}來找你，說他們要去王都，問你要不要一起。",
  ver:{great:"他說你是他第一個想找的人。",good:"他很客氣。",normal:"他好像只是順便問問。",bad:"他看你的職業，皺了一下眉。"},
  ch:[{t:"加入",eff:{join:"勇者",close:1,note:"你答應了。"}},
      {t:"拒絕",eff:{close:1,note:"他聳聳肩，走了。"}},
      {t:"假裝加入（當他們的內應）",judge:{act:"sneak",lv:"E"},eff:{tag:"雙面人",law:-1,close:1,note:"他相信了你。"}}]},
 hurt_mate:{n:"倒在森林裡的同學",on:"place:forest",kind:"prog",seg:4,rate:0,omen:"樹叢裡有人在呻吟。",
  fire:"一個同學倒在樹根旁邊，腿上有一道很深的傷口。他是分裂之前就自己跑出來的。",
  ver:{great:"他身上還帶著一包大巴上的物資。",good:"他還醒著，認得你。",normal:"他發著燒，說話不清楚。",bad:"附近有狼的腳印。"},
  ch:[{t:"幫他包紮，帶他走",judge:{act:"heal",lv:"F"},eff:{rescue:1,honor:5,bp:["人","F"],close:1,note:"他靠在你肩上，一跛一跛地跟著你。"}},
      {t:"拿走他身上的東西",eff:{honor:-8,law:-1,gold:15,item:"存糧",close:1,note:"你拿了東西就走。他在後面叫你的名字。"}},
      {t:"不管",eff:{close:1}}]},
 caravan:{n:"商隊委託",on:"place:village",kind:"prog",seg:4,rate:0,omen:"告示板上有人貼了新紙：商隊徵護衛。",
  fire:"一支商隊明天要出發去王都，路上聽說有強盜。隊長在找護衛。",
  ver:{great:"隊長說報酬加倍。",good:"隊長很爽快。",normal:"隊長只肯付一半訂金。",bad:"出發前一晚，強盜已經在路上等了。"},
  ch:[{t:"當護衛",fight:"強盜",eff:{gold:40,honor:5,bp:["委託","E"],close:1,note:"商隊平安過了山口。"}},
      {t:"跟強盜裡應外合，劫商隊",eff:{gold:80,honor:-15,law:-2,tag:"山寨的交情",close:1,news:"往王都的商隊被劫了。",note:"你分到一份貨款。山寨的人記住了你。"}},
      {t:"不接",eff:{close:1}}]},
 old_sword:{n:"河邊的老劍客",on:"place:river",kind:"prog",seg:4,rate:0,omen:"河邊有人在練劍。",
  fire:"一個白頭髮的老人在河邊揮劍。他停下來，說你的站姿太難看了。",
  ver:{great:"他說你有天分，願意免費教你一招。",good:"他願意教，只要你付點東西。",normal:"他要你先幫他一件事。",bad:"他被人追殺，你得先救他。"},
  ch:[{t:"付學費，學一招",cost:{gold:30},eff:{learn:["一閃","戰鬥"],bp:["人","F"],close:1}},
      {t:"跟他切磋",judge:{act:"fight",lv:"E"},eff:{learn:["一閃","戰鬥"],bp:["試煉","E"],close:1}},
      {t:"不學",eff:{note:"老人哼了一聲，繼續揮劍。"}}]},
 stone:{n:"遺跡的石碑",on:"place:ruin",kind:"prog",seg:6,rate:0,omen:"石碑上有看不懂的字，好像在發光。",
  fire:"你摸著石碑上的刻痕，忽然看懂了一段。那是一段咒語的開頭。",
  ver:{great:"整段都看懂了。",good:"看懂了一大半。",normal:"只看懂一點點。",bad:"看懂的同時，頭痛得像要裂開。"},
  ch:[{t:"記下來，試著用",eff:{learn:["古代咒文","魔法"],bp:["試煉","E"],tag:"看過石碑",close:1}},
      {t:"抄下來拿去賣",eff:{gold:30,close:1,note:"村裡的學者願意付錢。"}}]},
 board_help:{n:"村民求助",on:"place:village",kind:"prog",seg:4,rate:0,omen:"井邊有人在哭。",
  fire:"村裡一個孩子不見了。最後有人看到他往森林走。",
  ver:{great:"孩子的父親塞給你一個護身符。",good:"村長說找到會給報酬。",normal:"大家都只是看著。",bad:"天快黑了，森林裡有狼叫。"},
  ch:[{t:"去找人",judge:{act:"search",lv:"F"},eff:{honor:8,gold:10,bp:["委託","F"],close:1,note:"你在樹洞裡找到發抖的孩子。"}},
      {t:"要錢才找",judge:{act:"search",lv:"F"},eff:{honor:-2,gold:30,bp:["委託","F"],close:1,note:"你收了錢，把孩子帶了回來。"}},
      {t:"不管",eff:{close:1}}]},
 ransom:{n:"同學被抓了",on:"place:bandit",kind:"danger",seg:4,rate:1,omen:"系統：有人被擄走了。",
  fire:"山寨的人放話：{p}在他們手上，要贖回去拿錢來。開價 75 金。",
  ver:{great:"看守的人喝醉了。",good:"他們願意談。",normal:"他們一口價不讓。",bad:"他們說三天後就賣掉。"},
  ch:[{t:"付錢",cost:{gold:7500},eff:{rel:2,honor:3,close:1,free:1}},
      {t:"殺價",judge:{act:"talk",lv:"E"},cost:{gold:3000},eff:{rel:1,close:1,free:1,note:"殺到 30 金。"}},
      {t:"搶回來",fight:"強盜",eff:{honor:5,rel:2,close:1,free:1}},
      {t:"不管",eff:{close:1,news:"{p}被山寨賣掉了。"}}]},
 beast_talk:{n:"狼群的首領想說話",on:"place:forest",kind:"prog",seg:4,rate:0,need:"動物溝通",omen:"森林裡的狼不再對你齜牙了。",
  fire:"一隻老狼走到你面前，用你聽得懂的方式說：你們的人搶了我們的獵場。",
  ver:{great:"牠願意跟你結盟。",good:"牠願意談。",normal:"牠很生氣，但還在聽。",bad:"牠的孩子被你們的人殺了。"},
  ch:[{t:"拿食物交換，向牠學嗅覺",eff:{learn:["狼的嗅覺","找東西","動物"],item_out:"肉",close:1,note:"牠收下肉，教你怎麼用鼻子找東西。"}},
      {t:"答應幫牠把人趕走",eff:{honor:-3,tag:"狼的朋友",close:1}},
      {t:"拒絕",eff:{close:1,clock:{id:"camp_wild",add:2}}}]},
 trial:{n:"女神的試煉",on:"thing",kind:"prog",seg:8,rate:0,omen:"面板自己亮了一下。",
  fire:"面板上跳出一行字：「試煉之門已開。」",
  ver:{great:"門後是一片安靜的草原。",good:"門後有一個對手在等你。",normal:"門後很暗。",bad:"門一開就有東西撲出來。"},
  ch:[{t:"進去",judge:{act:"fight",lv:"E"},eff:{bp:["試煉","E"],close:1,note:"你通過了。"}},
      {t:"不進去",eff:{note:"面板暗了下去。之後還能再來。"}}]},
 grudge:{n:"隊友不滿",on:"party",kind:"danger",seg:4,rate:0,omen:"{p}吃飯時不說話了。",
  fire:"{p}把你拉到一邊，說他要走了。",
  ver:{great:"他說，只要你說一句話他就留下。",good:"他說得很平靜。",normal:"他把話說得很重。",bad:"他已經把行李收好了。"},
  ch:[{t:"談條件，照顧他想要的",eff:{rel:1,calm:1,note:"他留下了。"}},
      {t:"分他更多戰利品",cost:{gold:20},eff:{calm:1,note:"他收下了，沒再說什麼。"}},
      {t:"放他走",eff:{leave:1,note:"他走了。"}}]},
 camp_daily:{n:"營地的小事",on:"place:camp",kind:"prog",seg:3,rate:1,anyone:1,omen:"",
  fire:"{p}來找你，說有件小事想請你幫忙。",
  ver:{great:"他說事後一定報答你。",good:"不是什麼大事。",normal:"他吞吞吐吐的。",bad:"他好像惹上了麻煩。"},
  ch:[{t:"幫他",eff:{rel:1,note:"你幫他把事情弄好了。他看你的眼神不一樣了。"}},
      {t:"幫，但要他欠你一次",eff:{owe:1,note:"他點點頭：「欠你一次。」"}},
      {t:"拒絕",eff:{note:"他說沒關係，走開了。"}}]},
 road_meet:{n:"路上碰到的人",on:"thing",where:"荒野",kind:"prog",seg:3,rate:1,omen:"",
  fire:"路邊坐著一個旅人，背著很大的包袱，說他是走單幫的商人。",
  ver:{great:"他說你看起來是好人，送你一樣東西。",good:"他很健談。",normal:"他一直盯著你的錢袋。",bad:"他身後的草叢裡還有人。"},
  ch:[{t:"跟他打聽消息",eff:{note:"他說：往東走兩天就是王都；山寨的人最近在抓落單的外地人。",item:"肉",close:1}},
      {t:"跟他買東西",cost:{gold:5},eff:{item:"露宿裝備",note:"你買了一套露宿裝備。",close:1}},
      {t:"搶他",fight:"強盜",eff:{honor:-10,law:-1,gold:20,note:"你搶了他的包袱。",close:1}}]},
 rel_up:{n:"關係",on:"person",kind:"prog",seg:4,rate:0,omen:"",
  fire:"{p}好像想跟你說什麼。",
  ver:{great:"她說得很直接。",good:"他說得有點不好意思。",normal:"他說了一半。",bad:"他說完就後悔了。"},
  ch:[{t:"接受",eff:{relup:1}},{t:"保持距離",eff:{note:"你們還是老樣子。"}}]}
};

/* ───── 結局（照搬魔物篇；校車篇自己的路徑。見 設計/07_結局.md） ───── */
const ENDINGS=[
 {k:"plain",line:"退休",n:"平凡的一生",need:"隨時都能退休；有 50 金"},
 {k:"wander",line:"退休",n:"流浪在異世界",need:"隨時都能退休；沒有 50 金"},
 {k:"family",line:"退休",n:"家族",need:"伴侶多、有房子（還沒做）"},
 {k:"lord",line:"退休",n:"一方之主",need:"一派以你為首（還沒做）"},
 {k:"stay",line:"退休",n:"留在這個世界",need:"回家的條件都到了，選留下（還沒做）"},
 {k:"home",line:"回到原本的世界",n:"一個人回家",need:"A 級（BP 50）＋找到回去的方法（還沒做）"},
 {k:"home2",line:"回到原本的世界",n:"和伴侶們回家",need:"同上，帶伴侶（還沒做）"},
 {k:"admin",line:"管理員",n:"成為管理員",need:"S 級，揭開真相（8 個迷宮的 8 段咒語＋你這把鑰匙）（還沒做）"},
 {k:"collected",line:"管理員",n:"收藏品",need:"捨身 3 次以上然後倒下（還沒做）"},
 {k:"broken",line:"崩壞",n:"比管理員更高的存在",need:"破壞型金手指走到底"},
 {k:"demon1",line:"魔王復活",n:"世界毀滅",need:"第 365 天，面對魔王，打輸"},
 {k:"demon2",line:"魔王復活",n:"魔王的世界",need:"第 365 天，逃避一切"}
];
const END_TXT={
 plain:"你在邊境村買下一間有院子的房子。早上聽雞叫，晚上看星星。異世界的日子，原來也可以很普通。",
 wander:"你身上沒什麼錢，就這樣一直走下去。每個村子待幾天，幫人做點事，換一頓飯。這個世界很大，你還沒走完。",
 broken:"你不再是人，也不是神，連女神都在你裡面。你想當什麼就是什麼。可是這個世界，再也沒有人能跟你說話了。",
 demon1:"你站在魔王面前，舉起武器。下一刻，女神的光熄滅了。世界在你眼前一塊一塊崩落。",
 demon2:"你躲了起來。很多天之後，連躲的地方都沒有了。魔王的影子蓋住了整個大陸，最後也蓋住了你。"
};

/* 開場白（舞台） */
const OPENING=[
 "大巴在山路上翻了。醒來的時候，窗外是一片看不到盡頭的草原，山路不見了。",
 "一個長著黑色翅膀的女人站在車頂上。她說她叫維斯佩拉，是九翼女神的使徒。「你們被召喚了。打開面板，那是女神的眼睛。」",
 "她打了個響指，坐在駕駛座的司機像煙一樣消失在虛空裡。「規則就這些。」說完，她也不見了。"
];
