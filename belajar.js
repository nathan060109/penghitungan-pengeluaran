const form = document.getElementById('expenseForm');
const expenseList = document.getElementById('expenseList');
const totalAmountEl = document.getElementById('totalAmount');
const averagePerDayEl = document.getElementById('averagePerDay');
const remainingBudgetEl = document.getElementById('remainingBudget');
const progressFill = document.getElementById('progressFill');
const budgetMessage = document.getElementById('budgetMessage');
const budgetInput = document.getElementById('budget');
const budgetMonthSelect = document.getElementById('budgetMonth');
const setBudgetBtn = document.getElementById('setBudgetBtn');
const clearBtn = document.getElementById('clearBtn');
const monthlySummaryEl = document.getElementById('monthlySummary');
const toast = document.getElementById('toast');
const monthlyHistoryModal = document.getElementById('monthlyHistoryModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const modalTitle = document.getElementById('modalTitle');
const modalHistoryList = document.getElementById('modalHistoryList');
const modalTotalAmount = document.getElementById('modalTotalAmount');
const modalTransactionCount = document.getElementById('modalTransactionCount');

let expenses = JSON.parse(localStorage.getItem('monthly-expenses') || '[]');
let budgetBase = Number(localStorage.getItem('monthly-budget-base') || localStorage.getItem('monthly-budget') || 5000000);
let budget = Number(localStorage.getItem('monthly-budget') || budgetBase);
let selectedBudgetMonth = localStorage.getItem('selected-budget-month') || getMonthKey();

function getMonthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function getExpenseMonthKey(item) {
  if (item.monthKey) return item.monthKey;
  if (item.date) return item.date.slice(0, 7);
  return selectedBudgetMonth;
}

function getVisibleExpenses() {
  return expenses.filter((item) => getExpenseMonthKey(item) === selectedBudgetMonth);
}

function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}


function saveData() {
  localStorage.setItem('monthly-expenses', JSON.stringify(expenses));
  localStorage.setItem('monthly-budget', String(budget));
  localStorage.setItem('monthly-budget-base', String(budgetBase));
  localStorage.setItem('monthly-reset-month', getMonthKey());
  localStorage.setItem('selected-budget-month', selectedBudgetMonth);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => {
    toast.classList.remove('show');
  }, 2200);
}

function checkMonthlyReset() {
  const currentMonth = getMonthKey();
  const lastMonth = localStorage.getItem('monthly-reset-month');

  if (lastMonth && lastMonth !== currentMonth) {
    expenses = [];
    budget = budgetBase;
    saveData();
    return true;
  }

  return false;
}

function populateBudgetMonths() {
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  budgetMonthSelect.innerHTML = months
    .map((month, index) => {
      const value = `${new Date().getFullYear()}-${String(index + 1).padStart(2, '0')}`;
      return `<option value="${value}" ${value === selectedBudgetMonth ? 'selected' : ''}>${month}</option>`;
    })
    .join('');
}

function renderExpenses() {
  const visibleExpenses = getVisibleExpenses();

  if (visibleExpenses.length === 0) {
    expenseList.innerHTML = '<li class="empty-state">Belum ada pengeluaran untuk bulan ini.</li>';
    return;
  }

  expenseList.innerHTML = '';
  visibleExpenses.forEach((item, index) => {
    const li = document.createElement('li');
    li.className = 'expense-item';
    li.innerHTML = `
      <div class="left">
        <strong>${item.name}</strong>
        <div class="meta">${item.category} • ${item.date}</div>
      </div>
      <div class="left">
        <strong>${formatRupiah(item.amount)}</strong>
        <div class="meta">${item.paymentMethod || 'Tunai'}</div>
      </div>
      <button class="delete-btn" data-index="${index}" title="hapus">✕</button>
    `;
    expenseList.appendChild(li);
  });
}

function updateSummary() {
  const visibleExpenses = getVisibleExpenses();
  const total = visibleExpenses.reduce((sum, item) => sum + Number(item.amount), 0);
  const daysInMonth = new Date().getDate();
  const average = total / Math.max(daysInMonth, 1);
  const remaining = budget - total;

  totalAmountEl.textContent = formatRupiah(total);
  averagePerDayEl.textContent = formatRupiah(average);
  remainingBudgetEl.textContent = formatRupiah(remaining);

  const percent = budget > 0 ? Math.min((total / budget) * 100, 100) : 0;
  progressFill.style.width = `${percent}%`;

  if (budget <= 0) {
    budgetMessage.textContent = 'Budget tidak boleh nol.';
  } else if (remaining < 0) {
    budgetMessage.textContent = 'Pengeluaranmu melebihi budget bulan ini.';
  } else if (percent >= 80) {
    budgetMessage.textContent = 'Budget sudah mendekati batas, hati-hati!';
  } else {
    budgetMessage.textContent = 'Budget masih aman, lanjutkan pengelolaan dengan baik.';
  }
}

