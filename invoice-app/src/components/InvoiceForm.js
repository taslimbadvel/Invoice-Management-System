import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

function InvoiceForm() {
  const [formData, setFormData] = useState({
    invoice_number: '',
    client_name: '',
    date: '',
    amount: '',
    status: 'Unpaid'
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const navigate = useNavigate();
  const { id } = useParams();

  // Fetch invoice data if editing
  useEffect(() => {
    if (id) {
      setIsEdit(true);
      fetchInvoice();
    }
  }, [id]);

  const fetchInvoice = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const response = await fetch("http://localhost:5000/api/invoices", {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(text || "Failed to fetch invoices");
      }

      const data = await response.json();
      const inv = data.find((i) => i.id === parseInt(id));

      if (!inv) throw new Error("Invoice not found");

      // Format date for input[type=date] as YYYY-MM-DD
      const formattedDate = new Date(inv.date).toISOString().split("T")[0];

      // ✅ Set existing invoice data to form
      setFormData({
        invoice_number: inv.invoice_number,
        client_name: inv.client_name,
        date: formattedDate,
        amount: inv.amount,
        status: inv.status
      });
    } catch (err) {
      setError(err.message);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.invoice_number || !formData.client_name || !formData.date || !formData.amount) {
      setError('All fields are required');
      return;
    }

    if (formData.amount <= 0) {
      setError('Amount must be greater than 0');
      return;
    }

    setLoading(true);
    const token = localStorage.getItem('token');
    const url = isEdit 
      ? `http://localhost:5000/api/invoices/${id}`
      : 'http://localhost:5000/api/invoices';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (response.ok) {
        navigate('/home');
      } else {
        setError(data.error || 'Operation failed');
      }
    } catch (err) {
      setError('Server error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-container">
      <div className="form-card">
        <h2>{isEdit ? '✏️ Edit Invoice' : '➕ Create New Invoice'}</h2>
        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Invoice Number *</label>
            <input
              type="text"
              name="invoice_number"
              value={formData.invoice_number}
              onChange={handleChange}
              placeholder="INV-001"
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label>Client Name *</label>
            <input
              type="text"
              name="client_name"
              value={formData.client_name}
              onChange={handleChange}
              placeholder="Enter client name"
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label>Date *</label>
            <input
              type="date"
              name="date"
              value={formData.date}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label>Amount *</label>
            <input
              type="number"
              name="amount"
              value={formData.amount}
              onChange={handleChange}
              placeholder="0.00"
              step="0.01"
              min="0"
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label>Status *</label>
            <select
              name="status"
              value={formData.status}
              onChange={handleChange}
              disabled={loading}
            >
              <option value="Unpaid">Unpaid</option>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
            </select>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Processing...' : (isEdit ? 'Update Invoice' : 'Create Invoice')}
            </button>
            <button 
              type="button" 
              onClick={() => navigate('/home')}
              className="btn-secondary"
              disabled={loading}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default InvoiceForm;
