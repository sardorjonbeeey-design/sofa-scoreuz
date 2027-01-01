import sys, json
OUT = sys.argv[1] if len(sys.argv) > 1 else "trial-chat.html"
SPEC = json.load(open(sys.argv[2]))
TOT = SPEC["tot"]; END_S = SPEC["end_s"]
def pc(x): return "%.3f%%" % (100.0 * x / TOT)
kf = ""
def show(name, s, e=None, dy=16):
    global kf
    a = s + 0.45
    pts = [(0, 0, dy), (s, 0, dy), (a, 1, 0)]
    if e: pts += [(e - 0.3, 1, 0), (e, 0, 0)]
    pts += [(TOT, 1 if not e else 0, 0)]
    kf += "@keyframes %s{%s}\n" % (name, "".join("%s{opacity:%s;transform:translateY(%spx)}" % (pc(x), o, d) for x, o, d in pts))
    return "animation:%s %.2fs linear both" % (name, TOT)
els = ""
for i, it in enumerate(SPEC["items"]):
    st = show("k%d" % i, it["s"], it.get("e"))
    if it["kind"] == "typing":
        els += '<div class="row %s" style="top:%dpx;%s"><div class="bub typ"><i></i><i></i><i></i></div></div>\n' % (it["side"], it["top"], st)
    elif it["kind"] == "msg":
        els += '<div class="row %s" style="top:%dpx;%s"><div class="bub %s">%s</div></div>\n' % (it["side"], it["top"], st, it["side"], it["html"])
    elif it["kind"] == "verse":
        els += '<div class="row out" style="top:%dpx;%s"><div class="bub verse"><div class="who">%s</div><div class="ar">%s</div><div class="uz">%s</div><div class="ref">%s</div></div></div>\n' % (it["top"], st, it["who"], it["ar"], it["uz"], it["ref"])
hook = ""
close = show("close", SPEC["close_s"])
CSS = '''
:root{--bg:#F1E4DA;--ink:#3B352C;--muted:#7A7265}
*{margin:0;padding:0;box-sizing:border-box}
@font-face{font-family:NN;src:url("../fonts/NotoNaskh-Regular.ttf")}
@font-face{font-family:NN;font-weight:600;src:url("../fonts/NotoNaskh-SemiBold.ttf")}
html,body{width:720px;height:1280px;overflow:hidden;font-family:Inter,sans-serif;color:#F1E4DA;
 background:radial-gradient(ellipse at 50% 18%,#1E2A5A 0%,#121A42 42%,#0A0F27 100%)}
.star{position:absolute;border-radius:50%;background:#fff;opacity:.5;animation:tw var(--p) ease-in-out infinite alternate var(--o)}
@keyframes tw{from{opacity:.1}to{opacity:.85}}
#hook{position:absolute;left:52px;right:52px;top:196px;text-align:center;font-family:"Liberation Serif",serif;font-style:italic;font-size:44px;line-height:1.22;color:#FFF3D0;text-shadow:0 2px 16px rgba(0,0,0,.55)}
#hook b{font-style:italic;font-weight:400;color:#F2D98B;border-bottom:3px solid rgba(242,217,139,.55)}
#top{position:absolute;left:44px;right:44px;top:386px;height:64px;display:flex;align-items:center;gap:16px;opacity:0;animation:top .6s ease both .5s}
@keyframes top{to{opacity:1}}
#top .av{width:52px;height:52px;border-radius:50%;background:linear-gradient(135deg,#F2D98B,#C9A227);display:flex;align-items:center;justify-content:center;color:#3B352C;font-weight:700;font-size:24px}
#top .nm{font-size:26px;font-weight:600;color:#F1E4DA;line-height:1.1}
#top .on{font-size:17px;color:#9FB0E6;margin-top:3px}#top .on:before{content:"";display:inline-block;width:9px;height:9px;border-radius:50%;background:#61D19A;margin-right:8px}
#chat{position:absolute;left:44px;right:44px;top:470px;height:540px}
.row{position:absolute;left:0;right:0;display:flex;opacity:0}.row.in{justify-content:flex-start}.row.out{justify-content:flex-end}
.bub{max-width:520px;border-radius:30px;padding:22px 28px;font-size:31px;line-height:1.3}
.bub.in{background:#1C2650;color:#F1E4DA;border-bottom-left-radius:8px;border:1px solid rgba(159,176,230,.25)}
.bub.out{background:#F2D98B;color:#3B352C;border-bottom-right-radius:8px;font-weight:500}
.bub.typ{background:#1C2650;border-radius:30px;padding:24px 30px;display:flex;gap:9px;border:1px solid rgba(159,176,230,.25)}
.row.out .bub.typ{background:#F2D98B;border:0}
.typ i{width:11px;height:11px;border-radius:50%;background:#9FB0E6;display:block;animation:dot .9s ease-in-out infinite}
.row.out .typ i{background:#8A7336}.typ i:nth-child(2){animation-delay:.15s}.typ i:nth-child(3){animation-delay:.3s}
@keyframes dot{0%,100%{transform:translateY(0);opacity:.45}50%{transform:translateY(-8px);opacity:1}}
.bub.verse{max-width:610px;background:#F1E4DA;color:#3B352C;border-radius:32px;border-bottom-right-radius:8px;padding:26px 30px;box-shadow:0 0 60px rgba(242,217,139,.35);animation:glow 3s ease-in-out infinite alternate}
@keyframes glow{from{box-shadow:0 0 30px rgba(242,217,139,.2)}to{box-shadow:0 0 70px rgba(242,217,139,.5)}}
.verse .who{font-size:17px;letter-spacing:.14em;text-transform:uppercase;color:#7A7265;font-weight:600;margin-bottom:10px}
.verse .ar{font-family:NN,serif;font-weight:600;font-size:44px;direction:rtl;line-height:1.55;text-align:center;margin-bottom:10px}
.verse .uz{font-family:"Liberation Serif",serif;font-style:italic;font-size:31px;line-height:1.3}
.verse .ref{margin-top:12px;font-size:15px;letter-spacing:.16em;text-transform:uppercase;color:#7A7265;font-weight:600}
#close{position:absolute;left:52px;right:52px;top:1036px;text-align:center;font-family:"Liberation Serif",serif;font-style:italic;font-size:40px;line-height:1.25;color:#FFF3D0;text-shadow:0 2px 14px rgba(0,0,0,.6)}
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
import random
random.seed(5)
stars = "".join('<div class="star" style="left:%dpx;top:%dpx;width:%dpx;height:%dpx;--p:%.1fs;--o:%.1fs"></div>' % (
    random.randint(10, 710), random.randint(10, 1270), s, s, 1.6 + random.random() * 2.6, random.random() * 2.5) for s in [2, 3, 2, 4, 2, 3] * 9)
html = ('<!doctype html><html><head><meta charset="utf-8"><style>' + CSS + kf + '</style></head><body>' + stars
  + '<div id="hook" style="%s">%s</div>' % (hook, SPEC["hook"])
  + '<div id="top"><div class="av">%s</div><div><div class="nm">%s</div><div class="on">onlayn</div></div></div>' % (SPEC["av"], SPEC["name"])
  + '<div id="chat">' + els + '</div>'
  + '<div id="close" style="%s">%s</div>' % (close, SPEC["close"]) + END + '</body></html>')
open(OUT, "w").write(html); print("wrote", OUT, len(html))
