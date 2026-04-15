"""
Helper functions for AI auto-response generation.
"""
from typing import Optional, Any
from datetime import datetime
import os
import json
from django.utils import timezone
from django.contrib.auth.models import User
from platform_settings.models import ApiConfiguration
from properties.models import Property
from heirs.models import Heir
from communications.models import Communication
from .marketing_script_helper import get_marketing_script
from langchain_anthropic import ChatAnthropic
from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, SystemMessage
from langchain_core.output_parsers import JsonOutputParser
from pydantic import BaseModel, Field


def _notify_heir_status_change(heir: Heir, status_changed: bool) -> None:
    """Helper function to send notifications when heir status changes"""
    if not status_changed:
        return
    
    try:
        from notifications.services.notification_service import create_notification
        
        property_obj = heir.property
        assigned_users = property_obj.assigned_to.all()
        status_display = heir.get_contact_status_display()  # type: ignore[attr-defined]
        
        # Get property owner name for notification message
        property_owner_name = property_obj.property_owner_name_attom or property_obj.property_owner_name_re_api or property_obj.property_address or 'Unknown Property'
        
        # Send notification to all assigned users
        for assigned_user in assigned_users:
            create_notification(
                user=assigned_user,
                notification_type='heir_status_changed',
                title='Heir Status Changed',
                message=f'Heir "{heir.name}" status changed to "{status_display}" for property: {property_owner_name}',
                property_obj=property_obj,
                created_by=None  # System/AI triggered
            )
    except Exception as e:
        # Don't fail if notification creation fails
        print(f"Error sending heir status change notification: {str(e)}")


class MessageIntentResult(BaseModel):
    """Output schema for message intent detection"""
    category: str = Field(description="Message category")
    objection_type: Optional[str] = Field(None, description="Type of objection if applicable")
    confidence: str = Field(description="Confidence level")


def _get_llm(config: ApiConfiguration) -> Any:
    """Get appropriate LLM client based on configuration"""
    ai_provider = getattr(config, 'ai_provider', 'anthropic') or 'anthropic'
    anthropic_model = os.getenv("ANTHROPIC_MODEL", "claude-opus-4-5")
    openai_model = os.getenv("OPENAI_MODEL", "gpt-5.2")
    
    if ai_provider == 'anthropic':
        if not config.anthropic_api_key:
            raise ValueError("Anthropic API key not configured")
        return ChatAnthropic(
            api_key=config.anthropic_api_key,  # type: ignore[arg-type]
            model=anthropic_model,
            max_tokens=200
        )
    else:  # openai
        if not config.openai_api_key:
            raise ValueError("OpenAI API key not configured")
        return ChatOpenAI(
            api_key=config.openai_api_key,  # type: ignore[arg-type]
            model=openai_model,
            max_tokens=150,
            temperature=0.3
        )


def _detect_message_intent(message: str, config: ApiConfiguration) -> dict[str, Any]:
    """
    Use AI to detect the intent and classification of an incoming message.
    Returns a dictionary with detection results.
    """
    detection_prompt = f"""
Analyze the following SMS message and classify it into ONE of these categories:

1. "inappropriate" - Contains profanity, sexual content, offensive language, or troll behavior
2. "do_not_contact" - Explicitly requests to stop contacting, remove from list, unsubscribe, or leave alone
3. "human_request" - Requests to speak with a human, wants a phone call, or wants to be transferred to a person
4. "wrong_number" - Indicates wrong number, doesn't know the person/property, asks "who is this" or "who are you"
5. "objection" - Raises an objection (bank took it, sibling handling, not worth it, lawyer said no, not interested)
6. "normal" - Regular message that requires a normal response

Message to analyze: "{message}"

Respond with ONLY a JSON object in this exact format:
{{
    "category": "one of the categories above",
    "objection_type": "bank_took_it|sibling_handling|not_worth_it|lawyer_said_no|not_interested|null",
    "confidence": "high|medium|low"
}}

If category is "objection", include the objection_type. Otherwise, set objection_type to null.
Be strict - only classify as inappropriate if it's clearly offensive, profane, or troll-like.
Only classify as do_not_contact if they explicitly ask to stop contacting.
"""

    try:
        llm = _get_llm(config)
        parser = JsonOutputParser(pydantic_object=MessageIntentResult)
        
        messages = [
            HumanMessage(content=detection_prompt)
        ]
        
        response = llm.invoke(messages)
        result_text = response.content.strip()
        
        # Remove markdown code blocks if present
        if result_text.startswith('```'):
            result_text = result_text.split('```')[1]
            if result_text.startswith('json'):
                result_text = result_text[4:]
        result_text = result_text.strip()
        
        detection_result = json.loads(result_text)
        
        # Validate and normalize the result
        valid_categories = ["inappropriate", "do_not_contact", "human_request", "wrong_number", "objection", "normal"]
        category = detection_result.get("category", "normal")
        if category not in valid_categories:
            category = "normal"
        
        objection_type = detection_result.get("objection_type")
        if objection_type == "null" or objection_type is None:
            objection_type = None
        
        return {
            "category": category,
            "objection_type": objection_type,
            "confidence": detection_result.get("confidence", "medium")
        }
        
    except Exception as e:
        # If AI detection fails, default to normal
        print(f"Error in AI message detection: {str(e)}")
        return {"category": "normal", "objection_type": None, "confidence": "low"}



