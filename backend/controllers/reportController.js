const db = require('../db/connection');

const getAllReports = (req, res) => {
  const query = `
    SELECT 
    tr.ReportID,
    tr.PatientID,
    tr.TestDate,
    tr.TestResult,
    p.FirstName AS PatientFirstName,
    d.DrFirstName AS DoctorFirstName,
    g.DoctorID
    FROM TestReports tr
    LEFT JOIN Patient p ON tr.PatientID = p.PatientID
    LEFT JOIN Governs g ON tr.ReportID = g.ReportID
    LEFT JOIN Doctor d ON g.DoctorID = d.DoctorID

  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error("Error fetching reports:", err);
      res.status(500).json({ error: "Database error" });
    } else {
      res.json(results);
    }
  });
};

const addReport = (req, res) => {
  const { ReportID, PatientID, DoctorID, TestDate, TestResult } = req.body;

  // Step 1: Check if the doctor is assigned to the patient
  const checkDoctorQuery = `SELECT DoctorID FROM Patient WHERE PatientID = ?`;

  db.query(checkDoctorQuery, [PatientID], (err, results) => {
    if (err) {
      console.error("Error checking patient-doctor:", err);
      return res.status(500).json({ error: "Database error" });
    }

    if (results.length === 0) {
      return res.status(400).json({ error: "Patient does not exist" });
    }

    const assignedDoctor = results[0].DoctorID;

    if (assignedDoctor !== DoctorID) {
      return res.status(400).json({ error: `Doctor mismatch: Patient ${PatientID} is not assigned to Doctor ${DoctorID}` });
    }

    // Step 2: Insert into TestReports
    const insertReport = `INSERT INTO TestReports (ReportID, PatientID, TestDate, TestResult) VALUES (?, ?, ?, ?)`;
    db.query(insertReport, [ReportID, PatientID, TestDate, TestResult], (err2) => {
      if (err2) {
        console.error("Error inserting report:", err2);
        return res.status(500).json({ error: "Failed to add report" });
      }

      // Step 3: Insert into Governs (link report to doctor)
      const insertGoverns = `INSERT INTO Governs (DoctorID, ReportID) VALUES (?, ?)`;
      db.query(insertGoverns, [DoctorID, ReportID], (err3) => {
        if (err3) {
          console.error("Error linking doctor to report:", err3);
          return res.status(500).json({ error: "Failed to link doctor to report" });
        }

        res.json({ message: "Report added successfully" });
      });
    });
  });
};

const updateReport = (req, res) => {
  const { ReportID, PatientID, DoctorID, TestDate, TestResult } = req.body;

  // Step 1: Check if the patient is assigned to the given doctor
  const checkQuery = `SELECT DoctorID FROM Patient WHERE PatientID = ?`;

  db.query(checkQuery, [PatientID], (err, results) => {
    if (err) {
      console.error("Error checking doctor assignment:", err);
      return res.status(500).json({ error: "Failed to validate doctor-patient relationship" });
    }

    if (results.length === 0) {
      return res.status(400).json({ error: "Patient does not exist" });
    }

    const assignedDoctor = results[0].DoctorID;

    if (assignedDoctor !== DoctorID) {
      return res.status(400).json({ error: `Doctor mismatch: Patient ${PatientID} is assigned to Doctor ${assignedDoctor}, not ${DoctorID}` });
    }

    // Step 2: Update TestReports
    const updateReportQuery = `UPDATE TestReports SET PatientID=?, TestDate=?, TestResult=? WHERE ReportID=?`;
    db.query(updateReportQuery, [PatientID, TestDate, TestResult, ReportID], (err2) => {
      if (err2) {
        console.error("Error updating report:", err2);
        return res.status(500).json({ error: "Failed to update report" });
      }

      // Step 3: Update Governs table
      const updateGovernsQuery = `UPDATE Governs SET DoctorID=? WHERE ReportID=?`;
      db.query(updateGovernsQuery, [DoctorID, ReportID], (err3) => {
        if (err3) {
          console.error("Error updating governs:", err3);
          return res.status(500).json({ error: "Failed to update doctor-report link" });
        }

        res.json({ message: "Report updated successfully" });
      });
    });
  });
};

const deleteReport = (req, res) => {
  const reportID = req.params.id;

  
  db.query(`DELETE FROM Governs WHERE ReportID = ?`, [reportID], (err1) => {
    if (err1) {
      console.error("Error deleting governs:", err1);
      return res.status(500).json({ error: "Failed to delete governs" });
    }

    db.query(`DELETE FROM TestReports WHERE ReportID = ?`, [reportID], (err2) => {
      if (err2) {
        console.error("Error deleting report:", err2);
        return res.status(500).json({ error: "Failed to delete report" });
      }

      res.json({ message: "Report deleted successfully" });
    });
  });
};

const getTotalReports = (req, res) => {
  db.query("SELECT COUNT(*) AS total FROM TestReports", (err, result) => {
    if (err) return res.status(500).json({ error: err });
    res.json(result[0]);
  });
};
module.exports = {
  getAllReports,
  addReport,
  updateReport,
  deleteReport,
  getTotalReports
};
