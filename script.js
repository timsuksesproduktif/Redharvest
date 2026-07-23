const STORAGE_KEY = 'redharvest:v1';

const seedData = {
  harvests: [
    {
      id: 'RH-2401',
      location: 'Blok Merah A',
      commodity: 'Cabai Merah Keriting',
      weight: 1280,
      grade: 'A',
      price: 36000,
      status: 'selesai',
      week: 'Sen'
    },
    {
      id: 'RH-2402',
      location: 'Greenhouse 3',
      commodity: 'Tomat Beef',
      weight: 940,
      grade: 'B',
      price: 18500,
      status: 'proses',
      week: 'Sel'
    },
    {
      id: 'RH-2403',
      location: 'Blok Selatan',
      commodity: 'Paprika Merah',
      weight: 620,
      grade: 'A',
      price: 42000,
      status: 'selesai',
      week: 'Rab'
    },
    {
      id: 'RH-2404',
      location: 'Blok Timur',
      commodity: 'Cabai Rawit',
      weight: 760,
      grade: 'C',
      price: 31000,
      status: 'tertahan',
      week: 'Kam'
    },
    {
      id: 'RH-2405',
      location: 'Blok Merah B',
      commodity: 'Cabai Merah Besar',
      weight: 1510,
      grade: 'A',
      price: 34500,
      status: 'selesai',
      week: 'Jum'
    }
  ],
  tasks: [
    { id: 'T-01', title: 'Kalibrasi timbangan digital', due: 'Hari ini 09:00', priority: true, done: false },
    { id: 'T-02', title: 'Sortir ulang batch RH-2404', due: 'Hari ini 13:30', priority: true, done: false },
    { id: 'T-03', title: 'Konfirmasi armada pendingin', due: 'Besok 07:00', priority: false, done: true },
    { id: 'T-04', title: 'Update harga kontrak mitra', due: 'Besok 16:00', priority: false, done: false }
  ],
  inventory: [
    { name: 'Gudang Utama', capacity: 6000, used: 3760, note: 'Suhu 8°C stabil' },
    { name: 'Cold Storage', capacity: 3500, used: 2130, note: 'Butuh inspeksi filter' },
    { name: 'Dock Distribusi', capacity: 2200, used: 980, note: '2 armada siap kirim' }
  ]
};

const els = {
  totalHarvest: document.querySelector('#totalHarvest'),
  harvestTrend: document.querySelector('#harvestTrend'),
  totalRevenue: document.querySelector('#totalRevenue'),
  activeStock: document.querySelector('#activeStock'),
  priorityTasks: document.querySelector('#priorityTasks'),
  gradeList: document.querySelector('#gradeList'),
  harvestTableBody: document.querySelector('#harvestTableBody'),
  harvestForm: document.querySelector('#harvestForm'),
  editingId: document.querySelector('#editingId'),
  locationInput: document.querySelector('#locationInput'),
  commodityInput: document.querySelector('#commodityInput'),
  weightInput: document.querySelector('#weightInput'),
  gradeInput: document.querySelector('#gradeInput'),
  priceInput: document.querySelector('#priceInput'),
  harvestStatusInput: document.querySelector('#harvestStatusInput'),
  submitHarvestButton: document.querySelector('#submitHarvestButton'),
  cancelEditButton: document.querySelector('#cancelEditButton'),
  searchInput: document.querySelector('#searchInput'),
  statusFilter: document.querySelector('#statusFilter'),
  harvestChart: document.querySelector('#harvestChart'),
  bestWeekBadge: document.querySelector('#bestWeekBadge'),
  inventoryList: document.querySelector('#inventoryList'),
  taskList: document.querySelector('#taskList'),
  addTaskButton: document.querySelector('#addTaskButton'),
  exportButton: document.querySelector('#exportButton'),
  resetDataButton: document.querySelector('#resetDataButton'),
  lastSaved: document.querySelector('#lastSaved'),
  currentMode: document.querySelector('#currentMode'),
  appStatus: document.querySelector('#appStatus'),
  insightGrid: document.querySelector('#insightGrid'),
  toast: document.querySelector('#toast')
};

