import json, os, sys, subprocess
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from make_spec import load_alignment, audio_duration
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAL = {"ink":"#3B352C","muted":"#7A7265","faint":"#A79E90","highlight":"#F2D98B","gold":"#C9A227"}

def make(vid, scene, bg, header, phrases, verse_idx, scene_t_idx, scene_t_off, end, hl_frac=0.62, arabic_size=44, extra=None, end_icons=False):
    d = f"{R}/assets/{vid}/"
    chars, st, en = load_alignment(d + "timestamps.json"); j = "".join(chars)
    dur = audio_duration(d + "voice.mp3")
    caps, cur = [], 0
    for text, a_s, a_e, hl in phrases:
        a = j.find(a_s, cur); assert a >= 0, a_s
        b = j.find(a_e, a) + len(a_e); assert b > a, a_e
        cur = b
        c = {"start": round(st[a], 2), "end": round(en[min(b, len(en)) - 1], 2), "text": text}
        if hl: c["highlight"] = hl
        caps.append(c)
    last = caps[-1] if end_icons else caps.pop()   # final spoken line becomes the end card
    v = caps[verse_idx]
    header["highlight_at"] = round(v["start"] + (v["end"] - v["start"]) * hl_frac, 2)
    header.setdefault("arabic_size", arabic_size); header.setdefault("translation_size", 22); header.setdefault("y", 175)
    spec = {"id": vid, "scene": scene, "scene_t": round(caps[scene_t_idx]["start"] + scene_t_off, 2),
            "duration": round(dur + (2.8 if end_icons else 0.5), 2), "caption_y": 1046, "illustration_box": [110, 320, 610, 820],
            "palette": dict(PAL, bg=bg), "header": header, "captions": caps,
            "end_card": ({"start": round(last["end"] + 0.1, 2), "icons": True, "sub": "@18.sakinat"} if end_icons else {"start": round(last["start"] - 0.1, 2), "headline": end, "sub": "@18.sakinat"})}
    spec.update(extra or {})
    json.dump(spec, open(f"{R}/videos/{vid}.json", "w"), ensure_ascii=False, indent=2)
    print(vid, spec["duration"], spec["scene_t"], spec["header"]["highlight_at"]); [print(" ", c) for c in caps]

VAR = sys.argv[3] if len(sys.argv) > 3 else ""
FIRST = {"cyr": ("Уни", "эсладинг?"), "h": ("Uni ohirgi", "eslading?")}.get(VAR, ("Uni oxirgi", "eslading?"))

