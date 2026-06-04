// Load environment variables from .env file
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');
const bcrypt = require('bcrypt');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const nodemailer = require('nodemailer');
const QRCode = require('qrcode');
const PDFDocument = require('pdfkit');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'DUMMY_KEY');
const geminiModel = genAI.getGenerativeModel({ model: 'gemini-3.5-flash' });

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Helper to format date parts safely
function formatDateParts(dateVal) {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    if (!dateVal) {
        const today = new Date();
        return {
            yyyy: today.getFullYear(),
            mm: String(today.getMonth() + 1).padStart(2, '0'),
            dd: String(today.getDate()).padStart(2, '0'),
            monthName: months[today.getMonth()]
        };
    }
    
    // Check if it's a string matching YYYY-MM-DD
    if (typeof dateVal === 'string') {
        const match = dateVal.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (match) {
            const y = parseInt(match[1]);
            const m = parseInt(match[2]) - 1;
            const day = parseInt(match[3]);
            return {
                yyyy: y,
                mm: String(m + 1).padStart(2, '0'),
                dd: String(day).padStart(2, '0'),
                monthName: months[m]
            };
        }
    }
    
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) {
        const today = new Date();
        return {
            yyyy: today.getFullYear(),
            mm: String(today.getMonth() + 1).padStart(2, '0'),
            dd: String(today.getDate()).padStart(2, '0'),
            monthName: months[today.getMonth()]
        };
    }
    
    return {
        yyyy: d.getFullYear(),
        mm: String(d.getMonth() + 1).padStart(2, '0'),
        dd: String(d.getDate()).padStart(2, '0'),
        monthName: months[d.getMonth()]
    };
}

// Helper to generate the QR Code and the PDF ticket
function generateTicketPDF({ bookingId, movieName, seatsString, totalSeats, totalPrice, bookingDate }, callback) {
    const tempDir = path.join(__dirname, 'temp');
    if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
    }
    
    const qrPath = path.join(tempDir, `qr-${bookingId}.png`);
    const pdfPath = path.join(tempDir, `ticket-${bookingId}.pdf`);

    const { yyyy, mm, dd, monthName } = formatDateParts(bookingDate);
    const qrBookingDate = `${yyyy}-${mm}-${dd}`;
    const pdfBookingDate = `${dd}-${monthName}-${yyyy}`;

    const qrData = JSON.stringify({
        bookingId: Number(bookingId),
        movie: movieName,
        seats: seatsString,
        totalPrice: Number(totalPrice),
        bookingDate: qrBookingDate
    });

    QRCode.toFile(qrPath, qrData, { width: 150 }, (qrErr) => {
        if (qrErr) {
            return callback(qrErr);
        }

        const doc = new PDFDocument({ size: 'A6', margin: 20 });
        const writeStream = fs.createWriteStream(pdfPath);

        writeStream.on('finish', () => {
            callback(null, { pdfPath, qrPath });
        });

        writeStream.on('error', (streamErr) => {
            callback(streamErr);
        });

        doc.pipe(writeStream);

        // Title
        doc.font('Helvetica-Bold').fontSize(14).text("MOVIE TICKET", { align: 'center' });
        doc.moveDown(0.3);

        // Divider
        doc.moveTo(20, doc.y).lineTo(doc.page.width - 20, doc.y).strokeColor('#cccccc').lineWidth(1).stroke();
        doc.moveDown(0.4);

        // Movie Info
        doc.font('Helvetica').fontSize(8).fillColor('#666666').text("Movie:");
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#000000').text(movieName);
        doc.moveDown(0.3);

        doc.font('Helvetica').fontSize(8).fillColor('#666666').text("Booking ID:");
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#000000').text(String(bookingId));
        doc.moveDown(0.3);

        doc.font('Helvetica').fontSize(8).fillColor('#666666').text("Seats:");
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#000000').text(seatsString);
        doc.moveDown(0.3);

        doc.font('Helvetica').fontSize(8).fillColor('#666666').text("Total Seats:");
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#000000').text(String(totalSeats));
        doc.moveDown(0.3);

        doc.font('Helvetica').fontSize(8).fillColor('#666666').text("Total Price:");
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#000000').text(`₹${totalPrice}`);
        doc.moveDown(0.3);

        doc.font('Helvetica').fontSize(8).fillColor('#666666').text("Booking Date:");
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#000000').text(pdfBookingDate);
        doc.moveDown(0.5);

        // QR Code
        const qrWidth = 80;
        const xPos = (doc.page.width - qrWidth) / 2;
        doc.image(qrPath, xPos, doc.y, { width: qrWidth });

        doc.end();
    });
}

