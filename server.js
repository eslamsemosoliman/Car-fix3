const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const auth = require('./middleware/auth');
const dashboardRoutes = require('./routes/dashboard');
const partsRoutes = require('./routes/parts');
const Contact = require('./models/Contact');

const app = express();
const PORT = 3001;
const DATA_DIR = path.join(__dirname, 'data');

// Security middleware
app.use(helmet());
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'كثير من الطلبات، حاول مرة أخرى بعد دقائق'
});
app.use(limiter);

// Standard middleware
app.use(cors());
app.use(express.json());
app.use(express.static('../')); // Serve frontend

// Admin routes (protected)
app.use('/api/admin', auth, dashboardRoutes);
app.use('/api/admin/parts', auth, partsRoutes);

async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ MongoDB متصل بنجاح');
  } catch (err) {
    console.error('❌ خطأ MongoDB:', err);
    process.exit(1);
  }
}

// Contacts endpoint
app.post('/api/contact', async (req, res) => {
  try {
    const contact = new Contact({
      name: req.body.name,
      phone: req.body.phone,
      service: req.body.service,
      message: req.body.message
    });
    
    await contact.save();

    res.json({ 
      success: true, 
      message: 'تم إرسال طلبك بنجاح! سنتواصل معك قريباً 📞' 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'خطأ في الخادم' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'running', port: PORT });
});

// 404
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Start server
connectDB();
app.listen(PORT, () => {
  console.log(`🚀 Car Fix Backend running on http://localhost:${PORT}`);
  console.log(`📱 Frontend served at http://localhost:${PORT}`);
  console.log(`📊 Contacts saved to MongoDB`);
});
