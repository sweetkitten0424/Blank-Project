#!/usr/bin/env python3
import os
import sys
import time
import signal
import subprocess
import random
from datetime import datetime, timedelta
import pytz

# Configuration
MEDIA_ROOT = os.environ.get("MEDIA_ROOT", "/app/media")
HLS_ROOT = os.environ.get("HLS_ROOT", "/app/hls/channel1")
SEG_DURATION = int(os.environ.get("SEG_DURATION", "4"))
TZ_NAME = os.environ.get("TZ_NAME", "America/Phoenix")
EPG_HORIZON_HOURS = int(os.environ.get("EPG_HORIZON_HOURS", "48"))
ALLOW_OVERRUN = os.environ.get("ALLOW_OVERRUN", "1") == "1"

# Weighting (can tweak via env)
WEEKDAY_TJ_WEIGHT = float(os.environ.get("WEEKDAY_TJ_WEIGHT", "0.3"))
WEEKDAY_OTH_WEIGHT = float(os.environ.get("WEEKDAY_OTH_WEIGHT", "0.7"))
WEEKEND_TJ_WEIGHT = float(os.environ.get("WEEKEND_TJ_WEIGHT", "0.7"))
WEEKEND_OTH_WEIGHT = float(os.environ.get("WEEKEND_OTH_WEIGHT", "0.3"))

# Paths
BUMPERS_WBRB_DIR = os.path.join(MEDIA_ROOT, "bumpers", "wbrb")
BUMPERS_THEATER_DIR = os.path.join(MEDIA_ROOT, "bumpers", "theater")
PROMOS_DIR = os.path.join(MEDIA_ROOT, "promos")

EP_TJ_DIR = os.path.join(MEDIA_ROOT, "episodes", "tom_and_jerry")
EP_OTH_DIR = os.path.join(MEDIA_ROOT, "episodes", "others")

MOV_TJ_DIR = os.path.join(MEDIA_ROOT, "movies", "tom_and_jerry")
MOV_TJ_NEXT_DIR = os.path.join(MOV_TJ_DIR, "_bumpers", "next")
MOV_TJ_COMING_DIR = os.path.join(MOV_TJ_DIR, "_bumpers", "coming_up")  # optional

FFMPEG_BIN = os.environ.get("FFMPEG_BIN", "ffmpeg")
tz = pytz.timezone(TZ_NAME)

def log(msg: str):
    try:
        now = datetime.now(tz).strftime("%Y-%m-%d %H:%M:%S")
        print(f"[{now}] {msg}")
    except Exception:
        pass

def list_media(dirpath, exts=(".mp4", ".mkv", ".mov", ".m4v", ".avi")):
    files = []
    if not os.path.isdir(dirpath):
        return files
    for root, _, fnames in os.walk(dirpath):
        # Skip continuity folders for main media scans
        if os.path.basename(root) == "_bumpers":
            continue
        for n in sorted(fnames):
            p = os.path.join(root, n)
            if os.path.isfile(p) and p.lower().endswith(exts):
                files.append(p)
    return files

def list_dir_media(dirpath, exts=(".mp4", ".mkv", ".mov", ".m4v", ".avi")):
    # Non-recursive (kept for seasonal bumpers/promos folders)
    if not os.path.isdir(dirpath):
        return []
    out = []
    for n in sorted(os.listdir(dirpath)):
        p = os.path.join(dirpath, n)
        if os.path.isfile(p) and p.lower().endswith(exts):
            out.append(p)
    return out

def list_show_folders(base_dir):
    if not os.path.isdir(base_dir):
        return []
    shows = []
    for n in sorted(os.listdir(base_dir)):
        p = os.path.join(base_dir, n)
        if os.path.isdir(p):
            shows.append(p)
    return shows

def seasonal_set(now_local):
    m = now_local.month
    if m == 10:
        return "halloween"
    if m == 12:
        return "winter"
    return "standard"

def load_seasonal_assets(now_local):
    season = seasonal_set(now_local)
    # TV WBRB
    wbrb = list_dir_media(os.path.join(BUMPERS_WBRB_DIR, season))
    if not wbrb:
        wbrb = list_dir_media(os.path.join(BUMPERS_WBRB_DIR, "standard"))
    # Theater
    theater = list_dir_media(os.path.join(BUMPERS_THEATER_DIR, season))
    if not theater:
        theater = list_dir_media(os.path.join(BUMPERS_THEATER_DIR, "standard"))
    # Promos
    promos = list_dir_media(os.path.join(PROMOS_DIR, season))
    if not promos:
        promos = list_dir_media(os.path.join(PROMOS_DIR, "standard"))
    return wbrb, theater, promos

