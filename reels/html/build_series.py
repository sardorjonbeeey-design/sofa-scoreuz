import json, os, sys, subprocess, shutil, textwrap, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import batch_dec as b
import batch_series as bs
from mkspec import make, PAL
R = b.R; HERE = os.path.dirname(os.path.abspath(__file__))
n = int(sys.argv[1]); tid = json.load(open(f"{HERE}/jobs_series.json"))[str(n)]
D = bs.SER[n]; vid = f"series-nikoh-{n}"
ad = f"{R}/assets/{vid}"; os.makedirs(ad, exist_ok=True)
B = f"https://cdn.tempfile.dev/audios/{tid}"
for src, dst in ((f"{tid}.mp3", "voice.mp3"), ("timestamps.json", "timestamps.json")):
    if not os.path.exists(f"{ad}/{dst}") or os.path.getsize(f"{ad}/{dst}") < 100:
        subprocess.run(["curl", "-sf", "-o", f"{ad}/{dst}", f"{B}/{src}"], check=True)
def _dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]).decode().strip())
if not os.path.exists(f"{ad}/voice_orig.mp3"):
    shutil.copy(f"{ad}/voice.mp3", f"{ad}/voice_orig.mp3"); shutil.copy(f"{ad}/timestamps.json", f"{ad}/timestamps_orig.json")
    dd = _dur(f"{ad}/voice_orig.mp3")
    if dd > 22.0:
        f = min(1.10, dd / 22.0)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{ad}/voice_orig.mp3", "-filter:a", f"atempo={f:.4f}", f"{ad}/voice.mp3"], check=True)
        ts = json.load(open(f"{ad}/timestamps_orig.json"))
        for blk in ts:
            for k in ("character_start_times_seconds", "character_end_times_seconds"): blk[k] = [round(x / f, 4) for x in blk[k]]
        json.dump(ts, open(f"{ad}/timestamps.json", "w"))
        print("tempo", round(f, 3))
def rewrap(t, k=27):
    f = " ".join(t.split()); c = max(1, math.ceil(len(f) / k)); w = math.ceil(len(f) / c) + 3
    return "\n".join(textwrap.wrap(f, width=w, break_long_words=False))
phr = []
for i, (t, hl) in enumerate(D["ph"]):
    f = " ".join(t.split())
    if i > 0: t = rewrap(t)
    phr.append((t, f[:14], f[-14:], hl))
hdr = {"y": 242, "series": f"NIKOH OYATLARI · {n}/7", "arabic": D["ar"], "arabic_highlight": D["arhl"], "translation": D["tr"], "reference": D["ref"], "arabic_size": D["sz"]}
make(vid, "land", "#F1E4DA", hdr, phr, verse_idx=D["vi"], scene_t_idx=D["vi"], scene_t_off=0.0, end="", hl_frac=0.4, end_icons=True,
     extra={"land": D["preset"], "cap_css": ".ln{font-size:34px}", "hook_big": True, "hook_size": D["hs"], "hook_y": 560, "caption_y": 858,
            "card": {"x": 155, "y": 378, "w": 410, "h": 410, "s0": 1.36, "fy": 1.0}, "safe": {"left": 65, "width": 520}})
spec = json.load(open(f"{R}/videos/{vid}.json")); T = spec["duration"]
subprocess.run(["python3", "build_html.py", vid], check=True, stdout=subprocess.DEVNULL, cwd=HERE)
if os.environ.get("NO_RENDER"): print("HTML", vid); sys.exit(0)
out = f"{R}/out/{vid}_1080.mp4"
subprocess.run(["node", "render_html.js", vid, f"{ad}/voice.mp3", str(T), out], check=True, cwd=HERE)
os.makedirs(f"{R}/schedule/series", exist_ok=True)
fn = f"reel-{D['date']}"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", out, "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-maxrate", "1900k", "-bufsize", "3800k", "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", f"{R}/schedule/series/{fn}.mp4"], check=True)
open(f"{R}/schedule/series/caption-{fn}.txt", "w").write(D["cap"] + "\n\n" + D["tags"] + "\n")
print("DONE", n, T)
