const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'clatguy-super-secret-key-12345';

// Database config
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'lextrack_db'
};

app.use(cors());
app.use(express.json());

// Serve static files from workspace root
app.use(express.static(__dirname));

let pool = null;

// Establish database pool and run schema setup
async function initDatabase() {
    try {
        // First try to connect without database name to ensure it exists
        const connection = await mysql.createConnection({
            host: dbConfig.host,
            user: dbConfig.user,
            password: dbConfig.password
        });
        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\`;`);
        await connection.end();

        // Connect with the database
        pool = mysql.createPool(dbConfig);
        console.log(`Connected to MySQL database: ${dbConfig.database} at ${dbConfig.host}`);

        // Read and execute schema
        const schemaPath = path.join(__dirname, 'Database', 'schema.sql');
        if (fs.existsSync(schemaPath)) {
            const schemaSql = fs.readFileSync(schemaPath, 'utf8');
            // Split by ';' but avoid splitting inside trigger/procedure if any. Simple regex split works here.
            const statements = schemaSql
                .split(/;\s*$/m)
                .map(s => s.trim())
                .filter(s => s.length > 0);

            for (const statement of statements) {
                try {
                    await pool.query(statement);
                } catch (err) {
                    // Ignore errors if table already exists during double run
                    if (!err.message.includes('already exists')) {
                        console.error('Error running statement:', statement.substring(0, 50), '->', err.message);
                    }
                }
            }
            console.log('Database schemas verified successfully.');
            await initExamConfigAndMigration();
            //await seedDemoData();
        } else {
            console.warn('schema.sql not found. Skipping auto-schema initialization.');
        }

    } catch (err) {
        console.error('Database connection failed. CLAT GUY will run in mock-data mode for offline browsing.');
        console.error('Error details:', err.message);
    }
}

// Initialize Exam Configuration and migrate legacy data if needed
async function initExamConfigAndMigration() {
    if (!pool) return;
    try {
        // 1. Check if exam_config is empty, and seed default CLAT pattern
        const [configRows] = await pool.query('SELECT COUNT(*) as cnt FROM exam_config');
        if (configRows[0].cnt === 0) {
            console.log('No exam configuration found. Seeding default CLAT pattern...');
            const [configResult] = await pool.query(
                'INSERT INTO exam_config (exam_name, total_marks, negative_marking) VALUES (?, ?, ?)',
                ['CLAT', 150.00, 0.25]
            );
            const configId = configResult.insertId;
            const defaultSubjects = [
                { name: 'English', max: 30 },
                { name: 'GK', max: 35 },
                { name: 'Legal', max: 40 },
                { name: 'Logical', max: 30 },
                { name: 'QT', max: 15 }
            ];
            for (const sub of defaultSubjects) {
                await pool.query(
                    'INSERT INTO exam_subjects (config_id, subject_name, max_marks) VALUES (?, ?, ?)',
                    [configId, sub.name, sub.max]
                );
            }
            console.log('Default CLAT exam configuration seeded successfully.');
        }

        // 2. Migrate legacy scores if mock_section_scores is empty and mock_reflections has data
        const [mockScoresCount] = await pool.query('SELECT COUNT(*) as cnt FROM mock_section_scores');
        if (mockScoresCount[0].cnt === 0) {
            const [mocks] = await pool.query('SELECT id, score_english, score_gk, score_legal, score_logical, score_qt FROM mock_reflections');
            if (mocks.length > 0) {
                console.log(`Migrating ${mocks.length} legacy mock reflection scores to mock_section_scores...`);
                for (const m of mocks) {
                    const subjectScores = [
                        { name: 'English', score: m.score_english },
                        { name: 'GK', score: m.score_gk },
                        { name: 'Legal', score: m.score_legal },
                        { name: 'Logical', score: m.score_logical },
                        { name: 'QT', score: m.score_qt }
                    ];
                    for (const ss of subjectScores) {
                        await pool.query(
                            'INSERT INTO mock_section_scores (mock_reflection_id, subject_name, score) VALUES (?, ?, ?)',
                            [m.id, ss.name, ss.score]
                        );
                    }
                }
                console.log('Legacy mock scores migration completed successfully.');
            }
        }
    } catch (err) {
        console.error('Error during exam configuration initialization & migration:', err.message);
    }
}

