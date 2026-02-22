// src/views/ParticipantManagerView.js
// =========================================================================
// TEILNEHMER-VERWALTUNGSANSICHT
//
// Die Angabe verlangt: Teilnehmer können unabhängig von Events
// angelegt, bearbeitet und gelöscht werden.
//
// Felder: Name, E-Mail-Adresse, (optional) Kürzel
// =========================================================================

export class ParticipantManagerView {

  constructor(container, model, controller) {
    this.container  = container;
    this.model      = model;
    this.controller = controller;

    this._modelListener = () => this.refresh();
  }

  render() {
    const participants = this.model.getParticipants();

    this.container.innerHTML = `
      <!-- Header -->
      <div class="mb-6">
        <h1 class="font-display font-800 text-3xl text-white">Teilnehmer</h1>
        <p class="text-slate-400 text-sm mt-1">Verwalte alle Teilnehmer unabhängig von Events.</p>
      </div>

      <!-- Neuen Teilnehmer anlegen -->
      <div class="card mb-6 max-w-lg">
        <h2 class="font-display font-700 text-base mb-4">➕ Neuen Teilnehmer anlegen</h2>
        <form id="participant-form" novalidate>
          <div class="mb-3">
            <label class="form-label" for="pf-name">Name *</label>
            <input type="text" id="pf-name" class="form-input" placeholder="z.B. Max Mustermann" />
            <p class="form-error hidden" id="pf-name-error">Bitte einen Namen eingeben.</p>
          </div>
          <div class="mb-4">
            <label class="form-label" for="pf-email">E-Mail *</label>
            <input type="email" id="pf-email" class="form-input" placeholder="max@example.com" />
            <p class="form-error hidden" id="pf-email-error">Bitte eine gültige E-Mail eingeben.</p>
          </div>
          <button type="submit" class="btn btn-primary">Anlegen</button>
          <p class="form-error hidden mt-2" id="pf-general-error"></p>
        </form>
      </div>

      <!-- Teilnehmer-Liste -->
      <div class="card max-w-lg">
        <h2 class="font-display font-700 text-base mb-3">
          👥 Alle Teilnehmer
          <span class="text-slate-400 font-400 text-sm">(${participants.length})</span>
        </h2>
        <div id="participant-list">
          ${participants.length > 0
            ? participants.map(p => this._renderParticipantRow(p)).join('')
            : '<p class="text-slate-500 text-sm">Noch keine Teilnehmer vorhanden.</p>'
          }
        </div>
      </div>
    `;

    this._attachListeners();
    this.model.addEventListener('participants-changed', this._modelListener);
  }

  // -----------------------------------------------------------------------
  // TEILNEHMER-ZEILE
  // Ansichtsmodus + Bearbeitungsmodus (inline)
  // -----------------------------------------------------------------------
  _renderParticipantRow(p) {
    return `
      <div class="participant-row py-3 border-b border-slate-800 last:border-0" data-participant-id="${p.id}">

        <!-- ANSICHTSMODUS -->
        <div class="view-mode flex items-center justify-between gap-2">
          <div class="flex items-center gap-3">
            <!-- Avatar Kürzel -->
            <div class="w-9 h-9 rounded-full bg-indigo-700 flex items-center justify-center text-xs font-700 text-white shrink-0">
              ${p.initials || p.name.slice(0,2).toUpperCase()}
            </div>
            <div>
              <div class="font-600 text-white text-sm">${p.name}</div>
              <div class="text-slate-400 text-xs">${p.email}</div>
            </div>
          </div>
          <div class="flex gap-1">
            <button class="btn-edit-participant btn btn-secondary btn-sm"
                    data-id="${p.id}" title="Bearbeiten">✏️</button>
            <button class="btn-delete-participant btn btn-danger btn-sm"
                    data-id="${p.id}" data-name="${p.name}" title="Löschen">🗑️</button>
          </div>
        </div>

        <!-- BEARBEITUNGSMODUS -->
        <div class="edit-mode" style="display:none">
          <div class="flex gap-2 mb-2">
            <input type="text"  class="form-input flex-1 edit-name-input"  value="${p.name}"  placeholder="Name" />
            <input type="email" class="form-input flex-1 edit-email-input" value="${p.email}" placeholder="E-Mail" />
          </div>
          <div class="flex gap-2">
            <button class="btn-save-participant btn btn-primary btn-sm"  data-id="${p.id}">✓ Speichern</button>
            <button class="btn-cancel-participant btn btn-secondary btn-sm" data-id="${p.id}">✕ Abbrechen</button>
          </div>
          <p class="form-error hidden participant-edit-error mt-1 text-xs"></p>
        </div>

      </div>
    `;
  }

