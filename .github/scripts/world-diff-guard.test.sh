#!/usr/bin/env bash
# Tests for world-diff-guard.sh: small made-up updates in a throwaway
# repository, each of which the guard must let through or stop.
# Run: bash .github/scripts/world-diff-guard.test.sh
set -euo pipefail
GUARD="$(cd "$(dirname "$0")" && pwd)/world-diff-guard.sh"
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
cd "$T"
git init -q .
git config user.name test
git config user.email test@example.invalid
git config commit.gpgsign false
mkdir -p world-app/heaven world-app/scenes tests
echo 'export const a = 1;' > world-app/main.js
echo 'locked' > world-app/heaven/saints.js
echo '{"threeVersion":"0.185.1"}' > world-app/manifest.json
seq 1 40 | sed 's/^/outside line /' > outside.js
git add -A
git commit -qm base
BASE="$(git rev-parse HEAD)"

bad=0
# try <pass|stop> <name> [branch]: commit what is there, run the guard, start afresh.
try() {
  local want="$1" name="$2" got=pass
  git add -A
  git commit -qm case
  HEAD_BRANCH="${3:-feat/world-v99}" bash "$GUARD" "$BASE" HEAD > "$T/.git/out.log" 2>&1 || got=stop
  # A stop must be the guard's own verdict, not the script falling over.
  if [ "$got" = stop ] && ! grep -q 'world-diff-guard: FAIL' "$T/.git/out.log"; then got=crash; fi
  if [ "$got" = "$want" ]; then echo "ok    $want  $name"; else echo "WRONG wanted $want, got $got: $name"; sed 's/^/      /' "$T/.git/out.log"; bad=1; fi
  git reset -q --hard "$BASE"
  git clean -qfdx
  mkdir -p world-app/scenes
}
line() { printf '%s\n' "$2" >> world-app/main.js; try "$1" "line: $2"; }

line pass 'const prefetched = retrieval(medieval);'
line pass '// Cloud-shadows: the wind moves them // gently'
line pass 'setTimeout(() => el.remove(), 1500);'
line pass 'import { damp } from "./util.js";'
line pass 'class Bird { constructor(x) { this.x = x; } }'
line pass 'const data = { location: 3 }; // data: as it was'
line stop 'fetch ("/x");'
line stop 'const f = window.fetch;'
line stop '++x; fetch("/x");'
line stop '++ eval("1")'
line stop 'import("./x.js");'
line stop 'import /* x */ ("./x.js");'
line stop 'Function("return 1")();'
line stop '(() => {}).constructor("return 1")();'
line stop 'navigator.sendBeacon("/x");'
line stop 'new WebSocket(u);'
line stop 'new Image().src = u;'
line stop 'a.src = "//example.org/x.png";'
line stop 'import x from "//example.org/x.js";'
line stop 'const u = "https://example.org";'
line stop 'location.href = u;'
line stop 'send(document.cookie);'
line stop 'window["fet" + "ch"]("/x");'
line stop 'setTimeout("x()", 1);'
line stop 'const k = "\x66etch";'
line stop 'const k = "\u0066etch";'
line stop '<iframe></iframe>'

echo 'const b = 2;' > world-app/scenes/new.js;                 try pass 'a new scene'
echo 'x' >> outside.js;                                        try stop 'a file outside the garden'
git mv outside.js world-app/inside.js;                         try stop 'a file moved into the garden'
echo 'x' >> world-app/heaven/saints.js;                        try stop 'a locked file changed'
git mv world-app/heaven/saints.js world-app/heaven/s2.js;      try stop 'a locked file moved'
echo '*.js binary' > world-app/.gitattributes;                 try stop 'a .gitattributes file'
ln -s ../outside.js world-app/link.js;                         try stop 'a link out of the garden'
printf 'ok\0fetch("/x")\n' > world-app/odd.js;                 try stop 'a call hidden in a binary-looking file'
printf 'ok;\rfetch("/x");\r' > world-app/odd.js;               try stop 'a call hidden behind a carriage return'
echo '{"threeVersion":"https://example.org/x.tgz"}' | tr -d '\n' > world-app/manifest.json
mkdir -p world-app/vendor/addons; echo x > world-app/vendor/addons/a.js
                                                               try stop 'an address as the three.js version'
echo 'fetch("/x");' >> outside.js;                             try pass 'another branch is left alone' feat/anything

[ "$bad" -eq 0 ] && echo "All guard tests passed." || { echo "Some guard tests failed."; exit 1; }
