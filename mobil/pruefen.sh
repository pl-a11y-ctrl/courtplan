#!/bin/sh
# installs the debug app on the running device and checks it; what went wrong also shows at the top of the GitHub run
cd "$(dirname "$0")" || exit 1
mkdir -p bilder
adb install -r "${1:-android/app/build/outputs/apk/debug/app-debug.apk}" || exit 1
timeout 420 node test.js bilder > bilder/test.log 2>&1; R=$?
cat bilder/test.log
adb logcat -d > bilder/logcat.txt 2>&1
grep -E '^FAIL|CHECKS' bilder/test.log | head -9 | sed 's/^/::notice::/'
grep -q 'ALL ANDROID CHECKS PASSED' bilder/test.log || { echo "::error::not all checks passed (exit $R)"; exit 1; }
