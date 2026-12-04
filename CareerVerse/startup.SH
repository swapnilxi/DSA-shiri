#!/usr/bin/env bash
set -euo pipefail

careerverse_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec "$careerverse_dir/start.sh" "$@"