const app = express();

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'admin123',
    database: 'mydb'
});

db.connect((err) => {

    if (err) {
        console.log("Database connection failed");
        return;
    }

    console.log("Database connected");

    // Auto-seed admin and movies
    seedAdmin();
    seedMovies();
});

function seedAdmin() {
    db.query("SELECT * FROM ADMINS WHERE USERNAME = 'admin'", (err, results) => {
        if (err) {
            console.error("Error checking admin user:", err.message);
            return;
        }
        if (results.length === 0) {
            bcrypt.hash("admin123", 10, (hashErr, hashedPassword) => {
                if (hashErr) {
                    console.error("Error hashing admin password:", hashErr.message);
                    return;
                }
                const insertQuery = "INSERT INTO ADMINS (USERNAME, PASSWORD) VALUES ('admin', ?)";
                db.query(insertQuery, [hashedPassword], (insertErr) => {
                    if (insertErr) {
                        console.error("Error seeding admin user:", insertErr.message);
                    } else {
                        console.log("Default admin seeded successfully.");
                    }
                });
            });
        } else {
            console.log("Admin user 'admin' already exists.");
        }
    });
}

function seedMovies() {
    const defaultMovies = [
        {
            name: 'Interstellar',
            desc: 'Sci-Fi Adventure. A team of explorers travel through a wormhole in search of a new home.',
            price: 250,
            date: '2026-07-10',
            time: '18:00:00',
            seats: 100,
            imageUrl: '/posters/interstellar.jpg'
        },
        {
            name: 'Inception',
            desc: 'Mind-Bending Thriller. A thief who steals corporate secrets through dream-sharing technology.',
            price: 240,
            date: '2026-07-11',
            time: '20:30:00',
            seats: 100,
            imageUrl: '/posters/inception.jpg'
        },
        {
            name: 'The Dark Knight',
            desc: 'Action Crime Drama. Batman faces the Joker, a mastermind of chaos and anarchy in Gotham.',
            price: 220,
            date: '2026-07-12',
            time: '21:00:00',
            seats: 100,
            imageUrl: '/posters/darkknight.jpg'
        },
        {
            name: 'Oppenheimer',
            desc: 'Historical Drama. The story of J. Robert Oppenheimer and his role in the Manhattan Project.',
            price: 300,
            date: '2026-07-13',
            time: '14:00:00',
            seats: 100,
            imageUrl: '/posters/oppenheimer.jpg'
        },
        {
            name: 'Dune Part Two',
            desc: 'Epic Sci-Fi Adventure. Paul Atreides travels to the most dangerous planet in the universe.',
            price: 280,
            date: '2026-07-14',
            time: '17:00:00',
            seats: 100,
            imageUrl: '/posters/dune2.jpg'
        },
        {
            name: 'Avengers Endgame',
            desc: 'Superhero Action. The Avengers assemble to reverse Thanos\' actions and restore balance.',
            price: 270,
            date: '2026-07-15',
            time: '19:00:00',
            seats: 100,
            imageUrl: '/posters/endgame.jpg'
        }
    ];

    defaultMovies.forEach(movie => {
        db.query("SELECT * FROM EVENTS WHERE EVENTNAME = ?", [movie.name], (err, results) => {
            if (err) {
                console.error(`Error checking movie ${movie.name}:`, err.message);
                return;
            }
            if (results.length === 0) {
                const insertQuery = "INSERT INTO EVENTS (EVENTNAME, DESCRIPTION, PRICE, EVENTDATE, EVENTTIME, TOTALSEATS, IMAGEURL) VALUES (?, ?, ?, ?, ?, ?, ?)";
                db.query(insertQuery, [movie.name, movie.desc, movie.price, movie.date, movie.time, movie.seats, movie.imageUrl], (insertErr) => {
                    if (insertErr) {
                        console.error(`Error seeding movie ${movie.name}:`, insertErr.message);
                    } else {
                        console.log(`Movie ${movie.name} seeded successfully.`);
                    }
                });
            }
        });
    });
}

