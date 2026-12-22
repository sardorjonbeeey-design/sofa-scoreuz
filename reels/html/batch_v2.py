# -*- coding: utf-8 -*-
"""Dec 23-25 reels, v2: big kinetic hook at 0s, stronger motion."""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import batch_dec as b
H = "Alloh taolo aytadi:"
V2 = {
23: dict(preset="b_mosque", hs=60, ar="رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِن ذُرِّيَّتِي", arhl="مُقِيمَ", tr="«Ibrohim alayhissalom duosi»", ref="Ibrohim surasi · 14:40", vi=2, sz=34,
  tags="#namoz #duo #oyat #oila #uzbekreels",
  ph=[("Alloh seni\nkuniga besh\nmarta chaqiradi.\nJavob berdingmi?", ["chaqiradi"]), ("Ibrohim alayhissalom, shunday duo qilgan:", None),
      ("«Rabbim, meni namozni toʻkis ado\netuvchi qil, zurriyotimni ham.»", ["namozni"]), ("Namoz — Alloh bilan\ngaplashish payti.", ["gaplashish"]),
      ("Bu duoni oilangiz uchun ham qiling.", ["oilangiz"]), ("Oilangizga yuboring.", ["yuboring"])]),
24: dict(preset="b_couple", hs=64, ar="رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ", arhl="قُرَّةَ", tr="«Alloh taolo bizga shunday duo oʻrgatgan»", ref="Furqon surasi · 25:74", vi=2, sz=36,
  tags="#duo #nikoh #juftlik #halolsevgi #uzbekreels",
  ph=[("Sevgan insoning\nuchun oxirgi\nmarta qachon\nduo qilding?", ["duo"]), ("Alloh taolo bizga shunday\nduo oʻrgatgan:", None),
      ("«Rabbimiz, bizga juftlarimizdan\nva zurriyotlarimizdan\nkoʻz quvonchi ato et.»", ["quvonchi"]),
      ("Bugun kechqurun, juftingiz uchun\nbitta duo qiling.", ["duo"]),
      ("Videoni sevgan insoningizga yuboring.", ["yuboring"])]),
25: dict(preset="b_houses", hs=66, ar="وَلْتَنظُرْ نَفْسٌ مَّا قَدَّمَتْ لِغَدٍ", arhl="قَدَّمَتْ", tr="«Alloh taolo aytadi»", ref="Hashr surasi · 59:18", vi=2, sz=44,
  tags="#oyat #yangiyil #niyat #qalb #uzbekreels",
  ph=[("Yana bir yil\nketdi. Oxirat\nuchun nima\nqilding?", ["Oxirat"]), (H, None),
      ("«Har bir kishi ertangi kun uchun\nnima tayyorlaganiga qarasin.»", ["tayyorlaganiga"]), ("Yil tugayapti, lekin savob yigʻishga\nhali vaqting bor.", ["vaqting"]),
      ("Bugun bitta yaxshi amal tanla va qil.", ["yaxshi"]), ("Yil oxirida eslatma kerak boʻlgan\ninsonga yuboring.", ["yuboring"])]),
}
for d in V2:
    for t, hl in V2[d]["ph"]:
        for w in (hl or []):
            assert w in [x.strip("«».,?!:—") for x in b.flat(t).split()], (d, w)
def tts_text(d): return "\n\n".join(b.flat(t) for t, _ in V2[d]["ph"])
if __name__ == "__main__":
    json.dump({str(d): tts_text(d) for d in V2}, open("/tmp/tts_v2.json", "w"), ensure_ascii=False, indent=1)
    for d in V2: print(d, repr(tts_text(d)))
