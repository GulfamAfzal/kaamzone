// Unit tests for the worker (M3) and employer (M4) profile schemas.
// Oracle: Expected column of testing/3-design/M3-worker-profile.md and M4-employer-profile.md (SRS VR-10..VR-17, VR-20..VR-24).
// Field-rule cases check which field carries the error, not its text (no SRS wording, Q-09).
import { describe, test, expect } from 'vitest';
import { WorkerProfileSchema } from '../../../lib/validations/worker.js';
import { ClientProfileSchema } from '../../../lib/validations/client.js';

const SRS_SKILLS = ['Electrician', 'AC Technician', 'Plumber', 'Mason', 'Carpenter', 'Painter', 'Welder',
  'General Labor', 'Domestic Helper', 'Driver', 'Cook', 'Gardener', 'Security Guard']; // VR-14

const validWorker = () => ({
  fullName: 'Ali Raza',
  phoneNumber: '03001234567',
  cnicNumber: '3520212345671',
  province: 'Punjab',
  district: 'Lahore',
  tehsil: 'Lahore City',
  skills: ['Plumber'],
  paymentType: 'JazzCash',
  accountNumber: '03001234567',
  bio: 'Experienced plumber with ten years of work.',
});

const validClient = () => ({
  fullName: 'Sara Khan',
  cnicNumber: '4210112345671',
  phoneNumber: '03211234567',
  paymentType: 'JazzCash',
  accountNumber: '03211234567',
  province: 'Sindh',
  district: 'Karachi',
  tehsil: 'Karachi South',
});

// Returns { success, fields } where fields is the set of top-level paths with an issue.
function check(schema, data) {
  const r = schema.safeParse(data);
  const fields = new Set(r.success ? [] : r.error.issues.map((i) => String(i.path[0])));
  return { success: r.success, fields: [...fields] };
}

function expectRejectedOn(schema, data, ...fieldNames) {
  const r = check(schema, data);
  expect(r.success, 'expected the schema to reject the input').toBe(false);
  for (const f of fieldNames) expect(r.fields).toContain(f);
}

function expectAcceptedNoErrorOn(schema, data, ...fieldNames) {
  const r = check(schema, data);
  for (const f of fieldNames) expect(r.fields).not.toContain(f);
  expect(r.success, `expected acceptance, errors on: ${r.fields.join(', ')}`).toBe(true);
}

const W = (over) => ({ ...validWorker(), ...over });
const C = (over) => ({ ...validClient(), ...over });
const str = (n, ch = 'a') => ch.repeat(n);
// Bank account of exactly n characters using letters, digits, spaces and dashes.
const bankAcc = (n) => ('PK36 SCBL-0000 0011 2345 6702 ABCDEFGHIJ').slice(0, n);
const digits = (n) => '3520212345671234567890'.slice(0, n);

test('sanity: valid worker and client fixtures are accepted', () => {
  expect(check(WorkerProfileSchema, validWorker()).success).toBe(true);
  expect(check(ClientProfileSchema, validClient()).success).toBe(true);
});

