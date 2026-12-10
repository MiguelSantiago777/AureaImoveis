import io
import uuid
from pathlib import Path

from PIL import Image, ImageOps

from .config import IMAGE_WIDTHS, MEDIA_DIR

try:  # iPhone photos (HEIC)
    from pillow_heif import register_heif_opener
    register_heif_opener()
except Exception:  # pragma: no cover
    pass


def property_dir(property_id: int) -> Path:
    d = MEDIA_DIR / "properties" / str(property_id)
    d.mkdir(parents=True, exist_ok=True)
    return d


def process_upload(property_id: int, raw: bytes) -> tuple[str, int, int]:
    """Decode, fix rotation, strip metadata and save WebP variants. Returns (key, w, h)."""
    img = Image.open(io.BytesIO(raw))
    img = ImageOps.exif_transpose(img)
    if img.mode not in ("RGB",):
        img = img.convert("RGB")
    key = uuid.uuid4().hex[:16]
    out = property_dir(property_id)
    w0, h0 = img.size
    for w in IMAGE_WIDTHS:
        variant = img
        if w0 > w:
            variant = img.resize((w, round(h0 * w / w0)), Image.LANCZOS)
        variant.save(out / f"{key}_{w}.webp", "WEBP", quality=80 if w < 1600 else 82, method=5)
    return key, w0, h0


def delete_files(property_id: int, key: str):
    d = MEDIA_DIR / "properties" / str(property_id)
    for w in IMAGE_WIDTHS:
        (d / f"{key}_{w}.webp").unlink(missing_ok=True)


def photo_urls(property_id: int, key: str) -> dict:
    base = f"/media/properties/{property_id}/{key}"
    return {
        "thumb": f"{base}_480.webp",
        "medium": f"{base}_960.webp",
        "large": f"{base}_1600.webp",
        "srcset": ", ".join(f"{base}_{w}.webp {w}w" for w in IMAGE_WIDTHS),
    }
