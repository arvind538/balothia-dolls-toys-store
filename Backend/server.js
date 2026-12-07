const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/error');

connectDB();
const app = express();

// Needed on Render so that req.ip is the real user IP, not the proxy IP.
app.set('trust proxy', 1);

app.use(helmet());
app.use(
    cors({
        origin: (process.env.FRONTEND_URL || 'http://localhost:3000').split(','),
        methods: ['POST', 'GET', 'PUT', 'PATCH', 'DELETE'],
        credentials: true,
    })
);
app.use(morgan('dev'));

// Webhooks MUST be mounted before express.json().
// The webhook router uses express.raw() to read the untouched body for signature verification.
app.use('/api/webhooks', require('./routes/webhookRoutes'));

// Every other route gets the normal JSON parser (only once).
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => res.json({ ok: true, message: 'Server is running successfully!' }));

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/home', require('./routes/homeRoutes'));
app.use('/api/contact', require('./routes/contactRoutes'));
app.use('/api/support', require('./routes/supportRoutes'));
app.use('/api/location', require('./routes/locationRoutes'));
app.use('/api/addresses', require('./routes/addressRoutes'));
app.use('/api/delivery', require('./routes/deliveryRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on PORT: ${PORT}`);
});