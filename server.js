
const express = require('express');
const sql = require('mssql');
const session = require('express-session');
const cookieParser = require('cookie-parser');

const app = express();

// تنظیمات عمومی Express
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

// تنظیمات اتصال به SQL Server
const dbConfig = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    database: process.env.DB_NAME || 'University',
    port: Number(process.env.DB_PORT || 1433),

    options: {
        encrypt: true,
        trustServerCertificate: false
    },

    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
    }
};

// اتصال به پایگاه داده
let pool;

async function getPool() {
    if (pool) {
        return pool;
    }

    pool = await sql.connect(dbConfig);
    return pool;
}

// بررسی اتصال به پایگاه داده
async function testDatabaseConnection() {
    try {
        const connection = await getPool();

        const result = await connection.request().query(`
            SELECT DB_NAME() AS DatabaseName
        `);

        console.log('Database connected successfully.');
        console.log('Database Name:', result.recordset[0].DatabaseName);

    } catch (err) {
        console.error('Database connection error:', err.message);
    }
}

// صفحه اصلی
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/public/index.html');
});

// ثبت اطلاعات دانشجو
app.post('/students', async (req, res) => {
    console.log('POST /students received');

    const {
        studentNumber,
        firstName,
        lastName,
        age
    } = req.body;

    try {
        const connection = await getPool();

        await connection.request()
            .input('studentNumber', sql.NVarChar(20), studentNumber)
            .input('firstName', sql.NVarChar(50), firstName)
            .input('lastName', sql.NVarChar(50), lastName)
            .input('age', sql.Int, age ? Number(age) : null)
            .query(`
                INSERT INTO Student
                (studentNumber, firstName, lastName, age)
                VALUES
                (@studentNumber, @firstName, @lastName, @age)
            `);

        res.redirect('/students');

    } catch (err) {
        console.error('Insert error:', err);
        res.status(500).send('خطا در ذخیره اطلاعات');
    }
});

// نمایش فهرست دانشجویان
app.get('/students', async (req, res) => {
    try {
        const connection = await getPool();

        const result = await connection.request().query(`
            SELECT studentNumber, firstName, lastName, age
            FROM Student
            ORDER BY studentNumber
        `);

        res.render('students', {
            students: result.recordset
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
    
    testDatabaseConnection();
});