  // -----------------------------------------------------------------------
  // EVENT-LISTENER
  // -----------------------------------------------------------------------
  _attachListeners() {
    // Formular: Neuen Teilnehmer anlegen
    const form = this.container.querySelector('#participant-form');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const nameInput  = form.querySelector('#pf-name');
      const emailInput = form.querySelector('#pf-email');
      let valid = true;

      // Validierung Name
      if (!nameInput.value.trim()) {
        form.querySelector('#pf-name-error').classList.remove('hidden');
        valid = false;
      } else {
        form.querySelector('#pf-name-error').classList.add('hidden');
      }

      // Validierung E-Mail
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(emailInput.value.trim())) {
        form.querySelector('#pf-email-error').classList.remove('hidden');
        valid = false;
      } else {
        form.querySelector('#pf-email-error').classList.add('hidden');
      }

      if (!valid) return;

      const result = this.controller.createParticipant({
        name:  nameInput.value.trim(),
        email: emailInput.value.trim(),
      });

      if (result.success) {
        nameInput.value  = '';
        emailInput.value = '';
        form.querySelector('#pf-general-error').classList.add('hidden');
      } else {
        const errEl = form.querySelector('#pf-general-error');
        errEl.textContent = result.message;
        errEl.classList.remove('hidden');
      }
    });

    // Event Delegation für alle Zeilen-Aktionen
    const list = this.container.querySelector('#participant-list');

    list?.addEventListener('click', (e) => {

      // BEARBEITEN – in Bearbeitungsmodus wechseln
      const editBtn = e.target.closest('.btn-edit-participant');
      if (editBtn) {
        const row = editBtn.closest('.participant-row');
        row.querySelector('.view-mode').style.display = 'none';
        row.querySelector('.edit-mode').style.display = 'block';
        row.querySelector('.edit-name-input').focus();
        return;
      }

      // SPEICHERN
      const saveBtn = e.target.closest('.btn-save-participant');
      if (saveBtn) {
        const row      = saveBtn.closest('.participant-row');
        const newName  = row.querySelector('.edit-name-input').value.trim();
        const newEmail = row.querySelector('.edit-email-input').value.trim();
        const errEl    = row.querySelector('.participant-edit-error');

        // Validierung
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!newName || !emailRegex.test(newEmail)) {
          errEl.textContent = 'Name und gültige E-Mail sind Pflichtfelder.';
          errEl.classList.remove('hidden');
          return;
        }

        const result = this.controller.updateParticipant(saveBtn.dataset.id, { name: newName, email: newEmail });
        if (result.success) {
          this.refresh();
        } else {
          errEl.textContent = result.message;
          errEl.classList.remove('hidden');
        }
        return;
      }

      // ABBRECHEN
      const cancelBtn = e.target.closest('.btn-cancel-participant');
      if (cancelBtn) {
        const row = cancelBtn.closest('.participant-row');
        row.querySelector('.view-mode').style.display = '';
        row.querySelector('.edit-mode').style.display = 'none';
        return;
      }

      // LÖSCHEN
      const deleteBtn = e.target.closest('.btn-delete-participant');
      if (deleteBtn) {
        this.controller.confirmDeleteParticipant(deleteBtn.dataset.id, deleteBtn.dataset.name);
      }
    });
  }

  refresh() {
    this.destroy();
    this.render();
  }

  destroy() {
    this.model.removeEventListener('participants-changed', this._modelListener);
  }
}