describe('M3 worker profile schema · EP', () => {
  test('TC-M3-10: mobile 04001234567 (wrong prefix) is rejected on phoneNumber', () => {
    expectRejectedOn(WorkerProfileSchema, W({ phoneNumber: '04001234567' }), 'phoneNumber');
  });
  test('TC-M3-11: mobile 0300123456a (letter) is rejected on phoneNumber', () => {
    expectRejectedOn(WorkerProfileSchema, W({ phoneNumber: '0300123456a' }), 'phoneNumber');
  });
  test('TC-M3-12: mobile 0300-1234567 (dash) is rejected on phoneNumber', () => {
    expectRejectedOn(WorkerProfileSchema, W({ phoneNumber: '0300-1234567' }), 'phoneNumber');
  });
  test('TC-M3-16: CNIC with dashes is rejected on cnicNumber', () => {
    expectRejectedOn(WorkerProfileSchema, W({ cnicNumber: '35202-1234567-1' }), 'cnicNumber');
  });
  test('TC-M3-17: CNIC of 13 chars with a letter is rejected on cnicNumber', () => {
    expectRejectedOn(WorkerProfileSchema, W({ cnicNumber: '352021234567X' }), 'cnicNumber');
  });
  test('TC-M3-18: empty province is rejected on province', () => {
    expectRejectedOn(WorkerProfileSchema, W({ province: '' }), 'province');
  });
  test('TC-M3-19: empty district is rejected on district', () => {
    expectRejectedOn(WorkerProfileSchema, W({ district: '' }), 'district');
  });
  test('TC-M3-20: empty tehsil is rejected on tehsil', () => {
    expectRejectedOn(WorkerProfileSchema, W({ tehsil: '' }), 'tehsil');
  });
  test('TC-M3-24: all 13 skills of VR-14 are accepted', () => {
    expectAcceptedNoErrorOn(WorkerProfileSchema, W({ skills: [...SRS_SKILLS] }), 'skills');
  });
  test('TC-M3-25: unlisted skill "Hacker" is rejected on skills', () => {
    expectRejectedOn(WorkerProfileSchema, W({ skills: ['Hacker'] }), 'skills');
  });
  test('TC-M3-26: one valid and one unlisted skill is rejected on skills', () => {
    expectRejectedOn(WorkerProfileSchema, W({ skills: ['Plumber', 'Pilot'] }), 'skills');
  });
  test('TC-M3-28: each of the six payment types with a matching account is accepted', () => {
    for (const t of ['JazzCash', 'EasyPaisa', 'UPaisa', 'SadaPay', 'NayaPay']) {
      expectAcceptedNoErrorOn(WorkerProfileSchema, W({ paymentType: t, accountNumber: '03001234567' }), 'paymentType', 'accountNumber');
    }
    expectAcceptedNoErrorOn(WorkerProfileSchema, W({ paymentType: 'Bank', accountNumber: 'PK36SCBL0000001123456702' }), 'paymentType', 'accountNumber');
  });
  test('TC-M3-29: payment type "PayPal" is rejected on paymentType', () => {
    expectRejectedOn(WorkerProfileSchema, W({ paymentType: 'PayPal' }), 'paymentType');
  });
  test('TC-M3-30: empty payment type is rejected on paymentType', () => {
    expectRejectedOn(WorkerProfileSchema, W({ paymentType: '' }), 'paymentType');
  });
  test('TC-M3-37: bank account with # is rejected on accountNumber', () => {
    expectRejectedOn(WorkerProfileSchema, W({ paymentType: 'Bank', accountNumber: 'PK36SCBL#0000011234' }), 'accountNumber');
  });
  test('TC-M3-41: EasyPaisa with a bank-format account is rejected on accountNumber', () => {
    expectRejectedOn(WorkerProfileSchema, W({ paymentType: 'EasyPaisa', accountNumber: 'PK36SCBL0000001123456702' }), 'accountNumber');
  });
  test('TC-M3-42: NayaPay 05001234567 (wrong prefix) is rejected on accountNumber', () => {
    expectRejectedOn(WorkerProfileSchema, W({ paymentType: 'NayaPay', accountNumber: '05001234567' }), 'accountNumber');
  });
});

