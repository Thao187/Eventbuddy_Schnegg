// src/main.js
// =========================================================================
// ANWENDUNGS-EINSTIEGSPUNKT
//
// Hier wird alles zusammengesteckt:
//  1. Web Components registrieren (NavBar)
//  2. Model erstellen und initialisieren
//  3. Controller erstellen
//  4. App starten
//
// Diese Datei ist bewusst kurz gehalten – das ist der "Bootstrap"-Code.
// =========================================================================

// Web Components importieren (registriert sie automatisch via customElements.define)
import './components/NavBarComponent.js';

// MVC-Klassen importieren
import { AppModel }      from './models/AppModel.js';
import { AppController } from './controllers/AppController.js';

// -----------------------------------------------------------------------
// APP STARTEN
// -----------------------------------------------------------------------
async function startApp() {
  // 1. Model erstellen
  const model = new AppModel();

  // 2. Model initialisieren (lädt Daten, kann async sein)
  await model.init();

  // 3. Controller erstellen und übergeben welches Model er nutzen soll
  const controller = new AppController(model);

  // 4. Controller initialisieren – zeigt erste View
  controller.init();

  console.log('✅ EventBuddy gestartet!');
}

// App starten – auf DOMContentLoaded warten
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startApp);
} else {
  startApp();
}
