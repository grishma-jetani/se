const db = require('../db/connection');

// Get all patients
const getAllPatients = (req, res) => {
  const patientQuery = `
    SELECT p.*, d.DrFirstName, d.DrLastName, b.Amount
    FROM Patient p
    LEFT JOIN Doctor d ON p.DoctorID = d.DoctorID
    LEFT JOIN Bills b ON p.BillID = b.BillID
  `;

  db.query(patientQuery, (err, patients) => {
    if (err) {
      console.error("Error fetching patients:", err);
      res.status(500).json({ error: "Database error" });
      return;
    }

    // Now fetch contact numbers
    const contactQuery = `
      SELECT * FROM PatientContact
    `;

    db.query(contactQuery, (err2, contacts) => {
      if (err2) {
        console.error("Error fetching contacts:", err2);
        res.status(500).json({ error: "Contact fetch error" });
        return;
      }

      // Attach contact numbers to patients
      const patientMap = {};
      patients.forEach(patient => {
        patient.ContactNumbers = [];
        patientMap[patient.PatientID] = patient;
      });

      contacts.forEach(contact => {
        if (patientMap[contact.PatientID]) {
          patientMap[contact.PatientID].ContactNumbers.push(contact.ContactNo);
        }
      });

      res.json(Object.values(patientMap));
    });
  });
};


// Add new patient
const addPatient = (req, res) => {
  const { PatientID, FirstName, LastName, DOB, Gender, DoctorID, BillID, ContactNumbers } = req.body;

  const patientQuery = `
    INSERT INTO Patient (PatientID, FirstName, LastName, DOB, Gender, DoctorID, BillID)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;

  db.query(
    patientQuery,
    [PatientID, FirstName, LastName, DOB, Gender, DoctorID, BillID],
    (err, result) => {
      if (err) {
        console.error("Error adding patient:", err);
        res.status(500).json({ error: "Could not add patient" });
      } else {
        // Now insert contact numbers
        const contactQuery = `INSERT INTO PatientContact (PatientID, ContactNo) VALUES ?`;

        const contactValues = ContactNumbers.map((number) => [PatientID, number]);

        db.query(contactQuery, [contactValues], (err2) => {
          if (err2) {
            console.error("Error inserting contact numbers:", err2);
            res.status(500).json({ error: "Patient added, but contacts failed" });
          } else {
            res.status(201).json({ message: "Patient and contact numbers added successfully" });
          }
        });
      }
    }
  );
};

const updatePatient = (req, res) => {
  const patientID = req.params.id;
  const { FirstName, LastName, DOB, Gender, DoctorID, BillID, ContactNumbers } = req.body;

  const updateQuery = `
    UPDATE Patient SET FirstName = ?, LastName = ?, DOB = ?, Gender = ?, DoctorID = ?, BillID = ?
    WHERE PatientID = ?
  `;

  db.query(updateQuery, [FirstName, LastName, DOB, Gender, DoctorID, BillID, patientID], (err) => {
    if (err) {
      console.error("Error updating patient:", err);
      res.status(500).json({ error: "Failed to update patient" });
    } else {
      // Update contacts: delete old and insert new
      db.query(`DELETE FROM PatientContact WHERE PatientID = ?`, [patientID], (err2) => {
        if (err2) {
          console.error("Error clearing contacts:", err2);
          return res.status(500).json({ error: "Failed to update contacts" });
        }

        const contactValues = ContactNumbers.map(number => [patientID, number]);
        db.query(`INSERT INTO PatientContact (PatientID, ContactNo) VALUES ?`, [contactValues], (err3) => {
          if (err3) {
            console.error("Error inserting new contacts:", err3);
            return res.status(500).json({ error: "Failed to reinsert contacts" });
          }
          res.json({ message: "Patient updated successfully" });
        });
      });
    }
  });
};

const deletePatient = (req, res) => {
  const patientID = req.params.id;

  // Step 1: Check if patient has any reports
  const checkReports = `SELECT ReportID FROM TestReports WHERE PatientID = ?`;
  db.query(checkReports, [patientID], (err, results) => {
    if (err) {
      console.error("Error checking reports:", err);
      return res.status(500).json({ error: "Server error while checking reports" });
    }

    if (results.length > 0) {
      return res.status(400).json({ error: "Cannot delete patient: test reports exist" });
    }

    // Step 2: Delete contact numbers
    const deleteContacts = `DELETE FROM PatientContact WHERE PatientID = ?`;
    db.query(deleteContacts, [patientID], (err2) => {
      if (err2) {
        console.error("Error deleting contacts:", err2);
        return res.status(500).json({ error: "Failed to delete contacts" });
      }

      // Step 3: Delete patient (even if linked to a doctor)
      const deletePatient = `DELETE FROM Patient WHERE PatientID = ?`;
      db.query(deletePatient, [patientID], (err3) => {
        if (err3) {
          console.error("Error deleting patient:", err3);
          return res.status(500).json({ error: "Failed to delete patient" });
        }

        res.json({ message: "Patient deleted successfully" });
      });
    });
  });
};

const getTotalPatients = (req, res) => {
  db.query("SELECT COUNT(*) AS total FROM Patient", (err, result) => {
    if (err) return res.status(500).json({ error: err });
    res.json(result[0]);
  });
};

module.exports = {
    getAllPatients,
    addPatient,
    updatePatient,
    deletePatient,
    getTotalPatients
};
