from app.services.amount_extractor import extract_bill_amount
from app.services.date_extractor import extract_bill_date
from app.services.paddle_service import OcrLine


def _line(text: str, conf: float = 0.95, y: float = 100.0, source: str = "PaddleOCR PP-OCRv5") -> OcrLine:
    return OcrLine(
        text=text,
        confidence=conf,
        bbox=[[10, y], [200, y], [200, y + 20], [10, y + 20]],
        page=1,
        source=source,
    )


def test_amount_prefers_grand_total_over_subtotal_and_gst():
    lines = [
        _line("Subtotal: Rs. 1,000.00", y=100),
        _line("CGST 9%: Rs. 90.00", y=130),
        _line("SGST 9%: Rs. 90.00", y=160),
        _line("Grand Total: ₹1,180.00", conf=0.97, y=200),
        _line("Phone: 9876543210", y=240),
    ]
    res = extract_bill_amount(lines)
    assert res.value == 1180.00
    assert res.status == "VERIFIED"


def test_amount_ignores_invoice_number_and_largest_id():
    lines = [
        _line("Invoice No: 2026998811", y=50),
        _line("2.5 L x 102.00", y=90),
        _line("Total Payable INR 255.00", conf=0.96, y=150),
    ]
    res = extract_bill_amount(lines)
    assert res.value == 255.00
    assert res.status == "VERIFIED"


def test_date_prefers_invoice_date_over_due_date():
    lines = [
        _line("Due Date: 15/12/2026", y=80),
        _line("Invoice Date: 28/11/2026", conf=0.96, y=120),
        _line("Printed On: 29/11/2026", y=220),
    ]
    res = extract_bill_date(lines)
    assert res.value == "2026-11-28"
    assert res.original_text == "28/11/2026"
    assert res.status == "VERIFIED"


def test_date_supports_month_name_formats():
    lines = [_line("Date of Travel: 28 Nov 2026", conf=0.95, y=100)]
    res = extract_bill_date(lines)
    assert res.value == "2026-11-28"
    assert res.status == "VERIFIED"


def test_handwritten_trocr_line_is_extracted():
    lines = [
        _line("Total Amount: Rs. 850/-", conf=0.84, y=180, source="TrOCR Base Handwritten"),
    ]
    res = extract_bill_amount(lines)
    assert res.value == 850.00
    assert res.status == "NEEDS_REVIEW"
