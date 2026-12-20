'use strict';

(function (root) {
  const messages = {
    backupTitle: {en:'Import / export (JSON)',de:'Import / Export (JSON)',es:'Importar / exportar (JSON)'},
    backupExport: {en:'Export library',de:'Bibliothek exportieren',es:'Exportar biblioteca'},
    backupExportHelp: {en:'Save all your saved channels, playlists and individual tracks as a JSON file.',de:'Sichere alle gespeicherten Kanäle, Playlists und Einzeltitel als JSON-Datei.',es:'Guarda todos tus canales, listas y pistas guardadas en un archivo JSON.'},
    backupDownload: {en:'Download JSON',de:'JSON herunterladen',es:'Descargar JSON'},
    backupPrivate: {en:'The file contains original links, which may include private sharing tokens. Keep it safe.',de:'Die Datei enthält die Originallinks, ggf. mit privaten Freigabe-Token. Bewahre sie sicher auf.',es:'El archivo contiene los enlaces originales, que pueden incluir tokens privados. Guárdalo de forma segura.'},
    backupImport: {en:'Import library',de:'Bibliothek importieren',es:'Importar biblioteca'},
    backupImportHelp: {en:'Choose a WaveNook JSON backup. Existing entries and names are kept; duplicate links are skipped.',de:'Wähle eine WaveNook-JSON-Sicherung. Vorhandene Einträge und Namen bleiben erhalten; doppelte Links werden übersprungen.',es:'Selecciona una copia JSON de WaveNook. Se conservan las entradas y nombres existentes y se omiten los enlaces duplicados.'},
    backupChoose: {en:'Select JSON file',de:'JSON-Datei auswählen',es:'Seleccionar archivo JSON'},
    backupMerge: {en:'Add to library',de:'Zur Bibliothek hinzufügen',es:'Añadir a la biblioteca'},
    backupScope: {en:'Only saved links and names are transferred. Playback positions, settings and audio files are not included. No upload to a server.',de:'Übertragen werden nur gespeicherte Links und Namen. Wiedergabepositionen, Einstellungen und Audiodateien sind nicht enthalten. Kein Upload auf einen Server.',es:'Solo se transfieren los enlaces y nombres guardados. No se incluyen posiciones de reproducción, ajustes ni archivos de audio. No se suben datos a un servidor.'},
    backupCount: {en:'Saved entries: {0}',de:'Gespeicherte Einträge: {0}',es:'Entradas guardadas: {0}'},
    backupPreview: {en:'Valid file: {0} entries. Ready to import.',de:'Gültige Datei: {0} Einträge. Bereit zum Import.',es:'Archivo válido: {0} entradas. Listo para importar.'},
    backupImported: {en:'Import complete: {0} added, {1} duplicates skipped.',de:'Import abgeschlossen: {0} hinzugefügt, {1} Duplikate übersprungen.',es:'Importación completa: {0} añadidas, {1} duplicadas omitidas.'},
    backupDownloadStarted: {en:'JSON download started.',de:'JSON-Download gestartet.',es:'Descarga JSON iniciada.'},
    backupInvalid: {en:'Invalid WaveNook JSON backup.',de:'Ungültige WaveNook-JSON-Sicherung.',es:'Copia JSON de WaveNook no válida.'},
    backupVersion: {en:'Unsupported backup format version.',de:'Nicht unterstützte Version des Sicherungsformats.',es:'Versión del formato de copia no compatible.'},
    backupInvalidEntry: {en:'The file contains an invalid entry or SoundCloud link. Nothing was imported.',de:'Die Datei enthält einen ungültigen Eintrag oder SoundCloud-Link. Es wurde nichts importiert.',es:'El archivo contiene una entrada o enlace de SoundCloud no válido. No se importó nada.'},
    backupTooLarge: {en:'Library or file too large (maximum 5 MiB per file, 10,000 entries).',de:'Bibliothek oder Datei zu groß (maximal 5 MiB pro Datei, 10.000 Einträge).',es:'Biblioteca o archivo demasiado grande (máximo 5 MiB por archivo, 10.000 entradas).'},
    backupItemMissing: {en:'The entry no longer exists.',de:'Der Eintrag ist nicht mehr vorhanden.',es:'La entrada ya no existe.'},
    contentTypes: {en: 'Profiles · Playlists · Tracks', de: 'Profile · Playlists · Tracks', es: 'Perfiles · Listas · Pistas'},
    about: {en: 'About WaveNook', de: 'Über WaveNook', es: 'Acerca de WaveNook'},
    fullView: {en: 'Full view', de: 'Große Ansicht', es: 'Vista completa'},
    githubSupport: {en:'Project',de:'Projekt',es:'Proyecto'},
    reportIssue: {en:'Report bugs / request features',de:'Fehler melden / Funktionen wünschen',es:'Informar de errores / sugerir mejoras'},
    releases: {en:'Releases',de:'Releases',es:'Versiones'},
    information: {en: 'Information', de: 'Informationen', es: 'Información'},
    close: {en: 'Close', de: 'Schließen', es: 'Cerrar'},
    version: {en: 'Version', de: 'Version', es: 'Versión'},
    author: {en: 'Author', de: 'Autor', es: 'Autor'},
    donate: {en: 'Buy me a coffee', de: 'Einen Kaffee spenden', es: 'Invítame a un café'},
    privacy: {
      en: 'This is an independent extension. Links and settings stay in your Chrome profile. The embedded player connects to SoundCloud and its services. See the',
      de: 'Diese Erweiterung ist unabhängig. Links und Einstellungen bleiben im Chrome-Profil. Der eingebettete Player verbindet sich mit SoundCloud und dessen Diensten. Es gelten deren',
      es: 'Esta extensión es independiente. Los enlaces y ajustes se guardan en tu perfil de Chrome. El reproductor integrado se conecta a SoundCloud y sus servicios. Consulta su'
    },
    privacyLink: {en: 'SoundCloud privacy policy', de: 'Datenschutzbestimmungen', es: 'política de privacidad'},
    localStorage: {en: 'Stored locally', de: 'Lokal gespeichert', es: 'Guardado localmente'},
    poweredBy: {en: 'Powered by SoundCloud', de: 'Wiedergabe über SoundCloud', es: 'Reproducción mediante SoundCloud'},
    yourMusic: {en: 'Your music.', de: 'Deine Musik.', es: 'Tu música.'},
    addSource: {en: 'Add a profile or playlist.', de: 'Füge ein Profil oder eine Playlist hinzu.', es: 'Añade un perfil o una lista.'},
    position: {en: 'Playback position', de: 'Wiedergabeposition', es: 'Posición de reproducción'},
    volume: {en: 'Volume', de: 'Lautstärke', es: 'Volumen'},
    shuffle: {en: 'Shuffle', de: 'Zufallswiedergabe', es: 'Reproducción aleatoria'},
    previous: {en: 'Previous track', de: 'Vorheriger Titel', es: 'Pista anterior'},
    play: {en: 'Play', de: 'Abspielen', es: 'Reproducir'},
    pause: {en: 'Pause', de: 'Pause', es: 'Pausar'},
    next: {en: 'Next track', de: 'Nächster Titel', es: 'Pista siguiente'},
    repeat: {en: 'Repeat queue', de: 'Warteschlange wiederholen', es: 'Repetir cola'},
    newestFirst: {en: 'Newest first', de: 'Neueste zuerst', es: 'Más recientes primero'},
    checkpointFailed: {en: 'Playback position could not be saved.', de: 'Wiedergabeposition konnte nicht gespeichert werden.', es: 'No se pudo guardar la posición de reproducción.'},
    restartTrack: {en: 'Start over', de: 'Von vorne starten', es: 'Empezar de nuevo'},
    resume: {en: 'Resume', de: 'Fortsetzen', es: 'Reanudar'},
    openPlayer: {en: 'Open player', de: 'Player öffnen', es: 'Abrir reproductor'},
    stop: {en: 'Stop', de: 'Stoppen', es: 'Detener'},
    queue: {en: 'Queue', de: 'Warteschlange', es: 'Cola'},
    queueSingle: {en: 'Queue · {0} track', de: 'Warteschlange · {0} Titel', es: 'Cola · {0} pista'},
    queueMultiple: {en: 'Queue · {0} tracks', de: 'Warteschlange · {0} Titel', es: 'Cola · {0} pistas'},
    library: {en: 'My channels & playlists', de: 'Meine Kanäle & Playlists', es: 'Mis canales y listas'},
    soundCloudLink: {en: 'SoundCloud link', de: 'SoundCloud-Link', es: 'Enlace de SoundCloud'},
    optionalName: {en: 'Name (optional)', de: 'Name (optional)', es: 'Nombre (opcional)'},
    namePlaceholder: {en: 'My channel', de: 'Mein Kanal', es: 'Mi canal'},
    save: {en: 'Save', de: 'Speichern', es: 'Guardar'},
    emptyLibrary: {
      en: 'No channels yet. Add a SoundCloud link below.',
      de: 'Noch keine Kanäle. Füge unten einen SoundCloud-Link hinzu.',
      es: 'Aún no hay canales. Añade un enlace de SoundCloud abajo.'
    },
    rename: {en: 'Rename', de: 'Umbenennen', es: 'Cambiar nombre'},
    renameItem: {en: 'Rename: {0}', de: 'Umbenennen: {0}', es: 'Cambiar nombre: {0}'},
    renamePrompt: {en: 'Channel or playlist name:', de: 'Name des Kanals oder der Playlist:', es: 'Nombre del canal o de la lista:'},
    remove: {en: 'Remove', de: 'Entfernen', es: 'Eliminar'},
    removeItem: {en: 'Remove: {0}', de: 'Entfernen: {0}', es: 'Eliminar: {0}'},
    invalidLink: {
      en: 'Enter a valid SoundCloud profile, track, or playlist link.',
      de: 'Bitte einen gültigen SoundCloud-Profil-, Titel- oder Playlist-Link eingeben.',
      es: 'Introduce un enlace válido a un perfil, una pista o una lista de SoundCloud.'
    },
    linkExists: {en: 'This link is already saved.', de: 'Dieser Link ist bereits gespeichert.', es: 'Este enlace ya está guardado.'},
    linkSaved: {en: 'Link saved. Click it to play.', de: 'Link gespeichert. Zum Starten anklicken.', es: 'Enlace guardado. Haz clic para reproducirlo.'},
    noResume: {
      en: 'No saved playback position yet. Start playback first.',
      de: 'Noch keine gespeicherte Wiedergabeposition. Starte zuerst die Wiedergabe.',
      es: 'Aún no hay una posición guardada. Inicia primero la reproducción.'
    },
    playerTitle: {en: 'WaveNook – Playback', de: 'WaveNook – Wiedergabe', es: 'WaveNook – Reproducción'},
    playerInstructions: {
      en: 'If Chrome blocks autoplay, click Play in the SoundCloud player. You can leave this tab open in the background.',
      de: 'Falls Chrome den automatischen Start blockiert, klicke direkt im SoundCloud-Player auf Play. Dieser Tab kann im Hintergrund geöffnet bleiben.',
      es: 'Si Chrome bloquea la reproducción automática, pulsa el botón de reproducción en el reproductor de SoundCloud. Puedes dejar esta pestaña abierta en segundo plano.'
    },
    openSource: {en: 'Open on SoundCloud', de: 'Auf SoundCloud öffnen', es: 'Abrir en SoundCloud'},
    playerAttribution: {
      en: 'Independent extension. Playback provided by SoundCloud.',
      de: 'Unabhängige Erweiterung. Wiedergabe durch SoundCloud.',
      es: 'Extensión independiente. Reproducción a cargo de SoundCloud.'
    },
    playerFrame: {en: 'SoundCloud player', de: 'SoundCloud-Player', es: 'Reproductor de SoundCloud'},
    status_idle: {en: 'Ready', de: 'Bereit', es: 'Listo'},
    status_loading: {en: 'Loading SoundCloud …', de: 'SoundCloud wird geladen …', es: 'Cargando SoundCloud …'},
    status_ready: {en: 'Ready to play', de: 'Bereit zum Abspielen', es: 'Listo para reproducir'},
    status_playing: {en: 'Playing', de: 'Wiedergabe läuft', es: 'Reproduciendo'},
    status_paused: {en: 'Paused', de: 'Pausiert', es: 'En pausa'},
    status_ended: {en: 'Playback ended', de: 'Wiedergabe beendet', es: 'Reproducción finalizada'},
    status_error: {en: 'Playback error', de: 'Wiedergabefehler', es: 'Error de reproducción'},
    playerPreparing: {en: 'Preparing the player …', de: 'Player wird vorbereitet …', es: 'Preparando el reproductor …'},
    playerReady: {
      en: 'Ready. If needed, click Play in the player.',
      de: 'Bereit. Bei Bedarf direkt im Player auf Play klicken.',
      es: 'Listo. Si hace falta, pulsa el botón de reproducción en el reproductor.'
    },
    playerUnavailable: {en: 'Cannot reach the player.', de: 'Player nicht erreichbar.', es: 'No se puede conectar con el reproductor.'},
    playerNotResponding: {en: 'The player is not responding.', de: 'Player antwortet nicht.', es: 'El reproductor no responde.'},
    operationFailed: {en: 'The action failed. Try again.', de: 'Aktion fehlgeschlagen. Versuche es erneut.', es: 'No se pudo completar la acción. Inténtalo de nuevo.'},
    playerInitFailed: {
      en: 'Could not start the player. Try again.',
      de: 'Player konnte nicht initialisiert werden. Bitte erneut starten.',
      es: 'No se pudo iniciar el reproductor. Inténtalo de nuevo.'
    },
    autoplayUnconfirmed: {
      en: 'Playback did not start. Choose “Open player” and click Play there.',
      de: 'Start nicht bestätigt. Bitte „Player öffnen“ wählen und dort Play drücken.',
      es: 'La reproducción no se ha iniciado. Selecciona «Abrir reproductor» y pulsa el botón de reproducción.'
    },
    noProfileTracks: {
      en: 'The profile widget found no playable tracks from this artist. Check the link on SoundCloud.',
      de: 'Keine eigenen abspielbaren Titel im Profil-Widget gefunden. Bitte den SoundCloud-Link direkt prüfen.',
      es: 'El reproductor del perfil no encontró pistas reproducibles de este artista. Comprueba el enlace en SoundCloud.'
    },
    soundCloudPlaybackFailed: {
      en: 'SoundCloud reported a playback error. Check the link, sharing settings, and internet connection.',
      de: 'SoundCloud meldet einen Wiedergabefehler. Link, Freigabe und Internetverbindung prüfen.',
      es: 'SoundCloud ha informado de un error de reproducción. Comprueba el enlace, los ajustes de acceso y la conexión a internet.'
    },
    soundCloudTimeout: {
      en: 'SoundCloud is not responding. Choose “Open player” or check the link directly.',
      de: 'SoundCloud antwortet nicht. Bitte „Player öffnen“ oder den Link direkt prüfen.',
      es: 'SoundCloud no responde. Selecciona «Abrir reproductor» o comprueba el enlace directamente.'
    },
    missingDates: {
      en: 'Some publication dates are missing. Tracks are shown in SoundCloud order.',
      de: 'Einige Veröffentlichungsdaten fehlen. Die Titel erscheinen in der SoundCloud-Reihenfolge.',
      es: 'Faltan algunas fechas de publicación. Las pistas se muestran en el orden de SoundCloud.'
    },
    omittedSingle: {
      en: 'Skipped {0} entry without a valid track link.',
      de: '{0} Eintrag ohne gültigen Titellink ausgelassen.',
      es: 'Se omitió {0} entrada sin un enlace válido a una pista.'
    },
    omittedMultiple: {
      en: 'Skipped {0} entries without valid track links.',
      de: '{0} Einträge ohne gültigen Titellink ausgelassen.',
      es: 'Se omitieron {0} entradas sin enlaces válidos a pistas.'
    }
  };

  function selectLanguage(preferences = []) {
    for (const tag of preferences) {
      const language = tag.toLowerCase().split('-')[0];
      if (language === 'en' || language === 'de' || language === 'es') return language;
    }
    return 'en';
  }

  function createTranslator(language) {
    return (key, ...args) => {
      if (!Object.hasOwn(messages, key)) return '';
      return (messages[key][language] || messages[key].en)
        .replace(/\{(\d+)\}/g, (placeholder, index) => args[index] ?? placeholder);
    };
  }

  function localizePage(document, language) {
    const t = createTranslator(language);
    document.documentElement.lang = language;
    for (const element of document.querySelectorAll('[data-i18n]')) {
      element.textContent = t(element.dataset.i18n);
    }
    for (const attribute of ['title', 'aria-label', 'placeholder']) {
      const marker = 'data-i18n-' + attribute;
      for (const element of document.querySelectorAll('[' + marker + ']')) {
        element.setAttribute(attribute, t(element.getAttribute(marker)));
      }
    }
    return t;
  }

  function formatWarnings(t, warnings) {
    return (warnings || []).map(({key, args = []}) => t(key, ...args)).filter(Boolean).join(' ');
  }

  const api = {messages, selectLanguage, createTranslator, localizePage, formatWarnings};
  if (typeof module !== 'undefined') module.exports = api;
  else root.CPI18n = api;
})(globalThis);
