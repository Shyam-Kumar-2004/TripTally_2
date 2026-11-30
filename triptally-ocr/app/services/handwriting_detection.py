import re
from PIL import Image
from app.services.paddle_service import OcrLine
from app.services.trocr_service import trocr_service
from app.utils.image_utils import crop_bbox_pil


HANDWRITTEN_CANDIDATE_KEYWORDS = re.compile(
    r"(total|amount|payable|net|grand|date|bill|inv|rs|inr|₹|\d)", re.IGNORECASE
)


def needs_handwriting_pass(line: OcrLine) -> bool:
    """
    Determines whether a detected region should be cropped and passed to TrOCR Base Handwritten:
    - Low PaddleOCR confidence (< 0.72) on lines that may contain amount or date
    - Or garbled/short numeric fragments near bill totals/dates
    """
    if line.confidence < 0.72 and HANDWRITTEN_CANDIDATE_KEYWORDS.search(line.text):
        return True
    return False


def refine_handwritten_lines(
    page_img: Image.Image, lines: list[OcrLine]
) -> tuple[list[OcrLine], bool]:
    """
    Hybrid pipeline:
    1. Identifies low-confidence/handwritten candidate regions from PaddleOCR detection boxes.
    2. Crops each candidate region cleanly.
    3. Runs TrOCR Base Handwritten on the crop.
    4. Retains original bounding box coordinates and updates text/source if TrOCR improves it.
    """
    if not lines:
        return lines, False

    refined: list[OcrLine] = []
    used_trocr = False

    for line in lines:
        if needs_handwriting_pass(line):
            crop = crop_bbox_pil(page_img, line.bbox, padding=8)
            hw_text, hw_conf = trocr_service.recognize_crop(crop)
            if hw_text and (hw_conf >= line.confidence or len(hw_text) >= len(line.text)):
                used_trocr = True
                refined.append(
                    OcrLine(
                        text=hw_text,
                        confidence=hw_conf,
                        bbox=line.bbox,
                        page=line.page,
                        source="TrOCR Base Handwritten",
                    )
                )
                continue
        refined.append(line)

    return refined, used_trocr
