"""Bulk import of photos from folders named by property code.

    docker compose run --rm -v "C:/fotos:/import" web python -m app.import_photos /import

Expected layout: /import/AU01/*.jpg, /import/AU02/*.jpg ...
Files are added in name order; the room is guessed from the filename
(sala, varanda, cozinha...), then the house order rule is applied.
"""
import sys
from pathlib import Path

from .admin import _room_rank, guess_room
from .db import Photo, Property, SessionLocal, init_db
from .images import process_upload

EXTS = {".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"}


def main(root: str):
    init_db()
    with SessionLocal() as db:
        for folder in sorted(Path(root).iterdir()):
            if not folder.is_dir():
                continue
            code = folder.name.split(" ")[0].split("-")[0].strip().upper()
            p = db.query(Property).filter(Property.code == code).first()
            if not p:
                print(f"[pulado] {folder.name}: nenhum imóvel com código {code}")
                continue
            files = sorted(f for f in folder.iterdir() if f.suffix.lower() in EXTS)
            pos = max((ph.position for ph in p.photos), default=-1) + 1
            for f in files:
                try:
                    key, w, h = process_upload(p.id, f.read_bytes())
                except Exception as e:
                    print(f"  [erro] {f.name}: {e}")
                    continue
                db.add(Photo(property_id=p.id, file_key=key, width=w, height=h, position=pos,
                             room=guess_room(f.name), original_name=f.name))
                pos += 1
            db.flush()
            db.refresh(p)
            for i, ph in enumerate(sorted(p.photos, key=lambda x: (_room_rank(x.room), x.position))):
                ph.position = i
            db.commit()
            print(f"[ok] {code}: {len(files)} fotos importadas")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "/import")
