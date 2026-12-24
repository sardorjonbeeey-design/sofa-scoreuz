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
    PALINK = pal["ink"]
    if spec.get("variant") == "sapling":
        under = f"""<g class="sap"><path d="M372,462 q-3,-18 0,-34" stroke="#6F7F5C" stroke-width="4.5" fill="none" stroke-linecap="round"/>
     <ellipse cx="362" cy="430" rx="10" ry="6" fill="#8FA070" transform="rotate(-25 362 430)" stroke="{PALINK}" stroke-width="2"/>
     <ellipse cx="383" cy="426" rx="10" ry="6" fill="#93AC78" transform="rotate(25 383 426)" stroke="{PALINK}" stroke-width="2"/></g>"""
    else:
        under = f"""   <ellipse cx="262" cy="470" rx="74" ry="14" fill="#C97B5A" stroke="{pal["ink"]}" stroke-width="3"/>
   <g class="tea"><path d="M226,474 l3,-30 h20 l3,30 z" fill="#D18B3A" stroke="{pal["ink"]}" stroke-width="3" stroke-linejoin="round"/>
     <path d="M276,474 l3,-30 h20 l3,30 z" fill="#D18B3A" stroke="{pal["ink"]}" stroke-width="3" stroke-linejoin="round"/></g>
   <path class="steam" d="M239,438 q-7,-12 0,-22 q7,-10 0,-22" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" style="--o:-.6s"/>
   <path class="steam" d="M289,438 q-7,-12 0,-22 q7,-10 0,-22" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" style="--o:-1.8s"/>"""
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
   {under}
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
.sap{transform-box:fill-box;transform-origin:50% 100%;animation:sg 19s cubic-bezier(.3,.6,.2,1) both 1s}
@keyframes sg{from{transform:scale(.55)}to{transform:scale(1.55)}}
.sd{animation:sd var(--p) linear infinite var(--o)}
@keyframes sd{from{transform:translate(0,0);opacity:0}10%{opacity:.8}90%{opacity:.8}to{transform:translate(640px,-26px);opacity:0}}
"""

if spec.get("scene") in ("lantern", "door", "thread", "candles", "boats"):
    T = float(spec.get("scene_t", 8))
    r3 = random.Random(21)
    CREAM = "#F3E7C8"
    stars3 = "".join(f'<circle class="tw" cx="{r3.uniform(60,540):.0f}" cy="{r3.uniform(60,380):.0f}" r="{r3.choice([1.2,1.6,2.0,2.4])}" fill="#F7EBCB" '
                     f'style="--p:{r3.uniform(1.6,4.2):.2f}s;--o:-{r3.uniform(0,6):.2f}s"/>' for _ in range(46))
    head = f"""<svg viewBox="0 0 600 640" width="600" height="640" xmlns="http://www.w3.org/2000/svg">
 <defs>
  <linearGradient id="nk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1D2232"/><stop offset="1" stop-color="#3B3652"/></linearGradient>
  <radialGradient id="wg"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".95"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient>
  <linearGradient id="bm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".0"/><stop offset=".5" stop-color="#FFE9A8" stop-opacity=".55"/><stop offset="1" stop-color="#FFE9A8" stop-opacity=".0"/></linearGradient>
  <linearGradient id="spill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".85"/><stop offset="1" stop-color="#FFE9A8" stop-opacity=".05"/></linearGradient>
  <clipPath id="card"><rect x="40" y="40" width="520" height="560" rx="30"/></clipPath>
 </defs><g class="reveal"><g clip-path="url(#card)"><rect x="40" y="40" width="520" height="560" fill="url(#nk)"/>{stars3}"""
    tail = f"""</g><rect class="draw" x="40" y="40" width="520" height="560" rx="30" fill="none" stroke="{pal['ink']}" stroke-width="5" pathLength="1"/></g></svg>"""
    if spec["scene"] == "lantern":
        rings = "".join(f'<circle class="rg" cx="300" cy="470" r="14" fill="none" stroke="#F2D98B" stroke-width="2.5" style="--o:-{i*1.1:.1f}s"/>' for i in range(3))
        blades = "".join(f'<path class="gr" d="M{x},560 q{r3.uniform(-6,6):.0f},-{r3.uniform(14,26):.0f} {r3.uniform(-8,8):.0f},-{r3.uniform(26,40):.0f}" stroke="#2B3046" stroke-width="3" fill="none" stroke-linecap="round" style="--o:-{r3.uniform(0,4):.1f}s"/>' for x in range(60,560,14))
        scene = head + f"""
   <circle class="ans" cx="300" cy="135" r="9" fill="#FFF3C4"/>
   <circle class="ansg" cx="300" cy="135" r="70" fill="url(#wg)"/>
   <polygon class="beam" points="296,140 304,140 340,470 260,470" fill="url(#bm)"/>
   <line class="sh" x1="90" y1="90" x2="150" y2="130" stroke="#fff" stroke-width="2.5" stroke-linecap="round" style="--o:-3s"/>
   <line class="sh" x1="360" y1="70" x2="420" y2="110" stroke="#fff" stroke-width="2.5" stroke-linecap="round" style="--o:-8s"/>
   <path d="M30,520 C120,480 220,500 300,490 C390,480 470,495 580,470 L580,610 L30,610 Z" fill="#171B2A"/>
   {blades}{rings}
   <circle class="fl" cx="300" cy="468" r="46" fill="url(#wg)"/>
   <path d="M284,500 h32 l-4,-46 h-24 z" fill="#FFE9A8" stroke="{CREAM}" stroke-width="3.5" stroke-linejoin="round"/>
   <path d="M280,454 h40 l-6,-16 h-28 z" fill="#171B2A" stroke="{CREAM}" stroke-width="3.5" stroke-linejoin="round"/>
   <path d="M293,438 q7,-16 14,0" stroke="{CREAM}" stroke-width="3.5" fill="none"/>
   <path class="fl2" d="M300,494 q-9,-14 0,-30 q9,16 0,30z" fill="#E8A53A"/>
   <rect x="280" y="500" width="40" height="7" rx="2" fill="{CREAM}"/>""" + tail
        extra = f"""
