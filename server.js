const express = require('express');
const mysql = require('mysql2'); // Use the mysql2 package for modern authentication
const cors = require('cors');

const app = express();
const port = 3000;

// --- Middleware ---
// Enable CORS to allow the browser to communicate with the server
app.use(cors());
// Enable the express server to parse JSON formatted request bodies
app.use(express.json());

// --- MySQL Database Configuration ---
// IMPORTANT: Replace 'user' and 'password' with your actual MySQL credentials
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '2005', // Common for local setups, otherwise e.g., 'your_password'
    database: 'hotel_booking_db'
};

// --- Create and Test Database Connection ---
const db = mysql.createConnection(dbConfig);

db.connect(err => {
    if (err) {
        console.error('!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!');
        console.error('!!! FAILED TO CONNECT TO MYSQL DATABASE !!!');
        console.error('!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!');
        console.error('Error:', err.message);
        console.error('Please ensure MySQL is running and the credentials in dbConfig are correct.');
        return;
    }
    console.log('Successfully connected to the MySQL database.');
});

// --- API Routes ---

// GET: Fetch all bookings
app.get('/bookings', (req, res) => {
    const sql = 'SELECT * FROM bookings ORDER BY checkin_date ASC';
    db.query(sql, (err, results) => {
        if (err) {
            console.error("SERVER ERROR: Could not fetch bookings.", err);
            return res.status(500).json({ message: 'Error fetching bookings from the database.' });
        }
        console.log("SERVER LOG: Successfully fetched all bookings.");
        res.status(200).json(results);
    });
});

// POST: Create a new booking
app.post('/book', (req, res) => {
    const { name, email, room_type, checkin, checkout } = req.body;

    // Server-side validation
    if (!name || !email || !room_type || !checkin || !checkout) {
        return res.status(400).json({ message: 'Missing required booking information.' });
    }

    const sql = 'INSERT INTO bookings (name, email, room_type, checkin_date, checkout_date) VALUES (?, ?, ?, ?, ?)';
    const values = [name, email, room_type, checkin, checkout];

    db.query(sql, values, (err, result) => {
        if (err) {
            console.error("SERVER ERROR: Could not create the booking.", err);
            return res.status(500).json({ message: 'Error creating booking in the database.' });
        }
        console.log(`SERVER LOG: New booking created with ID: ${result.insertId}`);
        res.status(201).json({ message: 'Booking confirmed successfully!', bookingId: result.insertId });
    });
});

// DELETE: Cancel a booking by its ID
app.delete('/cancel/:id', (req, res) => {
    const { id } = req.params;
    const sql = 'DELETE FROM bookings WHERE id = ?';

    db.query(sql, [id], (err, result) => {
        if (err) {
            console.error(`SERVER ERROR: Could not delete booking with ID ${id}.`, err);
            return res.status(500).json({ message: 'Error cancelling booking.' });
        }
        if (result.affectedRows === 0) {
            // This handles the case where the booking ID does not exist
            return res.status(404).json({ message: 'Booking not found.' });
        }
        console.log(`SERVER LOG: Booking deleted with ID: ${id}`);
        res.status(200).json({ message: 'Booking successfully cancelled.' });
    });
});

// --- Start the Server ---
app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});

