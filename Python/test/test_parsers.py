"""Data cleaning tests. Every case comes from a real row of the Amazon catalog."""
import sys
from pathlib import Path

import pandas as pd
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from pipeline.download import ensure_amazon_csv
from pipeline.parsers.cpu import parse_cpu
from pipeline.parsers.gpu import parse_gpu
from pipeline.parsers.os_parser import parse_os
from pipeline.parsers.ram import parse_ram_vectorized
from pipeline.stores.amazon import _parse_weight_pounds


@pytest.mark.parametrize("raw, title, expected", [
    ("Core i7", "Lenovo ThinkPad X1 Extreme (Intel 6-Core i7-10750H, 32GB)", "i7-10750h"),
    ("Core i7", "LG Gram 15 Intel Core i7-1165G7", "i7-1165g7"),
    ("Core i9", "MSI GE76 Raider i9-12900HK", "i9-12900hk"),
    ("Core i7", "HP Spectre x360 with 6 core 9th Gen Intel i7 9750H", "i7-9750h"),
    ("Core i5", "Acer Aspire 5 i5-8265U", "i5-8265u"),
    ("Ryzen 9", "ASUS ROG Zephyrus G15 (AMD Ryzen 9 5900HS 8-Core", "r9-5900hs"),
    ("AMD R Series", "ASUS VivoBook F412DA 14\" Laptop - AMD Ryzen 5 - 1080p", "r5"),
    ("Core i7", "HP 15 Laptop", "i7"),
    ("Celeron N4020", "HP Stream 14", "celeron-n4020"),
    # The CPU after "Beats" / ">" is a comparison, not the one installed
    ("Core i5", "Dell Inspiron Intel 4-Core i5-10210U(Beats i7-8550U), 16GB", "i5-10210u"),
    ("Ryzen 7", "HP 15 AMD 8-Core Ryzen 7 4700U (>i7-1160G7)", "r7-4700u"),
])
def test_cpu(raw, title, expected):
    assert parse_cpu(raw, title) == expected


def test_cpu_apple_silicon():
    assert parse_cpu("Apple M2 Pro", "Apple MacBook Pro M2 Pro", "Apple", 2023).startswith("apple-m2")


@pytest.mark.parametrize("raw, title, expected", [
    ("NVIDIA GeForce RTX 3060", "ASUS TUF", ("rtx-3060", True)),
    ("NVIDIA GeForce RTX 3050 Ti", "Acer Nitro 5", ("rtx-3050-ti", True)),
    (None, "Acer Nitro 5 NVIDIA GeForce RTX 3050Ti Laptop", ("rtx-3050-ti", True)),
    ("NVIDIA GeForce GTX 1650", "HP Pavilion", ("gtx-1650", True)),
    ("NVIDIA GeForce MX450", "Acer Swift", ("mx-450", True)),
    (None, "MSI Bravo 17 AMD Ryzen R7-4800H RX5500M 16GB", ("rx-5500m", True)),
    ("NVIDIA Quadro M2000M 4GB", "Dell Precision", ("quadro-m2000m", True)),
    ("NVIDIA", "Dell Vostro 15", ("nvidia", True)),
    ("Intel UHD Graphics 620", "HP 15", ("intel-uhd-graphics-620", False)),
    ("Intel Iris Plus", "Dell XPS 13", ("intel-iris-plus", False)),
    # "HD" and "UHD" describe the display here
    (None, "HP 15.6\" Full HD Touch-Screen Laptop", ("integrated", False)),
    ("Intel", "HD 14-inch laptop", ("intel", False)),
])
def test_gpu(raw, title, expected):
    assert parse_gpu(raw, title) == expected


@pytest.mark.parametrize("raw, title, brand, expected", [
    ("Chrome Operating System", "Lenovo 100e", "Lenovo", "chrome-os"),
    ("Windows 10", "HP Chromebook 14-Inch HD Laptop", "HP", "chrome-os"),
    ("Windows 11 Home", "HP 15 Laptop", "HP", "windows"),
    ("ios", "Mid 2019 Apple MacBook Pro", "Apple", "mac-os"),
    ("Windows 7", "Dell Latitude", "Dell", None),
])
def test_os(raw, title, brand, expected):
    assert parse_os(raw, title, brand) == expected


@pytest.mark.parametrize("raw, title, expected", [
    ("16 GB", "HP 15 8GB RAM", 16),
    ("DDR5", "Acer Nitro 32GB DDR5", 32),
    (None, "Lenovo IdeaPad AMD A6 4GB RAM 128GB SSD", 4),
    (None, "Lenovo IdeaPad 128GB SSD", 0),
])
def test_ram(raw, title, expected):
    assert parse_ram_vectorized(pd.Series([raw]), pd.Series([title])).iloc[0] == expected


@pytest.mark.parametrize("raw, pounds", [
    ("4.5 pounds", 4.5), ("72 Ounces", 4.5), ("2 Kilograms", 4.409), ("1500 Grams", 3.307), (None, 0.0),
])
def test_weight(raw, pounds):
    assert _parse_weight_pounds(raw) == pytest.approx(pounds, abs=0.01)


def test_catalog_is_downloaded_only_when_missing(tmp_path):
    source, target = tmp_path / "remote.parquet", tmp_path / "raw" / "catalog.csv"
    pd.DataFrame({"title": ["Laptop"], "price": ["10"]}).to_parquet(source)

    ensure_amazon_csv(target, str(source))
    assert pd.read_csv(target).title.tolist() == ["Laptop"]

    target.write_text("mine")
    ensure_amazon_csv(target, str(source))
    assert target.read_text() == "mine"
    assert [p.name for p in target.parent.iterdir()] == ["catalog.csv"]
