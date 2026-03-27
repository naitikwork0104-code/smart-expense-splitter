"use strict";

const STORAGE_KEY = "smart-expense-splitter-v2";

const state = loadState();

const groupNameInput = document.getElementById("groupNameInput");
const createGroupBtn = document.getElementById("createGroupBtn");
const groupSelect = document.getElementById("groupSelect");
const deleteGroupBtn = document.getElementById("deleteGroupBtn");

const memberNameInput = document.getElementById("memberNameInput");
const addMemberBtn = document.getElementById("addMemberBtn");
const memberList = document.getElementById("memberList");

const expenseDescriptionInput = document.getElementById("expenseDescriptionInput");
const expenseAmountInput = document.getElementById("expenseAmountInput");
const paidBySelect = document.getElementById("paidBySelect");
const splitTypeSelect = document.getElementById("splitTypeSelect");
const customSplitContainer = document.getElementById("customSplitContainer");
const addExpenseBtn = document.getElementById("addExpenseBtn");

const expenseList = document.getElementById("expenseList");
const balanceList = document.getElementById("balanceList");
const settlementList = document.getElementById("settlementList");
const message = document.getElementById("message");

createGroupBtn.addEventListener("click", createGroup);
groupSelect.addEventListener("change", onGroupChange);
deleteGroupBtn.addEventListener("click", deleteCurrentGroup);
addMemberBtn.addEventListener("click", addMember);
splitTypeSelect.addEventListener("change", renderCustomSplitInputs);
addExpenseBtn.addEventListener("click", addExpense);

