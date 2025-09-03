import time
import random
import requests
try:
    import requests_cache
    requests_cache.install_cache("euronics_cache", expire_after=3600)  # optional caching
except Exception:
    requests_cache = None

from urllib.parse import urlparse
from urllib.robotparser import RobotFileParser
from bs4 import BeautifulSoup
import pandas as pd

class PoliteFetcher:
    def __init__(self, user_agent=None, min_delay=2.0, jitter=1.5, max_retries=3, backoff_factor=1.5):
        self.session = requests.Session()
        self.session.headers.update({
            "User-Agent": user_agent or (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/117.0.0.0 Safari/537.36"
            ),
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
            "Accept-Language": "it-IT,it;q=0.9,en-US;q=0.8,en;q=0.7",
            # "Referer": "https://www.euronics.it/"
        })
        self.min_delay = float(min_delay)
        self.jitter = float(jitter)
        self.last_request_time = 0.0
        self.max_retries = int(max_retries)
        self.backoff_factor = float(backoff_factor)
        self.robots_cache = {}

    def allowed_by_robots(self, url):
        parsed = urlparse(url)
        base = f"{parsed.scheme}://{parsed.netloc}"
        if base not in self.robots_cache:
            rp = RobotFileParser()
            rp.set_url(base + "/robots.txt")
            try:
                rp.read()
                self.robots_cache[base] = rp
            except Exception:
                # If robots.txt cannot be read, store None and be conservative (allow by default here)
                self.robots_cache[base] = None
                return True
        rp = self.robots_cache[base]
        if rp is None:
            return True
        return rp.can_fetch(self.session.headers.get("User-Agent", "*"), url)

    def _wait_for_politeness(self):
        elapsed = time.time() - self.last_request_time
        delay = self.min_delay + random.uniform(0, self.jitter)
        if elapsed < delay:
            time.sleep(delay - elapsed)

    def fetch(self, url):
        if not self.allowed_by_robots(url):
            raise PermissionError(f"Fetching disallowed by robots.txt: {url}")

        attempt = 0
        while attempt < self.max_retries:
            self._wait_for_politeness()
            try:
                resp = self.session.get(url, timeout=20)
            except requests.RequestException as e:
                attempt += 1
                wait = (self.backoff_factor ** attempt) + random.uniform(0, 1)
                time.sleep(wait)
                continue

            self.last_request_time = time.time()

            if resp.status_code == 200:
                return resp
            elif resp.status_code in (429, 503):
                attempt += 1
                wait = (self.backoff_factor ** attempt) + random.uniform(0, 3)
                time.sleep(wait)
                continue
            elif resp.status_code == 403:
                raise PermissionError(f"Access forbidden (403) for URL: {url}")
            else:
                attempt += 1
                wait = (self.backoff_factor ** attempt) + random.uniform(0, 1)
                time.sleep(wait)
                continue

        raise ConnectionError(f"Failed to fetch {url} after {self.max_retries} attempts")
DEFAULT_FETCHER = PoliteFetcher(min_delay=2.5, jitter=2.0, max_retries=4, backoff_factor=1.7)

def extract_laptop_specs(url, fetcher=None):
    """
    fetcher: instance of PoliteFetcher
    returns: dict of raw specs (keys are Italian labels from the site)
    """
    if fetcher is None:
        fetcher = DEFAULT_FETCHER

    resp = fetcher.fetch(url)
    soup = BeautifulSoup(resp.text, "html.parser")

    specs = {}
    container = soup.find("div", class_="techSpeContainer")
    if not container:
        return specs

    for item in container.find_all("div", class_="techSpeItem"):
        # section_title = item.find("div", class_="techSpeItemTitle").get_text(strip=True) if item.find("div", class_="techSpeItemTitle") else ""
        for row in item.select("li.techSpeRow"):
            key_tag = row.find("span", class_="keyMapLeft")
            val_tag = row.find("span", class_="keyMapRight")
            if key_tag and val_tag:
                key = key_tag.get_text(strip=True)
                # Remove inner icons (like check/cancel) and get text cleanly
                value = "".join(val_tag.stripped_strings)
                specs[key] = value
    return specs