// Seed demo data for 15 students
async function seedDemoData() {
    if (!pool) return;
    try {
        const [rows] = await pool.query('SELECT COUNT(*) as cnt FROM users');
        if (rows[0].cnt > 0) {
            console.log('Database already has data. Skipping seeding.');
            return;
        }

        console.log('Seeding mock data for 15 students and 1 mentor...');

        const studentNames = [
            'Aman Sen', 'Neha Sharma', 'Rohan Gupta', 'Priya Patel', 'Vikram Singh',
            'Aditi Rao', 'Kabir Malhotra', 'Ananya Iyer', 'Rahul Verma', 'Sneha Reddy',
            'Arjun Kapoor', 'Meera Nair', 'Siddharth Joshi', 'Tanvi Shah', 'Devendra Yadav'
        ];

        // 1. Create Mentor
        const mentorPasswordHash = await bcrypt.hash('mentor123', 10);
        const [mentorUserResult] = await pool.query(
            'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)',
            ['mentor1@clatguy.com', mentorPasswordHash, 'mentor']
        );
        const mentorUserId = mentorUserResult.insertId;
        await pool.query(
            'INSERT INTO mentors (user_id, full_name) VALUES (?, ?)',
            [mentorUserId, 'Dr. Vivek Sharma']
        );

        // 2. Create Admin
        const adminPasswordHash = await bcrypt.hash('admin123', 10);
        await pool.query(
            'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)',
            ['admin@clatguy.com', adminPasswordHash, 'admin']
        );



        const mockMocks = [
            { name: "CLAT National Mock #01", dateOffset: -20 },
            { name: "CLAT National Mock #02", dateOffset: -12 },
            { name: "CLAT National Mock #03", dateOffset: -5 }
        ];

        const subjects = ['English', 'GK', 'Legal', 'Logical', 'QT'];

        for (let i = 0; i < studentNames.length; i++) {
            const name = studentNames[i];
            const email = `student${i + 1}@clatguy.com`;
            const studentPasswordHash = await bcrypt.hash('student123', 10);

            // User record
            const [stdUserResult] = await pool.query(
                'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)',
                [email, studentPasswordHash, 'student']
            );
            const stdUserId = stdUserResult.insertId;

            // Student record
            // Vary consistency score for display variety
            const consistency = Math.floor(Math.random() * 30) + 70; // 70% to 99%
            const lastActive = new Date();
            lastActive.setDate(lastActive.getDate() - Math.floor(Math.random() * 4));

            const [studentResult] = await pool.query(
                'INSERT INTO students (user_id, full_name, batch_name, last_active_at, consistency_score) VALUES (?, ?, ?, ?, ?)',
                [stdUserId, name, 'CLAT 2026 Batch A', lastActive, consistency]
            );
            const studentId = studentResult.insertId;

            // Seed 7 days of daily plans
            for (let d = 0; d < 7; d++) {
                const planDate = new Date();
                planDate.setDate(planDate.getDate() - d);
                const planDateStr = planDate.toISOString().slice(0, 10);

                // Generate random hours
                const eng = (Math.random() * 2).toFixed(1);
                const gk = (Math.random() * 3).toFixed(1);
                const leg = (Math.random() * 3).toFixed(1);
                const log = (Math.random() * 2).toFixed(1);
                const qt = (Math.random() * 1.5).toFixed(1);

                const [planResult] = await pool.query(
                    'INSERT INTO daily_plans (student_id, plan_date, english_hours, gk_hours, legal_hours, logical_hours, qt_hours, daily_notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                    [studentId, planDateStr, eng, gk, leg, log, qt, `Completed daily practice sheet and revised formulas.`]
                );
                const planId = planResult.insertId;

                // Add 2 tasks
                await pool.query(
                    'INSERT INTO daily_tasks (daily_plan_id, task_description, is_completed) VALUES (?, ?, ?), (?, ?, ?)',
                    [planId, 'Complete legal reasoning passage 1-5', Math.random() > 0.3, planId, 'Revise current affairs PDF', Math.random() > 0.4]
                );
            }

            // Seed Mocks
            for (let m = 0; m < mockMocks.length; m++) {
                const mock = mockMocks[m];
                const mockDate = new Date();
                mockDate.setDate(mockDate.getDate() + mock.dateOffset);
                const mockDateStr = mockDate.toISOString().slice(0, 10);

                // Student performance variation (some perform better than others)
                const baseSkill = 12 + (i % 3) * 4; // Varying base
                const engScore = Math.min(30, parseFloat((baseSkill + Math.random() * 6).toFixed(2)));
                const gkScore = Math.min(35, parseFloat((baseSkill + 4 + Math.random() * 8).toFixed(2)));
                const legScore = Math.min(40, parseFloat((baseSkill + 8 + Math.random() * 10).toFixed(2)));
                const logScore = Math.min(30, parseFloat((baseSkill + 3 + Math.random() * 7).toFixed(2)));
                const qtScore = Math.min(15, parseFloat((baseSkill / 2 + Math.random() * 4).toFixed(2)));

                const attempted = Math.floor(100 + Math.random() * 40);
                const incorrect = Math.floor(Math.random() * 25) + 5;
                const correct = attempted - incorrect;

                const [mockResult] = await pool.query(
                    `INSERT INTO mock_reflections (
                        student_id, mock_name, mock_date, 
                        score_english, score_gk, score_legal, score_logical, score_qt,
                        total_attempted, total_correct, total_incorrect,
                        sleep_hours, previous_day_study, mental_state, wake_up_time, mock_day_prep,
                        panicked, hardest_section, time_management_reflection, energy_level,
                        weakest_section, mistake_reasons, mistake_pattern, unattempted_questions,
                        first_thing_to_change, next_week_tasks, strongest_subject, final_reflection
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        studentId, mock.name, mockDateStr,
                        engScore, gkScore, legScore, logScore, qtScore,
                        attempted, correct, incorrect,
                        6.5, 'Revised Mock 2 formulas and legal definitions.', 'Slightly anxious but focused', '06:30:00', 'Had light breakfast, did 15 mins breathing exercises.',
                        Math.random() > 0.7, i % 2 === 0 ? 'Legal' : 'Logical', 'Struggled to complete QT section, spent too much time on the third legal passage.', 'High initially, dropped in the last 30 minutes',
                        i % 3 === 0 ? 'QT' : 'Logical', 'Rushed through analytical reading and made silly calculation errors.', 'Calculation speed errors, misreading negative assertions.', 'Skipped 12 questions in Logical, 8 in QT.',
                        'Divide mock time strictly. Do not spend >1.5 mins on any single question.', 'Do 5 timed section tests in Logical and QT.', 'English', 'I need to stay calm when faced with difficult paragraphs.'
                    ]
                );
                const mockId = mockResult.insertId;

                // Seed comments on mock #3
                if (m === 2 && i % 2 === 0) {
                    await pool.query(
                        'INSERT INTO mentor_comments (mock_reflection_id, mentor_id, comment_text) VALUES (?, ?, ?)',
                        [mockId, 1, `Good progress, ${name}! Your legal reasoning score is strong. Focus on timing in QT as you planned.`]
                    );
                }
            }

            // Seed Mistakes
            const sampleMistakes = [
                { sub: 'QT', desc: 'Used wrong formula for Compound Interest.', cause: 'Lack of revision', lesson: 'Memorize and write formulas daily.' },
                { sub: 'Legal', desc: 'Misapplied the principle of strict liability in tort question.', cause: 'Rushed reading of the options', lesson: 'Read options carefully even if option A seems correct.' },
                { sub: 'English', desc: 'Missed main tone of reading passage.', cause: 'Focusing too much on technical words', lesson: 'Read for structure, not detailed definitions.' }
            ];

            for (const ms of sampleMistakes) {
                const mistakeDate = new Date();
                mistakeDate.setDate(mistakeDate.getDate() - Math.floor(Math.random() * 10));
                const mistakeDateStr = mistakeDate.toISOString().slice(0, 10);
                await pool.query(
                    'INSERT INTO mistakes (student_id, mistake_date, subject, mistake_description, root_cause, lesson_learned, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
                    [studentId, mistakeDateStr, ms.sub, ms.desc, ms.cause, ms.lesson, Math.random() > 0.4 ? 'resolved' : 'pending']
                );
            }
        }
        console.log('Demonstration database loaded successfully with 15 student records!');
    } catch (err) {
        console.error('Seeding process encountered an error:', err.message);
    }
}

// ----------------- API ROUTES -----------------

// Authentication Middleware
async function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ success: false, message: 'Access denied. Token missing.' });

    // Handle mock token for offline demonstration
    if (token.startsWith('mock-')) {
        req.user = { id: token.includes('student') ? 1 : token.includes('mentor') ? 2 : 3, role: token.includes('student') ? 'student' : token.includes('mentor') ? 'mentor' : 'admin' };
        return next();
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        res.status(403).json({ success: false, message: 'Invalid or expired token.' });
    }
}

// 1. Auth Login
app.post('/api/auth/login', async (req, res) => {
    const { email, password, role } = req.body;
    if (!email || !password || !role) {
        return res.status(400).json({ success: false, message: 'Missing fields.' });
    }

    // Offline bypass backup
    if (!pool) {
        if (role === 'student' && email === 'student1@clatguy.com' && password === 'student123') {
            return res.json({ success: true, token: 'mock-student-token-12345', user: { id: 1, email, role, full_name: 'Aman Sen' } });
        }
        if (role === 'mentor' && email === 'mentor1@clatguy.com' && password === 'mentor123') {
            return res.json({ success: true, token: 'mock-mentor-token-12345', user: { id: 2, email, role, full_name: 'Dr. Vivek Sharma' } });
        }
        if (role === 'admin' && email === 'admin@clatguy.com' && password === 'admin123') {
            return res.json({ success: true, token: 'mock-admin-token-12345', user: { id: 3, email, role, full_name: 'System Administrator' } });
        }
        return res.status(500).json({ success: false, message: 'MySQL is offline, and credentials did not match demo bypass logs.' });
    }

    try {
        const [rows] = await pool.query('SELECT * FROM users WHERE email = ? AND role = ?', [email, role]);
        if (rows.length === 0) {
            return res.status(401).json({ success: false, message: 'Invalid email or role.' });
        }
        const user = rows[0];
        const validPass = await bcrypt.compare(password, user.password_hash);
        if (!validPass) {
            return res.status(401).json({ success: false, message: 'Invalid password.' });
        }

        let profileName = 'Administrator';
        let studentOrMentorId = null;

        if (role === 'student') {
            const [profile] = await pool.query('SELECT * FROM students WHERE user_id = ?', [user.id]);
            if (profile.length > 0) {
                profileName = profile[0].full_name;
                studentOrMentorId = profile[0].id;
            }
        } else if (role === 'mentor') {
            const [profile] = await pool.query('SELECT * FROM mentors WHERE user_id = ?', [user.id]);
            if (profile.length > 0) {
                profileName = profile[0].full_name;
                studentOrMentorId = profile[0].id;
            }
        }

        const token = jwt.sign({ id: user.id, role: user.role, profileId: studentOrMentorId }, JWT_SECRET, { expiresIn: '7d' });
        res.json({
            success: true,
            token,
            user: { id: user.id, email: user.email, role: user.role, full_name: profileName, profileId: studentOrMentorId }
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Helper: Get student profile ID from user ID
async function getStudentId(userId) {
    if (!pool) return 1; // mock mode default
    const [rows] = await pool.query('SELECT id FROM students WHERE user_id = ?', [userId]);
    return rows[0] ? rows[0].id : null;
}

// 2. Student Dashboard Summary
app.get('/api/student/dashboard-summary', authenticateToken, async (req, res) => {
    try {
        const stdId = req.user.profileId || await getStudentId(req.user.id);
        if (!stdId) return res.status(404).json({ success: false, message: 'Student profile not found.' });

        if (!pool) {
            // Return mock summary
            return res.json({
                totalMocks: 3,
                avgScore: 88.5,
                strongestSubject: 'English',
                weakestSubject: 'QT',
                pendingMistakes: 2,
                resolvedMistakes: 1,
                consistencyScore: 85
            });
        }

        const [configRows] = await pool.query('SELECT id FROM exam_config ORDER BY id DESC LIMIT 1');
        let maxMarksMap = {};
        if (configRows.length > 0) {
            const [subjRows] = await pool.query('SELECT subject_name, max_marks FROM exam_subjects WHERE config_id = ?', [configRows[0].id]);
            subjRows.forEach(sr => {
                maxMarksMap[sr.subject_name] = Number(sr.max_marks);
            });
        }

        const [rows] = await pool.query(`
            SELECT mr.id, mss.subject_name, mss.score
            FROM mock_reflections mr
            LEFT JOIN mock_section_scores mss ON mr.id = mss.mock_reflection_id
            WHERE mr.student_id = ?
        `, [stdId]);

        const [mistakes] = await pool.query('SELECT status, COUNT(*) as cnt FROM mistakes WHERE student_id = ? GROUP BY status', [stdId]);
        const [studentInfo] = await pool.query('SELECT consistency_score FROM students WHERE id = ?', [stdId]);

        // Group rows by mock_reflection id
        const mockMap = {};
        const subjectScores = {}; // subject_name -> sum

        rows.forEach(r => {
            if (r.id) {
                if (!mockMap[r.id]) {
                    mockMap[r.id] = 0;
                }
                if (r.subject_name) {
                    const scoreVal = Number(r.score) || 0;
                    mockMap[r.id] += scoreVal;

                    if (!subjectScores[r.subject_name]) {
                        subjectScores[r.subject_name] = 0;
                    }
                    subjectScores[r.subject_name] += scoreVal;
                }
            }
        });

        const mockTotals = Object.values(mockMap);
        const totalMocks = mockTotals.length;
        let totalScoreSum = 0;
        mockTotals.forEach(sum => totalScoreSum += sum);
        const avgScore = totalMocks > 0 ? (totalScoreSum / totalMocks).toFixed(2) : 0;

        let strongestSubject = 'None';
        let weakestSubject = 'None';
        let maxPct = -999, minPct = 999;

        if (totalMocks > 0) {
            Object.keys(maxMarksMap).forEach(sub => {
                const subScoreSum = subjectScores[sub] || 0;
                const avgSubScore = subScoreSum / totalMocks;
                const maxMarks = maxMarksMap[sub];
                const pct = avgSubScore / maxMarks;
                if (pct > maxPct) {
                    maxPct = pct;
                    strongestSubject = sub;
                }
                if (pct < minPct) {
                    minPct = pct;
                    weakestSubject = sub;
                }
            });
        }

        let pendingMistakes = 0;
        let resolvedMistakes = 0;
        mistakes.forEach(m => {
            if (m.status === 'pending') pendingMistakes = m.cnt;
            if (m.status === 'resolved') resolvedMistakes = m.cnt;
        });

        res.json({
            totalMocks,
            avgScore,
            strongestSubject,
            weakestSubject,
            pendingMistakes,
            resolvedMistakes,
            consistencyScore: studentInfo[0] ? studentInfo[0].consistency_score : 0
        });

    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// 3. Student Daily Planner (Get & Save)
app.get('/api/student/daily-planner', authenticateToken, async (req, res) => {
    const { date } = req.query;
    if (!date) return res.status(400).json({ success: false, message: 'Missing date.' });

    try {
        const stdId = req.user.profileId || await getStudentId(req.user.id);
        if (!stdId) return res.status(404).json({ success: false, message: 'Student profile not found.' });

        if (!pool) {
            return res.json({ plan_date: date, english_hours: 0, gk_hours: 0, legal_hours: 0, logical_hours: 0, qt_hours: 0, daily_notes: '', tasks: [] });
        }

        // Fetch plan
        const [plans] = await pool.query('SELECT * FROM daily_plans WHERE student_id = ? AND plan_date = ?', [stdId, date]);
        if (plans.length === 0) {
            return res.json({ plan_date: date, english_hours: 0, gk_hours: 0, legal_hours: 0, logical_hours: 0, qt_hours: 0, daily_notes: '', tasks: [] });
        }

        const plan = plans[0];
        const [tasks] = await pool.query('SELECT id, task_description, is_completed FROM daily_tasks WHERE daily_plan_id = ?', [plan.id]);

        res.json({
            ...plan,
            tasks
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

app.post('/api/student/daily-planner', authenticateToken, async (req, res) => {
    const { plan_date, english_hours, gk_hours, legal_hours, logical_hours, qt_hours, daily_notes, tasks } = req.body;
    if (!plan_date) return res.status(400).json({ success: false, message: 'Missing date.' });

    if (!pool) return res.json({ success: true, message: 'Mock data updated in memory.' });

    try {
        const stdId = req.user.profileId || await getStudentId(req.user.id);

        // Upsert daily plan
        await pool.query(
            `INSERT INTO daily_plans (student_id, plan_date, english_hours, gk_hours, legal_hours, logical_hours, qt_hours, daily_notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE 
                english_hours = VALUES(english_hours),
                gk_hours = VALUES(gk_hours),
                legal_hours = VALUES(legal_hours),
                logical_hours = VALUES(logical_hours),
                qt_hours = VALUES(qt_hours),
                daily_notes = VALUES(daily_notes)`,
            [stdId, plan_date, english_hours || 0, gk_hours || 0, legal_hours || 0, logical_hours || 0, qt_hours || 0, daily_notes || '']
        );

        // Fetch the updated plan id
        const [plans] = await pool.query('SELECT id FROM daily_plans WHERE student_id = ? AND plan_date = ?', [stdId, plan_date]);
        const planId = plans[0].id;

        // Clear existing tasks and insert new ones
        await pool.query('DELETE FROM daily_tasks WHERE daily_plan_id = ?', [planId]);
        if (tasks && tasks.length > 0) {
            for (const t of tasks) {
                await pool.query('INSERT INTO daily_tasks (daily_plan_id, task_description, is_completed) VALUES (?, ?, ?)', [planId, t.task_description, t.is_completed || false]);
            }
        }

        // Update consistency score dynamically
        // Simple heuristic: count plans logged in last 30 days
        const [planCount] = await pool.query('SELECT COUNT(*) as cnt FROM daily_plans WHERE student_id = ? AND plan_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)', [stdId]);
        const consistency = Math.min(100, Math.round((planCount[0].cnt / 30) * 100));
        await pool.query('UPDATE students SET consistency_score = ?, last_active_at = NOW() WHERE id = ?', [consistency, stdId]);

        res.json({ success: true, message: 'Daily plan saved successfully.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// 4. Student Mock Reflections (Get and Log)
app.get('/api/student/mock-reflections', authenticateToken, async (req, res) => {
    try {
        const stdId = req.user.profileId || await getStudentId(req.user.id);
        if (!stdId) return res.status(404).json({ success: false, message: 'Student profile not found.' });

        if (!pool) return res.json({ success: true, mocks: [] });

        const [mocks] = await pool.query('SELECT * FROM mock_reflections WHERE student_id = ? ORDER BY mock_date DESC', [stdId]);

        // Load section scores
        const [scores] = await pool.query(`
            SELECT mss.mock_reflection_id, mss.subject_name, mss.score
            FROM mock_section_scores mss
            JOIN mock_reflections mr ON mss.mock_reflection_id = mr.id
            WHERE mr.student_id = ?
        `, [stdId]);

        const scoresMap = {};
        scores.forEach(s => {
            if (!scoresMap[s.mock_reflection_id]) {
                scoresMap[s.mock_reflection_id] = {};
            }
            scoresMap[s.mock_reflection_id][s.subject_name] = Number(s.score);
        });

        // Include comments and scores
        for (let m of mocks) {
            const [comments] = await pool.query('SELECT c.comment_text, c.created_at, mn.full_name as mentor_name FROM mentor_comments c JOIN mentors mn ON c.mentor_id = mn.id WHERE c.mock_reflection_id = ?', [m.id]);
            m.comments = comments;
            m.scores = scoresMap[m.id] || {};
            // Backward compatibility fallbacks
            m.score_english = m.scores['English'] !== undefined ? m.scores['English'] : m.score_english;
            m.score_gk = m.scores['GK'] !== undefined ? m.scores['GK'] : m.score_gk;
            m.score_legal = m.scores['Legal'] !== undefined ? m.scores['Legal'] : m.score_legal;
            m.score_logical = m.scores['Logical'] !== undefined ? m.scores['Logical'] : m.score_logical;
            m.score_qt = m.scores['QT'] !== undefined ? m.scores['QT'] : m.score_qt;
        }

        res.json({ success: true, mocks });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

app.post('/api/student/mock-reflections', authenticateToken, async (req, res) => {
    const d = req.body;
    if (!d.mock_name || !d.mock_date) {
        return res.status(400).json({ success: false, message: 'Mock name and date are required.' });
    }

    if (!pool) return res.json({ success: true, message: 'Mock reflection saved (demo).' });

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const stdId = req.user.profileId || await getStudentId(req.user.id);

        // For backward compatibility, map scores object keys to legacy columns if legacy subjects match
        const engVal = d.scores ? (d.scores['English'] || 0) : (d.score_english || 0);
        const gkVal = d.scores ? (d.scores['GK'] || 0) : (d.score_gk || 0);
        const legVal = d.scores ? (d.scores['Legal'] || 0) : (d.score_legal || 0);
        const logVal = d.scores ? (d.scores['Logical'] || 0) : (d.score_logical || 0);
        const qtVal = d.scores ? (d.scores['QT'] || 0) : (d.score_qt || 0);

        const query = `
            INSERT INTO mock_reflections (
                student_id, mock_name, mock_date, 
                score_english, score_gk, score_legal, score_logical, score_qt,
                total_attempted, total_correct, total_incorrect,
                sleep_hours, previous_day_study, mental_state, wake_up_time, mock_day_prep,
                panicked, hardest_section, time_management_reflection, energy_level,
                weakest_section, mistake_reasons, mistake_pattern, unattempted_questions,
                first_thing_to_change, next_week_tasks, strongest_subject, final_reflection
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const [insertResult] = await connection.query(query, [
            stdId, d.mock_name, d.mock_date,
            engVal, gkVal, legVal, logVal, qtVal,
            d.total_attempted || 0, d.total_correct || 0, d.total_incorrect || 0,
            d.sleep_hours || 0, d.previous_day_study || '', d.mental_state || '', d.wake_up_time || '08:00:00', d.mock_day_prep || '',
            d.panicked ? 1 : 0, d.hardest_section || '', d.time_management_reflection || '', d.energy_level || '',
            d.weakest_section || '', d.mistake_reasons || '', d.mistake_pattern || '', d.unattempted_questions || '',
            d.first_thing_to_change || '', d.next_week_tasks || '', d.strongest_subject || '', d.final_reflection || ''
        ]);

        const mockId = insertResult.insertId;

        // Save dynamic scores
        const scores = d.scores || {
            'English': d.score_english || 0,
            'GK': d.score_gk || 0,
            'Legal': d.score_legal || 0,
            'Logical': d.score_logical || 0,
            'QT': d.score_qt || 0
        };

        for (const [subjectName, score] of Object.entries(scores)) {
            await connection.query(
                'INSERT INTO mock_section_scores (mock_reflection_id, subject_name, score) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE score = VALUES(score)',
                [mockId, subjectName, score]
            );
        }

        await connection.query('UPDATE students SET last_active_at = NOW() WHERE id = ?', [stdId]);

        await connection.commit();
        res.json({ success: true, message: 'Mock Reflection Logged.' });
    } catch (err) {
        await connection.rollback();
        res.status(500).json({ success: false, message: err.message });
    } finally {
        connection.release();
    }
});

// 5. Student Mistakes Log
app.get('/api/student/mistakes', authenticateToken, async (req, res) => {
    try {
        const stdId = req.user.profileId || await getStudentId(req.user.id);
        if (!pool) return res.json({ success: true, mistakes: [] });

        const [rows] = await pool.query('SELECT * FROM mistakes WHERE student_id = ? ORDER BY mistake_date DESC', [stdId]);
        res.json({ success: true, mistakes: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

app.post('/api/student/mistakes', authenticateToken, async (req, res) => {
    const { mistake_date, subject, mistake_description, root_cause, lesson_learned } = req.body;
    if (!subject || !mistake_description || !root_cause || !lesson_learned) {
        return res.status(400).json({ success: false, message: 'Missing fields.' });
    }

    if (!pool) return res.json({ success: true, message: 'Mistake logged (demo).' });

    try {
        const stdId = req.user.profileId || await getStudentId(req.user.id);
        const mDate = mistake_date || new Date().toISOString().slice(0, 10);

        await pool.query(
            'INSERT INTO mistakes (student_id, mistake_date, subject, mistake_description, root_cause, lesson_learned, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [stdId, mDate, subject, mistake_description, root_cause, lesson_learned, 'pending']
        );
        res.json({ success: true, message: 'Mistake logged.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

app.patch('/api/student/mistakes/:id/status', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    if (!['pending', 'resolved'].includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid status.' });
    }

    if (!pool) return res.json({ success: true, message: 'Status updated (demo).' });

    try {
        const stdId = req.user.profileId || await getStudentId(req.user.id);
        await pool.query('UPDATE mistakes SET status = ? WHERE id = ? AND student_id = ?', [status, id, stdId]);
        res.json({ success: true, message: 'Mistake status updated.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ----------------- MENTOR API ROUTES -----------------

// Middleware checking if role is mentor
function verifyMentorRole(req, res, next) {
    if (req.user.role !== 'mentor' && req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Forbidden. Mentors/Admins only.' });
    }
    next();
}

// 6. Mentor Student List
app.get('/api/mentor/students-list', authenticateToken, verifyMentorRole, async (req, res) => {
    try {
        if (!pool) {
            // Mock data fallback
            return res.json([
                { id: 1, full_name: "Aman Sen", batch_name: "CLAT 2026 Batch A", last_active_at: new Date(), consistency_score: 92, pending_mistakes: 3, mocks_count: 5 }
            ]);
        }

        const [students] = await pool.query(`
            SELECT 
                s.id, 
                s.full_name, 
                s.batch_name, 
                s.last_active_at, 
                s.consistency_score,
                (SELECT COUNT(*) FROM mock_reflections WHERE student_id = s.id) as mocks_count,
                (SELECT COUNT(*) FROM mistakes WHERE student_id = s.id AND status = 'pending') as pending_mistakes
            FROM students s
            ORDER BY s.full_name ASC
        `);
        res.json(students);
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// 7. Mentor Student Profile Deep-dive
app.get('/api/mentor/student-profile/:id', authenticateToken, verifyMentorRole, async (req, res) => {
    const { id } = req.params;
    try {
        if (!pool) return res.status(404).json({ success: false, message: 'Profile offline.' });

        const [students] = await pool.query('SELECT * FROM students WHERE id = ?', [id]);
        if (students.length === 0) return res.status(404).json({ success: false, message: 'Student not found.' });
        const student = students[0];

        const [mocks] = await pool.query('SELECT * FROM mock_reflections WHERE student_id = ? ORDER BY mock_date DESC', [id]);
        
        // Load section scores
        const [scores] = await pool.query(`
            SELECT mss.mock_reflection_id, mss.subject_name, mss.score
            FROM mock_section_scores mss
            JOIN mock_reflections mr ON mss.mock_reflection_id = mr.id
            WHERE mr.student_id = ?
        `, [id]);

        const scoresMap = {};
        scores.forEach(s => {
            if (!scoresMap[s.mock_reflection_id]) {
                scoresMap[s.mock_reflection_id] = {};
            }
            scoresMap[s.mock_reflection_id][s.subject_name] = Number(s.score);
        });

        for (let m of mocks) {
            const [comments] = await pool.query('SELECT c.comment_text, c.created_at, mn.full_name as mentor_name FROM mentor_comments c JOIN mentors mn ON c.mentor_id = mn.id WHERE c.mock_reflection_id = ?', [m.id]);
            m.comments = comments;
            m.scores = scoresMap[m.id] || {};
            // Backward compatibility fallbacks
            m.score_english = m.scores['English'] !== undefined ? m.scores['English'] : m.score_english;
            m.score_gk = m.scores['GK'] !== undefined ? m.scores['GK'] : m.score_gk;
            m.score_legal = m.scores['Legal'] !== undefined ? m.scores['Legal'] : m.score_legal;
            m.score_logical = m.scores['Logical'] !== undefined ? m.scores['Logical'] : m.score_logical;
            m.score_qt = m.scores['QT'] !== undefined ? m.scores['QT'] : m.score_qt;
        }

        const [plans] = await pool.query('SELECT * FROM daily_plans WHERE student_id = ? ORDER BY plan_date DESC LIMIT 15', [id]);
        for (let p of plans) {
            const [tasks] = await pool.query('SELECT task_description, is_completed FROM daily_tasks WHERE daily_plan_id = ?', [p.id]);
            p.tasks = tasks;
        }

        const [mistakes] = await pool.query('SELECT * FROM mistakes WHERE student_id = ? ORDER BY mistake_date DESC', [id]);

        res.json({
            success: true,
            student,
            mocks,
            plans,
            mistakes
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// 8. Mentor Batch Analytics
app.get('/api/mentor/batch-analytics', authenticateToken, verifyMentorRole, async (req, res) => {
    try {
        if (!pool) return res.json({ success: false, message: 'DB offline.' });

        // Averages per student (sum of mock_section_scores per mock reflection, averaged per student)
        const [scores] = await pool.query(`
            SELECT 
                s.id, 
                s.full_name,
                AVG(m.total_score) as avg_score
            FROM students s
            JOIN (
                SELECT mr.student_id, SUM(mss.score) as total_score
                FROM mock_reflections mr
                JOIN mock_section_scores mss ON mr.id = mss.mock_reflection_id
                GROUP BY mr.id
            ) m ON s.id = m.student_id
            GROUP BY s.id
            ORDER BY avg_score DESC
        `);

        // Average scores by subject across entire batch
        const [subjAvgsRaw] = await pool.query(`
            SELECT subject_name, AVG(score) as avg_score
            FROM mock_section_scores
            GROUP BY subject_name
        `);

        const subjectAverages = {};
        subjAvgsRaw.forEach(row => {
            subjectAverages[row.subject_name] = Number(row.avg_score);
            // Backward compatibility keys (e.g. avg_english, avg_gk, etc.)
            const keyLower = row.subject_name.toLowerCase();
            subjectAverages[`avg_${keyLower}`] = Number(row.avg_score);
        });

        // Common mistakes count by subject
        const [mistakeStats] = await pool.query(`
            SELECT subject, COUNT(*) as count
            FROM mistakes
            GROUP BY subject
            ORDER BY count DESC
        `);

        // Common root causes
        const [rootCauses] = await pool.query(`
            SELECT root_cause, COUNT(*) as count
            FROM mistakes
            GROUP BY root_cause
            ORDER BY count DESC
            LIMIT 5
        `);

        // Inactive students (no login or active logs in last 4 days)
        const [inactiveStudents] = await pool.query(`
            SELECT id, full_name, last_active_at
            FROM students
            WHERE last_active_at < DATE_SUB(NOW(), INTERVAL 4 DAY) OR last_active_at IS NULL
        `);

        res.json({
            success: true,
            performers: scores,
            subjectAverages: subjectAverages,
            mistakesBySubject: mistakeStats,
            topRootCauses: rootCauses,
            inactive: inactiveStudents
        });

    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// 9. Mentor comment add
app.post('/api/mentor/comments', authenticateToken, verifyMentorRole, async (req, res) => {
    const { mockReflectionId, commentText } = req.body;
    if (!mockReflectionId || !commentText) {
        return res.status(400).json({ success: false, message: 'Missing fields.' });
    }

    try {
        let mentorId = 1; // Fallback
        if (pool) {
            // Find mentor profile
            const [mentorRow] = await pool.query('SELECT id FROM mentors WHERE user_id = ?', [req.user.id]);
            if (mentorRow.length > 0) mentorId = mentorRow[0].id;

            await pool.query(
                'INSERT INTO mentor_comments (mock_reflection_id, mentor_id, comment_text) VALUES (?, ?, ?)',
                [mockReflectionId, mentorId, commentText]
            );
        }
        res.json({ success: true, message: 'Comment posted.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});


// ----------------- ADMIN API ROUTES -----------------

// Middleware checking if role is admin
function verifyAdminRole(req, res, next) {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Forbidden. Admins only.' });
    }
    next();
}

// 10. Admin Users Listing
app.get('/api/admin/users', authenticateToken, verifyAdminRole, async (req, res) => {
    try {
        if (!pool) return res.json({ success: false, message: 'DB offline.' });
        const [users] = await pool.query(`
            SELECT u.id, u.email, u.role, u.created_at, 
                   COALESCE(s.full_name, m.full_name) as name,
                   s.batch_name
            FROM users u
            LEFT JOIN students s ON u.id = s.user_id
            LEFT JOIN mentors m ON u.id = m.user_id
            ORDER BY u.role, u.email
        `);
        res.json(users);
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// 11. Admin Add User
app.post('/api/admin/users', authenticateToken, verifyAdminRole, async (req, res) => {
    const { email, password, role, name, batch } = req.body;
    if (!email || !password || !role || !name) {
        return res.status(400).json({ success: false, message: 'Missing fields.' });
    }

    try {
        if (!pool) return res.status(500).json({ success: false, message: 'DB offline.' });
        const hash = await bcrypt.hash(password, 10);
        const [userResult] = await pool.query('INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)', [email, hash, role]);
        const userId = userResult.insertId;

        if (role === 'student') {
            await pool.query('INSERT INTO students (user_id, full_name, batch_name) VALUES (?, ?, ?)', [userId, name, batch || 'CLAT 2026 Batch A']);
        } else if (role === 'mentor') {
            await pool.query('INSERT INTO mentors (user_id, full_name) VALUES (?, ?)', [userId, name]);
        }

        res.json({ success: true, message: `Created user ${name} with role ${role}.` });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// 12. Get Exam Configuration (Accessible by all logged in users)
app.get('/api/exam-config', async (req, res) => {
    if (!pool) {
        return res.json({
            success: true,
            exam_name: 'CLAT',
            total_marks: 150.00,
            negative_marking: 0.25,
            subjects: [
                { subject_name: 'English', max_marks: 30 },
                { subject_name: 'GK', max_marks: 35 },
                { subject_name: 'Legal', max_marks: 40 },
                { subject_name: 'Logical', max_marks: 30 },
                { subject_name: 'QT', max_marks: 15 }
            ]
        });
    }
    try {
        const [configRows] = await pool.query('SELECT * FROM exam_config ORDER BY id DESC LIMIT 1');
        if (configRows.length === 0) {
            return res.status(404).json({ success: false, message: 'Configuration not found.' });
        }
        const config = configRows[0];
        const [subjects] = await pool.query('SELECT subject_name, max_marks FROM exam_subjects WHERE config_id = ?', [config.id]);
        res.json({
            success: true,
            exam_name: config.exam_name,
            total_marks: Number(config.total_marks),
            negative_marking: Number(config.negative_marking),
            subjects: subjects.map(s => ({
                subject_name: s.subject_name,
                max_marks: Number(s.max_marks)
            }))
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// 13. Update Exam Configuration (Admin only)
app.post('/api/admin/exam-config', authenticateToken, verifyAdminRole, async (req, res) => {
    const { exam_name, total_marks, negative_marking, subjects } = req.body;
    if (!exam_name || total_marks === undefined || negative_marking === undefined || !Array.isArray(subjects)) {
        return res.status(400).json({ success: false, message: 'Missing or invalid fields.' });
    }
    if (!pool) return res.json({ success: true, message: 'Offline mode: Mock config updated.' });

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        
        // Delete old configuration (which cascade deletes subjects)
        await connection.query('DELETE FROM exam_config');
        
        // Insert new configuration
        const [configResult] = await connection.query(
            'INSERT INTO exam_config (exam_name, total_marks, negative_marking) VALUES (?, ?, ?)',
            [exam_name, total_marks, negative_marking]
        );
        const configId = configResult.insertId;
        
        // Insert new subjects
        for (const sub of subjects) {
            await connection.query(
                'INSERT INTO exam_subjects (config_id, subject_name, max_marks) VALUES (?, ?, ?)',
                [configId, sub.subject_name, sub.max_marks]
            );
        }
        
        await connection.commit();
        res.json({ success: true, message: 'Exam configuration updated successfully.' });
    } catch (err) {
        await connection.rollback();
        res.status(500).json({ success: false, message: err.message });
    } finally {
        connection.release();
    }
});


// Fallback HTML route for SPA routing if needed, but since we are multi-page static, we just serve index.html for undefined paths
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Initialize DB and start server
initDatabase().then(() => {
    app.listen(PORT, () => {
        console.log(`CLAT GUY Server is running on http://localhost:${PORT}`);
    });
});
