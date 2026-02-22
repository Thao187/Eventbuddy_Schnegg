// src/views/ModalService.js
// =========================================================================
// MODAL SERVICE – Zentraler Dienst für alle Modals und Dialoge
//
// Stellt statische Methoden bereit zum Anzeigen von:
//  - Event-Formular (Erstellen/Bearbeiten)
//  - Bestätigungs-Dialog
//  - Info-Alert
//
// Alle Modals werden in den #modal-container eingefügt.
// =========================================================================

export class ModalService {

  // -----------------------------------------------------------------------
  // EVENT-FORMULAR Modal (Erstellen + Bearbeiten)
  // -----------------------------------------------------------------------

  /**
   * Zeigt das Event-Formular Modal
   * @param {AppModel} model - für Tags und Daten
   * @param {Object|null} event - null = neu anlegen, sonst bearbeiten
   * @param {Function} onSave - Callback mit den Formulardaten
   */
  static showEventForm(model, event = null, onSave) {
    const isEdit = event !== null;
    const tags   = model.getTags();

    // Vorhandene Tag-IDs des Events (für Checkboxen)
    const currentTagIds = event?.tagIds || [];

    // Formular-HTML zusammenbauen
    const tagCheckboxes = tags.map(tag => `
      <label class="flex items-center gap-2 cursor-pointer py-1">
        <input type="checkbox"
               name="tagIds"
               value="${tag.id}"
               class="rounded bg-slate-700 border-slate-600 text-indigo-500 focus:ring-indigo-500"
               ${currentTagIds.includes(tag.id) ? 'checked' : ''} />
        <span class="tag-badge">${tag.name}</span>
      </label>
    `).join('');

    const modalHtml = `
      <div class="modal-overlay" id="event-modal-overlay">
        <div class="modal-box">
          <h2 class="font-display text-xl font-700 mb-5">
            ${isEdit ? '✏️ Event bearbeiten' : '➕ Neues Event erstellen'}
          </h2>
          <form id="event-form" novalidate>
            <!-- Titel -->
            <div class="mb-4">
              <label class="form-label" for="ef-title">Titel *</label>
              <input type="text" id="ef-title" name="title" class="form-input"
                     placeholder="z.B. Sommerfest 2025"
                     value="${event?.title || ''}" />
              <p class="form-error hidden" id="ef-title-error">Bitte einen Titel eingeben.</p>
            </div>

            <!-- Datum + Uhrzeit nebeneinander (Flexbox) -->
            <div class="flex gap-3 mb-4">
              <div class="flex-1">
                <label class="form-label" for="ef-date">Datum *</label>
                <input type="date" id="ef-date" name="date" class="form-input"
                       value="${event?.date || ''}" />
                <p class="form-error hidden" id="ef-date-error">Bitte ein Datum wählen.</p>
              </div>
              <div class="w-32">
                <label class="form-label" for="ef-time">Uhrzeit</label>
                <input type="time" id="ef-time" name="time" class="form-input"
                       value="${event?.time || ''}" />
              </div>
            </div>

            <!-- Ort -->
            <div class="mb-4">
              <label class="form-label" for="ef-location">Ort</label>
              <input type="text" id="ef-location" name="location" class="form-input"
                     placeholder="z.B. Stadtpark Wien"
                     value="${event?.location || ''}" />
            </div>

            <!-- Beschreibung -->
            <div class="mb-4">
              <label class="form-label" for="ef-description">Beschreibung</label>
              <textarea id="ef-description" name="description" class="form-input"
                        rows="3" placeholder="Kurze Beschreibung des Events..."
                        >${event?.description || ''}</textarea>
            </div>

            <!-- Symbol + Status in einer Zeile -->
            <div class="flex gap-3 mb-4">
              <div class="flex-1">
                <label class="form-label" for="ef-symbol">Symbol (Emoji)</label>
                <input type="text" id="ef-symbol" name="symbol" class="form-input"
                       placeholder="z.B. 🎉" maxlength="4"
                       value="${event?.symbol || '📅'}" />
              </div>
              <div class="flex-1">
                <label class="form-label" for="ef-status">Status</label>
                <select id="ef-status" name="status" class="form-input">
                  <option value="planned" ${(event?.status || 'planned') === 'planned' ? 'selected' : ''}>Geplant</option>
                  <option value="done"    ${event?.status === 'done' ? 'selected' : ''}>Abgeschlossen</option>
                </select>
              </div>
            </div>

            <!-- Tags -->
            <div class="mb-6">
              <label class="form-label">Tags</label>
              <div class="flex flex-wrap gap-1 p-3 bg-slate-800 rounded-lg border border-slate-700 max-h-32 overflow-y-auto">
                ${tagCheckboxes || '<p class="text-slate-500 text-sm">Noch keine Tags vorhanden. Erst Tags anlegen!</p>'}
              </div>
            </div>

            <!-- Buttons -->
            <div class="flex justify-end gap-3">
              <button type="button" class="btn btn-secondary" id="ef-cancel">Abbrechen</button>
              <button type="submit" class="btn btn-primary">${isEdit ? 'Speichern' : 'Erstellen'}</button>
            </div>
          </form>
        </div>
      </div>
    `;

    // Modal einfügen
    const container = document.getElementById('modal-container');
    container.innerHTML = modalHtml;

    // Formular-Validierung und Submit
    const form = container.querySelector('#event-form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      
      // Validierung
      let valid = true;
      const titleInput = form.querySelector('#ef-title');
      const dateInput  = form.querySelector('#ef-date');
      
      // Titel prüfen
      if (!titleInput.value.trim()) {
        form.querySelector('#ef-title-error').classList.remove('hidden');
        valid = false;
      } else {
        form.querySelector('#ef-title-error').classList.add('hidden');
      }
      
      // Datum prüfen
      if (!dateInput.value) {
        form.querySelector('#ef-date-error').classList.remove('hidden');
        valid = false;
      } else {
        form.querySelector('#ef-date-error').classList.add('hidden');
      }

      if (!valid) return;

      // Alle ausgewählten Tag-IDs sammeln
      const selectedTags = [...form.querySelectorAll('input[name="tagIds"]:checked')]
        .map(cb => cb.value);

      // Formulardaten zusammenstellen
      const formData = {
        title:       titleInput.value.trim(),
        date:        dateInput.value,
        time:        form.querySelector('#ef-time').value,
        location:    form.querySelector('#ef-location').value.trim(),
        description: form.querySelector('#ef-description').value.trim(),
        symbol:      form.querySelector('#ef-symbol').value.trim() || '📅',
        status:      form.querySelector('#ef-status').value,
        tagIds:      selectedTags,
      };

      ModalService.close();
      onSave(formData);
    });

