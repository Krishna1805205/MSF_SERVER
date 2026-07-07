const { v4: uuidv4 } = require('uuid');
const pool = require('./db');
const { encrypt, decrypt } = require('./utils/crypto');

function decryptRow(row) {
    if (!row) return row;
    return { ...row, enc_address: decrypt(row.enc_address) };
}

async function insertDepartment(name, created_at) {
    const sql = `INSERT INTO department(id, name, created_at) VALUES($1, $2, $3) RETURNING *`;
    const { rows } = await pool.query(sql, [uuidv4(), name, created_at]);
    return rows[0];
}

async function getAllDepartments() {
    const sql = `SELECT * FROM department ORDER BY created_at DESC`;
    const { rows } = await pool.query(sql);
    return rows;
}

async function getDepartmentById(id) {
    const sql = `SELECT * FROM department WHERE id = $1`;
    const { rows } = await pool.query(sql, [id]);
    return rows[0];
}

async function updateDepartment(id, name) {
    const sql = `UPDATE department SET name=$2 WHERE id=$1 RETURNING *`;
    const { rows } = await pool.query(sql, [id, name]);
    return rows[0];
}

async function deleteDepartment(id) {
    const sql = `DELETE FROM department WHERE id=$1 RETURNING *`;
    const { rows } = await pool.query(sql, [id]);
    return rows[0];
}

async function insertInventory(name, enc_address, department_id, created_at) {
    const sql = `INSERT INTO inventory(id, name, enc_address, department_id, created_at) VALUES($1, $2, $3, $4, $5) RETURNING *`;
    const { rows } = await pool.query(sql, [uuidv4(), name, encrypt(enc_address), department_id, created_at]);
    return decryptRow(rows[0]);
}

async function getAllInventories() {
    const sql = `SELECT * FROM inventory ORDER BY created_at DESC`;
    const { rows } = await pool.query(sql);
    return rows.map(decryptRow);
}

async function getInventoryById(id) {
    const sql = `SELECT * FROM inventory WHERE id = $1`;
    const { rows } = await pool.query(sql, [id]);
    return decryptRow(rows[0]);
}

async function updateInventory(id, name, enc_address, department_id) {
    const sql = `UPDATE inventory SET name=$2, enc_address=$3, department_id=$4 WHERE id=$1 RETURNING *`;
    const { rows } = await pool.query(sql, [id, name, encrypt(enc_address), department_id]);
    return decryptRow(rows[0]);
}

async function deleteInventory(id) {
    const sql = `DELETE FROM inventory WHERE id=$1 RETURNING *`;
    const { rows } = await pool.query(sql, [id]);
    return rows[0];
}

async function getInventoriesByDepartment(department_id) {
    const sql = `SELECT id, name, department_id, created_at FROM inventory WHERE department_id=$1 ORDER BY created_at DESC`;
    const { rows } = await pool.query(sql, [department_id]);
    return rows;
}

async function getInventoriesByDepartmentFull(department_id) {
    const sql = `SELECT * FROM inventory WHERE department_id=$1 ORDER BY created_at DESC`;
    const { rows } = await pool.query(sql, [department_id]);
    return rows.map(decryptRow);
}

module.exports = {
    insertDepartment,
    getAllDepartments,
    getDepartmentById,
    updateDepartment,
    deleteDepartment,
    insertInventory,
    getAllInventories,
    getInventoryById,
    updateInventory,
    deleteInventory,
    getInventoriesByDepartment,
    getInventoriesByDepartmentFull,
};
