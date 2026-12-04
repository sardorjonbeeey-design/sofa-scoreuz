import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAL = {"ink":"#3B352C","muted":"#7A7265","faint":"#A79E90","highlight":"#F2D98B","gold":"#C9A227"}
def save(vid, spec):
    base = {"id": vid, "scene": "none", "scene_t": 0, "caption_y": 1046, "illustration_box": [110,320,610,820],
            "header": {"arabic":"","translation":"","reference":"","highlight_at":0,"arabic_size":44,"translation_size":22,"y":175}}
    base.update(spec); base["palette"] = dict(PAL, bg=spec.pop("bg", "#F3EBDD")) if False else dict(PAL, bg=base.pop("bg", "#F3EBDD"))
    json.dump(base, open(f"{R}/videos/{vid}.json","w"), ensure_ascii=False, indent=2)

# 16 question-only
save("16_savol_shukr", {"bg":"#F3EBDD","no_header":True,"duration":17.0,"caption_y":640,
  "cap_css":".ln{font-size:60px;line-height:1.25}",
  "captions":[{"start":0.4,"end":3.9,"text":"Bugun nechta narsa\nuchun shukr qilding?","highlight":["shukr"]},
              {"start":4.5,"end":6.6,"text":"Nafas olding."},
              {"start":6.9,"end":9.0,"text":"Eshitding."},
              {"start":9.3,"end":11.4,"text":"Koʻrding."}],
  "end_card":{"start":12.0,"headline":"«Agar shukr qilsangiz, albatta, ziyoda qilaman.»","sub":"Ibrohim surasi · 14:7"}})

# 18 three duas
d=[("رَبِّ زِدْنِي عِلْمًا","«Rabbim, ilmimni ziyoda qil.»","Toha surasi · 20:114"),
   ("حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ","«Alloh bizga yetarlidir, U naqadar yaxshi vakildir.»","Oli Imron surasi · 3:173"),
   ("رَبِّ إِنِّي لِمَا أَنزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ","«Rabbim, Sen menga nozil qilgan har bir yaxshilikka muhtojman.»","Qasas surasi · 28:24")]
ts=[(2.6,7.0),(7.2,11.6),(11.8,16.6)]
save("18_uch_duo", {"bg":"#F1E7D8","no_header":False,"duration":20.0,"caption_y":640,
  "cap_css":".ln{font-size:56px;line-height:1.25}",
  "headers":[{"arabic":a,"translation":t,"reference":r,"start":s,"end":e} for (a,t,r),(s,e) in zip(d,ts)],
  "captions":[{"start":0.3,"end":2.3,"text":"3 ta qisqa duo —\nyod oling.","highlight":["duo"]}],
  "end_card":{"start":17.0,"icons":True,"sub":"@18.sakinat"}})

# 19 yengillik (silent, door scene)
save("19_yengillik", {"bg":"#F1E7D8","scene":"door","scene_t":7.6,"duration":19.6,
  "header":{"arabic":"فَإِنَّ مَعَ الْعُسْرِ يُسْرًا","arabic_highlight":"يُسْرًا","translation":"«Alloh taolo aytdi»","reference":"Inshirah surasi · 94:5–6","highlight_at":10.4,"arabic_size":50,"translation_size":22,"y":175},
  "captions":[{"start":0.4,"end":3.4,"text":"Hozir qiyinmi?"},
              {"start":3.8,"end":7.2,"text":"Qurʼonda ikki marta\ntakrorlangan:"},
              {"start":7.6,"end":13.2,"text":"«Albatta, qiyinchilik bilan\nbirga yengillik bor.»","highlight":["yengillik"]},
              {"start":13.7,"end":16.6,"text":"Yengillik uning\nyonida turibdi."}],
  "end_card":{"start":16.9,"icons":True,"sub":"@18.sakinat"}})
