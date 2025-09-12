#!/bin/sh
set -eu

# =========================
# Bash 24/7 Channel Runner
# =========================
# Environment (override as needed)
MEDIA_ROOT="${MEDIA_ROOT:-/volume1/web/Boomerang-Oldies/boomerang_media}"
HLS_ROOT="${HLS_ROOT:-/volume1/web/Boomerang-Oldies/boomerang_hls/channel1}"

TZ_NAME="${TZ_NAME:-America/Phoenix}"
SEG_DURATION="${SEG_DURATION:-4}"

# Weights (coarse, 0.0-1.0)
WEEKDAY_TJ_WEIGHT="${WEEKDAY_TJ_WEIGHT:-0.3}"
WEEKDAY_OTH_WEIGHT="${WEEKDAY_OTH_WEIGHT:-0.7}"
WEEKEND_TJ_WEIGHT="${WEEKEND_TJ_WEIGHT:-0.7}"
WEEKEND_OTH_WEIGHT="${WEEKEND_OTH_WEIGHT:-0.3}"

FFMPEG_BIN="${FFMPEG_BIN:-ffmpeg}"
FFPROBE_BIN="${FFPROBE_BIN:-ffprobe}"

# Operational toggles
SINGLE_VARIANT="${SINGLE_VARIANT:-1}"    # 1: write HLS to index.m3u8 (720p only). 0: ABR variants with master.m3u8
SKIP_PROBE="${SKIP_PROBE:-1}"            # 1: do not require ffprobe for duration check
PROGRESS="${PROGRESS:-1}"                # 1: draw progress bar if total duration is known
LOG="$HLS_ROOT/controller.log"
EPG_PATH="$(dirname "$HLS_ROOT")/../epg.xml"