describe('M3 worker profile schema · BVA', () => {
  test('TC-M3-01: full name of 2 chars is rejected on fullName', () => {
    expectRejectedOn(WorkerProfileSchema, W({ fullName: 'Al' }), 'fullName');
  });
  test('TC-M3-02: full name of 3 chars is accepted', () => {
    expectAcceptedNoErrorOn(WorkerProfileSchema, W({ fullName: 'Ali' }), 'fullName');
  });
  test('TC-M3-03: full name of 4 chars is accepted', () => {
    expectAcceptedNoErrorOn(WorkerProfileSchema, W({ fullName: str(4) }), 'fullName');
  });
  test('TC-M3-04: full name of 79 chars is accepted', () => {
    expectAcceptedNoErrorOn(WorkerProfileSchema, W({ fullName: str(79) }), 'fullName');
  });
  test('TC-M3-05: full name of 80 chars is accepted', () => {
    expectAcceptedNoErrorOn(WorkerProfileSchema, W({ fullName: str(80) }), 'fullName');
  });
  test('TC-M3-06: full name of 81 chars is rejected on fullName', () => {
    expectRejectedOn(WorkerProfileSchema, W({ fullName: str(81) }), 'fullName');
  });
  test('TC-M3-07: mobile of 10 digits is rejected on phoneNumber', () => {
    expectRejectedOn(WorkerProfileSchema, W({ phoneNumber: '0300123456' }), 'phoneNumber');
  });
  test('TC-M3-08: mobile of 11 digits starting 03 is accepted', () => {
    expectAcceptedNoErrorOn(WorkerProfileSchema, W({ phoneNumber: '03001234567' }), 'phoneNumber');
  });
  test('TC-M3-09: mobile of 12 digits is rejected on phoneNumber', () => {
    expectRejectedOn(WorkerProfileSchema, W({ phoneNumber: '030012345678' }), 'phoneNumber');
  });
  test('TC-M3-13: CNIC of 12 digits is rejected on cnicNumber', () => {
    expectRejectedOn(WorkerProfileSchema, W({ cnicNumber: digits(12) }), 'cnicNumber');
  });
  test('TC-M3-14: CNIC of 13 digits is accepted', () => {
    expectAcceptedNoErrorOn(WorkerProfileSchema, W({ cnicNumber: '3520212345671' }), 'cnicNumber');
  });
  test('TC-M3-15: CNIC of 14 digits is rejected on cnicNumber', () => {
    expectRejectedOn(WorkerProfileSchema, W({ cnicNumber: digits(14) }), 'cnicNumber');
  });
  test('TC-M3-22: no skills is rejected on skills', () => {
    expectRejectedOn(WorkerProfileSchema, W({ skills: [] }), 'skills');
  });
  test('TC-M3-23: exactly one skill is accepted', () => {
    expectAcceptedNoErrorOn(WorkerProfileSchema, W({ skills: ['Plumber'] }), 'skills');
  });
  test('TC-M3-102: two skills are accepted', () => {
    expectAcceptedNoErrorOn(WorkerProfileSchema, W({ skills: ['Plumber', 'Electrician'] }), 'skills');
  });
  test('TC-M3-31: bank account of 9 chars is rejected on accountNumber', () => {
    expectRejectedOn(WorkerProfileSchema, W({ paymentType: 'Bank', accountNumber: '123456789' }), 'accountNumber');
  });
  test('TC-M3-32: bank account of 10 chars is accepted', () => {
    expectAcceptedNoErrorOn(WorkerProfileSchema, W({ paymentType: 'Bank', accountNumber: '1234567890' }), 'accountNumber');
  });
  test('TC-M3-33: bank account of 11 chars is accepted', () => {
    expectAcceptedNoErrorOn(WorkerProfileSchema, W({ paymentType: 'Bank', accountNumber: bankAcc(11) }), 'accountNumber');
  });
  test('TC-M3-34: bank account of 33 chars (letters, digits, spaces, dashes) is accepted', () => {
    const acc = bankAcc(33);
    expect(acc).toHaveLength(33);
    expectAcceptedNoErrorOn(WorkerProfileSchema, W({ paymentType: 'Bank', accountNumber: acc }), 'accountNumber');
  });
  test('TC-M3-35: bank account of 34 chars is accepted', () => {
    expectAcceptedNoErrorOn(WorkerProfileSchema, W({ paymentType: 'Bank', accountNumber: bankAcc(34) }), 'accountNumber');
  });
  test('TC-M3-36: bank account of 35 chars is rejected on accountNumber', () => {
    const acc = bankAcc(35);
    expect(acc).toHaveLength(35);
    expectRejectedOn(WorkerProfileSchema, W({ paymentType: 'Bank', accountNumber: acc }), 'accountNumber');
  });
  test('TC-M3-38: JazzCash 03001234567 (11 digits) is accepted', () => {
    expectAcceptedNoErrorOn(WorkerProfileSchema, W({ paymentType: 'JazzCash', accountNumber: '03001234567' }), 'accountNumber');
  });
  test('TC-M3-39: JazzCash of 10 digits is rejected on accountNumber', () => {
    expectRejectedOn(WorkerProfileSchema, W({ paymentType: 'JazzCash', accountNumber: '0300123456' }), 'accountNumber');
  });
  test('TC-M3-40: JazzCash of 12 digits is rejected on accountNumber', () => {
    expectRejectedOn(WorkerProfileSchema, W({ paymentType: 'JazzCash', accountNumber: '030012345678' }), 'accountNumber');
  });
  test('TC-M3-43: bio of 19 chars is rejected on bio', () => {
    expectRejectedOn(WorkerProfileSchema, W({ bio: str(19) }), 'bio');
  });
  test('TC-M3-44: bio of 20 chars is accepted', () => {
    expectAcceptedNoErrorOn(WorkerProfileSchema, W({ bio: str(20) }), 'bio');
  });
  test('TC-M3-45: bio of 21 chars is accepted', () => {
    expectAcceptedNoErrorOn(WorkerProfileSchema, W({ bio: str(21) }), 'bio');
  });
  test('TC-M3-46: bio of 499 chars is accepted', () => {
    expectAcceptedNoErrorOn(WorkerProfileSchema, W({ bio: str(499) }), 'bio');
  });
  test('TC-M3-47: bio of 500 chars is accepted', () => {
    expectAcceptedNoErrorOn(WorkerProfileSchema, W({ bio: str(500) }), 'bio');
  });
  test('TC-M3-48: bio of 501 chars is rejected on bio', () => {
    expectRejectedOn(WorkerProfileSchema, W({ bio: str(501) }), 'bio');
  });
});

