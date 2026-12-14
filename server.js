
const express = require('express');
const sql = require('mssql/msnodesqlv8');
const session = require('express-session');
const cookieParser = require('cookie-parser');

const app = express();


app.use(express.urlencoded({ extended: false }));

app.use(express.static('public'));

app.use(cookieParser());

app.use(session({
    secret: process.env.SESSION_SECRET || 'my-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 30 * 60 * 1000,
        httpOnly: true,
        secure: false,
        sameSite: 'lax'
    }
}));

// تنظیمات اتصال به SQL Server
const dbConfig = {
    server: '.',
    database: 'University',
    options: {
        trustedConnection: true,
        trustServerCertificate: true
    },
    driver: 'msnodesqlv8',
    connectionString:
        'Driver={ODBC Driver 17 for SQL Server};Server=.;Database=University;Trusted_Connection=Yes;'
};


async function getPool() {
    return await sql.connect(dbConfig);
}

// بررسی اتصال به پایگاه داده
async function testDatabaseConnection() {
    try {
        const pool = await getPool();

        console.log('DataBase connected Succesfull...');

        // بررسی نام پایگاه داده متصل‌شده
        const result = await pool.request().query(`
            SELECT DB_NAME() AS DatabaseName
        `);

        console.log('DataBase Name:', result.recordset[0].DatabaseName);

    } catch (err) {
        console.log('Error in connect ....!');
        console.log(err.message);
    }
}


testDatabaseConnection();

// تنظیمات Express
app.use(express.urlencoded({ extended: false }));
app.use(express.static('public'));
app.set('view engine', 'ejs');


// Route صفحه اصلی
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/public/index.html');
});



app.post('/students', async (req, res) => {
    console.log('POST /students received');
    const { studentNumber, firstName, lastName, age } = req.body;
 
    try {
        const pool = await getPool();
 
        await pool.request()
            .input('studentNumber', sql.NVarChar(20), studentNumber)
            .input('firstName', sql.NVarChar(50), firstName)
            .input('lastName', sql.NVarChar(50), lastName)
            .input('age', sql.Int, age ? Number(age) : null)
            .query(`
                INSERT INTO student
                (studentNumber, firstName, lastName, age)
                VALUES
                (@studentNumber, @firstName, @lastName, @age)/
            `);
 
        res.redirect('/students');
    } catch (err) {
        console.error(err);
        res.status(500).send('خطا در ذخیره اطلاعات');
    }
});



app.get('/students', async (req, res) => {
    try {
        const pool = await getPool();

        const result = await pool.request().query(`
            SELECT studentNumber, firstName, lastName, age
            FROM Student
            ORDER BY studentNumber
        `);

        res.render('students', {
            students: result.recordset
        });

    } catch (err) {
        console.error(err);
        res.status(500).send('خطا در خواندن اطلاعات');
    }
});


const PORT = process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
});



