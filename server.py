import os
import re
import json
import base64
import io
import gzip
import time
from datetime import datetime, timezone
from urllib.parse import urlparse, urljoin, quote_plus
import asyncio
from typing import Dict, List, Tuple, Optional

import httpx
from fastapi import FastAPI, HTTPException, Response, Query, Request
from fastapi.middleware.cors import CORSMiddleware
import xml.etree.ElementTree as ET

# FastAPI server that exposes:
# - /m3u8/by-channel/{channel_id}: resolves and serves rewritten HLS playlists
# - /proxy/segment: streams HLS segments through this server with proper headers
# - /playlist.m3u?ids=...: API endpoint to generate an M3U from channel IDs
# - /api/epg, /api/epg/channels: EPG endpoints (XMLTV), configurable via EPG_URLS

SEED_BASEURL = "https://daddylive.sx/"
# Default XMLTV feeds; override with env EPG_URLS (comma-separated)
EPG_URLS = [
    u.strip()
    for u in os.getenv(
        "EPG_URLS",
        "https://epgshare01.online/epgshare01/epg_ripper_US2.xml.gz,https://epgshare01.online/epgshare01/epg_ripper_US_LOCALS2.xml.gz",
    ).split(",")
    if u.strip()
]
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36"

app = FastAPI(title="Daddylive HLS Proxy")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def normalize_origin(url: str) -> str:
    try:
        u = urlparse(url)
        return f"{u.scheme}://{u.netloc}/"
    except Exception:
        return SEED_BASEURL


async def resolve_active_baseurl(seed: str) -> str:
    try:
        async with httpx.AsyncClient(timeout=10, follow_redirects=True, headers={"User-Agent": UA}) as client:
            resp = await client.get(seed)
        final = normalize_origin(resp.url if resp is not None else seed)
        return final
    except Exception:
        return normalize_origin(seed)


async def get_active_base() -> str:
    base = await resolve_active_baseurl(SEED_BASEURL)
    if not base.endswith("/"):
        base += "/"
    return base


async def resolve_m3u8_for_channel(channel_id: str) -> Tuple[str, str]:
    base = await get_active_base()
    headers = {"User-Agent": UA, "Referer": base, "Origin": base}
    stream_url = urljoin(base, f"stream/stream-{channel_id}.php")

    async with httpx.AsyncClient(timeout=15, headers=headers, follow_redirects=True) as client:
        response = (await client.get(stream_url)).text

        if "wikisport.best" in response:
            for _ in range(3):
                iframes = re.findall(r'iframe src="([^"]*)', response)
                if not iframes:
                    raise HTTPException(status_code=502, detail="No iframe src found for wikisport.best")
                url2 = iframes[0]
                headers["Referer"] = headers["Origin"] = url2
                response = (await client.get(url2, headers=headers)).text
        else:
            iframes = re.findall(r'data-url="([^"]+)"\s+title="PLAYER 2"', response)
            if not iframes:
                raise HTTPException(status_code=502, detail="No iframe href found for Player 2")
            url2 = urljoin(base, iframes[0].replace("//cast", "/cast"))
            headers["Referer"] = headers["Origin"] = url2
            response = (await client.get(url2, headers=headers)).text

            iframe_match = re.search(r'iframe src="([^"]*)', response)
            if not iframe_match:
                raise HTTPException(status_code=502, detail="No iframe src found after player2")
            url2 = iframe_match.group(1)
            headers["Referer"] = headers["Origin"] = url2
            response = (await client.get(url2, headers=headers)).text

        ck_match = re.search(r'const\s+CHANNEL_KEY\s*=\s*"([^"]+)"', response)
        bundle_match = re.search(r'const\s+XJZ\s*=\s*"([^"]+)"', response)
        if not ck_match or not bundle_match:
            raise HTTPException(status_code=502, detail="Missing CHANNEL_KEY or XJZ bundle")
        channel_key = ck_match.group(1)
        bundle = bundle_match.group(1)

        parts = json.loads(base64.b64decode(bundle).decode("utf-8"))
        for k, v in parts.items():
            parts[k] = base64.b64decode(v).decode("utf-8")

        host_array_match = re.search(r"host\s*=\s*\[([^\]]+)\]", response)
        if host_array_match:
            host_parts = [part.strip().strip("'\"") for part in host_array_match.group(1).split(",")]
            host = "".join(host_parts)
        else:
            raise HTTPException(status_code=502, detail="Could not find host array in response")

        bx = [40, 60, 61, 33, 103, 57, 33, 57]
        sc = "".join(chr(b ^ 73) for b in bx)

        auth_url = (
            f"{host}{sc}?channel_id={quote_plus(channel_key)}&"
            f"ts={quote_plus(parts['b_ts'])}&"
            f"rnd={quote_plus(parts['b_rnd'])}&"
            f"sig={quote_plus(parts['b_sig'])}"
        )

        server_lookup_match = re.findall(r"fetchWithRetry\\(\\s*'([^']*)", response)
        if not server_lookup_match:
            server_lookup_match = re.findall(r"fetchWithRetry\\s*\\(\\s*'([^']*)", response)
        if not server_lookup_match:
            raise HTTPException(status_code=502, detail="fetchWithRetry pattern not found")
        server_lookup = server_lookup_match[0]

        _ = (await client.get(auth_url, headers=headers)).text

        host_raw = f"https://{urlparse(url2).netloc}"
        server_lookup_url = f"{host_raw}{server_lookup}{channel_key}"
        response_json = (await client.get(server_lookup_url, headers=headers)).json()
        server_key = response_json.get("server_key")
        if not server_key:
            raise HTTPException(status_code=502, detail="No server_key in final response")

        if server_key == "top1/cdn":
            m3u8_url = f"https://top1.newkso.ru/top1/cdn/{channel_key}/mono.m3u8"
        else:
            m3u8_url = f"https://{server_key}new.newkso.ru/{server_key}/{channel_key}/mono.m3u8"

        return m3u8_url, host_raw


