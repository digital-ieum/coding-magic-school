/* 코드 없는 블록용 조작 그림 — window.DMDemo[type](el) */
(function () {
  "use strict";
  const CH = '<div class="char"><i class="hd"></i><i class="bd"></i><i class="lg"></i></div>';
  const loop = (el, fn) => { let last = 0, alive = true; const f = (t) => { if (!alive || !el.isConnected) return; const dt = Math.min((t - (last || t)) / 1000, 0.05); last = t; fn(dt); requestAnimationFrame(f); }; requestAnimationFrame(f); return () => (alive = false); };
  const D = {};

  /* 2차시 · 발판 4종류 — 투명도와 통과를 직접 바꾸고 건너 보기 */
  D.plates4 = function (el) {
    const P = [{ t: 0, c: true }, { t: 0, c: false }, { t: 1, c: true }, { t: 1, c: false }];
    el.innerHTML = '<div class="dstage" style="height:200px"><div class="g" style="left:0;width:10%"></div><div class="g" style="right:0;width:10%"></div><div class="water"></div>' +
      P.map((p, i) => '<div class="pl4" data-i="' + i + '" style="left:' + (12 + i * 20) + '%"><span>' + (i + 1) + "</span></div>").join("") + CH + '<div class="bang" hidden></div></div>' +
      '<div class="p4ctl">' + P.map((p, i) => '<div><b>' + (i + 1) + '번</b><button class="tg" data-k="t" data-i="' + i + '"></button><button class="tg" data-k="c" data-i="' + i + '"></button></div>').join("") + "</div>" +
      '<div class="demo-ctl"><button class="btn sm go" data-go>▶ Play — 건너 보기</button><span class="small">버튼을 눌러 투명도와 밟힘을 바꿔 봐요</span></div>';
    const ch = el.querySelector(".char"), bang = el.querySelector(".bang");
    function paint() {
      P.forEach((p, i) => {
        const pl = el.querySelector('.pl4[data-i="' + i + '"]');
        pl.style.opacity = p.t ? ".12" : "1"; pl.classList.toggle("dash", p.t === 1);
        el.querySelector('.tg[data-k="t"][data-i="' + i + '"]').textContent = "투명도 " + p.t;
        const c = el.querySelector('.tg[data-k="c"][data-i="' + i + '"]'); c.textContent = p.c ? "밟힘 ✔" : "밟힘 ✘"; c.classList.toggle("off", !p.c);
      });
    }
    let x = 5, y = 0, st = "idle";
    loop(el, (dt) => {
      if (st === "walk") {
        x += 14 * dt;
        const i = Math.floor((x - 12) / 20);
        if (x > 12 && i >= 0 && i < 4 && (x - 12) % 20 < 16 && !P[i].c) { st = "fall"; bang.textContent = "첨벙!"; bang.style.left = x + "%"; bang.hidden = false; }
        if (x > 92) { st = "idle"; }
      } else if (st === "fall") { y -= 150 * dt; if (y < -60) { st = "idle"; x = 5; y = 0; bang.hidden = true; } }
      ch.style.left = x + "%"; ch.style.bottom = (46 + y) + "px";
    });
    el.addEventListener("click", (e) => {
      const t = e.target.closest(".tg");
      if (t) { const p = P[+t.dataset.i]; if (t.dataset.k === "t") p.t = p.t ? 0 : 1; else p.c = !p.c; paint(); }
      if (e.target.closest("[data-go]")) { x = 5; y = 0; st = "walk"; bang.hidden = true; }
    });
    paint();
  };

  /* 2차시 · 유리 다리 — 왼쪽? 오른쪽? */
  D.glass = function (el) {
    el.innerHTML = '<div class="dstage" style="height:230px"><div class="water"></div><div class="glass"></div>' + CH + '<div class="bang" hidden></div></div>' +
      '<div class="demo-ctl"><button class="btn sm go" data-s="0">← 왼쪽 발판</button><button class="btn sm go" data-s="1">오른쪽 발판 →</button><button class="btn sm ghost" data-new>새 다리</button><span class="small" data-msg></span></div>';
    const g = el.querySelector(".glass"), ch = el.querySelector(".char"), msg = el.querySelector("[data-msg]"), bang = el.querySelector(".bang");
    let fake = [], step = 0, over = false;
    function fresh() {
      fake = [0, 1, 2, 3, 4].map(() => (Math.random() < 0.5 ? 0 : 1)); step = 0; over = false;
      g.innerHTML = '<div class="gstart"></div>' + fake.map((f, i) => '<div class="grow" style="bottom:' + (60 + i * 30) + 'px"><i data-r="' + i + '" data-s="0"></i><i data-r="' + i + '" data-s="1"></i></div>').join("") + '<div class="gend">도착</div>';
      place(-1, 0); msg.textContent = "단계1부터! 겉모습은 똑같아요."; bang.hidden = true;
    }
    function place(r, s) { ch.style.transition = "left .35s, bottom .35s, opacity .3s"; ch.style.opacity = "1"; ch.style.left = (r < 0 ? 50 : s ? 60 : 40) + "%"; ch.style.bottom = (r < 0 ? 40 : 60 + r * 30 + 12) + "px"; }
    el.addEventListener("click", (e) => {
      if (e.target.closest("[data-new]")) return fresh();
      const b = e.target.closest("[data-s]"); if (!b || b.tagName === "I" || over) return;
      const s = +b.dataset.s; place(step, s);
      const tile = g.querySelector('i[data-r="' + step + '"][data-s="' + s + '"]');
      if (fake[step] === s) {
        over = true; tile.classList.add("broke");
        setTimeout(() => { ch.style.bottom = "-40px"; ch.style.opacity = "0"; bang.textContent = "첨벙! 안전망에 쿵"; bang.style.left = "50%"; bang.hidden = false; }, 380);
        msg.textContent = "통과 설정이 꺼진 가짜 유리였어요! 새 다리로 다시.";
      } else {
        tile.classList.add("ok"); step++;
        if (step === 5) { over = true; msg.textContent = "🎉 도착! 진짜 발판만 골랐어요."; setTimeout(() => { ch.style.bottom = "220px"; ch.style.left = "50%"; }, 400); }
        else msg.textContent = "단계" + (step + 1) + "!";
      }
    });
    fresh();
  };

  /* 3차시 · 컨베이어 — 속도 세 칸 */
  D.conveyor = function (el) {
    el.innerHTML = '<div class="dstage" style="height:210px"><div class="belt"><div class="arrows"></div></div><div class="water"></div>' + CH + '<div class="bang" hidden></div></div>' +
      '<div class="vel"><span class="small">AssemblyLinearVelocity</span><label class="vx"><i>첫 칸 🔴</i><input type="number" step="5" value="20" data-k="0"></label><label class="vy"><i>가운데 🟢</i><input type="number" step="5" value="0" data-k="1"></label><label class="vz"><i>셋째 칸 🔵</i><input type="number" step="5" value="0" data-k="2"></label></div>' +
      '<div class="demo-ctl"><span class="small" data-msg>빨강 칸 숫자를 바꿔 봐요. −를 붙이면?</span></div>';
    const V = [20, 0, 0], ch = el.querySelector(".char"), ar = el.querySelector(".arrows"), msg = el.querySelector("[data-msg]"), bang = el.querySelector(".bang");
    let x = 30, y = 0, vy = 0, z = 1, off = 0;
    loop(el, (dt) => {
      x += V[0] * 0.45 * dt;
      off += V[0] * dt * 3;
      ar.style.backgroundPosition = off + "px 0";
      if (V[1] > 0 && y <= 0) { vy = V[1] * 9; bang.textContent = "슝~ 위로!"; bang.style.left = x + "%"; bang.hidden = false; setTimeout(() => (bang.hidden = true), 700); }
      if (y > 0 || vy > 0) { vy -= 420 * dt; y = Math.max(0, y + vy * dt); if (y === 0) vy = 0; }
      z = Math.max(0.55, Math.min(1.25, z - V[2] * 0.004 * dt));
      if (V[2] === 0) z += (1 - z) * dt * 2;
      if (x > 96 || x < 4) { x = V[0] < 0 ? 85 : 15; }
      ch.style.left = x + "%"; ch.style.bottom = (62 + y) + "px"; ch.style.transform = "translateX(-50%) scale(" + z + ")";
    });
    el.addEventListener("input", (e) => {
      const i = e.target.closest("input[data-k]"); if (!i) return;
      V[+i.dataset.k] = parseFloat(i.value) || 0;
      msg.textContent = V[1] ? "⚠ 가운데 초록 칸! 캐릭터가 솟구쳐요. 0으로 돌려요." : V[0] && V[2] ? "두 칸에 숫자 → 비스듬히 가요. 한 칸만!" : V[0] < 0 ? "−를 붙였더니 반대로!" : V[2] ? "파랑 칸은 화면 안쪽(앞뒤)으로 밀어요." : "빨강 칸 숫자를 바꿔 봐요. −를 붙이면?";
    });
  };

  /* 1차시 · 앵커 실험 */
  D.anchor = function (el) {
    const rows = [{ a: true, y: 120, c: "#3FC47C" }, { a: false, y: 40, c: "#FFB454" }];
    el.innerHTML = '<div class="dstage" style="height:230px"><div class="water"></div>' +
      rows.map((r, k) => [0, 1, 2, 3, 4].map((i) => '<i class="st" data-r="' + k + '" style="left:' + (8 + i * 16) + "%;bottom:" + (r.y + i * 14) + "px;background:" + r.c + '"></i>').join("")).join("") + "</div>" +
      '<div class="demo-ctl"><button class="tg" data-r="0"></button><button class="tg" data-r="1"></button><button class="btn sm go" data-go>▶ Play</button><button class="btn sm ghost" data-stop>■ Stop</button></div>';
    function paint() { rows.forEach((r, k) => { const b = el.querySelector('.tg[data-r="' + k + '"]'); b.textContent = (k ? "아래 줄" : "위 줄") + " 앵커 " + (r.a ? "⚓ 켬" : "꺼짐"); b.classList.toggle("off", !r.a); }); }
    el.addEventListener("click", (e) => {
      const t = e.target.closest(".tg"); if (t) { rows[+t.dataset.r].a = !rows[+t.dataset.r].a; paint(); }
      if (e.target.closest("[data-go]")) el.querySelectorAll(".st").forEach((s, n) => { if (!rows[+s.dataset.r].a) { s.style.transition = "bottom " + (0.7 + (n % 5) * 0.12) + "s cubic-bezier(.5,0,1,1), transform .9s"; s.style.bottom = "-30px"; s.style.transform = "rotate(" + (n % 2 ? 40 : -35) + "deg)"; } });
      if (e.target.closest("[data-stop]")) el.querySelectorAll(".st").forEach((s, n) => { s.style.transition = "none"; s.style.transform = ""; s.style.bottom = (rows[+s.dataset.r].y + (n % 5) * 14) + "px"; });
    });
    paint();
  };

  window.DMDemo = D;
})();
