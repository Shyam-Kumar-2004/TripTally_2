from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    app_name: str = "TripTally Specialised Bill Amount & Date OCR Service"
    app_version: str = "1.0.0"
    max_file_size_bytes: int = 10 * 1024 * 1024  # 10 MB
    allowed_extensions: tuple[str, ...] = (".jpg", ".jpeg", ".png", ".webp", ".pdf")
    high_confidence_threshold: float = 0.90
    medium_confidence_threshold: float = 0.70
    paddle_ocr_model_name: str = "PaddleOCR PP-OCRv5"
    trocr_model_name: str = "microsoft/trocr-base-handwritten"
    max_pdf_pages: int = 10
    preload_models_on_startup: bool = True

    class Config:
        env_prefix = "TRIPTALLY_OCR_"


settings = Settings()
