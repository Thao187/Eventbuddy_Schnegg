// src/views/EventDetailView.js
// =========================================================================
// EVENT-DETAIL-ANSICHT
//
// Zeigt alle Details eines einzelnen Events.
// Ermöglicht Bearbeiten, Löschen und Teilnehmer-Zuordnung.
// =========================================================================

export class EventDetailView {

  constructor(container, model, controller) {
    this.container  = container;
    this.model      = model;
    this.controller = controller;
    this.eventId    = null;

    this._modelListener = () => this._refreshIfNeeded();
  }

  // -----------------------------------------------------------------------
  // RENDERN
  // -----------------------------------------------------------------------

  /**
   * @param {Object} event - Das anzuzeigende Event-Objekt
   */
  render(event) {
    this.eventId = event.id;

    const tags = event.tagIds
      .map(tid => this.model.getTagById(tid))
      .filter(Boolean);

    const allParticipants    = this.model.getParticipants();
    const assignedIds        = event.participantIds || [];
    const assignedParticipants   = assignedIds.map(id => this.model.getParticipantById(id)).filter(Boolean);
    const unassignedParticipants = allParticipants.filter(p => !assignedIds.includes(p.id));

    const statusClass = event.status === 'planned' ? 'status-planned' : 'status-done';
    const statusLabel = event.status === 'planned' ? 'Geplant' : 'Abgeschlossen';

    const dateFormatted = event.date
      ? new Date(event.date + 'T00:00:00').toLocaleDateString('de-AT', { day:'2-digit', month:'2-digit', year:'numeric' })
      : 'Kein Datum';

    this.container.innerHTML = `
      <!-- Zurück-Button -->
      <div class="mb-4">
        <button class="btn btn-secondary btn-sm" id="btn-back">
          ← Zurück zur Liste
        </button>
      </div>

      <!-- ================================================================
           DETAIL-LAYOUT: 2-spaltig auf Desktop, 1-spaltig auf Mobil
           Linke Spalte: Event-Infos + Tags
           Rechte Spalte: Teilnehmer-Zuordnung
      ================================================================ -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">

        <!-- LINKE SPALTE (2/3) – Event Details -->
        <div class="lg:col-span-2 space-y-4">

          <!-- Event-Header Card -->
          <div class="card">
            <div class="flex items-start justify-between gap-3 mb-4">
              <div class="flex items-center gap-3">
                <span class="text-4xl">${event.symbol || '📅'}</span>
                <div>
                  <h1 class="font-display font-800 text-2xl text-white">${event.title}</h1>
                  <span class="status-badge ${statusClass} mt-1 inline-block">${statusLabel}</span>
                </div>
              </div>
              <!-- Aktions-Buttons -->
              <div class="flex gap-2 shrink-0">
                <button class="btn btn-secondary btn-sm" id="btn-edit">✏️ Bearbeiten</button>
                <button class="btn btn-danger btn-sm" id="btn-delete">🗑️ Löschen</button>
              </div>
            </div>

            <!-- Meta-Informationen in einem Grid -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="bg-slate-800 rounded-lg p-3">
                <div class="text-slate-400 text-xs font-600 mb-1 uppercase tracking-wide">Datum & Uhrzeit</div>
                <div class="text-white font-600">${dateFormatted}${event.time ? ' · ' + event.time + ' Uhr' : ''}</div>
              </div>
              <div class="bg-slate-800 rounded-lg p-3">
                <div class="text-slate-400 text-xs font-600 mb-1 uppercase tracking-wide">Ort</div>
                <div class="text-white font-600">${event.location || '—'}</div>
              </div>
            </div>

            <!-- Beschreibung -->
            ${event.description ? `
              <div class="mt-4">
                <div class="text-slate-400 text-xs font-600 mb-1 uppercase tracking-wide">Beschreibung</div>
                <p class="text-slate-200">${event.description}</p>
              </div>
            ` : ''}
          </div>

          <!-- Tags Card -->
          <div class="card">
            <h3 class="font-display font-700 text-base mb-3">🏷️ Tags</h3>
            <div class="flex flex-wrap gap-2">
              ${tags.length > 0
                ? tags.map(t => `<span class="tag-badge">${t.name}</span>`).join('')
                : '<p class="text-slate-500 text-sm">Keine Tags zugeordnet.</p>'
              }
            </div>
          </div>
        </div>

        <!-- RECHTE SPALTE (1/3) – Teilnehmer -->
        <div class="space-y-4">

          <!-- Zugeordnete Teilnehmer -->
          <div class="card">
            <h3 class="font-display font-700 text-base mb-3">
              👥 Teilnehmer 
              <span class="text-slate-400 font-400 text-sm">(${assignedParticipants.length})</span>
            </h3>
            <div id="assigned-participants" class="space-y-2">
              ${assignedParticipants.length > 0
                ? assignedParticipants.map(p => this._renderAssignedParticipant(p, event.id)).join('')
                : '<p class="text-slate-500 text-sm">Noch keine Teilnehmer zugeordnet.</p>'
              }
            </div>
          </div>

          <!-- Teilnehmer hinzufügen -->
          ${unassignedParticipants.length > 0 ? `
            <div class="card">
              <h3 class="font-display font-700 text-base mb-3">➕ Teilnehmer hinzufügen</h3>
              <div class="space-y-2" id="available-participants">
                ${unassignedParticipants.map(p => this._renderAvailableParticipant(p, event.id)).join('')}
              </div>
            </div>
          ` : '<div class="card text-center text-slate-500 text-sm py-4">Alle Teilnehmer sind bereits zugeordnet.</div>'}

        </div>
      </div>
    `;

    // Event-Listener
    this._attachListeners(event);

    // Model-Listener
    this.model.addEventListener('events-changed', this._modelListener);
  }

