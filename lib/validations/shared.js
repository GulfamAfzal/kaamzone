import { z } from 'zod';
import { PAYMENT_METHODS, WALLET_METHODS } from '../data/payment-methods.js';

// Rules shared by worker and employer profiles (BE-04, BE-05).
export const fullName = z.string().trim().min(3, 'Full name must be at least 3 characters.').max(80, 'Full name is too long.');
export const phoneNumber = z.string().trim().regex(/^03\d{9}$/, 'Use an 11-digit mobile number starting with 03 (03XXXXXXXXX).');
export const cnicNumber = z.string().trim().regex(/^\d{13}$/, 'CNIC must be exactly 13 digits without dashes.');
export const location = {
  province: z.string().min(1, 'Province is required.'),
  district: z.string().min(1, 'District is required.'),
  tehsil: z.string().min(1, 'Tehsil is required.'),
};
export const payment = {
  paymentType: z.enum(PAYMENT_METHODS, { message: 'Choose a payment method.' }),
  accountNumber: z.string().trim().min(10, 'Account number is too short.').max(34, 'Account number is too long.'),
};

export function refineAccount(data, ctx) {
  if (WALLET_METHODS.includes(data.paymentType) && !/^03\d{9}$/.test(data.accountNumber)) {
    ctx.addIssue({ code: 'custom', path: ['accountNumber'], message: 'Wallet number must be 11 digits starting with 03.' });
  }
  if (data.paymentType === 'Bank' && !/^[A-Za-z0-9 -]{10,34}$/.test(data.accountNumber)) {
    ctx.addIssue({ code: 'custom', path: ['accountNumber'], message: 'Enter a valid bank account number or IBAN.' });
  }
}
