#!/bin/sh
# installs the debug app on the running device and checks it; what went wrong also shows at the top of the GitHub run
cd "$(dirname "$0")" || exit 1
mkdir -p bilder
adb install -r "${1:-android/app/build/outputs/apk/debug/app-debug.apk}" || exit 1
[ -n "$WEB" ] && adb shell "echo '_ $WEB' > /data/local/tmp/webview-command-line"
# the emulator's own programs (home screen, system) sometimes hang, and Android lays a window about it over the app: no such
# windows, and one that is already there goes with its program. A crash of Courtplan itself is read from the log below.
adb shell settings put global hide_error_dialogs 1
adb logcat -b events -c
for p in $(adb shell dumpsys window | sed -n 's/.*Application \(Not Responding\|Error\): \([A-Za-z0-9_.]*\).*/\2/p' | sort -u); do echo "Hängt im Emulator, wird beendet: $p"; adb shell am force-stop "$p"; done
timeout 420 node test.js bilder > bilder/test.log 2>&1; R=$?
cat bilder/test.log
adb logcat -d > bilder/logcat.txt 2>&1
adb logcat -b events -d > bilder/ereignisse.txt 2>&1
ABSTURZ=$(grep -E 'am_(crash|anr)' bilder/ereignisse.txt | grep -F app.courtplan | head -3)
[ -z "$ABSTURZ" ] || echo "FAIL Courtplan ist abgestürzt oder hing: $ABSTURZ" | tee -a bilder/test.log
echo "Im Emulator sonst abgestürzt oder gehangen: $(grep -E 'am_(crash|anr)' bilder/ereignisse.txt | grep -vcF app.courtplan)"
# small copies in the log, to look at without downloading
for f in bilder/*.png; do [ -f "$f" ] && { echo "BILD $(basename "$f" .png)"; convert "$f" -resize 400x -quality 70 jpg:- | base64 -w 4000 | sed 's/^/B64 /'; }; done
grep -E '^FAIL|CHECKS' bilder/test.log | head -9 | sed 's/^/::notice::/'
grep -q 'ALL ANDROID CHECKS PASSED' bilder/test.log || { echo "::error::not all checks passed (exit $R)"; exit 1; }
[ -z "$ABSTURZ" ] || { echo "::error::Courtplan crashed or hung"; exit 1; }
