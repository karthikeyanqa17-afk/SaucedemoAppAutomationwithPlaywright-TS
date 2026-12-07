# Sauce Demo Shopify — Playwright E2E Automation (TypeScript)

End-to-End (E2E) test automation suite built with **Playwright & TypeScript** for the [Sauce Demo Shopify](https://sauce-demo.myshopify.com/) store, covering Catalog browsing through Payment checkout.

## Automated E2E Flow
1. **Home → Catalog:** Navigates to `/collections/all` and validates page load.
2. **Sold Out Filtering (`for` + `if/else`):** Loops through all catalog products, skips **Sold Out** items, and selects the first available product (`Black heels`).
3. **Product Detail & Cart Loop:** Selects size `M`, adds the item **4 times** using a `for` loop synchronized with `/cart/add` network responses (`waitForResponse`), and verifies live cart count updates.
4. **My Cart Validation:** Scopes locators to `section#cart` (avoiding duplicate `#drawer` DOM traps), verifies quantity, validates `Unit Price × Quantity = Total Price` dynamically, adds an order note, and proceeds to Checkout.
5. **Delivery & Payment (PCI iFrames):** Fills shipping details using typed interfaces (`ShippingDetails`, `CardDetails`) and accessible locators (`getByRole('combobox')`, `getByPlaceholder`), handles Shopify PCI payment `<iframe>` fields via `frameLocator` + `pressSequentially()`, and completes checkout using Shopify's Bogus Test Gateway.

## Key Playwright & TypeScript Practices Used
- **Type Safety:** Custom TypeScript `interface` definitions (`ShippingDetails`, `CardDetails`) and explicit Playwright types (`Locator`, `Response`)
- **Soft Assertions (`expect.soft`)** with detailed step-by-step console logging
- **Network Synchronization** (`Promise.all` + `page.waitForResponse`) to prevent AJAX race conditions
- **iFrame Handling** (`page.frameLocator`) and realistic typing (`pressSequentially`) for masked card inputs
- **Resilient Locators** (`getByRole`, `getByPlaceholder`, `getByLabel`) avoiding dynamic IDs and hidden honeypot inputs

## Tech Stack
- **Playwright** (`@playwright/test`)
- **TypeScript**
- **Node.js**

## How to Run
```bash
# Install dependencies
npm install

# Install Playwright browsers
npx playwright install

# Run all tests (headless)
npx playwright test

# Run the E2E test in headed mode (Chromium)
npx playwright test tests/SauceDemoProductsList.spec.ts --project=chromium --headed

# View HTML report
npx playwright show-report