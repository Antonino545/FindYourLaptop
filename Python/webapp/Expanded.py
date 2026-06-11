"""
webapp/Expanded.py
-------------------
Thin compatibility adapter — re-exports display functions from the
pipeline parsers so the webapp doesn't need to change its imports.

The actual logic lives in:
    pipeline/parsers/cpu.py  →  expand_cpu_for_display
    pipeline/parsers/gpu.py  →  format_gpu_for_display
"""

import sys
from pathlib import Path

# Make sure pipeline/ is importable from the webapp directory
_PYTHON_DIR = Path(__file__).resolve().parent.parent
if str(_PYTHON_DIR) not in sys.path:
    sys.path.insert(0, str(_PYTHON_DIR))

from pipeline.parsers.cpu import expand_cpu_for_display as expand_cpu  # noqa: F401
from pipeline.parsers.gpu import format_gpu_for_display as expand_gpu  # noqa: F401

__all__ = ["expand_cpu", "expand_gpu"]