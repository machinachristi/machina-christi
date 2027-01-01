#!/usr/bin/env bash
#
# world-diff-guard.sh — independent CI enforcement of the guards the Eden
# weekly-update automation self-attests in its prompt (SKILL.md, Step 4.2/4.3):
#
#   1. Diff-scope guard    — a feat/world-* / feature/world-* PR may only change
#                            files under world-app/, plus manifest.json,
#                            about-eden.html, and tests/world-features.spec.js
#                            (the editable feature checks — never the locked
#                            tests/world-core.spec.js or any other test file).
#                            Anything else = fail.
#   2. Malicious-pattern   — the ADDED lines of such a PR must not introduce
#      guard                 network / dynamic-code calls: fetch(, XMLHttpRequest,
#                            dynamic import(, eval(, new Function(, or a newly
#                            added http:// / https:// / ws:// / wss:// URL.
#   3. Vendored addons     — official three.js addons may be vendored under
#                            world-app/vendor/addons/. They are exempt from guard 2
#                            (upstream code carries URLs in its comments) ONLY if
#                            every added/changed file is byte-identical to the same
#                            path in the official npm package `three@<threeVersion>`
#                            (the version world-app/manifest.json records), which
#                            this script downloads and compares itself.
#   4. Locked files        — world-app/heaven/saints.js, the hand-written loader
#                            that decides which saints stand in heaven and what
#                            is said of them (names, titles and feast days from
#                            the site's own records, never the bios), may not be
#                            changed, renamed or deleted by such a PR at all
#                            (AB#106). Heaven's other modules are the routine's
#                            to furnish; who the saints are changes only by hand.
#                            Likewise world-app/heaven/image.js and
#                            world-app/heaven/light/, the image of Christ and
#                            His Mother (AB#204).
#
# The point is an *independent* backstop: the same unattended agent that writes
# the diff also writes the self-check, and this repo pre-approves the push/merge
# commands it uses — so if that self-check is ever buggy or skipped, this job is
# what still catches it before the auto-merge fires.
#
# The guard ONLY applies to the automation's own branch naming convention
# (feat/world-* or feature/world-*). Every other branch — the user's manual work
# on the runner game, Ordo, homepage, etc. — passes trivially and is never
# blocked.
#
# Deliberately portable (bash 3.2 + BSD/GNU grep) so the exact same script can be
# run locally as a self-test and unmodified in CI on ubuntu.
#
# Usage:
#   HEAD_BRANCH=<branch-name> world-diff-guard.sh [BASE_REF] [HEAD_REF]
# Defaults: BASE_REF=origin/main, HEAD_REF=HEAD.
# Exits 0 on pass (including "guard does not apply"), non-zero on a real hit.

set -euo pipefail

HEAD_BRANCH="${HEAD_BRANCH:-}"
BASE_REF="${1:-origin/main}"
HEAD_REF="${2:-HEAD}"

# --- Branch gating -------------------------------------------------------------
# Only the automation's naming convention is enforced. Historically BOTH
# feat/world-* and feature/world-* have been used for Eden PRs (see git log).
case "$HEAD_BRANCH" in
  feat/world-*|feature/world-*)
    echo "Head branch '$HEAD_BRANCH' matches the Eden automation convention — enforcing world diff guard."
    ;;
  *)
    echo "Head branch '${HEAD_BRANCH:-<none>}' is not feat/world-*/feature/world-* — world diff guard does not apply. Passing."
    exit 0
    ;;
esac

BASE_SHA="$(git merge-base "$BASE_REF" "$HEAD_REF")"
echo "Comparing $HEAD_REF against merge-base with $BASE_REF ($BASE_SHA)"
echo

fail=0

# --- Guard 1: file scope -------------------------------------------------------
# Allowed: anything under world-app/, the root manifest.json, about-eden.html,
# and the editable feature tests (tests/world-features.spec.js) — nothing else
# under tests/.
echo "== Guard 1: file scope =="
ALLOWED_RE='^(world-app/|manifest\.json$|about-eden\.html$|tests/world-features\.spec\.js$)'
changed_count=0
out_of_scope=""
while IFS= read -r f; do
  [ -z "$f" ] && continue
  changed_count=$((changed_count + 1))
  if [[ ! "$f" =~ $ALLOWED_RE ]]; then
    out_of_scope="${out_of_scope}${f}"$'\n'
  fi
done < <(git diff --name-only "$BASE_SHA" "$HEAD_REF")

if [ -n "$out_of_scope" ]; then
  echo "::error::feat/world-* PR changes files outside the allowed Eden scope."
  echo "Allowed scope: world-app/**, manifest.json, about-eden.html, tests/world-features.spec.js"
  echo "Out-of-scope file(s):"
  printf '%s' "$out_of_scope" | sed 's/^/  /'
  fail=1