renderAll();

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return { groups: [], currentGroupId: null };
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.groups)) {
      throw new Error("Invalid state");
    }
    return parsed;
  } catch (_error) {
    return { groups: [], currentGroupId: null };
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function id() {
  return Math.random().toString(36).slice(2, 10);
}

function setMessage(text, isError = false) {
  message.textContent = text;
  message.style.color = isError ? "var(--negative)" : "var(--muted)";
}

function getCurrentGroup() {
  return state.groups.find((g) => g.id === state.currentGroupId) || null;
}

function createGroup() {
  const name = groupNameInput.value.trim();
  if (!name) {
    return setMessage("Please enter a group name.", true);
  }

  const group = { id: id(), name, members: [], expenses: [] };
  state.groups.push(group);
  state.currentGroupId = group.id;

  groupNameInput.value = "";
  saveState();
  renderAll();
  setMessage(`Group "${name}" created.`);
}

function onGroupChange() {
  state.currentGroupId = groupSelect.value || null;
  saveState();
  renderAll();
}

function deleteCurrentGroup() {
  const group = getCurrentGroup();
  if (!group) {
    return setMessage("No group selected.", true);
  }

  state.groups = state.groups.filter((g) => g.id !== group.id);
  state.currentGroupId = state.groups[0]?.id || null;

  saveState();
  renderAll();
  setMessage(`Group "${group.name}" deleted.`);
}

function addMember() {
  const group = getCurrentGroup();
  if (!group) {
    return setMessage("Create and select a group first.", true);
  }

  const name = memberNameInput.value.trim();
  if (!name) {
    return setMessage("Please enter a member name.", true);
  }
  if (group.members.some((m) => m.name.toLowerCase() === name.toLowerCase())) {
    return setMessage("Member already exists in this group.", true);
  }

  group.members.push({ id: id(), name });
  memberNameInput.value = "";

  saveState();
  renderAll();
  setMessage(`Member "${name}" added.`);
}

function removeMember(memberId) {
  const group = getCurrentGroup();
  if (!group) {
    return;
  }
  const hasLinkedExpense = group.expenses.some(
    (e) => e.paidById === memberId || e.shares.some((s) => s.memberId === memberId)
  );
  if (hasLinkedExpense) {
    return setMessage("Cannot remove member linked to existing expenses.", true);
  }
  group.members = group.members.filter((m) => m.id !== memberId);
  saveState();
  renderAll();
}

function addExpense() {
  const group = getCurrentGroup();
  if (!group) {
    return setMessage("Create and select a group first.", true);
  }
  if (group.members.length < 2) {
    return setMessage("Add at least 2 members to split expenses.", true);
  }

  const description = expenseDescriptionInput.value.trim() || "Untitled expense";
  const amount = Number(expenseAmountInput.value);
  const paidById = paidBySelect.value;
  const splitType = splitTypeSelect.value;

  if (!Number.isFinite(amount) || amount <= 0) {
    return setMessage("Enter a valid amount greater than 0.", true);
  }
  if (!group.members.some((m) => m.id === paidById)) {
    return setMessage("Select a valid payer.", true);
  }

  let shares = [];

  if (splitType === "equal") {
    const per = round2(amount / group.members.length);
    let total = 0;
    group.members.forEach((m, i) => {
      if (i === group.members.length - 1) {
        shares.push({ memberId: m.id, amount: round2(amount - total) });
      } else {
        shares.push({ memberId: m.id, amount: per });
        total = round2(total + per);
      }
    });
  } else {
    const inputs = [...customSplitContainer.querySelectorAll("input[data-member-id]")];
    shares = inputs.map((input) => ({
      memberId: input.dataset.memberId,
      amount: round2(Number(input.value || 0))
    }));

    if (shares.some((s) => !Number.isFinite(s.amount) || s.amount < 0)) {
      return setMessage("Custom split cannot contain negative values.", true);
    }
    const totalShare = round2(shares.reduce((s, x) => s + x.amount, 0));

    if (Math.abs(totalShare - amount) > 0.01) {
      return setMessage("Custom split must exactly equal expense amount.", true);
    }
  }

  group.expenses.push({
    id: id(),
    description,
    amount: round2(amount),
    paidById,
    splitType,
    shares
  });

  expenseDescriptionInput.value = "";
  expenseAmountInput.value = "";
  if (splitType === "custom") {
    renderCustomSplitInputs();
  }
  saveState();
  renderAll();
  setMessage("Expense added successfully.");
}

function calculateBalances(group) {
  const map = new Map();

  group.members.forEach((m) => map.set(m.id, 0));

  group.expenses.forEach((e) => {
    if (!map.has(e.paidById)) {
      map.set(e.paidById, 0);
    }
    map.set(e.paidById, round2(map.get(e.paidById) + e.amount));

    e.shares.forEach((s) => {
      if (!map.has(s.memberId)) {
        map.set(s.memberId, 0);
      }
      map.set(s.memberId, round2(map.get(s.memberId) - s.amount));
    });
  });

  return group.members.map((m) => ({
    memberId: m.id,
    name: m.name,
    balance: round2(map.get(m.id))
  }));
}

function simplifySettlements(balances) {
  const creditors = [];
  const debtors = [];

  balances.forEach((b) => {
    if (b.balance > 0.01) creditors.push({ name: b.name, amount: b.balance });
    else if (b.balance < -0.01) debtors.push({ name: b.name, amount: -b.balance });
  });

  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const res = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const amt = round2(Math.min(debtors[i].amount, creditors[j].amount));

    if (amt > 0) {
      res.push({
        from: debtors[i].name,
        to: creditors[j].name,
        amount: amt
      });
    }

    debtors[i].amount = round2(debtors[i].amount - amt);
    creditors[j].amount = round2(creditors[j].amount - amt);

    if (debtors[i].amount <= 0.01) i++;
    if (creditors[j].amount <= 0.01) j++;
  }

  return res;
}

function renderAll() {
  renderGroupSelect();
  renderMembers();
  renderPaidByOptions();
  renderCustomSplitInputs();
  renderExpenses();
  renderBalances();
}

function renderGroupSelect() {
  groupSelect.innerHTML = "";
  if (!state.groups.length) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "No groups yet";
    groupSelect.appendChild(opt);
    groupSelect.disabled = true;
    return;
  }
  groupSelect.disabled = false;

  state.groups.forEach((g) => {
    const opt = document.createElement("option");
    opt.value = g.id;
    opt.textContent = g.name;
    groupSelect.appendChild(opt);
  });

  if (state.groups.length) {
    state.currentGroupId = state.currentGroupId || state.groups[0].id;
    groupSelect.value = state.currentGroupId;
  }
}

