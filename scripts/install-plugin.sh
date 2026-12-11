#!/bin/sh
set -eu
[ -f /.dockerenv ] || { echo 'Install Pi extension only inside a container.' >&2; exit 1; }
[ "$(pi --version)" = '1.8.0' ] || { echo 'Pi1.8.0 required.' >&2; exit 1; }
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
pi install "$root"
