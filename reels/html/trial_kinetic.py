import sys, json, random
OUT = sys.argv[1]; SPEC = json.load(open(sys.argv[2]))
TOT = SPEC["tot"]; END_S = SPEC["end_s"]; CLOSE_S = SPEC["close_s"]; FADE_S = SPEC["fade_s"]
def pc(x): return "%.3f%%" % (100.0 * x / TOT)
kf = ""
paras = ""
t = SPEC["start_s"]
for pi, line in enumerate(SPEC["lines"]):
    words = ""
    for w in line["words"]:
        hl = w.startswith("*"); txt = w.strip("*")
        words += '<span class="w%s" style="animation-delay:%.2fs">%s</span> ' % (" hl" if hl else "", t, txt)
        t += line["gap"]
    nxt = t + line["pause"]
    last = pi == len(SPEC["lines"]) - 1
    dim_at = nxt
    if last:
        kf += "@keyframes p%d{0%%{opacity:1}%s{opacity:1}%s{opacity:0}100%%{opacity:0}}\n" % (pi, pc(FADE_S), pc(FADE_S + .5))
    else:
        kf += "@keyframes p%d{0%%{opacity:1}%s{opacity:1}%s{opacity:.34}%s{opacity:.34}%s{opacity:0}100%%{opacity:0}}\n" % (pi, pc(dim_at), pc(dim_at + .5), pc(FADE_S), pc(FADE_S + .5))
    paras += '<p style="animation:p%d %.2fs linear both">%s</p>\n' % (pi, TOT, words)
    t = nxt
kf += "@keyframes cl{0%%{opacity:0;transform:translateY(14px)}%s{opacity:0;transform:translateY(14px)}%s{opacity:1;transform:none}100%%{opacity:1}}\n" % (pc(CLOSE_S), pc(CLOSE_S + .6))
CSS = '''
:root{--bg:#F1E4DA;--ink:#3B352C;--muted:#7A7265}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:720px;height:1280px;overflow:hidden;font-family:Inter,sans-serif;color:#F1E4DA;background:linear-gradient(180deg,#0B1A18 0%,#143029 55%,#2A3B2C 100%)}
.fly{position:absolute;border-radius:50%;background:#F2D98B;filter:blur(1px);opacity:0;animation:fl var(--d) ease-in-out infinite alternate var(--o)}
@keyframes fl{0%{opacity:0;transform:translate(0,0)}40%{opacity:.85}100%{opacity:.1;transform:translate(var(--dx),var(--dy))}}
#hook{position:absolute;left:52px;right:52px;top:196px;text-align:center;font-family:"Liberation Serif",serif;font-style:italic;font-size:44px;line-height:1.22;color:#FFF3D0;text-shadow:0 2px 16px rgba(0,0,0,.55)}
#hook b{font-style:italic;font-weight:400;color:#F2D98B;border-bottom:3px solid rgba(242,217,139,.55)}
#verse{position:absolute;left:56px;right:56px;top:420px;display:flex;flex-direction:column;gap:38px}
#verse p{font-family:"Liberation Serif",serif;font-size:50px;line-height:1.25;color:#F1E4DA;text-shadow:0 2px 14px rgba(0,0,0,.6);text-align:center}
.w{opacity:0;display:inline-block;animation:wi .55s ease-out both;transform:translateY(12px)}
@keyframes wi{to{opacity:1;transform:none}}
.w.hl{color:#F2D98B;font-style:italic}
#ref{position:absolute;left:0;right:0;top:1010px;text-align:center;font-size:20px;letter-spacing:.18em;text-transform:uppercase;color:#B8B09A;font-weight:600;opacity:0;animation:wi .6s ease-out both @@REF@@s}
#close{position:absolute;left:52px;right:52px;top:540px;text-align:center;font-family:"Liberation Serif",serif;font-style:italic;font-size:50px;line-height:1.25;color:#FFF3D0;text-shadow:0 2px 14px rgba(0,0,0,.6);opacity:0;animation:cl @@TOT@@s linear both}
#close b{font-style:italic;font-weight:400;color:#F2D98B}
.end{position:absolute;inset:0;background:var(--bg);opacity:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;z-index:9;animation:endin .7s ease-out both var(--es)}
@keyframes endin{to{opacity:1}}
.end .ics{display:flex;gap:70px;margin-bottom:26px}
.ic{text-align:center;opacity:0;animation:icin .7s cubic-bezier(.2,.8,.2,1) both calc(var(--es) + .3s + var(--k))}
@keyframes icin{from{opacity:0;transform:translateY(18px) scale(.9)}to{opacity:1;transform:none}}
.il{font-size:26px;font-weight:600;color:var(--ink);margin-top:14px}
.end .s{font-size:26px;color:var(--muted);font-weight:500;animation:up .8s ease-out both calc(var(--es) + .8s)}
@keyframes up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
'''.replace('@@REF@@', '%.2f' % SPEC['ref_s']).replace('@@TOT@@', '%.2f' % TOT)
def ic(path, k, lab):
    return ('<div class="ic" style="--k:%.2fs"><svg viewBox="0 0 24 24" width="104" height="104" fill="none" stroke="#3B352C" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="%s"/></svg><div class="il">%s</div></div>' % (k, path, lab))
END = ('<div class="end" style="--es:%.2fs"><div class="ics">' % END_S
  + ic("M12 20.5C5 15.5 3 12 3 8.8 3 6.2 5 4.5 7.3 4.5c1.8 0 3.2 1 4.7 2.8 1.5-1.8 2.9-2.8 4.7-2.8C19 4.5 21 6.2 21 8.8c0 3.2-2 6.7-9 11.7z", 0, "Like")
  + ic("M21.5 3.5L10 14M21.5 3.5l-6.5 17-4.5-7-7-4.5z", .25, "Ulash")
  + ic("M21 11.5a8.5 8.5 0 01-12.5 7.5L3 20.5l1.5-5A8.5 8.5 0 1121 11.5z", .5, "Comment")
  + '</div><div class="s">@18.sakinat</div></div>')
random.seed(4)
fl = "".join('<div class="fly" style="left:%dpx;top:%dpx;width:%dpx;height:%dpx;--d:%.1fs;--o:%.1fs;--dx:%dpx;--dy:%dpx"></div>' % (
    random.randint(20, 700), random.randint(500, 1250), s, s, 3 + random.random() * 4, random.random() * 4, random.randint(-50, 50), random.randint(-90, -20)) for s in [4, 6, 5, 3, 6, 4] * 6)
html = ('<!doctype html><html><head><meta charset="utf-8"><style>' + CSS + kf + '</style></head><body>' + fl
  + '<div id="hook">%s</div><div id="verse">%s</div><div id="ref">%s</div>' % (SPEC["hook"], paras, SPEC["ref"])
  + '<div id="close">%s</div>' % SPEC["close"] + END + '</body></html>')
open(OUT, "w").write(html); print("wrote", OUT)
