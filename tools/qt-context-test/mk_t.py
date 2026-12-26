# รุ่นทีละแท่ง (V5.6): python3 mk_t.py <ไฟล์อินดี้> <ชื่อออก> → ค่าภายใน 16 เส้น (sig.txt) + สถานะรอบวัน/6 ชม./สัปดาห์/A+/เป้า ทุกแท่ง + เหตุการณ์ (ป้ายโปร่งใส ALX…)
# อ่านด้วย _study.data().each · ใช้เทียบ 2 เวอร์ชัน และเทียบกับ engine.js ที่คิดแยกจากแท่งดิบ
import re,sys,os
H=os.path.dirname(os.path.abspath(__file__))
s=open(sys.argv[1],encoding='utf-8').read(); out=sys.argv[2]; md=sys.argv[3] if len(sys.argv)>3 else 'all'; new='wkOn' in s   # md: all · sig (ค่าภายใน) · st (สถานะ+เหตุการณ์) → M5 ต้องแยก sig / st ไม่งั้นเกินเวลา
s=s.replace('if isL and','if (barstate.islast or barstate.islastconfirmedhistory) and').replace('csV = isL ?','csV = barstate.islast or barstate.islastconfirmedhistory ?')   # V5.9
s=re.sub(r'QT CONTEXT V[\d.]+"','QTC T"',s,count=1)
cut=s.index('// ═══════════════════════════ วาดเส้น · กล่อง (แท่งล่าสุดเท่านั้น')
a=s.index('float csM = qz.d < 0 ? high : -low'); csv=s[a:s.index('\n',s.index('bool  csV = '))+1]
b=s.index('varip array<string> alA'); c=s.index('// ═',b)
t=s[:cut]+csv+s[b:c]
def r(x,y,n=1):
    global t
    assert t.count(x)==n,(t.count(x),x); t=t.replace(x,y)
r('int    nyR = barstate.islast ? nyM + math.max(math.min(chS / 60 - 1, int((timenow - time) / 60000)), 0) : nyM','int    nyR = nyM + int(chS / 60) - 1')
r('math.min(barstate.islast ? timenow : time + chS * 1000, time + chS * 1000) - 1','time + chS * 1000 - 1')
if md!='sig': t=t.replace('(barstate.islast or barstate.islastconfirmedhistory) and recOK','recOK').replace('(barstate.islast or barstate.islastconfirmedhistory) and e7On','recOK and e7On')
if not new: r('[dpK0, dpD0] = if barstate.islast','[dpK0, dpD0] = if recOK')
if md!='sig': r('if barstate.islast and chS <= 86400','if recOK and chS <= 86400')
r('barstate.islast or barstate.islastconfirmedhistory ? enC2','recOK ? enC2')
r('    if barstate.islastconfirmedhistory   // ครบ','    if false   // ครบ')
r('bool nrOK = bar_index > last_bar_index - 61','bool nrOK = true')
t=t.replace('if barstate.isrealtime and recOK','if '+('false' if md=='sig' else 'recOK'))
i=t.index('        alert("QT CONTEXT "'); j=t.index('\n',i)
t=t[:i]+'        lgA.push(str.tostring(int(time / 1000)) + "~" + am)'+t[j:]
k=t.index('varip array<string> alA'); t=t[:k]+'var array<string> lgA = array.new<string>()\n'+t[k:]
sig=open(H+'/sig.txt',encoding='utf-8').read(); sig=sig[:sig.index('// ── เหตุการณ์')]+sig[sig.index('plot(S0'):]
v58='float pw' in s
if v58: sig=sig.replace(' + 5 * B(q.ok)','').replace(' + 1.7 * g_pp(PV.get(i)) + 0.3 * B(psChk.get(i))','')
if md not in ('st','ss'): t+=sig.replace('display.none','display.data_window')
ex=[('apS','apS'),('AK','AM.get(0).k * 100 + (AM.get(0).s + 5) * 10 + (AM.get(0).rt ? 1 : 0)'),('HK','AM.get(1).k * 100 + (AM.get(1).s + 5) * 10 + (AM.get(1).rt ? 1 : 0)'),
 ('tg','tg'),('sn','sn.get(0) * 10 + sn.get(1)'),('ap','apL * 10 + apC'),('qd','qz.d'),('qx','qz.x'),('qn','qz.n'),('ssS','(ssBu ? 1 : 0) + (ssBe ? 2 : 0)'),('e7','e7a'),('wto','wto')]
ex+=[('wkD','wkD'),('WK','amW.ok ? amW.k * 100 + (amW.s + 5) * 10 + (amW.rt ? 1 : 0) : -1'),('WH','amW.H'),('WL','amW.L'),('Wx','amW.x'),('W1h','amW.h1'),('W1l','amW.l1'),('mH','monH'),('mL','monL'),('asH','asH'),('asL','asL'),('wX','wkX ? 1 : 0')] if new else [('asH','se.aH'),('asL','se.aL'),('dpD','dpDr'),('dTr','dTr')]
if md=='sig': ex=[]
if md=='ss':   # V5.8: ต่อชั้น (1 วัน · 2 6ชม.) ต่อฝั่ง: รหัส = st*1000 + ok*100 + pv*10 + mn · pw · ext | PSP ต่อ TF: d*1000+อายุ · ราคา
    ex=[('apS','apS'),('ap','apL * 10 + apC')]
    for i in (1,2):
        for a,b in (('be','E'),('bu','U')):
            q=f'LY.get({i}).{a}'; ex+=[(f'{b}{i}c',f'{q}.st * 1000 + ({q}.ok ? 100 : 0) + ({q}.pv ? 10 : 0)'+(f' + ({q}.mn ? 1 : 0)' if v58 else '')),(f'{b}{i}p',f'{q}.pw' if v58 else 'na'),(f'{b}{i}x',f'{q}.st > 0 ? {q}.ext : na')]
    for i in (0,1,2): ex+=[(f'P{i}c',f'na(PS.get({i}).x2) ? 0 : PS.get({i}).d * 1000 + PS.get({i}).d * PS.get({i}).n'),(f'P{i}p',f'na(PS.get({i}).x2) ? na : PS.get({i}).p2')]
for n,e in ex: t+=f'plot({e}, "{n}", display = display.data_window)\n'
t+='''
if barstate.islast
    string z = ""
    for x in lgA
        if str.length(z + x) > 3600
            label.new(bar_index, high, "ALX" + z, color = #00000000, textcolor = #00000000)
            z := ""
        z += "^" + x
    label.new(bar_index, high, "ALX" + z, color = #00000000, textcolor = #00000000)
'''
print([l.strip()[:90] for l in t.split('\n') if 'barstate.islast' in l and 'ALX' not in l])
open(out,'w',encoding='utf-8').write(t); print(len(t))