def _rewrite_playlist(text: str, base_url: str, referer: str) -> str:
    lines = text.splitlines()
    out = []
    for line in lines:
        if not line or line.startswith("#"):
            out.append(line)
            continue
        if bool(urlparse(line).scheme):
            seg_abs = line
        else:
            base_dir = base_url.rsplit("/", 1)[0] + "/"
            seg_abs = urljoin(base_dir, line)
        out.append(f"/proxy/segment?src={quote_plus(seg_abs)}&ref={quote_plus(referer)}")
    return "\n".join(out)


@app.get("/m3u8/by-channel/{channel_id}")
async def m3u8_by_channel(channel_id: str):
    try:
        m3u8_url, referer = await resolve_m3u8_for_channel(channel_id)
        async with httpx.AsyncClient(timeout=15, headers={"User-Agent": UA, "Referer": referer, "Origin": referer}, follow_redirects=True) as client:
            r = await client.get(m3u8_url)
            if r.status_code != 200:
                raise HTTPException(status_code=502, detail="Upstream playlist error")
            rewritten = _rewrite_playlist(r.text, m3u8_url, referer)
            return Response(content=rewritten, media_type="application/vnd.apple.mpegurl")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error resolving playlist: {e}")


@app.get("/proxy/segment")
async def proxy_segment(src: str = Query(...), ref: str = Query(...)):
    async with httpx.AsyncClient(timeout=None, headers={"User-Agent": UA, "Referer": ref, "Origin": ref}, follow_redirects=True) as client:
        r = await client.get(src)
        if r.status_code != 200:
            raise HTTPException(status_code=502, detail="Upstream segment error")
        media_type = r.headers.get("Content-Type", "application/octet-stream")
        return Response(content=r.content, media_type=media_type)


def _build_m3u(ids: List[str], base_host: str, id_to_name: Optional[Dict[str, str]] = None) -> str:
    lines = ["#EXTM3U"]
    id_to_name = id_to_name or {}
    for cid in ids:
        name = id_to_name.get(cid, f"Channel {cid}")
        lines.append(f'#EXTINF:-1 group-title="Daddylive",{name}')
        lines.append(f"{base_host}/m3u8/by-channel/{cid}")
    return "\n".join(lines)


@app.get("/playlist.m3u")
async def playlist(ids: str, request: Request):
    id_list = [i.strip() for i in ids.split(",") if i.strip()]
    base_host = f"{request.url.scheme}://{request.url.netloc}"
    content = _build_m3u(id_list, base_host)
    return Response(
        content=content,
        media_type="audio/x-mpegurl",
        headers={"Content-Disposition": 'attachment; filename="playlist.m3u"'},
    )


