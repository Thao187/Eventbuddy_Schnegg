// src/components/NavBarComponent.js
// =========================================================================
// NAVIGATION BAR – Web Component
//
// Wird in index.html als <nav-bar> eingebunden.
// Stellt die Navigation zwischen den Bereichen bereit.
// =========================================================================

export class NavBarComponent extends HTMLElement {

  constructor() {
    super();
    this.controller = null; // wird von AppController gesetzt
  }

  // connectedCallback wird aufgerufen wenn das Element in den DOM eingefügt wird
  connectedCallback() {
    this.render();
  }

  /** Setzt die Referenz auf den Controller */
  setController(controller) {
    this.controller = controller;
    this.render(); // Nach setController neu rendern (damit Klicks funktionieren)
  }

  /** Markiert einen Nav-Link als aktiv */
  setActiveLink(name) {
    this.querySelectorAll('.nav-link').forEach(link => {
      if (link.dataset.nav === name) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  }

  render() {
    this.innerHTML = `
      <header class="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-40">
        <div class="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <!-- Logo -->
          <div class="flex items-center gap-2">
            <span class="text-2xl">📅</span>
            <span class="font-display font-800 text-xl text-white">Event<span class="text-indigo-400">Buddy</span></span>
          </div>

          <!-- Desktop Navigation -->
          <nav class="hidden sm:flex items-center gap-1">
            <button class="nav-link" data-nav="events">
              <span>🗓️</span> Events
            </button>
            <button class="nav-link" data-nav="participants">
              <span>👥</span> Teilnehmer
            </button>
            <button class="nav-link" data-nav="tags">
              <span>🏷️</span> Tags
            </button>
          </nav>

          <!-- Mobile Navigation -->
          <nav class="flex sm:hidden items-center gap-1">
            <button class="nav-link text-sm px-2" data-nav="events">Events</button>
            <button class="nav-link text-sm px-2" data-nav="participants">TN</button>
            <button class="nav-link text-sm px-2" data-nav="tags">Tags</button>
          </nav>
        </div>
      </header>
    `;

    // Klick-Events für Navigation
    this.querySelectorAll('.nav-link').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!this.controller) return;
        const nav = btn.dataset.nav;
        if (nav === 'events')       this.controller.showEventList();
        if (nav === 'participants') this.controller.showParticipantManager();
        if (nav === 'tags')         this.controller.showTagManager();
      });
    });
  }
}

// Web Component registrieren
customElements.define('nav-bar', NavBarComponent);
