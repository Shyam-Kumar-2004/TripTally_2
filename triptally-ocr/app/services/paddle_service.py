from dataclasses import dataclass
from typing import Optional
import numpy as np
from PIL import Image


@dataclass
class OcrLine:
    text: str
    confidence: float
    bbox: list[list[float]]  # [[x1,y1], [x2,y2], [x3,y3], [x4,y4]]
    page: int = 1
    source: str = "PaddleOCR PP-OCRv5"

    @property
    def y_center(self) -> float:
        return sum(pt[1] for pt in self.bbox) / max(1, len(self.bbox))

    @property
    def x_min(self) -> float:
        return min(pt[0] for pt in self.bbox)


class PaddleOcrService:
    """Singleton wrapper around PaddleOCR PP-OCRv5 for printed bills and receipts."""

    def __init__(self) -> None:
        self._engine = None
        self.loaded = False
        self.load_error: Optional[str] = None

    def load(self) -> None:
        if self._engine is not None:
            return
        try:
            from paddleocr import PaddleOCR

            # PP-OCRv5 printed text detection & recognition
            self._engine = PaddleOCR(
                use_angle_cls=True,
                lang="en",
                ocr_version="PP-OCRv5",
                show_log=False,
            )
            self.loaded = True
            self.load_error = None
        except Exception as exc:
            self.loaded = False
            self.load_error = str(exc)

    def recognize_page(self, img: Image.Image, page_num: int = 1) -> list[OcrLine]:
        if not self.loaded:
            self.load()
        if not self._engine:
            return []

        arr = np.array(img)
        raw = self._engine.ocr(arr, cls=True)
        lines: list[OcrLine] = []
        if not raw:
            return lines

        for block in raw:
            if not block:
                continue
            for entry in block:
                if len(entry) < 2:
                    continue
                bbox, (text, conf) = entry[0], entry[1]
                if text and str(text).strip():
                    lines.append(
                        OcrLine(
                            text=str(text).strip(),
                            confidence=float(conf),
                            bbox=bbox,
                            page=page_num,
                            source="PaddleOCR PP-OCRv5",
                        )
                    )
        return lines


paddle_service = PaddleOcrService()
