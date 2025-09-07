import re

import pandas as pd


def expand_cpu(cpu: str) -> str:
    if not cpu or pd.isna(cpu):
        return None

    cpu = cpu.lower().strip()

    # Intel Core Ultra
    m = re.match(r'(?:iu|intel-u)(\d)-?(\d+[a-z]*)', cpu)
    if m:
        return f"Intel Core Ultra i{m.group(1)}-{m.group(2).upper()}"

    # Intel Core standard
    m = re.match(r'i(\d)-?(\d+[a-z]*)', cpu)
    if m:
        return f"Intel Core i{m.group(1)}-{m.group(2).upper()}"

    # Intel Pentium / Celeron
    m = re.match(r'pentium-(.*)', cpu)
    if m:
        return f"Intel Pentium {m.group(1).upper()}"

    m = re.match(r'celeron-(.*)', cpu)
    if m:
        return f"Intel Celeron {m.group(1).upper()}"

    # AMD Ryzen / Athlon
    m = re.match(r'r(\d)-?(\d+[a-z]*)', cpu)
    if m:
        return f"AMD Ryzen {m.group(1)}-{m.group(2).upper()}"

    m = re.match(r'athlon(?:-gold|-silver)?-?(\d+[a-z]*)', cpu)
    if m:
        return f"AMD Athlon {m.group(1).upper()}"

    # Apple M series
    m = re.match(r'apple-m(\d+)(?:\s*(pro|max|ultra))?', cpu)
    if m:
        suffix = f" {m.group(2).title()}" if m.group(2) else ""
        return f"Apple M{m.group(1)}{suffix}"

    # Snapdragon
    if 'snapdragon' in cpu:
        return cpu.replace('-', ' ').title()

    # Fallback: return as-is
    return cpu.upper()

def expand_gpu(gpu: str) -> str:
    if not gpu or pd.isna(gpu):
        return None

    gpu = gpu.lower().strip()

    # NVIDIA GeForce
    m = re.match(r'(gtx|rtx)?-?(\d{3,4}[a-zA-Z0-9\-]*)', gpu)
    if m:
        prefix = f"NVIDIA GeForce {m.group(1).upper()} " if m.group(1) else "NVIDIA GeForce "
        return f"{prefix}{m.group(2).upper()}".strip()

    # AMD Radeon
    m = re.match(r'radeon\s*(rx)?-?(\d{3,4}[a-zA-Z0-9\-]*)', gpu)
    if m:
        prefix = f"AMD Radeon {m.group(1).upper()} " if m.group(1) else "AMD Radeon "
        return f"{prefix}{m.group(2).upper()}".strip()

    # Intel Iris / UHD / Xe
    m = re.match(r'(iris|uhd|xe)\s*(graphics)?-?(\d{3,4}[a-zA-Z0-9\-]*)?', gpu)
    if m:
        prefix = f"Intel {m.group(1).title()} "
        suffix = f"{m.group(3).upper()}" if m.group(3) else ""
        return f"{prefix}{suffix}".strip()

    # Apple GPU
    if 'apple' in gpu:
        return gpu.replace('-', ' ').title()
    # Fallback: return as-is
    return gpu.upper()