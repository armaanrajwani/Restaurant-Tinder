# Pydantic schemas for restaurant information sent back to the frontend.
# Unlike SQLAlchemy models, schemas describe API data, not database tables.


from pydantic import BaseModel, ConfigDict, computed_field


# Describes the restaurant fields returned by the API.
class RestaurantResponse(BaseModel):

    closure_report_count: int = 0

    @computed_field
    @property
    def might_be_out_of_business(self) -> bool:
        return self.closure_report_count >= 5

    restaurant_id: int
    name: str

    cuisine: str | None = None
    price_range: str | None = None
    location: str | None = None
    description: str | None = None
    image_url: str | None = None

# Allow Pydantic to build API responses from SQLAlchemy model objects.
    model_config = ConfigDict(from_attributes=True)

from pydantic import Field, field_validator
from typing import Literal

class RestaurantCreate(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    cuisine: str = Field(min_length=1, max_length=100)
    price_range: Literal['$', '$$', '$$$', '$$$$']
    location: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=2000)

    @field_validator('name', 'cuisine', 'location', mode='before')
    @classmethod
    def strip_fields(cls, value):
        return value.strip() if isinstance(value, str) else value