describe('M3 worker profile schema · EG', () => {
  test('TC-M3-21: province of only spaces is rejected on province', () => {
    expectRejectedOn(WorkerProfileSchema, W({ province: '   ' }), 'province');
  });
  test('TC-M3-27: skill in wrong case "plumber" is rejected on skills', () => {
    expectRejectedOn(WorkerProfileSchema, W({ skills: ['plumber'] }), 'skills');
  });
  test.skip('TC-M3-101: bio of 19 visible chars with surrounding spaces (pending Q-07)', () => {
    // Expected depends on Q-07 (do surrounding spaces count as characters?).
  });
});

describe('M4 employer profile schema · EP', () => {
  test('TC-M4-10: CNIC with dashes is rejected on cnicNumber', () => {
    expectRejectedOn(ClientProfileSchema, C({ cnicNumber: '42101-1234567-1' }), 'cnicNumber');
  });
  test('TC-M4-11: CNIC with letters is rejected on cnicNumber', () => {
    expectRejectedOn(ClientProfileSchema, C({ cnicNumber: '42101abc45671' }), 'cnicNumber');
  });
  test('TC-M4-15: mobile 92321123456 (no leading 03) is rejected on phoneNumber', () => {
    expectRejectedOn(ClientProfileSchema, C({ phoneNumber: '92321123456' }), 'phoneNumber');
  });
  test('TC-M4-17: SadaPay with wallet 03211234567 is accepted', () => {
    expectAcceptedNoErrorOn(ClientProfileSchema, C({ paymentType: 'SadaPay', accountNumber: '03211234567' }), 'paymentType', 'accountNumber');
  });
  test('TC-M4-18: Bank with IBAN containing spaces is accepted', () => {
    expectAcceptedNoErrorOn(ClientProfileSchema, C({ paymentType: 'Bank', accountNumber: 'PK36 SCBL 0000 0011 2345 6702' }), 'paymentType', 'accountNumber');
  });
  test('TC-M4-19: payment type "Cash" is rejected on paymentType', () => {
    expectRejectedOn(ClientProfileSchema, C({ paymentType: 'Cash' }), 'paymentType');
  });
  test('TC-M4-20: empty payment type is rejected on paymentType', () => {
    expectRejectedOn(ClientProfileSchema, C({ paymentType: '' }), 'paymentType');
  });
  test('TC-M4-27: bank account with underscore is rejected on accountNumber', () => {
    expectRejectedOn(ClientProfileSchema, C({ paymentType: 'Bank', accountNumber: 'PK36_SCBL_000001' }), 'accountNumber');
  });
  test('TC-M4-30: JazzCash 12345678901 (no 03 prefix) is rejected on accountNumber', () => {
    expectRejectedOn(ClientProfileSchema, C({ paymentType: 'JazzCash', accountNumber: '12345678901' }), 'accountNumber');
  });
  test('TC-M4-31: empty province is rejected on province', () => {
    expectRejectedOn(ClientProfileSchema, C({ province: '' }), 'province');
  });
  test('TC-M4-32: empty district is rejected on district', () => {
    expectRejectedOn(ClientProfileSchema, C({ district: '' }), 'district');
  });
  test('TC-M4-33: empty tehsil is rejected on tehsil', () => {
    expectRejectedOn(ClientProfileSchema, C({ tehsil: '' }), 'tehsil');
  });
});

