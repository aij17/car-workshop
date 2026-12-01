#!/usr/bin/env python3
"""
يولّد ملفات الصوت لشاشات التعلّم من data/learn.json بصوت عربي طبيعي (سعودي).
تحتاج إنترنت مرة واحدة فقط وقت التوليد؛ الملفات تُحفظ داخل المشروع وتعمل بدون إنترنت.

الاستخدام:
    python3 -m venv .venv && .venv/bin/pip install edge-tts
    .venv/bin/python scripts/make_voices.py            # يولّد الناقص فقط
    .venv/bin/python scripts/make_voices.py --force    # يعيد توليد الكل

الملفات: assets/voice/<kind>-<index>.mp3 (الاسم) و assets/voice/animals-<index>-sound.mp3 (صوت الحيوان الكرتوني)
"""
import asyncio
import json
import re
import os
import sys

import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "voice")
NAME_VOICE = "ar-SA-HamedNeural"  # صوت رجالي سعودي طبيعي


def spoken(text):
    """التاء المربوطة في آخر الكلمة تُنطق هاءً واضحة (دجاجة ← دَجاجَهْ) حتى ما تنبلع."""
    return re.sub(r"(?<!ا)ة(?=[\s،؟!.]|$)", "َهْ", text)


async def make(text, path, voice, rate, pitch, keep=False):
    t = text if keep else spoken(text)
    redo = "--force" in sys.argv or ("--fix-ta" in sys.argv and t != text)
    if os.path.exists(path) and not redo:
        return
    await edge_tts.Communicate(t, voice, rate=rate, pitch=pitch).save(path)
    print("✓", os.path.basename(path), text)


async def main():
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(ROOT, "data", "learn.json"), encoding="utf-8") as f:
        learn = json.load(f)
    for kind, data in learn.items():
        for i, it in enumerate(data["items"]):
            await make(it["say"], os.path.join(OUT, f"{kind}-{i}.mp3"), NAME_VOICE, "-10%", "+0Hz", keep=(kind == "adhkar"))
            # سؤال لعبة "وين؟"
            if kind in ("colors", "animals", "vehicles"):
                q = "وين " + " ".join(w if w.startswith("ال") else "ال" + w for w in it["name"].split()) + "؟"
                await make(q, os.path.join(OUT, f"q-{kind}-{i}.mp3"), NAME_VOICE, "-10%", "+0Hz")
    # كلمات تشجيع
    for i, w in enumerate(["أحسنت!", "ممتاز!", "شاطرة!", "برافو عليك!"]):
        await make(w, os.path.join(OUT, f"praise-{i}.mp3"), NAME_VOICE, "-5%", "+0Hz")
    await make("حاولي مرة ثانية", os.path.join(OUT, "tryagain.mp3"), NAME_VOICE, "-10%", "+0Hz")
    await make("صح عليك!", os.path.join(OUT, "correct.mp3"), NAME_VOICE, "-5%", "+0Hz")


asyncio.run(main())
