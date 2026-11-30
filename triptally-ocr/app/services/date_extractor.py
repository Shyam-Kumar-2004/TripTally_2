import re
from datetime import datetime
from app.schemas.extraction_schema import ExtractedDate
from app.services.paddle_service import OcrLine

EXPLICIT_BILL_DATE_LABELS = re.compile(
    r"\b(bill\s*date|invoice\s*date|transaction\s*date|txn\s*date|receipt\s*date|date\s*of\s*purchase|date\s*of\s*travel)\b",
    re.IGNORECASE,
)
PRIMARY_DATE_LABELS = re.compile(
    r"\b(bill\s*date|invoice\s*date|transaction\s*date|txn\s*date|receipt\s*date|date\s*of\s*purchase|date\s*of\s*travel|date)\b",
    re.IGNORECASE,
)
EXCLUDE_DATE_LABELS = re.compile(
    r"\b(due\s*date|payment\s*due|delivery\s*date|ship\s*date|printed\s*on|print\s*date|valid\s*upto|expiry|exp\s*date|dob|birth)\b",
    re.IGNORECASE,
)

DATE_PATTERNS: list[tuple[re.Pattern[str], list[str]]] = [
    # YYYY-MM-DD or YYYY/MM/DD
    (re.compile(r"\b(20\d{2})[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\d|3[01])\b"), ["%Y-%m-%d"]),
    # DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY
    (re.compile(r"\b(0?[1-9]|[12]\d|3[01])[-/.](0?[1-9]|1[0-2])[-/.](20\d{2})\b"), ["%d-%m-%Y"]),
    # DD/MM/YY or DD-MM-YY
    (re.compile(r"\b(0?[1-9]|[12]\d|3[01])[-/.](0?[1-9]|1[0-2])[-/.](\d{2})\b"), ["%d-%m-%y"]),
    # DD MMM YYYY (e.g. 28 Nov 2026)
    (
        re.compile(
            r"\b(0?[1-9]|[12]\d|3[01])\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*[\s,]+(20\d{2})\b",
            re.IGNORECASE,
        ),
        ["%d %b %Y"],
    ),
    # MMM DD, YYYY (e.g. Nov 28, 2026)
    (
        re.compile(
            r"\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\s+(0?[1-9]|[12]\d|3[01])[\s,]+(20\d{2})\b",
            re.IGNORECASE,
        ),
        ["%b %d %Y"],
    ),
]


def _normalize_date_match(pattern_idx: int, groups: tuple[str, ...]) -> str | None:
    try:
        if pattern_idx == 0:
            y, m, d = int(groups[0]), int(groups[1]), int(groups[2])
            dt = datetime(y, m, d)
        elif pattern_idx == 1:
            d, m, y = int(groups[0]), int(groups[1]), int(groups[2])
            dt = datetime(y, m, d)
        elif pattern_idx == 2:
            d, m, yy = int(groups[0]), int(groups[1]), int(groups[2])
            dt = datetime(2000 + yy, m, d)
        elif pattern_idx == 3:
            d, mon, y = groups[0], groups[1][:3].title(), groups[2]
            if mon == "Sep" or groups[1].lower().startswith("sept"):
                mon = "Sep"
            dt = datetime.strptime(f"{int(d):02d} {mon} {y}", "%d %b %Y")
        else:
            mon, d, y = groups[0][:3].title(), groups[1], groups[2]
            dt = datetime.strptime(f"{mon} {int(d):02d} {y}", "%b %d %Y")
        return dt.strftime("%Y-%m-%d")
    except ValueError:
        return None


def extract_bill_date(lines: list[OcrLine]) -> ExtractedDate:
    """
    Extracts ONLY the actual bill/transaction date and normalizes it to YYYY-MM-DD.
    Rejects due dates, delivery dates, print dates, and impossible calendar dates.
    """
    if not lines:
        return ExtractedDate(status="NOT_FOUND", selection_reason="No OCR text lines detected.")

    best_iso: str | None = None
    best_original: str | None = None
    best_score = 0.0
    best_reason = ""
    candidates_seen: set[str] = set()

    for line in lines:
        text = line.text.strip()
        if not text:
            continue

        if EXCLUDE_DATE_LABELS.search(text) and not EXPLICIT_BILL_DATE_LABELS.search(text):
            continue

        for p_idx, (regex, _) in enumerate(DATE_PATTERNS):
            for match in regex.finditer(text):
                iso = _normalize_date_match(p_idx, match.groups())
                if not iso:
                    continue

                candidates_seen.add(iso)
                score = line.confidence * 0.50
                reasons: list[str] = []

                if m_lbl := PRIMARY_DATE_LABELS.search(text):
                    score += 0.44
                    reasons.append(f"Explicit label '{m_lbl.group(1)}'")
                else:
                    score += 0.25
                    reasons.append("Valid calendar date format")

                if line.source == "TrOCR Base Handwritten":
                    reasons.append("Handwritten date via TrOCR")

                score = round(min(0.98, score), 4)
                if score > best_score:
                    best_score = score
                    best_iso = iso
                    best_original = match.group(0)
                    best_reason = "; ".join(reasons)

    if not best_iso:
        return ExtractedDate(
            status="NOT_FOUND",
            selection_reason="No valid transaction/bill date detected.",
        )

    # If multiple distinct dates exist without explicit label, require human review
    if len(candidates_seen) > 1 and "Explicit label" not in best_reason:
        status = "NEEDS_REVIEW"
        best_reason += "; multiple dates present on receipt"
    elif best_score >= 0.90:
        status = "VERIFIED"
    else:
        status = "NEEDS_REVIEW"

    return ExtractedDate(
        value=best_iso,
        original_text=best_original,
        confidence=best_score,
        status=status,
        selection_reason=best_reason,
    )
