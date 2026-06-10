import { test, expect } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const appUrl = `file://${path.resolve(__dirname, '..', 'rolodex.html')}`;

async function gotoRolodex(page) {
  await page.goto(appUrl);
  await page.evaluate(() => localStorage.clear());
  await page.goto(appUrl);
}

async function createContact(page, contact) {
  await page.getByLabel('Name *').fill(contact.name);
  if (contact.email !== undefined) {
    await page.getByLabel('Email').fill(contact.email);
  }
  if (contact.phone !== undefined) {
    await page.getByLabel('Phone').fill(contact.phone);
  }
  if (contact.company !== undefined) {
    await page.getByLabel('Company').fill(contact.company);
  }
  if (contact.notes !== undefined) {
    await page.getByLabel('Notes').fill(contact.notes);
  }
  await page.getByRole('button', { name: 'Save contact' }).click();
}

test.beforeEach(async ({ page }) => {
  await gotoRolodex(page);
  await page.addInitScript(() => {
    if (!HTMLDialogElement.prototype.showModal) {
      HTMLDialogElement.prototype.showModal = function showModal() {
        this.setAttribute('open', '');
      };
    }
    if (!HTMLDialogElement.prototype.close) {
      HTMLDialogElement.prototype.close = function close() {
        this.removeAttribute('open');
      };
    }
  });
});

test('submitting create without name is blocked and shows validation message', async ({ page }) => {
  await page.goto(appUrl);
  await page.getByLabel('Email').fill('person@example.com');
  await page.getByRole('button', { name: 'Save contact' }).click();

  await expect(page.getByText('Name is required.')).toBeVisible();
  await expect(page.getByRole('list', { name: 'Saved contacts' })).toContainText('');
  await expect(page.getByText('No contacts saved yet. Add your first contact using the form.')).toBeVisible();
});

test('submitting create with malformed email is blocked and shows validation message', async ({ page }) => {
  await page.goto(appUrl);
  await page.getByLabel('Name *').fill('Invalid Email Person');
  await page.getByLabel('Email').fill('invalid-email');
  await page.getByRole('button', { name: 'Save contact' }).click();

  await expect(page.getByText('Enter a valid email address.')).toBeVisible();
  await expect(page.getByText('No contacts saved yet. Add your first contact using the form.')).toBeVisible();
});

test('after creating a valid contact it appears in the list and searching filters by name', async ({ page }) => {
  await page.goto(appUrl);

  await createContact(page, {
    name: 'Alice Johnson',
    email: 'alice@example.com',
    company: 'Alpha Co'
  });

  await expect(page.getByText('Contact saved successfully.')).toBeHidden();
  await expect(page.getByRole('button', { name: /Alice Johnson/i })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Alice Johnson' })).toBeVisible();

  await createContact(page, {
    name: 'Bob Smith',
    email: 'bob@example.com',
    company: 'Beta Co'
  });

  await page.getByLabel('Search contacts').fill('Alice');

  await expect(page.getByRole('button', { name: /Alice Johnson/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /Bob Smith/i })).toHaveCount(0);
});

test('submitting edit with malformed email is blocked and valid edit updates list and detail views', async ({ page }) => {
  await page.goto(appUrl);

  await createContact(page, {
    name: 'Carol Davis',
    email: 'carol@example.com',
    company: 'Gamma Inc',
    phone: '1112223333',
    notes: 'Original note'
  });

  await page.getByRole('button', { name: 'Edit contact' }).click();
  await page.getByLabel('Email').fill('bad-email');
  await page.getByRole('button', { name: 'Save contact' }).click();

  await expect(page.getByText('Enter a valid email address.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Carol Davis' })).toBeVisible();

  await page.getByLabel('Name *').fill('Carol Updated');
  await page.getByLabel('Email').fill('carol.updated@example.com');
  await page.getByLabel('Company').fill('Updated Gamma');
  await page.getByLabel('Phone').fill('9998887777');
  await page.getByLabel('Notes').fill('Updated note');
  await page.getByRole('button', { name: 'Save contact' }).click();

  await expect(page.getByRole('button', { name: /Carol Updated/i })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Carol Updated' })).toBeVisible();
  await expect(page.getByText('carol.updated@example.com')).toBeVisible();
  await expect(page.getByText('Updated Gamma')).toBeVisible();
  await expect(page.getByText('Updated note')).toBeVisible();
});

test('after confirming deletion the contact is removed from the list and cannot be opened in detail view', async ({ page }) => {
  await page.goto(appUrl);

  await createContact(page, {
    name: 'Delete Me',
    email: 'delete@example.com',
    company: 'Disposable Ltd'
  });

  await expect(page.getByRole('heading', { name: 'Delete Me' })).toBeVisible();
  await page.getByRole('button', { name: 'Delete contact' }).click();
  await page.getByRole('button', { name: 'Delete' }).click();

  await expect(page.getByRole('button', { name: /Delete Me/i })).toHaveCount(0);
  await expect(page.getByText('No contacts saved yet. Add your first contact using the form.')).toBeVisible();
  await expect(page.getByText('No contact selected because your Rolodex is empty.')).toBeVisible();
});
