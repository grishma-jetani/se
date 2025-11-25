// U2: deletePatient Unit Tests

// 1. Setup Jest to mock the database connection
jest.mock('../db/connection'); 
const db = require('../db/connection'); 

// 2. Import the single function to test
const { deletePatient } = require('./patientController');

// --- Helper Functions ---
const mockReq = (params = {}) => ({ params });

const mockRes = () => {
    const res = {};
    res.status = jest.fn().mockReturnThis(); 
    res.json = jest.fn().mockReturnThis();
    return res;
};

// Reset call history before each test
beforeEach(() => {
    db.query.mockClear(); 
});

// --- Test Suite for U2: deletePatient ---
describe('U2: deletePatient - Exhaustive Test Cases', () => {
    const patientID = 'P202';
    const req = mockReq({ id: patientID });

    // U2.1: Deletion Blocked (Reports Exist)
    test('U2.1: Should return 400 if patient has existing reports (Dependency Check Fail)', async () => {
        const res = mockRes();
        
        // Mock 1st query (SELECT TestReports) to return a record (dependency found)
        db.query.mockImplementationOnce((sql, values, callback) => {
            callback(null, [{ ReportID: 'R001' }]); // Simulate report found
        });

        await deletePatient(req, res);

        // Assertions
        expect(db.query).toHaveBeenCalledTimes(1); // Should fail immediately after check
        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({ error: "Cannot delete patient: test reports exist" });
    });

    // U2.2: Successful Deletion (Happy Path: 3 sequential queries successful)
    test('U2.2: Should delete contacts and patient, returning 200 on no dependencies', async () => {
        const res = mockRes();
        
        // 1. SELECT TestReports (No reports found: dependency check passes)
        db.query.mockImplementationOnce((sql, values, callback) => callback(null, []))
        // 2. DELETE FROM PatientContact (Success)
        .mockImplementationOnce((sql, values, callback) => callback(null, { affectedRows: 1 }))
        // 3. DELETE FROM Patient (Success)
        .mockImplementationOnce((sql, values, callback) => callback(null, { affectedRows: 1 }));

        await deletePatient(req, res);

        // Assertions
        expect(db.query).toHaveBeenCalledTimes(3);
        expect(res.json).toHaveBeenCalledWith({ message: "Patient deleted successfully" });
        expect(res.status).not.toHaveBeenCalledWith(400); 
        expect(res.status).not.toHaveBeenCalledWith(500); 
    });
    
    // U2.3: Error Deleting Contacts (Partial Failure)
    test('U2.3: Should return 500 if contact deletion fails (Step 2 failure)', async () => {
        const res = mockRes();
        
        // 1. SELECT TestReports (Success, no reports)
        db.query.mockImplementationOnce((sql, values, callback) => callback(null, []))
        // 2. DELETE FROM PatientContact (Failure)
        .mockImplementationOnce((sql, values, callback) => callback(new Error("Contact Deletion Failed")));

        await deletePatient(req, res);

        // Assertions
        expect(db.query).toHaveBeenCalledTimes(2);
        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: "Failed to delete contacts" });
    });
    
    // U2.4: Error Deleting Patient (Final Step Failure)
    test('U2.4: Should return 500 if patient deletion fails (Step 3 failure)', async () => {
        const res = mockRes();
        
        // 1. SELECT TestReports (Success, no reports)
        db.query.mockImplementationOnce((sql, values, callback) => callback(null, []))
        // 2. DELETE FROM PatientContact (Success)
        .mockImplementationOnce((sql, values, callback) => callback(null, { affectedRows: 1 }))
        // 3. DELETE FROM Patient (Failure)
        .mockImplementationOnce((sql, values, callback) => callback(new Error("Patient Deletion Failed")));

        await deletePatient(req, res);

        // Assertions
        expect(db.query).toHaveBeenCalledTimes(3);
        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: "Failed to delete patient" });
    });
    
    // U2.5: Patient Not Found (Edge Case)
    test('U2.5: Should still return 200 even if the patient ID does not exist in the database', async () => {
        const res = mockRes();
        
        // 1. SELECT TestReports (Success, no reports)
        db.query.mockImplementationOnce((sql, values, callback) => callback(null, []))
        // 2. DELETE FROM PatientContact (Success, 0 rows affected)
        .mockImplementationOnce((sql, values, callback) => callback(null, { affectedRows: 0 }))
        // 3. DELETE FROM Patient (Success, 0 rows affected)
        .mockImplementationOnce((sql, values, callback) => callback(null, { affectedRows: 0 }));

        await deletePatient(req, res);

        // Assertions (The controller successfully completes the request without internal error)
        expect(res.json).toHaveBeenCalledWith({ message: "Patient deleted successfully" });
        expect(res.status).not.toHaveBeenCalledWith(500);
    });
});