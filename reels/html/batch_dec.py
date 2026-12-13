# -*- coding: utf-8 -*-
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
H = "Alloh taolo aytadi:"
DAYS = {
14: dict(preset="sabr", ar="إِنَّ اللَّهَ مَعَ الصَّابِرِينَ", arhl="الصَّابِرِينَ", tr="«Alloh taolo aytadi»", ref="Baqara surasi · 2:153", vi=3, sz=46,
  tags="#sabr #oyat #qalb #umid #uzbekreels",
  ph=[("Hamma narsa bir vaqtda\nogʻir boʻlib ketdimi?", ["ogʻir"]), ("Sabr qilish — jim turish emas.\nBu Alloh bilan birga turishdir.", ["birga"]), (H, None),
      ("«Albatta, Alloh sabr qiluvchilar\nbilan birgadir.»", ["birgadir"]), ("Sen bu yoʻlda yolgʻiz emassan.", ["yolgʻiz"]), ("Charchagan insonga yuboring.", ["yuboring"])]),
15: dict(preset="yuk", ar="لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا", arhl="وُسْعَهَا", tr="«Alloh taolo aytadi»", ref="Baqara surasi · 2:286", vi=2, sz=40,
  tags="#oyat #sabr #tavakkul #qalb #uzbekreels",
  ph=[("Yuking ogʻirmi?\nKuching yetmayapdimi?", ["yetmayapdimi"]), (H, None),
      ("«Alloh hech kimga kuchi yetmaydigan\nnarsani yuklamaydi.»", ["yuklamaydi"]), ("Demak, bu yukni koʻtara olasan.\nChunki buni Alloh biladi.", ["koʻtara"]),
      ("Hozir ogʻir damlarda yurgan\ninsonga yuboring.", ["yuboring"])]),
16: dict(preset="kindness", ar="وَعَاشِرُوهُنَّ بِالْمَعْرُوفِ", arhl="بِالْمَعْرُوفِ", tr="«Alloh taolo aytadi»", ref="Niso surasi · 4:19", vi=2, sz=50,
  tags="#sevgi #halolsevgi #oyat #nikoh #uzbekreels",
  ph=[("Sevgi — faqat gap emas.\nSevgi — muomala.", ["muomala"]), ("Alloh taolo er-xotinlarga aytadi:", None),
      ("«Xotinlaringiz bilan\nyaxshi muomalada boʻlinglar.»", ["yaxshi"]), ("Qoʻpol soʻz sevgini sovutadi.\nMehribon soʻz sevgini qaytaradi.", ["Mehribon"]),
      ("Bugun juftingizga yoqimli\nbitta gap ayting.", ["ayting"]), ("Videoni oʻsha insonga yuboring.", ["yuboring"])]),
17: dict(preset="calm", ar="أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ", arhl="تَطْمَئِنُّ", tr="«Alloh taolo aytadi»", ref="Raʼd surasi · 13:28", vi=3, sz=44,
  tags="#oyat #zikr #qalb #tinchlik #uzbekreels",
  ph=[("Nega yuragingda tinchlik yoʻq?", ["tinchlik"]), ("Pul, shuhrat, odamlar —\nhech biri qalbni toʻldirmaydi.", ["qalbni"]), (H, None),
      ("«Bilib qoʻyinglar, qalblar faqat\nAllohni zikr qilish bilan tinchlanadi.»", ["tinchlanadi"]),
      ("Bugun besh daqiqa Alloh bilan\nyolgʻiz qol.", ["yolgʻiz"]), ("Tinchlik izlayotgan insonga yuboring.", ["yuboring"])]),
18: dict(preset="shukr", ar="فَبِأَيِّ آلَاءِ رَبِّكُمَا تُكَذِّبَانِ", arhl="آلَاءِ", tr="«Alloh taolo takror-takror aytadi»", ref="Rahmon surasi · 55:13", vi=3, sz=44,
  tags="#shukr #alhamdulillah #oyat #neʼmat #uzbekreels",
  ph=[("Bugun nechta neʼmat uchun\nshukr qilding?", ["shukr"]), ("Koʻzlaring koʻryapti. Oyoqlaring yuryapti.\nYuraging urib turibdi.", ["urib"]), ("Alloh taolo takror-takror aytadi:", None),
      ("«Endi Rabbingizning qaysi\nneʼmatlarini inkor qilasiz?»", ["neʼmatlarini"]), ("Bugun bitta narsa uchun\nchin dildan shukr ayt.", ["shukr"]),
      ("Shukrni esdan chiqargan\ninsonga yuboring.", ["yuboring"])]),
19: dict(preset="friends", ar="إِنَّمَا الْمُؤْمِنُونَ إِخْوَةٌ", arhl="إِخْوَةٌ", tr="«Alloh taolo aytadi»", ref="Hujurot surasi · 49:10", vi=3, sz=50,
  tags="#doʻst #birodar #oyat #qalb #uzbekreels",
  ph=[("Qaysi doʻstingni oxirgi marta\nchin dildan eslading?", ["eslading"]), ("Doʻst — Alloh bergan\nbir tinch burchak.", ["Doʻst"]), (H, None),
      ("«Albatta, moʻminlar\nbirodarlardir.»", ["birodarlardir"]), ("Bugun bitta doʻstingizga yozing:\n«Sen borligingga shukr qilaman.»", ["shukr"]),
      ("Videoni shu doʻstingizga yuboring.", ["yuboring"])]),
20: dict(preset="yengil", ar="فَإِنَّ مَعَ الْعُسْرِ يُسْرًا", arhl="يُسْرًا", tr="«Alloh taolo aytadi»", ref="Inshirah surasi · 94:5", vi=2, sz=52,
  tags="#oyat #yengillik #sabr #umid #uzbekreels",
  ph=[("Qiyinchilik tugamaydigandek\ntuyuladimi?", ["tugamaydigandek"]), (H, None),
      ("«Albatta, qiyinchilik bilan birga\nyengillik bor.»", ["yengillik"]), ("Alloh buni ikki marta takrorlagan.", ["ikki"]),
      ("Sening yengilliging ham yoʻlda.", ["yoʻlda"]), ("Hozir charchagan insonga yuboring.", ["yuboring"])]),
21: dict(preset="arsh", ar="وَرَجُلَانِ تَحَابَّا فِي اللَّهِ اجْتَمَعَا عَلَيْهِ وَتَفَرَّقَا عَلَيْهِ", arhl="تَحَابَّا", tr="«Paygʻambarimiz ﷺ aytdilar»", ref="Hadis · Buxoriy, Muslim", vi=2, sz=34,
  tags="#sevgi #halolsevgi #hadis #jannat #uzbekreels",
  ph=[("Alloh uchun sevishgan ikki kishi\nqiyomatda qanday boʻladi?", ["qiyomatda"]), ("Paygʻambarimiz alayhissalom aytdilar:", None),
      ("«Alloh uchun bir-birini sevgan ikki kishini\nAlloh Oʻz soyasida soyalantiradi.»", ["soyasida"]), ("Boshqa soya boʻlmagan kunda.", ["soya"]),
      ("Sevgingiz Alloh uchun boʻlsin.", ["Alloh"]), ("Videoni sevgan insoningizga yuboring.", ["yuboring"])]),
22: dict(preset="duo", ar="رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ", arhl="حَسَنَةً", tr="«Paygʻambarimiz koʻp qilgan duo»", ref="Baqara surasi · 2:201", vi=2, sz=32,
  tags="#duo #oyat #dunyo #oxirat #uzbekreels",
  ph=[("Qaysi duo bilan dunyo ham,\noxirat ham yaxshi boʻladi?", ["dunyo"]), ("Paygʻambarimiz koʻp qilgan duo:", None),
      ("«Rabbimiz, bizga dunyoda ham yaxshilik,\noxiratda ham yaxshilik ato et va bizni\ndoʻzax azobidan saqla.»", ["yaxshilik"]), ("Qisqa. Oson yodlanadi.\nHar kuni oʻqing.", ["Qisqa"]),
      ("Hozir yaqiningizga yuboring —\nbirga duo qilinglar.", ["duo"])]),
23: dict(preset="rain", ar="رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِن ذُرِّيَّتِي", arhl="مُقِيمَ", tr="«Ibrohim alayhissalom duosi»", ref="Ibrohim surasi · 14:40", vi=2, sz=42,
  tags="#namoz #duo #oyat #oila #uzbekreels",
  ph=[("Oxirgi marta namozni shoshmasdan\nqachon oʻqiding?", ["shoshmasdan"]), ("Ibrohim alayhissalom shunday duo qilgan:", None),
      ("«Rabbim, meni namozni toʻkis ado\netuvchi qil, zurriyotimni ham.»", ["namozni"]), ("Namoz — Alloh bilan\ngaplashish payti.", ["gaplashish"]),
      ("Bu duoni oilangiz uchun ham qiling.", ["oilangiz"]), ("Oilangizga yuboring.", ["yuboring"])]),
24: dict(preset="autumn", ar="رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ", arhl="قُرَّةَ", tr="«Alloh taolo bizga shunday duo oʻrgatgan»", ref="Furqon surasi · 25:74", vi=3, sz=36,
  tags="#duo #nikoh #juftlik #halolsevgi #uzbekreels",
  ph=[("Juftingiz uchun oxirgi marta\nqachon duo qilgansiz?", ["duo"]), ("Alloh taolo bizga shunday\nduo oʻrgatgan:", None),
      ("«Rabbimiz, bizga juftlarimizdan va\nzurriyotlarimizdan koʻz quvonchi ato et.»", ["quvonchi"]),
      ("Eng katta boylik — yoningizdagi\ninsonning tinch yuragi.", ["tinch"]), ("Bugun kechqurun juftingiz uchun\nbitta duo qiling.", ["duo"]),
      ("Videoni sevgan insoningizga yuboring.", ["yuboring"])]),
25: dict(preset="yearend", ar="وَلْتَنظُرْ نَفْسٌ مَّا قَدَّمَتْ لِغَدٍ", arhl="قَدَّمَتْ", tr="«Alloh taolo aytadi»", ref="Hashr surasi · 59:18", vi=2, sz=46,
  tags="#oyat #yangiyil #niyat #qalb #uzbekreels",
  ph=[("Bu yildan senga nima qoldi?", ["qoldi"]), (H, None),
      ("«Har bir kishi ertangi kun uchun\nnima tayyorlaganiga qarasin.»", ["tayyorlaganiga"]), ("Yil tugayapti. Savob yigʻishga\nhali vaqting bor.", ["vaqting"]),
      ("Bugun bitta yaxshi amal tanla va qil.", ["yaxshi"]), ("Yil oxirida eslatma kerak boʻlgan\ninsonga yuboring.", ["yuboring"])]),
}

