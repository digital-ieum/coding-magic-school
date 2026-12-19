/* 코드 도우미 — 검사기 화면을 돕는 기능 모음
   · 편집기: 줄 번호, Tab 4칸 들여쓰기, Shift+Tab 내어쓰기, Enter 줄 맞춤, Esc 다음 Tab으로 칸 나가기, 글자 크게
   · 선생님 코드와 나란히: 내 코드와 가장 닮은 수업 코드를 찾아 줄마다 비교
   · 바꾸고 싶은 것: 버튼을 누르면 바꿀 숫자를 골라 줌
   · 틀린 줄 찾기 게임: 선생님 코드에 숨긴 실수 한 줄을 찾는 게임
   · 따라 보기: 스튜디오에서 코드를 가져오는 순서
   입력한 코드는 이 화면 안에서만 쓰고 어디에도 보내거나 저장하지 않는다. */
(function () {
  "use strict";
  const esc = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const IND = "    ";
  let ctx = { pool: () => [], copy: () => {} };
  const big = () => { try { return localStorage.getItem("dm1:bigcode") === "1"; } catch (e) { return false; } };
  const setBig = (v) => { try { localStorage.setItem("dm1:bigcode", v ? "1" : "0"); } catch (e) {} };

  /* ================= 편집기 ================= */
  function enhance(ta) {
    if (!ta || ta._ed) return;
    ta._ed = true;
    ta.setAttribute("wrap", "off");
    ta.setAttribute("autocapitalize", "off");
    ta.setAttribute("autocomplete", "off");
    const wrap = document.createElement("div");
    wrap.className = "ed" + (big() ? " big" : "");
    ta.parentNode.insertBefore(wrap, ta);
    wrap.innerHTML = '<div class="ed-bar"><b>내 스크립트</b><span class="ed-keys"><span class="chip">Tab</span> 4칸 들여쓰기 <span class="chip">Shift+Tab</span> 내어쓰기 <span class="chip">Enter</span> 줄 맞춤 <span class="chip">Esc</span> 다음 <span class="chip">Tab</span> 칸 나가기</span><button type="button" class="btn ghost sm" data-edbig aria-pressed="' + big() + '">가 글자 크게</button></div><div class="ed-body"><pre class="ed-gut" aria-hidden="true"></pre></div>';
    $(".ed-body", wrap).appendChild(ta);
    if (!ta.placeholder) ta.placeholder = "스튜디오에서 내가 쓴 코드를 여기에 붙여 넣어요.";
    const gut = $(".ed-gut", wrap);
    let escMode = false;
    ta._marks = {};
    function paint() {
      const n = Math.max(ta.value.split("\n").length, 1);
      let h = "";
      for (let i = 1; i <= n; i++) h += '<span class="' + (ta._marks[i] || "") + '">' + i + "</span>\n";
      gut.innerHTML = h;
      gut.scrollTop = ta.scrollTop;
    }
    ta._paint = paint;
    ta.addEventListener("input", () => { ta._marks = {}; paint(); });
    ta.addEventListener("scroll", () => { gut.scrollTop = ta.scrollTop; });
    ta.addEventListener("blur", () => { escMode = false; wrap.classList.remove("esc"); });
    ta.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { escMode = true; wrap.classList.add("esc"); return; }
      if (e.key === "Tab") {
        if (escMode) { escMode = false; wrap.classList.remove("esc"); return; } // 칸 밖으로
        e.preventDefault();
        e.shiftKey ? outdent(ta) : indent(ta);
        paint();
        return;
      }
      escMode = false; wrap.classList.remove("esc");
      if (e.key === "Enter" && !e.isComposing && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        const v = ta.value, s = ta.selectionStart, ls = v.lastIndexOf("\n", s - 1) + 1;
        const line = v.slice(ls, s), lead = (line.match(/^[ \t]*/) || [""])[0];
        const t = line.trim();
        const more = /\b(then|do)$/.test(t) || /^(local\s+)?function\b.*\)$/.test(t) ? IND : "";
        insert(ta, "\n" + lead + more);
        paint();
      }
    });
    wrap.addEventListener("click", (e) => {
      const b = e.target.closest("[data-edbig]");
      if (!b) return;
      const on = !wrap.classList.contains("big");
      $$(".ed").forEach((w) => w.classList.toggle("big", on));
      $$("[data-edbig]").forEach((x) => x.setAttribute("aria-pressed", String(on)));
      setBig(on);
    });
    paint();
  }
  function insert(ta, txt) {
    const s = ta.selectionStart, e = ta.selectionEnd;
    ta.focus();
    let ok = false;
    try { ok = document.execCommand("insertText", false, txt); } catch (x) {}
    if (!ok) { ta.value = ta.value.slice(0, s) + txt + ta.value.slice(e); ta.selectionStart = ta.selectionEnd = s + txt.length; }
  }
  function lineSpan(ta) {
    const v = ta.value, s = ta.selectionStart, e = ta.selectionEnd;
    const a = v.lastIndexOf("\n", s - 1) + 1;
    let b = v.indexOf("\n", e > s && v[e - 1] === "\n" ? e - 1 : e); if (b < 0) b = v.length;
    return { a, b, s, e };
  }
  function replaceRange(ta, a, b, txt, selA, selB) {
    ta.focus();
    ta.setSelectionRange(a, b);
    let ok = false;
    try { ok = document.execCommand("insertText", false, txt); } catch (x) {}
    if (!ok) ta.value = ta.value.slice(0, a) + txt + ta.value.slice(b);
    ta.setSelectionRange(selA, selB);
  }
  function indent(ta) {
    const { a, b, s, e } = lineSpan(ta);
    if (s === e || ta.value.slice(s, e).indexOf("\n") < 0) { insert(ta, IND); return; }
    const lines = ta.value.slice(a, b).split("\n");
    const out = lines.map((l) => IND + l).join("\n");
    replaceRange(ta, a, b, out, s + IND.length, e + IND.length * lines.length);
  }
  function outdent(ta) {
    const { a, b, s, e } = lineSpan(ta);
    const lines = ta.value.slice(a, b).split("\n");
    let first = 0, total = 0;
    const out = lines.map((l, i) => { const m = l.match(/^( {1,4}|\t)/); const k = m ? m[0].length : 0; if (i === 0) first = k; total += k; return l.slice(k); }).join("\n");
    if (!total) return;
    replaceRange(ta, a, b, out, Math.max(a, s - first), Math.max(a, e - total));
  }
  function selectLine(ta, no, pick) {
    const L = ta.value.split("\n");
    let pos = 0;
    for (let i = 0; i < no - 1 && i < L.length; i++) pos += L[i].length + 1;
    const line = L[no - 1] || "";
    let a = pos + (line.match(/^\s*/) || [""])[0].length, b = pos + line.length;
    if (pick) { const m = pick.exec(line); if (m) { a = pos + m.index + m[0].lastIndexOf(m[1]); b = a + m[1].length; } }
    ta.focus();
    ta.setSelectionRange(a, b);
    const lh = parseFloat(getComputedStyle(ta).lineHeight) || 26;
    ta.scrollTop = Math.max(0, (no - 3) * lh);
  }
  function mark(ta, marks) { if (!ta || !ta._paint) return; ta._marks = marks || {}; ta._paint(); }

  /* ================= 비교 ================= */
  const nz = (s) => s.replace(/\s+/g, "");
  const norm = (s) => nz(s).replace(/-?\d+(\.\d+)?/g, "#").replace(/\b(true|false)\b/g, "B");
  const linesOf = (code) => code.replace(/\r/g, "").split("\n").map((r, i) => ({ no: i + 1, raw: r, t: r.trim() })).filter((x) => x.t && !/^--/.test(x.t));
  function lev(a, b) {
    if (a === b) return 0;
    const m = a.length, n = b.length; if (!m || !n) return m || n;
    let p = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) { const q = [i]; for (let j = 1; j <= n; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; }
    return p[n];
  }
  const simil = (a, b) => 1 - lev(a, b) / Math.max(a.length, b.length, 1);
  function align(T, M) {
    const n = T.length, m = M.length, S = [], B = [];
    for (let i = 0; i <= n; i++) { S.push(new Array(m + 1).fill(0)); B.push(new Array(m + 1).fill(0)); }
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
      let best = S[i + 1][j], how = 1;
      if (S[i][j + 1] > best) { best = S[i][j + 1]; how = 2; }
      const a = norm(T[i].t), b = norm(M[j].t);
      const sc = a === b ? 3 : simil(a.toLowerCase(), b.toLowerCase()) >= 0.6 ? 1.5 : simil(a, b) >= 0.5 ? 1 : -1;
      if (sc > 0 && S[i + 1][j + 1] + sc >= best) { best = S[i + 1][j + 1] + sc; how = 3; }
      S[i][j] = best; B[i][j] = how;
    }
    const rows = []; let i = 0, j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && B[i][j] === 3) { rows.push(cmp(T[i], M[j])); i++; j++; }
      else if (j < m && (i >= n || B[i][j] === 2)) { rows.push({ k: "extra", m: M[j] }); j++; }
      else { rows.push({ k: "miss", t: T[i] }); i++; }
    }
    return { rows, score: S[0][0] / (3 * Math.max(n, m, 1)) };
  }
  function cmp(t, m) {
    if (nz(t.t) === nz(m.t)) return { k: "same", t, m };
    if (norm(t.t) === norm(m.t)) return { k: "num", t, m };
    let why = "글자가 달라요";
    if (nz(t.t).toLowerCase() === nz(m.t).toLowerCase()) why = "대문자·소문자가 달라요";
    else if (/[ㄱ-ㆎ가-힣]/.test(m.t)) why = "한글이 섞였어요 · 한/영 키";
    else if (nz(t.t).replace(/[.,:]/g, "") === nz(m.t).replace(/[.,:]/g, "")) why = "점(.) · 콜론(:) · 쉼표(,)가 달라요";
    else if (nz(t.t).replace(/[()"]/g, "") === nz(m.t).replace(/[()"]/g, "")) why = "괄호 ( ) 나 따옴표 \" 가 달라요";
    else if (nz(m.t).length < nz(t.t).length) why = "빠진 글자가 있어요";
    return { k: "diff", t, m, why };
  }
  // 처음 달라지는 글자 표시 (공백은 무시하고 비교)
  function markFirst(mine, teacher) {
    const a = mine, b = teacher.trim();
    let i = 0, j = 0;
    const lead = (a.match(/^\s*/) || [""])[0].length; i = lead;
    while (i < a.length && j < b.length) {
      if (a[i] === " " && b[j] !== " ") { i++; continue; }
      if (b[j] === " " && a[i] !== " ") { j++; continue; }
      if (a[i] !== b[j]) break;
      i++; j++;
    }
    if (i >= a.length && j >= b.length) return esc(a);
    if (i >= a.length) return esc(a) + '<mark class="gap" title="여기 뒤에 빠진 것">▯</mark>';
    return esc(a.slice(0, i)) + "<mark>" + esc(a[i]) + "</mark>" + esc(a.slice(i + 1));
  }
  function bestMatch(code, pool) {
    const M = linesOf(code);
    let best = null;
    pool.forEach((p) => {
      const r = align(linesOf(p.code), M);
      if (!best || r.score > best.score) best = { p, score: r.score };
    });
    return best;
  }
  function diffHTML(p, code) {
    const T = linesOf(p.code), M = linesOf(code);
    const { rows } = align(T, M);
    const bad = rows.filter((r) => r.k === "diff" || r.k === "miss").length, extra = rows.filter((r) => r.k === "extra").length, nums = rows.filter((r) => r.k === "num").length;
    const head = bad ? '<p class="dv-sum bad">다른 줄 <b>' + bad + "개</b>를 찾았어요. 빨간 줄을 누르면 내 코드의 그 줄로 가요.</p>"
      : '<p class="dv-sum good">선생님 코드와 모양이 같아요!' + (nums ? " 숫자 " + nums + "곳은 내가 바꾼 거예요 👍" : "") + (extra ? " (선생님 코드에 없는 줄 " + extra + "개)" : "") + "</p>";
    const cell = (x, cls) => x ? '<span class="dv-no">' + x.no + '</span><code class="' + (cls || "") + '">' : '<span class="dv-no"></span><code class="empty">';
    const body = rows.map((r) => {
      if (r.k === "same") return '<div class="dv-r same">' + cell(r.t) + esc(r.t.raw) + "</code>" + cell(r.m) + esc(r.m.raw) + '</code><span class="dv-why">✓</span></div>';
      if (r.k === "num") return '<div class="dv-r num" data-go="' + r.m.no + '">' + cell(r.t) + esc(r.t.raw) + "</code>" + cell(r.m) + esc(r.m.raw) + '</code><span class="dv-why">숫자만 바꿨어요 👍</span></div>';
      if (r.k === "diff") return '<div class="dv-r diff" data-go="' + r.m.no + '" role="button" tabindex="0">' + cell(r.t) + esc(r.t.raw) + "</code>" + cell(r.m) + markFirst(r.m.raw, r.t.raw) + '</code><span class="dv-why">' + esc(r.why) + "</span></div>";
      if (r.k === "miss") return '<div class="dv-r miss">' + cell(r.t) + esc(r.t.raw) + "</code>" + cell(null) + '</code><span class="dv-why">이 줄이 빠졌어요</span></div>';
      return '<div class="dv-r extra" data-go="' + r.m.no + '" role="button" tabindex="0">' + cell(null) + "</code>" + cell(r.m) + esc(r.m.raw) + '</code><span class="dv-why">선생님 코드에 없는 줄</span></div>';
    }).join("");
    return head + '<div class="dv"><div class="dv-h"><span>선생님 코드</span><span>내 코드</span></div>' + body + "</div>";
  }

  /* ================= 바꾸고 싶은 것 ================= */
  const N = "(-?\\d+(?:\\.\\d+)?)";
  const WANT = [
    [/WalkSpeed\s*=\s*(-?\d+(?:\.\d+)?)/, "🏃 더 빠르게 · 느리게", "기본 걷는 속도는 16이에요. 숫자가 클수록 빨라요."],
    [/JumpPower\s*=\s*(-?\d+(?:\.\d+)?)/, "🦘 더 높이 뛰기", "기본 점프 힘은 50이에요. 숫자가 클수록 높이 뛰어요."],
    [/wait\(\s*(\d+(?:\.\d+)?)\s*\)/, "⏳ 더 오래 · 짧게", "괄호 안 숫자만큼(초) 기다려요."],
    [/TextTransparency\s*=\s*(-?\d+(?:\.\d+)?)/, "👁 글씨 보이기 · 숨기기", "0이면 보이고 1이면 숨어요."],
    [/(?:^|[^t])Transparency\s*=\s*(-?\d+(?:\.\d+)?)/, "👻 더 투명하게 · 진하게", "0은 다 보임, 1은 안 보임. 0.5는 반쯤!"],
    [/CanCollide\s*=\s*(true|false)/, "🚪 통과 · 막기", "false면 통과하고 true면 막혀요."],
    [/ScaleTo\(\s*(\d+(?:\.\d+)?)\s*\)/, "📏 더 크게 · 작게", "1이 원래 크기예요. 1보다 크면 커지고 작으면 작아져요."],
    [/HeadScale\.Value\s*=\s*(\d+(?:\.\d+)?)/, "🗿 머리 크기", "1이 원래 크기예요."],
    [/BodyHeightScale\.Value\s*=\s*(\d+(?:\.\d+)?)/, "📐 키 크기", "1이 원래 키예요."],
    [/Health\s*-\s*(\d+(?:\.\d+)?)/, "💔 덜 · 더 아프게", "빼는 숫자가 클수록 많이 깎여요."],
    [/Vector3\.new\(\s*-?\d+(?:\.\d+)?\s*,\s*(-?\d+(?:\.\d+)?)/, "📍 도착 높이", "가운데 숫자가 높이예요. 도착 파트 높이 + 5."],
    [/TargetPosition\s*=\s*(-?\d+(?:\.\d+)?)/, "🛗 엘리베이터 높이", "올라갈 높이와 내려올 높이 두 줄이 있어요."],
    [/local\s+speed\s*=\s*(-?\d+(?:\.\d+)?)/, "🌀 도는 속도", "숫자가 클수록 빨리 돌아요. −를 붙이면 반대로."],
    [/OffsetStuds[UV]\s*=\s*\S+\s*[+-]\s*(\d+(?:\.\d+)?)/, "➡ 무늬 흐르는 속도", "더하는 숫자가 클수록 빨리 흘러요."]
  ];
  function wantsFor(code) {
    const out = [];
    code.replace(/\r/g, "").split("\n").forEach((raw, i) => {
      if (/^\s*--/.test(raw)) return;
      for (const w of WANT) { const m = w[0].exec(raw); if (m) { out.push({ no: i + 1, label: w[1], tip: w[2], val: m[1], re: w[0] }); break; } }
    });
    return out;
  }

  /* ================= 오타 사냥 ================= */
  const KO = { q: "ㅂ", w: "ㅈ", e: "ㄷ", r: "ㄱ", t: "ㅅ", y: "ㅛ", u: "ㅕ", i: "ㅑ", o: "ㅐ", p: "ㅔ", a: "ㅁ", s: "ㄴ", d: "ㅇ", f: "ㄹ", g: "ㅎ", h: "ㅗ", j: "ㅓ", k: "ㅏ", l: "ㅣ", z: "ㅋ", x: "ㅌ", c: "ㅊ", v: "ㅍ", b: "ㅠ", n: "ㅜ", m: "ㅡ" };
  const MUT = [
    { re: /script\.Parent/, to: "script.parent", why: "Parent는 P가 대문자예요." },
    { re: /FindFirstChild\("Humanoid"\)/, to: 'FindFirstChild("humanoid")', why: "따옴표 안 Humanoid는 H가 대문자예요." },
    { re: /if humanoid then/, to: "if humanoid", why: "if 줄 끝에는 then이 있어야 해요." },
    { re: /script\.Parent\.Touched/, to: "script,Parent.Touched", why: "script 다음은 쉼표(,)가 아니라 점(.)이에요." },
    { re: /:Connect\(/, to: ".Connect(", why: "Connect 앞은 점이 아니라 콜론( : )이에요." },
    { re: /Connect\((\w+)\)$/, to: "Connect($1", why: "괄호를 열었으면 닫아야 해요: ( 와 )" },
    { re: /wait\((\d+(?:\.\d+)?)\)/, to: "wait $1", why: "wait 뒤에는 괄호가 있어야 해요: wait(5)" },
    { re: /local function/, to: "local fuction", why: "function 철자가 틀렸어요 (n이 빠짐)." },
    { re: /\bfalse\b/, to: "flase", why: "false 철자가 틀렸어요." },
    { re: /\btrue\b/, to: "ture", why: "true 철자가 틀렸어요." },
    { re: /^(\s*)end$/m, to: "$1End", why: "end는 모두 소문자예요." },
    { re: /\bwhile true do\b/, to: "while true", why: "while 줄 끝에는 do가 있어야 해요." },
    { re: /\b(if)\b/, ko: true, why: "한글 자판으로 쳤어요. 한/영 키를 누르고 if." },
    { re: /\b(wait)\b/, ko: true, why: "한글 자판으로 쳤어요. 한/영 키를 누르고 wait." },
    { re: /WalkSpeed/, to: "Walkspeed", why: "WalkSpeed는 S도 대문자예요." },
    { re: /Transparency/, to: "Transparancy", why: "Transparency 철자: …ren…이에요." }
  ];
  const toKo = (w) => w.split("").map((c) => KO[c] || c).join("");
  function makeRiddle(pool) {
    for (let tries = 0; tries < 60; tries++) {
      const p = pool[Math.floor(Math.random() * pool.length)];
      const lines = p.code.split("\n");
      const mut = MUT[Math.floor(Math.random() * MUT.length)];
      const cand = lines.map((l, i) => i).filter((i) => mut.re.test(lines[i]) && !/^\s*--/.test(lines[i]));
      if (!cand.length) continue;
      const i = cand[Math.floor(Math.random() * cand.length)];
      const fixed = lines[i];
      const broken = mut.ko ? fixed.replace(mut.re, (m) => toKo(m)) : fixed.replace(mut.re, mut.to);
      if (broken === fixed) continue;
      const out = lines.slice(); out[i] = broken;
      return { p, lines: out, at: i, fixed, why: mut.why };
    }
    return null;
  }

  /* ================= 화면 ================= */
  // 검사 버튼 두 갈래: 실행이 안 될 때 / 바꾸고 싶을 때
  function RUN2(id) {
    return '<button class="btn" data-run="' + esc(id) + '" data-mode="fix">🔧 실행이 안 돼요</button><button class="btn ghost" data-run="' + esc(id) + '" data-mode="change">🎨 실행은 돼요. 바꾸고 싶어요</button>';
  }
  function page(skel, more) {
    return '<main class="wrap"><h1>코드 검사기</h1>' +
      '<div class="tabs" role="tablist"><button class="tab on" role="tab" aria-selected="true" data-ctab="mine">내 코드 검사</button><button class="tab" role="tab" aria-selected="false" data-ctab="hunt">🎯 틀린 줄 찾기 게임</button></div>' +
      '<section id="ct-mine">' +
      '<details class="follow card"><summary>▶ 따라 보기 · 스튜디오에서 내 코드 가져오기</summary><div id="follow"></div></details>' +
      '<p class="small">먼저 스튜디오에서 실행해 봐요. 도움이 필요하면 내 코드를 붙여 넣고, 아래 두 버튼 중 하나를 눌러요.</p>' +
      '<textarea id="ta" spellcheck="false" aria-label="검사할 코드"></textarea>' +
      '<div class="row" style="margin-top:10px">' + RUN2("") + '<button class="btn ghost sm" data-mycopy>고친 코드 복사</button>' + skel + "</div>" +
      '<ul class="res" id="res"></ul>' +
      '<div id="want" class="sec" hidden></div>' +
      '<div id="cmp" class="sec" hidden></div>' +
      '<div id="mysim" class="simbox" hidden></div>' +
      '<p class="small sec">입력한 코드는 이 화면 안에서만 검사하고 어디에도 보내거나 저장하지 않아요. 검사기에서 고쳤다면 스튜디오에도 똑같이 고쳐요. [고친 코드 복사] → 스튜디오 코드 창에서 Ctrl + A → Ctrl + V.</p>' + (more || "") + '</section>' +
      '<section id="ct-hunt" hidden></section></main>';
  }

  /* --- 따라 보기 --- */
  const FOLLOW = [
    { t: "Script 열기", d: "스튜디오 탐색기에서 내가 코드를 쓴 Script를 더블클릭해요.", k: [] },
    { t: "코드 창 클릭", d: "열린 코드 창 아무 곳이나 한 번 클릭해요.", k: [] },
    { t: "모두 선택", d: "Ctrl을 누른 채 A. 코드가 전부 파랗게 칠해져요.", k: ["Ctrl", "A"] },
    { t: "복사", d: "Ctrl을 누른 채 C. 화면은 그대로지만 복사됐어요.", k: ["Ctrl", "C"] },
    { t: "붙여 넣기", d: "이 검사기의 「내 스크립트」 칸을 클릭하고 Ctrl + V. → [실행이 안 돼요] 또는 [바꾸고 싶어요]!", k: ["Ctrl", "V"] }
  ];
  function mountFollow(el) {
    const code = ["local function touchPart(hit)", "    local humanoid = …", "    if humanoid then", "        humanoid.WalkSpeed = 32", "…"];
    el.innerHTML = '<div class="fw"><div class="fw-stage"><div class="fw-ex"><span>탐색기</span><i>Workspace</i><i class="sub">발판</i><i class="sub2 scr">📜 Script</i></div><div class="fw-code"><div class="fw-tab">Script</div>' + code.map((c) => "<div class=\"fw-l\">" + esc(c) + "</div>").join("") + '</div><div class="fw-mine"><div class="fw-tab">내 스크립트 (검사기)</div><div class="fw-paste">' + code.map((c) => "<div>" + esc(c) + "</div>").join("") + '</div></div><div class="fw-cur" aria-hidden="true">🖱</div><div class="fw-keys"></div></div>' +
      '<ol class="steps fw-steps">' + FOLLOW.map((s) => "<li><span><b>" + esc(s.t) + "</b>" + esc(s.d) + "</span></li>").join("") + '</ol><div class="row"><button class="btn sm" data-fw="play">▶ 처음부터</button><button class="btn ghost sm" data-fw="next">다음 ▶</button></div></div>';
    const fw = $(".fw", el), lis = $$(".fw-steps li", el);
    let i = -1, timer = 0;
    function go(k) {
      i = k;
      fw.dataset.s = String(k);
      lis.forEach((li, j) => { li.classList.toggle("cur", j === k); li.classList.toggle("done", j < k); });
      $(".fw-keys", fw).innerHTML = (FOLLOW[k] ? FOLLOW[k].k : []).map((x, j) => '<span class="key" style="--d:' + j * 0.35 + 's">' + x + "</span>").join('<span class="plus">+</span>');
    }
    function play() { clearInterval(timer); go(0); timer = setInterval(() => { if (i >= FOLLOW.length - 1) { clearInterval(timer); return; } go(i + 1); }, 2200); }
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-fw]"); if (b) { if (b.dataset.fw === "play") play(); else { clearInterval(timer); go((i + 1) % FOLLOW.length); } return; }
      const li = e.target.closest(".fw-steps li"); if (li) { clearInterval(timer); go(lis.indexOf(li)); }
    });
    go(0);
  }

  /* --- 오타 사냥 --- */
  let H = null;
  function huntIntro() {
    const el = $("#ct-hunt"); if (!el) return;
    el.classList.remove("solved");
    el.innerHTML = '<div class="card hunt-intro"><h2>🎯 틀린 줄 찾기 게임</h2>' +
      '<p>선생님 코드에 <b>실수 하나</b>를 몰래 숨겨 놨어요. 어느 줄이 틀렸는지 찾아서 그 줄을 눌러요.</p>' +
      '<div class="hunt-ex"><div><span class="small">이렇게 숨어 있어요</span><code>script.<mark>p</mark>arent.Touched:Connect(touchPart)</code></div><div><span class="small">맞는 줄</span><code>script.Parent.Touched:Connect(touchPart)</code></div></div>' +
      '<ul class="tips"><li>모두 <b>5문제</b>, 맞히면 ⭐ 하나</li><li>틀려도 한 번 더 기회가 있어요</li><li>대문자, 점(.), 괄호 ( ), 철자를 잘 봐요</li></ul>' +
      '<button class="btn" data-hunt="go">게임 시작 ▶</button></div>';
  }
  function huntStart() {
    const pool = ctx.pool();
    H = { pool, round: 0, score: 0, total: 5, cur: null, tries: 0 };
    huntNext();
  }
  function huntNext() {
    const el = $("#ct-hunt"); if (!el) return;
    if (!H.pool.length) { el.innerHTML = '<p class="card">아직 열린 수업 코드가 없어요. 주문을 넣어 차시를 열면 그 차시 코드로 게임을 해요.</p>'; return; }
    if (H.round >= H.total) {
      const st = "⭐".repeat(H.score) + "☆".repeat(H.total - H.score);
      el.innerHTML = '<div class="card hunt-end"><p class="hunt-stars">' + st + '</p><h2>' + H.score + " / " + H.total + "</h2><p>" + (H.score === H.total ? "틀린 줄 찾기 박사! 이제 내 코드도 이렇게 찾아요." : H.score >= 3 ? "잘했어요! 틀린 문제의 설명을 다시 읽어 봐요." : "괜찮아요. 한 번 더 하면 눈이 빨라져요.") + '</p><button class="btn" data-hunt="again">다시 하기</button></div>';
      return;
    }
    H.cur = makeRiddle(H.pool); H.tries = 0;
    if (!H.cur) { el.innerHTML = '<p class="card">문제를 만들 코드가 부족해요.</p>'; return; }
    const r = H.cur;
    el.innerHTML = '<div class="hunt-top"><span class="chip">문제 ' + (H.round + 1) + " / " + H.total + '</span><span class="chip">⭐ ' + H.score + '</span><span class="small">' + r.p.n + "차시 · " + esc(r.p.name) + '</span></div>' +
      '<p class="hunt-q">이 코드에는 <b>틀린 줄이 딱 하나</b> 있어요. 그 줄을 찾아 눌러요!</p>' +
      '<div class="hunt-code">' + r.lines.map((l, i) => '<button type="button" class="hl" data-hl="' + i + '"><span class="no">' + (i + 1) + "</span><code>" + (esc(l) || " ") + "</code></button>").join("") + "</div>" +
      '<div id="hunt-say" class="hunt-say" aria-live="polite"></div>';
  }
  function huntPick(i) {
    const r = H.cur, el = $("#ct-hunt"), say = $("#hunt-say", el);
    const btn = $('[data-hl="' + i + '"]', el);
    if (!r || el.classList.contains("solved")) return;
    if (i !== r.at) {
      H.tries++;
      btn.classList.add("no"); setTimeout(() => btn.classList.remove("no"), 500);
      if (H.tries < 2) { say.innerHTML = "<p>그 줄은 괜찮아요. 다시 찾아봐요! 대문자, 점(.), 괄호, 철자를 살펴요.</p>"; return; }
    } else H.score++;
    el.classList.add("solved");
    const right = $('[data-hl="' + r.at + '"]', el); right.classList.add("yes");
    say.innerHTML = "<p><b>" + (i === r.at ? "찾았다! " : "정답은 " + (r.at + 1) + "번째 줄이에요. ") + "</b>" + esc(r.why) + '</p><div class="hunt-fix"><span>틀린 줄</span><code>' + markFirst(r.lines[r.at].trim(), r.fixed) + '</code><span>고친 줄</span><code>' + esc(r.fixed.trim()) + '</code></div><button class="btn sm" data-hunt="next">' + (H.round + 1 >= H.total ? "결과 보기" : "다음 문제 ▶") + "</button>";
  }

  /* ================= 한 번에 한 곳 ================= */
  // 오류(err)가 있으면 오류 중에서, 없으면 확인할 점(warn) 중에서 가장 위쪽 줄 하나만 고른다.
  function pickOne(items) {
    const top = (a) => a.filter((i) => i.line).sort((x, y) => x.line - y.line)[0] || a[0];
    const errs = items.filter((i) => i.lv === "err"), warns = items.filter((i) => i.lv === "warn");
    return errs.length ? top(errs) : warns.length ? top(warns) : null;
  }
  const LOOP = '<div class="loop"><p class="small">스튜디오에서 고친 뒤 실행해 보니 어때요?</p><div class="row"><button type="button" class="btn sm" data-loop="ran">실행됐어요</button><button type="button" class="btn ghost sm" data-loop="still">아직 안 돼요</button></div><p class="loop-say" aria-live="polite"></p></div>';
  function resultHTML(r, one, mode) {
    const ic = { err: "✕", warn: "!", ok: "✓" };
    const li = (i) => '<li class="' + i.lv + '"><span class="ic" aria-hidden="true">' + ic[i.lv] + "</span><span>" + (i.line ? "<b>" + i.line + "번째 줄</b> · " : "") + esc(i.msg) + "</span></li>";
    if (!one) {
      const oks = r.items.filter((i) => i.lv === "ok").map(li).join("");
      if (mode === "change") return oks + '<li class="one ok"><h3>고칠 곳은 없어요. 이제 바꿔 봐요!</h3><p class="small">아래 「무엇을 바꾸고 싶나요?」에서 바꿀 것을 골라요.</p></li>';
      return oks + '<li class="one ok"><span class="chip">한 번에 한 곳</span><h3>검사기에서는 고칠 곳을 못 찾았어요</h3><p class="one-msg">스튜디오에서 Play를 눌러 실행해 봐요.</p>' + LOOP + "</li>";
    }
    const rest = r.items.filter((i) => i !== one && i.lv !== "ok");
    const head = mode === "change" && one.lv === "err" ? "바꾸기 전에 먼저 고칠 곳이 있어요" : one.lv === "err" ? "여기만 고쳐요" : "여기를 한 번 살펴봐요";
    return '<li class="one ' + one.lv + '"><span class="chip">한 번에 한 곳</span><h3>' + head + '</h3><p class="one-msg">' + (one.line ? "<b>" + one.line + "번째 줄</b> · " : "") + esc(one.msg) + '</p><p class="small">왼쪽 줄 번호에 색이 칠해진 줄이에요. 스튜디오에서도 이 한 곳만 고쳐요.</p>' + LOOP + "</li>" +
      (rest.length ? '<li class="rest"><details class="more"><summary>다른 안내 ' + rest.length + '개 더 보기</summary><p class="small">위의 한 곳을 고치면 함께 사라지는 안내도 있어요. 먼저 위부터!</p><ul class="res">' + rest.map(li).join("") + "</ul></details></li>" : "");
  }

  /* ================= 연결 ================= */
  function mount(opt) {
    ctx = Object.assign(ctx, opt || {});
    $$("#ta").forEach(enhance);
    const f = $("#follow"); if (f && !f._m) { f._m = true; mountFollow(f); }
  }
  function after(r, code, onlyId, one, mode) {
    const ta = $("#ta"); if (!ta) return;
    const marks = {};
    if (one) { if (one.line) marks[one.line] = one.lv === "err" ? "err" : "warn"; }
    else r.items.forEach((i) => { if (i.line) marks[i.line] = i.lv === "err" ? "err" : marks[i.line] || "warn"; });
    mark(ta, marks);
    const hasErr = r.items.some((i) => i.lv === "err");
    // 바꾸고 싶은 것
    const want = $("#want");
    if (want) {
      const W = r.frame && !hasErr ? wantsFor(code) : [];
      want.hidden = !W.length;
      want.innerHTML = W.length ? '<h2>무엇을 바꾸고 싶나요?</h2><p class="small">버튼을 누르면 내 코드에서 바꿀 숫자를 골라 줘요. 그대로 새 숫자를 치면 바뀌어요.</p><div class="row">' + W.map((w, k) => '<button class="btn ghost sm" data-want="' + k + '">' + esc(w.label) + ' <small class="small">' + w.no + "번째 줄</small></button>").join("") + '</div><p class="want-tip" id="wtip" aria-live="polite"></p>' : "";
      want._W = W;
      if (mode === "change" && !hasErr && W.length) setTimeout(() => want.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    }
    // 선생님 코드와 나란히
    const box = $("#cmp");
    if (!box) return;
    let pool = ctx.pool();
    if (onlyId) pool = pool.filter((p) => p.bid === onlyId);
    box._pool = pool; box._code = code;
    if (!pool.length || !linesOf(code).length) { box.hidden = true; return; }
    const best = bestMatch(code, pool);
    if (!best || best.score < 0.25) {
      box.hidden = false;
      box.innerHTML = '<details class="more"' + (hasErr ? "" : " open") + '><summary>선생님 코드와 나란히 보기</summary><p class="small">비슷한 수업 코드를 못 찾았어요. 아래에서 골라 봐요.</p>' + picker(pool, null) + '<div id="dvw"></div></details>';
      return;
    }
    box.hidden = false;
    box.innerHTML = '<details class="more"' + (hasErr ? "" : " open") + '><summary>선생님 코드와 나란히 보기</summary><p class="small">이 코드와 닮았어요: <b>' + esc(best.p.name) + "</b> (" + best.p.n + "차시 " + esc(best.p.title) + ")" + (best.p.goal ? " — " + esc(best.p.goal) : "") + "</p>" + picker(pool, best.p.key) + '<div id="dvw">' + diffHTML(best.p, code) + "</div></details>";
  }
  function picker(pool, key) {
    if (pool.length < 2) return "";
    return '<label class="row small" style="margin:6px 0 10px">다른 코드와 비교 <select id="cmpsel">' + (key ? "" : '<option value="">골라요</option>') + pool.map((p) => '<option value="' + esc(p.key) + '"' + (p.key === key ? " selected" : "") + ">" + p.n + "차시 · " + esc(p.name) + (p.name === p.title ? "" : " (" + esc(p.title) + ")") + "</option>").join("") + "</select></label>";
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-ctab],[data-hunt],[data-hl],[data-want],[data-go],[data-mycopy],[data-loop]");
    if (!t) return;
    const d = t.dataset;
    if (d.ctab) {
      $$("[data-ctab]").forEach((b) => { const on = b === t; b.classList.toggle("on", on); b.setAttribute("aria-selected", String(on)); });
      $("#ct-mine").hidden = d.ctab !== "mine"; $("#ct-hunt").hidden = d.ctab !== "hunt";
      if (d.ctab === "hunt" && !H) huntIntro();
    } else if (d.hunt === "next") { H.round++; $("#ct-hunt").classList.remove("solved"); huntNext(); }
    else if (d.hunt === "again" || d.hunt === "go") { $("#ct-hunt").classList.remove("solved"); huntStart(); }
    else if (d.hl != null) huntPick(+d.hl);
    else if (d.want != null) {
      const w = ($("#want")._W || [])[+d.want]; if (!w) return;
      const ta = $("#ta");
      selectLine(ta, w.no, new RegExp(w.re.source));
      const m = Object.assign({}, ta._marks); Object.keys(m).forEach((k) => { if (m[k] === "pick") delete m[k]; }); m[w.no] = "pick"; mark(ta, m);
      $("#wtip").innerHTML = "<b>" + w.no + "번째 줄의 " + esc(w.val) + "</b>을(를) 골랐어요. " + esc(w.tip) + " 새 숫자를 치고, 스튜디오에서도 똑같이 바꿔서 실행해 봐요!";
    } else if (d.go) { selectLine($("#ta"), +d.go); }
    else if ("mycopy" in d) { ctx.copy($("#ta").value, t); }
    else if (d.loop) {
      const say = t.closest(".loop").querySelector(".loop-say"), want = $("#want");
      if (d.loop === "ran") {
        const has = want && want._W && want._W.length;
        say.innerHTML = "잘했어요! 🎉 " + (has ? "이제 숫자를 바꿔서 나만의 마법으로 만들어 봐요." : "다음 카드나 다음 단계로 넘어가요.");
        if (has) { want.hidden = false; want.scrollIntoView({ behavior: "smooth", block: "start" }); }
      } else {
        say.innerHTML = "스튜디오에서 고친 코드를 다시 가져와요: 코드 창 클릭 → <b>Ctrl+A</b> → <b>Ctrl+C</b> → 여기 칸 클릭 → <b>Ctrl+A</b> → <b>Ctrl+V</b> → [실행이 안 돼요]";
        const ta = $("#ta"); if (ta) { ta.focus(); ta.select(); }
      }
    }
  });
  document.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches(".dv-r[data-go]")) { e.preventDefault(); selectLine($("#ta"), +e.target.dataset.go); }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id !== "cmpsel") return;
    const box = $("#cmp"), p = (box._pool || ctx.pool()).find((x) => x.key === e.target.value);
    if (p) $("#dvw").innerHTML = diffHTML(p, $("#ta").value);
  });

  window.DMCoach = { mount, after, page, enhance, pickOne, resultHTML, RUN2, _t: { align, linesOf, makeRiddle, wantsFor, bestMatch, diffHTML } };
})();
