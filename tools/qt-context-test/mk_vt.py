# สร้างรุ่นเลื่อนเวลา (VT): อินดี้คิดเหมือน "ตอนนี้" = เวลา TT ทุกหน้าต่างเวลาเลื่อนตาม → python3 mk_vt.py แล้ววาง vt.pine ใน Untitled script
# input: TT = นาทีของเวลาแท่งปิด (T/60) · SH = จำนวนแท่งกราฟหลัง T · MC = เพดานเส้น MSNR · ตั้ง Calculated bars = 950 + SH ทุกครั้ง (มากกว่านั้น = เกินเวลา)
# ข้อจำกัด: request H1 / M30 มี 700 แท่งนับจากตอนนี้จริง (H1 ≈ 6 สัปดาห์ · M30 ≈ 3 สัปดาห์)
import re, os
H = os.path.dirname(os.path.abspath(__file__))
s = open(H + '/../../tradingview/qt-context/qt-context-dev.pine', encoding='utf-8').read()
s = re.sub(r'QT CONTEXT V[\d.]+', 'QTC VT', s, count=1)
i = s.index('int    nyR = barstate.islast')
s = s[:i] + s[i:].replace('timenow', 'time_close').replace('zMs := time_close - zT0', 'zMs := 1')
s = re.sub(r'barstate\.islastconfirmedhistory', 'false', s)
s = re.sub(r'barstate\.islast\b', 'vL', s)
s = s.replace('bool nrOK = bar_index > last_bar_index - 61', 'bool nrOK = true')
s = re.sub(r'\blast_bar_time\b', 'LBT', s)
s = re.sub(r'\blast_bar_index\b', 'LBI', s)
s = s.replace('dayofweek(timenow + 21600000, NY)', 'dayofweek(TT * 60000 + 21600000, NY)').replace('ml.size() > 130', 'ml.size() > MC')
for a in ('bool calcOK = time >= t00', 'bool recOK  = time >= ', 'bool obRc   = time >= ', 'bool lowOK = time >= '):
    assert s.count(a) == 1, a
    s = s.replace(a, a.replace('time >=', 'time <= LBT and time >='))
k = s.index('\n', s.index('ssLb  = input.bool(')) + 1   # input ใหม่ต่อท้ายสุด (ค่าที่ตั้งไว้ไม่เลื่อน)
s = s[:k] + """int  TT = input.int(29700000, "TT")
int  SH = input.int(0, "SH")
int  MC = input.int(130, "MC")
bool vL = int(time_close / 60000) == TT
int  LBT = TT * 60000 - timeframe.in_seconds(timeframe.main_period) * 1000
int  LBI = last_bar_index - SH
""" + s[k:]
i = s.index('if barstate.isrealtime and recOK and (pairRd'); j = s.index('// ═', i)
s = s[:i] + s[j:]   # ตัดส่วนแจ้งเตือน (แท่งย้อนหลังไม่ใช้ · เหลือ token)
open(H + '/vt.pine', 'w', encoding='utf-8').write(s)
print(len(s))
