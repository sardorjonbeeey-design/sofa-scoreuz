"""Spec JSON -> animated HTML/CSS/SVG reel (rendered to MP4 by render_html.js)."""
import json, random, sys, html, re, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = json.load(open(os.path.join(ROOT, "videos", sys.argv[1] + ".json")))
pal, hd, dur = spec["palette"], spec["header"], spec["duration"]
rng = random.Random(7)

# ---------- scene (SVG, 600x640) ----------
GX0, GY0, GX1, GY1 = 52, 52, 548, 572   # glass
sky_top, sky_bot = "#262A38", "#4B4558"
lit = "#F2D98B"
parts = []

stars = []
for i in range(34):
    x, y = rng.uniform(GX0 + 8, GX1 - 8), rng.uniform(GY0 + 8, 300)
    r = rng.choice([1.2, 1.6, 2.0, 2.4])
    stars.append(f'<circle class="tw" cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="#F7EBCB" '
                 f'style="--p:{rng.uniform(1.6,4.2):.2f}s;--o:-{rng.uniform(0,6):.2f}s"/>')

def skyline(base, hmin, hmax, fill, win_p, cls, seed):
    r = random.Random(seed); x = GX0 - 20; out = []; wins = []
    while x < GX1 + 20:
        w = r.uniform(34, 70); h = r.uniform(hmin, hmax)
        out.append(f'<rect x="{x:.1f}" y="{base-h:.1f}" width="{w:.1f}" height="{h+40:.1f}" fill="{fill}"/>')
        cols, rows = int(w // 14), int(h // 20)
        for cx in range(cols):
            for ry in range(rows):
                if r.random() < win_p:
                    wx, wy = x + 6 + cx * 14, base - h + 8 + ry * 20
                    off = r.uniform(3.0, dur - 3.0)
                    wins.append(f'<rect class="wo" x="{wx:.1f}" y="{wy:.1f}" width="7" height="10" fill="{lit}" '
                                f'style="--off:{off:.2f}s;--dim:{r.uniform(.5,.95):.2f}"/>')
        x += w + r.uniform(0, 5)
    return f'<g class="{cls}">' + "".join(out) + "".join(wins) + "</g>"

back = skyline(430, 60, 150, "#343848", 0.18, "par1", 3)
front = skyline(520, 70, 190, "#222534", 0.22, "par2", 11)

rain = []
for i in range(46):
    x = rng.uniform(GX0 - 30, GX1 + 30)
    rain.append(f'<line class="rn" x1="{x:.1f}" y1="-40" x2="{x-5:.1f}" y2="-12" '
                f'style="--p:{rng.uniform(.9,1.5):.2f}s;--o:-{rng.uniform(0,2):.2f}s;opacity:{rng.uniform(.25,.5):.2f}"/>')

scene = f'''
<svg viewBox="0 0 600 640" width="600" height="640" xmlns="http://www.w3.org/2000/svg">
 <defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{sky_top}"/><stop offset="1" stop-color="{sky_bot}"/></linearGradient>
  <radialGradient id="mg"><stop offset="0" stop-color="#F7EBCB" stop-opacity=".45"/><stop offset="1" stop-color="#F7EBCB" stop-opacity="0"/></radialGradient>
  <radialGradient id="lg"><stop offset="0" stop-color="{lit}" stop-opacity=".9"/><stop offset="1" stop-color="{lit}" stop-opacity="0"/></radialGradient>
  <mask id="cres"><rect x="350" y="100" width="130" height="100" fill="#fff"/><circle cx="424" cy="141" r="26" fill="#000"/></mask>
  <filter id="bl"><feGaussianBlur stdDeviation="9"/></filter>
  <clipPath id="glass"><rect x="{GX0}" y="{GY0}" width="{GX1-GX0}" height="{GY1-GY0}" rx="6"/></clipPath>
 </defs>
 <g class="reveal">
  <g clip-path="url(#glass)">
   <rect x="{GX0}" y="{GY0}" width="{GX1-GX0}" height="{GY1-GY0}" fill="url(#sky)"/>
   {"".join(stars)}
   <g class="moon"><circle cx="410" cy="150" r="70" fill="url(#mg)" class="breathe"/>
     <circle cx="410" cy="150" r="31" fill="#F3E7C8" mask="url(#cres)"/></g>
   <g filter="url(#bl)" opacity=".5"><ellipse class="cl" cx="0" cy="210" rx="110" ry="16" style="--p:34s;--o:-6s"/>
     <ellipse class="cl" cx="0" cy="290" rx="150" ry="14" style="--p:46s;--o:-30s"/>
     <ellipse class="cl" cx="0" cy="140" rx="90" ry="11" style="--p:28s;--o:-18s"/></g>
   {back}{front}
   <g class="lone">
     <circle cx="196" cy="498" r="62" fill="url(#lg)" class="breathe"/>
     <rect x="176" y="480" width="40" height="52" fill="{lit}"/>
     <rect x="176" y="480" width="40" height="52" fill="none" stroke="#B88A2E" stroke-width="1.2"/>
     <line x1="196" y1="480" x2="196" y2="532" stroke="#B88A2E" stroke-width="1.2"/>
     <path d="M186,532 q10,-30 20,0 z" fill="#3B352C" opacity=".85"/></g>
   {"".join(rain)}
   <rect class="sheen" x="-200" y="40" width="70" height="560" fill="#fff" opacity=".07" transform="skewX(-14)"/>
  </g>
  <rect class="draw" x="{GX0-14}" y="{GY0-14}" width="{GX1-GX0+28}" height="{GY1-GY0+28}" rx="10" fill="none" stroke="{pal['ink']}" stroke-width="5" pathLength="1"/>
  <line class="draw" x1="300" y1="{GY0}" x2="300" y2="{GY1}" stroke="{pal['ink']}" stroke-width="4" pathLength="1"/>
  <line class="draw" x1="{GX0}" y1="300" x2="{GX1}" y2="300" stroke="{pal['ink']}" stroke-width="4" pathLength="1"/>
  <rect class="draw" x="{GX0-34}" y="{GY1+14}" width="{GX1-GX0+68}" height="16" rx="4" fill="#EADFC9" stroke="{pal['ink']}" stroke-width="5" pathLength="1"/>
  <g class="plant" transform="translate(120 {GY1+14})"><path d="M0,0 q-8,-40 -26,-58 M0,0 q4,-48 -2,-74 M0,0 q14,-34 34,-50" stroke="#6F7F5C" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M-26,-58 q-14,-2 -18,10 q12,4 18,-10z M-2,-74 q-10,-8 -10,-22 q14,6 10,22z M34,-50 q12,-8 22,-2 q-8,12 -22,2z" fill="#8FA070"/></g>
 </g>
</svg>'''


EXTRA_CSS = ""
if spec.get("scene") == "shade":
    r2 = random.Random(5)
    canopy = [(188,272,58),(250,232,68),(316,270,60),(228,306,52),(292,308,48),(262,276,56)]
    ring = "".join(f'<circle cx="{x}" cy="{y}" r="{r+4}" fill="{pal["ink"]}"/>' for x,y,r in canopy)
    leaf = "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{"#86A06B" if i%2==0 else "#93AC78"}"/>' for i,(x,y,r) in enumerate(canopy))
    sand = "".join(f'<circle class="sd" cx="-10" cy="{r2.uniform(395,575):.0f}" r="{r2.uniform(1.2,2.4):.1f}" fill="#D2A95E" '
                   f'style="--p:{r2.uniform(3.2,6.5):.1f}s;--o:-{r2.uniform(0,6):.1f}s"/>' for _ in range(34))
    rays = "".join(f'<line x1="{470+78*__import__("math").cos(a*0.3927):.1f}" y1="{130+78*__import__("math").sin(a*0.3927):.1f}" '
                   f'x2="{470+104*__import__("math").cos(a*0.3927):.1f}" y2="{130+104*__import__("math").sin(a*0.3927):.1f}" '
                   f'stroke="#E0A93A" stroke-width="5" stroke-linecap="round"/>' for a in range(16))
    scene = f"""
<svg viewBox="0 0 600 640" width="600" height="640" xmlns="http://www.w3.org/2000/svg">
 <defs>
  <linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7D487"/><stop offset="1" stop-color="#FAE8C3"/></linearGradient>
  <radialGradient id="sg"><stop offset="0" stop-color="#FFF1B8" stop-opacity=".9"/><stop offset="1" stop-color="#FFF1B8" stop-opacity="0"/></radialGradient>
  <clipPath id="card"><rect x="40" y="40" width="520" height="560" rx="30"/></clipPath>
 </defs>
 <g class="reveal">
  <g clip-path="url(#card)">
   <rect x="40" y="40" width="520" height="560" fill="url(#sk)"/>
   <circle cx="470" cy="130" r="150" fill="url(#sg)" class="breathe"/>
   <g class="rays">{rays}</g>
   <circle cx="470" cy="130" r="58" fill="#F3B63F" stroke="{pal['ink']}" stroke-width="4"/>
   <g class="bird" style="--p:19s;--o:-4s"><path d="M0,0 q8,-9 16,0 q8,-9 16,0" stroke="{pal['ink']}" stroke-width="2.6" fill="none" stroke-linecap="round"/></g>
   <g class="bird" style="--p:25s;--o:-15s;--y:34px"><path d="M0,0 q6,-7 12,0 q6,-7 12,0" stroke="{pal['ink']}" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>
   <path d="M30,455 C140,418 260,430 360,448 C450,462 520,440 580,436 L580,610 L30,610 Z" fill="#EBCB8C"/>
   <path d="M30,500 C150,478 300,490 420,505 C500,515 540,500 580,495" stroke="#D9B26A" stroke-width="3" fill="none"/>
   <g transform="translate(-35.5 -113) scale(1.25)">
   <ellipse class="shadow" cx="262" cy="458" rx="165" ry="22" fill="#A9803F" opacity=".38"/>
   <path d="M222,452 C226,405 220,350 232,300 L260,300 C264,350 258,405 264,452 Z" fill="#9A7650" stroke="{pal['ink']}" stroke-width="4" stroke-linejoin="round"/>
   <g class="canopy">{ring}{leaf}
     <circle class="lf" cx="214" cy="250" r="5" fill="#A9C28A" style="--o:-1s"/><circle class="lf" cx="290" cy="232" r="5" fill="#A9C28A" style="--o:-2.3s"/><circle class="lf" cx="262" cy="300" r="5" fill="#A9C28A" style="--o:-.4s"/></g>
   <ellipse cx="262" cy="470" rx="74" ry="14" fill="#C97B5A" stroke="{pal['ink']}" stroke-width="3"/>
   <g class="tea"><path d="M226,474 l3,-30 h20 l3,30 z" fill="#D18B3A" stroke="{pal['ink']}" stroke-width="3" stroke-linejoin="round"/>
     <path d="M276,474 l3,-30 h20 l3,30 z" fill="#D18B3A" stroke="{pal['ink']}" stroke-width="3" stroke-linejoin="round"/></g>
   <path class="steam" d="M239,438 q-7,-12 0,-22 q7,-10 0,-22" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" style="--o:-.6s"/>
   <path class="steam" d="M289,438 q-7,-12 0,-22 q7,-10 0,-22" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" style="--o:-1.8s"/>
   </g>
   {sand}
  </g>
  <rect class="draw" x="40" y="40" width="520" height="560" rx="30" fill="none" stroke="{pal['ink']}" stroke-width="5" pathLength="1"/>
 </g>
</svg>"""
    EXTRA_CSS = """
.rays{transform-origin:470px 130px;animation:spin 50s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.bird{animation:fly var(--p) linear infinite var(--o);transform:translate(-60px,calc(70px + var(--y,0px)))}
@keyframes fly{from{transform:translate(-60px,calc(70px + var(--y,0px)))}50%{transform:translate(300px,calc(50px + var(--y,0px)))}to{transform:translate(680px,calc(80px + var(--y,0px)))}}
.canopy{transform-origin:250px 450px;animation:cs 4.5s ease-in-out infinite alternate}
@keyframes cs{from{transform:rotate(-1.6deg)}to{transform:rotate(1.8deg)}}
.lf{animation:lf 3.2s ease-in infinite var(--o)}
@keyframes lf{0%{transform:translate(0,0);opacity:0}15%{opacity:1}100%{transform:translate(26px,170px) rotate(160deg);opacity:0}}
.shadow{transform-box:fill-box;transform-origin:30% 50%;animation:shd 4s cubic-bezier(.4,0,.2,1) both 1.6s}
@keyframes shd{from{transform:scaleX(.45);opacity:.1}to{transform:scaleX(1);opacity:.38}}
.steam{stroke-dasharray:60;animation:st 2.6s ease-in-out infinite var(--o)}
@keyframes st{0%{stroke-dashoffset:60;opacity:0;transform:translateY(8px)}35%{opacity:.9}100%{stroke-dashoffset:-60;opacity:0;transform:translateY(-10px)}}
.sd{animation:sd var(--p) linear infinite var(--o)}
@keyframes sd{from{transform:translate(0,0);opacity:0}10%{opacity:.8}90%{opacity:.8}to{transform:translate(640px,-26px);opacity:0}}
"""

# ---------- text ----------
def esc(s): return html.escape(s, quote=False)

def caption_html(i, c):
    lines = c["text"].split("\n"); hl = set(c.get("highlight", [])); out = []; k = 0
    stagger = 0.07
    for ln in lines:
        ws = []
        for w in ln.split(" "):
            d = c["start"] + k * stagger; k += 1
            bare = re.sub(r"[«»,.?!:—]", "", w)
            mark = bare in hl
            ws.append(f'<span class="w{" mk" if mark else ""}" style="--d:{d:.2f}s;--m:{d+0.35:.2f}s">{esc(w)}</span>')
        out.append('<div class="ln">' + " ".join(ws) + "</div>")
    return f'<div class="cap" style="--end:{max(c["end"]-0.28, c["start"]+.4):.2f}s">' + "".join(out) + "</div>"

caps = "".join(caption_html(i, c) for i, c in enumerate(spec["captions"]))

arabic = hd["arabic"]; hw = hd.get("arabic_highlight", "")
arabic_html = esc(arabic).replace(esc(hw), f'<span class="hl" style="--hd:{hd["highlight_at"]}s">{esc(hw)}</span>') if hw else esc(arabic)

e = spec.get("end_card")
endcard = f'<div class="end" style="--es:{e["start"]-0.4}s"><div class="h">{esc(e["headline"])}</div><div class="s">{esc(e.get("sub",""))}</div></div>' if e else ""
box = spec["illustration_box"]; sx, sy, sw, sh = 60, 310, 600, 640   # scene placed like the PNG pipeline
doc = f'''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:NN;src:url("../fonts/NotoNaskh-Regular.ttf")}}
@font-face{{font-family:NN;font-weight:600;src:url("../fonts/NotoNaskh-SemiBold.ttf")}}
:root{{--bg:{pal['bg']};--ink:{pal['ink']};--muted:{pal['muted']};--faint:{pal['faint']};--hl:{pal['highlight']}}}
*{{margin:0;padding:0;box-sizing:border-box}}
html,body{{width:720px;height:1280px;overflow:hidden;background:var(--bg);font-family:Inter,sans-serif;color:var(--ink)}}
#page{{position:relative;width:720px;height:1280px;overflow:hidden;background:var(--bg)}}
#page::after{{content:"";position:absolute;inset:0;pointer-events:none;mix-blend-mode:multiply;opacity:.10;
 background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .4  0 0 0 0 .35  0 0 0 0 .3  0 0 0 .9 0'/></filter><rect width='300' height='300' filter='url(%23n)'/></svg>")}}
.glow{{position:absolute;left:{sx-120}px;top:{sy+200}px;width:840px;height:560px;border-radius:50%;
 background:radial-gradient(closest-side,rgba(242,217,139,.55),rgba(242,217,139,0));animation:glow 4.2s ease-in-out infinite alternate,fadein 2s ease both 1.4s}}
@keyframes glow{{from{{opacity:.55;transform:scale(.96)}}to{{opacity:1;transform:scale(1.04)}}}}
@keyframes fadein{{from{{opacity:0}}to{{opacity:1}}}}
#stage{{position:absolute;left:{sx}px;top:{sy}px;width:{sw}px;height:{sh}px;transform-origin:50% 62%;animation:push {dur}s linear both}}
@keyframes push{{from{{transform:scale(1) translateY(0)}}to{{transform:scale(1.075) translateY(-6px)}}}}
.reveal{{animation:rev 1.7s cubic-bezier(.4,0,.2,1) both}}
@keyframes rev{{from{{clip-path:inset(0 0 100% 0)}}to{{clip-path:inset(0 0 -2% 0)}}}}
.draw{{stroke-dasharray:1;stroke-dashoffset:1;animation:dr 1.4s ease-out forwards}}
@keyframes dr{{to{{stroke-dashoffset:0}}}}
.tw{{animation:tw var(--p) ease-in-out infinite alternate var(--o)}}
@keyframes tw{{from{{opacity:.15}}to{{opacity:1}}}}
.moon{{animation:mv 14s ease-in-out infinite alternate}}
@keyframes mv{{from{{transform:translate(-10px,6px)}}to{{transform:translate(14px,-8px)}}}}
.breathe{{animation:br 3.6s ease-in-out infinite alternate}}
@keyframes br{{from{{opacity:.55}}to{{opacity:1}}}}
.cl{{fill:#6B6878;animation:cl var(--p) linear infinite var(--o)}}
@keyframes cl{{from{{transform:translateX(-200px)}}to{{transform:translateX(760px)}}}}
.par1{{animation:p1 {dur}s linear both}} .par2{{animation:p2 {dur}s linear both}}
@keyframes p1{{from{{transform:translateX(0)}}to{{transform:translateX(-14px)}}}}
@keyframes p2{{from{{transform:translateX(0)}}to{{transform:translateX(-32px)}}}}
.wo{{animation:wo .6s steps(1,end) forwards var(--off);opacity:var(--dim)}}
@keyframes wo{{0%{{opacity:var(--dim)}}30%{{opacity:0}}50%{{opacity:var(--dim)}}70%{{opacity:0}}100%{{opacity:0}}}}
.lone{{animation:lone 1.2s ease-out both 2.4s}}
@keyframes lone{{from{{opacity:0}}20%{{opacity:.9}}35%{{opacity:.2}}to{{opacity:1}}}}
.rn{{stroke:#C9D2E4;stroke-width:1.3;animation:rn var(--p) linear infinite var(--o)}}
@keyframes rn{{from{{transform:translate(0,0)}}to{{transform:translate(-60px,640px)}}}}
.sheen{{animation:sh 9s ease-in-out infinite 3s}}
@keyframes sh{{0%{{transform:translateX(0) skewX(-14deg)}}35%,100%{{transform:translateX(760px) skewX(-14deg)}}}}
.plant{{transform-origin:0 0;animation:sw 5s ease-in-out infinite alternate}}
@keyframes sw{{from{{transform:translate(120px,{GY1+14}px) rotate(-2.5deg)}}to{{transform:translate(120px,{GY1+14}px) rotate(3deg)}}}}
/* header */
#head{{position:absolute;left:0;width:720px;top:{hd['y']-52}px;text-align:center}}
.ar{{font-family:NN,'Noto Naskh Arabic',serif;font-weight:600;font-size:{hd.get('arabic_size',50)}px;line-height:1.5;direction:rtl;display:inline-block;
 animation:wr 1.9s cubic-bezier(.5,0,.2,1) both .5s}}
@keyframes wr{{from{{clip-path:inset(-20% 0 -20% 100%)}}to{{clip-path:inset(-20% 0 -20% -2%)}}}}
.hl{{position:relative;display:inline-block;z-index:0}}
.hl::before{{content:"";position:absolute;z-index:-1;left:-8px;right:-8px;top:34%;bottom:2%;border-radius:10px;background:var(--hl);
 transform:scaleX(0);transform-origin:100% 50%;animation:hlw .55s cubic-bezier(.6,0,.2,1) forwards var(--hd)}}
@keyframes hlw{{to{{transform:scaleX(1)}}}}
.tr{{font-size:{hd.get('translation_size',22)}px;color:var(--muted);margin-top:6px;animation:up .9s ease-out both 2.3s}}
.rf{{font-size:15px;letter-spacing:.14em;text-transform:uppercase;color:var(--faint);margin-top:12px;animation:up .9s ease-out both 2.7s}}
@keyframes up{{from{{opacity:0;transform:translateY(10px)}}to{{opacity:1;transform:none}}}}
/* captions */
#caps{{position:absolute;left:0;width:720px;top:{spec['caption_y']-60}px}}
.cap{{position:absolute;left:0;right:0;text-align:center;animation:out .28s ease-in both var(--end)}}
@keyframes out{{to{{opacity:0;transform:translateY(-6px)}}}}
.ln{{font-size:38px;font-weight:600;line-height:1.28;letter-spacing:-.005em}}
.w{{display:inline-block;position:relative;z-index:0;opacity:0;animation:wi .55s cubic-bezier(.2,.7,.2,1) both var(--d)}}
@keyframes wi{{from{{opacity:0;transform:translateY(16px)}}to{{opacity:1;transform:none}}}}
.mk::before{{content:"";position:absolute;z-index:-1;left:-6px;right:-6px;top:42%;bottom:4%;border-radius:8px;background:var(--hl);
 transform:scaleX(0);transform-origin:0 50%;animation:mw .45s cubic-bezier(.6,0,.2,1) forwards var(--m)}}
@keyframes mw{{to{{transform:scaleX(1)}}}}
{EXTRA_CSS}
.end{{position:absolute;inset:0;background:var(--bg);opacity:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;z-index:9;animation:endin .7s ease-out both var(--es)}}
@keyframes endin{{to{{opacity:1}}}}
.end .h{{font-size:46px;font-weight:600;animation:up .8s ease-out both calc(var(--es) + .3s)}}
.end .s{{font-size:26px;color:var(--muted);font-weight:500;animation:up .8s ease-out both calc(var(--es) + .7s)}}
</style></head><body><div id="page">
<div class="glow"></div>
<div id="head"><div class="ar">{arabic_html}</div><div class="tr">{esc(hd['translation'])}</div><div class="rf">{esc(hd['reference'])}</div></div>
<div id="stage">{scene}</div>
<div id="caps">{caps}</div>
{endcard}
</div></body></html>'''
out = os.path.join(ROOT, "html", spec["id"] + ".html")
open(out, "w").write(doc); print(out)
