"""
Helper functions for AI operations in API enrichment.
"""
from typing import Optional, Any, List, Dict
import os
import logging
from platform_settings.models import ApiConfiguration
from langchain_anthropic import ChatAnthropic
from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, SystemMessage

logger = logging.getLogger(__name__)


def get_llm_for_obituary(config: ApiConfiguration) -> Any:
    """Get appropriate LLM client for obituary summary generation"""
    ai_provider = getattr(config, 'ai_provider', 'anthropic') or 'anthropic'
    anthropic_model = os.getenv("ANTHROPIC_MODEL", "claude-opus-4-5")
    openai_model = os.getenv("OPENAI_MODEL", "gpt-5.2")
    
    if ai_provider == 'anthropic':
        if not config.anthropic_api_key:
            raise ValueError("Anthropic API key not configured")
        return ChatAnthropic(
            api_key=config.anthropic_api_key,  # type: ignore[arg-type]
            model=anthropic_model,
            max_tokens=1000  # type: ignore[call-arg]
        )
    else:  # openai
        if not config.openai_api_key:
            raise ValueError("OpenAI API key not configured")
        return ChatOpenAI(
            api_key=config.openai_api_key,  # type: ignore[arg-type]
            model=openai_model,
            max_tokens=1000,  # type: ignore[call-arg]
            temperature=0.3
        )


def generate_obituary_summary(property_obj: Any, relatives_data: List[Dict[str, Any]], api_config: ApiConfiguration) -> Optional[str]:
    """Generate obituary summary using AI based on Enformion relatives data"""
    try:
        # Build context from property and relatives
        context_parts: List[str] = []
        
        context_parts.append(f"Property Owner: {property_obj.property_owner_name_attom or property_obj.property_owner_name_re_api or 'Unknown'}")
        context_parts.append(f"Property Address: {property_obj.property_address or 'Unknown'}")
        
        if property_obj.obituary_link:
            context_parts.append(f"Obituary Link: {property_obj.obituary_link}")
        
        if property_obj.complete_obituary_1:
            context_parts.append(f"\nComplete Obituary 1:\n{property_obj.complete_obituary_1}")
        if property_obj.complete_obituary_2:
            context_parts.append(f"\nComplete Obituary 2:\n{property_obj.complete_obituary_2}")
        if property_obj.complete_obituary_3:
            context_parts.append(f"\nComplete Obituary 3:\n{property_obj.complete_obituary_3}")
        
        context_parts.append("\nRelatives from Enformion API:")
        for idx, relative in enumerate(relatives_data, 1):
            rel_info = f"Relative {idx}: {relative.get('name', 'Unknown')}"
            if relative.get('relationship'):
                rel_info += f" (Relationship: {relative.get('relationship')})"
            if relative.get('phone'):
                rel_info += f" - Phone: {relative.get('phone')}"
            if relative.get('email'):
                rel_info += f" - Email: {relative.get('email')}"
            if relative.get('address'):
                rel_info += f" - Address: {relative.get('address')}"
            context_parts.append(rel_info)
        
        context = "\n".join(context_parts)
        
        system_prompt = """You are an AI assistant that analyzes obituary and family relationship data to generate a summary of heirs' ownership information. 
Your task is to create a clear, concise summary that identifies potential heirs and their relationships to the deceased property owner."""
        
        prompt = f"""Based on the following property and family information, generate a summary of the heirs' ownership situation.

{context}

Generate a summary that:
1. Identifies the potential heirs based on the relatives found
2. Describes their relationship to the deceased owner
3. Notes any ownership information mentioned in the obituary
4. Highlights any contact information available for the heirs

Keep the summary concise but informative, focusing on ownership and heir identification."""
        
        llm = get_llm_for_obituary(api_config)
        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=prompt)
        ]
        
        response = llm.invoke(messages)
        summary_str = str(response.content).strip()
        
        # Remove quotes if AI wrapped it
        if summary_str.startswith('"') and summary_str.endswith('"'):
            summary_str = summary_str[1:-1]
        
        return summary_str
    except Exception as e:
        logger.error(f"Error generating obituary summary: {str(e)}")
        return None
