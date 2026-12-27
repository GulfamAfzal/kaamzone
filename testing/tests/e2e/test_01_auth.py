"""M1 registration and authentication: system and acceptance cases (RUN-103)."""
from selenium.webdriver.common.by import By

from conftest import (ADMIN, EMPLOYER, STATE, UNIQUE, WORKER, body_text, go, login, logout, open_account_menu,
                      path_of, register, shot, wait_path, wait_text)


def test_TC_M1_22_register_offers_no_admin_role(driver):
    go(driver, "/register")
    options = driver.find_elements(By.CSS_SELECTOR, "select[name=role] option")
    values = [o.get_attribute("value") for o in options]
    selected = [o for o in options if o.is_selected()]
    shot(driver, "TC-M1-22")
    assert set(v for v in values if v) == {"WORKER", "JOB_PROVIDER"}
    assert "ADMIN" not in values
    assert selected[0].get_attribute("value") == ""  # no role preselected


def test_TC_M1_40_and_27_register_worker_then_sign_in(driver):
    """UC-01 main flow (TC-M1-40), includes FR-05 check (TC-M1-27)."""
    email = f"sys.worker.{UNIQUE}@test.kaamzone.local"
    register(driver, email, "Worker123", "WORKER")
    msg_seen = wait_text(driver, "Account created", 15)
    shot(driver, "TC-M1-27")
    assert msg_seen, "no success message after registration"
    assert wait_path(driver, "/login", 15) == "/login"
    shot(driver, "TC-M1-27-login")
    STATE["new_worker"] = (email, "Worker123")
    assert login(driver, email, "Worker123", "/dashboard/worker").startswith("/dashboard/worker")
    shot(driver, "TC-M1-40")


def test_TC_M1_41_password_mismatch(driver):
    email = f"sys.mismatch.{UNIQUE}@test.kaamzone.local"
    register(driver, email, "Worker123", "WORKER", confirm="Worker124")
    seen = wait_text(driver, "Passwords do not match", 15)
    shot(driver, "TC-M1-41")
    assert seen
    assert path_of(driver) == "/register"
    # no account: signing in must fail
    assert login(driver, email, "Worker123") == "/login"


def test_TC_M1_42_duplicate_email(driver):
    register(driver, WORKER[0], "Worker123", "WORKER")
    seen = wait_text(driver, "Email already in use.", 15)
    shot(driver, "TC-M1-42")
    assert seen


def test_TC_M1_28_admin_lands_on_admin(driver):
    assert login(driver, *ADMIN, expect_path="/admin") == "/admin"
    shot(driver, "TC-M1-28")


def test_TC_M1_29_worker_lands_on_worker_dashboard(driver):
    assert login(driver, *WORKER, expect_path="/dashboard/worker").startswith("/dashboard/worker")
    shot(driver, "TC-M1-29")


def test_TC_M1_30_employer_lands_on_client_dashboard(driver):
    # An employer without a profile may be sent on to setup by the dashboard itself.
    p = login(driver, *EMPLOYER, expect_path="/dashboard/client")
    shot(driver, "TC-M1-30")
    assert p.startswith("/dashboard/client"), p


def test_TC_M1_44_wrong_password(driver):
    login(driver, EMPLOYER[0], "WrongPass99")
    seen = wait_text(driver, "Invalid email or password.", 15)
    shot(driver, "TC-M1-44")
    assert seen
    go(driver, "/dashboard")
    assert wait_path(driver, "/login") == "/login"


def test_TC_M1_43_employer_sign_in_menu_dashboard_sign_out(driver):
    login(driver, *EMPLOYER, expect_path="/dashboard/client")
    open_account_menu(driver)
    menu = driver.find_element(By.CSS_SELECTOR, "nav details").text
    shot(driver, "TC-M1-43-menu")
    assert "Log out" in menu or "Sign out" in menu
    go(driver, "/dashboard")
    p = wait_path(driver, "/dashboard/client")
    shot(driver, "TC-M1-43-dashboard")
    assert p.startswith("/dashboard/client"), p
    logout(driver)
    assert wait_path(driver, "/login") == "/login"
    shot(driver, "TC-M1-43")


def test_TC_M1_38_sign_out_desktop(driver):
    login(driver, *EMPLOYER, expect_path="/dashboard/client")
    go(driver, "/jobs")
    logout(driver)
    assert wait_path(driver, "/login") == "/login"
    assert "Sign in" in driver.find_element(By.TAG_NAME, "nav").text
    go(driver, "/dashboard/client")
    assert wait_path(driver, "/login") == "/login"
    shot(driver, "TC-M1-38")


def test_TC_M1_39_sign_out_mobile(driver_factory):
    d = driver_factory(360, 800)
    login(d, *WORKER, expect_path="/dashboard/worker")
    go(d, "/about")
    logout(d)
    assert wait_path(d, "/login") == "/login"
    nav = d.find_element(By.TAG_NAME, "nav").text
    shot(d, "TC-M1-39")
    assert "Account" not in nav
    assert "Sign in" in body_text(d) or "Join" in nav
