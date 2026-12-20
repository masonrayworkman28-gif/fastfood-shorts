#!/usr/bin/env bash
# One-time setup in a fresh container: Python voice packages and the voice model (~350 MB, not in git).
# Needs: python3, node with playwright, ffmpeg and the Inter / JetBrains Mono / Noto Color Emoji fonts
# (all present in the Claude Code cloud image).
set -e
ROOT=$(cd "$(dirname "$0")/.." && pwd)
pip install -q kokoro-onnx soundfile
mkdir -p "$ROOT/models"
U=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
[ -s "$ROOT/models/kokoro.onnx" ] || curl -sSL -o "$ROOT/models/kokoro.onnx" $U/kokoro-v1.0.onnx
[ -s "$ROOT/models/voices.bin" ] || curl -sSL -o "$ROOT/models/voices.bin" $U/voices-v1.0.bin
echo "setup done"