def simplify_specs(specs):
    def safe_float_from_str(s):
        if not s:
            return None
        try:
            return float(s.replace(',', '.'))
        except Exception:
            return None

    simplified = {}
    # CPU
    cpu_parts = []
    if specs.get("Tipo di processore"):
        cpu_parts.append(specs["Tipo di processore"])
    if specs.get("Nome Processore"):
        cpu_parts.append(specs["Nome Processore"])

    simplified["CPU"] = " - ".join(cpu_parts)

    # RAM
    ram_gb = specs.get("Capacità RAM in GB", "").strip()
    ram_type = specs.get("Tipo di RAM", "").strip()
    simplified["RAM"] = ("{} GB {}".format(ram_gb, ram_type)).strip()

    # Storage
    storage_type = specs.get("Hard disk installato", "")
    # check SSD or HDD sizes (several possible keys)
    storage_size = specs.get("Capacita' SSD-GB", "") or specs.get("Capacità SSD-GB", "") or specs.get("Capacità HDD-GB", "")
    if storage_size:
        if specs.get("Capacita' SSD-GB", "") or specs.get("Capacità SSD-GB", ""):
            storage_kind = "SSD"
        elif specs.get("Capacità HDD-GB", ""):
            storage_kind = "HDD"
        else:
            storage_kind = ""
    else:
        storage_kind = ""
    simplified["Storage"] = ("{} {} {} GB".format(storage_type, storage_kind, storage_size)).strip()

    # GPU
    gpu_model = specs.get("Modello scheda grafica", "") or specs.get("Marca scheda grafica", "")
    simplified["GPU"] = gpu_model
    simplified["DedicatedGPU"] = bool(gpu_model and "Integrated" not in gpu_model and "integrated" not in gpu_model.lower())

    # OS
    simplified["OS"] = specs.get("Famiglia Sistema Operativo PC", "") or specs.get("Sistema Operativo", "")

    # Resolution
    h_res = specs.get("Ris. orizzontale-pixel", "") or specs.get("Risoluzione orizzontale", "")
    v_res = specs.get("Ris. verticale-pixel", "") or specs.get("Risoluzione verticale", "")
    simplified["Resolution"] = f"{h_res}x{v_res}" if h_res and v_res else ""

    # Screen size
    screen = specs.get("Dimensione schermo (pollici)", "") or specs.get("Dimensione schermo", "")
    simplified["ScreenSize"] = screen.replace(',', '.').strip()

    # Touchscreen
    ts = specs.get("Touchscreen", "")
    simplified["Touchscreen"] = False if not ts or ts.strip().lower() in ("no", "false", "-", "") else True

    # Convertible / 2-in-1
    conv = specs.get("Convertible", "") or specs.get("Modality", "")
    simplified["Convertible"] = False if not conv or conv.strip().lower() in ("no", "false", "-", "") else True

    # Dimensions: convert mm to cm (safe parsing of commas)
    def mm_to_cm(val):
        if not val:
            return ""
        try:
            return round(float(val.replace(',', '.')) / 10, 2)
        except Exception:
            return val

    simplified["Width"] = mm_to_cm(specs.get("Larghezza-mm") or specs.get("Larghezza (mm)"))
    simplified["Length"] = mm_to_cm(specs.get("Profondità-mm") or specs.get("Profondità (mm)"))
    simplified["Height"] = mm_to_cm(specs.get("Altezza-mm") or specs.get("Altezza (mm)"))
    simplified['Category'] = specs.get("Funzione-Utilizzo", "").lower().replace("utilizzo", "").strip()
    simplified["ItemWeight"] = specs.get("Peso-Kg", "")
    battery = specs.get("Autonomia batteria-h", "") or specs.get("Autonomia batteria (h)", "")
    simplified["BatteryLife"] = safe_float_from_str(battery) if battery else ""

    return simplified

# Usage example (integrate with your CSV filtering)
if __name__ == "__main__":
    # Load CSV and filter as you already do
    df = pd.read_csv("datafeed_2560133.csv")
    prefixes = (
        "https://www.euronics.it/informatica/computer-portatili",
        "https://www.euronics.it/informatica/mac/macbook/"
    )
    only_laptops = df[df["merchant_deep_link"].str.startswith(prefixes, na=False)]
    only_laptops = only_laptops.dropna(axis=1, how='all')

    fetcher = PoliteFetcher(min_delay=2.5, jitter=2.0, max_retries=4, backoff_factor=1.7)

    # iterate and build rows
    rows = []
    for idx, row in only_laptops.reset_index(drop=True).iterrows():
        url = row.get("merchant_deep_link", "")
        try:
            raw = extract_laptop_specs(url, fetcher)
        except PermissionError as e:
            print(f"Robots or forbidden for {url}: {e}")
            raw = {}
        except Exception as e:
            print(f"Fetch error for {url}: {e}")
            raw = {}

        simple = simplify_specs(raw)
        # merge selected columns from original feed + simplified specs
        merged = {
            "product_name": row.get("product_name", ""),
            "merchant_deep_link": url,
            **simple
        }
        rows.append(merged)

    result_df = pd.DataFrame(rows)
    result_df.to_csv("laptops_with_selected_specs.csv", index=False)
    print("Saved laptops_with_selected_specs.csv")
