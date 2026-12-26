// ทดสอบแท่งสด (V5.9): LIVE(สัญลักษณ์ 24 ชม., TF, นาที) · ทุกแท่งใหม่: ภาพสด (ก่อน) → บังคับคำนวณใหม่ทั้งกราฟ (สลับช่อง Alert ที่ไม่มีผลกับภาพ) → ภาพใหม่ ต้องเท่ากัน
// ผล: __L.cmp (ต่อแท่ง) · __L.tick (จำนวนครั้งที่อ่าน · ms สูงสุด · สถานะผิดปกติ) · __L.log (แถวที่เปลี่ยนระหว่างแท่ง)
(() => { const W = window;
  const num = s => s.replace(/\d[\d.,]*/g, '#');
  W.PIC = id => { const g = G(id), o = {d: dash(id), l: g.dwglabels.map(l => l.t).filter(Boolean).sort(), n: g.dwglines.filter(x => x.y1 != null || x.y2 != null).length, b: g.dwgboxes.length}; return o; };
  const dif = (a, b) => { const r = []; for (let i = 1; i < Math.max(a.d.length, b.d.length); i++) if (a.d[i] !== b.d[i]) r.push((num(a.d[i] || '') === num(b.d[i] || '') ? '#' : '') + 'แถว ' + a.d[i] + ' → ' + b.d[i]); const A = new Set(a.l), B = new Set(b.l); for (const x of a.l) if (!B.has(x)) r.push('ป้ายหาย ' + x); for (const x of b.l) if (!A.has(x)) r.push('ป้ายใหม่ ' + x); if (a.b !== b.b) r.push('กล่อง ' + a.b + '→' + b.b); return r.map(x => x.replaceAll('\n', '/')); };
  W.LIVE = async (sym, tf, min, re = /V5\.9/) => { const L = W.__L = {s: 'run', cmp: [], tick: 0, ms: 0, bad: [], log: [], t0: Date.now()}; try { await goT(sym, tf); await wait(2500);
      const id = idOf(re), st = C().getStudyById(id), sw = st._study.metaInfo().inputs.find(i => /SSMT ใหม่/.test(i.name)), end = Date.now() + min * 6e4; let on = true, bt = bars().at(-1)[0], pv = PIC(id);
      while (Date.now() < end && !W.__stop) { await wait(1000); const s = stOf(id); L.tick++; if (s[0] !== '2') { if (s[0] !== '1') L.bad.push(new Date().toISOString().slice(11, 19) + ' ' + s); continue; } L.ms = Math.max(L.ms, msOf(id)); const c = PIC(id), nb = bars().at(-1)[0];
        const df = dif(pv, c).filter(x => x[0] !== '#'); if (df.length) L.log.push([new Date().toISOString().slice(11, 19), nb !== bt ? 'แท่งใหม่' : '', ...df.slice(0, 4)]); pv = c;
        if (nb !== bt) { bt = nb; await wait(6000); const a = PIC(id); on = !on; st.setInputValues([{id: sw.id, value: on}]); await wait(1500); for (let k = 0; k < 30 && stOf(id)[0] !== '2'; k++) await wait(300); await wait(700); const b = PIC(id), d = dif(a, b); L.cmp.push({t: th(bt), same: d.filter(x => x[0] !== '#').length === 0, d: d.filter(x => x[0] !== '#').slice(0, 6), n: d.length}); pv = b; } }
      if (!on) st.setInputValues([{id: sw.id, value: true}]); L.s = 'done'; } catch (e) { L.s = 'err ' + e; } };
})();
