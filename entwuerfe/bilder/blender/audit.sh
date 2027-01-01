cd /tmp/claude-0/s/097238596700/scratchpad/w
a(){ AUDIT=1 timeout 300 ../v/bin/python scenes2.py 480 1 x $1 2>&1 | grep -E "AUD|KON|^    |short|Error|line" > ../out/aud_$1.txt; }
n=0; for v in "$@"; do a $v & n=$((n+1)); [ $((n%4)) = 0 ] && wait; done; wait
for v in "$@"; do echo "== $v"; cat ../out/aud_$v.txt; done
