import {stages, snapshot, filterItems, money, byShippingDate, checkOrder} from './order.js?v=3';
import {icon} from './icons.js?v=3';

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
  $('#friend').src = 'assets/parcel-friend.svg#' + key;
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
  renderHistory(index);
  const waiting = view.total === null;
  $('#shipping').hidden = waiting;
  $('#total-label').textContent = waiting ? 'Стоимость' : key === 'matching' ? 'Предварительно' : 'Сумма по счёту';
  $('#payment').textContent = waiting ? 'Счёт не выставлен' :
    order.paymentStatus === 'unpaid' ? 'Счёт не оплачен' : 'Счёт оплачен';
  $('#amount').textContent = waiting ? 'Уточняем' : money(view.total);
  $('#note').textContent = stage.note;
  const download = $('#download');
  download.hidden = waiting;
  $('#documents').hidden = waiting;
  for (const link of [download, $('#preview')]) {
    if (waiting) link.removeAttribute('href');
    else link.href = './materials/' + order.invoice.filename;
  }
  download.download = order.invoice.filename;
  download.title = 'Учебный счёт № ' + order.invoice.number + '. Не для оплаты';
  filters.forEach(button => {
    const state = button.dataset.filter;
    button.querySelector('span').textContent = state === 'all' ? view.items.length : view[state];
    button.disabled = state !== 'all' && !view[state];
  });
  filters[2].firstChild.textContent = key === 'received' ? 'Ожидают ' : 'В подборе ';
  reset();
}

function renderHistory(index) {
  const steps = Object.values(stages).map((stage, i) => {
    const item = document.createElement('li');
    if (i === index) item.setAttribute('aria-current', 'step');
    const label = document.createElement('small');
    label.textContent = i < index ? 'Пройдено' : i === index ? 'Сейчас' : 'Далее';
    const title = document.createElement('strong');
    title.textContent = stage.label;
    const desc = document.createElement('p');
    desc.textContent = stage.description;
    item.append(label, title, desc);
    return item;
  });
  $('#steps').replaceChildren(...steps);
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
  tr.dataset.id = item.id;
  const client = cell('client', item.clientName.replace(/(\d) м$/u, '$1\u00a0м'));
  const source = document.createElement('span');
  source.className = 'source';
  source.textContent = 'В заявке · № ' + item.id;
  client.prepend(source);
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
  const priced = visible.filter(item => item.lineTotalKopecks != null);
  const total = priced.reduce((sum, item) => sum + item.lineTotalKopecks, 0);
  const title = visible.length === view.items.length ? 'Итого по заявке' : 'В выборке';
  $('#subtotal').textContent = priced.length ? title + '   ' + money(total) : '';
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
  $('#buyer-name').textContent = $('#company').textContent = name;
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
  $('#history').onclick = () => $('#timeline').showModal();
  document.querySelectorAll('dialog').forEach(modal => {
    modal.querySelector('.dialog-title button').onclick = () => modal.close();
    modal.onclick = event => {
      if (event.target !== modal) return;
      const box = modal.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) modal.close();
    };
  });
  $('#copy-data').onclick = () => copy(fields.map(pair => pair.join(': ')).join('\n'));
  $('#copy').onclick = () => copy(order.number);
  $('#print').onclick = () => window.print();
  window.addEventListener('beforeprint', () => {
    $('#rows').replaceChildren(...view.items.map(row));
    $('#empty').hidden = true;
  });
  window.addEventListener('afterprint', renderTable);
  $('#find').onclick = () => {
    const open = $('.tools').classList.toggle('searching');
    $('#find').setAttribute('aria-expanded', open);
    $('#find').setAttribute('aria-label', open ? 'Закрыть поиск' : 'Поиск по товарам');
    $('#find').innerHTML = icon(open ? 'close' : 'search');
    if (open) $('#query').focus();
    else {
      $('#query').value = '';
      renderTable();
    }
  };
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
  $('#payer').disabled = demo.disabled = false;
}

$('#payer').disabled = demo.disabled = true;
try {
  const response = await fetch('./materials/order.json');
  if (!response.ok) throw new Error('HTTP ' + response.status);
  order = await response.json();
  if (!checkOrder(order)) {
    $('#loading').innerHTML = 'Данные заявки и итог не совпадают. <button>Обновить заявку</button>';
    $('#loading button').onclick = () => location.reload();
  } else {
    setup();
  }
} catch (error) {
  console.error(error);
  $('#loading').innerHTML = 'Не удалось загрузить заявку. <button>Попробовать снова</button>';
  $('#loading button').onclick = () => location.reload();
}
