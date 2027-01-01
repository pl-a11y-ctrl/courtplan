#!/bin/sh
# Builds from src/: index.html (one file, for Claude) and dist/ (the installable app: own fonts, no Claude parts).
# Scripts: v1-v5 video area (v4 pipette, v5 court lines and scene analysis), a9 fixed actions, a8 court colours,
# l1 video library, g1 playing system, m1 motion, a7 view settings (HUD), p1 presenting on a second screen, n1 the store app (mobil/), a6 boots the app and comes last. APP_MODE tells the program which of the two it is.
cd "$(dirname "$0")" || exit 1
JS="src/a1.js src/n1.js src/m1.js src/a2.js src/a9.js src/a3.js src/a4.js src/l1.js src/a5.js src/g1.js src/v1.js src/v2.js src/v3.js src/v4.js src/v5.js src/a8.js src/a7.js src/s1.js src/p1.js src/a6.js"
# a few lines in the head run before the first paint (src/early.js): light or dark, and the loading screen (s1).
# the program: one script at the end of the page. Both checksums go into the app's Content-Security-Policy, so the browser runs
# these two and nothing else (no other script, no inline handlers, no eval); nothing may be loaded from or sent to
# another address, and there are no forms. The Claude build has none of its own: Claude sets one around the artifact.
script(){ echo '{'; echo "const APP_MODE='$1';"; cat $JS; printf '}'; }
csp(){
 H=$(script app | openssl dgst -sha256 -binary | openssl base64 -A) && [ -n "$H" ] || return 1
 E=$({ echo; cat src/early.js; } | openssl dgst -sha256 -binary | openssl base64 -A) && [ -n "$E" ] || return 1
 echo "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'sha256-$E' 'sha256-$H'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self'; worker-src 'self' blob:; manifest-src 'self'; form-action 'none'; base-uri 'none'\">"
}
page(){
 if [ "$1" = app ]; then
  META=$(csp) || { echo "build.sh: no checksum for the script (openssl missing?)" >&2; return 1; }
  sed -e "s#<!--CSP-->#$META#" -e '/<!--FONTS-->/,/<!--\/FONTS-->/c\
<link rel="stylesheet" href="fonts/fonts.css">' -e '/<!--APPHEAD-->/{r src/app/head-app.html' -e 'd;}' src/head.html
  sed 's#<!--CLAUDE-UI-->.*<!--/CLAUDE-UI-->##' src/body.html
 else sed -e '/<!--APPHEAD-->/d' -e '/<!--CSP-->/d' src/head.html; cat src/body.html; fi
 printf '<script>'; script "$1"; echo '</script>'; echo '</body>'; echo '</html>'
}
early(){ sed -e '/<!--EARLY-->/{' -e 'r src/early.js' -e 's/.*/<script>/' -e 'a\' -e '</script>' -e '}'; }
page claude | early > index.html || exit 1
rm -rf dist && mkdir -p dist/fonts dist/icons && page app | early > dist/index.html && cp src/app/fonts/* dist/fonts/ || exit 1
# the app shell: manifest, icons, and the service worker with the build id (a short hash of every other file) and its file list
cp src/app/manifest.webmanifest dist/ && cp src/app/icons/favicon.png dist/ && cp src/app/icons/*-v*.png dist/icons/ || exit 1
ID=$(cd dist && find . -type f | LC_ALL=C sort | xargs cat | sha256sum | cut -c1-10)
FILES=$(cd dist && find . -type f | LC_ALL=C sort | sed 's#^\./\(.*\)#"./\1"#' | paste -sd, -)
sed -e "s/__BUILD__/$ID/" -e "s#__FILES__#[$FILES]#" src/app/sw.js > dist/sw.js
