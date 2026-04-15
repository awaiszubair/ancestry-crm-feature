"""
Helper functions for formatting communication templates.
"""
import re
from typing import Any

def safe_format_message(template: str, **kwargs: Any) -> str:
    """
    Safely injects variables into a string template.
    If a variable is missing or None, it replaces it with an empty string.
    """
    if not template:
        return ""
        
    formatted_text = template
    for key, value in kwargs.items():
        safe_value = str(value) if value is not None else ""
        formatted_text = formatted_text.replace(f"{{{key}}}", safe_value)
        
    formatted_text = re.sub(r'\{[^}]*\}', '', formatted_text)
    
    return formatted_text.strip()