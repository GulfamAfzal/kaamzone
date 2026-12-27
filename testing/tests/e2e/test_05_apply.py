"""UC-08 apply for a job (M7) main and alternate flows, UC-03 worker profile as data setup (RUN-103)."""
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import Select

from conftest import (type_into, EMPLOYER, STATE, UNIQUE, WORKER, body_text, fake_cnic, fake_phone, go, login, register,
                      shot, valid_png, wait, wait_path, wait_text)
from test_03_profiles import set_location

NOTE_60 = "I have five years of plumbing work and can start on Monday."  # 60 chars


def job_id():
    jid = STATE.get("job_main", (None,))[0]
    assert jid, "no job from UC-05"
    return jid


def applicants(drv):
    el = drv.find_element(By.XPATH, "//dt[normalize-space()='Applicants']/following-sibling::dd")
    return int(el.text.strip())


def test_TC_M7_23_guest_and_employer_get_no_form(driver_factory):
    g = driver_factory()
    go(g, "/jobs/" + job_id())
    txt = body_text(g)
    shot(g, "TC-M7-23")
    assert "Sign in to apply" in txt
    assert not g.find_elements(By.NAME, "message")
    e = driver_factory()
    login(e, *STATE["employer_a"], expect_path="/dashboard/client")
    go(e, "/jobs/" + job_id())
    shot(e, "TC-M7-23-employer")
    assert not e.find_elements(By.NAME, "message")


def test_TC_M7_24_worker_without_profile(driver):
    email = f"sys.worker.w.{UNIQUE}@test.kaamzone.local"
    register(driver, email, "Worker123", "WORKER")
    assert wait_path(driver, "/login", 20) == "/login"
    STATE["worker_w"] = (email, "Worker123")
    login(driver, *STATE["worker_w"], expect_path="/dashboard/worker")
    go(driver, "/jobs/" + job_id())
    txt = body_text(driver)
    shot(driver, "TC-M7-24")
    assert not driver.find_elements(By.NAME, "message"), "apply form offered without profile"
    assert "Please complete your worker profile before applying." in txt, "message differs from UC-08 A2"


def test_TC_M3_96_uc03_worker_profile(driver):
    """UC-03 main flow; also data setup: profile for the new worker W."""
    login(driver, *STATE["worker_w"], expect_path="/dashboard/worker")
    go(driver, "/dashboard/worker/profile")
    wait(driver).until(lambda d: any(e.is_displayed() for e in d.find_elements(By.NAME, "fullName")))
    seed = "5" + UNIQUE
    type_into(driver, "fullName", f"Sys Worker {UNIQUE}")
    type_into(driver, "cnicNumber", fake_cnic(seed))
    type_into(driver, "phoneNumber", fake_phone(seed))
    set_location(driver)
    driver.find_element(By.XPATH, "//label[span[normalize-space()='Plumber']]/input").click()
    Select(driver.find_element(By.NAME, "paymentType")).select_by_value("EasyPaisa")
    type_into(driver, "accountNumber", fake_phone("6" + UNIQUE))
    type_into(driver, "bio", "Experienced plumber for houses and shops in Lahore.")
    type_into(driver, "cnicFront", valid_png("wfront.png"))
    type_into(driver, "cnicBack", valid_png("wback.png"))
    driver.find_element(By.XPATH, "//form[not(ancestor::nav)]//button[@type='submit']").click()
    wait(driver, 30).until(lambda d: d.find_elements(By.CSS_SELECTOR, "[role=status], [role=alert]") or "/profile" not in d.current_url)
    shot(driver, "TC-M3-96")
    go(driver, "/jobs/" + job_id())
    assert driver.find_elements(By.NAME, "message"), "apply form still not offered after profile save"


def submit_note(drv, note, strip_limits=False):
    ta = drv.find_element(By.NAME, "message")
    if strip_limits:
        drv.execute_script("arguments[0].removeAttribute('minlength'); arguments[0].removeAttribute('maxlength');", ta)
    ta.clear()
    drv.execute_script("arguments[0].value = arguments[1];", ta, note) if len(note) > 100 else ta.send_keys(note)
    drv.find_element(By.XPATH, "//button[normalize-space()='Submit application']").click()


