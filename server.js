
const express = require('express');
const { Pool } = require('pg');
const session = require('express-session');
const cookieParser = require('cookie-parser');

const app = express();

// تنظیمات عمومی
app.use(express.urlencoded({ extended: false }));
app.use(express.static('public'));
app.use(cookieParser());

app.set('view engine', 'ejs');

// تنظیمات Session
app.use(session({
    secret: process.env.SESSION_SECRET || 'change-this-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 30 * 60 * 1000,
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax'
    }
}));

// اتصال به PostgreSQL
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production'
        ? { rejectUnauthorized: false }
        : false
});

// بررسی اتصال و ساخت جدول
async function initializeDatabase() {
    try {
        const result = await pool.query('SELECT current_database()');
        console.log('Database connected:', result.rows[0].current_database);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS student (
                "studentNumber" VARCHAR(20) PRIMARY KEY,
                "firstName" VARCHAR(50) NOT NULL,
                "lastName" VARCHAR(50) NOT NULL,
                age INTEGER
            )
        `);

        console.log('Student table is ready.');

    } catch (err) {
        console.error('Database initialization error:', err);
    }
}

// صفحه اصلی
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/public/index.html');
});

// ثبت دانشجو
app.post('/students', async (req, res) => {
    const { studentNumber, firstName, lastName, age } = req.body;

    try {
        await pool.query(`
            INSERT INTO student
            ("studentNumber", "firstName", "lastName", age)
            VALUES ($1, $2, $3, $4)
        `, [
            studentNumber,
            firstName,
            lastName,
            age ? Number(age) : null
        ]);

        res.redirect('/students');

    } catch (err) {
        console.error('Insert error:', err);
        res.status(500).send('خطا در ذخیره اطلاعات');
    }
});

// نمایش فهرست دانشجویان
app.get('/students', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT "studentNumber", "firstName", "lastName", age
            FROM student
            ORDER BY "studentNumber"
        `);

        res.render('students', {
            students: result.rows
        });

    } catch (err) {
        console.error('Select error:', err);
        res.status(500).send('خطا در خواندن اطلاعات');
    }
});

// اجرای سرور
const PORT = process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
    initializeDatabase();
});
