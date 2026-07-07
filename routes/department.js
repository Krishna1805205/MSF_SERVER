const express = require('express');
const router = express.Router();
const {
    insertDepartment,
    getAllDepartments,
    getDepartmentById,
    updateDepartment,
    deleteDepartment,
} = require('../queries');

router.get('/', async (req, res) => {
    try {
        const data = await getAllDepartments();
        res.json({ success: true, data });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message, code: 500 });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const data = await getDepartmentById(req.params.id);
        if (!data) return res.status(404).json({ success: false, message: 'Department not found', code: 404 });
        res.json({ success: true, data });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message, code: 500 });
    }
});

router.post('/', async (req, res) => {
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

router.put('/:id', async (req, res) => {
    const { name } = req.body;
    if (!name) {
        return res.status(400).json({ success: false, message: 'name is required', code: 400 });
    }
    try {
        const data = await updateDepartment(req.params.id, name);
        if (!data) return res.status(404).json({ success: false, message: 'Department not found', code: 404 });
        res.json({ success: true, data });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message, code: 500 });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const data = await deleteDepartment(req.params.id);
        if (!data) return res.status(404).json({ success: false, message: 'Department not found', code: 404 });
        res.json({ success: true, data });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message, code: 500 });
    }
});

module.exports = router;
