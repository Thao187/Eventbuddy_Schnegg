// src/views/TagManagerView.js
// =========================================================================
// TAG-VERWALTUNGSANSICHT
//
// Zeigt alle Tags in einer Liste.
// Ermöglicht das Erstellen neuer Tags, Umbenennen und Löschen.
// Ein Tag kann nur gelöscht werden, wenn kein Event diesen Tag verwendet.
// =========================================================================

export class TagManagerView {

  constructor(container, model, controller) {
    this.container  = container;
    this.model      = model;
    this.controller = controller;

    this._modelListener = () => this.refresh();
  }

  // -----------------------------------------------------------------------
  // RENDERN
  // -----------------------------------------------------------------------
  render() {
    const tags = this.model.getTags();

    this.container.innerHTML = `
      <!-- Header -->
      <div class="mb-6">
        <h1 class="font-display font-800 text-3xl text-white">Tags</h1>
        <p class="text-slate-400 text-sm mt-1">Verwalte die Tags für deine Events.</p>
      </div>

      <!-- Neuen Tag erstellen -->
      <div class="card mb-6 max-w-lg">
        <h2 class="font-display font-700 text-base mb-3">➕ Neuen Tag erstellen</h2>
        <div class="flex gap-3">
          <input type="text"
                 id="new-tag-input"
                 class="form-input flex-1"
                 placeholder="z.B. Party, Workshop, Meeting..."
                 maxlength="30" />
          <button class="btn btn-primary shrink-0" id="btn-create-tag">Erstellen</button>
        </div>
        <p class="form-error hidden mt-2" id="tag-error"></p>
      </div>

      <!-- Tag-Liste -->
      <div class="card max-w-lg">
        <h2 class="font-display font-700 text-base mb-3">🏷️ Alle Tags</h2>
        <div id="tag-list">
          ${tags.length > 0
            ? tags.map(tag => this._renderTagRow(tag)).join('')
            : '<p class="text-slate-500 text-sm">Noch keine Tags vorhanden.</p>'
          }
        </div>
      </div>
    `;

    this._attachListeners();
    this.model.addEventListener('tags-changed', this._modelListener);
  }

  // -----------------------------------------------------------------------
  // TAG-ZEILE HTML
  // Jede Zeile hat Ansichtsmodus und Bearbeitungsmodus (beide per CSS ein/ausblendbar)
  // -----------------------------------------------------------------------
  _renderTagRow(tag) {
    const usedInEvents = this.model.getEvents().filter(e => e.tagIds.includes(tag.id)).length;
    const canDelete    = usedInEvents === 0;

    return `
      <div class="tag-row py-2 border-b border-slate-800 last:border-0" data-tag-id="${tag.id}">

        <!-- ANSICHTSMODUS (Standard) -->
        <div class="view-mode flex items-center justify-between gap-2">
          <div class="flex items-center gap-3">
            <span class="tag-badge">${tag.name}</span>
            <span class="text-slate-500 text-xs">${usedInEvents} Event${usedInEvents !== 1 ? 's' : ''}</span>
          </div>
          <div class="flex gap-1">
            <button class="btn-edit-tag btn btn-secondary btn-sm"
                    data-tag-id="${tag.id}"
                    data-tag-name="${tag.name}"
                    title="Tag umbenennen">✏️</button>
            <button class="btn-delete-tag btn btn-danger btn-sm"
                    data-tag-id="${tag.id}"
                    data-tag-name="${tag.name}"
                    ${!canDelete ? 'disabled title="Tag wird noch von einem Event verwendet"' : ''}>🗑️</button>
          </div>
        </div>

        <!-- BEARBEITUNGSMODUS (wird per JS eingeblendet) -->
        <div class="edit-mode hidden items-center gap-2" style="display:none">
          <input type="text"
                 class="form-input flex-1 tag-edit-input"
                 value="${tag.name}"
                 maxlength="30"
                 data-tag-id="${tag.id}" />
          <button class="btn-save-tag btn btn-primary btn-sm" data-tag-id="${tag.id}">✓ Speichern</button>
          <button class="btn-cancel-tag btn btn-secondary btn-sm" data-tag-id="${tag.id}">✕</button>
        </div>
        <p class="form-error hidden tag-edit-error mt-1 text-xs" data-tag-id="${tag.id}"></p>

      </div>
    `;
  }

