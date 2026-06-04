/* ============================================================
   money-tracker · 单文件状态管理 + 渲染
   ============================================================ */

const STORAGE_KEY = "money-tracker.records.v1";

const CATEGORIES = {
  expense: [
    { id: "food",     name: "餐饮", emoji: "🍔" },
    { id: "transit",  name: "交通", emoji: "🚇" },
    { id: "shopping", name: "购物", emoji: "🛍️" },
    { id: "home",     name: "居家", emoji: "🏠" },
    { id: "fun",      name: "娱乐", emoji: "🎮" },
    { id: "health",   name: "医疗", emoji: "💊" },
    { id: "study",    name: "学习", emoji: "📚" },
    { id: "other_ex", name: "其他", emoji: "💸" },
  ],
  income: [
    { id: "salary",   name: "工资", emoji: "💼" },
    { id: "bonus",    name: "奖金", emoji: "🎁" },
    { id: "invest",   name: "理财", emoji: "📈" },
    { id: "refund",   name: "退款", emoji: "↩️" },
    { id: "other_in", name: "其他", emoji: "💰" },
  ],
};

const CAT_INDEX = Object.fromEntries(
  [...CATEGORIES.expense, ...CATEGORIES.income].map((c) => [c.id, c])
);

/* ---------- 存储 ---------- */
function loadRecords() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveRecords(records) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function addRecord(rec) {
  const records = loadRecords();
  records.push({ id: Date.now() + Math.random().toString(36).slice(2, 6), ...rec });
  saveRecords(records);
}

function deleteRecord(id) {
  saveRecords(loadRecords().filter((r) => r.id !== id));
}

/* ---------- 工具 ---------- */
const fmtMoney = (n) =>
  "¥" + Math.abs(n).toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const todayStr = () => {
  const d = new Date();
  const pad = (x) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const monthStr = (dateStr) => dateStr.slice(0, 7);

const fmtDateShort = (dateStr) => {
  const d = new Date(dateStr);
  return `${d.getMonth() + 1}/${d.getDate()}`;
};

/* ---------- 渲染：首页 ---------- */
function renderHome() {
  const records = loadRecords();
  const thisMonth = todayStr().slice(0, 7);
  const monthRecs = records.filter((r) => monthStr(r.date) === thisMonth);

  const income = monthRecs.filter((r) => r.amount > 0).reduce((s, r) => s + r.amount, 0);
  const expense = monthRecs.filter((r) => r.amount < 0).reduce((s, r) => s + r.amount, 0);
  const net = income + expense;

  const [y, m] = thisMonth.split("-");
  document.getElementById("hero-month").textContent = `${y} 年 ${parseInt(m)} 月`;
  document.getElementById("hero-net").textContent = (net >= 0 ? "+" : "-") + fmtMoney(net);
  document.getElementById("hero-income").textContent = fmtMoney(income);
  document.getElementById("hero-expense").textContent = fmtMoney(expense);

  // 分类支出
  const byCat = {};
  monthRecs.filter((r) => r.amount < 0).forEach((r) => {
    byCat[r.categoryId] = (byCat[r.categoryId] || 0) + r.amount;
  });
  const catList = document.getElementById("cat-list");
  const cats = Object.entries(byCat).sort((a, b) => a[1] - b[1]);
  if (cats.length === 0) {
    catList.innerHTML = '<li class="empty">本月还没有支出</li>';
  } else {
    catList.innerHTML = cats.map(([cid, amt]) => {
      const c = CAT_INDEX[cid] || { name: "未知", emoji: "❓" };
      return `<li>
        <span class="emoji">${c.emoji}</span>
        <span class="main"><div class="name">${c.name}</div></span>
        <span class="amount expense">${fmtMoney(amt)}</span>
      </li>`;
    }).join("");
  }

  // 最近 5 条
  const recent = [...records].sort((a, b) =>
    b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0)
  ).slice(0, 5);
  const recentList = document.getElementById("recent-list");
  if (recent.length === 0) {
    recentList.innerHTML = '<li class="empty">还没有记录，去添加一笔吧</li>';
  } else {
    recentList.innerHTML = recent.map(renderRow).join("");
  }
}