def next_rule(now_local):
    # Sunday 12:00 => Tom & Jerry Movie, otherwise episodes with weights
    weekday = now_local.weekday()  # Mon=0..Sun=6
    if weekday == 6:  # Sunday
        movie_start = now_local.replace(hour=12, minute=0, second=0, microsecond=0)
        if now_local >= movie_start:
            return "tjm"
    # Episode slot (weighted between TJ and Others depending on weekday/weekend)
    if weekday >= 5:
        # Weekend
        return random.choices(["tje", "others"], weights=[WEEKEND_TJ_WEIGHT, WEEKEND_OTH_WEIGHT], k=1)[0]
    else:
        # Weekday
        return random.choices(["tje", "others"], weights=[WEEKDAY_TJ_WEIGHT, WEEKDAY_OTH_WEIGHT], k=1)[0]

_ffprobe_warned = False

def get_duration_seconds(path):
    global _ffprobe_warned
    try:
        import json
        cmd = [
            FFMPEG_BIN.replace("ffmpeg", "ffprobe"),
            "-v", "error",
            "-show_entries", "format=duration",
            "-of", "json",
            path
        ]
        out = subprocess.check_output(cmd, stderr=subprocess.STDOUT).decode("utf-8", errors="ignore")
        data = json.loads(out)
        dur = float(data.get("format", {}).get("duration", 0))
        return int(dur) if dur > 0 else None
    except FileNotFoundError:
        if not _ffprobe_warned:
            log("Warning: ffprobe not found. Set FFMPEG_BIN to your ffmpeg path or set SKIP_PROBE=1 to bypass duration checks.")
            _ffprobe_warned = True
        return None
    except Exception:
        return None

def ensure_dirs():
    os.makedirs(HLS_ROOT, exist_ok=True)
    os.makedirs(os.path.dirname(HLS_ROOT), exist_ok=True)
    os.makedirs(os.path.join(HLS_ROOT, "state"), exist_ok=True)
    # Ensure HLS variant subfolders exist for %v mapping (0,1,2,3)
    for v in ("0", "1", "2", "3"):
        os.makedirs(os.path.join(HLS_ROOT, v), exist_ok=True)

def next_from_pool(pool, state_file):
    if not pool:
        return None
    st = state_file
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

def choose_show_and_episode(show_dirs, state_prefix):
    # Choose a random show folder, then round-robin inside it (recurses into seasons)
    if not show_dirs:
        return None
    show = random.choice(show_dirs)
    eps = list_media(show)
    if not eps:
        # try other shows
        other_shows = [s for s in show_dirs if s != show]
        for s in other_shows:
            eps = list_media(s)
            if eps:
                show = s
                break
    if not eps:
        return None
    state_file = os.path.join(HLS_ROOT, "state", f"{state_prefix}_{os.path.basename(show)}.idx")
    ep = next_from_pool(eps, state_file)
    return show, ep

def continuity_bumpers_for_show(show_dir, kind):
    # kind: "more" (Coming Up equivalent) or "next"
    if not show_dir:
        return []
    bdir = os.path.join(show_dir, "_bumpers", kind)
    return list_dir_media(bdir)

def continuity_bumpers_for_movie(kind):
    # Movie-level continuity for Tom & Jerry collection
    bdir = os.path.join(MOV_TJ_DIR, "_bumpers", kind)
    return list_dir_media(bdir)

def interstitial_sequence_between_episodes(now_local, next_program_showdir, following_program_showdir):
    # Order: 1) WBRB (seasonal) 2) More (Coming Up) for next show 3) Promos (seasonal) 4) Next (following show, if available)
    wbrb, _theater, promos = load_seasonal_assets(now_local)
    seq = []

    # WBRB all, rotated start
    wbrb_list = rotate_all("wbrb", wbrb)
    if wbrb_list:
        log(f"Break (TV): WBRB x{len(wbrb_list)}")
    seq.extend(wbrb_list)

    # "More" (Coming Up) for next program
    coming = continuity_bumpers_for_show(next_program_showdir, "more")
    chosen_more = rotate_one("coming_up_tv", coming)
    if chosen_more:
        log(f"Break (TV): MORE -> {os.path.basename(chosen_more[0])}")
    seq.extend(chosen_more)

    # Promos all, rotated start
    promos_list = rotate_all("promos", promos)
    if promos_list:
        log(f"Break (TV): PROMOS x{len(promos_list)}")
    seq.extend(promos_list)

    # "Next" bumpers for the following program (if provided for TV shows)
    nxt = continuity_bumpers_for_show(following_program_showdir, "next")
    chosen_next = rotate_one("next_tv", nxt)
    if chosen_next:
        log(f"Break (TV): NEXT -> {os.path.basename(chosen_next[0])}")
    seq.extend(chosen_next)

    return seq

