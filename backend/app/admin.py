import csv
import io
import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, File, HTTPException, Request, Response, UploadFile
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from . import config
from .auth import COOKIE_NAME, current_user, hash_password, make_token, rate_limit, verify_password
from .db import Lead, Photo, Property, Setting, User, get_db
from .images import delete_files, process_upload
from .services import DEFAULT_SETTINGS, admin_dict, get_settings, lead_dict, next_code

router = APIRouter()
admin = APIRouter(prefix="/api/admin", dependencies=[Depends(current_user)])


# ---------------- auth ----------------
class LoginIn(BaseModel):
    email: str
    password: str


@router.post("/api/auth/login")
def login(body: LoginIn, request: Request, response: Response, db: Session = Depends(get_db)):
    rate_limit(request, "login", 8, 900)
    user = db.query(User).filter(User.email == body.email.strip().lower()).first()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(401, "E-mail ou senha incorretos")
    response.set_cookie(COOKIE_NAME, make_token(user), httponly=True, samesite="strict",
                        secure=config.COOKIE_SECURE, max_age=config.SESSION_HOURS * 3600, path="/")
    return {"email": user.email, "name": user.name}


@router.post("/api/auth/logout")
def logout(response: Response):
    response.delete_cookie(COOKIE_NAME, path="/")
    return {"ok": True}


@router.get("/api/auth/me")
def me(user: User = Depends(current_user)):
    return {"email": user.email, "name": user.name}


class PasswordIn(BaseModel):
    current: str
    new: str = Field(min_length=10)