EXTRA = {
 14: [(4, ("Kutish ham ibodat.\nAlloh seni koʻrib turibdi.", ["ibodat"]))],
 15: [(4, ("Sen oʻylagandan kuchlisan.\nSabr qilgan har kuning yozilmoqda.", ["kuchlisan"]))],
 16: [(4, ("Oiladagi mehr — katta savob.", ["savob"]))],
 17: [(4, ("Telefonni qoʻy.\nQalbingni tingla.", ["tingla"]))],
 18: [(4, ("Neʼmatlar koʻp — faqat\nsanab koʻrmaymiz.", ["sanab"]))],
 19: [(4, ("Yaxshi doʻst qiyinchilikda\nyoningda turadi.", ["yoningda"]))],
 20: [(4, ("Sabr qilganlar yengillikni\nkoʻrmay qolmaydi.", ["yengillikni"])), (5, ("Alloh seni tashlab qoʻymaydi.", ["tashlab"]))],
 21: [(4, ("Bu oddiy sevgi emas.\nBu ikki qalbning savobli yoʻli.", ["savobli"]))],
 23: [(4, ("Alloh seni kuniga besh marta\nchaqiradi.", ["chaqiradi"]))],
 25: [(4, ("Kichik amal ham Allohning\nhuzurida kattadir.", ["kattadir"]))],
}
for _d, _lst in EXTRA.items():
    for _i, _p in sorted(_lst, key=lambda x: -x[0]): DAYS[_d]["ph"].insert(_i, _p)
