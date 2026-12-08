'use strict';

const STORAGE_KEY = 'kakeiboEntries';
const form = document.querySelector('#entry-form');
const entryList = document.querySelector('#entry-list');
const totalAmount = document.querySelector('#total-amount');
const appMessage = document.querySelector('#app-message');
const submitButton = form.querySelector('button[type="submit"]');
const numberFormatter = new Intl.NumberFormat('ja-JP');

let entries = [];
let storageReady = false;

function showMessage(message, isError) {
  appMessage.textContent = message;
  appMessage.className = isError
    ? 'app-message app-message-error'
    : 'app-message app-message-success';
  appMessage.hidden = false;
}

function isEntry(value) {
  return value !== null
    && typeof value === 'object'
    && typeof value.date === 'string'
    && typeof value.item === 'string'
    && (value.type === 'expense' || value.type === 'income')
    && typeof value.amount === 'number'
    && Number.isFinite(value.amount)
    && value.amount >= 0;
}

function loadEntries() {
  const savedEntries = localStorage.getItem(STORAGE_KEY);
  if (savedEntries === null) {
    return [];
  }

  const parsedEntries = JSON.parse(savedEntries);
  if (!Array.isArray(parsedEntries) || !parsedEntries.every(isEntry)) {
    throw new Error('保存データの形式が正しくありません。');
  }

  return parsedEntries;
}

function formatYen(amount) {
  return `${numberFormatter.format(amount)}円`;
}

function renderEntries() {
  entryList.replaceChildren();

  if (entries.length === 0) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 4;
    cell.textContent = '登録されたデータはありません';
    row.append(cell);
    entryList.append(row);
  } else {
    entries.forEach((entry) => {
      const row = document.createElement('tr');
      const values = [
        entry.date,
        entry.item,
        entry.type === 'expense' ? '支出' : '収入',
        formatYen(entry.amount),
      ];

      values.forEach((value) => {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.append(cell);
      });

      entryList.append(row);
    });
  }

  const total = entries.reduce((sum, entry) => {
    return sum + (entry.type === 'income' ? entry.amount : -entry.amount);
  }, 0);
  totalAmount.value = String(total);
  totalAmount.textContent = formatYen(total);
}

form.addEventListener('submit', (event) => {
  event.preventDefault();

  if (!storageReady) {
    showMessage('保存データを読み込めないため、登録できません。', true);
    return;
  }

  const formData = new FormData(form);
  const item = String(formData.get('item')).trim();
  const amount = Number(formData.get('amount'));

  if (item.length === 0 || !Number.isFinite(amount) || amount < 0) {
    showMessage('品目と金額を正しく入力してください。', true);
    return;
  }

  const entry = {
    date: String(formData.get('date')),
    item,
    type: String(formData.get('type')),
    amount,
  };
  if (!isEntry(entry)) {
    showMessage('入力内容を確認してください。', true);
    return;
  }

  const updatedEntries = [...entries, entry];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedEntries));
  } catch (error) {
    console.error('家計簿データを保存できませんでした。', error);
    showMessage('データを保存できませんでした。ブラウザーの保存領域を確認してください。', true);
    return;
  }

  entries = updatedEntries;
  renderEntries();
  form.reset();
  showMessage('データを追加しました。', false);
});

try {
  entries = loadEntries();
  storageReady = true;
  renderEntries();
} catch (error) {
  console.error('家計簿データを読み込めませんでした。', error);
  submitButton.disabled = true;
  showMessage('保存データを読み込めませんでした。データを保護するため登録を停止しています。', true);
  renderEntries();
}
