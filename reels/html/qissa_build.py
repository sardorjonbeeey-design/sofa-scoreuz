import math, random, sys, json
random.seed(11)
OUT = sys.argv[1] if len(sys.argv) > 1 else "qissa-ibrohim.html"
FULL = len(sys.argv) > 2 and sys.argv[2] == "full"
TOT = 35.6
# ---- beats (start, end, html) ----
Q = "\u02bb"  # ʻ
BEATS = [
 (0.0, 4.9,  '<div class="t">Ular: «Uni kuydiringlar!</div><div class="r">Anbiyo surasi · 21:68</div>'),
 (4.9, 10.2, '<div class="t">Agar (bir ish) qiladigan bo%slsangiz, xudolaringizga yordam bering!» – dedilar.</div><div class="r">Anbiyo surasi · 21:68</div>' % Q),
 (14.3, 21.5,'<div class="ar">قلنا يا نار كوني بردا وسلاما على ابراهيم</div><div class="t">Biz: «Ey olov, sen Ibrohimga salqin va salomatlik bo%sl!» – dedik.</div><div class="r">Anbiyo surasi · 21:69</div>' % Q),
 (21.5, 28.2,'<div class="t">Ular u(Ibrohim)ga yomonlik iroda qilgan edilar. Biz ularni eng ziyonkorlar qilib qo%sydik.</div><div class="r">Anbiyo surasi · 21:70</div>' % Q),
 (28.2, 31.7,'<div class="t">Bu qissani bir insonga yuboring.</div>'),
]
END_S = 31.7
def pc(x): return "%.3f%%" % (100.0 * x / TOT)
kf = ""
bhtml = ""
for i, (s, e, h) in enumerate(BEATS):
    a_in = s + (0.0 if i == 0 else 0.55)
    pts = [(0, 0 if i else 1)]
    if i: pts += [(s, 0), (a_in, 1)]
    pts += [(e - 0.55, 1), (e, 0), (TOT, 0)]
    body = "".join("%s{opacity:%s;transform:translateY(%s)}" % (pc(x), o, "0" if o else "8px") for x, o in pts)
    kf += "@keyframes b%d{%s}\n" % (i, body)
    bhtml += '<div class="beat" style="animation:b%d %.2fs linear both">%s</div>\n' % (i, TOT, h)
# ---- scene ----
def fig(x, y, mirror, delay, outd):
    sx = -1 if mirror else 1
    return ('<g transform="translate(%d,%d) scale(%d,1)"><g class="crowd" style="--d:%.2fs"><g class="bob" style="--d:%.2fs">'
            '<circle cx="0" cy="-50" r="8"/><path d="M0 -41V-14M0 -14L-8 6M0 -14L8 6M0 -36L-12 -20M0 -36L14 -54"/>'
            '<path d="M14 -54L15 -66" stroke="#6b4a2c"/><g class="torch" style="--d:%.2fs"><circle class="tf" cx="15" cy="-71" r="6"/></g></g></g></g>') % (x, y, sx, outd, delay, delay)
crowd = ""
L = [(70, 452), (118, 462), (166, 450), (214, 460)]
R = [(426, 460), (474, 450), (522, 462), (570, 452)]
for i, (x, y) in enumerate(L): crowd += fig(x, y, False, i * 0.37, 21.6 + i * 0.35)
for i, (x, y) in enumerate(R): crowd += fig(x, y, True, i * 0.41 + .2, 21.8 + i * 0.35)
sticks = ""
for i, dx in enumerate(range(-70, 80, 10)):
    ang_top = 320 + dx * 0.22
    sticks += '<line class="stk" style="--d:%.2fs" x1="%d" y1="446" x2="%.1f" y2="%.1f" stroke="%s"/>' % (
        3.9 + i * 0.27 + random.random() * .1, 320 + dx, ang_top, 352 + abs(dx) * .28, "#6B4426" if i % 2 else "#7F5430")
def flame(x, h, w, gid, d):
    return ('<g transform="translate(%d,446) scale(%.2f,%.2f)"><path class="fl" style="--d:%.2fs" fill="url(#%s)" '
            'd="M0 0C-30 -26 -26 -74 0 -118C26 -74 30 -26 0 0Z"/></g>') % (320 + x, w, h, d, gid)
