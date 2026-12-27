"""UC-04 employer profile (M4) and DEF-404 checks; UC-05 exception without profile (RUN-103)."""
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import Select

from conftest import (type_into, EMPLOYER, STATE, UNIQUE, body_text, data_file, fake_cnic, fake_phone, go,
                      login, path_of, png_bytes, register, shot, valid_png, wait, wait_path,
                      wait_text)


def set_location(drv, province="Punjab", district="Lahore", tehsil="Lahore Cantt"):
    Select(drv.find_element(By.NAME, "province")).select_by_value(province)
    wait(drv).until(lambda d: d.find_element(By.NAME, "district").is_enabled())
    Select(drv.find_element(By.NAME, "district")).select_by_value(district)
    wait(drv).until(lambda d: d.find_element(By.NAME, "tehsil").is_enabled())
    Select(drv.find_element(By.NAME, "tehsil")).select_by_value(tehsil)


def fill_client_profile(drv, seed, front, back, phone=None):
    for attempt in range(3):
        try:
            return _fill_client_profile(drv, seed, front, back, phone)
        except AssertionError:
            if attempt == 2:
                raise


def _fill_client_profile(drv, seed, front, back, phone=None):
    go(drv, "/dashboard/client/setup")
    wait(drv).until(lambda d: any(e.is_displayed() for e in d.find_elements(By.NAME, "fullName")))
    type_into(drv, "fullName", f"Sys Employer {seed}")
    type_into(drv, "cnicNumber", fake_cnic(seed))
    if phone is not None:
        drv.execute_script("arguments[0].removeAttribute('pattern')", drv.find_element(By.NAME, "phoneNumber"))
    type_into(drv, "phoneNumber", phone or fake_phone(seed))
    Select(drv.find_element(By.NAME, "paymentType")).select_by_value("JazzCash")
    set_location(drv)
    type_into(drv, "cnicFront", front)
    type_into(drv, "cnicBack", back)
    type_into(drv, "accountNumber", fake_phone(int(seed) + 1))
    for name in ("fullName", "cnicNumber", "phoneNumber", "accountNumber"):
        assert drv.find_element(By.NAME, name).get_attribute("value"), f"{name} lost its value"
    drv.find_element(By.XPATH, "//form[not(ancestor::nav)]//button[@type='submit']").click()


def field_error_under(drv, name):
    els = drv.find_elements(By.XPATH, f"//*[@name='{name}']/following-sibling::p[contains(@class,'field-error')]")
    return els[0].text if els else ""


def saved_wait(drv):
    """After Save profile: wait for the redirect to the dashboard or the page switching to edit mode."""
    try:
        wait(drv, 40).until(lambda d: path_of(d) == "/dashboard/client" or "Edit employer profile" in body_text(d)
                            or d.find_elements(By.CSS_SELECTOR, "[role=alert]"))
    except Exception:
        pass


def new_employer(drv, tag):
    email = f"sys.employer.{tag}.{UNIQUE}@test.kaamzone.local"
    register(drv, email, "Employer123", "JOB_PROVIDER")
    assert wait_path(drv, "/login", 20) == "/login"
    login(drv, email, "Employer123")
    return (email, "Employer123")


def test_TC_M5_98_post_job_without_profile(driver):
    STATE["employer_n1"] = new_employer(driver, "n1")
    go(driver, "/dashboard/client/post-job")
    p = wait_path(driver, "/dashboard/client/setup", 15)
    shot(driver, "TC-M5-98")
    assert not driver.find_elements(By.NAME, "salaryPerDay"), "job form offered without profile"
    assert p == "/dashboard/client/setup", p


def test_TC_M4_37_bad_back_image_error_field(driver):
    """DEF-404 case A: valid front, text file named back.jpg."""
    login(driver, *STATE["employer_n1"])
    bad = data_file("back.jpg", b"this is plain text, not an image\n" * 4)
    fill_client_profile(driver, "1" + UNIQUE, valid_png("front.png"), bad)
    wait(driver, 30).until(lambda d: d.find_elements(By.CSS_SELECTOR, ".field-error, [role=alert]") or "/setup" not in d.current_url)
    front_err, back_err = field_error_under(driver, "cnicFront"), field_error_under(driver, "cnicBack")
    shot(driver, "TC-M4-37")
    assert "/dashboard/client/setup" == path_of(driver), "profile saved with a bad image"
    assert back_err, f"no error next to CNIC back; next to front: {front_err!r}"


def test_TC_M4_36_mobile_and_gif_errors_together(driver):
    """DEF-404 case B: mobile 0321 and a GIF as CNIC front."""
    login(driver, *STATE["employer_n1"])
    gif = data_file("front.gif", b"GIF89a\x01\x00\x01\x00\x80\x00\x00\xff\xff\xff\x00\x00\x00!\xf9\x04\x00\x00\x00\x00\x00,\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02D\x01\x00;")
    fill_client_profile(driver, "2" + UNIQUE, gif, valid_png("back.png"), phone="0321")
    wait(driver, 30).until(lambda d: d.find_elements(By.CSS_SELECTOR, ".field-error, [role=alert]") or "/setup" not in d.current_url)
    phone_err, front_err = field_error_under(driver, "phoneNumber"), field_error_under(driver, "cnicFront")
    shot(driver, "TC-M4-36")
    assert path_of(driver) == "/dashboard/client/setup"
    assert phone_err, "no mobile error"
    assert front_err, "no image error next to CNIC front while mobile is also invalid"


def test_TC_M4_71_uc04_employer_profile_main_flow(driver):
    """UC-04 main flow with a new employer; this employer is employer A for the job tests."""
    creds = new_employer(driver, "a")
    go(driver, "/dashboard/client")
    assert wait_path(driver, "/dashboard/client/setup", 15) == "/dashboard/client/setup"
    fill_client_profile(driver, "3" + UNIQUE, valid_png("front.png"), valid_png("back.png"))
    saved_wait(driver)
    shot(driver, "TC-M4-71-saved")
    go(driver, "/dashboard/client")
    p = wait_path(driver, "/dashboard/client", 10)
    shot(driver, "TC-M4-71")
    assert p == "/dashboard/client", body_text(driver)[:400]
    STATE["employer_a"] = creds
    assert wait_path(driver, "/dashboard/client", 10) == "/dashboard/client"
    shot(driver, "TC-M4-71-reload")


def test_setup_employer_b(driver):
    """Test data: a second employer, registered and profiled through the UI (for TC-M5-71/72)."""
    creds = new_employer(driver, "b")
    fill_client_profile(driver, "4" + UNIQUE, valid_png("front.png"), valid_png("back.png"))
    saved_wait(driver)
    go(driver, "/dashboard/client")
    assert wait_path(driver, "/dashboard/client", 10) == "/dashboard/client"
    STATE["employer_b"] = creds


def test_TC_M5_72_manage_jobs_empty(driver):
    creds = STATE.get("employer_b")
    assert creds, "employer B not created"
    login(driver, *creds)
    go(driver, "/dashboard/client/jobs")
    p = wait_path(driver, "/dashboard/client/jobs", 15)
    shot(driver, "TC-M5-72")
    assert p == "/dashboard/client/jobs"
    assert "error" not in body_text(driver).lower()
    assert not driver.find_elements(By.CSS_SELECTOR, "a[href*='/dashboard/client/jobs/']")


def test_png_helper_is_valid():
    assert png_bytes().startswith(b"\x89PNG")
