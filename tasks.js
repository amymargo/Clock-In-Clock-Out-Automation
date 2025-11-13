require('dotenv').config();
const fs = require('fs');
const csv = require('csv-parser');

const getTaskForUser = async (user) => {
    const tasks = await new Promise((resolve, reject) => {
        const results = [];
        fs.createReadStream(process.env.TASK_SCHEDULE_PATH)
            .pipe(csv())
            .on('data', (data) => results.push(data))
            .on('end', () => resolve(results))
            .on('error', reject);
    });

    const today = new Date();
    let closestDateColumn = null;

    // Find the closest past date column
    const headers = Object.keys(tasks[0]);
    for (let i = 5; i < headers.length; i++) { // Skip the first five columns (Assignments, Start date, Finish date, etc.)
        const cellDate = headers[i].trim();
        const [month, year] = cellDate.split('.');
        const cellDateObject = new Date(`20${year}-${month}-01`);

        if (cellDateObject <= today) {
            closestDateColumn = headers[i];
        } else {
            break;
        }
    }

    if (closestDateColumn === null) {
        throw new Error('No valid date found in the past');
    }

    let task = null;
    for (const row of tasks) {
        if (row[closestDateColumn] && row[closestDateColumn].includes(user.name)) {
            task = row['Assignments'];
            break;
        }
    }

    if (task === null) {
        throw new Error(`No task found for user ${user.name}`);
    }

    return task;
};

module.exports = { getTaskForUser };
