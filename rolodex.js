const STORAGE_KEY = 'rolodex-contacts-v1';

const form = document.getElementById('contact-form');
const contactIdInput = document.getElementById('contact-id');
const nameInput = document.getElementById('name');
const emailInput = document.getElementById('email');
const phoneInput = document.getElementById('phone');
const companyInput = document.getElementById('company');
const notesInput = document.getElementById('notes');
const formMessage = document.getElementById('form-message');
const resetButton = document.getElementById('reset-button');
const searchInput = document.getElementById('search');
const contactList = document.getElementById('contact-list');
const listStatus = document.getElementById('list-status');
const detailContent = document.getElementById('detail-content');
const deleteDialog = document.getElementById('delete-dialog');
const deleteDialogMessage = document.getElementById('delete-dialog-message');
const cancelDeleteButton = document.getElementById('cancel-delete-button');
const confirmDeleteButton = document.getElementById('confirm-delete-button');

let contacts = loadContacts();
let selectedContactId = contacts.length ? contacts[0].id : null;
let pendingDeleteId = null;

function loadContacts() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return [];
    }

    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function saveContacts() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
}

function getFilteredContacts() {
  const query = searchInput.value.trim().toLowerCase();
  if (!query) {
    return contacts;
  }

  return contacts.filter((contact) => contact.name.toLowerCase().includes(query));
}

function isValidEmail(email) {
  if (!email.trim()) {
    return true;
  }

  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function setFormMessage(message, type) {
  formMessage.textContent = message;
  formMessage.className = 'form-message' + (type ? ' ' + type : '');
}

function resetForm() {
  form.reset();
  contactIdInput.value = '';
  setFormMessage('', '');
}

function populateForm(contact) {
  contactIdInput.value = contact.id;
  nameInput.value = contact.name;
  emailInput.value = contact.email;
  phoneInput.value = contact.phone;
  companyInput.value = contact.company;
  notesInput.value = contact.notes;
  setFormMessage('Editing contact. Update the fields and save your changes.', 'success');
  nameInput.focus();
}

function renderList() {
  const filteredContacts = getFilteredContacts();
  contactList.innerHTML = '';

  if (!contacts.length) {
    listStatus.textContent = 'No contacts saved yet. Add your first contact using the form.';
    listStatus.classList.remove('hidden');
    return;
  }

  if (!filteredContacts.length) {
    listStatus.textContent = 'No contacts match your search. Try a different name.';
    listStatus.classList.remove('hidden');
    return;
  }

  listStatus.classList.add('hidden');

  filteredContacts.forEach((contact) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'contact-item' + (contact.id === selectedContactId ? ' active' : '');
    button.dataset.contactId = contact.id;
    button.innerHTML = `
      <span class="contact-name">${escapeHtml(contact.name)}</span>
      <span class="contact-meta">${escapeHtml(contact.company || contact.email || 'No company or email')}</span>
    `;
    button.addEventListener('click', () => {
      selectedContactId = contact.id;
      render();
      detailContent.focus();
    });
    item.appendChild(button);
    contactList.appendChild(item);
  });
}

function renderDetail() {
  if (!contacts.length) {
    detailContent.innerHTML = '<div class="empty-state detail-empty">No contact selected because your Rolodex is empty.</div>';
    return;
  }

  const filteredContacts = getFilteredContacts();
  const selected = contacts.find((contact) => contact.id === selectedContactId);

  if (!selected || !filteredContacts.some((contact) => contact.id === selectedContactId)) {
    detailContent.innerHTML = '<div class="empty-state detail-empty">The selected contact is unavailable. Choose a contact from the list or clear your search.</div>';
    return;
  }

  detailContent.innerHTML = `
    <article class="detail-card">
      <header>
        <h3 class="detail-name">${escapeHtml(selected.name)}</h3>
        <p class="muted">${escapeHtml(selected.company || 'No company listed')}</p>
      </header>
      <div class="detail-grid">
        ${detailRow('Email', selected.email || 'Not provided')}
        ${detailRow('Phone', selected.phone || 'Not provided')}
        ${detailRow('Company', selected.company || 'Not provided')}
        ${detailRow('Notes', selected.notes || 'No notes added')}
      </div>
      <div class="detail-actions">
        <button type="button" class="primary-button" id="edit-contact-button">Edit contact</button>
        <button type="button" class="danger-button" id="delete-contact-button">Delete contact</button>
      </div>
    </article>
  `;

  document.getElementById('edit-contact-button').addEventListener('click', () => {
    populateForm(selected);
  });

  document.getElementById('delete-contact-button').addEventListener('click', () => {
    pendingDeleteId = selected.id;
    deleteDialogMessage.textContent = `Delete ${selected.name}? This action cannot be undone.`;
    if (typeof deleteDialog.showModal === 'function') {
      deleteDialog.showModal();
    }
  });
}

function detailRow(label, value) {
  return `
    <div class="detail-row">
      <span class="detail-label">${escapeHtml(label)}</span>
      <div>${escapeHtml(value).replace(/\n/g, '<br>')}</div>
    </div>
  `;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function render() {
  renderList();
  renderDetail();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const id = contactIdInput.value || crypto.randomUUID();
  const contact = {
    id,
    name: nameInput.value.trim(),
    email: emailInput.value.trim(),
    phone: phoneInput.value.trim(),
    company: companyInput.value.trim(),
    notes: notesInput.value.trim()
  };

  if (!contact.name) {
    setFormMessage('Name is required.', 'error');
    nameInput.focus();
    return;
  }

  if (!isValidEmail(contact.email)) {
    setFormMessage('Enter a valid email address.', 'error');
    emailInput.focus();
    return;
  }

  const existingIndex = contacts.findIndex((item) => item.id === id);

  if (existingIndex >= 0) {
    contacts[existingIndex] = contact;
    setFormMessage('Contact updated successfully.', 'success');
  } else {
    contacts.unshift(contact);
    setFormMessage('Contact saved successfully.', 'success');
  }

  selectedContactId = id;
  saveContacts();
  render();
  resetForm();
});

resetButton.addEventListener('click', () => {
  resetForm();
  nameInput.focus();
});

searchInput.addEventListener('input', () => {
  render();
});

cancelDeleteButton.addEventListener('click', () => {
  pendingDeleteId = null;
  deleteDialog.close();
});

confirmDeleteButton.addEventListener('click', () => {
  if (!pendingDeleteId) {
    deleteDialog.close();
    return;
  }

  contacts = contacts.filter((contact) => contact.id !== pendingDeleteId);
  saveContacts();

  const filteredContacts = getFilteredContacts();
  selectedContactId = filteredContacts.length ? filteredContacts[0].id : (contacts[0] ? contacts[0].id : null);
  pendingDeleteId = null;
  deleteDialog.close();
  resetForm();
  render();
});

if (deleteDialog) {
  deleteDialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    pendingDeleteId = null;
    deleteDialog.close();
  });
}

render();
