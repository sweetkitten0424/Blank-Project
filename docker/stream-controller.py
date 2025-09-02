#!/usr/bin/env python3
import os
import sys
import time
import signal
import subprocess
import random
from datetime import datetime, timedelta
import pytz
import yaml
from dateutil.rrule import rrule, WEEKLY

# Configuration paths
MEDIA_ROOT = os.environ.get("MEDIA_ROOT", "/app/media")
HLS_ROOT = os.environ.get("HLS_ROOT", "/app/hls/channel1")
SEG_DURATION = int(os.environ.get("SEG_DURATION", "4"))
TZ_NAME = os.environ.get("TZ_NAME", "America/Phoenix")
EPG_HORIZON_HOURS = int(os.environ.get("EPG_HORIZON_HOURS", "48"))
ALLOW_OVERRUN = os.environ.get("ALLOW_OVERRUN", "1") == "1"

SCHEDULE_FILE = os.environ.get("SCHEDULE_FILE", os.path.join(MEDIA_ROOT, "schedule.yml"))
BUMPERS_DIR = os.path.join(MEDIA_ROOT, "bumpers", "wbrb")
PROMOS_DIR = os.path.join(MEDIA_ROOT, "promos")
TJE_DIR = os.path.join(MEDIA_ROOT, "episodes", "tom_and_jerry")
OTHERS_DIR = os.path.join(MEDIA_ROOT, "episodes", "others")
TJM_DIR = os.path.join(MEDIA_ROOT, "movies", "tom_and_jerry")

FFMPEG_BIN = os.environ.get("FFMPEG_BIN", "ffmpeg")

tz = pytz.timezone(TZ_NAME)

def list_media(dirpath, exts=(".mp4", ".mkv", ".mov", ".m4v")):
    out = []
    if not os.path.isdir(dirpath):
        return out
    for n in sorted(os.listdir(dirpath)):
        p = os.path.join(dirpath, n)
        if os.path.isfile(p) and p.lower().endswith(exts):
            out.append(p)
    return out

def rotate_list(lst, index_state_path):
    if not lst:
        return lst, None
    idx = 0
    if os.path.exists(index_state_path):
        try:
            with open(index_state_path, "r") as f:
                idx = int(f.read().strip())
        except Exception:
            idx = 0
    idx = idx % len(lst)
    selection = lst[idx]
    with open(index_state_path, "w") as f:
        f.write(str((idx + 1) % len(lst)))
    return lst, selection

def build_rotation_sequence(content_paths, bumpers, promos):
    # Returns a flat list: content, all bumpers (round-robin starting point), all promos (round-robin starting point)
    # Bumpers and promos rotate starting item across breaks
    seq = []
    if not content_paths:
        return seq
    seq.extend(content_paths)
    # bumpers rotation
    if bumpers:
        # store rotation state
        bumpers_state = os.path.join(HLS_ROOT, ".bumpers_index")
        if os.path.exists(bumpers_state):
            try:
                start = int(open(bumpers_state).read().strip())
            except Exception:
                start = 0
        else:
            start = 0
        order = list(range(len(bumpers)))
        order = order[start:] + order[:start]
        # update state for next break
        with open(bumpers_state, "w") as f:
            f.write(str((start + 1) % len(bumpers)))
        for i in order:
            seq.append(bumpers[i])
    # promos rotation
    if promos:
        promos_state = os.path.join(HLS_ROOT, ".promos_index")
        if os.path.exists(promos_state):
            try:
                start = int(open(promos_state).read().strip())
            except Exception:
                start = 0
        else:
            start = 0
        order = list(range(len(promos)))
        order = order[start:] + order[:start]
        with open(promos_state, "w") as f:
            f.write(str((start + 1) % len(promos)))
        for i in order:
            seq.append(promos[i])
    return seq

