import urllib.parse
from typing import List
from schemas import (
    LowStockSuggestionRequest,
    LowStockSuggestionResponse,
    LowStockItem,
    ReminderMessageRequest,
    ReminderMessageResponse,
    InvoiceOCRResponse
)


def generate_reminder_message(req: ReminderMessageRequest) -> ReminderMessageResponse:
    """
    Generate polite, culturally appropriate payment reminder in Tamil, Hindi, or English.
    Constructs click-to-chat WhatsApp deep link.
    """
    if req.language == "ta":
        text = (
            f"வணக்கம் {req.customer_name}, {req.shop_name} கடையிலிருந்து. "
            f"தங்கள் கணக்கில் பாக்கி தொகை ₹{req.balance_rupees} உள்ளது. "
            f"நேரமிருக்கும்போது செலுத்தும்படி அன்புடன் கேட்டுக்கொள்கிறோம். நன்றி!"
        )
    elif req.language == "hi":
        text = (
            f"नमस्ते {req.customer_name}, {req.shop_name} की तरफ से। "
            f"आपके खाते में ₹{req.balance_rupees} का बकाया है। "
            f"कृपया सुविधानुसार भुगतान करें। धन्यवाद!"
        )
    else:
        text = (
            f"Hello {req.customer_name}, greeting from {req.shop_name}. "
            f"Your current pending balance is ₹{req.balance_rupees}. "
            f"Kindly settle it at your earliest convenience. Thank you!"
        )

    if req.payment_link:
        text += f" UPI Pay Link: {req.payment_link}"

    encoded_text = urllib.parse.quote(text)
    whatsapp_url = f"https://wa.me/?text={encoded_text}"

    return ReminderMessageResponse(
        customer_name=req.customer_name,
        language=req.language,
        message_text=text,
        whatsapp_url=whatsapp_url
    )


def suggest_low_stock(req: LowStockSuggestionRequest) -> LowStockSuggestionResponse:
    """
    Stub endpoint simulating time-series demand forecasting & reorder threshold
    suggestions based on past ledger entries.
    """
    mock_suggestions = [
        LowStockItem(
            item_name="Ponni Boiled Rice (25kg)",
            estimated_depletion_days=3,
            recommended_reorder_qty=5,
            confidence=0.88
        ),
        LowStockItem(
            item_name="Refined Sugar (50kg)",
            estimated_depletion_days=2,
            recommended_reorder_qty=3,
            confidence=0.92
        ),
        LowStockItem(
            item_name="Toor Dal (10kg)",
            estimated_depletion_days=4,
            recommended_reorder_qty=4,
            confidence=0.85
        )
    ]
    return LowStockSuggestionResponse(
        shop_id=req.shop_id,
        suggestions=mock_suggestions
    )


def process_invoice_ocr(filename: str = "sample_invoice.jpg") -> InvoiceOCRResponse:
    """
    Stub endpoint simulating Computer Vision OCR of paper supplier wholesale invoices.
    """
    return InvoiceOCRResponse(
        invoice_number="INV-2026-8941",
        supplier_name="Madurai Wholesale Agro Supplies",
        detected_items=[
            "Sunflower Oil 1L Pouch x 30",
            "Aashirvaad Atta 5kg x 10",
            "Tata Salt 1kg x 50"
        ],
        total_amount_rupees=6850.0,
        confidence=0.94
    )
