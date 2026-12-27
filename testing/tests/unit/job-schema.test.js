// Unit tests for JobPostSchema (M5, VR-30 to VR-39).
// Design: testing/3-design/M5-job-posting.md. Expected results come from the SRS, not the code.
// One valid job, one field changed per test.
import { describe, test, expect } from 'vitest';
import { JobPostSchema } from '../../../lib/validations/job.js';

const VALID_JOB = Object.freeze({
  title: 'Mason for boundary wall',
  category: 'Construction',
  province: 'Punjab',
  district: 'Lahore',
  tehsil: 'Lahore City',
  workHours: 8,
  startDate: '2027-01-15',
  startTime: '09:00',
  totalDays: 10,
  salaryPerDay: 1500,
  urgency: 'Standard',
  description: 'Build a brick boundary wall around a small house plot.',
});

const withField = (field, value) => ({ ...VALID_JOB, [field]: value });
const parse = (field, value) => JobPostSchema.safeParse(withField(field, value));

// "Accepted": the whole job parses (other fields are valid).
function expectAccepted(field, value) {
  const r = parse(field, value);
  expect(r.success, `expected ${field}=${JSON.stringify(value)} to be accepted, got ${JSON.stringify(r.error?.issues)}`).toBe(true);
}

// "Rejected with a message for <field>": parse fails and an issue with a non-empty message is on that field.
function expectRejectedFor(field, value) {
  const r = parse(field, value);
  expect(r.success, `expected ${field}=${JSON.stringify(value)} to be rejected`).toBe(false);
  const onField = r.error.issues.filter((i) => i.path[0] === field);
  expect(onField.length, `no issue on ${field}; issues: ${JSON.stringify(r.error.issues)}`).toBeGreaterThan(0);
  expect(onField[0].message.length).toBeGreaterThan(0);
}

const chars = (n) => 'a'.repeat(n);

test('baseline: the valid job object is accepted', () => {
  expect(JobPostSchema.safeParse(VALID_JOB).success).toBe(true);
});

describe('Equivalence partitioning (EP)', () => {
  test('TC-M5-15: each of the nine listed categories is accepted', () => {
    for (const c of ['Construction', 'Electrical', 'Plumbing', 'Cleaning', 'Driving', 'Cooking', 'Gardening', 'Moving', 'Other']) {
      expectAccepted('category', c);
    }
  });
  test('TC-M5-16: category "Welding" (not in list) is rejected', () => expectRejectedFor('category', 'Welding'));
  test('TC-M5-17: category "" (none chosen) is rejected', () => expectRejectedFor('category', ''));
  test('TC-M5-18: province Punjab, district Lahore, tehsil Lahore City is accepted', () => {
    expect(JobPostSchema.safeParse({ ...VALID_JOB, province: 'Punjab', district: 'Lahore', tehsil: 'Lahore City' }).success).toBe(true);
  });
  test('TC-M5-19: empty province is rejected', () => expectRejectedFor('province', ''));
  test('TC-M5-20: empty district is rejected', () => expectRejectedFor('district', ''));
  test('TC-M5-21: empty tehsil is rejected', () => expectRejectedFor('tehsil', ''));
  test('TC-M5-29: workHours 7.5 (not whole) is rejected', () => expectRejectedFor('workHours', 7.5));
  test('TC-M5-36: startTime 9:00 (no leading zero) is rejected', () => expectRejectedFor('startTime', '9:00'));
  test('TC-M5-101: startTime "7 PM" (12-hour format) is rejected', () => expectRejectedFor('startTime', '7 PM'));
  test('TC-M5-102: startTime "" (missing) is rejected', () => expectRejectedFor('startTime', ''));
  test('TC-M5-43: totalDays 2.5 (not whole) is rejected', () => expectRejectedFor('totalDays', 2.5));
  test.skip('TC-M5-110: salaryPerDay 750.50 (decimal PKR) — pending Q-16: are decimal salaries allowed?', () => {});
  test('TC-M5-56: startDate 2027-01-15 is accepted', () => expectAccepted('startDate', '2027-01-15'));
  test('TC-M5-57: startDate 15/01/2027 (wrong format) is rejected', () => expectRejectedFor('startDate', '15/01/2027'));
  test('TC-M5-106: startDate "" (missing) is rejected', () => expectRejectedFor('startDate', ''));
  test('TC-M5-60: urgency Standard and Urgent are both accepted', () => {
    expectAccepted('urgency', 'Standard');
    expectAccepted('urgency', 'Urgent');
  });
  test('TC-M5-61: urgency "High" (not in list) is rejected', () => expectRejectedFor('urgency', 'High'));
  test('TC-M5-108: urgency "" (missing) is rejected', () => expectRejectedFor('urgency', ''));
});

