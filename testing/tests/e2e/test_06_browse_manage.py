"""UC-07 browse and filter (M6), close/reopen and Manage Jobs list (M5) (RUN-103)."""
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import Select

from conftest import EMPLOYER, STATE, UNIQUE, body_text, go, login, shot, wait, wait_path, wait_text


def cards(drv):
    return drv.find_elements(By.XPATH, "//a[normalize-space()='View details']")


def test_TC_M6_32_uc07_browse_filter_page_open(driver):
    go(driver, "/jobs")
    assert cards(driver), "no job cards for a guest"
    Select(driver.find_element(By.NAME, "category")).select_by_value("Plumbing")
    Select(driver.find_element(By.NAME, "province")).select_by_value("Punjab")
    wait(driver).until(lambda d: d.find_element(By.NAME, "district").is_enabled())
    Select(driver.find_element(By.NAME, "district")).select_by_value("Lahore")
    driver.find_element(By.XPATH, "//button[normalize-space()='Search jobs']").click()
    wait(driver).until(lambda d: "category=Plumbing" in d.current_url)
    wait_text(driver, "open job", 10)
    shot(driver, "TC-M6-32-filtered")
    txt = body_text(driver)
    assert "open jobs" in txt
    nxt = driver.find_elements(By.XPATH, "//nav[@aria-label='Pages']//a[normalize-space()='Next']")
    assert nxt, "no Next link for 13+ matching jobs"
    # the floating assistant button covers the link at the bottom edge: scroll it to the middle first
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'})", nxt[0])
    nxt[0].click()
    wait(driver).until(lambda d: "page=2" in d.current_url)
    url = driver.current_url
    assert "category=Plumbing" in url and "district=Lahore" in url
    assert driver.find_element(By.NAME, "category").get_attribute("value") == "Plumbing"
    assert driver.find_element(By.NAME, "district").get_attribute("value") == "Lahore"
    shot(driver, "TC-M6-32-page2")
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'})", cards(driver)[0])
    cards(driver)[0].click()
    wait(driver).until(lambda d: "/jobs/" in d.current_url)
    detail = body_text(driver)
    shot(driver, "TC-M6-32")
    assert "Sign in to apply" in detail
    for label in ["Applicants"]:
        assert label in detail


def test_TC_M5_88_reopen_close_messages(driver):
    jid, creds = STATE.get("job_b"), STATE.get("employer_b")
    assert jid and creds
    login(driver, *creds)
    go(driver, f"/dashboard/client/jobs/{jid}")
    msgs = []
    # job_b is CANCELLED after TC-M7-26: reopen, close, reopen
    for label, accept in (("Reopen job", False), ("Close job", True), ("Reopen job", False)):
        btn = wait(driver, 15).until(lambda d: d.find_elements(By.XPATH, f"//button[normalize-space()='{label}']"))[0]
        btn.click()
        if accept:
            wait(driver).until(lambda d: d.switch_to.alert).accept()
        ok = wait(driver, 15).until(lambda d: True) and wait_text(driver, "Job marked as", 8)
        msgs.append((label, ok))
        shot(driver, f"TC-M5-88-{len(msgs)}")
    STATE["TC-M5-88"] = msgs
    shot(driver, "TC-M5-88")
    assert all(ok for _, ok in msgs), msgs


def test_TC_M5_71_manage_jobs_list(driver):
    login(driver, *STATE["employer_a"], expect_path="/dashboard/client")
    dbl = STATE.get("job_dbl")
    if dbl:
        go(driver, f"/dashboard/client/jobs/{dbl}")
        driver.find_element(By.XPATH, "//button[normalize-space()='Close job']").click()
        wait(driver).until(lambda d: d.switch_to.alert).accept()
        wait_text(driver, "Reopen job", 15)
    go(driver, "/dashboard/client/jobs")
    arts = driver.find_elements(By.CSS_SELECTOR, "article")
    text = "\n".join(a.text for a in arts)
    shot(driver, "TC-M5-71")
    assert f"Employer B painting job {UNIQUE}" not in text
    assert "Cancelled" in text or "CANCELLED" in text.upper()
    assert all("applications" in a.text and "PKR" in a.text and "Lahore" in a.text for a in arts)
    titles = [a.find_element(By.TAG_NAME, "h2").text for a in arts]
    # newest first: the batch jobs were posted last, in order 01..n
    batch = [t for t in titles if t.startswith(f"Pipe repair batch {UNIQUE}")]
    assert batch == sorted(batch, reverse=True)
    assert titles.index(STATE["job_main"][1]) > titles.index(batch[-1]) if batch else True
    assert wait_path(driver, "/dashboard/client/jobs") == "/dashboard/client/jobs"
