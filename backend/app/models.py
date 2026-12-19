from datetime import datetime

from pydantic import BaseModel, Field, HttpUrl


class URLCreate(BaseModel):
    original_url: HttpUrl
    custom_code: str | None = Field(
        default=None,
        pattern=r"^[A-Za-z0-9_-]{3,32}$",
        description="Alias personalizado opcional (3-32 caracteres: letras, números, - y _)",
    )


class URLResponse(BaseModel):
    original_url: str
    short_code: str
    short_url: str


class ClickStat(BaseModel):
    date: str
    clicks: int


class BreakdownItem(BaseModel):
    name: str
    count: int


class AnalyticsResponse(BaseModel):
    short_code: str
    original_url: str
    created_at: datetime
    total_clicks: int
    timeline: list[ClickStat]
    devices: list[BreakdownItem]
    browsers: list[BreakdownItem]
    referrers: list[BreakdownItem]
