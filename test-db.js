const mysql = require('mysql2/promise');
const fs = require('fs');
require('dotenv').config();

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'lextrack_db'
};

async function test() {
    let output = '';
    try {
        output += `Attempting connection to ${dbConfig.host} as ${dbConfig.user}...\n`;
        const connection = await mysql.createConnection({
            host: dbConfig.host,
            user: dbConfig.user,
            password: dbConfig.password
        });
        output += 'Successfully connected to MySQL server!\n';
        const [rows] = await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\`;`);
        output += `Database ${dbConfig.database} checked/created.\n`;
        await connection.end();
    } catch (err) {
        output += `Error: ${err.message}\n${err.stack}\n`;
    }
    fs.writeFileSync('db-status.txt', output);
}
test();