.ans{{animation:an 2.2s ease-out both {T}s}}
@keyframes an{{from{{r:4;opacity:.3}}to{{r:15;opacity:1}}}}
.ansg{{opacity:0;animation:ag 2.4s ease-out both {T}s,breathe 3s ease-in-out infinite alternate {T+2.4}s}}
@keyframes ag{{to{{opacity:1}}}}@keyframes breathe{{from{{opacity:.6}}to{{opacity:1}}}}
.beam{{opacity:0;animation:bm 2.6s ease-out both {T+0.8}s}}
@keyframes bm{{to{{opacity:1}}}}
.rg{{animation:rg 3.3s ease-out infinite var(--o)}}
@keyframes rg{{from{{r:14;opacity:.9}}to{{r:230;opacity:0}}}}
.fl{{animation:fl .9s ease-in-out infinite alternate}}
@keyframes fl{{from{{opacity:.7;transform:scale(.94)}}to{{opacity:1;transform:scale(1.05)}}}}
.fl,.fl2{{transform-box:fill-box;transform-origin:50% 100%}}
.fl2{{animation:fl2 .6s ease-in-out infinite alternate}}
@keyframes fl2{{from{{transform:scale(.92,.9)}}to{{transform:scale(1.06,1.12) skewX(3deg)}}}}
.sh{{opacity:0;animation:sh2 9s linear infinite var(--o)}}
@keyframes sh2{{0%{{opacity:0;transform:translate(0,0)}}4%{{opacity:1}}10%{{opacity:0;transform:translate(180px,120px)}}100%{{opacity:0}}}}
.gr{{transform-box:fill-box;transform-origin:50% 100%;animation:gs 3s ease-in-out infinite alternate var(--o)}}
@keyframes gs{{from{{transform:rotate(-5deg)}}to{{transform:rotate(5deg)}}}}
"""
    elif spec["scene"] == "thread":
        A1 = "M178,478 Q300,120 422,478"; A2 = "M422,490 Q300,250 178,490"
        scene = head + f"""
   <path d="M410,120 m0,0" />
   <circle cx="450" cy="120" r="26" fill="#F3E7C8"/><circle cx="462" cy="112" r="23" fill="#2A2E40"/>
   <path d="M30,540 L30,470 L60,470 L60,440 L96,440 L96,470 L120,470 L120,540 Z" fill="#171B2A"/>
   <path d="M480,540 L480,455 L505,455 L505,425 L540,425 L540,455 L570,455 L570,540 Z" fill="#171B2A"/>
   <rect x="120" y="440" width="120" height="170" fill="#171B2A"/><path d="M110,440 L180,396 L250,440 Z" fill="#171B2A" stroke="{CREAM}" stroke-width="3.5" stroke-linejoin="round"/>
   <rect x="360" y="440" width="120" height="170" fill="#171B2A"/><path d="M350,440 L420,396 L490,440 Z" fill="#171B2A" stroke="{CREAM}" stroke-width="3.5" stroke-linejoin="round"/>
   <rect x="40" y="540" width="520" height="70" fill="#10131F"/>
   <circle class="wl2" cx="178" cy="490" r="70" fill="url(#wg)"/>
   <rect x="160" y="466" width="36" height="46" fill="#FFE2A0" stroke="{CREAM}" stroke-width="3"/>
   <circle class="wr1" cx="422" cy="490" r="70" fill="url(#wg)"/>
   <rect x="404" y="466" width="36" height="46" fill="#FFE2A0" stroke="{CREAM}" stroke-width="3" class="wr1"/>
   <rect x="404" y="466" width="36" height="46" fill="#171B2A" class="wrdim"/>
   <path class="a1" d="{A1}" fill="none" stroke="#F2D98B" stroke-width="3.5" stroke-linecap="round" pathLength="1"/>
   <path class="a2" d="{A2}" fill="none" stroke="#F3E7C8" stroke-width="3" stroke-linecap="round" pathLength="1" stroke-dasharray="1" />
   <circle class="d1" r="7" fill="#FFF3C4"/><circle class="d2" r="6" fill="#FFF3C4"/>""" + tail
        extra = f"""
.a1{{stroke-dasharray:1;stroke-dashoffset:1;animation:da 3s ease-in-out both {max(T-3,1)}s}}
.a2{{stroke-dasharray:1;stroke-dashoffset:1;animation:da 3s ease-in-out both {T+0.5}s}}
@keyframes da{{to{{stroke-dashoffset:0}}}}
.d1{{offset-path:path('{A1}');offset-distance:0%;opacity:0;animation:dd 3s ease-in-out both {max(T-3,1)}s}}
.d2{{offset-path:path('{A2}');offset-distance:0%;opacity:0;animation:dd 3s ease-in-out both {T+0.5}s}}
@keyframes dd{{0%{{offset-distance:0%;opacity:0}}8%{{opacity:1}}92%{{opacity:1}}100%{{offset-distance:100%;opacity:0}}}}
.wrdim{{animation:wd 1.6s ease-out both {T}s}}
@keyframes wd{{from{{opacity:.85}}to{{opacity:0}}}}
.wr1{{opacity:0;animation:wo2 1.6s ease-out both {T}s}}
@keyframes wo2{{to{{opacity:1}}}}
.wl2{{animation:wl 3s ease-in-out infinite alternate}}
@keyframes wl{{from{{opacity:.5}}to{{opacity:.9}}}}
"""
    elif spec["scene"] == "candles":
        SP = "M246,330 Q300,270 354,330"
        sparks = "".join(f'<circle class="sp" cx="{r3.uniform(200,400):.0f}" cy="{r3.uniform(380,470):.0f}" r="{r3.uniform(1,2.2):.1f}" fill="#FFE9A8" style="--p:{r3.uniform(3,6):.1f}s;--o:-{r3.uniform(0,6):.1f}s"/>' for _ in range(22))
        scene = head + f"""
   <circle class="pg" cx="300" cy="360" r="230" fill="url(#wg)"/>
   <circle class="g1" cx="246" cy="340" r="90" fill="url(#wg)"/>
   <circle class="g2" cx="354" cy="340" r="90" fill="url(#wg)"/>
   <rect x="40" y="470" width="520" height="140" fill="#14172A"/><rect x="40" y="466" width="520" height="8" fill="#2A2E40"/>
   <rect x="226" y="350" width="40" height="120" rx="4" fill="#E9DCC0" stroke="{CREAM}" stroke-width="3"/>
   <rect x="334" y="372" width="40" height="98" rx="4" fill="#E9DCC0" stroke="{CREAM}" stroke-width="3"/>
   <path d="M232,350 q-4,14 0,24 M258,350 q4,10 0,18" stroke="#FFF5DA" stroke-width="3" fill="none" stroke-linecap="round"/>
   <line x1="246" y1="350" x2="246" y2="338" stroke="#3B352C" stroke-width="3"/><line x1="354" y1="372" x2="354" y2="360" stroke="#3B352C" stroke-width="3"/>
   <path class="f1" d="M246,342 q-12,-18 0,-40 q12,22 0,40z" fill="#F2B544"/><path class="f1 fi" d="M246,340 q-6,-9 0,-22 q6,13 0,22z" fill="#FFF1B8"/>
   <path class="f2" d="M354,364 q-12,-18 0,-40 q12,22 0,40z" fill="#F2B544"/><path class="f2 fi" d="M354,362 q-6,-9 0,-22 q6,13 0,22z" fill="#FFF1B8"/>
   <circle class="sd2" r="6" fill="#FFF3C4"/>{sparks}""" + tail
        extra = f"""
