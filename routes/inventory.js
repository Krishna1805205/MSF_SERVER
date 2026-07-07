const express = require('express');
const router = express.Router();
const {
    insertInventory,
    getAllInventories,
    getInventoryById,
    updateInventory,
    deleteInventory,
} = require('../queries');

router.get('/', async (req, res) => {
    try {
        const data = await getAllInventories();
        res.json({ success: true, data });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message, code: 500 });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const data = await getInventoryById(req.params.id);
        if (!data) return res.status(404).json({ success: false, message: 'Inventory not found', code: 404 });
        res.json({ success: true, data });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message, code: 500 });
    }
});

router.post('/', async (req, res) => {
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

router.put('/:id', async (req, res) => {
    const { name, enc_address, department_id } = req.body;
    if (!name || !enc_address || !department_id) {
        return res.status(400).json({ success: false, message: 'name, enc_address and department_id are required', code: 400 });
    }
    try {
        const data = await updateInventory(req.params.id, name, enc_address, department_id);
        if (!data) return res.status(404).json({ success: false, message: 'Inventory not found', code: 404 });
        res.json({ success: true, data });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message, code: 500 });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const data = await deleteInventory(req.params.id);
        if (!data) return res.status(404).json({ success: false, message: 'Inventory not found', code: 404 });
        res.json({ success: true, data });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message, code: 500 });
    }
});

module.exports = router;
