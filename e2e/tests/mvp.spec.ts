import { test, expect } from '@playwright/test';

test('MVP: login school -> create order -> bureau overview', async ({ page }) => {
  // School login
  await page.goto('/school/login');
  await page.getByLabel('用户名').fill('s1admin');
  await page.getByLabel('密码').fill('123456');
  await page.getByRole('button', { name: '登录' }).click();
  await expect(page).toHaveURL(/school\/?$/);

  // Create order page
  await page.goto('/school/procurement/order');
  await page.getByPlaceholder('搜索公库').fill('食材');
  await page.getByRole('button', { name: '搜索' }).click();
  // Wait and click first row
  await page.waitForTimeout(500);
  const table = page.locator('.el-table__body');
  await table.click();
  await page.getByRole('button', { name: '提交订单' }).click();

  // Bureau login and visit dashboard
  await page.goto('/bureau/login');
  await page.getByLabel('用户名').fill('bureau');
  await page.getByLabel('密码').fill('123456');
  await page.getByRole('button', { name: '登录' }).click();
  await expect(page).toHaveURL(/bureau\/?$/);
  await expect(page.getByText('数据监测驾驶舱')).toBeVisible();
});

