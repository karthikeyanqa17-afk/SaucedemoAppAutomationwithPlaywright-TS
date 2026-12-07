import { test, expect } from '@playwright/test';
import users from '../test-data/users.json'; // 1. JSON Import

for (const user of users) { // 2. Loop OUTSIDE test()
    
    test(`AccRegistration - ${user.email}`, async ({ page }) => { // 3. Unique Title
        await page.goto('https://sauce-demo.myshopify.com/');
        await page.getByRole('link', { name: 'Sign up' }).click();

        await page.locator('input#first_name').fill(user.firstName);
        await page.locator('input#last_name').fill(user.lastName);
        await page.locator('input#email').fill(user.email);
        await page.locator('input#password').fill(user.password);
        await page.locator('input[value="Create"]').click();
    });

}