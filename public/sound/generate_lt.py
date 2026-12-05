#!/usr/bin/env python3
"""
Generate public/sound/scores_lt.mp3 (20 x 2.000s mono 64kbps CBR MP3 audio sprite:
1s speech + 1s trailing silence per slot = 40.00s total) using ElevenLabs TTS API.

Usage:
  ELEVEN_API_KEY="sk_..." python3 public/sound/generate_lt.py
  # Optional overrides:
  VOICE_ID="FJ2AKho02ERpPiChMTcY" MODEL_ID="eleven_v4" ELEVEN_API_KEY="sk_..." python3 public/sound/generate_lt.py
"""
import json
import os
import re
import subprocess
import sys
import tempfile
import urllib.request
from pathlib import Path

VOICE_ID = os.environ.get("VOICE_ID", "FJ2AKho02ERpPiChMTcY")
MODEL_ID = os.environ.get("MODEL_ID", "eleven_v4")
LANGUAGE_CODE = os.environ.get("LANGUAGE_CODE", "lt")
STABILITY = float(os.environ.get("STABILITY", "0.5"))
TARGET_LUFS = float(os.environ.get("TARGET_LUFS", "-16.9"))
TARGET_TP = float(os.environ.get("TARGET_TP", "-0.5"))
TARGET_LRA = float(os.environ.get("TARGET_LRA", "7.0"))
OUT_MP3 = Path(__file__).resolve().parent / "scores_lt.mp3"

PHRASES = [
    "Nulis",
    "Vienas",
    "Du",
    "Trys",
    "Keturi",
    "Penki",
    "Šeši",
    "Septyni",
    "Aštuoni",
    "Devyni",
    "Dešimt",
    "Vienuolika",
    "Dvylika",
    "Trylika",
    "Keturiolika",
    "Penkiolika",
    "Šešiolika",
    "Taškas",
    "Šeimininkas laimėjo",
    "Svečias laimėjo",
]


def normalize_and_encode(concat_wav: str, out_mp3: Path) -> None:
    """Two-pass EBU R128 loudness normalization + 64kbps mono CBR MP3 encode."""
    pass1 = subprocess.check_output(
        [
            "ffmpeg", "-hide_banner",
            "-i", concat_wav,
            "-af", f"loudnorm=I={TARGET_LUFS}:TP={TARGET_TP}:LRA={TARGET_LRA}:print_format=json",
            "-f", "null", "-",
        ],
        stderr=subprocess.STDOUT,
        text=True,
    )
    match = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", pass1, re.S)
    if not match:
        raise RuntimeError(f"Failed to parse loudnorm stats:\n{pass1}")
    stats = json.loads(match.group(0))
    print(
        f"Loudness normalize: {stats['input_i']} LUFS (TP {stats['input_tp']} dBFS) "
        f"-> {TARGET_LUFS:.1f} LUFS (TP {TARGET_TP:.1f} dBFS)"
    )

    loudnorm_filter = (
        f"loudnorm=I={TARGET_LUFS}:TP={TARGET_TP}:LRA={TARGET_LRA}:linear=true:"
        f"measured_I={stats['input_i']}:measured_TP={stats['input_tp']}:"
        f"measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}:"
        f"offset={stats['target_offset']},"
        "aresample=44100"
    )
    subprocess.run(
        [
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
            "-i", concat_wav,
            "-af", loudnorm_filter,
            "-ac", "1", "-ar", "44100",
            "-c:a", "libmp3lame", "-b:a", "64k",
            str(out_mp3),
        ],
        check=True,
    )


def main() -> None:
    api_key = os.environ.get("ELEVEN_API_KEY")
    if not api_key:
        print("Error: set ELEVEN_API_KEY environment variable first.", file=sys.stderr)
        sys.exit(1)

    with tempfile.TemporaryDirectory(prefix="tt_tts_lt_") as work_dir:
        slot_wavs = []

        for idx, text in enumerate(PHRASES):
            raw_mp3 = os.path.join(work_dir, f"raw_{idx:02d}.mp3")
            trimmed_wav = os.path.join(work_dir, f"trim_{idx:02d}.wav")
            slot_wav = os.path.join(work_dir, f"slot_{idx:02d}.wav")

            req = urllib.request.Request(
                f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE_ID}?output_format=mp3_44100_128",
                data=json.dumps(
                    {
                        "text": text,
                        "model_id": MODEL_ID,
                        "language_code": LANGUAGE_CODE,
                        "voice_settings": {"stability": STABILITY},
                    }
                ).encode("utf-8"),
                headers={
                    "xi-api-key": api_key,
                    "Content-Type": "application/json",
                    "Accept": "audio/mpeg",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=45) as resp:
                with open(raw_mp3, "wb") as f:
                    f.write(resp.read())

            subprocess.run(
                [
                    "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                    "-i", raw_mp3,
                    "-ac", "1", "-ar", "44100",
                    "-af",
                    "silenceremove=start_periods=1:start_threshold=-40dB:detection=peak,"
                    "areverse,"
                    "silenceremove=start_periods=1:start_threshold=-40dB:detection=peak,"
                    "areverse",
                    trimmed_wav,
                ],
                check=True,
            )

            dur_str = (
                subprocess.check_output(
                    [
                        "ffprobe", "-v", "error",
                        "-show_entries", "format=duration",
                        "-of", "default=noprint_wrappers=1:nokey=1",
                        trimmed_wav,
                    ]
                )
                .decode()
                .strip()
            )
            dur = float(dur_str) if dur_str else 0.5

            filters = []
            if dur > 0.92:
                tempo = min(1.8, dur / 0.90)
                filters.append(f"atempo={tempo:.4f}")
            filters.extend(
                [
                    "adelay=20:all=1",
                    "apad=whole_dur=1.0",
                    "atrim=0:1.0",
                    "apad=whole_dur=2.0",
                    "atrim=0:2.0",
                    "asetpts=PTS-STARTPTS",
                ]
            )

            subprocess.run(
                [
                    "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                    "-i", trimmed_wav,
                    "-ac", "1", "-ar", "44100",
                    "-af", ",".join(filters),
                    slot_wav,
                ],
                check=True,
            )
            slot_wavs.append(slot_wav)
            print(f"[{idx:02d}] {text:22s} trimmed={dur:.3f}s -> 2.000s slot (1s + 1s silence)")

        concat_list = os.path.join(work_dir, "concat.txt")
        with open(concat_list, "w", encoding="utf-8") as f:
            for p in slot_wavs:
                f.write(f"file '{p}'\n")

        concat_wav = os.path.join(work_dir, "concat.wav")
        subprocess.run(
            [
                "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                "-f", "concat", "-safe", "0", "-i", concat_list,
                "-ac", "1", "-ar", "44100",
                concat_wav,
            ],
            check=True,
        )
        normalize_and_encode(concat_wav, OUT_MP3)
        print(f"Saved: {OUT_MP3}")


if __name__ == "__main__":
    main()