let state = loadState();
let toastTimer;

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return clone(seedData);
    const parsed = JSON.parse(raw);
    return {
      harvests: Array.isArray(parsed.harvests) ? parsed.harvests : clone(seedData.harvests),
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : clone(seedData.tasks),
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : clone(seedData.inventory)
    };
  } catch (error) {
    console.warn('LocalStorage rusak, memakai data demo.', error);
    return clone(seedData);
  }
}

function saveState(message = 'Data tersimpan') {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  const timestamp = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).format(new Date());
  els.lastSaved.textContent = `Disimpan ${timestamp}`;
  showToast(message);
}

function formatNumber(value) {
  return new Intl.NumberFormat('id-ID').format(Math.round(Number(value) || 0));
}

function formatCurrency(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(Math.round(Number(value) || 0));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function createBatchId() {
  const number = state.harvests.reduce((max, item) => {
    const candidate = Number(String(item.id).replace(/\D/g, '')) || 0;
    return Math.max(max, candidate);
  }, 2400) + 1;
  return `RH-${number}`;
}

function statusLabel(status) {
  return {
    selesai: 'Selesai',
    proses: 'Proses',
    tertahan: 'Tertahan'
  }[status] || 'Proses';
}

function calculateStats() {
  const totalWeight = state.harvests.reduce((sum, item) => sum + Number(item.weight || 0), 0);
  const completed = state.harvests.filter((item) => item.status === 'selesai');
  const revenue = completed.reduce((sum, item) => sum + Number(item.weight || 0) * Number(item.price || 0), 0);
  const activeStock = state.inventory.reduce((sum, item) => sum + Number(item.used || 0), 0);
  const priorityTasks = state.tasks.filter((task) => task.priority && !task.done).length;
  return { totalWeight, revenue, activeStock, priorityTasks, completedCount: completed.length };
}

function renderMetrics() {
  const stats = calculateStats();
  els.totalHarvest.textContent = `${formatNumber(stats.totalWeight)} kg`;
  els.totalRevenue.textContent = formatCurrency(stats.revenue);
  els.activeStock.textContent = `${formatNumber(stats.activeStock)} kg`;
  els.priorityTasks.textContent = String(stats.priorityTasks);

  const avg = state.harvests.length ? stats.totalWeight / state.harvests.length : 0;
  els.harvestTrend.textContent = `Rata-rata ${formatNumber(avg)} kg per batch`;
  els.currentMode.textContent = stats.priorityTasks > 1 ? 'Prioritas' : 'Stabil';
}

function renderGradeComposition() {
  const totalWeight = state.harvests.reduce((sum, item) => sum + Number(item.weight || 0), 0) || 1;
  const grades = ['A', 'B', 'C'].map((grade) => {
    const weight = state.harvests
      .filter((item) => item.grade === grade)
      .reduce((sum, item) => sum + Number(item.weight || 0), 0);
    return { grade, weight, percent: Math.round((weight / totalWeight) * 100) };
  });

  els.gradeList.innerHTML = grades
    .map(
      (item) => `
        <div class="grade-item">
          <div class="grade-item-header">
            <strong>Grade ${item.grade}</strong>
            <span>${formatNumber(item.weight)} kg · ${item.percent}%</span>
          </div>
          <div class="progress" aria-hidden="true"><span style="width:${item.percent}%"></span></div>
        </div>
      `
    )
    .join('');
}

function filteredHarvests() {
  const query = els.searchInput.value.trim().toLowerCase();
  const status = els.statusFilter.value;
  return state.harvests.filter((item) => {
    const matchesQuery = [item.location, item.commodity, item.id]
      .join(' ')
      .toLowerCase()
      .includes(query);
    const matchesStatus = status === 'all' || item.status === status;
    return matchesQuery && matchesStatus;
  });
}

function renderHarvestTable() {
  const rows = filteredHarvests();
  if (!rows.length) {
    els.harvestTableBody.innerHTML = `
      <tr>
        <td colspan="8">Tidak ada data yang cocok dengan filter.</td>
      </tr>
    `;
    return;
  }

  els.harvestTableBody.innerHTML = rows
    .map(
      (item) => `
        <tr>
          <td><strong>${escapeHtml(item.id)}</strong></td>
          <td>${escapeHtml(item.location)}</td>
          <td>${escapeHtml(item.commodity)}</td>
          <td>${formatNumber(item.weight)} kg</td>
          <td>Grade ${escapeHtml(item.grade)}</td>
          <td><span class="status-pill status-${escapeHtml(item.status)}">${statusLabel(item.status)}</span></td>
          <td>${formatCurrency(Number(item.weight) * Number(item.price))}</td>
          <td>
            <div class="row-actions">
              <button class="icon-button" type="button" data-action="edit" data-id="${escapeHtml(item.id)}" aria-label="Edit ${escapeHtml(item.id)}">✎</button>
              <button class="icon-button" type="button" data-action="delete" data-id="${escapeHtml(item.id)}" aria-label="Hapus ${escapeHtml(item.id)}">×</button>
            </div>
          </td>
        </tr>
      `
    )
    .join('');
}

function renderInventory() {
  els.inventoryList.innerHTML = state.inventory
    .map((item) => {
      const percent = Math.min(100, Math.round((Number(item.used || 0) / Number(item.capacity || 1)) * 100));
      return `
        <div class="inventory-item">
          <div class="inventory-item-header">
            <strong>${escapeHtml(item.name)}</strong>
            <span>${percent}%</span>
          </div>
          <p>${formatNumber(item.used)} dari ${formatNumber(item.capacity)} kg · ${escapeHtml(item.note)}</p>
          <div class="progress" aria-hidden="true"><span style="width:${percent}%"></span></div>
        </div>
      `;
    })
    .join('');
}

function renderTasks() {
  els.taskList.innerHTML = state.tasks
    .map(
      (task) => `
        <label class="task-item ${task.done ? 'done' : ''}">
          <input type="checkbox" data-task-id="${escapeHtml(task.id)}" ${task.done ? 'checked' : ''} />
          <span class="task-copy">
            <strong>${escapeHtml(task.title)}</strong>
            <small>${escapeHtml(task.due)}${task.priority ? ' · Prioritas' : ''}</small>
          </span>
          <button class="icon-button" type="button" data-remove-task="${escapeHtml(task.id)}" aria-label="Hapus tugas">×</button>
        </label>
      `
    )
    .join('');
}

function drawChart() {
  const canvas = els.harvestChart;
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.max(640, Math.floor(rect.width * dpr));
  canvas.height = Math.max(260, Math.floor(320 * dpr));
  ctx.scale(dpr, dpr);

  const width = canvas.width / dpr;
  const height = canvas.height / dpr;
  const padding = 42;
  const weeks = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  const values = weeks.map((week) =>
    state.harvests.filter((item) => item.week === week).reduce((sum, item) => sum + Number(item.weight || 0), 0)
  );
  const max = Math.max(...values, 1000);
  const chartHeight = height - padding * 1.8;
  const barWidth = Math.max(26, (width - padding * 2) / weeks.length - 16);

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.fillRect(0, 0, width, height);

  for (let i = 0; i < 4; i += 1) {
    const y = padding + (chartHeight / 3) * i;
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(width - padding, y);
    ctx.stroke();
  }

  values.forEach((value, index) => {
    const barHeight = (value / max) * chartHeight;
    const x = padding + index * (barWidth + 16) + 6;
    const y = padding + chartHeight - barHeight;
    const gradient = ctx.createLinearGradient(0, y, 0, y + barHeight);
    gradient.addColorStop(0, '#f97316');
    gradient.addColorStop(1, '#dc2626');
    ctx.fillStyle = gradient;
    roundRect(ctx, x, y, barWidth, barHeight, 12);
    ctx.fill();

    ctx.fillStyle = '#fff8f0';
    ctx.font = '700 12px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(formatNumber(value), x + barWidth / 2, Math.max(22, y - 10));

    ctx.fillStyle = '#c8aaa1';
    ctx.font = '700 12px system-ui';
    ctx.fillText(weeks[index], x + barWidth / 2, height - 18);
  });

  const bestIndex = values.indexOf(Math.max(...values));
  els.bestWeekBadge.textContent = `Terbaik: ${weeks[bestIndex]} (${formatNumber(values[bestIndex])} kg)`;
}

function roundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, Math.abs(height) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function renderInsights() {
  const stats = calculateStats();
  const delayed = state.harvests.filter((item) => item.status === 'tertahan');
  const fullInventory = state.inventory.filter((item) => item.used / item.capacity > 0.75);
  const gradeAWeight = state.harvests
    .filter((item) => item.grade === 'A')
    .reduce((sum, item) => sum + Number(item.weight || 0), 0);
  const gradeARatio = stats.totalWeight ? Math.round((gradeAWeight / stats.totalWeight) * 100) : 0;

  const insights = [
    {
      title: delayed.length ? 'Batch tertahan perlu audit' : 'Alur panen lancar',
      body: delayed.length
        ? `${delayed.length} batch tertahan. Prioritaskan sortir dan update status sebelum distribusi.`
        : 'Tidak ada batch tertahan. Pertahankan SLA sortasi dan pengemasan.'
    },
    {
      title: fullInventory.length ? 'Kapasitas gudang mendekati penuh' : 'Kapasitas gudang aman',
      body: fullInventory.length
        ? `${fullInventory.map((item) => item.name).join(', ')} melewati 75% kapasitas.`
        : 'Seluruh gudang masih di bawah ambang 75% kapasitas.'
    },
    {
      title: `Grade A ${gradeARatio}%`,
      body: gradeARatio >= 55
        ? 'Komposisi premium kuat. Negosiasikan harga kontrak lebih tinggi.'
        : 'Tingkatkan kontrol nutrisi dan sortasi untuk menaikkan porsi grade A.'
    }
  ];

  els.insightGrid.innerHTML = insights
    .map(
      (item) => `
        <article class="insight-card">
          <strong>${escapeHtml(item.title)}</strong>
          <p>${escapeHtml(item.body)}</p>
        </article>
      `
    )
    .join('');
}

function renderAll() {
  renderMetrics();
  renderGradeComposition();
  renderHarvestTable();
  renderInventory();
  renderTasks();
  renderInsights();
  drawChart();
}

function handleHarvestSubmit(event) {
  event.preventDefault();
  const formData = {
    location: els.locationInput.value.trim(),
    commodity: els.commodityInput.value.trim(),
    weight: Number(els.weightInput.value),
    grade: els.gradeInput.value,
    price: Number(els.priceInput.value),
    status: els.harvestStatusInput.value,
    week: new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(new Date()).slice(0, 3)
  };

  if (!formData.location || !formData.commodity || formData.weight <= 0 || formData.price <= 0) {
    showToast('Lengkapi data panen dengan benar.');
    return;
  }

  const editingId = els.editingId.value;
  if (editingId) {
    state.harvests = state.harvests.map((item) => (item.id === editingId ? { ...item, ...formData } : item));
    saveState(`Batch ${editingId} diperbarui`);
  } else {
    state.harvests.unshift({ id: createBatchId(), ...formData });
    saveState('Batch panen baru ditambahkan');
  }

  clearForm();
  renderAll();
}

function clearForm() {
  els.harvestForm.reset();
  els.editingId.value = '';
  els.submitHarvestButton.textContent = 'Tambah Batch';
  els.cancelEditButton.classList.add('hidden');
  els.locationInput.focus({ preventScroll: true });
}

function editHarvest(id) {
  const item = state.harvests.find((entry) => entry.id === id);
  if (!item) return;
  els.editingId.value = item.id;
  els.locationInput.value = item.location;
  els.commodityInput.value = item.commodity;
  els.weightInput.value = item.weight;
  els.gradeInput.value = item.grade;
  els.priceInput.value = item.price;
  els.harvestStatusInput.value = item.status;
  els.submitHarvestButton.textContent = 'Simpan Perubahan';
  els.cancelEditButton.classList.remove('hidden');
  els.locationInput.focus();
}

function deleteHarvest(id) {
  const item = state.harvests.find((entry) => entry.id === id);
  if (!item) return;
  const confirmed = window.confirm(`Hapus batch ${id} dari ${item.location}?`);
  if (!confirmed) return;
  state.harvests = state.harvests.filter((entry) => entry.id !== id);
  saveState(`Batch ${id} dihapus`);
  renderAll();
}

function addTask() {
  const title = window.prompt('Nama tugas baru:');
  if (!title || !title.trim()) return;
  const due = window.prompt('Deadline tugas:', 'Hari ini 17:00') || 'Hari ini';
  state.tasks.unshift({
    id: `T-${Date.now()}`,
    title: title.trim(),
    due: due.trim(),
    priority: true,
    done: false
  });
  saveState('Tugas baru ditambahkan');
  renderAll();
}

function exportData() {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'RED HARVEST',
    ...state
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `redharvest-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  showToast('Export JSON berhasil dibuat');
}

function resetData() {
  const confirmed = window.confirm('Reset semua data ke contoh demo RED HARVEST?');
  if (!confirmed) return;
  state = clone(seedData);
  saveState('Data demo berhasil di-reset');
  clearForm();
  renderAll();
}

function showToast(message) {
  clearTimeout(toastTimer);
  els.toast.textContent = message;
  els.toast.classList.add('show');
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2600);
}

function attachEvents() {
  els.harvestForm.addEventListener('submit', handleHarvestSubmit);
  els.cancelEditButton.addEventListener('click', clearForm);
  els.searchInput.addEventListener('input', renderHarvestTable);
  els.statusFilter.addEventListener('change', renderHarvestTable);
  els.exportButton.addEventListener('click', exportData);
  els.resetDataButton.addEventListener('click', resetData);
  els.addTaskButton.addEventListener('click', addTask);

  els.harvestTableBody.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const { action, id } = button.dataset;
    if (action === 'edit') editHarvest(id);
    if (action === 'delete') deleteHarvest(id);
  });

  els.taskList.addEventListener('change', (event) => {
    const checkbox = event.target.closest('input[data-task-id]');
    if (!checkbox) return;
    state.tasks = state.tasks.map((task) =>
      task.id === checkbox.dataset.taskId ? { ...task, done: checkbox.checked } : task
    );
    saveState('Status tugas diperbarui');
    renderAll();
  });

  els.taskList.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-remove-task]');
    if (!button) return;
    state.tasks = state.tasks.filter((task) => task.id !== button.dataset.removeTask);
    saveState('Tugas dihapus');
    renderAll();
  });

  window.addEventListener('resize', () => window.requestAnimationFrame(drawChart));

  document.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', () => {
      document.querySelectorAll('.nav-link').forEach((item) => item.classList.remove('active'));
      link.classList.add('active');
    });
  });
}

function boot() {
  try {
    attachEvents();
    renderAll();
    els.appStatus.textContent = 'App OK';
    showToast('RED HARVEST siap digunakan');
  } catch (error) {
    console.error(error);
    els.appStatus.textContent = 'Perlu Debug';
    els.appStatus.classList.remove('success');
    showToast('Terjadi error saat memuat aplikasi. Cek console.');
  }
}

boot();
