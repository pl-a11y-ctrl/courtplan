cd /tmp/claude-0/s/097238596700/scratchpad/w; rm -rf ../final; mkdir ../final
go(){ n=$1; shift; "$@" >../final/$n.log 2>&1 && ../v/bin/python grade.py ../final/$n.png ../final/$n.jpg; }
for v in wurftechnik beinarbeit ballhandling athletik beweglichkeit aufwaermen dribbling passen korbleger; do go $v ../v/bin/python scenes2.py 1280 56 ../final/$v.png $v; done
go wurf ../v/bin/python s10b.py 1280 56 ../final/wurf.png
for v in verteidigung rebound schnellangriff mannmann zone einwurf spielform; do n=$v; [ $v = mannmann ] && n=mann-mann; go $n ../v/bin/python scenes2.py 1280 56 ../final/$n.png $v; done
cp ../out/ball.jpg ../final/ball.jpg; touch ../final/DONE
