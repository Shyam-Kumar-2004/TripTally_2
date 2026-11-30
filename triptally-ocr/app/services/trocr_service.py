from typing import Optional
from PIL import Image
from app.config import settings


class TrOcrService:
    """Singleton wrapper around microsoft/trocr-base-handwritten for cropped handwritten lines."""

    def __init__(self) -> None:
        self._processor = None
        self._model = None
        self.loaded = False
        self.load_error: Optional[str] = None

    def load(self) -> None:
        if self._model is not None:
            return
        try:
            from transformers import TrOCRProcessor, VisionEncoderDecoderModel

            self._processor = TrOCRProcessor.from_pretrained(settings.trocr_model_name)
            self._model = VisionEncoderDecoderModel.from_pretrained(settings.trocr_model_name)
            self._model.eval()
            self.loaded = True
            self.load_error = None
        except Exception as exc:
            self.loaded = False
            self.load_error = str(exc)

    def recognize_crop(self, crop_img: Image.Image) -> tuple[str, float]:
        """Recognizes a single cropped handwritten text line using TrOCR Base Handwritten."""
        if not self.loaded:
            self.load()
        if not self._processor or not self._model:
            return "", 0.0

        import torch

        pixel_values = self._processor(images=crop_img.convert("RGB"), return_tensors="pt").pixel_values
        with torch.no_grad():
            outputs = self._model.generate(
                pixel_values,
                return_dict_in_generate=True,
                output_scores=True,
                max_new_tokens=48,
            )
        text = self._processor.batch_decode(outputs.sequences, skip_special_tokens=True)[0].strip()

        # Derive sequence confidence from token transition scores when available
        conf = 0.80
        try:
            scores = self._model.compute_transition_scores(
                outputs.sequences, outputs.scores, normalize_logits=True
            )
            probs = torch.exp(scores).mean().item()
            if 0.0 < probs <= 1.0:
                conf = float(probs)
        except Exception:
            pass

        return text, round(conf, 4)


trocr_service = TrOcrService()
