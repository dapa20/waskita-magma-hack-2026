"""Parser data MAGMA."""

from .seismic import SeismicRecord, parse_gempa, parse_radius_km

__all__ = ["SeismicRecord", "parse_gempa", "parse_radius_km"]
