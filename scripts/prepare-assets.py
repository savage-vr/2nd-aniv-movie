#!/usr/bin/env python3
"""Build render-ready assets + JSON from data/site-data.json (scraped from savage-vrc.club).

  python3 scripts/prepare-assets.py

- public/photos/NN.jpg : gallery picks, cover-cropped to 1920x1080 (GLSL texture input)
- public/flyers/*.jpg  : flyers at 480x640
- src/data/photos.json, events.json, flyers.json
"""
import json, os, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
site = json.load(open(os.path.join(ROOT, "data/site-data.json"), encoding="utf-8"))

# Order = order on screen. Landscape shots only (16:9 cover crop).
PICKS = [
    "VRChat_2025-01-22_23-55-28.766_1920x1080.png",   # SAVAGE screen
    "VRChat_2025-01-22_23-04-06.240_1920x1080.png",   # SAVAGE banners
    "VRChat_2025-04-23_23-48-18.239_1920x1080.png",   # sakura group
    "VRChat_2025-04-23_23-04-09.170_2560x1440.png",
    "VRChat_2025-05-21_22-28-57.684_1920x1080.webp",  # lightning floor
    "x_2026993541491363876_1.jpg",
    "x_2027047137306169649_2.jpg",
    "x_2038249355636064718_1.jpg",
    "x_2064724754628792478_4.jpg",
    "x_2064737007381987797_2.jpg",
    "x_2075199292013510802_1.jpg",
    "x_2108500867859337256_3.jpg",
    "x_2064726307502715354_1.jpg",                    # lands on the final count and holds
]

def run(*a):
    subprocess.run(a, check=True)

slides = {s["filename"]: s for s in site["slides"]}
photos = []
for i, name in enumerate(PICKS):
    s = slides[name]
    out = f"photos/{i:02d}.jpg"
    run("ffmpeg", "-v", "error", "-y", "-i", os.path.join(ROOT, "public/slide", name),
        "-vf", "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080",
        "-q:v", "3", os.path.join(ROOT, "public", out))
    photos.append({"src": out, "credit": (s.get("credit") or {}).get("author"), "source": name})

flyers = []
for f in sorted({e["flyer"] for e in site["events"] if e.get("flyer")}):
    base = os.path.basename(f)
    out = f"flyers/{base}"
    run("ffmpeg", "-v", "error", "-y", "-i", os.path.join(ROOT, "public/flyer", base),
        "-vf", "scale=480:640:force_original_aspect_ratio=increase,crop=480:640",
        "-q:v", "4", os.path.join(ROOT, "public", out))
    flyers.append(out)

events = [{"name": e["name"], "date": e["eventDate"], "cast": e["cast"]} for e in site["events"]]
count = {}
for e in events:
    for c in e["cast"]:
        count[c["name"]] = count.get(c["name"], 0) + 1
artists = [n for n, _ in sorted(count.items(), key=lambda x: (-x[1], x[0]))]

def dump(name, obj):
    with open(os.path.join(ROOT, "src/data", name), "w", encoding="utf-8") as fp:
        json.dump(obj, fp, ensure_ascii=False, indent=1)

dump("photos.json", photos)
dump("flyers.json", flyers)
dump("events.json", {"events": events, "artists": artists})
print(len(photos), "photos /", len(flyers), "flyers /", len(events), "events /", len(artists), "artists")
