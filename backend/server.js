const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const { securityHeaders } = require('./middlewares/securityMiddleware');

const sequelize = require('./config/database');
const { startDepositExpiryCron } = require('./services/depositExpiryService');
const { startPayosReconcileCron } = require('./services/payosService');

const healthRoutes = require('./routes/healthRoutes');
const authRoutes = require('./routes/authRoutes');
const hangXeRoutes = require('./routes/hangXeRoutes');
const dongXeRoutes = require('./routes/dongXeRoutes');
const xeMayRoutes = require('./routes/xeMayRoutes');
const xeCuTheRoutes = require('./routes/xeCuTheRoutes');
const cuaHangRoutes = require('./routes/cuaHangRoutes');
const donHangRoutes = require('./routes/donHangRoutes');
const caiDatRoutes = require('./routes/caiDatRoutes');
const emailRoutes = require('./routes/emailRoutes');

const app = express();
const publicDir = path.resolve(__dirname, '..', 'public');

app.disable('x-powered-by');
app.set('trust proxy', Number(process.env.TRUST_PROXY ?? 1));
app.use(securityHeaders);
const allowedOrigins = String(process.env.CORS_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
app.use(
  cors(
    allowedOrigins.length > 0
      ? {
          origin: (origin, cb) => {
            if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
            return cb(new Error('Origin khong duoc phep boi CORS'));
          }
        }
      : undefined
  )
);
app.use(express.json({ limit: '1mb' }));

// Static frontend assets
app.use(express.static(publicDir));

// Clean alias for /admin
app.get('/admin', (req, res) => {
  return res.sendFile(path.join(publicDir, 'admin.html'));
});

// API info
app.get('/api/info', (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'MotoVN White-Label API',
    version: '2.0.0'
  });
});

// API routes
app.use('/api/health', healthRoutes);
app.use('/api/cai-dat', caiDatRoutes);
app.use('/api/email', emailRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/hang-xe', hangXeRoutes);
app.use('/api/dong-xe', dongXeRoutes);
app.use('/api/xe-may', xeMayRoutes);
app.use('/api/xe-cu-the', xeCuTheRoutes);
app.use('/api/cua-hang', cuaHangRoutes);
app.use('/api/don-hang', donHangRoutes);
app.use('/api/dat-coc', require('./routes/datCocRoutes'));
app.use('/api/lich-tra-gop', require('./routes/lichTraGopRoutes'));
app.use('/api/hop-dong-tra-gop', require('./routes/hopDongTraGopRoutes'));
app.use('/api/thanh-toan', require('./routes/thanhToanRoutes'));
app.use('/api/quan-ly', require('./routes/quanLyMoRongRoutes'));
app.use('/api/tien-ich', require('./routes/tienIchXeRoutes'));
app.use('/api/khuyen-mai', require('./routes/khuyenMaiRoutes'));
app.use('/api/tham-dinh', require('./routes/thamDinhRoutes'));
app.use('/api/xuat', require('./routes/exportRoutes'));

// API 404
app.use('/api', (req, res) => {
  return res.status(404).json({
    success: false,
    message: 'Khong tim thay API'
  });
});

// Frontend fallback
app.get('*', (req, res) => {
  return res.sendFile(path.join(publicDir, 'index.html'));
});

// Error handler
app.use((error, req, res, next) => {
  console.error('API error:', error.code || error.name || 'UNKNOWN');

  if (
    error instanceof SyntaxError &&
    error.status === 400 &&
    'body' in error
  ) {
    return res.status(400).json({
      success: false,
      message: 'JSON khong hop le'
    });
  }

  return res.status(500).json({
    success: false,
    message: 'Loi may chu'
  });
});

async function startServer() {
  try {
    await sequelize.authenticate();
    console.log('Da ket noi MySQL');

    const port = Number(process.env.PORT || 3002);
    const server = app.listen(port, () => {
      console.log(`Server dang chay tai http://localhost:${port}`);
      startDepositExpiryCron();
      startPayosReconcileCron();
    });

    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`Port ${port} dang duoc su dung. Hay tat server cu.`);
      } else {
        console.error('Loi khoi dong server:', error.message);
      }
      process.exitCode = 1;
    });
  } catch (error) {
    console.error('Khong the ket noi MySQL:', error.message);
    process.exitCode = 1;
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