app.get('/events', (req, res) => {

    const query = `
        SELECT
            e.*,
            (
                e.TOTALSEATS -
                COALESCE(SUM(b.TOTALSEAT),0)
            ) AS AVAILABLESEATS
        FROM EVENTS e
        LEFT JOIN BOOKINGS b
        ON e.EVENTID = b.EVENTID
        GROUP BY e.EVENTID
    `;

    db.query(query, (err, results) => {

        if (err) {

            return res.status(500).json({
                message: "Database Error"
            });

        }

        res.json(results);

    });

});


app.post("/register", (req, res) => {

    const { username, email, password, phone } = req.body;

    bcrypt.hash(password, 10, (hashErr, hashedPassword) => {

        if (hashErr) {

            return res.status(500).json({
                message: "Password hashing failed"
            });

        }

        const query =
            "INSERT INTO USERS (USERNAME, EMAIL, PASSWORD, PHONE) VALUES (?, ?, ?, ?)";

        db.query(
            query,
            [username, email, hashedPassword, phone],
            (err) => {

                if (err) {

                    if (err.code === "ER_DUP_ENTRY") {

                        if (err.sqlMessage.includes("unique_username")) {

                            return res.status(400).json({
                                message: "Username already exists"
                            });

                        }

                        if (err.sqlMessage.includes("unique_email")) {

                            return res.status(400).json({
                                message: "Email already exists"
                            });

                        }

                        return res.status(400).json({
                            message: "Username or Email already exists"
                        });

                    }

                    return res.status(500).json({
                        message: "Database Error"
                    });

                }

                res.json({
                    message: "User registered successfully"
                });

            }
        );

    });

});


app.post("/login", (req, res) => {

    const { username, password } = req.body;

    const query =
        "SELECT * FROM USERS WHERE USERNAME = ?";

    db.query(
        query,
        [username],
        (err, results) => {

            if (err) {

                return res.status(500).json({
                    message: "Database Error"
                });

            }

            if (results.length === 0) {

                return res.status(401).json({
                    message: "Invalid username or password"
                });

            }

            const user = results[0];

            bcrypt.compare(
                password,
                user.PASSWORD,
                (compareErr, match) => {

                    if (compareErr) {

                        return res.status(500).json({
                            message: "Database Error"
                        });

                    }

                    if (!match) {

                        return res.status(401).json({
                            message: "Invalid username or password"
                        });

                    }

                    return res.json({
                        message: "Login successful",
                        userId: user.USERID,
                        username: user.USERNAME
                    });

                }
            );

        }
    );

});


app.get("/booked-seats/:eventId", (req, res) => {

    const { eventId } = req.params;

    const query =
        "SELECT BOOKEDSEAT FROM BOOKINGS WHERE EVENTID = ?";

    db.query(query, [eventId], (err, results) => {

        if (err) {

            return res.status(500).json({
                message: "Database Error"
            });

        }

        let bookedSeats = [];

        results.forEach((row) => {

            bookedSeats.push(
                ...row.BOOKEDSEAT.split(",")
            );

        });

        res.json(bookedSeats);

    });

});