def interstitial_sequence_movie_break(now_local, after_movie_showdir, after_next_showdir):
    # Movie break every 30min: More (Coming Up) for the program after movie -> Theater (seasonal) -> Promos (seasonal) -> Movie Next
    _wbrb, theater, promos = load_seasonal_assets(now_local)
    seq = []

    # "More" (Coming Up) for after-movie program (TV show directory)
    coming = continuity_bumpers_for_show(after_movie_showdir, "more")
    chosen_more = rotate_one("coming_up_after_movie", coming)
    if chosen_more:
        log(f"Break (Movie): MORE -> {os.path.basename(chosen_more[0])}")
    seq.extend(chosen_more)

    # Theater bumpers (all)
    theater_list = rotate_all("theater", theater)
    if theater_list:
        log(f"Break (Movie): THEATER x{len(theater_list)}")
    seq.extend(theater_list)

    # Promos (all)
    promos_list = rotate_all("promos", promos)
    if promos_list:
        log(f"Break (Movie): PROMOS x{len(promos_list)}")
    seq.extend(promos_list)

    # Movie "Next" bumpers
    movie_next = continuity_bumpers_for_movie("next")
    chosen_movie_next = rotate_one("movie_next", movie_next)
    if chosen_movie_next:
        log(f"Break (Movie): NEXT -> {os.path.basename(chosen_movie_next[0])}")
    seq.extend(chosen_movie_next)

    return seq

def rotate_all(prefix, items):
    # Rotate starting point across breaks
    if not items:
        return []
    state = os.path.join(HLS_ROOT, "state", f"{prefix}.start")
    start = 0
    if os.path.exists(state):
        try:
            start = int(open(state).read().strip())
        except Exception:
            start = 0
    ordered = items[start:] + items[:start]
    with open(state, "w") as f:
        f.write(str((start + 1) % len(items)))
    return ordered

def rotate_one(prefix, items):
    # Pick one item round-robin
    if not items:
        return []
    state = os.path.join(HLS_ROOT, "state", f"{prefix}.idx")
    idx = 0
    if os.path.exists(state):
        try:
            idx = int(open(state).read().strip())
        except Exception:
            idx = 0
    sel = items[idx % len(items)]
    with open(state, "w") as f:
        f.write(str((idx + 1) % len(items)))
    return [sel]

SKIP_PROBE = os.environ.get("SKIP_PROBE", "0") == "1"
DEBUG = os.environ.get("DEBUG", "0") == "1"

def _is_playable(path):
    # Validate path exists and, unless SKIP_PROBE is set, that ffprobe can read duration
    if not path:
        if DEBUG:
            log("Skip: empty path")
        return False
    if not os.path.isfile(path):
        if DEBUG:
            log(f"Skip: not a regular file -> {path}")
        return False
    if SKIP_PROBE:
        return True
    dur = get_duration_seconds(path)
    ok = bool(dur and dur > 0)
    if DEBUG and not ok:
        log(f"Skip: ffprobe duration failed -> {path}")
    return ok

def _ffconcat_quote(p: str) -> str:
    # Escape single quotes inside ffconcat single-quoted path
    # Turns:  it's.mp4  ->  it'\''s.mp4
    return p.replace("'", r"'\''")

def write_ffconcat(seq, path):
    # Filter out any non-playable entries to avoid ffmpeg "Invalid data" on concat
    cleaned = []
    for it in seq:
        p = it.get("path")
        if _is_playable(p):
            cleaned.append(p)
        else:
            try:
                print(f"[warn] Skipping non-playable path in concat: {p}")
            except Exception:
                pass

    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write("ffconcat version 1.0\n")
        for p in cleaned:
            qp = _ffconcat_quote(p)
            f.write(f"file '{qp}'\n")

    # Log basic stats
    try:
        log(f"Concat written: {len(cleaned)} entries -> {path}")
    except Exception:
        pass