  // -----------------------------------------------------------------------
  // Teilnehmer-Zeile (zugeordnet, mit Entfernen-Button)
  // -----------------------------------------------------------------------
  _renderAssignedParticipant(participant, eventId) {
    return `
      <div class="flex items-center justify-between gap-2 py-1" data-participant-row="${participant.id}">
        <div class="flex items-center gap-2">
          <!-- Avatar Kürzel -->
          <div class="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-700 text-white shrink-0">
            ${participant.initials || participant.name.slice(0,2).toUpperCase()}
          </div>
          <div>
            <div class="text-sm font-600 text-white">${participant.name}</div>
            <div class="text-xs text-slate-400">${participant.email}</div>
          </div>
        </div>
        <!-- Entfernen -->
        <button class="btn-remove-participant text-slate-500 hover:text-red-400 transition-colors text-lg leading-none"
                data-event-id="${eventId}"
                data-participant-id="${participant.id}"
                title="Teilnehmer entfernen">
          ✕
        </button>
      </div>
    `;
  }

  // -----------------------------------------------------------------------
  // Teilnehmer-Zeile (verfügbar, mit Hinzufügen-Button)
  // -----------------------------------------------------------------------
  _renderAvailableParticipant(participant, eventId) {
    return `
      <div class="flex items-center justify-between gap-2 py-1">
        <div class="flex items-center gap-2">
          <div class="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-700 text-slate-300 shrink-0">
            ${participant.initials || participant.name.slice(0,2).toUpperCase()}
          </div>
          <div>
            <div class="text-sm font-600 text-white">${participant.name}</div>
            <div class="text-xs text-slate-400">${participant.email}</div>
          </div>
        </div>
        <!-- Hinzufügen -->
        <button class="btn-add-participant btn btn-primary btn-sm"
                data-event-id="${eventId}"
                data-participant-id="${participant.id}">
          + Add
        </button>
      </div>
    `;
  }

  // -----------------------------------------------------------------------
  // EVENT-LISTENER
  // -----------------------------------------------------------------------
  _attachListeners(event) {
    // Zurück zur Liste
    this.container.querySelector('#btn-back')?.addEventListener('click', () => {
      this.controller.showEventList();
    });

    // Bearbeiten
    this.container.querySelector('#btn-edit')?.addEventListener('click', () => {
      this.controller.openEditEventModal(event.id);
    });

    // Löschen
    this.container.querySelector('#btn-delete')?.addEventListener('click', () => {
      this.controller.confirmDeleteEvent(event.id, event.title);
    });

    // Teilnehmer hinzufügen (Event Delegation für alle Add-Buttons)
    this.container.addEventListener('click', (e) => {
      const addBtn = e.target.closest('.btn-add-participant');
      if (addBtn) {
        const { eventId, participantId } = addBtn.dataset;
        this.controller.addParticipantToEvent(eventId, participantId);
        // View neu rendern
        const currentEvent = this.model.getEventById(eventId);
        if (currentEvent) this.render(currentEvent);
        return;
      }

      const removeBtn = e.target.closest('.btn-remove-participant');
      if (removeBtn) {
        const { eventId, participantId } = removeBtn.dataset;
        this.controller.removeParticipantFromEvent(eventId, participantId);
        const currentEvent = this.model.getEventById(eventId);
        if (currentEvent) this.render(currentEvent);
      }
    });
  }

  // -----------------------------------------------------------------------
  // REFRESH wenn Model sich ändert
  // -----------------------------------------------------------------------
  _refreshIfNeeded() {
    if (!this.eventId) return;
    const event = this.model.getEventById(this.eventId);
    if (event) {
      this.render(event);
    } else {
      // Event wurde gelöscht
      this.controller.showEventList();
    }
  }

  // -----------------------------------------------------------------------
  // DESTROY
  // -----------------------------------------------------------------------
  destroy() {
    this.model.removeEventListener('events-changed', this._modelListener);
  }
}
