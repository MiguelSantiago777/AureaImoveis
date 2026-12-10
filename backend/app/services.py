"""Shared helpers: settings, serializers and WhatsApp messages."""
import re
import smtplib
import threading
import unicodedata
from email.message import EmailMessage
from urllib.parse import quote

from sqlalchemy.orm import Session

from . import config
from .db import Lead, Photo, Property, Setting
from .images import photo_urls

DEFAULT_SETTINGS = {
    "whatsapp_number": "5521900000000",
    "phone_display": "(21) 90000-0000",
    "contact_email": "contato@aureaempreendimentos.com.br",
    "instagram_url": "https://www.instagram.com/",
    "facebook_url": "https://www.facebook.com/",
    "office_address": "Av. Embaixador Abelardo Bueno, 3330 – Flex Tower, Barra Olímpica, Rio de Janeiro/RJ",
    "office_hours": "Segunda a sexta, das 10h às 18h",
    "creci": "",
    "meta_pixel_id": "",
    "hero_video_url": "https://videos.pexels.com/video-files/30198962/12948357_1280_720_30fps.mp4",
    "hero_poster_url": "",
    "hero_title": "Seu novo imóvel começa aqui",
    "hero_subtitle": "Imóveis prontos na Barra Olímpica, Barra da Tijuca, Recreio e Jacarepaguá, com acompanhamento próximo do início ao fim.",
}

PUBLIC_SETTING_KEYS = [
    "whatsapp_number", "phone_display", "contact_email", "instagram_url", "facebook_url",
    "office_address", "office_hours", "creci", "meta_pixel_id", "hero_video_url",
    "hero_poster_url", "hero_title", "hero_subtitle",
]

SERVICE_MESSAGES = {
    "encomenda": "Olá! Vi no site da Áurea a opção de imóvel sob encomenda. Estou procurando um imóvel e gostaria que vocês me ajudassem a encontrar.",
    "financiamento": "Olá! Vi no site da Áurea e gostaria de fazer uma simulação de financiamento imobiliário.",
    "cadastro": "Olá! Vi no site da Áurea e gostaria de cadastrar meu imóvel para venda.",
    "contato": "Olá! Vi o site da Áurea e gostaria de falar com um corretor.",
}


def get_settings(db: Session) -> dict:
    out = dict(DEFAULT_SETTINGS)
    for s in db.query(Setting).all():
        out[s.key] = s.value
    return out


def public_settings(db: Session) -> dict:
    s = get_settings(db)
    return {k: s.get(k, "") for k in PUBLIC_SETTING_KEYS}


def wa_link(number: str, text: str) -> str:
    digits = re.sub(r"\D", "", number or "")
    return f"https://wa.me/{digits}?text={quote(text)}"


def property_message(p: Property, intent: str) -> str:
    title = (p.title or f"{p.property_type} em {p.neighborhood}").strip()
    title = title[0].lower() + title[1:] if title else title
    where = f"da {p.street.strip()}" if p.street.strip() else f"em {p.neighborhood}"
    if intent == "visita":
        return f"Olá! Gostaria de agendar uma visita ao imóvel {where}, código {p.code}, um {title} que vi no site da Áurea."
    return f"Olá! Tenho interesse no imóvel {where}, código {p.code}, um {title} que vi no site da Áurea."


def slugify(s: str) -> str:
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def cover_photo(p: Property, include_hidden: bool = False) -> Photo | None:
    photos = [ph for ph in p.photos if include_hidden or not ph.hidden]
    for ph in photos:
        if ph.is_cover:
            return ph
    return photos[0] if photos else None


def photo_dict(ph: Photo, admin: bool = False) -> dict:
    d = {
        "id": ph.id, "width": ph.width, "height": ph.height, "room": ph.room,
        "room_label": config.ROOM_LABELS.get(ph.room, ""), "caption": ph.caption,
        **photo_urls(ph.property_id, ph.file_key),
    }
    if admin:
        d.update({"hidden": ph.hidden, "is_cover": ph.is_cover, "position": ph.position,
                  "original_name": ph.original_name})
    return d


