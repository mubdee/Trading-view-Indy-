// ตัวตรวจอิสระ: คิดเส้น/กล่อง/ป้ายจากแท่งดิบ แล้วเทียบกับที่อินดี้วาด ณ เวลา T (วินาที) · ฤดูหนาว NY (วันเทรดเริ่ม 23:00 UTC)
// ใช้: window.__D[sy][tf] = [[t,o,h,l,c],…] · CK.all(sy, tf, drawn{labels,boxes}, T)
window.CK = (() => {
  const dy = t => Math.floor((t + 3600) / 86400), mn = t => ((t + 3600) % 86400) / 60, wd = d => (d + 4) % 7;
  const dyd = t => Math.floor((t + (t < 1793512800 && t > 1772953200 ? 7200 : 3600)) / 86400);   // วันเทรดตามเวลาออมแสง NY (8 มี.ค. – 1 พ.ย. 2026)
  const th = t => new Date(t * 1000 + 252e5).toISOString().slice(5, 16);
  const SEC = {5: 300, 15: 900, 30: 1800, 60: 3600, 240: 14400, '1D': 86400}, NM = {5: 'M5', 15: 'M15', 30: 'M30', 60: 'H1', 240: 'H4', '1D': 'D'};
  const D = (sy, tf) => window.__D[sy][tf];
  const end = (B, i, tf) => i + 1 < B.length ? Math.max(B[i][0] + 1, Math.min(B[i + 1][0], tf === '1D' ? 9e12 : B[i][0] + SEC[tf])) : B[i][0] + SEC[tf];
  const fine = (sy, a, b) => { const M = D(sy, 5)[0][0] <= a ? D(sy, 5) : D(sy, 15)[0][0] <= a ? D(sy, 15) : D(sy, 60); return M.filter(x => x[0] >= a && x[0] < b); };
  const rng = X => X.length ? [Math.max(...X.map(q => q[2])), Math.min(...X.map(q => q[3])), X[0][1], X[X.length - 1][4]] : [NaN, NaN, NaN, NaN];
  const adr = (sy, T) => { const B = D(sy, '1D').filter((b, i, a) => end(a, i, '1D') <= T - 1 && dy(b[0] + 43200) < dy(T - 1)).slice(-14); return B.reduce((s, b) => s + b[2] - b[3], 0) / B.length; };
  const parse = L => { const o = []; for (const l of L) { let p = []; for (const x of String(l.text).split(' · ')) { const m = x.match(/^(.*?)(?: (\d+(?:\.\d+)?))?$/); p.push(m[1]); if (m[2]) { for (const q of p) o.push([q, +m[2]]); p = []; } } } return o; };
  // ───── MSNR / QM (กฎ pivot ของ Pine: ซ้ายเท่ากันได้ ขวาต้องต่าง)
  const lv = (sy, T, ct) => {
    const out = [], cut = T - SEC[ct];
    for (const tf of ['5', '15', '30', '60', '240', '1D']) {
      const B = D(sy, tf); if (!B) continue; const nm = NM[tf]; let n = 0; while (n < B.length && end(B, n, tf) <= cut) n++;
      if (n < 25) continue;
      const C = B.map(b => b[4]), H = B.map(b => b[2]), L = B.map(b => b[3]), F = fine(sy, end(B, n - 1, tf), T);
      const piv = (j, s, l) => { if (j < l || j + l >= n) return false; for (let k = 1; k <= l; k++) if (s * C[j - k] > s * C[j] || s * C[j + k] >= s * C[j]) return false; return true; };
      const tch = (p, s, a) => { for (let k = a; k < n; k++) if (s > 0 ? H[k] >= p : L[k] <= p) return true; return F.some(x => s > 0 ? x[2] >= p : x[3] <= p); };
      const brk = (p, s, a) => { for (let k = a; k < n; k++) if (s * C[k] > s * p) return k; return -1; };
      const add = (t, p, j, b) => out.push({t: t + ' ' + nm, p, b: B[b][0], j: B[j][0], nm, up: 0});
      for (const s of [1, -1]) {
        const P = []; let re = null, pd = null;
        for (let i = 6; i < n; i++) {
          const j = i - 3, a = piv(j, s, 3), o = piv(j, -s, 3);
          if (a) {
            const b = brk(C[j], s, i + 1); if (nm === 'H4' && b < 0 && !tch(C[j], s, j + 2)) add(s > 0 ? 'A' : 'V', C[j], j, i);
            if (b >= 0 && brk(C[j], -s, b + 1) < 0 && !tch(C[j], -s, b + 1)) add(s > 0 ? 'RBS' : 'SBR', C[j], j, b);
            const ls = P.length ? P[P.length - 1] : null; if (ls != null && s * C[j] > s * C[ls] && re != null && re > ls) pd = {ls, x: C[re], f: j + 1}; P.push(j);
          }
          if (o) { const ls = P.length ? P[P.length - 1] : null; if (ls == null || !(s * C[j] > s * C[ls])) re = j; }
          if (pd) { let h = false; for (let k = Math.max(pd.f, i - 2); k <= i; k++) if (s * C[k] < s * pd.x) h = true; if (h) { const p = C[pd.ls]; if (brk(p, s, i + 1) < 0 && !tch(p, s, i + 1)) add('QM', p, pd.ls, i); pd = null; } }
        }
        if (nm === 'H1') for (let i = 20; i < n; i++) { const j = i - 10; if (piv(j, s, 10) && !tch(C[j], s, j + 2)) add(s > 0 ? 'A' : 'V', C[j], j, i); }
      }
    }
    return out;
  };
  const ms = (sy, ct, V, T) => {
    const E = lv(sy, T, ct), a = adr(sy, T), PP = parse(V.labels).map(x => x[1]), mg = Math.max(a * .06, .0163 * (Math.max(...PP) - Math.min(...PP)))   /* V3.3 เส้นชื่อเดียวกันใกล้กว่า 1.6% ของช่วงที่วาด = รวมเป็นเส้นเดียว */, P = parse(V.labels).filter(x => /^(A|V|SBR|RBS|QM) (M5|M15|M30|H1|H4|D)$/.test(x[0]));
    const bad = P.filter(x => !E.some(e => e.t === x[0] && Math.abs(e.p - x[1]) <= a * .0013)), px = fine(sy, T - 3 * SEC[ct], T).at(-1)[4], miss = [], od = ['M5', 'M15', 'M30', 'H1', 'H4', 'D'], lo = {5: 0, 15: 1, 30: 2, 60: 3, 240: 4}[ct], lastB = D(sy, 15).at(-1)[0];
    const win = {M5: 3, M15: 3, M30: 8, H1: 28, H4: 56, D: 252};
    for (const g of [0, 1]) for (const u of [0, 1]) {
      const f = x => (/^QM/.test(x[0]) ? 1 : 0) === g && (x[1] >= px ? 1 : 0) === u, dr = P.filter(f); if (!dr.length) continue; const far = Math.max(...dr.map(x => Math.abs(x[1] - px)));
      for (const e of E) if (f([e.t, e.p]) && Math.abs(e.p - px) < far && od.indexOf(e.nm) >= lo && e.b >= lastB - win[e.nm] * 86400 * .9 && e.j >= T - win[e.nm] * 86400 && !P.some(x => x[0] === e.t && Math.abs(x[1] - e.p) <= mg)) miss.push(e.t + '@' + e.p + ' b' + th(e.b));
    }
    return {n: P.length, bad: bad.map(x => x.join('@')), miss};
  };
  // ───── เส้นหลัก
  const main = (sy, ct, V, T) => {
    const d = dy(T - 1), U = (x, m) => x * 86400 - 3600 + m * 60, R = (x, a, b) => rng(fine(sy, U(x, a), Math.min(T, U(x, b)))), H = (a, b) => rng(D(sy, 60).filter(q => q[0] >= a && q[0] < b));
    let p = d - 1; while (!(H(U(p, 0), U(p + 1, 0))[0] > 0)) p--; let mo = d; while (wd(mo) !== 1) mo--;
    const PD = H(U(p, 0), U(p + 1, 0)), PW = H(U(mo - 7, 0), U(mo, 0)), MO = H(U(mo, 0), Math.min(T, U(mo + 1, 0))), TD = R(d, 0, 1440), a = adr(sy, T), m = mn(T - 1);
    const op = t => { const x = fine(sy, t, T)[0]; return x ? x[1] : NaN; }, q6 = Math.floor(m / 360) * 360;
    const E = {PDH: PD[0], PDL: PD[1], PWH: PW[0], PWL: PW[1], 'H จันทร์': MO[0], 'L จันทร์': MO[1], TWO: op(U(mo + 1, 0)), TDO: op(U(d, 360)), 'Asia Q1 H': R(d, 0, 360)[0], 'Asia Q1 L': R(d, 0, 360)[1], 'Asia H': R(d, 120, 360)[0], 'Asia L': R(d, 120, 360)[1], 'ADR↑': TD[1] + a, 'ADR↓': TD[0] - a, TSO: op(U(d, q6 + 90))};
    const sw = {}; for (const f of [60, 240]) { const B = D(sy, f); let n = 0; while (n < B.length && end(B, n, f) <= T - SEC[ct]) n++; sw[f] = []; for (const s of [2, 3]) for (let j = 3; j + 3 < n; j++) { const g = s === 2 ? 1 : -1; let ok = true; for (let k = 1; k <= 3; k++) if (g * B[j - k][s] > g * B[j][s] || g * B[j + k][s] >= g * B[j][s]) ok = false; if (ok) sw[f].push([s, B[j][s], end(B, j + 3, f)]); } }
    // EQ DR: swing H4 ล่าสุด + ขยายตามราคา
    const B4 = D(sy, 240), ev = []; { let n = 0; while (n < B4.length && end(B4, n, 240) <= T - SEC[ct]) n++; for (const x of sw[240]) ev.push(x); ev.sort((x, y) => x[2] - y[2]); }
    let h = NaN, l = NaN; { let k = 0; const M = D(sy, 15).filter(q => q[0] < T), t0 = M[0][0]; for (; k < ev.length && ev[k][2] <= t0; k++) ev[k][0] === 2 ? h = ev[k][1] : l = ev[k][1]; const B0 = B4.filter(q => q[0] < t0 && ev.length); for (const q of M) { for (; k < ev.length && ev[k][2] <= q[0]; k++) ev[k][0] === 2 ? h = ev[k][1] : l = ev[k][1]; if (q[2] > h) h = q[2]; if (q[3] < l) l = q[3]; } }
    E['EQ DR H4'] = (h + l) / 2;
    const bad = [], unk = []; let ok = 0;
    for (const [nm, pr] of parse(V.labels)) { const t = nm.replace(/ [✓↑↓~…]+$/, '').trim(); if (/^(A|V|SBR|RBS|QM) |SSMT|PSP|C2/.test(t)) continue; let e = E[t]; if (/^(SW|EQ)[HL] /.test(t)) { const f = / H1/.test(t) ? 60 : 240, s = /^..H/.test(t) ? 2 : 3; e = (sw[f].filter(x => x[0] === s && Math.abs(x[1] - pr) < a * .002).sort((x, y) => Math.abs(x[1] - pr) - Math.abs(y[1] - pr))[0] || [])[1]; if (e === undefined) e = 0; } if (e === undefined) { unk.push(nm + '@' + pr); continue; } Math.abs(e - pr) <= Math.max(a * .0016, .002) ? ok++ : bad.push(nm + ' ' + pr + ' คาด ' + e); }
    return {n: ok + bad.length, bad, unk};
  };
  // ───── กล่อง
  const box = (sy, ct, V, T) => {
    const r = [], c = {}; const nr = (x, y) => Math.abs(x - y) < .0015 * Math.max(1, x / 3000), U = x => x * 86400 - 3600, tk = k => c[k] = (c[k] || 0) + 1;
    const Bx = V.boxes.map(b => ({t: String(b.text || ''), h: Math.max(b.top, b.bottom), l: Math.min(b.top, b.bottom)}));
    for (const b of Bx) { let m;
      if (m = b.t.match(/^FVG (H1|H4)/)) { const f = m[1] === 'H1' ? 60 : 240, B = D(sy, f); let n = 0; while (n < B.length && end(B, n, f) <= T - SEC[ct]) n++; let g = null; for (let i = 6; i + 1 < n; i++) { const bd = Math.abs(B[i][4] - B[i][1]), av = [0, 1, 2, 3, 4].reduce((s, k) => s + Math.abs(B[i - k][4] - B[i - k][1]), 0) / 5, up = nr(B[i - 1][2], b.l) && nr(B[i + 1][3], b.h), dn = nr(B[i - 1][3], b.h) && nr(B[i + 1][2], b.l); if (up || dn) g = [up ? 1 : -1, i, bd > av && B[i][2] - Math.max(B[i][1], B[i][4]) < bd * .36 && Math.min(B[i][1], B[i][4]) - B[i][3] < bd * .36 && (B[i][4] > B[i][1]) === up]; }
        const t = g && (B.slice(g[1] + 2, n).some(q => g[0] > 0 ? q[3] <= b.h : q[2] >= b.l) || fine(sy, end(B, n - 1, f), T).some(q => g[0] > 0 ? q[3] <= b.h : q[2] >= b.l)); !g || !g[2] || t ? r.push(b.t + ' ' + b.l + '-' + b.h + (g ? ' แตะ' + t + ' พุ่ง' + g[2] : ' ไม่พบ')) : tk('FVG');
      } else if (m = b.t.match(/^(M\d+|H\d+) (Supply|Demand) OB( ✓)?/)) { const f = {M5: 5, M15: 15, M30: 30, H1: 60}[m[1]], B = D(sy, f).filter(q => q[0] < T), s = m[2] === 'Supply' ? -1 : 1; let i = -1; for (let k = B.length - 3; k > 1; k--) if (nr(B[k][2], b.h) && nr(B[k][3], b.l)) { i = k; break; } if (i < 0) { r.push(b.t + ' ' + b.l + '-' + b.h + ' ไม่พบ'); continue; } const x = B[i + 1], y = B[i + 2], g = s < 0 ? x[4] < x[1] && x[4] < b.l && y[2] < b.l : x[4] > x[1] && x[4] > b.h && y[3] > b.h; let t = false, k2 = false; for (const q of B.slice(i + 3)) { if (s < 0 ? q[2] >= b.l : q[3] <= b.h) t = true; if (s < 0 ? q[4] > b.h : q[4] < b.l) k2 = true; } g && !k2 && t === !!m[3] ? tk('OB') : r.push(b.t + ' ' + b.l + '-' + b.h + ' นิยาม' + g + ' แตะ' + t + ' ทะลุ' + k2);
      } else if (m = b.t.match(/^(NDOG|NWOG)/)) { const B = D(sy, 60).filter(q => q[0] < T); let g = null; for (let k = 1; k < B.length; k++) if (dyd(B[k][0]) !== dyd(B[k - 1][0])) { const c0 = B[k - 1][4], o = B[k][1]; if (nr(Math.max(c0, o), b.h) && nr(Math.min(c0, o), b.l)) g = [k, o > c0 ? 1 : -1, wd(dy(B[k][0])) === 1]; } const cl = g && B.slice(g[0], -1).concat(fine(sy, B[B.length - 1][0], T)).some(q => g[1] > 0 ? q[3] <= b.l : q[2] >= b.h); !g || cl || g[2] !== (m[1] === 'NWOG') ? r.push(b.t + ' ' + b.l + '-' + b.h + (g ? ' ปิดแล้ว' + cl + ' จ.' + g[2] : ' ไม่พบ')) : tk('Gap');
      } else if (m = b.t.match(/^1st FVG (LDN|NY)/)) { const B = D(sy, 15).filter(q => q[0] < T), d = dy(T - 1), a0 = m[1] === 'LDN' ? 480 : sy === 'NAS' ? 930 : 780, a1 = m[1] === 'LDN' ? 660 : sy === 'NAS' ? 1020 : 960; let ar = NaN, g = null; for (let k = 0; k < B.length; k++) { if (k > 1 && !g) { const z0 = B[k - 2], z1 = B[k - 1], z = B[k], mm = mn(z1[0]); if (dy(z1[0]) === d && mm >= a0 && mm < a1) { const u = z[3] > z0[2], e = z[2] < z0[3], w = u ? z[3] - z0[2] : z0[3] - z[2], mr = z1[2] - z1[3]; if ((u || e) && mr >= ar && Math.abs(z1[4] - z1[1]) >= .5 * mr && (u ? z1[4] > z1[1] : z1[4] < z1[1]) && w >= .1 * ar) g = u ? [z[3], z0[2], 1, k] : [z0[3], z[2], -1, k]; } } const rr = B[k][2] - B[k][3]; ar = isNaN(ar) ? rr : (ar * 13 + rr) / 14; } const iv = g && B.slice(g[3] + 1).some((q, i, A) => q[0] + 900 <= T && (g[2] > 0 ? q[4] < g[1] : q[4] > g[0])); g && nr(g[0], b.h) && nr(g[1], b.l) && iv === / IFVG/.test(b.t) ? tk('1stFVG') : r.push(b.t + ' ' + b.l + '-' + b.h + ' คาด ' + JSON.stringify(g) + ' iv' + iv); } }
    // กล่อง Q วัน 6 กล่องล่าสุด · Q 6 ชม. (90 น.) 8 กล่องล่าสุด
    const M = D(sy, 15).filter(q => q[0] < T), Q = (len, k) => { const g = {}; for (const q of M) { const z = dy(q[0]) * 1440 / len + Math.floor(mn(q[0]) / len); (g[z] = g[z] || []).push(q); } return Object.keys(g).sort((x, y) => x - y).slice(-k).map(z => rng(g[z])); };
    for (const [len, k, n] of [[360, 6, 'Qวัน'], [90, ct <= 30 ? 8 : 0, 'Q6ชม']]) if (k) for (const q of Q(len, k)) Bx.some(b => b.t === '' && nr(b.h, q[0]) && nr(b.l, q[1])) ? tk(n) : r.push(n + ' ' + q[1] + '-' + q[0] + ' ไม่มีกล่อง');
    return {n: c, bad: r};
  };
  // ───── SSMT · PSP (ป้ายที่จุดสุด)
  const PR = {XAU: 'XAG', NAS: 'SPX'};
  const div = (sy, ct, V, T) => {
    const A = D(sy, 15).filter(q => q[0] < T), P = new Map(D(PR[sy], 15).map(q => [q[0], q])), r = []; let n = 0, np = 0; const nr = (x, y) => Math.abs(x - y) < .0015 * Math.max(1, x / 3000);
    const ex = (q, s) => { const m = mn(q[0]); return m >= 1365 || m < 15 ? Math.max(s * q[1], s * q[4]) : s > 0 ? q[2] : -q[3]; };
    const seq = (len, s) => { const g = new Map(); for (const q of A) { const z = dy(q[0]) * 1440 / len + Math.floor(mn(q[0]) / len), x = g.get(z) || {z, m: -1e9, p: -1e9, e: 0, b: []}; const v = ex(q, s), w = P.get(q[0]); x.m = Math.max(x.m, v); if (w) x.p = Math.max(x.p, ex(w, s)); x.b.push([q[0], v]); g.set(z, x); } return [...g.values()]; };
    for (const l of V.labels) { const t = String(l.text); let m;
      if (m = t.match(/^SSMT (วัน|6ชม\.)(.*?)( ✓| …)?$/)) { const s = /^(ld|labeldown|d)/i.test(l.style) || /down/i.test(l.style) ? 1 : -1; let hit = false; for (const sd of [1, -1]) { const Q = seq(m[1] === 'วัน' ? 360 : 90, sd); for (let k = 1; k < Q.length && !hit; k++) if ((Q[k].m > Q[k - 1].m) !== (Q[k].p > Q[k - 1].p)) { let mx = -1e9; for (const x of [Q[k], Q[k + 1], Q[k + 2]]) if (x) for (const b of x.b) { mx = Math.max(mx, b[1]); if (nr(mx, sd * l.y)) hit = true; } } } hit ? n++ : r.push(t + '@' + l.y); }
      else if (m = t.match(/^PSP (H1|M15|6H)/)) { const f = m[1] === 'M15' ? 15 : 60, len = f * 60; let ok = false; if (m[1] === '6H') { const G = {}, W = {}; for (const q of A) { const z = dy(q[0]) * 4 + Math.floor(mn(q[0]) / 360); (G[z] = G[z] || []).push(q); const w = P.get(q[0]); if (w) (W[z] = W[z] || []).push(w); } const K = Object.keys(G).sort((x, y) => x - y); for (let i = 4; i < K.length; i++) for (const s of [1, -1]) { const q = rng(G[K[i]]), w = rng(W[K[i]] || []), pr = K.slice(i - 4, i).map(k => rng(G[k])); if (nr(s > 0 ? q[0] : q[1], l.y) && (q[3] > q[2]) !== (w[3] > w[2]) && pr.every(x => s > 0 ? q[0] > x[0] : q[1] < x[1])) ok = true; } }
        else { const B = D(sy, f).filter(q => q[0] < T), X = new Map(D(PR[sy], f).map(q => [q[0], q])); for (let i = 10; i + 1 < B.length; i++) for (const s of [1, -1]) { const q = B[i], w = X.get(q[0]); if (!w || !nr(s > 0 ? q[2] : q[3], l.y)) continue; const g = B.slice(i - 10, i).every(x => s > 0 ? q[2] > x[2] : q[3] < x[3]), wk = s > 0 ? q[2] - Math.max(q[1], q[4]) : Math.min(q[1], q[4]) - q[3], nx = s > 0 ? B[i + 1][2] <= q[2] : B[i + 1][3] >= q[3]; if (g && (q[4] > q[1]) !== (w[4] > w[1]) && wk >= .4 * (q[2] - q[3]) - 1e-9 && nx) ok = true; } }
        ok ? np++ : r.push(t + '@' + l.y); } }
    return {ssmt: n, psp: np, bad: r};
  };
  const all = (sy, ct, V, T) => { const o = {}; for (const [k, f] of [['ms', ms], ['main', main], ['box', box], ['div', div]]) try { o[k] = f(sy, ct, V, T); } catch (e) { o[k] = String(e.stack).slice(0, 160); } return sy + ct + ' ' + th(T) + ' ' + JSON.stringify(o); };
  return {all, ms, main, box, div, lv, adr, parse, th, dy, mn, fine, rng};
})();
