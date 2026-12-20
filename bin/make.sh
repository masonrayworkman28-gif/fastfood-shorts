#!/usr/bin/env bash
# Build one part: voiceover, frames, final video and cover.
# Usage: bin/make.sh parts/ptNN.json [renderer]   (renderer: game | select | full; default from the JSON, else game)
# Output: media/ptNN.mp4, media/ptNN-cover.jpg, build/ptNN/contact.jpg (frames to check by eye)
set -e
ROOT=$(cd "$(dirname "$0")/.." && pwd); P=$(realpath "$1"); NAME=$(basename "$P" .json); B="$ROOT/build/$NAME"
R=${2:-$(python3 -c "import json;d=json.load(open('$P'));print(d.get('renderer','game') if isinstance(d,dict) else 'game')")}
rm -rf "$B"; mkdir -p "$B" "$ROOT/media"
python3 "$ROOT/tts/voice.py" "$P" "$B/voice"
DURS="$B/voice-durs.json" node "$ROOT/renderers/$R.js" "$P" "$B/frames"
ffmpeg -v error -y -framerate 30 -i "$B/frames/f%05d.jpg" -i "$B/voice.wav" -c:v libx264 -preset medium -crf 20 \
  -pix_fmt yuv420p -c:a aac -b:a 160k -shortest -movflags +faststart "$ROOT/media/$NAME.mp4"
cp "$B/frames/f00000.jpg" "$ROOT/media/$NAME-cover.jpg"
N=$(ls "$B/frames" | wc -l); pick=""; for q in 0 15 30 45 60 75 90 98; do pick="$pick -i $B/frames/$(printf 'f%05d.jpg' $((N*q/100)))"; done
ffmpeg -v error -y $pick -filter_complex "hstack=8,scale=2400:-1" "$B/contact.jpg"
ffprobe -v error -show_entries format=duration,size -of compact "$ROOT/media/$NAME.mp4"
