import { test, expect, Locator, Response } from '@playwright/test';

// TypeScript Interface: Test Data-க்கு கரெக்டான structure & types செட் பண்றது
interface ShippingDetails {
    email: string;
    country: string;
    firstName: string;
    lastName: string;
    address: string;
    city: string;
    state: string;
    pinCode: string;
    phone: string;
}

interface CardDetails {
    number: string;
    expiry: string;
    securityCode: string;
    nameOnCard: string;
}

test('Sauce Demo Shopify E2E Purchase Flow (TypeScript)', async ({ page }) => {
    test.setTimeout(60000);

    // Typed Test Data Objects
    const shippingData: ShippingDetails = {
        email: 'karthikeyanqa17@gmail.com',
        country: 'IN',
        firstName: 'Karthik',
        lastName: 'Keyan',
        address: '123 Avinashi Road, Peelamedu',
        city: 'Coimbatore',
        state: 'TN',
        pinCode: '641004',
        phone: '9876543210'
    };

    const cardData: CardDetails = {
        number: '1',       // Bogus Gateway: '1' = Approved transaction
        expiry: '1228',    // Typed without slash -> Shopify auto-formats to '12 / 28'
        securityCode: '123',
        nameOnCard: 'Karthik Keyan'
    };

    // --- STEP 1: Home -> Catalog ---
    const baseUrl: string = 'https://sauce-demo.myshopify.com/';
    await page.goto(baseUrl);
    await expect.soft(page).toHaveURL(baseUrl);
    console.log('1. Opened Base URL:', page.url());

    const catalogLink: Locator = page.getByRole('link', { name: 'Catalog' });
    await expect.soft(catalogLink).toBeVisible();
    await catalogLink.click();
    console.log('2. Clicked on Catalog link');

    const catalogUrl: string = 'https://sauce-demo.myshopify.com/collections/all';
    await expect.soft(page).toHaveURL(catalogUrl);
    await expect.soft(page.getByRole('heading', { name: 'Products' })).toBeVisible();
    console.log('3. Moved to Catalog Page:', page.url());

    // --- STEP 2: for loop + if/else (Sold Out vs Available) ---
    const productCards: Locator = page.locator('section.product-grid a');
    const totalProducts: number = await productCards.count();
    console.log('4. Total Products Found:', totalProducts);

    let firstAvailableIndex: number = -1;
    let selectedProductName: string = '';

    for (let i: number = 0; i < totalProducts; i++) {
        const card: Locator = productCards.nth(i);
        const name: string = (await card.locator('h3').innerText()).trim();
        const price: string = (await card.locator('h4').innerText()).trim();
        const isSoldOut: boolean = await card.locator('.sold-out').isVisible();

        if (isSoldOut) {
            console.log(`   [SKIP] ${i + 1}. ${name} (${price}) -> Sold Out`);
        } else {
            console.log(`   [AVAILABLE] ${i + 1}. ${name} (${price})`);

            if (firstAvailableIndex === -1) {
                firstAvailableIndex = i;
                selectedProductName = name;
            }
        }
    }

    if (firstAvailableIndex !== -1) {
        const targetCard: Locator = productCards.nth(firstAvailableIndex);
        await expect.soft(targetCard).toBeVisible();
        await targetCard.click();
        console.log(`5. Clicked Available Product: ${selectedProductName}`);
    }

    await expect.soft(page.getByRole('heading', { name: selectedProductName })).toBeVisible();
    console.log('6. Navigated to Product Detail Page:', page.url());

    // --- STEP 3: Select Size 'M', Add to Cart 4 times (for loop), Go to Cart ---
    const sizeDropdown: Locator = page.getByLabel('Size');
    await expect.soft(sizeDropdown).toBeVisible();
    await sizeDropdown.selectOption('M');
    await expect.soft(sizeDropdown).toHaveValue('M');
    console.log('7. Selected Size: M');

    const addToCartBtn: Locator = page.getByRole('button', { name: 'Add to Cart' });
    const cartCount: Locator = page.locator('#cart-target-desktop');
    const quantityToAdd: number = 4;

    for (let j: number = 1; j <= quantityToAdd; j++) {
        await expect.soft(addToCartBtn).toBeEnabled();

        await Promise.all([
            page.waitForResponse((res: Response) => res.url().includes('/cart/add') && res.status() === 200),
            addToCartBtn.click()
        ]);

        await expect.soft(cartCount).toHaveText(`(${j})`, { timeout: 10000 });
        console.log(`8.${j}. Added to cart | Current Cart Count:`, await cartCount.innerText());
    }

    const checkOutLink: Locator = page.getByRole('link', { name: 'Check Out' });
    await expect.soft(checkOutLink).toBeVisible();
    await checkOutLink.click();
    console.log('9. Clicked Check Out link');

    const cartUrl: string = 'https://sauce-demo.myshopify.com/cart';
    await expect.soft(page).toHaveURL(cartUrl);
    await expect.soft(page.getByRole('heading', { name: 'My Cart' })).toBeVisible();
    console.log('10. Navigated to My Cart Page:', page.url());

    // --- STEP 4: My Cart Page Validation, Price Math, Order Note & Check Out ---
    const cart: Locator = page.locator('section#cart');

    const cartProductTitle: Locator = cart.locator('.row .info h3 a');
    await expect.soft(cartProductTitle).toContainText(selectedProductName);
    await expect.soft(cartProductTitle).toContainText('M');
    console.log('11. Cart Product Verified:', (await cartProductTitle.innerText()).trim());

    const qtyInput: Locator = cart.locator('.row input[name="updates[]"]');
    await expect.soft(qtyInput).toHaveValue(String(quantityToAdd));
    const actualQty: number = Number(await qtyInput.inputValue());
    console.log('12. Cart Quantity Verified:', actualQty);

    const unitPriceText: string = (await cart.locator('.row .price').innerText()).trim();
    const unitPrice: number = parseFloat(unitPriceText.replace('£', ''));
    const expectedTotal: string = (unitPrice * actualQty).toFixed(2);

    const rowTotal: Locator = cart.locator('.row .total span');
    const grandTotal: Locator = cart.locator('.cart.total h2');
    await expect.soft(rowTotal).toContainText(`£${expectedTotal}`);
    await expect.soft(grandTotal).toContainText(`£${expectedTotal}`);
    console.log(`13. Price Math Verified: £${unitPrice} x ${actualQty} = £${expectedTotal}`);

    const orderNote: Locator = page.getByPlaceholder('Add a note to your order...');
    const noteText: string = 'Please deliver between 10 AM and 6 PM. Call upon arrival.';
    await expect.soft(orderNote).toBeVisible();
    await orderNote.fill(noteText);
    await expect.soft(orderNote).toHaveValue(noteText);
    console.log('14. Order Note Filled:', noteText);

    const checkoutBtn: Locator = page.locator('#checkout');
    await expect.soft(checkoutBtn).toBeEnabled();
    await checkoutBtn.click();
    console.log('15. Clicked Check Out button on Cart Page');

    await expect.soft(page).toHaveURL(/\/checkouts\//, { timeout: 15000 });
    await expect.soft(page.getByRole('heading', { name: 'Delivery' })).toBeVisible({ timeout: 15000 });
    console.log('16. Navigated to Checkout Page:', page.url());

    // --- STEP 5: Delivery Details, Payment (iFrames) & Pay Now ---
    const contactEmail: Locator = page.getByRole('textbox', { name: 'Email' });
    if (await contactEmail.isVisible()) {
        await contactEmail.fill(shippingData.email);
        console.log('17. Contact Email Filled');
    }

    const countryDropdown: Locator = page.getByRole('combobox', { name: 'Country/Region' });
    await expect.soft(countryDropdown).toBeVisible();
    await countryDropdown.selectOption(shippingData.country);
    console.log('18. Selected Country: India (IN)');

    await page.getByPlaceholder('First name (optional)').fill(shippingData.firstName);
    await page.getByPlaceholder('Last name').fill(shippingData.lastName);

    const address: Locator = page.getByPlaceholder('Address');
    await expect.soft(address).toBeVisible({ timeout: 10000 });
    await address.fill(shippingData.address);

    await page.getByPlaceholder('City').fill(shippingData.city);
    await page.getByRole('combobox', { name: 'State' }).selectOption(shippingData.state);
    await page.getByPlaceholder('PIN code').fill(shippingData.pinCode);
    await page.getByPlaceholder('Phone (optional)').fill(shippingData.phone);
    console.log('19. All Delivery Address Details Filled');

    // Payment Section (PCI iFrames)
    await expect.soft(page.getByRole('heading', { name: 'Pay with credit card' })).toBeVisible({ timeout: 15000 });

    const cardNumber: Locator = page.frameLocator('iframe[title="Card number"]').getByRole('textbox');
    await expect.soft(cardNumber).toBeVisible({ timeout: 15000 });
    await cardNumber.click();
    await cardNumber.pressSequentially(cardData.number, { delay: 100 });
    console.log('20. Card Number Typed (Test Card: 1)');

    const expiryDate: Locator = page.frameLocator('iframe[title="Expiration date (MM / YY)"]').getByRole('textbox');
    await expect.soft(expiryDate).toBeVisible();
    await expiryDate.click();
    await expiryDate.pressSequentially(cardData.expiry, { delay: 100 });
    console.log('21. Expiry Date Typed (12/28)');

    const securityCode: Locator = page.frameLocator('iframe[title="Security code"]').getByRole('textbox');
    await expect.soft(securityCode).toBeVisible();
    await securityCode.click();
    await securityCode.pressSequentially(cardData.securityCode, { delay: 100 });
    console.log('22. Security Code Typed (123)');

    const nameOnCard: Locator = page.frameLocator('iframe[title="Name on card"]').getByRole('textbox');
    await expect.soft(nameOnCard).toBeVisible();
    await nameOnCard.fill(cardData.nameOnCard);
    console.log('23. Name on Card Filled');

    const payNowBtn: Locator = page.locator('#checkout-pay-button');
    await expect.soft(payNowBtn).toBeEnabled({ timeout: 15000 });
    await payNowBtn.click();
    console.log('24. Clicked Pay Now Button');

    await expect.soft(page).toHaveURL(/thank_you|thank-you|orders/, { timeout: 15000 });
    console.log('25. Final URL after Pay Now:', page.url());
});