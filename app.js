{
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const S = { simCode: {}, cards: [], cardMap: {}, scripts: [], scriptMap: {}, blocks: {}, order: [], cur: null, help: null, venue: null, owner: false, db: null, preview: false, draft: null, hist: [], dirty: false, notes: {}, edVenue: null, edSession: 1, storeOpen: false, cardOpen: false, savedAt: "" };
const PROJ = { jump: "점프맵", escape: "방탈출", tower: "타워", general: "공통" };
const FR = { f1: "닿으면 틀(틀 1)", f2: "반복 틀(틀 2)" };
const ICON = {
  jump: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="3" y="28" width="10" height="5" rx="2" fill="#ffcf33"/><rect x="15" y="20" width="10" height="5" rx="2" fill="#fff"/><rect x="27" y="11" width="10" height="5" rx="2" fill="#ff8a1f"/><circle cx="20" cy="13" r="3.5" fill="#fff"/></svg>',
  escape: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="8" y="4" width="20" height="32" rx="3" fill="#fff"/><rect x="11" y="7" width="14" height="26" rx="2" fill="#1b2a8f"/><circle cx="22" cy="21" r="1.8" fill="#ffcf33"/><g fill="#ffcf33"><rect x="30" y="14" width="3" height="3" rx="1"/><rect x="34" y="14" width="3" height="3" rx="1"/><rect x="30" y="18" width="3" height="3" rx="1"/><rect x="34" y="18" width="3" height="3" rx="1"/></g></svg>',
  tower: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M2 36h36" stroke="#9fd8ff" stroke-width="3" stroke-linecap="round"/><rect x="13" y="8" width="14" height="27" fill="#fff"/><path d="M12 8h16l-8-6z" fill="#ff8a1f"/><rect x="17" y="14" width="6" height="5" rx="1" fill="#2f5bff"/><rect x="17" y="24" width="6" height="5" rx="1" fill="#ffcf33"/></svg>'
};
const LOCK = '<svg viewBox="0 0 70 70" aria-hidden="true"><circle cx="35" cy="35" r="30" fill="none" stroke="#ffd24a" stroke-width="4"/><circle cx="35" cy="35" r="20" fill="none" stroke="#ffd24a" stroke-width="2" stroke-dasharray="4 4"/><circle cx="35" cy="31" r="5.5" fill="#ffd24a"/><path d="M32 34h6l2 11h-10z" fill="#ffd24a"/></svg>';

/* ---------- 데이터 ---------- */
const statusOf = (id) => (S.cur?.venues.find(v=>v.id===S.venue)?.status?.[id] || S.cur?.status?.[id]) || (S.blocks[id] ? S.blocks[id].status : "draft");
const venueObj = (id) => S.cur.venues.find((v) => v.id === id) || S.cur.venues[0];
const sessionsOf = (v) => (v.sessions || []).slice().sort((a, b) => a.n - b.n);
const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
// 수업 공개 여부는 강사가 선택한 차시의 게시 상태 하나로 결정한다.
const isOpen = (s) => s.open === true || S.preview || S.owner;
/* 차시 안 한 줄 = "블록id" | {id, review:true} 복습 | {note:{t,d}} 선생님이 직접 쓴 활동 */
const bid = (e) => typeof e === "string" ? e : (e && e.id) || null;
const isRev = (e) => !!(e && typeof e === "object" && e.review);
const noteOf = (e) => e && typeof e === "object" && e.note ? e.note : null;
const lessonBlock = (e) => {const b=S.blocks[bid(e)];return b?{...b,...(e&&typeof e==='object'&&e.overrides||{})}:null;};
const shown = (s) => s.blocks.filter((e) => noteOf(e) || (S.blocks[bid(e)] && (S.preview || statusOf(bid(e)) === "done")));
function sessionOfBlock(id) {
  const ss = sessionsOf(venueObj(S.venue));
  return ss.find(s=>s.open===true&&s.blocks.some(e=>bid(e)===id)) || ss.find((s) => s.blocks.some((e) => bid(e) === id && !isRev(e))) || ss.find((s) => s.blocks.some((e) => bid(e) === id)) || null;
}
function blockForCurrentPage(id) {
  const sn=Number(location.hash.slice(1).split('@')[1]);
  const s=sessionsOf(venueObj(S.venue)).find(x=>x.n===sn&&x.blocks.some(e=>bid(e)===id))||sessionOfBlock(id);
  return lessonBlock(s?.blocks.find(e=>bid(e)===id))||S.blocks[id];
}
const simKey=(id,i)=>S.venue+':'+Number(location.hash.slice(1).split('@')[1])+':'+id+':'+i;
/* 코드 카드는 해당 차시를 공개하면 함께 보인다. */
const allCards = () => S.scripts.concat(S.cards);
const cardById = (id) => S.scriptMap[id] || S.cardMap[id];
function cardHome(v, cid) {
  const sc = S.scriptMap[cid];
  const s = sessionsOf(v).find((x) => x.blocks.some((e) => { const id = bid(e); return !!id && !isRev(e) && (sc ? id === sc.block : !!S.blocks[id] && (S.blocks[id].cards || []).indexOf(cid) >= 0); }));
  return s ? s.n : null;
}
function cardState(v, cid) {
  const c = (v.cards || {})[cid] || {};
  return { on: c.on === "open" ? "open" : "off", s: c.s != null ? c.s : cardHome(v, cid) };
}
function studentOpen(s) { return s.open === true; }
function cardOpen(v, cid, stu) {
  const st = cardState(v, cid);
  if (st.s == null) return false;
  const s = sessionsOf(v).find((x) => x.n === st.s);
  return !!s && (stu ? studentOpen(s) : isOpen(s));
}
function cardWhen(v, cid) {
  const st = cardState(v, cid);
  if (st.s == null) return "학생 화면: 연결된 차시 없음";
  return "학생 화면: " + st.s + "차시 공개 때 함께 보임" + (cardOpen(v, cid, true) ? " · 지금 보임" : "");
}
const CARD_CODE = {
  wait: "while true do\n    script.Parent.Transparency = 1\n    script.Parent.CanCollide = false\n    wait(2)\n    script.Parent.Transparency = 0\n    script.Parent.CanCollide = true\n    wait(2)\nend",
  arrow: "while true do\n    script.Parent.OffsetStudsV = script.Parent.OffsetStudsV - 0.2\n    wait(0.03)\nend",
  lift: "local lift = script.Parent.PrismaticConstraint\nwhile true do\n    lift.TargetPosition = 20\n    wait(5)\n    lift.TargetPosition = -20\n    wait(5)\nend"
};
function cardCode(c) {
  if (CARD_CODE[c.id]) return CARD_CODE[c.id];
  const body = c.ex.concat(c.back && c.back.length ? ["wait(5)"].concat(c.back) : []);
  return SKEL1.replace("        \n", body.map((l) => "        " + l).join("\n") + "\n");
}
function unlockedCards() {
  const v = venueObj(S.venue), set = new Set();
  allCards().forEach((c) => { if (cardOpen(v, c.id)) set.add(c.id); });
  return set;
}
async function sha(text) {
  const norm = text.normalize("NFC").replace(/\s+/g, "");
  if (!(window.crypto && crypto.subtle)) return null;
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("dm1:" + norm));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/* ---------- 코드 그리기 ---------- */
const NUMRE = /(^|[^A-Za-z_0-9])(-?\d+(?:\.\d+)?)/g;
function toRe(p) {
  let s = p.replace(/\bN\b/g, "\u0001").replace(/\bB\b/g, "\u0002").replace(/\s+/g, "");
  s = s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\u0001/g, "(-?\\d+(?:\\.\\d+)?)").replace(/\u0002/g, "(true|false)");
  return new RegExp("^" + s + "$");
}
let CARDRE = [];
function cardFor(line) {
  const z = line.replace(/\s+/g, "");
  for (const r of CARDRE) { const m = z.match(r.re); if (m) return { card: r.card, back: r.back, num: m[1] }; }
  return null;
}
function frameOf(code) { return /Touched/.test(code) ? 1 : (/^\s*while\b/m.test(code) ? 2 : 0); }
function roles(lines, f) {
  const L = lines.length, r = lines.map(() => "fr");
  if (f === 1) { for (let i = 3; i < L - 3; i++) r[i] = "mid"; }
  else if (f === 2) {
    const w = lines.findIndex((l) => /^\s*while\b/.test(l));
    for (let i = 0; i < w; i++) r[i] = "mid";
    for (let i = w + 1; i < L - 1; i++) r[i] = "mid";
  } else lines.forEach((_, i) => (r[i] = "mid"));
  return r;
}
function codeHTML(code) {
  const lines = code.split("\n"), f = frameOf(code), r = roles(lines, f);
  return '<div class="code" role="region" aria-label="코드">' + lines.map((l, i) => {
    let t = esc(l);
    if (r[i] === "mid") t = t.replace(NUMRE, (m, a, n) => a + '<span class="n">' + n + "</span>");
    return '<div class="ln ' + r[i] + '"><span class="no">' + (i + 1) + "</span><span>" + (t || " ") + "</span></div>";
  }).join("") + "</div>";
}
function explain(code) {
  const lines = code.split("\n"), f = frameOf(code), L = lines.length, out = [];
  const w = lines.findIndex((l) => /^\s*while\b/.test(l));
  lines.forEach((raw, i) => {
    const t = raw.trim(); let d = "";
    const c = cardFor(t), wm = t.match(/^wait\((.*)\)$/);
    if (f === 1) {
      if (i === 0) d = "마법 상자 열기. 상자 이름은 touchPart, 닿은 것은 hit.";
      else if (i === 1) d = "닿은 부위가 속한 캐릭터(hit.Parent)에서 속도와 체력을 맡는 Humanoid를 찾아요.";
      else if (i === 2) d = "Humanoid가 있으면 안쪽 마법을 실행해요.";
      else if (i === L - 1) d = "닿으면(Touched) 마법 상자를 연결(Connect). 이 줄이 없으면 아무 일도 없어요.";
      else if (i === L - 2) d = "상자 닫기 (function의 짝꿍).";
      else if (i === L - 3) d = "if 닫기 (if의 짝꿍).";
    } else if (f === 2) {
      if (i < w && wm) d = "맨 앞줄: 시작을 " + wm[1] + "초 늦춰요. 발판마다 다르게!";
      else if (i < w && /local lift/.test(t)) d = "연결 장치(PrismaticConstraint)를 lift라고 부르자.";
      else if (i < w && /local speed/.test(t)) d = "speed라는 이름에 숫자를 넣어 둬요.";
      else if (i === w) d = "계속 반복 시작 (true = 멈추지 않고 계속).";
      else if (i === L - 1) d = "반복 끝 (while의 짝꿍).";
    }
    if (!d && /^--/.test(t)) d = "메모예요. 컴퓨터는 -- 뒤를 읽지 않아요.";
    if (!d && /^print\(/.test(t)) d = "출력창에 말하기. 괄호와 따옴표는 짝꿍!";
    if (!d && wm) d = wm[1] + "초 기다리기." + (f === 2 ? " 반복 안에 꼭 있어야 해요!" : "");
    if (!d && c) d = (c.back ? "돌려놓기: " : "") + c.card.read;
    if (!d && /CFrame/.test(t)) d = "제자리에서 조금씩 돌기 (장식용).";
    if (d) out.push("<li><code>" + (i + 1) + "</code><span>" + esc(d) + "</span></li>");
  });
  return '<ul class="read">' + out.join("") + "</ul>";
}
function engHTML(code) {
  const toks = Array.from(new Set(code.match(/[A-Za-z_][A-Za-z0-9_]*/g) || []));
  return '<div class="eng" aria-label="오늘 치는 영어">' + toks.map((t) => '<span class="' + (t.length >= 6 ? "auto" : "type") + '">' + esc(t) + "</span>").join("") + "</div>";
}

/* ---------- 화면: 홈 ---------- */
const SEAL = '<svg class="sl" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="12" fill="none" stroke="#ffd24a" stroke-width="2.5"/><circle cx="15" cy="15" r="7.5" fill="none" stroke="#ffd24a" stroke-width="1.2" stroke-dasharray="2 2.4"/><circle cx="15" cy="13" r="2.6" fill="#ffd24a"/><path d="M13.6 14.5h2.8l.8 5h-4.4z" fill="#ffd24a"/></svg>';
const FLAG = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M30 8v50" stroke="#e6e9f5" stroke-width="3" stroke-linecap="round"/><path d="M31 9h22l-6 7 6 7H31z" fill="#ffd24a"/><path d="M42 12.5l1.3 2.7 3 .4-2.2 2 .5 3-2.6-1.4-2.6 1.4.5-3-2.2-2 3-.4z" fill="#141c4d"/></svg>';
const QK = {
  cards: '<svg viewBox="0 0 44 44" aria-hidden="true"><rect x="8" y="6" width="22" height="30" rx="4" fill="#a97cff" transform="rotate(-8 19 21)"/><rect x="14" y="8" width="22" height="30" rx="4" fill="#ffd24a"/><path d="M25 16l1.8 3.7 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.6z" fill="#2a1f00"/></svg>',
  check: '<svg viewBox="0 0 44 44" aria-hidden="true"><rect x="5" y="7" width="26" height="30" rx="4" fill="#0a0f30" stroke="#33438f" stroke-width="2"/><path d="M10 15h12M10 21h16M10 27h9" stroke="#8f98c8" stroke-width="2.5" stroke-linecap="round"/><circle cx="30" cy="27" r="8" fill="none" stroke="#ffd24a" stroke-width="3.5"/><path d="M36 33l5 5" stroke="#ffd24a" stroke-width="4" stroke-linecap="round"/></svg>',
  help: '<svg viewBox="0 0 44 44" aria-hidden="true"><rect x="6" y="9" width="32" height="26" rx="6" fill="#ff6f86"/><path d="M22 15v14M15 22h14" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>',
  read: '<svg viewBox="0 0 44 44" aria-hidden="true"><path d="M5 10c6-2 12-1 17 3v22c-5-4-11-5-17-3z" fill="#3ccf8e"/><path d="M39 10c-6-2-12-1-17 3v22c5-4 11-5 17-3z" fill="#ff9147"/></svg>'
};
function renderHome() {
  const v = venueObj(S.venue), ss = sessionsOf(v);
  const got = unlockedCards().size, intro = !S.introDone;
  S.introDone = true;
  const N = ss.length, seen = {};
  const floors = ss.map((s, i) => {
    const open = isOpen(s), ready = !open || shown(s).length > 0;
    const cls = !ready ? "prep" : (open ? "open" : "seal");
    const st = !ready ? "공사 중" : (open ? "공개됨" : "수업 전 · 닫힘");
    const first = !seen[s.project]; seen[s.project] = 1;
    const w = (100 - (N > 1 ? i * 28 / (N - 1) : 0)).toFixed(1);
    const gap = first && i > 0 ? " gap" : "";
    return '<a class="fl w-' + esc(s.project) + " " + cls + gap + '" style="--w:' + w + "%;--i:" + i + '" href="#s-' + s.n + '" aria-label="' + s.n + "차시 " + esc(s.title) + ", " + st + '"><span class="no">' + s.n + '</span><span class="tt">' + (first && ss.some(x => x.project !== s.project) ? '<span class="wt">' + esc(PROJ[s.project] || "") + "</span>" : "") + esc(s.title) + "<small>" + st + "</small></span>" + (cls === "seal" ? SEAL : "") + "</a>";
  }).join("");
  const range = (p) => { const l = ss.filter((s) => s.project === p); return l.length ? l[0].n + (l.length > 1 ? "~" + l[l.length - 1].n : "") + "차시" : ""; };
  const course = DMClassModel.courseId(v);
  const copy = {
    'integrated-12':['오늘은 어떤 게임을 만들까?','한 차시씩 배우며 나만의 게임을 완성해요.'],
    'jump-basic-12':['내 점프맵, 한 발판씩 만들자','Roblox Studio의 Baseplate 템플릿에서 점프 길을 시작해요.'],
    'tower-studio-12':['낮은 층부터 타워를 완성하자','Baseplate 위에서 시작해 한 층씩 이어 가요.'],
    'escape-studio-12':['내 방탈출의 첫 문을 열자','방 하나부터 만들고 단서와 문을 연결해요.']
  }[course] || ['오늘은 무엇을 만들까?','내 속도에 맞춰 한 차시씩 만들어 가요.'];
  return '<section class="sky"><div class="wrap skygrid"><div class="intro">' +
    '<p class="class-kicker">'+esc(DMClassModel.courseTitle(v)+' · '+v.name)+'</p><h1>'+esc(copy[0])+'</h1><p>'+esc(copy[1])+'</p>'+
    (v.note?'<details class="course-more"><summary>과정 소개 보기</summary><p>'+esc(v.note)+'</p></details>':'')+
    '<ul class="key">' +
    ["jump", "escape", "tower"].filter((p) => range(p)).map((p) => '<li><i style="background:var(--' + p + ')"></i>' + esc(PROJ[p]) + " <small>" + range(p) + "</small></li>").join("") +
    '<li><i class="k-seal"></i>준비 중 <small>선생님이 차시를 공개하면 열려요</small></li></ul></div>' +
    '<div class="course-visual" aria-hidden="true"></div>'+
    '<div class="stage-panel"><div class="stage-heading"><div><span>'+N+'차시 지도</span><h2>차시 고르기</h2></div><p>오늘 배울 차시를 골라요. 닫힌 차시는 선생님이 공개하면 열려요.</p></div><div class="tower' + (intro ? " rise" : "") + '">' + floors + '</div></div>'+
    "</div></section>" +
    '<main class="wrap"><div class="quick">' +
    '<a class="qk" href="#cards">' + QK.cards + "<b>마법 카드</b><span>" + got + " / " + allCards().length + "장 모았어요</span></a>" +
    '<a class="qk" href="#check">' + QK.check + "<b>코드 검사기</b><span>내 코드 검사 · 틀린 줄 찾기 게임</span></a>" +
    '<a class="qk" href="#read">' + QK.read + "<b>코드 읽는 법</b><span>영어를 몰라도 읽는 4가지</span></a></div></main>";
}

/* ---------- 화면: 차시 ---------- */
function lockBox(s) {
  return '<div class="locked-box">' + LOCK + "<h2>" + s.n + "차시는 아직 준비 중이에요</h2><p>선생님이 오늘 차시를 공개하면 볼 수 있어요. 수업 중이라면 화면을 새로고침해 보세요.</p></div>";
}
function renderSession(n) {
  const v = venueObj(S.venue), s = sessionsOf(v).find((x) => x.n === n);
  if (!s) return notFound();
  if(location.hostname==='digital-ieum.github.io'&&!new URLSearchParams(location.search).has('student')&&v.kind!=='template'){location.replace('?student=1&class='+encodeURIComponent(v.id)+'#s-'+n);return '';}
  const course = DMClassModel.courseId(v);
  const visualHead = course === 'escape-studio-12' || course === 'integrated-12';
  const head = '<div class="crumb"><a href="#home">스테이지</a><span>›</span><span>' + esc(PROJ[s.project] || "") + " · " + s.n + "차시</span></div>" +
    (visualHead ? '<div class="lesson-hero"><div><span>' + esc(DMClassModel.courseTitle(v)) + ' · ' + s.n + '차시</span><h1>' + esc(s.title) + '</h1></div></div>' : '<h1>' + esc(s.title) + '</h1>');
  let body;
  const list = shown(s);
  if (!list.length && isOpen(s)) body = '<div class="locked-box sec">' + LOCK + "<h2>준비 중이에요</h2><p>선생님이 만들고 있어요. 조금만 기다려 주세요!</p></div>";
  else if (!isOpen(s)) body = '<div class="sec">' + lockBox(s) + "</div>";
  else body = '<div class="list sec">' + list.map((e, i) => {
    const nt = noteOf(e);
    if (nt) return window.DMCustom.student(nt,i+1);
    const id = bid(e), b = lessonBlock(e);
    return '<a class="card' + (isRev(e) ? " rev" : "") + '" href="#b-' + esc(id) + "@" + s.n + '"><div class="row" style="justify-content:space-between"><h3>' + (i + 1) + ". " + (b.required === false ? '<span class="class-priority">선택 활동</span>' : "") + esc(b.title) + "</h3><span class=\"row\">" + (isRev(e) ? '<span class="chip rev">🔁 복습</span>' : "") + tags(b) + "</span></div><div class=\"small\">" + esc(b.sub || "") + "</div></a>";
  }).join("") + "</div>";
  let teach = "";
  if (false) { // 강사 문항은 오늘 수업의 비공개 메모에서만 표시
    const qa = [];
    s.blocks.map(bid).filter(Boolean).forEach((id) => ((S.notes[id] && S.notes[id].qa) || []).forEach((q) => qa.push(q)));
    teach = '<div class="note sec"><h3>선생님 · 퀴즈앤 문항 ' + qa.length + "개</h3>" + (qa.length ? '<ol>' + qa.map((q) => "<li>" + esc(q.q) + " <span class=\"small\">(" + esc(q.o.join(" / ")) + " → " + esc(q.o[q.a]) + ")</span></li>").join("") + '</ol><button class="btn sm" data-copyqa="' + s.n + '">문항 복사</button>' : "<p>이 차시 블록에는 아직 퀴즈앤 문항이 없어요.</p>") + "</div>";
  }
  if (v.kind !== 'template' && !v.libraryOnly && s.open === true) {
    const room = ONLINE + '?class='+encodeURIComponent(v.id)+'&amp;n='+s.n;
    const studentLink = '<a class="btn" target="_blank" rel="noopener noreferrer" href="' + room + '" style="background:#125baf;color:#fff;font-size:19px;padding:12px 22px;text-decoration:none">오늘의 자료 받기 ↗</a>';
    const adminLink = S.owner && !S.preview ? '<a class="btn" target="_blank" rel="noopener noreferrer" href="' + ONLINE + '?view=teacher">온라인 자료 공개 관리 ↗</a>' : '';
    body = '<div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin-top:18px">' + studentLink + (adminLink || '<span class="small">새 창에서 선생님이 열어 둔 파일을 받아요.</span>') + '</div>' + body;
  }
  return '<main class="wrap">' + head + body + teach + "</main>";
}
function tags(b) {
  return (b.tags || []).map((t) => '<span class="chip ' + (t === "틀1" ? "f1" : t === "틀2" ? "f2" : "") + '">' + esc(t === "틀1" ? "틀 1 닿으면" : t === "틀2" ? "틀 2 반복" : t) + "</span>").join("") + (statusOf(b.id) !== "done" ? '<span class="chip draft">제작 중</span>' : "");
}

function studentGoals(b) {
  return '<section class="student-success"><h2>오늘은 여기까지 하면 성공!</h2><p>' + esc(b.levels.min) + '</p>' +
    '<details class="student-extra"><summary>도움받아 시작하기</summary><ol>' + (b.starterSteps || ['따라 하기의 첫 단계부터 시작해요.', '코드가 있으면 [코드 복사]로 가져와요. 넣는 곳을 먼저 확인해요.', '한 번에 하나만 바꾸고 Play로 확인해요.']).map(x => '<li>'+esc(x)+'</li>').join('') + '</ol></details>' +
    '<details class="student-extra"><summary>이미 해 봤다면 · 추가 미션</summary><p>'+esc(b.levels.chal)+'</p><ol>'+(b.missions?.chal || ['바꿀 것 하나를 고르고 결과를 예상해요.','실행해 보고 내 작품에 맞는 값을 찾아요.']).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol></details></section>';
}
/* ---------- 화면: 블록 ---------- */
function renderBlock(id, sn) {
  if (!S.blocks[id]) return notFound();
  const firstStudio = /^j1-(start|camera|tools|stairs)$/.test(id);
  const s = (sn && sessionsOf(venueObj(S.venue)).find((x) => x.n === sn && x.blocks.some((e) => bid(e) === id))) || sessionOfBlock(id);
  const b = lessonBlock(s?.blocks.find((e) => bid(e) === id)) || S.blocks[id];
  if (!S.preview && (!s || !isOpen(s) || statusOf(id) !== "done")) {
    return '<main class="wrap"><div class="crumb"><a href="#home">스테이지</a></div>' + (s && statusOf(id) === "done" ? lockBox(s) : '<div class="locked-box">' + LOCK + "<h2>준비 중이에요</h2></div>") + "</main>";
  }
  const basicDone = LS.get("dm1:basic", []).indexOf(id) >= 0;
  const free = true; // 시작용 코드는 검사 전에도 복사할 수 있어요.
  let h = '<main class="wrap"><div class="crumb"><a href="#home">스테이지</a><span>›</span>' + (s ? '<a href="#s-' + s.n + '">' + s.n + "차시 " + esc(s.title) + "</a>" : "") + "</div>";
  h += '<div class="row" style="justify-content:space-between;align-items:flex-start"><div><h1>' + esc(b.title) + '</h1><p class="small" style="margin:6px 0 0">' + esc(b.sub || "") + '</p></div><div class="row">' + tags(b) + (b.steps ? '<button class="btn ghost sm" data-big="' + esc(id) + '">크게 보기</button>' : "") + "</div></div>";
  if (S.owner) h += '<p class="small">선생님 계정으로 확인 중이에요. <a href="?student=1&amp;class=' + encodeURIComponent(S.venue) + '#home" target="_blank" rel="noopener">실제 학생 화면 열기</a></p>';
  if (b.from && b.from.length) h += '<p class="small from">처음 배운 곳 · ' + b.from.filter((f) => S.blocks[f]).map((f) => { const fs = sessionOfBlock(f); return '<a href="#b-' + esc(f) + '">' + (fs ? fs.n + "차시 " : "") + esc(S.blocks[f].title) + "</a>"; }).join(" · ") + "</p>";
  if (b.goal && !b.build) h += '<p class="goal-line">' + esc(b.goal) + "</p>";
  if (b.levels && !b.build) h += studentGoals(b);
  if (b.comparison === 'health' && window.DMHealthCompare) h += window.DMHealthCompare.render({}, false);
  if (b.english && !b.build) h += '<div class="eng-note sec"><b>오늘 치는 영어</b><span>' + esc(b.english) + "</span></div>";
  const stepsHTML = b.steps ? '<ol class="steps">' + b.steps.map((st) => "<li><div><b>" + esc(st.t) + "</b>" + esc(st.d || "") + "</div></li>").join("") + "</ol>" : "";
  if (b.build) {
    const core=b.coreSteps||b.steps.length;
    const stepsPart=(a,start)=>'<ol class="steps" start="'+(start+1)+'">'+a.map(st=>'<li><div><b>'+esc(st.t)+'</b>'+esc(st.d||'')+'</div></li>').join('')+'</ol>';
    if (firstStudio) {
      const views={
        'j1-start':['baseplate','실제 Roblox Studio의 Baseplate와 SpawnLocation'],
        'j1-tools':['move-before','실제 Studio에서 Part를 선택했을 때 보이는 Move 화살표'],
        'j1-stairs':['duplicate-three','실제 Studio에서 나란히 놓은 세 발판']
      };
      const view=views[id];
      const captions={
        'j1-start':'회색 Baseplate와 흰 SpawnLocation을 화면에서 찾아요.',
        'j1-camera':'카메라 시점만 바꾸고 Baseplate는 움직이지 않는지 확인해요.',
        'j1-tools':'화살표 하나만 끌어 Part를 옮겨요.',
        'j1-stairs':'한 번 복제하면 겹쳐 있어요. 옆으로 옮겨 두 칸을 만드세요.'
      };
      h += '<section class="studio-first-guide sec"><div class="studio-first-lead"><div><span class="studio-first-label">설명</span><p>'+esc(captions[id])+'</p></div>'+(view?'<figure><img src="assets/studio-photos/'+view[0]+'.png" alt="'+esc(view[1])+'"><figcaption>'+esc(view[1])+'</figcaption></figure>':'')+'</div><div class="studio-first-steps"><span class="studio-first-label">시범 · 직접 해 보기</span>'+stepsPart(b.steps.slice(0,core),0)+'</div><p class="studio-first-success"><b>완성 확인</b> '+esc(b.levels.min)+'</p>'+(core<b.steps.length?'<details class="student-extra"><summary>기본 성공 후 · 더 해 보기</summary>'+stepsPart(b.steps.slice(core),core)+'</details>':'')+'<details class="student-extra"><summary>막힐 때 · 도움받기</summary><ol>'+(b.starterSteps||[]).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol></details><details class="student-extra"><summary>이미 해 봤다면 · 추가 미션</summary><p>'+esc(b.levels.chal)+'</p></details></section>';
    } else {
      h += '<section class="zone studio-text-zone sec"><div class="z-info"><span class="studio-first-label">오늘 할 일</span><p class="studio-build-goal">'+esc(b.goal||b.levels?.min||'실제 Studio에서 한 단계씩 해 봐요.')+'</p><h2>Studio에서 따라 하기</h2>' + stepsPart(b.steps.slice(0,core),0) + '<p class="studio-first-success"><b>완성 확인</b>'+esc(b.levels?.min||'만든 결과를 확인해요.')+'</p>' + (core<b.steps.length?'<details class="student-extra"><summary>기본 성공 후 · 더 해 보기</summary>'+stepsPart(b.steps.slice(core),core)+'</details>':'') + (b.starterSteps?.length?'<details class="student-extra"><summary>막힐 때 · 도움받기</summary><ol>'+b.starterSteps.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol></details>':'') + (b.levels?.chal?'<details class="student-extra"><summary>이미 해 봤다면 · 추가 미션</summary><p>'+esc(b.levels.chal)+'</p></details>':'') + (b.settings?.length?'<details class="student-extra"><summary>설정과 영어 이름</summary><table><tbody>'+b.settings.map(r=>'<tr><th>'+esc(r[0])+'</th><td>'+esc(r[1])+'</td></tr>').join('')+'</tbody></table></details>':'') + (b.fixes?.length?'<details class="student-extra"><summary>잘 안 될 때</summary><ul>'+b.fixes.map(r=>'<li><b>'+esc(r[0])+'</b> · '+esc(r[1])+'</li>').join('')+'</ul></details>':'') + "</div></section>";
    }
  } else if (b.demo) h += '<div class="zone sec"><div class="z-demo"><div data-demo="' + esc(b.demo) + '"></div></div><div class="z-info"><h2>따라 하기</h2>' + stepsHTML + "</div></div>";
  else if (b.steps) {
    const core = b.coreSteps || b.steps.length;
    const renderSteps = (a, offset) => '<ol class="steps" start="' + (offset + 1) + '">' + a.map(st => '<li><div><b>' + esc(st.t) + '</b>' + esc(st.d || '') + '</div></li>').join('') + '</ol>';
    h += '<div class="sec"><h2>따라 하기 · 먼저 여기까지</h2>' + renderSteps(b.steps.slice(0, core), 0) + '</div>';
    if (core < b.steps.length) h += '<details class="student-extra"><summary>성공했다면 · 더 해 보기</summary>' + renderSteps(b.steps.slice(core), core) + '</details>';
  }
  if (b.codes) h += '<div class="sec"><h2>오늘의 코드</h2><p class="small" style="margin-top:-6px">▶ 실행을 누르면 한 줄씩 읽으며 오른쪽 무대에서 움직여요. 주황 숫자를 눌러 바꿔 보세요!</p>' +
    b.codes.map((c, i) => '<div class="sec" style="margin-top:16px"><div class="codehead"><h3>' + esc(c.name) + "</h3><small>넣는 곳: " + esc(c.where) + '</small></div><div class="simbox" data-sim="' + esc(id) + ":" + i + '"></div>' +
      '<div class="row" style="margin-top:10px"><button class="btn sm" data-copy="' + esc(id) + ":" + i + '" ' + (free ? "" : "disabled") + ">" + (free ? "코드 복사" : "검사기를 한 번 돌리면 복사가 열려요") + "</button></div></div>").join("") +
    '<div class="card sec"><h3>내 코드 검사하기</h3><p class="small" style="margin-top:0">스튜디오에 쓴 코드를 복사해서 붙여 넣어요. 숫자는 마음대로 바꿔도 돼요.</p><textarea id="ta" spellcheck="false" aria-label="검사할 코드"></textarea><div class="row" style="margin-top:10px">' + (window.DMCoach ? window.DMCoach.RUN2(id) : '<button class="btn" data-run="' + esc(id) + '">검사하기</button>') + '</div><ul class="res" id="res"></ul><div id="want" class="sec" hidden></div><div id="cmp" class="sec" hidden></div><div id="mysim" class="simbox" hidden></div></div></div>';
  if (b.settings && !b.build) h += '<div class="sec"><h3>설정 한눈에</h3><table><tbody>' + b.settings.map((r) => "<tr><th>" + esc(r[0]) + "</th><td>" + esc(r[1]) + "</td></tr>").join("") + "</tbody></table></div>";
  if (b.rules) h += '<div class="sec"><h3>숫자 규칙</h3><table><tbody>' + b.rules.map((r) => "<tr><th>" + esc(r[0]) + "</th><td>" + esc(r[1]) + "</td></tr>").join("") + "</tbody></table></div>";
  if (b.tips && !b.build) h += '<div class="sec"><h3>TIP</h3><ul class="tips">' + b.tips.map((t) => "<li>" + esc(t) + "</li>").join("") + "</ul></div>";
  if (b.fixes && !b.build) h += '<div class="sec"><h3>안 될 때</h3><table class="stack"><thead><tr><th>이럴 때</th><th>이렇게</th></tr></thead><tbody>' + b.fixes.map((r) => "<tr><td>" + esc(r[0]) + "</td><td>" + esc(r[1]) + "</td></tr>").join("") + "</tbody></table></div>";
  if (b.mynum) h += '<div class="card sec"><h3>내 숫자 찾기 · ' + esc(b.mynum.q) + '</h3><ul class="tips">' + b.mynum.how.map((t) => "<li>" + esc(t) + "</li>").join("") + '</ul><p class="small">정답은 없어요. 내 게임에 딱 맞는 숫자가 정답!</p></div>';
  if (b.checklist) {
    const done = LS.get("dm1:chk:" + id, []);
    h += '<div class="sec"><h2>완성 체크리스트</h2><div class="check">' + b.checklist.map((c, i) => '<label><input type="checkbox" data-chk="' + esc(id) + '" value="' + i + '" ' + (done.indexOf(i) >= 0 ? "checked" : "") + ">" + esc(c) + "</label>").join("") + "</div></div>";
  }
  if (b.cards && b.cards.length) h += '<div class="sec"><h2>오늘 얻은 마법 카드</h2><div class="cards">' + b.cards.map((c) => cardHTML(S.cardMap[c], S.owner || S.preview || cardOpen(venueObj(S.venue), c, true))).join("") + "</div></div>";
  if (b.quiz) h += '<div class="sec"><h2>복습 퀴즈</h2><div class="quiz">' + b.quiz.map((q, qi) => '<div class="card q"><b>' + (qi + 1) + ". " + esc(q.q) + '</b><div class="opts">' + q.o.map((o, oi) => '<button data-q="' + qi + '" data-o="' + oi + '" data-a="' + q.a + '">' + esc(o) + "</button>").join("") + '</div><div class="why" hidden>' + esc(q.why) + "</div></div>").join("") + "</div></div>";
  if (s) {
    const ids = shown(s).map(bid).filter(Boolean), k = ids.indexOf(id), pv = ids[k - 1], nx = ids[k + 1];
    h += '<div class="nav2">' + (pv ? '<a class="btn ghost" href="#b-' + esc(pv) + "@" + s.n + '">← ' + esc(S.blocks[pv].title) + "</a>" : "<span></span>") + (nx ? '<a class="btn" href="#b-' + esc(nx) + "@" + s.n + '">' + esc(S.blocks[nx].title) + " →</a>" : '<a class="btn" href="#s-' + s.n + '">' + s.n + "차시 목록</a>") + "</div>";
  }
  return h + "</main>";
}
function cardHTML(c, open) {
  if (!c) return "";
  if (c.kind === "script") return scriptHTML(c, open);
  if (!open) return '<div class="mc lock"><span class="fam">' + esc(c.family) + "</span><b>" + esc(c.name) + "</b><span>선생님이 열어 줄 거예요</span></div>";
  return '<div class="mc">' + (S.owner ? '<span class="who">👀 ' + esc(cardWhen(venueObj(S.venue), c.id)) + "</span>" : "") + '<span class="fam">' + esc(c.family) + " · 틀 " + esc(c.frames.join("·")) + "</span><b>" + esc(c.name) + "</b><code>" + esc(c.ex.join("\n")) + "</code>" + (c.back && c.back.length ? '<span class="small">돌려놓기 짝</span><code class="bk">' + esc(c.back.join("\n")) + "</code>" : "") + "<span>" + esc(c.read) + '</span><span class="small">' + esc(c.tip) + "</span>" + '<div class="row" style="margin-top:8px"><button class="btn sm" data-ctry="' + esc(c.id) + '">▶ 틀에 끼워 해 보기</button><button class="btn ghost sm" data-ccopy="' + esc(c.id) + '">틀째 복사</button></div></div>';
}
function scriptHTML(c, open) {
  if (!open) return '<div class="mc sc lock"><span class="fam">📜 수업 스크립트</span><b>' + esc(c.name) + "</b><span>선생님이 열어 줄 거예요</span></div>";
  return '<div class="mc sc">' + (S.owner ? '<span class="who">👀 ' + esc(cardWhen(venueObj(S.venue), c.id)) + "</span>" : "") + '<span class="fam">📜 ' + esc(c.title) + "</span><b>" + esc(c.name) + '</b><span class="small">넣는 곳: ' + esc(c.where) + "</span><code>" + esc(c.code) + '</code><div class="row" style="margin-top:8px"><button class="btn sm" data-stry="' + esc(c.id) + '">▶ 검사기에서 실행</button><button class="btn ghost sm" data-scopy="' + esc(c.id) + '">코드 복사</button></div></div>';
}

/* ---------- 화면: 카드 · 검사기 · 응급실 ---------- */
function renderCards() {
  const v = venueObj(S.venue), u = unlockedCards(), all = S.owner || S.preview;
  const ses = sessionsOf(v);
  const groups = {};
  S.scripts.forEach((c) => { const st = cardState(v, c.id), k = st.s == null ? "x" : st.s; (groups[k] = groups[k] || []).push(c); });
  const keys = Object.keys(groups).filter((k) => k !== "x").map(Number).sort((a, b) => a - b).concat(groups.x ? ["x"] : []);
  let sc = "";
  keys.forEach((k) => {
    const list = groups[k].filter((c) => all || u.has(c.id));
    if (!list.length) return;
    const s = ses.find((x) => x.n === k);
    sc += '<h3 class="sec">' + (k === "x" ? "차시 없음" : k + "차시" + (s ? " · " + esc(s.title) : "")) + '</h3><div class="cards scs">' + list.map((c) => scriptHTML(c, true)).join("") + "</div>";
  });
  const shut = S.scripts.filter((c) => !u.has(c.id)).length;
  if (!all && !sc) sc = '<p class="card">아직 공개된 코드 카드가 없어요. 선생님이 오늘 차시를 공개하면 그 차시 카드가 함께 보여요.</p>';
  if (!all && shut && sc) sc += '<p class="small sec">🔒 아직 잠긴 스크립트 카드 ' + shut + "장 — 다음 수업에서 열려요.</p>";
  return '<main class="wrap"><h1>마법 카드 도감</h1><p class="small">' + u.size + " / " + allCards().length + '장 모았어요</p>' +
    '<section class="sec"><h2>📜 수업 스크립트 카드</h2><p>수업에서 쓰는 코드 전체예요. 복사해서 붙여 넣고, 숫자를 내 게임에 맞게 바꿔요.</p>' + sc + "</section>" +
    '<section class="sec"><h2>✨ 마법 한 줄 카드</h2><p>틀 가운데에 넣는 한 줄이에요. 골라 끼우고 두 장을 합쳐도 돼요!</p><div class="cards">' + S.cards.map((c) => cardHTML(c, u.has(c.id) || all)).join("") + "</div></section></main>";
}
const SKEL1 = 'local function touchPart(hit)\n    local humanoid = hit.Parent:FindFirstChild("Humanoid")\n    if humanoid then\n        \n    end\nend\nscript.Parent.Touched:Connect(touchPart)';
const SKEL2 = "while true do\n    \n    wait(1)\nend";
function renderCheck() {
  return window.DMCoach.page('<button class="btn ghost sm" data-skel="1">틀 1 빈 틀 복사</button><button class="btn ghost sm" data-skel="2">틀 2 빈 틀 복사</button>', helpMore());
}
function helpSym() {
  return '<table class="stack"><thead><tr><th>이럴 때</th><th>이렇게</th></tr></thead><tbody>' + S.help.symptoms.map((r) => {
    const s = r[2] && sessionOfBlock(r[2]), link = r[2] && s && isOpen(s) && statusOf(r[2]) === "done" ? ' <a href="#b-' + esc(r[2]) + '">자세히</a>' : "";
    return "<tr><td>" + esc(r[0]) + "</td><td>" + esc(r[1]) + link + "</td></tr>";
  }).join("") + "</tbody></table>";
}
const helpKeys = () => '<table><tbody>' + S.help.keys.map((k) => '<tr><th style="width:7.5em"><span class="chip">' + esc(k.k) + "</span></th><td>" + esc(k.d) + "</td></tr>").join("") + "</tbody></table>";
const helpSafe = () => '<ul class="tips">' + S.help.safety.map((t) => "<li>" + esc(t) + "</li>").join("") + "</ul>";
function helpMore() {
  return '<details class="card more sec"><summary>🩹 코드는 맞는데 스튜디오에서 안 돼요</summary>' + helpSym() + "</details>" +
    '<details class="card more"><summary>⌨ 키보드 비법</summary>' + helpKeys() + "</details>" +
    '<details class="card more"><summary>🛡 안전 약속</summary>' + helpSafe() + "</details>";
}
function renderHelp() {
  const H = S.help;
  const read = '<div class="sec" id="read4"><h2>영어를 몰라도 코드를 읽는 4가지 방법</h2><div class="list">' + H.read4.map((r) => '<div class="card"><h3>' + esc(r.t) + "</h3><p style=\"margin:0\">" + esc(r.d) + "</p></div>").join("") + '</div><h3 class="sec">오늘은 영어를 쳐요. 그런데…</h3><ul class="tips">' + H.english.map((e) => "<li><b>" + esc(e.t) + "</b> · " + esc(e.d) + "</li>").join("") + "</ul></div>";
  return '<main class="wrap"><h1>코드 읽는 법</h1>' + read + '<div class="sec"><h2>키보드 비법</h2>' + helpKeys() + '</div><div class="card sec"><h3>안전 약속</h3>' + helpSafe() + "</div></main>";
}
function notFound() { return '<main class="wrap"><h1>길을 잃었어요</h1><p><a href="#home">스테이지로 돌아가기</a></p></main>'; }

/* ---------- 선생님 모드 ---------- */
function deep(o) { return JSON.parse(JSON.stringify(o)); }
function edVenue() { return S.draft.venues.find((v) => v.id === S.edVenue) || S.draft.venues[0]; }
function pushHist() { S.hist.push(JSON.stringify(edVenue())); if (S.hist.length > 40) S.hist.shift(); S.dirty = true; }
function warnings() {
  const out = [], v = edVenue(), taught = new Set(), seen = {};
  let drafts = 0;
  sessionsOf(v).forEach((s) => s.blocks.forEach((e) => {
    const id = bid(e), b = id && S.blocks[id]; if (!b) return;
    (b.needs || []).forEach((nd) => { if (!taught.has(nd)) out.push(s.n + "차시 「" + b.title + "」: 아직 안 배운 " + FR[nd] + "이 필요해요. 앞 차시로 배울 블록을 옮기거나 이 블록을 뒤로."); });
    (b.teaches || []).forEach((t) => taught.add(t));
    if (isRev(e)) { /* 복습은 일부러 다시 넣은 것 */ } else if (seen[id]) out.push("「" + b.title + "」이 " + seen[id] + "차시와 " + s.n + "차시에 두 번 들어 있어요."); else seen[id] = s.n;
    if (!isRev(e) && (edVenue().status?.[id] || S.draft.status[id] || b.status) !== "done") drafts++;
  }));
  if (drafts) out.push("제작 중 블록 " + drafts + "개는 학생 화면에 보이지 않아요.");
  return out;
}
function renderTeacher() {
  if (!S.owner) return '<main class="wrap"><h1>교육과정 편집·비공개 메모 연결</h1><p><a href="#teacher">오늘 수업으로 돌아가기</a></p><p>GitHub의 교사용 비공개 저장소에 연결해요. 토큰은 이 화면에서만 쓰고 저장하지 않아요.</p><form id="admin-login" class="card sec" style="max-width:620px"><label for="gh-token">교사용 GitHub 토큰</label><input id="gh-token" name="token" type="password" autocomplete="off" required style="display:block;width:100%;margin:8px 0 14px"><button class="btn">연결하기</button><p id="login-msg" class="msg" role="status"></p></form></main>';
  if (!S.draft) return '<main class="wrap"><h1>선생님 모드</h1><p>불러오는 중…</p></main>';
  if(DMClassModel.locked(edVenue()))return '<main class="wrap"><h1>기본안 잠금</h1><p>기관별 현황에서 복사하거나 잠금을 해제하세요.</p><a class="btn" href="#teacher-dashboard">기관별 현황</a> <a class="btn ghost" href="#teacher">오늘 수업</a></main>';
  const v = edVenue(), st = {...S.draft.status,...v.status}, lessons = sessionsOf(v);
  const activeLesson = lessons.some(s => s.n === S.edSession) ? S.edSession : lessons[0]?.n;
  const stOf = (id) => st[id] || S.blocks[id].status;
  const ws = warnings();
  let h = '<main class="wrap teacher-editor"><header class="teacher-editor-head"><div><p class="teacher-overline">수업관리 · 전체 구성</p><h1>차시 내용 편집</h1><p>과정과 차시를 고른 뒤, 필요한 활동만 수정하세요.</p></div><a class="btn ghost" href="#teacher">오늘 수업으로 돌아가기</a></header>' +
    '<section class="teacher-editor-select"><div class="teacher-section-title"><span>1</span><div><h2>수정할 과정과 반 고르기</h2><p>기본안을 보존하려면 반별로 복사해서 사용하세요.</p></div></div><div class="row">' + S.draft.venues.map((x) => '<button class="btn sm ' + (x.id === v.id ? "" : "ghost") + '" data-ev="' + esc(x.id) + '">' + esc(x.name) + "</button>").join("") +
    '</div><form class="row teacher-copy" id="addv"><input type="text" name="nm" maxlength="80" placeholder="예: 토요일 기초반" aria-label="새 반 이름"><button class="btn ghost sm">반별로 복사</button></form></section>' +
    '<section class="teacher-editor-select"><div class="teacher-section-title"><span>2</span><div><h2>차시 고르기</h2><p>한 차시씩 활동 순서를 확인하고 고칠 수 있어요.</p></div></div><nav class="teacher-lesson-nav" aria-label="편집할 차시">' + lessons.map(s => '<button type="button" data-es="' + s.n + '" aria-current="' + (s.n === activeLesson ? 'true' : 'false') + '"><b>' + s.n + '차시</b><small>' + esc(s.title) + '</small></button>').join('') + '</nav></section>' +
    '<details class="teacher-tools"><summary>추가 도구와 편집 방법</summary><p>활동은 끌어 옮기거나 ↑ ↓ 버튼으로 순서를 바꿔요. [차시 옮기기]는 다른 차시로 보내고, [+ 여기에 넣기]는 활동을 추가해요.</p><label class="row small"><input type="checkbox" id="pv" ' + (S.preview ? "checked" : "") + '> 자료 검토용 전체 열기 (학생 미리보기 아님)</label><p><a href="https://chatgpt.com/space/page_f400cb45e494819199f5bd523d589566" target="_blank" rel="noopener">GPT 스크립트 도우미 (선생님용) ↗</a></p></details>' +
    (ws.length ? '<ul class="warns sec" style="margin-top:14px">' + ws.map((w) => "<li>" + esc(w) + "</li>").join("") + "</ul>" : "") +
    '<div class="teacher-section-title teacher-edit-title"><span>3</span><div><h2>활동 고치기</h2><p>제목·순서·내용을 바꾸고 아래에서 초안을 저장하세요.</p></div></div><div class="tgrid sec"><div class="list">' + lessons.map((s) =>
      '<div class="sess" data-n="' + s.n + '"' + (s.n === activeLesson ? '' : ' hidden') + '><div class="shead"><span class="nn">' + s.n + '</span><input type="text" data-f="title" value="' + esc(s.title) + '" aria-label="' + s.n + '차시 제목"><span class="teacher-lesson-state">' + (S.cur.venues.find(x=>x.id===v.id)?.sessions.find(x=>x.n===s.n)?.open === true ? '학생 접근 활성화' : '학생 접근 비활성화') + '</span><button class="btn ghost sm" data-del="' + s.n + '" aria-label="' + s.n + '차시 삭제">삭제</button></div>' +
      '<div class="drop olist" data-n="' + s.n + '">' + s.blocks.map((e, i) => slotHTML(s, i) + rowHTML(s, e, i, stOf)).join("") + slotHTML(s, s.blocks.length) + "</div></div>").join("") +
    '<button class="btn ghost" data-adds>+ 차시 추가</button></div>' +
    '<aside class="store"><details data-editor-panel="store"' + (S.storeOpen ? ' open' : '') + '><summary>다른 활동 찾아 넣기</summary><p class="small">필요한 활동을 골라 현재 차시에 넣으세요. 점선은 제작 중인 활동이에요.</p>' +
    ["jump", "escape", "tower"].map((p) => '<div class="grp"><b>' + esc(PROJ[p]) + "</b>" + S.order.filter((id) => S.blocks[id].project === p).map((id) =>
      '<div class="sbk ' + (stOf(id) === "done" ? "" : "draft") + '" draggable="true" data-id="' + esc(id) + '"><span>' + esc(S.blocks[id].title) + '</span><span class="row" style="gap:4px"><button class="tg" data-st="' + esc(id) + '">' + (stOf(id) === "done" ? "완성" : "제작 중") + '</button><select data-put="' + esc(id) + '" aria-label="넣을 차시" class="tg"><option value="">넣기</option>' + sessionsOf(v).map((s) => '<option value="' + s.n + '">' + s.n + "차시</option>").join("") + "</select></span></div>").join("") + "</div>").join("") +
    "</details></aside></div>" +
    '<div class="savebar"><span class="small" id="sv">' + (unsaved(v.id) ? "저장 안 한 변경이 있어요" : (S.savedAt ? "초안 저장됨 · " + esc(S.savedAt) : "저장된 초안 없음")) + (DMClassModel.hasChanges(S.draft,S.cur,v.id) ? " · 이 반 게시 필요" : " · 이 반 게시본과 일치") + '</span><span class="row"><button class="btn ghost sm" data-undo ' + (S.hist.length ? "" : "disabled") + '>되돌리기</button><button class="btn sm" data-save>초안 저장</button><button class="btn sm" data-publish>이 반만 게시</button></span></div><div class="msg" id="tmsg" role="status"></div></main>';
  return h;
}
function cardPanel(v) {
  const ses = sessionsOf(v), groups = {};
  allCards().forEach((c) => { const st = cardState(v, c.id), k = st.s == null ? "x" : st.s; (groups[k] = groups[k] || []).push(c); });
  const keys = Object.keys(groups).filter((k) => k !== "x").map(Number).sort((a, b) => a - b).concat(groups.x ? ["x"] : []);
  const row = (c) => {
    const st = cardState(v, c.id), home = cardHome(v, c.id);
    return '<div class="crow' + (st.on === "open" ? " is-open" : "") + '"><span><b>' + (c.kind === "script" ? "📜 " : "✨ ") + esc(c.name) + "</b>" + (c.kind === "script" ? ' <small class="small">' + esc(c.title) + "</small>" : "") + "</span>" +
      '<select class="tg" data-cs="' + esc(c.id) + '" aria-label="' + esc(c.name) + ' 여는 차시"><option value="">차시 없음</option>' +
      ses.map((x) => '<option value="' + x.n + '"' + (st.s === x.n ? " selected" : "") + ">" + x.n + "차시" + (home === x.n ? " (배우는 날)" : "") + "</option>").join("") + "</select>" +
      '<span class="seg"><button class="tg' + (st.on === "open" ? " on" : "") + '" data-co="' + esc(c.id) + '|open">열림</button><button class="tg' + (st.on !== "open" ? " on off" : "") + '" data-co="' + esc(c.id) + '|off">닫힘</button></span></div>';
  };
  return '<section class="card sec cpanel"><h2>마법 카드 — 어느 차시에 열까?</h2><p class="small">카드는 모두 <b>닫힘</b>으로 시작해요. 수업 전날 그 차시 카드를 <b>열림</b>으로 바꾸고 [초안 저장] 후 [학생 화면에 게시]를 누르면, 아이들이 그 차시 주문을 넣을 때 한꺼번에 보여요. 카드를 다른 차시로 옮기려면 차시를 바꿔요.</p>' +
    keys.map((k) => {
      const list = groups[k], n = list.filter((c) => cardState(v, c.id).on === "open").length, s = ses.find((x) => x.n === k);
      return '<div class="cgrp"><div class="cgh"><b>' + (k === "x" ? "차시 없음" : k + "차시" + (s ? " · " + esc(s.title) : "")) + '</b><span class="small">열림 ' + n + " / " + list.length + "</span>" +
        (k === "x" ? "" : '<span class="seg"><button class="tg" data-cgo="' + k + '|open">이 차시 모두 열림</button><button class="tg" data-cgo="' + k + '|off">모두 닫힘</button></span>') + "</div>" +
        '<div class="ctab">' + list.map(row).join("") + "</div></div>";
    }).join("") + "</section>";
}
function setCard(cid, k, val) {
  const v = edVenue(); pushHist();
  v.cards = v.cards || {};
  const cur = v.cards[cid] || {};
  if (k === "on" && cur.s == null) cur.s = cardHome(v, cid);
  cur[k] = val; v.cards[cid] = cur; route();
}
async function loadTeacher() {
  const d = await S.db.doc("teacher/draft").get();
  if (d.exists && d.data().json) { S.draft = JSON.parse(d.data().json); S.savedAt = d.data().savedAt || ""; }
  if (!S.draft) { S.draft = deep(S.cur); S.draft.venues.forEach((v) => v.sessions.forEach((s) => (s.spell = ""))); }
  S.persisted=deep(S.draft);
  const lesson6Update = window.DMClassModel.upgradeLesson6(S.draft);
  S.draft = lesson6Update.value;
  if (lesson6Update.changed) S.dirty = true;
  S.draft.status = S.draft.status || {};
  let selectedClass;try{selectedClass=localStorage.getItem('dm-class-selected-venue');}catch{}
  S.edVenue = S.draft.venues.some(v=>v.id===selectedClass)?selectedClass:S.venue;
  const pd = await S.db.doc("teacher/published").get();
  if (pd.exists) S.pub = pd.data();
  const q = await S.db.collection("teacher").get();
  q.docs.forEach((d) => { if (d.id.indexOf("note-") === 0) S.notes[d.id.slice(5)] = d.data(); });
}
function unsaved(id){
  return JSON.stringify(S.draft?.venues.find(v=>v.id===id))!==JSON.stringify(S.persisted?.venues.find(v=>v.id===id));
}
async function persistVenue(draft,id,savedAt){
  if(DMClassModel.locked(S.persisted.venues.find(v=>v.id===id)))throw Error('잠긴 기본안입니다. 기관별 현황에서 잠금을 해제하거나 복사해 주세요.');
  const merged=deep(S.persisted);
  const index=merged.venues.findIndex(v=>v.id===id);
  // 마지막 사본을 차시에서 빼더라도 직접 만든 활동은 비공개 자료실에 남긴다.
  const catalogue=new Map();
  const keep=e=>{
    if(!e?.note&&!e?.overrides)return;
    const entry=deep(e);delete entry.guide;
    catalogue.set(JSON.stringify(entry),entry);
  };
  (merged.activityLibrary||[]).forEach(keep);
  const edited=draft.venues.find(v=>v.id===id);
  for(const v of [merged.venues[index],edited])for(const s of v?.sessions||[])s.blocks.forEach(keep);
  const inUse=new Set();
  for(const v of [...merged.venues.filter(v=>v.id!==id),edited])for(const s of v.sessions)for(const item of s.blocks){
    if(item?.note||item?.overrides){const entry=deep(item);delete entry.guide;inUse.add(JSON.stringify(entry));}
  }
  merged.activityLibrary=[...catalogue].filter(([key])=>!inUse.has(key)).map(([,entry])=>entry);
  const reset=merged.progressBackup?.[id];
  if(reset&&(edited.sessions.some(s=>s.completedAt)||JSON.stringify(reset.titles)!==JSON.stringify(edited.sessions.map(s=>s.title))))delete merged.progressBackup[id];
  merged.venues[index<0?merged.venues.length:index]=deep(draft.venues.find(v=>v.id===id));
  await S.db.doc('teacher/draft').set({json:JSON.stringify(merged),savedAt});
  if(merged.progressBackup)draft.progressBackup=deep(merged.progressBackup);
  draft.activityLibrary=merged.activityLibrary;S.persisted=merged;S.draft=draft;S.savedAt=savedAt;S.hist=[];
  S.dirty=draft.venues.some(v=>unsaved(v.id));
}
async function saveDraft() {
  const m = $("#tmsg");
  try {
    const at = new Date().toLocaleString("ko-KR");
    await persistVenue(S.draft,edVenue().id,at);
    m.className = "msg good"; m.textContent = "초안을 저장했어요. 수업 내용을 게시해도 학생 접근 상태는 그대로 유지됩니다.";
    $("#sv").textContent = "초안 저장됨 · " + at;
  } catch (e) { m.className = "msg bad"; m.textContent = "저장하지 못했어요. "+e.message; }
}
// 오늘 수업의 한 차시만 반영한다. 다른 차시·날짜·교사용 설정은 보존한다.
async function saveClassPlan(venueId,n,blocks,expected,move) {
  if(!S.owner||!S.db)throw Error('먼저 교육과정 편집·저장에서 GitHub에 연결해 주세요.');
  const next=move?DMClassModel.deferActivity(S.draft,venueId,n,blocks,expected,move.index,move.blocks,move.base):DMClassModel.editSession(S.draft||S.cur,venueId,n,blocks,expected);
  const at=new Date().toLocaleString('ko-KR');
  await persistVenue(next,venueId,at);

  return {draft:next,savedAt:at};
}
async function saveClassCopy(sourceId,id,name,expected){
  if(!S.owner||!S.db)throw Error('먼저 수업관리에서 연결해 주세요.');
  const next=DMClassModel.copyClass(S.draft||S.cur,sourceId,id,name,expected);
  const at=new Date().toLocaleString('ko-KR');
  await persistVenue(next,id,at);

  return {draft:next,savedAt:at,id};
}
async function publishClassPlan(venueId,n,blocks,expected,mode='content') {
  if(!S.owner||!S.db)throw Error('먼저 GitHub에 연결해 주세요.');
  if(mode!=='content'&&mode!=='access')throw Error('게시 작업 종류를 확인해 주세요.');
  let next;
  if(DMClassModel.isTemplate(S.draft?.venues.find(v=>v.id===venueId)) && !(mode==='access'&&S.cur.venues.find(v=>v.id===venueId)?.sessions.some(s=>s.n===Number(n)&&s.open)))throw Error('기본안은 기관·반으로 복사한 뒤 게시해 주세요.');
  if(mode==='content'){
    let draft=deep(S.draft||S.cur);
    if(blocks)draft=DMClassModel.editSession(draft,venueId,n,blocks,expected);
    // 학생 접근 상태는 현재 게시본에서 가져온다. 내용 게시가 차시를 열지 않는다.
    next=DMClassModel.publishVenue(draft,S.cur,venueId);
    const savedAt=new Date().toLocaleString('ko-KR');
    await persistVenue(draft,venueId,savedAt);

  }else{
    // 접근 스위치는 이미 게시된 자료만 대상으로 하며 저장 대기 중인 초안은 내보내지 않는다.
    const live=S.cur.venues.find(v=>v.id===venueId)?.sessions.find(s=>s.n===Number(n));
    if(!live)throw Error('학생 화면의 차시를 찾지 못했어요. 먼저 수업 내용을 게시해 주세요.');
    next=DMClassModel.setLessonOpen(S.cur,venueId,n,live.open!==true);
  }
  // 강사 메모와 마법 주문은 PC 초안에만 남긴다.
  const studentCopy=deep(next);
  for(const venue of studentCopy.venues)for(const session of venue.sessions){
    delete session.spell;delete session.completedAt;
    for(const entry of session.blocks)if(entry&&typeof entry==='object')delete entry.guide;
  }
  let published;
  try{published=await S.db.publish(studentCopy,sha,S.cur);}
  catch(error){if(mode==='content')error.savedDraft=S.draft;throw error;}
  S.cur=published;
  const accessOpen=published.venues.find(v=>v.id===venueId)?.sessions.find(s=>s.n===Number(n))?.open===true;
  const status={at:new Date().toLocaleString('ko-KR'),savedAt:mode==='content'?S.savedAt:(S.pub?.savedAt||'')};
  try{await S.db.doc('teacher/published').set(status);S.pub=status;}
  catch{ return {draft:S.draft,curriculum:published,message:'학생 자료는 게시됐지만 이력 저장에 실패했어요. 실제 학생 화면을 확인해 주세요.'}; }
  return {draft:S.draft,curriculum:published,message:mode==='content'?published.venues.find(v=>v.id===venueId).name+'만 게시했어요. '+n+'차시 학생 접근은 '+(accessOpen?'활성화':'비활성화')+' 상태입니다.':n+'차시 학생 접근을 '+(accessOpen?'활성화':'비활성화')+'했어요. 배포가 끝나면 학생 화면을 새로고침해 확인하세요.'};
}
async function publishDraft() {
  const m = $("#tmsg");
  if (!S.db || !S.db.publish) { m.className = "msg bad"; m.textContent = "GitHub 연결 상태를 확인해 주세요."; return; }
  m.className = "msg"; m.textContent = "수업 내용을 게시하는 중… 학생 접근 상태는 유지합니다.";
  try {
    const v=edVenue(),n=S.edSession;
    const result=await publishClassPlan(v.id,n,null,null,'content');
    route();
    const notice=$("#tmsg");if(notice){notice.className="msg good";notice.textContent=result.message;}
  } catch (e) { m.className = "msg bad"; m.textContent = "게시하지 못했어요. " + e.message; }
}
/* 선생님 · 차시 순서표 한 줄 */
function rowHTML(s, e, i, stOf) {
  const nt = noteOf(e), id = bid(e), b = lessonBlock(e);
  if (!nt && !b) return "";
  if (nt && S.edit && S.edit.n === s.n && S.edit.i === i) {
    return '<form class="orow onote-ed" data-n="' + s.n + '" data-i="' + i + '"><span class="on">' + (i + 1) + '</span><div class="ofields"><input type="text" name="t" value="' + esc(nt.t) + '" aria-label="활동 이름" required><textarea name="d" rows="2" aria-label="설명">' + esc(nt.d || "") + '</textarea></div><span class="oa"><button class="tg on">저장</button><button type="button" class="tg" data-ecancel>취소</button></span></form>';
  }
  const others = sessionsOf(edVenue()).filter((x) => x.n !== s.n);
  const label = nt ? '<span class="chip act">선생님 활동</span> ' + esc(nt.t) : (isRev(e) ? '<span class="chip rev">🔁 복습</span> ' : "") + esc(b.title);
  const cls = nt ? " actrow" : (isRev(e) ? " rev" : "") + (stOf(id) === "done" ? "" : " draft");
  return '<div class="orow bc' + cls + '" draggable="true" data-id="' + esc(id || "") + '" data-from="' + s.n + '" data-i="' + i + '"><span class="on">' + (i + 1) + '</span><span class="ot">' + label + '</span><span class="oa">' +
    '<button class="tg" data-up aria-label="위로" ' + (i === 0 ? "disabled" : "") + '>↑</button><button class="tg" data-dn aria-label="아래로" ' + (i === s.blocks.length - 1 ? "disabled" : "") + ">↓</button>" +
    '<select class="tg" data-to aria-label="다른 차시로 옮기기"><option value="">차시 옮기기</option>' + others.map((x) => '<option value="' + x.n + '">' + x.n + "차시로</option>").join("") + "</select>" +
    (nt ? '<button class="tg" data-edit>고치기</button>' : '<button class="tg' + (isRev(e) ? " on" : "") + '" data-rev aria-pressed="' + isRev(e) + '">복습</button>') +
    '<button class="tg" data-dup>복제</button><button class="tg" data-rm aria-label="빼기">✕</button></span></div>';
}
function slotHTML(s, i) {
  const p = S.pick;
  if (p && p.n === s.n && p.i === i) return pickerHTML(s);
  return '<button class="slot" data-slot="' + s.n + "|" + i + '">+ 여기에 넣기</button>';
}
function pickerHTML(s) {
  const tab = S.pick.tab || "store";
  const tabs = [["store", "블록 창고에서"], ["rev", "지난 차시 복습으로"], ["note", "직접 쓰기"]].map((x) => '<button type="button" class="tg' + (tab === x[0] ? " on" : "") + '" data-ptab="' + x[0] + '">' + x[1] + "</button>").join("");
  let body, ok = true;
  if (tab === "store") {
    body = '<select name="bid" aria-label="넣을 블록">' + ["jump", "escape", "tower"].map((p) => '<optgroup label="' + esc(PROJ[p]) + '">' + S.order.filter((id) => S.blocks[id].project === p).map((id) => '<option value="' + esc(id) + '">' + esc(S.blocks[id].title) + "</option>").join("") + "</optgroup>").join("") + "</select>";
  } else if (tab === "rev") {
    const opts = [];
    sessionsOf(edVenue()).filter((x) => x.n < s.n).forEach((x) => x.blocks.forEach((e) => { const id = bid(e); if (id && S.blocks[id] && !isRev(e)) opts.push('<option value="' + esc(id) + '">' + x.n + "차시 · " + esc(S.blocks[id].title) + "</option>"); }));
    ok = opts.length > 0;
    body = ok ? '<select name="bid" aria-label="복습할 블록">' + opts.join("") + "</select>" : '<span class="small">앞 차시에 넣은 블록이 아직 없어요.</span>';
  } else {
    body = '<input type="text" name="t" placeholder="활동 이름 (예: 친구 맵 구경하기)" aria-label="활동 이름" required><textarea name="d" rows="2" placeholder="아이 화면에 보일 설명 한두 줄 (비워도 돼요)" aria-label="설명"></textarea>';
  }
  return '<form class="picker" data-n="' + s.n + '" data-i="' + S.pick.i + '"><div class="row ptabs">' + tabs + '</div><div class="pbody">' + body + '</div><div class="row"><button class="btn sm" ' + (ok ? "" : "disabled") + '>이 자리에 넣기</button><button type="button" class="btn ghost sm" data-pclose>닫기</button></div></form>';
}
function moveBlock(id, from, idx, to, before) {
  const v = edVenue(), src = from != null ? v.sessions.find((s) => s.n === from) : null, dst = v.sessions.find((s) => s.n === to);
  if (!dst) return;
  pushHist();
  const ent = src ? src.blocks.splice(idx, 1)[0] : id;
  let at = before == null ? dst.blocks.length : before;
  if (src === dst && idx < at) at--;
  dst.blocks.splice(Math.max(0, at), 0, ent);
  S.edSession = to;
  S.pick = null; S.edit = null;
  route();
}

/* ---------- 크게 보기 ---------- */
let BIG = null;
function bigOpen(id) { const b=blockForCurrentPage(id); BIG = { b, i: -1 }; bigDraw(); $("#big").hidden = false; $("#big button").focus(); }
function bigDraw() {
  const { b, i } = BIG, n = b.steps.length, el = $("#big");
  const body = i < 0 ? '<div class="bh">' + esc(b.title) + '</div><div class="bd">' + esc(b.goal || b.sub || "") + "</div>" : '<div class="bn">' + (i + 1) + '</div><div class="bh">' + esc(b.steps[i].t) + '</div><div class="bd">' + esc(b.steps[i].d || "") + "</div>";
  el.innerHTML = '<div class="bt"><span class="jua" style="font-size:22px">' + esc(b.title) + " · " + (i + 1 > 0 ? i + 1 : 0) + " / " + n + '</span><button class="pill" data-bx>닫기</button></div><div class="bs">' + body + '</div><div class="bb"><button class="pill" data-bp ' + (i < 0 ? "disabled" : "") + '>← 이전</button><button class="pill on" data-bn ' + (i >= n - 1 ? "disabled" : "") + ">다음 →</button></div>";
}
function bigMove(d) { if (!BIG) return; BIG.i = Math.max(-1, Math.min(BIG.b.steps.length - 1, BIG.i + d)); bigDraw(); }
function bigClose() { BIG = null; $("#big").hidden = true; }

async function launchLibrary(targetId){
  if(!S.owner||!S.draft||!['#teacher','#teacher-dashboard'].includes(location.hash))return;
  if(document.querySelector('.class-savebar [disabled][data-class="saveplan"]'))return;
  try{
    const {openLibrary}=await import('./lesson-library.js?v=board2');
    openLibrary({draft:deep(S.draft),blocks:S.blocks,id:targetId||edVenue().id,
      async save(v){
        const next=deep(S.draft),i=next.venues.findIndex(x=>x.id===v.id);
        next.venues[i<0?next.venues.length:i]=deep(v);
        await persistVenue(next,v.id,new Date().toLocaleString('ko-KR'));
        S.edVenue=v.id;
        try{localStorage.setItem('dm-class-selected-venue',v.id);}catch{}
        route();
        return deep(S.persisted.activityLibrary);
      }});
  }catch(e){alert(e.message);}
}
async function manageVenue(id,action,name){
  if(!S.owner||!S.db)throw Error('수업관리에서 다시 열어 주세요.');
  const draft=deep(S.draft),held=draft.retired||=[];
  const v=draft.venues.find(x=>x.id===id),stored=held.find(x=>x.venue.id===id);
  if(!(v||stored)||DMClassModel.isTemplate(v||stored.venue))throw Error('기관 반만 관리할 수 있어요.');
  if(S.dirty||S.draft.venues.some(x=>unsaved(x.id)||DMClassroom.pendingPlan(x)))throw Error('편집 중인 활동과 차시를 먼저 저장해 주세요.');
  const live=S.cur.venues.find(x=>x.id===id);
  let next=null;
  if(action==='rename'&&v){
    name=name?.trim();
    if(!name||name.length>80)throw Error('새 이름을 1~80자로 입력해 주세요.');
    if(draft.venues.some(x=>x.id!==id&&x.name===name)||held.some(x=>x.venue.name===name))throw Error('이미 사용 중인 이름이에요.');
    v.name=name;
  }else if(action==='reset'&&v){
    if(live?.sessions.some(s=>s.open))throw Error('열린 수업을 먼저 종료해 주세요.');
    const completed=v.sessions.map(s=>s.completedAt||null);
    if(!completed.some(Boolean))throw Error('초기화할 완료 기록이 없어요.');
    draft.progressBackup||={};draft.progressBackup[id]={completed,titles:v.sessions.map(s=>s.title)};
    for(const s of v.sessions)delete s.completedAt;
  }else if(action==='undoReset'&&v){
    const back=draft.progressBackup?.[id];
    if(!back||v.sessions.some(s=>s.completedAt)||JSON.stringify(back.titles)!==JSON.stringify(v.sessions.map(s=>s.title)))throw Error('진도 또는 차시 구성이 바뀌어 복원할 수 없어요.');
    v.sessions.forEach((s,i)=>{if(back.completed[i])s.completedAt=back.completed[i];});
    delete draft.progressBackup[id];
  }else if((action==='archive'||action==='trash')&&v){
    if(draft.venues.length===1)throw Error('기본안을 하나 이상 남겨 주세요.');
    draft.venues=draft.venues.filter(x=>x.id!==id);
    for(const s of v.sessions)s.open=false;
    held.push({venue:v,state:action,at:new Date().toISOString()});
    if(live){
      next=deep(S.cur);next.venues=next.venues.filter(x=>x.id!==id);
      if(!next.venues.length)throw Error('마지막 게시 반은 먼저 다른 반을 게시한 뒤 보관할 수 있어요.');
    }
  }else if(action==='restore'&&stored&&!v){
    if(draft.venues.some(x=>x.name===stored.venue.name&&DMClassModel.courseId(x)===DMClassModel.courseId(stored.venue)))throw Error('같은 이름의 반이 있습니다. 운영 중인 반의 이름을 먼저 바꿔 주세요.');
    draft.venues.push(stored.venue);held.splice(held.indexOf(stored),1);
  }else if(action==='trash'&&stored?.state==='archive'){
    stored.state='trash';stored.at=new Date().toISOString();
  }else throw Error('반 상태를 다시 확인해 주세요.');
  if(next&&location.hostname==="127.0.0.1"){
    const latest=await fetch('data/curriculum.json',{cache:'no-store'});
    if(!latest.ok||JSON.stringify(await latest.json())!==JSON.stringify(S.cur))throw Error('게시본이 바뀌었어요. 새로고침 후 다시 시도하세요.');
  }
  if(next)S.cur=await S.db.publish(next,sha,S.cur);
  try{await S.db.doc('teacher/draft').set({json:JSON.stringify(draft),savedAt:new Date().toLocaleString('ko-KR')});}
  catch(err){if(next)throw Error('게시 철회는 완료됐지만 PC 보관에 실패했어요. 새로고침 후 다시 시도하세요. '+err.message);throw err;}
  S.draft=draft;S.persisted=deep(draft);S.hist=[];S.dirty=false;
  if(!draft.venues.some(x=>x.id===S.edVenue)){S.edVenue=draft.venues[0].id;S.edSession=1;}
  if(!S.cur.venues.some(x=>x.id===S.venue))S.venue=S.cur.venues[0].id;
  if(location.hash==='#teacher-dashboard')route();
}
async function markProgress(id,n){
  if(!S.owner||unsaved(id))throw Error('이 반의 편집 내용을 먼저 저장해 주세요.');
  const next=deep(S.draft),v=next.venues.find(x=>x.id===id),session=v?.sessions.find(s=>s.n===n);
  if(DMClassroom.pendingPlan(v))throw Error("오늘 수업에서 편집한 활동을 먼저 저장해 주세요.");
  if(!session||DMClassModel.isTemplate(v))throw Error('기관과 차시를 확인해 주세요.');
  if(session.completedAt)delete session.completedAt;else session.completedAt=new Date().toISOString();
  await persistVenue(next,id,new Date().toLocaleString('ko-KR'));return v;
}
function goLesson(id,n){
 S.edVenue=id;S.edSession=n;S.requested=n;S.hist=[];
 try{localStorage.setItem('dm-class-selected-venue',id);}catch{}
 location.hash='teacher';
}
/* ---------- 라우터 ---------- */
function route() {
  if(S.invalidClass)return;
  if (window.DMClassroom) DMClassroom.dispose();
  let h = (location.hash || "#home").slice(1);
  const studentView = new URLSearchParams(location.search).has('student');
  if(studentView && (h.startsWith('teacher')||h.startsWith('screen/')))h='home';
  document.body.dataset.page = h.startsWith('teacher') ? 'teacher' : (h === 'home' || h === '' ? 'home' : (/^(s-|b-)/.test(h) ? 'lesson' : 'other'));
  if (h.startsWith('teacher') && !studentView) S.instructorView = true;
  $('#tbtn').hidden = studentView || !(S.owner || S.instructorView);
  document.body.classList.toggle('class-teacher', h === 'teacher');
  document.body.dataset.course = DMClassModel.courseId(h === "teacher-edit" && S.owner ? edVenue() : venueObj(S.venue));
  const selectedCourse = $('#venue');
  const courseLabel = $('.course-picker-label');
  if (selectedCourse && courseLabel) courseLabel.textContent = selectedCourse.selectedOptions[0]?.textContent || '과정 고르기';
  let html;
  if (h === "home" || h === "") html = renderHome();
  else if (/^s-\d+$/.test(h)) html = renderSession(parseInt(h.slice(2), 10));
  else if (h.indexOf("b-") === 0) { const m = h.slice(2).split("@"); html = renderBlock(m[0], m[1] ? +m[1] : null); }
  else if (h === "cards") html = renderCards();
  else if (h === "check") html = renderCheck();
  else if (h === "help") { location.replace("#check"); return; }
  else if (h === "read") html = renderHelp();
  else if (h === "teacher") html = '<main id="classroom"></main>';
  else if (h === "teacher-dashboard") html = '<div id="org-root"><p class="wrap">바탕화면 수업관리에서 기관별 현황을 불러옵니다.</p></div>';
  else if (h === "teacher-edit") html = renderTeacher();
  else if (h.startsWith('screen/')) html = '<main id="class-screen"></main>';
  else html = notFound();
  $("#app").innerHTML = html;
  if(h==='teacher-dashboard'){
    if(S.owner&&S.draft)DMOverview.mount($('#org-root'),{draft:deep(S.draft),live:S.cur,blocks:S.blocks,dirty:unsaved,manage:manageVenue,pendingPlan:DMClassroom.pendingPlan,go:goLesson,mark:markProgress,copy:saveClassCopy,library:launchLibrary});
    return;
  }
  if (h === 'teacher-edit') $$("[data-editor-panel]").forEach(panel => panel.addEventListener('toggle', () => { if (panel.dataset.editorPanel === 'store') S.storeOpen = panel.open; else S.cardOpen = panel.open; }));
  if (h === 'teacher') { DMClassroom.mount($('#classroom'), { blocks:S.blocks, curriculum:S.cur, draft:S.draft, notes:S.notes, venue:S.venue, requested:S.requested,selectedClass:S.edVenue,selectClass:id=>{if(S.edVenue!==id)S.hist=[];S.edVenue=id;}, owner:S.owner, getSaveStatus:()=>({dirty:unsaved(S.edVenue),savedAt:S.savedAt,publishedAt:S.pub?.savedAt}), openLibrary:launchLibrary,savePlan:saveClassPlan,copyClass:saveClassCopy,publishPlan:publishClassPlan }); S.requested=null;return; }
  if (h.startsWith('screen/')) { DMClassroom.screen($('#class-screen'),h.slice(7)); return; }
  $$(".topnav [data-nav]").forEach((a) => a.classList.toggle("on", a.dataset.nav === h));
  // 비공개 메모는 강사 수업 도구에만 표시한다.
  mountSims();
  mountBuilds();
  if (window.DMCoach) window.DMCoach.mount({ pool: coachPool, copy: copyText });
  if (S.prefill && $("#ta")) { $("#ta").value = S.prefill; S.prefill = null; runCheck(""); }
  mountDemos();
}
function mountBuilds() {
  if (!window.DMBuild) return;
  $$("[data-build]").forEach((el) => {
    const b = blockForCurrentPage(el.dataset.build); if (!b || !b.build) return;
    const lis = Array.from(el.closest(".zone").querySelectorAll(".steps li"));
    lis.forEach((li, i) => { li.tabIndex = 0; li.setAttribute("role", "button"); li.onclick = () => el.go(i); li.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); el.go(i); } }; });
    el._onStep = (k) => lis.forEach((li, i) => { li.classList.toggle("cur", i === k); li.classList.toggle("done", i < k); });
    window.DMBuild.mount(el, b);
  });
}
function mountDemos() {
  if (!window.DMDemo) return;
  $$("[data-demo]").forEach((el) => { const f = window.DMDemo[el.dataset.demo]; if (f) f(el); });
}
function mountSims() {
  if (!window.DMSim) return;
  $$("[data-sim]").forEach((el) => {
    const [id, i] = el.dataset.sim.split(":"),key=simKey(id,i);
    const b = blockForCurrentPage(id); if (!b || !b.codes[+i]) return;
    window.DMSim.mount(el, S.simCode[key] || b.codes[+i].code, { onChange: (c) => { S.simCode[key] = c; } });
  });
}
function drawNote(id) {
  const el = $("#tnote"), n = S.notes[id];
  if (!el) return;
  if (!n) { el.innerHTML = '<div class="note"><h3>선생님 메모</h3><p style="margin:0">이 블록에는 아직 메모가 없어요.</p></div>'; return; }
  const part = (t, a) => a && a.length ? "<h3>" + t + '</h3><ul class="tips">' + a.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>" : "";
  el.innerHTML = '<div class="note">' + part("수업 전 점검", n.check) + part("순회 포인트", n.watch) + (n.qa && n.qa.length ? '<p class="small" style="margin:6px 0 0;color:#5b4300">퀴즈앤 문항 ' + n.qa.length + "개는 차시 화면에서 모아 볼 수 있어요.</p>" : "") + "</div>";
}
function copyText(t, btn, label) {
  const done = () => { if (btn) { const o = btn.textContent; btn.textContent = label || "복사 완료!"; setTimeout(() => (btn.textContent = o), 1500); } };
  const fall = () => { const ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); done(); } catch (e) {} ta.remove(); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done).catch(fall); else fall();
}
function coachPool() {
  const out = [];
  Object.keys(S.blocks).forEach((id) => {
    const b = S.blocks[id], s = sessionOfBlock(id);
    if (!b.codes || !b.codes.length || !s || !isOpen(s) || (!S.preview && statusOf(id) !== "done")) return;
    b.codes.forEach((c, i) => out.push({ key: id + ":" + i, bid: id, n: s.n, title: b.title, name: c.name, code: c.code, goal: b.goal }));
  });
  return out.sort((a, b) => a.n - b.n);
}
function runCheck(id, mode) {
  const r = window.DMCheck.check($("#ta").value, S.cards);
  const one = window.DMCoach ? window.DMCoach.pickOne(r.items) : null;
  if (window.DMCoach) window.DMCoach.after(r, $("#ta").value, id || null, one, mode);
  const ic = { err: "✕", warn: "!", ok: "✓" };
  $("#res").innerHTML = window.DMCoach ? window.DMCoach.resultHTML(r, one, mode) : r.items.map((i) => '<li class="' + i.lv + '"><span class="ic" aria-hidden="true">' + ic[i.lv] + "</span><span>" + (i.line ? "<b>" + i.line + "번째 줄</b> · " : "") + esc(i.msg) + "</span></li>").join("");
  const mine = $("#mysim");
  if (mine && window.DMSim) { if (r.ok && r.frame) { mine.hidden = false; window.DMSim.mount(mine, $("#ta").value, {}); } else { mine.hidden = true; mine.innerHTML = ""; } }
  if (id) { const c = LS.get("dm1:checked", []); if (c.indexOf(id) < 0) { c.push(id); LS.set("dm1:checked", c); $$("[data-copy]").forEach((b) => { b.disabled = false; b.textContent = "코드 복사"; }); } }
}

