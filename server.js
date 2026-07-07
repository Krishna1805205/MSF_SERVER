const express = require('express');
const cors = require('cors');
const app = express();

const departmentRouter = require('./routes/department');
const inventoryRouter = require('./routes/inventory');
const coreRouter = require('./routes/core');
const auth = require('./middleware/auth');

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

app.get('/api/config', (req, res) => {
    res.json({
        authEnabled: process.env.AUTH_ENABLED === 'true',
        encryptIp: process.env.ENCRYPT_IP === 'true',
    });
});

app.use('/api/departments', auth, departmentRouter);
app.use('/api/inventories', auth, inventoryRouter);
app.use('/api/core', auth, coreRouter);

const pool = require('./db');

pool.query('SELECT 1')
    .then(() => {
        console.log('DB health check passed.');
        app.listen(3000, () => {
            console.log('Server Running on http://localhost:3000');
        });
    })
    .catch((err) => {
        console.error('DB health check failed:', err.message);
        process.exit(1);
    });