function renderMonthlySummary() {
  const year = new Date().getFullYear();
  const monthlyTotals = {};

  expenses.forEach((item) => {
    if (!item.date) return;
    const key = item.date.slice(0, 7);
    if (key.startsWith(String(year))) {
      monthlyTotals[key] = (monthlyTotals[key] || 0) + Number(item.amount);
    }
  });

  const months = Array.from({ length: 12 }, (_, index) => {
    const monthNumber = index + 1;
    const key = `${year}-${String(monthNumber).padStart(2, '0')}`;
    return {
      key,
      label: new Intl.DateTimeFormat('id-ID', { month: 'long' }).format(new Date(year, index)),
      total: monthlyTotals[key] || 0,
    };
  });

  monthlySummaryEl.innerHTML = months
    .map(
      (month) => `
        <div class="month-item ${month.key === selectedBudgetMonth ? 'active' : ''}" data-month-key="${month.key}" style="cursor: pointer;">
          <strong>${month.label}</strong>
          <span>${formatRupiah(month.total)}</span>
        </div>
      `
    )
    .join('');

  // Add click event listeners to month items
  document.querySelectorAll('.month-item').forEach((item) => {
    item.addEventListener('click', () => {
      const monthKey = item.dataset.monthKey;
      showMonthlyHistory(monthKey);
    });
  });
}

function showMonthlyHistory(monthKey) {
  const monthExpenses = expenses.filter((item) => getExpenseMonthKey(item) === monthKey);
  const monthDate = new Date(monthKey + '-01');
  const monthLabel = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(monthDate);
  
  modalTitle.textContent = `Riwayat ${monthLabel}`;
  
  if (monthExpenses.length === 0) {
    modalHistoryList.innerHTML = '<div class="empty-state">Tidak ada pengeluaran untuk bulan ini.</div>';
  } else {
    modalHistoryList.innerHTML = monthExpenses
      .map((item) => `
        <div class="history-item">
          <div class="history-item-left">
            <strong>${item.name}</strong>
            <div class="history-item-meta">${item.category} • ${item.date}</div>
          </div>
          <div class="history-item-right">
            <strong>${formatRupiah(item.amount)}</strong>
            <div class="history-item-method">${item.paymentMethod || 'Tunai'}</div>
          </div>
        </div>
      `)
      .join('');
  }
  
  const total = monthExpenses.reduce((sum, item) => sum + Number(item.amount), 0);
  modalTotalAmount.textContent = formatRupiah(total);
  modalTransactionCount.textContent = monthExpenses.length;
  
  monthlyHistoryModal.classList.add('show');
}

function closeMonthlyHistory() {
  monthlyHistoryModal.classList.remove('show');
}

function render() {
  populateBudgetMonths();
  renderExpenses();
  updateSummary();
  renderMonthlySummary();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const name = document.getElementById('item').value.trim();
  const amount = Number(document.getElementById('amount').value);
  const category = document.getElementById('category').value;
  const paymentMethod = document.getElementById('paymentMethod').value;
  const date = document.getElementById('date').value;

  if (!name || !amount || !category || !paymentMethod || !date) {
    return;
  }

  const monthKey = date.slice(0, 7);
  expenses.unshift({ name, amount, category, paymentMethod, date, monthKey });
  saveData();
  form.reset();
  document.getElementById('date').value = new Date().toISOString().slice(0, 10);
  render();
});

expenseList.addEventListener('click', (event) => {
  if (event.target.classList.contains('delete-btn')) {
    const index = Number(event.target.dataset.index);
    expenses.splice(index, 1);
    saveData();
    render();
  }
});

budgetMonthSelect.addEventListener('change', () => {
  selectedBudgetMonth = budgetMonthSelect.value;
  saveData();
  render();
});

setBudgetBtn.addEventListener('click', () => {
  selectedBudgetMonth = budgetMonthSelect.value;
  budgetBase = Math.max(0, Number(budgetInput.value) || 0);
  budget = budgetBase;
  saveData();
  updateSummary();
  showToast(`Budget untuk ${budgetMonthSelect.options[budgetMonthSelect.selectedIndex].text} disimpan`);
});

clearBtn.addEventListener('click', () => {
  expenses = [];
  saveData();
  render();
});

closeModalBtn.addEventListener('click', closeMonthlyHistory);

monthlyHistoryModal.addEventListener('click', (event) => {
  if (event.target === monthlyHistoryModal) {
    closeMonthlyHistory();
  }
});

budgetInput.value = budget;
budgetMonthSelect.value = selectedBudgetMonth;
document.getElementById('date').value = new Date().toISOString().slice(0, 10);
const wasReset = checkMonthlyReset();
if (wasReset) {
  budgetMessage.textContent = 'Budget telah direset untuk bulan baru.';
  showToast('Budget berhasil direset untuk bulan baru');
}
render();
