const mysql = require('mysql2/promise');
require('dotenv').config();

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'lextrack_db'
};

async function run() {
    try {
        console.log(`Connecting to database ${dbConfig.database} at ${dbConfig.host}...`);
        const connection = await mysql.createConnection(dbConfig);
        console.log('Connected!');

        const [result] = await connection.query(
            "UPDATE users SET email = REPLACE(email, '@lexacademy.com', '@clatguy.com') WHERE email LIKE '%@lexacademy.com'"
        );
        console.log(`Update query executed. Rows affected: ${result.affectedRows}`);
        
        // Print the updated users list to verify
        const [rows] = await connection.query("SELECT id, email, role FROM users");
        console.log("Current users in database:");
        console.table(rows);

        await connection.end();
    } catch (err) {
        console.error('Error updating database:', err);
    }
}

run();
