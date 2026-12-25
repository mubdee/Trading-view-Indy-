import re
R='/home/claude/trading-view-indy-/'
s=open(R+'tradingview/qt-context/qt-context-dev.pine',encoding='utf-8').read()
s=re.sub(r'QT CONTEXT V[\d.]+"','QTC AL"',s,count=1)
cut=s.index('// ═══════════════════════════ วาดเส้น · กล่อง (แท่งล่าสุดเท่านั้น')
a=s.index('float csM = qz.d < 0 ? high : -low'); csv=s[a:s.index('\n',s.index('bool  csV = '))+1]
b=s.index('varip array<string> alA'); c=s.index('// ═',b)
t=s[:cut]+csv+s[b:c]
def r(x,y,n=1):
    global t
    assert t.count(x)==n,(t.count(x),x); t=t.replace(x,y)
r('int    nyR = barstate.islast ? nyM + math.max(math.min(chS / 60 - 1, int((timenow - time) / 60000)), 0) : nyM','int    nyR = nyM + int(chS / 60) - 1')
r('math.min(barstate.islast ? timenow : time + chS * 1000, time + chS * 1000) - 1','time + chS * 1000 - 1')
t=t.replace('(barstate.islast or barstate.islastconfirmedhistory) and recOK','recOK').replace('(barstate.islast or barstate.islastconfirmedhistory) and e7On','recOK and e7On')
r('[dpK0, dpD0] = if barstate.islast','[dpK0, dpD0] = if recOK')
r('if barstate.islast and chS <= 86400','if recOK and chS <= 86400')
r('barstate.islast or barstate.islastconfirmedhistory ? enC2','recOK ? enC2')
r('    if barstate.islastconfirmedhistory   // ครบ','    if false   // ครบ')
r('bool nrOK = bar_index > last_bar_index - 61','bool nrOK = true')
t=t.replace('if barstate.isrealtime and recOK','if recOK')
i=t.index('        alert("QT CONTEXT "'); j=t.index('\n',i)
t=t[:i]+'        lgA.push(str.tostring(int(time / 1000)) + "~" + am)'+t[j:]
k=t.index('varip array<string> alA'); t=t[:k]+'var array<string> lgA = array.new<string>()\n'+t[k:]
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
open(R+'tools/qt-context-test/al.pine','w',encoding='utf-8').write(t); print(len(t))
