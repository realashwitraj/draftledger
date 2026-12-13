#!/usr/bin/env bash
# Regression check: bad API keys must give clear, provider-named errors, and auto mode
# must report every failing provider. Sends fake keys to the real provider APIs (needs network).
# Runs on a throwaway copy of the app, so your .data and keys are never touched.
set -euo pipefail -m
ROOT=$(cd "$(dirname "$0")/.." && pwd)
TMP=$(mktemp -d)
PORT=${PORT:-3999}
B="http://localhost:$PORT"
rsync -a --exclude node_modules --exclude .next --exclude .data --exclude .git \
  --exclude exports --exclude '.env*' "$ROOT/" "$TMP/"
ln -s "$ROOT/node_modules" "$TMP/node_modules"
(cd "$TMP" && exec env -u GEMINI_API_KEY -u OPENROUTER_API_KEY -u OPENAI_API_KEY \
  -u ANTHROPIC_API_KEY ./node_modules/.bin/next dev -p "$PORT" >"$TMP/dev.log" 2>&1) &
PID=$!
trap 'kill -- -$PID 2>/dev/null || true; rm -rf "$TMP"' EXIT
for _ in $(seq 60); do curl -sf -o /dev/null "$B/api/settings" && break; sleep 1; done

GEMINI='"geminiApiKey":"AIzaFAKEFAKEFAKEFAKEFAKEFAKEFAKEFAKE123"'
OPENROUTER='"openrouterApiKey":"sk-or-v1-fakefakefake"'
FAILS=0
put() {
  curl -sf -X PUT "$B/api/settings" -H 'Content-Type: application/json' \
    -d '{"clearGeminiKey":true,"clearOpenrouterKey":true,"clearOpenaiKey":true,"clearAnthropicKey":true}' >/dev/null
  curl -sf -X PUT "$B/api/settings" -H 'Content-Type: application/json' -d "{$1}" >/dev/null
}
generate() {
  curl -s -X POST "$B/api/generate" -H 'Content-Type: application/json' \
    -d '{"topic":"Pricing pages for B2B SaaS","take":"Most pricing pages hide the number buyers need."}'
}
expect() { # name, output, required substrings...
  local name=$1 out=$2; shift 2
  for want in "$@"; do
    if [[ $out != *"$want"* ]]; then
      echo "FAIL $name: missing '$want' in: ${out:0:300}"; FAILS=$((FAILS + 1)); return
    fi
  done
  echo "ok   $name"
}

put "\"preferredAiProvider\":\"gemini\",$GEMINI"
expect "gemini bad key" "$(generate)" "Gemini rejected the API key"
put "\"preferredAiProvider\":\"openrouter\",$OPENROUTER"
expect "openrouter bad key" "$(generate)" "OpenRouter rejected the API key"
put '"preferredAiProvider":"openai","openaiApiKey":"sk-fakefakefake"'
expect "openai bad key" "$(generate)" "OpenAI rejected the API key"
put '"preferredAiProvider":"anthropic","anthropicApiKey":"sk-ant-fakefakefake"'
expect "anthropic bad key" "$(generate)" "Anthropic rejected the API key"
put "\"preferredAiProvider\":\"auto\",$GEMINI,$OPENROUTER"
expect "auto keeps every error" "$(generate)" "Gemini rejected" "OpenRouter rejected"
expect "openrouter test button" \
  "$(curl -s -X POST "$B/api/settings/test-openrouter" -H 'Content-Type: application/json' -d '{}')" \
  "OpenRouter rejected the API key"

[[ $FAILS -eq 0 ]] && echo "All provider error checks passed." || { echo "$FAILS check(s) failed."; exit 1; }