def next_rule(now_local):
    # Determine what category to play now and next by schedule rules:
    # - Sat/Sun: Tom & Jerry episodes all day
    # - Sun at 12:00 local: Tom & Jerry movie block begins; allow overrun means movie starts at or after 12:00 when the current item completes
    # - Mon-Fri: Others all day
    weekday = now_local.weekday()  # Mon=0 .. Sun=6
    if weekday >= 5:
        # Weekend
        if weekday == 6:
            # Sunday: movie from 12:00 onward
            movie_start = now_local.replace(hour=12, minute=0, second=0, microsecond=0)
            if now_local >= movie_start:
                return "tjm"  # Tom & Jerry Movie
            else:
                return "tje"  # Tom & Jerry Episodes until movie start
        else:
            return "tje"  # Saturday episodes all day
    else:
        return "others"  # Weekdays

def compute_timeline(start_dt_local, horizon_hours):
    # Build a list of items [(start_dt_local, category)] across horizon applying overrun logic by item boundaries
    # Since we allow overrun, we simply set category based on the time we START each new content item.
    timeline = []
    cur = start_dt_local
    end = start_dt_local + timedelta(hours=horizon_hours)
    while cur < end:
        cat = next_rule(cur)
        timeline.append((cur, cat))
        # approximate step: we step by a placeholder duration, actual durations determined by media lengths.
        # We'll expand to media items sequence later. For planning purpose, step by 5 minutes to reevaluate category regularly.
        cur += timedelta(minutes=5)
    return timeline

def write_epg(epg_path, channel_id, channel_name, logo, schedule_items):
    # schedule_items: list of dicts with start_dt_utc, stop_dt_utc, title, category
    # XMLTV
    lines = []
    lines.append('<?xml version="1.0" encoding="UTF-8"?>')
    lines.append('<tv generator-info-name="boomerang-controller">')
    lines.append(f'  <channel id="{channel_id}">')
    lines.append(f'    <display-name>{channel_name}</display-name>')
    if logo:
        lines.append(f'    <icon src="{logo}"/>')
    lines.append('  </channel>')
    for it in schedule_items:
        start = it["start_dt_utc"].strftime("%Y%m%d%H%M%S +0000")
        stop = it["stop_dt_utc"].strftime("%Y%m%d%H%M%S +0000")
        title = it["title"]
        category = it.get("category", "")
        lines.append(f'  <programme start="{start}" stop="{stop}" channel="{channel_id}">')
        lines.append(f'    <title lang="en">{title}</title>')
        if category:
            lines.append(f'    <category lang="en">{category}</category>')
        lines.append('  </programme>')
    lines.append('</tv>')
    with open(epg_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))

def get_duration_seconds(path):
    # Use ffprobe to get duration
    try:
        import json
        cmd = [
            FFMPEG_BIN.replace("ffmpeg", "ffprobe"),
            "-v", "error", "-select_streams", "v:0",
            "-show_entries", "format=duration",
            "-of", "json", path
        ]
        out = subprocess.check_output(cmd, stderr=subprocess.STDOUT).decode("utf-8", errors="ignore")
        data = json.loads(out)
        dur = float(data.get("format", {}).get("duration", 0))
        if dur <= 0:
            return None
        return int(dur)
    except Exception:
        return None

def ensure_dirs():
    os.makedirs(HLS_ROOT, exist_ok=True)
    os.makedirs(os.path.dirname(HLS_ROOT), exist_ok=True)

