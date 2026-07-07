const express = require('express');
const router = express.Router();
const net = require('net');
const ping = require('ping');
const {
    insertDepartment,
    getAllDepartments,
    insertInventory,
    getInventoriesByDepartment,
    getInventoriesByDepartmentFull,
    getInventoryById,
} = require('../queries');

router.post('/departments', async (req, res) => {
    const { name, created_at } = req.body;
    if (!name || !created_at) {
        return res.status(400).json({ success: false, message: 'name and created_at are required', code: 400 });
    }
    try {
        const data = await insertDepartment(name, created_at);
        res.status(201).json({ success: true, data });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message, code: 500 });
    }
});

router.get('/departments', async (req, res) => {
    try {
        const data = await getAllDepartments();
        res.json({ success: true, data });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message, code: 500 });
    }
});

router.post('/inventories', async (req, res) => {
    const { name, enc_address, department_id, created_at } = req.body;
    if (!name || !enc_address || !department_id || !created_at) {
        return res.status(400).json({ success: false, message: 'name, enc_address, department_id and created_at are required', code: 400 });
    }
    try {
        const data = await insertInventory(name, enc_address, department_id, created_at);
        res.status(201).json({ success: true, data });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message, code: 500 });
    }
});

router.get('/inventories', async (req, res) => {
    const { department_id } = req.query;
    if (!department_id) {
        return res.status(400).json({ success: false, message: 'department_id query param is required', code: 400 });
    }
    try {
        const data = await getInventoriesByDepartment(department_id);
        res.json({ success: true, data });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message, code: 500 });
    }
});

router.get('/inventories/:id', async (req, res) => {
    try {
        const data = await getInventoryById(req.params.id);
        if (!data) return res.status(404).json({ success: false, message: 'Inventory not found', code: 404 });
        res.json({ success: true, data });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message, code: 500 });
    }
});

router.get('/inventories/:id/check-status', async (req, res) => {
    try {
        const inv = await getInventoryById(req.params.id);
        if (!inv) return res.status(404).json({ success: false, message: 'Inventory not found', code: 404 });

        const ip = inv.enc_address;
        if (net.isIP(ip) === 0) {
            return res.json({ success: true, data: { name: inv.name, enc_address: ip, status: 'REQUEST NOT VALID' } });
        }

        const r = await ping.promise.probe(ip, { timeout: 10 });
        res.json({ success: true, data: { name: inv.name, enc_address: ip, status: r.alive ? 'OK' : 'NOT OK' } });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message, code: 500 });
    }
});

router.get('/check-status', async (req, res) => {
    const { department_id } = req.query;
    if (!department_id) {
        return res.status(400).json({ success: false, message: 'department_id query param is required', code: 400 });
    }

    try {
        const inventories = await getInventoriesByDepartmentFull(department_id);

        const results = await Promise.all(inventories.map(inv => {
            return new Promise((resolve) => {
                const ip = inv.enc_address;
                if (net.isIP(ip) === 0) {
                    return resolve({ name: inv.name, enc_address: ip, status: 'REQUEST NOT VALID' });
                }
                ping.promise.probe(ip, { timeout: 10 }).then(r => {
                    resolve({
                        name: inv.name,
                        enc_address: ip,
                        status: r.alive ? 'OK' : 'NOT OK',
                    });
                });
            });
        }));

        res.json({ success: true, data: results });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message, code: 500 });
    }
});

module.exports = router;
