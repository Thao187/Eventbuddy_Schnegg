// src/controllers/AppController.js
// =========================================================================
// DER CONTROLLER – Steuert den Ablauf der Anwendung
//
// Der Controller:
//  - kennt das Model und kann es manipulieren
//  - kennt die Views und zeigt ihnen an, was dargestellt werden soll
//  - reagiert auf Benutzeraktionen (kommt von Views)
//  - steuert den "Router" (welche Seite wird angezeigt)
//
// Er ist das Bindeglied zwischen Daten (Model) und Darstellung (View).
// =========================================================================

import { EventListView }        from '../views/EventListView.js';
import { EventDetailView }       from '../views/EventDetailView.js';
import { TagManagerView }        from '../views/TagManagerView.js';
import { ParticipantManagerView} from '../views/ParticipantManagerView.js';
import { ModalService }          from '../views/ModalService.js';
import { NavBarComponent }       from '../components/NavBarComponent.js';

export class AppController {

  /**
   * @param {AppModel} model - Die Datenquelle
   */
  constructor(model) {
    this.model = model;

    // Referenz auf den App-Root-Container (aus index.html)
    this.appRoot = document.getElementById('app-root');

    // Aktuelle aktive View (für Cleanup)
    this.currentView = null;

    // Aktueller Filter-Zustand (bleibt erhalten wenn zurücknavigiert wird)
    this.currentFilters = { status: 'all', tagId: 'all', participantId: 'all' };
  }

  // -----------------------------------------------------------------------
  // INITIALISIERUNG
  // -----------------------------------------------------------------------
  init() {
    // Navigation-Web-Component registrieren und initialisieren
    this._initNavBar();

    // Ersten Screen anzeigen (Event-Liste)
    this.showEventList();
  }

  // -----------------------------------------------------------------------
  // NAVIGATION INITIALISIEREN
  // -----------------------------------------------------------------------
  _initNavBar() {
    const navBar = document.querySelector('nav-bar');
    if (navBar) {
      // NavBar kennt den Controller um Navigation-Aktionen auszulösen
      navBar.setController(this);
    }
  }

  // -----------------------------------------------------------------------
  // ROUTER – welche View wird angezeigt?
  // -----------------------------------------------------------------------

  /** Zeigt die Event-Listenansicht */
  showEventList() {
    this._clearView();
    const view = new EventListView(this.appRoot, this.model, this);
    view.render(this.currentFilters);
    this.currentView = view;
    document.querySelector('nav-bar')?.setActiveLink('events');
  }

  /** Zeigt die Detail-Ansicht eines einzelnen Events */
  showEventDetail(eventId) {
    this._clearView();
    const event = this.model.getEventById(eventId);
    if (!event) {
      this.showEventList();
      return;
    }
    const view = new EventDetailView(this.appRoot, this.model, this);
    view.render(event);
    this.currentView = view;
    document.querySelector('nav-bar')?.setActiveLink('events');
  }

  /** Zeigt die Tag-Verwaltungsansicht */
  showTagManager() {
    this._clearView();
    const view = new TagManagerView(this.appRoot, this.model, this);
    view.render();
    this.currentView = view;
    document.querySelector('nav-bar')?.setActiveLink('tags');
  }

  /** Zeigt die Teilnehmer-Verwaltungsansicht */
  showParticipantManager() {
    this._clearView();
    const view = new ParticipantManagerView(this.appRoot, this.model, this);
    view.render();
    this.currentView = view;
    document.querySelector('nav-bar')?.setActiveLink('participants');
  }

  /** Leert den Inhalt des App-Root */
  _clearView() {
    // Aktuelle View aufräumen (Event-Listener entfernen etc.)
    if (this.currentView && typeof this.currentView.destroy === 'function') {
      this.currentView.destroy();
    }
    this.appRoot.innerHTML = '';
    this.currentView = null;
  }

  // -----------------------------------------------------------------------
  // EVENT-AKTIONEN
  // -----------------------------------------------------------------------

  /**
   * Öffnet das "Neues Event erstellen" Modal
   */
  openCreateEventModal() {
    ModalService.showEventForm(this.model, null, (formData) => {
      this.model.createEvent(formData);
      // View aktualisieren
      if (this.currentView && typeof this.currentView.refresh === 'function') {
        this.currentView.refresh(this.currentFilters);
      }
    });
  }

  /**
   * Öffnet das "Event bearbeiten" Modal
   * @param {string} eventId
   */
  openEditEventModal(eventId) {
    const event = this.model.getEventById(eventId);
    if (!event) return;
    
    ModalService.showEventForm(this.model, event, (formData) => {
      this.model.updateEvent(eventId, formData);
      // Falls wir in der Detailansicht sind, neu rendern
      if (this.currentView instanceof EventDetailView) {
        this.showEventDetail(eventId);
      } else if (this.currentView && typeof this.currentView.refresh === 'function') {
        this.currentView.refresh(this.currentFilters);
      }
    });
  }