function renderMembers() {
  const group = getCurrentGroup();
  memberList.innerHTML = "";
  if (!group || !group.members.length) {
    memberList.innerHTML = `<li class="muted">No members added yet.</li>`;
    return;
  }
  group.members.forEach((member) => {
    const li = document.createElement("li");
    const left = document.createElement("span");
    left.textContent = member.name;
    const btn = document.createElement("button");
    btn.className = "danger";
    btn.textContent = "Remove";
    btn.addEventListener("click", () => removeMember(member.id));
    li.append(left, btn);
    memberList.appendChild(li);
  });
}

function renderPaidByOptions() {
  const group = getCurrentGroup();
  paidBySelect.innerHTML = "";
  if (!group || !group.members.length) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "Add members first";
    paidBySelect.appendChild(opt);
    paidBySelect.disabled = true;
    return;
  }
  paidBySelect.disabled = false;
  group.members.forEach((member) => {
    const opt = document.createElement("option");
    opt.value = member.id;
    opt.textContent = member.name;
    paidBySelect.appendChild(opt);
  });
}

function renderCustomSplitInputs() {
  const group = getCurrentGroup();
  customSplitContainer.innerHTML = "";
  if (splitTypeSelect.value !== "custom") {
    customSplitContainer.classList.add("hidden");
    return;
  }
  customSplitContainer.classList.remove("hidden");
  if (!group || !group.members.length) {
    customSplitContainer.innerHTML = `<p class="muted">Add members first.</p>`;
    return;
  }

  group.members.forEach((member) => {
    const row = document.createElement("div");
    row.className = "custom-split-row";
    row.innerHTML = `
      <label>${member.name}</label>
      <input type="number" step="0.01" min="0" data-member-id="${member.id}" placeholder="0.00" />
    `;
    customSplitContainer.appendChild(row);
  });
}

function renderExpenses() {
  const group = getCurrentGroup();
  expenseList.innerHTML = "";
  if (!group || !group.expenses.length) {
    expenseList.innerHTML = `<li class="muted">No expenses added yet.</li>`;
    return;
  }

  group.expenses.forEach((expense) => {
    const payer = group.members.find((m) => m.id === expense.paidById)?.name || "Unknown";
    const li = document.createElement("li");
    const left = document.createElement("span");
    left.innerHTML = `
      <strong>${escapeHtml(expense.description || "Untitled expense")}</strong>
      <span class="chip">₹${round2(expense.amount).toFixed(2)}</span>
      <span class="chip">${escapeHtml(expense.splitType || "equal")}</span>
      <span class="muted">Paid by ${escapeHtml(payer)}</span>
    `;
    li.append(left);
    expenseList.appendChild(li);
  });
}

function renderBalances() {
  const group = getCurrentGroup();
  if (!group) {
    balanceList.innerHTML = `<li class="muted">Create a group to see balances.</li>`;
    settlementList.innerHTML = `<li class="muted">Create a group to see settlements.</li>`;
    return;
  }

  const balances = calculateBalances(group);
  const settlements = simplifySettlements(balances);

  balanceList.innerHTML = balances
    .map(
      (b) => `
        <li>
          <span>${escapeHtml(b.name)}</span>
          <span class="${b.balance >= 0 ? "positive" : "negative"}">${b.balance >= 0 ? "+" : ""}₹${b.balance.toFixed(2)}</span>
        </li>`
    )
    .join("");

  settlementList.innerHTML = settlements.length
    ? settlements
        .map((s) => `<li><span>${escapeHtml(s.from)} owes ${escapeHtml(s.to)}</span><strong>₹${s.amount.toFixed(2)}</strong></li>`)
        .join("")
    : "<li class='muted'>All settled up.</li>";
}

function round2(x) {
  return Math.round((x + Number.EPSILON) * 100) / 100;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
function setTheme(theme) {
  document.body.className = theme;
  localStorage.setItem("theme", theme);
}

// Load saved theme
(function () {
  const saved = localStorage.getItem("theme");
  if (saved) document.body.className = saved;
})();