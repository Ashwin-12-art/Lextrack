# CLAT GUY - CLAT Aspirant Performance Journal

CLAT GUY is a performance tracking, mock exam reflection journal, and mistake logging application designed for CLAT aspirants and their mentors. 

## Key Features
1. **Gate Selection Page**: Replicates the Figma reference screenshot using the premium Google Font `Outfit`, featuring the custom cream background, and the **gold hover/active accent** on the Student Login button.
2. **Student Portal**:
   - **Dashboard**: Central home hub showing quick KPI widgets (average score, consistency score, active mistakes) and recent mentor feedback.
   - **Daily Planner**: Date-based log for study hours in the 5 CLAT subjects (English, GK, Legal, Logical, QT), daily notes, and a dynamic to-do checklist.
   - **Mock Reflection Journal**: Stepped wizard form logging scores, attempted vs correct answers, mental state, panic triggers, unattempted questions, and next week's tactics.
   - **Mistakes Log**: Register of mistakes, root causes, and lesson cards with interactive toggles to resolve mistakes.
   - **Progress Analytics**: Line charts showing total score progress trends over time and section averages bar charts (rendered via Chart.js).
3. **Mentor Portal**:
   - **Dashboard / Directory**: Cohort management directory displaying last active, mock frequency, pending mistakes count, and consistency score.
   - **Student Profile View**: Detailed audit of any student's daily planner logs, mock reflections, mistake logbooks, and an interactive comment board to post personalized recommendations.
   - **Batch Analytics**: Aggregated bar charts of section averages, doughnut charts of mistake frequencies, top performers ranking, and alert lists for inactive students.
   - **Reports**: Print-friendly layouts for weekly progress summary report cards.
4. **Admin Portal**: User account creation (students & mentors) and direct database re-seeding controls.

---

## File Structure
```
c:\LEXTRACK\
├── index.html                   # Figma-aligned Portal Gateway (Landing Page)
├── server.js                    # Express Backend server (Node + MySQL)
├── package.json                 # Node dependencies
├── Database/
│   └── schema.sql               # MySQL DDL table schemas
├── Authentication/
│   ├── shared/
│   │   ├── style.css            # Shared login styles
│   ├── Student Login/index.html # Student Login screen (Gold hover theme)
│   ├── Mentor Login/index.html  # Mentor Login screen
│   └── Admin Portal/index.html  # Admin Login screen
├── Student portal/
│   ├── shared/
│   │   ├── main.css             # Student layout styles
│   │   └── app.js               # Route guard & sidebar builder
│   ├── Dashboard/index.html     # Student Dashboard
│   ├── Daily planner/index.html # Study Planner & checklist
│   ├── Mistakes Log/index.html  # Log, filter, and resolve mistakes
│   ├── Mock Reflection Mistakes Log/index.html # Stepped mock wizard
│   ├── Profile/index.html       # Profile settings name changer
│   └── Progress Dashboard/index.html # Chart.js performance analytics
├── Mentor portal/
│   ├── shared/
│   │   ├── main.css             # Mentor layout styles
│   │   └── app.js               # Route guard & sidebar builder
│   ├── Dashboard/index.html     # Mentor Dashboard Directory
│   ├── student managment/index.html # Detailed student grid
│   ├── Student Profile View/index.html # Student deep-dive analysis
│   ├── Analytics Dashboard/index.html # Cohort-wide analytics charts
│   └── Reports/index.html       # Print-ready batch reports
```

---

## How to Run

### Method A: Zero-Installation Offline Demo (Easiest)
Because of the robust frontend design, you do not need Node.js or MySQL running to browse the user interfaces.
1. Double-click the root `index.html` file to open it in your browser.
2. Click **Student Login** (notice the button turns gold on hover/click).
3. Log in with demo credentials: `student1@clatguy.com` / `student123`. Click **Access Dashboard**.
4. Browse pages, add tasks, log mock reflections, log mistakes, and click status badges to resolve them.
5. Click **Sign Out**, click **Mentor Login**, log in with `mentor1@clatguy.com` / `mentor123`.
6. Audit student files, post feedback comments, check Batch Analytics, and look at the Batch Reports view.

### Method B: Live MySQL & Express Server Setup
If you want to persist data to a local or remote MySQL database:
1. **Start MySQL**: Ensure your local MySQL server is running (e.g., via XAMPP, WampServer, or native installer).
2. **Configure Variables**: Create a `.env` file in the root `c:\LEXTRACK\` folder with the following variables:
   ```env
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=clatguy_db
   PORT=3000
   ```
3. **Install Dependencies**: Run:
   ```bash
   npm install
   ```
4. **Start the Server**: Run:
   ```bash
   npm start
   ```
   The server will connect to MySQL, run the initialization queries in `Database/schema.sql` to build the tables, and seed the database with **15 dummy student accounts**, dozens of mock plans, scores, mistakes, and comments.
5. **Access the Portals**: Open `http://localhost:3000` in your web browser.