describe('M4 employer profile schema · BVA', () => {
  test('TC-M4-01: full name of 2 chars is rejected on fullName', () => {
    expectRejectedOn(ClientProfileSchema, C({ fullName: str(2) }), 'fullName');
  });
  test('TC-M4-02: full name of 3 chars is accepted', () => {
    expectAcceptedNoErrorOn(ClientProfileSchema, C({ fullName: str(3) }), 'fullName');
  });
  test('TC-M4-03: full name of 4 chars is accepted', () => {
    expectAcceptedNoErrorOn(ClientProfileSchema, C({ fullName: str(4) }), 'fullName');
  });
  test('TC-M4-04: full name of 79 chars is accepted', () => {
    expectAcceptedNoErrorOn(ClientProfileSchema, C({ fullName: str(79) }), 'fullName');
  });
  test('TC-M4-05: full name of 80 chars is accepted', () => {
    expectAcceptedNoErrorOn(ClientProfileSchema, C({ fullName: str(80) }), 'fullName');
  });
  test('TC-M4-06: full name of 81 chars is rejected on fullName', () => {
    expectRejectedOn(ClientProfileSchema, C({ fullName: str(81) }), 'fullName');
  });
  test('TC-M4-07: CNIC of 12 digits is rejected on cnicNumber', () => {
    expectRejectedOn(ClientProfileSchema, C({ cnicNumber: digits(12) }), 'cnicNumber');
  });
  test('TC-M4-08: CNIC 4210112345671 (13 digits) is accepted', () => {
    expectAcceptedNoErrorOn(ClientProfileSchema, C({ cnicNumber: '4210112345671' }), 'cnicNumber');
  });
  test('TC-M4-09: CNIC of 14 digits is rejected on cnicNumber', () => {
    expectRejectedOn(ClientProfileSchema, C({ cnicNumber: digits(14) }), 'cnicNumber');
  });
  test('TC-M4-12: mobile of 10 digits is rejected on phoneNumber', () => {
    expectRejectedOn(ClientProfileSchema, C({ phoneNumber: '0321123456' }), 'phoneNumber');
  });
  test('TC-M4-13: mobile of 11 digits starting 03 is accepted', () => {
    expectAcceptedNoErrorOn(ClientProfileSchema, C({ phoneNumber: '03211234567' }), 'phoneNumber');
  });
  test('TC-M4-14: mobile of 12 digits is rejected on phoneNumber', () => {
    expectRejectedOn(ClientProfileSchema, C({ phoneNumber: '032112345678' }), 'phoneNumber');
  });
  test('TC-M4-21: bank account of 9 chars is rejected on accountNumber', () => {
    expectRejectedOn(ClientProfileSchema, C({ paymentType: 'Bank', accountNumber: bankAcc(9) }), 'accountNumber');
  });
  test('TC-M4-22: bank account of 10 chars is accepted', () => {
    expectAcceptedNoErrorOn(ClientProfileSchema, C({ paymentType: 'Bank', accountNumber: bankAcc(10) }), 'accountNumber');
  });
  test('TC-M4-23: bank account of 11 chars is accepted', () => {
    expectAcceptedNoErrorOn(ClientProfileSchema, C({ paymentType: 'Bank', accountNumber: bankAcc(11) }), 'accountNumber');
  });
  test('TC-M4-24: bank account of 33 chars is accepted', () => {
    expectAcceptedNoErrorOn(ClientProfileSchema, C({ paymentType: 'Bank', accountNumber: bankAcc(33) }), 'accountNumber');
  });
  test('TC-M4-25: bank account of 34 chars is accepted', () => {
    expectAcceptedNoErrorOn(ClientProfileSchema, C({ paymentType: 'Bank', accountNumber: bankAcc(34) }), 'accountNumber');
  });
  test('TC-M4-26: bank account of 35 chars is rejected on accountNumber', () => {
    expectRejectedOn(ClientProfileSchema, C({ paymentType: 'Bank', accountNumber: bankAcc(35) }), 'accountNumber');
  });
  test('TC-M4-28: UPaisa of 10 digits is rejected on accountNumber', () => {
    expectRejectedOn(ClientProfileSchema, C({ paymentType: 'UPaisa', accountNumber: '0321123456' }), 'accountNumber');
  });
  test('TC-M4-73: UPaisa of 11 digits is accepted', () => {
    expectAcceptedNoErrorOn(ClientProfileSchema, C({ paymentType: 'UPaisa', accountNumber: '03211234567' }), 'accountNumber');
  });
  test('TC-M4-29: UPaisa of 12 digits is rejected on accountNumber', () => {
    expectRejectedOn(ClientProfileSchema, C({ paymentType: 'UPaisa', accountNumber: '032112345678' }), 'accountNumber');
  });
});

describe('M4 employer profile schema · EG', () => {
  test('TC-M4-16: international mobile +923211234567 is rejected on phoneNumber', () => {
    expectRejectedOn(ClientProfileSchema, C({ phoneNumber: '+923211234567' }), 'phoneNumber');
  });
  test('TC-M4-34: blank district "   " and tehsil "\\t" are rejected on district and tehsil', () => {
    expectRejectedOn(ClientProfileSchema, C({ district: '   ', tehsil: '\t' }), 'district', 'tehsil');
  });
});
