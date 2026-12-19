#!/bin/sh
# Builds from src/: index.html (one file, for Claude) and dist/ (the installable app: own fonts, no Claude parts).
# Scripts: v1-v5 video area (v4 pipette, v5 court lines and scene analysis), a9 fixed actions, a8 court designs,
# a7 view settings (HUD), a6 boots the app and comes last. APP_MODE tells the program which of the two it is.
cd "$(dirname "$0")" || exit 1
JS="src/a1.js src/a2.js src/a9.js src/a3.js src/a4.js src/a5.js src/v1.js src/v2.js src/v3.js src/v4.js src/v5.js src/a8.js src/a7.js src/a6.js"
# the program: one script in the page. Its checksum goes into the app's Content-Security-Policy, so the browser runs
# this script and nothing else (no other script, no inline handlers, no eval); nothing may be loaded from or sent to
# another address, and there are no forms. The Claude build has none of its own: Claude sets one around the artifact.
script(){ echo '{'; echo "const APP_MODE='$1';"; cat $JS; printf '}'; }
# the policy as a string; the header version of it (dist/_headers, below) adds frame-ancestors, which a meta tag ignores
policy(){
 H=$(script app | openssl dgst -sha256 -binary | openssl base64 -A) && [ -n "$H" ] || return 1
 echo "default-src 'none'; script-src 'sha256-$H'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self'; worker-src 'self' blob:; manifest-src 'self'; form-action 'none'; base-uri 'none'"
}
csp(){ P=$(policy) || return 1; echo "<meta http-equiv=\"Content-Security-Policy\" content=\"$P\">"; }
page(){
 if [ "$1" = app ]; then
  META=$(csp) || { echo "build.sh: no checksum for the script (openssl missing?)" >&2; return 1; }
  sed -e "s#<!--CSP-->#$META#" -e '/<!--FONTS-->/,/<!--\/FONTS-->/c\
<link rel="stylesheet" href="fonts/fonts.css">' -e '/<!--APPHEAD-->/{r src/app/head-app.html' -e 'd;}' src/head.html
  sed 's#<!--CLAUDE-UI-->.*<!--/CLAUDE-UI-->##' src/body.html
 else sed -e '/<!--APPHEAD-->/d' -e '/<!--CSP-->/d' src/head.html; cat src/body.html; fi
 printf '<script>'; script "$1"; echo '</script>'; echo '</body>'; echo '</html>'
}
page claude > index.html || exit 1
rm -rf dist && mkdir -p dist/fonts dist/icons && page app > dist/index.html && cp src/app/fonts/* dist/fonts/ || exit 1
# the app shell: manifest, icons, and the service worker with the build id (a short hash of every other file) and its file list
cp src/app/manifest.webmanifest dist/ && cp src/app/icons/favicon.png dist/ && cp src/app/icons/icon-192.png src/app/icons/icon-512.png src/app/icons/maskable-512.png src/app/icons/apple-touch-180.png dist/icons/ || exit 1
ID=$(cd dist && find . -type f | LC_ALL=C sort | xargs cat | sha256sum | cut -c1-10)
FILES=$(cd dist && find . -type f | LC_ALL=C sort | sed 's#^\./\(.*\)#"./\1"#' | paste -sd, -)
sed -e "s/__BUILD__/$ID/" -e "s#__FILES__#[$FILES]#" src/app/sw.js > dist/sw.js
# for hosting that can send headers (Netlify, Cloudflare Pages: the file _headers): the same policy plus what only headers can do
# (frame-ancestors, nosniff, HSTS, no referrer, no device rights). GitHub Pages ignores this file; there the page protects itself
# (a1.js hides it when framed, the policy sits in a meta tag). Written after the service worker's file list, so the app does not cache it.
P=$(policy) || exit 1
cat > dist/_headers <<EOF
/*
  Content-Security-Policy: $P; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Strict-Transport-Security: max-age=63072000; includeSubDomains
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-origin
  Permissions-Policy: accelerometer=(), camera=(), geolocation=(), gyroscope=(), microphone=(), payment=(), usb=(), interest-cohort=()
/sw.js
  Cache-Control: no-cache
/index.html
  Cache-Control: no-cache
EOF
# what must never be published: hidden files (.git, .env), source maps, notes, scripts, keys
BAD=$(cd dist && find . -mindepth 1 \( -name '.*' -o -name '*.map' -o -name '*.md' -o -name '*.env' -o -name '*.pem' -o -name '*.key' -o -name '*.sh' -o -name 'package*.json' \) | head -5)
[ -z "$BAD" ] || { echo "build.sh: files that must not be published: $BAD" >&2; exit 1; }
if grep -q 'sourceMappingURL' dist/index.html; then echo "build.sh: dist/index.html points to a source map" >&2; exit 1; fi
