import cv2
import numpy as np
from PIL import Image


def deskew_image(bgr: np.ndarray) -> np.ndarray:
    """Estimates and corrects minor skew angles using minimum-area bounding box on edges."""
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    inv = cv2.bitwise_not(gray)
    thresh = cv2.threshold(inv, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)[1]
    coords = np.column_stack(np.where(thresh > 0))
    if len(coords) < 50:
        return bgr

    angle = cv2.minAreaRect(coords)[-1]
    if angle < -45:
        angle = -(90 + angle)
    else:
        angle = -angle

    # Ignore negligible or extreme 90-degree angles
    if abs(angle) < 0.4 or abs(angle) > 25:
        return bgr

    (h, w) = bgr.shape[:2]
    center = (w // 2, h // 2)
    matrix = cv2.getRotationMatrix2D(center, angle, 1.0)
    return cv2.warpAffine(bgr, matrix, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def preprocess_bill_image(pil_img: Image.Image) -> Image.Image:
    """
    Applies non-destructive image preprocessing:
    - Resize while preserving sufficient resolution for handwritten characters
    - Deskew minor tilt
    - Denoise while preserving stroke edges
    - Enhance contrast via CLAHE on L-channel
    """
    w, h = pil_img.size
    max_dim = max(w, h)
    if max_dim < 1000:
        scale = 1280.0 / max_dim
        pil_img = pil_img.resize((int(w * scale), int(h * scale)), Image.Resampling.LANCZOS)
    elif max_dim > 2400:
        scale = 2400.0 / max_dim
        pil_img = pil_img.resize((int(w * scale), int(h * scale)), Image.Resampling.LANCZOS)

    bgr = np.array(pil_img)[:, :, ::-1].copy()
    bgr = deskew_image(bgr)

    # Bilateral filter reduces background noise while keeping text edges sharp
    denoised = cv2.bilateralFilter(bgr, d=5, sigmaColor=40, sigmaSpace=40)

    # CLAHE contrast normalization on LAB lightness channel
    lab = cv2.cvtColor(denoised, cv2.COLOR_BGR2LAB)
    l_ch, a_ch, b_ch = cv2.split(lab)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    l_enhanced = clahe.apply(l_ch)
    merged = cv2.merge((l_enhanced, a_ch, b_ch))
    enhanced_bgr = cv2.cvtColor(merged, cv2.COLOR_LAB2BGR)

    rgb = enhanced_bgr[:, :, ::-1]
    return Image.fromarray(rgb)
