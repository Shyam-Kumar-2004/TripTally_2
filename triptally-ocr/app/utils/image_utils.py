import io
import numpy as np
from PIL import Image, ImageOps


def load_pil_image(raw_bytes: bytes) -> Image.Image:
    """Loads an image from bytes and normalizes EXIF orientation."""
    img = Image.open(io.BytesIO(raw_bytes))
    img = ImageOps.exif_transpose(img)
    return img.convert("RGB")


def pil_to_bgr(img: Image.Image) -> np.ndarray:
    """Converts a RGB PIL Image to an OpenCV BGR numpy array."""
    arr = np.array(img)
    return arr[:, :, ::-1].copy()


def crop_bbox_pil(
    img: Image.Image, bbox: list[list[float]], padding: int = 6
) -> Image.Image:
    """Crops a quadrilateral bounding box from a PIL image with safe padding."""
    xs = [pt[0] for pt in bbox]
    ys = [pt[1] for pt in bbox]
    x1 = max(0, int(min(xs)) - padding)
    y1 = max(0, int(min(ys)) - padding)
    x2 = min(img.width, int(max(xs)) + padding)
    y2 = min(img.height, int(max(ys)) + padding)
    if x2 <= x1 or y2 <= y1:
        return img
    return img.crop((x1, y1, x2, y2))
