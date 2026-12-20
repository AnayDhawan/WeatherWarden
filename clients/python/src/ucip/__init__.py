"""Python client for the UCIP API.

Mumbai ward-level heat vulnerability data and nature-based cooling
recommendations, as pandas and geopandas frames.

    >>> import ucip                          # doctest: +SKIP
    >>> wards = ucip.Weatherwarden().wards_geo()      # doctest: +SKIP
    >>> wards.plot(column="hvi")             # doctest: +SKIP

No authentication, no key, no account. See <https://ucip.example>
for the dashboard and <https://ucip.example/methodology> for what
the numbers mean and where they do not apply.
"""

from __future__ import annotations

from .client import DEFAULT_BASE_URL, Weatherwarden
from .errors import (
    MissingDependency,
    WeatherwardenError,
    WeatherwardenHTTPError,
    WeatherwardenNetworkError,
)
from .models import (
    ApiError,
    Cell,
    CellListResponse,
    LookupResponse,
    Meta,
    Recommendation,
    RecommendationListResponse,
    Ward,
    WardDetailResponse,
    WardListResponse,
)

__version__ = "0.1.0"

__all__ = [
    "DEFAULT_BASE_URL",
    "ApiError",
    "Cell",
    "CellListResponse",
    "LookupResponse",
    "Meta",
    "MissingDependency",
    "Recommendation",
    "RecommendationListResponse",
    "Weatherwarden",
    "WeatherwardenError",
    "WeatherwardenHTTPError",
    "WeatherwardenNetworkError",
    "Ward",
    "WardDetailResponse",
    "WardListResponse",
    "__version__",
]
