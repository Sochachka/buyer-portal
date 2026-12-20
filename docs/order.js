// Промежуточные стадии моделируют работу над тем же набором товаров.
export const stages = {
  received: {
    label: 'Заявка принята', title: 'Получили вашу заявку',
    description: 'Проверка наименований и количества.',
    action: 'Все 10 позиций у нас. Дальше проверим цены и наличие у поставщиков. От вас пока ничего не требуется.',
    note: 'Счёт появится, когда будут известны цены.'
  },
  matching: {
    label: 'Подбор товаров', title: 'Подобрали 9 из 10 позиций',
    description: 'Уточнение цен и сроков у поставщиков.',
    action: 'Ещё ищем ',
    pendingLink: 'тройник DN160/110',
    next: '. Когда предложение будет готово, вы сможете его проверить. Пока ничего делать не нужно.',
    note: 'В счёте 9 позиций. Итог может измениться.'
  },
  review: {
    label: 'Проверка предложения', title: 'Всё ли вам подходит?',
    description: 'Ваше решение по товарам, ценам и срокам.',
    action: 'Сверьте 9 товаров с вашей заявкой. Их можно согласовать сейчас, а тройник мы предложим отдельно.',
    note: 'В счёте 9 позиций. Тройник в сумму не входит.'
  },
  approved: {
    label: 'Предложение согласовано', title: 'Согласованы 9 позиций',
    description: 'Состав заказа подтверждён. Отгрузка после оплаты.',
    action: 'Эти товары отгрузим после оплаты. Тройник предложим отдельно. Учебный счёт оплачивать не нужно.',
    note: 'В счёте только согласованные товары.'
  }
};

// Сверяем предложение со сводкой до показа цен и ссылки на счёт.
export function checkOrder(order) {
  const {items, totalCount, processedCount, totalKopecks} = order;
  const matched = items.filter(item => item.status === 'matched');
  if (items.length !== totalCount || new Set(items.map(item => item.id)).size !== totalCount ||
      matched.length !== processedCount) return false;
  if (!items.every(item => {
    if (item.quantity <= 0 || !Number.isFinite(item.quantity)) return false;
    if (item.status === 'pending') {
      return item.unitPriceKopecks == null && item.lineTotalKopecks == null;
    }
    return item.status === 'matched' && !!item.supplierName &&
      Number.isSafeInteger(item.unitPriceKopecks) && item.unitPriceKopecks >= 0 &&
      item.quantity * item.unitPriceKopecks === item.lineTotalKopecks;
  })) return false;
  return matched.reduce((sum, item) => sum + item.lineTotalKopecks, 0) === totalKopecks;
}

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
