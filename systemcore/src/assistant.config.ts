import { t } from './i18n';

// В клиентском коде НЕТ ключей. Расширенный ИИ-ответ идёт через серверный прокси
// (server/proxy.mjs), адрес которого задаётся при сборке: VITE_ASSISTANT_URL.
// Если адрес не задан, ассистент отвечает офлайн из данных проекта (askLocal).
const env = import.meta.env as Record<string, string | undefined>;

export const ASSISTANT_CONFIG = {
  apiUrl: env.VITE_ASSISTANT_URL ?? '',
  model: 'openai/gpt-oss-120b',
  get systemPrompt() {
    return t('ai.system');
  },
};