.f1,.f2{{transform-box:fill-box;transform-origin:50% 100%}}
.f1{{animation:fk .7s ease-in-out infinite alternate,lean 2.2s ease-in-out both {max(T-1.4,1)}s}}
@keyframes fk{{from{{transform:scale(.94,.9) skewX(-2deg)}}to{{transform:scale(1.05,1.12) skewX(3deg)}}}}
@keyframes lean{{from{{rotate:0deg}}40%{{rotate:14deg}}to{{rotate:0deg}}}}
.f2{{transform:scale(0);animation:f2in 1.6s cubic-bezier(.3,.7,.2,1) both {T}s,fk .7s ease-in-out infinite alternate {T+1.6}s}}
@keyframes f2in{{from{{transform:scale(0)}}to{{transform:scale(1)}}}}
.g1{{animation:gl 2.6s ease-in-out infinite alternate}}
.g2{{opacity:0;animation:g2i 2s ease-out both {T+0.6}s,gl 2.6s ease-in-out infinite alternate {T+2.6}s}}
@keyframes g2i{{to{{opacity:.95}}}}@keyframes gl{{from{{opacity:.55}}to{{opacity:.95}}}}
.pg{{opacity:0;animation:pgi 3s ease-out both {T+1.2}s}}
@keyframes pgi{{to{{opacity:.55}}}}
.sd2{{offset-path:path('{SP}');offset-distance:0%;opacity:0;animation:dd2 1.6s ease-in-out both {max(T-1.2,1)}s}}
@keyframes dd2{{0%{{offset-distance:0%;opacity:0}}12%{{opacity:1}}88%{{opacity:1}}100%{{offset-distance:100%;opacity:0}}}}
.sp{{animation:spk var(--p) ease-out infinite var(--o)}}
@keyframes spk{{from{{transform:translate(0,0);opacity:0}}20%{{opacity:.9}}to{{transform:translate(8px,-130px);opacity:0}}}}
"""
    elif spec["scene"] == "boats":
        waves = "".join(f'<path class="wv" d="M{x},{y} q18,-7 36,0 t36,0" stroke="#6C7596" stroke-width="2" fill="none" opacity=".55" style="--p:{r3.uniform(3,6):.1f}s;--o:-{r3.uniform(0,5):.1f}s"/>' for x, y in [(r3.uniform(60,460), r3.uniform(470,590)) for _ in range(16)])
        def boat(side):
            return (f'<g class="bt{side}"><g class="bob"><path d="M-48,0 H48 L34,24 H-34 Z" fill="#E9DCC0" stroke="{CREAM}" stroke-width="3" stroke-linejoin="round"/>'
                    f'<path d="M0,-2 V-80" stroke="{CREAM}" stroke-width="3" stroke-linecap="round"/>'
                    f'<path d="M4,-76 L40,-8 H4 Z" fill="#F3E7C8" opacity=".92"/><path d="M-4,-62 L-30,-8 H-4 Z" fill="#F3E7C8" opacity=".75"/>'
                    f'<circle cx="0" cy="-86" r="34" fill="url(#wg)" opacity=".8"/><circle cx="0" cy="-86" r="6" fill="#FFE9A8"/></g></g>')
        scene = head + f"""
   <circle cx="450" cy="130" r="60" fill="url(#wg)" opacity=".5"/><circle cx="450" cy="130" r="26" fill="#F3E7C8"/>
   <rect x="40" y="440" width="520" height="170" fill="#14172A"/><rect x="40" y="436" width="520" height="6" fill="#2A2E40"/>
   <g>{waves}</g>
   <ellipse class="rp" cx="300" cy="452" rx="30" ry="6" fill="none" stroke="#9AA3C4" stroke-width="2"/>
   <ellipse class="rp" cx="300" cy="452" rx="30" ry="6" fill="none" stroke="#9AA3C4" stroke-width="2" style="animation-delay:{T+1.4}s"/>
   <circle class="mg" cx="300" cy="360" r="170" fill="url(#wg)"/>
   {boat('A')}{boat('B')}
   <g transform="translate(300 292)"><path class="ht" d="M0,20 C-34,-2 -24,-30 0,-16 C24,-30 34,-2 0,20z" fill="#F2B544"/></g>""" + tail
        D = max(T - 1.2, 3.0)
        extra = f"""
.btA{{transform:translate(-130px,428px);animation:ba {D}s cubic-bezier(.25,.6,.3,1) both 1.2s}}
@keyframes ba{{to{{transform:translate(256px,428px)}}}}
.btB{{transform:translate(730px,428px) scale(-1,1);animation:bb {D}s cubic-bezier(.25,.6,.3,1) both 1.2s}}
@keyframes bb{{to{{transform:translate(344px,428px) scale(-1,1)}}}}
.bob{{animation:bob 2.4s ease-in-out infinite alternate}}
@keyframes bob{{from{{transform:translateY(-4px) rotate(-1.5deg)}}to{{transform:translateY(4px) rotate(1.5deg)}}}}
.wv{{animation:wvm var(--p) ease-in-out infinite alternate var(--o)}}
@keyframes wvm{{from{{transform:translateX(-14px)}}to{{transform:translateX(14px)}}}}
.mg{{opacity:0;animation:mgi 2.4s ease-out both {T}s}}
@keyframes mgi{{to{{opacity:.8}}}}
.ht{{transform-box:fill-box;transform-origin:50% 50%;opacity:0;animation:hr 2.2s cubic-bezier(.2,.7,.2,1) both {T+0.3}s,hp 1.6s ease-in-out infinite alternate {T+2.6}s}}
@keyframes hr{{from{{opacity:0;transform:translateY(46px) scale(.3)}}to{{opacity:1;transform:translateY(0) scale(1)}}}}
@keyframes hp{{from{{transform:scale(1)}}to{{transform:scale(1.1)}}}}
.rp{{transform-box:fill-box;transform-origin:50% 50%;opacity:0;animation:rpl 2.6s ease-out infinite {T}s}}
@keyframes rpl{{0%{{opacity:.8;transform:scale(.4)}}100%{{opacity:0;transform:scale(4.4)}}}}
"""
    else:
        dust = "".join(f'<circle class="dm" cx="{r3.uniform(210,330):.0f}" cy="{r3.uniform(300,520):.0f}" r="{r3.uniform(1,2.4):.1f}" fill="#FFF3C4" style="--p:{r3.uniform(4,8):.1f}s;--o:-{r3.uniform(0,8):.1f}s"/>' for _ in range(26))
        rain = "".join((lambda x: f'<line class="rn" x1="{x:.0f}" y1="-40" x2="{x-5:.0f}" y2="-12" style="--p:{r3.uniform(.9,1.5):.2f}s;--o:-{r3.uniform(0,2):.2f}s;opacity:{r3.uniform(.25,.5):.2f}"/>')(r3.uniform(40,560)) for _ in range(44))
        scene = head + f"""
   <g class="rainstop">{rain}</g>
   <rect x="40" y="470" width="520" height="130" fill="#14172A"/>
   <rect x="170" y="140" width="260" height="360" rx="6" fill="#222638" stroke="{CREAM}" stroke-width="4"/>
   <polygon class="spill" points="210,500 390,500 470,600 130,600" fill="url(#spill)"/>
   <rect class="opn" x="196" y="166" width="208" height="334" fill="#FFE2A0"/>
   <circle class="breathe" cx="300" cy="330" r="190" fill="url(#wg)" opacity=".55"/>
   <g class="dust">{dust}</g>
   <g class="dp"><rect x="196" y="166" width="208" height="334" fill="#6D4B34" stroke="{CREAM}" stroke-width="4"/>
     <rect x="216" y="190" width="68" height="120" rx="4" fill="none" stroke="#4B3322" stroke-width="3"/><rect x="316" y="190" width="68" height="120" rx="4" fill="none" stroke="#4B3322" stroke-width="3"/>
     <rect x="216" y="340" width="68" height="130" rx="4" fill="none" stroke="#4B3322" stroke-width="3"/><rect x="316" y="340" width="68" height="130" rx="4" fill="none" stroke="#4B3322" stroke-width="3"/>
     <circle cx="372" cy="340" r="7" fill="#E8C66A"/></g>
   <rect x="156" y="500" width="288" height="14" rx="3" fill="#3A3F55" stroke="{CREAM}" stroke-width="3"/>""" + tail
        extra = f"""
