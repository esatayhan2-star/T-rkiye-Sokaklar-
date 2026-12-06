#!/bin/bash
# bekçi: indirici ölürse yeniden başlatır; BITTI yazınca durur
cd /home/user/osm
while ! grep -q BITTI wm/fetch.log 2>/dev/null; do
  pgrep -f wm_fetch.py >/dev/null || { echo "$(date +%T) yeniden başlatılıyor" >> wm/fetch.log; nohup python3 wm_fetch.py >> wm/fetch.log 2>&1 & }
  timeout 60 tail -f /dev/null
done
