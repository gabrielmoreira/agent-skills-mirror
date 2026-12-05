#!/usr/bin/env bash
set -eu
here="$(dirname "$0")"
fd="$here/../../../feature-design/evals"
a="$here/../splits-spec-and-waits-for-approval/files"
cp -R "$fd/challenges-idea-before-interview/files/." .
mkdir -p bin
cp "$here/../../../implement-issue/evals/gitlab-issue-read-with-glab/files/bin/gh" bin/
cp "$here/../approved-breakdown-lands-docs-then-files/files/breakdown.md" .
url=https://git.example.com/millbrook/readwell.git
git init -q --bare remote/readwell.git
git -C readwell init -q -b main
git -C readwell remote add origin "$url"
git -C readwell config url."$PWD/remote/readwell.git".insteadOf "$url"
commit() { git -C readwell -c user.name=fixture -c user.email=fixture@example.org commit -q "$@"; }
git -C readwell add -A
commit -m "Readwell before email renewals"
git -C readwell push -q -u origin main
git -C readwell checkout -q -b docs/email-renewals
cp -R "$fd/issues-pick-plans-issues/files/readwell/docs/adr/." readwell/docs/adr/
cp -R "$a/readwell/docs/." readwell/docs/
git -C readwell add -A
commit -m "Spec, ADRs and prototype for email renewals"
