const db = require('../db/connection');

const getAllDoctors = (req, res) => {
  const query = 'SELECT * FROM Doctor';

  db.query(query, (err, results) => {
    if (err) {
      console.error("Error fetching doctors:", err);
      res.status(500).json({ error: "Database error" });
    } else {
      res.json(results);
    }
  });
};

const addDoctor = (req, res) => {
  const { DoctorID, DrFirstName, DrLastName, Department } = req.body;

  const query = `
    INSERT INTO Doctor (DoctorID, DrFirstName, DrLastName, Department)
    VALUES (?, ?, ?, ?)
  `;

  db.query(query, [DoctorID, DrFirstName, DrLastName, Department], (err) => {
    if (err) {
      console.error("Error adding doctor:", err);
      res.status(500).json({ error: "Could not add doctor" });
    } else {
      res.status(201).json({ message: "Doctor added successfully" });
    }
  });
};

const updateDoctor = (req, res) => {
  const doctorID = req.params.id;
  const { DrFirstName, DrLastName, Department } = req.body;

  const query = `
    UPDATE Doctor SET DrFirstName = ?, DrLastName = ?, Department = ?
    WHERE DoctorID = ?
  `;

  db.query(query, [DrFirstName, DrLastName, Department, doctorID], (err) => {
    if (err) {
      console.error("Error updating doctor:", err);
      res.status(500).json({ error: "Failed to update doctor" });
    } else {
      res.json({ message: "Doctor updated successfully" });
    }
  });
};

const deleteDoctor = (req, res) => {
  const doctorID = req.params.id;

  // Optional: prevent delete if assigned to patient/testreport
  const checkQuery = `SELECT * FROM Patient WHERE DoctorID = ?`;

  db.query(checkQuery, [doctorID], (err, result) => {
    if (err) {
      console.error("Error checking dependencies:", err);
      return res.status(500).json({ error: "Error validating doctor" });
    }

    if (result.length > 0) {
      return res.status(400).json({ error: "Doctor assigned to a patient. Cannot delete." });
    }

    db.query(`DELETE FROM Doctor WHERE DoctorID = ?`, [doctorID], (err2) => {
      if (err2) {
        console.error("Error deleting doctor:", err2);
        return res.status(500).json({ error: "Could not delete doctor" });
      }
      res.json({ message: "Doctor deleted successfully" });
    });
  });
};

const getTotalDoctors = (req, res) => {
  db.query("SELECT COUNT(*) AS total FROM Doctor", (err, result) => {
    if (err) return res.status(500).json({ error: err });
    res.json(result[0]);
  });
};

module.exports = {
  getAllDoctors,
  addDoctor,
  updateDoctor,
  deleteDoctor,
  getTotalDoctors
};
