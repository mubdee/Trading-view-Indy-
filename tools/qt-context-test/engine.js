// เครื่องคิดแยก V5.4.3 (กราฟ M15): SSMT · PSP (ครบตัวกรอง) · FVG/OB ที่ควรขึ้น · แถว "ล่าสุด" · รอบวัน/6 ชม. · โซนแคบ
// ใช้ window.__D[sy][tf] = [[t,o,h,l,c],…] · ฤดูหนาว NY (วันเทรดเริ่ม 23:00 UTC)
window.FK = (() => {
  const dy = t => Math.floor((t + 3600) / 86400), mn = t => ((t + 3600) % 86400) / 60, wd = d => (d + 4) % 7, th = t => new Date(t * 1000 + 252e5).toISOString().slice(5, 16);
  const PR = {XAU: 'XAG', NAS: 'SPX'}, D = (s, f) => window.__D[s][f], SEC = {60: 3600, 240: 14400}, N = x => x == null || Number.isNaN(x);
  const endT = (B, i, f) => i + 1 < B.length ? Math.min(B[i + 1][0], B[i][0] + SEC[f]) : B[i][0] + SEC[f];
  const prep = s => {
    const M = D(s, '15'), X = new Map(D(PR[s], '15').map(q => [q[0], q])), day = {}, dB = D(s, '1D').map(b => [dy(b[0] + 43200), b[2], b[3], b[4]]);
    M.forEach((q, i) => { const d = dy(q[0]), o = day[d] = day[d] || {i0: i, H: -1e9, L: 1e9}; o.H = Math.max(o.H, q[2]); o.L = Math.min(o.L, q[3]); o.i1 = i; });
    const info = {};
    for (const d of Object.keys(day).map(Number)) {
      const P = dB.filter(b => b[0] < d), l14 = P.slice(-14), p = P[P.length - 1]; let mo = d; while (wd(mo) !== 1) mo--;
      const wk = dB.filter(b => b[0] >= mo - 7 && b[0] < mo), mon = dB.find(b => b[0] === mo), c = P.map(b => b[3]), n = c.length - 1; let den = 0; for (let k = 0; k < 20; k++) den += Math.abs(c[n - k] - c[n - k - 1]);
      const as = M.filter(q => dy(q[0]) === d && mn(q[0]) >= 120 && mn(q[0]) < 360);
      info[d] = {PDH: p[1], PDL: p[2], PWH: Math.max(...wk.map(b => b[1])), PWL: Math.min(...wk.map(b => b[2])), MH: d > mo && mon ? mon[1] : NaN, ML: d > mo && mon ? mon[2] : NaN, mo, adr: l14.reduce((a, b) => a + b[1] - b[2], 0) / l14.length, er: (c[n] - c[n - 20]) / den, AH: Math.max(...as.map(q => q[2])), AL: Math.min(...as.map(q => q[3]))};
    }
    // MSNR H1 · H4 · D ที่ "แสดง" (A/V H1 = pivot 10 · H4 = pivot 3) + RBS / SBR / QM พร้อมเวลาเกิด · แตะ · ตาย
    const Z = [], idx = t => { let a = 0, b = M.length; while (a < b) { const m = a + b >> 1; M[m][0] < t ? a = m + 1 : b = m; } return a; };
    for (const f of ['60', '240', '1D']) {
      const B = D(s, f), n = B.length, C = B.map(b => b[4]), H = B.map(b => b[2]), L = B.map(b => b[3]), E = B.map((b, i) => f === '1D' ? (i + 1 < n ? B[i + 1][0] : b[0] + 86400) : endT(B, i, f));
      const piv = (j, g, l) => { if (j < l || j + l >= n) return false; for (let k = 1; k <= l; k++) if (g * C[j - k] > g * C[j] || g * C[j + k] >= g * C[j]) return false; return true; };
      const life = (p, g, i, tag) => { let dead = 1e18, u = 1e18; for (let k = i + 1; k < n; k++) if (g * C[k] > g * p) { dead = E[k]; break; } for (let k = idx(E[i]); k < M.length && M[k][0] < dead; k++) if (g > 0 ? M[k][2] >= p : M[k][3] <= p) { u = M[k][0]; break; } Z.push({p, g, add: E[i], u, dead, tag: tag + ' ' + f}); return dead; };
      const pre = (j, g, l) => { for (let k = j + 2; k <= j + l; k++) if (g > 0 ? H[k] >= C[j] : L[k] <= C[j]) return true; return false; };
      for (const g of [1, -1]) {
        const P = []; let re = -1, pd = null;
        for (let i = 6; i < n - 1; i++) {
          const j = i - 3, a = piv(j, g, 3);
          if (a) { if (f === '240' && !pre(j, g, 3)) life(C[j], g, i, g > 0 ? 'A' : 'V'); for (let k = i + 1; k < n - 1; k++) if (g * C[k] > g * C[j]) { life(C[j], -g, k, g > 0 ? 'RBS' : 'SBR'); break; } const ls = P[P.length - 1]; if (ls != null && g * C[j] > g * C[ls] && re > ls) pd = {ls, x: C[re], f: j + 1}; P.push(j); }
          if (piv(j, -g, 3)) { const ls = P[P.length - 1]; if (ls == null || !(g * C[j] > g * C[ls])) re = j; }
          if (pd) for (let k = Math.max(pd.f, i - 2); k <= i; k++) if (g * C[k] < g * pd.x) { life(C[pd.ls], g, i, 'QM'); pd = null; break; }
        }
        if (f === '60') for (let i = 20; i < n - 1; i++) if (piv(i - 10, g, 10) && !pre(i - 10, g, 10)) life(C[i - 10], g, i, g > 0 ? 'A' : 'V');
      }
    }
    const F = []; for (const f of ['60', '240']) { const B = D(s, f); for (let i = 6; i + 2 < B.length; i++) { const a = B[i - 1], b = B[i], c = B[i + 1], bd = Math.abs(b[4] - b[1]), av = [0, 1, 2, 3, 4].reduce((x, k) => x + Math.abs(B[i - k][4] - B[i - k][1]), 0) / 5; const up = c[3] > a[2] && b[4] > b[1], dn = c[2] < a[3] && b[4] < b[1]; if (!(up || dn) || !(bd > av && b[2] - Math.max(b[1], b[4]) < bd * .36 && Math.min(b[1], b[4]) - b[3] < bd * .36)) continue; const o = {f, d: up ? 1 : -1, t0: up ? c[3] : a[3], b0: up ? a[2] : c[2], add: endT(B, i + 1, f)}; o.u = 1e18; o.full = 1e18; for (let k = idx(o.add); k < M.length; k++) { if (o.u > 1e17 && (up ? M[k][3] <= o.t0 : M[k][2] >= o.b0)) o.u = M[k][0]; if (up ? M[k][3] <= o.b0 : M[k][2] >= o.t0) { o.full = M[k][0]; break; } } F.push(o); } }
    return {M, X, day, info, Z, F, idx};
  };
  const zone = (S, p, d, t, now, tl) => {
    for (const v of S.F) if (v.d === d && v.add <= t && v.full > now) { let t1 = v.t0, b1 = v.b0; for (let k = S.idx(v.add); k < S.M.length && S.M[k][0] <= now; k++) d > 0 ? t1 = Math.min(t1, S.M[k][3]) : b1 = Math.max(b1, S.M[k][2]); if (p <= t1 + tl && p >= b1 - tl) return 'FVG'; }
    for (const m of S.Z) if (m.g * d < 0 && m.add <= t && m.dead > now && Math.abs(m.p - p) <= tl && (m.u > now || dy(m.u) === dy(now))) return m.tag + '@' + m.p;
    return '';
  };
  const swept = (S, e, g, t, c, i) => { const d = dy(S.M[i][0]), I = S.info[d], U = m => d * 86400 - 3600 + m * 60, m = mn(S.M[i][0]); const L = g > 0 ? [[I.PDH, U(0)], [I.PWH, 0], [m >= 360 ? I.AH : NaN, U(360)], [I.MH, (I.mo + 1) * 86400 - 3600]] : [[I.PDL, U(0)], [I.PWL, 0], [m >= 360 ? I.AL : NaN, U(360)], [I.ML, (I.mo + 1) * 86400 - 3600]]; return L.some(x => g * e > g * x[0] && g * c < g * x[0] && t >= x[1]); };
  const sw2 = (r, x) => { const a = x[0] > r[0], b = x[1] < r[1]; return a && b ? 2 : a ? 1 : b ? -1 : 0; };
  // รอบ: ทิศ (k = กรอบที่ใช้, s = ฝั่งที่กวาด) ณ จบแท่ง i
  const cyc = (S, i, len) => { const q0 = S.M[i][0], d = dy(q0), a = len === 360 ? 0 : Math.floor(mn(q0) / 360) * 360, U = m => d * 86400 - 3600 + m * 60, q = Math.floor((mn(q0) - a) / len), R = [0, 1, 2, 3].map(j => { let h = -1e9, l = 1e9; for (let k = S.idx(U(a + j * len)); k <= i && S.M[k][0] < U(a + (j + 1) * len); k++) { h = Math.max(h, S.M[k][2]); l = Math.min(l, S.M[k][3]); } return [h, l]; }); if (!q) return {q, k: 0, s: 0}; const s2 = sw2(R[0], R[1]); let k, s; if (q === 1 || q === 2 && Math.abs(s2) === 1) { k = 1; s = s2; } else if (Math.abs(s2) === 1) { k = 3; s = sw2(R[2], R[3]); } else { const s3 = sw2(R[1], R[2]); if (q === 2 || Math.abs(s3) === 1) { k = 2; s = s3; } else { k = 3; s = sw2(R[2], R[3]); } } const o = {q, k, s, H: R[k - 1][0], L: R[k - 1][1], x: NaN, xb: NaN, xt: 0, rt: false}; if (Math.abs(s) === 1) { let on = false; for (let j = S.idx(U(a + k * len)); j <= i; j++) { const b = S.M[j]; if (!on) on = s > 0 ? b[2] > o.H : b[3] < o.L; if (!on) continue; if (s * b[4] > (N(o.x) ? 1e300 : o.x)) o.rt = false; const hh = s > 0 ? b[2] : -b[3]; if (!(hh <= o.x)) { o.x = hh; o.xb = s > 0 ? Math.max(b[1], b[4]) : -Math.min(b[1], b[4]); o.xt = b[0]; } if (b[4] < o.H && b[4] > o.L) o.rt = true; } } return o; };
  const dir = c => Math.abs(c.s) === 1 ? -c.s : 0;
  const run = (s, from) => {
    const S = prep(s), {M, X, info} = S, ev = [], st = {}, i0 = S.idx(from), lastT = M[M.length - 1][0]; const pq = [];
    const snap = []; let pc = {}; // PSP
    const psp = (key, z, w, prev, close, i, tEnd, a) => { const P = pc[key] = pc[key] || {c: null}; const I = info[dy(M[i][0])], tl = .3 * .06 * I.adr; const loc = q => swept(S, q.p, -q.d, q.t, close, i) || zone(S, q.p, q.d, q.t, M[i][0], tl) !== ''; if (P.c) { const c = P.c; P.c = null; if (c.d > 0 ? z[3] >= c.p : z[2] <= c.p) { if ((c.lc || loc(c)) && !(c.d > 0 ? a.be && !a.bu : a.bu && !a.be)) ev.push({k: 'P', tf: key, d: c.d, p: c.p, t: tEnd}); else ev.push({k: 'p-', tf: key, d: c.d, p: c.p, t: tEnd, why: (c.lc || loc(c)) ? 'SSMT สวน' : 'ไม่อยู่โซน/ไม่กวาด'}); } } if (!w || prev.length < 10) return; const lo = Math.min(...prev.map(q => q[3])), hi = Math.max(...prev.map(q => q[2])), r = z[2] - z[3], dv = (z[4] - z[1]) * (w[4] - w[1]) < 0, m = mn(z[0]), len = key === 'H1' ? 60 : 15; if (m + len > 1365 || m < 15) return; const d = dv && z[3] < lo && r > 0 && Math.min(z[1], z[4]) - z[3] >= .4 * r ? 1 : dv && z[2] > hi && r > 0 && z[2] - Math.max(z[1], z[4]) >= .4 * r ? -1 : 0; if (d) { const c = {d, p: d > 0 ? z[3] : z[2], t: z[0]}; if (key === 'H1') { const j = S.idx(z[0]); for (let k = j; k < j + 4 && k < M.length; k++) if ((d > 0 ? M[k][3] : M[k][2]) === c.p) { c.t = M[k][0]; } } c.lc = loc(c); P.c = c; } };
    const H1 = D(s, '60'), W1 = new Map(D(PR[s], '60').map(q => [q[0], q]));
    for (let i = i0; i < M.length; i++) {
      const b = M[i], w = X.get(b[0]), d = dy(b[0]), m = mn(b[0]), I = info[d], e7 = .06 * I.adr, tl = .3 * e7, roll = m >= 1365 || m < 15; const mainD = b[0] > lastT - 432000 ? dir(cyc(S, i, 360)) : 0;
      const Ly = []; for (const len of [360, 90]) for (const g of [1, -1]) {
        const K = len + '|' + g, u = d * 1440 / len + Math.floor(m / len), o = st[K] = st[K] || {m: NaN, p: NaN, mP: NaN, pP: NaN, r: null, id: null}; const ex = q => q ? (roll ? Math.max(g * q[1], g * q[4]) : g > 0 ? q[2] : -q[3]) : NaN, v = ex(b), y = ex(w); const isR = o.id != null && u !== o.id;
        const chk = r => { if (!r || r.st !== 1) return; const a = r.mx - r.rM, q = r.px - r.rP, mg = a > 0 && a >= .1 * e7 || q > 0 && q / Math.abs(w ? w[4] : NaN) >= .1 * e7 / b[4]; const tr = mainD === -g || !(Math.abs(I.er) >= .3 && (g > 0 ? I.er > 0 : I.er < 0)); if (mg && tr && !r.lF && r.pX !== r.ext) { r.pX = r.ext; r.z = zone(S, g * r.ext, -g, r.e15 + 899, b[0], tl); } r.pv = mg && tr && (r.lF || !!r.z); };
        if (o.id != null) {
          if (isR) { o.mP = o.m; o.pP = o.p; o.mB = NaN; const r = o.r; if (r && r.st === 1) { r.st = 2; r.left = 2; r.ok = r.pv && !r.nb; if (r.ok) ev.push({k: 'S', L: len, g, t: b[0], y: g * r.ext}); else ev.push({k: 's-', L: len, g, t: b[0], y: g * r.ext, why: r.nb ? 'ปิดเลยจุดสุด' : 'กรอง'}); } else if (r) { r.left--; if (r.left <= 0) o.r = null; } o.m = v; o.p = y; o.e = b[0]; }
          else { if (v > o.m) { o.m = v; o.e = b[0]; } if (N(o.p) || y > o.p) o.p = N(y) ? o.p : y; }
          let r = o.r; if (r) { r.mx = Math.max(r.mx, v); if (!N(y)) r.px = Math.max(r.px, y); if (r.mx > r.rM && r.px > r.rP) o.r = r = null; else if (v > r.ext) { r.ext = v; r.e15 = b[0]; r.lF = false; } }
          if (![o.mP, o.pP, o.p, y, o.m].some(N) && (o.m > o.mP) !== (o.p > o.pP) && (!r || r.u !== u && !r.ok)) o.r = r = {st: 1, u, rM: o.mP, rP: o.pP, mx: o.m, px: o.p, ext: o.m, e15: o.e, lF: false, ok: false, pv: false, eB: NaN, nb: false};
          chk(o.r);
          // M15 ปิด
          r = o.r; if (r) { const c = g * b[4]; if (!N(r.eB) && c > Math.max(r.eB, r.rM)) { o.r = r = null; } else { r.nb = N(r.eB) && c > (N(o.mB) ? r.rM : Math.max(o.mB, r.rM)); r.eB = r.ext; r.lF = r.lF || swept(S, g * r.ext, g, r.e15, b[4], i); } } o.mB = o.m; chk(o.r);
        } else if (i > i0) { /* ช่วงแรกไม่เต็ม Q */ }
        o.id = u; Ly.push(o.r && {L: len, g, st: o.r.st, ok: o.r.ok, pv: o.r.pv, y: g * o.r.ext, u: o.r.u});
      }
      const a = {be: Ly.some(r => r && r.ok && r.g > 0), bu: Ly.some(r => r && r.ok && r.g < 0)};
      psp('M15', b, w, M.slice(Math.max(0, i - 10), i), b[4], i, b[0] + 900, a);
      const nx = M[i + 1]; if (nx && Math.floor(nx[0] / 3600) !== Math.floor(b[0] / 3600)) { const j = H1.findIndex(q => q[0] === Math.floor(b[0] / 3600) * 3600); if (j >= 10) { const i2 = i + 1; psp('H1', H1[j], W1.get(H1[j][0]), H1.slice(j - 10, j), b[4], i, nx[0], a); } }
      snap.push({t: b[0] + 900, Ly: Ly.filter(r => r && (r.ok || r.st === 1 && r.pv))});
    }
    return {S, ev, snap};
  };
  return {run, prep, cyc, dir, zone, swept, dy, mn, wd, th, D, endT};
})();
