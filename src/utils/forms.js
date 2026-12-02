export function ageFromDate(value, today = new Date()) {
  if (!value) return '';
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime()) || date > today) return '';
  let age = today.getFullYear() - date.getFullYear();
  if (today.getMonth() < date.getMonth() || (today.getMonth() === date.getMonth() && today.getDate() < date.getDate())) age--;
  return age;
}
export function validateFields(document, values) {
  const errors = {};
  for (const f of document.fields.flatMap(s => s.fields)) {
    if (f.type === 'age') continue;
    const value = String(values[f.id] ?? '').trim();
    if (f.required && !value) errors[f.id] = 'Please complete this field.';
    else if (value && f.type === 'tel' && !/^(09\d{9}|\+639\d{9})$/.test(value)) errors[f.id] = 'Enter a valid Philippine mobile number.';
    else if (value && f.type === 'number' && (!Number.isFinite(Number(value)) || Number(value) < (f.min ?? 0) || Number(value) > (f.max ?? Infinity))) errors[f.id] = `Enter a number from ${f.min ?? 0} to ${f.max ?? 'the allowed maximum'}.`;
    else if (value && f.pastOnly && (Number.isNaN(new Date(value).getTime()) || new Date(`${value}T00:00:00`) > new Date())) errors[f.id] = 'Enter a valid birthdate that is not in the future.';
    else if (value && f.options && !f.options.includes(value)) errors[f.id] = 'Select an available option.';
  }
  if (document.beneficiaryMode === 'choice' && values.beneficiaryIsSelf === 'no' && !values.relationship?.trim()) errors.relationship = 'Please enter your relationship to the beneficiary.';
  return errors;
}
