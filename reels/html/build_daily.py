"""Generic daily reel builder.  usage: python3 build_daily.py <spec.json>
spec.json keys: slug, date (e.g. 'jan02'), job (Poyo TTS task id), preset (land.py b_* scene), hs (hook size 54-66),
sz (arabic size 34-60), ar, arhl, tr, ref, tags (5 hashtags), cap (caption body), series (optional label), ph (list of [text, [highlight words]|null]);
ph[0] = hook, ph[1] = intro, ph[2] = verse (verse index 2).  Output: reels/schedule/daily/reel-<date>.mp4 + caption-reel-<date>.txt"""
import json, os, sys, subprocess, shutil, textwrap, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import batch_dec as b
from mkspec import make
R = b.R; HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(sys.argv[1])); vid = f"daily-{D['slug']}"
ad = f"{R}/assets/{vid}"; os.makedirs(ad, exist_ok=True); tid = D["job"]
for src, dst in ((f"{tid}.mp3", "voice.mp3"), ("timestamps.json", "timestamps.json")):
    if not os.path.exists(f"{ad}/{dst}") or os.path.getsize(f"{ad}/{dst}") < 100:
        subprocess.run(["curl", "-sf", "-o", f"{ad}/{dst}", f"https://cdn.tempfile.dev/audios/{tid}/{src}"], check=True)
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
def rewrap(t, k=27):
    f = " ".join(t.split()); c = max(1, math.ceil(len(f) / k)); w = math.ceil(len(f) / c) + 3
    return "\n".join(textwrap.wrap(f, width=w, break_long_words=False))
phr = []
for i, (t, hl) in enumerate(D["ph"]):
    f = " ".join(t.split())
    if i > 0: t = rewrap(t)
    phr.append((t, f[:14], f[-14:], hl))
hdr = {"y": 242, "arabic": D["ar"], "arabic_highlight": D["arhl"], "translation": D["tr"], "reference": D["ref"], "arabic_size": D["sz"]}
if D.get("series"): hdr["series"] = D["series"]
make(vid, "land", "#F1E4DA", hdr, phr, verse_idx=2, scene_t_idx=2, scene_t_off=0.0, end="", hl_frac=0.4, end_icons=True,
     extra={"land": D["preset"], "cap_css": ".ln{font-size:34px}", "hook_big": True, "hook_size": D["hs"], "hook_y": 560, "caption_y": 858,
            "card": {"x": 155, "y": 378, "w": 410, "h": 410, "s0": 1.36, "fy": 1.0}, "safe": {"left": 65, "width": 520}})
spec = json.load(open(f"{R}/videos/{vid}.json")); T = spec["duration"]
subprocess.run(["python3", "build_html.py", vid], check=True, stdout=subprocess.DEVNULL, cwd=HERE)
out = f"{R}/out/{vid}_1080.mp4"
subprocess.run(["node", "render_html.js", vid, f"{ad}/voice.mp3", str(T), out], check=True, cwd=HERE)
os.makedirs(f"{R}/schedule/daily", exist_ok=True); fn = f"reel-{D['date']}"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", out, "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-maxrate", "1900k", "-bufsize", "3800k", "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", f"{R}/schedule/daily/{fn}.mp4"], check=True)
open(f"{R}/schedule/daily/caption-{fn}.txt", "w").write(D["cap"] + "\n\n" + D["tags"] + "\n")
print("DONE", D["date"], T)
