"""M5 job posting (UC-05) and Manage Jobs (FR-31, FR-32) system and acceptance cases (RUN-103)."""
import datetime as dt

from selenium.webdriver.common.action_chains import ActionChains
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import Select

from conftest import (type_into, EMPLOYER, STATE, UNIQUE, WORKER, body_text, go, login, path_of, shot, wait,
                      wait_path, wait_text)

FUTURE = (dt.date.today() + dt.timedelta(days=7)).isoformat()


def set_value(drv, name, value):
    el = drv.find_element(By.NAME, name)
    drv.execute_script("arguments[0].value = arguments[1];", el, value)


def strip(drv, name, *attrs):
    el = drv.find_element(By.NAME, name)
    for a in attrs:
        drv.execute_script(f"arguments[0].removeAttribute('{a}')", el)


def open_form(drv):
    go(drv, "/dashboard/client/post-job")
    wait(drv).until(lambda d: any(e.is_displayed() for e in d.find_elements(By.NAME, "title")))


def fill_job(drv, title, category="Plumbing", days="10", salary="1500",
             description="Fix the leaking pipe under the kitchen sink and replace the valve."):
    type_into(drv, "title", title)
    Select(drv.find_element(By.NAME, "category")).select_by_value(category)
    set_value(drv, "startDate", FUTURE)
    set_value(drv, "startTime", "09:00")
    type_into(drv, "workHours", "8")
    type_into(drv, "totalDays", days)
    type_into(drv, "salaryPerDay", salary)
    type_into(drv, "description", description)


def submit(drv):
    drv.find_element(By.XPATH, "//form[not(ancestor::nav)]//button[@type='submit']").click()


def job_links(drv):
    return [a.get_attribute("href") for a in drv.find_elements(By.CSS_SELECTOR, "article a[href*='/dashboard/client/jobs/']")]


def post_job(drv, title, **kw):
    open_form(drv)
    fill_job(drv, title, **kw)
    submit(drv)
    wait_path(drv, "/dashboard/client/jobs", 30)
    links = job_links(drv)
    return links[0].rsplit("/", 1)[-1] if links else None


def test_TC_M5_07_post_job_guest_and_worker(driver_factory):
    g = driver_factory()
    go(g, "/dashboard/client/post-job")
    assert wait_path(g, "/login", 15) == "/login"
    shot(g, "TC-M5-07")
    w = driver_factory()
    login(w, *WORKER, expect_path="/dashboard/worker")
    go(w, "/dashboard/client/post-job")
    wait_path(w, "/dashboard/worker", 15)
    shot(w, "TC-M5-07-worker")
    assert not w.find_elements(By.NAME, "salaryPerDay")


def test_TC_M5_65_form_fields_and_budget(driver):
    login(driver, *STATE["employer_a"], expect_path="/dashboard/client")
    open_form(driver)
    for name in ["title", "category", "province", "district", "tehsil", "workHours", "startDate",
                 "startTime", "totalDays", "salaryPerDay", "urgency", "description"]:
        assert driver.find_elements(By.NAME, name), name
    assert not driver.find_elements(By.NAME, "budget")
    type_into(driver, "totalDays", "10")
    type_into(driver, "salaryPerDay", "1500")
    seen = wait_text(driver, "PKR 15,000", 5)
    shot(driver, "TC-M5-65")
    assert seen


def test_TC_M5_66_invalid_title_and_description_keep_values(driver):
    login(driver, *STATE["employer_a"], expect_path="/dashboard/client")
    open_form(driver)
    strip(driver, "title", "minlength")
    strip(driver, "description", "minlength")
    fill_job(driver, "Fix", description="Short note")
    submit(driver)
    seen = wait_text(driver, "Please fix the highlighted fields.", 20)
    shot(driver, "TC-M5-66")
    assert seen
    errs = driver.find_elements(By.CSS_SELECTOR, ".field-error")
    assert len(errs) >= 2
    assert driver.find_element(By.NAME, "title").get_attribute("value") == "Fix"
    assert driver.find_element(By.NAME, "startDate").get_attribute("value") == FUTURE
    assert driver.find_element(By.NAME, "startTime").get_attribute("value") == "09:00"
    assert driver.find_element(By.NAME, "district").get_attribute("value") == "Lahore"


