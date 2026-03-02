import random
from typing import Any

from PIL.Image import Image


def predict_anemia(palm_img: Image, lip_img: Image) -> float:
    """
    Placeholder anemia prediction function.

    Uses a random probability between 0 and 1 to simulate
    a model output. The image arguments are accepted so the
    function signature matches a real model integration.
    """
    # Inputs are intentionally unused in this placeholder implementation.
    _ = palm_img, lip_img
    return random.random()


def build_risk_assessment(probability: float) -> dict[str, Any]:
    """
    Convert a probability into a risk level, human description,
    and recommendations suitable for returning from the API.
    """
    if probability < 0.3:
        risk_level = "Low Risk"
        description = (
            "Your current non‑invasive screening suggests a low likelihood of anemia."
        )
        recommendations = [
            "Maintain a balanced diet rich in iron, vitamin B12, and folate.",
            "Schedule a routine health check‑up annually or as advised by your doctor.",
        ]
    elif probability < 0.6:
        risk_level = "Moderate Risk"
        description = (
            "Your screening indicates a moderate likelihood of anemia. "
            "This is not a diagnosis, but follow‑up is recommended."
        )
        recommendations = [
            "Consult a healthcare professional for a detailed evaluation.",
            "Request a complete blood count (CBC) test to confirm or rule out anemia.",
            "Monitor symptoms such as fatigue, pale skin, or shortness of breath.",
        ]
    else:
        risk_level = "High Risk"
        description = (
            "Your screening suggests a higher likelihood of anemia. "
            "You should seek medical advice soon."
        )
        recommendations = [
            "Book an appointment with a healthcare provider as soon as possible.",
            "Ask for laboratory tests, including hemoglobin and iron profile.",
            "Avoid self‑medication and follow medical guidance for supplements or treatment.",
        ]

    return {
        "probability": float(round(probability, 4)),
        "risk_level": risk_level,
        "description": description,
        "recommendations": recommendations,
    }

