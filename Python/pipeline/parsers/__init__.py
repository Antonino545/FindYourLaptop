# pipeline/parsers/__init__.py
from .ram import parse_ram
from .os_parser import parse_os
from .cpu import parse_cpu
from .gpu import parse_gpu
from .storage import parse_storage

__all__ = ["parse_ram", "parse_os", "parse_cpu", "parse_gpu", "parse_storage"]
