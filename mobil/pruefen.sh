#!/bin/sh
# installs the debug app on the running device and checks it; what went wrong also shows at the top of the GitHub run
cd "$(dirname "$0")" || exit 1
mkdir -p bilder
adb install -r "${1:-android/app/build/outputs/apk/debug/app-debug.apk}" || exit 1
[ -n "$WEB" ] && adb shell "echo '_ $WEB' > /data/local/tmp/webview-command-line"
timeout 420 node test.js bilder > bilder/test.log 2>&1; R=$?
cat bilder/test.log
adb logcat -d > bilder/logcat.txt 2>&1
# small copies in the log, to look at without downloading
for f in bilder/*.png; do [ -f "$f" ] && { echo "BILD $(basename "$f" .png)"; convert "$f" -resize 400x -quality 70 jpg:- | base64 -w 4000 | sed 's/^/B64 /'; }; done
grep -E '^FAIL|CHECKS' bilder/test.log | head -9 | sed 's/^/::notice::/'
grep -q 'ALL ANDROID CHECKS PASSED' bilder/test.log || { echo "::error::not all checks passed (exit $R)"; exit 1; }