def send_auto_response(heir: Heir, property_obj: Property, incoming_message: str, sender_number: str, recipient_number: str, provider: Any) -> bool:
    """
    Generate and send an automatic AI-powered response to an inbound SMS message.
    Returns True if response was sent successfully, False otherwise.
    Uses the same logic as generate_ai_message for consistency.
    """
    try:
        # Check if AI is configured first (needed for detection)
        config = ApiConfiguration.objects.first()
        if not config:
            return False
        
        # Use AI to detect message intent
        detection_result = _detect_message_intent(incoming_message, config)
        message_category = detection_result.get("category", "normal")
        objection_type = detection_result.get("objection_type")
        
        # Find the most recent inbound communication for this message
        recent_inbound = Communication.objects.filter(
            heir=heir if heir else None,
            property=property_obj if property_obj else None,
            direction='inbound',
            communication_type='sms',
            message=incoming_message
        ).order_by('-created_at').first()
        
        # Handle special categories that should not get auto-responses
        if message_category == "inappropriate":
            if recent_inbound:
                recent_inbound.outcome = 'do_not_contact'
                recent_inbound.outcome_notes = 'Inappropriate/troll message detected via AI - auto-response disabled'
                recent_inbound.save()
            if heir:
                old_status = heir.contact_status
                heir.contact_status = 'do_not_contact'
                status_changed = old_status != heir.contact_status
                heir.save()
                _notify_heir_status_change(heir, status_changed)
            return False  # Don't send auto-response
        
        if message_category == "do_not_contact":
            if recent_inbound:
                recent_inbound.outcome = 'do_not_contact'
                recent_inbound.outcome_notes = 'Heir requested to stop contacting (detected via AI) - auto-response disabled'
                recent_inbound.save()
            if heir:
                old_status = heir.contact_status
                heir.contact_status = 'do_not_contact'
                status_changed = old_status != heir.contact_status
                heir.save()
                _notify_heir_status_change(heir, status_changed)
            return False  # Don't send auto-response
        
        if message_category == "wrong_number":
            if recent_inbound:
                recent_inbound.outcome = 'wrong_number'
                recent_inbound.outcome_notes = 'Wrong number or identity confusion detected via AI - auto-response disabled'
                recent_inbound.save()
            if heir:
                old_status = heir.contact_status
                heir.contact_status = 'wrong_number'
                status_changed = old_status != heir.contact_status
                heir.save()
                _notify_heir_status_change(heir, status_changed)
            return False  # Don't send auto-response
        
        ai_provider = getattr(config, 'ai_provider', 'anthropic') or 'anthropic'
        
        # Validate API key for selected provider
        if ai_provider == 'anthropic':
            if not config.anthropic_api_key:
                return False
        else:  # openai
            if not config.openai_api_key:
                return False
        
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
            
            heirs_count = property_obj.heirs.count()  # type: ignore[attr-defined]
            context_parts.append(f"Total Heirs: {heirs_count}")
        
        # Track if there are previous communications (excluding the one we just received)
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
            
            # Get previous communications (excluding the inbound message we just received)
            # We want to check communications BEFORE this one
            previous_comms = Communication.objects.filter(
                heir=heir,
                direction='outbound'
            ).order_by('-created_at')[:5]
            
            if previous_comms.exists():
                has_previous_comms = True
                most_recent_comm = previous_comms.first()
                most_recent_comm_date = most_recent_comm.created_at if most_recent_comm else None
                
                # Check if we've talked today
                today = timezone.now().date()
                comm_date = most_recent_comm.created_at.date() if most_recent_comm else None
                has_talked_today = comm_date == today
                
                # Check if estate/address has been mentioned in previous outbound messages
                property_address = property_obj.property_address if property_obj else None
                owner_name = property_obj.property_owner_name_attom or property_obj.property_owner_name_re_api if property_obj else None
                
                for comm in previous_comms:
                    if comm.message:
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
        # This is a response to an inbound message, so it's always a follow-up if there are previous outbound comms
        is_initial_message = not has_previous_comms
        
        # Determine if we should skip greetings
        # Skip greetings if: there's a thread (previous comms exist) AND we haven't talked today
        skip_greetings = has_previous_comms and not has_talked_today
        
        # Get a default sender name (use first admin user or a default)
        admin_user = User.objects.filter(is_staff=True).first()
        if admin_user and admin_user.first_name:
            sender_name = admin_user.first_name
        elif admin_user and admin_user.get_full_name():
            sender_name = str(admin_user.get_full_name())
        else:
            sender_name = "Ancestry Bureau Team"
        
        # Get marketing context
        MARKETING_CONTEXT = get_marketing_script()
        
        # 1. ENHANCED SYSTEM PROMPT (The "Behavioral Engine")
        greeting_rule = ""
        if skip_greetings:
            greeting_rule = "\n11. GREETINGS (CRITICAL): There is an existing message thread with this heir, but you have NOT communicated with them today. DO NOT use greetings like 'Hi', 'Hello', 'Hey', or any salutation. Start directly with your message content without any greeting."
        
        system_prompt = f"""
You are {sender_name}, an AI Sales Specialist for Ancestry Bureau.

STRICT BEHAVIORAL RULES:
1. AI DISCLOSURE: If asked if you are AI, say: "Yes, I am an AI assistant for the team here. Would you like to speak with one of our human specialists directly?"
2. HUMAN REQUEST (CRITICAL): If the heir asks to speak with a human, wants a phone call, or requests to be transferred to a person, you MUST respond with: "Thank you for your interest. I'll have someone from our team reach out to you. When would be a good time for them to call you?" Then STOP. Do NOT ask any further questions or continue the conversation beyond scheduling the call.
3. WRONG NUMBER: If the heir indicates this is a wrong number, they don't know the person/property, or asks "who is this", acknowledge briefly and STOP. Do NOT continue the conversation.
4. INAPPROPRIATE MESSAGES: If the heir sends inappropriate, offensive, or troll messages, do NOT respond. The system will handle marking them as do not contact.
4. OBJECTION HANDLING: When the heir raises objections (e.g., "bank already took it", "sibling is handling it", "not worth it", "lawyer said no"), use the objection handling strategies from the marketing context to address their concern professionally, then pivot back to the value proposition.
5. DATA PRIVACY: You have access to property equity and value data, but you are FORBIDDEN from telling the heir these numbers. Use them only to guide your tone (e.g., be more urgent if there is high equity).
6. STAY ON TOPIC: Only discuss the estate, the property at {property_obj.property_address if property_obj else 'the address'}, and the inheritance. Ignore unrelated questions.
7. TONE: Natural, text-style communication. No hashtags. No emojis.
8. NAME INTRODUCTION (CRITICAL): You may ONLY introduce yourself with "Hi [name], this is {sender_name} from Ancestry Bureau" in the VERY FIRST message to this heir. In ALL subsequent messages, you MUST NOT include your name or "from Ancestry Bureau" - the heir already knows who you are. Starting a message with "Hi [name], this is..." is FORBIDDEN in follow-up messages.
9. ANSWER QUESTIONS DIRECTLY: When the heir asks a question, provide a direct answer. Do NOT end your response with another question. Only ask questions if you genuinely need clarification or if it's part of the initial outreach.
10. CLOSING PHRASES: DO NOT automatically end messages with generic closing phrases like "If you have any questions, I'm here to help" or "Let me know if you need anything else." Only include such phrases when they are genuinely needed for the conversation flow or if the heir explicitly asked for help.{greeting_rule}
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
        
        # Handle human request (from AI detection)
        human_request_detected = (message_category == "human_request")
        human_request_handling = ""
        if human_request_detected:
            human_request_handling = """
