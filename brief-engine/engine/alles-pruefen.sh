#!/bin/sh
cd "$(dirname "$0")" && node pruefstand.js | tail -1 && node uebung.js | head -1 && node regression.js && node varianten.js | tail -1 && node bauen.js >/dev/null && node bundle-test.js
