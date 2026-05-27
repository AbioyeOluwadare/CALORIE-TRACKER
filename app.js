/* ===================================
   CalorieFlow — Application Logic
   =================================== */

(function () {
  'use strict';

  // ---- Constants ----
  const STORAGE_KEY = 'calorieflow_data';
  const SETTINGS_KEY = 'calorieflow_settings';
  const MEALS = ['breakfast', 'lunch', 'dinner', 'snacks'];
  const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // ---- State ----
  let currentDate = getTodayString();
  let settings = loadSettings();

  // ---- DOM References ----
  const $ = (id) => document.getElementById(id);
  const $$ = (sel) => document.querySelectorAll(sel);

  const domRefs = {
    dateText: $('date-text'),
    dateSub: $('date-sub'),
    btnPrevDay: $('btn-prev-day'),
    btnNextDay: $('btn-next-day'),
    dateDisplay: $('date-display'),
    ringProgress: $('ring-progress'),
    ringCalories: $('ring-calories'),
    ringRemaining: $('ring-remaining'),
    macroProteinVal: $('macro-protein-val'),
    macroCarbsVal: $('macro-carbs-val'),
    macroFatVal: $('macro-fat-val'),
    macroProteinBar: $('macro-protein-bar'),
    macroCarbsBar: $('macro-carbs-bar'),
    macroFatBar: $('macro-fat-bar'),
    weeklyChart: $('weekly-chart'),
    // Meal calories
    mealBreakfastCal: $('meal-breakfast-cal'),
    mealLunchCal: $('meal-lunch-cal'),
    mealDinnerCal: $('meal-dinner-cal'),
    mealSnacksCal: $('meal-snacks-cal'),
    // Meal entries containers
    entriesBreakfast: $('entries-breakfast'),
    entriesLunch: $('entries-lunch'),
    entriesDinner: $('entries-dinner'),
    entriesSnacks: $('entries-snacks'),
    // Modals
    modalAddFood: $('modal-add-food'),
    modalSettings: $('modal-settings'),
    formAddFood: $('form-add-food'),
    formSettings: $('form-settings'),
    inputMealType: $('input-meal-type'),
    inputFoodName: $('input-food-name'),
    inputCalories: $('input-calories'),
    inputServing: $('input-serving'),
    inputProtein: $('input-protein'),
    inputCarbs: $('input-carbs'),
    inputFat: $('input-fat'),
    inputCalorieGoal: $('input-calorie-goal'),
    inputProteinGoal: $('input-protein-goal'),
    inputCarbsGoal: $('input-carbs-goal'),
    inputFatGoal: $('input-fat-goal'),
    btnSettings: $('btn-settings'),
    btnCloseAdd: $('btn-close-add'),
    btnCloseSettings: $('btn-close-settings'),
    btnClearToday: $('btn-clear-today'),
    btnClearAll: $('btn-clear-all'),
    presetsRow: $('presets-row'),
  };

  // ---- Utility Functions ----

  function getTodayString() {
    return formatDateKey(new Date());
  }

  function formatDateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function parseDateKey(key) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function formatDisplayDate(dateKey) {
    const date = parseDateKey(dateKey);
    return `${MONTH_NAMES[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
  }

  function getRelativeDay(dateKey) {
    const today = getTodayString();
    if (dateKey === today) return 'Today';
    const todayDate = parseDateKey(today);
    const targetDate = parseDateKey(dateKey);
    const diff = Math.round((targetDate - todayDate) / (1000 * 60 * 60 * 24));
    if (diff === -1) return 'Yesterday';
    if (diff === 1) return 'Tomorrow';
    return DAY_NAMES[targetDate.getDay()] + ', ' + MONTH_NAMES[targetDate.getMonth()].slice(0, 3) + ' ' + targetDate.getDate();
  }

  function shiftDate(dateKey, days) {
    const date = parseDateKey(dateKey);
    date.setDate(date.getDate() + days);
    return formatDateKey(date);
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  // ---- Data Layer (localStorage) ----

  function loadAllData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveAllData(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  function getDayData(dateKey) {
    const all = loadAllData();
    if (!all[dateKey]) {
      all[dateKey] = { breakfast: [], lunch: [], dinner: [], snacks: [] };
    }
    return all[dateKey];
  }

  function saveDayData(dateKey, dayData) {
    const all = loadAllData();
    all[dateKey] = dayData;
    saveAllData(all);
  }

  function addEntry(dateKey, meal, entry) {
    const dayData = getDayData(dateKey);
    dayData[meal].push(entry);
    saveDayData(dateKey, dayData);
  }

  function removeEntry(dateKey, meal, entryId) {
    const dayData = getDayData(dateKey);
    dayData[meal] = dayData[meal].filter(e => e.id !== entryId);
    saveDayData(dateKey, dayData);
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      const s = raw ? JSON.parse(raw) : {};
      return {
        calorieGoal: s.calorieGoal || 2000,
        proteinGoal: s.proteinGoal || 150,
        carbsGoal: s.carbsGoal || 250,
        fatGoal: s.fatGoal || 65,
      };
    } catch {
      return { calorieGoal: 2000, proteinGoal: 150, carbsGoal: 250, fatGoal: 65 };
    }
  }

  function saveSettings(s) {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
    settings = s;
  }

  // ---- Rendering ----

  function renderAll() {
    renderDateNav();
    renderDaySummary();
    renderMeals();
    renderWeeklyChart();
  }

  function renderDateNav() {
    domRefs.dateText.textContent = getRelativeDay(currentDate);
    domRefs.dateSub.textContent = formatDisplayDate(currentDate);

    // Disable next day if it's in the future beyond today
    const today = getTodayString();
    domRefs.btnNextDay.disabled = currentDate >= today;
    domRefs.btnNextDay.style.opacity = currentDate >= today ? '0.3' : '1';
  }

  function renderDaySummary() {
    const dayData = getDayData(currentDate);
    let totalCal = 0, totalProtein = 0, totalCarbs = 0, totalFat = 0;

    MEALS.forEach(meal => {
      (dayData[meal] || []).forEach(entry => {
        totalCal += entry.calories || 0;
        totalProtein += entry.protein || 0;
        totalCarbs += entry.carbs || 0;
        totalFat += entry.fat || 0;
      });
    });

    // Animate calorie number
    animateNumber(domRefs.ringCalories, totalCal);

    // Ring progress
    const circumference = 2 * Math.PI * 88; // ~553
    const progress = Math.min(totalCal / settings.calorieGoal, 1.15);
    const offset = circumference - (progress * circumference);
    domRefs.ringProgress.style.strokeDashoffset = Math.max(offset, 0);

    // Over budget styling
    if (totalCal > settings.calorieGoal) {
      domRefs.ringProgress.setAttribute('stroke', 'url(#ringGradientOver)');
      domRefs.ringRemaining.textContent = `${totalCal - settings.calorieGoal} over`;
      domRefs.ringRemaining.classList.add('over-budget');
    } else {
      domRefs.ringProgress.setAttribute('stroke', 'url(#ringGradient)');
      domRefs.ringRemaining.textContent = `${settings.calorieGoal - totalCal} left`;
      domRefs.ringRemaining.classList.remove('over-budget');
    }

    // Macros
    domRefs.macroProteinVal.textContent = `${Math.round(totalProtein)}g`;
    domRefs.macroCarbsVal.textContent = `${Math.round(totalCarbs)}g`;
    domRefs.macroFatVal.textContent = `${Math.round(totalFat)}g`;

    const proteinPct = Math.min((totalProtein / settings.proteinGoal) * 100, 100);
    const carbsPct = Math.min((totalCarbs / settings.carbsGoal) * 100, 100);
    const fatPct = Math.min((totalFat / settings.fatGoal) * 100, 100);

    domRefs.macroProteinBar.style.width = `${proteinPct}%`;
    domRefs.macroCarbsBar.style.width = `${carbsPct}%`;
    domRefs.macroFatBar.style.width = `${fatPct}%`;
  }

  function renderMeals() {
    const dayData = getDayData(currentDate);

    MEALS.forEach(meal => {
      const entries = dayData[meal] || [];
      const container = domRefs[`entries${capitalize(meal)}`];
      const calLabel = domRefs[`meal${capitalize(meal)}Cal`];

      const totalCal = entries.reduce((sum, e) => sum + (e.calories || 0), 0);
      calLabel.textContent = `${totalCal} kcal`;

      container.innerHTML = '';

      if (entries.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'empty-state';
        empty.textContent = 'No entries yet';
        container.appendChild(empty);
        return;
      }

      entries.forEach((entry, idx) => {
        const el = createEntryElement(entry, meal, idx);
        container.appendChild(el);
      });
    });
  }

  function createEntryElement(entry, meal, idx) {
    const div = document.createElement('div');
    div.className = 'food-entry';
    div.style.animationDelay = `${idx * 50}ms`;

    div.innerHTML = `
      <div class="food-entry-left">
        <span class="food-name">${escapeHtml(entry.name)}</span>
        <div class="food-macros">
          ${entry.protein ? `<span><span class="macro-dot protein"></span>${Math.round(entry.protein)}g P</span>` : ''}
          ${entry.carbs ? `<span><span class="macro-dot carbs"></span>${Math.round(entry.carbs)}g C</span>` : ''}
          ${entry.fat ? `<span><span class="macro-dot fat"></span>${Math.round(entry.fat)}g F</span>` : ''}
        </div>
      </div>
      <div class="food-entry-right">
        <span class="food-cal">${entry.calories} kcal</span>
        <button class="btn-delete-entry" aria-label="Delete entry" data-id="${entry.id}" data-meal="${meal}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
          </svg>
        </button>
      </div>
    `;

    // Delete handler
    div.querySelector('.btn-delete-entry').addEventListener('click', (e) => {
      e.stopPropagation();
      const id = e.currentTarget.dataset.id;
      const mealType = e.currentTarget.dataset.meal;

      // Animate out
      div.style.transition = 'all 300ms ease';
      div.style.opacity = '0';
      div.style.transform = 'translateX(20px)';

      setTimeout(() => {
        removeEntry(currentDate, mealType, id);
        renderAll();
        showToast('Entry removed');
      }, 250);
    });

    return div;
  }

  function renderWeeklyChart() {
    const today = getTodayString();
    const todayDate = parseDateKey(today);
    const dayOfWeek = todayDate.getDay(); // 0=Sun

    domRefs.weeklyChart.innerHTML = '';

    // Build array for the current week (Sun-Sat)
    const weekDays = [];
    for (let i = 0; i < 7; i++) {
      const offset = i - dayOfWeek;
      const dateKey = shiftDate(today, offset);
      const date = parseDateKey(dateKey);
      weekDays.push({
        dateKey,
        dayName: DAY_NAMES[date.getDay()],
        isToday: dateKey === today,
        isFuture: dateKey > today,
      });
    }

    // Get max cal for scaling
    let maxCal = settings.calorieGoal;
    weekDays.forEach(day => {
      const total = getDayTotal(day.dateKey);
      if (total > maxCal) maxCal = total;
    });

    weekDays.forEach(day => {
      const total = getDayTotal(day.dateKey);
      const pct = day.isFuture ? 0 : Math.max((total / maxCal) * 100, 2);
      const isOver = total > settings.calorieGoal;

      const wrapper = document.createElement('div');
      wrapper.className = 'weekly-bar-wrapper';

      wrapper.innerHTML = `
        <span class="weekly-bar-cal">${day.isFuture ? '—' : total}</span>
        <div class="weekly-bar ${day.isToday ? 'today' : ''} ${isOver ? 'over' : ''}" style="height: ${pct}%;"></div>
        <span class="weekly-bar-day ${day.isToday ? 'today' : ''}">${day.dayName}</span>
      `;

      domRefs.weeklyChart.appendChild(wrapper);
    });
  }

  function getDayTotal(dateKey) {
    const dayData = getDayData(dateKey);
    let total = 0;
    MEALS.forEach(meal => {
      (dayData[meal] || []).forEach(entry => {
        total += entry.calories || 0;
      });
    });
    return total;
  }

  // ---- Helpers ----

  function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function animateNumber(el, target) {
    const current = parseInt(el.textContent) || 0;
    if (current === target) return;

    const duration = 500;
    const start = performance.now();

    function tick(now) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(current + (target - current) * eased);
      el.textContent = value;

      if (progress < 1) {
        requestAnimationFrame(tick);
      }
    }

    requestAnimationFrame(tick);
  }

  // ---- Modal Logic ----

  function openModal(modalEl) {
    modalEl.classList.add('active');
    document.body.style.overflow = 'hidden';
    // Focus first input
    setTimeout(() => {
      const firstInput = modalEl.querySelector('input:not([type=hidden])');
      if (firstInput) firstInput.focus();
    }, 300);
  }

  function closeModal(modalEl) {
    modalEl.classList.remove('active');
    document.body.style.overflow = '';
  }

  function openAddFoodModal(mealType) {
    domRefs.inputMealType.value = mealType;
    domRefs.formAddFood.reset();
    domRefs.inputServing.value = '1';
    openModal(domRefs.modalAddFood);
  }

  function openSettingsModal() {
    domRefs.inputCalorieGoal.value = settings.calorieGoal;
    domRefs.inputProteinGoal.value = settings.proteinGoal;
    domRefs.inputCarbsGoal.value = settings.carbsGoal;
    domRefs.inputFatGoal.value = settings.fatGoal;
    openModal(domRefs.modalSettings);
  }

  // ---- Toast ----

  function showToast(message) {
    // Remove existing toast
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);

    requestAnimationFrame(() => {
      toast.classList.add('show');
    });

    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 400);
    }, 2000);
  }

  // ---- Confetti ----

  function fireConfetti() {
    const container = document.createElement('div');
    container.className = 'confetti-container';
    document.body.appendChild(container);

    const colors = ['#A78BFA', '#EC4899', '#60A5FA', '#34D399', '#FBBF24', '#F87171'];

    for (let i = 0; i < 50; i++) {
      const piece = document.createElement('div');
      piece.className = 'confetti-piece';
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
      piece.style.animationDelay = `${Math.random() * 500}ms`;
      piece.style.animationDuration = `${2000 + Math.random() * 1500}ms`;
      piece.style.width = `${6 + Math.random() * 6}px`;
      piece.style.height = `${6 + Math.random() * 6}px`;
      container.appendChild(piece);
    }

    setTimeout(() => container.remove(), 4000);
  }

  // ---- Event Handlers ----

  // Date navigation
  domRefs.btnPrevDay.addEventListener('click', () => {
    currentDate = shiftDate(currentDate, -1);
    renderAll();
  });

  domRefs.btnNextDay.addEventListener('click', () => {
    const today = getTodayString();
    if (currentDate < today) {
      currentDate = shiftDate(currentDate, 1);
      renderAll();
    }
  });

  // Go to today on date display click
  domRefs.dateDisplay.addEventListener('click', () => {
    currentDate = getTodayString();
    renderAll();
  });

  // Add food buttons
  $$('.btn-add-food').forEach(btn => {
    btn.addEventListener('click', () => {
      openAddFoodModal(btn.dataset.meal);
    });
  });

  // Quick presets
  domRefs.presetsRow.addEventListener('click', (e) => {
    const chip = e.target.closest('.preset-chip');
    if (!chip) return;

    domRefs.inputFoodName.value = chip.dataset.name;
    domRefs.inputCalories.value = chip.dataset.cal;
    domRefs.inputProtein.value = chip.dataset.protein;
    domRefs.inputCarbs.value = chip.dataset.carbs;
    domRefs.inputFat.value = chip.dataset.fat;
    domRefs.inputServing.value = '1';
  });

  // Add food form submission
  domRefs.formAddFood.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = domRefs.inputFoodName.value.trim();
    const cal = parseFloat(domRefs.inputCalories.value) || 0;
    const servings = parseFloat(domRefs.inputServing.value) || 1;
    const protein = parseFloat(domRefs.inputProtein.value) || 0;
    const carbs = parseFloat(domRefs.inputCarbs.value) || 0;
    const fat = parseFloat(domRefs.inputFat.value) || 0;
    const meal = domRefs.inputMealType.value;

    if (!name) {
      domRefs.inputFoodName.focus();
      return;
    }

    if (cal <= 0) {
      domRefs.inputCalories.focus();
      return;
    }

    const entry = {
      id: generateId(),
      name: name,
      calories: Math.round(cal * servings),
      protein: Math.round(protein * servings * 10) / 10,
      carbs: Math.round(carbs * servings * 10) / 10,
      fat: Math.round(fat * servings * 10) / 10,
      timestamp: Date.now(),
    };

    addEntry(currentDate, meal, entry);
    closeModal(domRefs.modalAddFood);
    renderAll();
    showToast(`${entry.name} added ✓`);

    // Check if goal just reached
    const totalAfter = getDayTotal(currentDate);
    const totalBefore = totalAfter - entry.calories;
    if (totalBefore < settings.calorieGoal && totalAfter >= settings.calorieGoal) {
      setTimeout(() => fireConfetti(), 300);
    }
  });

  // Settings
  domRefs.btnSettings.addEventListener('click', openSettingsModal);

  domRefs.formSettings.addEventListener('submit', (e) => {
    e.preventDefault();

    const newSettings = {
      calorieGoal: parseInt(domRefs.inputCalorieGoal.value) || 2000,
      proteinGoal: parseInt(domRefs.inputProteinGoal.value) || 150,
      carbsGoal: parseInt(domRefs.inputCarbsGoal.value) || 250,
      fatGoal: parseInt(domRefs.inputFatGoal.value) || 65,
    };

    saveSettings(newSettings);
    closeModal(domRefs.modalSettings);
    renderAll();
    showToast('Settings saved ✓');
  });

  // Close modals
  domRefs.btnCloseAdd.addEventListener('click', () => closeModal(domRefs.modalAddFood));
  domRefs.btnCloseSettings.addEventListener('click', () => closeModal(domRefs.modalSettings));

  // Close modal on overlay click
  [domRefs.modalAddFood, domRefs.modalSettings].forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal(modal);
    });
  });

  // Escape key closes modals
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (domRefs.modalAddFood.classList.contains('active')) closeModal(domRefs.modalAddFood);
      if (domRefs.modalSettings.classList.contains('active')) closeModal(domRefs.modalSettings);
    }
  });

  // Clear data
  domRefs.btnClearToday.addEventListener('click', () => {
    if (confirm('Clear all entries for today?')) {
      const all = loadAllData();
      delete all[currentDate];
      saveAllData(all);
      closeModal(domRefs.modalSettings);
      renderAll();
      showToast('Today\'s data cleared');
    }
  });

  domRefs.btnClearAll.addEventListener('click', () => {
    if (confirm('Clear ALL data? This cannot be undone.')) {
      localStorage.removeItem(STORAGE_KEY);
      closeModal(domRefs.modalSettings);
      renderAll();
      showToast('All data cleared');
    }
  });

  // ---- Initialize ----
  renderAll();
})();