/* ---------- 渲染：明细 ---------- */
function renderList() {
  const filterEl = document.getElementById("filter-month");
  const monthVal = filterEl.value || todayStr().slice(0, 7);
  filterEl.value = monthVal;

  const records = loadRecords()
    .filter((r) => monthStr(r.date) === monthVal)
    .sort((a, b) =>
      b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0)
    );

  const ul = document.getElementById("all-list");
  if (records.length === 0) {
    ul.innerHTML = '<li class="empty">这个月还没有记录</li>';
  } else {
    ul.innerHTML = records.map(renderRow).join("");
  }
}

function renderRow(r) {
  const c = CAT_INDEX[r.categoryId] || { name: "未知", emoji: "❓" };
  const cls = r.amount > 0 ? "income" : "expense";
  const sign = r.amount > 0 ? "+" : "-";
  const note = r.note ? ` · ${escapeHTML(r.note)}` : "";
  return `<li data-id="${r.id}">
    <span class="emoji">${c.emoji}</span>
    <span class="main">
      <div class="name">${c.name}</div>
      <div class="meta">${fmtDateShort(r.date)}${note}</div>
    </span>
    <span class="amount ${cls}">${sign}${fmtMoney(r.amount)}</span>
    <button class="delete" data-del="${r.id}">删除</button>
  </li>`;
}

function escapeHTML(s) {
  return s.replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

/* ---------- 添加页 ---------- */
let currentType = "expense";
let currentCatId = CATEGORIES.expense[0].id;

function renderCatPicker() {
  const picker = document.getElementById("cat-picker");
  const cats = CATEGORIES[currentType];
  if (!cats.find((c) => c.id === currentCatId)) currentCatId = cats[0].id;
  picker.innerHTML = cats.map((c) => `
    <button type="button" class="cat-btn ${c.id === currentCatId ? "active" : ""}" data-cat="${c.id}">
      <span class="e">${c.emoji}</span>
      <span>${c.name}</span>
    </button>
  `).join("");
}

/* ---------- 切换 view ---------- */
function showView(name) {
  document.querySelectorAll(".view").forEach((v) => v.classList.add("hidden"));
  document.getElementById(`view-${name}`).classList.remove("hidden");
  document.querySelectorAll(".tab").forEach((t) =>
    t.classList.toggle("active", t.dataset.view === name)
  );
  if (name === "home") renderHome();
  if (name === "list") renderList();
  if (name === "add") {
    document.getElementById("date").value = todayStr();
    document.getElementById("amount").value = "";
    document.getElementById("note").value = "";
    renderCatPicker();
  }
}

/* ---------- 事件绑定 ---------- */
document.querySelectorAll(".tab").forEach((t) => {
  t.addEventListener("click", () => showView(t.dataset.view));
});

document.getElementById("type-toggle").addEventListener("click", (e) => {
  const btn = e.target.closest(".seg");
  if (!btn) return;
  currentType = btn.dataset.type;
  document.querySelectorAll(".seg").forEach((b) =>
    b.classList.toggle("active", b === btn)
  );
  renderCatPicker();
});

document.getElementById("cat-picker").addEventListener("click", (e) => {
  const btn = e.target.closest(".cat-btn");
  if (!btn) return;
  currentCatId = btn.dataset.cat;
  document.querySelectorAll(".cat-btn").forEach((b) =>
    b.classList.toggle("active", b === btn)
  );
});

document.getElementById("add-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const amt = parseFloat(document.getElementById("amount").value);
  if (!amt || amt <= 0) return;
  const signed = currentType === "expense" ? -amt : amt;
  addRecord({
    date: document.getElementById("date").value,
    amount: signed,
    categoryId: currentCatId,
    note: document.getElementById("note").value.trim(),
    createdAt: Date.now(),
  });
  showView("home");
});

document.getElementById("filter-month").addEventListener("change", renderList);

// 事件委托：删除
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-del]");
  if (!btn) return;
  if (confirm("删除这条记录？")) {
    deleteRecord(btn.dataset.del);
    renderList();
  }
});

/* ---------- 启动 ---------- */
document.getElementById("filter-month").value = todayStr().slice(0, 7);
showView("home");