app.post("/booking", (req, res) => {

    const {
        userId,
        eventId,
        selectedSeats,
        totalSeats,
        totalPrice
    } = req.body;

    const bookedSeats = selectedSeats.join(",");
    const normalizedSelectedSeats = selectedSeats.map((seat) =>
        String(seat).trim()
    );

    db.query("LOCK TABLES BOOKINGS WRITE", (lockErr) => {

        if (lockErr) {

            console.log(lockErr);

            return res.status(500).json({
                message: "Booking failed"
            });

        }

        const releaseLockAndRespond = (statusCode, payload) => {

            db.query("UNLOCK TABLES", (unlockErr) => {

                if (unlockErr) {
                    console.log(unlockErr);
                }

                return res.status(statusCode).json(payload);
            });

        };

        const seatsQuery =
            "SELECT BOOKEDSEAT FROM BOOKINGS WHERE EVENTID = ?";

        db.query(seatsQuery, [eventId], (seatsErr, results) => {

            if (seatsErr) {

                console.log(seatsErr);

                return releaseLockAndRespond(500, {
                    message: "Booking failed"
                });

            }

            const existingSeats = new Set();

            results.forEach((row) => {
                row.BOOKEDSEAT.split(",").forEach((seat) => {
                    existingSeats.add(seat.trim());
                });
            });

            const hasDuplicateSeat = normalizedSelectedSeats.some((seat) =>
                existingSeats.has(seat)
            );

            if (hasDuplicateSeat) {
                return releaseLockAndRespond(400, {
                    message: "One or more selected seats are already booked"
                });
            }

            const insertQuery =
                "INSERT INTO BOOKINGS (USERID, EVENTID, BOOKEDSEAT, TOTALSEAT, TOTALPRICE, BOOKINGDATE) VALUES (?, ?, ?, ?, ?, CURDATE())";

            db.query(
                insertQuery,
                [
                    userId,
                    eventId,
                    bookedSeats,
                    totalSeats,
                    totalPrice
                ],
                (insertErr, insertResults) => {

                    if (insertErr) {

                        console.log(insertErr);

                        return releaseLockAndRespond(500, {
                            message: "Booking failed"
                        });

                    }

                    db.query("UNLOCK TABLES", (unlockErr) => {
                        if (unlockErr) {
                            console.log("Unlock error:", unlockErr);
                        }

                        const userQuery = "SELECT USERNAME, EMAIL FROM USERS WHERE USERID = ?";
                        db.query(userQuery, [userId], (userErr, userResults) => {
                            if (userErr || !userResults || userResults.length === 0) {
                                console.error("Failed to fetch user email for notification:", userErr);
                                return res.status(200).json({
                                    message: "Booking successful",
                                    bookingId: insertResults.insertId,
                                    emailStatus: "Email failed"
                                });
                            }

                            const { USERNAME, EMAIL } = userResults[0];

                            const eventQuery = "SELECT EVENTNAME FROM EVENTS WHERE EVENTID = ?";
                            db.query(eventQuery, [eventId], (eventErr, eventResults) => {
                                if (eventErr || !eventResults || eventResults.length === 0) {
                                    console.error("Failed to fetch event name for notification:", eventErr);
                                    return res.status(200).json({
                                        message: "Booking successful",
                                        bookingId: insertResults.insertId,
                                        emailStatus: "Email failed"
                                    });
                                }

                                const movieName = eventResults[0].EVENTNAME;

                                const bookingId = insertResults.insertId;
                                const bookingDate = new Date();

                                generateTicketPDF({
                                    bookingId,
                                    movieName,
                                    seatsString: bookedSeats,
                                    totalSeats,
                                    totalPrice,
                                    bookingDate
                                }, (pdfErr, paths) => {
                                    const mailOptions = {
                                        from: process.env.EMAIL_USER,
                                        to: EMAIL,
                                        subject: "Movie Ticket Booking Confirmation",
                                        text: `Hello ${USERNAME},\n\nYour booking has been confirmed.\n\nMovie:\n${movieName}\n\nSeats:\n${bookedSeats}\n\nTotal Price:\n₹${totalPrice}\n\nBooking ID:\n${bookingId}\n\nYour ticket PDF is attached.\n\nEnjoy your movie!`
                                    };

                                    if (pdfErr) {
                                        console.error("PDF generation failed for email confirmation:", pdfErr);
                                    } else {
                                        mailOptions.attachments = [
                                            {
                                                filename: "MovieTicket.pdf",
                                                path: paths.pdfPath
                                            }
                                        ];
                                    }

                                    transporter.sendMail(mailOptions, (mailErr, info) => {
                                        if (paths) {
                                            try {
                                                if (fs.existsSync(paths.pdfPath)) fs.unlinkSync(paths.pdfPath);
                                                if (fs.existsSync(paths.qrPath)) fs.unlinkSync(paths.qrPath);
                                            } catch (cleanupErr) {
                                                console.error("Error cleaning up temp ticket files:", cleanupErr);
                                            }
                                        }

                                        if (mailErr) {
                                            console.error("Email sending failed:", mailErr);
                                            return res.status(200).json({
                                                message: "Booking successful",
                                                bookingId: bookingId,
                                                emailStatus: "Email failed"
                                            });
                                        }

                                        console.log("Email sent successfully:", info.response);
                                        return res.status(200).json({
                                            message: "Booking successful",
                                            bookingId: bookingId,
                                            emailStatus: "Email Sent Successfully"
                                        });
                                    });
                                });
                            });
                        });
                    });

                }
            );

        });

    });

});

