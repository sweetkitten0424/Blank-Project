import re
import json
import base64
from urllib.parse import urlparse, urljoin, quote_plus
import asyncio
from typing import Dict, List, Set, Tuple

import httpx
from fastapi import FastAPI, HTTPException, Response, Query, Request, Form
from fastapi.middleware.cors import CORSMiddleware

# A small FastAPI server that exposes:
# - /api/schedule: Live sports schedule
# - /api/channels: 24/7 channel list
# - /m3u8/by-channel/{channel_id}: resolves and serves rewritten HLS playlists
# - /proxy/segment: streams HLS segments through this server with proper headers
# - /ui/select: HTML UI to select channels and generate an M3U playlist
# - /ui/generate: POST target for generating and downloading the M3U
# - /playlist.m3u?ids=...: API endpoint to generate an M3U from channel IDs

SEED_BASEURL = "https://daddylive.sx/"
SCHEDULE_URL = "https://daddylivestream.com/schedule/schedule-generated.php"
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
    # Resolve dynamically each time in case domain changes
    base = await resolve_active_baseurl(SEED_BASEURL)
    if not base.endswith("/"):
        base += "/"
    return base


async def abs_url(path: str) -> str:
    base = await get_active_base()
    return urljoin(base, path.lstrip("/"))


def _sched_headers(base: str):
    return {"User-Agent": UA, "Referer": base, "Origin": base}


@app.get("/api/schedule")
async def api_schedule():
    base = await get_active_base()
    url = urljoin(base, "schedule/schedule-generated.php")
    try:
        async with httpx.AsyncClient(timeout=10, headers=_sched_headers(base)) as client:
            resp = await client.get(url)
            resp.raise_for_status()
            data = resp.json()
        return data
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Error fetching schedule: {e}")


@app.get("/api/channels")
async def api_channels():
    base = await get_active_base()
    url = urljoin(base, "24-7-channels.php")
    try:
        async with httpx.AsyncClient(timeout=10, headers={"User-Agent": UA, "Referer": base}) as client:
            resp = await client.post(url)
            resp.raise_for_status()
            text = resp.text
        ch_block = re.compile(r"<center><h1(.+?)tab-2", re.MULTILINE | re.DOTALL).findall(str(text))
        if not ch_block:
            raise HTTPException(status_code=502, detail="Could not parse channels block")
        chan_data = re.compile(r'href="(.*)" target(.*)<strong>(.*)</strong>').findall(ch_block[0])
        channels = [{"url": await abs_url(c[0]), "title": c[2]} for c in chan_data]
        return {"channels": channels}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Error fetching channels: {e}")


async def _unique_channels_from_schedule() -> List[Dict[str, str]]:
    """
    Parse /api/schedule format and extract unique channels with their ids and names.
    Returns list of dicts: {"channel_id": str, "channel_name": str}
    """
    base = await get_active_base()
    url = urljoin(base, "schedule/schedule-generated.php")
    async with httpx.AsyncClient(timeout=10, headers=_sched_headers(base)) as client:
        resp = await client.get(url)
        resp.raise_for_status()
        schedule = resp.json()

    seen: Set[str] = set()
    out: List[Dict[str, str]] = []
    for _date_key, events in schedule.items():
        for _categ, events_list in events.items():
            for item in events_list:
                channels = item.get("channels", [])
                for ch in channels:
                    cid = ch.get("channel_id")
                    cname = ch.get("channel_name")
                    if not cid:
                        continue
                    if cid not in seen:
                        seen.add(cid)
                        out.append({"channel_id": cid, "channel_name": cname or f"Channel {cid}"})
    # Sort by name for nicer UI
    out.sort(key=lambda d: d.get("channel_name", ""))
    return out


async def resolve_m3u8_for_channel(channel_id: str):
    base = await get_active_base()
    headers = {"User-Agent": UA, "Referer": base, "Origin": base}
    # Step 1: fetch stream page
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
            # Try without escaping (depending on page)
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

        # host_raw is required as Referer/Origin for upstream
        return m3u8_url, host_raw


def _rewrite_playlist(text: str, base_url: str, referer: str) -> str:
    # Convert each non-comment line to an absolute URL routed through our proxy
    lines = text.splitlines()
    out = []
    for line in lines:
        if not line or line.startswith("#"):
            out.append(line)
            continue
        # Make absolute
        # If line is already absolute, keep it, else join with base
        if bool(urlparse(line).scheme):
            seg_abs = line
        else:
            # base_url may be playlist url. Use its directory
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
    # Stream segment content through the server to ensure headers are accepted by upstream
    async with httpx.AsyncClient(timeout=None, headers={"User-Agent": UA, "Referer": ref, "Origin": ref}, follow_redirects=True) as client:
        r = await client.get(src)
        if r.status_code != 200:
            raise HTTPException(status_code=502, detail="Upstream segment error")
        media_type = r.headers.get("Content-Type", "application/octet-stream")
        return Response(content=r.content, media_type=media_type)


