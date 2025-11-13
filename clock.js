require('dotenv').config();
const puppeteer = require('puppeteer');
const { getTaskForUser } = require('./tasks');

const param_puppeteer = {
    args: ["--incognito"],
    executablePath: process.env.CHROMIUM_BROWSER_PATH,
    headless: true,
    defaultViewport: null
};

const loginAndClock = async (user, action, successfulClockIns, successfulClockOuts) => {
    const browser = await puppeteer.launch(param_puppeteer);
    const page = (await browser.pages())[0];

    try{
        await page.goto(process.env.LOGIN_URL);
        await new Promise(r => setTimeout(r, 1000));

        // Enter the username
        await page.waitForSelector('input[name="username"]', { visible: true });
        await page.type('input[name="username"]', user.username);
        await page.click('button[type="submit"]'); // Click the submit button for the username
        await new Promise(r => setTimeout(r, 1000));

        // Enter the password
        await page.waitForSelector('input[name="password"]', { visible: true });
        await page.type('input[name="password"]', user.password);
        await page.click('button[type="submit"]'); // Click the submit button for the password
        await page.waitForNavigation(); // Wait for the navigation

        // Perform the clock-in or clock-out action
        if (action === 'clockin') {
            await clockin(page, user, successfulClockIns);
        } else if (action === 'clockout') {
            await clockout(page, user, successfulClockOuts);
        }

        await new Promise(r => setTimeout(r, 5000));
    } catch (error) {
        console.error(`Error during ${action} for user ${user.name}:`, error);
    } finally {
        await browser.close();
    }
};

const clockin = async (page, user, successfulClockIns) => {
    try{
        // Click the office button
        await page.waitForSelector('input[name="location-type"][value="office"]', { visible: true });
        await page.evaluate(() => {
            document.querySelector('input[name="location-type"][value="office"]').click();
        });
        await new Promise(r => setTimeout(r, 1000));

        // Click the clock-in button
        await page.waitForSelector('button.button.button_color_blue', { visible: true });
        await page.click('button.button.button_color_blue');
        await new Promise(r => setTimeout(r, 1000));

        // Get the task for the user
        const taskName = await getTaskForUser(user);
        console.log(`Task for user ${user.name}: ${taskName}`);

        // Select the task in the dropdown by matching the text
        await page.waitForSelector('select.dashboard-select__select', { visible: true });
        await page.evaluate((taskName) => {
            const options = [...document.querySelectorAll('select.dashboard-select__select option')];
            const option = options.find(option => option.textContent.trim() === taskName);
            if (option) {
                option.selected = true;
                const event = new Event('change', { bubbles: true });
                option.parentElement.dispatchEvent(event);
            }
        }, taskName);
        await new Promise(r => setTimeout(r, 1000));

        // Click the punch in and start task button
        await page.evaluate(() => {
            const buttons = [...document.querySelectorAll('button.base-modal__button.base-modal__button_blue')];
            const button = buttons.find(button => button.textContent.trim() === 'Punch in and start task');
            if (button) {
                button.click();
            }
        });

        //check that it actually clocked in by checking if the clockout button exists
        await new Promise(r => setTimeout(r, 1500));
        const finalButtonExists = await page.evaluate(() => {
            return !!document.querySelector('button.button.button_color_green');
        });
        if (finalButtonExists) {
            console.log('Clock-in for ', user.name, ' successful!');
            successfulClockIns.push(user.name);
        }
    } catch (error) {
        console.error(`Error during clock-in for user ${user.name}:`, error);
    }
};

const clockout = async (page, user, successfulClockOuts) => {
    try{
        // Perform the clock-out action
        await page.waitForSelector('button.button.button_color_green', { visible: true });
        await page.click('button.button.button_color_green'); // Click the clock-out button
        await new Promise(r => setTimeout(r, 1000));

        const buttonText = 'Yes, pause the task and punch out';
        // Use page.evaluate to find the button by its text and click it
        const clicked = await page.evaluate((buttonText) => {
            const buttons = [...document.querySelectorAll('button')];
            const confirmationButton = buttons.find(button => button.textContent.trim() === buttonText);
            if (confirmationButton) {
                confirmationButton.click();
                return true;
            }
            return false;
        }, buttonText);

        // Check that it worked by checking if the clock-in button is there
        await new Promise(r => setTimeout(r, 1500));
        const finalButtonExists = await page.evaluate(() => !!document.querySelector('button.button.button_color_blue'));
        if (finalButtonExists) {
            console.log('Clock-out for ', user.name, ' successful!');
            successfulClockOuts.push(user.name);
        }
    } catch (error) {
        console.error(`Error during clock-out for user ${user.name}:`, error);
    }
};

module.exports = { loginAndClock };
