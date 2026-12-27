"""Shared Selenium fixtures for the RUN-103 system and acceptance tests.

The app must already be running (BASE_URL, default http://localhost:3043).
Screenshots go to testing/evidence/RUN-103/<TC-ID>.png.
"""
import os
import struct
import time
import zlib
from pathlib import Path

import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

BASE_URL = os.environ.get("BASE_URL", "http://localhost:3043")
RUN_ID = os.environ.get("RUN_ID", "RUN-103")
TESTING_DIR = Path(__file__).resolve().parents[2]
EVIDENCE = TESTING_DIR / "evidence" / RUN_ID
DATA_DIR = TESTING_DIR / "evidence" / f"{RUN_ID}-data"
UNIQUE = str(int(time.time()))[-7:]

WORKER = ("worker@test.kaamzone.local", "Worker123")
EMPLOYER = ("employer@test.kaamzone.local", "Employer123")
ADMIN = ("admin@test.kaamzone.local", "Admin1234")

# Shared between test files (pytest runs files in name order).
STATE = {}


def make_driver(width=1366, height=900):
    opts = webdriver.ChromeOptions()
    opts.add_argument("--headless=new")
    opts.add_argument(f"--window-size={width},{height}")
    opts.add_argument("--no-sandbox")
    opts.add_argument("--disable-dev-shm-usage")
    # Chrome's password manager / leak-check bubble takes keyboard focus after a sign-in,
    # so typing into the next page is lost. Turn it off.
    opts.add_argument("--disable-features=PasswordLeakDetection,PasswordManagerOnboarding")
    opts.add_experimental_option("prefs", {
        "credentials_enable_service": False,
        "profile.password_manager_enabled": False,
        "profile.password_manager_leak_detection": False,
    })
    drv = webdriver.Chrome(options=opts)
    drv.implicitly_wait(0)
    return drv


@pytest.fixture
def driver():
    drv = make_driver()
    yield drv
    drv.quit()


@pytest.fixture
def driver_factory():
    made = []

    def _make(width=1366, height=900):
        d = make_driver(width, height)
        made.append(d)
        return d

    yield _make
    for d in made:
        d.quit()


def shot(drv, tc_id):
    EVIDENCE.mkdir(parents=True, exist_ok=True)
    path = EVIDENCE / f"{tc_id}.png"
    drv.save_screenshot(str(path))
    return path


def wait(drv, timeout=30):
    return WebDriverWait(drv, timeout)


def go(drv, path):
    drv.get(BASE_URL + path)
    wait(drv).until(lambda d: d.execute_script("return document.readyState") == "complete")
    # wait for the streamed page to replace the "Loading..." placeholder
    try:
        wait(drv, 15).until(lambda d: "Loading..." not in body_text(d))
    except Exception:
        pass
    time.sleep(1.5)  # let React hydrate before typing


def path_of(drv):
    return drv.current_url.replace(BASE_URL, "").split("?")[0] or "/"


def wait_path(drv, expected, timeout=15):
    try:
        wait(drv, timeout).until(lambda d: path_of(d) == expected or path_of(d).startswith(expected + "/"))
    except Exception:
        pass
    return path_of(drv)


def body_text(drv):
    return drv.find_element(By.TAG_NAME, "body").text


def wait_text(drv, text, timeout=30):
    try:
        wait(drv, timeout).until(lambda d: text in body_text(d))
        return True
    except Exception:
        return False


def type_into(drv, name, text):
    """Type into the visible field with this name; retry if React re-renders it meanwhile."""
    last = None
    for _ in range(4):
        try:
            el = wait(drv, 15).until(lambda d: next((e for e in d.find_elements(By.NAME, name) if e.is_displayed()), None))
            el.send_keys(text)
            return el
        except Exception as exc:  # stale or not interactable during hydration
            last = exc
            time.sleep(1.5)
    raise last


def login(drv, email, password, expect_path=None):
    go(drv, "/login")
    wait(drv).until(EC.presence_of_element_located((By.NAME, "email")))
    drv.find_element(By.NAME, "email").send_keys(email)
    drv.find_element(By.NAME, "password").send_keys(password)
    drv.find_element(By.XPATH, "//form[not(ancestor::nav)]//button[@type='submit']").click()
    try:
        wait(drv, 30).until(lambda d: path_of(d) != "/login" or d.find_elements(By.CSS_SELECTOR, "[role=alert], .bg-red-50"))
    except Exception:
        pass
    if expect_path and path_of(drv) != "/login":
        # the role dashboard may forward a user without a profile to its setup page
        try:
            wait(drv, 8).until(lambda d: path_of(d).startswith(expect_path))
        except Exception:
            pass
    return path_of(drv)


def logout(drv):
    xp = "//nav//button[normalize-space()='Log out']"
    for _ in range(2):
        open_account_menu(drv)
        wait(drv, 10).until(EC.element_to_be_clickable((By.XPATH, xp))).click()
        try:
            wait(drv, 15).until(lambda d: path_of(d) == "/login")
            return
        except Exception:
            pass


def open_account_menu(drv):
    """Open the navbar account menu. A native Selenium click on the summary left the menu
    closed in headless Chrome (see RUN-103 notes), so the click is dispatched with JavaScript."""
    summary = wait(drv).until(EC.presence_of_element_located((By.CSS_SELECTOR, "nav details summary")))
    drv.execute_script("arguments[0].click()", summary)
    wait(drv, 5).until(lambda d: d.execute_script("return document.querySelector('nav details').open"))


def register(drv, email, password, role, confirm=None):
    go(drv, "/register")
    wait(drv).until(EC.presence_of_element_located((By.NAME, "email")))
    drv.find_element(By.NAME, "email").send_keys(email)
    drv.find_element(By.NAME, "password").send_keys(password)
    drv.find_element(By.NAME, "confirmPassword").send_keys(confirm or password)
    from selenium.webdriver.support.ui import Select
    Select(drv.find_element(By.NAME, "role")).select_by_value(role)
    drv.find_element(By.ID, "acceptTerms").click()
    drv.find_element(By.XPATH, "//form[not(ancestor::nav)]//button[@type='submit']").click()


def png_bytes(w=8, h=8, rgb=(200, 30, 30)):
    raw = b"".join(b"\x00" + bytes(rgb) * w for _ in range(h))

    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b""))


def data_file(name, content):
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    p = DATA_DIR / name
    p.write_bytes(content)
    return str(p)


def valid_png(name):
    return data_file(name, png_bytes())


def fake_cnic(seed):
    return ("35202" + str(seed).zfill(8))[-13:].rjust(13, "3")


def fake_phone(seed):
    return "03" + str(seed).zfill(9)[-9:]
