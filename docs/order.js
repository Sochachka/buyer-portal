// Демо-снимки используют только цены из исходного предложения.
export const stages = {
  received: {
    label: 'Принята', badge: 'Принята', title: 'Получили вашу заявку',
    action: 'Проверяем список из 10 позиций. Затем начнём подбор у поставщиков. От вас пока ничего не требуется.',
    note: 'Сумму и счёт покажем после подбора товаров.'
  },
  matching: {
    label: 'Подбор товаров', badge: 'В работе', title: 'Подбираем товары',
    action: 'Подобрали 9 из 10 позиций. Уточняем цену и срок отгрузки для ',
    pendingLink: 'тройника DN160/110',
    next: '. Пока от вас ничего не требуется.',
    note: 'В счёте 9 позиций. После подбора тройника сумма может измениться.'
  },
  review: {
    label: 'Согласование', badge: 'Ждём решения', title: 'Проверьте предложение',
    action: 'Сверьте товары, цены и сроки. Можно согласовать 9 позиций, пока мы ищем тройник отдельно.',
    note: 'В счёте 9 позиций. Тройник в сумму не входит.'
  },
  approved: {
    label: 'Согласовано', badge: 'Согласовано', title: 'Предложение согласовано',
    action: 'Вы согласовали 9 позиций. Отгрузим их после оплаты. Тройник предложим отдельно.',
    note: 'За 9 согласованных позиций. Счёт учебный, оплачивать его не нужно.'
  }
};

export function snapshot(order, stage) {
  const items = stage === 'received'
    ? order.items.map(({id, clientName, quantity, unit}) => ({
        id, clientName, quantity, unit, status: 'pending'
      }))
    : order.items;
  const matched = items.filter(item => item.status === 'matched');
  return {
    items, matched: matched.length, pending: items.length - matched.length,
    total: matched.length ? matched.reduce((sum, item) => sum + item.lineTotalKopecks, 0) : null
  };
}

const normalize = text => text.toLowerCase().replaceAll('ё', 'е').replace(/[×х]/g, 'x');
export function byShippingDate(items) {
  const groups = new Map();
  for (const item of items) {
    const eta = item.shippingEta ?? null;
    if (!groups.has(eta)) groups.set(eta, []);
    groups.get(eta).push(item);
  }
  return groups;
}

export function filterItems(items, filter, query) {
  const terms = normalize(query.trim()).split(/\s+/);
  return items.filter(item => {
    if (filter !== 'all' && item.status !== filter) return false;
    const text = normalize([item.clientName, item.supplierName, item.supplierSku].join(' '));
    return terms.every(term => text.includes(term));
  });
}

const rubles = new Intl.NumberFormat('ru-RU', {minimumFractionDigits: 0, maximumFractionDigits: 2});
export function money(kopecks) {
  if (kopecks == null) return '—';
  return rubles.format(kopecks / 100) + '\u00a0₽';
}
