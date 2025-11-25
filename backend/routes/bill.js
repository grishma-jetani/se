const express = require('express');
const router = express.Router();
const billController = require('../controllers/billController');

router.get('/', billController.getAllBills);
router.post('/', billController.addBill);
router.get("/total", billController.getTotalBills);

module.exports = router;
