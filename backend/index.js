const express = require('express');
const cors = require('cors');
const app = express();
const db = require('./db/connection'); 
const patientRoutes = require('./routes/patient');
const doctorRoutes = require('./routes/doctor');
const billRoutes = require('./routes/bill');
const reportRoutes = require('./routes/report');


app.use(cors());
app.use(express.json()); 

app.use('/api/patients', patientRoutes); 
app.use('/api/doctors', doctorRoutes);
app.use('/api/bills', billRoutes);
app.use('/api/reports', reportRoutes);
// Default route
app.get('/', (req, res) => {
    res.send('Hospital Management Backend is Running...');
});

const PORT = 8080;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
