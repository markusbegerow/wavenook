WAVENOOK 0.0.1
====================
Unabhängige Chrome-Erweiterung, Manifest V3, Chrome 116 oder neuer.
Copyright (c) 2026 Markus Begerow
Lizenz: MIT (siehe LICENSE).
LinkedIn: https://www.linkedin.com/in/markusbegerow/
GitHub-Repository: https://github.com/markusbegerow/wavenook
Support: https://github.com/markusbegerow/wavenook/issues
WaveNook ist unabhängig und kein offizielles SoundCloud-Produkt.
Oberfläche: Deutsch, Englisch und Spanisch (nach Browser-Sprachpräferenz).
Chrome-Erweiterungsbeschreibung und Symbolleisten-Titel sind ebenfalls
lokalisiert; Englisch ist die Standardsprache.

INSTALLATION
1. ZIP-Datei vollständig entpacken.
2. In Chrome chrome://extensions/ öffnen.
3. Entwicklermodus oben rechts einschalten.
4. „Entpackte Erweiterung laden“ anklicken.
5. Den Ordner extension auswählen (er enthält manifest.json).
6. Über das Puzzle-Symbol WaveNook anheften.

ANSICHT
- Das 640 Pixel breite Popup nutzt zwei Spalten und passt seine Höhe
  automatisch dem Inhalt an (maximal 580 Pixel). Lange Listen bleiben scrollbar.
- „Große Ansicht“ öffnet dieselbe Oberfläche in einem Chrome-Tab ohne
  die native Popup-Höhenbegrenzung. Bibliothek und Wiedergabe bleiben gleich.
- In der großen Ansicht sind lange Listen Teil der normalen Seitenscrollfläche.

ERSTER START
1. Icon anklicken.
2. SoundCloud-Link eingeben, z.B. https://soundcloud.com/markusbegerow
3. Optional einen Namen vergeben und „Speichern“ drücken.
4. Gespeicherten Kanal anklicken oder die Play-Taste drücken.
5. Popup schließen. Bei erfolgreicher Wiedergabe läuft die Musik weiter.
6. Falls der Start blockiert wird: „Player öffnen“ wählen, auf den geladenen
   einzelnen Titel warten und im sichtbaren Originalplayer Play drücken.
   Den Player-Tab geöffnet lassen.

PROFILE UND WARTESCHLANGE
- Profiladresse oder /tracks-Adresse: beide werden als Profil erkannt.
- Das offizielle Profil-Widget liefert die verfügbaren Titel. Es werden nur
  gültige Titellinks desselben Profilpfads aufgenommen, Duplikate entfernt.
- Sortierung: published_at, sonst created_at; jüngstes Datum zuerst.
  Wenn bei mindestens einem Titel das Datum fehlt, bleibt die Reihenfolge des
  SoundCloud-Widgets erhalten und ein Hinweis wird angezeigt.
- Jeder ausgewählte Titel wird einzeln im offiziellen Widget abgespielt. Beim
  FINISH-Ereignis wird der nächste Titel geladen. Kein automatischer Wechsel zu
  einem fremden Künstler am Ende der Warteschlange durch die Erweiterung.
- „Warteschlange“ aufklappen, um einzelne Titel gezielt anzuwählen.
- „Neueste zuerst“ lädt das Profil neu und startet wieder beim ersten Titel.
- Play und „Fortsetzen“ laden automatisch den zuletzt gemerkten Titel und die
  Position, sofern der Titel noch verfügbar ist. „Von vorne starten“ verwirft
  die gespeicherte Position; bei Profilen heißt die Funktion „Neueste zuerst“.
- Positionen werden während der Wiedergabe ungefähr alle fünf Sekunden und
  beim Pausieren zusätzlich gespeichert. Nach Pause wird die finale Position
  über das Widget abgefragt. Speicherfehler werden erneut versucht und bei
  dauerhaftem Fehlschlag angezeigt. Chrome speichert lokal bis zu 100 Quellen.
- Die Positionsspeicherung unterstützt Profile, Einzeltitel und Playlists.
  Playlists behalten ihre native Reihenfolge; zur Wiederherstellung wird der
  gespeicherte Titel in der aktuellen Playlist gesucht. Ist er nicht mehr
  vorhanden, startet die Playlist regulär. Kurzlinks werden nur fortgesetzt,
  wenn der aufgelöste Titel übereinstimmt.
- Nach vollständiger Wiedergabe einer Quelle wird die gespeicherte Position
  entfernt. Wenn der Hintergrundplayer nach Pause geschlossen wird, zeigt
  das Popup den letzten gespeicherten Stand weiterhin an.
- Shuffle und Repeat sind standardmäßig aus. Bei Shuffle wird zufällig ein
  anderer Titel gewählt; dies ist keine einmalige zufällige Durchlaufreihenfolge.