  /**
   * Löscht ein Event nach Bestätigung
   * @param {string} eventId
   * @param {string} eventTitle - für die Bestätigungsmeldung
   */
  confirmDeleteEvent(eventId, eventTitle) {
    ModalService.showConfirm(
      `Event „${eventTitle}" wirklich löschen?`,
      'Diese Aktion kann nicht rückgängig gemacht werden.',
      () => {
        this.model.deleteEvent(eventId);
        // Immer zur Liste zurück nach Löschen
        this.showEventList();
      }
    );
  }

  // -----------------------------------------------------------------------
  // TAG-AKTIONEN
  // -----------------------------------------------------------------------

  /**
   * Erstellt einen neuen Tag
   * @param {string} name
   * @returns {{ success: boolean, message: string }}
   */
  createTag(name) {
    if (!name || name.trim() === '') {
      return { success: false, message: 'Bitte einen Tag-Namen eingeben.' };
    }
    const tag = this.model.createTag(name.trim());
    if (!tag) {
      return { success: false, message: `Tag „${name}" existiert bereits.` };
    }
    return { success: true, tag };
  }

  /**
   * Löscht einen Tag nach Bestätigung (erst Verwendung prüfen, dann fragen)
   * @param {string} tagId
   * @param {string} tagName
   */
  confirmDeleteTag(tagId, tagName) {
    // ERST prüfen ob Löschen überhaupt erlaubt ist
    const check = this.model.canDeleteTag(tagId);
    if (!check.canDelete) {
      ModalService.showAlert('Tag kann nicht gelöscht werden', check.message);
      return;
    }

    // Dann erst den Benutzer fragen
    ModalService.showConfirm(
      `Tag „${tagName}" wirklich löschen?`,
      'Der Tag wird dauerhaft entfernt.',
      () => {
        this.model.deleteTag(tagId);
        if (this.currentView && typeof this.currentView.refresh === 'function') {
          this.currentView.refresh();
        }
      }
    );
  }

  /**
   * Benennt einen Tag um
   * @param {string} tagId
   * @param {string} newName
   * @returns {{ success: boolean, message?: string }}
   */
  updateTag(tagId, newName) {
    return this.model.updateTag(tagId, newName);
  }

  // -----------------------------------------------------------------------
  // FILTER-AKTIONEN
  // -----------------------------------------------------------------------

  /**
   * Setzt die aktiven Filter und aktualisiert die Liste
   * @param {Object} filters - { status, tagId, participantId }
   */
  applyFilters(filters) {
    this.currentFilters = { ...this.currentFilters, ...filters };
    if (this.currentView && typeof this.currentView.refresh === 'function') {
      this.currentView.refresh(this.currentFilters);
    }
  }

  // -----------------------------------------------------------------------
  // TEILNEHMER-VERWALTUNG (global)
  // -----------------------------------------------------------------------

  /**
   * Erstellt einen neuen Teilnehmer
   * @param {Object} data - { name, email }
   */
  createParticipant(data) {
    return this.model.createParticipant(data);
  }

  /**
   * Aktualisiert einen Teilnehmer
   * @param {string} id
   * @param {Object} updates
   */
  updateParticipant(id, updates) {
    return this.model.updateParticipant(id, updates);
  }

  /**
   * Löscht einen Teilnehmer nach Bestätigung
   * @param {string} id
   * @param {string} name
   */
  confirmDeleteParticipant(id, name) {
    ModalService.showConfirm(
      `Teilnehmer „${name}" wirklich löschen?`,
      'Der Teilnehmer wird aus allen Events entfernt.',
      () => {
        this.model.deleteParticipant(id);
        if (this.currentView && typeof this.currentView.refresh === 'function') {
          this.currentView.refresh();
        }
      }
    );
  }

  // -----------------------------------------------------------------------
  // TEILNEHMER-ZUORDNUNG (pro Event)
  // -----------------------------------------------------------------------

  /**
   * Fügt Teilnehmer einem Event hinzu
   * @param {string} eventId
   * @param {string} participantId
   */
  addParticipantToEvent(eventId, participantId) {
    return this.model.addParticipantToEvent(eventId, participantId);
  }

  /**
   * Entfernt Teilnehmer von einem Event
   * @param {string} eventId
   * @param {string} participantId
   */
  removeParticipantFromEvent(eventId, participantId) {
    return this.model.removeParticipantFromEvent(eventId, participantId);
  }
}
