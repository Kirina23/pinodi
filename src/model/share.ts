// function shareText(): the plain-text version of a plan, signed «Отправлено из Pinodi» (1.2).
import { fileCount } from '../i18n/format';
import { t, type Lang } from '../i18n';
import { allFiles, whenLabel } from './logic';
import type { Task } from './types';

export function shareText(items: Task[], title: string, range: string, today: Date, lang: Lang) {
  const lines = items.map((task) => {
    const n = allFiles(task).length;
    return (
      `${task.done ? '✓' : '○'} ${task.title || t('untitled', undefined, lang)}` +
      (task.due ? ' · ' + whenLabel(task, today, lang) : '') +
      (task.note ? '\n  ' + task.note : '') +
      (n > 1 ? '\n  ' + fileCount(n, lang) : '')
    );
  });
  return `${title}\n${range}\n\n${lines.join('\n')}\n\n${t('sentFrom', undefined, lang)}`;
}
