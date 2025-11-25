// U4: updateDoctor Unit Tests

// 1. Setup Jest to mock the database connection
jest.mock('../db/connection'); 
const db = require('../db/connection'); 
const { updateDoctor } = require('./doctorController');

// --- Setup Mock Data and Helpers (Minimal) ---
const mockUpdateData = { 
    DrFirstName: 'Dr. John', 
    DrLastName: 'Doe', 
    Department: 'Cardiology' 
};

const mockReq = (body = {}, params = {}) => ({ body, params });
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
describe('U4: updateDoctor - Exhaustive Test Cases', () => {
    
    // U4.1: Successful Update (Happy Path)
    test('U4.1: Should successfully update a doctor and return 200', async () => {
        const req = mockReq(mockUpdateData, { id: 'D401' });
        const res = mockRes();
        
        // Mock the UPDATE query as successful (1 row affected)
        db.query.mockImplementationOnce((sql, values, callback) => {
            expect(sql).toContain('UPDATE Doctor SET');
            callback(null, { affectedRows: 1 }); 
        });

        await updateDoctor(req, res);

        expect(db.query).toHaveBeenCalledTimes(1);
        expect(res.json).toHaveBeenCalledWith({ message: "Doctor updated successfully" });
    });

    // U4.2: Doctor Not Found (0 rows affected)
    test('U4.2: Should return 200 even if doctor ID is not found (0 rows affected)', async () => {
        const req = mockReq(mockUpdateData, { id: 'D999' }); // Non-existent ID
        const res = mockRes();
        
        // Mock the UPDATE query resulting in 0 affected rows
        db.query.mockImplementationOnce((sql, values, callback) => {
            callback(null, { affectedRows: 0 }); 
        });

        await updateDoctor(req, res);

        // The controller successfully executes the query but returns 200/success anyway
        expect(db.query).toHaveBeenCalledTimes(1);
        expect(res.json).toHaveBeenCalledWith({ message: "Doctor updated successfully" });
    });

    // U4.3: DB Error during update
    test('U4.3: Should return 500 status on database error during execution', async () => {
        const req = mockReq(mockUpdateData, { id: 'D401' });
        const res = mockRes();
        
        // Mock the UPDATE query to return a DB error
        db.query.mockImplementationOnce((sql, values, callback) => {
            callback(new Error("Database connection error"));
        });

        await updateDoctor(req, res);

        expect(db.query).toHaveBeenCalledTimes(1);
        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: "Failed to update doctor" });
    });
    
    // U4.4: Input Validation (Missing required field in body - DB constraint violation)
    test('U4.4: Should return 500 if a required field like DrFirstName is null/missing', async () => {
        const invalidBody = { ...mockUpdateData, DrFirstName: null };
        const req = mockReq(invalidBody, { id: 'D401' });
        const res = mockRes();
        
        // Mock DB error for NULL/constraint failure
        db.query.mockImplementationOnce((sql, values, callback) => {
            callback(new Error("ER_BAD_NULL_ERROR: Column 'DrFirstName' cannot be null"));
        });

        await updateDoctor(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: "Failed to update doctor" });
    });
    
    // U4.5: Update with Long Input (Testing Column Length Limit)
    test('U4.5: Should return 500 if Department string exceeds column length limit', async () => {
        const tooLongBody = { ...mockUpdateData, Department: 'A'.repeat(300) }; // Assuming length limit is smaller
        const req = mockReq(tooLongBody, { id: 'D401' });
        const res = mockRes();
        
        // Mock DB error for data truncation/too long value
        db.query.mockImplementationOnce((sql, values, callback) => {
            callback(new Error("ER_DATA_TOO_LONG: Data too long for column 'Department'"));
        });

        await updateDoctor(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: "Failed to update doctor" });
    });
});