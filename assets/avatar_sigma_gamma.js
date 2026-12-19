// Generator for the profile visuals: GitHub avatar (1000x1000) and LinkedIn/README banner (1584x396).
// Motif: Hasse lattice of the divisors of 30 read as an automaton (Sigma = initial state, Gamma = accepting state,
// "+1" self-loop), a baobab drawn as printed-circuit traces, and a finite-element mesh as the ground.
// Usage: node avatar_sigma_gamma.js  -> writes avatar.svg and banner.svg next to the script.

function svgLib() {
  const CX = 500, CY = 500, R = 500, W = 1000;
  const TEAL = "#2EC4B6", INK = "#EAF2FF", EDGE = "#7FA0D2", GA = "#FFC94A", GB = "#F08C00";
  const COPPER = "#C9B08A", COPPER_DARK = "#8E7756", BOARD = "#0C1E40", GROUND = 832;
  const JET = ["#1B2A8C", "#1F4FD1", "#1E8FE0", "#1FC2D6", "#3FD48F", "#A6DE45", "#F2D33A", "#F5A02A", "#EE6223", "#D12A1F"];
  const SERIF = "'Latin Modern Roman','Cambria Math',Cambria,'Times New Roman',serif";
  const SANS = "'DM Sans','Segoe UI',Arial,sans-serif";
  const POS = { 1: [494, 742], 2: [322, 568], 3: [494, 578], 5: [666, 568], 6: [300, 382], 10: [494, 360], 15: [688, 382], 30: [494, 212] };
  const NR = { 1: 50, 30: 60 };
  const EDGES = [[1, 2], [1, 3], [1, 5], [2, 6], [2, 10], [3, 6], [3, 15], [5, 10], [5, 15], [6, 30], [10, 30], [15, 30]];
  const HL = new Set(["1-3", "3-6", "3-15"]);
  const f = v => (+v).toFixed(1);

  // PCB tree: a bus of 7 parallel traces up the trunk, fanning out with 45-degree bends; vias at every end.
  function pcbTree() {
    const s = 30, w = 15, xs = [];
    for (let i = 0; i < 7; i++) xs.push(CX - 6 + (i - 3) * s);
    const left = [[735, 250, 300, 70], [690, 165, 215, 55], [645, 85, 150, 0]];
    const paths = [];
    left.forEach(([ys, run, ytop, run2], k) => {
      for (const side of [-1, 1]) {
        const x0 = side < 0 ? xs[k] : xs[6 - k];
        const x1 = x0 + side * run, y1 = ys - run;
        const p = [[x0, GROUND + 4], [x0, ys], [x1, y1], [x1, ytop + run2]];
        if (run2) p.push([x1 + side * run2, ytop]);
        paths.push(p);
      }
    });
    paths.push([[xs[3], GROUND + 4], [xs[3], 120]]);
    const stubs = [[[xs[0] - 250, 470], -1, 70], [[xs[6] + 250, 470], 1, 70], [[xs[1] - 165, 380], -1, 50], [[xs[5] + 165, 380], 1, 50]];
    for (const [[x, y], sg, L] of stubs) paths.push([[x, y], [x + sg * L, y - L], [x + sg * L, y - L - 40]]);
    let b = "";
    for (const p of paths)
      b += `<path d="M ${p.map(q => f(q[0]) + " " + f(q[1])).join(" L ")}" fill="none" stroke="${COPPER}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    for (const [[x, y]] of stubs) b += `<circle cx="${x}" cy="${y}" r="${f(w * 0.9)}" fill="${COPPER}"/>`;
    for (const p of paths) {
      const [x, y] = p[p.length - 1];
      b += `<circle cx="${f(x)}" cy="${f(y)}" r="24" fill="${COPPER}"/><circle cx="${f(x)}" cy="${f(y)}" r="10" fill="${BOARD}"/>`;
    }
    for (const x of xs) b += `<rect x="${x - 12}" y="${GROUND - 18}" width="24" height="26" rx="4" fill="${COPPER_DARK}"/>`;
    return `<g opacity="0.95">${b}</g>`;
  }

  // FE ground: graded points, Bowyer-Watson Delaunay, banded scalar field (jet colormap).
  function feGround(o) {
    o = o || {};
    const GW = o.w || 1000, GY = o.gy || GROUND, GH = o.h || 1000, hmin = o.hmin || 13, hmax = o.hmax || 50, hd = o.hd || 85, fd = o.fd || 60, cd = o.cd || 70, cx0 = o.cx || CX, cw = o.cw || 130;
    const hot = o.hot || [[CX - 110, GROUND], [CX + 110, GROUND]];
    let seed = 7;
    const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const h = (x, y) => hmin + hmax * (1 - Math.exp(-Math.min(...hot.map(([a, b]) => Math.hypot(x - a, y - b))) / hd));
    const P = [];
    for (let x = -20; x <= GW + 20; x += h(x, GY)) P.push([x, GY]);
    for (let xb = -20; xb <= GW + 40; xb += 60) P.push([xb, GH + 10]);
    for (let i = 0; i < 40000; i++) {
      const cx = -20 + (GW + 40) * rnd(), cy = GY + 6 + (GH + 4 - GY) * rnd(), r = 0.85 * h(cx, cy);
      if (P.every(([px, py]) => (cx - px) ** 2 + (cy - py) ** 2 >= r * r)) P.push([cx, cy]);
    }
    const pts = P.concat([[-50000, -50000], [60000, -50000], [5000, 90000]]);
    const n = P.length;
    let tris = [[n, n + 1, n + 2]];
    const circ = t => {
      const [ax, ay] = pts[t[0]], [bx, by] = pts[t[1]], [cx, cy] = pts[t[2]];
      const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
      const ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / d;
      const uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / d;
      return [ux, uy, (ax - ux) ** 2 + (ay - uy) ** 2];
    };
    let cc = tris.map(circ);
    for (let i = 0; i < n; i++) {
      const [px, py] = pts[i], bad = [], keep = [], keepC = [];
      tris.forEach((t, j) => { const c = cc[j]; ((px - c[0]) ** 2 + (py - c[1]) ** 2 < c[2]) ? bad.push(t) : (keep.push(t), keepC.push(c)); });
      const edges = new Map();
      for (const t of bad) for (const [a, b] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) {
        const k = a < b ? a + "," + b : b + "," + a;
        edges.set(k, edges.has(k) ? null : [a, b]);
      }
      tris = keep; cc = keepC;
      for (const e of edges.values()) if (e) { const t = [e[0], e[1], i]; tris.push(t); cc.push(circ(t)); }
    }
    tris = tris.filter(t => t.every(k => k < n));
    const field = (x, y) => {
      let v = hot.reduce((s, [a, b]) => s + Math.exp(-Math.hypot(x - a, y - b) / fd), 0);
      if (x > cx0 - cw && x < cx0 + cw) v += 0.55 * Math.exp(-(y - GY) / cd);
      return v;
    };
    const vals = tris.map(t => field((pts[t[0]][0] + pts[t[1]][0] + pts[t[2]][0]) / 3, (pts[t[0]][1] + pts[t[1]][1] + pts[t[2]][1]) / 3));
    const vmax = Math.max(...vals);
    let b = "";
    tris.forEach((t, j) => {
      const k = Math.min(JET.length - 1, Math.floor(JET.length * (vals[j] / vmax) ** 0.6));
      const [a, c, d] = t.map(q => pts[q]);
      b += `<path d="M ${f(a[0])} ${f(a[1])} L ${f(c[0])} ${f(c[1])} L ${f(d[0])} ${f(d[1])} Z" fill="${JET[k]}" stroke="#0A1A33" stroke-width="1.3" stroke-opacity="0.6" stroke-linejoin="round"/>`;
    });
    return `<g opacity="0.92">${b}</g>`;
  }

  function arrow(x1, y1, x2, y2, r1, r2, col, w, head) {
    const d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d;
    const ax = x1 + ux * (r1 + 8), ay = y1 + uy * (r1 + 8), tx = x2 - ux * (r2 + 6), ty = y2 - uy * (r2 + 6);
    const bx = tx - ux * head, by = ty - uy * head, hf = head * 0.62;
    return `<path d="M ${f(ax)} ${f(ay)} L ${f(bx + ux * 2)} ${f(by + uy * 2)}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>` +
      `<path d="M ${f(tx)} ${f(ty)} L ${f(bx - uy * hf)} ${f(by + ux * hf)} L ${f(bx + uy * hf)} ${f(by - ux * hf)} Z" fill="${col}" stroke-linejoin="round"/>`;
  }

  // Hasse lattice of the divisors of 30 read as an automaton: Sigma = 1 (initial), Gamma = 30 (accepting).
  function automaton() {
    let b = "";
    for (const [a, c] of EDGES) { const [x1, y1] = POS[a], [x2, y2] = POS[c]; b += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${BOARD}" stroke-width="26" stroke-opacity="0.75"/>`; }
    for (const [a, c] of EDGES) {
      const [x1, y1] = POS[a], [x2, y2] = POS[c], hl = HL.has(a + "-" + c);
      b += arrow(x1, y1, x2, y2, NR[a] || 42, NR[c] || 42, hl ? "#FFFFFF" : EDGE, hl ? 12 : 8, hl ? 30 : 24);
    }
    const [sx, sy] = POS[1];
    b += arrow(240, sy, sx, sy, 0, NR[1], "#FFFFFF", 12, 30);
    const [gx, gy] = POS[30];
    b += `<path d="M ${gx + 40} ${gy - 46} C ${gx + 70} ${gy - 150}, ${gx + 200} ${gy - 90}, ${gx + 82} ${gy - 14}" fill="none" stroke="${GB}" stroke-width="12" stroke-linecap="round"/>`;
    b += `<path d="M ${gx + 64} ${gy - 4} l 46 -6 l -22 -38 z" fill="${GB}"/>`;
    b += `<text x="${gx + 168}" y="${gy - 92}" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="46" fill="${GA}">+1</text>`;
    for (const k of Object.keys(POS)) {
      const n = +k, [x, y] = POS[k];
      if (n === 1 || n === 30) {
        const r = NR[n], fs = n === 1 ? 76 : 92;
        b += `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#gold)" stroke="${BOARD}" stroke-width="6"/>`;
        b += `<text x="${x}" y="${Math.round(y + fs * 0.34)}" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="${fs}" fill="${BOARD}">${n === 1 ? "\u03A3" : "\u0393"}</text>`;
      } else {
        const fs = n < 10 ? 36 : 32;
        b += `<circle cx="${x}" cy="${y}" r="40" fill="${BOARD}" stroke="${TEAL}" stroke-width="8"/>`;
        b += `<text x="${x}" y="${Math.round(y + fs * 0.36)}" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="${fs}" fill="${INK}">${n}</text>`;
      }
    }
    return b;
  }

  const gold = `<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${GA}"/><stop offset="1" stop-color="${GB}"/></linearGradient>`;
  return { pcbTree, feGround, automaton, gold };
}

function buildAvatarSVG() {
  const L = svgLib();
  const defs = `<radialGradient id="bg" cx="50%" cy="42%" r="62%"><stop offset="0" stop-color="#1A3466"/><stop offset="1" stop-color="#081631"/></radialGradient>` +
    L.gold + `<clipPath id="disc"><circle cx="500" cy="500" r="500"/></clipPath>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000"><defs>${defs}</defs>` +
    `<g clip-path="url(#disc)"><rect width="1000" height="1000" fill="url(#bg)"/>${L.pcbTree()}${L.feGround()}${L.automaton()}</g></svg>`;
}

function buildBannerSVG() {
  const L = svgLib(), W = 1584, H = 396, S = 0.34, TX = 1152, TY = 53, GY = 832 * S + TY;
  const X = v => v * S + TX;
  const ground = L.feGround({ w: W, gy: GY, h: H, hmin: 5, hmax: 19, hd: 90, fd: 75, cd: 45, cx: X(494), cw: 44, hot: [[X(384), GY], [X(604), GY]] });
  const SANS = "'DM Sans','Segoe UI',Arial,sans-serif";
  const text = `<text x="452" y="140" font-family="${SANS}" font-weight="700" font-size="38" fill="#F4F7FC">Engineering leadership, model to product</text>` +
    `<rect x="454" y="160" width="92" height="6" rx="3" fill="#F4A300"/>` +
    `<text x="452" y="212" font-family="${SANS}" font-size="23" fill="#B9C8E2">MBSE \u00B7 CAE &amp; Simulation \u00B7 Mathematics</text>` +
    `<text x="452" y="248" font-family="${SANS}" font-size="23" fill="#B9C8E2">Automotive \u00B7 Thermal &amp; nuclear energy \u00B7 Rail</text>`;
  const defs = `<linearGradient id="bgb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#06122A"/><stop offset="0.7" stop-color="#12305A"/><stop offset="1" stop-color="#0A1A33"/></linearGradient>` +
    L.gold + `<clipPath id="frame"><rect width="${W}" height="${H}"/></clipPath>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${defs}</defs>` +
    `<g clip-path="url(#frame)"><rect width="${W}" height="${H}" fill="url(#bgb)"/>` +
    `<g transform="translate(${TX} ${TY}) scale(${S})">${L.pcbTree()}</g>${ground}` +
    `<g transform="translate(${TX} ${TY}) scale(${S})">${L.automaton()}</g>${text}</g></svg>`;
}

if (typeof module !== "undefined") {
  module.exports = { buildAvatarSVG, buildBannerSVG };
  if (require.main === module) {
    const fs = require("fs"), path = require("path");
    fs.writeFileSync(path.join(__dirname, "avatar.svg"), buildAvatarSVG());
    fs.writeFileSync(path.join(__dirname, "banner.svg"), buildBannerSVG());
  }
}
