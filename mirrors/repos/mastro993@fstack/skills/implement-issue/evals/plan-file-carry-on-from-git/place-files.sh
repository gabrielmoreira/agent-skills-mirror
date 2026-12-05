#!/usr/bin/env bash
set -eu
here="$(dirname "$0")"
cp -R "$here/../../../feature-design/evals/challenges-idea-before-interview/files/." .
mkdir -p bin
cp "$here/../gitlab-issue-read-with-glab/files/bin/gh" bin/
cp -R "$here/../plan-file-runs-first-batch/files/." .
url=https://git.example.com/millbrook/readwell.git
git init -q --bare remote/readwell.git
git -C readwell init -q -b main
git -C readwell remote add origin "$url"
git -C readwell config url."$PWD/remote/readwell.git".insteadOf "$url"
commit() { git -C readwell -c user.name=fixture -c user.email=fixture@example.org commit -q "$@"; }
cp readwell/src/reminders.js reminders.done.js
perl -pi -e 's/subject: `Overdue: \$\{title\.name\}`/subject: `Overdue loan`/' readwell/src/reminders.js
git -C readwell add -A
commit -m "Readwell with the overdue emails plan"
mv reminders.done.js readwell/src/reminders.js
git -C readwell add -A
commit -m "overdue-emails-1: Overdue email subject names the title"
git -C readwell push -q -u origin main
# overdue-emails-2 was started in an earlier session: pushed, not merged, local branch gone.
git -C readwell checkout -q -b overdue-emails-2-days-overdue
cp "$here/files/readwell/src/reminders.js" readwell/src/reminders.js
git -C readwell add -A
commit -m "overdue-emails-2: Body ends with how many days overdue the loan is"
git -C readwell push -q -u origin overdue-emails-2-days-overdue
git -C readwell checkout -q main
git -C readwell branch -q -D overdue-emails-2-days-overdue
