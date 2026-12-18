// First error message for each field, ready to show under the input.
export function fieldErrorsOf(zodError) {
  const flat = zodError.flatten().fieldErrors;
  return Object.fromEntries(Object.entries(flat).map(([key, messages]) => [key, messages?.[0]]).filter(([, m]) => m));
}

export function text(formData, name) {
  const value = formData.get(name);
  return typeof value === 'string' ? value : '';
}