describe('Boundary value analysis (BVA)', () => {
  test('TC-M5-08: title of 4 characters "abcd" is rejected', () => expectRejectedFor('title', 'abcd'));
  test('TC-M5-09: title of 5 characters "Mason" is accepted', () => expectAccepted('title', 'Mason'));
  test('TC-M5-10: title of 6 characters is accepted', () => expectAccepted('title', chars(6)));
  test('TC-M5-11: title of 79 characters is accepted', () => expectAccepted('title', chars(79)));
  test('TC-M5-12: title of 80 characters is accepted', () => expectAccepted('title', chars(80)));
  test('TC-M5-13: title of 81 characters is rejected', () => expectRejectedFor('title', chars(81)));

  test('TC-M5-23: workHours 0 is rejected', () => expectRejectedFor('workHours', 0));
  test('TC-M5-24: workHours 1 is accepted', () => expectAccepted('workHours', 1));
  test('TC-M5-25: workHours 2 is accepted', () => expectAccepted('workHours', 2));
  test('TC-M5-26: workHours 23 is accepted', () => expectAccepted('workHours', 23));
  test('TC-M5-27: workHours 24 is accepted', () => expectAccepted('workHours', 24));
  test('TC-M5-28: workHours 25 is rejected', () => expectRejectedFor('workHours', 25));

  test('TC-M5-31: startTime 00:00 is accepted', () => expectAccepted('startTime', '00:00'));
  test('TC-M5-32: startTime 00:01 is accepted', () => expectAccepted('startTime', '00:01'));
  test('TC-M5-33: startTime 23:58 is accepted', () => expectAccepted('startTime', '23:58'));
  test('TC-M5-34: startTime 23:59 is accepted', () => expectAccepted('startTime', '23:59'));
  test('TC-M5-35: startTime 24:00 is rejected', () => expectRejectedFor('startTime', '24:00'));
  test('TC-M5-103: startTime 12:59 (largest minute) is accepted', () => expectAccepted('startTime', '12:59'));
  test('TC-M5-104: startTime 12:60 (minute one past max) is rejected', () => expectRejectedFor('startTime', '12:60'));

  test('TC-M5-37: totalDays 0 is rejected', () => expectRejectedFor('totalDays', 0));
  test('TC-M5-38: totalDays 1 is accepted', () => expectAccepted('totalDays', 1));
  test('TC-M5-39: totalDays 2 is accepted', () => expectAccepted('totalDays', 2));
  test('TC-M5-40: totalDays 364 is accepted', () => expectAccepted('totalDays', 364));
  test('TC-M5-41: totalDays 365 is accepted', () => expectAccepted('totalDays', 365));
  test('TC-M5-42: totalDays 366 is rejected', () => expectRejectedFor('totalDays', 366));

  test('TC-M5-44: salaryPerDay 499 is rejected', () => expectRejectedFor('salaryPerDay', 499));
  test('TC-M5-45: salaryPerDay 500 is accepted', () => expectAccepted('salaryPerDay', 500));
  test('TC-M5-46: salaryPerDay 501 is accepted', () => expectAccepted('salaryPerDay', 501));
  test('TC-M5-47: salaryPerDay 99999 is accepted', () => expectAccepted('salaryPerDay', 99999));
  test('TC-M5-48: salaryPerDay 100000 is accepted', () => expectAccepted('salaryPerDay', 100000));
  test('TC-M5-49: salaryPerDay 100001 is rejected', () => expectRejectedFor('salaryPerDay', 100001));

  test('TC-M5-50: description of 19 characters is rejected', () => expectRejectedFor('description', chars(19)));
  test('TC-M5-51: description of 20 characters is accepted', () => expectAccepted('description', chars(20)));
  test('TC-M5-52: description of 21 characters is accepted', () => expectAccepted('description', chars(21)));
  test('TC-M5-53: description of 999 characters is accepted', () => expectAccepted('description', chars(999)));
  test('TC-M5-54: description of 1000 characters is accepted', () => expectAccepted('description', chars(1000)));
  test('TC-M5-55: description of 1001 characters is rejected', () => expectRejectedFor('description', chars(1001)));
});

describe('Error guessing (EG)', () => {
  test('TC-M5-14: title of 7 spaces and title "  abc  " are both rejected', () => {
    expectRejectedFor('title', '       ');
    expectRejectedFor('title', '  abc  ');
  });
  test('TC-M5-105: category "plumbing" (wrong case) is rejected', () => expectRejectedFor('category', 'plumbing'));
  test.skip('TC-M5-22: province " " (one space) — pending Q-17: must location values come from the location list?', () => {});
  test('TC-M5-30: workHours "abc" and workHours "" are both rejected', () => {
    expectRejectedFor('workHours', 'abc');
    expectRejectedFor('workHours', '');
  });
});