# ================
# EPG (XMLTV) API
# ================

_EPG_CACHE = {
    "ts": 0.0,
    "channels": [],
    "programs": [],
    "source_key": None,
}
_EPG_TTL = 15 * 60  # 15 minutes


def _epg_source_key(urls: List[str]) -> str:
    return "|".join(urls)


def _maybe_gunzip(content: bytes, url: str, headers: Dict[str, str]) -> bytes:
    if content.startswith(b"\x1f\x8b") or url.lower().endswith(".gz"):
        with gzip.GzipFile(fileobj=io.BytesIO(content)) as gz:
            return gz.read()
    enc = headers.get("Content-Encoding", "")
    if "gzip" in enc.lower():
        with gzip.GzipFile(fileobj=io.BytesIO(content)) as gz:
            return gz.read()
    return content


def _xmltv_parse_dt(s: str) -> int:
    s = s.strip()
    m14 = re.search(r"(\d{14})", s)
    if not m14:
        m12 = re.search(r"(\d{12})", s)
        if m12:
            dt = datetime.strptime(m12.group(1), "%Y%m%d%H%M")
            return int(dt.replace(tzinfo=timezone.utc).timestamp())
        raise ValueError(f"Unrecognized XMLTV datetime: {s}")
    dt = datetime.strptime(m14.group(1), "%Y%m%d%H%M%S")
    m_tz = re.search(r"([+-]\d{4})", s)
    if m_tz:
        off = m_tz.group(1)
        sign = 1 if off[0] == "+" else -1
        hours = int(off[1:3])
        mins = int(off[3:5])
        offset_sec = sign * (hours * 3600 + mins * 60)
        return int(dt.timestamp()) - offset_sec
    return int(dt.replace(tzinfo=timezone.utc).timestamp())


def _iso_utc(ts: int) -> str:
    return datetime.fromtimestamp(ts, tz=timezone.utc).isoformat()


def _parse_xmltv(xml_bytes: bytes) -> Tuple[List[Dict], List[Dict]]:
    root = ET.fromstring(xml_bytes)

    channels: Dict[str, Dict] = {}
    programs: List[Dict] = []

    for ch in root.findall("./channel"):
        cid = (ch.get("id") or "").strip()
        if not cid:
            continue
        name_el = ch.find("./display-name")
        name = (name_el.text or cid).strip() if name_el is not None else cid
        icon_el = ch.find("./icon")
        icon = icon_el.get("src").strip() if icon_el is not None and icon_el.get("src") else None
        if cid not in channels:
            channels[cid] = {"id": cid, "name": name, "icon": icon}
        else:
            if not channels[cid].get("icon") and icon:
                channels[cid]["icon"] = icon
            if channels[cid].get("name", cid) == cid and name:
                channels[cid]["name"] = name

    for pr in root.findall("./programme"):
        ch_id = (pr.get("channel") or "").strip()
        if not ch_id:
            continue
        start_raw = pr.get("start") or ""
        stop_raw = pr.get("stop") or ""
        try:
            start_ts = _xmltv_parse_dt(start_raw) if start_raw else None
        except Exception:
            start_ts = None
        try:
            stop_ts = _xmltv_parse_dt(stop_raw) if stop_raw else None
        except Exception:
            stop_ts = None
        if start_ts is None:
            continue
        if stop_ts is None:
            stop_ts = start_ts + 3600

        title_el = pr.find("./title")
        title = (title_el.text or "").strip() if title_el is not None else ""
        desc_el = pr.find("./desc")
        desc = (desc_el.text or "").strip() if desc_el is not None else ""
        cat_el = pr.find("./category")
        category = (cat_el.text or "").strip() if cat_el is not None and cat_el.text else None
        icon_el = pr.find("./icon")
        picon = icon_el.get("src").strip() if icon_el is not None and icon_el.get("src") else None

        programs.append(
            {
                "id": f"{ch_id}:{start_ts}",
                "channel_id": ch_id,
                "start": start_ts,
                "stop": stop_ts,
                "start_iso": _iso_utc(start_ts),
                "stop_iso": _iso_utc(stop_ts),
                "title": title,
                "desc": desc,
                "category": category,
                "icon": picon,
            }
        )

    return list(channels.values()), programs


