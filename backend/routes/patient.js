const express = require('express');
const router = express.Router();
const patientController = require('../controllers/patientController');

// Route: Get all patients
router.get('/', patientController.getAllPatients);

// Route: Add a new patient
router.post('/', patientController.addPatient);

// Route: Edit patient
router.put('/:id', patientController.updatePatient);

// Route: Delete patient
router.delete('/:id', patientController.deletePatient);

router.get("/total", patientController.getTotalPatients);


module.exports = router;