def test_TC_M5_97_and_68_uc05_post_job(driver):
    """UC-05 main flow with alternative (salary 400 first), also FR-31 check TC-M5-68."""
    login(driver, *STATE["employer_a"], expect_path="/dashboard/client")
    open_form(driver)
    strip(driver, "salaryPerDay", "min")
    title = f"Fix kitchen pipe {UNIQUE}"
    fill_job(driver, title, salary="400")
    submit(driver)
    seen = wait_text(driver, "Please fix the highlighted fields.", 20)
    shot(driver, "TC-M5-97-invalid")
    assert seen
    assert driver.find_element(By.NAME, "title").get_attribute("value") == title
    sal = driver.find_element(By.NAME, "salaryPerDay")
    sal.clear()
    sal.send_keys("1500")
    submit(driver)
    p = wait_path(driver, "/dashboard/client/jobs", 30)
    published = wait_text(driver, "Your job is published", 10)
    shot(driver, "TC-M5-68")
    assert p == "/dashboard/client/jobs"
    assert published
    first = driver.find_element(By.CSS_SELECTOR, "article").text
    assert title in first
    job_id = job_links(driver)[0].rsplit("/", 1)[-1]
    STATE["job_main"] = (job_id, title)
    go(driver, "/jobs/" + job_id)
    txt = body_text(driver)
    shot(driver, "TC-M5-97")
    assert title in txt and "15,000" in txt
    assert "Open" in txt or "OPEN" in txt


def test_TC_M5_69_double_click_publish(driver):
    login(driver, *STATE["employer_a"], expect_path="/dashboard/client")
    go(driver, "/dashboard/client/jobs")
    before = len(job_links(driver))
    open_form(driver)
    title = f"Double click job {UNIQUE}"
    fill_job(driver, title)
    ActionChains(driver).double_click(driver.find_element(By.XPATH, "//form[not(ancestor::nav)]//button[@type='submit']")).perform()
    wait_path(driver, "/dashboard/client/jobs", 30)
    go(driver, "/dashboard/client/jobs")
    titles = [a.text for a in driver.find_elements(By.CSS_SELECTOR, "article h2")]
    shot(driver, "TC-M5-69")
    assert len(job_links(driver)) == before + 1
    assert titles.count(title) == 1
    STATE["job_dbl"] = job_links(driver)[0].rsplit("/", 1)[-1]


def test_DEF_500_impossible_start_date(driver):
    """Exploratory check of DEF-500 in the UI: type 2027-02-30 into the start date (type changed to text)."""
    login(driver, *STATE["employer_a"], expect_path="/dashboard/client")
    go(driver, "/dashboard/client/jobs")
    before = len(job_links(driver))
    open_form(driver)
    title = f"Impossible date job {UNIQUE}"
    fill_job(driver, title)
    el = driver.find_element(By.NAME, "startDate")
    driver.execute_script("arguments[0].removeAttribute('min'); arguments[0].type='text'; arguments[0].value='2027-02-30';", el)
    submit(driver)
    wait(driver, 30).until(lambda d: path_of(d) == "/dashboard/client/jobs" or "Please fix" in body_text(d) or "could not" in body_text(d))
    shot(driver, "DEF-500-check")
    STATE["def500"] = {"path": path_of(driver), "text": body_text(driver)[:300]}
    if path_of(driver) == "/dashboard/client/jobs":
        jid = job_links(driver)[0].rsplit("/", 1)[-1]
        go(driver, "/jobs/" + jid)
        STATE["def500"]["detail"] = body_text(driver)
        shot(driver, "DEF-500-check-detail")
        STATE["job_def500"] = jid
    go(driver, "/dashboard/client/jobs")
    assert len(job_links(driver)) == before, "job with a non-existent start date was saved"


def test_setup_jobs_for_browsing(driver):
    """Test data: 13 OPEN Plumbing jobs in Lahore in total, so the filtered list has a page 2."""
    login(driver, *STATE["employer_a"], expect_path="/dashboard/client")
    go(driver, "/dashboard/client/jobs")
    have = len(job_links(driver))
    for i in range(max(0, 13 - have)):
        assert post_job(driver, f"Pipe repair batch {UNIQUE} no {i + 1:02d}")
    go(driver, "/dashboard/client/jobs")
    assert len(job_links(driver)) >= 13


def test_setup_employer_b_job(driver):
    creds = STATE.get("employer_b")
    assert creds
    login(driver, *creds)
    STATE["job_b"] = post_job(driver, f"Employer B painting job {UNIQUE}", category="Construction")
    assert STATE["job_b"]
