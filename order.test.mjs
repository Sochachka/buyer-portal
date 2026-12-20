import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { filterItems, money, snapshot, stages, byShippingDate, checkOrder } from './docs/order.js';

const order = JSON.parse(readFileSync(new URL('./docs/materials/order.json', import.meta.url)));
const current = snapshot(order, 'matching');

test('Противоречивые данные не проходят проверку перед показом счёта', () => {
  assert.equal(checkOrder(order), true);
  assert.equal(checkOrder({...order, totalKopecks: 0}), false);
  const changed = structuredClone(order);
  changed.items[0].quantity++;
  assert.equal(checkOrder(changed), false);
  const duplicate = structuredClone(order);
  duplicate.items[1].id = duplicate.items[0].id;
  assert.equal(checkOrder(duplicate), false);
});

test('Отгрузка разделена по срокам, позиция без срока учтена отдельно', () => {
  const groups = byShippingDate(order.items);
  assert.equal(groups.get(null)[0].id, 10);
  const totals = Array.from(groups, ([eta, items]) =>
    [items.length, eta ? items.reduce((sum, i) => sum + i.lineTotalKopecks, 0) : null]);
  assert.deepEqual(totals, [[7, 6584400], [2, 6594200], [1, null]]);
});

test('Суммы по строкам и общий итог проверяются в копейках', () => {
  assert.equal(current.items.length, 10);
  assert.equal(current.matched, 9);
  assert.equal(current.pending, 1);
  assert.equal(current.total, 13178600);
  assert.equal(current.total, order.totalKopecks);
  for (const item of current.items.filter(i => i.status === 'matched')) {
    assert.equal(item.quantity * item.unitPriceKopecks, item.lineTotalKopecks);
    assert.ok(item.supplierName && item.shippingEta);
  }
});

test('Отсутствие предложения отличается от нулевой цены', () => {
  const [pending] = filterItems(order.items, 'pending', '');
  assert.equal(pending.id, 10);
  assert.equal(pending.quantity, 4);
  assert.equal(pending.lineTotalKopecks, null);
  assert.equal(money(pending.unitPriceKopecks), '—');
  assert.match(money(0), /^0\s₽$/);
});

test('До подбора нет суммы, цены, артикула и срока', () => {
  const received = snapshot(order, 'received');
  assert.equal(received.total, null);
  assert.equal(received.pending, 10);
  assert.ok(received.items.every(i => !i.supplierSku && !i.shippingEta && i.unitPriceKopecks == null));
});

test('Согласование не меняет счёт и статус оплаты', () => {
  for (const key of Object.keys(stages).slice(1)) {
    assert.equal(snapshot(order, key).total, current.total);
  }
  assert.equal(order.paymentStatus, 'unpaid');
  const pdf = readFileSync(new URL('./docs/materials/' + order.invoice.filename, import.meta.url));
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
});

test('Поиск по заявке, товару и артикулу совмещается с фильтром', () => {
  for (const query of ['НПВХ 3 м', 'Sinikon', 'demo-001', '110x3,2']) {
    assert.deepEqual(filterItems(order.items, 'matched', query).map(i => i.id), [1]);
  }
  assert.deepEqual(filterItems(order.items, 'pending', 'sinikon'), []);
  assert.equal(filterItems(order.items, 'all', 'DN160').length, 2);
});
