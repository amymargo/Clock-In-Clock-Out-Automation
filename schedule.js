require('dotenv').config();
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const { loginAndClock } = require('./clock');

const users = [
    { name: process.env.USER1_NAME, username: process.env.USER1_USERNAME, password: process.env.USER1_PASSWORD },
    { name: process.env.USER2_NAME, username: process.env.USER2_USERNAME, password: process.env.USER2_PASSWORD },
    { name: process.env.USER3_NAME, username: process.env.USER3_USERNAME, password: process.env.USER3_PASSWORD },
    { name: process.env.USER4_NAME, username: process.env.USER4_USERNAME, password: process.env.USER4_PASSWORD },
    { name: process.env.USER5_NAME, username: process.env.USER5_USERNAME, password: process.env.USER5_PASSWORD },
];

const successfulClockIns = [];
const successfulClockOuts = [];

const getRandomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const downloadCSV = async () => {
    const fetch = (await import('node-fetch')).default;
    const response = await fetch(process.env.CSV_URL);
    const filePath = path.join(__dirname, 'login.csv');
    const fileStream = fs.createWriteStream(filePath);

    return new Promise((resolve, reject) => {
        response.body.pipe(fileStream);
        response.body.on('error', reject);
        fileStream.on('finish', () => resolve(filePath));
    });
};

const parseCSV = async (filePath) => {
    const data = [];
    return new Promise((resolve, reject) => {
        fs.createReadStream(filePath)
            .pipe(csv({
                separator: ',',
                mapHeaders: ({ header, index }) => {
                    const headerMapping = {
                        0: 'date',
                        1: 'day',
                        2: 'remark',
                        3: process.env.USER1_NAME,
                        4: process.env.USER2_NAME,
                        5: process.env.USER3_NAME,
                        6: process.env.USER4_NAME,
                        7: process.env.USER5_NAME,
                    };
                    return headerMapping[index] || header;
                }
            }))
            .on('data', (row) => data.push(row))
            .on('end', () => resolve(data))
            .on('error', reject);
    });
};

const scheduleTasks = async () => {
    try{
        const now = new Date();
        const today = now.toISOString().split('T')[0];

        const filePath = await downloadCSV();
        const data = await parseCSV(filePath);

        const todayRow = data.find(row => row.date === today);

        if (!todayRow) {
            console.log(`No schedule found for ${today}`);
            return;
        }

        users.forEach(user => {
            if (todayRow[user.name] === 'V') {
                const clockInTime = new Date();
                clockInTime.setHours(9, 30 + getRandomInt(0, 30), getRandomInt(0, 59), getRandomInt(0, 999));
                console.log(`Clock in time set for: ${user.name} - ${clockInTime}`);

                const clockOutTime = new Date();
                clockOutTime.setHours(18, 30 + getRandomInt(0, 30), getRandomInt(0, 59), getRandomInt(0, 999));
                console.log(`Clock out time set for: ${user.name} - ${clockOutTime}`);

                const timeToClockIn = clockInTime.getTime() - now.getTime();
                const timeToClockOut = clockOutTime.getTime() - now.getTime();

                if (timeToClockIn > 0) {
                    setTimeout(async () => {
                        try {
                            await loginAndClock(user, 'clockin', successfulClockIns, successfulClockOuts);
                        } catch (error) {
                            console.error(`Error clocking in for user ${user.name}:`, error);
                        }
                    }, timeToClockIn);
                }

                if (timeToClockOut > 0) {
                    setTimeout(async () => {
                        try {
                            await loginAndClock(user, 'clockout', successfulClockIns, successfulClockOuts);
                        } catch (error) {
                            console.error(`Error clocking out for user ${user.name}:`, error);
                        }
                    }, timeToClockOut);
                }
            }
        });
    } catch (error) {
        console.error('Error scheduling tasks:', error);
    }
};

module.exports = { scheduleTasks, successfulClockIns, successfulClockOuts };
