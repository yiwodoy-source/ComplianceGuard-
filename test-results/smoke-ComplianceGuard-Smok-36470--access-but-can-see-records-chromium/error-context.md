# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: smoke.spec.js >> ComplianceGuard Smoke Tests >> viewer (bookends) has restricted access but can see records
- Location: tests\smoke.spec.js:17:5

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('text=Total Records')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('text=Total Records')

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - button "Switch to light mode" [ref=e5] [cursor=pointer]: ☀️
  - generic [ref=e6]:
    - generic [ref=e7]:
      - generic [ref=e8]: 🛡️
      - generic [ref=e9]: ComplianceGuard
      - generic [ref=e10]: Your compliance, secured.
    - generic [ref=e11]:
      - generic [ref=e12]:
        - generic [ref=e13]:
          - generic [ref=e14]: Username
          - generic [ref=e15]:
            - generic: 👤
            - textbox "Username" [ref=e16]:
              - /placeholder: Enter your username
              - text: bookends
        - generic [ref=e17]:
          - generic [ref=e18]: Password
          - generic [ref=e19]:
            - generic: 🔒
            - textbox "Password" [ref=e20]:
              - /placeholder: Enter your password
            - button "Show password" [ref=e21] [cursor=pointer]: 👁
          - button "Forgot password?" [ref=e23] [cursor=pointer]
        - alert [ref=e24]:
          - generic [ref=e25]: ⚠️
          - text: Authentication service unavailable
        - button "Sign In →" [ref=e26] [cursor=pointer]
      - generic [ref=e27]: Accounts must be provisioned by your administrator.
```

# Test source

```ts
  1  | import { test, expect } from "@playwright/test";
  2  | 
  3  | test.describe("ComplianceGuard Smoke Tests", () => {
  4  |     test("successful admin login and dashboard load", async ({ page }) => {
  5  |         await page.goto("/");
  6  | 
  7  |         // Login
  8  |         await page.fill('input[placeholder="Enter your username"]', "admin");
  9  |         await page.fill('input[placeholder="Enter your password"]', "admin123");
  10 |         await page.click('button:has-text("Sign In")');
  11 | 
  12 |         // Verify Dashboard
  13 |         await expect(page.locator("text=Total Records")).toBeVisible();
  14 |         await expect(page.locator("text=Administrator").first()).toBeVisible();
  15 |     });
  16 | 
  17 |     test("viewer (bookends) has restricted access but can see records", async ({ page }) => {
  18 |         await page.goto("/");
  19 | 
  20 |         // Login
  21 |         await page.fill('input[placeholder="Enter your username"]', "bookends");
  22 |         await page.fill('input[placeholder="Enter your password"]', "bookends123");
  23 |         await page.click('button:has-text("Sign In")');
  24 | 
  25 |         // Verify Dashboard
> 26 |         await expect(page.locator("text=Total Records")).toBeVisible();
     |                                                          ^ Error: expect(locator).toBeVisible() failed
  27 | 
  28 |         // Navigate to Records
  29 |         await page.click('button:has-text("Records")');
  30 |         await expect(page.locator('button:has-text("unpaid")').first()).toBeVisible();
  31 | 
  32 |         // Verify Settings is not in the sidebar (Admin only)
  33 |         await expect(page.locator('button:has-text("Settings")')).not.toBeVisible();
  34 |     });
  35 | });
  36 | 
```