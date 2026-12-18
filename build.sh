#!/bin/sh
# Builds from src/: index.html (one file, for Claude) and dist/ (the installable app: own fonts, no Claude parts).
# Scripts: v1-v5 video area (v4 pipette, v5 court lines and scene analysis), a9 fixed actions, a8 court designs,
# a7 view settings (HUD), a6 boots the app and comes last. APP_MODE tells the program which of the two it is.
cd "$(dirname "$0")" || exit 1
JS="src/a1.js src/a2.js src/a9.js src/a3.js src/a4.js src/a5.js src/v1.js src/v2.js src/v3.js src/v4.js src/v5.js src/a8.js src/a7.js src/a6.js"
page(){
 if [ "$1" = app ]; then
  sed -e '/<!--FONTS-->/,/<!--\/FONTS-->/c\
<link rel="stylesheet" href="fonts/fonts.css">' -e '/<!--APPHEAD-->/{r src/app/head-app.html' -e 'd;}' src/head.html
  sed 's#<!--CLAUDE-UI-->.*<!--/CLAUDE-UI-->##' src/body.html
 else sed '/<!--APPHEAD-->/d' src/head.html; cat src/body.html; fi
 echo '<script>{'; echo "const APP_MODE='$1';"; cat $JS; echo '}</script>'; echo '</body>'; echo '</html>'
}
page claude > index.html || exit 1
rm -rf dist && mkdir -p dist/fonts dist/icons && page app > dist/index.html && cp src/app/fonts/* dist/fonts/ || exit 1
# the app shell: manifest, icons, and the service worker with the build id (a short hash of every other file) and its file list
cp src/app/manifest.webmanifest dist/ && cp src/app/icons/favicon.png dist/ && cp src/app/icons/icon-192.png src/app/icons/icon-512.png src/app/icons/maskable-512.png src/app/icons/apple-touch-180.png dist/icons/ || exit 1
ID=$(cd dist && find . -type f | LC_ALL=C sort | xargs cat | sha256sum | cut -c1-10)
FILES=$(cd dist && find . -type f | LC_ALL=C sort | sed 's#^\./\(.*\)#"./\1"#' | paste -sd, -)
sed -e "s/__BUILD__/$ID/" -e "s#__FILES__#[$FILES]#" src/app/sw.js > dist/sw.js