if __name__ == "__main__":
    which = sys.argv[1]
    if which == "10":
        make(sys.argv[2] if len(sys.argv)>2 else "10_zikr_v2", "lantern", "#EBE7F0",
             {"arabic": "فَاذْكُرُونِي أَذْكُرْكُمْ", "arabic_highlight": "أَذْكُرْكُمْ",
              "translation": "«Alloh taolo aytdi»", "reference": "Baqara surasi · 2:152"},
             [("Uni oxirgi marta\nqachon eslading?", FIRST[0], FIRST[1], ["eslading?"]),
              ("Alloh taolo aytdi:", "Alloh taolo", "aytdi:", None),
              ("«Meni eslanglar,\nMen sizlarni eslayman.»", "«Meni", "eslayman.»", ["Men"]),
              ("Sen bir soʻz desang —\nU seni eslaydi.", "Sen bir", "eslaydi.", ["eslaydi."]),
              ("Hozir shu yerga yoz:\nSubhanalloh.", "Hozir shu", "Subhanalloh.", ["Subhanalloh."]),
              ("", "Bir doʻstingizga", "yuboring.", None)],
             verse_idx=2, scene_t_idx=3, scene_t_off=0.5, end="Bir doʻstingizga yuboring.")
    elif which == "12":
        make("12_gʻoyibona".replace("ʻ","g") if False else "12_goyibona_duo", "thread", "#EFE8DC",
             {"arabic": "آمِينَ وَلَكَ بِمِثْلٍ", "arabic_highlight": "بِمِثْلٍ",
              "translation": "«Farishta shunday deydi»", "reference": "Hadis · Sahih Muslim"},
             [("Doʻstingga bilintirmasdan\nduo qilganmisan?", "Doʻstingga", "qilganmisan?", ["duo"]),
              ("Paygʻambarimiz aytdilar:", "Paygʻambarimiz", "aytdilar:", None),
              ("«Kim birodari uchun\nyoʻqligida duo qilsa,", "«Kim", "qilsa,", None),
              ("farishta aytadi:\n«Omin, senga ham\nshunday boʻlsin.»", "farishta", "boʻlsin.»", ["Omin"]),
              ("Bir duo —\nikki kishiga.", "Bir duo", "kishiga.", None),
              ("Hozir doʻstingni eslab,\nbitta duo qil.", "Hozir", "duo qil.", None),
              ("Izohda faqat\n«Omin» deb yoz.", "Izohda", "yoz.", ["Omin"]),
              ("", "Doʻstingga yuboring", "yuboring.", None)],
             verse_idx=3, scene_t_idx=3, scene_t_off=0.3, end="Doʻstingga yuboring.", hl_frac=0.3)
    elif which == "13":
        make("13_mehr_rahmat", "candles", "#F1E4DA",
             {"arabic": "وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً", "arabic_highlight": "مَّوَدَّةً",
              "translation": "«Sevgi ham Allohning oyati»", "reference": "Rum surasi · 30:21"},
             [("Sevgi ham\nAllohning oyati.", "Sevgi", "oyati.", ["Allohning"]),
              ("Qurʼonda shunday\ndeyilgan:", "Qurʼonʼda", "deyilgan:", None),
              ("«Allohning oyatlaridan biri —\nsizlar uchun oʻzlaringizdan\njuftlar yaratgani,", "«Allohning", "yaratgani,", None),
              ("ular bilan orom\ntopishingiz uchun,", "ular bilan", "uchun,", ["orom"]),
              ("va oralaringizda muhabbat\nva rahmat paydo qilgani.»", "va oralaringizda", "qilgani.»", ["muhabbat"]),
              ("Yoningizdagi insonga\nboʻlgan mehringiz —\nAllohdan.", "Yoningizdagi insonga boʻlgan", "Allohdan.", ["Allohdan."]),
              ("Hozir oʻsha insonga ayt:", "Hozir", "ayt:", None),
              ("«Sen mening\ntinchligimsan.»", "«Sen", "tinchligimsan.»", ["tinchligimsan"]),
              ("Izohga yurak qoldir.", "Izohga", "qoldir.", None),
              ("", "Yoningizdagi insonga yuboring", "yuboring.", None)],
             verse_idx=4, scene_t_idx=4, scene_t_off=0.0, end="Yoningizdagi insonga yuboring.", hl_frac=0.3)
    elif which == "14":
        make("14_ona_duo", "shade", "#F3EBDD",
             {"arabic": "رَبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا", "arabic_highlight": "ارْحَمْهُمَا",
              "translation": "«Alloh bizga shunday duo oʻrgatgan»", "reference": "Isro surasi · 17:24"},
             [("Onang uchun qachon\nduo qilgansan?", "Onang", "qilgansan?", ["duo"]),
              ("Alloh taolo shunday\nbuyuradi:", "Alloh taolo", "buyuradi:", None),
              ("«Ota-onangga rahm-shafqat\nbilan kamtarlik qanotini\npast tut,", "«Ota-onangga", "past tut,", None),
              ("va ayt: Rabbim, ularni meni\nkichikligimda tarbiyalagandek,\nularga rahm qil.»", "va ayt", "qil.»", ["rahm"]),
              ("Seni ular mehr bilan\nkatta qilishdi.", "Seni ular", "qilishdi.", None)],
             verse_idx=3, scene_t_idx=3, scene_t_off=0.0, end="", hl_frac=0.45,
             extra={"variant": "sapling"}, end_icons=True)
    elif which == "17":
        make("17_yunus_duo", "lantern", "#EBE7F0",
             {"arabic": "لَا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ", "arabic_highlight": "سُبْحَانَكَ",
              "translation": "«Yunus alayhissalom duosi»", "reference": "Anbiyo surasi · 21:87"},
             [("Yunus alayhissalom baliqning\nqornida qoldi.", "Yunus", "qoldi.", ["baliqning"]),
              ("Atrofi zulmat. Yordam\nberadigan hech kim yoʻq.", "Atrofi", "yoʻq.", ["zulmat"]),
              ("Shunda duo qildi:", "Shunda", "qildi:", None),
              ("«Sendan oʻzga iloh yoʻq.\nSen pokdirsan. Men\nzolimlardan boʻldim.»", "«Sendan", "boʻldim.»", ["pokdirsan"]),
              ("Alloh duosini\nijobat qildi.", "Alloh duosini", "qildi.", None),
              ("Zulmatda ham\nduo eshitiladi.", "Zulmatda", "eshitiladi.", None)],
             verse_idx=3, scene_t_idx=3, scene_t_off=0.0, end="", hl_frac=0.45, end_icons=True)
    elif which == "20":
        make("20_juft_duo", "line", "#121212",
             {"arabic": "رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ", "arabic_highlight": "قُرَّةَ أَعْيُنٍ",
              "translation": "«Qurʼondagi duo»", "reference": "Furqon surasi · 25:74", "arabic_size": 34},
             [("Bu duoni juftingizga\nyuboring.", "Bu duoni", "yuboring.", ["juftingizga"]),
              ("Qurʼonda shunday duo bor:", "Qurʼonda", "bor:", None),
              ("«Rabbimiz, bizga juftlarimizdan\nva zurriyotlarimizdan koʻz\nquvonchi ato et.»", "«Rabbimiz", "ato et.»", ["quvonchi"]),
              ("Ya Rabbim, oramizdagi\nmehrni pok va barakali qil.", "Ya Rabbim", "qil.", ["mehrni"]),
              ("Qalbidagi har bir tashvishni\nyengillashtir.", "Qalbidagi", "yengillashtir.", None),
              ("Kamchiliklarimizni sabr bilan\nyop, yaxshiliklarimizni\nshukr bilan koʻpaytir.", "Kamchiliklarimizni", "koʻpaytir.", None),
              ("Bir-birimiz uchun duo\nqilishni nasib et.", "Bir-birimiz", "nasib et.", ["duo"]),
              ("Omin.", "Omin.", "Omin.", None)],
             verse_idx=2, scene_t_idx=2, scene_t_off=0.0, end="", hl_frac=0.3, end_icons=True)
        sp = json.load(open(f"{R}/videos/20_juft_duo.json")); c = sp["captions"]
        sp["palette"] = {"ink":"#EDE9E0","muted":"#A8A296","faint":"#7E786C","highlight":"#6B4A10","gold":"#F5A623","bg":"#121212"}
        sp["cap_css"] = ".mk{color:#F5A623}.mk::before{display:none}"
        sp["line_scenes"] = [{"obj":"table","start":0.0,"amber":c[1]["start"]},{"obj":"couple","start":c[2]["start"]-0.2,"amber":c[2]["end"]-1.5},
                             {"obj":"hearts","start":c[3]["start"]-0.1,"amber":c[3]["start"]+1.5},{"obj":"house","start":c[6]["start"]-0.1,"amber":c[6]["start"]+1.2}]
        json.dump(sp, open(f"{R}/videos/20_juft_duo.json","w"), ensure_ascii=False, indent=2)
    elif which in ("21", "22", "24", "25"):
        EMPTY = {"arabic": "", "translation": "", "reference": ""}
        if which == "21":
            vid = "21_halol_missiya_1"
            ph = [("Halol sevgi missiyasi.\n1-kun.", "Halol", "kun.", ["1-kun"]),
                  ("Bugun sevgan insoningizga\nbitta gap ayting:", "Bugun", "ayting:", None),
                  ("«Siz borligingiz uchun\nAllohga shukr qilaman.»", "«Siz", "qilaman.»", ["shukr"]),
                  ("Ayting. Yozing. Yoki shu videoni\njuftingizga yuboring.", "Ayting.", "yuboring.", ["yuboring"]),
                  ("Ertaga — 2-kun.", "Ertaga", "kun.", None)]
            objs = ["hearts", "table", "couple", "house"]; idx = [0, 1, 2, 4]; nxt = "Ertaga: 2-kun"
        elif which == "24":
            vid = "24_halol_missiya_2"
            ph = [("Halol sevgi missiyasi.\n2-kun.", "Halol", "kun.", ["2-kun"]),
                  ("Bugun sevgan insoningiz uchun\nbitta duo qiling.", "Bugun", "qiling.", ["duo"]),
                  ("Oʻzi bilmasa ham.", "Oʻzi", "ham.", None),
                  ("«Ya Rabbim, sevganimni\nOʻz panohingda asra.»", "«Ya Rabbim", "asra.»", ["panohingda"]),
                  ("Bilmasa ham, duo qilganingizni\nAlloh biladi. Videoni\njuftingizga yuboring.", "Bilmasa", "yuboring.", ["biladi"]),
                  ("Ertaga — 3-kun.", "Ertaga", "missiya.", None)]
            objs = ["hearts", "couple", "table", "house"]; idx = [0, 1, 3, 5]; nxt = "Ertaga: 3-kun"
        elif which == "25":
            vid = "25_halol_missiya_3"
            ph = [("Halol sevgi missiyasi.\n3-kun.", "Halol", "kun.", ["3-kun"]),
                  ("Bugun sevgan insoningiz qilgan\nbitta ishga rahmat ayting.", "Bugun", "ayting.", ["rahmat"]),
                  ("Kichik boʻlsa ham.", "Kichik boʻlsa", "ham.", None),
                  ("«Buni qilganingiz\nuchun rahmat.»", "«Buni", "rahmat.»", ["rahmat"]),
                  ("Kichik rahmatlar katta mehrni\nsaqlaydi. Videoni\njuftingizga yuboring.", "Kichik rahmatlar", "yuboring.", ["mehrni"]),
                  ("Ertaga — 4-kun.", "Ertaga", "kun.", None)]
            objs = ["table", "hearts", "couple", "house"]; idx = [0, 1, 3, 5]; nxt = "Ertaga: 4-kun"
        else:
            vid = "22_ramazon_missiya_1"
            ph = [("Ramazonga tayyorlanish.\n1-kun.", "Ramazonga", "kun.", ["1-kun"]),
                  ("Bu Ramazonda qiladigan\nbitta ishni tanlang.", "Bu Ramazonda", "tanlang.", ["bitta"]),
                  ("Faqat bitta. Masalan:\nhar kuni oila bilan iftor.", "Faqat", "iftor.", ["bitta"]),
                  ("Va shu videoni juftingiz yoki\ndoʻstingizga yuboring —\nbirga bajarish osonroq.", "Va shu", "osonroq.", ["yuboring"]),
                  ("Ertaga — 2-kun.", "Ertaga", "kun.", None)]
            objs = ["house", "table", "hearts", "couple"]; idx = [0, 1, 2, 3]; nxt = "Ertaga: 2-kun"
        make(vid, "line", "#121212", dict(EMPTY), ph, verse_idx=2, scene_t_idx=2, scene_t_off=0.0, end="", end_icons=True)
        sp = json.load(open(f"{R}/videos/{vid}.json")); c = sp["captions"]
        sp["no_header"] = True
        sp["palette"] = {"ink":"#EDE9E0","muted":"#A8A296","faint":"#7E786C","highlight":"#6B4A10","gold":"#F5A623","bg":"#121212"}
        sp["cap_css"] = ".mk{color:#F5A623}.mk::before{display:none}"
        sp["line_scenes"] = [{"obj":o,"start":(0.0 if k == 0 else round(c[i]["start"]-0.15,2)),"amber":round((c[i]["start"] if k == 0 else c[i]["start"]+1.2),2)} for k,(o,i) in enumerate(zip(objs, idx))]
        sp["end_card"]["sub"] = nxt + "  ·  @18.sakinat"
        json.dump(sp, open(f"{R}/videos/{vid}.json","w"), ensure_ascii=False, indent=2)
    elif which == "23":
        make("23_eng_yaxshingiz", "candles", "#F1E4DA",
             {"arabic": "خَيْرُكُمْ خَيْرُكُمْ لِأَهْلِهِ", "arabic_highlight": "لِأَهْلِهِ",
              "translation": "«Paygʻambarimiz alayhissalom aytdilar»", "reference": "Hadis · Tirmidhiy"},
             [("Erkakning yaxshiligi\nnimada oʻlchanadi?", "Erkakning", "oʻlchanadi?", ["yaxshiligi"]),
              ("Paygʻambarimiz aytdilar:", "Paygʻambarimiz", "aytdilar:", None),
              ("«Eng yaxshingiz — oilasiga\neng yaxshi munosabatda\nboʻlganingizdir.", "«Eng yaxshingiz", "boʻlganingizdir.", ["oilasiga"]),
              ("Men esa oilamga eng yaxshi\nmunosabatda boʻlaman.»", "Men esa", "boʻlaman.»", None),
              ("Halol sevgi — yaxshi\nmuomaladan boshlanadi.", "Halol", "boshlanadi.", ["muomaladan"])],
             verse_idx=2, scene_t_idx=2, scene_t_off=0.0, end="", hl_frac=0.3, end_icons=True)
    elif which == "24":
        make("24_libos_duo", "candles", "#F1E4DA",
             {"arabic": "هُنَّ لِبَاسٌ لَّكُمْ وَأَنتُمْ لِبَاسٌ لَّهُنَّ", "arabic_highlight": "لِبَاسٌ",
              "translation": "«Juftingiz — sizning libosingiz»", "reference": "Baqara surasi · 2:187"},
             [("Sevgining yana\nbir taʼrifi.", "Sevgining", "taʼrifi.", ["taʼrifi."]),
              ("Qurʼonda shunday\ndeyilgan:", "Qurʼonda", "deyilgan:", None),
              ("«Ular sizlar uchun libos,\nsizlar ham ular uchun\nlibossizlar.»", "«Ular", "libossizlar.»", ["libos,"]),
              ("Libos — kamchiligingni yopadi,\nsovuqdan asraydi,\ndoim yoningda turadi.", "Libos", "turadi.", ["yopadi,"]),
              ("Juftingiz —\nsizning libosingiz.", "Juftingiz", "libosingiz.", ["libosingiz."]),
              ("Hozir oʻsha insonga ayt:", "Hozir", "ayt:", None),
              ("«Sen mening\nlibosimsan.»", "«Sen", "libosimsan.»", ["libosimsan."]),
              ("Izohga yurak qoldir.", "Izohga", "qoldir.", None),
              ("", "Yoningizdagi insonga yuboring", "yuboring.", None)],
             verse_idx=2, scene_t_idx=2, scene_t_off=0.0, end="Yoningizdagi insonga yuboring.", hl_frac=0.3)
    elif which == "26":
        make("26_halol_sevgi_vada", "boats", "#E6ECF0",
             {"arabic": "سَيَجْعَلُ لَهُمُ الرَّحْمَٰنُ وُدًّا", "arabic_highlight": "وُدًّا",
              "translation": "«Halol yoʻldagilarga Allohning vaʼdasi»", "reference": "Maryam surasi · 19:96"},
             [("Halol sevgi —\nAllohning vaʼdasi.", "Halol sevgi", "vaʼdasi.", ["vaʼdasi"]),
              ("Qurʼonda shunday\ndeyilgan:", "Qurʼonda", "deyilgan:", None),
              ("«Albatta, imon keltirib,\nyaxshi amallar qilganlar uchun", "«Albatta", "uchun", None),
              ("Rahmon muhabbat\npaydo qiladi.»", "Rahmon", "qiladi.»", ["muhabbat"]),
              ("Halol yoʻldagi sevgi —\nAllohdan.", "Halol yoʻldagi", "Allohdan.", ["Allohdan"])],
             verse_idx=3, scene_t_idx=3, scene_t_off=0.0, end="", hl_frac=0.4, end_icons=True)
    elif which == "27":
        make("27_qalblar_bogla", "thread", "#EFE8DC",
             {"arabic": "وَلَٰكِنَّ اللَّهَ أَلَّفَ بَيْنَهُمْ", "arabic_highlight": "أَلَّفَ",
              "translation": "«Qalblarni birlashtiruvchi — Alloh»", "reference": "Anfol surasi · 8:63"},
             [("Ikki qalbni kim\nbogʻlaydi?", "Ikki", "bogʻlaydi?", ["bogʻlaydi"]),
              ("Qurʼonda shunday\ndeyilgan:", "Qurʼonda", "deyilgan:", None),
              ("«Yer yuzidagi hamma narsani\nsarflasangiz ham, ularning\nqalblarini birlashtira olmas edingiz.", "«Yer", "edingiz.", None),
              ("Lekin Alloh ularning oralarini\nbirlashtirdi.»", "Lekin", "birlashtirdi.»", ["Alloh"]),
              ("Hozir oʻsha insonga ayt:", "Hozir", "ayt:", None),
              ("«Sen menga Allohning\nsovgʻasisan.»", "«Sen", "sovgʻasisan.»", ["sovgʻasisan"])],
             verse_idx=3, scene_t_idx=3, scene_t_off=0.3, end="", hl_frac=0.4, end_icons=True)
    elif which == "28":
        make("28_yolgiz_yigi", "lantern", "#EBE7F0",
             {"arabic": "فَإِنِّي قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ", "arabic_highlight": "قَرِيبٌ",
              "translation": "«Alloh taolo aytadi»", "reference": "Baqara surasi · 2:186", "arabic_size": 38},
             [("Kechasi yolgʻiz yigʻlaganingni\nkim eshitadi?", "Kechasi", "eshitadi?", ["eshitadi"]),
              ("Alloh taolo aytadi:", "Alloh taolo", "aytadi:", None),
              ("«Bandalarim Mendan soʻrasa —\nMen yaqinman.", "«Bandalarim", "yaqinman.", ["yaqinman"]),
              ("Duo qilganda\njavob beraman.»", "Duo", "beraman.»", None),
              ("Sen yolgʻiz emassan.", "Sen", "emassan.", ["yolgʻiz"]),
              ("Kimdir hozir yigʻlayotgan\nboʻlishi mumkin. Oyatni\nshu insonga yuboring.", "Kimdir", "yuboring.", ["yuboring"])],
             verse_idx=2, scene_t_idx=2, scene_t_off=0.0, end="", hl_frac=0.4, end_icons=True)
    elif which == "29":
        make("29_tark_etmadi", "window", "#F3EBDD",
             {"arabic": "مَا وَدَّعَكَ رَبُّكَ وَمَا قَلَىٰ", "arabic_highlight": "رَبُّكَ",
              "translation": "«Alloh taolo aytadi»", "reference": "Zuho surasi · 93:3"},
             [("Hamma seni\ntashlab ketdimi?", "Hamma", "ketdimi?", ["tashlab"]),
              ("Qurʼonda shunday\ndeyilgan:", "Qurʼonda", "deyilgan:", None),
              ("«Rabbing seni tark etmadi", "«Rabbing", "etmadi", ["tark"]),
              ("va yomon koʻrmadi.»", "va yomon", "koʻrmadi.»", None),
              ("Hozir yolgʻiz qolgan\ndoʻstingizga yozing:", "Hozir", "yozing:", None),
              ("«Men yoningdaman.»", "«Men", "yoningdaman.»", ["yoningdaman"])],
             verse_idx=2, scene_t_idx=2, scene_t_off=0.0, end="", hl_frac=0.4, end_icons=True)
    elif which == "30":
        make("30_yoqotgan", "door", "#F1E7D8",
             {"arabic": "وَعَسَىٰ أَن تَكْرَهُوا شَيْئًا وَهُوَ خَيْرٌ لَّكُمْ", "arabic_highlight": "خَيْرٌ",
              "translation": "«Alloh taolo aytadi»", "reference": "Baqara surasi · 2:216", "arabic_size": 38},
             [("Yoʻqotgan narsangga\nhali ham yigʻlayapsanmi?", "Yoʻqotgan", "yigʻlayapsanmi?", ["yigʻlayapsanmi"]),
              ("Alloh taolo aytadi:", "Alloh taolo", "aytadi:", None),
              ("«Balki siz yoqtirmagan narsada\nsizlar uchun yaxshilik bordir.", "«Balki", "bordir.", ["yaxshilik"]),
              ("Alloh biladi,\nsiz esa bilmaysiz.»", "Alloh biladi", "bilmaysiz.»", None),
              ("Hozir kimnidir yoʻqotgan\ninsonga yuboring.", "Hozir", "yuboring.", ["yuboring"])],
             verse_idx=2, scene_t_idx=2, scene_t_off=0.0, end="", hl_frac=0.4, end_icons=True)
    elif which == "31":
        make("31_noumid_bolma", "shade", "#EEE6D9",
             {"arabic": "لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ", "arabic_highlight": "رَّحْمَةِ",
              "translation": "«Alloh taolo aytadi»", "reference": "Zumar surasi · 39:53", "arabic_size": 44},
             [("Allohdan umidingni\nuzdingmi?", "Allohdan", "uzdingmi?", ["umidingni"]),
              ("Alloh taolo aytadi:", "Alloh taolo", "aytadi:", None),
              ("«Ey oʻzlariga zulm qilgan\nbandalarim! Allohning rahmatidan\nnoumid boʻlmanglar.»", "«Ey", "boʻlmanglar.»", ["noumid"]),
              ("Hozir umidsiz qolgan\ninsonga yuboring.", "Hozir", "yuboring.", ["yuboring"])],
             verse_idx=2, scene_t_idx=2, scene_t_off=0.0, end="", hl_frac=0.4, end_icons=True)
    elif which == "32":
        import shutil; os.makedirs(f"{R}/assets/32_noumid_night", exist_ok=True)
        for f in ("voice.mp3", "timestamps.json"): shutil.copy(f"{R}/assets/31_noumid_bolma/{f}", f"{R}/assets/32_noumid_night/{f}")
        make("32_noumid_night", "night", "#0B1030",
             {"arabic": "لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ", "arabic_highlight": "رَّحْمَةِ",
              "translation": "«Alloh taolo aytadi»", "reference": "Zumar surasi · 39:53", "arabic_size": 44},
             [("Allohdan umidingni\nuzdingmi?", "Allohdan", "uzdingmi?", ["umidingni"]),
              ("Alloh taolo aytadi:", "Alloh taolo", "aytadi:", None),
              ("«Ey oʻzlariga zulm qilgan\nbandalarim! Allohning rahmatidan\nnoumid boʻlmanglar.»", "«Ey", "boʻlmanglar.»", ["noumid"]),
              ("Hozir umidsiz qolgan\ninsonga yuboring.", "Hozir", "yuboring.", ["yuboring"])],
             verse_idx=2, scene_t_idx=2, scene_t_off=0.0, end="", hl_frac=0.4, end_icons=True,
             extra={"palette": dict(PAL, bg="#0B1030", ink="#F3EBDD", muted="#BDB8CF", faint="#948FA8", highlight="rgba(224,170,60,.5)", gold="#E0AA3C")})
    elif which == "33":
        make("33_sevgini_ayt", "night", "#0B1030",
             {"arabic": "إِذَا أَحَبَّ الرَّجُلُ أَخَاهُ فَلْيُخْبِرْهُ أَنَّهُ يُحِبُّهُ", "arabic_highlight": "فَلْيُخْبِرْهُ",
              "translation": "«Paygʻambarimiz ﷺ aytdilar»", "reference": "Hadis · Abu Dovud", "arabic_size": 38},
             [("Sevgingni oxirgi marta\nqachon aytgansan?", "Sevgingni", "aytgansan?", ["aytgansan?"]),
              ("Koʻp odam sevadi,\nlekin aytmaydi.", "Koʻp odam", "aytmaydi.", None),
              ("Oʻylaydi: oʻzi baribir biladi.", "Oʻylaydi", "biladi.", ["baribir"]),
              ("Paygʻambarimiz ﷺ aytdilar:", "Paygʻambarimiz", "aytdilar:", None),
              ("«Qachon kishi birodarini sevsa,\noʻziga sevishini bildirsin.»", "«Qachon", "bildirsin.»", ["bildirsin"]),
              ("Sevgi aytilganda\nmustahkam boʻladi.", "Sevgi aytilganda", "boʻladi.", ["mustahkam"]),
              ("Hozir ayting:\n«Seni Alloh uchun sevaman.»", "Hozir ayting", "sevaman.»", ["sevaman"]),
              ("Shu videoni sevgan\ninsoningizga yuboring.", "Shu videoni", "yuboring.", ["yuboring"])],
             verse_idx=4, scene_t_idx=4, scene_t_off=0.0, end="", hl_frac=0.4, end_icons=True,
             extra={"palette": dict(PAL, bg="#0B1030", ink="#F3EBDD", muted="#BDB8CF", faint="#948FA8", highlight="rgba(224,170,60,.5)", gold="#E0AA3C")})
    elif which == "35":
        make("35_tavakkul", "lighthouse", "#0A1420",
             {"arabic": "وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ", "arabic_highlight": "حَسْبُهُ",
              "translation": "«Alloh taolo aytadi»", "reference": "Taloq surasi · 65:3", "arabic_size": 42},
             [("Ertangi kundan\nqoʻrqyapsanmi?", "Ertangi", "qoʻrqyapsanmi?", ["qoʻrqyapsanmi"]),
              ("Rizq, kelajak, yolgʻizlik.\nHammasi bir vaqtda ogʻir.", "Rizq", "ogʻir.", None),
              ("Alloh taolo aytadi:", "Alloh taolo", "aytadi:", None),
              ("«Kim Allohga tavakkul qilsa,\nAlloh oʻsha kishiga\nkifoya qiladi.»", "«Kim", "qiladi.»", ["kifoya"]),
              ("Yuking ogʻir boʻlsa ham,\nyolgʻiz emassan.", "Yuking", "emassan.", ["yolgʻiz"]),
              ("Hozir shu oyatni xavotirda\nyurgan insonga yuboring.", "Hozir", "yuboring.", ["yuboring"])],
             verse_idx=3, scene_t_idx=3, scene_t_off=0.0, end="", hl_frac=0.45, end_icons=True,
             extra={"palette": dict(PAL, bg="#0A1420", ink="#EEF4F2", muted="#B5C7C9", faint="#8FA6AA", highlight="rgba(255,214,120,.45)", gold="#FFD678")})
    elif which == "36":
        make("36_sevgan_bilan_birga", "skylanterns", "#0E0B2E",
             {"arabic": "الْمَرْءُ مَعَ مَنْ أَحَبَّ", "arabic_highlight": "مَنْ أَحَبَّ",
              "translation": "«Paygʻambarimiz ﷺ aytdilar»", "reference": "Hadis · Buxoriy, Muslim", "arabic_size": 52},
             [("Sevgan insoningiz bilan\njannatda ham birga boʻlishni\nxohlaysizmi?", "Sevgan insoningiz", "xohlaysizmi?", ["jannatda"]),
              ("Paygʻambarimiz alayhissalom\naytdilar:", "Paygʻambarimiz", "aytdilar:", None),
              ("«Inson sevgan kishisi\nbilan birga boʻladi.»", "«Inson", "boʻladi.»", ["birga"]),
              ("Sahobalar bu soʻzdan\njuda quvonishgan.", "Sahobalar", "quvonishgan.", ["quvonishgan"]),
              ("Sevgingiz Alloh uchun boʻlsin.\nHozir ayting:\n«Seni Alloh uchun sevaman.»", "Sevgingiz", "sevaman.»", ["sevaman"]),
              ("Videoni shu insonga yuboring.", "Videoni", "yuboring.", ["yuboring"])],
             verse_idx=2, scene_t_idx=2, scene_t_off=0.0, end="", hl_frac=0.4, end_icons=True,
             extra={"palette": dict(PAL, bg="#0E0B2E", ink="#F6EEFF", muted="#C9BFE0", faint="#9D93B8", highlight="rgba(255,170,90,.45)", gold="#FFB347")})
    elif which == "15":
        make("15_sabr_jamil", "lantern", "#EBE7F0",
             {"arabic": "فَصَبْرٌ جَمِيلٌ ۖ وَاللَّهُ الْمُسْتَعَانُ", "arabic_highlight": "جَمِيلٌ",
              "translation": "«Yaqub alayhissalom aytdi»", "reference": "Yusuf surasi · 12:18"},
             [("Eng yaqining aldadimi?", "Eng yaqining", "aldadimi?", ["aldadimi?"]),
              ("Yaqub alayhissalom ham\nyaqinlari tomonidan aldangan.", "Yaqub", "aldangan.", None),
              ("Shunday degan:", "Shunday", "degan:", None),
              ("«Goʻzal sabr qilaman.\nSizlar aytayotgan narsaga qarshi\nyordam beradigan zot — Allohdir.»", "«Goʻzal", "Allohdir.»", ["sabr"]),
              ("Alloh yuragingdagi\nogʻriqni biladi.", "Alloh yuragingdagi", "biladi.", None)],
             verse_idx=3, scene_t_idx=3, scene_t_off=0.0, end="", hl_frac=0.45, end_icons=True)
    else:
        make("11_rahmat_v2", "door", "#F1E7D8",
             {"arabic": "لَا تَقْنَطُوا مِنْ رَحْمَةِ اللَّهِ", "arabic_highlight": "رَحْمَةِ",
              "translation": "«Alloh taolo aytdi»", "reference": "Zumar surasi · 39:53"},
             [("Oʻzingni juda yomon\nhis qilyapsanmi?", "Oʻzingni", "qilyapsanmi?", ["yomon"]),
              ("Gunohlaring seni Undan\nuzoqlashtirdi deb oʻylaysanmi?", "Gunohlaring", "oʻylaysanmi?", None),
              ("Alloh taolo aytdi:", "Alloh taolo", "aytdi:", None),
              ("«Allohning rahmatidan\nnoumid boʻlmanglar.»", "«Allohning", "boʻlmanglar.»", ["rahmatidan"]),
              ("Eshik hali ochiq.", "Eshik hali", "ochiq.", ["ochiq."]),
              ("", "Kimdir buni", "Yuboring.", None)],
             verse_idx=3, scene_t_idx=3, scene_t_off=0.0, end="Kimdir buni bugun eshitishi kerak.", hl_frac=0.45)
