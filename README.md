# City Theft · PLAYROOM

Ein eigenständiges Stadt-Sandbox-Spiel im Browser. Eigener Name, eigene prozedurale Stadt, eigene Modelle und eigenes SVG-Titelbild. Kein GTA- oder Zelda-Port, keine Originalkarte und keine fremden Spielassets.

**Spielen:** https://ninjajavamc.github.io/playroom-game-portal/

## Lokal starten

`Starten.bat` doppelklicken und http://localhost:3000 öffnen. Oder mit Node.js 20+:

```sh
npm start
```

Das Serverfenster offen lassen. `index.html` nicht direkt öffnen, da ES-Module einen Webserver brauchen. Der lokale Server lauscht nur auf diesem Computer. Zum Spielen ist kein npm install nötig; Three.js liegt unter `vendor/`. Nur die optionalen Google-Schriften benötigen Internet.

## Aktueller Stand

- 626 × 626 Meter große Stadtinsel mit 144 Straßenblöcken, vier Parks und 560 Gebäuden plus Uhrturm; über dreimal die bisherige Landfläche.
- Unterschiedliche Gebäudehöhen, Fassadentexturen, Schaufenster, Vordächer, Bänke, Bäume und Zebrastreifen.
- Altstadt im Südwesten: Satteldächer, Dachgauben, Schornsteine, Fachwerkdetails, Rundbogentüren und ein Uhrturm. Andere Gebäude besitzen räumliche Balkone und Eingangsstufen.
- Acht geparkte Autos und vier auf einer äußeren Straßenrunde fahrende Autos. Autos haben abgerundete Karosserien, Felgen, Spiegel, Stoßfänger, Türdetails und rotierende Räder.
- Arcade-Fahrmodell mit geglätteter, geschwindigkeitsabhängiger Lenkung, Radstand, Bremsen, Rückwärtsfahrt und Karosserieneigung. Kein realistischer Fahrzeug-/Reifensimulator.
- Unfälle beschädigen und verformen Fahrzeuge, reduzieren die Höchstgeschwindigkeit und erzeugen bei schweren Schäden Rauch. Fahrzeuge können einen Totalschaden bekommen.
- Drei Polizeistreifen mit Straßen-Navigation, Fahndung, Flucht und Festnahme.
- Festnahme: Überführung zur Polizeiwache und bis zu $150 Strafe. Gesundheit null: Versorgung am Krankenhaus, bis zu $100 Behandlungskosten, danach weiter spielbar. Kein negativer Kontostand.
- 48 gehende und auf Gefahren reagierende Fußgänger.
- Drei Sprungrampen ohne die früheren auffälligen Rampenschilder.
- Wasser-Escape: sinkendes Auto, direkte Glas-Interaktion ohne Einschlagen-Knopf, Risse, gezeichnete Wischspuren und Splitteranimation. Danach schwimmen und ans Ufer zurückkehren.
- Ausdauer beim Schwimmen: bei Erschöpfung sinkt die Gesundheit. Am Krankenhaus lässt sich die Gesundheit mit I auffüllen.
- Große Stadtkarte mit benannten Vierteln, Polizei, Krankenhaus, Werkstatt und Auftragsziel.
- Polizeiauftrag: an der Wache starten, Fundtasche am Rathaus abholen und zur Wache bringen. An jedem Ziel I drücken. Belohnung: $600. Die Wache autorisiert dafür das erste Auto. Eine kurze Wartezeit verhindert doppelte sofortige Auszahlungen. Neue Straftaten brechen den laufenden Polizeiauftrag ab.
- Fünf wiederholbare Kurierziele mit je $250 Belohnung. Geld und abgeschlossene Kurieraufträge werden gespeichert, sofern Browser-Speicher verfügbar ist.
- Touch-Tasten für Tablet/iPad. Echter Safari-/iPad-Hardwaretest steht noch aus.

## Steuerung

| Eingabe | Aktion |
| --- | --- |
| Linke Maustaste auf der Spielwelt halten / W / ▲ | Vorwärtslaufen, fahren oder schwimmen |
| S / ▼ | Rückwärts |
| A / D oder ◀ / ▶ | Drehen / lenken |
| E / Ein-Aus | Bei einem nahen Auto ein-/aussteigen, nicht bei hohem Tempo oder im Sprung |
| I / Interagieren | Polizeiauftrag annehmen, Fundtasche aufnehmen, Auftrag abgeben, Krankenhaus nutzen |
| M / Karte | Große Stadtkarte, Spiel pausiert währenddessen |
| Leertaste / Bremse | Bremsen |
| F / Pannenhilfe | Bei Stillstand und ohne Fahndung zur Werkstatt versetzen und reparieren |
| R | Zur Startstraße versetzen; repariert nicht und löscht keine Fahndung |
| Escape / Pause | Pause |

Im Wasser direkt dreimal auf die Autoscheibe tippen oder drei deutliche Wischbewegungen darauf machen. Alternativ ist das Glas per Tastatur mit Enter bedienbar. Danach mit den normalen Bewegungstasten ans Ufer schwimmen.

Autodiebstahl, gefährliche Fahrzeugkollisionen, Anfahren von Personen und anhaltendes Rasen erhöhen die Fahndung. Abstand halten und außer Reichweite bleiben, um die Fahndung abzubauen.

## Grenzen der Alpha

Die Stadt und Physik sind weiterhin stilisiert, nicht fotorealistisch. Gebäude haben keine begehbaren Innenräume. Verkehr folgt einer einfachen Runde, Polizeirouten einem Straßengitter. Fußgänger haben keine komplexe Tagesplanung. Keine Waffen, keine vollständige Lebenssimulation und kein Multiplayer. Block Worlds und weitere Karten im Portal sind nur Ankündigungen, keine spielbaren Apps. Position, Gesundheit und laufende Polizeiaufträge werden nicht über einen Seitenneustart hinweg gespeichert.

## Tests

```sh
npm test
npm install
npm run test:browser
```

Unit-Tests prüfen Kollisionen, Fahndung, Fahrphysik, Rampen, Schäden, Auftragsauszahlung, Speicher und Krankenhaus-/Polizei-Neustarts. Playwright verwendet installiertes Microsoft Edge und prüft das Spiel einschließlich vollständigem Polizeiauftrag, Karte, Wasser-Escape, Maus-Halten, Festnahme und emuliertem iPad-Touch. Echte iPad-Hardware ist nicht getestet.

## Veröffentlichung

`.github/workflows/pages.yml` veröffentlicht auf GitHub Pages nur Spieldateien und lokale Assets. Ein Push auf `main` aktualisiert dieselbe öffentliche Adresse. GitHub Pages ist Website-Hosting, kein Multiplayer-Server.

Three.js r170: MIT-Lizenz, siehe `vendor/THREE-LICENSE.txt`. Das Projekt ist nicht mit Rockstar Games, Nintendo oder Mojang verbunden.
