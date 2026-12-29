/* 白紙打字・打字遊戲：紙片雨、打字賽跑
   獨立檔：index.html 只加選單的「遊戲」、首頁一張卡片、和載入這個檔的一行。
   用到 index.html 裡的共用東西：PAGES、route、foot、kbHtml、KEYS、ZY、CHAR、WORDS、ZYCH（找不到就用這裡自備的）。
   紀錄存在 localStorage 的 bzgame:v1，跟練習紀錄分開。 */
(function () {
'use strict';
if (typeof PAGES === 'undefined') return;

const GK = 'bzgame:v1';
const GS = bzStore(GK), R = GS.data, keep = GS.save;   // 跟練習紀錄用同一套存法：兩個分頁會合在一起
R.rain ||= {}; R.race ||= {};
if (R.kb === undefined) R.kb = true;
if (R.zyh === undefined) R.zyh = true;
const q = (s, r = document) => r.querySelector(s), qa = (s, r = document) => [...r.querySelectorAll(s)];
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const any = a => a[Math.random() * a.length | 0];
const ft = () => (typeof foot === 'function' ? foot() : '');
const kb = m => (typeof kbHtml === 'function' ? kbHtml(m) : '');
const touchOnly = () => matchMedia('(pointer:coarse)').matches && !matchMedia('(pointer:fine)').matches;
const IME_MSG = '偵測到中文輸入法：請切換成英文輸入（Windows 按 Shift，Mac 按 Caps Lock 或 Ctrl＋空白鍵）。';

/* ---------- 樣式 ---------- */
const css = `
.gm-pick{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:14px;margin:14px 0}
.gm-card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px 18px}
.gm-card h2{font:800 1.2rem var(--serif);margin:0 0 4px}
.gm-card p{margin:0 0 10px}
.gm-card .row{margin-top:6px}
.gm-best{font-size:.82rem;color:var(--sub);margin-top:10px;line-height:1.7}
.gm-best b{color:var(--ink);font-variant-numeric:tabular-nums}
.gm-pic{height:74px;border-radius:10px;background:var(--paper);border:1px solid var(--line);position:relative;overflow:hidden;margin:2px 0 10px}
.gm-pic i{position:absolute;font:600 .78rem var(--mono);font-style:normal;background:var(--card);border:1px solid var(--line);border-radius:3px;padding:1px 7px;color:var(--ink)}
.gm-pic i.l{border-color:var(--blue);box-shadow:0 0 0 1.5px var(--blue)}
.gm-pic s{position:absolute;left:0;right:0;bottom:0;height:4px;background:var(--seal);opacity:.75;text-decoration:none}
.gm-pic u{position:absolute;left:10px;right:10px;height:1px;border-bottom:1.5px dashed var(--line);text-decoration:none}
.gm-pic b{position:absolute;width:15px;height:15px;border-radius:50%;margin-top:-7px;background:var(--sub)}
.gm-pic b.me{background:var(--blue)}
.gm-pic em{position:absolute;top:6px;bottom:6px;right:12px;border-right:3px solid var(--seal)}
.gm-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:16px 0 4px}
.gm-top h1{margin:0}
.gm-top .row{margin-left:auto}
.gm-hud{display:flex;gap:6px 18px;flex-wrap:wrap;align-items:center;font-size:.95rem;color:var(--sub);margin:8px 0}
.gm-hud b{color:var(--ink);font-variant-numeric:tabular-nums;font-size:1.08em}
.gm-life{letter-spacing:2px;color:var(--seal)}
.gm-life .off{color:var(--line)}
.gm-field{position:relative;height:min(60vh,500px);min-height:330px;background:var(--card);border:1px solid var(--line);border-radius:14px;overflow:hidden;outline:none;touch-action:manipulation}
.gm-field:focus-visible{border-color:var(--blue)}
.gm-ground{position:absolute;left:0;right:0;bottom:0;height:6px;background:var(--seal);opacity:.7}
.gm-slip{position:absolute;top:0;left:0;will-change:transform;z-index:1}
.gm-slip .in{display:block;padding:3px 12px 4px;background:var(--paper);border:1px solid var(--line);border-radius:4px;box-shadow:0 2px 6px rgba(0,0,0,.12);font:600 1.3rem/1.35 var(--mono);white-space:nowrap;color:var(--ink);text-align:center;transform:rotate(var(--rot,0deg))}
.gm-slip.lock{z-index:2}
.gm-slip.lock .in{border-color:var(--blue);box-shadow:0 0 0 2px var(--blue),0 4px 10px rgba(0,0,0,.15)}
.gm-slip.gold .in{background:var(--seal-soft);border-color:var(--seal)}
.gm-slip.gold .in::before{content:"★ ";color:var(--seal)}
.gm-slip .t{color:var(--blue);font-weight:800}
.gm-slip .hz{display:block;font:700 1.75rem/1.2 var(--serif)}
.gm-slip .zs{display:block;font:600 .95rem/1.3 var(--serif);letter-spacing:.04em}
.gm-slip .zs i{font-style:normal}
.gm-slip .zs i.sp{font:600 .62rem var(--sans);border:1px solid currentColor;border-radius:3px;padding:0 2px;margin-left:2px;vertical-align:2px;opacity:.7}
.gm-slip .zs.hide i:not(.t){visibility:hidden}
.gm-slip.pop .in{animation:gmPop .3s ease-out forwards}
.gm-slip.miss .in{animation:gmMiss .45s ease-out forwards;border-color:var(--bad);background:var(--bad-soft)}
@keyframes gmPop{to{opacity:0;transform:scale(1.45) rotate(var(--rot,0deg))}}
@keyframes gmMiss{to{opacity:0;transform:translateY(8px) scaleY(.4)}}
.gm-field.ouch{animation:gmOuch .25s}
@keyframes gmOuch{50%{box-shadow:inset 0 0 0 3px var(--bad)}}
.gm-float{position:absolute;z-index:3;font:800 1rem var(--sans);color:var(--blue);pointer-events:none;animation:gmFloat .8s ease-out forwards}
@keyframes gmFloat{to{opacity:0;transform:translateY(-34px)}}
.gm-banner{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);z-index:4;font:800 2rem var(--serif);color:var(--blue);pointer-events:none;animation:gmBan 1.2s ease-out forwards;white-space:nowrap}
@keyframes gmBan{0%{opacity:0;transform:translate(-50%,-30%)}20%{opacity:1;transform:translate(-50%,-50%)}80%{opacity:1}100%{opacity:0}}
.gm-over{position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;background:color-mix(in oklab,var(--card) 88%,transparent);text-align:center;padding:18px;overflow:auto}
.gm-over .box{max-width:460px}
.gm-over h2{font:800 1.5rem var(--serif);margin:0 0 6px}
.gm-over p{margin:4px 0}
.gm-over .big{font:800 2.4rem var(--serif);color:var(--blue);line-height:1.3}
.gm-over .row{justify-content:center;margin-top:12px}
.gm-msg{min-height:1.6em;font-size:.9rem;color:var(--bad);margin:6px 0 0}
.gm-opts{display:flex;gap:6px 16px;flex-wrap:wrap;font-size:.88rem;color:var(--sub);margin:8px 0}
.gm-opts label{display:inline-flex;align-items:center;gap:5px;cursor:pointer}
.gm-kbw{margin-top:10px;text-align:center}
.gm-track{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 16px;margin:10px 0}
.gm-lane{display:grid;grid-template-columns:5.2em 1fr 5.6em;align-items:center;gap:10px;height:40px}
.gm-lane .nm{font-size:.88rem;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gm-lane.me .nm{color:var(--ink);font-weight:700}
.gm-lane .sp{font-size:.8rem;color:var(--sub);text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.gm-road{position:relative;height:100%;margin-right:14px}
.gm-road::before{content:"";position:absolute;left:0;right:-14px;top:50%;border-top:1.5px dashed var(--line)}
.gm-road::after{content:"";position:absolute;right:-14px;top:4px;bottom:4px;border-right:3px solid var(--seal)}
.gm-run{position:absolute;top:50%;left:0;width:28px;height:28px;margin:-14px 0 0 -14px;border-radius:50%;background:var(--sub);color:var(--card);font:700 .8rem/28px var(--sans);text-align:center;transition:left .15s linear}
.gm-lane.me .gm-run{background:var(--blue);color:var(--on-accent)}
.gm-lane.ghost .gm-run{background:transparent;border:2px dashed var(--blue);color:var(--blue);line-height:24px}
.gm-text{position:relative;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 18px;font:500 1.35rem/2 var(--serif);word-break:break-all;min-height:4.4em}
.gm-text.en{font:500 1.2rem/1.9 var(--mono);word-break:normal;overflow-wrap:anywhere}
.gm-text span.ok{color:var(--blue)}
.gm-text span.bad{background:var(--bad-soft);color:var(--bad);border-radius:3px}
.gm-text span.cur{box-shadow:inset 0 -3px 0 var(--seal)}
.gm-cd{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:800 3rem var(--serif);color:var(--seal);background:color-mix(in oklab,var(--card) 80%,transparent);border-radius:14px}
.gm-input{display:block;width:100%;margin-top:10px;font:1.25rem/1.6 var(--sans);padding:10px 14px;border:2px solid var(--line);border-radius:12px;background:var(--field);color:var(--ink);resize:none;outline:none}
.gm-input:focus{border-color:var(--blue)}
.gm-input:disabled{opacity:.6}
.gm-res{border:2px solid var(--ok);background:var(--ok-soft);border-radius:14px;padding:14px 18px;margin:14px 0}
.gm-res .big{font:800 1.8rem var(--serif)}
:root[data-big] .gm-slip .in{font-size:1.6rem}
:root[data-big] .gm-slip .hz{font-size:2.2rem}
:root[data-big] .gm-slip .zs{font-size:1.15rem}
:root[data-big] .gm-text{font-size:1.75rem}
:root[data-big] .gm-text.en{font-size:1.5rem}
:root[data-big] .gm-input{font-size:1.6rem}
:root[data-big] .gm-lane{height:48px}
:root[data-big] .gm-run{width:34px;height:34px;margin:-17px 0 0 -17px;line-height:34px;font-size:1rem}
:root[data-big] .gm-field{height:min(64vh,620px)}
:root[data-big="dark"] .gm-slip .in{box-shadow:none}
@media(max-width:700px){.gm-field{height:min(56vh,460px);min-height:300px}.gm-slip .in{font-size:1.1rem;padding:2px 9px 3px}.gm-slip .hz{font-size:1.5rem}.gm-lane{grid-template-columns:3.6em 1fr 4.4em;gap:6px}.gm-text{font-size:1.15rem;padding:12px 14px}.gm-text.en{font-size:1.02rem}.gm-top .row{margin-left:0}}
@media(prefers-reduced-motion:reduce){.gm-run{transition:none}.gm-banner,.gm-float{animation-duration:.01s}}
`;
const st = document.createElement('style'); st.id = 'gm-css'; st.textContent = css; document.head.appendChild(st);

/* ---------- 題目 ---------- */
const EN_WORDS = (typeof WORDS !== 'undefined' && WORDS.length > 50) ? WORDS : 'a an as at be by do go he if in is it me my no of on or so to up us we and any are ask big boy but can car day did dog eat end eye far few fly for fun get got had has her him his hot how its job let man may new not now old one our out own put red run say see she sit six sun ten the too top two use war was way who why yes yet you also back best book both call came come does done door down each even face fact feel find fine fish five four free from full gave girl give good hand have head help here high home hope idea just keep kind know land last late left life like line live long look made make many more most move much must name near need next nice note only open over page part pick plan play read real rest road room said same seat ship shop show side sign size slow some soon stay step stop sure take talk team tell text than that them then they this time town tree true turn type upon very wait walk want week well went what when will wind word work year your about after again along begin being below black bring build carry clean clear close could early earth every first found friend great green group happy heart house large learn light might money month never night other paper place plant point quick right river round small sound south space stand start still story study table taken their there these thing think three today under until water where which while white whole world would write young'.split(' ');
function zyCode(sym) { return (typeof ZY !== 'undefined' && ZY[sym]) || ZYMAP_FALLBACK[sym]; }
const ZYMAP_FALLBACK = { 'ㄅ': 'Digit1', 'ㄉ': 'Digit2', 'ˇ': 'Digit3', 'ˋ': 'Digit4', 'ㄓ': 'Digit5', 'ˊ': 'Digit6', '˙': 'Digit7', 'ㄚ': 'Digit8', 'ㄞ': 'Digit9', 'ㄢ': 'Digit0', 'ㄦ': 'Minus', 'ㄆ': 'KeyQ', 'ㄊ': 'KeyW', 'ㄍ': 'KeyE', 'ㄐ': 'KeyR', 'ㄔ': 'KeyT', 'ㄗ': 'KeyY', 'ㄧ': 'KeyU', 'ㄛ': 'KeyI', 'ㄟ': 'KeyO', 'ㄣ': 'KeyP', 'ㄇ': 'KeyA', 'ㄋ': 'KeyS', 'ㄎ': 'KeyD', 'ㄑ': 'KeyF', 'ㄕ': 'KeyG', 'ㄘ': 'KeyH', 'ㄨ': 'KeyJ', 'ㄜ': 'KeyK', 'ㄠ': 'KeyL', 'ㄤ': 'Semicolon', 'ㄈ': 'KeyZ', 'ㄌ': 'KeyX', 'ㄏ': 'KeyC', 'ㄒ': 'KeyV', 'ㄖ': 'KeyB', 'ㄙ': 'KeyN', 'ㄩ': 'KeyM', 'ㄝ': 'Comma', 'ㄡ': 'Period', 'ㄥ': 'Slash', 'ˉ': 'Space' };
const ZYMAP = ZYMAP_FALLBACK;
const ZYCH_LIST = (() => {
  if (typeof ZYCH !== 'undefined' && Array.isArray(ZYCH) && ZYCH.length > 100) return ZYCH.map(c => ({ hz: c.h, zs: /[ˊˇˋ˙]/.test(c.z[c.z.length - 1]) ? [...c.z] : [...c.z, 'ˉ'] })).filter(x => x.zs.every(s => ZYMAP[s]));
  const src = '我ㄨㄛˇ 你ㄋㄧˇ 他ㄊㄚ 的ㄉㄜ˙ 是ㄕˋ 不ㄅㄨˋ 人ㄖㄣˊ 在ㄗㄞˋ 有ㄧㄡˇ 大ㄉㄚˋ 來ㄌㄞˊ 上ㄕㄤˋ 國ㄍㄨㄛˊ 到ㄉㄠˋ 說ㄕㄨㄛ 年ㄋㄧㄢˊ 要ㄧㄠˋ 下ㄒㄧㄚˋ 生ㄕㄥ 家ㄐㄧㄚ 學ㄒㄩㄝˊ 小ㄒㄧㄠˇ 心ㄒㄧㄣ 天ㄊㄧㄢ 好ㄏㄠˇ 書ㄕㄨ 考ㄎㄠˇ 讀ㄉㄨˊ 白ㄅㄞˊ 紙ㄓˇ 打ㄉㄚˇ 字ㄗˋ 雨ㄩˇ 風ㄈㄥ 山ㄕㄢ 花ㄏㄨㄚ 魚ㄩˊ 貓ㄇㄠ 狗ㄍㄡˇ 車ㄔㄜ';
  return src.trim().split(/\s+/).map(w => {
    const hz = [...w][0], zs = [...w].slice(1);
    if (!/[ˊˇˋ˙]/.test(zs[zs.length - 1])) zs.push('ˉ');
    return { hz, zs };
  }).filter(x => x.zs.every(s => ZYMAP[s]));
})();
const SYM_OF = {}; Object.keys(ZYMAP_FALLBACK).forEach(s => { SYM_OF[zyCode(s)] = s; });
const ZY_POOL = [   // 一關一關加：中排 → 上排 → 下排 → 數字列（含聲調）
  ['ㄇ', 'ㄋ', 'ㄎ', 'ㄑ', 'ㄕ', 'ㄘ', 'ㄨ', 'ㄜ', 'ㄠ', 'ㄤ'],
  ['ㄆ', 'ㄊ', 'ㄍ', 'ㄐ', 'ㄔ', 'ㄗ', 'ㄧ', 'ㄛ', 'ㄟ', 'ㄣ'],
  ['ㄈ', 'ㄌ', 'ㄏ', 'ㄒ', 'ㄖ', 'ㄙ', 'ㄩ', 'ㄝ', 'ㄡ', 'ㄥ'],
  ['ㄅ', 'ㄉ', 'ㄓ', 'ㄚ', 'ㄞ', 'ㄢ', 'ㄦ', 'ˊ', 'ˇ', 'ˋ', '˙']
];
const enCode = ch => (typeof CHAR !== 'undefined' && CHAR[ch]?.code) || ('Key' + ch.toUpperCase());

/* 賽跑用的句子：白紙原創 */
const RACE_TEXT = {
  zh: ['早上的公車晚了十分鐘，我在站牌下把今天要讀的條文又背了一遍。', '打字快的人不是手指比較快，而是不用想下一個鍵在哪裡。', '下午三點的會議改到明天，請記得把簡報先寄給大家。', '雨停了以後，山上的空氣特別乾淨，可以看到遠方的海。', '先求準，再求快；正確率夠高，速度自然會上來。', '這份公文明天中午以前要送出，麻煩你再幫我看一次。', '晚餐吃完以後，我們一起去河邊散步，順便聊聊最近的事。', '每天練十分鐘，比週末一次練兩個小時更有用。', '考試前一晚不要熬夜，早點睡，第二天腦袋才會清楚。', '孩子放學回家，第一件事就是打開冰箱找點心吃。', '圖書館的自習室很安靜，只聽得到翻書和寫字的聲音。', '如果打錯了，先刪掉再繼續，不要一直往下打。', '他把桌上的資料整理成三疊，一疊歸檔，一疊回覆，一疊可以丟。', '冬天的早晨很冷，泡一杯熱茶，慢慢把今天的計畫寫下來。', '請在本週五以前完成線上報名，並上傳最近三個月內的照片。', '書讀不下去的時候，起來走一走，喝口水，再回來就好了。', '颱風快來了，記得把陽台的盆栽搬進屋裡，窗戶也要關緊。', '這次的成績比上次進步很多，可見方法用對了，努力就會有結果。'],
  en: ['Practice a little every day and your fingers will remember the way.', 'Keep your eyes on the screen and let your hands find the keys.', 'The bus was late this morning, so I read my notes at the stop.', 'Accuracy comes first; speed will follow when the keys feel easy.', 'Please send the report to the team before the meeting on Friday.', 'After the rain stopped, the hills looked clean and bright again.', 'A quiet room, a cup of tea, and a clear plan make a good start.', 'If you make a mistake, fix it and keep going without looking down.', 'The library opens at nine and closes at ten on most weekdays.', 'Small steps taken every day add up to big changes over a year.', 'She wrote three lists: things to do, things to ask, and things to drop.', 'Rest your hands for a moment, then try the line one more time.']
};
// 對手速度：中文「字／分」，英文 WPM（每分鐘幾個字，一個字算 5 個字元）
const RACE_LV = {
  easy: { name: '輕鬆', zh: [20, 35, 50], en: [12, 20, 28] },
  mid: { name: '普通', zh: [45, 65, 85], en: [25, 35, 45] },
  hard: { name: '挑戰', zh: [80, 105, 130], en: [45, 60, 75] }
};
const BOTS = [['慢', '慢慢'], ['穩', '穩穩'], ['快', '快快']];

/* ---------- 共用 ---------- */
let G = null;   // 目前的遊戲
function leave() {
  if (!G) return;
  cancelAnimationFrame(G.raf); clearTimeout(G.cdT); clearInterval(G.cdI);
  G.off && G.off(); G = null;
}
addEventListener('hashchange', () => { if (location.hash !== '#game') leave(); });

function bestLine(kind, mode) {
  const r = R[kind][mode];
  if (!r) return '還沒玩過';
  if (kind === 'rain') return `最高 <b>${r.best}</b> 分（第 ${r.lv} 關）`;
  return `最快 <b>${r.best}</b> ${mode === 'zh' ? '字／分' : 'WPM'}・贏了 ${r.wins || 0} 場`;
}

/* ---------- 遊戲首頁 ---------- */
function page() {
  leave();
  const lv = R.raceLv || 'mid';
  q('#view').innerHTML = `<h1>打字遊戲</h1>
    <p class="muted">練累了就來玩一下。兩種遊戲，英打和注音都能玩；最高分只存在這台裝置。</p>
    ${touchOnly() ? '<p class="warn">「紙片雨」需要實體鍵盤：手機、平板請接上藍牙鍵盤，或改用電腦。「打字賽跑」用手機的鍵盤也能玩。</p>' : ''}
    <div class="gm-pick">
      <div class="gm-card">
        <h2>紙片雨</h2>
        <div class="gm-pic" aria-hidden="true"><i style="left:14%;top:8px">word</i><i class="l" style="left:46%;top:30px">ㄇㄠ</i><i style="left:74%;top:4px">貓</i><s></s></div>
        <p class="small">寫著字的紙片一張張飄下來，在落地前打出來就會消失。漏掉 5 張就結束，越後面掉得越快；打到 ★ 金色紙片，畫面上的紙片全部清光。</p>
        <div class="row">
          <button class="btn primary" data-rain="en">英文單字</button>
          <button class="btn" data-rain="zy">注音符號</button>
          <button class="btn" data-rain="ch">中文字（打注音）</button>
        </div>
        <div class="gm-best">英文單字：${bestLine('rain', 'en')}<br>注音符號：${bestLine('rain', 'zy')}<br>中文字：${bestLine('rain', 'ch')}</div>
      </div>
      <div class="gm-card">
        <h2>打字賽跑</h2>
        <div class="gm-pic" aria-hidden="true"><u style="top:20px"></u><u style="top:40px"></u><u style="top:60px"></u><b style="left:58%;top:20px"></b><b class="me" style="left:66%;top:40px"></b><b style="left:41%;top:60px"></b><em></em></div>
        <p class="small">打一段文字，跟三位對手比誰先打完。中文用<b>你自己的輸入法</b>（注音、倉頡、嘸蝦米都行），打過一次以後，還會多一個「最佳紀錄」的影子陪你跑。</p>
        <div class="row">
          <button class="btn primary" data-race="zh">中文賽跑</button>
          <button class="btn" data-race="en">英文賽跑</button>
        </div>
        <div class="gm-opts" role="radiogroup" aria-label="對手強度">對手：${Object.entries(RACE_LV).map(([k, v]) => `<label><input type="radio" name="gmlv" value="${k}"${k === lv ? ' checked' : ''}>${v.name}（中文 ${v.zh[0]}～${v.zh[2]} 字／分）</label>`).join('')}</div>
        <div class="gm-best">中文：${bestLine('race', 'zh')}<br>英文：${bestLine('race', 'en')}</div>
      </div>
    </div>
    <div class="card"><h2>怎麼玩</h2><ul class="small" style="margin:0;padding-left:1.3em">
      <li><b>紙片雨</b>請切到<b>英文輸入</b>：注音和中文字模式是網頁直接看你按哪個鍵（跟「注音鍵位」一樣），不用開注音輸入法。中文字要打完整的注音再加聲調，一聲按空白鍵。</li>
      <li>紙片雨按 <b>Esc</b> 暫停，按 <b>Backspace</b> 放掉正在打的那張，改打別張。</li>
      <li><b>打字賽跑</b>打錯的字會變紅，要刪掉改對才會往前跑。</li>
    </ul></div>
    ${ft()}`;
  qa('[data-rain]').forEach(b => b.onclick = () => rainPage(b.dataset.rain));
  qa('[data-race]').forEach(b => b.onclick = () => racePage(b.dataset.race));
  qa('input[name=gmlv]').forEach(r => r.onchange = () => { R.raceLv = r.value; keep(); });
}

/* =================================================================
   紙片雨
   ================================================================= */
const RAIN = {
  en: { name: '英文單字', fall: 10.5, gap: 2.3 },
  zy: { name: '注音符號', fall: 9.5, gap: 1.9 },
  ch: { name: '中文字', fall: 13, gap: 2.8 }
};
function rainPage(mode) {
  leave();
  const M = RAIN[mode];
  q('#view').innerHTML = `<div class="gm-top"><h1>紙片雨・${M.name}</h1>
      <div class="row"><button class="btn small" id="gPause">⏸ 暫停</button><button class="btn small" id="gBack">← 遊戲選單</button></div></div>
    <div class="gm-hud" aria-live="off">分數 <b id="gScore">0</b>　第 <b id="gLv">1</b> 關　連擊 <b id="gCombo">0</b>　<span class="gm-life" id="gLife" aria-label="生命"></span>　最高 <b>${R.rain[mode]?.best || 0}</b></div>
    <div class="gm-field" id="gField" tabindex="0" aria-label="紙片雨遊戲區"><div class="gm-ground"></div></div>
    <p class="gm-msg" id="gMsg" role="status"></p>
    <div class="gm-opts"><label><input type="checkbox" id="gKbOn"${R.kb ? ' checked' : ''}>顯示鍵盤提示</label>${mode === 'ch' ? `<label><input type="checkbox" id="gZyOn"${R.zyh ? ' checked' : ''}>顯示注音（關掉比較難）</label>` : ''}</div>
    <div class="gm-kbw" id="gKb"${R.kb ? '' : ' hidden'}>${kb(mode === 'en' ? 'en' : 'zy')}</div>
    ${ft()}`;
  G = { kind: 'rain', mode, slips: [], lock: null, raf: 0, running: false, paused: false, over: false };
  const F = q('#gField');
  q('#gBack').onclick = page;
  q('#gPause').onclick = () => { if (G?.running) pause(!G.paused); F.focus(); };
  q('#gKbOn').onchange = e => { R.kb = e.target.checked; keep(); q('#gKb').hidden = !R.kb; };
  if (q('#gZyOn')) q('#gZyOn').onchange = e => { R.zyh = e.target.checked; keep(); G?.slips.forEach(s => s.el.querySelector('.zs')?.classList.toggle('hide', !R.zyh)); F.focus(); };
  const onKey = e => rainKey(e), onBlur = () => { if (G?.running && !G.paused) pause(true); };
  const onVis = () => { if (document.hidden) onBlur(); }, onRs = () => { if (G) measure(); };
  document.addEventListener('keydown', onKey); addEventListener('blur', onBlur); document.addEventListener('visibilitychange', onVis); addEventListener('resize', onRs);
  G.off = () => { document.removeEventListener('keydown', onKey); removeEventListener('blur', onBlur); document.removeEventListener('visibilitychange', onVis); removeEventListener('resize', onRs); };
  measure(); lifeHud(5);
  overlay(`<h2>準備好了嗎？</h2>
    <p class="small">${mode === 'en' ? '紙片上是英文單字，照著打出來。' : mode === 'zy' ? '紙片上是注音符號，按它所在的鍵。' : '紙片上是一個中文字，打出它的注音和聲調（一聲按空白鍵）。'}</p>
    <p class="small">請先切到<b>英文輸入</b>。漏掉 5 張就結束；按 Esc 暫停。</p>
    <div class="row"><button class="btn primary" id="gGo">開始（空白鍵）</button></div>`);
  q('#gGo').onclick = begin;
  F.focus({ preventScroll: true });
}
function measure() { const F = q('#gField'); if (!F || !G) return; G.fw = F.clientWidth; G.fh = F.clientHeight; }
function overlay(html) {
  const F = q('#gField'); if (!F) return;
  q('.gm-over', F)?.remove();
  if (html) F.insertAdjacentHTML('beforeend', `<div class="gm-over"><div class="box">${html}</div></div>`);
}
function lifeHud(n) { const el = q('#gLife'); if (el) el.innerHTML = '生命 ' + Array.from({ length: 5 }, (_, i) => `<span class="${i < n ? '' : 'off'}">●</span>`).join(''); }
function begin() {
  if (!G || G.kind !== 'rain') return;
  G.slips.forEach(s => s.el.remove());
  Object.assign(G, { slips: [], lock: null, score: 0, lv: 1, cleared: 0, combo: 0, maxCombo: 0, life: 5, keys: 0, good: 0, miss: 0, t: 0, spawnT: .3, spawned: 0, running: true, paused: false, over: false, last: performance.now(), hint: '' });
  overlay(''); lifeHud(5); hud(); say('');
  q('#gPause').textContent = '⏸ 暫停';
  q('#gField').focus({ preventScroll: true });
  cancelAnimationFrame(G.raf); G.raf = requestAnimationFrame(frame);
}
function pause(v) {
  if (!G || !G.running) return;
  G.paused = v; q('#gPause').textContent = v ? '▶ 繼續' : '⏸ 暫停';
  if (v) overlay(`<h2>暫停中</h2><p class="small">按空白鍵或 Esc 繼續</p><div class="row"><button class="btn primary" id="gGo">繼續</button></div>`), q('#gGo').onclick = () => pause(false);
  else { overlay(''); G.last = performance.now(); q('#gField').focus({ preventScroll: true }); }
}
const say = t => { const m = q('#gMsg'); if (m) m.textContent = t; };
const lvFall = () => Math.max(RAIN[G.mode].fall * .38, RAIN[G.mode].fall * Math.pow(.9, G.lv - 1));
const lvGap = () => Math.max(RAIN[G.mode].gap * .34, RAIN[G.mode].gap * Math.pow(.9, G.lv - 1));
const maxOn = () => Math.min(9, 3 + G.lv);

function makeItem() {
  const lv = G.lv, firsts = new Set(G.slips.map(s => s.seq[0]));
  for (let tries = 0; tries < 14; tries++) {
    let it;
    if (G.mode === 'en') {
      const [a, b] = lv <= 1 ? [2, 3] : lv === 2 ? [3, 4] : lv === 3 ? [3, 5] : lv === 4 ? [4, 6] : [4, 8];
      const pool = EN_WORDS.filter(w => /^[a-z]+$/.test(w) && w.length >= a && w.length <= b);
      const w = any(pool);
      it = { seq: [...w], show: [...w] };
    } else if (G.mode === 'zy') {
      const pool = ZY_POOL.slice(0, Math.min(4, lv)).flat();
      const n = lv < 3 ? 1 : lv < 5 ? (Math.random() < .55 ? 1 : 2) : 1 + (Math.random() * 3 | 0);
      const syms = Array.from({ length: n }, () => any(pool));
      it = { seq: syms.map(zyCode), show: syms };
    } else {
      const x = any(R.zyh ? ZYCH_LIST : ZYCH_LIST.filter(c => !'了和地都還行長沒中分好看子會過說的兩作發要為'.includes(c.hz)));   // 不顯示注音時，不出有好幾種念法的字
      it = { seq: x.zs.map(zyCode), show: x.zs, hz: x.hz };
    }
    if (!firsts.has(it.seq[0]) || tries === 13) return it;
  }
}
function spawn() {
  const it = makeItem(); if (!it) return;
  G.spawned++;
  const gold = G.spawned > 6 && G.spawned % 17 === 0;
  const el = document.createElement('div');
  el.className = 'gm-slip' + (gold ? ' gold' : '');
  el.style.setProperty('--rot', ((Math.random() * 6 - 3).toFixed(1)) + 'deg');
  const s = { ...it, i: 0, gold, el, y: 0, x: 0, sp: .88 + Math.random() * .24 };
  paint(s);
  q('#gField').appendChild(el);
  s.w = el.offsetWidth; s.h = el.offsetHeight;
  // 找一個不會跟剛掉下來的紙片疊在一起的位置
  const room = Math.max(8, G.fw - s.w - 8);
  let best = 8 + Math.random() * (room - 8), bestD = -1;
  for (let k = 0; k < 8; k++) {
    const x = 8 + Math.random() * Math.max(1, room - 8);
    const d = Math.min(9999, ...G.slips.filter(o => o.y < s.h * 2.5).map(o => Math.abs((o.x + o.w / 2) - (x + s.w / 2)) - (o.w + s.w) / 2));
    if (d > bestD) { bestD = d; best = x; } if (d > 20) break;
  }
  s.x = best; s.y = -s.h;
  el.style.transform = `translate(${s.x}px,${s.y}px)`;
  G.slips.push(s);
}
function paint(s) {
  const done = i => i < s.i ? ' class="t"' : '';
  if (G.mode === 'ch') {
    s.el.innerHTML = `<span class="in"><span class="hz">${h(s.hz)}</span><span class="zs${R.zyh ? '' : ' hide'}">${s.show.map((z, i) => z === 'ˉ' ? `<i class="sp${i < s.i ? ' t' : ''}">空白</i>` : `<i${done(i)}>${z}</i>`).join('')}</span></span>`;
  } else {
    s.el.innerHTML = `<span class="in">${s.show.map((c, i) => `<span${done(i)}>${h(c)}</span>`).join('')}</span>`;
  }
}
function hud() {
  q('#gScore').textContent = G.score; q('#gLv').textContent = G.lv; q('#gCombo').textContent = G.combo;
}
function kbHint() {
  if (!R.kb) return;
  const t = G.lock ? G.lock.seq[G.lock.i] : (G.slips.slice().sort((a, b) => b.y - a.y)[0]?.seq[0] || '');
  const code = !t ? '' : G.mode === 'en' ? enCode(t) : t;
  if (code === G.hint) return;
  G.hint = code;
  qa('#gKb .k.next').forEach(k => k.classList.remove('next'));
  if (code) q(`#gKb .k[data-c="${code}"]`)?.classList.add('next');
}
function frame(ts) {
  if (!G || G.kind !== 'rain' || !G.running) return;
  if (!q('#gField')) { leave(); return; }
  const dt = Math.min(.05, (ts - G.last) / 1000); G.last = ts;
  if (!G.paused) {
    G.t += dt; G.spawnT -= dt;
    if (G.spawnT <= 0) { if (G.slips.length < maxOn()) spawn(); G.spawnT = lvGap() * (.8 + Math.random() * .4); }
    if (!G.slips.length && G.spawnT > .4) G.spawnT = .4;
    const v = (G.fh + 40) / lvFall();
    for (const s of [...G.slips]) {
      s.y += v * dt * s.sp;
      if (s.y + s.h >= G.fh - 6) drop(s);
      else s.el.style.transform = `translate(${s.x}px,${s.y}px)`;
    }
    kbHint();
  }
  if (G && G.running) G.raf = requestAnimationFrame(frame);
}
function gone(s, cls) {
  G.slips = G.slips.filter(o => o !== s);
  if (G.lock === s) G.lock = null;
  s.el.classList.remove('lock'); s.el.classList.add(cls);
  setTimeout(() => s.el.remove(), 480);
}
function drop(s) {
  gone(s, 'miss');
  G.life--; G.combo = 0; G.miss++;
  lifeHud(G.life); hud();
  const F = q('#gField'); F.classList.remove('ouch'); void F.offsetWidth; F.classList.add('ouch');
  if (G.life <= 0) end();
}
function pts(s) { return Math.round(s.seq.length * 10 * G.lv * (1 + Math.min(G.combo, 20) * .05)); }
function floatTxt(x, y, t) { const F = q('#gField'); F.insertAdjacentHTML('beforeend', `<div class="gm-float" style="left:${x}px;top:${y}px">${t}</div>`); const el = F.lastElementChild; setTimeout(() => el.remove(), 850); }
function clear(s) {
  G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo);
  let p = pts(s);
  gone(s, 'pop'); G.cleared++;
  if (s.gold) { for (const o of [...G.slips]) { p += Math.round(pts(o) / 2); gone(o, 'pop'); G.cleared++; } banner('★ 全部清光！'); }
  G.score += p; floatTxt(s.x + s.w / 2 - 12, Math.max(4, s.y), '+' + p);
  const lv = 1 + Math.floor(G.cleared / 8);
  if (lv > G.lv) { G.lv = lv; banner('第 ' + lv + ' 關'); }
  hud();
}
function banner(t) { const F = q('#gField'); q('.gm-banner', F)?.remove(); F.insertAdjacentHTML('beforeend', `<div class="gm-banner">${h(t)}</div>`); }
function end() {
  G.running = false; G.endAt = performance.now(); cancelAnimationFrame(G.raf);
  const m = G.mode, old = R.rain[m]?.best || 0, isNew = G.score > old;
  if (isNew) { R.rain[m] = { best: G.score, lv: G.lv }; keep(); }
  const acc = G.keys ? Math.round(G.good / G.keys * 100) : 0, min = Math.max(G.t / 60, 1 / 60);
  const rate = m === 'ch' ? `每分鐘 ${Math.round(G.cleared / min)} 個字` : m === 'zy' ? `每分鐘 ${Math.round(G.good / min)} 鍵` : `每分鐘 ${Math.round(G.good / min)} 個字母`;
  qa('#gKb .k.next').forEach(k => k.classList.remove('next')); G.hint = '';
  overlay(`<h2>${isNew && G.score ? '🎉 新紀錄！' : '遊戲結束'}</h2>
    <div class="big">${G.score} 分</div>
    <p class="small">到第 ${G.lv} 關，打掉 ${G.cleared} 張紙片，最高連擊 ${G.maxCombo}。</p>
    <p class="small">正確率 ${acc}%，${rate}。${!isNew && old ? `你的最高分是 ${old}。` : ''}</p>
    <div class="row"><button class="btn primary" id="gGo">再玩一次（空白鍵）</button><button class="btn" id="gMenu">換遊戲</button></div>`);
  q('#gGo').onclick = begin; q('#gMenu').onclick = page;
  q('#gPause').textContent = '⏸ 暫停';
}
function rainKey(e) {
  if (!G || G.kind !== 'rain') return;
  if (!q('#gField')) { leave(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.repeat) { if (e.key.length === 1) e.preventDefault(); return; }
  if (onCtrl(e) && /^(BUTTON|A)$/.test(document.activeElement.tagName) && document.activeElement.id !== 'gGo') return;
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') { if (!(tag === 'INPUT' && document.activeElement.type === 'checkbox')) return; }
  if (!q('#skPop')?.hidden) return;
  if (e.key === 'Escape') { if (G.running) { e.preventDefault(); pause(!G.paused); } return; }
  if (!G.running || G.paused) {
    if (e.key === ' ' || e.key === 'Enter') {
      if (tag === 'BUTTON' && e.key === 'Enter') return;
      if (!G.running && G.endAt && performance.now() - G.endAt < 1200) { e.preventDefault(); return; }   // 空白鍵也是一聲：剛結束時多按到的不算，成績才看得到
      e.preventDefault(); G.running ? pause(false) : begin();
    }
    return;
  }
  if (e.key === 'Process' || e.isComposing || e.keyCode === 229 || (G.mode === 'en' && e.key.length === 1 && e.key > '\u007f')) { e.preventDefault(); say(IME_MSG); return; }
  if (e.key === 'Backspace') { e.preventDefault(); if (G.lock) { G.lock.i = 0; paint(G.lock); G.lock.el.classList.remove('lock'); G.lock = null; } return; }
  let tok = null;
  if (G.mode === 'en') { if (e.key.length === 1 && /[a-z]/i.test(e.key)) tok = e.key.toLowerCase(); }
  else if (SYM_OF[e.code]) tok = e.code;
  if (!tok) return;
  e.preventDefault(); say('');
  G.keys++;
  let s = G.lock;
  if (!s) {
    s = G.slips.filter(o => o.seq[0] === tok).sort((a, b) => b.y - a.y)[0];
    if (!s) return oops();
    G.lock = s; s.el.classList.add('lock');
  }
  if (s.seq[s.i] !== tok) return oops();
  s.i++; G.good++;
  if (s.i >= s.seq.length) clear(s); else paint(s);
}
function oops() {
  G.combo = 0; hud();
  const want = G.lock ? G.lock.seq[G.lock.i] : null;
  if (want && G.mode !== 'en') say('這張下一個要按「' + (SYM_OF[want] === 'ˉ' ? '空白鍵（一聲）' : SYM_OF[want]) + '」');
  const F = q('#gField'); F.classList.remove('ouch'); void F.offsetWidth; F.classList.add('ouch');
}

/* =================================================================
   打字賽跑
   ================================================================= */
const NORM = { '，': ',', '。': '.', '：': ':', '；': ';', '？': '?', '！': '!', '「': '"', '」': '"', '『': '"', '』': '"', '“': '"', '”': '"', '‘': "'", '’': "'", '（': '(', '）': ')', '　': ' ', '．': '.' };
const nc = c => NORM[c] || c;
function racePage(lang, keepText) {
  leave();
  const lvK = R.raceLv || 'mid', LV = RACE_LV[lvK];
  const zh = lang === 'zh';
  let text = keepText;
  if (!text) {
    const pool = RACE_TEXT[lang], pick = [];
    while (pick.length < (zh ? 3 : 2)) { const s = any(pool); if (!pick.includes(s)) pick.push(s); }
    text = pick.join(zh ? '' : ' ');
  }
  const chars = [...text], cpmOf = v => zh ? v : v * 5;
  const rivals = BOTS.map(([ab, nm], i) => ({ ab, nm, cpm: cpmOf(LV[lang][i]), ph: Math.random() * 6 }));
  const best = R.race[lang]?.best;
  if (best) rivals.push({ ab: '影', nm: '最佳紀錄', cpm: cpmOf(best), ghost: true, ph: 0 });
  const unit = zh ? '字／分' : 'WPM';
  q('#view').innerHTML = `<div class="gm-top"><h1>打字賽跑・${zh ? '中文' : '英文'}</h1>
      <div class="row"><button class="btn small" id="gNew">換一段</button><button class="btn small" id="gBack">← 遊戲選單</button></div></div>
    <p class="muted small">對手：${LV.name}。${zh ? '用你自己的輸入法打，標點全形、半形都算對。' : '請切到英文輸入，大小寫和標點都要對。'}打錯的字會變紅，刪掉改對才會往前跑。</p>
    <div class="gm-track" id="gTrack">
      <div class="gm-lane me"><span class="nm">你</span><div class="gm-road"><span class="gm-run" id="rMe">你</span></div><span class="sp" id="sMe">—</span></div>
      ${rivals.map((r, i) => `<div class="gm-lane${r.ghost ? ' ghost' : ''}"><span class="nm">${h(r.nm)}</span><div class="gm-road"><span class="gm-run" id="r${i}">${r.ab}</span></div><span class="sp">${Math.round(zh ? r.cpm : r.cpm / 5)} ${unit}</span></div>`).join('')}
    </div>
    <div class="gm-text${zh ? '' : ' en'}" id="gText" lang="${zh ? 'zh-Hant' : 'en'}">${chars.map(c => `<span>${h(c)}</span>`).join('')}<div class="gm-cd" id="gCd"><button class="btn primary" id="gGo">開始比賽</button></div></div>
    <textarea class="gm-input" id="gIn" rows="2" disabled autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${zh ? '比賽開始後在這裡打字（請開中文輸入法）' : 'Type here when the race starts'}" aria-label="在這裡打字"></textarea>
    <p class="gm-msg" id="gMsg" role="status"></p>
    <div id="gRes"></div>
    ${ft()}`;
  G = { kind: 'race', lang, text, chars, rivals, ok: 0, prev: '', errs: 0, comp: false, t0: 0, done: false, raf: 0 };
  q('#gBack').onclick = page;
  q('#gNew').onclick = () => racePage(lang);
  q('#gGo').onclick = countdown;
  const inp = q('#gIn');
  inp.addEventListener('compositionstart', () => { if (G) G.comp = true; });
  inp.addEventListener('compositionend', () => { if (G) { G.comp = false; raceInput(); } });
  inp.addEventListener('input', e => { if (G && !G.comp && !e.isComposing) raceInput(); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) e.preventDefault(); });
  inp.addEventListener('paste', e => e.preventDefault());
  inp.addEventListener('drop', e => e.preventDefault());
  const onKey = e => { if (G?.kind === 'race' && !G.t0 && !G.cdI && e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON' && document.activeElement?.tagName !== 'TEXTAREA' && q('#skPop')?.hidden !== false) { e.preventDefault(); countdown(); } };
  document.addEventListener('keydown', onKey);
  G.off = () => document.removeEventListener('keydown', onKey);
  place(0);
  q('#gGo').focus({ preventScroll: true });
}
function countdown() {
  if (!G || G.kind !== 'race' || G.t0 || G.cdI) return;
  const cd = q('#gCd'); let n = 3;
  cd.textContent = n;
  const inp = q('#gIn'); inp.disabled = false; inp.value = ''; inp.focus({ preventScroll: true });
  q('#gText').scrollIntoView({ behavior: 'smooth', block: 'center' });
  G.cdI = setInterval(() => {
    if (!G || G.kind !== 'race') return;
    n--;
    if (n > 0) { cd.textContent = n; return; }
    clearInterval(G.cdI); G.cdI = 0;
    cd.textContent = '開始！'; G.cdT = setTimeout(() => cd.remove(), 450);
    G.t0 = performance.now(); paintText();
    G.raf = requestAnimationFrame(raceFrame);
  }, 800);
}
function raceInput() {
  if (!G || G.kind !== 'race' || G.done) return;
  const v = [...q('#gIn').value];
  if (!G.t0) { q('#gIn').value = ''; return; }   // 倒數還沒結束
  let ok = 0; while (ok < v.length && ok < G.chars.length && nc(v[ok]) === nc(G.chars[ok])) ok++;
  // 新打出來而且不對的字，算一次錯
  const pv = G.prev;
  for (let i = Math.max(ok, 0); i < v.length; i++) if (i >= pv.length || pv[i] !== v[i]) { if (i < G.chars.length && nc(v[i]) !== nc(G.chars[i])) G.errs++; }
  G.prev = v; G.ok = ok; G.typed = v.length;
  paintText();
  const m = q('#gMsg');
  if (m) m.textContent = v.length > ok ? '有打錯的字（紅色），刪掉改對才會往前。' : '';
  if (ok >= G.chars.length) finish();
}
function paintText() {
  const sp = qa('#gText > span'), ok = G.ok, ty = Math.min(G.typed || 0, sp.length);
  sp.forEach((el, i) => { el.className = i < ok ? 'ok' : i < ty ? 'bad' : i === ok ? 'cur' : ''; });
}
function botPos(r, t) {   // 0～1，速度帶一點點起伏，不會往回跑
  const base = r.cpm * t / 60, wob = r.ghost ? 0 : Math.sin(t * .9 + r.ph) * 0.6 + Math.sin(t * .37 + r.ph * 2) * 0.8;
  return Math.max(0, Math.min(1, (base + (t > 1.5 ? wob : 0)) / G.chars.length));
}
function place(t) {
  const me = q('#rMe'); if (!me) return;
  me.style.left = (G.ok / G.chars.length * 100) + '%';
  G.rivals.forEach((r, i) => { const p = r.pmax = Math.max(r.pmax || 0, botPos(r, t)); q('#r' + i).style.left = (p * 100) + '%'; });
}
function raceFrame(ts) {
  if (!G || G.kind !== 'race' || G.done) return;
  if (!q('#gTrack')) { leave(); return; }
  const t = (ts - G.t0) / 1000;
  place(t);
  if (t > 1) { const cpm = G.ok / (t / 60); q('#sMe').textContent = Math.round(G.lang === 'zh' ? cpm : cpm / 5) + (G.lang === 'zh' ? ' 字／分' : ' WPM'); }
  G.raf = requestAnimationFrame(raceFrame);
}
function finish() {
  G.done = true; cancelAnimationFrame(G.raf);
  const t = (performance.now() - G.t0) / 1000, n = G.chars.length, zh = G.lang === 'zh';
  const cpm = n / (t / 60), score = Math.round(zh ? cpm : cpm / 5), unit = zh ? '字／分' : 'WPM';
  place(t);
  q('#sMe').textContent = score + ' ' + unit;
  q('#gIn').disabled = true;
  const finT = r => n / r.cpm * 60;
  const ahead = G.rivals.filter(r => !r.ghost && finT(r) < t).length, rank = ahead + 1;
  const g = G.rivals.find(r => r.ghost);
  const rec = R.race[G.lang] || { best: 0, wins: 0 };
  const isNew = score > (rec.best || 0);
  if (rank === 1) rec.wins = (rec.wins || 0) + 1;
  if (isNew) rec.best = score;
  R.race[G.lang] = rec; keep();
  const acc = Math.max(0, Math.round((1 - G.errs / Math.max(n, 1)) * 100));
  const head = rank === 1 ? '🏁 第一名！' : `第 ${rank} 名`;
  const ghostLine = g ? (t < finT(g) ? '也跑贏了自己的最佳紀錄。' : '這次沒跑贏自己的最佳紀錄。') : '';
  q('#gRes').innerHTML = `<div class="gm-res"><div class="big">${head}</div>
    <p style="margin:4px 0">${score} ${unit}，用了 ${t.toFixed(1)} 秒，打錯 ${G.errs} 次（正確率約 ${acc}%）。${isNew ? '🎉 你的新紀錄！' : ''}${ghostLine}</p>
    <p class="small muted" style="margin:0 0 10px">${rank === 1 ? (RACE_LV[R.raceLv || 'mid'] !== RACE_LV.hard ? '試試看把對手調強一點。' : '挑戰級也贏了，很厲害。') : '先求準再求快，少打錯一次，就少刪一次。'}</p>
    <div class="row"><button class="btn primary" id="gAgain">再比一場（換一段）</button><button class="btn" id="gSame">同一段再比</button><button class="btn" id="gMenu">換遊戲</button></div></div>`;
  q('#gAgain').onclick = () => racePage(G.lang);
  const txt = G.text, lang = G.lang;
  q('#gSame').onclick = () => racePage(lang, txt);
  q('#gMenu').onclick = page;
  q('#gAgain').focus({ preventScroll: true });
  q('#gRes').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

/* ---------- 接到網站上 ---------- */
PAGES.game = page;
if (location.hash === '#game' && typeof route === 'function') route();
})();
