#!/bin/bash
set -euo pipefail
exec /usr/bin/sandbox-exec -p '(version 1)(allow default)(deny network-outbound (remote ip "*:*"))' bun "$@"
