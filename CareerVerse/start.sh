#!/usr/bin/env bash
set -euo pipefail

careerverse_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo_dir="$(dirname "$careerverse_dir")"
backend_dir="$repo_dir/voice-learning-ai/backend"
legacy=false

case "$#:${1:-}" in
    0:|1:--with-nextlevel) ;;
    1:--careerverse-only) legacy=true ;;
    *) echo "Usage: $0 [--careerverse-only]" >&2; exit 2 ;;
esac

if [[ ! -f "$careerverse_dir/node_modules/three/build/three.module.js" ||
      ! -f "$careerverse_dir/node_modules/pyodide/pyodide.asm.wasm" ||
      ! -f "$careerverse_dir/node_modules/jszip/dist/jszip.min.js" ]]; then
    echo "Install CareerVerse's local browser libraries with npm ci --prefix CareerVerse." >&2
    exit 1
fi

if "$legacy"; then
    python="${CAREERVERSE_PYTHON:-$backend_dir/.venv/bin/python}"
else
    python="$backend_dir/.venv/bin/python"
fi
if [[ ! -x "$python" ]]; then
    echo "Set up the backend with voice-learning-ai/scripts/setup.sh." >&2
    exit 1
fi

temp_dir="${TMPDIR:-/tmp}"
log_dir="$(mktemp -d "${temp_dir%/}/careerverse.XXXXXX")"
server_log="$log_dir/server.log"
server_pid=""

cleanup() {
    if [[ -n "$server_pid" ]]; then
        kill -TERM "$server_pid" 2>/dev/null || true
        wait "$server_pid" 2>/dev/null || true
    fi
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

startup_error() {
    printf '\n%s\nFull logs: %s\n' "$1" "$server_log" >&2
    tail -n 15 "$server_log" >&2
    exit 1
}

responds() {
    curl --noproxy '*' --silent --fail --max-time 2 --output /dev/null "$1"
}

if "$legacy"; then
    port="${CAREERVERSE_PORT:-3001}"
    origin="http://127.0.0.1:$port"
    printf 'Starting legacy CareerVerse…\nLogs: %s\n' "$server_log"
    cd "$backend_dir"
    "$python" -m uvicorn server:app --app-dir "$careerverse_dir/integration" \
        --host 127.0.0.1 --port "$port" --log-level info --no-use-colors --no-access-log \
        >"$server_log" 2>&1 &
else
    origin="http://localhost:${PORT:-3000}"
    printf 'Starting NextLevel with CareerVerse…\nLogs: %s\n' "$server_log"
    "$repo_dir/start.sh" >"$server_log" 2>&1 &
fi
server_pid=$!

ready() {
    if "$legacy"; then
        grep -Fq "Uvicorn running on $origin " "$server_log" &&
            responds "$origin/careerverse/"
    else
        grep -Fq 'Application startup complete.' "$server_log" &&
            grep -Fq 'Ready in ' "$server_log" &&
            responds "$origin/careerverse/world" &&
            responds "$origin/careerverse"
    fi
}

deadline=$((SECONDS + 90))
while true; do
    if grep -Eiq 'address already in use|port .* is in use' "$server_log"; then
        startup_error "A local app port is already in use. Stop the earlier launcher before starting again."
    fi
    if ! kill -0 "$server_pid" 2>/dev/null || (( SECONDS >= deadline )); then
        startup_error "The app did not become ready."
    fi
    if ready; then
        break
    fi
    sleep 0.25
done

if "$legacy"; then
    printf 'Open legacy CareerVerse: %s/careerverse/\n' "$origin"
else
    printf 'Open NextLevel · CareerVerse: %s/careerverse\n' "$origin"
fi
wait "$server_pid" || startup_error "The app stopped unexpectedly."
