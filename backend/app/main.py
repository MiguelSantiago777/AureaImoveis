import html
import json
import re
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse, HTMLResponse, PlainTextResponse, Response
from fastapi.staticfiles import StaticFiles

from . import config
from .admin import router as admin_router
from .db import Property, SessionLocal, init_db
from .public import router as public_router
from .seed import ensure_admin, seed_demo
from .services import cover_photo, public_settings

app = FastAPI(title="Áurea Empreendimentos", docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(GZipMiddleware, minimum_size=800)


@app.on_event("startup")
def _startup():
    init_db()
    config.MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    with SessionLocal() as db:
        ensure_admin(db)
        seed_demo(db)


@app.middleware("http")
async def headers(request: Request, call_next):
    resp: Response = await call_next(request)
    path = request.url.path
    resp.headers.setdefault("X-Content-Type-Options", "nosniff")
    resp.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    if path.startswith("/admin") or path.startswith("/api/"):
        resp.headers["X-Robots-Tag"] = "noindex, nofollow"
    if path.startswith("/api/"):
        resp.headers.setdefault("Cache-Control", "no-store")
    if path.startswith("/media/"):
        resp.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    return resp


app.include_router(public_router)
app.include_router(admin_router)
app.mount("/media", StaticFiles(directory=str(config.MEDIA_DIR), check_dir=False), name="media")


# ---------------- SEO: sitemap / robots ----------------
@app.get("/robots.txt", response_class=PlainTextResponse)
def robots():
    return f"User-agent: *\nAllow: /\nDisallow: /go/\n\nSitemap: {config.SITE_URL}/sitemap.xml\n"


@app.get("/sitemap.xml")
def sitemap():
    with SessionLocal() as db:
        props = db.query(Property).filter(Property.published.is_(True)).all()
    urls = [("/", "1.0"), ("/imoveis", "0.9")] + [(f"/imovel/{p.code}", "0.8") for p in props]
    body = "".join(f"<url><loc>{config.SITE_URL}{u}</loc><priority>{pr}</priority></url>" for u, pr in urls)
    xml = f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{body}</urlset>'
    return Response(xml, media_type="application/xml")


# ---------------- SPA with server-side meta tags ----------------
INDEX = config.STATIC_DIR / "index.html"
HASHED = re.compile(r"-[A-Z0-9]{8}\.(js|css)$")
DEFAULT_DESC = ("Áurea Empreendimentos: imóveis prontos à venda na Barra Olímpica, Barra da Tijuca, Recreio e "
                "Jacarepaguá. Segurança, transparência e acompanhamento próximo em todas as etapas.")


def _brl(v):
    return f"R$ {v:,.0f}".replace(",", ".") if v else ""


def _meta_for(path: str, db) -> dict:
    m = {"title": "Áurea Empreendimentos | Imóveis à venda na Barra e região",
         "description": DEFAULT_DESC, "image": f"{config.SITE_URL}/og-default.jpg",
         "url": f"{config.SITE_URL}{path}", "jsonld": None, "robots": "index, follow"}
    if path.startswith("/admin"):
        m.update(title="Painel | Áurea Empreendimentos", robots="noindex, nofollow")
    elif path.startswith("/imoveis"):
        m["title"] = "Imóveis à venda na Barra e região | Áurea Empreendimentos"
    elif mt := re.match(r"^/imovel/([A-Za-z0-9-]+)", path):
        p = db.query(Property).filter(Property.code == mt.group(1).upper(), Property.published.is_(True)).first()
        if p:
            bits = [p.property_type, f"{p.bedrooms} quartos" if p.bedrooms else "",
                    f"{p.area_m2:g} m²" if p.area_m2 else "", p.neighborhood]
            head = " · ".join(b for b in bits if b)
            m["title"] = f"{p.title or head} | {p.code} | Áurea Empreendimentos"
            desc = (p.description or "").replace("\n", " ").strip()
            m["description"] = (f"{head}. {_brl(p.price)}. " + desc)[:300]
            cover = cover_photo(p)
            if cover:
                m["image"] = f"{config.SITE_URL}/media/properties/{p.id}/{cover.file_key}_1600.webp"
            m["jsonld"] = {
                "@context": "https://schema.org", "@type": "RealEstateListing",
                "name": p.title or head, "url": m["url"], "image": m["image"],
                "description": m["description"],
                "offers": {"@type": "Offer", "price": p.price, "priceCurrency": "BRL"} if p.price else None,
                "address": {"@type": "PostalAddress", "addressLocality": p.neighborhood,
                            "addressRegion": "RJ", "addressCountry": "BR"},
            }
    return m


def _pixel(pixel_id: str) -> str:
    pid = re.sub(r"\D", "", pixel_id or "")
    if not pid:
        return ""
    return ("<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?"
            "n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;"
            "n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];"
            "s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');"
            f"fbq('init','{pid}');</script>"
            f'<noscript><img height="1" width="1" style="display:none" '
            f'src="https://www.facebook.com/tr?id={pid}&ev=PageView&noscript=1"/></noscript>')


def render_index(path: str) -> str:
    raw = INDEX.read_text(encoding="utf-8")
    with SessionLocal() as db:
        m = _meta_for(path, db)
        settings = public_settings(db)
    e = html.escape
    head = [
        f'<meta name="description" content="{e(m["description"])}">',
        f'<meta name="robots" content="{m["robots"]}">',
        f'<link rel="canonical" href="{e(m["url"])}">',
        '<meta property="og:type" content="website">',
        '<meta property="og:site_name" content="Áurea Empreendimentos">',
        '<meta property="og:locale" content="pt_BR">',
        f'<meta property="og:title" content="{e(m["title"])}">',
        f'<meta property="og:description" content="{e(m["description"])}">',
        f'<meta property="og:url" content="{e(m["url"])}">',
        f'<meta property="og:image" content="{e(m["image"])}">',
        '<meta name="twitter:card" content="summary_large_image">',
    ]
    if m["jsonld"]:
        head.append('<script type="application/ld+json">'
                    + json.dumps(m["jsonld"], ensure_ascii=False).replace("</", "<\\/") + "</script>")
    head.append("<script>window.__AUREA__=" + json.dumps(settings, ensure_ascii=False).replace("</", "<\\/")
                + ";</script>")
    if not path.startswith("/admin"):
        head.append(_pixel(settings.get("meta_pixel_id", "")))
    raw = re.sub(r"<title>.*?</title>", f"<title>{e(m['title'])}</title>", raw, count=1, flags=re.S)
    return raw.replace("</head>", "\n".join(head) + "\n</head>", 1)


@app.get("/{full_path:path}", include_in_schema=False)
def spa(full_path: str, request: Request):
    if full_path.startswith(("api/", "media/", "go/")):
        return Response(status_code=404)
    f = (config.STATIC_DIR / full_path).resolve()
    if full_path and f.is_file() and str(f).startswith(str(config.STATIC_DIR.resolve())):
        cache = "public, max-age=31536000, immutable" if HASHED.search(f.name) else "public, max-age=3600"
        return FileResponse(f, headers={"Cache-Control": cache})
    if not INDEX.exists():
        return HTMLResponse("<h1>Frontend não compilado</h1>", status_code=503)
    return HTMLResponse(render_index("/" + full_path), headers={"Cache-Control": "no-cache"})
