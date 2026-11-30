from typing import List, Optional, Literal
from pydantic import BaseModel, Field


# -----------------------------------------------------------------------------
# Parser Contract (Exact Task 2b Specification)
# -----------------------------------------------------------------------------

class ParseRequest(BaseModel):
    transcript: str = Field(..., description="Spoken voice transcript or typed text")
    language: Literal["en", "ta", "hi"] = Field(
        default="en", description="Active language code: en, ta, or hi"
    )
    customers: List[str] = Field(
        default_factory=list,
        description="Current list of known customer names or aliases for fuzzy matching"
    )


class ParseResponse(BaseModel):
    intent: Literal[
        "add_credit",
        "add_payment",
        "check_balance",
        "clear_credit",
        "delete_customer",
        "add_items",
        "daily_summary",
        "unknown"
    ] = Field(..., description="Classified intent")
    customer: Optional[str] = Field(
        default=None, description="Resolved customer name"
    )
    amount: Optional[int] = Field(
        default=None, description="Extracted transaction amount in Rupees"
    )
    amount_paise: Optional[int] = Field(
        default=None, description="Transaction amount in integer paise (amount * 100)"
    )
    items: List[str] = Field(
        default_factory=list, description="List of items for add_items intent"
    )
    confidence: float = Field(
        default=1.0, ge=0.0, le=1.0, description="Confidence score of classification"
    )
    needs_clarification: bool = Field(
        default=False, description="Flag indicating if a slot or entity is ambiguous/missing"
    )
    clarification_question: Optional[str] = Field(
        default=None, description="Audio/visual prompt question to fill missing slot"
    )


# -----------------------------------------------------------------------------
# Data Models Schema (Task 2a - ERD Representation)
# -----------------------------------------------------------------------------

class ShopBase(BaseModel):
    name: str
    owner_phone: str
    default_language: Literal["en", "ta", "hi"] = "ta"
    address: Optional[str] = None


class CustomerAliasSchema(BaseModel):
    alias: str
    language: Literal["en", "ta", "hi"]


class CustomerBase(BaseModel):
    name: str
    phone: Optional[str] = None
    balance_paise: int = 0
    aliases: List[str] = Field(default_factory=list)
    is_deleted: bool = False


class TransactionCreate(BaseModel):
    customer_id: str
    customer_name: str
    type: Literal["credit", "payment", "clear"]
    amount_paise: int = Field(..., gt=0, le=10000000, description="Amount in integer paise (<= 1,00,000 INR)")
    source: Literal["voice", "typed", "sync"] = "voice"
    raw_transcript: Optional[str] = None
    confirmed: bool = Field(..., description="Must be explicitly True")
    idempotency_key: str = Field(..., description="UUIDv4 string for deduplication")


# -----------------------------------------------------------------------------
# Later-Phase Feature Schemas (Task 2b.3)
# -----------------------------------------------------------------------------

class LowStockSuggestionRequest(BaseModel):
    shop_id: str
    purchase_history_days: int = 30


class LowStockItem(BaseModel):
    item_name: str
    estimated_depletion_days: int
    recommended_reorder_qty: int
    confidence: float


class LowStockSuggestionResponse(BaseModel):
    shop_id: str
    suggestions: List[LowStockItem]


class ReminderMessageRequest(BaseModel):
    customer_name: str
    balance_rupees: int
    language: Literal["en", "ta", "hi"]
    shop_name: str
    payment_link: Optional[str] = None


class ReminderMessageResponse(BaseModel):
    customer_name: str
    language: str
    message_text: str
    whatsapp_url: str


class InvoiceOCRResponse(BaseModel):
    invoice_number: Optional[str] = None
    supplier_name: Optional[str] = None
    detected_items: List[str]
    total_amount_rupees: Optional[float] = None
    confidence: float
