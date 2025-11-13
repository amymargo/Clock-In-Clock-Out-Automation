const schedule = require('node-schedule');
const { scheduleTasks, successfulClockIns, successfulClockOuts } = require('./schedule');
const { sendEmail } = require('./email');

const startDailySchedule = () => {
    console.log('running..')
    schedule.scheduleJob('0 9 * * *', () => {
        console.log('scheduling tasks now');
        scheduleTasks();
        successfulClockIns.length = 0;
        successfulClockOuts.length = 0;
    });

    schedule.scheduleJob('5 10 * * *', () => {
        console.log('sending clockin email');
        sendEmail('Clock-In Report', `Successfully clocked in: ${successfulClockIns.join(', ')}`);
    });

    schedule.scheduleJob('5 19 * * *', () => {
        console.log('sending clockout email');
        sendEmail('Clock-Out Report', `Successfully clocked out: ${successfulClockOuts.join(', ')}`);
    });
};

startDailySchedule();