hot = "".join(flame(x, h, w, "gHot", d) for x, h, w, d in [(-52, .8, .9, .2), (-26, 1.1, 1.0, .5), (0, 1.5, 1.2, .0), (26, 1.15, 1.0, .7), (52, .85, .9, .35)])
cool = "".join(flame(x, h * .72, w * .9, "gCool", d) for x, h, w, d in [(-46, .8, .9, .3), (-20, 1.1, 1.0, .1), (0, 1.35, 1.1, .6), (22, 1.1, 1.0, .0), (48, .8, .9, .45)])
embers = "".join('<circle class="em" style="--x:%d;--p:%.1fs;--o:%.1fs" cx="320" cy="430" r="%.1f"/>' % (random.randint(-90, 90), 2.6 + random.random() * 1.8, random.random() * 2.4, 1.6 + random.random() * 1.6) for _ in range(16))
sparks = "".join('<circle class="sp" style="--x:%d;--p:%.1fs;--o:%.1fs" cx="320" cy="430" r="%.1f"/>' % (random.randint(-80, 80), 4.2 + random.random() * 2, random.random() * 4, 1.4 + random.random() * 1.4) for _ in range(14))
stars = "".join('<circle class="tw" style="--p:%.1fs;--o:%.1fs" cx="%d" cy="%d" r="%.1f" fill="#fff"/>' % (1.6 + random.random() * 2.6, random.random() * 2.5, random.randint(10, 630), random.randint(8, 640 if FULL else 300), .8 + random.random() * 1.2) for _ in range(46))
rip = "".join('<circle class="rp" style="--o:%.1fs" cx="320" cy="405" r="18"/>' % (14.5 + i * 1.4) for i in range(5))
VB = (640, 1138) if FULL else (640, 560)
MT = "translate(-420,190) scale(1.15)" if FULL else ""
TR = "translate(-24,300) scale(1.2)" if FULL else ""
SCENE = f'''<svg viewBox="0 0 {VB[0]} {VB[1]}" width="{VB[0]}" height="{VB[1]}"><defs>
<linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050818"/><stop offset=".6" stop-color="#121A45"/><stop offset="1" stop-color="#232C66"/></linearGradient>
<linearGradient id="gDawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7D9A0" stop-opacity="0"/><stop offset=".55" stop-color="#F4B974" stop-opacity=".55"/><stop offset="1" stop-color="#F9E2B0" stop-opacity=".95"/></linearGradient>
<linearGradient id="gHot" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FFE9A8"/><stop offset=".35" stop-color="#FF9B2F"/><stop offset=".8" stop-color="#E5391B"/><stop offset="1" stop-color="#9E1F12" stop-opacity="0"/></linearGradient>
<linearGradient id="gCool" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#F2FFFF"/><stop offset=".4" stop-color="#8EE7E8"/><stop offset=".85" stop-color="#3C9FD0" stop-opacity=".7"/><stop offset="1" stop-color="#3C9FD0" stop-opacity="0"/></linearGradient>
<linearGradient id="gDawnF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7D9A0" stop-opacity="0"/><stop offset=".5" stop-color="#F7D9A0" stop-opacity="0"/><stop offset=".72" stop-color="#F4B974" stop-opacity=".5"/><stop offset="1" stop-color="#F9E2B0" stop-opacity=".95"/></linearGradient>
<radialGradient id="rHot"><stop offset="0" stop-color="#FF9B2F" stop-opacity=".85"/><stop offset=".5" stop-color="#E5391B" stop-opacity=".3"/><stop offset="1" stop-color="#E5391B" stop-opacity="0"/></radialGradient>
<radialGradient id="rCool"><stop offset="0" stop-color="#BFF3F2" stop-opacity=".85"/><stop offset=".5" stop-color="#5CC7DA" stop-opacity=".3"/><stop offset="1" stop-color="#5CC7DA" stop-opacity="0"/></radialGradient>
<radialGradient id="rOrb"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".25" stop-color="#FFE9A8"/><stop offset=".6" stop-color="#FFD27A" stop-opacity=".5"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient>
<radialGradient id="rSun"><stop offset="0" stop-color="#FFF3CC"/><stop offset=".5" stop-color="#FFD98A"/><stop offset="1" stop-color="#FFD98A" stop-opacity="0"/></radialGradient>
</defs>
<rect width="640" height="{VB[1]}" fill="url(#gSky)"/>
<g class="cam"><g>{stars}</g><g transform="{TR}">
<g class="moon"><g transform="{MT}"><path d="M520 70a34 34 0 1 0 22 52a28 28 0 1 1 -22 -52z" fill="#F6E7B8" opacity=".95"/></g></g>
<circle class="sun" cx="320" cy="470" r="90" fill="url(#rSun)"/>
<rect class="dawn" x="0" y="{-300 if FULL else 250}" width="640" height="{1200 if FULL else 310}" fill="url(#{"gDawnF" if FULL else "gDawn"})"/>
<path d="M0 420C90 380 170 400 260 392C360 384 450 372 640 410V900H0Z" fill="#0F1538"/>
<circle class="gh" cx="320" cy="405" r="190" fill="url(#rHot)"/><circle class="gc" cx="320" cy="405" r="170" fill="url(#rCool)"/>
<path d="M0 448C120 440 220 452 320 446C430 440 520 450 640 444V900H0Z" fill="#090D26"/>
<g class="crowdg" fill="#8F98D1" stroke="#8F98D1" stroke-width="3.2" stroke-linecap="round">{crowd}</g>
<g stroke-linecap="round" stroke-width="5.5">{sticks}</g>
<g class="hotw"><g class="grow">{hot}</g>{embers}</g>
<g class="coolw"><g class="grow2">{cool}</g>{sparks}</g>
<g class="rg" fill="none" stroke="#CFF6F5" stroke-width="2">{rip}</g>
<g class="orb"><circle cx="320" cy="405" r="46" fill="url(#rOrb)"/><circle cx="320" cy="405" r="9" fill="#fff"/></g>
</g></g></svg>'''
CSS = '''
:root{--bg:#F1E4DA;--ink:#3B352C;--muted:#7A7265}
*{margin:0;padding:0;box-sizing:border-box}
@font-face{font-family:NN;src:url("../fonts/NotoNaskh-Regular.ttf")}
@font-face{font-family:NN;font-weight:600;src:url("../fonts/NotoNaskh-SemiBold.ttf")}
html,body{width:720px;height:1280px;overflow:hidden;background:var(--bg);font-family:Inter,sans-serif;color:var(--ink)}
#tag{position:absolute;top:196px;left:0;right:0;text-align:center;font-size:19px;letter-spacing:.3em;color:var(--muted);font-weight:600;text-transform:uppercase}
#tag i{display:inline-block;width:7px;height:7px;background:#D9B25B;transform:rotate(45deg);margin:0 12px 2px}
#tx{position:absolute;left:46px;right:46px;top:246px;height:206px}
.beat{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;opacity:0;gap:10px}
.beat .t{font-family:"Liberation Serif",serif;font-style:italic;font-size:37px;line-height:1.28;color:var(--ink)}
.beat .ar{font-family:NN,serif;font-weight:600;font-size:34px;direction:rtl;line-height:1.5}
.beat .r{font-size:15px;letter-spacing:.2em;text-transform:uppercase;color:var(--muted);font-weight:600;margin-top:4px}
#card{position:absolute;left:40px;top:470px;width:640px;height:560px;border-radius:34px;overflow:hidden;box-shadow:0 16px 40px rgba(59,53,44,.28)}
.cam{transform-origin:320px 760px;animation:push 36s linear both}
@keyframes push{from{transform:scale(1)}to{transform:scale(1.08)}}
.tw{animation:tw var(--p) ease-in-out infinite alternate var(--o)}@keyframes tw{from{opacity:.15}to{opacity:1}}
.moon{animation:mv 14s ease-in-out infinite alternate}@keyframes mv{from{transform:translate(-8px,4px)}to{transform:translate(10px,-6px)}}
.stk{opacity:0;animation:stk .5s ease-out both var(--d)}@keyframes stk{from{opacity:0;transform:translateY(-70px)}to{opacity:1;transform:none}}
.orb{opacity:0;transform-origin:320px 405px;animation:orbin 1s ease-out both .2s,pul 3.2s ease-in-out infinite alternate 1.2s}
@keyframes orbin{from{opacity:0}to{opacity:1}}@keyframes pul{from{transform:scale(.94)}to{transform:scale(1.1)}}
.hotw{animation:hotf 1.5s ease both 14.3s}@keyframes hotf{to{opacity:0}}
.coolw{opacity:0;animation:coolf 1.6s ease both 14.3s}@keyframes coolf{to{opacity:1}}
.grow{transform-origin:320px 446px;transform:scale(0);animation:grow 4.2s ease-out both 6.4s}@keyframes grow{to{transform:scale(1)}}
.grow2{transform-origin:320px 446px;animation:g2 .01s both}@keyframes g2{from{transform:scale(1)}to{transform:scale(1)}}
.fl{transform-box:fill-box;transform-origin:50% 100%;animation:flk .55s ease-in-out infinite alternate var(--d)}
@keyframes flk{from{transform:translate(var(--tx,0),0) scaleY(.88) scaleX(.96)}to{transform:scaleY(1.1) scaleX(1.05)}}
.gh{opacity:0;animation:ghin 4s ease both 6.4s,ghout 1.5s ease both 14.3s}
@keyframes ghin{to{opacity:.95}}@keyframes ghout{to{opacity:0}}
.gc{opacity:0;animation:gcin 1.8s ease both 14.3s}@keyframes gcin{to{opacity:.9}}
.em{opacity:0;animation:emr var(--p) linear infinite var(--o)}@keyframes emr{0%{transform:translate(0,0);opacity:0}12%{opacity:.95;fill:#FFC36A}100%{transform:translate(var(--x),-250px);opacity:0}}
.em{fill:#FFB347}.sp{fill:#E6FFFF;opacity:0;animation:spr var(--p) ease-in-out infinite var(--o)}
@keyframes spr{0%{transform:translate(0,0);opacity:0}30%{opacity:.9}100%{transform:translate(var(--x),-230px);opacity:0}}
.rp{vector-effect:non-scaling-stroke;opacity:0;transform-origin:320px 405px;animation:rpl 4.2s ease-out infinite var(--o)}
@keyframes rpl{0%{transform:scale(.6);opacity:.7}100%{transform:scale(9);opacity:0}}
.bob{animation:bob 1.1s ease-in-out infinite alternate var(--d)}@keyframes bob{from{transform:translateY(0)}to{transform:translateY(-3px)}}
.crowd{animation:out 4s ease-in both var(--d)}@keyframes out{to{opacity:0;transform:translateY(26px)}}
.torch{animation:tout .8s ease both var(--d)}
.tf{fill:#FFC36A;stroke:none;animation:tfl .3s ease-in-out infinite alternate var(--d)}@keyframes tfl{from{transform:scale(.8)}to{transform:scale(1.25)}}
.tf{transform-box:fill-box;transform-origin:center}
.sun{transform:translateY(120px);opacity:0;animation:sun 7s ease-out both 22s}@keyframes sun{to{transform:translateY(-34px);opacity:1}}
.dawn{opacity:0;animation:dw 6.5s ease both 22s}@keyframes dw{to{opacity:1}}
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
FCSS = '''
html,body{background:#070B1C}
#tag{color:#E8D9A8;top:190px}
.beat .t{color:#F7F1DC;text-shadow:0 2px 14px rgba(0,0,0,.65)}.beat .ar{color:#FFE9A8;text-shadow:0 2px 12px rgba(0,0,0,.6)}.beat .r{color:#CFC6A6}
#tx{top:240px;height:230px}
#card{left:0;top:0;width:720px;height:1280px;border-radius:0;box-shadow:none}
#card svg{width:720px;height:1280px}
''' if FULL else ''
html = ('<!doctype html><html><head><meta charset="utf-8"><style>' + CSS + FCSS + kf + '</style></head><body>'
        '<div id="card">' + SCENE + '</div>' '<div id="tag"><i></i>Qur\u02bcon qissasi · Ibrohim<i></i></div><div id="tx">' + bhtml + '</div>' + END + '</body></html>')
open(OUT, "w").write(html)
print("wrote", OUT, len(html))