@router.post("/api/auth/password")
def change_password(body: PasswordIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    if not verify_password(body.current, user.password_hash):
        raise HTTPException(400, "Senha atual incorreta")
    user.password_hash = hash_password(body.new)
    db.commit()
    return {"ok": True}


# ---------------- dashboard ----------------
@admin.get("/stats")
def stats(db: Session = Depends(get_db)):
    props = db.query(Property).all()
    return {
        "properties": len(props),
        "published": sum(p.published for p in props),
        "without_photos": sum(1 for p in props if not p.photos),
        "leads_new": db.query(Lead).filter(Lead.status == "novo").count(),
        "leads_total": db.query(Lead).count(),
    }


# ---------------- properties ----------------
class PropertyIn(BaseModel):
    title: str = ""
    property_type: str = "Apartamento"
    neighborhood: str = "Barra Olímpica"
    region: str = ""
    price: float | None = None
    area_m2: float | None = None
    bedrooms: int = 0
    suites: int = 0
    bathrooms: int = 0
    parking: int = 0
    condo_fee: float | None = None
    iptu: float | None = None
    iptu_period: str = "anual"
    description: str = ""
    highlights: list[str] = []
    leisure: list[str] = []
    status: str = "disponivel"
    published: bool = False
    featured: bool = False
    sort_order: int = 0
    street: str = ""
    number: str = ""
    complement: str = ""
    building_name: str = ""
    city: str = "Rio de Janeiro/RJ"
    cep: str = ""
    ficha: dict = {}


def _get(db: Session, pid: int) -> Property:
    p = db.get(Property, pid)
    if not p:
        raise HTTPException(404, "Imóvel não encontrado")
    return p


@admin.get("/properties")
def list_props(db: Session = Depends(get_db)):
    props = db.query(Property).order_by(Property.sort_order, Property.id.desc()).all()
    return [{k: v for k, v in admin_dict(p).items() if k not in ("ficha", "photos", "description")}
            | {"photo_count": len(p.photos), "hidden_count": sum(ph.hidden for ph in p.photos)}
            for p in props]


@admin.post("/properties", status_code=201)
def create_prop(body: PropertyIn, db: Session = Depends(get_db)):
    p = Property(code=next_code(db), **body.model_dump())
    db.add(p)
    db.commit()
    return admin_dict(p)


@admin.get("/properties/{pid}")
def get_prop(pid: int, db: Session = Depends(get_db)):
    return admin_dict(_get(db, pid))


@admin.put("/properties/{pid}")
def update_prop(pid: int, body: PropertyIn, db: Session = Depends(get_db)):
    p = _get(db, pid)
    for k, v in body.model_dump().items():
        setattr(p, k, v)
    p.updated_at = datetime.utcnow()
    db.commit()
    return admin_dict(p)


@admin.delete("/properties/{pid}")
def delete_prop(pid: int, db: Session = Depends(get_db)):
    p = _get(db, pid)
    for ph in p.photos:
        delete_files(p.id, ph.file_key)
    db.delete(p)
    db.commit()
    return {"ok": True}


# ---------------- photos ----------------
ROOM_HINTS = [
    ("varanda", "varanda"), ("sacada", "varanda"), ("sala", "sala"), ("estar", "sala"),
    ("jantar", "jantar"), ("corredor", "corredor"), ("hall", "corredor"), ("cozinha", "cozinha"),
    ("servico", "area_servico"), ("serviço", "area_servico"), ("lavanderia", "area_servico"),
    ("suite", "suite"), ("suíte", "suite"), ("quarto", "quarto"), ("dormit", "quarto"),
    ("banheiro", "banheiro"), ("lavabo", "banheiro"), ("wc", "banheiro"), ("piscina", "lazer"),
    ("lazer", "lazer"), ("academia", "lazer"), ("churrasq", "lazer"), ("playground", "lazer"),
    ("fachada", "fachada"), ("portaria", "fachada"),
]


def guess_room(filename: str) -> str:
    n = filename.lower()
    for hint, room in ROOM_HINTS:
        if hint in n:
            return room
    return "outros"


def _room_rank(room: str) -> int:
    return config.ROOM_ORDER.index(room) if room in config.ROOM_ORDER else len(config.ROOM_ORDER)


@admin.post("/properties/{pid}/photos")
async def upload_photos(pid: int, files: list[UploadFile] = File(...), db: Session = Depends(get_db)):
    p = _get(db, pid)
    pos = max((ph.position for ph in p.photos), default=-1) + 1
    added, errors = [], []
    for f in files:
        raw = await f.read()
        if len(raw) > config.MAX_UPLOAD_MB * 1024 * 1024:
            errors.append(f"{f.filename}: maior que {config.MAX_UPLOAD_MB} MB")
            continue
        try:
            key, w, h = process_upload(p.id, raw)
        except Exception:
            errors.append(f"{f.filename}: arquivo de imagem inválido")
            continue
        ph = Photo(property_id=p.id, file_key=key, width=w, height=h, position=pos,
                   room=guess_room(f.filename or ""), original_name=(f.filename or "")[:255])
        db.add(ph)
        added.append(ph)
        pos += 1
    db.commit()
    db.refresh(p)
    return {"property": admin_dict(p), "errors": errors}


class PhotoPatch(BaseModel):
    id: int
    room: str | None = None
    caption: str | None = None
    hidden: bool | None = None


class PhotosBulk(BaseModel):
    order: list[int]
    cover_id: int | None = None
    photos: list[PhotoPatch] = []


@admin.put("/properties/{pid}/photos")
def save_photos(pid: int, body: PhotosBulk, db: Session = Depends(get_db)):
    """Save order, cover, rooms, captions and hidden flags in one go."""
    p = _get(db, pid)
    by_id = {ph.id: ph for ph in p.photos}
    for i, phid in enumerate(body.order):
        if phid in by_id:
            by_id[phid].position = i
    for patch in body.photos:
        ph = by_id.get(patch.id)
        if not ph:
            continue
        if patch.room is not None and patch.room in config.ROOM_ORDER:
            ph.room = patch.room
        if patch.caption is not None:
            ph.caption = patch.caption[:200]
        if patch.hidden is not None:
            ph.hidden = patch.hidden
    if body.cover_id is not None:  # 0 = no fixed cover (first visible photo is used)
        for ph in p.photos:
            ph.is_cover = ph.id == body.cover_id
    db.commit()
    db.refresh(p)
    return admin_dict(p)


@admin.post("/properties/{pid}/photos/auto-order")
def auto_order(pid: int, db: Session = Depends(get_db)):
    """Apply the house rule: sala, varanda, corredor, jantar, cozinha, serviço, quartos, banheiros, lazer."""
    p = _get(db, pid)
    ordered = sorted(p.photos, key=lambda ph: (_room_rank(ph.room), ph.position))
    for i, ph in enumerate(ordered):
        ph.position = i
    db.commit()
    db.refresh(p)
    return admin_dict(p)


@admin.delete("/properties/{pid}/photos/{photo_id}")
def delete_photo(pid: int, photo_id: int, db: Session = Depends(get_db)):
    p = _get(db, pid)
    ph = next((x for x in p.photos if x.id == photo_id), None)
    if not ph:
        raise HTTPException(404)
    delete_files(p.id, ph.file_key)
    db.delete(ph)
    db.commit()
    db.refresh(p)
    return admin_dict(p)


# ---------------- leads ----------------
@admin.get("/leads")
def list_leads(status: str = "", kind: str = "", db: Session = Depends(get_db)):
    q = db.query(Lead)
    if status:
        q = q.filter(Lead.status == status)
    if kind:
        q = q.filter(Lead.kind == kind)
    return [lead_dict(l) for l in q.order_by(Lead.id.desc()).limit(1000).all()]


class LeadPatch(BaseModel):
    status: str | None = Field(None, pattern="^(novo|em_contato|concluido|descartado)$")
    notes: str | None = None


@admin.patch("/leads/{lid}")
def patch_lead(lid: int, body: LeadPatch, db: Session = Depends(get_db)):
    l = db.get(Lead, lid)
    if not l:
        raise HTTPException(404)
    if body.status is not None:
        l.status = body.status
    if body.notes is not None:
        l.notes = body.notes
    db.commit()
    return lead_dict(l)


@admin.delete("/leads/{lid}")
def delete_lead(lid: int, db: Session = Depends(get_db)):
    l = db.get(Lead, lid)
    if l:
        db.delete(l)
        db.commit()
    return {"ok": True}


@admin.get("/leads.csv")
def leads_csv(db: Session = Depends(get_db)):
    buf = io.StringIO()
    buf.write("﻿")  # Excel-friendly UTF-8
    w = csv.writer(buf, delimiter=";")
    w.writerow(["Data", "Tipo", "Status", "Nome", "Telefone", "E-mail", "Bairro", "Tipo de imóvel",
                "Quartos", "Área m²", "Endereço", "Valor esperado", "Mensagem", "Anotações"])
    for l in db.query(Lead).order_by(Lead.id.desc()).all():
        d = l.data or {}
        w.writerow([l.created_at.strftime("%d/%m/%Y %H:%M"), l.kind, l.status, l.name, l.phone, l.email,
                    d.get("neighborhood", ""), d.get("property_type", ""), d.get("bedrooms", ""),
                    d.get("area_m2", ""), d.get("address", ""), d.get("expected_price", ""), l.message, l.notes])
    return StreamingResponse(iter([buf.getvalue()]), media_type="text/csv; charset=utf-8",
                             headers={"Content-Disposition": "attachment; filename=leads-aurea.csv"})


# ---------------- settings ----------------
@admin.get("/settings")
def read_settings(db: Session = Depends(get_db)):
    return get_settings(db)


@admin.put("/settings")
def write_settings(body: dict, db: Session = Depends(get_db)):
    for k, v in body.items():
        if k not in DEFAULT_SETTINGS:
            continue
        row = db.get(Setting, k) or Setting(key=k)
        row.value = str(v if v is not None else "")[:2000]
        db.merge(row)
    db.commit()
    return get_settings(db)


@admin.post("/settings/hero-video")
async def upload_hero_video(file: UploadFile = File(...), db: Session = Depends(get_db)):
    if not (file.content_type or "").startswith("video/"):
        raise HTTPException(400, "Envie um arquivo de vídeo (MP4).")
    raw = await file.read()
    if len(raw) > config.MAX_VIDEO_MB * 1024 * 1024:
        raise HTTPException(400, f"Vídeo maior que {config.MAX_VIDEO_MB} MB.")
    d = config.MEDIA_DIR / "site"
    d.mkdir(parents=True, exist_ok=True)
    name = f"hero-{uuid.uuid4().hex[:8]}.mp4"
    (d / name).write_bytes(raw)
    url = f"/media/site/{name}"
    db.merge(Setting(key="hero_video_url", value=url))
    db.commit()
    return {"url": url}


router.include_router(admin)
