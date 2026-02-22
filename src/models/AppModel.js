// src/models/AppModel.js
// =========================================================================
// DAS MODEL – Herzstück der MVC-Architektur
//
// Das Model:
//  - speichert ALLE Daten (Events, Teilnehmer, Tags)
//  - lädt Initialdaten aus dem JSON-File
//  - wirft Custom Events wenn sich Daten ändern (Observer Pattern)
//  - nutzt localStorage um Daten zu persistieren
//
// Wichtig: Das Model "weiß" NICHTS vom UI!
// Es kommuniziert nur über Events (EventTarget).
// =========================================================================

export class AppModel extends EventTarget {

  constructor() {
    super(); // EventTarget Konstruktor aufrufen – ermöglicht addEventListener/dispatchEvent
    
    // Lokale Daten-Arrays – alle Daten leben hier
    this.events       = [];
    this.participants = [];
    this.tags         = [];
  }

  // -----------------------------------------------------------------------
  // INITIALISIERUNG
  // Lädt Daten: zuerst aus localStorage, sonst aus initialData.json
  // -----------------------------------------------------------------------
  async init() {
    const saved = localStorage.getItem('eventbuddy_data');
    
    if (saved) {
      // Gespeicherte Daten aus localStorage laden
      const data = JSON.parse(saved);
      this.events       = data.events       || [];
      this.participants = data.participants  || [];
      this.tags         = data.tags         || [];
    } else {
      // Erstmaliger Start: Initialdaten aus JSON laden
      const response = await fetch('/src/data/initialData.json');
      const data     = await response.json();
      this.events       = data.events       || [];
      this.participants = data.participants  || [];
      this.tags         = data.tags         || [];
      this._persist(); // Direkt speichern
    }

    // Allen Listenern mitteilen, dass Daten geladen wurden
    this._emit('data-loaded');
  }

  // -----------------------------------------------------------------------
  // PERSISTENZ – speichert alle Daten im localStorage
  // -----------------------------------------------------------------------
  _persist() {
    localStorage.setItem('eventbuddy_data', JSON.stringify({
      events:       this.events,
      participants: this.participants,
      tags:         this.tags,
    }));
  }

  // -----------------------------------------------------------------------
  // HILFSMETHODE – wirft ein Custom Event
  // eventName: Name des Events (z.B. 'events-changed')
  // detail:    Optionale Zusatzdaten
  // -----------------------------------------------------------------------
  _emit(eventName, detail = {}) {
    this.dispatchEvent(new CustomEvent(eventName, { detail }));
  }

  // -----------------------------------------------------------------------
  // ID-GENERATOR – erstellt eindeutige IDs
  // -----------------------------------------------------------------------
  _generateId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  // =======================================================================
  // EVENT CRUD
  // =======================================================================

  /** Gibt alle Events zurück (Kopie des Arrays) */
  getEvents() {
    return [...this.events];
  }

  /** Gibt ein einzelnes Event anhand der ID zurück */
  getEventById(id) {
    return this.events.find(e => e.id === id) || null;
  }

  /**
   * Erstellt ein neues Event
   * @param {Object} eventData - { title, date, time, location, description, symbol, status, tagIds }
   */
  createEvent(eventData) {
    const newEvent = {
      id:             this._generateId('e'),
      title:          eventData.title,
      date:           eventData.date,
      time:           eventData.time       || '',
      location:       eventData.location   || '',
      description:    eventData.description|| '',
      symbol:         eventData.symbol     || '📅',
      status:         eventData.status     || 'planned',
      tagIds:         eventData.tagIds     || [],
      participantIds: [],
    };
    this.events.push(newEvent);
    this._persist();
    this._emit('events-changed', { action: 'create', event: newEvent });
    return newEvent;
  }

  /**
   * Aktualisiert ein bestehendes Event
   * @param {string} id - ID des Events
   * @param {Object} updates - Felder die geändert werden sollen
   */
  updateEvent(id, updates) {
    const idx = this.events.findIndex(e => e.id === id);
    if (idx === -1) return null;
    
    // Merge: alte Daten + neue Daten
    this.events[idx] = { ...this.events[idx], ...updates };
    this._persist();
    this._emit('events-changed', { action: 'update', event: this.events[idx] });
    return this.events[idx];
  }

  /**
   * Löscht ein Event
   * @param {string} id - ID des Events
   */
  deleteEvent(id) {
    const idx = this.events.findIndex(e => e.id === id);
    if (idx === -1) return false;
    
    this.events.splice(idx, 1);
    this._persist();
    this._emit('events-changed', { action: 'delete', id });
    return true;
  }

  // =======================================================================
  // TEILNEHMER-VERWALTUNG pro Event
  // =======================================================================

  /**
   * Fügt einen Teilnehmer zu einem Event hinzu
   * @param {string} eventId
   * @param {string} participantId
   */
  addParticipantToEvent(eventId, participantId) {
    const event = this.getEventById(eventId);
    if (!event) return false;
    if (event.participantIds.includes(participantId)) return false; // Bereits drin
    
    event.participantIds.push(participantId);
    this._persist();
    this._emit('events-changed', { action: 'update', event });
    return true;
  }

  /**
   * Entfernt einen Teilnehmer von einem Event
   * @param {string} eventId
   * @param {string} participantId
   */
  removeParticipantFromEvent(eventId, participantId) {
    const event = this.getEventById(eventId);
    if (!event) return false;
    
    event.participantIds = event.participantIds.filter(id => id !== participantId);
    this._persist();
    this._emit('events-changed', { action: 'update', event });
    return true;
  }

  // =======================================================================
  // TAG CRUD
  // =======================================================================

