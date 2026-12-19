import {stages, snapshot, filterItems, money, byShippingDate} from './order.js';
import {icon} from './icons.js';

const $ = selector => document.querySelector(selector);
const filters = [...document.querySelectorAll('[data-filter]')];
const dialog = $('#buyer');
const schedule = $('#schedule');
let order, view, shippingFilter, filter = 'all';
const demo = $('#demo');

document.querySelectorAll('[data-icon]').forEach(el => el.outerHTML = icon(el.dataset.icon));

function renderStage() {
  const key = demo.value;
  const stage = stages[key];
  view = snapshot(order, key);
  const index = Object.keys(stages).indexOf(key);
  $('#badge').textContent = stage.badge;
  $('#badge').dataset.stage = key;
  const step = n => String(n).padStart(2, '0');
  $('#step-count').textContent = step(index + 1) + ' / ' + step(Object.keys(stages).length);
  $('#stage').textContent = stage.title;
  $('#action').textContent = stage.action;
  if (stage.pendingLink) {
    const pending = document.createElement('button');
    pending.id = 'show-pending';
    pending.textContent = stage.pendingLink;
    pending.title = 'Показать позицию в заявке';
    pending.onclick = () => {
      $('#query').value = '';
      filters[2].click();
      filters[2].focus({preventScroll: true});
      $('.positions').scrollIntoView({block: 'start'});
    };
    $('#action').append(pending, stage.next);
  }
  if (key === 'review') {
    const agree = document.createElement('button');
    agree.id = 'agree';
    agree.textContent = 'Согласовать 9 позиций';
    agree.onclick = () => {
      demo.value = 'approved';
      renderStage();
      $('#stage').tabIndex = -1;
      $('#stage').focus();
    };
    $('#action').append(agree);
  }
  $('#steps').innerHTML = Object.values(stages).map(({label}, i) => {
    const done = i < index || key === 'approved';
    return `<li class="${done ? 'done' : ''}" ${i === index ? 'aria-current="step"' : ''}>
      <span class="marker">${done ? icon('check') : ''}</span>
      ${done ? '<span class="sr">Пройден этап </span>' : ''}${label}</li>`;
  }).join('');

  const waiting = view.total === null;
  $('#shipping').hidden = waiting;
  $('#total-label').textContent = index < 2 ? 'Предварительная сумма' : 'Сумма по счёту';
  $('#payment').textContent = waiting ? 'Нет счёта' : order.paymentStatus === 'unpaid' ? 'Не оплачен' : 'Оплачен';
  $('#amount').textContent = waiting ? 'Уточняем' : money(view.total);
  $('#note').textContent = stage.note;
  const download = $('#download');
  download.hidden = waiting;
  $('.perforation').hidden = waiting;
  if (waiting) download.removeAttribute('href');
  else download.href = './materials/' + order.invoice.filename;
  download.download = order.invoice.filename;
  download.title = 'Учебный счёт № ' + order.invoice.number + '. Не для оплаты';
  filters.forEach(button => {
    const state = button.dataset.filter;
    button.querySelector('span').textContent = state === 'all' ? view.items.length : view[state];
    button.disabled = state !== 'all' && !view[state];
  });
  filters[2].firstChild.textContent = index < 2 ? 'В подборе ' : 'Отдельно ';
  reset();
}

// Обе подписи и все числа в строке относятся к одному id из заявки.
function row(item) {
  const matched = item.status === 'matched';
  const tr = document.createElement('tr');
  tr.classList.toggle('pending', !matched);
  function cell(className, value) {
    const td = tr.insertCell();
    td.className = className;
    td.textContent = value;
    return td;
  }
  cell('id', item.id);
  const client = cell('client', item.clientName.replace(/(\d) м$/u, '$1\u00a0м'));
  client.insertAdjacentHTML('beforeend', icon('arrow'));
  const supplier = cell('supplier', '');
  if (matched) {
    const img = document.createElement('img');
    img.src = 'assets/products.svg#p' + item.id;
    img.alt = '';
    img.width = img.height = 52;
    const text = document.createElement('div');
    text.textContent = item.supplierName.replace(/(\d) мм/g, '$1\u00a0мм');
    const sku = document.createElement('small');
    sku.textContent = item.supplierSku;
    text.append(sku);
    supplier.append(img, text);
  } else {
    supplier.innerHTML = '<div><b>' + icon('clock') + 'Ожидает подбора</b><small>' +
      (demo.value === 'received' ? 'Цена и срок пока неизвестны' : 'Не входит в счёт и итог') + '</small></div>';
  }
  cell('qty', item.quantity + ' ' + item.unit);
  cell('price', money(item.unitPriceKopecks));
  cell('cost', money(item.lineTotalKopecks));
  const eta = cell('eta', '—');
  if (item.shippingEta) {
    eta.textContent = item.shippingEta.replace(' после оплаты', '').replace('-', '–').replace('рабочих', 'раб.');
    const after = document.createElement('small');
    after.textContent = 'после оплаты';
    eta.append(after);
    eta.title = item.shippingEta;
  }
  return tr;
}

