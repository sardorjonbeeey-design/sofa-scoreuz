import sys, json, random
OUT = sys.argv[1]; SPEC = json.load(open(sys.argv[2]))
TOT = SPEC["tot"]; END_S = SPEC["end_s"]
def pc(x): return "%.3f%%" % (100.0 * x / TOT)
kf = ""
def win(name, s, e, dy=14):
    global kf
    pts = [(0, 0, dy), (s, 0, dy), (s + .5, 1, 0)]
    if e: pts += [(e - .4, 1, 0), (e, 0, 0)]
    pts += [(TOT, 1 if not e else 0, 0)]
    kf += "@keyframes %s{%s}\n" % (name, "".join("%s{opacity:%s;transform:translateY(%spx)}" % (pc(x), o, d) for x, o, d in pts))
    return "animation:%s %.2fs linear both" % (name, TOT)
cards = ""
for i, c in enumerate(SPEC["cards"]):
    dots = "".join('<i class="%s"></i>' % ("on" if j == i else "") for j in range(len(SPEC["cards"])))
    cards += ('<div class="card" style="%s"><div class="dots">%s</div><div class="lab">%s</div><div class="ar">%s</div><div class="uz">%s</div><div class="ref">%s</div></div>\n'
              % (win("c%d" % i, c["s"], c["e"]), dots, c["lab"], c["ar"], c["uz"], c["ref"]))
close = win("close", SPEC["close_s"], None)
CSS = '''
:root{--bg:#F1E4DA;--ink:#3B352C;--muted:#7A7265}
*{margin:0;padding:0;box-sizing:border-box}
@font-face{font-family:NN;src:url("../fonts/NotoNaskh-Regular.ttf")}
@font-face{font-family:NN;font-weight:600;src:url("../fonts/NotoNaskh-SemiBold.ttf")}
html,body{width:720px;height:1280px;overflow:hidden;font-family:Inter,sans-serif;color:#F1E4DA;background:linear-gradient(180deg,#0A0F27 0%,#1A1F4A 55%,#3A2A58 100%)}
.star{position:absolute;border-radius:50%;background:#fff;opacity:.5;animation:tw var(--p) ease-in-out infinite alternate var(--o)}
@keyframes tw{from{opacity:.1}to{opacity:.85}}
#hook{position:absolute;left:52px;right:52px;top:196px;text-align:center;font-family:"Liberation Serif",serif;font-style:italic;font-size:44px;line-height:1.22;color:#FFF3D0;text-shadow:0 2px 16px rgba(0,0,0,.55)}
#hook b{font-style:italic;font-weight:400;color:#F2D98B;border-bottom:3px solid rgba(242,217,139,.55)}
.card{position:absolute;left:44px;right:44px;top:400px;height:470px;background:#F1E4DA;color:#3B352C;border-radius:36px;padding:34px 36px;opacity:0;box-shadow:0 0 70px rgba(242,217,139,.3);display:flex;flex-direction:column;align-items:center;text-align:center;gap:16px}
.dots{display:flex;gap:12px}.dots i{width:14px;height:14px;border-radius:50%;background:#CFC3B0;display:block}.dots i.on{background:#C9A227;transform:scale(1.25)}
.lab{font-size:19px;letter-spacing:.16em;text-transform:uppercase;color:#7A7265;font-weight:600}
.ar{font-family:NN,serif;font-weight:600;font-size:48px;direction:rtl;line-height:1.55;margin-top:4px}
.uz{font-family:"Liberation Serif",serif;font-style:italic;font-size:33px;line-height:1.3}
.ref{margin-top:auto;font-size:16px;letter-spacing:.16em;text-transform:uppercase;color:#7A7265;font-weight:600}
#close{position:absolute;left:52px;right:52px;top:560px;text-align:center;font-family:"Liberation Serif",serif;font-style:italic;font-size:48px;line-height:1.25;color:#FFF3D0;text-shadow:0 2px 14px rgba(0,0,0,.6);opacity:0}
#close b{font-style:italic;font-weight:400;color:#F2D98B}
.end{position:absolute;inset:0;background:var(--bg);opacity:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;z-index:9;animation:endin .7s ease-out both var(--es)}
@keyframes endin{to{opacity:1}}
.end .ics{display:flex;gap:70px;margin-bottom:26px}
.ic{text-align:center;opacity:0;animation:icin .7s cubic-bezier(.2,.8,.2,1) both calc(var(--es) + .3s + var(--k))}
@keyframes icin{from{opacity:0;transform:translateY(18px) scale(.9)}to{opacity:1;transform:none}}
.il{font-size:26px;font-weight:600;color:var(--ink);margin-top:14px}
.end .s{font-size:26px;color:var(--muted);font-weight:500;animation:up .8s ease-out both calc(var(--es) + .8s)}
@keyframes up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
'''
def ic(path, k, lab):
    return ('<div class="ic" style="--k:%.2fs"><svg viewBox="0 0 24 24" width="104" height="104" fill="none" stroke="#3B352C" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="%s"/></svg><div class="il">%s</div></div>' % (k, path, lab))
END = ('<div class="end" style="--es:%.2fs"><div class="ics">' % END_S
  + ic("M12 20.5C5 15.5 3 12 3 8.8 3 6.2 5 4.5 7.3 4.5c1.8 0 3.2 1 4.7 2.8 1.5-1.8 2.9-2.8 4.7-2.8C19 4.5 21 6.2 21 8.8c0 3.2-2 6.7-9 11.7z", 0, "Like")
  + ic("M21.5 3.5L10 14M21.5 3.5l-6.5 17-4.5-7-7-4.5z", .25, "Ulash")
  + ic("M21 11.5a8.5 8.5 0 01-12.5 7.5L3 20.5l1.5-5A8.5 8.5 0 1121 11.5z", .5, "Comment")
  + '</div><div class="s">@18.sakinat</div></div>')
random.seed(9)
stars = "".join('<div class="star" style="left:%dpx;top:%dpx;width:%dpx;height:%dpx;--p:%.1fs;--o:%.1fs"></div>' % (
    random.randint(10, 710), random.randint(10, 1270), s, s, 1.6 + random.random() * 2.6, random.random() * 2.5) for s in [2, 3, 2, 4, 2, 3] * 9)
html = ('<!doctype html><html><head><meta charset="utf-8"><style>' + CSS + kf + '</style></head><body>' + stars
  + '<div id="hook">%s</div>' % SPEC["hook"] + cards
  + '<div id="close" style="%s">%s</div>' % (close, SPEC["close"]) + END + '</body></html>')
open(OUT, "w").write(html); print("wrote", OUT)
