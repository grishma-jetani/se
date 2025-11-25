// U5: getAllPatients Unit Tests (Complex Read & Mapping)

// 1. Setup Jest to mock the database connection
jest.mock('../db/connection'); 
const db = require('../db/connection'); 
const { getAllPatients } = require('./patientController');

// --- Setup Mock Data and Helpers ---
const mockPatients = [
    // Mock data includes fields from the JOIN in patientController.js
    { PatientID: 'P01', FirstName: 'Alice', DoctorID: 'D101', DrFirstName: 'Dr. Z', BillID: 'B1', Amount: 100 },
    { PatientID: 'P02', FirstName: 'Bob', DoctorID: 'D102', DrFirstName: 'Dr. Y', BillID: 'B2', Amount: 200 }
];
const mockContacts = [
    { PatientID: 'P01', ContactNo: '555-1000' }, // Alice's contact 1
    { PatientID: 'P02', ContactNo: '555-2000' }, // Bob's contact
    { PatientID: 'P01', ContactNo: '555-1001' }  // Alice's contact 2
];

const mockReq = () => ({});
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
describe('U5: getAllPatients - Exhaustive Test Cases', () => {
    
    // U5.1: Successful Data Retrieval and Mapping (Happy Path)
    test('U5.1: Should return patients with correctly mapped contact numbers', async () => {
        const res = mockRes();
        
        // MOCK 1 (Patient Query): Takes SQL string and CALLBACK function (2 arguments)
        db.query.mockImplementationOnce((sql, callback) => callback(null, mockPatients));
        
        // MOCK 2 (Contact Query): Takes SQL string and CALLBACK function (2 arguments)
        db.query.mockImplementationOnce((sql, callback) => callback(null, mockContacts));

        await getAllPatients(mockReq(), res);

        // Expected result check (we check if the mapped array structure is correct)
        expect(db.query).toHaveBeenCalledTimes(2);
        expect(res.json).toHaveBeenCalledWith(expect.arrayContaining([
            expect.objectContaining({ PatientID: 'P01', ContactNumbers: ['555-1000', '555-1001'] }),
            expect.objectContaining({ PatientID: 'P02', ContactNumbers: ['555-2000'] })
        ]));
    });

    // U5.2: Edge Case (No Patients Exist)
    test('U5.2: Should return an empty array if no patients are found', async () => {
        const res = mockRes();
        
        // MOCK 1 (Patient Query): Returns empty array
        db.query.mockImplementationOnce((sql, callback) => callback(null, []));
        
        // MOCK 2: This mock is required, even if the logic quickly exits, for Jest to correctly resolve the promise chain.
        db.query.mockImplementationOnce((sql, callback) => callback(null, []));

        await getAllPatients(mockReq(), res);

        // Assertion: The controller must return an empty array
        expect(db.query).toHaveBeenCalledTimes(2); // Since the first query succeeds (returns []), the second (contact) query is still attempted.
        expect(res.json).toHaveBeenCalledWith([]);
    });

    // U5.3: DB Error on fetching Patients (1st Query Failure)
    test('U5.3: Should return 500 status if primary patient query fails', async () => {
        const res = mockRes();
        
        // MOCK 1 (Patient Query): Failure
        db.query.mockImplementationOnce((sql, callback) => callback(new Error("Primary DB Error")));

        await getAllPatients(mockReq(), res);

        // Assertions
        expect(db.query).toHaveBeenCalledTimes(1);
        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: "Database error" });
    });

    // U5.4: DB Error on fetching Contacts (2nd Query Failure)
    test('U5.4: Should return 500 status if contact query fails (secondary query error)', async () => {
        const res = mockRes();
        
        // MOCK 1 (Patient Query): Success
        db.query.mockImplementationOnce((sql, callback) => callback(null, mockPatients));
        // MOCK 2 (Contact Query): Failure
        db.query.mockImplementationOnce((sql, callback) => callback(new Error("Contact Fetch Error")));

        await getAllPatients(mockReq(), res);

        // Assertions
        expect(db.query).toHaveBeenCalledTimes(2);
        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: "Contact fetch error" });
    });
    
    // U5.5: Edge Case (Patients exist but have no associated contacts)
    test('U5.5: Should return patient data with empty ContactNumbers array if no contacts are found', async () => {
        const res = mockRes();
        
        // MOCK 1 (Patient Query): Success
        db.query.mockImplementationOnce((sql, callback) => callback(null, mockPatients));
        // MOCK 2 (Contact Query): Returns empty array
        db.query.mockImplementationOnce((sql, callback) => callback(null, []));

        // Expected result should map mockPatients with empty ContactNumbers, copying all existing fields
        const expectedNoContacts = mockPatients.map(p => ({ ...p, ContactNumbers: [] }));

        await getAllPatients(mockReq(), res);

        // Assertions
        expect(db.query).toHaveBeenCalledTimes(2);
        expect(res.json).toHaveBeenCalledWith(expectedNoContacts);
    });
});