.dp{{transform-box:fill-box;transform-origin:0% 50%;animation:op {max(T,4)+1}s cubic-bezier(.45,0,.2,1) both 2.2s}}
@keyframes op{{from{{transform:scaleX(1)}}to{{transform:scaleX(.22)}}}}
.spill{{opacity:.08;animation:spl {max(T,4)+1}s ease-out both 2.2s}}
@keyframes spl{{to{{opacity:1}}}}
.dm{{animation:dm var(--p) ease-in-out infinite alternate var(--o)}}
@keyframes dm{{from{{transform:translate(0,0);opacity:.2}}to{{transform:translate(14px,-40px);opacity:.95}}}}
.dust{{opacity:0;animation:fadein 2s ease both {T-3}s}}
.rn{{stroke:#C9D2E4;stroke-width:1.3;animation:rn var(--p) linear infinite var(--o)}}
@keyframes rn{{from{{transform:translate(0,0)}}to{{transform:translate(-60px,640px)}}}}
.rainstop{{animation:rs 2.5s ease both {T}s}}
@keyframes rs{{to{{opacity:0}}}}
"""
    scene = scene
    EXTRA_CSS = extra

# ---------- text ----------
def esc(s): return html.escape(s, quote=False)

def caption_html(i, c, hook=False):
    lines = c["text"].split("\n"); hl = set(c.get("highlight", [])); out = []; k = 0
    stagger = 0.13 if hook else 0.07
    for ln in lines:
        ws = []
        for w in ln.split(" "):
            d = c["start"] + k * stagger; k += 1
            bare = re.sub(r"[«»,.?!:—]", "", w)
            mark = bare in hl
            ws.append(f'<span class="w{" mk" if mark else ""}" style="--d:{d:.2f}s;--m:{d+0.35:.2f}s">{esc(w)}</span>')
        out.append('<div class="ln">' + " ".join(ws) + "</div>")
    return f'<div class="cap{" hk" if hook else ""}" style="--end:{max(c["end"]-0.28, c["start"]+.4):.2f}s">' + "".join(out) + "</div>"

SAFE_L, SAFE_W = (spec["safe"]["left"], spec["safe"]["width"]) if spec.get("safe") else (0, 720)
caps = "".join(caption_html(i, c, bool(spec.get("hook_big")) and i == 0) for i, c in enumerate(spec["captions"]))

arabic = hd["arabic"]; hw = hd.get("arabic_highlight", "")
arabic_html = esc(arabic).replace(esc(hw), f'<span class="hl" style="--hd:{hd["highlight_at"]}s">{esc(hw)}</span>') if hw else esc(arabic)

e = spec.get("end_card")
ICONS = [("M12 20.5C5 15.5 3 12 3 8.8 3 6.2 5 4.5 7.3 4.5c1.8 0 3.2 1 4.7 2.8 1.5-1.8 2.9-2.8 4.7-2.8C19 4.5 21 6.2 21 8.8c0 3.2-2 6.700-9 11.700z", "Like"),
         ("M21.5 3.5L10 14M21.5 3.5l-6.500 17-4.500-7-7-4.500z", "Ulash"),
         ("M21 11.500a8.500 8.500 0 01-12.500 7.500L3 20.500l1.500-5A8.500 8.500 0 1121 11.500z", "Comment")]
if e and e.get("icons"):
    cols = "".join(f'<div class="ic" style="--k:{i*0.25:.2f}s"><svg viewBox="0 0 24 24" width="104" height="104" fill="none" stroke="{pal["ink"]}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="{p}"/></svg><div class="il">{l}</div></div>' for i, (p, l) in enumerate(ICONS))
    endcard = f'<div class="end" style="--es:{e["start"]-0.4}s"><div class="ics">{cols}</div><div class="s">{esc(e.get("sub",""))}</div></div>'
elif e:
    endcard = f'<div class="end" style="--es:{e["start"]-0.4}s"><div class="h">{esc(e["headline"])}</div><div class="s">{esc(e.get("sub",""))}</div></div>'
else:
    endcard = ""
if spec.get("scene") == "line":
    INK = pal["ink"]; AMB = "#F5A623"
    def heart(cx, cy, k):
        return (f"M{cx},{cy+k*.9:.0f} C{cx-k*1.5:.0f},{cy+k*.1:.0f} {cx-k*.9:.0f},{cy-k*.9:.0f} {cx},{cy-k*.3:.0f} "
                f"C{cx+k*.9:.0f},{cy-k*.9:.0f} {cx+k*1.5:.0f},{cy+k*.1:.0f} {cx},{cy+k*.9:.0f}z")
    def P(d, i, extra=""):   # drawn stroke path
        return f'<path class="ld" d="{d}" pathLength="1" style="--i:{i}" {extra}/>'
    def A(d, at, extra=""):  # amber accent fill, fades in at `at`
        return f'<path class="am" d="{d}" style="--at:{at}s" {extra}/>'
    objs = {}
    objs["table"] = lambda at: (
        P("M110,420 Q300,442 490,420", 0) + P("M130,436 Q300,458 470,436", 1) + P("M150,440 L142,560", 2) + P("M450,440 L458,560", 2) +
        P("M168,392 h64 q0,42 -32,42 q-32,0 -32,-42z", 3) + P("M368,392 h64 q0,42 -32,42 q-32,0 -32,-42z", 3) +
        P("M158,438 h84", 4) + P("M358,438 h84", 4) + P("M232,402 q22,-2 22,16 q0,14 -22,14", 4) + P("M432,402 q-22,-2 -22,16 q0,14 22,14", 4) +
        P("M250,404 q50,-52 100,0 q-10,22 -50,24 q-40,-2 -50,-24z", 5) + A("M250,404 q50,-52 100,0 q-10,22 -50,24 q-40,-2 -50,-24z", at) +
        P("M282,388 l8,12 M306,380 l8,14 M330,388 l8,12", 6) +
        '<g class="stm">' + P("M200,372 q-12,-20 0,-40 q12,-20 0,-40", 6) + P("M400,372 q-12,-20 0,-40 q12,-20 0,-40", 6) + '</g>')
    objs["hearts"] = lambda at: (
        P(heart(250, 320, 120), 0) + P(heart(350, 320, 120), 1) + A(heart(300, 330, 46), at) +
        P("M300,436 q-10,30 0,50 q10,20 -6,40", 3))
    objs["couple"] = lambda at: (
        P("M70,548 Q300,500 530,548", 0) +
        P("M165,236 Q300,100 435,236", 1) + A("M165,236 Q300,100 435,236 q-33,-22 -67,0 q-33,-22 -68,0 q-33,-22 -67,0 q-33,-22 -68,0z", at) +
        P("M165,236 q33,22 67,0 q33,22 68,0 q33,22 67,0 q33,22 68,0", 2) + P("M300,102 v-22", 2) + P("M300,236 V420", 3) +
        P("M270,296 a16,16 0 1 0 0.1,0z", 4) + P("M254,334 Q270,324 286,334 L292,448 H248 Z", 4) + P("M262,448 V540 M278,448 V540", 5) +
        P("M338,296 a17,17 0 1 0 0.1,0z", 4) + P("M320,300 q-6,40 6,58 h24 q12,-18 6,-58", 4) + P("M326,358 L304,540 H372 L350,358", 5) +
        P("M286,340 L300,326 M322,340 L300,326", 6))
    objs["house"] = lambda at: (
        P("M110,470 Q300,460 490,470", 0) + P("M200,470 V330 L300,244 L400,330 V470", 1) + P("M180,340 L300,236 L420,340", 2) +
        P("M270,370 h60 v56 h-60z M300,370 V426 M270,398 H330", 3) + A("M270,370 h60 v56 h-60z", at) +
        P("M250,470 V440 h20 V470", 3) +
        P("M440,470 V420", 4) + P("M440,420 a34,34 0 1 1 0.1,0z", 5) +
        '<g class="stm">' + P("M360,262 q-12,-16 0,-32 q12,-16 0,-32", 5) + '</g>')
    groups = []
    ls = spec["line_scenes"]
    for k, sc in enumerate(ls):
        end = ls[k + 1]["start"] if k + 1 < len(ls) else 999
        groups.append(f'<g class="lg" style="--s:{sc["start"]}s;--e:{end-0.3 if end<999 else 999}s">{objs[sc["obj"]](sc.get("amber", sc["start"] + 2))}</g>')
    scene = f'<svg viewBox="0 0 600 640" width="600" height="640" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="{INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">{"".join(groups)}</svg>'
    EXTRA_CSS = f"""
.glow{{display:none}}
.lg{{opacity:0;animation:lin .7s ease both var(--s),lout .5s ease forwards var(--e)}}
@keyframes lin{{from{{opacity:0}}to{{opacity:1}}}}
@keyframes lout{{to{{opacity:0}}}}
.ld{{stroke-dasharray:1;stroke-dashoffset:1;animation:dr 1.5s ease-out forwards calc(var(--s) + 0.35s + var(--i)*.18s)}}
.lg .ld{{animation-delay:calc(var(--s) + .3s + var(--i)*.18s)}}
.am{{fill:{AMB};stroke:none;opacity:0;animation:amin 1.2s ease forwards var(--at)}}
@keyframes amin{{to{{opacity:.92}}}}
.stm{{animation:stm 3s ease-in-out infinite alternate}}
@keyframes stm{{from{{transform:translateY(0);opacity:.7}}to{{transform:translateY(-8px);opacity:1}}}}
"""

if spec.get("scene") == "none": scene = ""
full = ""
if spec.get("scene") == "night":
    scene = ""; T = spec["scene_t"]; rr = random.Random(11)
    stars_n = "".join(f'<circle class="tw" cx="{rr.uniform(10,710):.0f}" cy="{rr.uniform(10,950):.0f}" r="{rr.choice([1.2,1.7,2.2,2.8])}" fill="#F7EBCB" style="--p:{rr.uniform(1.6,4.2):.2f}s;--o:-{rr.uniform(0,6):.2f}s"/>' for _ in range(95))
    clouds = "".join(f'<g transform="translate(0,{y})"><g class="cl" style="--p:{p}s;--o:-{o}s"><ellipse cx="0" cy="0" rx="{w}" ry="{w*0.16:.0f}"/><ellipse cx="{w*0.4:.0f}" cy="{-w*0.08:.0f}" rx="{w*0.5:.0f}" ry="{w*0.14:.0f}"/></g></g>' for y,p,o,w in [(470,46,12,120),(830,60,30,160),(300,52,44,90)])
    wins = "".join(f'<rect class="tw" x="{x}" y="{y}" width="9" height="13" rx="2" fill="#F2B84B" style="--p:{rr.uniform(2,5):.1f}s;--o:-{rr.uniform(0,4):.1f}s"/>' for x,y in [(120,1250),(160,1250),(200,1250),(240,1250),(480,1262),(520,1262),(640,1236),(668,1236),(640,1262),(668,1262),(20,1250),(36,1250)])
    full = f"""<svg class="fb" viewBox="0 0 720 1280" width="720" height="1280" xmlns="http://www.w3.org/2000/svg" style="position:absolute;left:0;top:0">
 <defs>
  <linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#080C26"/><stop offset=".55" stop-color="#1A2150"/><stop offset=".9" stop-color="#4A3E6A"/><stop offset="1" stop-color="#6A4A6E"/></linearGradient>
  <radialGradient id="mgl"><stop offset="0" stop-color="#F6D98A" stop-opacity=".55"/><stop offset="1" stop-color="#F6D98A" stop-opacity="0"/></radialGradient>
  <mask id="cm"><rect width="720" height="1280" fill="#fff"/><circle cx="412" cy="572" r="106" fill="#000"/></mask>
 </defs>
 <rect width="720" height="1280" fill="url(#sk)"/>
 {stars_n}
 <g class="moon"><circle class="mg" cx="360" cy="610" r="330" fill="url(#mgl)"/>
  <circle cx="360" cy="610" r="118" fill="#F6E7B4" mask="url(#cm)"/></g>
 {clouds}
 <g class="ss"><line x1="0" y1="0" x2="90" y2="-45" stroke="#FFF6DC" stroke-width="2.6" stroke-linecap="round"/><circle r="3" fill="#fff"/></g>
 <g class="par1"><path d="M0,1280 V1212 Q60,1190 130,1208 T260,1204 T390,1214 T520,1198 T650,1210 T720,1200 V1280Z" fill="#12183A"/></g>
 <g class="par2" fill="#070A18">
  <rect x="86" y="1232" width="290" height="60"/><path d="M126,1232 A74,74 0 0 1 274,1232Z"/><rect x="199" y="1136" width="3" height="24"/><path d="M200,1128 a9,9 0 1 0 6,12 a7,7 0 1 1 -6,-12Z"/>
  <rect x="330" y="1150" width="18" height="140"/><path d="M325,1150 L339,1112 L353,1150Z"/><rect x="338" y="1096" width="2.5" height="18"/>
  <rect x="52" y="1176" width="15" height="116"/><path d="M48,1176 L59,1146 L70,1176Z"/>
  <path d="M452,1244 A56,56 0 0 1 564,1244Z"/><rect x="440" y="1244" width="140" height="46"/>
  <rect x="610" y="1226" width="110" height="64"/><rect x="0" y="1236" width="46" height="56"/>
  {wins}
 </g></svg>"""
    EXTRA_CSS += f"""
.glow{{display:none}}
.cl{{fill:#2B3260;opacity:.75}}
.fb{{transform-origin:50% 45%;animation:push {dur}s linear both}}
.mg{{animation:mgi 1.8s ease both {T}s;opacity:.35}}
@keyframes mgi{{from{{opacity:.35}}to{{opacity:1}}}}
.ss{{animation:ssh 7s linear infinite 1.2s;opacity:0}}
@keyframes ssh{{0%{{transform:translate(660px,150px);opacity:0}}3%{{opacity:1}}13%{{transform:translate(250px,355px);opacity:0}}100%{{transform:translate(250px,355px);opacity:0}}}}
"""
if spec.get("scene") == "dawn":
    scene = ""; T = spec["scene_t"]; rr = random.Random(5)
    rays = "".join(f'<polygon points="360,860 338,120 382,120" transform="rotate({k*30} 360 860)" fill="#FFE2A0"/>' for k in range(12))
    hearts = "".join(f'<g transform="translate({x},1000)"><g class="pt" style="--p:{rr.uniform(9,15):.1f}s;--o:-{rr.uniform(0,12):.1f}s;--s:{rr.uniform(.7,1.5):.2f}"><path d="M0,0 c-6,-9 -19,2 0,15 c19,-13 6,-24 0,-15z" fill="#FFC9A8"/></g></g>' for x in [70,150,230,300,420,500,580,650,110,540])
    birds = "".join(f'<g transform="translate(0,{y})"><g class="bd" style="--p:{p}s;--o:-{o}s"><path d="M0,0 q9,-10 18,0 q9,-10 18,0" stroke="#3A1F44" stroke-width="3" fill="none" stroke-linecap="round"/></g></g>' for y,p,o in [(300,26,4),(380,34,18),(250,40,28)])
    full = f"""<svg class="fb" viewBox="0 0 720 1280" width="720" height="1280" xmlns="http://www.w3.org/2000/svg" style="position:absolute;left:0;top:0">
 <defs>
  <linearGradient id="dk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A1B4E"/><stop offset=".33" stop-color="#7E3C6C"/><stop offset=".58" stop-color="#E0685B"/><stop offset=".74" stop-color="#F7A863"/><stop offset=".86" stop-color="#FFD58A"/></linearGradient>
  <radialGradient id="sg"><stop offset="0" stop-color="#FFE9B0" stop-opacity=".95"/><stop offset=".35" stop-color="#FFC878" stop-opacity=".5"/><stop offset="1" stop-color="#FFC878" stop-opacity="0"/></radialGradient>
 </defs>
 <rect width="720" height="1280" fill="url(#dk)"/>
 <g class="sun"><circle cx="360" cy="860" r="330" fill="url(#sg)"/><g class="rays"><g class="rg">{rays}</g></g><circle cx="360" cy="860" r="100" fill="#FFEBB8"/></g>
 {birds}
 <g class="par1"><path d="M-40,1280 V985 Q120,925 260,972 T520,960 T780,968 V1280Z" fill="#A24A62"/></g>
 <g class="par2"><path d="M-40,1280 V1050 Q160,985 330,1030 T640,1015 T780,1035 V1280Z" fill="#5A2A52"/></g>
 <path d="M-40,1280 V1090 Q180,1010 360,1032 T780,1070 V1280Z" fill="#2B1537"/>
 <g transform="translate(360 1031) scale(1.9) translate(-360 -1031)" fill="#150A20">
  <circle cx="338" cy="952" r="13"/><path d="M319,972 Q338,960 357,972 L361,1031 L315,1031Z"/>
  <circle cx="390" cy="958" r="12"/><path d="M372,1031 L360,1031 L371,974 Q390,962 409,974 L420,1031Z"/><path d="M376,946 Q390,938 404,950 L404,962 Q390,952 376,962Z"/>
  <path d="M355,992 Q364,998 372,992" stroke="#150A20" stroke-width="4" fill="none"/>
 </g>
 {hearts}
</svg>"""
    EXTRA_CSS += f"""
.glow{{display:none}}
.fb{{transform-origin:50% 70%;animation:push {dur}s linear both}}
.sun{{animation:sunrise {dur}s ease-out both}}
@keyframes sunrise{{from{{transform:translateY(210px)}}to{{transform:translateY(-70px)}}}}
.rays{{transform-origin:360px 860px;animation:rot 80s linear infinite}}
@keyframes rot{{to{{transform:rotate(360deg)}}}}
.rg{{opacity:.1;animation:rgi 2s ease both {T}s}}
@keyframes rgi{{from{{opacity:.1}}to{{opacity:.3}}}}
.pt{{opacity:0;animation:pt var(--p) linear infinite var(--o)}}
@keyframes pt{{0%{{transform:translateY(0) scale(var(--s));opacity:0}}12%{{opacity:.9}}100%{{transform:translateY(-640px) translateX(30px) scale(var(--s));opacity:0}}}}
.bd{{animation:bd var(--p) linear infinite var(--o)}}
@keyframes bd{{from{{transform:translateX(-80px)}}to{{transform:translateX(800px)}}}}
"""
if spec.get("scene") == "lighthouse":
    scene = ""; T = spec["scene_t"]; rr = random.Random(9)
    rain = "".join(f'<line class="rn2" x1="{x}" y1="-60" x2="{x-14}" y2="-10" style="--p:{rr.uniform(.7,1.2):.2f}s;--o:-{rr.uniform(0,1.2):.2f}s"/>' for x in range(-20,760,16))
    stars_l = "".join(f'<circle class="tw" cx="{rr.uniform(10,710):.0f}" cy="{rr.uniform(10,520):.0f}" r="{rr.choice([1.3,1.8,2.4])}" fill="#EAF6F2" style="--p:{rr.uniform(1.6,4):.2f}s;--o:-{rr.uniform(0,6):.2f}s"/>' for _ in range(60))
    wave = lambda y, c, p, a: f'<g class="wv" style="--p:{p}s"><path d="M-200,{y} q60,-{a} 120,0 t120,0 t120,0 t120,0 t120,0 t120,0 t120,0 t120,0 t120,0 t120,0 V1280 H-200Z" fill="{c}"/></g>'
    full = f"""<svg class="fb" viewBox="0 0 720 1280" width="720" height="1280" xmlns="http://www.w3.org/2000/svg" style="position:absolute;left:0;top:0">
 <defs>
  <linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0A1420"/><stop offset=".5" stop-color="#17303A"/><stop offset=".8" stop-color="#1F4A52"/></linearGradient>
  <linearGradient id="bm" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFF1B8" stop-opacity=".85"/><stop offset="1" stop-color="#FFF1B8" stop-opacity="0"/></linearGradient>
 </defs>
 <rect width="720" height="1280" fill="url(#lg)"/>
 <g class="clr">{stars_l}</g>
 <g class="stc"><ellipse cx="180" cy="190" rx="260" ry="60" fill="#0B1620" opacity=".85"/><ellipse cx="560" cy="130" rx="280" ry="70" fill="#0B1620" opacity=".9"/><ellipse cx="400" cy="320" rx="240" ry="46" fill="#10202B" opacity=".8"/></g>
 <g class="bmw"><polygon points="560,560 -400,360 -400,760" fill="url(#bm)" transform="translate(0,0)"/></g>
 {wave(930,"#1B4650",9,22)}
 <g><path d="M520,1000 L540,640 L600,640 L620,1000Z" fill="#E9E3D6"/><rect x="540" y="700" width="60" height="30" fill="#C8462F"/><rect x="540" y="780" width="60" height="30" fill="#C8462F"/><rect x="540" y="860" width="60" height="30" fill="#C8462F"/>
  <rect x="534" y="612" width="72" height="30" fill="#2A3944"/><path d="M528,612 L570,570 L612,612Z" fill="#2A3944"/><circle cx="570" cy="590" r="10" fill="#FFF1B8"/>
  <path d="M470,1020 Q570,960 680,1020 V1100 H470Z" fill="#0B1620"/></g>
 {wave(1010,"#143842",7,26)}{wave(1100,"#0E2A33",5.5,30)}
 <g class="rnw">{rain}</g>
 <rect class="fl" width="720" height="1280" fill="#DCEBFF"/>
</svg>"""
    EXTRA_CSS += f"""
.glow{{display:none}}
.fb{{transform-origin:75% 55%;animation:push {dur}s linear both}}
.bmw{{transform-origin:570px 590px;animation:swp 7s ease-in-out infinite alternate}}
@keyframes swp{{from{{transform:rotate(-14deg)}}to{{transform:rotate(12deg)}}}}
.rn2{{stroke:#BFD7E6;stroke-width:1.6;opacity:.55;animation:rnf var(--p) linear infinite var(--o)}}
@keyframes rnf{{from{{transform:translate(0,0)}}to{{transform:translate(-120px,1340px)}}}}
.rnw{{animation:rnx 1.6s ease both {T}s;opacity:1}}
@keyframes rnx{{to{{opacity:0}}}}
.stc{{animation:stx 2.4s ease both {T}s;opacity:1}}
@keyframes stx{{to{{opacity:.15;transform:translateY(-60px)}}}}
.clr{{opacity:.1;animation:cl2 2.4s ease both {T}s}}
@keyframes cl2{{to{{opacity:1}}}}
.wv{{animation:wvm var(--p) ease-in-out infinite alternate}}
@keyframes wvm{{from{{transform:translateX(0)}}to{{transform:translateX(-120px)}}}}
.fl{{opacity:0;animation:flash 11s linear infinite 3s}}
@keyframes flash{{0%,100%{{opacity:0}}1%{{opacity:.5}}2%{{opacity:.05}}3%{{opacity:.38}}5%{{opacity:0}}}}
"""
if spec.get("scene") == "skylanterns":
    scene = ""; T = spec["scene_t"]; rr = random.Random(21)
    stars_s = "".join(f'<circle class="tw" cx="{rr.uniform(10,710):.0f}" cy="{rr.uniform(10,640):.0f}" r="{rr.choice([1.2,1.7,2.3])}" fill="#EDEBFF" style="--p:{rr.uniform(1.6,4):.2f}s;--o:-{rr.uniform(0,6):.2f}s"/>' for _ in range(70))
    def lant(x, y, sc, p, o, col="#FFB347", cls="lt"):
        return (f'<g transform="translate({x},{y}) scale({sc})"><g class="{cls}" style="--p:{p}s;--o:-{o}s">'
                f'<circle r="46" fill="url(#lgw)"/><path d="M-13,-17 L13,-17 L17,17 L-17,17Z" fill="{col}" stroke="#7A3B12" stroke-width="1.4"/>'
                f'<rect x="-10" y="-22" width="20" height="5" fill="#7A3B12"/><ellipse cx="0" cy="22" rx="5" ry="7" fill="#FFF3C2" opacity=".9"/></g></g>')
    many = "".join(lant(rr.randint(30,690), rr.randint(1180,1320), rr.uniform(.55,1.1), rr.uniform(16,28), rr.uniform(0,24)) for _ in range(14))
    refl = "".join(f'<ellipse class="lt" cx="{rr.randint(40,680)}" cy="{rr.randint(1010,1240)}" rx="{rr.randint(10,28)}" ry="3" fill="#FFB347" opacity=".4" style="--p:{rr.uniform(4,8):.1f}s;--o:-{rr.uniform(0,6):.1f}s"/>' for _ in range(16))
    full = f"""<svg class="fb" viewBox="0 0 720 1280" width="720" height="1280" xmlns="http://www.w3.org/2000/svg" style="position:absolute;left:0;top:0">
 <defs>
  <linearGradient id="slg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E0B2E"/><stop offset=".5" stop-color="#2A1F5C"/><stop offset=".78" stop-color="#6A3E7A"/><stop offset="1" stop-color="#1B1840"/></linearGradient>
  <radialGradient id="lgw"><stop offset="0" stop-color="#FFC66B" stop-opacity=".75"/><stop offset="1" stop-color="#FFC66B" stop-opacity="0"/></radialGradient>
  <radialGradient id="hg"><stop offset="0" stop-color="#FF9FB0" stop-opacity=".85"/><stop offset="1" stop-color="#FF9FB0" stop-opacity="0"/></radialGradient>
 </defs>
 <rect width="720" height="1280" fill="url(#slg)"/>
 {stars_s}
 <path d="M0,1010 V960 Q90,930 180,955 T360,950 T540,958 T720,945 V1010Z" fill="#150F33"/>
 <rect y="1010" width="720" height="270" fill="#17143A"/>
 {refl}
 <g class="risew">{many}</g>
 <g class="pair"><g transform="translate(260,0)" class="pA">{lant(0,620,1.6,6,0,"#FFA94D","lt2")}</g><g transform="translate(460,0)" class="pB">{lant(0,700,1.6,6.5,2,"#FF8FA0","lt2")}</g></g>
 <g class="htw"><circle cx="360" cy="560" r="150" fill="url(#hg)"/><path d="M360,596 c-34,-30 -62,-6 -62,22 c0,28 34,52 62,72 c28,-20 62,-44 62,-72 c0,-28 -28,-52 -62,-22z" fill="#FF9FB0" opacity=".9" transform="translate(0,-60) scale(.9) translate(40,0)"/></g>
</svg>"""
    EXTRA_CSS += f"""
.glow{{display:none}}
.fb{{transform-origin:50% 55%;animation:push {dur}s linear both}}
.lt{{animation:ltf var(--p) ease-in-out infinite alternate var(--o)}}
@keyframes ltf{{from{{opacity:.7}}to{{opacity:1}}}}
.lt2{{animation:ltf var(--p) ease-in-out infinite alternate var(--o)}}
.risew{{animation:rs {dur}s linear both}}
@keyframes rs{{from{{transform:translateY(0)}}to{{transform:translateY(-1050px)}}}}
.pA{{animation:pa {dur}s ease-in-out both}}
.pB{{animation:pb {dur}s ease-in-out both}}
@keyframes pa{{0%{{transform:translate(260px,380px)}}{max(int(100*T/dur),1)}%{{transform:translate(260px,-40px)}}100%{{transform:translate(340px,-380px)}}}}
@keyframes pb{{0%{{transform:translate(460px,420px)}}{max(int(100*T/dur),1)}%{{transform:translate(460px,-20px)}}100%{{transform:translate(380px,-380px)}}}}
.htw{{opacity:0;animation:hti 2s ease both {T+0.6}s}}
@keyframes hti{{from{{opacity:0;transform:translateY(40px)}}to{{opacity:1;transform:none}}}}
"""
if spec.get("scene") == "land":
    import land as _land
    scene = ""
    full, _lcss = _land.build(spec["land"], dur, spec["scene_t"])
    EXTRA_CSS += _lcss
    if spec.get("card"):
        cd = spec["card"]; cw, ch, cx, cy = cd["w"], cd["h"], cd["x"], cd["y"]; s0 = cd.get("s0", 1.36)
        sc = max(cw / 720, ch / 1280); offx = (720 * sc - cw) / 2; offy = (1280 * sc - ch) * cd.get("fy", 1.0)
        T0 = spec["captions"][0]["end"] if spec.get("hook_big") else 0
        full = (f'<div id="card" style="left:{cx}px;top:{cy}px;width:{cw}px;height:{ch}px"><div id="cardin" style="transform:translate(-{offx:.1f}px,-{offy:.1f}px) scale({sc:.4f})">{full}</div></div>')
        EXTRA_CSS += f"""
#card{{position:absolute;overflow:hidden;border-radius:34px;border:3px solid #2A2E44;box-shadow:0 0 110px rgba(240,196,110,.30),0 18px 40px rgba(60,40,20,.22);transform-origin:50% 50%;transform:scale({s0});animation:cshr 1.0s cubic-bezier(.55,0,.2,1) both {max(T0-0.35,0.2):.2f}s;z-index:1}}
#cardin{{position:absolute;left:0;top:0;width:720px;height:1280px;transform-origin:0 0}}
@keyframes cshr{{from{{transform:scale({s0})}}to{{transform:scale(1)}}}}
#head,#caps{{z-index:3}}
.ar{{animation-delay:{T0+0.1:.2f}s!important}} .tr{{animation-delay:{T0+0.8:.2f}s!important}} .rf{{animation-delay:{T0+1.1:.2f}s!important}}
.hk .ln{{color:#FFF6EA}} .hk .mk{{color:#1B2036}}
"""
EXTRA_CSS += spec.get("cap_css", "")
if spec.get("no_header"):
    head_html = ""
elif spec.get("headers"):
    EXTRA_CSS += """
.hx{position:absolute;left:0;width:720px;top:290px;text-align:center;opacity:0;animation:hxl var(--l) ease both var(--s)}
@keyframes hxl{0%{opacity:0;transform:translateY(16px)}8%{opacity:1;transform:none}92%{opacity:1}100%{opacity:0}}
.dots{display:flex;gap:16px;justify-content:center;margin-bottom:54px}
.dt{width:14px;height:14px;border-radius:50%;background:var(--faint);opacity:.4}.dt.on{background:#C9A227;opacity:1}
.ar2{font-family:NN,'Noto Naskh Arabic',serif;font-weight:600;font-size:66px;line-height:1.55;direction:rtl;padding:0 40px}
.tr2{font-size:34px;font-weight:500;margin-top:26px;padding:0 70px;line-height:1.3}
.rf2{font-size:16px;letter-spacing:.14em;text-transform:uppercase;color:var(--faint);margin-top:22px}
"""
    n = len(spec["headers"]); parts_h = []
    for i, h in enumerate(spec["headers"]):
        dots = "".join(f'<i class="dt{" on" if j == i else ""}"></i>' for j in range(n))
        parts_h.append(f'<div class="hx" style="--s:{h["start"]}s;--l:{h["end"]-h["start"]}s"><div class="dots">{dots}</div>'
                       f'<div class="ar2">{esc(h["arabic"])}</div><div class="tr2">{esc(h["translation"])}</div><div class="rf2">{esc(h["reference"])}</div></div>')
    head_html = "".join(parts_h)
else:
    EXTRA_CSS += ".sr{display:table;margin-left:auto;margin-right:auto;font-size:15px;font-weight:700;letter-spacing:.16em;color:#8A6A12;background:rgba(201,162,39,.16);border:1px solid rgba(201,162,39,.45);padding:6px 15px;border-radius:30px;margin-bottom:10px;opacity:0;animation:srin .6s ease both .2s}@keyframes srin{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}\n"
    _sr = f'<div class="sr">{esc(hd["series"])}</div>' if hd.get("series") else ""
    head_html = f'<div id="head">{_sr}<div class="ar">{arabic_html}</div><div class="tr">{esc(hd["translation"])}</div><div class="rf">{esc(hd["reference"])}</div></div>'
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
#head{{position:absolute;left:{SAFE_L}px;width:{SAFE_W}px;top:{hd['y']-52}px;text-align:center}}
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
#caps{{position:absolute;left:{SAFE_L}px;width:{SAFE_W}px;top:{spec['caption_y']-60}px}}
.cap{{position:absolute;left:0;right:0;text-align:center;animation:out .28s ease-in both var(--end)}}
@keyframes out{{to{{opacity:0;transform:translateY(-6px)}}}}
.ln{{font-size:38px;font-weight:600;line-height:1.28;letter-spacing:-.005em}}
.w{{display:inline-block;position:relative;z-index:0;opacity:0;animation:wi .55s cubic-bezier(.2,.7,.2,1) both var(--d)}}
@keyframes wi{{from{{opacity:0;transform:translateY(16px)}}to{{opacity:1;transform:none}}}}
.mk::before{{content:"";position:absolute;z-index:-1;left:-6px;right:-6px;top:42%;bottom:4%;border-radius:8px;background:var(--hl);
 transform:scaleX(0);transform-origin:0 50%;animation:mw .45s cubic-bezier(.6,0,.2,1) forwards var(--m)}}
@keyframes mw{{to{{transform:scaleX(1)}}}}
/* big kinetic hook */
.cap.hk{{top:{spec.get('hook_y',470) - (spec['caption_y']-60)}px;animation:hkout .35s ease-in both var(--end)}}
.cap.hk::before{{content:"";position:absolute;left:-80px;right:-80px;top:-140px;bottom:-140px;z-index:-2;background:radial-gradient(ellipse at 50% 50%,rgba(6,4,18,.62),rgba(6,4,18,0) 68%)}}
.hk .ln{{font-size:{spec.get('hook_size',78)}px;font-weight:800;line-height:1.1;letter-spacing:-.02em;text-shadow:0 4px 24px rgba(0,0,0,.75)}}
.hk .w{{animation:hkw .62s cubic-bezier(.2,1.5,.3,1) both var(--d)}}
@keyframes hkw{{from{{opacity:0;transform:translateY(60px) scale(.45);filter:blur(16px)}}to{{opacity:1;transform:none;filter:blur(0)}}}}
@keyframes hkout{{to{{opacity:0;transform:scale(1.18);filter:blur(10px)}}}}
.hk .mk::before{{top:30%;bottom:-2%}}
{EXTRA_CSS}
.end{{position:absolute;inset:0;background:var(--bg);opacity:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;z-index:9;animation:endin .7s ease-out both var(--es)}}
@keyframes endin{{to{{opacity:1}}}}
.end .h{{text-align:center;padding:0 60px;line-height:1.25;font-size:46px;font-weight:600;animation:up .8s ease-out both calc(var(--es) + .3s)}}
.end .ics{{display:flex;gap:70px;margin-bottom:26px}}
.ic{{text-align:center;opacity:0;animation:icin .7s cubic-bezier(.2,.8,.2,1) both calc(var(--es) + .3s + var(--k))}}
@keyframes icin{{from{{opacity:0;transform:translateY(18px) scale(.9)}}to{{opacity:1;transform:none}}}}
.il{{font-size:26px;font-weight:600;color:var(--ink);margin-top:14px}}
.end .s{{font-size:26px;color:var(--muted);font-weight:500;animation:up .8s ease-out both calc(var(--es) + .7s)}}
</style></head><body><div id="page">
<div class="glow"></div>
{full}
{head_html}
<div id="stage">{scene}</div>
<div id="caps">{caps}</div>
{endcard}
</div></body></html>'''
out = os.path.join(ROOT, "html", spec["id"] + ".html")
open(out, "w").write(doc); print(out)