  /** Gibt alle Tags zurück */
  getTags() {
    return [...this.tags];
  }

  /** Gibt einen Tag anhand der ID zurück */
  getTagById(id) {
    return this.tags.find(t => t.id === id) || null;
  }

  /**
   * Erstellt einen neuen Tag
   * @param {string} name
   */
  createTag(name) {
    // Doppelte Tags vermeiden
    const exists = this.tags.find(t => t.name.toLowerCase() === name.toLowerCase());
    if (exists) return null;
    
    const newTag = { id: this._generateId('t'), name: name.trim() };
    this.tags.push(newTag);
    this._persist();
    this._emit('tags-changed', { action: 'create', tag: newTag });
    return newTag;
  }

  /**
   * Prüft ob ein Tag gelöscht werden darf (wird er noch von einem Event verwendet?)
   * @param {string} id
   * @returns {{ canDelete: boolean, message?: string }}
   */
  canDeleteTag(id) {
    const usedInEvent = this.events.some(e => e.tagIds.includes(id));
    if (usedInEvent) {
      return { canDelete: false, message: 'Dieser Tag wird noch von mindestens einem Event verwendet und kann nicht gelöscht werden.' };
    }
    return { canDelete: true };
  }

  /**
   * Löscht einen Tag – erst canDeleteTag() prüfen!
   * @param {string} id
   */
  deleteTag(id) {
    this.tags = this.tags.filter(t => t.id !== id);
    this._persist();
    this._emit('tags-changed', { action: 'delete', id });
  }

  /**
   * Benennt einen Tag um
   * @param {string} id
   * @param {string} newName
   * @returns {{ success: boolean, message?: string }}
   */
  updateTag(id, newName) {
    const trimmed = newName.trim();
    if (!trimmed) return { success: false, message: 'Name darf nicht leer sein.' };

    // Doppelten Namen verhindern (außer eigener Name)
    const duplicate = this.tags.find(t => t.name.toLowerCase() === trimmed.toLowerCase() && t.id !== id);
    if (duplicate) return { success: false, message: `Tag „${trimmed}" existiert bereits.` };

    const tag = this.tags.find(t => t.id === id);
    if (!tag) return { success: false, message: 'Tag nicht gefunden.' };

    tag.name = trimmed;
    this._persist();
    this._emit('tags-changed', { action: 'update', tag });
    return { success: true };
  }

  // =======================================================================
  // TEILNEHMER CRUD (global, unabhängig von Events)
  // =======================================================================

  /** Gibt alle Teilnehmer zurück */
  getParticipants() {
    return [...this.participants];
  }

  /** Gibt einen Teilnehmer anhand der ID zurück */
  getParticipantById(id) {
    return this.participants.find(p => p.id === id) || null;
  }

  /**
   * Erstellt einen neuen Teilnehmer
   * @param {Object} data - { name, email }
   */
  createParticipant(data) {
    // Doppelte E-Mail verhindern
    const exists = this.participants.find(p => p.email.toLowerCase() === data.email.toLowerCase());
    if (exists) return { success: false, message: `E-Mail „${data.email}" wird bereits verwendet.` };

    const name     = data.name.trim();
    // Kürzel aus den ersten Buchstaben des Namens generieren
    const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

    const newParticipant = {
      id:       this._generateId('p'),
      name,
      email:    data.email.trim(),
      initials,
    };
    this.participants.push(newParticipant);
    this._persist();
    this._emit('participants-changed', { action: 'create', participant: newParticipant });
    return { success: true, participant: newParticipant };
  }

  /**
   * Aktualisiert einen Teilnehmer
   * @param {string} id
   * @param {Object} updates - { name, email }
   */
  updateParticipant(id, updates) {
    const idx = this.participants.findIndex(p => p.id === id);
    if (idx === -1) return { success: false, message: 'Teilnehmer nicht gefunden.' };

    // Doppelte E-Mail prüfen (außer eigene)
    if (updates.email) {
      const duplicate = this.participants.find(
        p => p.email.toLowerCase() === updates.email.toLowerCase() && p.id !== id
      );
      if (duplicate) return { success: false, message: `E-Mail „${updates.email}" wird bereits verwendet.` };
    }

    const name = (updates.name || this.participants[idx].name).trim();
    this.participants[idx] = {
      ...this.participants[idx],
      ...updates,
      name,
      initials: name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase(),
    };
    this._persist();
    this._emit('participants-changed', { action: 'update', participant: this.participants[idx] });
    return { success: true };
  }

  /**
   * Löscht einen Teilnehmer und entfernt ihn aus allen Events
   * @param {string} id
   */
  deleteParticipant(id) {
    this.participants = this.participants.filter(p => p.id !== id);
    // Teilnehmer aus allen Events entfernen
    this.events.forEach(e => {
      e.participantIds = e.participantIds.filter(pid => pid !== id);
    });
    this._persist();
    this._emit('participants-changed', { action: 'delete', id });
  }

  // =======================================================================
  // FILTER-METHODEN
  // =======================================================================

  /**
   * Gibt gefilterte Events zurück
   * @param {Object} filters - { status, tagId, participantId }
   */
  getFilteredEvents(filters = {}) {
    return this.events.filter(event => {
      // Nach Status filtern
      if (filters.status && filters.status !== 'all') {
        if (event.status !== filters.status) return false;
      }
      // Nach Tag filtern
      if (filters.tagId && filters.tagId !== 'all') {
        if (!event.tagIds.includes(filters.tagId)) return false;
      }
      // Nach Teilnehmer filtern
      if (filters.participantId && filters.participantId !== 'all') {
        if (!event.participantIds.includes(filters.participantId)) return false;
      }
      return true;
    });
  }
}
