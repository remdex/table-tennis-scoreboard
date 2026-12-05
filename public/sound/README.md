# Score Announcement Audio Files

Score announcements use a single consolidated 40-second MP3 audio sprite per language (`44100 Hz`, mono, `64 kbps` CBR so browser seeking via `audio.currentTime` stays frame-accurate):

- `scores.mp3` — English announcements (`en`)
- `scores_lt.mp3` — Lithuanian announcements (`lt`)

## Time Slot Layout (2.000s per slot: 1s speech + 1s silence)

Each clip occupies 1 second followed by 1 second of silence so timer jitter on mobile/iPad Safari never bleeds into the next word. `SoundService.ts` seeks to `slotIndex * 2` seconds and plays for 1 second:

| Offset | Meaning | English (`scores.mp3`) | Lithuanian (`scores_lt.mp3`) |
| --- | --- | --- | --- |
| `0s–1s` (+1s silence) | Score 0 | Zero | Nulis |
| `2s–3s` (+1s silence) | Score 1 | One | Vienas |
| `4s–5s` (+1s silence) | Score 2 | Two | Du |
| `6s–7s` (+1s silence) | Score 3 | Three | Trys |
| `8s–9s` (+1s silence) | Score 4 | Four | Keturi |
| `10s–11s` (+1s silence) | Score 5 | Five | Penki |
| `12s–13s` (+1s silence) | Score 6 | Six | Šeši |
| `14s–15s` (+1s silence) | Score 7 | Seven | Septyni |
| `16s–17s` (+1s silence) | Score 8 | Eight | Aštuoni |
| `18s–19s` (+1s silence) | Score 9 | Nine | Devyni |
| `20s–21s` (+1s silence) | Score 10 | Ten | Dešimt |
| `22s–23s` (+1s silence) | Score 11 | Eleven | Vienuolika |
| `24s–25s` (+1s silence) | Score 12 | Twelve | Dvylika |
| `26s–27s` (+1s silence) | Score 13 | Thirteen | Trylika |
| `28s–29s` (+1s silence) | Score 14 | Fourteen | Keturiolika |
| `30s–31s` (+1s silence) | Score 15 | Fifteen | Penkiolika |
| `32s–33s` (+1s silence) | Score 16 | Sixteen | Šešiolika |
| `34s–35s` (+1s silence) | Score > 16 | Point | Taškas |
| `36s–37s` (+1s silence) | Player 1 wins | Home won | Šeimininkas laimėjo |
| `38s–39s` (+1s silence) | Player 2 wins | Guest won | Svečias laimėjo |

## Regenerating Lithuanian Audio (`generate_lt.py`)

Requires `python3` and `ffmpeg` (`libmp3lame`):

```bash
ELEVEN_API_KEY="your_elevenlabs_api_key" python3 public/sound/generate_lt.py
```

Default ElevenLabs settings in `generate_lt.py` (all overridable via environment variables):
- `VOICE_ID=FJ2AKho02ERpPiChMTcY`
- `MODEL_ID=eleven_v4`
- `LANGUAGE_CODE=lt`
- `STABILITY=0.5`

## Encoding Requirements

When creating or replacing a language audio sprite:
1. Trim leading/trailing silence on each clip, fit speech within `1.000s`, and pad with `1.000s` trailing silence (**exactly `2.000s`** per slot).
2. Concatenate all 20 clips (`40.000s` total) and encode as **CBR** mono MP3:
   ```bash
   ffmpeg -f concat -safe 0 -i concat.txt -ac 1 -ar 44100 -c:a libmp3lame -b:a 64k scores_<lang>.mp3
   ```
   *(Use CBR rather than VBR so `HTMLAudioElement.currentTime` seeks accurately in all browsers.)*