banner() {
cat <<'ASCII'
 _           _        _       _   _       _  __ _          _   _____      _                 _  ______ _     _        _      _    
| |         | |      ( )     | | | |     (_)/ _(_)        | | /  ___|    | |               | | |  _  (_)   | |      (_)    | |   
| |    _   _| | _____|/ ___  | | | |_ __  _| |_ _  ___  __| | \ `--.  ___| |__   ___   ___ | | | | | |_ ___| |_ _ __ _  ___| |_  
| |   | | | | |/ / _ \ / __| | | | | '_ \| |  _| |/ _ \/ _` |  `--. \/ __| '_ \ / _ \ / _ \| | | | | | / __| __| '__| |/ __| __| 
| |___| |_| |   <  __/ \__ \ | |_| | | | | | | | |  __/ (_| | /\__/ / (__| | | | (_) | (_) | | | |/ /| \__ \ |_| |  | | (__| |_  
\_____/\__,_|_|\_\___| |___/  \___/|_| |_|_|_| |_|\___|\__,_| \____/ \___|_| |_|\___/ \___/|_| |___/ |_|___/\__|_|  |_|\___|\__| 
                                                                                                                                 
                                                                                                                                 
______                                                         _____ _     _ _                                                   
| ___ \                                                       |  _  | |   | (_)                                                  
| |_/ / ___   ___  _ __ ___   ___ _ __ __ _ _ __   __ _ ______| | | | | __| |_  ___  ___                                         
| ___ \/ _ \ / _ \| '_ ` _ \ / _ \ '__/ _` | '_ \ / _` |______| | | | |/ _` | |/ _ \/ __|                                        
| |_/ / (_) | (_) | | | | | |  __/ | | (_| | | | | (_| |      \ \_/ / | (_| | |  __/\__ \                                        
\____/ \___/ \___/|_| |_| |_|\___|_|  \__,_|_| |_|\__, |       \___/|_|\__,_|_|\___||___/                                        
                                                   __/ |                                                                         
                                                  |___/                                                                          
ASCII
}

# ---- progress bar helpers (from your snippet) ----
BATCHSIZE=1
BAR_CHAR='#'
EMPTY_CHAR='.'

fatal() {
  echo '[FATAL]' "$@" >&2
  exit 1
}

progress_bar() {
  current=$1
  len=$2
  [ "$len" -gt 0 ] || return 0
  # ensure LINES/COLUMNS are set
  : >/dev/null
  perc_done=$((current * 100 / len))
  suffix=" $current/$len ($perc_done%)"
  # Fallback if COLUMNS not set
  cols="${COLUMNS:-80}"
  lines="${LINES:-24}"
  length=$((cols - ${#suffix} - 2))
  [ "$length" -lt 10 ] && length=10
  num_bars=$((perc_done * length / 100))

  i=0; s='['
  while [ "$i" -lt "$num_bars" ]; do s="$s$BAR_CHAR"; i=$((i+1)); done
  while [ "$i" -lt "$length" ]; do s="$s$EMPTY_CHAR"; i=$((i+1)); done
  s="$s]$suffix"

  printf '\e7'        # save cursor
    printf '\e[%d;%dH' "$lines" 0
    printf '\e[0K'
    printf '%s' "$s"
  printf '\e8'        # restore cursor
}

init_term() {
  printf '\n'
  printf '\e7'
    lines="${LINES:-24}"
    printf '\e[%d;%dr' 0 "$((lines - 1))"
  printf '\e8'
  printf '\e[1A'
}

deinit_term() {
  printf '\e7'
    lines="${LINES:-24}"
    printf '\e[%d;%dr' 0 "$lines"
    printf '\e[%d;%dH' "$lines" 0
    printf '\e[0K'
  printf '\e8'
}

hhmmss_to_seconds() {
  t="$1"
  IFS=':' read -r hh mm ss <<<"$t"
  ss_int="${ss%.*}"
  echo $((10#$hh*3600 + 10#$mm*60 + 10#$ss_int))
}

export TZ="$TZ_NAME"

mkdir -p "$HLS_ROOT" "$HLS_ROOT/state"
if [ "$SINGLE_VARIANT" = "0" ]; then
  mkdir -p "$HLS_ROOT/0" "$HLS_ROOT/1" "$HLS_ROOT/2" "$HLS_ROOT/3"
fi

log() { printf '[%s] %s\n' "$(date '+%F %T')" "$*" | tee -a "$LOG" >&2; }

is_video() {
  case "${1##*.}" in
    mp4|MP4|mkv|MKV|mov|MOV|m4v|M4V|avi|AVI) return 0 ;;
    *) return 1 ;;
  esac
}

has_ffprobe() { command -v "$FFPROBE_BIN" >/dev/null 2>&1; }

is_playable() {
  p="$1"
  [ -f "$p" ] || return 1
  is_video "$p" || return 1
  if [ "$SKIP_PROBE" = "1" ]; then
    return 0
  fi
  if has_ffprobe; then
    dur="$("$FFPROBE_BIN" -v error -show_entries format=duration -of default=nw=1:nk=1 "$p" 2>/dev/null || true)"
    [ -n "$dur" ] && [ "$(printf '%.0f' "${dur%.*}" 2>/dev/null || echo 0)" -gt 0 ]
    return
  else
    log "Warning: ffprobe not found; continuing without duration validation (set SKIP_PROBE=1 or set FFMPEG_BIN/FFPROBE_BIN)."
    return 0
  fi
}

season_tag() {
  m="$(date +%m)"
  [ "$m" = "10" ] && { echo "halloween"; return; }
  [ "$m" = "12" ] && { echo "winter"; return; }
  echo "standard"
}

# Weighted category selection (weekend vs weekday)
pick_category() {
  dow="$(date +%u)" # 1..7
  # Sunday movie from 12:00
  if [ "$dow" = "7" ]; then
    hour="$(date +%H)"
    if [ "$hour" -ge 12 ] && ls "$MEDIA_ROOT/movies/tom_and_jerry"/* 1>/dev/null 2>&1; then
      echo "tjm"; return
    fi
  fi
  if [ "$dow" -ge 6 ]; then
    r=$(( RANDOM % 100 ))
    thr=$(printf '%s' "$WEEKEND_TJ_WEIGHT" | awk '{print int($1*100)}')
    [ "$r" -lt "$thr" ] && echo "tje" || echo "others"
  else
    r=$(( RANDOM % 100 ))
    thr=$(printf '%s' "$WEEKDAY_TJ_WEIGHT" | awk '{print int($1*100)}')
    [ "$r" -lt "$thr" ] && echo "tje" || echo "others"
  fi
}

# Round-robin per show; chooses a random show folder first (POSIX sh)
next_from_show() {
  shows_root="$1"      # e.g., $MEDIA_ROOT/episodes/tom_and_jerry
  state_prefix="$2"    # "tje" or "others"
  [ -d "$shows_root" ] || return 1
  shows="$(find "$shows_root" -mindepth 1 -maxdepth 1 -type d -print 2>/dev/null)"
  [ -n "$shows" ] || return 1
  # random show
  sel="$(printf '%s\n' "$shows" | awk 'BEGIN{srand()}{a[NR]=$0}END{if(NR>0)print a[int(rand()*NR)+1]}')"
  # collect playable files recursively (skip _bumpers)
  files="$(find "$sel" -type d -name "_bumpers" -prune -o -type f -print 2>/dev/null | while IFS= read -r f; do if is_playable "$f"; then printf '%s\n' "$f"; fi; done)"
  [ -n "$files" ] || return 1
  count="$(printf '%s\n' "$files" | wc -l | awk '{print $1}')"
  base="$(basename "$sel")"
  idx_file="$HLS_ROOT/state/${state_prefix}_${base}.idx"
  idx=0; [ -f "$idx_file" ] && idx="$(cat "$idx_file" 2>/dev/null || echo 0)"
  idx=$(( idx % count ))
  # pick Nth line (1-based)
  n=$(( idx + 1 ))
  sel_file="$(printf '%s\n' "$files" | sed -n "${n}p")"
  [ -n "$sel_file" ] || return 1
  printf '%s\0' "$sel_file"
  echo $(( (idx + 1) % count )) > "$idx_file"
  return 0
}

# Rotation helpers for continuity/promos (POSIX sh)
rotate_one() {
  dir="$1"; key="$2"
  [ -d "$dir" ] || return 0
  files="$(ls -1 "$dir" 2>/dev/null | sed "s|^|$dir/|")"
  [ -n "$files" ] || return 0
  count="$(printf '%s\n' "$files" | wc -l | awk '{print $1}')"
  state="$HLS_ROOT/state/${key}.idx"
  idx=0; [ -f "$state" ] && idx="$(cat "$state" 2>/dev/null || echo 0)"
  idx=$(( idx % count ))
  n=$(( idx + 1 ))
  sel="$(printf '%s\n' "$files" | sed -n "${n}p")"
  [ -n "$sel" ] || return 0
  printf '%s\n' "$sel"
  echo $(( (idx + 1) % count )) > "$state"
}

rotate_all() {
  dir="$1"; key="$2"
  [ -d "$dir" ] || return 0
  files="$(ls -1 "$dir" 2>/dev/null | sed "s|^|$dir/|")"
  [ -n "$files" ] || return 0
  count="$(printf '%s\n' "$files" | wc -l | awk '{print $1}')"
  state="$HLS_ROOT/state/${key}.start"
  start=0; [ -f "$state" ] && start="$(cat "$state" 2>/dev/null || echo 0)"
  start=$(( start % count ))
  # print from start+1 .. count, then 1 .. start
  i=$(( start + 1 ))
  while [ "$i" -le "$count" ]; do
    printf '%s\n' "$files" | sed -n "${i}p"
    i=$(( i + 1 ))
  done
  i=1
  while [ "$i" -le "$start" ]; do
    printf '%s\n' "$files" | sed -n "${i}p"
    i=$(( i + 1 ))
  done
  echo $(( (start + 1) % count )) > "$state"
}

write_concat() {
  season="$(season_tag)"
  wbrb="$MEDIA_ROOT/bumpers/wbrb/$season"
  theater="$MEDIA_ROOT/bumpers/theater/$season"; [ -d "$theater" ] || theater="$MEDIA_ROOT/bumpers/theater/standard"
  promos="$MEDIA_ROOT/promos/$season"

  {
    printf 'ffconcat version 1.0\n'

    catg="$(pick_category)"
    case "$catg" in
      tjm)
        # Pick first playable movie
        for f in "$MEDIA_ROOT/movies/tom_and_jerry"/*; do
          [ -f "$f" ] || continue
          if is_playable "$f"; then
            printf "file '%s'\n" "$f"
            # End-of-movie break (simplified in bash version)
            rotate_all "$theater" "theater"   | while IFS= read -r x; do [ -f "$x" ] && printf "file '%s'\n" "$x"; done
            rotate_all "$promos"  "promos"    | while IFS= read -r x; do [ -f "$x" ] && printf "file '%s'\n" "$x"; done
            # movie next bumpers (optional)
            rotate_one "$MEDIA_ROOT/movies/tom_and_jerry/_bumpers/next" "movie_next" | while IFS= read -r x; do [ -f "$x" ] && printf "file '%s'\n" "$x"; done
            return
          fi
        done
        # fallback to episodes
        catg="tje"
        ;;
    esac

    if [ "$catg" = "tje" ]; then
      if ep_path="$(next_from_show "$MEDIA_ROOT/episodes/tom_and_jerry" "tje")"; then
        ep="$(printf '%s' "$ep_path")"
        printf "file '%s'\n" "$ep"
        # Between-episodes break
        rotate_all "$wbrb" "wbrb" | while IFS= read -r x; do [ -f "$x" ] && printf "file '%s'\n" "$x"; done
        # derive show root (stop at tom_and_jerry level)
        show_root="$(dirname "$ep")"
        while [ "$(basename "$show_root")" != "tom_and_jerry" ] && [ "$(dirname "$show_root")" != "$show_root" ]; do
          parent="$(dirname "$show_root")"
          [ "$(basename "$parent")" = "tom_and_jerry" ] && break
          show_root="$parent"
        done
        rotate_one "$show_root/_bumpers/more" "coming_up_tv" | while IFS= read -r x; do [ -f "$x" ] && printf "file '%s'\n" "$x"; done
        rotate_all "$promos" "promos" | while IFS= read -r x; do [ -f "$x" ] && printf "file '%s'\n" "$x"; done
        rotate_one "$show_root/_bumpers/next" "next_tv" | while IFS= read -r x; do [ -f "$x" ] && printf "file '%s'\n" "$x"; done
        return
      else
        catg="others"
      fi
    fi

    if [ "$catg" = "others" ]; then
      if ep_path="$(next_from_show "$MEDIA_ROOT/episodes/others" "others")"; then
        ep="$(printf '%s' "$ep_path")"
        printf "file '%s'\n" "$ep"
        rotate_all "$wbrb" "wbrb" | while IFS= read -r x; do [ -f "$x" ] && printf "file '%s'\n" "$x"; done
        show_root="$(dirname "$ep")"
        while [ "$(basename "$show_root")" != "others" ] && [ "$(dirname "$show_root")" != "$show_root" ]; do
          parent="$(dirname "$show_root")"
          [ "$(basename "$parent")" = "others" ] && break
          show_root="$parent"
        done
        rotate_one "$show_root/_bumpers/more" "coming_up_tv" | while IFS= read -r x; do [ -f "$x" ] && printf "file '%s'\n" "$x"; done
        rotate_all "$promos" "promos" | while IFS= read -r x; do [ -f "$x" ] && printf "file '%s'\n" "$x"; done
        rotate_one "$show_root/_bumpers/next" "next_tv" | while IFS= read -r x; do [ -f "$x" ] && printf "file '%s'\n" "$x"; done
      fi
    fi
  } > "$HLS_ROOT/current.ffconcat"

  lines="$(wc -l < "$HLS_ROOT/current.ffconcat" 2>/dev/null || echo 0)"
  log "Concat written: $lines lines -> $HLS_ROOT/current.ffconcat"
}

write_epg_stub() {
  now_utc="$(date -u +%Y%m%d%H%M%S)\ +0000"
  end_utc="$(date -u -d '+30 minutes' +%Y%m%d%H%M%S)\ +0000"
  {
    echo '<?xml version="1.0" encoding="UTF-8"?>'
    echo '<tv generator-info-name="bash-controller">'
    echo '  <channel id="boomerang-oldies.us">'
    echo '    <display-name>Boomerang Oldies</display-name>'
    echo '    <icon src="https://raw.githubusercontent.com/tv-logo/tv-logos/master/countries/united-states/boomerang-us.png"/>'
    echo '  </channel>'
    echo "  <programme start=\"$now_utc\" stop=\"$end_utc\" channel=\"boomerang-oldies.us\">"
    echo '    <title lang="en">Programme</title>'
    echo '    <category lang="en">Show</category>'
    echo '  </programme>'
    echo '</tv>'
  } > "$EPG_PATH"
}

run_ffmpeg() {
  # Clean old (top-level) manifests/segments if any
  find "$HLS_ROOT" -maxdepth 1 -type f \( -name "*.m3u8" -o -name "*.ts" \) -delete 2>/dev/null || true

  # Calculate total duration (seconds) for progress (optional)
  total_sec=0
  if [ "$PROGRESS" = "1" ] && has_ffprobe; then
    # Sum durations for each file entry in concat
    while IFS= read -r line; do
      case "$line" in
        file\ \'*\') p="${line#file \'}"; p="${p%\' }"; p="${p%\'}"
          dur="$("$FFPROBE_BIN" -v error -show_entries format=duration -of default=nw=1:nk=1 "$p" 2>/dev/null || true)"
          if [ -n "$dur" ]; then
            sec="$(printf '%.0f' "${dur%.*}" 2>/dev/null || echo 0)"
            total_sec=$(( total_sec + sec ))
          fi
        ;;
      esac
    done < "$HLS_ROOT/current.ffconcat"
    [ "$total_sec" -gt 0 ] || PROGRESS=0
  else
    PROGRESS=0
  fi

  # If progress enabled, prepare a FIFO to parse ffmpeg stderr for time=...
  fifo=""
  if [ "$PROGRESS" = "1" ]; then
    fifo="$HLS_ROOT/ffmpeg.err"
    rm -f "$fifo" 2>/dev/null || true
    mkfifo "$fifo"
    init_term
    # Reader: updates progress bar based on time=
    (
      current_sec=0
      while IFS= read -r ln; do
        t="$(printf '%s' "$ln" | sed -n 's/.*time=\([0-9][0-9]:[0-9][0-9]:[0-9][0-9]\(\.[0-9][0-9]\)\?\).*/\1/p')"
        if [ -n "$t" ]; then
          s="$(hhmmss_to_seconds "$t")"
          if [ "$s" -gt "$current_sec" ]; then current_sec="$s"; fi
          [ "$current_sec" -gt "$total_sec" ] && current_sec="$total_sec"
          progress_bar "$current_sec" "$total_sec"
        fi
      done < "$fifo"
      deinit_term
    ) &
    reader_pid=$!
  fi

  if [ "$SINGLE_VARIANT" = "1" ]; then
    log "Starting ffmpeg single-variant -> $HLS_ROOT/index.m3u8"
    if [ "$PROGRESS" = "1" ]; then
      "$FFMPEG_BIN" -hide_banner -v info -y \
        -re -safe 0 -f concat -i "$HLS_ROOT/current.ffconcat" \
        -filter:v "scale=w=1280:h=720:force_original_aspect_ratio=decrease:eval=frame,setsar=1" \
        -c:v libx264 -profile:v high -level 4.0 -preset veryfast \
        -b:v 3000k -maxrate 3300k -bufsize 6000k \
        -c:a aac -b:a 128k -ar 48000 -ac 2 \
        -g $((SEG_DURATION*30)) -keyint_min $((SEG_DURATION*30)) -sc_threshold 0 \
        -f hls -hls_time "$SEG_DURATION" -hls_list_size 12 -hls_flags delete_segments+append_list+independent_segments+temp_file \
        "$HLS_ROOT/index.m3u8" 2> "$fifo"
    else
      "$FFMPEG_BIN" -hide_banner -v info -y \
        -re -safe 0 -f concat -i "$HLS_ROOT/current.ffconcat" \
        -filter:v "scale=w=1280:h=720:force_original_aspect_ratio=decrease:eval=frame,setsar=1" \
        -c:v libx264 -profile:v high -level 4.0 -preset veryfast \
        -b:v 3000k -maxrate 3300k -bufsize 6000k \
        -c:a aac -b:a 128k -ar 48000 -ac 2 \
        -g $((SEG_DURATION*30)) -keyint_min $((SEG_DURATION*30)) -sc_threshold 0 \
        -f hls -hls_time "$SEG_DURATION" -hls_list_size 12 -hls_flags delete_segments+append_list+independent_segments+temp_file \
        "$HLS_ROOT/index.m3u8"
    fi
  else
    log "Starting ffmpeg ABR -> $HLS_ROOT/master.m3u8"
    if [ "$PROGRESS" = "1" ]; then
      "$FFMPEG_BIN" -hide_banner -v info -y \
        -re -safe 0 -f concat -i "$HLS_ROOT/current.ffconcat" \
        -filter_complex "[0:v]split=4[v1080][v720][v540][v480]; \
          [v1080]scale=w=1920:h=1080:force_original_aspect_ratio=decrease:eval=frame,setsar=1[v1080s]; \
          [v720] scale=w=1280:h=720:force_original_aspect_ratio=decrease:eval=frame,setsar=1[v720s]; \
          [v540] scale=w=960:h=540:force_original_aspect_ratio=decrease:eval=frame,setsar=1[v540s]; \
          [v480] scale=w=854:h=480:force_original_aspect_ratio=decrease:eval=frame,setsar=1[v480s]" \
        -map "[v1080s]" -c:v:0 libx264 -profile:v:0 high -level:v:0 4.1 -preset veryfast -b:v:0 5500k -maxrate:v:0 6000k -bufsize:v:0 11000k \
        -map "[v720s]"  -c:v:1 libx264 -profile:v:1 high -level:v:1 4.0 -preset veryfast -b:v:1 3000k -maxrate:v:1 3300k -bufsize:v:1 6000k \
        -map "[v540s]"  -c:v:2 libx264 -profile:v:2 main -level:v:2 3.1 -preset veryfast -b:v:2 1800k -maxrate:v:2 2000k -bufsize:v:2 3600k \
        -map "[v480s]"  -c:v:3 libx264 -profile:v:3 main -level:v:3 3.1 -preset veryfast -b:v:3 1200k -maxrate:v:3 1320k -bufsize:v:3 2400k \
        -f hls -hls_time "$SEG_DURATION" -hls_list_size 12 -hls_flags delete_segments+append_list+independent_segments+temp_file \
        -master_pl_name master.m3u8 \
        -hls_segment_filename "$HLS_ROOT/%v/segment_%07d.ts" \
        -var_stream_map "v:0 v:1 v:2 v:3" \
        "$HLS_ROOT/%v/index.m3u8" 2> "$fifo"
    else
      "$FFMPEG_BIN" -hide_banner -v info -y \
        -re -safe 0 -f concat -i "$HLS_ROOT/current.ffconcat" \
        -filter_complex "[0:v]split=4[v1080][v720][v540][v480]; \
          [v1080]scale=w=1920:h=1080:force_original_aspect_ratio=decrease:eval=frame,setsar=1[v1080s]; \
          [v720] scale=w=1280:h=720:force_original_aspect_ratio=decrease:eval=frame,setsar=1[v720s]; \
          [v540] scale=w=960:h=540:force_original_aspect_ratio=decrease:eval=frame,setsar=1[v540s]; \
          [v480] scale=w=854:h=480:force_original_aspect_ratio=decrease:eval=frame,setsar=1[v480s]" \
        -map "[v1080s]" -c:v:0 libx264 -profile:v:0 high -level:v:0 4.1 -preset veryfast -b:v:0 5500k -maxrate:v:0 6000k -bufsize:v:0 11000k \
        -map "[v720s]"  -c:v:1 libx264 -profile:v:1 high -level:v:1 4.0 -preset veryfast -b:v:1 3000k -maxrate:v:1 3300k -bufsize:v:1 6000k \
        -map "[v540s]"  -c:v:2 libx264 -profile:v:2 main -level:v:2 3.1 -preset veryfast -b:v:2 1800k -maxrate:v:2 2000k -bufsize:v:2 3600k \
        -map "[v480s]"  -c:v:3 libx264 -profile:v:3 main -level:v:3 3.1 -preset veryfast -b:v:3 1200k -maxrate:v:3 1320k -bufsize:v:3 2400k \
        -f hls -hls_time "$SEG_DURATION" -hls_list_size 12 -hls_flags delete_segments+append_list+independent_segments+temp_file \
        -master_pl_name master.m3u8 \
        -hls_segment_filename "$HLS_ROOT/%v/segment_%07d.ts" \
        -var_stream_map "v:0 v:1 v:2 v:3" \
        "$HLS_ROOT/%v/index.m3u8"
    fi
  fi

  # Cleanup FIFO reader if used
  if [ "$PROGRESS" = "1" ] && [ -n "${fifo:-}" ]; then
    # Give reader a moment to finish
    sleep 0.2
    deinit_term
    kill "$reader_pid" 2>/dev/null || true
    rm -f "$fifo" 2>/dev/null || true
  fi
}

log "Starting bash controller (MEDIA_ROOT=$MEDIA_ROOT, HLS_ROOT=$HLS_ROOT, SINGLE_VARIANT=$SINGLE_VARIANT, SKIP_PROBE=$SKIP_PROBE)"
while true; do
  write_concat
  write_epg_stub
  run_ffmpeg
  # If ffmpeg exits (end of concat or error), rebuild and continue
  sleep 2
done