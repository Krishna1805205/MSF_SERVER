const BASE = 'http://localhost:3000/api/core';
const CRUD = 'http://localhost:3000/api';
let departments = [];
let passwordResolve = null;
let passwordReject = null;
let editDeptId = null;
let editInvId = null;
let editInvDeptId = null;
let authEnabled = true;

// ── Init ──────────────────────────────────────────────────────────────────────

window.addEventListener('DOMContentLoaded', async () => {
    try {
        const cfg = await fetch('/api/config').then(r => r.json());
        authEnabled = cfg.authEnabled;
    } catch { authEnabled = true; }

    departments = await fetchDepartments();
    addRow();
    populateInvDeptSelect();
});

// ── API helpers ───────────────────────────────────────────────────────────────

async function fetchDepartments() {
    try {
        const res = await fetch(`${BASE}/departments`);
        const json = await res.json();
        return json.data || [];
    } catch {
        return [];
    }
}

async function fetchInventories(departmentId) {
    try {
        const res = await fetch(`${BASE}/inventories?department_id=${departmentId}`);
        const json = await res.json();
        return json.data || [];
    } catch {
        return [];
    }
}

async function apiPost(path, body, password) {
    const res = await fetch(`${BASE}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${password}` },
        body: JSON.stringify(body),
    });
    return res.json();
}

