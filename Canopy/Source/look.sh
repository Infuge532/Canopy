#!/bin/zsh
# All maps at once: zsh look.sh <tag> [build]
mkdir -p Checks
export W=1200 H=675
for m in ring sluice yard ruins meridian drydock; do (TAG=$1 perl -e 'alarm 100;exec @ARGV' node maps-look.cjs ${2:-Checks/Work.html} $m > Checks/look-$m.log 2>&1) & done; wait
cat Checks/look-*.log | sort | uniq -c
