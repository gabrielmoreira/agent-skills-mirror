#!/usr/bin/env bash
# Puts the QualiLoop test project back to its baseline, so every suite run starts from the
# same workspace. Test conversations make real things: agents, skills, crons, reminders, Apps,
# connectors, secrets, Drive files, memory, artifacts and invites. Left behind, they fire, spend, and change what
# the next test sees.
#
#   KORTIX_TOKEN=<test user's access token> QUALILOOP_KORTIX_PROJECT_ID=<id> reset.sh
#
# KORTIX_API defaults to dev. Refuses while a QualiLoop run is open (QUALILOOP_RESET_FORCE=1 skips
# that check). Exits 1 when anything is left over.
set -euo pipefail
A="${KORTIX_API:-https://dev-api.kortix.com/v1}"
P="${QUALILOOP_KORTIX_PROJECT_ID:?}"
: "${KORTIX_TOKEN:?}"
BASELINE_TAG=qualiloop-baseline

api() { # api METHOD PATH [BODY] -> body; fails on a non-2xx status
  local out code
  out=$(curl -sS -X "$1" "$A$2" -H "Authorization: Bearer $KORTIX_TOKEN" -H 'content-type: application/json' \
    ${3:+-d "$3"} -w '\n%{http_code}')
  code=${out##*$'\n'}
  out=${out%$'\n'*}
  [[ $code == 2* ]] || { echo "$1 $2 -> $code ${out:0:200}" >&2; return 1; }
  printf '%s' "$out"
}
uri() { jq -rn --arg v "$1" '$v|@uri'; }
step() { printf '%-22s' "$1"; }

# A reset during a run deletes the sessions of the conversations still talking to the agent.
# QualiLoop says whether one is open; when it cannot say (signed out, offline), nothing is reset.
if [ "${QUALILOOP_RESET_FORCE:-}" != 1 ]; then
  open=$(npx -y qualiloop@0.2.0 --json runs list --limit 200 2>/dev/null | jq '[(.runs // .)[] | select(.finished == false)] | length') \
    || { echo "QualiLoop did not answer: sign in (npx qualiloop login), or set QUALILOOP_RESET_FORCE=1" >&2; exit 1; }
  [ "$open" = 0 ] || { echo "$open QualiLoop runs are still open: reset after they finish" >&2; exit 1; }
fi

# Nothing fires while the project is half reset.
api PATCH "/projects/$P/triggers/activation" '{"paused":true}' >/dev/null

step "runtime triggers"
ids=$(api GET "/projects/$P/triggers/all" | jq -r '.triggers[] | select(.origin == "runtime") | .id')
for id in $ids; do api DELETE "/projects/$P/triggers/runtime/$(uri "$id")" >/dev/null; done
echo "$(wc -w <<<"$ids" | tr -d ' ') deleted"

step "apps"
ids=$(api GET "/projects/$P/apps" | jq -r '.apps[] | (.id // .app_id)')
for id in $ids; do api DELETE "/projects/$P/apps/$id" >/dev/null; done
echo "$(wc -w <<<"$ids" | tr -d ' ') deleted"

step "connectors"
ids=$(api GET "/connectors/projects/$P/connectors" | jq -r '(.connectors // .)[] | .slug')
for id in $ids; do api DELETE "/connectors/projects/$P/connectors/$(uri "$id")" >/dev/null; done
echo "$(wc -w <<<"$ids" | tr -d ' ') deleted"

step "secrets"
ids=$(api GET "/projects/$P/secrets" | jq -r '.items[] | .name')
for id in $ids; do api DELETE "/projects/$P/secrets/$(uri "$id")" >/dev/null; done
echo "$(wc -w <<<"$ids" | tr -d ' ') deleted"

# Drive: the project's files and the test user's own folder (My Kortix memory lives in it).
step "drive files"
drive=$(api GET "/drives?projectId=$P" | jq -r '.drives[] | select(.kind == "project")')
D=$(jq -r .driveId <<<"$drive")
home=$(jq -r .personalFolder <<<"$drive")
paths=$( { api GET "/drives/$D/files?path=/" | jq -r '.entries[] | select(.path != "/Users") | .path'
           api GET "/drives/$D/files?path=$(uri "$home")" | jq -r '.entries[] | .path'; } )
while IFS= read -r f; do
  [ -n "$f" ] && api DELETE "/drives/$D/files?path=$(uri "$f")&recursive=true" >/dev/null
done <<<"$paths"
echo "$(grep -c . <<<"$paths" || true) deleted"

step "artifacts"
ids=$(api GET "/projects/$P/artifacts" | jq -r '.artifacts[] | (.artifact_id // .id)')
for id in $ids; do api DELETE "/projects/$P/artifacts/$id" >/dev/null; done
echo "$(wc -w <<<"$ids" | tr -d ' ') deleted"

# Invites a test sent (the test account is the workspace's only member).
step "invites"
W=$(jq -r .accountId <<<"$drive")
ids=$(api GET "/accounts/$W/invites" | jq -r '.[] | (.invite_id // .id)')
for id in $ids; do api DELETE "/accounts/$W/invites/$id" >/dev/null; done
echo "$(wc -w <<<"$ids" | tr -d ' ') deleted"

# The repository: agents, skills, declared triggers and connectors live in kortix.yaml and its
# tree. A new commit with the baseline tree, so the history stays.
step "repository"
git_json=$(api POST "/projects/$P/git-token")
repo=$(jq -r .repo_url <<<"$git_json")
auth_url="https://$(jq -r .git_username <<<"$git_json"):$(jq -r .push_token <<<"$git_json")@${repo#https://}"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
git clone -q "$auth_url" "$work/repo" 2>/dev/null
(
  cd "$work/repo"
  # The tag marks the tree the project had when it was created (set once, see SKILL.md).
  base=$(git rev-parse -q --verify "refs/tags/$BASELINE_TAG^{commit}") || { echo "no tag $BASELINE_TAG" >&2; exit 1; }
  if git diff --quiet "$base" HEAD; then echo "already at $BASELINE_TAG"; exit 0; fi
  git rm -rqf . && git checkout "$base" -- .
  git -c user.name=qualiloop-reset -c user.email=qualiloop-reset@kortix.invalid \
    commit -q -m "QualiLoop reset: back to $BASELINE_TAG"
  git push -q origin HEAD 2>/dev/null
  echo "reset to $BASELINE_TAG ($(git rev-parse --short "$base"))"
)

# Sessions last: one may still have been writing to the Drive or the repository above.
step "sessions"
n=0
for _ in $(seq 20); do # pages of 200
  ids=$(api GET "/projects/$P/sessions?limit=200" | jq -r '.[] | (.session_id // .id)')
  [ -z "$ids" ] && break
  for id in $ids; do api DELETE "/projects/$P/sessions/$id" >/dev/null; n=$((n + 1)); done
done
echo "$n deleted"
# A session that stops writes My Kortix memory once more: its Memory folder came back after the
# Drive step above (2026-11-30). With every session gone, nothing writes the home folder again.
for f in $(api GET "/drives/$D/files?path=$(uri "$home")" | jq -r '.entries[] | .path | @uri'); do
  api DELETE "/drives/$D/files?path=$f&recursive=true" >/dev/null
done

# Gateway budgets: a test that sets a spend limit (e.g. "set a monthly credit limit for me") leaves a
# block in place that stops every later conversation (2026-11-30: a $150/month member block with $148
# spent). Member budgets go back to warn only; the project budget is a spend decision, so it is reset
# only to QUALILOOP_PROJECT_BUDGET_USD when that is set, as one monthly block. Agent and group budgets
# are never part of the baseline: they are deleted.
step "gateway budgets"
budgets=$(api GET "/workspaces/$P/gateway/budgets" | jq -c '(.budgets // .)[]')
n=0
while IFS= read -r b; do
  [ -z "$b" ] && continue
  scope=$(jq -r .scope <<<"$b"); bid=$(jq -r .budget_id <<<"$b"); act=$(jq -r .action <<<"$b")
  lim=$(jq -r .limit_usd <<<"$b"); per=$(jq -r .period <<<"$b")
  if [ "$scope" = member ] && [ "$act" = block ]; then
    api DELETE "/workspaces/$P/gateway/budgets/$(uri "$bid")" >/dev/null
    api PUT "/workspaces/$P/gateway/budgets" "$(jq -cn --arg u "$(jq -r .subject_user_id <<<"$b")" '{scope:"member",subject_user_id:$u,limit_usd:15,period:"day",action:"warn"}')" >/dev/null
    n=$((n + 1))
  elif [ "$scope" = agent ] || [ "$scope" = group ]; then
    api DELETE "/workspaces/$P/gateway/budgets/$(uri "$bid")" >/dev/null
    n=$((n + 1))
  elif [ "$scope" = project ] && [ -n "${QUALILOOP_PROJECT_BUDGET_USD:-}" ] && { [ "$lim" != "$QUALILOOP_PROJECT_BUDGET_USD" ] || [ "$per" != month ] || [ "$act" != block ]; }; then
    api DELETE "/workspaces/$P/gateway/budgets/$(uri "$bid")" >/dev/null
    n=$((n + 1))
  fi
done <<<"$budgets"
if [ -n "${QUALILOOP_PROJECT_BUDGET_USD:-}" ] && ! api GET "/workspaces/$P/gateway/budgets" | jq -e --argjson l "$QUALILOOP_PROJECT_BUDGET_USD" '[(.budgets // .)[] | select(.scope == "project" and .limit_usd == $l and .period == "month" and .action == "block")] | length > 0' >/dev/null; then
  api PUT "/workspaces/$P/gateway/budgets" "$(jq -cn --argjson l "$QUALILOOP_PROJECT_BUDGET_USD" '{scope:"project",limit_usd:$l,period:"month",action:"block"}')" >/dev/null
  n=$((n + 1))
fi
echo "$n restored"

# The default model: a test that switches it ("use Kimi for everything") moves every later
# conversation to that model (2026-11-30: all conversations ran on another model, at 3 to 4 times the
# spend). Reset to QUALILOOP_DEFAULT_MODEL when set; the rest of the routing policy is kept.
step "default model"
if [ -n "${QUALILOOP_DEFAULT_MODEL:-}" ]; then
  routing=$(api GET "/workspaces/$P/gateway/routing-policy")
  if [ "$(jq -r '.project.defaultModel // empty' <<<"$routing")" != "$QUALILOOP_DEFAULT_MODEL" ]; then
    api PUT "/workspaces/$P/gateway/routing-policy" "$(jq -c --arg m "$QUALILOOP_DEFAULT_MODEL" '.project | {defaultModel: $m, visionModel, defaultFallback, rules, modelGenerationConfig: (.modelGenerationConfig // {})}' <<<"$routing")" >/dev/null
    echo "restored to $QUALILOOP_DEFAULT_MODEL"
  else echo "unchanged"; fi
else echo "skipped (QUALILOOP_DEFAULT_MODEL unset)"; fi

# Agent model defaults live in the API, not in kortix.yaml: a test that says "run the researcher on
# Kimi" (`kortix agents model researcher …`) leaves a pin the repository step above does not see, and
# every later session of that agent runs on that model (2026-11-30: $5 on Kimi in 1 h).
step "agent models"
agents=$(api GET "/workspaces/$P/model-defaults" | jq -r '.agentDefaults // {} | keys[]')
for a in $agents; do
  api DELETE "/workspaces/$P/model-defaults?scope=agent&agentName=$(uri "$a")" >/dev/null
done
echo "$(wc -w <<<"$agents" | tr -d ' ') cleared"

api PATCH "/projects/$P/triggers/activation" '{"paused":false}' >/dev/null

# Proof: every list is empty again. The repository's declared triggers leave once the push syncs.
left=0
for _ in 1 2 3 4 5 6; do
  t=$(api GET "/projects/$P/triggers/all" | jq '.triggers | length')
  [ "$t" = 0 ] && break
  sleep 5
done
check() { local n; n=$(eval "$2"); echo "left: $1 = $n"; [ "$n" = 0 ] || left=1; }
check triggers "echo $t"
check apps "api GET /projects/$P/apps | jq '.apps | length'"
# The workspace's own email channel (kortix_email) comes back by itself, empty, after the delete above.
check connectors "api GET /connectors/projects/$P/connectors | jq '[(.connectors // .)[] | select(.slug != \"kortix_email\")] | length'"
check secrets "api GET /projects/$P/secrets | jq '.items | length'"
check sessions "api GET '/projects/$P/sessions?limit=200' | jq length"
check artifacts "api GET /projects/$P/artifacts | jq '.artifacts | length'"
check invites "api GET /accounts/$W/invites | jq length"
check "member blocks" "api GET /workspaces/$P/gateway/budgets | jq '[(.budgets // .)[] | select(.scope == \"member\" and .action == \"block\")] | length'"
check "agent and group budgets" "api GET /workspaces/$P/gateway/budgets | jq '[(.budgets // .)[] | select(.scope == \"agent\" or .scope == \"group\")] | length'"
check "agent models" "api GET /workspaces/$P/model-defaults | jq '.agentDefaults // {} | length'"
check "home files" "api GET '/drives/$D/files?path=$(uri "$home")' | jq '.entries | length'"
exit $left
