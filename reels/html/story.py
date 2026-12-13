import html as H, os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import land
def esc(s): return H.escape(s, quote=False).replace("\n", "<br>")
def story_html(preset, layout, d):
    svg, css = land.build(preset, 30, 0)
    ar = f'<div class="ar">{esc(d["arabic"])}</div>' if d.get("arabic") else ""
    if layout == "quote":
        body = f'{ar}<div class="big">{esc(d["text"])}</div><div class="ref">{esc(d.get("ref",""))}</div>'
    elif layout == "question":
        body = f'<div class="q">{esc(d["text"])}</div><div class="sub">{esc(d.get("sub",""))}</div>'
    else:
        body = f'<div class="lab">{esc(d.get("label","Duo"))}</div>{ar}<div class="big">{esc(d["text"])}</div><div class="ref">{esc(d.get("ref",""))}</div>'
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:NN;src:url("../fonts/NotoNaskh-Regular.ttf")}}
@font-face{{font-family:NN;font-weight:600;src:url("../fonts/NotoNaskh-SemiBold.ttf")}}
*{{margin:0;padding:0;box-sizing:border-box}}
html,body{{width:720px;height:1280px;overflow:hidden;background:#000;font-family:Inter,sans-serif;color:#fff}}
@keyframes push{{from{{transform:scale(1)}}to{{transform:scale(1.06)}}}}
.tw{{animation:tw var(--p) ease-in-out infinite alternate var(--o)}}@keyframes tw{{from{{opacity:.15}}to{{opacity:1}}}}
.moon{{animation:mv 14s ease-in-out infinite alternate}}@keyframes mv{{from{{transform:translate(-10px,6px)}}to{{transform:translate(14px,-8px)}}}}
.par1{{animation:p1 30s linear both}}.par2{{animation:p2 30s linear both}}
@keyframes p1{{to{{transform:translateX(-14px)}}}}@keyframes p2{{to{{transform:translateX(-32px)}}}}
{css}
#txt{{position:absolute;left:50px;right:50px;top:300px;bottom:300px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;gap:26px;
 background:rgba(8,6,20,.34);border-radius:34px;padding:50px 40px;backdrop-filter:blur(2px)}}
.ar{{font-family:NN,serif;font-weight:600;font-size:50px;line-height:1.6;direction:rtl;text-shadow:0 2px 10px rgba(0,0,0,.5)}}
.big{{font-size:46px;font-weight:700;line-height:1.28;text-shadow:0 2px 12px rgba(0,0,0,.55)}}
.q{{font-size:62px;font-weight:800;line-height:1.2;text-shadow:0 3px 14px rgba(0,0,0,.6)}}
.sub{{font-size:30px;font-weight:500;opacity:.92;line-height:1.35}}
.ref{{font-size:20px;letter-spacing:.14em;text-transform:uppercase;opacity:.85}}
.lab{{font-size:22px;letter-spacing:.2em;text-transform:uppercase;color:#FFD678;font-weight:700}}
#brand{{position:absolute;left:0;right:0;bottom:120px;text-align:center;font-size:26px;font-weight:600;letter-spacing:.06em;opacity:.9;text-shadow:0 2px 8px rgba(0,0,0,.6)}}
</style></head><body>{svg}<div id="txt">{body}</div><div id="brand">@18.sakinat</div></body></html>'''
if __name__ == "__main__":
    out = sys.argv[1]; items = json.load(open(sys.argv[2]))
    for it in items:
        p = os.path.join(out, it["name"] + ".html")
        open(p, "w").write(story_html(it["preset"], it["layout"], it["data"]))
        print(p)
