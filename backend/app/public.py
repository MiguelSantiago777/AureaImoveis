import unicodedata

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from .auth import rate_limit
from .db import Lead, Property, get_db
from .services import (SERVICE_MESSAGES, get_settings, notify_lead, property_message,
                       public_card, public_detail, public_settings, wa_link)

router = APIRouter()


def _norm(s: str) -> str:
    return unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower()


def _published(db: Session):
    return (db.query(Property).filter(Property.published.is_(True))
            .order_by(Property.sort_order, Property.id.desc()))


@router.get("/api/public/settings")
def settings(db: Session = Depends(get_db)):
    return public_settings(db)


@router.get("/api/public/properties")
def list_properties(q: str = "", tipo: str = "", quartos: int = 0, bairro: str = "",
                    destaque: bool = False, db: Session = Depends(get_db)):
    out = []
    nq = _norm(q)
    for p in _published(db).all():
        if destaque and not p.featured:
            continue
        if tipo and _norm(p.property_type) != _norm(tipo):
            continue
        if quartos and (p.bedrooms < quartos if quartos >= 4 else p.bedrooms != quartos):
            continue
        if bairro and _norm(p.neighborhood) != _norm(bairro):
            continue
        if nq:
            hay = _norm(" ".join([p.code, p.title, p.property_type, p.neighborhood, p.region, p.description]))
            if not all(tok in hay for tok in nq.split()):
                continue
        out.append(public_card(p))
    return out


@router.get("/api/public/properties/{code}")
def get_property(code: str, db: Session = Depends(get_db)):
    p = db.query(Property).filter(Property.code == code.upper(), Property.published.is_(True)).first()
    if not p:
        raise HTTPException(404, "Imóvel não encontrado")
    return public_detail(p)


@router.get("/api/public/neighborhoods")
def neighborhoods(db: Session = Depends(get_db)):
    counts: dict[str, int] = {}
    for p in _published(db).all():
        if p.status != "vendido":
            counts[p.neighborhood] = counts.get(p.neighborhood, 0) + 1
    return counts


# WhatsApp redirects: the street only ever exists inside the WhatsApp message,
# never in the page HTML or in the public JSON.
@router.get("/go/whatsapp/imovel/{code}/{intent}")
def wa_property(code: str, intent: str, db: Session = Depends(get_db)):
    p = db.query(Property).filter(Property.code == code.upper(), Property.published.is_(True)).first()
    if not p:
        raise HTTPException(404)
    s = get_settings(db)
    return RedirectResponse(wa_link(s["whatsapp_number"], property_message(p, intent)), status_code=302,
                            headers={"Cache-Control": "no-store", "X-Robots-Tag": "noindex"})


@router.get("/go/whatsapp/servico/{service}")
def wa_service(service: str, db: Session = Depends(get_db)):
    if service not in SERVICE_MESSAGES:
        raise HTTPException(404)
    s = get_settings(db)
    return RedirectResponse(wa_link(s["whatsapp_number"], SERVICE_MESSAGES[service]), status_code=302,
                            headers={"Cache-Control": "no-store", "X-Robots-Tag": "noindex"})


class LeadIn(BaseModel):
    kind: str = Field("avaliacao", pattern="^(avaliacao|contato|encomenda)$")
    name: str = Field(min_length=2, max_length=160)
    phone: str = Field(min_length=8, max_length=40)
    email: str = Field("", max_length=200)
    message: str = Field("", max_length=3000)
    data: dict = Field(default_factory=dict)
    source: str = Field("", max_length=200)
    consent: bool = False
    website: str = ""  # honeypot


ALLOWED_DATA_KEYS = {"neighborhood", "property_type", "bedrooms", "area_m2", "address",
                     "expected_price", "condo_fee", "best_time", "property_code"}


@router.post("/api/public/leads", status_code=201)
def create_lead(body: LeadIn, request: Request, db: Session = Depends(get_db)):
    rate_limit(request, "lead", 6, 600)
    if body.website:  # bot filled the hidden field: pretend success
        return {"ok": True}
    if not body.consent:
        raise HTTPException(422, "É preciso autorizar o contato.")
    data = {k: str(v)[:300] for k, v in (body.data or {}).items() if k in ALLOWED_DATA_KEYS}
    lead = Lead(kind=body.kind, name=body.name.strip(), phone=body.phone.strip(), email=body.email.strip(),
                message=body.message.strip(), data=data, source=body.source[:200])
    db.add(lead)
    db.commit()
    notify_lead(lead)
    return {"ok": True}
