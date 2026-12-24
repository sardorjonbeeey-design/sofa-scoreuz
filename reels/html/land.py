"""Parametrised full-bleed animated landscapes (720x1280 SVG + CSS) for reels and stories."""
import random, math

def ridge(rr, y, amp, n=7, jag=False):
    xs = [i * 720 / n for i in range(n + 1)]
    ys = [y + rr.uniform(-amp, amp) for _ in xs]
    if jag:
        pts = " L".join(f"{x:.0f},{yy:.0f}" for x, yy in zip(xs, ys))
        return f"M-260,1290 L-260,{ys[0]:.0f} L{pts} L980,{ys[-1]:.0f} L980,1290Z"
    d = f"M-260,1290 L-260,{ys[0]:.0f} L0,{ys[0]:.0f} "
    for i in range(1, len(xs)):
        cx = (xs[i - 1] + xs[i]) / 2
        d += f"Q{xs[i-1]:.0f},{ys[i-1]:.0f} {cx:.0f},{(ys[i-1]+ys[i])/2:.0f} "
    d += f"T720,{ys[-1]:.0f} L980,{ys[-1]:.0f} L980,1290Z"
    return d

def pine(x, base, h, col):
    s = ""
    for k in range(4):
        w = h * (0.5 - k * 0.09); y0 = base - h * (0.18 + k * 0.2); y1 = y0 - h * 0.34
        s += f'<path d="M{x-w:.0f},{y0:.0f} L{x:.0f},{y1:.0f} L{x+w:.0f},{y0:.0f}Z" fill="{col}"/>'
    return s + f'<rect x="{x-4}" y="{base-h*0.18:.0f}" width="8" height="{h*0.18:.0f}" fill="{col}"/>'

def palm(x, base, h, col, lean=18):
    top = (x + lean, base - h)
    s = f'<path d="M{x},{base} Q{x+lean*0.2:.0f},{base-h*0.5:.0f} {top[0]},{top[1]}" stroke="{col}" stroke-width="9" fill="none" stroke-linecap="round"/>'
    for a in (-160, -125, -90, -55, -20, 15, 200):
        r = math.radians(a); ex, ey = top[0] + math.cos(r) * 78, top[1] + math.sin(r) * 50 + 22
        s += f'<path d="M{top[0]},{top[1]} Q{(top[0]+ex)/2:.0f},{top[1]-34} {ex:.0f},{ey:.0f}" stroke="{col}" stroke-width="5" fill="none" stroke-linecap="round"/>'
    return s

def figure_pair(cx, base, sc, col, sit=False):
    g = f'<g transform="translate({cx} {base}) scale({sc}) translate(-360 -1031)" fill="{col}">'
    g += '<circle cx="338" cy="952" r="13"/><path d="M319,972 Q338,960 357,972 L361,1031 L315,1031Z"/>'
    g += '<circle cx="390" cy="958" r="12"/><path d="M372,1031 L360,1031 L371,974 Q390,962 409,974 L420,1031Z"/>'
    g += '<path d="M376,946 Q390,938 404,950 L404,962 Q390,952 376,962Z"/></g>'
    return g

def mosque_sil(col, wins="#F2B84B", rr=None):
    rr = rr or random.Random(3)
    s = f'<g fill="{col}"><rect x="86" y="1232" width="290" height="60"/><path d="M126,1232 A74,74 0 0 1 274,1232Z"/><rect x="199" y="1136" width="3" height="24"/>'
    s += '<rect x="330" y="1150" width="18" height="140"/><path d="M325,1150 L339,1112 L353,1150Z"/><rect x="52" y="1176" width="15" height="116"/><path d="M48,1176 L59,1146 L70,1176Z"/>'
    s += '<path d="M452,1244 A56,56 0 0 1 564,1244Z"/><rect x="440" y="1244" width="140" height="46"/><rect x="610" y="1226" width="110" height="64"/><rect x="0" y="1236" width="46" height="56"/></g>'
    for x, y in [(120,1250),(160,1250),(200,1250),(240,1250),(480,1262),(520,1262),(640,1236),(668,1236),(640,1262),(668,1262)]:
        s += f'<rect class="tw" x="{x}" y="{y}" width="9" height="13" rx="2" fill="{wins}" style="--p:{rr.uniform(2,5):.1f}s;--o:-{rr.uniform(0,4):.1f}s"/>'
    return s