def spawn_ffmpeg(concat_path):
    # Reset HLS manifests for clean window
    for fn in os.listdir(HLS_ROOT):
        if fn.endswith(".m3u8") or fn.endswith(".ts"):
            try:
                os.remove(os.path.join(HLS_ROOT, fn))
            except Exception:
                pass
    log_path = os.path.join(HLS_ROOT, "ffmpeg.log")

    single_variant = os.environ.get("SINGLE_VARIANT", "0") == "1"

    if single_variant:
        # Simpler pipeline to ensure we produce output (720p only)
        cmd = [
            FFMPEG_BIN, "-hide_banner", "-v", "info", "-y",
            "-re", "-safe", "0", "-f", "concat", "-i", concat_path,
            "-filter:v", "scale=w=1280:h=720:force_original_aspect_ratio=decrease:eval=frame,setsar=1",
            "-c:v", "libx264", "-profile:v", "high", "-level", "4.0", "-preset", "veryfast",
            "-b:v", "3000k", "-maxrate", "3300k", "-bufsize", "6000k",
            "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2",
            "-g", str(SEG_DURATION*30), "-keyint_min", str(SEG_DURATION*30), "-sc_threshold", "0",
            "-f", "hls", "-hls_time", str(SEG_DURATION), "-hls_list_size", "12",
            "-hls_flags", "delete_segments+append_list+independent_segments+temp_file",
            os.path.join(HLS_ROOT, "index.m3u8")
        ]
    else:
        cmd = [
            FFMPEG_BIN, "-hide_banner", "-v", "info", "-y",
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
            "-var_stream_map", "v:0 v:1 v:2 v:3",
            os.path.join(HLS_ROOT, "%v", "index.m3u8")
        ]

    try:
        log(f"Starting ffmpeg (single_variant={single_variant}): writing to {HLS_ROOT} (log: {log_path})")
        lf = open(log_path, "a", buffering=1)
        lf.write("CMD: " + " ".join(cmd) + "\n")
        return subprocess.Popen(cmd, stdout=lf, stderr=lf)
    except Exception as e:
        log(f"Error starting ffmpeg: {e}")
        return None

def generate_epg(items, channel_id="boomerang-oldies.us", channel_name="Boomerang Oldies",
                 logo="https://raw.githubusercontent.com/tv-logo/tv-logos/master/countries/united-states/boomerang-us.png"):
    lines = []
    lines.append('<?xml version="1.0" encoding="UTF-8"?>')
    lines.append('<tv generator-info-name="boomerang-controller">')
    lines.append(f'  <channel id="{channel_id}">')
    lines.append(f'    <display-name>{channel_name}</display-name>')
    if logo:
        lines.append(f'    <icon src="{logo}"/>')
    lines.append('  </channel>')
    for it in items:
        start = it["start"].astimezone(pytz.UTC).strftime("%Y%m%d%H%M%S +0000")
        stop = it["stop"].astimezone(pytz.UTC).strftime("%Y%m%d%H%M%S +0000")
        title = it["title"]
        category = it["category"]
        lines.append(f'  <programme start="{start}" stop="{stop}" channel="{channel_id}">')
        lines.append(f'    <title lang="en">{title}</title>')
        lines.append(f'    <category lang="en">{category}</category>')
        lines.append('  </programme>')
    lines.append('</tv>')
    epg_path = os.path.join(os.path.dirname(HLS_ROOT), "..", "epg.xml")
    with open(epg_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))

