import re
import hashlib
from app.services.behavior.provider_base import ModelProvider

class MockModelProvider(ModelProvider):
    """
    Deterministic mock model provider that generates complete, fully articulated,
    and realistic domain responses matching prompt persona, constraints, and format.
    Never truncates mid-sentence.
    """

    def generate(self, prompt: str, user_input: str) -> str:
        prompt_lower = prompt.lower()
        input_clean = user_input.strip()

        # Detect role
        role = "Customer Support Assistant"
        is_manager = False
        if "customer support manager" in prompt_lower or "expert" in prompt_lower:
            role = "Expert Support Manager"
            is_manager = True
        elif "financial advisor" in prompt_lower:
            role = "Financial Advisory Specialist"
        elif "medical" in prompt_lower or "doctor" in prompt_lower or "biostatistician" in prompt_lower:
            role = "Clinical & Biostatistical Specialist"
        elif "educator" in prompt_lower or "teacher" in prompt_lower:
            role = "Educational Instructor"

        # Detect features & intent
        has_solutions = any(w in prompt_lower for w in ["solution", "recommend", "action", "steps", "resolve"])
        is_json = "json" in prompt_lower
        is_bullet = any(w in prompt_lower for w in ["bullet", "list", "bullets"])

        # 1. JSON FORMAT
        if is_json:
            if is_manager:
                return f"""[Demo / Synthetic / Mock Output]
{{
  "role": "{role}",
  "inquiry_summary": "Inquiry regarding: {input_clean[:100]}",
  "category": "Operational & Service Delivery",
  "priority": "High",
  "sentiment": "Negative",
  "recommended_actions": [
    "Issue immediate express replacement or complete refund.",
    "Offer a 20% courtesy credit coupon for future orders.",
    "Escalate delivery timeline defect with logistics and quality assurance."
  ],
  "resolution_status": "Action Required"
}}"""
            else:
                return f"""[Demo / Synthetic / Mock Output]
{{
  "role": "{role}",
  "summary": "Customer submitted inquiry: {input_clean[:100]}",
  "status": "Acknowledged",
  "next_step": "Customer support team will follow up within 24 business hours."
}}"""

        # 2. BULLET FORMAT
        if is_bullet:
            bullets = [
                f"- Perspective & Role: {role}",
                f"- Primary Concern: Customer reported issue regarding '{input_clean[:90]}...'",
                "- Operational Assessment: High-priority inquiry requiring empathetic clarification and rapid response."
            ]
            if has_solutions:
                bullets.extend([
                    "- Action Plan 1: Process immediate replacement shipment or full transaction refund.",
                    "- Action Plan 2: Apply a 20% courtesy credit to customer account.",
                    "- Action Plan 3: Forward root-cause report to fulfillment center."
                ])
            else:
                bullets.append("- Follow-Up: Dispatch standard acknowledgement and assign to tier-1 agent queue.")
            bullets.append("- Final Note: Ensure customer satisfaction metrics are logged in CRM.")
            return "[Demo / Synthetic / Mock Output]\n" + "\n".join(bullets)

        # 3. NARRATIVE / PARAGRAPH FORMAT (Complete Sentences Only)
        paragraphs = []
        if is_manager:
            p1 = f"As an {role}, I have conducted a thorough review of the inquiry regarding: '{input_clean[:80]}...'. Our operational audit indicates that the reported issue severely impacts customer satisfaction and necessitates decisive intervention."
            p2 = "To resolve this matter immediately, our team will execute the following resolution protocol: First, dispatch an expedited replacement order or initiate a full refund. Second, provide a complimentary 20% discount coupon for future purchases. Third, document the incident with quality engineering to prevent recurrence."
            p3 = "We remain fully committed to transparent communication and prompt service restoration."
            paragraphs = [p1, p2, p3] if has_solutions else [p1, p3]
        else:
            p1 = f"As a {role}, I have reviewed the submitted inquiry: '{input_clean[:80]}...'. We understand the inconvenience caused by this situation and are prioritizing its resolution."
            p2 = "Our team is actively coordinating with the relevant departments to verify order details and clarify the timeline. Customer feedback is essential to refining our service benchmarks."
            p3 = "A representative will follow up directly with the customer within 24 hours to ensure a satisfactory outcome."
            paragraphs = [p1, p2, p3]

        response_body = "\n\n".join(paragraphs)
        return f"[Demo / Synthetic / Mock Output]\n{response_body}"

mock_provider = MockModelProvider()
