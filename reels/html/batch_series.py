# -*- coding: utf-8 -*-
"""Series 'Nikoh oyatlari' (7 parts), brand look: cream + framed night card, hook at 0s."""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import batch_dec as b
T = "#nikoh #halolsevgi #juftlik #oyat #uzbekreels"
TH = "#nikoh #halolsevgi #juftlik #hadis #uzbekreels"
SER = {
1: dict(date="dec26", preset="b_blossom", hs=60, sz=42, vi=2, ar="هُنَّ لِبَاسٌ لَّكُمْ وَأَنتُمْ لِبَاسٌ لَّهُنَّ", arhl="لِبَاسٌ", tr="«Alloh taolo aytadi»", ref="Baqara surasi · 2:187", tags=T,
  cap="Juftingiz sizning libosingiz ekanini bilarmidingiz? 🤍\n\n«Juftlaringiz sizlar uchun libos, sizlar ham juftlaringiz uchun libosdirsizlar.»\n\nLibos — himoya qiladi, ayblarni yopadi, issiq saqlaydi.\nNikoh — shunday yaqinlik.\nBuni juftingizga yuboring.\n\n📖 Baqara surasi · 2:187",
  ph=[("Juftingiz sizning\nlibosingiz ekanini\nbilarmidingiz?", ["libosingiz"]), ("Qurʼonda shunday deyilgan:", None),
      ("«Juftlaringiz sizlar uchun libos, sizlar ham juftlaringiz uchun libosdirsizlar.»", ["libos,"]),
      ("Libos himoya qiladi, ayblarni yopadi, issiq saqlaydi.", ["himoya"]), ("Nikoh — shunday yaqinlik.", ["yaqinlik."]), ("Bugun juftingizga rahmat ayting. Sizni asragani uchun.", ["rahmat"]), ("Buni juftingizga yuboring.", ["yuboring."])]),
2: dict(date="dec27", preset="b_sea", hs=58, sz=48, vi=2, ar="وَأَخَذْنَ مِنكُم مِّيثَاقًا غَلِيظًا", arhl="مِّيثَاقًا", tr="«Alloh taolo aytadi»", ref="Niso surasi · 4:21", tags=T,
  cap="Nikoh kuni Alloh oldida nima vaʼda berdingiz? 🤍\n\n«Va juftlaringiz sizlardan mustahkam ahd olishgan.»\n\nMustahkam ahd. Bu oddiy shartnoma emas.\nBu — Alloh guvoh boʻlgan vaʼda.\nAhdingizni eslatish uchun juftingizga yuboring.\n\n📖 Niso surasi · 4:21",
  ph=[("Nikoh kuni Alloh\noldida nima vaʼda\nberdingiz?", ["vaʼda"]), ("Qurʼon nikohni shunday atagan:", None),
      ("«Va juftlaringiz sizlardan mustahkam ahd olishgan.»", ["mustahkam"]),
      ("Mustahkam ahd. Bu oddiy shartnoma emas.", ["oddiy"]), ("Bu — Alloh guvoh boʻlgan vaʼda.", ["guvoh"]), ("Qiyin kunda ham shu vaʼdani eslang.", ["eslang."]), ("Ahdingizni eslatish uchun\njuftingizga yuboring.", ["yuboring."])]),
3: dict(date="dec28", preset="b_palms", hs=56, sz=44, vi=2, ar="رَبِّ ابْنِ لِي عِندَكَ بَيْتًا فِي الْجَنَّةِ", arhl="بَيْتًا", tr="«Osiya (Firavnning xotini) duosi»", ref="Tahrim surasi · 66:11", tags=T,
  cap="Zolim erining yonida ham Allohdan jannat soʻragan ayol kim? 🤍\n\n«Rabbim, Oʻz huzuringda, jannatda men uchun bir uy qur.»\n\nEri zolim edi. Lekin yuragi Allohga bogʻliq edi.\nSen yolgʻiz emassan. Bu duoni charchagan insonga yuboring.\n\n📖 Tahrim surasi · 66:11",
  ph=[("Zolim erining\nyonida ham jannat\nsoʻragan ayol kim?", ["jannat"]), ("Firavnning xotini Osiya shunday duo qilgan:", None),
      ("«Rabbim, Oʻz huzuringda, jannatda men uchun bir uy qur.»", ["jannatda"]),
      ("Eri zolim edi. Lekin yuragi Allohga bogʻliq edi.", ["yuragi"]), ("Sen yolgʻiz emassan.", ["yolgʻiz"]), ("Alloh yuragingdagi ogʻriqni biladi.", ["ogʻriqni"]), ("Bu duoni charchagan insonga yuboring.", ["yuboring."])]),
4: dict(date="dec29", preset="b_bench", hs=58, sz=40, vi=2, ar="وَلَهُنَّ مِثْلُ الَّذِي عَلَيْهِنَّ بِالْمَعْرُوفِ", arhl="مِثْلُ", tr="«Alloh taolo aytadi»", ref="Baqara surasi · 2:228", tags=T,
  cap="Er-xotinning haqlari tengmi? 🤍\n\n«Ayollarning ham maʼruf bilan haqlari bor — erkaklarning haqlari qancha boʻlsa, shuncha.»\n\nHaq faqat bir tomonga emas.\nIkkingiz ham bir-biringizga qarzdorsiz — mehr bilan.\nErkingizga yoki xotiningizga yuboring.\n\n📖 Baqara surasi · 2:228",
  ph=[("Er-xotinning\nhaqlari tengmi?", ["tengmi?"]), ("Qurʼonda shunday deyilgan:", None),
      ("«Ayollarning ham maʼruf bilan haqlari bor — erkaklarning haqlari qancha boʻlsa, shuncha.»", ["haqlari"]),
      ("Haq faqat bir tomonga emas.", ["bir"]), ("Mehr bilan berilgan haq — savobdir.", ["savobdir."]), ("Ikkingiz ham bir-biringizga\nqarzdorsiz — mehr bilan.", ["mehr"]), ("Erkingizga yoki xotiningizga yuboring.", ["yuboring."])]),
5: dict(date="dec30", preset="b_reeds", hs=58, sz=31, vi=2, ar="الدُّنْيَا مَتَاعٌ وَخَيْرُ مَتَاعِ الدُّنْيَا الْمَرْأَةُ الصَّالِحَةُ", arhl="الصَّالِحَةُ", tr="«Paygʻambarimiz alayhissalom aytdilar»", ref="Hadis · Muslim", tags=TH,
  cap="Dunyodagi eng yaxshi boylik nima? 🤍\n\n«Dunyo — bir foyda. Dunyo foydalarining eng yaxshisi — solih ayoldir.»\n\nPul ketadi. Mansab ketadi. Tinch uy qoladi.\nShu insonga yuboring: «Sen mening eng katta boylikimsan.»\n\n📖 Hadis · Muslim",
  ph=[("Dunyodagi eng\nyaxshi boylik\nnima?", ["boylik"]), ("Paygʻambarimiz alayhissalom aytdilar:", None),
      ("«Dunyo — bir foyda. Dunyo foydalarining eng yaxshisi — solih ayoldir.»", ["solih"]),
      ("Pul ketadi. Mansab ketadi. Tinch uy qoladi.", ["qoladi."]), ("Solih juftingiz borligini unutmang.", ["unutmang."]), ("Eng boy odam — yonida tinch qalb borlardir.", ["tinch"]), ("Shu insonga yuboring:\n«Sen mening eng katta boylikimsan.»", ["boylikimsan."])]),
6: dict(date="dec31", preset="b_wheat", hs=54, sz=27, vi=2, ar="لَا يَفْرَكْ مُؤْمِنٌ مُؤْمِنَةً إِنْ كَرِهَ مِنْهَا خُلُقًا رَضِيَ مِنْهَا آخَرَ", arhl="خُلُقًا", tr="«Paygʻambarimiz alayhissalom aytdilar»", ref="Hadis · Muslim", tags=TH,
  cap="Juftingizning bitta kamchiligi uchun uni yomon koʻrib qoldingizmi? 🤍\n\n«Moʻmin erkak moʻmina ayolni yomon koʻrmasin. Agar uning bir xulqini yoqtirmasa, boshqa xulqini yoqtiradi.»\n\nMukammal inson yoʻq. Yaxshi tomonlariga qarang.\nBuni juftingizga yuboring.\n\n📖 Hadis · Muslim",
  ph=[("Juftingizning bitta\nkamchiligi uchun yomon\nkoʻrib qoldingizmi?", ["kamchiligi"]), ("Paygʻambarimiz alayhissalom aytdilar:", None),
      ("«Moʻmin erkak moʻmina ayolni yomon koʻrmasin. Agar bir xulqini yoqtirmasa, boshqa xulqini yoqtiradi.»", ["xulqini"]),
      ("Mukammal inson yoʻq. Yaxshi tomonlariga qarang.", ["Yaxshi"]), ("Kamchiligini emas, yaxshiligini eslang.", ["yaxshiligini"]), ("Yaxshi tomonlari koʻp boʻladi, sabr qiling.", ["sabr"]), ("Buni juftingizga yuboring.", ["yuboring."])]),
7: dict(date="jan01", preset="b_pines", hs=58, sz=46, vi=2, ar="وَالصُّلْحُ خَيْرٌ", arhl="الصُّلْحُ", tr="«Alloh taolo aytadi»", ref="Niso surasi · 4:128", tags=T,
  cap="Janjaldan keyin kim birinchi yarashadi? 🤍\n\n«Sulh yaxshidir.»\n\nAlloh er-xotinga yarashishni oʻrgatgan.\nGʻurur emas — yarashuv qalbni tinchlantiradi.\nBirinchi boʻlib salom bering. Videoni juftingizga yuboring.\n\n📖 Niso surasi · 4:128",
  ph=[("Janjaldan keyin\nkim birinchi\nyarashadi?", ["yarashadi?"]), ("Qurʼonda shunday deyilgan:", None),
      ("«Sulh yaxshidir.»", ["Sulh"]),
      ("Alloh er-xotinga yarashishni oʻrgatgan.", ["yarashishni"]), ("Gʻurur emas — yarashuv qalbni tinchlantiradi.", ["yarashuv"]), ("Kechirim — kuchli insonning ishidir.", ["Kechirim"]), ("Yaxshi er-xotin — janjal qilmaydiganlar emas, tez yarashadiganlardir.", ["yarashadiganlardir."]), ("Birinchi boʻlib salom bering.\nVideoni juftingizga yuboring.", ["yuboring."])]),
}
def tts_text(n): return "\n\n".join(b.flat(t) for t, _ in SER[n]["ph"])
if __name__ == "__main__":
    for n in SER:
        for t, hl in SER[n]["ph"]:
            for w in (hl or []):
                assert w.strip("«».,?!:—") in [x.strip("«».,?!:—") for x in b.flat(t).split()], (n, w)
        print(n, len(tts_text(n).split()), "words")
    json.dump({str(n): tts_text(n) for n in SER}, open("/tmp/tts_series.json", "w"), ensure_ascii=False, indent=1)