app.get("/my-bookings/:userId", (req, res) => {

    const { userId } = req.params;

    const query = `
        SELECT
            b.BOOKINGID,
            e.EVENTNAME,
            e.EVENTDATE,
            b.BOOKEDSEAT,
            b.TOTALSEAT,
            b.TOTALPRICE,
            b.BOOKINGDATE
        FROM BOOKINGS b
        JOIN EVENTS e
        ON b.EVENTID = e.EVENTID
        WHERE b.USERID = ?
        ORDER BY b.BOOKINGDATE DESC
    `;

    db.query(query, [userId], (err, results) => {

        if (err) {

            return res.status(500).json({
                message: "Database Error"
            });

        }

        res.json(results);

    });

});

app.get("/download-ticket/:bookingId", (req, res) => {
    const { bookingId } = req.params;
    const { userId } = req.query;

    const bookingQuery = "SELECT * FROM BOOKINGS WHERE BOOKINGID = ?";
    db.query(bookingQuery, [bookingId], (err, bookingResults) => {
        if (err) {
            console.error("Database error fetching booking:", err);
            return res.status(500).json({ message: "Database Error" });
        }

        if (bookingResults.length === 0) {
            return res.status(404).json({ message: "Booking not found" });
        }

        const booking = bookingResults[0];

        // Security check: validate user owns the booking
        if (!userId || Number(booking.USERID) !== Number(userId)) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        // Fetch movie details
        const eventQuery = "SELECT EVENTNAME FROM EVENTS WHERE EVENTID = ?";
        db.query(eventQuery, [booking.EVENTID], (eventErr, eventResults) => {
            if (eventErr || eventResults.length === 0) {
                console.error("Error fetching event for ticket download:", eventErr);
                return res.status(500).json({ message: "Error retrieving movie details" });
            }

            const movieName = eventResults[0].EVENTNAME;

            // Generate PDF dynamically
            generateTicketPDF({
                bookingId: booking.BOOKINGID,
                movieName,
                seatsString: booking.BOOKEDSEAT,
                totalSeats: booking.TOTALSEAT,
                totalPrice: booking.TOTALPRICE,
                bookingDate: booking.BOOKINGDATE
            }, (pdfErr, paths) => {
                if (pdfErr) {
                    console.error("PDF generation failed:", pdfErr);
                    return res.status(500).json({ message: "Failed to generate ticket PDF" });
                }

                // Return PDF file and clean up temp files afterwards
                res.download(paths.pdfPath, `MovieTicket-${booking.BOOKINGID}.pdf`, (downloadErr) => {
                    if (downloadErr) {
                        console.error("Error during ticket PDF download:", downloadErr);
                    }

                    try {
                        if (fs.existsSync(paths.pdfPath)) fs.unlinkSync(paths.pdfPath);
                        if (fs.existsSync(paths.qrPath)) fs.unlinkSync(paths.qrPath);
                    } catch (cleanupErr) {
                        console.error("Error cleaning up ticket files after download:", cleanupErr);
                    }
                });
            });
        });
    });
});