async function apiPut(url, body, password) {
    const res = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${password}` },
        body: JSON.stringify(body),
    });
    return res.json();
}

// ── Row management ────────────────────────────────────────────────────────────

function addRow() {
    const container = document.getElementById('selectionContainer');
    const row = document.createElement('div');
    row.className = 'selection-row';
    row.innerHTML = `
        <div class="input-group">
            <select class="dept-select" onchange="onDeptChange(this)">
                <option value="">Select Department</option>
                ${departments.map(d => `<option value="${d.id}">${d.name}</option>`).join('')}
            </select>
            <button class="btn-edit" title="Edit department" onclick="openEditDept(this)" disabled>✏</button>
        </div>
        <div class="input-group">
            <select class="inv-select" disabled>
                <option value="">Select Inventory</option>
            </select>
            <button class="btn-edit" title="Edit inventory" onclick="openEditInv(this)" disabled>✏</button>
        </div>
        <input class="ip-input" type="text" placeholder="IP Address" readonly />
        <button class="btn-remove" onclick="removeRow(this)">✕</button>
    `;
    container.appendChild(row);
}

function removeRow(btn) {
    const rows = document.querySelectorAll('.selection-row');
    if (rows.length === 1) return;
    btn.closest('.selection-row').remove();
}

async function onDeptChange(deptSelect) {
    const row = deptSelect.closest('.selection-row');
    const invSelect = row.querySelector('.inv-select');
    const ipInput = row.querySelector('.ip-input');
    const editDeptBtn = row.querySelectorAll('.input-group')[0].querySelector('.btn-edit');
    const editInvBtn = row.querySelectorAll('.input-group')[1].querySelector('.btn-edit');

    invSelect.innerHTML = '<option value="">Loading...</option>';
    invSelect.disabled = true;
    ipInput.value = '';
    editInvBtn.disabled = true;
    editDeptBtn.disabled = !deptSelect.value;

    if (!deptSelect.value) {
        invSelect.innerHTML = '<option value="">Select Inventory</option>';
        return;
    }

    const inventories = await fetchInventories(deptSelect.value);
    invSelect.innerHTML = '<option value="">Select Inventory</option>' +
        inventories.map(inv =>
            `<option value="${inv.id}" data-dept="${deptSelect.value}">${inv.name}</option>`
        ).join('');
    invSelect.disabled = false;
    invSelect.onchange = () => onInvChange(invSelect);
}

async function onInvChange(invSelect) {
    const row = invSelect.closest('.selection-row');
    const ipInput = row.querySelector('.ip-input');
    const editInvBtn = row.querySelectorAll('.input-group')[1].querySelector('.btn-edit');
    editInvBtn.disabled = !invSelect.value;

    if (!invSelect.value) { ipInput.value = ''; return; }

    ipInput.value = 'Loading...';
    try {
        const res = await fetch(`${BASE}/inventories/${invSelect.value}`);
        const json = await res.json();
        ipInput.value = json.data?.enc_address || '';
        invSelect.options[invSelect.selectedIndex].dataset.ip = json.data?.enc_address || '';
    } catch {
        ipInput.value = '';
    }
}

// ── Check Status ──────────────────────────────────────────────────────────────

async function checkStatus() {
    const rows = document.querySelectorAll('.selection-row');
    const tbody = document.getElementById('resultBody');

    const checks = [];
    for (const row of rows) {
        const deptSelect = row.querySelector('.dept-select');
        const invSelect = row.querySelector('.inv-select');
        const deptName = deptSelect.options[deptSelect.selectedIndex]?.text || '';
        const invName = invSelect.options[invSelect.selectedIndex]?.text || '';
        const invId = invSelect.value;
        if (!invId) continue;
        checks.push({ deptName, invName, invId });
    }

    if (!checks.length) {
        tbody.innerHTML = '<tr><td colspan="4">Select at least one inventory</td></tr>';
        return;
    }

    tbody.innerHTML = checks.map((c, i) => `
        <tr id="result-row-${i}">
            <td>${c.deptName}</td>
            <td>${c.invName}</td>
            <td>—</td>
            <td class="pending">Checking...</td>
        </tr>
    `).join('');

    checks.forEach(async ({ deptName, invName, invId }, i) => {
        const tr = document.getElementById(`result-row-${i}`);
        try {
            const res = await fetch(`${BASE}/inventories/${invId}/check-status`);
            const json = await res.json();
            const ip = json.data?.enc_address || '';
            const status = json.data?.status || 'ERROR';
            tr.innerHTML = `
                <td>${deptName}</td>
                <td>${invName}</td>
                <td>${ip}</td>
                <td class="${status === 'OK' ? 'ok' : 'notok'}">${status}</td>
            `;
        } catch {
            tr.innerHTML = `
                <td>${deptName}</td>
                <td>${invName}</td>
                <td>—</td>
                <td class="notok">ERROR</td>
            `;
        }
    });
}

// ── Password modal ────────────────────────────────────────────────────────────

function askPassword() {
    if (!authEnabled) return Promise.resolve('');
    return new Promise((resolve, reject) => {
        passwordResolve = resolve;
        passwordReject = reject;
        document.getElementById('passwordInput').value = '';
        document.getElementById('passwordError').textContent = '';
        document.getElementById('passwordModal').style.display = 'flex';
        document.getElementById('passwordInput').focus();
    });
}

function submitPassword() {
    const pwd = document.getElementById('passwordInput').value;
    if (!pwd) return;
    document.getElementById('passwordModal').style.display = 'none';
    if (passwordResolve) passwordResolve(pwd);
}

function cancelPassword() {
    document.getElementById('passwordModal').style.display = 'none';
    if (passwordReject) passwordReject('cancelled');
}

document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && document.getElementById('passwordModal').style.display === 'flex') {
        submitPassword();
    }
});

// ── Add Department ────────────────────────────────────────────────────────────

function openAddDept() {
    document.getElementById('deptNameInput').value = '';
    document.getElementById('addDeptError').textContent = '';
    document.getElementById('addDeptModal').style.display = 'flex';
    document.getElementById('deptNameInput').focus();
}

async function submitAddDept() {
    const name = document.getElementById('deptNameInput').value.trim();
    if (!name) { document.getElementById('addDeptError').textContent = 'Name is required'; return; }

    closeModal('addDeptModal');
    let password;
    try { password = await askPassword(); } catch { return; }

    const json = await apiPost('/departments', { name, created_at: new Date().toISOString() }, password);
    if (!json.success) {
        document.getElementById('addDeptError').textContent = json.code === 403 ? 'Invalid password' : json.message;
        document.getElementById('addDeptModal').style.display = 'flex';
        return;
    }

    departments = await fetchDepartments();
    refreshAllDeptSelects();
    populateInvDeptSelect();
}

// ── Edit Department ───────────────────────────────────────────────────────────

function openEditDept(btn) {
    const row = btn.closest('.selection-row');
    const deptSelect = row.querySelector('.dept-select');
    editDeptId = deptSelect.value;
    const currentName = deptSelect.options[deptSelect.selectedIndex].text;
    document.getElementById('editDeptNameInput').value = currentName;
    document.getElementById('editDeptError').textContent = '';
    document.getElementById('editDeptModal').style.display = 'flex';
    document.getElementById('editDeptNameInput').focus();
}

async function submitEditDept() {
    const name = document.getElementById('editDeptNameInput').value.trim();
    if (!name) { document.getElementById('editDeptError').textContent = 'Name is required'; return; }

    closeModal('editDeptModal');
    let password;
    try { password = await askPassword(); } catch { return; }

    const json = await apiPut(`${CRUD}/departments/${editDeptId}`, { name }, password);
    if (!json.success) {
        document.getElementById('editDeptError').textContent = json.code === 403 ? 'Invalid password' : json.message;
        document.getElementById('editDeptModal').style.display = 'flex';
        return;
    }

    departments = await fetchDepartments();
    refreshAllDeptSelects();
    populateInvDeptSelect();
}

// ── Add Inventory ─────────────────────────────────────────────────────────────

function populateInvDeptSelect() {
    const sel = document.getElementById('invDeptSelect');
    sel.innerHTML = '<option value="">Select Department</option>' +
        departments.map(d => `<option value="${d.id}">${d.name}</option>`).join('');
}

function openAddInv() {
    document.getElementById('invNameInput').value = '';
    document.getElementById('invIpInput').value = '';
    document.getElementById('invDeptSelect').value = '';
    document.getElementById('addInvError').textContent = '';
    document.getElementById('addInvModal').style.display = 'flex';
    document.getElementById('invNameInput').focus();
}

async function submitAddInv() {
    const name = document.getElementById('invNameInput').value.trim();
    const enc_address = document.getElementById('invIpInput').value.trim();
    const department_id = document.getElementById('invDeptSelect').value;

    if (!name || !enc_address || !department_id) {
        document.getElementById('addInvError').textContent = 'All fields are required';
        return;
    }

    closeModal('addInvModal');
    let password;
    try { password = await askPassword(); } catch { return; }

    const json = await apiPost('/inventories', { name, enc_address, department_id, created_at: new Date().toISOString() }, password);
    if (!json.success) {
        document.getElementById('addInvError').textContent = json.code === 403 ? 'Invalid password' : json.message;
        document.getElementById('addInvModal').style.display = 'flex';
        return;
    }

    const rows = document.querySelectorAll('.selection-row');
    for (const row of rows) {
        const deptSelect = row.querySelector('.dept-select');
        if (deptSelect.value === department_id) await onDeptChange(deptSelect);
    }
}

// ── Edit Inventory ────────────────────────────────────────────────────────────

function openEditInv(btn) {
    const row = btn.closest('.selection-row');
    const invSelect = row.querySelector('.inv-select');
    const selected = invSelect.options[invSelect.selectedIndex];
    editInvId = invSelect.value;
    editInvDeptId = selected.dataset.dept;

    document.getElementById('editInvNameInput').value = selected.text;
    document.getElementById('editInvIpInput').value = selected.dataset.ip || '';

    const deptSel = document.getElementById('editInvDeptSelect');
    deptSel.innerHTML = '<option value="">Select Department</option>' +
        departments.map(d => `<option value="${d.id}">${d.name}</option>`).join('');
    deptSel.value = editInvDeptId;

    document.getElementById('editInvError').textContent = '';
    document.getElementById('editInvModal').style.display = 'flex';
    document.getElementById('editInvNameInput').focus();
}

async function submitEditInv() {
    const name = document.getElementById('editInvNameInput').value.trim();
    const enc_address = document.getElementById('editInvIpInput').value.trim();
    const department_id = document.getElementById('editInvDeptSelect').value;
    if (!name || !enc_address || !department_id) { document.getElementById('editInvError').textContent = 'All fields are required'; return; }

    const prevDeptId = editInvDeptId;
    editInvDeptId = department_id;

    closeModal('editInvModal');
    let password;
    try { password = await askPassword(); } catch { return; }

    const json = await apiPut(`${CRUD}/inventories/${editInvId}`, { name, enc_address, department_id }, password);
    if (!json.success) {
        document.getElementById('editInvError').textContent = json.code === 403 ? 'Invalid password' : json.message;
        document.getElementById('editInvModal').style.display = 'flex';
        return;
    }

    const rows = document.querySelectorAll('.selection-row');
    for (const row of rows) {
        const deptSelect = row.querySelector('.dept-select');
        if (deptSelect.value === department_id || deptSelect.value === prevDeptId) {
            await onDeptChange(deptSelect);
        }
    }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function closeModal(id) {
    document.getElementById(id).style.display = 'none';
}

function refreshAllDeptSelects() {
    document.querySelectorAll('.dept-select').forEach(sel => {
        const current = sel.value;
        sel.innerHTML = '<option value="">Select Department</option>' +
            departments.map(d => `<option value="${d.id}">${d.name}</option>`).join('');
        sel.value = current;
    });
}
