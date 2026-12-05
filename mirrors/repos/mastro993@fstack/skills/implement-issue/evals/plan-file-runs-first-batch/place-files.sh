#!/usr/bin/env bash
set -eu
here="$(dirname "$0")"
cp -R "$here/../../../feature-design/evals/challenges-idea-before-interview/files/." .
mkdir -p bin
cp "$here/../gitlab-issue-read-with-glab/files/bin/gh" bin/
cp -R "$here/files/." .
url=https://git.example.com/millbrook/readwell.git
git init -q --bare remote/readwell.git
git -C readwell init -q -b main
git -C readwell remote add origin "$url"
git -C readwell config url."$PWD/remote/readwell.git".insteadOf "$url"
cp readwell/src/reminders.js reminders.done.js
perl -pi -e 's/subject: `Overdue: \$\{title\.name\}`/subject: `Overdue loan`/' readwell/src/reminders.js
git -C readwell add -A
git -C readwell -c user.name=fixture -c user.email=fixture@example.org commit -qm "Readwell with the overdue emails plan"
mv reminders.done.js readwell/src/reminders.js
git -C readwell add -A
git -C readwell -c user.name=fixture -c user.email=fixture@example.org commit -q -m "overdue-emails-1: Overdue email subject names the title"
git -C readwell push -q -u origin main