- Playlist- und Einzeltitel-URLs bleiben unterstützt; Playlists verwenden ihre
  native Widget-Reihenfolge. Kurzlinks werden an das Widget übergeben, aber nicht
  als Profile erkannt; für chronologische Wiedergabe volle Profil-URL benutzen.
- Der Info-Button enthält Autor, LinkedIn, Website, GitHub und „Einen Kaffee spenden“.

JSON-IMPORT UND -EXPORT
- Unter „Meine Kanäle & Playlists“ auf „Import / Export (JSON)“ klicken.
  Die Sicherungsseite öffnet sich in einem eigenen Tab, damit der Dateidialog
  nicht durch den Fokusverlust des Popups unterbrochen wird.
- „JSON herunterladen“ speichert alle lokal hinterlegten Profile, Playlists,
  Einzeltitel und deren selbst gewählte Namen. Format: wavenook-library,
  version: 1, exportedAt (ISO-8601), items (Array aus name und url).
- Zum Import die JSON-Datei wählen, Vorschau prüfen und „Zur Bibliothek
  hinzufügen“ anklicken. Die Datei wird vollständig validiert, bevor Daten
  geschrieben werden. Vorhandene Namen und Einträge bleiben unverändert.
  Doppelte normalisierte URLs werden übersprungen. Neue IDs werden lokal
  erzeugt. Erneuter Import derselben Datei legt keine neuen Duplikate an.
- Dateigröße maximal 5 MiB, maximal 10.000 Einträge pro Bibliothek oder Datei;
  zusätzlich gilt das lokale Chrome-Speicherlimit. Ungültige Dateien werden
  abgelehnt. Keine Verbindung zu einem Sicherungsserver, keine zusätzlichen
  Browserberechtigungen. Private Freigabelinks vertraulich aufbewahren.
- Wiedergabepositionen, Einstellungen, Audiodateien und die Inhalte der
  SoundCloud-Playlists selbst werden nicht exportiert. Diese bleiben auf
  SoundCloud bzw. bei Positionen und Einstellungen im ursprünglichen Profil.

GRENZEN / DATENSCHUTZ
Kein eigener Server, kein API-Schlüssel, keine Berechtigung zum Lesen besuchter
Websites. Lokale Links/Einstellungen/Positionen werden in Chrome gespeichert.
SoundCloud und dessen Dienste erhalten die üblichen Anfragen des offiziellen
Players. https://soundcloud.com/pages/privacy
Die Erweiterung kann nur die vom Profil-Widget gelieferten Titel berücksichtigen;
Vollständigkeit des gesamten Künstlerarchivs ist nicht garantiert. Bei fehlenden
Metadaten wird keine bestätigte chronologische Sortierung vorgetäuscht. Nicht
öffentlich einbettbare, gesperrte oder anmeldepflichtige Inhalte sind ggf. nicht
abspielbar. Keine Downloads oder Umgehung von Einschränkungen.
Chrome kann den versteckten Player nach ca. 30 Sekunden ohne Audio schließen.
Autoplay kann auch bei Titelwechsel blockiert werden; sichtbaren Player nutzen.
Beim Wechsel zum sichtbaren Ersatzplayer wird die Quelle mit der zuletzt
gespeicherten Position geladen. Die tatsächliche Genauigkeit hängt vom
SoundCloud-Widget und dessen Antwort auf die Positionsabfrage ab. Ein abruptes
Browserende während aktiver Wiedergabe kann seit dem letzten Checkpoint
angefallene Sekunden verlieren.
Die Erweiterung ist unabhängig und nicht mit SoundCloud verbunden. Vor einer
Store-Veröffentlichung Markenname, Herausgeberdaten, Datenschutz und Store-
Richtlinien prüfen.

TESTSTATUS
39 automatisierte Node-Tests erfolgreich, darunter acht zusätzliche Tests für
JSON-Roundtrip, Merge, Duplikate, fehlerhafte Dateien, Speicherfehler und
konkurrierende Speicherzugriffe. Bestehende Regressionstests für
Pause mit ausstehender Positionsabfrage, persistierte Position nach simuliertem
Offscreen- und Worker-Neustart, automatisches Fortsetzen, expliziten Neustart
und Playlist-Wiederherstellung. JavaScript-Syntax und Manifest geprüft.
Die automatisierten Node-Tests simulieren Chrome und das SoundCloud-Widget.
Ein zusätzlicher Chromium-Browsertest konnte nicht abgeschlossen werden.
Live-Audiowiedergabe
und reales Autoplay-/Fokusverhalten in Chrome wurden nicht getestet.
Nicht im Chrome Web Store veröffentlicht. Tests mit node --test tests/*.test.cjs

QUELLEN
https://developers.soundcloud.com/docs/api/html5-widget.html
https://developers.soundcloud.com/docs/oembed
https://developer.chrome.com/docs/extensions/reference/api/offscreen