def public_card(p: Property) -> dict:
    cover = cover_photo(p)
    return {
        "code": p.code,
        "slug": slugify(f"{p.property_type} {p.bedrooms} quartos {p.neighborhood}") if p.bedrooms else slugify(f"{p.property_type} {p.neighborhood}"),
        "title": p.title, "property_type": p.property_type,
        "neighborhood": p.neighborhood, "region": p.region,
        "price": p.price, "area_m2": p.area_m2, "bedrooms": p.bedrooms, "suites": p.suites,
        "bathrooms": p.bathrooms, "parking": p.parking, "status": p.status,
        "featured": p.featured,
        "cover": photo_dict(cover) if cover else None,
        "photo_count": len([ph for ph in p.photos if not ph.hidden]),
    }


def public_detail(p: Property) -> dict:
    """Public view. Never includes street, number, building name, owner or ficha."""
    visible = [ph for ph in p.photos if not ph.hidden]
    return {
        **public_card(p),
        "description": p.description, "highlights": p.highlights or [], "leisure": p.leisure or [],
        "condo_fee": p.condo_fee, "iptu": p.iptu, "iptu_period": p.iptu_period,
        "photos": [photo_dict(ph) for ph in visible],
    }


def admin_dict(p: Property) -> dict:
    cover = cover_photo(p, include_hidden=True)
    return {
        "id": p.id, "code": p.code, "title": p.title, "property_type": p.property_type,
        "neighborhood": p.neighborhood, "region": p.region, "price": p.price, "area_m2": p.area_m2,
        "bedrooms": p.bedrooms, "suites": p.suites, "bathrooms": p.bathrooms, "parking": p.parking,
        "condo_fee": p.condo_fee, "iptu": p.iptu, "iptu_period": p.iptu_period,
        "description": p.description, "highlights": p.highlights or [], "leisure": p.leisure or [],
        "status": p.status, "published": p.published, "featured": p.featured, "sort_order": p.sort_order,
        "street": p.street, "number": p.number, "complement": p.complement,
        "building_name": p.building_name, "city": p.city, "cep": p.cep,
        "ficha": p.ficha or {},
        "photos": [photo_dict(ph, admin=True) for ph in p.photos],
        "cover": photo_dict(cover) if cover else None,
        "created_at": p.created_at.isoformat() if p.created_at else None,
        "updated_at": p.updated_at.isoformat() if p.updated_at else None,
    }


def lead_dict(l: Lead) -> dict:
    return {"id": l.id, "kind": l.kind, "name": l.name, "phone": l.phone, "email": l.email,
            "data": l.data or {}, "message": l.message, "status": l.status, "notes": l.notes,
            "source": l.source, "created_at": l.created_at.isoformat() + "Z"}


def next_code(db: Session) -> str:
    nums = [int(m.group(1)) for (c,) in db.query(Property.code).all() if (m := re.match(r"AU(\d+)$", c))]
    return f"AU{(max(nums) + 1 if nums else 1):02d}"


def notify_lead(lead: Lead):
    if not (config.SMTP_HOST and config.LEADS_NOTIFY_TO):
        return

    def _send():
        try:
            msg = EmailMessage()
            label = "Avaliação de imóvel" if lead.kind == "avaliacao" else "Contato"
            msg["Subject"] = f"[Site Áurea] Novo lead: {label} – {lead.name}"
            msg["From"] = config.SMTP_FROM
            msg["To"] = config.LEADS_NOTIFY_TO
            lines = [f"Nome: {lead.name}", f"Telefone: {lead.phone}", f"E-mail: {lead.email}"]
            lines += [f"{k}: {v}" for k, v in (lead.data or {}).items() if v]
            lines += ["", lead.message or "", "", f"Ver no painel: {config.SITE_URL}/admin/leads"]
            msg.set_content("\n".join(lines))
            with smtplib.SMTP(config.SMTP_HOST, config.SMTP_PORT, timeout=15) as s:
                s.starttls()
                if config.SMTP_USER:
                    s.login(config.SMTP_USER, config.SMTP_PASSWORD)
                s.send_message(msg)
        except Exception as e:  # never break the form because of e-mail
            print("lead e-mail failed:", e)

    threading.Thread(target=_send, daemon=True).start()
