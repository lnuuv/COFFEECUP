// Turns database, storage and server errors into a sentence a staff member understands, in the current language.
export function friendly(t, e) {
  const m = String((e && e.message) || e || '');
  const direct = 'e_' + m;
  if (t(direct) !== direct) return t(direct); // known codes such as order_closed or last_admin
  if (/foreign key/i.test(m)) return t('e_fk');
  if (/duplicate key/i.test(m)) return t('e_dup');
  if (/check constraint/i.test(m)) return t('e_check');
  if (/row-level security|permission denied/i.test(m)) return t('e_rls');
  if (/invalid login/i.test(m)) return t('e_login');
  if (/jwt|token.*expired/i.test(m)) return t('e_session');
  if (/failed to fetch|networkerror|load failed/i.test(m)) return t('e_network');
  if (/maximum allowed size|too large|payload/i.test(m)) return t('e_image_big');
  if (/mime|not supported/i.test(m)) return t('e_image_type');
  return m || t('e_generic');
}
