const db = require('../db/connection');

const getAllBills = (req, res) => {
  db.query('SELECT * FROM Bills', (err, results) => {
    if (err) {
      console.error("Error fetching bills:", err);
      res.status(500).json({ error: "Database error" });
    } else {
      res.json(results);
    }
  });
};

const addBill = (req, res) => {
  const { BillID, Amount } = req.body;

  const query = 'INSERT INTO Bills (BillID, Amount) VALUES (?, ?)';

  db.query(query, [BillID, Amount], (err) => {
    if (err) {
      console.error("Error adding bill:", err);
      res.status(500).json({ error: "Failed to add bill" });
    } else {
      res.status(201).json({ message: "Bill added successfully" });
    }
  });
};

const getTotalBills = (req, res) => {
  db.query("SELECT COUNT(*) AS total FROM Bills", (err, result) => {
    if (err) return res.status(500).json({ error: err });
    res.json(result[0]);
  });
};

module.exports = {
  getAllBills,
  addBill,
  getTotalBills
};
