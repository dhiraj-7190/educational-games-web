#!/usr/bin/env python3
"""Pre-render every narration line with Piper TTS (open source) using the public-domain en_GB "cori" voice.

Usage: npm run voice:build   (expects PIPER_MODEL or /tmp/voices/en_GB-cori-high.onnx)
Writes public/audio/vo/<hash>.mp3 and public/audio/vo/manifest.json. Existing files are reused.
"""
import json
import os
import subprocess
import sys
import tempfile
import wave

from piper import PiperVoice, SynthesisConfig

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "audio", "vo")
MODEL = os.environ.get("PIPER_MODEL", "/tmp/voices/en_GB-cori-high.onnx")


def main() -> None:
    lines = json.load(open(os.path.join(ROOT, "scripts", "out", "lines.json")))
    os.makedirs(OUT, exist_ok=True)
    voice = PiperVoice.load(MODEL)
    cfg = SynthesisConfig(length_scale=1.12, noise_scale=0.6, noise_w_scale=0.8)
    manifest = {}
    made = 0
    for item in lines:
        text, name = item["text"], item["file"]
        dest = os.path.join(OUT, name)
        manifest[text] = name
        if os.path.exists(dest):
            continue
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
            path = tmp.name
        with wave.open(path, "wb") as wf:
            voice.synthesize_wav(text, wf, syn_config=cfg)
        # gentle warmth: slight low-pass, short fade, trim silence, mono 22k mp3
        subprocess.run(
            [
                "ffmpeg", "-v", "error", "-y", "-i", path,
                "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,lowpass=f=9000,afade=t=in:d=0.02,apad=pad_dur=0.08",
                "-ac", "1", "-ar", "22050", "-b:a", "48k", dest,
            ],
            check=True,
        )
        os.unlink(path)
        made += 1
        if made % 50 == 0:
            print(f"  {made} rendered...", flush=True)
    # drop stale files
    keep = set(manifest.values()) | {"manifest.json"}
    for f in os.listdir(OUT):
        if f not in keep:
            os.unlink(os.path.join(OUT, f))
    json.dump(manifest, open(os.path.join(OUT, "manifest.json"), "w"), indent=0)
    print(f"voice: {len(manifest)} lines ({made} new)")


if __name__ == "__main__":
    sys.exit(main())
