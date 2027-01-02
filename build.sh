#!/bin/sh
# Builds from src/: index.html (one file, for Claude) and dist/ (the installable app: own fonts, no Claude parts).
# Scripts: v1-v5 video area (v4 pipette, v5 court lines and scene analysis), a8 court colours,
# l1 video library, r1 constraints, g1 playing system, m1 motion, a7 view settings (HUD), p1 presenting on a second screen, n1 the store app (mobil/), k1 account and subscription, k2 syncing, k3 its pages, k4 the exchange, k0 instead of these in the build without an account, a6 boots the app and comes last. APP_MODE tells the program which of the two it is.
cd "$(dirname "$0")" || exit 1
JS="src/a1.js src/n1.js src/m1.js src/a2.js src/a3.js src/a4.js src/l1.js src/a5.js src/r1.js src/g1.js src/v1.js src/v2.js src/v3.js src/v4.js src/v5.js src/a8.js src/a7.js src/s1.js src/p1.js src/k1.js src/k2.js src/k3.js src/k4.js src/a6.js"
# a few lines in the head run before the first paint (src/early.js): light or dark, and the loading screen (s1).
# the program: one script at the end of the page. Both checksums go into the app's Content-Security-Policy, so the browser runs
# these two and nothing else (no other script, no inline handlers, no eval); nothing may be loaded from or sent to
# another address, and there are no forms. The Claude build has none of its own: Claude sets one around the artifact.
# KONTO is null here: no account, nothing leaves the device. With KONTO_DATEI=… (see server/README.md) a second app is
# built into dist-konto/, with the address and the public key of the server from that file; dist/ stays as it is.
KONTO=null; NETZ=; INTERN=
script(){ echo '{'; echo "const APP_MODE='$1',KONTO=$KONTO;"; cat $(if [ "$KONTO" = null ]; then echo "$JS" | sed 's#src/k1.js src/k2.js src/k3.js src/k4.js#src/k0.js#'; else echo "$JS"; fi) $INTERN; printf '}'; }
csp(){
 H=$(script app | openssl dgst -sha256 -binary | openssl base64 -A) && [ -n "$H" ] || return 1
 E=$({ echo; cat src/early.js; } | openssl dgst -sha256 -binary | openssl base64 -A) && [ -n "$E" ] || return 1
 echo "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'sha256-$E' 'sha256-$H'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self'$NETZ; worker-src 'self' blob:; manifest-src 'self'; form-action 'none'; base-uri 'none'\">"
}
page(){
 if [ "$1" = app ]; then
  META=$(csp) || { echo "build.sh: no checksum for the script (openssl missing?)" >&2; return 1; }
  sed -e "s#<!--CSP-->#$META#" -e '/<!--FONTS-->/,/<!--\/FONTS-->/c\
<link rel="stylesheet" href="fonts/fonts.css">' -e '/<!--APPHEAD-->/{r src/app/head-app.html' -e 'd;}' src/head.html | if [ "$KONTO" = null ]; then cat; else sed '/^<\/style>/r src/konto.html'; fi
  sed 's#<!--CLAUDE-UI-->.*<!--/CLAUDE-UI-->##' src/body.html
 else sed -e '/<!--APPHEAD-->/d' -e '/<!--CSP-->/d' src/head.html; cat src/body.html; fi
 printf '<script>'; script "$1"; echo '</script>'; echo '</body>'; echo '</html>'
}
early(){ sed -e '/<!--EARLY-->/{' -e 'r src/early.js' -e 's/.*/<script>/' -e 'a\' -e '</script>' -e '}'; }
page claude | early > index.html || exit 1
app(){ # the folder to build into
D=$1; rm -rf "$D" && mkdir -p "$D/fonts" "$D/icons" && page app | early > "$D/index.html" && cp src/app/fonts/* "$D/fonts/" || exit 1
# the app shell: manifest, icons, and the service worker with the build id (a short hash of every other file) and its file list
cp src/app/manifest.webmanifest "$D/" && cp src/app/icons/favicon.png "$D/" && cp src/app/icons/*-v*.png "$D/icons/" || exit 1
ID=$(cd "$D" && find . -type f | LC_ALL=C sort | xargs cat | sha256sum | cut -c1-10)
FILES=$(cd "$D" && find . -type f | LC_ALL=C sort | sed 's#^\./\(.*\)#"./\1"#' | paste -sd, -)
sed -e "s/__BUILD__/$ID/" -e "s#__FILES__#[$FILES]#" src/app/sw.js > "$D/sw.js"
}
app dist
if [ -n "$KONTO_DATEI" ]; then
 KONTO=$(node server/angaben.js "$KONTO_DATEI") || exit 1
 NETZ=$(node server/angaben.js "$KONTO_DATEI" url) || exit 1; NETZ=${NETZ:+ $NETZ}
 ZIEL=dist-konto
 case $KONTO in *'"intern":true'*) INTERN='server/seite-a.js server/kern.js server/seite-b.js'; ZIEL=dist-vorschau;; esac
 app $ZIEL && node recht/bauen.js $ZIEL/recht "$KONTO_DATEI" || exit 1
fi