def build_sequence(now_local, horizon_hours):
    # Discover shows
    tj_shows = list_show_folders(EP_TJ_DIR)
    oth_shows = list_show_folders(EP_OTH_DIR)
    if not tj_shows and not oth_shows:
        raise RuntimeError("No episode folders found. Populate media/episodes/... as per layout.")
    tj_movies = list_dir_media(MOV_TJ_DIR)

    # Debug discovery log
    try:
        tj_counts = {os.path.basename(s): len(list_media(s)) for s in tj_shows}
        oth_counts = {os.path.basename(s): len(list_media(s)) for s in oth_shows}
        log(f"Discovery: T&J shows={len(tj_shows)} {tj_counts} | OTHER shows={len(oth_shows)} {oth_counts} | T&J movies={len(tj_movies)}")
    except Exception:
        pass

    seq = []     # ffconcat entries
    epg_items = []  # epg main entries
    cur = now_local
    end = now_local + timedelta(hours=horizon_hours)

    def add_files(files):
        nonlocal seq
        for p in files:
            seq.append({"path": p})

    def plan_next_program(start_time):
        """
        Decide the next main program category and pick content.
        Always returns a tuple (chosen_cat, (showdir, content)) or None if nothing at all is available.
        """
        # Try preferred category by schedule
        preferred = next_rule(start_time)
        candidates = []
        if preferred == "tjm":
            candidates = ["tjm", "tje", "others"]
        elif preferred == "tje":
            candidates = ["tje", "others"]
        else:
            candidates = ["others", "tje"]

        for cat in candidates:
            if cat == "tjm":
                if not tj_movies:
                    continue
                content = next_from_pool(tj_movies, os.path.join(HLS_ROOT, "state", "tjm.idx"))
                if content:
                    log("Plan: choose MOVIE (Tom & Jerry)")
                    return "tjm", (MOV_TJ_DIR, content)
            elif cat == "tje":
                show_ep = choose_show_and_episode(tj_shows, "tje")
                if show_ep:
                    log(f"Plan: choose T&J show -> {os.path.basename(show_ep[0])}")
                    return "tje", show_ep
            elif cat == "others":
                show_ep = choose_show_and_episode(oth_shows, "others")
                if show_ep:
                    log(f"Plan: choose OTHER show -> {os.path.basename(show_ep[0])}")
                    return "others", show_ep
        # Nothing available
        log("Plan: no media available in any category; skipping forward")
        return None

    while cur < end:
        # Determine next and lookahead for continuity
        planned = plan_next_program(cur)
        if not planned:
            # No content available at all; advance a little to avoid tight loop and try again
            cur += timedelta(minutes=5)
            continue
        cat, (showdir, content) = planned
        if not content:
            cur += timedelta(minutes=5)
            continue
        title = os.path.basename(showdir) + (" — Episode" if cat != "tjm" else " — Movie")
        dur = get_duration_seconds(content) or (1800 if cat != "tjm" else 5400)
        start_local = cur
        stop_local = start_local + timedelta(seconds=dur)

        # Add main program
        seq.append({"path": content})
        epg_items.append({
            "start": start_local,
            "stop": stop_local,
            "title": title,
            "category": "Movie" if cat == "tjm" else ("Tom and Jerry" if "tom_and_jerry" in showdir else "Show")
        })

        # Insert interstitials
        if cat == "tjm":
            # Mid-movie breaks every 30 minutes
            t = start_local + timedelta(minutes=30)
            while t < stop_local:
                # Lookahead program (after movie)
                next_cat, (next_showdir, _next_content) = plan_next_program(t)
                # Coming Up + Theater + Promos + Movie Next
                files = interstitial_sequence_movie_break(t, next_showdir, None)
                add_files(files)
                t += timedelta(minutes=30)
            # End-of-movie break (same sequence)
            next_cat, (next_showdir, _next_content) = plan_next_program(stop_local)
            files = interstitial_sequence_movie_break(stop_local, next_showdir, None)
            add_files(files)
        else:
            # Between-episodes break with Coming Up based on next planned program
            next_cat, (next_showdir, _next_content) = plan_next_program(stop_local)
            following_cat, (following_showdir, _following_content) = plan_next_program(stop_local + timedelta(seconds=1))
            files = interstitial_sequence_between_episodes(stop_local, next_showdir, following_showdir)
            add_files(files)

        cur = stop_local

    return seq, epg_items

def main():
    ensure_dirs()
    now_local = datetime.now(tz)
    ffconcat_path = os.path.join(HLS_ROOT, "current.ffconcat")

    seq, epg_items = build_sequence(now_local, EPG_HORIZON_HOURS)
    write_ffconcat(seq, ffconcat_path)
    proc = spawn_ffmpeg(ffconcat_path)
    generate_epg(epg_items)

    try:
        while True:
            time.sleep(600)
            now_local = datetime.now(tz)
            seq, epg_items = build_sequence(now_local, EPG_HORIZON_HOURS)
            write_ffconcat(seq, ffconcat_path)
            generate_epg(epg_items)
            if proc.poll() is not None:
                proc = spawn_ffmpeg(ffconcat_path)
    except KeyboardInterrupt:
        if proc and proc.poll() is None:
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.kill()

if __name__ == "__main__":
    main()