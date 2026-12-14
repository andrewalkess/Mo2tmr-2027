#!/bin/sh
# يجمع core.js + src/gs.js في ملف واحد Code.gs تنسخه في Apps Script
cd "$(dirname "$0")"
{ echo "/* Code.gs — انسخ الملف ده كله في محرر Google Apps Script */"; cat core.js; echo; cat src/gs.js; } > apps-script/Code.gs
echo "apps-script/Code.gs built"
