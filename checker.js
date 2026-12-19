/* 디지털이음 코딩 마법학교 · 코드 검사기
   틀 1(닿으면) / 틀 2(반복) 구조, 짝꿍, 대소문자, 한/영 실수를 찾는다.
   숫자는 검사하지 않는다 (응용을 막지 않기 위해). */
(function (root) {
  "use strict";

  var DICT_WORDS = ["script","Parent","Transparency","CanCollide","Anchored","wait","while","true","false","do","end",
    "local","function","if","then","hit","humanoid","FindFirstChild","Touched","Connect","touchPart","Health",
    "WalkSpeed","JumpPower","ScaleTo","MoveTo","Vector3","new","HeadScale","BodyHeightScale","Value","workspace",
    "Door","SurfaceGui","TextLabel","TextTransparency","OffsetStudsV","OffsetStudsU","TargetPosition",
    "PrismaticConstraint","lift","speed","CFrame","Angles","math","rad","print","Size","Position","BrickColor"];
  var DICT = {};
  DICT_WORDS.forEach(function (w) { DICT[w.toLowerCase()] = w; });

  /* ---------- 한/영 : 두벌식 자판 → 영문 ---------- */
  var CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ".split("");
  var JUNG = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ".split("");
  var JONG = ["", "ㄱ","ㄲ","ㄳ","ㄴ","ㄵ","ㄶ","ㄷ","ㄹ","ㄺ","ㄻ","ㄼ","ㄽ","ㄾ","ㄿ","ㅀ","ㅁ","ㅂ","ㅄ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
  var SPLIT = {"ㅘ":"ㅗㅏ","ㅙ":"ㅗㅐ","ㅚ":"ㅗㅣ","ㅝ":"ㅜㅓ","ㅞ":"ㅜㅔ","ㅟ":"ㅜㅣ","ㅢ":"ㅡㅣ",
    "ㄳ":"ㄱㅅ","ㄵ":"ㄴㅈ","ㄶ":"ㄴㅎ","ㄺ":"ㄹㄱ","ㄻ":"ㄹㅁ","ㄼ":"ㄹㅂ","ㄽ":"ㄹㅅ","ㄾ":"ㄹㅌ","ㄿ":"ㄹㅍ","ㅀ":"ㄹㅎ","ㅄ":"ㅂㅅ"};
  var KEY = {"ㅂ":"q","ㅈ":"w","ㄷ":"e","ㄱ":"r","ㅅ":"t","ㅛ":"y","ㅕ":"u","ㅑ":"i","ㅐ":"o","ㅔ":"p","ㅁ":"a","ㄴ":"s",
    "ㅇ":"d","ㄹ":"f","ㅎ":"g","ㅗ":"h","ㅓ":"j","ㅏ":"k","ㅣ":"l","ㅋ":"z","ㅌ":"x","ㅊ":"c","ㅍ":"v","ㅠ":"b","ㅜ":"n",
    "ㅡ":"m","ㅃ":"Q","ㅉ":"W","ㄸ":"E","ㄲ":"R","ㅆ":"T","ㅒ":"O","ㅖ":"P"};
  function jamoKeys(j) { var s = SPLIT[j] || j, o = ""; for (var i = 0; i < s.length; i++) o += KEY[s[i]] || ""; return o; }
  function toQwerty(str) {
    var out = "";
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c >= 0xAC00 && c <= 0xD7A3) {
        var x = c - 0xAC00, jo = x % 28, ju = ((x - jo) / 28) % 21, ch = Math.floor(x / 588);
        out += jamoKeys(CHO[ch]) + jamoKeys(JUNG[ju]) + jamoKeys(JONG[jo]);
      } else out += jamoKeys(str[i]) || str[i];
    }
    return out;
  }

  /* ---------- 줄 다듬기 ---------- */
  function stripComment(line) {
    var q = false;
    for (var i = 0; i < line.length; i++) {
      if (line[i] === '"') q = !q;
      if (!q && line[i] === "-" && line[i + 1] === "-") return line.slice(0, i);
    }
    return line;
  }
  function codeOnly(line) { return line.replace(/"[^"]*"?/g, '""'); }
  function strings(line) { var m = line.match(/"([^"]*)"/g) || []; return m.map(function (s) { return s.slice(1, -1); }); }
  function nz(s) { return s.replace(/\s+/g, ""); }
  var NUM = "(-?\\d+(?:\\.\\d+)?)";
  function toRegex(pattern) {
    var p = nz(pattern.replace(/\bN\b/g, "\u0001").replace(/\bB\b/g, "\u0002"));
    p = p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\u0001/g, NUM).replace(/\u0002/g, "(true|false)");
    return new RegExp("^" + p + "$");
  }
  function lev(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) d[i] = [i];
    for (j = 0; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }

  var PRE2 = [toRegex("wait(N)"), toRegex("local lift = script.Parent.PrismaticConstraint"), toRegex("local speed = N")];
  var EXTRA2 = [toRegex("script.Parent.CFrame = script.Parent.CFrame * CFrame.Angles(math.rad(speed), 0, 0)"),
    toRegex("script.Parent.CFrame = script.Parent.CFrame * CFrame.Angles(0, math.rad(speed), 0)"),
    toRegex("script.Parent.CFrame = script.Parent.CFrame * CFrame.Angles(0, 0, math.rad(speed))")];
  var PRINT = /^print\(.*\)$/;
  var BODY = { speed: 16, jump: 50, grow: 1, shrink: 1, head: 1, height: 1 };

  function check(src, cards) {
    var items = [], used = {}, values = {};
    function add(lv, no, msg) { items.push({ lv: lv, line: no, msg: msg }); }
    cards = cards || [];
    var pats = [];
    cards.forEach(function (c) {
      c.lines.forEach(function (l) { pats.push({ card: c, re: toRegex(l), frames: c.frames }); });
      (c.back || []).forEach(function (l) { pats.push({ card: c, re: toRegex(l.replace(/-?\d+(\.\d+)?(?=\)?$)/, "N").replace(/\b(true|false)\b/, "B")), frames: c.frames, back: true }); });
    });
    var examples = [];
    cards.forEach(function (c) { (c.ex || []).concat(c.back || []).forEach(function (e) { examples.push(e); }); });
    examples.push("wait(2)");

    var raw = String(src || "").replace(/\r/g, "").split("\n");
    var L = [];
    raw.forEach(function (r, i) { var c = stripComment(r).trim(); if (c) L.push({ no: i + 1, raw: r, c: c, z: nz(c) }); });
    if (!L.length) { add("err", null, "코드를 붙여 넣어 주세요."); return { ok: false, frame: 0, items: items, used: [] }; }

    /* 1. 줄마다 기본 실수 */
    L.forEach(function (e) {
      var code = codeOnly(e.c);
      if (/[“”‘’（）＝，．：；]/.test(e.c)) add("err", e.no, "한글 자판 기호( “ ” （ ） 같은 것)가 있어요. 영어 상태에서 다시 쳐요.");
      var han = code.match(/[ㄱ-ㆎ가-힣]+/g);
      if (han) han.forEach(function (h) {
        var q = toQwerty(h), hit = DICT[q.toLowerCase()];
        if (hit) add("err", e.no, "‘" + h + "’ → 한/영 키를 누르고 치면 ‘" + hit + "’ 예요.");
        else if (code.indexOf("." + h) >= 0) add("err", e.no, "한글 이름은 점(.)으로 부를 수 없어요. script.Parent 로 시작하는 틀을 써요.");
        else add("err", e.no, "한글이 섞였어요 (‘" + h + "’). 한/영 키를 눌러요.");
      });
      (code.match(/[A-Za-z_][A-Za-z0-9_]*/g) || []).forEach(function (t) {
        var w = DICT[t.toLowerCase()];
        if (w && w !== t) add("err", e.no, "‘" + t + "’ → ‘" + w + "’ (대문자·소문자를 똑같이)");
      });
      if (/FindFirstChild\s*\(/.test(e.c)) strings(e.c).forEach(function (s) {
        if (s !== "Humanoid") add("err", e.no, "따옴표 안은 \"Humanoid\" (H 대문자)예요.");
      });
      if ((e.c.split('"').length - 1) % 2) add("err", e.no, "따옴표 \" 짝이 안 맞아요.");
      var op = (code.match(/\(/g) || []).length, cl = (code.match(/\)/g) || []).length;
      if (op !== cl) add("err", e.no, "괄호 짝이 안 맞아요: ( 가 " + op + "개, ) 가 " + cl + "개.");
      if (/script\s*,\s*parent/i.test(code) || /parent\s*,/i.test(code)) add("err", e.no, "점(.) 자리에 쉼표(,)가 있어요.");
      if (/\.(FindFirstChild|Connect|ScaleTo|MoveTo)\b/i.test(code)) add("err", e.no, "FindFirstChild · Connect · ScaleTo · MoveTo 앞은 점(.)이 아니라 콜론( : )이에요.");
      if (/^if\b/.test(code) && /[^=~<>]=[^=]/.test(code)) add("err", e.no, "if 줄에는 = 를 쓰지 않아요. 틀 그대로: if humanoid then");
      if (/\bwait\s*(\d|$)/.test(code)) add("err", e.no, "wait 뒤에는 괄호가 있어야 해요: wait(2)");
      if (/^while\b/.test(code) && !/\bdo$/.test(code)) add("err", e.no, "while 줄 끝에 do 가 있어야 해요.");
      if (/^if\b/.test(code) && !/\bthen$/.test(code)) add("err", e.no, "if 줄 끝에 then 이 있어야 해요.");
    });

    /* 2. 짝꿍 (열면 닫기) */
    var open = 0, ends = 0;
    L.forEach(function (e) {
      var c = codeOnly(e.c);
      open += (c.match(/\bfunction\b/g) || []).length + (c.match(/^\s*(if|while|for)\b/) ? 1 : 0);
      ends += (c.match(/\bend\b/g) || []).length;
    });
    if (open > ends) add("err", null, "짝꿍이 모자라요: end 가 " + (open - ends) + "개 더 필요해요. (function · if · while 을 열면 end 로 닫기)");
    if (ends > open) add("err", null, "end 가 " + (ends - open) + "개 너무 많아요.");

    function matchLine(e, frame) {
      for (var i = 0; i < pats.length; i++) {
        var p = pats[i];
        if (p.frames.indexOf(frame) < 0 && frame !== 0) continue;
        var m = e.z.match(p.re);
        if (m) {
          var id = p.card.id, num = parseFloat(m[1]);
          if (id === "grow" || id === "shrink") id = num < 1 ? "shrink" : (num > 1 ? "grow" : "_scale1");
          if (id === "_scale1") { (values.scale = values.scale || []).push(1); return true; }
          if (p.card.id === "grow" || p.card.id === "shrink") (values.scale = values.scale || []).push(num);
          else if (!isNaN(num)) (values[id] = values[id] || []).push(num);
          used[id] = true;
          return true;
        }
      }
      return false;
    }
    function nearest(e) {
      var best = null, bd = 1e9;
      examples.forEach(function (x) { var d = lev(e.z.replace(/-?\d+(\.\d+)?/g, "#"), nz(x).replace(/-?\d+(\.\d+)?/g, "#")); if (d < bd) { bd = d; best = x; } });
      return bd <= Math.max(4, Math.round(e.z.length * 0.3)) ? best : null;
    }
    var aliases = [];
    function middle(list, frame) {
      list.forEach(function (e) {
        if (PRINT.test(e.z)) return;
        if (aliases.some(function (a) { return new RegExp("^" + a + "\\.TextTransparency=" + NUM + "$").test(e.z); })) { used.hint = true; return; }
        var mt = e.z.match(/^([A-Za-z_]\w*)\.TextTransparency=/);
        if (aliases.length && mt && aliases.indexOf(mt[1]) < 0 && mt[1] !== "script") { add("err", e.no, "‘" + mt[1] + "’ 이름표는 없어요. 첫 줄에서 붙인 이름 ‘" + aliases[0] + "’ 과 똑같이 써요."); return; }
        if (frame === 2 && EXTRA2.some(function (r) { return r.test(e.z); })) { used._spin = true; return; }
        if (matchLine(e, frame)) return;
        var n = nearest(e);
        var bare = function (s) { return nz(s).replace(/-?\d+(\.\d+)?/g, "#").replace(/[.:]/g, ""); };
        if (n && bare(e.c) === bare(n)) add("err", e.no, "점(.)이나 콜론( : )이 빠졌어요. ‘" + n + "’ 처럼 써요.");
        else add("warn", e.no, n ? "카드에 없는 줄이에요. 혹시 ‘" + n + "’ 인가요?" : "카드에 없는 줄이에요. 선생님 코드와 한 글자씩 비교해 봐요.");
      });
    }

    /* 3. 틀 찾기 */
    var frame = 0, hasT = L.some(function (e) { return /Touched/i.test(e.c); }), wi = -1;
    L.forEach(function (e, i) { if (wi < 0 && /^while\b/i.test(e.c)) wi = i; });
    if (hasT) {
      frame = 1;
      /* 틀 위 이름표 줄: local sign = workspace.Step4.Sign1.SurfaceGui.SIGN */
      while (L.length > 3) {
        var ma = L[0].z.match(/^local([A-Za-z_]\w*)=(workspace(\.\w+)+)$/);
        if (!ma || ma[1] === "function" || ma[1] === "humanoid") break;
        aliases.push(ma[1]); L = L.slice(1);
      }
      var f = L[0], name = null, m1 = f.z.match(/^localfunction([A-Za-z_]\w*)\(hit\)$/);
      if (!m1) add("err", f.no, "첫 줄은 틀 그대로: local function touchPart(hit)");
      else { name = m1[1]; if (name !== "touchPart") add("warn", f.no, "선생님 틀은 이름이 touchPart 예요. 다른 이름이면 마지막 줄도 같아야 해요."); }
      if (!L[1] || L[1].z !== 'localhumanoid=hit.Parent:FindFirstChild("Humanoid")') add("err", L[1] ? L[1].no : null, "둘째 줄은 틀 그대로: local humanoid = hit.Parent:FindFirstChild(\"Humanoid\")");
      if (!L[2] || L[2].z !== "ifhumanoidthen") add("err", L[2] ? L[2].no : null, "셋째 줄은 틀 그대로: if humanoid then");
      var last = L[L.length - 1], m2 = last.z.match(/^script\.Parent\.Touched:Connect\(([A-Za-z_]\w*)\)$/);
      if (!m2) add("err", last.no, "마지막 줄은 틀 그대로: script.Parent.Touched:Connect(touchPart)");
      else if (name && m2[1] !== name) add("err", last.no, "마지막 줄 이름(" + m2[1] + ")이 첫 줄 이름(" + name + ")과 달라요.");
      var e2 = L[L.length - 2], e3 = L[L.length - 3];
      if (!e2 || e2.z !== "end" || !e3 || e3.z !== "end") add("err", (e3 || last).no, "마지막 줄 위에 end 가 두 줄 있어야 해요 (if 닫기, 상자 닫기).");
      var mid = L.slice(3, L.length - 3);
      if (!mid.length) add("warn", null, "가운데 마법 줄이 비었어요. 카드를 하나 골라 넣어요.");
      middle(mid, 1);
    } else if (wi >= 0) {
      frame = 2;
      if (L[wi].z !== "whiletruedo") add("err", L[wi].no, "반복 줄은 틀 그대로: while true do");
      L.slice(0, wi).forEach(function (e) { if (!PRE2.some(function (r) { return r.test(e.z); })) add("warn", e.no, "while 위에는 wait(1) 이나 local lift = … 같은 시작 줄만 와요."); });
      var lastW = L[L.length - 1];
      if (lastW.z !== "end") add("err", lastW.no, "마지막 줄은 end 예요 (반복 닫기).");
      var midW = L.slice(wi + 1, lastW.z === "end" ? L.length - 1 : L.length);
      if (!midW.some(function (e) { return /^wait\(/.test(e.z); })) add("err", null, "반복 안에 wait 가 없어요! 이대로 Play 하면 스튜디오가 멈춰요.");
      middle(midW, 2);
    } else if (/^localfunction[A-Za-z_]\w*\(hit\)$/.test(L[0].z)) {
      /* 틀 1을 쓰다가 멈춘 코드: 맞게 쓴 줄을 '카드에 없는 줄'로 겁주지 않는다 */
      add("err", L[L.length - 1].no, "여기까지 썼어요. 이 줄 아래에 이어서 써요. 틀 1은 맨 끝 줄이 script.Parent.Touched:Connect(touchPart) 예요.");
    } else {
      middle(L, 0);
      if (!items.some(function (i) { return i.lv === "err"; })) add("ok", null, "틀 없이 한 줄씩 연습한 코드예요. 이제 틀을 씌워 봐요.");
    }

    /* 4. 돌려놓기 짝 */
    var hasWait = L.some(function (e) { return /^wait\(/.test(e.z); });
    if (frame === 1) {
      ["speed", "jump", "head", "height"].forEach(function (k) {
        var v = values[k];
        if (v && v.length) {
          if (v.indexOf(BODY[k]) < 0) add("warn", null, cardName(cards, k) + " 카드에 돌려놓기 줄이 없어요 (기본값 " + BODY[k] + "). 계속 그대로 남아요.");
          else if (!hasWait) add("warn", null, cardName(cards, k) + ": wait 가 없으면 바로 돌아와서 효과가 안 보여요.");
        }
      });
      if (values.scale && values.scale.some(function (x) { return x !== 1; })) {
        if (values.scale.indexOf(1) < 0) add("warn", null, "크기 카드에 돌려놓기 줄 ScaleTo(1) 이 없어요. 몸이 안 돌아와요.");
        else if (!hasWait) add("warn", null, "크기 카드: wait 가 없으면 바로 돌아와서 안 보여요.");
      }
    }
    if (values.lift && values.lift.length && !(values.lift.some(function (x) { return x > 0; }) && values.lift.some(function (x) { return x < 0; })))
      add("warn", null, "엘리베이터: 한쪽 끝(20)과 반대쪽 끝(−20) 줄이 둘 다 있어야 왔다갔다 해요.");

    var ok = !items.some(function (i) { return i.lv === "err"; });
    var names = Object.keys(used).filter(function (k) { return k[0] !== "_"; }).map(function (k) { return cardName(cards, k); });
    if (ok && frame) add("ok", null, (frame === 1 ? "틀 1 · 닿으면 마법" : "틀 2 · 반복 마법") + " 모양이 맞아요!" + (names.length ? " 사용한 카드: " + names.join(" + ") : ""));
    return { ok: ok, frame: frame, items: items, used: Object.keys(used).filter(function (k) { return k[0] !== "_"; }) };
  }
  function cardName(cards, id) { for (var i = 0; i < cards.length; i++) if (cards[i].id === id) return cards[i].name; return id; }

  root.DMCheck = { check: check, toQwerty: toQwerty };
})(typeof window !== "undefined" ? window : globalThis);