/* ---------- 이벤트 ---------- */
document.addEventListener("click", async (e) => {
  const t = e.target.closest("button,[data-q]");
  if (!t) return;
  const d = t.dataset;
  if (d.copy) { const [id, i] = d.copy.split(":"); const code=blockForCurrentPage(id)?.codes?.[+i]?.code;if(code!=null)copyText(S.simCode[simKey(id,i)] || code, t); }
  else if (d.skel) copyText(d.skel === "1" ? SKEL1 : SKEL2, t);
  else if ("run" in d) runCheck(d.run, d.mode || "fix");
  else if (d.scopy) { const c = S.scriptMap[d.scopy]; if (c) copyText(c.code, t); }
  else if (d.stry) { const c = S.scriptMap[d.stry]; if (c) { S.prefill = c.code; if (location.hash === "#check") route(); else location.hash = "#check"; } }
  else if (d.ccopy) { const c = S.cards.find((x) => x.id === d.ccopy); if (c) copyText(cardCode(c), t); }
  else if (d.ctry) { const c = S.cards.find((x) => x.id === d.ctry); if (c) { S.prefill = cardCode(c); if (location.hash === "#check") route(); else location.hash = "#check"; } }
  else if (d.basic) { const a = LS.get("dm1:basic", []); a.push(d.basic); LS.set("dm1:basic", a); route(); }
  else if (d.q != null && d.o != null) {
    const box = t.closest(".q"), right = d.o === d.a;
    $$(".opts button", box).forEach((b) => b.classList.remove("right", "wrong"));
    t.classList.add(right ? "right" : "wrong");
    if (!right) { const rb = $$(".opts button", box)[+d.a]; if (rb) rb.classList.add("right"); }
    const w = $(".why", box); w.hidden = false; w.textContent = (right ? "정답! " : "아쉬워요. ") + w.textContent.replace(/^(정답! |아쉬워요\. )/, "");
  }
  else if (d.big) bigOpen(d.big);
  else if ("bx" in d) bigClose();
  else if ("bp" in d) bigMove(-1);
  else if ("bn" in d) bigMove(1);
  else if (d.copyqa) {
    const s = sessionsOf(venueObj(S.venue)).find((x) => x.n === +d.copyqa), lines = [];
    s.blocks.map(bid).filter(Boolean).forEach((id) => ((S.notes[id] && S.notes[id].qa) || []).forEach((q) => lines.push(q.q + "\t" + q.o.join("\t") + "\t정답: " + q.o[q.a])));
    copyText(lines.map((l, i) => i + 1 + ". " + l).join("\n"), t);
  }
  /* 선생님 */
  else if (d.ev) { S.hist=[];S.edVenue = d.ev; S.edSession = 1; route(); }
  else if (d.es) { S.edSession = +d.es; S.pick = null; S.edit = null; route(); }
  else if (d.co) { const k = d.co.lastIndexOf("|"); setCard(d.co.slice(0, k), "on", d.co.slice(k + 1)); }
  else if (d.cgo) {
    const [n, m] = d.cgo.split("|"), v = edVenue(); pushHist(); v.cards = v.cards || {};
    allCards().forEach((c) => { if (cardState(v, c.id).s === +n) { const cur = v.cards[c.id] || {}; cur.on = m; cur.s = +n; v.cards[c.id] = cur; } });
    route();
  }
  else if (d.st) { pushHist(); const v=edVenue(); v.status ||= {}; const cur = v.status[d.st] || S.draft.status[d.st] || S.blocks[d.st].status; v.status[d.st] = cur === "done" ? "draft" : "done"; route(); }
  else if ("adds" in d) { pushHist(); const v = edVenue(), n = v.sessions.reduce((m, s) => Math.max(m, s.n), 0) + 1; v.sessions.push({ n, project: "tower", title: n + "차시", date: null, spell: "", blocks: [] }); S.edSession = n; route(); }
  else if (d.del) {
    if(edVenue().sessions.length===1){alert('마지막 차시는 삭제할 수 없어요.');return;}
    if (t.dataset.sure !== "1") { t.dataset.sure = "1"; t.textContent = "정말 삭제?"; setTimeout(() => { if (t.isConnected) { t.dataset.sure = ""; t.textContent = "삭제"; } }, 3000); return; }
    pushHist(); const v = edVenue(); v.sessions = v.sessions.filter((s) => s.n !== +d.del); v.sessions.sort((a, b) => a.n - b.n).forEach((s, i) => (s.n = i + 1)); S.edSession = Math.min(+d.del, v.sessions.length); route();
  }
  else if (d.slot) { const [n, i] = d.slot.split("|"); S.pick = { n: +n, i: +i, tab: "store" }; S.edit = null; route(); }
  else if (d.ptab) { if (S.pick) { S.pick.tab = d.ptab; route(); } }
  else if ("pclose" in d) { S.pick = null; route(); }
  else if ("ecancel" in d) { S.edit = null; route(); }
  else if ("up" in d || "dn" in d || "rm" in d || "rev" in d || "dup" in d || "edit" in d) {
    const row = t.closest(".orow"); if (!row) return;
    const from = +row.dataset.from, i = +row.dataset.i, ss = edVenue().sessions.find((s) => s.n === from), L = ss.blocks;
    if ("edit" in d) { S.edit = { n: from, i }; S.pick = null; route(); return; }
    pushHist(); S.pick = null; S.edit = null;
    if ("rm" in d) L.splice(i, 1);
    else if ("up" in d) { if (i > 0) L.splice(i - 1, 0, L.splice(i, 1)[0]); }
    else if ("dn" in d) { if (i < L.length - 1) L.splice(i + 1, 0, L.splice(i, 1)[0]); }
    else if ("rev" in d) { const old=L[i],id=bid(old);L[i]={...(typeof old==='object'?old:{id}),id,review:!isRev(old)}; }
    else if ("dup" in d) { const e = L[i]; L.splice(i + 1, 0, noteOf(e) ? deep(e) : {...(typeof e==='object'?deep(e):{id:bid(e)}),review:true}); }
    route();
  }
  else if ("undo" in d) { if (S.hist.length) { const prior=JSON.parse(S.hist.pop());S.draft.venues[S.draft.venues.findIndex(v=>v.id===prior.id)]=prior; S.dirty = true; route(); } }
  else if ("save" in d) saveDraft();
  else if ("publish" in d) publishDraft();
});
document.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  if (f.id === "admin-login") {
    const m = $("#login-msg");
    m.className = "msg"; m.textContent = "GitHub에 연결하는 중…";
    try {
      const db = await window.GitHubAdmin.connect(f.elements.token.value);
      f.elements.token.value = "";
      S.db = db;
      await loadTeacher();
      S.owner = true;
      $("#tbtn").hidden = false;
      route();
    } catch (err) {
      S.db = null; S.owner = false; S.draft = null;
      f.elements.token.value = "";
      m.className = "msg bad"; m.textContent = err.message || "연결하지 못했어요.";
    }
  } else if (f.classList.contains("picker")) {
    const n = +f.dataset.n, i = +f.dataset.i, ss = edVenue().sessions.find((x) => x.n === n), tab = (S.pick && S.pick.tab) || "store";
    let ent = null;
    if (tab === "note") { const tt = f.elements.t.value.trim(); if (tt) ent = { note: { t: tt, d: f.elements.d.value.trim() } }; }
    else if (f.elements.bid && f.elements.bid.value) ent = tab === "rev" ? { id: f.elements.bid.value, review: true } : f.elements.bid.value;
    if (!ent || !ss) return;
    pushHist(); ss.blocks.splice(i, 0, ent); S.pick = null; route();
  } else if (f.classList.contains("onote-ed")) {
    const n = +f.dataset.n, i = +f.dataset.i, ss = edVenue().sessions.find((x) => x.n === n), tt = f.elements.t.value.trim();
    if (!ss || !tt) return;
    pushHist(); ss.blocks[i] = { ...ss.blocks[i],note: window.DMCustom.normalize({...ss.blocks[i].note,t:tt,d:f.elements.d.value.trim()}) }; S.edit = null; route();
  } else if (f.id === "addv") {
    const nm = f.nm.value.trim(); if (!nm) return;
    try{const v=edVenue(),id='class-'+Date.now().toString(36),next=DMClassModel.copyClass(S.draft,v.id,id,nm,JSON.stringify(v));S.hist=[];S.dirty=true;S.draft=next;S.edVenue=id;route();}catch(err){$('#tmsg').textContent=err.message;}
  }
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if(t.id==='venue'&&!t.disabled&&location.hostname==='digital-ieum.github.io'){location.href='?student=1&class='+encodeURIComponent(t.value)+'#home';return;}
  if (t.id === "venue" && !t.disabled) { S.venue = t.value; LS.set("dm1:venue", S.venue); const u=new URL(location.href);u.searchParams.set('class',S.venue);u.hash='home';history.replaceState(null,'',u);route(); }
  else if (t.id === "pv") { S.preview = t.checked; }
  else if (t.dataset.chk) { const a = $$('[data-chk="' + t.dataset.chk + '"]').filter((x) => x.checked).map((x) => +x.value); LS.set("dm1:chk:" + t.dataset.chk, a); }
  else if (t.dataset.f) { const n = +t.closest(".sess").dataset.n, s = edVenue().sessions.find((x) => x.n === n); pushHist(); s[t.dataset.f] = t.value || (t.dataset.f === "date" ? null : ""); $("#sv").textContent = "저장 안 한 변경이 있어요"; }
  else if (t.dataset.cs) { setCard(t.dataset.cs, "s", t.value ? +t.value : null); }
  else if (t.dataset.put) { if (t.value) moveBlock(t.dataset.put, null, 0, +t.value, null); }
  else if ("to" in t.dataset) { const row = t.closest(".orow"); if (row && t.value) moveBlock(null, +row.dataset.from, +row.dataset.i, +t.value, null); }
});
document.addEventListener("keydown", (e) => {
  if (!BIG) return;
  if (e.key === "ArrowRight") bigMove(1); else if (e.key === "ArrowLeft") bigMove(-1); else if (e.key === "Escape") bigClose();
});
let DRAG = null;
document.addEventListener("dragstart", (e) => {
  const c = e.target.closest && e.target.closest(".bc,.sbk"); if (!c) return;
  DRAG = { id: c.dataset.id, from: c.dataset.from ? +c.dataset.from : null, i: c.dataset.i ? +c.dataset.i : 0 };
  try { e.dataTransfer.setData("text/plain", c.dataset.id || "note"); e.dataTransfer.effectAllowed = "move"; } catch (x) {}
});
document.addEventListener("dragover", (e) => { const z = e.target.closest && e.target.closest(".drop"); if (z && DRAG) { e.preventDefault(); z.parentElement.classList.add("over"); } });
document.addEventListener("dragleave", (e) => { const z = e.target.closest && e.target.closest(".drop"); if (z) z.parentElement.classList.remove("over"); });
document.addEventListener("drop", (e) => {
  const z = e.target.closest && e.target.closest(".drop"); if (!z || !DRAG) return;
  e.preventDefault();
  const before = e.target.closest(".bc"), sl = e.target.closest(".slot"), to = +z.dataset.n;
  moveBlock(DRAG.id, DRAG.from, DRAG.i, to, before ? +before.dataset.i : (sl ? +sl.dataset.slot.split("|")[1] : null));
  DRAG = null;
});
window.addEventListener('beforeunload', e => { if (S.dirty) { e.preventDefault(); e.returnValue=''; } });
window.addEventListener("hashchange", () => { bigClose(); route(); window.scrollTo(0, 0); });

