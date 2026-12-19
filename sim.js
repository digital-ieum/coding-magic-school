/* 코드 실행기 — 아이들 코드(틀1·틀2)를 한 줄씩 실행하며 무대에서 보여 준다.
   window.DMSim.mount(el, code, {name, onChange}) */
(function () {
  "use strict";
  const esc = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const KO = {
    script: "이 쪽지", Parent: "담고 있는 것", hit: "닿은 몸 부위", humanoid: "Humanoid", workspace: "무대 전체", Door: "문",
    SurfaceGui: "글씨판", TextLabel: "글씨", lift: "연결 장치", Transparency: "투명도", CanCollide: "밟힘", WalkSpeed: "걷는 속도",
    Health: "체력", JumpPower: "점프 힘", TextTransparency: "글씨 투명도", HeadScale: "머리 크기", BodyHeightScale: "키", Value: "값",
    TargetPosition: "목표 위치", OffsetStudsV: "무늬 위치", OffsetStudsU: "무늬 위치", BrickColor: "색", Touched: "닿으면",
    PrismaticConstraint: "엘리베이터 장치", Step4: "4단계 방", Sign1: "힌트판 1번", SIGN: "힌트 글씨", sign: "힌트 글씨(이름표)", ScaleTo: "크기 바꾸기", MoveTo: "순간이동", FindFirstChild: "찾기", Connect: "연결"
  };
  // 경로 토큰 → 무대에서 빛낼 대상
  const TARGET = { Parent: "plate", hit: "char", humanoid: "char", Door: "door", SurfaceGui: "sign", TextLabel: "sign", lift: "plate", PrismaticConstraint: "plate", Sign1: "sign", SIGN: "sign", sign: "sign" };

  /* ---------- 해석 ---------- */
  function parse(code) {
    const lines = code.replace(/\r/g, "").split("\n");
    const ops = lines.map((raw, i) => op(raw.trim(), i));
    const frame = ops.some((o) => o.kind === "func") ? 1 : ops.some((o) => o.kind === "while") ? 2 : 0;
    // end 짝 맞추기
    const stack = [];
    ops.forEach((o, i) => {
      if (o.kind === "func" || o.kind === "if" || o.kind === "while") stack.push(i);
      else if (o.kind === "end") { const s = stack.pop(); o.of = s == null ? "?" : ops[s].kind; o.open = s; if (s != null && ops[s].kind === "while") ops[s].close = i; }
    });
    return { lines, ops, frame };
  }
  function op(t, i) {
    let m;
    if (!t) return { kind: "blank", i };
    if (/^--/.test(t)) return { kind: "memo", i, t };
    if (/^while\s+true\s+do$/.test(t)) return { kind: "while", i, t };
    if (t === "end") return { kind: "end", i, t };
    if ((m = t.match(/^wait\(\s*([\d.]*)\s*\)$/))) return { kind: "wait", i, t, n: m[1] === "" ? 0.03 : parseFloat(m[1]) };
    if (/^local\s+function\s+\w+\(\s*hit\s*\)$/.test(t)) return { kind: "func", i, t };
    if (/^local\s+humanoid\s*=/.test(t)) return { kind: "find", i, t };
    if (/^if\s+humanoid\s+then$/.test(t)) return { kind: "if", i, t };
    if (/Touched:Connect\(/.test(t)) return { kind: "connect", i, t };
    if (/^CFrame\.Angles\(math\.rad\(speed\),\s*0,\s*0\)$/.test(t)) return {kind:'rotate',i,t};
    if ((m = t.match(/^local\s+(\w+)\s*=\s*([\w.]+)$/))) return { kind: "alias", i, t, name: m[1], path: m[2] };
    if ((m = t.match(/^print\(\s*"(.*)"\s*\)$/))) return { kind: "print", i, t, s: m[1] };
    if ((m = t.match(/^hit\.Parent:ScaleTo\(\s*([\d.]+)\s*\)$/))) return { kind: "scale", i, t, n: parseFloat(m[1]) };
    if ((m = t.match(/^hit\.Parent:MoveTo\(\s*Vector3\.new\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)\s*\)$/))) return { kind: "move", i, t, v: [m[1], m[2], m[3]] };
    if ((m = t.match(/^([\w.]+)\s*=\s*(.+)$/))) return { kind: "set", i, t, lhs: m[1], rhs: m[2].trim() };
    return { kind: "other", i, t };
  }

  /* ---------- 읽기 칩 ---------- */
  function pathChips(path) {
    const parts = path.split(/([.:])/);
    const out = [];
    for (let k = 0; k < parts.length; k++) {
      const p = parts[k];
      if (p === "." ) out.push({ dot: ".", say: "안으로" });
      else if (p === ":") out.push({ dot: ":", say: "에게 시키기" });
      else if (p) {
        const name = p.replace(/\(.*$/, "");
        const arg = (p.match(/\((.*)\)$/) || [])[1];
        let ko = KO[name] || name;
        if (name === "Parent" && parts[k - 2] === "hit") ko = "그 캐릭터";
        if (name === "Parent" && parts[k - 2] === "script") ko = "쪽지가 든 블록";
        if (name === "FindFirstChild") ko = "Humanoid 찾기";
        if (name === "Connect") ko = "할 일 상자 연결";
        if (name === "ScaleTo") ko = "몸 크기 " + arg + "배로";
        out.push({ tok: p, ko, hl: TARGET[name] || (name === "Parent" && parts[k - 2] === "hit" ? "char" : "") });
      }
    }
    return out;
  }
  function chipsFor(o) {
    switch (o.kind) {
      case "memo": return [{ tok: "--", ko: "메모 · 컴퓨터는 안 읽어요" }];
      case "while": return [{ tok: "while true do", ko: "🔁 계속 반복 시작" }];
      case "end": return [{ tok: "end", ko: o.of === "while" ? "↩ 반복 처음으로" : o.of === "if" ? "if 닫기" : "상자 닫기" }];
      case "wait": return [{ tok: "wait(" + o.n + ")", ko: "⏳ " + o.n + "초 기다리기", timer: o.n }];
      case "func": return [{ tok: "function touchPart", ko: "📦 닿으면 할 일 상자" }, { tok: "hit", ko: "닿은 몸 부위", hl: "char" }];
      case "find": return [{ tok: "humanoid =", ko: "이름표", }].concat(pathChips('hit.Parent:FindFirstChild("Humanoid")'));
      case "if": return [{ tok: "if humanoid", ko: "Humanoid 있어? ✔ 있음 → 안으로", hl: "char" }];
      case "connect": return pathChips("script.Parent.Touched:Connect(touchPart)");
      case "alias": return [{ tok: o.name + " =", ko: "이름표 붙이기" }].concat(pathChips(o.path));
      case "print": return [{ tok: "print", ko: "출력창에 말하기" }, { tok: '"' + o.s + '"', ko: "할 말" }];
      case "scale": return pathChips(o.t).concat([{ put: o.n + "배" }]);
      case "rotate": return [{tok:'CFrame.Angles',ko:'speed 값만큼 X축으로 조금 돌기',hl:'plate'}];
      case "move": return pathChips("hit.Parent:MoveTo").concat([{ put: "(" + o.v.join(", ") + ")" }]);
      case "set": {
        const subtract=o.lhs==='humanoid.Health' && o.rhs.match(/^humanoid\.Health\s*-\s*([\d.]+)$/);
        return subtract ? [{tok:'Health',ko:'지금 체력 읽기',hl:'char'},{tok:'− '+subtract[1],ko:subtract[1]+' 빼기'},{tok:'Health =',ko:'계산한 값을 체력에 넣기',hl:'char'}] : pathChips(o.lhs).concat([{ put: o.rhs }]);
      }
      default: return [{ tok: o.t || "", ko: "" }];
    }
  }
  function chipHTML(list) {
    return list.map((c, k) => {
      const d = 'style="--d:' + k * 0.22 + 's"';
      if (c.dot) return '<span class="sd" ' + d + '><b>' + c.dot + "</b><small>" + c.say + "</small></span>";
      if (c.put != null) return '<span class="sp" ' + d + '><b>=</b><small>넣기</small></span><span class="sv" style="--d:' + (k + 1) * 0.22 + 's">' + esc(c.put) + "</span>";
      return '<span class="sc" ' + d + (c.hl ? ' data-hl="' + c.hl + '"' : "") + "><b>" + esc(c.tok) + "</b>" + (c.ko ? "<small>" + esc(c.ko) + "</small>" : "") + "</span>";
    }).join("");
  }

  /* ---------- 코드 화면 ---------- */
  const FRAMEK = { func: 1, find: 1, if: 1, connect: 1, while: 1, end: 1, alias: 0, blank: 1 };
  function codeHTML(P) {
    return P.lines.map((raw, i) => {
      const o = P.ops[i];
      const mid = !FRAMEK[o.kind] || (o.kind === "alias");
      let h = esc(raw);
      if (mid && o.kind !== "memo") {
        h = h.replace(/(^|[^\w.])(-?\d+(?:\.\d+)?)(?![\w])/g, (m, a, n) => a + '<input class="nm" data-l="' + i + '" value="' + n + '" size="' + Math.max(n.length, 1) + '" inputmode="decimal" aria-label="숫자 바꾸기">');
        h = h.replace(/\b(true|false)\b/g, '<button class="bl" data-l="' + i + '" data-v="$1">$1</button>');
      }
      return '<div class="sl' + (mid ? " mid" : "") + (o.kind === "memo" ? " memo" : "") + '" data-i="' + i + '"><span class="no">' + (i + 1) + "</span><span class=\"tx\">" + (h || " ") + "</span></div>";
    }).join("");
  }

  /* ---------- 마운트 ---------- */
  function mount(el, code, opt) {
    opt = opt || {};
    const orig = code;
    let P, run = 0, playing = false, raf = 0, last = 0, busy = false;
    let S;
    el.classList.add("sim");
    el.innerHTML =
      '<div class="sim-code" role="region" aria-label="코드"></div>' +
      '<div class="sim-right"><div class="sim-stage" aria-label="실행 무대"></div>' +
      '<div class="sim-read" aria-live="polite"><span class="hint">▶ 실행을 누르면 지금 읽는 줄이 여기에 풀려요</span></div>' +
      '<div class="sim-meter"></div>' +
      '<div class="sim-ctl"><button class="btn sm go" data-a="play">▶ 실행</button><button class="btn sm" data-a="walk" hidden>🚶 밟으러 가기</button><button class="btn sm ghost" data-a="reset" hidden>원래 숫자로</button></div>' +
      '<div class="sim-out" hidden></div></div>';
    const $ = (s) => el.querySelector(s);
    const codeEl = $(".sim-code"), stage = $(".sim-stage"), read = $(".sim-read"), meter = $(".sim-meter"), out = $(".sim-out");

    function build() {
      P = parse(code);
      codeEl.innerHTML = codeHTML(P);
      const uses = (re) => re.test(code);
      const F = {
        door: uses(/workspace\.Door/), sign: uses(/SurfaceGui/), lift: uses(/TargetPosition/), tex: uses(/OffsetStuds/),
        move: uses(/MoveTo/), num: uses(/script\.Parent\.Transparency/) && !uses(/while/), gap: uses(/CanCollide|Transparency/) && !uses(/workspace\.Door/), color: uses(/BrickColor/)
      };
      const tp = (code.match(/TargetPosition\s*=\s*(-?[\d.]+)/g) || []).map((s) => parseFloat(s.split("=")[1]));
      S = { F, plateT: 0, plateC: true, doorT: 0, doorC: true, textT: 1, speed: 16, hp: 100, jump:50, angle:0, scale: 1, head: 1, height: 1, off: 0, lift: tp.length ? Math.min.apply(null, tp) : 0,
        liftLo: tp.length ? Math.min.apply(null, tp) : 0, liftHi: tp.length ? Math.max.apply(null, tp) : 1, x: 8, dir: 1, y: 0, state: F.lift ? "ride" : "walk", hue: 210, inPlate: false, tele: 0 };
      stage.innerHTML =
        '<div class="g gl"></div><div class="g gr"></div><div class="water"></div>' +
        (F.num ? '<div class="pnum">7</div>' : "") +
        '<div class="plate' + (F.tex ? " tex" : "") + '" data-o="plate"></div>' +
        (F.lift ? '<div class="rail"></div>' : "") +
        (F.door ? '<div class="door" data-o="door"><span>Door</span></div>' : "") +
        (F.sign ? '<div class="sign" data-o="sign"><span>힌트: 7</span></div>' : "") +
        (F.move ? '<div class="top"><span>도착 지점</span></div>' : "") +
        '<div class="char" data-o="char"><i class="hd"></i><i class="bd"></i><i class="lg"></i></div><div class="bang" hidden></div>';
      $('[data-a="walk"]').hidden = P.frame !== 1;
      $('[data-a="reset"]').hidden = code === orig;
      out.hidden = !/print\(/.test(code); out.innerHTML = '<b>출력</b>';
      read.innerHTML = '<span class="hint">▶ 실행을 누르면 지금 읽는 줄이 여기에 풀려요</span>';
      paint(); meterPaint();
    }

    /* ----- 무대 그리기 ----- */
    function paint() {
      const pl = stage.querySelector(".plate"), ch = stage.querySelector(".char");
      if (!pl) return;
      pl.style.opacity = String(Math.max(0.08, 1 - S.plateT));
      pl.classList.toggle("ghost", !S.plateC);
      if (S.F.color) pl.style.background = "hsl(" + S.hue + " 70% 55%)";
      if (S.F.tex) pl.style.backgroundPosition = (S.off * 14) + "px 0";
      const liftPx = S.F.lift ? (S.lift - S.liftLo) / ((S.liftHi - S.liftLo) || 1) * 96 : 0;
      pl.style.transform = "translateY(" + (-liftPx) + "px)" + (/CFrame.Angles/.test(code)?' perspective(300px) rotateX('+S.angle+'deg)':'');
      const d = stage.querySelector(".door");
      if (d) { d.style.opacity = String(Math.max(0.1, 1 - S.doorT)); d.classList.toggle("open", !S.doorC); }
      const sg = stage.querySelector(".sign");
      if (sg) sg.querySelector("span").style.opacity = String(1 - S.textT);
      const yy = S.state === "ride" ? liftPx : S.y;
      ch.style.left = S.x + "%";
      ch.style.bottom = (46 + yy) + "px";
      ch.style.opacity = S.state === "dead" || S.tele === 1 ? "0" : "1";
      ch.style.transform = "translateX(-50%) scale(" + S.scale + ") scaleX(" + S.dir + ")";
      ch.querySelector(".hd").style.transform = "translateX(-50%) scale(" + S.head + ")";
      ch.querySelector(".bd").style.height = 16 * S.height + "px";
      ch.querySelector(".lg").style.top = (15 + 16 * S.height + 1) + "px";
      if (S.state === "top") { ch.style.left = "86%"; ch.style.bottom = "150px"; }
    }
    function meterPaint() {
      const m = [];
      if (/WalkSpeed/.test(code)) m.push(["걷는 속도", S.speed, Math.min(S.speed / 40, 1)]);
      if (/JumpPower/.test(code)) m.push(["점프 힘", S.jump, Math.min(S.jump / 100, 1)]);
      if (/Health/.test(code)) m.push(["체력", Math.max(S.hp, 0), Math.max(S.hp, 0) / 100]);
      if (/ScaleTo/.test(code)) m.push(["몸 크기", S.scale, Math.min(S.scale / 2, 1)]);
      if (/HeadScale/.test(code)) m.push(["머리 크기", S.head, Math.min(S.head / 3, 1)]);
      if (/BodyHeightScale/.test(code)) m.push(["키", S.height, Math.min(S.height / 3, 1)]);
      if (/Transparency/.test(code) && !/Door|TextLabel|TextTransparency/.test(code)) m.push(["투명도", S.plateT, S.plateT]);
      meter.innerHTML = m.map((r) => '<div class="mt"><span>' + r[0] + '</span><i><b style="width:' + (r[2] * 100) + '%"></b></i><em>' + r[1] + "</em></div>").join("");
    }
    function bang(txt) {
      const b = stage.querySelector(".bang");
      b.textContent = txt; b.hidden = false; b.style.left = S.x + "%";
      clearTimeout(b._t); b._t = setTimeout(() => (b.hidden = true), 900);
    }
    function hl(name, on) {
      const o = stage.querySelector('[data-o="' + name + '"]');
      if (o) o.classList.toggle("lit", on);
    }

    /* ----- 아바타 움직임 ----- */
    function respawn() { S.x = S.F.lift ? 50 : 8; S.dir = 1; S.y = 0; S.state = S.F.lift ? "ride" : "walk"; S.hp = 100; S.scale = 1; S.head = 1; S.height = 1; S.jump = 50; S.angle = 0; S.speed = /WalkSpeed/.test(code) ? 16 : S.speed; S.inPlate = false; meterPaint(); }
    function step(t) {
      if (!el.isConnected) { run++; playing=false; raf=0; return; }
      const dt = Math.min((t - (last || t)) / 1000, 0.05); last = t;
      if (playing) {
        if (S.state === "walk" && (P.frame !== 1 || S.walking)) {
          const v = S.speed * 0.95 * S.dir;
          S.x += v * dt;
          if (S.F.door && S.doorC && S.dir > 0 && S.x > 76) { S.x = 76; S.dir = -1; bang("쿵!"); if (P.frame === 1) S.walking = false; }
          if (S.x > 94) { S.x = 94; S.dir = -1; if (P.frame === 1) S.walking = false; }
          if (S.x < 6) { S.x = 6; S.dir = 1; if (P.frame === 1) S.walking = false; }
          const over = S.x > 37 && S.x < 63;
          if (over && !S.plateC) { S.state = "fall"; bang("첨벙!"); }
          if (over && !S.inPlate && P.frame === 1) touch();
          S.inPlate = over;
        } else if (S.state === "fall") {
          S.y -= 160 * dt;
          if (S.y < -40) { S.state = "dead"; setTimeout(() => { if (S.state === "dead") respawn(); }, 900); }
        }
        if (S.F.tex && !busy) {}
        paint();
      }
      raf = requestAnimationFrame(step);
    }

    /* ----- 실행 ----- */
    const STEP = 650;
    function light(i) {
      codeEl.querySelectorAll(".sl").forEach((l) => l.classList.toggle("now", +l.dataset.i === i));
    }
    async function show(o, myRun) {
      light(o.i);
      const ch = chipsFor(o);
      read.innerHTML = '<div class="chips">' + chipHTML(ch) + "</div>";
      // 경로가 무대의 무엇을 가리키는지 빛내기
      ch.forEach((c, k) => { if (c.hl) setTimeout(() => { if (myRun === run) { hl(c.hl, true); setTimeout(() => hl(c.hl, false), 700); } }, k * 220); });
      await sleep(Math.max(STEP, ch.length * 220 + 250));
    }
    async function exec(o, myRun) {
      if (myRun !== run) return false;
      if (o.kind === "blank") return true;
      await show(o, myRun);
      if (myRun !== run) return false;
      if (o.kind === "wait") {
        const sec = o.n, chip = read.querySelector(".sc");
        const t0 = performance.now();
        while (performance.now() - t0 < sec * 1000) {
          if (myRun !== run) return false;
          const left = Math.max(0, sec - (performance.now() - t0) / 1000);
          if (chip) chip.querySelector("small").textContent = "⏳ " + left.toFixed(1) + "초";
          await sleep(100);
        }
      } else if (o.kind === "set") apply(o);
      else if (o.kind === "rotate") { S.angle=(S.angle+Number((code.match(/local\s+speed\s*=\s*(-?[\d.]+)/)||[])[1]||10))%360; paint(); }
      else if (o.kind === "scale") { S.scale = o.n; bang("크기 " + o.n); }
      else if (o.kind === "move") { S.tele = 1; paint(); await sleep(300); S.state = "top"; S.tele = 0; bang("슝!"); setTimeout(() => { if (S.state === "top") respawn(); }, 2600); }
      else if (o.kind === "print") { out.hidden = false; out.insertAdjacentHTML("beforeend", "<div>" + esc(o.s) + "</div>"); const r = out.querySelectorAll("div"); if (r.length > 4) r[0].remove(); }
      meterPaint();
      return true;
    }
    function num(r) { return parseFloat(r); }
    function apply(o) {
      const L = o.lhs, R = o.rhs;
      const val = R === "true" ? true : R === "false" ? false : /BrickColor\.Random/.test(R) ? "rnd" : /-\s*([\d.]+)$/.test(R) && /\w\.\w/.test(R) ? -num(R.match(/-\s*([\d.]+)$/)[1]) : /\+\s*([\d.]+)$/.test(R) && /\w\.\w/.test(R) ? num(R.match(/\+\s*([\d.]+)$/)[1]) : num(R);
      const rel = /[\w.]+\s*[-+]\s*[\d.]+$/.test(R) && /\./.test(R);
      if (/^script\.Parent\.Transparency$/.test(L)) S.plateT = val;
      else if (/^script\.Parent\.CanCollide$/.test(L)) S.plateC = val;
      else if (/^script\.Parent\.BrickColor$/.test(L)) S.hue = Math.floor(Math.random() * 360);
      else if (/OffsetStuds/.test(L)) S.off = (S.off + (rel ? val : 0)) % 100;
      else if (/^workspace\.Door\.Transparency$/.test(L)) S.doorT = val;
      else if (/^workspace\.Door\.CanCollide$/.test(L)) S.doorC = val;
      else if (/TextTransparency$/.test(L)) S.textT = val;
      else if (/^humanoid\.WalkSpeed$/.test(L)) S.speed = val;
      else if (/^humanoid\.JumpPower$/.test(L)) S.jump = val;
      else if (/^humanoid\.Health$/.test(L)) { S.hp = rel ? S.hp + val : val; bang(rel ? String(val) : "체력 " + val); if (S.hp <= 0) { S.state = "dead"; setTimeout(() => { if (S.state === "dead") respawn(); }, 1600); } }
      else if (/HeadScale/.test(L)) S.head = val;
      else if (/BodyHeightScale/.test(L)) S.height = val;
      else if (/TargetPosition$/.test(L)) S.lift = val;
    }
    async function runTop(myRun) {
      const ops = P.ops;
      let i = 0, sinceWait = 0;
      while (i < ops.length && myRun === run) {
        const o = ops[i];
        if (P.frame === 1) break;
        if (o.kind === "end" && o.of === "while") {
          if (sinceWait === 0) { read.innerHTML = '<div class="warn">⚠ 반복 안에 wait가 없어요! 스튜디오가 멈춰요. wait를 넣어요.</div>'; light(o.i); stop(); return; }
          await show(o, myRun); sinceWait = 0; i = o.open + 1; continue;
        }
        if (o.kind === "wait") sinceWait++;
        if (!(await exec(o, myRun))) return;
        i++;
      }
      if (P.frame === 0 && myRun === run) { light(-1); read.innerHTML = '<span class="hint">끝까지 읽었어요. 반복 틀이 없어서 한 번만 해요.</span>'; }
    }
    async function runFrame1(myRun) {
      // 상자 만들기 → 연결
      const f = P.ops.find((o) => o.kind === "func"), c = P.ops.find((o) => o.kind === "connect");
      for (const o of P.ops) { if (f && o.i >= f.i) break; if (o.kind === "alias" && myRun === run) await show(o, myRun); }
      if (f && myRun === run) await show(f, myRun);
      if (c && myRun === run) await show(c, myRun);
      if (myRun !== run) return;
      light(-1);
      read.innerHTML = '<span class="hint">준비 끝! 🚶 밟으러 가기를 눌러요.</span>';
    }
    async function touch() {
      if (busy) return;
      busy = true; const myRun = run;
      bang("닿았다!");
      const c = P.ops.find((o) => o.kind === "connect");
      if (c) await show(c, myRun);
      const f = P.ops.findIndex((o) => o.kind === "func");
      for (let i = f + 1; i < P.ops.length && myRun === run; i++) {
        const o = P.ops[i];
        if (o.kind === "connect") break;
        if (!(await exec(o, myRun))) break;
        if (o.kind === "end" && o.of === "func") break;
      }
      if (myRun === run) { light(-1); read.innerHTML = '<span class="hint">마법 끝! 다시 밟아 봐요.</span>'; }
      busy = false;
    }
    function play() {
      run++; busy = false; playing = true; respawn();
      S.plateT = 0; S.plateC = true; S.doorT = 0; S.doorC = true; S.textT = 1; S.off = 0; S.lift = S.liftLo;
      out.innerHTML = "<b>출력</b>";
      $('[data-a="play"]').textContent = "■ 멈추기";
      $('[data-a="play"]').classList.remove("go");
      if (!raf) raf = requestAnimationFrame(step);
      if (P.frame === 1) { S.walking = false; runFrame1(run); } else { S.walking = true; runTop(run); }
    }
    function stop() {
      run++; playing = false; busy = false;
      if (raf) { cancelAnimationFrame(raf); raf=0; }
      $('[data-a="play"]').textContent = "▶ 실행"; $('[data-a="play"]').classList.add("go");
      light(-1);
    }
    el.addEventListener("click", (e) => {
      const a = e.target.closest("[data-a]");
      if (a) {
        if (a.dataset.a === "play") playing ? stop() : play();
        if (a.dataset.a === "walk") { if (!playing) play(); S.walking = true; if (S.state !== "walk") respawn(); }
        if (a.dataset.a === "reset") { stop(); code = orig; build(); opt.onChange && opt.onChange(code); }
        return;
      }
      const b = e.target.closest(".bl");
      if (b) { edit(+b.dataset.l, b, b.dataset.v === "true" ? "false" : "true"); }
    });
    el.addEventListener("change", (e) => {
      const n = e.target.closest(".nm");
      if (n) { const v = n.value.trim(); if (/^-?\d+(\.\d+)?$/.test(v)) edit(+n.dataset.l, n, v); else n.value = n.defaultValue; }
    });
    el.addEventListener("keydown", (e) => { if (e.target.classList.contains("nm") && e.key === "Enter") e.target.blur(); });
    function edit(li, node, v) {
      // 같은 줄 안의 몇 번째 숫자/불값인지 찾아 바꾼다
      const sel = node.classList.contains("nm") ? ".nm" : ".bl";
      const nodes = Array.from(codeEl.querySelectorAll(sel + '[data-l="' + li + '"]'));
      const k = nodes.indexOf(node);
      const lines = code.split("\n");
      let c = -1;
      const re = sel === ".nm" ? /(^|[^\w.])(-?\d+(?:\.\d+)?)(?![\w])/g : /\b(true|false)\b/g;
      lines[li] = lines[li].replace(re, (m, a, nn) => { c++; if (c !== k) return m; return sel === ".nm" ? a + v : v; });
      code = lines.join("\n");
      const was = playing; stop(); build(); if (was) play();
      opt.onChange && opt.onChange(code);
    }
    build();
    return { get code() { return code; }, stop };
  }
  window.DMSim = { mount, parse };
})();