flat = lambda t: " ".join(t.split())
def tts_text(d): return "\n\n".join(flat(t) for t, _ in DAYS[d]["ph"])
def name(d): return f"dec{d}"
PALS = {"light": dict(ink="#FFF6EA", muted="#EBDDE2", faint="#CDBDCB", highlight="rgba(255,196,96,.5)", gold="#FFC878")}
if __name__ == "__main__":
    import land
    for d in DAYS:
        for t, hl in DAYS[d]["ph"]:
            for w in (hl or []):
                assert w in [x.strip("«».,?!:—") for x in flat(t).split()], (d, w)
        assert DAYS[d]["preset"] in land.PRESETS
    json.dump({d: tts_text(d) for d in DAYS}, open("/tmp/tts_dec.json", "w"), ensure_ascii=False, indent=1)
    for d in DAYS: print(d, len(tts_text(d).split()))

# ---------------- stories: (morning quote), (question), (evening dua) ----------------
STORIES = {
14: dict(m=("إِنَّنِي مَعَكُمَا أَسْمَعُ وَأَرَى", "«Men sizlar bilan birgaman, eshitib turaman va koʻrib turaman.»", "Toha surasi · 20:46"),
         q=("Bugun kimning yuragini\nquvontirding?", "Javobingizni yozing 🤍"),
         e=("رَبَّنَا لَا تُؤَاخِذْنَا إِن نَّسِينَا أَوْ أَخْطَأْنَا", "«Rabbimiz, unutib yoki adashib qilgan gunohlarimiz uchun bizni jazolama.»", "Baqara surasi · 2:286")),
15: dict(m=("لَا تَحْزَنْ إِنَّ اللَّهَ مَعَنَا", "«Gʻamgin boʻlma, albatta, Alloh biz bilandir.»", "Tavba surasi · 9:40"),
         q=("Hozir qaysi duoing ijobat\nboʻlishini istaysan?", "Ichingda ayt. Biz ham omin deymiz."),
         e=("رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي", "«Rabbim, koʻksimni kengaytir va ishimni yengillashtir.»", "Toha surasi · 20:25–26")),
16: dict(m=("إِنَّ اللَّهَ مَعَ الَّذِينَ اتَّقَوا وَالَّذِينَ هُم مُّحْسِنُونَ", "«Albatta, Alloh taqvo qilganlar va yaxshilik qiluvchilar bilandir.»", "Nahl surasi · 16:128"),
         q=("Sevgan insoningga oxirgi marta\nqachon «rahmat» deding?", "Bugun ayt. Kichik gap — katta mehr."),
         e=("أَنِّي مَسَّنِيَ الضُّرُّ وَأَنتَ أَرْحَمُ الرَّاحِمِينَ", "«Menga zarar yetdi, Sen esa rahm qiluvchilarning eng rahmlisisan.»", "Anbiyo surasi · 21:83")),
17: dict(m=("فَاذْكُرُونِي أَذْكُرْكُمْ", "«Meni eslanglar, Men sizlarni eslayman.»", "Baqara surasi · 2:152"),
         q=("Bugun qalbing nimaga tashna?", "Bir soʻz bilan yoz"),
         e=("رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا", "«Rabbimiz, bizni hidoyat qilganingdan keyin qalblarimizni ogʻdirma.»", "Oli Imron surasi · 3:8")),
18: dict(m=("لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ", "«Agar shukr qilsangiz, albatta, sizga (neʼmatni) ziyoda qilaman.»", "Ibrohim surasi · 14:7"),
         q=("Hayotingdagi eng katta\nneʼmat nima?", "Bitta soʻz bilan yozing"),
         e=("رَبِّ أَوْزِعْنِي أَنْ أَشْكُرَ نِعْمَتَكَ", "«Rabbim, neʼmatingga shukr qilishga menga ilhom ber.»", "Naml surasi · 27:19")),
19: dict(m=("إِنَّ أَكْرَمَكُمْ عِندَ اللَّهِ أَتْقَاكُمْ", "«Albatta, Alloh nazdida eng hurmatlingiz — eng taqvolilaringizdir.»", "Hujurot surasi · 49:13"),
         q=("Eng yaxshi doʻstingga\nshu storyni yubor 🤍", "Unga bugun «rahmat» de"),
         e=("رَبَّنَا اغْفِرْ لَنَا وَلِإِخْوَانِنَا الَّذِينَ سَبَقُونَا بِالْإِيمَانِ", "«Rabbimiz, bizni va bizdan oldin imon keltirgan birodarlarimizni magʻfirat qil.»", "Hashr surasi · 59:10")),
20: dict(m=("ادْعُونِي أَسْتَجِبْ لَكُمْ", "«Menga duo qilinglar, Men sizlarga ijobat qilaman.»", "Gʻofir surasi · 40:60"),
         q=("Qaysi qiyinchilik oxiri\nyengillik boʻldi?", "Hikoyangizni yozing"),
         e=("رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ", "«Rabbimiz, hisob kuni meni, ota-onamni va moʻminlarni magʻfirat qil.»", "Ibrohim surasi · 14:41")),
21: dict(m=("وَالَّذِينَ آمَنُوا أَشَدُّ حُبًّا لِلَّهِ", "«Imon keltirganlar Allohni (hammadan) kuchliroq sevadilar.»", "Baqara surasi · 2:165"),
         q=("Jannatda kim bilan birga\nboʻlishni istaysan?", "Ismini yozma — yuragingda ayt 🤍"),
         e=("رَبَّنَا ظَلَمْنَا أَنفُسَنَا وَإِن لَّمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ", "«Rabbimiz, oʻzimizga zulm qildik. Agar bizni kechirmasang va rahm qilmasang, albatta, ziyon koʻrganlardan boʻlamiz.»", "Aʼrof surasi · 7:23")),
22: dict(m=("أَلَا إِنَّ أَوْلِيَاءَ اللَّهِ لَا خَوْفٌ عَلَيْهِمْ وَلَا هُمْ يَحْزَنُونَ", "«Bilib qoʻyingki, Alloh doʻstlariga hech qanday qoʻrquv yoʻq va ular gʻamgin ham boʻlmaydilar.»", "Yunus surasi · 10:62"),
         q=("Bu yil qaysi duoyingiz\nijobat boʻldi?", "Shukr bilan yozing"),
         e=("رَّبِّ زِدْنِي عِلْمًا", "«Rabbim, ilmimni ziyoda qil.»", "Toha surasi · 20:114")),
23: dict(m=("وَأَقِمِ الصَّلَاةَ لِذِكْرِي", "«Meni eslash uchun namozni ado et.»", "Toha surasi · 20:14"),
         q=("Bugun namozni shoshmay\noʻqidingmi?", "Ochiq ayt: ha yoki yoʻq"),
         e=("رَبِّ اغْفِرْ وَارْحَمْ وَأَنتَ خَيْرُ الرَّاحِمِينَ", "«Rabbim, magʻfirat qil va rahm et. Sen rahm qiluvchilarning eng yaxshisisan.»", "Moʻminun surasi · 23:118")),
24: dict(m=("وَإِذَا مَرِضْتُ فَهُوَ يَشْفِينِ", "«Kasal boʻlsam, Oʻzi menga shifo beradi.»", "Shuaro surasi · 26:80"),
         q=("Juftingga bugun nima\nduo qilding?", "Duo qilishni unutma 🤍"),
         e=("رَبِّ إِنِّي ظَلَمْتُ نَفْسِي فَاغْفِرْ لِي", "«Rabbim, men oʻzimga zulm qildim, meni kechir.»", "Qasas surasi · 28:16")),
25: dict(m=("حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ", "«Alloh bizga yetarlidir, U naqadar yaxshi vakildir.»", "Oli Imron surasi · 3:173"),
         q=("Yangi yilga qanday\nniyat qilding?", "Yaxshi niyat — yarim amal"),
         e=("رَبَّنَا تَقَبَّلْ مِنَّا إِنَّكَ أَنتَ السَّمِيعُ الْعَلِيمُ", "«Rabbimiz, bizdan qabul qil. Albatta, Sen eshituvchi va biluvchisan.»", "Baqara surasi · 2:127")),
}
# story preset rotation: each day's 3 stories use 3 different looks
ORDER = ["sabr","yuk","kindness","calm","shukr","friends","yengil","arsh","duo","rain","autumn","yearend"]
def story_presets(d):
    i = d - 14
    return ORDER[(i + 4) % 12], ORDER[(i + 8) % 12], ORDER[(i + 1) % 12]
