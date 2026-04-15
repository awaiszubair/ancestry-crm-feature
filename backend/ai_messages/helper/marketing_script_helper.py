"""
Helper functions for AI message generation.
"""
from pathlib import Path
from typing import Optional


def get_marketing_script() -> str:
    """
    Load marketing script from marketingscript.md file in project root
    Falls back to default if file not found
    """
    try:
        # Get project root (one level up from backend/)
        backend_dir = Path(__file__).resolve().parent.parent.parent.parent
        marketing_script_path = backend_dir / 'marketingscript.md'
        
        if marketing_script_path.exists():
            with open(marketing_script_path, 'r', encoding='utf-8') as f:
                return f.read().strip()
        else:
            # Fallback to default if file doesn't exist
            return """Marketing Scripts

Some common misbeliefs of heirs:
They cannot sell their undivided interest in the house that is owned by the decedent.
They have been estranged from the decedent and the other heirs for a long time. There are many blended families with step children who don't get along.
The bank refused to cooperate with them about the loan (taking over payments).
Their attorney told them they should walk away and do nothing.

Estate Inheritance Facts if there is no will:
70% of people die without a will and the law dictates how assets are to be divided 
Spouse usually gets everything unless decedent had children with another person
Children get fractional ownership equally 
Probate is typically required and the court will order the sale of all property to pay heirs their fractional interest

Key points:
- Heirs can sell their undivided interest in the property
- Our client pays immediately for their inheritance
- They legally own a fractional interest in the home
- We can buy their interest even if they're not in contact with other heirs"""
    except Exception as e:
        # Log error but return fallback
        import logging
        logger = logging.getLogger(__name__)
        logger.warning(f"Failed to load marketing script from file: {str(e)}")
        return "Marketing guidelines not available."




