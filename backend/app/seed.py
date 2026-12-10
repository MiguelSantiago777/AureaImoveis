import os
import secrets

from sqlalchemy.orm import Session

from . import config
from .auth import hash_password
from .db import Property, User

EMPTY_FICHA = {
    "drive_folder_url": "", "typology": "", "broker_name": "", "broker_creci": "",
    "intake_date": "", "exclusive": False, "exclusive_until": "", "other_agencies": "",
    "sale_authorization": False, "partner_agency": "",
    "owner_name": "", "owner_doc": "", "owner_whatsapp": "", "owner_email": "",
    "min_price": None, "payment_conditions": [], "permuta_details": "",
    "commission_pct": None, "split_company_pct": None, "split_capture_pct": None, "split_sale_pct": None,
    "photo_kind": [], "photo_count_note": "", "video_kinds": [],
    "site_link": "", "portal_zap": "", "portal_other": "", "social_instagram": "", "social_other": "",
    "campaign": {"budget": None, "start": "", "end": "", "payment": "", "platforms": [], "objectives": [],
                 "audience": "", "creatives": "", "goal": ""},
    "results": [], "diary": [],
}


def ensure_admin(db: Session):
    if db.query(User).count():
        return
    pw = config.ADMIN_PASSWORD
    if not pw:
        pw = secrets.token_urlsafe(12)
        print("=" * 64)
        print(f"  Usuário admin criado: {config.ADMIN_EMAIL}")
        print(f"  Senha gerada: {pw}")
        print("  Defina ADMIN_PASSWORD no .env para escolher a sua.")
        print("=" * 64, flush=True)
    db.add(User(email=config.ADMIN_EMAIL.lower(), name="Administrador", password_hash=hash_password(pw)))
    db.commit()


def seed_demo(db: Session):
    """Load the three listings from the current site (once, on an empty database)."""
    if os.getenv("SEED_DEMO", "true").lower() != "true" or db.query(Property).count():
        return
    base = dict(region="Zona Oeste, Rio de Janeiro", published=True, ficha=EMPTY_FICHA)
    db.add_all([
        Property(code="AU01", title="Apartamento de 3 quartos na Barra Olímpica", property_type="Apartamento",
                 neighborhood="Barra Olímpica", price=670000, bedrooms=3, suites=1, bathrooms=2, parking=1,
                 featured=True, sort_order=1,
                 description="Apartamento pronto para morar na Barra Olímpica. (Revisar a descrição no painel.)",
                 highlights=["Pronto para morar", "Varanda", "Próximo ao Parque Olímpico"],
                 leisure=["Piscina", "Academia", "Salão de festas", "Playground"], **base),
        Property(code="AU02", title="Apartamento de 3 quartos com varanda na Barra Olímpica",
                 property_type="Apartamento", neighborhood="Barra Olímpica", price=750000, bedrooms=3, suites=1,
                 bathrooms=2, parking=2, featured=True, sort_order=2,
                 description="Apartamento amplo na Barra Olímpica. (Revisar a descrição no painel.)",
                 highlights=["Varanda", "2 vagas", "Condomínio com lazer completo"],
                 leisure=["Piscina", "Churrasqueira", "Quadra", "Salão de festas"], **base),
        Property(code="AU03", title="Cobertura de 134 m²", property_type="Cobertura",
                 neighborhood="Barra Olímpica", price=1160000, area_m2=134, bedrooms=3, suites=1, bathrooms=3,
                 parking=2, featured=True, sort_order=3,
                 description="Cobertura de 134 m². Fotos em breve. (Revisar a descrição no painel.)",
                 highlights=["Cobertura", "134 m²"], leisure=[], **base),
    ])
    db.commit()