app.post("/chat", async (req, res) => {
    const { userId, message } = req.body;

    if (!process.env.GEMINI_API_KEY) {
        return res.json({ reply: "I am offline right now because the Gemini API key is not configured in the backend environment." });
    }

    try {
        // Step 1: Detect intent via Gemini
        const intentPrompt = `
You are an intent classifier for a Movie Ticket Booking application.
Analyze the user's message and categorize it into one of these intents:
- "get_available_movies": If they ask what movies are showing/available, or what's on.
- "get_seat_availability": If they ask for remaining seats for a movie.
- "get_latest_booking": If they ask for their latest booking.
- "get_booking_history": If they ask for booking history, all bookings, or previous bookings.
- "cancel_instructions": If they ask how to cancel a booking.
- "download_instructions": If they ask how to download their ticket/PDF.
- "most_popular_movie": If they ask for the most popular or highly booked movie.
- "general_question": If the question is unrelated to the database or requires general help (e.g., asking what a movie is about, greeting, recommending genres).

Analyze this message: "${message}"

You MUST respond with a JSON object in this format (do not include any markdown formatting or code blocks):
{
  "intent": "get_available_movies" | "get_seat_availability" | "get_latest_booking" | "get_booking_history" | "cancel_instructions" | "download_instructions" | "most_popular_movie" | "general_question",
  "movieName": "extracted movie name or null"
}
`;

        const intentResult = await geminiModel.generateContent({
            contents: [{ role: 'user', parts: [{ text: intentPrompt }] }],
            generationConfig: {
                responseMimeType: "application/json"
            }
        });

        const classificationText = intentResult.response.text();
        const { intent, movieName } = JSON.parse(classificationText);

        const handleFriendlyResponse = async (context) => {
            const responsePrompt = `
You are a helpful AI Movie Assistant chatbot for TicketHub.
The user asked: "${message}"
Here is the relevant data retrieved from the database or app state:
${JSON.stringify(context)}

Generate a friendly, helpful response to the user. Do not mention SQL, table names, database schema, or internal code. Format dates and details clearly.
`;
            const finalResult = await geminiModel.generateContent(responsePrompt);
            return res.json({ reply: finalResult.response.text() });
        };

        switch (intent) {
            case "get_available_movies": {
                const query = `
                    SELECT e.EVENTNAME, e.DESCRIPTION, e.PRICE, e.EVENTDATE, e.EVENTTIME,
                           (e.TOTALSEATS - COALESCE(SUM(b.TOTALSEAT), 0)) AS AVAILABLESEATS
                    FROM EVENTS e
                    LEFT JOIN BOOKINGS b ON e.EVENTID = b.EVENTID
                    GROUP BY e.EVENTID
                `;
                db.query(query, async (err, dbResults) => {
                    if (err) {
                        console.error(err);
                        return res.status(500).json({ reply: "Sorry, I encountered a database error while retrieving movies." });
                    }
                    await handleFriendlyResponse(dbResults);
                });
                break;
            }

            case "get_seat_availability": {
                if (!movieName) {
                    return res.json({ reply: "Which movie would you like to check seat availability for?" });
                }
                const query = `
                    SELECT e.EVENTNAME,
                           (e.TOTALSEATS - COALESCE(SUM(b.TOTALSEAT), 0)) AS AVAILABLESEATS
                    FROM EVENTS e
                    LEFT JOIN BOOKINGS b ON e.EVENTID = b.EVENTID
                    WHERE e.EVENTNAME LIKE ?
                    GROUP BY e.EVENTID
                `;
                db.query(query, [`%${movieName}%`], async (err, dbResults) => {
                    if (err) {
                        console.error(err);
                        return res.status(500).json({ reply: "Sorry, I encountered a database error while checking seats." });
                    }
                    await handleFriendlyResponse(dbResults);
                });
                break;
            }

            case "get_latest_booking": {
                if (!userId) {
                    return res.json({ reply: "Please log in to check your latest booking details." });
                }
                const query = `
                    SELECT b.BOOKINGID, e.EVENTNAME, e.EVENTDATE, e.EVENTTIME,
                           b.BOOKEDSEAT, b.TOTALSEAT, b.TOTALPRICE, b.BOOKINGDATE
                    FROM BOOKINGS b
                    JOIN EVENTS e ON b.EVENTID = e.EVENTID
                    WHERE b.USERID = ?
                    ORDER BY b.BOOKINGID DESC
                    LIMIT 1
                `;
                db.query(query, [userId], async (err, dbResults) => {
                    if (err) {
                        console.error(err);
                        return res.status(500).json({ reply: "Sorry, I encountered a database error while retrieving your latest booking." });
                    }
                    await handleFriendlyResponse(dbResults);
                });
                break;
            }

            case "get_booking_history": {
                if (!userId) {
                    return res.json({ reply: "Please log in to view your booking history." });
                }
                const query = `
                    SELECT b.BOOKINGID, e.EVENTNAME, e.EVENTDATE, e.EVENTTIME,
                           b.BOOKEDSEAT, b.TOTALSEAT, b.TOTALPRICE, b.BOOKINGDATE
                    FROM BOOKINGS b
                    JOIN EVENTS e ON b.EVENTID = e.EVENTID
                    WHERE b.USERID = ?
                    ORDER BY b.BOOKINGDATE DESC, b.BOOKINGID DESC
                `;
                db.query(query, [userId], async (err, dbResults) => {
                    if (err) {
                        console.error(err);
                        return res.status(500).json({ reply: "Sorry, I encountered a database error while fetching your booking history." });
                    }
                    await handleFriendlyResponse(dbResults);
                });
                break;
            }

            case "cancel_instructions": {
                await handleFriendlyResponse({
                    instructions: "To cancel a booking: Go to 'My Bookings' from the navigation menu, find the booking you want to cancel in the booking history table, and click the red 'Cancel' button. Note that you will be prompted for confirmation before the cancellation is finalized."
                });
                break;
            }

            case "download_instructions": {
                await handleFriendlyResponse({
                    instructions: "To download your ticket PDF: Click the 'Download Ticket PDF' button on the Confirmation page right after booking. A PDF ticket is also automatically generated and sent as an attachment to your registered email address upon successful booking."
                });
                break;
            }

            case "most_popular_movie": {
                const query = `
                    SELECT e.EVENTNAME, COUNT(b.BOOKINGID) AS BOOKING_COUNT,
                           COALESCE(SUM(b.TOTALSEAT), 0) AS TOTAL_SEATS_BOOKED
                    FROM EVENTS e
                    LEFT JOIN BOOKINGS b ON e.EVENTID = b.EVENTID
                    GROUP BY e.EVENTID
                    ORDER BY TOTAL_SEATS_BOOKED DESC, BOOKING_COUNT DESC
                    LIMIT 1
                `;
                db.query(query, async (err, dbResults) => {
                    if (err) {
                        console.error(err);
                        return res.status(500).json({ reply: "Sorry, I encountered a database error while checking popular movies." });
                    }
                    await handleFriendlyResponse(dbResults);
                });
                break;
            }

            case "general_question":
            default: {
                const systemPrompt = `
You are an AI Movie Assistant chatbot for TicketHub. Respond to the user query: "${message}"
Help them with general questions, recommendations, or greeting messages. Keep the response friendly, brief, and professional.
`;
                const finalResult = await geminiModel.generateContent(systemPrompt);
                return res.json({ reply: finalResult.response.text() });
            }
        }
    } catch (error) {
        console.error("Chatbot error:", error);
        return res.status(500).json({ reply: "Sorry, I had some trouble processing your chat message. Please try again." });
    }
});

