# TripTally Specialised Bill Amount & Date OCR Service (`triptally-ocr`)

Modular Python + FastAPI microservice built specifically for extracting **only two fields** from uploaded travel bills, invoices, fuel receipts, restaurant bills, hotel invoices, and handwritten receipts:

1. **Bill Amount / Total Amount**
2. **Bill Date / Transaction Date**

## Architecture

- **Printed Recognition**: `PaddleOCR PP-OCRv5`
- **Handwritten Recognition**: `TrOCR Base Handwritten` (`microsoft/trocr-base-handwritten`) on cropped handwritten/low-confidence regions
- **Preprocessing**: EXIF orientation normalization, deskewing, bilateral denoising, CLAHE contrast enhancement, and PyMuPDF multi-page PDF rendering
- **Deterministic Extraction & Validation**: Spatial & label-aware ranking (never blindly picks largest number or confuses due date with bill date)

## Running Locally

```bash
cd triptally-ocr
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

## Endpoints

- `POST /api/ocr/extract` — Extract Amount & Date from a single bill (`JPG`, `JPEG`, `PNG`, `WEBP`, `PDF`)
- `POST /api/ocr/extract-batch` — Process multiple bills in one request
- `GET /api/ocr/health` — Service & model health check
- `GET /api/ocr/model-status` — Loaded model status and confidence thresholds

## Running Tests

```bash
pytest -v
```
