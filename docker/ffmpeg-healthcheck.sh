#!/bin/sh
# Simple health check: ensure master playlist exists and is fresh

PLAYLIST="$1"

if [ ! -f "$PLAYLIST" ]; then
  echo "Playlist not found"
  exit 1
fi

# Consider healthy if modified within last 90 seconds
NOW=$(date +%s)
MTIME=$(date -r "$PLAYLIST" +%s 2>/dev/null || stat -c %Y "$PLAYLIST" 2>/dev/null)

if [ -z "$MTIME" ]; then
  echo "Cannot stat playlist"
  exit 1
fi

AGE=$((NOW - MTIME))
if [ "$AGE" -gt 90 ]; then
  echo "Playlist too old: ${AGE}s"
  exit 1
fi

echo "OK"
exit 0