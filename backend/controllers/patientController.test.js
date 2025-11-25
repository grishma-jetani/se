// Tell Jest to use the mock version of the DB connection
jest.mock('../db/connection'); 
const db = require('../db/connection'); 

// Import the function we are testing
const { addPatient } = require('./patientController');

// A standard, valid patient data object for input
const validPatientData = {
    PatientID: "P101", 
    FirstName: "Ramesh", 
    LastName: "Kumar", 
    DOB: "1995-05-10", 
    Gender: "M", 
    DoctorID: "D01", 
    BillID: "B01", 
    ContactNumbers: ["9988776655", "8877665544"] // Two contacts
};

// Helper function to mock Express Request (req)
const mockReq = (body = {}) => ({ body });

// Helper function to mock Express Response (res)
const mockRes = () => {
    const res = {};
    // Mock the chained functions like res.status(201).json(...)
    res.status = jest.fn().mockReturnThis(); 
    res.json = jest.fn().mockReturnThis();
    return res;
};

// Reset call history and mock implementation before each test
beforeEach(() => {
    db.query.mockClear(); 
});

// --- Test Suite for U1: addPatient ---
describe('U1: addPatient - Exhaustive Test Cases', () => {
    
    // U1.1: Successful Patient & Contacts Addition (Happy Path)
    test('U1.1: Should successfully insert Patient and Contacts, returning 201', async () => {
        const req = mockReq(validPatientData);
        const res = mockRes();
        
        // Mock the sequence of database calls:
        // 1. INSERT INTO Patient (Success)
        db.query.mockImplementationOnce((sql, values, callback) => {
            expect(sql).toContain('INSERT INTO Patient');
            callback(null, { affectedRows: 1 });
        })
        // 2. INSERT INTO PatientContact (Success)
        .mockImplementationOnce((sql, values, callback) => {
            expect(sql).toContain('INSERT INTO PatientContact');
            // Check that the correct values (multiple rows) are passed
            expect(values[0].length).toBe(validPatientData.ContactNumbers.length); 
            callback(null, { affectedRows: validPatientData.ContactNumbers.length });
        });

        await addPatient(req, res);

        // Assertions
        expect(db.query).toHaveBeenCalledTimes(2);
        expect(res.status).toHaveBeenCalledWith(201);
        expect(res.json).toHaveBeenCalledWith({ message: "Patient and contact numbers added successfully" });
    });

    // U1.2: DB Error on Patient Insert (Simulating Primary Key/Constraint Violation)
    test('U1.2: Should return 500 status on database error during initial patient insertion', async () => {
        const req = mockReq(validPatientData);
        const res = mockRes();
        
        // Mock the 1st query (INSERT INTO Patient) to return a DB error
        const mockDbError = new Error("ER_DUP_ENTRY: Duplicate Patient ID");
        db.query.mockImplementationOnce((sql, values, callback) => {
            callback(mockDbError); 
        });

        await addPatient(req, res);

        // Assertions
        expect(db.query).toHaveBeenCalledTimes(1); // Only the first query runs
        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: "Could not add patient" });
    });

    // U1.3: Partial Success/Error (Patient added, Contacts Fails)
    test('U1.3: Should return 500 status and report partial failure if contacts insertion fails', async () => {
        const req = mockReq(validPatientData);
        const res = mockRes();
        
        // 1. INSERT INTO Patient (Success)
        db.query.mockImplementationOnce((sql, values, callback) => callback(null, { affectedRows: 1 }))
        // 2. INSERT INTO PatientContact (Failure)
        .mockImplementationOnce((sql, values, callback) => {
             callback(new Error("ER_FK_VIOLATION: Foreign key constraint fails on Contact table"));
        });

        await addPatient(req, res);

        // Assertions
        expect(db.query).toHaveBeenCalledTimes(2);
        expect(res.status).toHaveBeenCalledWith(500);
        // Verify the specific error message for partial failure [cite: uploaded:backend/controllers/patientController.js]
        expect(res.json).toHaveBeenCalledWith({ error: "Patient added, but contacts failed" }); 
    });

    // U1.4: Missing Foreign Key (DoctorID Null or Non-existent)
    test('U1.4: Should return 500 due to MySQL constraint error if DoctorID is missing/invalid', async () => {
        // Create input data that would cause a FK error
        const invalidFKData = { ...validPatientData, DoctorID: null };
        const req = mockReq(invalidFKData);
        const res = mockRes();
        
        // 1. INSERT INTO Patient (Failure due to FK constraint)
        const mockFKError = new Error("ER_NO_REFERENCED_ROW_2: Foreign key constraint fails");
        db.query.mockImplementationOnce((sql, values, callback) => {
            callback(mockFKError); 
        });

        await addPatient(req, res);

        // Assertions
        expect(db.query).toHaveBeenCalledTimes(1);
        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: "Could not add patient" });
    });

    // U1.5: Edge Case (Patient added with No Contacts)
    test('U1.5: Should successfully insert Patient with empty contact list and return 201', async () => {
        const noContactData = { ...validPatientData, ContactNumbers: [] };
        const req = mockReq(noContactData);
        const res = mockRes();
        
        // 1. INSERT INTO Patient (Success)
        db.query.mockImplementationOnce((sql, values, callback) => {
            callback(null, { affectedRows: 1 });
        })
        // 2. The second query for PatientContact should also succeed (or sometimes might be skipped 
        .mockImplementationOnce((sql, values, callback) => {
            expect(values[0].length).toBe(0); // Ensure no values are passed for contacts
            callback(null);
        });

        await addPatient(req, res);

        expect(db.query).toHaveBeenCalledTimes(2); 
        expect(res.status).toHaveBeenCalledWith(201);
        expect(res.json).toHaveBeenCalledWith({ message: "Patient and contact numbers added successfully" });
    });
});