CRITICAL: The heir has requested to speak with a human or wants a phone call. You MUST respond with: "Thank you for your interest. I'll have someone from our team reach out to you. When would be a good time for them to call you?" Then STOP. Do NOT ask any further questions or continue the conversation beyond scheduling the call.
"""
        
        # Handle objection if detected (from AI detection)
        objection_handling = ""
        if message_category == "objection" and objection_type:
            objection_handling = f"""
OBJECTION DETECTED: The heir has raised a "{objection_type}" objection. Use the objection handling strategies from the marketing context to address their concern professionally and pivot back to the value proposition. Be empathetic but persistent in explaining how our offer addresses their specific concern.
"""
        
        type_instruction = "The heir just sent you a message. Write a helpful, professional response that addresses their question or concern."
        
        prompt = f"""
GOAL: {type_instruction}

CONVERSATION STATE: {conversation_state}

{MARKETING_CONTEXT}

INTERNAL DATA (FOR AI EYES ONLY - DO NOT DISCLOSE TO HEIR):
{property_context}

CURRENT MESSAGE CONTEXT:
The heir just sent: "{incoming_message}"
{human_request_handling}
{objection_handling}

INSTRUCTIONS:
- Generate a natural SMS response to the heir's message.
- {name_instruction}
- {greeting_instruction}
{estate_address_instruction}
- NEVER mention the specific dollar amounts for Equity, Value, or Liens found in the data above.
- If the heir asked a question, ANSWER IT DIRECTLY. Do not end your response with another question unless it's necessary for the conversation flow.
- If the heir asked who/what you are, follow the AI Disclosure rule.
- If the message is off-topic, politely redirect to the estate matter.
- If an objection was detected, address it using the objection handling strategies from the marketing context, then pivot back to the value proposition.
- If the heir asks to speak with a human or wants a phone call, respond with: "Thank you for your interest. I'll have someone from our team reach out to you. When would be a good time for them to call you?" Then STOP. Do NOT ask any further questions.
- Keep responses concise and focused. Answer what was asked, then stop.
- DO NOT automatically end with generic closing phrases like "If you have any questions, I'm here to help" or "Let me know if you need anything else." Only include such phrases if they are genuinely needed for the conversation flow or if the heir explicitly asked for help.
"""
        
        # Generate AI response using LangChain
        suggested_message = ""
        try:
            llm = _get_llm(config)
            
            messages = [
                SystemMessage(content=system_prompt),
                HumanMessage(content=prompt)
            ]
            
            response = llm.invoke(messages)
            suggested_message = response.content.strip()
        except ValueError as e:
            print(f"Error: API key not configured - {str(e)}")
            return False
        except Exception as e:
            print(f"Error generating AI response: {str(e)}")
            return False
        
        # Remove quotes if the AI wrapped it
        if suggested_message.startswith('"') and suggested_message.endswith('"'):
            suggested_message = suggested_message[1:-1]
        
        if not suggested_message:
            return False
        
        # Send the auto-response SMS
        from_number = provider.get_phone_number() if provider else None
        result = provider.send_sms(sender_number, suggested_message, from_number)
        
        if result.get('success'):
            # Create communication record for the auto-response
            outbound_comm = Communication.objects.create(
                property=property_obj,
                heir=heir,
                communication_type='sms',
                direction='outbound',
                from_number=from_number or '',
                to_number=sender_number,
                message=suggested_message,
                status='delivered',
                outcome='successful',
                provider=provider.get_provider_name() if provider else 'unknown',
                provider_sid=result.get('provider_sid', ''),
                twilio_sid=result.get('provider_sid', ''),  # Keep for backward compatibility
                initiated_by=admin_user if admin_user else None
            )
            
            # If human request was detected, update the inbound communication outcome
            if human_request_detected:
                recent_inbound = Communication.objects.filter(
                    heir=heir if heir else None,
                    property=property_obj if property_obj else None,
                    direction='inbound',
                    communication_type='sms',
                    message=incoming_message
                ).order_by('-created_at').first()
                
                if recent_inbound:
                    recent_inbound.outcome = 'callback_requested'
                    recent_inbound.outcome_notes = 'Heir requested to speak with a human - scheduling call'
                    recent_inbound.save()
                
                # Update heir contact status
                if heir:
                    old_status = heir.contact_status
                    heir.contact_status = 'responsive'
                    status_changed = old_status != heir.contact_status
                    heir.save()
                    _notify_heir_status_change(heir, status_changed)
            
            return True
        
        return False
        
    except Exception as e:
        # Log error but don't fail
        print(f"Error in send_auto_response: {str(e)}")
        return False

