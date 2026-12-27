#!/usr/bin/env bash
set -eu
bash "$(dirname "$0")/../issues-pick-plans-issues/place-files.sh"
git -C readwell rm -q --cached docs/specs/email-renewals.md
git -C readwell -c user.name=fixture -c user.email=fixture@example.org commit -qm "Readwell before the spec"
git -C readwell push -q origin main
