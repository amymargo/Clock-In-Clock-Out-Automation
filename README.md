# ⏰ Clock In / Clock Out Automation

Automates the process of clocking in and out of a web-based time tracking system using **Node.js** and **Puppeteer**.  
This tool allows multiple users to automatically log in, start their assigned task, and clock out at the end of the day, securely and hands-free.

---

## 🚀 Features
- Automated login, task selection, and clock-in/out for multiple users  
- Headless mode (runs invisibly - ideal for Raspberry Pi or servers)  
- Randomized time offsets for natural clock-in/out times  
- Dynamic daily schedule based on `login.csv`  
- Smart task detection using `task_schedule.csv`  
- Daily email reports of successful clock-ins and clock-outs  
- All credentials and URLs securely stored in `.env`

---

## ⚙️ Workflow Overview

### 1. Initialization  
When the program starts (`index.js`):
- Loads environment variables from `.env`
- Imports user credentials (names, usernames, passwords)
- Sets up arrays to track successful clock-ins and clock-outs

### 2. Download Daily Schedule  
The script fetches the latest `login.csv` schedule from a secure private URL defined in `.env`.  
This CSV lists which users are working that day, anyone marked off is automatically skipped.

### 3. Task Matching  
Before clocking in, the script reads `task_schedule.csv`, which contains:
- A master task plan for the entire year  
- Each column represents a date  
- Each row represents a task, with the names of users assigned on those dates  

When a user clocks in, the program finds today’s column in this sheet, locates their name, and selects the correct task automatically.

### 4. Automated Login and Clock Action  
The core automation happens inside `clock.js`:
- Opens Chromium in headless mode via Puppeteer  
- Logs into the time clock website  
- If clocking in:
  - Selects “Office” as the location  
  - Clicks **Clock In**  
  - Chooses the correct task  
  - Confirms with **Punch in and start task**  
- If clocking out:
  - Clicks **Clock Out**  
  - Confirms with **Yes, pause the task and punch out**  
- Confirms success visually and records results

### 5. Email Notifications  
After all users are processed, `email.js` sends an email summary of successful and failed clock-ins/out using **Nodemailer**.  
SMTP credentials are securely stored in `.env`.

### 6. Daily Cycle  
`index.js` uses **node-schedule** to automate:
- 🕘 9:00 AM → Run all scheduled clock-ins  
- 🕔 5:00 PM → Run all scheduled clock-outs  
- 🕥 10:05 AM & 🕖 7:05 PM → Send email summaries  
Each user’s times are slightly randomized for natural variation.

---
## 📄 File-by-File Breakdown

### 🟩 `index.js`
- Starts the automation cycle using **node-schedule**
- Triggers `scheduleTasks()` from `schedule.js`
- Sends automatic email reports for clock-in and clock-out results

### 🟧 `schedule.js`
- Downloads and parses `login.csv` from a private URL  
- Determines who is scheduled to work today  
- Randomly offsets times to make the process look natural  
- Calls `loginAndClock()` from `clock.js` for each user  

### 🟦 `clock.js`
- Handles browser automation with Puppeteer
- Logs in to the website
- Performs clock-in/clock-out
- Verifies the action succeeded and records results

### 🟨 `tasks.js`
- Reads `task_schedule.csv` to find the correct task for each user and date  
- Ensures the right task is selected during clock-in

### 🟪 `email.js`
- Uses **Nodemailer** to send daily summary emails  
- SMTP credentials, sender, and recipients stored in `.env`

---

## ⚫ `.env` File

Your `.env` should contain the following keys (example template):

```bash
CHROMIUM_BROWSER_PATH=/usr/bin/chromium-browser
LOGIN_URL=https://example.com/login

SMTP_HOST=smtp.mailprovider.com
SMTP_PORT=465
SMTP_USER=you@example.com
SMTP_PASS=yourpassword
EMAIL_FROM=you@example.com
EMAIL_TO=notifications@example.com

CSV_URL=https://private.example.com/login.csv
TASK_SCHEDULE_PATH=task_schedule.csv

USER1_NAME=User One
USER1_USERNAME=user1@example.com
USER1_PASSWORD=password
USER2_NAME=User Two
USER2_USERNAME=user2@example.com
USER2_PASSWORD=password
# ...add more as needed
```
---
## 🧾 Setup & Run

### 1. Install Dependencies

npm install

### 2. Create `.env`
Add your configuration following the example above.

### 3. Run the Automation

To run manually:
node index.js


To schedule automatically (via cron or systemd), set it to run `index.js` daily.

---
## 🧩 Notes
- The system is designed to run continuously (ideal for Raspberry Pi or server setups).  
- Add or remove users by editing the `users` array in `schedule.js`.
- `login.csv` and `task_schedule.csv` are **not included** in this repository because they contain sensitive internal scheduling information.  

### 📄 `task_schedule.csv` (private)
- A year-long master task assignment sheet.  
- Each column represents a date.  
- Each row represents a task, with the names of the users assigned on that date.  
- During clock-in, the automation looks up today's date, finds the user’s name, and automatically selects the correct task on the time-clock website.

### 📄 `login.csv` (private, fetched automatically)
- A dynamic work schedule showing who is working each day.  
- Stored on a private website and downloaded fresh every time the script runs.  
- Users can update this sheet (marking off days they won’t be in), and the program automatically skips them.

---

Author: Amy Margolina