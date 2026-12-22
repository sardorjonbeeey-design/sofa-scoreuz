import json, os, sys, subprocess, shutil, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import batch_dec as b
import batch_v2 as v2
from mkspec import make, PAL
R = b.R
d = int(sys.argv[1]); tid = json.load(open(os.path.join(os.path.dirname(__file__), "jobs_v2.json")))[str(d)]
D = v2.V2[d]; vid = f"reel2-dec{d}"
ad = f"{R}/assets/{vid}"; os.makedirs(ad, exist_ok=True)
B = f"https://cdn.tempfile.dev/audios/{tid}"
for src, dst in ((f"{tid}.mp3", "voice.mp3"), ("timestamps.json", "timestamps.json")):
    if not os.path.exists(f"{ad}/{dst}") or os.path.getsize(f"{ad}/{dst}") < 100:
        subprocess.run(["curl", "-sf", "-o", f"{ad}/{dst}", f"{B}/{src}"], check=True)
import land
bg = land.PRESETS[D["preset"]]["sky"][0][1]
phr = []
for t, hl in D["ph"]:
    f = " ".join(t.split())
    phr.append((t, f[:14], f[-14:], hl))
hdr = {"arabic": D["ar"], "arabic_highlight": D["arhl"], "translation": D["tr"], "reference": D["ref"], "arabic_size": D["sz"]}
make(vid, "land", bg, hdr, phr, verse_idx=D["vi"], scene_t_idx=D["vi"], scene_t_off=0.0, end="", hl_frac=0.4, end_icons=True,
     extra={"land": D["preset"], "palette": dict(PAL, bg=bg, **b.PALS["light"]), "cap_css": ".ln{text-shadow:0 2px 14px rgba(0,0,0,.6)}", "hook_big": True, "hook_size": D.get("hs", 70), "hook_y": 470})
spec = json.load(open(f"{R}/videos/{vid}.json")); T = spec["duration"]
subprocess.run(["python3", "build_html.py", vid], check=True, stdout=subprocess.DEVNULL, cwd=os.path.dirname(__file__))
out = f"{R}/out/{vid}_1080.mp4"
subprocess.run(["node", "render_html.js", vid, f"{ad}/voice.mp3", str(T), out], check=True, cwd=os.path.dirname(__file__))
os.makedirs(f"{R}/schedule", exist_ok=True)
shutil.copy(out, f"{R}/schedule/v2-reel-dec{d}.mp4")
print("DONE", d, T)