def build_concat_sequence(now_local, horizon_hours):
    # Build a concrete media sequence for the horizon with interstitials
    tje_eps = list_media(TJE_DIR)
    others_eps = list_media(OTHERS_DIR)
    tj_movies = list_media(TJM_DIR)
    bumpers = list_media(BUMPERS_DIR)
    promos = list_media(PROMOS_DIR)

    if not tje_eps and not others_eps:
        raise RuntimeError("No episode media found. Populate media/episodes/...")

    # rotation states
    states_dir = HLS_ROOT
    def next_from(pool, state_name):
        if not pool:
            return None
        st = os.path.join(states_dir, state_name)
        idx = 0
        if os.path.exists(st):
            try:
                idx = int(open(st).read().strip())
            except Exception:
                idx = 0
        sel = pool[idx % len(pool)]
        with open(st, "w") as f:
            f.write(str((idx + 1) % len(pool)))
        return sel

    seq = []  # list of dicts: {path, start_local, stop_local, title, category}
    cur = now_local
    end_local = now_local + timedelta(hours=horizon_hours)

    while cur < end_local:
        cat = next_rule(cur)
        if cat == "tje":
            content = next_from(tje_eps, ".tje_idx")
            title = f"Tom and Jerry - Episode"
        elif cat == "tjm":
            content = next_from(tj_movies, ".tjm_idx")
            title = f"Tom and Jerry - Movie"
        else:
            content = next_from(others_eps, ".others_idx")
            title = "Show"
        if not content:
            # fallback: try others if selected pool empty
            pools = [tje_eps, others_eps, tj_movies]
            titles = ["Tom and Jerry - Episode", "Show", "Tom and Jerry - Movie"]
            found = None
            ttitle = None
            for pool, tt in zip(pools, titles):
                if pool:
                    found = next_from(pool, f".fallback_{tt.replace(' ','_')}")
                    ttitle = tt
                    break
            if not found:
                break
            content = found
            title = ttitle

        dur = get_duration_seconds(content) or 600  # default 10 min if unknown
        start_local = cur

        # compute intended stop depending on overrun and category edges
        if cat == "tjm":
            # movies can run long; schedule next item after completion
            stop_local = start_local + timedelta(seconds=dur)
        elif not ALLOW_OVERRUN:
            # trim to next category edge (not used here but kept for completeness)
            stop_local = start_local + timedelta(seconds=dur)
        else:
            # allow overrun
            stop_local = start_local + timedelta(seconds=dur)

        # append main content
        seq.append({
            "path": content,
            "start_local": start_local,
            "stop_local": stop_local,
            "title": title,
            "category": cat
        })
        cur = stop_local  # next item starts after main content

        # Interstitials between items: WBRB bumpers then all promos
        inters = build_rotation_sequence([], bumpers, promos)
        for ipath in inters:
            idur = get_duration_seconds(ipath) or 30
            istart = cur
            istop = istart + timedelta(seconds=idur)
            seq.append({
                "path": ipath,
                "start_local": istart,
                "stop_local": istop,
                "title": "Interstitial",
                "category": "interstitial"
            })
            cur = istop

    return seq

def write_ffconcat(seq, path):
    with open(path, "w", encoding="utf-8") as f:
        f.write("ffconcat version 1.0\n")
        for it in seq:
            f.write(f"file '{it['path']}'\n")

