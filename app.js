/* Post-Quantum Cryptography, Explained — interactions */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const SVGNS = "http://www.w3.org/2000/svg";
  const INK = "#141414";

  /* ---------- reveal on scroll ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -8% 0px" });
  $$(".rv").forEach((el) => io.observe(el));

  /* ---------- progress + active nav ---------- */
  const progress = $("#progress");
  const navLinks = $$(".nav a");
  const sections = navLinks.map((a) => $(a.getAttribute("href")));
  const onScroll = () => {
    const h = document.documentElement;
    const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
    progress.style.width = (p * 100).toFixed(2) + "%";
    let idx = -1;
    sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < 140) idx = i; });
    navLinks.forEach((a, i) => a.classList.toggle("active", i === idx));
  };
  document.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Fig 4: lattice ---------- */
  function drawLattice() {
    const svg = $("#lattice");
    if (!svg) return;
    const el = (tag, attrs, parent = svg, text) => {
      const n = document.createElementNS(SVGNS, tag);
      for (const k in attrs) n.setAttribute(k, attrs[k]);
      if (text != null) n.textContent = text;
      parent.appendChild(n);
      return n;
    };
    const b1 = [46, 8], b2 = [14, 42];                // good basis (private)
    const B1 = [2 * b1[0] + b2[0], 2 * b1[1] + b2[1]]; // bad basis (public), same lattice
    const B2 = [3 * b1[0] + 2 * b2[0], 3 * b1[1] + 2 * b2[1]];

    const toCoords = (v, u, w) => { // solve v = a*u + b*w
      const det = u[0] * w[1] - u[1] * w[0];
      return [(v[0] * w[1] - v[1] * w[0]) / det, (u[0] * v[1] - u[1] * v[0]) / det];
    };
    const babai = (t, u, w) => {
      const [a, b] = toCoords(t, u, w).map(Math.round);
      return [a * u[0] + b * w[0], a * u[1] + b * w[1]];
    };
    const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);

    // choose a target near the centre where the bad basis rounds to a clearly wrong point
    let target = [30, -20], best = -1;
    for (let x = -70; x <= 70; x += 3) for (let y = -60; y <= 70; y += 3) {
      const t = [x, y];
      const g = babai(t, b1, b2), bd = babai(t, B1, B2);
      const miss = d(bd, t);
      if (d(g, t) > 16 || miss > 120 || Math.abs(bd[0]) > 170 || bd[1] < -110 || bd[1] > 120) continue;
      if (miss > best) { best = miss; target = t; }
    }

    const panels = [
      { ox: 10, title: "PRIVATE KEY · good basis", sub: "short, nearly perpendicular arrows", u: b1, w: b2, col: "#7aa7ff", good: true },
      { ox: 450, title: "PUBLIC KEY · bad basis", sub: "long, skinny arrows · same grid", u: B1, w: B2, col: "#ff6b35", good: false },
    ];

    panels.forEach((P) => {
      const g = el("g", {});
      el("rect", { x: P.ox, y: 10, width: 420, height: 340, rx: 12, fill: "#f4efe6", stroke: INK, "stroke-width": 2.5 }, g);
      el("text", { x: P.ox + 20, y: 40, class: "svg-mono", "font-size": 13, "font-weight": 700, "letter-spacing": 1 }, g, P.title);
      el("text", { x: P.ox + 20, y: 60, class: "svg-body", "font-size": 13.5, fill: "#3d3a35" }, g, P.sub);
      const cx = P.ox + 210, cy = 205;
      const clipId = "clip" + P.ox;
      const cp = el("clipPath", { id: clipId }, g);
      el("rect", { x: P.ox + 8, y: 74, width: 404, height: 270, rx: 8 }, cp);
      const inner = el("g", { "clip-path": `url(#${clipId})` }, g);

      for (let i = -14; i <= 14; i++) for (let j = -14; j <= 14; j++) {
        const x = cx + i * b1[0] + j * b2[0], y = cy + i * b1[1] + j * b2[1];
        if (x < P.ox - 10 || x > P.ox + 430 || y < 60 || y > 360) continue;
        el("circle", { cx: x, cy: y, r: 3.2, fill: INK }, inner);
      }
      // basis arrows
      [P.u, P.w].forEach((v) => {
        el("line", { x1: cx, y1: cy, x2: cx + v[0], y2: cy + v[1], stroke: INK, "stroke-width": 6, "stroke-linecap": "round" }, inner);
        el("line", { x1: cx, y1: cy, x2: cx + v[0], y2: cy + v[1], stroke: P.col, "stroke-width": 3.2, "stroke-linecap": "round" }, inner);
        el("circle", { cx: cx + v[0], cy: cy + v[1], r: 6, fill: P.col, stroke: INK, "stroke-width": 2.5 }, inner);
      });
      el("circle", { cx, cy, r: 6, fill: "#fffdf8", stroke: INK, "stroke-width": 2.5 }, inner);

      const t = [cx + target[0], cy + target[1]];
      const land = P.good ? babai(target, b1, b2) : babai(target, B1, B2);
      const L = [cx + land[0], cy + land[1]];
      el("line", { x1: t[0], y1: t[1], x2: L[0], y2: L[1], stroke: P.good ? "#138a4c" : "#c2410c", "stroke-width": 2.5, "stroke-dasharray": "6 5" }, inner);
      el("circle", { cx: L[0], cy: L[1], r: 10, fill: P.good ? "#7fdcac" : "#ffd9c7", stroke: INK, "stroke-width": 2.5 }, inner);
      // star target
      const star = [];
      for (let k = 0; k < 10; k++) {
        const r = k % 2 ? 5 : 12, a = -Math.PI / 2 + (k * Math.PI) / 5;
        star.push((t[0] + r * Math.cos(a)).toFixed(1) + "," + (t[1] + r * Math.sin(a)).toFixed(1));
      }
      el("polygon", { points: star.join(" "), fill: "#ffd84d", stroke: INK, "stroke-width": 2.2, "stroke-linejoin": "round" }, inner);

      // label pill
      const msg = P.good ? "✓ rounds to the closest point" : "✗ rounding lands far away";
      el("rect", { x: P.ox + 20, y: 310, width: 236, height: 28, rx: 14, fill: P.good ? "#d6f5e4" : "#ffd9c7", stroke: INK, "stroke-width": 2 }, g);
      el("text", { x: P.ox + 138, y: 329, "text-anchor": "middle", class: "svg-mono", "font-size": 12, "font-weight": 700 }, g, msg);
    });
  }
  drawLattice();

  /* ---------- Fig 5: size bars ---------- */
  const sizes = [
    { n: "ECDSA P-256", k: "classic", pk: 64, sg: 64 },
    { n: "RSA-2048", k: "classic", pk: 256, sg: 256 },
    { n: "ML-KEM-768", k: "PQ key exchange", pk: 1184, sg: 1088 },
    { n: "FN-DSA-512", k: "PQ signature", pk: 897, sg: 666 },
    { n: "ML-DSA-65", k: "PQ signature", pk: 1952, sg: 3309 },
    { n: "SLH-DSA-128s", k: "PQ signature", pk: 32, sg: 7856 },
  ];
  const barsEl = $("#bars");
  if (barsEl) {
    const max = 7856;
    barsEl.innerHTML = sizes.map((s) => `
      <div class="bar-row">
        <div class="lbl">${s.n}<small>${s.k}</small></div>
        <div class="bar-track">
          <div class="bar pk" data-w="${(s.pk / max) * 100}"><span class="bar-val">${s.pk.toLocaleString()} B</span></div>
          <div class="bar sg" data-w="${(s.sg / max) * 100}"><span class="bar-val">${s.sg.toLocaleString()} B</span></div>
        </div>
      </div>`).join("");
    const bio = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        $$(".bar", barsEl).forEach((b, i) => setTimeout(() => { b.style.width = `calc(${b.dataset.w}% * 0.8)`; }, i * 60));
        bio.disconnect();
      });
    }, { threshold: 0.3 });
    bio.observe(barsEl);
  }

  /* ---------- multiply vs factor ---------- */
  const fw = $("#fw-out"), fws = $("#fw-stat"), bw = $("#bw-out"), bws = $("#bw-stat");
  function runFactor(p, q) {
    const t0 = performance.now();
    const n = p * q;
    const t1 = performance.now();
    fw.textContent = `${p.toLocaleString()} × ${q.toLocaleString()} = ${n.toLocaleString()}`;
    fws.textContent = `done in ${(t1 - t0).toFixed(3)} ms · 1 step`;
    bw.textContent = `${n.toLocaleString()} = ? × ?`;
    bws.textContent = "searching…";
    setTimeout(() => {
      const s0 = performance.now();
      let f = 0, steps = 0;
      if (n % 2 === 0) { f = 2; steps = 1; }
      else {
        const lim = Math.floor(Math.sqrt(n));
        for (let d = 3; d <= lim; d += 2) { steps++; if (n % d === 0) { f = d; break; } }
      }
      const ms = Math.max(performance.now() - s0, 0.001);
      bw.textContent = f ? `${f.toLocaleString()} × ${(n / f).toLocaleString()}` : `${n.toLocaleString()} is prime`;
      // extrapolate to RSA-2048 (~10^308 candidates)
      const rate = steps / ms; // candidates per ms
      const log10Years = 308 - Math.log10(rate * 1000 * 3600 * 24 * 365.25);
      bws.textContent = `${steps.toLocaleString()} guesses · ${ms.toFixed(ms < 10 ? 2 : 0)} ms · at this pace RSA-2048 would take ~10^${Math.round(log10Years)} years`;
    }, 60);
  }
  $$("#factor-widget .presets button").forEach((b) => {
    b.addEventListener("click", () => {
      $$("#factor-widget .presets button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      runFactor(+b.dataset.p, +b.dataset.q);
    });
  });
  if (fw) runFactor(61, 53);

  /* ---------- Mosca ---------- */
  const mx = $("#mx"), my = $("#my"), mz = $("#mz");
  function mosca() {
    if (!mx) return;
    const x = +mx.value, y = +my.value, z = +mz.value, MAX = 45;
    $("#mx-v").textContent = x; $("#my-v").textContent = y; $("#mz-v").textContent = z;
    const pct = (v) => (v / MAX) * 100;
    const sy = $("#seg-y"), sx = $("#seg-x"), sz = $("#seg-z");
    sy.style.left = "0%"; sy.style.width = pct(y) + "%";
    sx.style.left = pct(y) + "%"; sx.style.width = pct(x) + "%";
    sx.style.display = x === 0 ? "none" : "flex";
    sz.style.left = "0%"; sz.style.width = pct(z) + "%";
    $("#mline").style.left = pct(z) + "%"; $("#mline2").style.left = pct(z) + "%";
    const v = $("#verdict");
    const gap = x + y - z;
    if (gap > 0) {
      v.className = "verdict bad";
      v.innerHTML = `⚠ x + y = ${x + y} &gt; z = ${z}. Data you encrypt today stays readable to a future attacker for <b>${gap} year${gap === 1 ? "" : "s"}</b> of its life. Start migrating now.`;
    } else {
      v.className = "verdict ok";
      v.innerHTML = `✓ x + y = ${x + y} ≤ z = ${z}. You have ${-gap === 0 ? "zero" : -gap} year${-gap === 1 ? "" : "s"} of margin, <b>if</b> your Q-Day guess is right and nothing speeds up. Remember: attacks only get better.`;
    }
  }
  [mx, my, mz].forEach((r) => r && r.addEventListener("input", mosca));
  mosca();

  /* ---------- LWE ---------- */
  const A = [[2, 3], [4, 1], [1, 5], [3, 2]];
  const S = [3, 5];
  const E = [1, -1, 0, 1];
  let noisy = false;
  const tbl = $("#lwe-table"), out = $("#lwe-out");
  const bvals = () => A.map((a, i) => a[0] * S[0] + a[1] * S[1] + (noisy ? E[i] : 0));
  function renderLwe(sol) {
    if (!tbl) return;
    const b = bvals();
    tbl.innerHTML = A.map((a, i) => {
      let check = "";
      if (sol) {
        const lhs = a[0] * sol[0] + a[1] * sol[1];
        const ok = Math.abs(lhs - b[i]) < 1e-9;
        check = `<td>${i < 2 ? "<span style='color:#6f6a61'>used to solve</span>" : (ok ? "✓ matches" : `✗ gives ${+lhs.toFixed(2)}`)}</td>`;
      }
      const hint = noisy && E[i] !== 0 ? ` <span class="noise">(hidden noise ${E[i] > 0 ? "+" : ""}${E[i]})</span>` : "";
      return `<tr><td>eq ${i + 1}</td><td>${a[0]}x + ${a[1]}y</td><td>=</td><td class="res">${b[i]}${hint}</td>${check}</tr>`;
    }).join("");
  }
  function solveLwe() {
    const b = bvals();
    const [a1, a2] = A;
    const det = a1[0] * a2[1] - a1[1] * a2[0];
    const x = (b[0] * a2[1] - a1[1] * b[1]) / det;
    const y = (a1[0] * b[1] - b[0] * a2[0]) / det;
    renderLwe([x, y]);
    const ok = A.every((a, i) => Math.abs(a[0] * x + a[1] * y - b[i]) < 1e-9);
    out.innerHTML = ok
      ? `<b>x = ${x}, y = ${y}</b>. It checks out against every equation. Without noise, the secret falls right out.`
      : `<b>x = ${+x.toFixed(2)}, y = ${+y.toFixed(2)}</b>. That doesn't fit the other equations. The real secret is x = 3, y = 5, but the noise hides it. Now imagine 768 unknowns and every number wrapping around a modulus.`;
  }
  $$("#lwe .toggle button").forEach((b) => b.addEventListener("click", () => {
    noisy = b.dataset.noise === "1";
    $$("#lwe .toggle button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    renderLwe();
    out.textContent = 'Press "Solve" to find x and y from the first two equations, then check them against the rest.';
  }));
  const solveBtn = $("#lwe-solve");
  if (solveBtn) solveBtn.addEventListener("click", solveLwe);
  renderLwe();

  /* ---------- glossary search ---------- */
  const gq = $("#gq"), terms = $$("#gloss .term"), gcount = $("#gcount");
  const updateGloss = () => {
    const q = (gq.value || "").trim().toLowerCase();
    let n = 0;
    terms.forEach((t) => { const hit = !q || t.textContent.toLowerCase().includes(q); t.hidden = !hit; if (hit) n++; });
    gcount.textContent = `${n} / ${terms.length}`;
  };
  if (gq) { gq.addEventListener("input", updateGloss); updateGloss(); }

  /* ---------- resource filters ---------- */
  $$(".filters button").forEach((b) => b.addEventListener("click", () => {
    $$(".filters button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    const f = b.dataset.f;
    $$(".res").forEach((r) => { r.hidden = f !== "all" && r.dataset.c !== f; });
  }));

  /* ---------- copy link ---------- */
  const share = $("#share");
  if (share) share.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(location.href.split("#")[0]); share.textContent = "Copied ✓"; }
    catch { share.textContent = location.href.split("#")[0]; }
    setTimeout(() => (share.textContent = "Copy link"), 2200);
  });

  // Newsletter: Beehiiv's loader inserts the form; swap the fallback button out only once the
  // form has actually sized itself. Beehiiv hides the form for people who already subscribed
  // (it marks the script with data-bhv-suppressed), so show a thank-you instead.
  const nlForm = document.querySelector('.nl-form');
  const nlEmbed = nlForm && nlForm.querySelector('.nl-embed');
  if (nlEmbed) {
    const update = () => {
      const script = nlEmbed.querySelector('script[data-beehiiv-form]');
      if (script && script.getAttribute('data-bhv-suppressed')) {
        nlForm.classList.add('is-subbed'); nlForm.classList.remove('has-embed'); return;
      }
      const f = nlEmbed.querySelector('iframe');
      nlForm.classList.toggle('has-embed', !!(f && f.getAttribute('data-bhv-sized')));
    };
    new MutationObserver(update).observe(nlEmbed, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-bhv-sized', 'data-bhv-suppressed'] });
    update();
  }
})();