else
  echo "OK — all ${changed_count} changed file(s) are within world-app/**, manifest.json, about-eden.html, tests/world-features.spec.js"
fi
echo

# --- Guard 3: vendored three.js addons must be byte-identical to upstream -------
echo "== Guard 3: vendored three.js addons =="
ADDONS_DIR='world-app/vendor/addons/'
addon_files="$(git diff --name-only --diff-filter=AMR "$BASE_SHA" "$HEAD_REF" -- "$ADDONS_DIR")"
if [ -z "$addon_files" ]; then
  echo "OK — no vendored addon files added or changed"
else
  three_version="$(git show "$HEAD_REF:world-app/manifest.json" \
    | python3 -c 'import json,sys; print(json.load(sys.stdin)["threeVersion"])')"
  echo "Verifying against the official npm package three@${three_version}"
  pkg_dir="$(mktemp -d)"
  if ! (cd "$pkg_dir" && npm pack "three@${three_version}" --silent >/dev/null 2>&1 \
        && tar -xzf three-*.tgz); then
    echo "::error::could not download three@${three_version} to verify vendored addons"
    fail=1
  else
    while IFS= read -r f; do
      [ -z "$f" ] && continue
      rel="${f#$ADDONS_DIR}"
      upstream="$pkg_dir/package/examples/jsm/$rel"
      if [ -f "$upstream" ] && cmp -s <(git show "$HEAD_REF:$f") "$upstream"; then
        echo "  identical: $rel"
      else
        echo "::error::vendored addon differs from three@${three_version} (or has no upstream file): $f"
        fail=1
      fi
    done <<< "$addon_files"
  fi
  rm -rf "$pkg_dir"
fi
echo

# --- Guard 4: locked files ------------------------------------------------------
# Renames are reported as a delete plus an add (--no-renames), so moving a
# locked file away is caught as a change to it, too.
echo "== Guard 4: locked files =="
LOCKED_FILES='world-app/heaven/saints.js world-app/heaven/image.js world-app/heaven/light'
locked_hits="$(git diff --no-renames --name-only "$BASE_SHA" "$HEAD_REF" -- $LOCKED_FILES)"
if [ -n "$locked_hits" ]; then
  echo "::error::feat/world-* PR changes a locked file — heaven's saints, and its image of Christ and His Mother, are changed only by hand."
  echo "Locked file(s) changed:"
  printf '%s\n' "$locked_hits" | sed 's/^/  /'
  fail=1
else
  echo "OK — no locked file changed (${LOCKED_FILES})"
fi
echo

# --- Guard 2: malicious patterns on ADDED lines only ---------------------------
# Scan only added ('+') lines within the allowed paths. Removed / context lines
# are ignored so we never flag code a PR is deleting. The (^|[^[:alnum:]_])
# prefix is a portable word-boundary that keeps prefetch(/retrieval( etc. from
# false-positiving fetch(/eval(.
echo "== Guard 2: malicious patterns (added lines only) =="
PATTERN='(^|[^[:alnum:]_])(fetch|eval)[[:space:]]*\(|XMLHttpRequest|(^|[^[:alnum:]_])import[[:space:]]*\(|(^|[^[:alnum:]_])new[[:space:]]+Function[[:space:]]*\(|https?://|wss?://'
# Vendored addons are excluded here — guard 3 proves they are untouched upstream code.
added="$(git diff "$BASE_SHA" "$HEAD_REF" -- world-app/ about-eden.html manifest.json \
          tests/world-features.spec.js ":(exclude)$ADDONS_DIR" \
          | grep '^+' | grep -v '^+++' || true)"
hits="$(printf '%s\n' "$added" | grep -nE "$PATTERN" || true)"
if [ -n "$hits" ]; then
  echo "::error::Disallowed network/dynamic-code pattern found in added lines of this feat/world-* PR."
  echo "Checked for: fetch(, XMLHttpRequest, dynamic import(, eval(, new Function(, http(s):// / ws(s):// URLs"
  echo "Offending added line(s) (line-number within the added-lines stream : content):"
  printf '%s\n' "$hits" | sed 's/^/  /'
  fail=1
else
  echo "OK — no disallowed network/eval/dynamic-import patterns in added lines"
fi
echo

if [ "$fail" -ne 0 ]; then
  echo "----------------------------------------------------------------------"
  echo "world-diff-guard: FAIL — this PR needs manual review before merging."
  echo "A legitimate Eden weekly update only touches world-app/** (plus"
  echo "manifest.json / about-eden.html / tests/world-features.spec.js), never"
  echo "touches heaven's saints loader, vendors only unmodified official three.js"
  echo "addons, and never introduces network or dynamic-code calls. Resolve the"
  echo "findings above, or a human should merge this by hand after reviewing why"
  echo "it falls outside those bounds."
  echo "----------------------------------------------------------------------"
  exit 1
fi

echo "world-diff-guard: PASS"