app.delete("/cancel-booking/:bookingId", (req, res) => {
    const { bookingId } = req.params;

    const checkQuery = "SELECT * FROM BOOKINGS WHERE BOOKINGID = ?";
    db.query(checkQuery, [bookingId], (checkErr, checkResults) => {
        if (checkErr) {
            return res.status(500).json({
                message: "Database Error"
            });
        }

        if (checkResults.length === 0) {
            return res.status(404).json({
                message: "Booking not found"
            });
        }

        const deleteQuery = "DELETE FROM BOOKINGS WHERE BOOKINGID = ?";
        db.query(deleteQuery, [bookingId], (deleteErr) => {
            if (deleteErr) {
                return res.status(500).json({
                    message: "Database Error"
                });
            }

            res.json({
                message: "Booking cancelled successfully"
            });
        });
    });
});

// Configure Multer Upload Directory
const uploadDir = path.join(__dirname, 'uploads', 'posters');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

// API: Admin Login
app.post('/admin-login', (req, res) => {
    const { username, password } = req.body;
    const query = "SELECT * FROM ADMINS WHERE USERNAME = ?";
    db.query(query, [username], (err, results) => {
        if (err) {
            return res.status(500).json({ message: "Database Error" });
        }
        if (results.length === 0) {
            return res.status(401).json({ message: "Invalid username or password" });
        }
        const admin = results[0];
        bcrypt.compare(password, admin.PASSWORD, (compareErr, match) => {
            if (compareErr) {
                return res.status(500).json({ message: "Database Error" });
            }
            if (!match) {
                return res.status(401).json({ message: "Invalid username or password" });
            }
            return res.json({
                message: "Admin login successful",
                adminId: admin.ADMINID,
                username: admin.USERNAME
            });
        });
    });
});

// API: Upload Poster
app.post('/upload-poster', upload.single('poster'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
    }
    const imageUrl = `/uploads/posters/${req.file.filename}`;
    res.json({ imageUrl });
});

// API: Add Movie
app.post('/add-movie', (req, res) => {
    const { name, description, price, date, time, totalSeats, imageUrl } = req.body;
    const query = "INSERT INTO EVENTS (EVENTNAME, DESCRIPTION, PRICE, EVENTDATE, EVENTTIME, TOTALSEATS, IMAGEURL) VALUES (?, ?, ?, ?, ?, ?, ?)";
    db.query(query, [name, description, price, date, time, totalSeats, imageUrl], (err, result) => {
        if (err) {
            return res.status(500).json({ message: "Database Error" });
        }
        res.json({ message: "Movie added successfully", eventId: result.insertId });
    });
});