  // -----------------------------------------------------------------------
  // EVENT-LISTENER
  // -----------------------------------------------------------------------
  _attachListeners() {
    const input    = this.container.querySelector('#new-tag-input');
    const createBtn= this.container.querySelector('#btn-create-tag');
    const errorEl  = this.container.querySelector('#tag-error');

    // Tag erstellen via Button
    createBtn?.addEventListener('click', () => this._handleCreateTag(input, errorEl));

    // Tag erstellen via Enter
    input?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); this._handleCreateTag(input, errorEl); }
    });

    // Event Delegation für alle Aktionen in der Tag-Liste
    const list = this.container.querySelector('#tag-list');

    list?.addEventListener('click', (e) => {

      // LÖSCHEN
      const deleteBtn = e.target.closest('.btn-delete-tag');
      if (deleteBtn && !deleteBtn.disabled) {
        this.controller.confirmDeleteTag(deleteBtn.dataset.tagId, deleteBtn.dataset.tagName);
        return;
      }

      // BEARBEITEN – Umschalten in Bearbeitungsmodus
      const editBtn = e.target.closest('.btn-edit-tag');
      if (editBtn) {
        const row = editBtn.closest('.tag-row');
        row.querySelector('.view-mode').style.display    = 'none';
        row.querySelector('.edit-mode').style.display    = 'flex';
        row.querySelector('.tag-edit-input').focus();
        row.querySelector('.tag-edit-input').select();
        return;
      }

      // SPEICHERN
      const saveBtn = e.target.closest('.btn-save-tag');
      if (saveBtn) {
        const row   = saveBtn.closest('.tag-row');
        const input = row.querySelector('.tag-edit-input');
        const errEl = row.querySelector('.tag-edit-error');
        this._handleSaveTag(saveBtn.dataset.tagId, input.value, errEl);
        return;
      }

      // ABBRECHEN – zurück in Ansichtsmodus
      const cancelBtn = e.target.closest('.btn-cancel-tag');
      if (cancelBtn) {
        const row = cancelBtn.closest('.tag-row');
        row.querySelector('.view-mode').style.display = '';
        row.querySelector('.edit-mode').style.display = 'none';
        row.querySelector('.tag-edit-error').classList.add('hidden');
      }
    });

    // Tastatur im Edit-Input
    list?.addEventListener('keydown', (e) => {
      const input = e.target.closest('.tag-edit-input');
      if (!input) return;
      const row   = input.closest('.tag-row');
      const errEl = row.querySelector('.tag-edit-error');

      if (e.key === 'Enter') {
        e.preventDefault();
        this._handleSaveTag(input.dataset.tagId, input.value, errEl);
      }
      if (e.key === 'Escape') {
        row.querySelector('.view-mode').style.display = '';
        row.querySelector('.edit-mode').style.display = 'none';
        errEl.classList.add('hidden');
      }
    });
  }

  /** Verarbeitet das Erstellen eines neuen Tags */
  _handleCreateTag(input, errorEl) {
    const result = this.controller.createTag(input.value.trim());
    if (result.success) {
      input.value = '';
      errorEl.classList.add('hidden');
    } else {
      errorEl.textContent = result.message;
      errorEl.classList.remove('hidden');
    }
  }

  /** Verarbeitet das Speichern eines umbenannten Tags */
  _handleSaveTag(tagId, newName, errEl) {
    const result = this.controller.updateTag(tagId, newName);
    if (result.success) {
      this.refresh(); // gesamte View neu rendern, damit der neue Name erscheint
    } else {
      errEl.textContent = result.message;
      errEl.classList.remove('hidden');
    }
  }

  refresh() {
    this.destroy();
    this.render();
  }

  destroy() {
    this.model.removeEventListener('tags-changed', this._modelListener);
  }
}
