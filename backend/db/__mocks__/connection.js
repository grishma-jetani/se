// backend/db/__mocks__/connection.js
// This file is a mock designed to replace the real connection during unit testing.

const db = {
    // We replace the actual connection function with a dummy function that reports success.
    connect: jest.fn((callback) => {
        callback(null); // Simulate a successful connection without reaching MySQL
    }),
    
    // This is the CRITICAL part: mocking the query function.
    // It's a placeholder that we will customize in each test case
    // to simulate success, failure, or specific returned data (like totals or patient lists).
    query: jest.fn((sql, values, callback) => {
        // Default mock success response:
        callback(null, { affectedRows: 1, insertId: 1, results: [] });
    }),
};

// We export the mock object
module.exports = db;