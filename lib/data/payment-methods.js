// One shared list of payout methods for workers and employers (RP-04).
export const WALLET_METHODS = ['JazzCash', 'EasyPaisa', 'UPaisa', 'SadaPay', 'NayaPay'];
export const PAYMENT_METHODS = [...WALLET_METHODS, 'Bank'];

export function accountHint(method) {
  if (method === 'Bank') return 'Bank account number or IBAN (10-34 letters/digits)';
  if (WALLET_METHODS.includes(method)) return 'Wallet number: 11 digits starting with 03';
  return 'Choose a payment method first';
}
