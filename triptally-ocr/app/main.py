from contextlib import asynccontextmanager
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.schemas.extraction_schema import BatchOcrItem, BatchOcrResponse, OcrExtractResponse
from app.services.document_loader import DocumentValidationError, load_document_pages
from app.services.paddle_service import paddle_service
from app.services.trocr_service import trocr_service
from app.services.validation_service import process_pages_and_extract


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if settings.preload_models_on_startup:
        paddle_service.load()
        trocr_service.load()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.get("/api/ocr/health")
def health():
    return {
        "status": "ok",
        "paddle_ocr_loaded": paddle_service.loaded,
        "trocr_loaded": trocr_service.loaded,
    }


@app.get("/api/ocr/model-status")
def model_status():
    return {
        "printed_model": {
            "name": settings.paddle_ocr_model_name,
            "loaded": paddle_service.loaded,
            "error": paddle_service.load_error,
        },
        "handwritten_model": {
            "name": settings.trocr_model_name,
            "loaded": trocr_service.loaded,
            "error": trocr_service.load_error,
        },
        "thresholds": {
            "high_confidence": settings.high_confidence_threshold,
            "medium_confidence": settings.medium_confidence_threshold,
        },
    }


@app.post("/api/ocr/extract", response_model=OcrExtractResponse)
async def extract_single_bill(file: UploadFile = File(...)):
    raw_bytes = await file.read()
    try:
        pages, doc_type = load_document_pages(file.filename or "bill.jpg", raw_bytes)
    except DocumentValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return process_pages_and_extract(pages, document_type=doc_type)


@app.post("/api/ocr/extract-batch", response_model=BatchOcrResponse)
async def extract_batch_bills(files: list[UploadFile] = File(...)):
    if not files:
        raise HTTPException(status_code=400, detail="No files provided.")

    items: list[BatchOcrItem] = []
    for f in files:
        raw_bytes = await f.read()
        try:
            pages, doc_type = load_document_pages(f.filename or "bill.jpg", raw_bytes)
            result = process_pages_and_extract(pages, document_type=doc_type)
            items.append(BatchOcrItem(filename=f.filename or "bill", result=result))
        except DocumentValidationError as exc:
            raise HTTPException(
                status_code=400, detail=f"{f.filename or 'file'}: {exc}"
            ) from exc

    return BatchOcrResponse(success=True, count=len(items), items=items)