def spawn_ffmpeg(concat_path):
    # ABR pipeline same as previous script
    os.makedirs(HLS_ROOT, exist_ok=True)
    # wipe old HLS manifests to force a clean start on schedule change
    for fn in os.listdir(HLS_ROOT):
        if fn.endswith(".m3u8") or fn.endswith(".ts"):
            try:
                os.remove(os.path.join(HLS_ROOT, fn))
            except Exception:
                pass
    cmd = [
        FFMPEG_BIN, "-hide_banner", "-v", "warning",
        "-re", "-safe", "0", "-f", "concat", "-i", concat_path,
        "-filter_complex",
        "[0:v]split=4[v1080][v720][v540][v480];"
        "[v1080]scale=w=1920:h=1080:force_original_aspect_ratio=decrease:eval=frame,setsar=1[v1080s];"
        "[v720] scale=w=1280:h=720:force_original_aspect_ratio=decrease:eval=frame,setsar=1[v720s];"
        "[v540] scale=w=960:h=540:force_original_aspect_ratio=decrease:eval=frame,setsar=1[v540s];"
        "[v480] scale=w=854:h=480:force_original_aspect_ratio=decrease:eval=frame,setsar=1[v480s]",
        "-map", "[v1080s]", "-map", "a:0?", "-c:v:0", "libx264", "-profile:v:0", "high", "-level:v:0", "4.1", "-preset", "veryfast",
        "-b:v:0", "5500k", "-maxrate:v:0", "6000k", "-bufsize:v:0", "11000k", "-c:a:0", "aac", "-b:a:0", "128k", "-ar:0", "48000", "-ac:0", "2",
        "-g:v:0", str(SEG_DURATION*30), "-keyint_min:v:0", str(SEG_DURATION*30), "-sc_threshold:v:0", "0",
        "-map", "[v720s]", "-map", "a:0?", "-c:v:1", "libx264", "-profile:v:1", "high", "-level:v:1", "4.0", "-preset", "veryfast",
        "-b:v:1", "3000k", "-maxrate:v:1", "3300k", "-bufsize:v:1", "6000k", "-c:a:1", "aac", "-b:a:1", "128k", "-ar:1", "48000", "-ac:1", "2",
        "-g:v:1", str(SEG_DURATION*30), "-keyint_min:v:1", str(SEG_DURATION*30), "-sc_threshold:v:1", "0",
        "-map", "[v540s]", "-map", "a:0?", "-c:v:2", "libx264", "-profile:v:2", "main", "-level:v:2", "3.1", "-preset", "veryfast",
        "-b:v:2", "1800k", "-maxrate:v:2", "2000k", "-bufsize:v:2", "3600k", "-c:a:2", "aac", "-b:a:2", "96k", "-ar:2", "48000", "-ac:2", "2",
        "-g:v:2", str(SEG_DURATION*30), "-keyint_min:v:2", str(SEG_DURATION*30), "-sc_threshold:v:2", "0",
        "-map", "[v480s]", "-map", "a:0?", "-c:v:3", "libx264", "-profile:v:3", "main", "-level:v:3", "3.1", "-preset", "veryfast",
        "-b:v:3", "1200k", "-maxrate:v:3", "1320k", "-bufsize:v:3", "2400k", "-c:a:3", "aac", "-b:a:3", "96k", "-ar:3", "48000", "-ac:3", "2",
        "-g:v:3", str(SEG_DURATION*30), "-keyint_min:v:3", str(SEG_DURATION*30), "-sc_threshold:v:3", "0",
        "-f", "hls", "-hls_time", str(SEG_DURATION), "-hls_list_size", "12", "-hls_flags", "delete_segments+append_list+independent_segments+temp_file",
        "-master_pl_name", "master.m3u8",
        "-hls_segment_filename", os.path.join(HLS_ROOT, "%v", "segment_%07d.ts"),
        "-var_stream_map", "v:0,a:0 v:1,a:1 v:2,a:2 v:3,a:3",
        os.path.join(HLS_ROOT, "%v", "index.m3u8")
    ]
    return subprocess.Popen(cmd)

def generate_epg(seq, channel_id="boomerang-oldies.us", channel_name="Boomerang Oldies",
                 logo="https://raw.githubusercontent.com/tv-logo/tv-logos/master/countries/united-states/boomerang-us.png"):
    items = []
    for it in seq:
        if it["category"] == "interstitial":
            continue
        start_local = it["start_local"]
        stop_local = it["stop_local"]
        start_utc = start_local.astimezone(pytz.UTC)
        stop_utc = stop_local.astimezone(pytz.UTC)
        items.append({
            "start_dt_utc": start_utc,
            "stop_dt_utc": stop_utc,
            "title": it["title"],
            "category": "Movie" if "Movie" in it["title"] else "Cartoon" if "Tom and Jerry" in it["title"] else "Show"
        })
    write_epg(os.path.join(os.path.dirname(HLS_ROOT), "..", "epg.xml"), channel_id, channel_name, logo, items)

def main():
    ensure_dirs()
    # Build initial sequence
    now_local = datetime.now(tz)
    seq = build_concat_sequence(now_local, EPG_HORIZON_HOURS)
    concat_path = os.path.join(HLS_ROOT, "current.ffconcat")
    write_ffconcat(seq, concat_path)
    # Start ffmpeg
    proc = spawn_ffmpeg(concat_path)
    # Generate EPG
    generate_epg(seq)

    def handle_sighup(signum, frame):
        # Recompute schedule on SIGHUP
        pass

    signal.signal(signal.SIGHUP, handle_sighup)

    # Periodically refresh schedule and epg (every 10 minutes)
    try:
        while True:
            time.sleep(600)
            now_local = datetime.now(tz)
            new_seq = build_concat_sequence(now_local, EPG_HORIZON_HOURS)
            write_ffconcat(new_seq, concat_path)
            generate_epg(new_seq)
            # If ffmpeg exited, restart
            if proc.poll() is not None:
                proc = spawn_ffmpeg(concat_path)
    except KeyboardInterrupt:
        if proc and proc.poll() is None:
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.kill()

if __name__ == "__main__":
    main()