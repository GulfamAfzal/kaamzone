"""M2 access control: role routing FR-11 to FR-15 (RUN-103)."""
import pytest
from selenium.webdriver.common.by import By

from conftest import ADMIN, EMPLOYER, WORKER, go, login, make_driver, shot, wait_path

GUEST_CASES = [
    ("TC-M2-01", "/dashboard", "/login"),
    ("TC-M2-02", "/dashboard/worker", "/login"),
    ("TC-M2-03", "/dashboard/client/post-job", "/login"),
    ("TC-M2-04", "/dashboard/saved", "/login"),
    ("TC-M2-13", "/admin", "/login"),
]


@pytest.mark.parametrize("tc,url,expected", GUEST_CASES)
def test_guest_routes(driver, tc, url, expected):
    go(driver, url)
    p = wait_path(driver, expected, 15)
    shot(driver, tc)
    assert p == expected


def test_TC_M2_20_guest_sees_login_and_register(driver):
    go(driver, "/login")
    assert driver.find_elements(By.NAME, "password")
    go(driver, "/register")
    assert driver.find_elements(By.NAME, "confirmPassword")
    shot(driver, "TC-M2-20")


@pytest.fixture(scope="module")
def sessions():
    made = {}
    for role, creds, home in (("worker", WORKER, "/dashboard/worker"),
                              ("employer", EMPLOYER, "/dashboard/client"),
                              ("admin", ADMIN, "/admin")):
        d = make_driver()
        login(d, *creds, expect_path=home)
        made[role] = d
    yield made
    for d in made.values():
        d.quit()


ROLE_CASES = [
    ("TC-M2-05", "worker", ["/dashboard/client"], "/dashboard/worker"),
    ("TC-M2-06", "worker", ["/dashboard/client/jobs"], "/dashboard/worker"),
    ("TC-M2-07", "employer", ["/dashboard/worker"], "/dashboard/client"),
    ("TC-M2-08", "employer", ["/dashboard/worker/profile"], "/dashboard/client"),
    ("TC-M2-09", "admin", ["/dashboard/worker", "/dashboard/worker/profile"], None),
    ("TC-M2-10", "admin", ["/dashboard/client", "/dashboard/client/jobs"], None),
    ("TC-M2-11", "worker", ["/admin"], "/login"),
    ("TC-M2-12", "employer", ["/admin/verifications"], "/login"),
    ("TC-M2-14", "admin", ["/admin", "/admin/verifications"], None),
    ("TC-M2-15", "admin", ["/dashboard"], "/admin"),
    ("TC-M2-16", "worker", ["/dashboard"], "/dashboard/worker"),
    ("TC-M2-17", "employer", ["/dashboard"], "/dashboard/client"),
    ("TC-M2-18", "worker", ["/login"], "/dashboard/worker"),
    ("TC-M2-19", "employer", ["/register"], "/dashboard/client"),
    ("TC-M2-44", "admin", ["/login", "/register"], "/admin"),
    ("TC-M2-42", "worker", ["/dashboard/client/jobs/00000000-0000-0000-0000-000000000000/edit"], "/dashboard/worker"),
    ("TC-M2-43", "worker", ["/admin/", "/admin?x=1"], "/login"),
]


@pytest.mark.parametrize("tc,role,urls,expected", ROLE_CASES)
def test_role_routes(sessions, tc, role, urls, expected):
    d = sessions[role]
    for i, url in enumerate(urls):
        go(d, url)
        target = expected or url.rstrip("/").split("?")[0]
        p = wait_path(d, target, 12)
        shot(d, tc if i == 0 else f"{tc}-{i + 1}")
        if expected in ("/dashboard/client", "/dashboard/worker"):
            # a user without a profile is forwarded on to the setup page of the same role
            assert p == expected or p.startswith(expected + "/"), f"{url} -> {p}"
        else:
            assert p == target, f"{url} -> {p}"
