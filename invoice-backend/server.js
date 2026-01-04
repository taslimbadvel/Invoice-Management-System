const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Middleware
app.use(cors());
app.use(express.json());

// Middleware to verify JWT
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token.' });
    }
    req.user = user;
    next();
  });
};

// ==================== AUTHENTICATION ROUTES ====================

// Sign Up
app.post('/api/signup', async (req, res) => {
  const { name, email, password } = req.body;

  // Validation
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    
    db.run(
      'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
      [name, email, hashedPassword],
      function(err) {
        if (err) {
          if (err.message.includes('UNIQUE')) {
            return res.status(400).json({ error: 'Email already exists' });
          }
          return res.status(500).json({ error: 'Database error: ' + err.message });
        }
        res.status(201).json({ 
          message: 'User created successfully', 
          userId: this.lastID 
        });
      }
    );
  } catch (error) {
    res.status(500).json({ error: 'Server error: ' + error.message });
  }
});

// Login
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
    if (err) {
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    try {
      const validPassword = await bcrypt.compare(password, user.password);
      
      if (!validPassword) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const token = jwt.sign(
        { userId: user.id, email: user.email }, 
        JWT_SECRET, 
        { expiresIn: '24h' }
      );
      
      res.json({ 
        token, 
        name: user.name,
        message: 'Login successful' 
      });
    } catch (error) {
      res.status(500).json({ error: 'Server error: ' + error.message });
    }
  });
});

// ==================== INVOICE ROUTES (Protected) ====================

// Get all invoices for authenticated user
app.get('/api/invoices', authenticateToken, (req, res) => {
  db.all(
    'SELECT * FROM invoices WHERE user_id = ? ORDER BY date DESC',
    [req.user.userId],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: 'Database error: ' + err.message });
      }
      res.json(rows);
    }
  );
});

// Create new invoice
app.post('/api/invoices', authenticateToken, (req, res) => {
  const { invoice_number, client_name, date, amount, status } = req.body;

  // Validation
  if (!invoice_number || !client_name || !date || !amount || !status) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  if (amount <= 0) {
    return res.status(400).json({ error: 'Amount must be greater than 0' });
  }

  if (!['Paid', 'Unpaid', 'Pending'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status value' });
  }

  db.run(
    'INSERT INTO invoices (user_id, invoice_number, client_name, date, amount, status) VALUES (?, ?, ?, ?, ?, ?)',
    [req.user.userId, invoice_number, client_name, date, amount, status],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE')) {
          return res.status(400).json({ error: 'Invoice number already exists' });
        }
        return res.status(500).json({ error: 'Database error: ' + err.message });
      }
      res.status(201).json({ 
        id: this.lastID, 
        message: 'Invoice created successfully' 
      });
    }
  );
});

// Update invoice
app.put('/api/invoices/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { invoice_number, client_name, date, amount, status } = req.body;

  // Validation
  if (!invoice_number || !client_name || !date || !amount || !status) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  if (amount <= 0) {
    return res.status(400).json({ error: 'Amount must be greater than 0' });
  }

  db.run(
    'UPDATE invoices SET invoice_number = ?, client_name = ?, date = ?, amount = ?, status = ? WHERE id = ? AND user_id = ?',
    [invoice_number, client_name, date, amount, status, id, req.user.userId],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error: ' + err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Invoice not found or access denied' });
      }
      res.json({ message: 'Invoice updated successfully' });
    }
  );
});

// Delete invoice
app.delete('/api/invoices/:id', authenticateToken, (req, res) => {
  const { id } = req.params;

  db.run(
    'DELETE FROM invoices WHERE id = ? AND user_id = ?',
    [id, req.user.userId],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error: ' + err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Invoice not found or access denied' });
      }
      res.json({ message: 'Invoice deleted successfully' });
    }
  );
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// Start server
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
app.get("/", (req, res) => {
  res.send("Invoice Management Backend Running");
});
