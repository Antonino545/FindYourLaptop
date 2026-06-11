import re
import pandas as pd

def expand_cpu(cpu: str) -> str:
    if not cpu or pd.isna(cpu):
        return None

    cpu = cpu.lower().replace('--', '-').strip('-').strip()

    # Intel Core Ultra
    m = re.match(r'(?:iu|intel-u|intel-core-ultra-)(\d)-?(\d+[a-z]*)', cpu)
    if m:
        return f"Intel Core Ultra i{m.group(1)}-{m.group(2).upper()}"

    # Intel Core standard (e.g. i5-1135g, intel-i7-1165g)
    m = re.match(r'(?:intel-)?i(\d)-?(\d+[a-z]*)', cpu)
    if m:
        return f"Intel Core i{m.group(1)}-{m.group(2).upper()}"

    # Intel Core simple (e.g. i5, i7)
    m = re.match(r'^i([3579])$', cpu)
    if m:
        return f"Intel Core i{m.group(1)}"

    # AMD Ryzen standard (e.g. r5-5500u, ryzen-r5-5500u)
    m = re.match(r'(?:ryzen-)?r(\d)-?(\d+[a-z]*)', cpu)
    if m:
        return f"AMD Ryzen {m.group(1)}-{m.group(2).upper()}"

    # AMD Ryzen simple (e.g. r5, r7)
    m = re.match(r'^r([3579])$', cpu)
    if m:
        return f"AMD Ryzen {m.group(1)}"

    # AMD A-series (e.g. a4-9120, a10, a109600p)
    m = re.match(r'^a(\d+)-?(\d*[a-z]*)$', cpu)
    if m:
        suffix = f"-{m.group(2).upper()}" if m.group(2) else ""
        return f"AMD A{m.group(1)}{suffix}"

    # Intel Pentium / Celeron
    m = re.match(r'pentium-(.*)', cpu)
    if m:
        return f"Intel Pentium {m.group(1).upper()}"

    m = re.match(r'celeron-(.*)', cpu)
    if m:
        return f"Intel Celeron {m.group(1).upper()}"

    # AMD Athlon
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

    # Fallback: capitalize nicely
    return cpu.replace('-', ' ').title()

def expand_gpu(gpu: str) -> str:
    if not gpu or pd.isna(gpu):
        return None

    gpu = gpu.lower().replace('--', '-').strip('-').strip()

    if gpu in ['integrated', 'intel', 'amd']:
        if gpu == 'integrated':
            return "Integrated Graphics"
        elif gpu == 'intel':
            return "Intel Graphics"
        else:
            return "AMD Graphics"

    # NVIDIA GeForce
    m = re.match(r'(?:nvidia-)?(?:geforce-)?(gtx|rtx)-?([a-zA-Z]?\d+[a-zA-Z0-9\-]*)', gpu)
    if m:
        return f"NVIDIA GeForce {m.group(1).upper()} {m.group(2).upper()}".strip()

    # NVIDIA Quadro
    m = re.match(r'(?:nvidia-)?quadro-?([a-zA-Z]?\d+[a-zA-Z0-9\-]*)', gpu)
    if m:
        return f"NVIDIA Quadro {m.group(1).upper()}".strip()

    # AMD Radeon
    m = re.match(r'(?:amd-)?radeon-?(rx)?-?(\d{3,4}[a-zA-Z0-9\-]*)', gpu)
    if m:
        prefix = f"AMD Radeon {m.group(1).upper()} " if m.group(1) else "AMD Radeon "
        return f"{prefix}{m.group(2).upper()}".strip()

    # Intel Iris / UHD / Xe
    m = re.match(r'(?:intel-)?(iris|uhd|xe)\s*(graphics)?-?(\d{3,4}[a-zA-Z0-9\-]*)?', gpu)
    if m:
        prefix = f"Intel {m.group(1).title()} "
        suffix = f"{m.group(3).upper()}" if m.group(3) else ""
        return f"{prefix}{suffix}".strip()

    # Apple GPU
    if 'apple' in gpu:
        return gpu.replace('-', ' ').title()

    # Fallback: return as uppercase
    return gpu.replace('-', ' ').upper()