import { createI18n } from '../shared/i18n.jsx';
import { strings } from './strings.js';

export const { LangProvider, useLang } = createI18n({ strings, storageKey: 'cc_admin_l' });
