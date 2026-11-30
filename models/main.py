import time
import logging
from fastapi import FastAPI, Header, HTTPException, status, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from config import settings
from schemas import (
    ParseRequest,
    ParseResponse,
    LowStockSuggestionRequest,
    LowStockSuggestionResponse,
    ReminderMessageRequest,
    ReminderMessageResponse,
    InvoiceOCRResponse
)
from parser import parse_utterance
from later_phase import generate_reminder_message, suggest_low_stock, process_invoice_ocr

logging.basicConfig(level=settings.LOG_LEVEL)
logger = logging.getLogger("models")

app = FastAPI(
    title="Smart Kirana AI — Models Service",
    description="Multilingual NLU, Claude Structured Parsing, Cross-Script Fuzzy Resolver, and Store Intelligence",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



@app.middleware("http")
async def verify_service_api_key(request: Request, call_next):

    # Public endpoints
    if request.url.path in ("/health", "/docs", "/openapi.json", "/redoc"):
        return await call_next(request)

    # Allow requests only from the local computer without a key
    client_host = request.client.host if request.client else ""

    if client_host in ("127.0.0.1", "::1"):
        return await call_next(request)

    # Require API key for other connections
    key = request.headers.get("X-Service-API-Key")

    if not settings.SERVICE_API_KEY or key == settings.SERVICE_API_KEY:
        return await call_next(request)

    return JSONResponse(
        status_code=status.HTTP_401_UNAUTHORIZED,
        content={"detail": "Invalid or missing X-Service-API-Key header"}
    )




@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "dukaanbuddy-models",
        "model": settings.PARSER_MODEL,
        "anthropic_configured": bool(settings.ANTHROPIC_API_KEY),
        "timestamp": int(time.time())
    }


@app.post("/parse", response_model=ParseResponse)
async def parse_endpoint(req: ParseRequest):
    """
    Primary NLU parsing endpoint.
    Extracts intent, customer name, amount, items, and confidence.
    """
    logger.info(f"Parsing utterance in language='{req.language}'")
    result = await parse_utterance(req)
    return result


# -----------------------------------------------------------------------------
# Later-Phase Feature Stubs (Task 2b.3)
# -----------------------------------------------------------------------------

@app.post("/suggestions/low-stock", response_model=LowStockSuggestionResponse)
async def low_stock_endpoint(req: LowStockSuggestionRequest):
    """Suggest items for wholesale replenishment based on purchase history."""
    return suggest_low_stock(req)


@app.post("/reminders/generate", response_model=ReminderMessageResponse)
async def reminders_endpoint(req: ReminderMessageRequest):
    """Generate polite vernacular payment reminder with WhatsApp URL."""
    return generate_reminder_message(req)


@app.post("/ocr/invoice", response_model=InvoiceOCRResponse)
async def ocr_endpoint():
    """OCR stub for paper supplier invoices."""
    return process_invoice_ocr()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host=settings.HOST, port=settings.PORT, reload=True)
