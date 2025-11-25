// U3: addReport Unit Tests (Validation & Multi-Insert)

// 1. Setup Jest to mock the database connection
jest.mock('../db/connection'); 
const db = require('../db/connection'); 
const { addReport } = require('./reportController');

// --- Setup Mock Data and Helpers (Minimal) ---
const mockReportData = { 
    ReportID: 'R301', PatientID: 'P01', DoctorID: 'D101', 
    TestDate: '2024-01-01', TestResult: 'Positive' 
};

const mockReq = (body = {}) => ({ body });
const mockRes = () => {
    const res = {};
    res.status = jest.fn().mockReturnThis(); 
    res.json = jest.fn().mockReturnThis();
    return res;
};

beforeEach(() => {
    db.query.mockClear(); 
});

// --- Test Suite ---
describe('U3: addReport - Exhaustive Test Cases', () => {
    
    // U3.1: Successful Insertion (Happy Path)
    test('U3.1: Should succeed when DoctorID matches assigned DoctorID', async () => {
        const req = mockReq(mockReportData);
        const res = mockRes();
        
        // 1. SELECT DoctorID: Returns D101 (Match)
        db.query.mockImplementationOnce((sql, values, callback) => callback(null, [{ DoctorID: 'D101' }]))
        // 2. INSERT TestReports (Success)
        .mockImplementationOnce((sql, values, callback) => callback(null, { affectedRows: 1 }))
        // 3. INSERT Governs (Success)
        .mockImplementationOnce((sql, values, callback) => callback(null, { affectedRows: 1 }));

        await addReport(req, res);

        expect(db.query).toHaveBeenCalledTimes(3);
        expect(res.json).toHaveBeenCalledWith({ message: "Report added successfully" });
    });

    // U3.2: Validation Failure (Doctor Mismatch)
    test('U3.2: Should return 400 if DoctorID is provided but does NOT match assigned Doctor', async () => {
        const req = mockReq({ ...mockReportData, DoctorID: 'D999' }); // Requesting D999
        const res = mockRes();
        
        // 1. SELECT DoctorID: Returns D101 (The patient's true doctor)
        db.query.mockImplementationOnce((sql, values, callback) => callback(null, [{ DoctorID: 'D101' }]));

        await addReport(req, res);

        // Assertions
        expect(db.query).toHaveBeenCalledTimes(1); // Fails after first check
        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({ 
            error: "Doctor mismatch: Patient P01 is not assigned to Doctor D999" 
        });
    });

    // U3.3: Validation Failure (Patient Not Found)
    test('U3.3: Should return 400 if PatientID does not exist (empty result on check)', async () => {
        const req = mockReq({ ...mockReportData, PatientID: 'P999' }); 
        const res = mockRes();
        
        // 1. SELECT DoctorID: Returns empty array (Patient not found)
        db.query.mockImplementationOnce((sql, values, callback) => callback(null, []));

        await addReport(req, res);

        // Assertions
        expect(db.query).toHaveBeenCalledTimes(1); 
        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({ error: "Patient does not exist" });
    });

    // U3.4: DB Error on inserting TestReports (Step 2 failure)
    test('U3.4: Should return 500 if TestReports insertion fails', async () => {
        const req = mockReq(mockReportData);
        const res = mockRes();
        
        // 1. SELECT DoctorID: Match (Success)
        db.query.mockImplementationOnce((sql, values, callback) => callback(null, [{ DoctorID: 'D101' }]))
        // 2. INSERT TestReports (Failure)
        .mockImplementationOnce((sql, values, callback) => callback(new Error("Report DB Error")));

        await addReport(req, res);

        // Assertions
        expect(db.query).toHaveBeenCalledTimes(2);
        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: "Failed to add report" });
    });

    // U3.5: DB Error on inserting Governs (Step 3 failure)
    test('U3.5: Should return 500 if Governs link insertion fails', async () => {
        const req = mockReq(mockReportData);
        const res = mockRes();
        
        // 1. SELECT DoctorID: Match (Success)
        db.query.mockImplementationOnce((sql, values, callback) => callback(null, [{ DoctorID: 'D101' }]))
        // 2. INSERT TestReports (Success)
        .mockImplementationOnce((sql, values, callback) => callback(null, { affectedRows: 1 }))
        // 3. INSERT Governs (Failure)
        .mockImplementationOnce((sql, values, callback) => callback(new Error("Governs Link Error")));

        await addReport(req, res);

        // Assertions
        expect(db.query).toHaveBeenCalledTimes(3);
        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: "Failed to link doctor to report" });
    });
});