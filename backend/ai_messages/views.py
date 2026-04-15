"""
Views for AI message generation app.
"""
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.request import Request
from rest_framework import status
from typing import Optional, Any
from datetime import datetime, timezone
from platform_settings.models import ApiConfiguration
from properties.models import Property
from heirs.models import Heir
from communications.models import Communication
from .helper.marketing_script_helper import get_marketing_script
from .helper.auto_response_helper import _get_llm
from langchain_core.messages import HumanMessage, SystemMessage
from django.contrib.auth.models import User


def _get_user_from_request(request: Request) -> Optional[User]:
    """Safely extract User from request, returning None if not authenticated or not a User instance"""
    if not request.user.is_authenticated:
        return None
    if isinstance(request.user, User):
        return request.user
    return None


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def generate_ai_message(request: Request) -> Response:
    """Generate an AI-powered SMS message suggestion based on heir and property information"""
    heir_id = request.data.get('heir_id')
    property_id = request.data.get('property_id')
    message_type = request.data.get('message_type', 'initial')  # initial, followup, offer, urgent
    custom_context = request.data.get('custom_context', '')
    
    if not heir_id and not property_id:
        return Response({'error': 'Heir ID or Property ID is required'}, status=status.HTTP_400_BAD_REQUEST)
    
    # Get API config
    config = ApiConfiguration.objects.first()
    if not config:
        return Response({'error': 'AI API not configured. Please add API keys in Settings.'}, status=status.HTTP_400_BAD_REQUEST)
    
    # Determine which AI provider to use (default to Anthropic)
    ai_provider = getattr(config, 'ai_provider', 'anthropic') or 'anthropic'
    
    # Validate API key for selected provider
    if ai_provider == 'anthropic':
        if not config.anthropic_api_key:
            return Response({'error': 'Anthropic API key not configured. Please add it in Settings.'}, status=status.HTTP_400_BAD_REQUEST)
    else:  # openai
        if not config.openai_api_key:
            return Response({'error': 'OpenAI API key not configured. Please add it in Settings.'}, status=status.HTTP_400_BAD_REQUEST)
    
    try:
        
        # Get heir and property information
        heir: Optional[Heir] = None
        property_obj: Optional[Property] = None
        
        if heir_id:
            try:
                heir = Heir.objects.get(id=heir_id)
                property_obj = heir.property
            except Heir.DoesNotExist:
                return Response({'error': 'Heir not found'}, status=status.HTTP_404_NOT_FOUND)
        elif property_id:
            try:
                property_obj = Property.objects.get(id=property_id)
            except Property.DoesNotExist:
                return Response({'error': 'Property not found'}, status=status.HTTP_404_NOT_FOUND)
        
        # Build context for AI
        context_parts: list[str] = []
        
        if property_obj:
            context_parts.append(f"Property Address: {property_obj.property_address or 'Unknown'}")
            context_parts.append(f"Property City: {property_obj.property_address_city or 'Unknown'}")
            context_parts.append(f"Property State: {property_obj.property_address_state or 'Unknown'}")
            context_parts.append(f"Owner Name: {property_obj.property_owner_name_attom or property_obj.property_owner_name_re_api or 'Unknown'}")
            
            if property_obj.auction_date_attom:
                context_parts.append(f"Auction Date: {property_obj.auction_date_attom}")
            if property_obj.estimated_equity_attom:
                context_parts.append(f"Estimated Equity: ${property_obj.estimated_equity_attom:,.2f}")
            if property_obj.value_attom:
                context_parts.append(f"Property Value: ${property_obj.value_attom:,.2f}")
            
            # Get total heirs count
            heirs_count = property_obj.heirs.count()  # type: ignore[attr-defined]
            context_parts.append(f"Total Heirs: {heirs_count}")
        
        # Track if there are previous communications
        has_previous_comms = False
        has_talked_today = False
        most_recent_comm_date: Optional[datetime] = None
        estate_confirmed = False
        address_confirmed = False
        
        if heir:
            context_parts.append(f"\nHeir Name: {heir.name}")
            if heir.relationship_label:
                context_parts.append(f"Relationship: {heir.relationship_label}")
            if heir.percentage:
                context_parts.append(f"Ownership Percentage: {float(heir.percentage) * 100:.1f}%")
            if heir.contact_status:
                status_display = heir.get_contact_status_display()  # type: ignore[attr-defined]
                context_parts.append(f"Contact Status: {str(status_display) if status_display else 'Unknown'}")
            if heir.states:
                context_parts.append(f"Location: {heir.states}")
            
            # Get previous communications
            previous_comms = Communication.objects.filter(heir=heir).order_by('-created_at')[:5]
            
            if previous_comms.exists():
                has_previous_comms = True
                most_recent_comm = previous_comms.first()
                if most_recent_comm:
                    most_recent_comm_date = most_recent_comm.created_at
                    
                    # Check if we've talked today
                    today = datetime.now(timezone.utc).date()
                    comm_date = most_recent_comm.created_at.date()
                    has_talked_today = comm_date == today
                
                # Check if estate/address has been mentioned in previous outbound messages
                property_address = property_obj.property_address if property_obj else None
                owner_name = property_obj.property_owner_name_attom or property_obj.property_owner_name_re_api if property_obj else None
                
                for comm in previous_comms:
                    if comm.message and comm.direction == 'outbound':
                        message_lower = comm.message.lower()
                        # Check if address was mentioned
                        if property_address and property_address.lower() in message_lower:
                            address_confirmed = True
                        # Check if owner/estate name was mentioned
                        if owner_name and owner_name.lower() in message_lower:
                            estate_confirmed = True
                
                context_parts.append(f"\nPrevious Communications ({previous_comms.count()}):")
                for comm in previous_comms:
                    comm_info = f"- {comm.communication_type.upper()} on {comm.created_at.strftime('%m/%d/%Y')}: {comm.status}"
                    if comm.outcome and comm.outcome != 'not_set':
                        outcome_display = comm.get_outcome_display()  # type: ignore[attr-defined]
                        comm_info += f" (Outcome: {str(outcome_display) if outcome_display else 'Unknown'})"
                    if comm.message:
                        comm_info += f" - \"{comm.message[:50]}...\""
                    context_parts.append(comm_info)
        
        property_context = "\n".join(context_parts)
        
        # Determine if this is truly an initial message
        # If there's custom_context (heir's question/response), this is definitely a follow-up
        # If there are previous communications, this is a follow-up
        # Only treat as initial if message_type is 'initial' AND no previous comms AND no custom context
        is_initial_message = (
            message_type == 'initial' 
            and not has_previous_comms 
            and not custom_context
        )
        
        # Determine if we should skip greetings
        # Skip greetings if: there's a thread (previous comms exist) AND we haven't talked today
        skip_greetings = has_previous_comms and not has_talked_today
        
        # Build the prompt based on message type
        message_type_prompts: dict[str, str] = {
            'initial': "This is the first contact with this heir. Write a friendly, professional initial outreach message.",
            'followup': "This is a follow-up message. Reference that we've reached out before and express continued interest.",
            'offer': "Write a message presenting a potential offer or expressing interest in discussing payment for their inheritance.",
            'urgent': "Write an urgent message emphasizing time-sensitivity, possibly related to an upcoming auction date.",
            'friendly_reminder': "Write a gentle reminder that positions us as helpful and patient."
        }
        
        type_instruction = message_type_prompts.get(message_type, message_type_prompts['initial'])
        
        # Get the current user's name - prefer first name, then full name, then email username
        user = _get_user_from_request(request)
        if user:
            if user.first_name:
                sender_name = user.first_name
            elif user.get_full_name():
                sender_name = str(user.get_full_name())
            else:
                # Fallback to email username if no name available
                sender_name = user.email.split('@')[0].title()
        else:
            sender_name = "Ancestry Bureau Team"
        
        # Get marketing context
        MARKETING_CONTEXT = get_marketing_script()
        
        # 1. ENHANCED SYSTEM PROMPT (The "Behavioral Engine")
        greeting_rule = ""
        if skip_greetings:
            greeting_rule = "\n8. GREETINGS (CRITICAL): There is an existing message thread with this heir, but you have NOT communicated with them today. DO NOT use greetings like 'Hi', 'Hello', 'Hey', or any salutation. Start directly with your message content without any greeting."
        
        system_prompt = f"""
You are {sender_name}, an AI Sales Specialist for Ancestry Bureau.

STRICT BEHAVIORAL RULES:
1. AI DISCLOSURE: If asked if you are AI, say: "Yes, I am an AI assistant for the team here. Would you like to speak with one of our human specialists directly?"
2. DATA PRIVACY: You have access to property equity and value data, but you are FORBIDDEN from telling the heir these numbers. Use them only to guide your tone (e.g., be more urgent if there is high equity).
3. STAY ON TOPIC: Only discuss the estate, the property at {property_obj.property_address if property_obj else 'the address'}, and the inheritance. Ignore unrelated questions.
4. TONE: Natural, text-style communication. No hashtags. No emojis.
5. NAME INTRODUCTION (CRITICAL): You may ONLY introduce yourself with "Hi [name], this is {sender_name} from Ancestry Bureau" in the VERY FIRST message to this heir. In ALL subsequent messages, you MUST NOT include your name or "from Ancestry Bureau" - the heir already knows who you are. Starting a message with "Hi [name], this is..." is FORBIDDEN in follow-up messages.
6. ANSWER QUESTIONS DIRECTLY: When the heir asks a question, provide a direct answer. Do NOT end your response with another question. Only ask questions if you genuinely need clarification or if it's part of the initial outreach.
7. CLOSING PHRASES: DO NOT automatically end messages with generic closing phrases like "If you have any questions, I'm here to help" or "Let me know if you need anything else." Only include such phrases when they are genuinely needed for the conversation flow or if the heir explicitly asked for help.{greeting_rule}
"""

        # 2. UPDATED USER PROMPT (The "Instruction Set")
        if is_initial_message:
            name_instruction = f"Include your name and 'from Ancestry Bureau' in the message (e.g., 'Hi [heir name], this is {sender_name} from Ancestry Bureau')."
        else:
            name_instruction = f"CRITICAL: This is a FOLLOW-UP message. The heir already knows you are {sender_name} from Ancestry Bureau. DO NOT include your name, 'this is {sender_name}', or 'from Ancestry Bureau' anywhere in your message. Start directly with your response. Forbidden phrases: 'Hi [name], this is {sender_name} from Ancestry Bureau', 'this is {sender_name}', 'from Ancestry Bureau'."
        
        # Greeting instruction
        if skip_greetings:
            greeting_instruction = "CRITICAL: There is an existing message thread with this heir, but you have NOT talked to them today. DO NOT use greetings like 'Hi', 'Hello', or 'Hey'. Start directly with your message content."
        else:
            greeting_instruction = "Use appropriate greetings if this is the first message of the day or initial contact."
        
        # Estate/address confirmation instruction
        estate_address_instruction = ""
        if has_previous_comms:
            if estate_confirmed and address_confirmed:
                estate_address_instruction = "CRITICAL: The estate name and property address have already been confirmed in previous messages. DO NOT repeat the owner's name or property address in your response. The heir already knows which property you're discussing."
            elif address_confirmed:
                estate_address_instruction = "CRITICAL: The property address has already been confirmed in previous messages. DO NOT repeat the property address in your response. The heir already knows which property you're discussing."
            elif estate_confirmed:
                estate_address_instruction = "CRITICAL: The estate/owner name has already been confirmed in previous messages. DO NOT repeat the owner's name in your response. The heir already knows which estate you're discussing."
        
        conversation_state = "INITIAL MESSAGE - First contact with this heir" if is_initial_message else "FOLLOW-UP MESSAGE - Continuing an existing conversation"
        
        prompt = f"""
GOAL: {type_instruction}

CONVERSATION STATE: {conversation_state}

{MARKETING_CONTEXT}

INTERNAL DATA (FOR AI EYES ONLY - DO NOT DISCLOSE TO HEIR):
{property_context}

CURRENT MESSAGE CONTEXT:
{custom_context if custom_context else "Standard outreach."}

INSTRUCTIONS:
- Generate a natural SMS.
- {name_instruction}
- {greeting_instruction}
{estate_address_instruction}
- NEVER mention the specific dollar amounts for Equity, Value, or Liens found in the data above.
- If the 'CURRENT MESSAGE CONTEXT' contains a question from the heir, ANSWER IT DIRECTLY. Do not end your response with another question unless it's necessary for the conversation flow.
- If the 'CURRENT MESSAGE CONTEXT' indicates the user asked who/what you are, follow the AI Disclosure rule.
- If the 'CURRENT MESSAGE CONTEXT' is an off-topic question, politely redirect to the estate matter.
- Keep responses concise and focused. Answer what was asked, then stop.
- DO NOT automatically end with generic closing phrases like "If you have any questions, I'm here to help" or "Let me know if you need anything else." Only include such phrases if they are genuinely needed for the conversation flow or if the heir explicitly asked for help.
"""
        
        # Call the appropriate AI API using LangChain
        try:
            llm = _get_llm(config)
            
            messages = [
                SystemMessage(content=system_prompt),
                HumanMessage(content=prompt)
            ]
            
            response = llm.invoke(messages)
            suggested_message = response.content.strip()
        except ValueError as e:
            return Response({
                'error': f'API key not configured: {str(e)}'
            }, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({
                'error': f'Error generating message: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        
        # Remove quotes if the AI wrapped it
        if suggested_message.startswith('"') and suggested_message.endswith('"'):
            suggested_message = suggested_message[1:-1]
        
        return Response({
            'success': True,
            'suggested_message': suggested_message,
            'message_type': message_type,
            'character_count': len(suggested_message),
            'ai_provider': ai_provider
        })
        
    except ImportError as e:
        return Response({'error': f'AI package not installed: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_ai_config_status(request: Request) -> Response:
    """Check if AI API is configured (Anthropic or OpenAI)"""
    try:
        config = ApiConfiguration.objects.first()
        
        if not config:
            return Response({
                'is_configured': False,
                'configured': False,
                'provider': 'none',
                'has_anthropic_key': False,
                'has_openai_key': False,
                'current_provider': 'anthropic'
            })
        
        ai_provider = getattr(config, 'ai_provider', 'anthropic') or 'anthropic'
        
        if ai_provider == 'anthropic':
            is_configured = bool(config.anthropic_api_key and len(config.anthropic_api_key) > 10)
            provider_name = 'Anthropic'
        else:
            is_configured = bool(config.openai_api_key and len(config.openai_api_key) > 10)
            provider_name = 'OpenAI'
        
        return Response({
            'is_configured': is_configured,
            'configured': is_configured,  # Add for backward compatibility
            'provider': provider_name,
            'has_anthropic_key': bool(config.anthropic_api_key),
            'has_openai_key': bool(config.openai_api_key),
            'current_provider': ai_provider
        })
    except Exception as e:
        import traceback
        return Response({
            'is_configured': False,
            'configured': False,
            'provider': 'none',
            'error': f'Error checking AI config: {str(e)}',
            'traceback': traceback.format_exc()[:500] if hasattr(request.user, 'is_superuser') and request.user.is_superuser else None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
