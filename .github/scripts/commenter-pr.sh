#!/usr/bin/env bash
# Pose (ou remplace) le commentaire d'un robot sur la PR : un seul commentaire
# par robot, mis à jour à chaque nouvel envoi, pour ne pas encombrer la PR.
# Usage : commenter-pr.sh <marqueur> <fichier-rapport>   (env : GH_TOKEN, REPO, PR)
set -euo pipefail
MARQUEUR="<!-- $1 -->"
[ -f "$2" ] || { echo "Pas de rapport $2"; exit 0; }
CORPS="$MARQUEUR
$(cat "$2")"
ID=$(gh api "repos/$REPO/issues/$PR/comments?per_page=100" --jq "[.[] | select(.body | startswith(\"$MARQUEUR\")) | .id][0] // empty")
if [ -n "$ID" ]; then
  gh api -X PATCH "repos/$REPO/issues/comments/$ID" -f body="$CORPS" >/dev/null
else
  gh api "repos/$REPO/issues/$PR/comments" -f body="$CORPS" >/dev/null
fi