function openShipping() {
  const groups = $('#groups');
  groups.replaceChildren();
  for (const [eta, items] of byShippingDate(view.items)) {
    const button = document.createElement('button');
    const summary = document.createElement('span');
    const title = document.createElement('strong');
    title.textContent = eta ? eta.replace('-', '–').replace(' после оплаты', '') : 'Срок уточняем';
    const count = document.createElement('small');
    const unit = items.length === 1 ? 'позиция' : items.length < 5 ? 'позиции' : 'позиций';
    count.textContent = items.length + ' ' + unit;
    summary.append(title, count);
    const sum = document.createElement('b');
    sum.textContent = eta ? money(items.reduce((total, item) => total + item.lineTotalKopecks, 0)) : 'В подборе';
    button.append(summary, sum);
    button.onclick = () => {
      schedule.close();
      $('#query').value = '';
      filter = eta ? 'matched' : 'pending';
      shippingFilter = eta;
      renderTable();
      (eta ? $('#clear-eta') : filters[2]).focus({preventScroll: true});
      $('.positions').scrollIntoView({block: 'start'});
    };
    groups.append(button);
  }
  schedule.showModal();
}

function renderTable() {
  filters.forEach(el => el.setAttribute('aria-pressed', el.dataset.filter === filter));
  $('#clear-eta').hidden = !shippingFilter;
  $('#clear-eta span').textContent = shippingFilter?.replace('-', '–') || '';
  const items = shippingFilter ? view.items.filter(i => i.shippingEta === shippingFilter) : view.items;
  const visible = filterItems(items, filter, $('#query').value);
  $('#rows').replaceChildren(...visible.map(row));
  $('#empty').hidden = visible.length > 0;
  $('#results').textContent = $('#count').textContent = 'Показано ' + visible.length + ' из ' + view.items.length;
  $('#subtotal').textContent = view.total == null ? '' : 'Итого по заявке за ' + view.matched + ' позиций   ' + money(view.total);
}

function reset() {
  shippingFilter = null;
  filter = 'all';
  $('#query').value = '';
  renderTable();
}

async function copy(text) {
  const feedback = dialog.open ? $('.feedback') : $('#toast');
  try {
    await navigator.clipboard.writeText(text);
    feedback.textContent = 'Скопировано';
  } catch {
    feedback.textContent = 'Браузер запретил копирование. Выделите текст вручную.';
  }
  clearTimeout(feedback.timer);
  feedback.timer = setTimeout(() => feedback.textContent = '', 2800);
}

function setup() {
  const {name, inn, kpp, address, email} = order.payer;
  $('#company').textContent = name;
  $('#number').textContent = order.number;
  const fields = [['Плательщик', name], ['ИНН', inn], ['КПП', kpp], ['Адрес', address], ['Эл. почта', email]];
  fields.forEach(([label, value]) => {
    const line = document.createElement('p');
    const caption = document.createElement('span');
    caption.textContent = label;
    line.append(caption, value);
    $('#requisites').append(line);
  });
  $('#details').onclick = $('#payer').onclick = () => dialog.showModal();
  $('#shipping').onclick = openShipping;
  $('#clear-eta').onclick = () => {
    reset();
    filters[0].focus({preventScroll: true});
  };
  $('.dismiss').onclick = () => schedule.close();
  $('#close').onclick = () => dialog.close();
  dialog.onclick = schedule.onclick = event => {
    const modal = event.currentTarget;
    const box = modal.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) modal.close();
  };
  $('#copy-data').onclick = () => copy(fields.map(pair => pair.join(': ')).join('\n'));
  $('#copy').onclick = () => copy(order.number);
  $('#print').onclick = () => window.print();
  window.addEventListener('beforeprint', () => {
    $('#rows').replaceChildren(...view.items.map(row));
    $('#empty').hidden = true;
  });
  window.addEventListener('afterprint', renderTable);
  $('#query').oninput = renderTable;
  $('#reset').onclick = reset;
  demo.onchange = renderStage;
  filters.forEach(button => button.onclick = () => {
    shippingFilter = null;
    filter = button.dataset.filter;
    renderTable();
  });
  renderStage();
  $('#loading').hidden = true;
  $('#page').hidden = false;
}

try {
  const response = await fetch('./materials/order.json');
  if (!response.ok) throw new Error('HTTP ' + response.status);
  order = await response.json();
  setup();
} catch (error) {
  console.error(error);
  $('#loading').innerHTML = 'Не удалось загрузить заявку. <button>Попробовать снова</button>';
  $('#loading button').onclick = () => location.reload();
}