async def _load_epg(reload: bool = False, override_urls: Optional[str] = None) -> Tuple[List[Dict], List[Dict]]:
    urls = [u.strip() for u in (override_urls or ",".join(EPG_URLS)).split(",") if u.strip()]
    key = "|".join(urls)
    if not reload and _EPG_CACHE["ts"] and _EPG_CACHE["source_key"] == key and (time.time() - _EPG_CACHE["ts"]) < _EPG_TTL:
        return _EPG_CACHE["channels"], _EPG_CACHE["programs"]

    headers = {"User-Agent": UA, "Accept": "*/*", "Accept-Encoding": "gzip, deflate"}
    channels_acc: Dict[str, Dict] = {}
    programs_acc: List[Dict] = []

    async with httpx.AsyncClient(timeout=60, headers=headers, follow_redirects=True) as client:
        for u in urls:
            resp = await client.get(u)
            resp.raise_for_status()
            raw = _maybe_gunzip(resp.content, u, resp.headers)
            chs, progs = _parse_xmltv(raw)
            for c in chs:
                cid = c["id"]
                if cid not in channels_acc:
                    channels_acc[cid] = c
                else:
                    if not channels_acc[cid].get("icon") and c.get("icon"):
                        channels_acc[cid]["icon"] = c["icon"]
                    if channels_acc[cid].get("name", cid) == cid and c.get("name"):
                        channels_acc[cid]["name"] = c["name"]
            programs_acc.extend(progs)

    programs_acc.sort(key=lambda p: (p["channel_id"], p["start"]))

    _EPG_CACHE["ts"] = time.time()
    _EPG_CACHE["channels"] = list(channels_acc.values())
    _EPG_CACHE["programs"] = programs_acc
    _EPG_CACHE["source_key"] = key

    return _EPG_CACHE["channels"], _EPG_CACHE["programs"]


def _parse_time_query(val: Optional[str]) -> Optional[int]:
    if not val:
        return None
    s = val.strip()
    try:
        return int(s)
    except ValueError:
        pass
    try:
        dt = datetime.fromisoformat(s.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return int(dt.timestamp())
    except Exception:
        raise HTTPException(status_code=400, detail=f"Invalid time format: {val}")


@app.get("/api/epg/channels")
async def api_epg_channels(reload: bool = Query(False), epg_urls: Optional[str] = Query(None)):
    channels, _ = await _load_epg(reload=reload, override_urls=epg_urls)
    out = [{"id": c["id"], "name": c.get("name", c["id"]), "icon": c.get("icon")} for c in channels]
    out.sort(key=lambda c: c.get("name", ""))
    return {"channels": out, "count": len(out)}


@app.get("/api/epg")
async def api_epg(
    channel_id: Optional[List[str]] = Query(None),
    start: Optional[str] = Query(None),
    end: Optional[str] = Query(None),
    reload: bool = Query(False),
    epg_urls: Optional[str] = Query(None),
):
    channels, programs = await _load_epg(reload=reload, override_urls=epg_urls)
    now_ts = int(time.time())
    start_ts = _parse_time_query(start) if start else now_ts
    end_ts = _parse_time_query(end) if end else now_ts + 24 * 3600
    chan_set = set(channel_id) if channel_id else None

    def overlaps(p):
        return (p["start"] < end_ts) and (p["stop"] > start_ts)

    filtered = [p for p in programs if overlaps(p) and (chan_set is None or p["channel_id"] in chan_set)]
    return {
        "window": {"start": start_ts, "end": end_ts, "start_iso": _iso_utc(start_ts), "end_iso": _iso_utc(end_ts)},
        "channels_count": len(channels),
        "programs_count": len(filtered),
        "programs": filtered,
    }


@app.get("/")
async def index():
    return {
        "endpoints": {
            "m3u8_by_channel": "/m3u8/by-channel/{channel_id}",
            "segment_proxy": "/proxy/segment?src=...&ref=...",
            "playlist_api": "/playlist.m3u?ids=123,456",
            "epg_channels": "/api/epg/channels",
            "epg": "/api/epg",
        }
    }

# Entrypoint for uvicorn: uvicorn server:app --host 0.0.0.0 --port 8000