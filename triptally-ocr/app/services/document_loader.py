from pathlib import Path
from PIL import Image
from app.config import settings
from app.utils.image_utils import load_pil_image
from app.utils.pdf_utils import pdf_bytes_to_images


class DocumentValidationError(ValueError):
    """Raised when an uploaded bill fails file type, size, or readability validation."""


def load_document_pages(filename: str, raw_bytes: bytes) -> tuple[list[Image.Image], str]:
    """
    Validates file extension, size, and readability, and returns (pages_as_pil, document_type).
    Leaves original uploaded bytes untouched.
    """
    if not raw_bytes:
        raise DocumentValidationError("Uploaded file is empty.")

    if len(raw_bytes) > settings.max_file_size_bytes:
        raise DocumentValidationError(
            f"File exceeds maximum allowed size of {settings.max_file_size_bytes // (1024 * 1024)} MB."
        )

    ext = Path(filename or "").suffix.lower()
    if ext not in settings.allowed_extensions:
        raise DocumentValidationError(
            f"Unsupported file type '{ext}'. Allowed: {', '.join(settings.allowed_extensions)}"
        )

    if ext == ".pdf":
        try:
            pages = pdf_bytes_to_images(raw_bytes, max_pages=settings.max_pdf_pages)
        except Exception as exc:
            raise DocumentValidationError(f"Unreadable PDF document: {exc}") from exc
        if not pages:
            raise DocumentValidationError("PDF contains no renderable pages.")
        return pages, "pdf_bill"

    try:
        img = load_pil_image(raw_bytes)
        return [img], "receipt"
    except Exception as exc:
        raise DocumentValidationError(f"Unreadable image file: {exc}") from exc
