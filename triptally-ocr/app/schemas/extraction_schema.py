from typing import Literal, Optional
from pydantic import BaseModel, Field


FieldStatus = Literal["VERIFIED", "NEEDS_REVIEW", "NOT_FOUND", "INVALID"]


class AmountCandidate(BaseModel):
    value: float
    original_text: str
    label: Optional[str] = None
    score: float
    reason: str


class ExtractedAmount(BaseModel):
    value: Optional[float] = None
    currency: str = "INR"
    original_text: Optional[str] = None
    confidence: float = Field(default=0.0, ge=0.0, le=1.0)
    status: FieldStatus = "NOT_FOUND"
    candidates: list[AmountCandidate] = Field(default_factory=list)
    selection_reason: Optional[str] = None


class ExtractedDate(BaseModel):
    value: Optional[str] = None  # ISO YYYY-MM-DD
    original_text: Optional[str] = None
    confidence: float = Field(default=0.0, ge=0.0, le=1.0)
    status: FieldStatus = "NOT_FOUND"
    selection_reason: Optional[str] = None


class ExtractionResult(BaseModel):
    amount: ExtractedAmount
    date: ExtractedDate


class ProcessingInfo(BaseModel):
    printed_model: str = "PaddleOCR PP-OCRv5"
    handwritten_model: str = "TrOCR Base Handwritten"
    processing_mode: Literal["printed", "handwritten", "hybrid"] = "printed"
    pages_processed: int = 1
    processing_time_ms: Optional[float] = None


class OcrExtractResponse(BaseModel):
    success: bool = True
    document_type: str = "receipt"
    extraction: ExtractionResult
    processing: ProcessingInfo
    review_required: bool = False
    warnings: list[str] = Field(default_factory=list)


class BatchOcrItem(BaseModel):
    filename: str
    result: OcrExtractResponse


class BatchOcrResponse(BaseModel):
    success: bool = True
    count: int
    items: list[BatchOcrItem]
