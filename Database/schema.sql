-- LEXTRACK MySQL Database Schema
-- Run this script to initialize the database structure.

CREATE DATABASE IF NOT EXISTS lextrack_db;
USE lextrack_db;

-- 1. Users Table (Core credentials and authentication)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('student', 'mentor', 'admin') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Students Table (Student-specific metadata)
CREATE TABLE IF NOT EXISTS students (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    batch_name VARCHAR(50) DEFAULT 'CLAT 2026 Batch A',
    last_active_at TIMESTAMP NULL DEFAULT NULL,
    consistency_score INT DEFAULT 0, -- Study tracking consistency index (0-100)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Mentors Table (Mentor-specific metadata)
CREATE TABLE IF NOT EXISTS mentors (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Daily Plans Table (Daily study hours tracking)
CREATE TABLE IF NOT EXISTS daily_plans (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    plan_date DATE NOT NULL,
    english_hours DECIMAL(4,2) DEFAULT 0.00,
    gk_hours DECIMAL(4,2) DEFAULT 0.00,
    legal_hours DECIMAL(4,2) DEFAULT 0.00,
    logical_hours DECIMAL(4,2) DEFAULT 0.00,
    qt_hours DECIMAL(4,2) DEFAULT 0.00,
    daily_notes TEXT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    UNIQUE KEY uq_student_date (student_id, plan_date),
    INDEX idx_student_date (student_id, plan_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Daily Tasks Table (Nested daily action checklists)
CREATE TABLE IF NOT EXISTS daily_tasks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    daily_plan_id INT NOT NULL,
    task_description VARCHAR(255) NOT NULL,
    is_completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (daily_plan_id) REFERENCES daily_plans(id) ON DELETE CASCADE,
    INDEX idx_plan_id (daily_plan_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Mock Reflections Table (Numerical scores and multi-dimensional reviews)
CREATE TABLE IF NOT EXISTS mock_reflections (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    mock_name VARCHAR(150) NOT NULL,
    mock_date DATE NOT NULL,
    
    -- Numerical Section Scores
    score_english DECIMAL(5,2) DEFAULT 0.00,
    score_gk DECIMAL(5,2) DEFAULT 0.00,
    score_legal DECIMAL(5,2) DEFAULT 0.00,
    score_logical DECIMAL(5,2) DEFAULT 0.00,
    score_qt DECIMAL(5,2) DEFAULT 0.00,
    
    -- Attempts Stats
    total_attempted INT NOT NULL,
    total_correct INT NOT NULL,
    total_incorrect INT NOT NULL,
    
    -- "Before The Mock" fields
    sleep_hours DECIMAL(4,2) DEFAULT 0.00,
    previous_day_study TEXT,
    mental_state VARCHAR(100),
    wake_up_time TIME,
    mock_day_prep TEXT,
    
    -- "During The Mock" fields
    panicked BOOLEAN DEFAULT FALSE,
    hardest_section VARCHAR(50),
    time_management_reflection TEXT,
    energy_level VARCHAR(50),
    
    -- "Where Did You Lack?" fields
    weakest_section VARCHAR(50),
    mistake_reasons TEXT,
    mistake_pattern TEXT,
    unattempted_questions TEXT,
    
    -- "What Will You Change?" fields
    first_thing_to_change TEXT,
    next_week_tasks TEXT,
    strongest_subject VARCHAR(50),
    final_reflection TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    INDEX idx_student_mock (student_id, mock_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Mistakes Log Table (Tracking students' specific error cards)
CREATE TABLE IF NOT EXISTS mistakes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    mistake_date DATE NOT NULL,
    subject VARCHAR(50) NOT NULL, -- English, GK, Legal, Logical, QT
    mistake_description TEXT NOT NULL,
    root_cause TEXT NOT NULL,
    lesson_learned TEXT NOT NULL,
    status ENUM('pending', 'resolved') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    INDEX idx_student_subject (student_id, subject)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Mentor Comments Table (Actionable guidance on mock reviews)
CREATE TABLE IF NOT EXISTS mentor_comments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    mock_reflection_id INT NOT NULL,
    mentor_id INT NOT NULL,
    comment_text TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (mock_reflection_id) REFERENCES mock_reflections(id) ON DELETE CASCADE,
    FOREIGN KEY (mentor_id) REFERENCES mentors(id) ON DELETE CASCADE,
    INDEX idx_reflection_id (mock_reflection_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Exam Configuration Table
CREATE TABLE IF NOT EXISTS exam_config (
    id INT AUTO_INCREMENT PRIMARY KEY,
    exam_name VARCHAR(150) NOT NULL DEFAULT 'CLAT',
    total_marks DECIMAL(5,2) NOT NULL DEFAULT 150.00,
    negative_marking DECIMAL(4,2) NOT NULL DEFAULT 0.25,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Exam Subjects Table
CREATE TABLE IF NOT EXISTS exam_subjects (
    id INT AUTO_INCREMENT PRIMARY KEY,
    config_id INT NOT NULL,
    subject_name VARCHAR(100) NOT NULL,
    max_marks DECIMAL(5,2) NOT NULL,
    FOREIGN KEY (config_id) REFERENCES exam_config(id) ON DELETE CASCADE,
    UNIQUE KEY uq_config_subject (config_id, subject_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Dynamic Mock Section Scores Table
CREATE TABLE IF NOT EXISTS mock_section_scores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    mock_reflection_id INT NOT NULL,
    subject_name VARCHAR(100) NOT NULL,
    score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    FOREIGN KEY (mock_reflection_id) REFERENCES mock_reflections(id) ON DELETE CASCADE,
    UNIQUE KEY uq_reflection_subject (mock_reflection_id, subject_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

