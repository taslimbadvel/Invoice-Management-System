import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const styles = {
  page: {
    padding: "30px",
    backgroundColor: "#f4f6f8",
    minHeight: "100vh",
    fontFamily: "Arial, sans-serif",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "20px",
  },
  leftHeader: {
    display: "flex",
    alignItems: "center",
    gap: "15px",
  },
  title: {
    margin: 0,
    fontSize: "24px",
  },
  createBtn: {
    background: "#1976d2",
    color: "#fff",
    border: "none",
    padding: "10px 16px",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "14px",
  },
  logoutBtn: {
    background: "transparent",
    color: "#d32f2f",
    border: "1px solid #d32f2f",
    padding: "9px 14px",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "14px",
  },
  card: {
    background: "#fff",
    padding: "20px",
    borderRadius: "10px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
  },
  th: {
    textAlign: "left",
    padding: "12px",
    backgroundColor: "#f0f2f5",
    borderBottom: "2px solid #ddd",
  },
  td: {
    textAlign: "left",
    padding: "12px",
    borderBottom: "1px solid #eee",
  },
  editBtn: {
    background: "#0288d1",
    color: "#fff",
    border: "none",
    padding: "6px 10px",
    borderRadius: "4px",
    cursor: "pointer",
    fontSize: "13px",
  },
  empty: {
    textAlign: "center",
    padding: "20px",
    color: "#888",
  },
  paid: {
    color: "#2e7d32",
    fontWeight: "bold",
  },
  unpaid: {
    color: "#d32f2f",
    fontWeight: "bold",
  },
  pending: {
    color: "#ed6c02",
    fontWeight: "bold",
  },
};

function Home() {
  const [invoices, setInvoices] = useState([]);
  const navigate = useNavigate();

  const fetchInvoices = async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/");
      return;
    }

    const response = await fetch("http://localhost:5000/api/invoices", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const text = await response.text();
    if (!response.ok) return;

    const data = text ? JSON.parse(text) : [];
    setInvoices(data);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  return (
    <div style={styles.page}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.leftHeader}>
          <h2 style={styles.title}>Invoices</h2>
          <button
            style={styles.createBtn}
            onClick={() => navigate("/invoice")}
          >
            + Create Invoice
          </button>
        </div>

        <button style={styles.logoutBtn} onClick={handleLogout}>
          Logout
        </button>
      </div>

      {/* Table */}
      <div style={styles.card}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Invoice No</th>
              <th style={styles.th}>Client</th>
              <th style={styles.th}>Amount</th>
              <th style={styles.th}>Status</th>
              <th style={styles.th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {invoices.length === 0 ? (
              <tr>
                <td colSpan="5" style={styles.empty}>
                  No invoices found
                </td>
              </tr>
            ) : (
              invoices.map((inv) => (
                <tr key={inv.id}>
                  <td style={styles.td}>{inv.invoice_number}</td>
                  <td style={styles.td}>{inv.client_name}</td>
                  <td style={styles.td}>₹{inv.amount}</td>
                  <td style={styles.td}>
                    <span style={styles[inv.status.toLowerCase()]}>
                      {inv.status}
                    </span>
                  </td>
                  <td style={styles.td}>
                    <button
                      style={styles.editBtn}
                      onClick={() => navigate(`/invoice/edit/${inv.id}`)}
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Home;