def _build_m3u(ids: List[str], id_to_name: Dict[str, str], base_host: str) -> str:
    lines = ["#EXTM3U"]
    for cid in ids:
        name = id_to_name.get(cid, f"Channel {cid}")
        # Simple group-title; can be adjusted
        lines.append(f'#EXTINF:-1 group-title="Daddylive",{name}')
        lines.append(f"{base_host}/m3u8/by-channel/{cid}")
    return "\n".join(lines)


@app.get("/playlist.m3u")
async def playlist(ids: str, request: Request):
    """
    Generate an M3U from comma-separated channel IDs.
    Example: /playlist.m3u?ids=123,456
    """
    id_list = [i.strip() for i in ids.split(",") if i.strip()]
    # build mapping from schedule (best effort)
    channels = await _unique_channels_from_schedule()
    id_to_name = {c["channel_id"]: c["channel_name"] for c in channels}
    base_host = f"{request.url.scheme}://{request.url.netloc}"
    content = _build_m3u(id_list, id_to_name, base_host)
    return Response(
        content=content,
        media_type="audio/x-mpegurl",
        headers={"Content-Disposition": 'attachment; filename="playlist.m3u"'},
    )


@app.get("/ui/select")
async def ui_select():
    """
    Simple HTML UI to select channels and generate an M3U playlist.
    If upstream schedule cannot be fetched or parsed, render a friendly error page
    instead of returning a 500.
    """
    try:
        channels = await _unique_channels_from_schedule()
    except Exception as e:
        html = [
            "<!doctype html>",
            "<html><head><meta charset='utf-8'><title>Channel Selection</title>",
            "<style>body{font-family:sans-serif;max-width:760px;margin:20px auto;padding:0 20px} pre{white-space:pre-wrap;background:#f6f8fa;padding:12px;border:1px solid #e5e7eb;border-radius:6px}</style>",
            "</head><body>",
            "<h1>Channel selection unavailable</h1>",
            "<p>Failed to load the upstream schedule/channel list. This can happen if the source site is down or its structure changed.</p>",
            "<p>You can still generate a playlist manually via the API by specifying channel IDs:</p>",
            "<pre>GET /playlist.m3u?ids=123,456</pre>",
            "<h3>Details</h3>",
            f"<pre>{str(e)}</pre>",
            "</body></html>",
        ]
        return Response(content=\"\\n\".join(html), media_type=\"text/html\", status_code=200)

    # Basic HTML without extra dependencies
    html_lines = [
        "<!doctype html>",
        "<html><head><meta charset='utf-8'><title>Select Channels</title>",
        "<style>body{font-family:sans-serif;max-width:960px;margin:20px auto;padding:0 20px} .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:8px} .item{border:1px solid #ddd;padding:8px;border-radius:6px} .actions{margin-top:16px}</style>",
        "</head><body>",
        "<h1>Select Channels</h1>",
        "<form method='post' action='/ui/generate'>",
        "<div class='grid'>",
    ]
    for ch in channels:
        cid = ch["channel_id"]
        name = ch["channel_name"]
        html_lines.append(
            f"<label class='item'><input type='checkbox' name='ids' value='{cid}'> {name} <small>(ID: {cid})</small></label>"
        )
    html_lines += [
        "</div>",
        "<div class='actions'>",
        "<button type='submit'>Generate M3U Playlist</button>",
        "</div>",
        "</form>",
        "</body></html>",
    ]
    return Response(content="\n".join(html_lines), media_type="text/html")


@app.post("/ui/generate")
async def ui_generate(request: Request):
    """
    Handle the form and return the generated M3U as a downloadable file.
    """
    form = await request.form()
    ids = form.getlist("ids")
    if not ids:
        return Response(content="No channels selected.", media_type="text/plain", status_code=400)
    channels = await _unique_channels_from_schedule()
    id_to_name = {c["channel_id"]: c["channel_name"] for c in channels}
    base_host = f"{request.url.scheme}://{request.url.netloc}"
    content = _build_m3u(ids, id_to_name, base_host)
    return Response(
        content=content,
        media_type="audio/x-mpegurl",
        headers={"Content-Disposition": 'attachment; filename="playlist.m3u"'},
    )


@app.get("/")
async def index():
    return {
        "endpoints": {
            "schedule": "/api/schedule",
            "channels": "/api/channels",
            "m3u8_by_channel": "/m3u8/by-channel/{channel_id}",
            "segment_proxy": "/proxy/segment?src=...&ref=...",
            "playlist_api": "/playlist.m3u?ids=123,456",
            "ui_select": "/ui/select",
        }
    }


# Entrypoint for uvicorn: uvicorn server:app --host 0.0.0.0 --port 8000