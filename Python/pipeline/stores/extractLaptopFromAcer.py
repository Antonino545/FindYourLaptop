import time
import json
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
from selenium.common.exceptions import TimeoutException, NoSuchElementException
from webdriver_manager.chrome import ChromeDriverManager

# ------------------- DRIVER SETUP -------------------

def setup_driver():
    """Setup Chrome driver with options"""
    chrome_options = Options()
    chrome_options.add_argument("--disable-blink-features=AutomationControlled")
    chrome_options.add_experimental_option("excludeSwitches", ["enable-automation"])
    chrome_options.add_experimental_option('useAutomationExtension', False)
    chrome_options.add_argument(
        "--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
    chrome_options.add_argument("--no-sandbox")
    chrome_options.add_argument("--disable-dev-shm-usage")
    service = Service(ChromeDriverManager().install())
    driver = webdriver.Chrome(service=service, options=chrome_options)
    driver.execute_script("Object.defineProperty(navigator, 'webdriver', {get: () => undefined})")
    return driver

# ------------------- PAGE INTERACTIONS -------------------

def reject_cookies(driver):
    try:
        reject_button = WebDriverWait(driver, 10).until(
            EC.element_to_be_clickable((By.ID, "onetrust-reject-all-handler"))
        )
        reject_button.click()
        time.sleep(2)
        return True
    except TimeoutException:
        return False

def click_specifications_tab(driver):
    try:
        specs_tab = WebDriverWait(driver, 10).until(
            EC.element_to_be_clickable((By.ID, "tab-label-additional-title"))
        )
        specs_tab.click()
        time.sleep(3)
        return True
    except TimeoutException:
        return False

# ------------------- DATA EXTRACTION -------------------

def extract_specifications(driver):
    try:
        WebDriverWait(driver, 10).until(
            EC.presence_of_element_located((By.ID, "product-attribute-specs-table"))
        )

        specs_data = {}
        attr_groups = driver.find_elements(By.CSS_SELECTOR, "tbody.acer-attr-group")

        for group in attr_groups:
            group_title_element = group.find_element(By.CSS_SELECTOR, "th.acer-attr-group-label h2")
            group_title = group_title_element.text.strip()
            specs_data[group_title] = {}

            spec_rows = group.find_elements(By.CSS_SELECTOR, "tr")[1:]  # skip header
            for row in spec_rows:
                try:
                    label = row.find_element(By.CSS_SELECTOR, "th.label h3").text.strip()
                    data = row.find_element(By.CSS_SELECTOR, "td.data").text.strip()
                    data = ' '.join(data.split())
                    specs_data[group_title][label] = data
                except NoSuchElementException:
                    continue
        return specs_data
    except TimeoutException:
        return None

def extract_basic_info(driver):
    basic_info = {}
    try:
        try:
            basic_info["Product Name"] = driver.find_element(By.CSS_SELECTOR, "h1.page-title span").text.strip()
        except NoSuchElementException:
            pass
        try:
            basic_info["Product Code"] = driver.find_element(By.CSS_SELECTOR, "[data-th*='NH.']").text.strip()
        except NoSuchElementException:
            pass
    except Exception:
        pass
    return basic_info

# ------------------- SCRAPING FUNCTION -------------------

def scrape_acer_product(driver, url):
    """Scrape one Acer product using an existing driver"""
    try:
        driver.get(url)
        time.sleep(3)
        reject_cookies(driver)
        click_specifications_tab(driver)
        basic_info = extract_basic_info(driver)
        specifications = extract_specifications(driver)
        if specifications is None:
            return None
        return {
            "url": url,
            "basic_info": basic_info,
            "specifications": specifications,
            "extraction_timestamp": time.strftime("%Y-%m-%d %H:%M:%S")
        }
    except Exception as e:
        print(f"Error scraping {url}: {e}")
        return None

# ------------------- FLATTENING & SIMPLIFYING -------------------

def flatten_specifications(basic_info, specifications):
    flattened = {}
    for key, value in basic_info.items():
        flattened[key] = "|".join(value) if isinstance(value, list) else value
    for category, specs in specifications.items():
        for spec_name, spec_value in specs.items():
            flattened[spec_name.strip()] = spec_value.strip() if spec_value else ""
    return flattened

def simplify_specs(specs):
    def safe_float_from_str(s):
        if not s:
            return None
        try:
            return float(s.replace(',', '.').split()[0])
        except:
            return None

    simplified = {}
    simplified["CPU"] = specs.get("Modello processore", "")
    simplified['CPU_tipo'] = specs.get("Tipo processore", "")
    simplified["product_GTIN"] = specs.get("EAN")
    simplified["RAM"] = f"{specs.get('Memoria standard', '')} {specs.get('Tecnologia di memoria', '')}".strip()
    storage_size = specs.get("Capacità totale unità SSD", "")
    storage_type = "SSD" if "SSD" in storage_size else ""
    simplified["Storage"] = f"{storage_type} {storage_size}".strip()
    simplified["GPU"] = specs.get("Modello del controller grafico", "")
    simplified["DedicatedGPU"] = bool(simplified["GPU"] and "Integrated" not in simplified["GPU"])
    simplified["OS"] = specs.get("Sistema operativo", "")
    simplified["Resolution"] = specs.get("Risoluzione massima", "")
    screen = specs.get("Dimensione dello schermo", "")
    simplified["ScreenSize"] = screen.split('("')[1].replace('")','') if 'cm' in screen and '("' in screen else screen
    simplified["Touchscreen"] = False if specs.get("Touchscreen", "").strip().lower() in ("no", "false", "-", "") else True
    simplified["Convertible"] = False
    def mm_to_cm(val):
        if not val: return ""
        try: return round(float(val.replace(',', '.').split()[0])/10, 2)
        except: return val
    simplified["Width"] = mm_to_cm(specs.get("Larghezza"))
    simplified["Length"] = mm_to_cm(specs.get("Profondità"))
    simplified["Height"] = mm_to_cm(specs.get("Altezza"))
    simplified["Category"] = specs.get("Funzione-Utilizzo", "").lower().replace("utilizzo","").strip()
    simplified["ItemWeight"] = safe_float_from_str(specs.get("Peso (approssimativo)"))
    simplified["BatteryLife"] = None
    return simplified

# ------------------- WRAPPER -------------------

def exstract_spect(driver, url):
    result = scrape_acer_product(driver, url)
    if result:
        return flatten_specifications(result.get("basic_info", {}), result.get("specifications", {}))
    else:
        return None
