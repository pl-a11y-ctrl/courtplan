#!/bin/sh
# runs the thick-line variants (seeds 1..$1) into $2
cd "$(dirname "$0")"
: > "$2"
for v in '{"lw":1}' '{"lw":2}' '{"lw":4}' '{"lw":8}' '{"blur":2}' '{"blur":4}' '{"blur":6}' '{"motion":10}' '{"motion":25,"motionAng":0.4}' '{"bloom":1.5}' '{"double":"same"}' '{"double":"other"}' '{"jpeg":0.3}'; do
 node field-eval.js thick 1 "$1" "$v" >> "$2" 2>&1
done
