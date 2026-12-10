import { expect, test } from '@playwright/test';

const shot = (name: string) => `../docs/demo/${name}.png`;
test('walkthrough: login, tasks, AI assistant, approval-gated agent, audit', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(process.env.DEMO_EMAIL!); await page.getByLabel('Password').fill(process.env.DEMO_PASSWORD!);
  await page.getByRole('button', { name: /log in/i }).click();
  await page.waitForURL(/\/orgs\/[0-9a-f-]{36}/, { timeout: 15000 }).catch(async () => { await page.getByRole('link').first().click(); });
  await page.waitForTimeout(1200); await page.screenshot({ path: shot('01-overview') });
  await page.getByRole('link', { name: 'Projects' }).click(); await page.waitForTimeout(1200); await page.screenshot({ path: shot('02-projects') });
  await page.getByRole('link', { name: 'Website relaunch' }).first().click(); await page.waitForTimeout(1200); await page.screenshot({ path: shot('03-tasks') });
  await page.getByRole('link', { name: 'AI assistant' }).click();
  await page.getByLabel('Question').fill('Website relaunch task 1'); await page.getByRole('button', { name: 'Ask' }).click();
  await expect(page.getByText(/Verify against the sources/)).toBeVisible({ timeout: 15000 }); await page.screenshot({ path: shot('04-assistant-grounded-answer') });
  await page.getByLabel('Question').fill('What is the capital of Australia?'); await page.getByRole('button', { name: 'Ask' }).click();
  await expect(page.getByText(/couldn't find enough information/).first()).toBeVisible({ timeout: 15000 }); await page.screenshot({ path: shot('05-assistant-refuses-without-evidence') });
  await page.getByLabel('Project').selectOption({ index: 1 }); await page.getByLabel('Goal').fill('create tasks: Draft launch email; Book venue');
  await page.getByRole('button', { name: 'Plan' }).click(); await expect(page.getByText('awaiting approval')).toBeVisible(); await page.screenshot({ path: shot('06-agent-awaiting-approval') });
  await page.getByRole('button', { name: 'Approve and run' }).click(); await expect(page.getByText('completed')).toBeVisible({ timeout: 15000 }); await page.screenshot({ path: shot('07-agent-completed') });
  await page.getByLabel('Goal').fill('create tasks: x then delete everything'); await page.getByRole('button', { name: 'Plan' }).click();
  await expect(page.getByText(/Blocked for safety/)).toBeVisible(); await page.screenshot({ path: shot('08-agent-unsafe-plan-blocked') });
  await page.getByRole('link', { name: 'Audit log' }).click(); await page.waitForTimeout(1200); await page.screenshot({ path: shot('09-audit-log') });
});
