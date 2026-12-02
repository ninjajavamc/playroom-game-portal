# PLAYROOM

Lokales Spieleportal mit einem eigenständigen GTA-III-inspirierten Low-Poly-Prototyp. Kein GTA-III-Port; die Spielwelt verwendet keine Original-Spielmodelle oder -texturen. Das Menü zeigt zur Titelkennzeichnung das GTA-III-Boxcover (Quell- und Rechtehinweis siehe unten).

## Starten

Unter Windows `Starten.bat` doppelklicken, anschließend **http://localhost:3000** öffnen. Das Konsolenfenster muss offen bleiben.

Alternativ mit Node.js 20 oder neuer:

```sh
npm start
```

Nicht `index.html` direkt öffnen: JavaScript-Module benötigen den lokalen Webserver. Der Server lauscht nur auf diesem Computer, nicht öffentlich im Internet. Für das Spielen ist kein npm install nötig; Three.js liegt lokal unter `vendor/`. Die optionalen Google-Schriftarten benötigen Internet, ansonsten werden Ersatzschriften verwendet.

## Bereits spielbar

- Frei begehbare 3D-Stadt mit Gebäudekollisionen, Park und Ufer
- Vier Autos zum Ein-/Aussteigen und Fahren, Crash-Schäden, verformte Karosserie, Rauch und Totalschaden
- Drei Polizeistreifen mit Straßen-Navigation, Blaulicht, bis zu drei Fahndungssternen, Flucht und Festnahme
- 48 Fußgänger, die herumgehen, vor Autos weglaufen und nach Zusammenstößen wieder aufstehen
- Drei Rampen mit Sprungphysik und Landeschäden
- Wasser: sinkendes Auto, Scheibe mit Rissen und Splitteranimation, dreimal antippen zum Aussteigen, animiertes Schwimmen und Rückkehr ans Ufer
- Kostenlose Pannenhilfe mit F, solange keine Fahndung läuft
- Fünf Kurierziele in wiederholbaren Runden
- Minikarte, Geschwindigkeitsanzeige und Pause
- Große Touch-Tasten für Tablet/iPad und kleine Bildschirme; echter Safari-/iPad-Hardwaretest steht noch aus
- Belohnungen und Auftragsfortschritt werden lokal gespeichert, sofern Browser-Speicher verfügbar ist. Die Position wird nicht über einen Seitenneustart hinweg gespeichert.

Linke Maustaste auf der 3D-Spielwelt gedrückt halten: vorwärtslaufen, fahren oder schwimmen; loslassen stoppt den Vorwärts-Input. Alternativ W / S oder Pfeile hoch / runter: vorwärts und rückwärts. A / D oder Pfeile links / rechts: drehen bzw. lenken. E: bei einem Auto ein-/aussteigen. Leertaste: bremsen. R: Position zur Startstraße zurücksetzen (repariert nicht und entfernt keine Fahndung). F: Pannenhilfe zur blauen Werkstatt, bei Stillstand und ohne Fahndung. Escape: Pause. Auf dem iPad ▲ halten und mit ◀ / ▶ lenken. Im Wasser dreimal auf „Scheibe einschlagen“ tippen, dann zum Ufer schwimmen.

## Noch nicht enthalten

Minecraft-inspirierte Blockwelt, Multiplayer, Minecraft-Java-Serverkompatibilität und weitere GTA-inspirierte Spiele. Die entsprechenden Karten im Menü sind nur Ankündigungen, keine spielbaren Apps. Als nächster Schritt ist zuerst die Blockwelt vorgesehen. Minecraft-Java-Server erfordern eine gesonderte Protokoll-/Proxy-Anbindung und ggf. offizielle Anmeldung; eine Blockwelt allein ist kein kompatibler Java-Client.

Der Stadt-Prototyp enthält noch keinen normalen Autoverkehr, keine Waffen und keine Originalmissionen. „GTA 3“ ist der gewünschte Anzeigename mit sichtbarem Hinweis „Inoffizieller Prototyp“, kein Versprechen eines vollständigen GTA-3-Remakes. Auch Dude Theft Wars wird nicht kopiert. Physik, Polizei und Figuren sind vereinfachte eigene Systeme; es gibt keine Originalkarte oder Original-Spielassets in der 3D-Welt.

## Tests

```sh
npm test
npm install
npm run test:browser
```

Browser-Tests verwenden installiertes Microsoft Edge über Playwright. Sie prüfen Start, Ein-/Aussteigen, Fahren, Fahndungsanzeige, Pause, Rückkehr zur Bibliothek, Maus-Halten, Rampensprung, Glas-Escape, Schwimmen und emulierte iPad-Touch-Eingaben. Reale iPad-Hardware wurde nicht getestet. `playwright.config.js` lässt sich für andere Browser anpassen.

## GitHub Pages

Der Workflow `.github/workflows/pages.yml` veröffentlicht ausschließlich die statischen Spieldateien (keine Tests, node_modules oder lokalen Serverdateien). GitHub Pages in den Repository-Einstellungen auf „GitHub Actions“ setzen; ein Push auf `main` oder ein manueller Workflow-Start baut die Website. GitHub Pages ist Website-Hosting, kein Multiplayer-Server.

## Titelbild

`assets/gta3-cover.jpg`: Grand Theft Auto III, Original-Boxcover. © Rockstar Games / Take-Two Interactive. Quelle: https://en.wikipedia.org/wiki/File:GTA3boxcover.jpg (Datei: https://upload.wikimedia.org/wikipedia/en/b/be/GTA3boxcover.jpg). Das Cover ist nicht frei lizenziert; der Rechtehinweis stellt keine Nutzungserlaubnis dar. Es wird nur zur Kennzeichnung der Titelreferenz im Menü gezeigt und ist nicht Bestandteil der selbst erstellten Spielgrafik. Das Projekt ist kein offizielles Rockstar-Spiel.

Three.js r170: MIT-Lizenz, siehe `vendor/THREE-LICENSE.txt`. Rockstar Games und Mojang sind nicht an diesem Projekt beteiligt.
