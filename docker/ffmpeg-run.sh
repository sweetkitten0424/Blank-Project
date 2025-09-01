#!/bin/sh
set -eu

# Config
SEG_DURATION="${SEG_DURATION:-4}"
HLS_ROOT="/app/hls/channel1"
MEDIA_ROOT="/app/media"
SHOWS_FILE="$MEDIA_ROOT/shows.txt"
SHOWS_DIR="$MEDIA_ROOT/shows"
BUMPERS_DIR="$MEDIA_ROOT/bumpers"
MODE="${BUMPER_MODE:-random}" # random|roundrobin

mkdir -p "$HLS_ROOT"
# Clean old HLS on start for a fresh window
rm -f "$HLS_ROOT"/*.m3u8 "$HLS_ROOT"/*.ts 2>/dev/null || true

# Validate media paths
if [ ! -f "$SHOWS_FILE" ]; then
  echo "Expected playlist at $SHOWS_FILE (one media file path per line)"
  exit 1
fi
if [ ! -d "$BUMPERS_DIR" ]; then
  echo "Expected bumpers directory at $BUMPERS_DIR"
  exit 1
fi

# Build working list of shows from file (resolve relative paths to SHOWS_DIR)
build_shows_list() {
  SHOWS=""
  while IFS= read -r line; do
    [ -z "$line" ] && continue
    case "$line" in
      \#*) continue ;;
    esac
    if [ -f "$line" ]; then
      SHOWS="$SHOWS
$line"
    elif [ -f "$SHOWS_DIR/$line" ]; then
      SHOWS="$SHOWS
$SHOWS_DIR/$line"
    else
      echo "Warning: show not found: $line" >&2
    fi
  done < "$SHOWS_FILE"
  # Trim leading newline
  SHOWS=$(echo "$SHOWS" | sed '/^$/d')
  if [ -z "$SHOWS" ]; then
    echo "No valid shows found. Populate $SHOWS_FILE with media paths."
    exit 1
  fi
  echo "$SHOWS"
}

# Build bumpers list
build_bumpers_list() {
  find "$BUMPERS_DIR" -maxdepth 1 -type f \( -iname '*.mp4' -o -iname '*.mkv' -o -iname '*.mov' -o -iname '*.m4v' \) | sort
}

pick_bumper() {
  BUMPERS="$1"
  COUNT=$(echo "$BUMPERS" | wc -l | awk '{print $1}')
  if [ "$COUNT" -eq 0 ]; then
    echo ""
    return
  fi
  if [ "$MODE" = "roundrobin" ]; then
    # rotate first line to end using a state file
    STATE="$HLS_ROOT/.bumper_index"
    IDX=0
    if [ -f "$STATE" ]; then
      IDX=$(cat "$STATE" 2>/dev/null || echo 0)
    fi
    SEL=$(echo "$BUMPERS" | sed -n "$(( (IDX % COUNT) + 1 ))p")
    echo $(( (IDX + 1) % COUNT )) > "$STATE"
    echo "$SEL"
  else
    # random
    R=$(( ( RANDOM % COUNT ) + 1 ))
    echo "$BUMPERS" | sed -n "${R}p"
  fi
}

# Assemble a dynamic ffconcat playlist show1, bumper, show2, bumper, ...
make_ffconcat() {
  SHOWS_LIST="$1"
  BUMPERS_LIST="$2"
  TMP="$HLS_ROOT/current.ffconcat"
  {
    echo "ffconcat version 1.0"
    I=0
    echo "$SHOWS_LIST" | while IFS= read -r SHOW; do
      [ -z "$SHOW" ] && continue
      echo "file '$SHOW'"
      # insert bumper after each show
      B=$(pick_bumper "$BUMPERS_LIST")
      if [ -n "$B" ]; then
        echo "file '$B'"
      fi
      I=$((I+1))
    done
  } > "$TMP"
  echo "$TMP"
}

# Start loop forever: regenerate ffconcat each pass so updates to shows/bumpers are picked up
while true; do
  SHOWS_LIST="$(build_shows_list)"
  BUMPERS_LIST="$(build_bumpers_list)"
  CONCAT_FILE="$(make_ffconcat "$SHOWS_LIST" "$BUMPERS_LIST")"

  # Transcode to ABR HLS with aligned keyframes and independent segments
  # Variant ladder: 1080p, 720p, 540p, 480p
  ffmpeg -hide_banner -v warning -re -safe 0 -f concat -i "$CONCAT_FILE" \
    -filter_complex "\
[0:v]split=4[v1080][v720][v540][v480]; \
[v1080]scale=w=1920:h=1080:force_original_aspect_ratio=decrease:eval=frame,setsar=1[v1080s]; \
[v720] scale=w=1280:h=720:force_original_aspect_ratio=decrease:eval=frame,setsar=1[v720s]; \
[v540] scale=w=960:h=540:force_original_aspect_ratio=decrease:eval=frame,setsar=1[v540s]; \
[v480] scale=w=854:h=480:force_original_aspect_ratio=decrease:eval=frame,setsar=1[v480s]" \
    -map "[v1080s]" -map a:0? -c:v:0 libx264 -profile:v:0 high -level:v:0 4.1 -preset veryfast -b:v:0 5500k -maxrate:v:0 6000k -bufsize:v:0 11000k \
    -c:a:0 aac -b:a:0 128k -ar:0 48000 -ac:0 2 -g:v:0 $((SEG_DURATION*30)) -keyint_min:v:0 $((SEG_DURATION*30)) -sc_threshold:v:0 0 \
    -map "[v720s]"  -map a:0? -c:v:1 libx264 -profile:v:1 high -level:v:1 4.0 -preset veryfast -b:v:1 3000k -maxrate:v:1 3300k -bufsize:v:1 6000k \
    -c:a:1 aac -b:a:1 128k -ar:1 48000 -ac:1 2 -g:v:1 $((SEG_DURATION*30)) -keyint_min:v:1 $((SEG_DURATION*30)) -sc_threshold:v:1 0 \
    -map "[v540s]"  -map a:0? -c:v:2 libx264 -profile:v:2 main -level:v:2 3.1 -preset veryfast -b:v:2 1800k -maxrate:v:2 2000k -bufsize:v:2 3600k \
    -c:a:2 aac -b:a:2 96k  -ar:2 48000 -ac:2 2 -g:v:2 $((SEG_DURATION*30)) -keyint_min:v:2 $((SEG_DURATION*30)) -sc_threshold:v:2 0 \
    -map "[v480s]"  -map a:0? -c:v:3 libx264 -profile:v:3 main -level:v:3 3.1 -preset veryfast -b:v:3 1200k -maxrate:v:3 1320k -bufsize:v:3 2400k \
    -c:a:3 aac -b:a:3 96k  -ar:3 48000 -ac:3 2 -g:v:3 $((SEG_DURATION*30)) -keyint_min:v:3 $((SEG_DURATION*30)) -sc_threshold:v:3 0 \
    -f hls -hls_time "$SEG_DURATION" -hls_list_size 12 -hls_flags delete_segments+append_list+independent_segments+temp_file \
    -master_pl_name master.m3u8 \
    -hls_segment_filename "$HLS_ROOT/%v/segment_%07d.ts" \
    -var_stream_map "v:0,a:0 v:1,a:1 v:2,a:2 v:3,a:3" \
    "$HLS_ROOT/%v/index.m3u8"

  # If ffmpeg exits (e.g., due to input changes), wait briefly and rebuild
  sleep 2
done