def houses(col, wins="#F2B84B", rr=None):
    rr = rr or random.Random(4); s = ""
    for x, w, h in [(10,150,110),(190,120,140),(340,170,100),(540,160,125)]:
        y = 1280 - h
        s += f'<path d="M{x},1290 V{y+30} L{x+w/2},{y-18} L{x+w},{y+30} V1290Z" fill="{col}"/>'
        for k in range(2):
            s += f'<rect class="tw" x="{x+w*(0.2+0.4*k):.0f}" y="{y+50}" width="18" height="24" rx="3" fill="{wins}" style="--p:{rr.uniform(2,5):.1f}s;--o:-{rr.uniform(0,4):.1f}s"/>'
    return s

PRESETS = {
 "b_mosque": dict(sky=[(0,"#0B1020"),(.45,"#1B2442"),(.8,"#33365B"),(.96,"#4B4769")], body=("moon",470,880,50,"#F6DFA6"),
   hills=[(1070,16,"#242C4C",False),(1135,14,"#181E3A",False),(1195,10,"#10152B",False)], fg="mosque", fgcol="#0A0E1F", part="dust", partcol="#F6D58E", stars=150, starsy=1010),
 "b_couple": dict(sky=[(0,"#0D1222"),(.5,"#212A49"),(.84,"#55485F"),(.97,"#A87F68")], body=("moon",520,830,44,"#F6DFA6"),
   hills=[(1080,18,"#2A3050",False),(1140,14,"#1B2040",False),(1200,10,"#11152C",False)], fg="treepair", fgcol="#0A0E1F", part="fireflies", partcol="#FFD98A", stars=130, starsy=1010),
 "b_houses": dict(sky=[(0,"#080D1B"),(.5,"#161F3B"),(.88,"#2B2E52")], body=("moon",250,800,38,"#F2E6C0"),
   hills=[(1090,16,"#222A49",False),(1150,12,"#151A33",False)], fg="houses", fgcol="#0A0E1F", part="starfall", partcol="#FFF3D0", stars=190, starsy=1040, starrot=True),
 "b_blossom": dict(sky=[(0,"#0E1226"),(.5,"#2A2347"),(.85,"#5A3A5E")], body=("moon",470,760,46,"#F6DFA6"),
   hills=[(1050,20,"#2D2850",False),(1120,18,"#1E1B3C",False)], fg="blossom", fgcol="#14102A", part="petals", partcol="#FFC7D6", birds=False, stars=120, starsy=900),
 "b_sea": dict(sky=[(0,"#0A1124"),(.55,"#17284A"),(.9,"#2F4468")], body=("moon",360,620,52,"#F6DFA6"),
   hills=[], fg="sea", fgcol="#1B3558", part="none", partcol="", birds=False, water=880, stars=110, starsy=760),
 "b_palms": dict(sky=[(0,"#0B1020"),(.5,"#2A2E5A"),(.8,"#7A4A6E"),(.95,"#E0A15E")], body=("moon",520,520,40,"#F6DFA6"),
   hills=[(1010,20,"#4A2E55",False),(1090,22,"#2A1A3C",False),(1170,18,"#150E26",False)], fg="palms", fgcol="#0B0A1A", part="fireflies", partcol="#FFE69A", birds=False, stars=120, starsy=800),
 "b_bench": dict(sky=[(0,"#0A1020"),(.6,"#1C2A4A"),(1,"#3A4468")], body=("moon",230,520,44,"#F6DFA6"),
   hills=[(1090,20,"#18213C",False)], fg="bench", fgcol="#0A0F1C", part="dust", partcol="#F6D58E", birds=False, stars=120, starsy=900),
 "b_reeds": dict(sky=[(0,"#070D1C"),(.5,"#0F2A3A"),(.85,"#1E4A58")], body=("moon",400,430,60,"#F6DFA6"),
   hills=[(900,30,"#0B2230",False)], fg="reeds", fgcol="#04101A", part="fireflies", partcol="#E8F59A", birds=False, water=900, stars=100, starsy=800),
 "b_wheat": dict(sky=[(0,"#0C1124"),(.55,"#26335A"),(.9,"#6B5A6E")], body=("moon",500,700,48,"#F6DFA6"),
   hills=[(1000,20,"#3A3350",False),(1090,22,"#2A2440",False)], fg="wheat", fgcol="#4A3516", part="dust", partcol="#F6D58E", birds=False, stars=110, starsy=900),
 "b_pines": dict(sky=[(0,"#0A1122"),(.5,"#1F3050"),(.85,"#44587E")], body=("moon",180,420,40,"#F6DFA6"),
   hills=[(820,70,"#2E4066",True),(940,60,"#1F2D4C",True),(1060,50,"#141E38",True)], fg="pines", fgcol="#0A1020", part="snow", partcol="#FFFFFF", birds=False, stars=100, starsy=760),
 "sabr": dict(sky=[(0,"#2A1744"),(.45,"#A23D5A"),(.7,"#F08A4B"),(.88,"#FFC873")], body=("sun",360,880,95,"#FFE6A8"),
   hills=[(1010,22,"#8A3552",False),(1090,26,"#4C2250",False),(1170,20,"#24122E",False)], fg="palms", fgcol="#150A1C", part="dust", partcol="#FFD79A", birds=True),
 "yuk": dict(sky=[(0,"#16243F"),(.4,"#4C6C93"),(.7,"#C3D3E6"),(.9,"#FBE7D0")], body=("sun",470,700,70,"#FFF3DA"),
   hills=[(820,70,"#8FA6C4",True),(940,60,"#5D7599",True),(1060,50,"#34496C",True)], fg="pines", fgcol="#101B30", part="snow", partcol="#FFFFFF", birds=False),
 "kindness": dict(sky=[(0,"#6A3D6E"),(.4,"#D879A0"),(.75,"#FFC2B8"),(1,"#FFE6D4")], body=("sun",540,520,80,"#FFF1E0"),
   hills=[(1040,24,"#C86A8C",False),(1120,24,"#8E3F66",False)], fg="blossom", fgcol="#2C1428", part="petals", partcol="#FFC7D6", birds=False),
 "calm": dict(stars=90, sky=[(0,"#06101C"),(.5,"#12303F"),(.8,"#235563")], body=("moon",360,480,120,"#F3EBD0"),
   hills=[(900,30,"#0C2230",False)], fg="reeds", fgcol="#04101A", part="fireflies", partcol="#E8F59A", birds=False, water=900),
 "shukr": dict(sky=[(0,"#C9622E"),(.35,"#F2A33E"),(.7,"#FFD98A"),(1,"#FFF1C9")], body=("sun",250,560,110,"#FFF8DD"),
   hills=[(1000,20,"#C48A2C",False),(1090,22,"#8A5A1C",False)], fg="wheat", fgcol="#5B3A10", part="dust", partcol="#FFFFFF", birds=True),
 "friends": dict(stars=70, sky=[(0,"#0D1626"),(.6,"#243556"),(1,"#4A4A6E")], body=("none",0,0,0,""),
   hills=[(1090,20,"#1A2440",False)], fg="bench", fgcol="#0A0F1C", part="snow", partcol="#FFFFFF", birds=False),
 "yengil": dict(sky=[(0,"#2D2A5E"),(.35,"#C0558A"),(.6,"#FF9C6E"),(.8,"#FFD9A0")], body=("sun",360,870,90,"#FFF0C4"),
   hills=[], fg="sea", fgcol="#1E3A5A", part="none", partcol="", birds=True, water=880),
 "arsh": dict(stars=90, sky=[(0,"#120B30"),(.5,"#3A2460"),(.8,"#7A4478"),(1,"#2B1A46")], body=("moon",530,360,70,"#FFF1D0"),
   hills=[(1060,22,"#241440",False)], fg="treepair", fgcol="#0E0720", part="fireflies", partcol="#FFE69A", birds=False),
 "duo": dict(sky=[(0,"#02030E"),(.5,"#0B1236"),(.85,"#27285A"),(1,"#4B3868")], body=("none",0,0,0,""),
   hills=[(1010,60,"#080C1E",True),(1110,40,"#04060F",True)], fg="none", fgcol="#04060F", part="starfall", partcol="#FFFFFF", birds=False, stars=160),
 "rain": dict(sky=[(0,"#1C2433"),(.5,"#3A4658"),(.85,"#6C7284")], body=("none",0,0,0,""),
   hills=[(1100,18,"#2A3142",False)], fg="mosque", fgcol="#0B0F1A", part="rain", partcol="#C8D6E8", birds=False),
 "autumn": dict(sky=[(0,"#4A1E2E"),(.4,"#C4502C"),(.72,"#F49A3C"),(.92,"#FFD27A")], body=("sun",360,840,100,"#FFE9A6"),
   hills=[(1030,24,"#7A2E22",False),(1110,24,"#3E1418",False)], fg="trunks", fgcol="#1E0A0C", part="leaves", partcol="#E2672B", birds=False),
 "yearend": dict(sky=[(0,"#04101C"),(.5,"#0C2A3C"),(.85,"#16405A")], body=("none",0,0,0,""),
   hills=[(1130,18,"#0D2433",False)], fg="houses", fgcol="#07131E", part="snow", partcol="#FFFFFF", birds=False, aurora=True, stars=70),
}

