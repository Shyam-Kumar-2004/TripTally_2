import re
from app.schemas.extraction_schema import AmountCandidate, ExtractedAmount
from app.services.paddle_service import OcrLine

PRIMARY_TOTAL_LABELS = re.compile(
    r"\b(grand\s*total|net\s*payable|amount\s*payable|total\s*payable|final\s*amount|total\s*amount|invoice\s*total|bill\s*total|paid\s*amount|net\s*amount)\b",
    re.IGNORECASE,
)
GENERIC_TOTAL_LABEL = re.compile(r"\b(total|payable|balance\s*due)\b", re.IGNORECASE)

EXCLUDE_LABELS = re.compile(
    r"\b(sub\s*-?\s*total|subtotal|cgst|sgst|igst|utgst|gst|vat|tax|cess|discount|savings|round\s*off|qty|quantity|rate|unit\s*price|gstin|tin|pan|phone|mob|mobile|tel|invoice\s*no|bill\s*no|receipt\s*no|txn|ref\s*no)\b",
    re.IGNORECASE,
)

PHONE_OR_ID_PATTERN = re.compile(r"\b\d{10,15}\b")
VEHICLE_PATTERN = re.compile(r"\b[A-Z]{2}[-\s]?\d{1,2}[-\s]?[A-Z]{1,3}[-\s]?\d{4}\b", re.IGNORECASE)
QTY_X_RATE_PATTERN = re.compile(r"\d+(?:\.\d+)?\s*[x×*]\s*\d+(?:\.\d+)?", re.IGNORECASE)
AMOUNT_VALUE_PATTERN = re.compile(
    r"(?:(?:rs\.?|inr|₹)\s*)?(\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)(?:\s*/-)?",
    re.IGNORECASE,
)


def _parse_indian_number(raw_num: str) -> float | None:
    cleaned = raw_num.replace(",", "").strip()
    try:
        val = float(cleaned)
        if val <= 0 or val > 10_000_000:
            return None
        return round(val, 2)
    except ValueError:
        return None


def extract_bill_amount(lines: list[OcrLine]) -> ExtractedAmount:
    """
    Extracts ONLY the final payable bill amount using spatial & label rules.
    Never naively picks the largest number, subtotal, tax, discount, or IDs.
    """
    if not lines:
        return ExtractedAmount(status="NOT_FOUND", selection_reason="No OCR text lines detected.")

    sorted_lines = sorted(lines, key=lambda l: (l.page, l.y_center, l.x_min))
    candidates: list[AmountCandidate] = []

    for idx, line in enumerate(sorted_lines):
        text = line.text.strip()
        if not text:
            continue

        # Skip lines that are clearly phone numbers, GSTINs, or vehicle numbers without total labels
        if (PHONE_OR_ID_PATTERN.search(text) or VEHICLE_PATTERN.search(text)) and not PRIMARY_TOTAL_LABELS.search(text):
            continue

        # Combine with previous/next line on same row if label & amount are split horizontally
        neighbor_text = text
        if idx + 1 < len(sorted_lines) and abs(sorted_lines[idx + 1].y_center - line.y_center) < 18:
            neighbor_text = f"{text} {sorted_lines[idx + 1].text}"

        is_excluded = bool(EXCLUDE_LABELS.search(text)) and not bool(PRIMARY_TOTAL_LABELS.search(text))
        if is_excluded:
            continue

        # Remove qty * rate expressions before scanning for final amount
        sanitized = QTY_X_RATE_PATTERN.sub(" ", neighbor_text)
        has_currency = bool(re.search(r"(₹|rs\.?|inr|/-)", neighbor_text, re.IGNORECASE))

        for match in AMOUNT_VALUE_PATTERN.finditer(sanitized):
            raw_token = match.group(0).strip()
            num_str = match.group(1)
            val = _parse_indian_number(num_str)
            if val is None:
                continue

            # Reject bare 4-digit year-like numbers (e.g., 2026) unless currency/label present
            if 1990 <= val <= 2099 and "." not in num_str and not has_currency and not PRIMARY_TOTAL_LABELS.search(neighbor_text):
                continue

            score = line.confidence * 0.45
            reasons: list[str] = []
            matched_label = None

            if m_prim := PRIMARY_TOTAL_LABELS.search(neighbor_text):
                score += 0.45
                matched_label = m_prim.group(1)
                reasons.append(f"Explicit final total label '{matched_label}'")
            elif m_gen := GENERIC_TOTAL_LABEL.search(neighbor_text):
                score += 0.25
                matched_label = m_gen.group(1)
                reasons.append(f"Total label '{matched_label}'")
            else:
                reasons.append("Unlabelled numeric value")

            if has_currency:
                score += 0.10
                reasons.append("Currency indicator present")

            if line.source == "TrOCR Base Handwritten":
                reasons.append("Handwritten recognition via TrOCR")

            # Slight preference for lower vertical position on single-page receipts
            if idx >= len(sorted_lines) * 0.5:
                score += 0.05
                reasons.append("Located in summary/footer region")

            candidates.append(
                AmountCandidate(
                    value=val,
                    original_text=text,
                    label=matched_label,
                    score=round(min(0.99, score), 4),
                    reason="; ".join(reasons),
                )
            )

    if not candidates:
        return ExtractedAmount(
            status="NOT_FOUND",
            selection_reason="No valid payable amount found after filtering taxes, subtotals, and IDs.",
        )

    # Deduplicate by (value, original_text), keeping highest score
    best_by_key: dict[tuple[float, str], AmountCandidate] = {}
    for c in candidates:
        key = (c.value, c.original_text)
        if key not in best_by_key or c.score > best_by_key[key].score:
            best_by_key[key] = c

    ranked = sorted(best_by_key.values(), key=lambda c: c.score, reverse=True)
    top = ranked[0]

    # Check ambiguity: two different labelled totals with nearly identical high scores
    ambiguous = (
        len(ranked) > 1
        and ranked[1].value != top.value
        and abs(ranked[0].score - ranked[1].score) < 0.05
        and top.label is None
    )

    if ambiguous or top.score < 0.70:
        status = "NEEDS_REVIEW"
    elif top.score >= 0.90 and top.label is not None:
        status = "VERIFIED"
    else:
        status = "NEEDS_REVIEW"

    return ExtractedAmount(
        value=top.value,
        currency="INR",
        original_text=top.original_text,
        confidence=top.score,
        status=status,
        candidates=ranked[:5],
        selection_reason=top.reason,
    )
