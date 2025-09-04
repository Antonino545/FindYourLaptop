import random
import time
from urllib.parse import urlparse
from urllib.robotparser import RobotFileParser

import requests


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
            # "Referer": "https://www.euronics.it/" or "https://www.acer.com/" (set dynamically if needed)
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
