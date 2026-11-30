#!/bin/bash
# usage: scripts/batch.sh <tag> ID...   (runs 4 play-throughs at a time; logs in screens/<tag>/)
tag=$1; shift
mkdir -p screens/$tag
printf '%s\n' "$@" | xargs -P 4 -I{} sh -c 'timeout 150 node scripts/play.mjs {} screens/'$tag'/{} > screens/'$tag'/{}.log 2>&1; echo "{} exit $?" >> screens/'$tag'/summary.txt'