def test_TC_M7_25_short_and_long_cover_note(driver):
    login(driver, *STATE["worker_w"], expect_path="/dashboard/worker")
    go(driver, "/jobs/" + job_id())
    before = applicants(driver)
    submit_note(driver, "Too short", strip_limits=True)  # 9 chars
    err1 = wait(driver, 20).until(lambda d: d.find_elements(By.CSS_SELECTOR, "[role=alert]"))[0].text
    shot(driver, "TC-M7-25")
    submit_note(driver, "x" * 501, strip_limits=True)
    wait(driver, 20).until(lambda d: d.find_elements(By.CSS_SELECTOR, "[role=alert]"))
    err2 = driver.find_element(By.CSS_SELECTOR, "[role=alert]").text
    shot(driver, "TC-M7-25-501")
    STATE["TC-M7-25"] = (err1, err2)
    go(driver, "/jobs/" + job_id())
    assert applicants(driver) == before
    assert err1 and err2


def test_TC_M7_22_main_flow_apply(driver):
    login(driver, *STATE["worker_w"], expect_path="/dashboard/worker")
    go(driver, "/jobs/" + job_id())
    before = applicants(driver)
    submit_note(driver, NOTE_60)
    wait(driver, 20).until(lambda d: "Your application" in body_text(d) or d.find_elements(By.CSS_SELECTOR, "[role=alert]"))
    txt = body_text(driver)
    shot(driver, "TC-M7-22")
    STATE["TC-M7-22-text"] = txt
    go(driver, "/jobs/" + job_id())
    after = applicants(driver)
    go(driver, "/dashboard/worker")
    dash = body_text(driver)
    shot(driver, "TC-M7-22-dashboard")
    STATE["TC-M7-22-checks"] = {"count": (before, after), "dash": STATE["job_main"][1] in dash and "pending" in dash.lower()}
    assert after == before + 1
    assert STATE["job_main"][1] in dash and "pending" in dash.lower()
    assert "Application submitted successfully!" in txt, "UC-08 step 7 message not shown"


def test_TC_M7_27_already_applied_second_tab(driver):
    jid = STATE.get("job_dbl")
    assert jid
    login(driver, *STATE["worker_w"], expect_path="/dashboard/worker")
    go(driver, "/jobs/" + jid)
    first = driver.current_window_handle
    driver.switch_to.new_window("tab")
    go(driver, "/jobs/" + jid)
    second = driver.current_window_handle
    driver.switch_to.window(first)
    submit_note(driver, NOTE_60)
    wait(driver, 20).until(lambda d: "Your application" in body_text(d))
    driver.switch_to.window(second)
    submit_note(driver, NOTE_60)
    wait(driver, 20).until(lambda d: d.find_elements(By.CSS_SELECTOR, "[role=alert]") or "Your application" in body_text(d))
    txt = body_text(driver)
    shot(driver, "TC-M7-27")
    go(driver, "/jobs/" + jid)
    assert applicants(driver) == 1
    assert "You have already applied to this job." in txt


def test_TC_M7_26_job_closed_while_form_open(driver_factory):
    jid = STATE.get("job_b")
    assert jid
    w = driver_factory()
    login(w, *STATE["worker_w"], expect_path="/dashboard/worker")
    go(w, "/jobs/" + jid)
    assert w.find_elements(By.NAME, "message")
    e = driver_factory()
    login(e, *STATE["employer_b"])
    go(e, f"/dashboard/client/jobs/{jid}")
    e.find_element(By.XPATH, "//button[normalize-space()='Close job']").click()
    wait(e).until(lambda d: d.switch_to.alert).accept()
    wait_text(e, "cancelled", 15)
    shot(e, "TC-M7-26-closed")
    submit_note(w, NOTE_60)
    wait(w, 20).until(lambda d: d.find_elements(By.CSS_SELECTOR, "[role=alert]") or "Your application" in body_text(d))
    txt = body_text(w)
    shot(w, "TC-M7-26")
    assert "This job is no longer accepting applications." in txt
    assert "Your application" not in txt


def test_TC_M2_21_own_dashboards(driver_factory):
    """TC-M2-21: worker and employer with profiles open their own dashboards."""
    w = driver_factory()
    login(w, *STATE["worker_w"], expect_path="/dashboard/worker")
    go(w, "/dashboard/worker")
    pw = wait_path(w, "/dashboard/worker", 10)
    shot(w, "TC-M2-21")
    e = driver_factory()
    login(e, *STATE["employer_a"], expect_path="/dashboard/client")
    go(e, "/dashboard/client")
    pe = wait_path(e, "/dashboard/client", 10)
    shot(e, "TC-M2-21-employer")
    assert (pw, pe) == ("/dashboard/worker", "/dashboard/client")
