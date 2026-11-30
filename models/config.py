import os
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PORT: int = 8000
    HOST: str = "0.0.0.0"
    LOG_LEVEL: str = "INFO"

    # Anthropic
    ANTHROPIC_API_KEY: str = ""
    PARSER_MODEL: str = "claude-3-5-haiku-20241022"
    FALLBACK_MODEL: str = "claude-3-5-sonnet-20241022"

    # Internal Security
    SERVICE_API_KEY: str = "dukaanbuddy_shared_internal_secret_change_in_prod"

    # Database
    DATABASE_URL: str = "sqlite:///./models.db"

    # Speech Providers
    GOOGLE_STT_KEY: str = ""
    SARVAM_API_KEY: str = ""

    # Rate Limiting & Budgets
    MAX_PARSE_PER_MINUTE_PER_IP: int = 60
    DAILY_TOKEN_BUDGET: int = 500000

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()