// API: Get Movies
app.get('/movies', (req, res) => {
    const query = `
        SELECT
            e.*,
            (
                e.TOTALSEATS -
                COALESCE(SUM(b.TOTALSEAT),0)
            ) AS AVAILABLESEATS
        FROM EVENTS e
        LEFT JOIN BOOKINGS b
        ON e.EVENTID = b.EVENTID
        GROUP BY e.EVENTID
    `;
    db.query(query, (err, results) => {
        if (err) {
            return res.status(500).json({ message: "Database Error" });
        }
        res.json(results);
    });
});

// API: Update Movie
app.put('/movie/:id', (req, res) => {
    const { id } = req.params;
    const { name, description, price, date, time, totalSeats, imageUrl } = req.body;
    const query = "UPDATE EVENTS SET EVENTNAME = ?, DESCRIPTION = ?, PRICE = ?, EVENTDATE = ?, EVENTTIME = ?, TOTALSEATS = ?, IMAGEURL = ? WHERE EVENTID = ?";
    db.query(query, [name, description, price, date, time, totalSeats, imageUrl, id], (err, result) => {
        if (err) {
            return res.status(500).json({ message: "Database Error" });
        }
        res.json({ message: "Movie updated successfully" });
    });
});

// API: Delete Movie
app.delete('/movie/:id', (req, res) => {
    const { id } = req.params;
    const query = "DELETE FROM EVENTS WHERE EVENTID = ?";
    db.query(query, [id], (err, result) => {
        if (err) {
            return res.status(500).json({ message: "Database Error" });
        }
        res.json({ message: "Movie deleted successfully" });
    });
});

// API: Admin Analytics - Stats
app.get('/admin/stats', (req, res) => {
    const queries = {
        totalMovies: "SELECT COUNT(*) AS count FROM EVENTS",
        totalUsers: "SELECT COUNT(*) AS count FROM USERS",
        totalBookings: "SELECT COUNT(*) AS count FROM BOOKINGS",
        totalRevenue: "SELECT SUM(TOTALPRICE) AS sum FROM BOOKINGS"
    };

    db.query(queries.totalMovies, (err, moviesRes) => {
        if (err) return res.status(500).json({ message: "Database Error" });
        
        db.query(queries.totalUsers, (err, usersRes) => {
            if (err) return res.status(500).json({ message: "Database Error" });
            
            db.query(queries.totalBookings, (err, bookingsRes) => {
                if (err) return res.status(500).json({ message: "Database Error" });
                
                db.query(queries.totalRevenue, (err, revenueRes) => {
                    if (err) return res.status(500).json({ message: "Database Error" });
                    
                    res.json({
                        totalMovies: moviesRes[0].count,
                        totalUsers: usersRes[0].count,
                        totalBookings: bookingsRes[0].count,
                        totalRevenue: revenueRes[0].sum || 0
                    });
                });
            });
        });
    });
});

// API: Admin Analytics - Top Movies (Most Booked)
app.get('/admin/top-movies', (req, res) => {
    const query = `
        SELECT
            e.EVENTNAME,
            COUNT(*) AS BOOKINGS
        FROM BOOKINGS b
        JOIN EVENTS e
        ON b.EVENTID = e.EVENTID
        GROUP BY e.EVENTID
        ORDER BY BOOKINGS DESC
    `;
    db.query(query, (err, results) => {
        if (err) {
            return res.status(500).json({ message: "Database Error" });
        }
        res.json(results);
    });
});

// API: Admin Analytics - Recent Bookings (Limit 10)
app.get('/admin/recent-bookings', (req, res) => {
    const query = `
        SELECT
            b.BOOKINGID,
            e.EVENTNAME,
            u.USERNAME,
            b.BOOKEDSEAT,
            b.TOTALPRICE,
            b.BOOKINGDATE
        FROM BOOKINGS b
        JOIN EVENTS e ON b.EVENTID = e.EVENTID
        JOIN USERS u ON b.USERID = u.USERID
        ORDER BY b.BOOKINGID DESC
        LIMIT 10
    `;
    db.query(query, (err, results) => {
        if (err) {
            return res.status(500).json({ message: "Database Error" });
        }
        res.json(results);
    });
});

app.listen(5000, () => {

    console.log("Server is running on port 5000");

});