    // Abbrechen Button
    container.querySelector('#ef-cancel').addEventListener('click', () => {
      ModalService.close();
    });

    // Klick außerhalb schließt Modal
    container.querySelector('#event-modal-overlay').addEventListener('click', (e) => {
      if (e.target.id === 'event-modal-overlay') ModalService.close();
    });
  }

  // -----------------------------------------------------------------------
  // BESTÄTIGUNGS-DIALOG
  // -----------------------------------------------------------------------

  /**
   * Zeigt einen Bestätigungs-Dialog
   * @param {string} title
   * @param {string} message
   * @param {Function} onConfirm
   */
  static showConfirm(title, message, onConfirm) {
    const container = document.getElementById('modal-container');
    container.innerHTML = `
      <div class="modal-overlay" id="confirm-overlay">
        <div class="modal-box confirm-box">
          <div class="text-center mb-4">
            <span class="text-4xl">⚠️</span>
          </div>
          <h3 class="font-display font-700 text-lg text-center mb-2">${title}</h3>
          <p class="text-slate-400 text-sm text-center mb-6">${message}</p>
          <div class="flex gap-3 justify-center">
            <button class="btn btn-secondary" id="confirm-cancel">Abbrechen</button>
            <button class="btn btn-danger" id="confirm-ok">Löschen</button>
          </div>
        </div>
      </div>
    `;

    container.querySelector('#confirm-ok').addEventListener('click', () => {
      ModalService.close();
      onConfirm();
    });
    container.querySelector('#confirm-cancel').addEventListener('click', () => {
      ModalService.close();
    });
  }

  // -----------------------------------------------------------------------
  // ALERT / INFO-DIALOG
  // -----------------------------------------------------------------------

  /**
   * Zeigt einen Info-Dialog
   * @param {string} title
   * @param {string} message
   */
  static showAlert(title, message) {
    const container = document.getElementById('modal-container');
    container.innerHTML = `
      <div class="modal-overlay" id="alert-overlay">
        <div class="modal-box confirm-box">
          <div class="text-center mb-4">
            <span class="text-4xl">ℹ️</span>
          </div>
          <h3 class="font-display font-700 text-lg text-center mb-2">${title}</h3>
          <p class="text-slate-400 text-sm text-center mb-6">${message}</p>
          <div class="flex justify-center">
            <button class="btn btn-primary" id="alert-ok">OK</button>
          </div>
        </div>
      </div>
    `;
    container.querySelector('#alert-ok').addEventListener('click', () => {
      ModalService.close();
    });
  }

  // -----------------------------------------------------------------------
  // MODAL SCHLIESSEN
  // -----------------------------------------------------------------------
  static close() {
    const container = document.getElementById('modal-container');
    container.innerHTML = '';
  }
}
