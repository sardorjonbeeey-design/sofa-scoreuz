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
bg = "#F1E4DA"
import textwrap, math
def rewrap(t, n=27):
    f = " ".join(t.split()); k = max(1, math.ceil(len(f) / n)); w = math.ceil(len(f) / k) + 3
    return "\n".join(textwrap.wrap(f, width=w, break_long_words=False))
phr = []
for i, (t, hl) in enumerate(D["ph"]):
    f = " ".join(t.split())
    if i > 0: t = rewrap(t)
    phr.append((t, f[:14], f[-14:], hl))
hdr = {"y": 255, "arabic": D["ar"], "arabic_highlight": D["arhl"], "translation": D["tr"], "reference": D["ref"], "arabic_size": D["sz"]}
make(vid, "land", bg, hdr, phr, verse_idx=D["vi"], scene_t_idx=D["vi"], scene_t_off=0.0, end="", hl_frac=0.4, end_icons=True,
     extra={"land": D["preset"], "cap_css": ".ln{font-size:34px}", "hook_big": True, "hook_size": D.get("hs", 70), "hook_y": 560, "caption_y": 860, "card": {"x": 140, "y": 340, "w": 440, "h": 440, "s0": 1.36, "fy": 1.0}, "safe": {"left": 65, "width": 520}})
spec = json.load(open(f"{R}/videos/{vid}.json")); T = spec["duration"]
subprocess.run(["python3", "build_html.py", vid], check=True, stdout=subprocess.DEVNULL, cwd=os.path.dirname(__file__))
out = f"{R}/out/{vid}_1080.mp4"
subprocess.run(["node", "render_html.js", vid, f"{ad}/voice.mp3", str(T), out], check=True, cwd=os.path.dirname(__file__))
os.makedirs(f"{R}/schedule", exist_ok=True)
shutil.copy(out, f"{R}/schedule/v2-reel-dec{d}.mp4")
print("DONE", d, T)
