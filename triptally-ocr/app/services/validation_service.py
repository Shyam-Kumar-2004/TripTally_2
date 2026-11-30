import time
from app.config import settings
from app.schemas.extraction_schema import (
    ExtractionResult,
    OcrExtractResponse,
    ProcessingInfo,
)
from app.services.amount_extractor import extract_bill_amount
from app.services.date_extractor import extract_bill_date
from app.services.handwriting_detection import refine_handwritten_lines
from app.services.paddle_service import OcrLine, paddle_service
from app.services.preprocessing import preprocess_bill_image


def process_pages_and_extract(
    pages,
    document_type: str = "receipt",
    enable_handwriting_hybrid: bool = True,
) -> OcrExtractResponse:
    """
    Full TripTally specialised Amount & Date extraction pipeline:
    1. Preprocess each page non-destructively.
    2. Run PaddleOCR PP-OCRv5 for printed text detection & recognition.
    3. Crop & pass handwritten/low-confidence regions through TrOCR Base Handwritten.
    4. Extract & validate ONLY Bill Amount and Bill Date.
    5. Apply confidence policy thresholds and set review_required.
    """
    t0 = time.perf_counter()
    all_lines: list[OcrLine] = []
    used_trocr_any = False

    for page_idx, raw_page in enumerate(pages, start=1):
        preprocessed = preprocess_bill_image(raw_page)
        printed_lines = paddle_service.recognize_page(preprocessed, page_num=page_idx)

        if enable_handwriting_hybrid and printed_lines:
            refined_lines, used_trocr = refine_handwritten_lines(preprocessed, printed_lines)
            if used_trocr:
                used_trocr_any = True
            all_lines.extend(refined_lines)
        else:
            all_lines.extend(printed_lines)

    amount = extract_bill_amount(all_lines)
    bill_date = extract_bill_date(all_lines)

    warnings: list[str] = []
    if amount.status != "VERIFIED":
        warnings.append(
            "Bill amount could not be confirmed automatically. Please verify or enter manually."
        )
    if bill_date.status != "VERIFIED":
        warnings.append(
            "Bill date could not be confirmed automatically. Please verify or enter manually."
        )

    review_required = amount.status != "VERIFIED" or bill_date.status != "VERIFIED"
    mode = "hybrid" if used_trocr_any else "printed"
    elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)

    return OcrExtractResponse(
        success=True,
        document_type=document_type,
        extraction=ExtractionResult(amount=amount, date=bill_date),
        processing=ProcessingInfo(
            printed_model=settings.paddle_ocr_model_name,
            handwritten_model="TrOCR Base Handwritten",
            processing_mode=mode,
            pages_processed=len(pages),
            processing_time_ms=elapsed_ms,
        ),
        review_required=review_required,
        warnings=warnings,
    )
