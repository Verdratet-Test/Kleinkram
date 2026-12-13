#!/bin/sh
cd "$(dirname "$0")" && node pruefstand.js | tail -1 && node uebung.js | head -1 && node varianten.js | tail -1 && node bauen.js >/dev/null && mv brief-engine.js ../brief-engine.js && node bundle-test.js