def build(name, dur, T, seed=1):
    P = PRESETS[name]; rr = random.Random(seed + hash(name) % 97 if False else seed)
    rr = random.Random(sum(map(ord, name)))
    stops = "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in P["sky"])
    s = [f'<svg class="fb" viewBox="0 0 720 1280" width="720" height="1280" xmlns="http://www.w3.org/2000/svg" style="position:absolute;left:0;top:0">',
         f'<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1">{stops}</linearGradient>'
         '<radialGradient id="bg"><stop offset="0" stop-color="#FFF2C0" stop-opacity=".8"/><stop offset="1" stop-color="#FFF2C0" stop-opacity="0"/></radialGradient>'
         '<radialGradient id="lg2"><stop offset="0" stop-color="#FFD27A" stop-opacity=".7"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient>'
         '<linearGradient id="wt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".18"/><stop offset="1" stop-color="#000000" stop-opacity=".35"/></linearGradient>'
         '<linearGradient id="au" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5CFFB0" stop-opacity="0"/><stop offset=".5" stop-color="#5CFFB0" stop-opacity=".55"/><stop offset="1" stop-color="#7A6CFF" stop-opacity="0"/></linearGradient></defs>',
         '<rect width="720" height="1280" fill="url(#sk)"/>']
    nstar = P.get("stars", 0)
    if P.get("starrot"): s.append(f'<g class="srot" style="transform-origin:640px 1120px">')
    for _ in range(nstar):
        s.append(f'<circle class="tw" cx="{rr.uniform(-60,780):.0f}" cy="{rr.uniform(8,P.get("starsy",820)):.0f}" r="{rr.choice([1.1,1.6,2.2])}" fill="#F7F1DC" style="--p:{rr.uniform(1.6,4):.2f}s;--o:-{rr.uniform(0,6):.2f}s"/>')
    if P.get("starrot"): s.append('</g>')
    if P.get("aurora"):
        for k, (x, w) in enumerate([(60, 300), (260, 380), (150, 260)]):
            s.append(f'<g class="au" style="--p:{9+k*3}s;--o:-{k*2}s"><path d="M{x},120 Q{x+w*0.4:.0f},260 {x+w},120 L{x+w},720 Q{x+w*0.5:.0f},640 {x},720Z" fill="url(#au)"/></g>')
    kind, bx, by, br, bc = P["body"]
    if kind != "none":
        s.append(f'<g class="moon"><circle class="mg" cx="{bx}" cy="{by}" r="{br*3.2:.0f}" fill="url(#bg)"/>')
        if kind == "moon": s.append(f'<circle cx="{bx}" cy="{by}" r="{br}" fill="{bc}"/><circle cx="{bx-br*0.3:.0f}" cy="{by-br*0.2:.0f}" r="{br*0.18:.0f}" fill="#E4D9B6" opacity=".6"/><circle cx="{bx+br*0.32:.0f}" cy="{by+br*0.28:.0f}" r="{br*0.12:.0f}" fill="#E4D9B6" opacity=".5"/>')
        else: s.append(f'<circle cx="{bx}" cy="{by}" r="{br}" fill="{bc}"/>')
        s.append('</g>')
    if kind != "none":
        rays = "".join(f'<path d="M{bx},{by} L{bx+dx1},-200 L{bx+dx2},-200Z" fill="#FFF0C4" opacity=".08"/>' for dx1, dx2 in [(-700,-520),(-380,-250),(-90,60),(230,380),(520,720)])
        s.append(f'<g class="rays" style="transform-origin:{bx}px {by}px">{rays}</g>')
    for k, (cy, cw, ch, p, o, op) in enumerate([(210,260,46,34,0,.22),(340,340,56,46,-18,.16),(120,220,38,28,-9,.2),(470,300,50,58,-33,.12)]):
        s.append(f'<g transform="translate(0,{cy})"><g class="cld" style="--p:{p}s;--o:{o}s"><ellipse cx="0" cy="0" rx="{cw/2}" ry="{ch/2}" fill="#fff" opacity="{op}"/><ellipse cx="{cw*0.22:.0f}" cy="-{ch*0.35:.0f}" rx="{cw*0.3:.0f}" ry="{ch*0.6:.0f}" fill="#fff" opacity="{op}"/><ellipse cx="-{cw*0.25:.0f}" cy="-{ch*0.2:.0f}" rx="{cw*0.26:.0f}" ry="{ch*0.5:.0f}" fill="#fff" opacity="{op}"/></g></g>')
    if P.get("birds"):
        for y, p, o in [(260,26,4),(340,34,18),(210,40,28)]:
            s.append(f'<g transform="translate(0,{y})"><g class="bd" style="--p:{p}s;--o:-{o}s"><path d="M0,0 q9,-10 18,0 q9,-10 18,0" stroke="#2A1530" stroke-width="3" fill="none" stroke-linecap="round"/></g></g>')
    hl = P["hills"]
    for i, (y, amp, col, jag) in enumerate(hl):
        s.append(f'<g class="{"par1" if i%2==0 else "par2"}"><path d="{ridge(rr, y, amp, 7, jag)}" fill="{col}"/></g>')
    wy = P.get("water")
    if wy:
        wcol = P["fgcol"] if P["fg"] == "sea" else "#0A1E2C"
        s.append(f'<rect y="{wy}" width="720" height="{1290-wy}" fill="{wcol}"/><rect y="{wy}" width="720" height="{1290-wy}" fill="url(#wt)"/>')
        for _ in range(26):
            s.append(f'<ellipse class="lt" cx="{rr.randint(20,700)}" cy="{rr.randint(wy+14,1250)}" rx="{rr.randint(18,70)}" ry="2.2" fill="{bc if kind!="none" else "#fff"}" opacity=".4" style="--p:{rr.uniform(3,7):.1f}s;--o:-{rr.uniform(0,6):.1f}s"/>')
        if kind != "none":
            s.append(f'<ellipse class="lt" cx="{bx}" cy="{wy+120}" rx="{br*0.8:.0f}" ry="90" fill="{bc}" opacity=".28" style="--p:4s;--o:0s"/>')
    fg, fc = P["fg"], P["fgcol"]
    if fg == "palms": s.append('<g class="par2">' + palm(110,1200,420,fc,30) + palm(600,1210,360,fc,-24) + palm(330,1230,250,fc,14) + f'</g><path d="{ridge(rr,1215,10,6)}" fill="{fc}"/>')
    elif fg == "pines": s.append('<g class="par2">' + "".join(pine(x, 1230, h, fc) for x, h in [(60,360),(180,260),(560,330),(660,280),(380,200)]) + f'</g><path d="{ridge(rr,1235,8,6)}" fill="{fc}"/>')
    elif fg == "blossom":
        s.append(f'<path d="M-10,1280 L-10,1140 Q150,1100 190,420 L215,420 Q200,1060 280,1140 L300,1280Z" fill="{fc}"/><path d="M200,500 Q330,420 470,360 M205,640 Q340,600 520,560 M196,780 Q120,700 20,670" stroke="{fc}" stroke-width="13" fill="none" stroke-linecap="round"/>')
        for _ in range(70):
            x, y = rr.choice([(rr.uniform(150,560), rr.uniform(300,640)), (rr.uniform(0,230), rr.uniform(610,780))])
            s.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{rr.uniform(14,28):.0f}" fill="{rr.choice(["#FFA8C0","#FFC2D4","#F77FA3"])}" opacity=".9"/>')
        s.append(f'<path d="{ridge(rr,1230,8,6)}" fill="{fc}"/>')
    elif fg == "reeds":
        for i in range(34):
            x = rr.uniform(-10, 730); h = rr.uniform(160, 420)
            s.append(f'<g style="transform-origin:{x:.0f}px 1290px" class="sway" ><path d="M{x:.0f},1290 Q{x+rr.uniform(-18,18):.0f},{1290-h/2:.0f} {x+rr.uniform(-26,26):.0f},{1290-h:.0f}" stroke="{fc}" stroke-width="{rr.uniform(3,6):.1f}" fill="none" style="--p:{rr.uniform(3,6):.1f}s"/></g>')
    elif fg == "wheat":
        for i in range(60):
            x = rr.uniform(-10, 730); h = rr.uniform(220, 460)
            s.append(f'<g class="sway" style="transform-origin:{x:.0f}px 1290px;--p:{rr.uniform(2.5,5):.1f}s"><path d="M{x:.0f},1290 Q{x:.0f},{1290-h*0.6:.0f} {x+14:.0f},{1290-h:.0f}" stroke="{fc}" stroke-width="3.5" fill="none"/><ellipse cx="{x+14:.0f}" cy="{1290-h-16:.0f}" rx="6" ry="20" fill="#E8B84A" transform="rotate(8 {x+14:.0f} {1290-h:.0f})"/></g>')
    elif fg == "bench":
        s.append(f'<path d="{ridge(rr,1090,10,6)}" fill="{fc}"/><rect x="170" y="1056" width="300" height="12" fill="{fc}"/><rect x="170" y="1010" width="300" height="10" fill="{fc}"/><rect x="186" y="1068" width="10" height="42" fill="{fc}"/><rect x="444" y="1068" width="10" height="42" fill="{fc}"/><rect x="186" y="1010" width="10" height="46" fill="{fc}"/><rect x="444" y="1010" width="10" height="46" fill="{fc}"/>')
        s.append(figure_pair(320, 1070, 0.55, fc))
        s.append(f'<rect x="590" y="620" width="10" height="480" fill="{fc}"/><rect x="560" y="610" width="70" height="16" rx="6" fill="{fc}"/><circle class="mg" cx="595" cy="640" r="150" fill="url(#lg2)"/><circle cx="595" cy="638" r="11" fill="#FFE9A8"/>')
    elif fg == "sea":
        for k, (y, c, p, a) in enumerate([(960,"#274C73",9,18),(1040,"#1E3A5A",7,22),(1130,"#162C46",5.5,26)]):
            s.append(f'<g class="wv" style="--p:{p}s"><path d="M-200,{y} q60,-{a} 120,0 t120,0 t120,0 t120,0 t120,0 t120,0 t120,0 t120,0 t120,0 t120,0 V1290 H-200Z" fill="{c}"/></g>')
    elif fg == "treepair":
        s.append(f'<path d="M-10,1290 L-10,1090 Q60,1080 120,1060 L120,1290Z" fill="{fc}"/><path d="M380,1280 Q350,1100 330,760 L372,760 Q382,1000 440,1280Z" fill="{fc}"/>')
        for cx, cy, r in [(350,640,150),(260,720,110),(450,700,120),(360,560,110),(300,610,100),(430,600,100)]: s.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fc}"/>')
        s.append(figure_pair(402, 1090, 0.62, "#060312"))
    elif fg == "mosque": s.append('<g class="par2">' + mosque_sil(fc, "#F2B84B", rr) + '</g>')
    elif fg == "trunks":
        for x, w in [(-20,70),(130,48),(560,60),(690,80),(380,34)]: s.append(f'<rect x="{x}" y="380" width="{w}" height="920" fill="{fc}"/>')
        s.append(f'<path d="{ridge(rr,1235,8,6)}" fill="{fc}"/>')
    elif fg == "houses": s.append('<g class="par2">' + houses(fc, "#F6C35A", rr) + '</g>')
    # particles
    pt, pc = P["part"], P["partcol"]
    def fall(n, shape, dur, drift, size):
        o = ""
        for _ in range(n):
            x = rr.uniform(0, 720)
            o += f'<g transform="translate({x:.0f},0)"><g class="pa" style="--p:{rr.uniform(*dur):.1f}s;--o:-{rr.uniform(0,16):.1f}s;--dx:{rr.uniform(*drift):.0f}px">{shape(rr.uniform(*size))}</g></g>'
        return o
    if pt == "snow": s.append(fall(130, lambda r: f'<circle r="{r:.1f}" fill="{pc}" opacity=".9"/>', (5,9), (-60,60), (2,5.5)))
    elif pt == "petals": s.append(fall(60, lambda r: f'<ellipse rx="{r*3.4:.1f}" ry="{r*2:.1f}" fill="{pc}" opacity=".92"/>', (5,9), (90,220), (2.4,4.6)))
    elif pt == "leaves": s.append(fall(56, lambda r: f'<path d="M0,0 q{r*3:.0f},-{r*2:.0f} {r*6:.0f},0 q-{r*3:.0f},{r*2:.0f} -{r*6:.0f},0z" fill="{rr.choice([pc,"#F2A33E","#B5391F"])}"/>', (5,9), (-180,180), (2.4,4.2)))
    elif pt == "rain": s.append(f'<g>{"".join(f"""<line class="rn2" x1="{x}" y1="-60" x2="{x-14}" y2="-10" style="--p:{rr.uniform(.7,1.2):.2f}s;--o:-{rr.uniform(0,1.2):.2f}s"/>""" for x in range(-20,760,11))}</g>')
    elif pt == "starfall": pass
    elif pt in ("fireflies", "dust"):
        for _ in range(42 if pt == "fireflies" else 76):
            s.append(f'<circle class="ff" cx="{rr.uniform(20,700):.0f}" cy="{rr.uniform(700,1180):.0f}" r="{rr.uniform(2,4.2) if pt=="fireflies" else rr.uniform(1.2,2.4):.1f}" fill="{pc}" style="--p:{rr.uniform(3.4,6.5):.1f}s;--o:-{rr.uniform(0,10):.1f}s;--dy:{rr.uniform(-260,-110):.0f}px;--dx:{rr.uniform(-90,90):.0f}px"/>')
    if pt == "starfall":
        for k in range(5):
            s.append(f'<g transform="translate(0,0)"><g class="ss2" style="--p:{rr.uniform(6,10):.1f}s;--o:-{rr.uniform(0,9):.1f}s;--x:{rr.randint(380,720)}px;--y:{rr.randint(60,340)}px"><line x1="0" y1="0" x2="110" y2="-48" stroke="#FFF6DC" stroke-width="2.6" stroke-linecap="round"/><circle r="3" fill="#fff"/></g></g>')
    s.append('</svg>')
    s.insert(0, '<div class="cam2" style="position:absolute;left:0;top:0;width:720px;height:1280px">'); s.append('</div>')
    k1 = max(min(1.5 / dur * 100, 40), 1)
    css = f"""
.glow{{display:none}}
.fb{{transform-origin:50% 86%;animation:dolly {dur}s linear both}}
@keyframes dolly{{0%{{transform:scale(1.32) translateY(22px)}}{k1:.2f}%{{transform:scale(1.04) translateY(0)}}100%{{transform:scale(1.13) translateY(-12px)}}}}
.srot{{animation:srt {dur}s linear both}}
@keyframes srt{{from{{transform:rotate(0deg)}}to{{transform:rotate(-22deg)}}}}
.cam2{{animation:drift 6s ease-in-out infinite alternate}}
@keyframes drift{{from{{transform:translateX(-9px) rotate(-.3deg)}}to{{transform:translateX(9px) rotate(.3deg)}}}}
.rays{{animation:rayr 9s ease-in-out infinite alternate}}
@keyframes rayr{{from{{transform:rotate(-5deg)}}to{{transform:rotate(7deg)}}}}
.cld{{animation:cldm var(--p) linear infinite var(--o)}}
@keyframes cldm{{from{{transform:translateX(-380px)}}to{{transform:translateX(1100px)}}}}
.moon{{animation:rise {dur}s ease-out both}}
@keyframes rise{{from{{transform:translateY(60px)}}to{{transform:translateY(-34px)}}}}
.par1{{animation:p1 {dur}s ease-in-out both}} .par2{{animation:p2 {dur}s ease-in-out both}}
@keyframes p1{{from{{transform:translateX(30px)}}to{{transform:translateX(-30px)}}}}
@keyframes p2{{from{{transform:translateX(70px)}}to{{transform:translateX(-70px)}}}}
.mg{{animation:mgi 1.8s ease both {T}s;opacity:.4}}
@keyframes mgi{{from{{opacity:.4}}to{{opacity:1}}}}
.pa{{opacity:0;animation:pfall var(--p) linear infinite var(--o)}}
@keyframes pfall{{0%{{transform:translate(0,-30px);opacity:0}}8%{{opacity:.95}}92%{{opacity:.9}}100%{{transform:translate(var(--dx),1320px);opacity:0}}}}
.ff{{opacity:0;animation:ffl var(--p) ease-in-out infinite var(--o)}}
@keyframes ffl{{0%{{transform:translate(0,0);opacity:0}}30%{{opacity:.95}}70%{{opacity:.7}}100%{{transform:translate(var(--dx),var(--dy));opacity:0}}}}
.sway{{animation:swy var(--p,4s) ease-in-out infinite alternate}}
@keyframes swy{{from{{transform:rotate(-4.2deg)}}to{{transform:rotate(4.6deg)}}}}
.au{{animation:aur var(--p) ease-in-out infinite alternate var(--o)}}
@keyframes aur{{from{{opacity:.35;transform:translateX(-30px)}}to{{opacity:1;transform:translateX(34px)}}}}
.wv{{animation:wvm var(--p) ease-in-out infinite alternate}}
@keyframes wvm{{from{{transform:translateX(0)}}to{{transform:translateX(-120px)}}}}
.lt{{animation:ltf var(--p) ease-in-out infinite alternate var(--o)}}
@keyframes ltf{{from{{opacity:.15}}to{{opacity:.6}}}}
.rn2{{stroke:#C8D6E8;stroke-width:1.5;opacity:.5;animation:rnf var(--p) linear infinite var(--o)}}
@keyframes rnf{{from{{transform:translate(0,0)}}to{{transform:translate(-120px,1340px)}}}}
.ss2{{opacity:0;animation:ssh2 var(--p) linear infinite var(--o)}}
@keyframes ssh2{{0%{{transform:translate(var(--x),var(--y));opacity:0}}3%{{opacity:1}}12%{{transform:translate(calc(var(--x) - 380px),calc(var(--y) + 190px));opacity:0}}100%{{opacity:0}}}}
.bd{{animation:bd var(--p) linear infinite var(--o)}}
@keyframes bd{{from{{transform:translateX(-80px)}}to{{transform:translateX(800px)}}}}
"""
    return "".join(s), css