/* ---------- 시작 ---------- */
const ONLINE='https://script.google.com/macros/s/AKfycbx8nRxMJAqEqhG3G-vNKgYcZ5So8SkZXDPgrx2XnM9XZJ_0g-o2Wetasor3nlSEzp-Y/exec';
async function start() {
    const query=new URLSearchParams(location.search),id=query.get('class');
    const remote=location.hostname==='digital-ieum.github.io' && query.has('student') && id;
    if(location.hostname==='digital-ieum.github.io'&&!query.has('student')&&location.hash.startsWith('#teacher')){
      location.replace(ONLINE+'?view=teacher');return
    }
    if(remote)$("#app").textContent='오늘 열린 수업을 확인하고 있어요…';
    if(!query.has('student') && location.hostname==='digital-ieum.github.io'){
      const link=document.createElement('a');link.className='pill';link.href=ONLINE+'?view=teacher';link.textContent='강사 로그인';link.target='_blank';link.rel='noopener';document.querySelector('.topnav').append(link);
    }
  try {
    const get = (u) => fetch(remote && u==='data/curriculum.json' ? ONLINE+'?feed=1&class='+encodeURIComponent(id) : u, { cache: "no-store",credentials:'omit',signal:AbortSignal.timeout(25000) }).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
    const [cards, blocks, cur, help] = await Promise.all([get("data/cards.json"), get("data/blocks.json"), get("data/curriculum.json"), get("data/help.json")]);
    if(!remote && location.hostname==='digital-ieum.github.io'){
      for(const v of cur.venues)for(const s of v.sessions)s.open=false;
    }
    if(remote&&!cur.venues.some(v=>v.id===id)){S.invalidClass=true;$('#app').textContent='이 반은 아직 게시되지 않았어요. 선생님께 반 주소를 확인해 주세요.';return;}
    S.cards = cards; cards.forEach((c) => (S.cardMap[c.id] = c));
    blocks.forEach((b) => { S.blocks[b.id] = b; S.order.push(b.id); });
    blocks.forEach((b) => (b.codes || []).forEach((c, i) => { const sc = { kind: "script", id: "s-" + b.id + "-" + i, block: b.id, title: b.title, name: c.name, where: c.where, code: c.code }; S.scripts.push(sc); S.scriptMap[sc.id] = sc; }));
    S.cur = window.DMClassModel.upgradeLesson6(cur).value; S.help = help;
    CARDRE = [];
    cards.forEach((c) => { c.lines.forEach((l) => CARDRE.push({ card: c, re: toRe(l), back: false })); });
    cards.forEach((c) => { (c.back || []).forEach((l) => CARDRE.unshift({ card: c, re: new RegExp("^" + l.replace(/\s+/g, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$"), back: true })); });
    const params=new URLSearchParams(location.search),studentView=params.has('student'),linkedClass=params.get('class');
    const available=studentView?cur.venues.filter(v=>v.sessions.some(s=>s.open===true)):cur.venues;
    const saved=linkedClass||LS.get("dm1:venue",null);
    S.venue=cur.venues.some(v=>v.id===saved)&&(!studentView||linkedClass||available.some(v=>v.id===saved))?saved:(available[0]||cur.venues[0]).id;
    // 학생 선택 메뉴에는 현재 열려 있는 과정·반만 보인다. 닫힌 반 직접 링크는 안내 화면을 유지한다.
    const selectedVenue=cur.venues.find(v=>v.id===S.venue);

    if(studentView&&(!linkedClass||!cur.venues.some(v=>v.id===linkedClass))){
      S.invalidClass=true;document.querySelector('#app').textContent='선생님이 알려 준 반별 주소로 들어와 주세요.';
      document.querySelector('.top').hidden=true;
      return;
    }
    const choices=studentView?[selectedVenue]:available;
    $("#venue").innerHTML = choices.map((v) => '<option value="' + esc(v.id) + '">' + esc(DMClassModel.courseTitle(v)+' · '+v.name)+(v===selectedVenue&&!available.includes(v)?' · 준비 중':'') + "</option>").join("");
    $("#venue").value = S.venue;
    if(studentView&&linkedClass){
      $("#venue").disabled=true;
      let pending=false;
      async function refreshClass(){
        if(document.hidden||pending)return;
        pending=true;
        try{
          const update=await get('data/curriculum.json');
          const latest=update.venues.find(v=>v.id===linkedClass);
          if(JSON.stringify(latest)!==JSON.stringify(selectedVenue))location.reload();
        }catch{}finally{pending=false;}
      }
      setInterval(refreshClass,30000);
      document.addEventListener('visibilitychange',refreshClass);
    }
    route();
  } catch (err) {
    $("#app").innerHTML = '<main class="wrap"><h1>잠깐 문제가 생겼어요</h1><p>새로 고침을 해 보세요. 그래도 안 되면 선생님께 말해요.</p></main>';
    return;
  }
  try {
    if (new URLSearchParams(location.search).has("student")) return;
    if (window.claude && typeof window.claude.use === "function") {
      const user = await window.claude.use("user");
      S.owner = user ? !!(await user.isOwner()) : false;
      if (S.owner) {
        S.db = await window.claude.use("db");
        $("#tbtn").hidden = false;
        if (S.db) { await loadTeacher(); }
        route();
      }
    }
  } catch (e) {}
}
start();
}
