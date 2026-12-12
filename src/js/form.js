import { submitInterest } from './lead-service.js';
import { normalizePhone, validateInterest } from './validation.js';

export function setupForm() {
  const form = document.querySelector('.contact__form');
  if (!form) return;
  const name = form.elements.namedItem('name');
  const phone = form.elements.namedItem('phone');
  const status = form.querySelector('.form-status');
  const submit = form.querySelector('button[type="submit"]');
  const submitLabel = form.querySelector('[data-submit-label]');
  const setError = (input, message) => {
    input.setAttribute('aria-invalid', String(Boolean(message)));
    const error = form.querySelector(`#${input.id}-error`);
    if (error) error.textContent = message;
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    status.textContent = '';
    const cleanName = name.value.trim();
    const cleanPhone = normalizePhone(phone.value);
    const { nameError, phoneError } = validateInterest({
      name: cleanName,
      phone: cleanPhone,
    });
    setError(name, nameError);
    setError(phone, phoneError);
    if (nameError || phoneError) {
      (nameError ? name : phone).focus();
      status.textContent = 'تحقق من الحقول الموضحة ثم أرسل الطلب مرة أخرى.';
      return;
    }

    submit.disabled = true;
    submitLabel.textContent = 'جارٍ الإرسال';
    try {
      const result = await submitInterest({ name: cleanName, phone: cleanPhone });
      status.textContent = result.demo
        ? 'تم استلام طلبك في النموذج التجريبي. شكراً لاهتمامك بسافاير.'
        : 'تم إرسال طلبك بنجاح. سيتواصل معك مستشار المبيعات.';
      form.reset();
      setError(name, '');
      setError(phone, '');
    } catch {
      status.textContent = 'تعذّر إرسال الطلب الآن. حاول مرة أخرى بعد قليل.';
    } finally {
      submit.disabled = false;
      submitLabel.textContent = 'إرسال الطلب';
    }
  });

  [name, phone].forEach((input) => input.addEventListener('input', () => setError(input, '')));
}
