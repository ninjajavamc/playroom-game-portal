# City Theft — Alpha 0.4

Eigenständiges Browser-Stadtspiel. Kein GTA-, Zelda- oder Dude-Theft-Wars-Port.

**Aktuelle Probeversion:** https://ninjajavamc.github.io/playroom-game-portal/?v=photo-4

## In diesem Versionsstand

**Neu in 0.4:** Fotografierte CC0-Materialien von Poly Haven ersetzen weitere prozedurale Platzhalter: Ziegel, Beton, Asphalt, Gehwege, Gras und Dächer. Farb-, Normal- und Rauheitskarten werden in metrischer Größe verwendet. Ein fotografierter HDR-Himmel liefert Hintergrund und Reflexionsbeleuchtung. Hoch: 1K-Texturen; Ausgewogen: auf 512 Pixel verkleinert; Niedrig: leichte Ersatzmaterialien. Die neuen Dateien laden beim ersten Start im Hintergrund. Das ist keine neue fotorealistische Gebäude- oder Figurenbibliothek – vereinfachte Geometrien bleiben teilweise erhalten.

Quellen, Künstler, Lizenz und Prüfsummen: `assets/polyhaven/manifest.json`, `assets/polyhaven/LICENSE.txt` und [Quellen & Lizenzen](credits.html). Reproduzierbarer Entwickler-Download: `node scripts/fetch-photo-assets.mjs` (nicht zum Spielen nötig).

- Eigenständiger Titelbildschirm: Spielen, echte Grafik-/Lautstärkeoptionen und Steuerung. Das frühere Fake-Spiele-Portal wurde entfernt.
- Materialbasierte Grafik mit gerichteten Schatten, fotografierten Oberflächen mit prozeduralen Fallbacks, Fensterrahmen und Innenraum-Andeutungen, HDR-Reflexionshimmel, Fahrzeuglack und niedrigerer, kollisionsgeprüfter Kamera. Schatten abhängig von Qualitätsstufe/Gerät.
- Detailliertes **Car Concept**-Modell für Startfahrzeug und Sportwagen. Es lädt im Hintergrund; einfache Modelle dienen als Fallback. Andere Fahrzeuge bleiben vereinfachte eigene Modelle. Quellen und Lizenz: [credits.html](credits.html).
- 818 × 818 Meter große Stadtinsel mit 256 Straßenblöcken, vier Parks, größeren Polizei-/Krankenhaus-/Feuerwehrgebäuden und Uhrturm. Eine geschwungene Küstenstraße ergänzt das Straßengitter.
- Ladenbeschriftungen an den echten Fassadenmaßen; räumliche Bänke und gemeinsam registrierte Kollisionskörper für kleine Gebäude, Stadtmöbel und Fahrzeuge.
- Spatial-Hash-Kollisionen mit Höhenprüfung, gedrehten Fahrzeug-Hitboxen, kleinen Bewegungsschritten gegen Durchtunneln und Rückwärtslösen aus bereits überlappenden Kontakten. Rampen sind begehbare Flächen mit soliden hohen Seiten.
- Verschiedene Fahrzeugtypen mit unterschiedlicher Höchstgeschwindigkeit/Beschleunigung. Acht geparkte und vier normale Verkehrsfahrzeuge plus drei Polizeistreifen. Weitere Autos sind kaufbar.
- Verkehr bremst vor Personen, anderen Fahrzeugen und roten/gelben Ampeln. Einsteigen nur bei ausreichend geringem Tempo. Beim Herauswerfen eines Fahrers wird eine Person ausgesetzt und die Polizei alarmiert.
- Rasen und reine Blechschäden lösen keine automatische Fahndung aus. Anfahren, Schlagen oder Beschießen von Personen dagegen schon.
- Zusammenhängende Aufprallkontakte verursachen keinen permanenten Dauerschaden. Der Fahrer wird nicht zusätzlich allein durch das Anfahren einer Person verletzt.
- Dellen am Fahrzeugmodell, Rauch, Totalschaden und nach **acht Sekunden** eine einmalige Explosion mit entfernungsabhängigem Umgebungsschaden. Zeit zum Aussteigen und Weglaufen. Pannenhilfe repariert vor einer Explosion bei fehlender Fahndung.
- Laternen können durch stärkere Aufpralle umkippen und bleiben als übersteigbares Hindernis liegen. Gebäude und die meisten Stadtmöbel bleiben statisch.
- Rampensprünge mit Schwerkraft, linearem Flugimpuls und Winkelgeschwindigkeit. W/S und A/D ermöglichen Drehungen in der Luft. Reifenlandungen ohne Landeschaden, schlechte Dach-/Seitenlandungen mit Schäden. Stuntgeld für größere saubere Sprünge und vollständige Drehungen. Kein vollständiger Starrkörper-/Reifensimulator.
- Laufen, Rennen, Springen sowie geglättete Grundanimationen mit Knie-/Ellbogengelenken. Schwimmbewegungen und Rückkehr ans Ufer.
- Polizei steigt aus, verfolgt zu Fuß und kann erst in unmittelbarer Nähe festnehmen. **Sechs Sekunden** Festnahme mit Fortschrittsanzeige am Rand. Bei höherer Fahndung schießen Beamte, wenn eine freie Sichtlinie besteht.
- Festnahme → Polizeiwache, bis zu $150 Strafe. Gesundheit null → Krankenhaus, bis zu $100 Behandlungskosten und volle Gesundheit. Kein negativer Kontostand.
- Polizeiaufträge wechseln zwischen Fundtasche, Medizintransport, Hafenpatrouille und Parkkontrolle, mit unterschiedlichen Zielen und Belohnungen. Fünf Kurierziele und Stuntbelohnungen. Dies sind kleine Aufgaben, keine vollständigen Story-Missionen.
- Waffenladen und Autohaus: funktionierende Kaufdialoge gegen erspieltes Geld. Munition, Schüsse und Treffer, Gesundheitswerte, gespeichertes Inventar. Keine blutigen Effekte. Kaufdialoge sind noch keine begehbaren Laden-Innenräume.
- Minikarte mit Nahbereichszoom, große Übersichtskarte mit nummerierten Orten, Auftragsziel und Vierteln.
- Screenshots per P oder Foto-Taste: PNG der Spielwelt mit Position und Versionskennung zur Fehlerbeschreibung.
- Synthetische Motor-, Sirenen-, Schritt-, Wasser-, Glas-, Schuss-, Aufprall- und Explosionsgeräusche. Browser kann erst nach einer Eingabe Ton freigeben. Lautstärkeoption und Stummschaltung möglich.
- iPad-/Tablet-Joystick mit analoger Laufgeschwindigkeit sowie Aktions-, Sprung-/Brems-, Drift- und Zieltasten. Emulierte Touch-Tests; echter iPad-/Safari-Hardwaretest steht aus.

## Steuerung

| Eingabe | Aktion |
| --- | --- |
| WASD / Pfeile | Laufen / Auto fahren / schwimmen |
| W doppelt antippen oder Shift halten | Rennen zu Fuß |
| Linksklick | Angreifen zu Fuß; Gas halten im Auto |
| Leertaste | Zu Fuß springen, im Auto bremsen; kein Auto-Sprungknopf |
| Shift im Auto | Handbremse / Drift |
| W/S und A/D in der Luft | Vorwärts-/Rückwärtsdrehung und Rollen |
| E | Bei langsamem Auto ein-/aussteigen |
| I | Interagieren, Auftrag, Laden, Krankenhaus |
| Q | Zielen |
| J | Angreifen / schießen |
| 1 / 2 | Gekaufte Waffe wählen; alternativ „Waffe wechseln“ |
| M | Große Stadtkarte mit Pause |
| P / Foto | Screenshot speichern |
| R | Aufrichten/zur freien Startposition; keine Reparatur und keine Fahndungslöschung |
| F | Pannenhilfe bei Stillstand und ohne Fahndung |
| Escape | Pause |

Im Wasser dreimal direkt auf die Autoscheibe drücken. Eine lange gehaltene Taste oder Wischbewegung malt keine Linien und zählt nicht mehrfach. Alternativ Enter. Danach zum Ufer schwimmen; Ausdauer beobachten.

## Noch offen / Grenzen

Die Stadt und Figuren sind weiterhin stilisiert, nicht fotorealistisch. Normale Autos und einige Modelle sind einfache eigene Geometrien. Fahrmodell, Fußgängerverhalten, KI, Waffen und Aufträge sind vereinfachte Systeme. Nicht alle Gebäude sind begehbar. Individuelle Innenräume, Brücken, Wetter-/Tag-Nacht-/Jahreszeitenwechsel und Multiplayer sind **noch nicht umgesetzt**. Kein Spielkonto, kein Online-Mehrspielerserver.

Geld, Kurierfortschritt, Inventar und Optionen speichern lokal. Position, Gesundheit und aktive Aufträge werden nicht über einen Seitenneustart hinweg gespeichert.

## Lokal starten

`Starten.bat` doppelklicken, dann http://localhost:3000 öffnen. Oder mit Node.js 20+:

```sh
npm start
```

Das Serverfenster offen lassen. `index.html` nicht direkt öffnen, da Module einen Webserver brauchen. Der lokale Server lauscht nur auf diesem Computer. Zum Spielen ist kein npm install nötig; Bibliotheken und Modelle liegen lokal. Nur optionale Google-Schriften verwenden Internet.

## Tests

```sh
npm test
npm install
npm run test:browser
```

Node-Tests prüfen unter anderem Rampen/Hitboxen, Fahrzeugkontakte, Rückwärtslösen, Springen, schadensfreie Reifenlandungen, Fahndung/Festnahme, Ampeln, Käufe und Speichern. Playwright verwendet installiertes Microsoft Edge für Spielstart, Grafikfehler, Modellladen, Screenshots, Aufträge, Polizei zu Fuß, Personentreffer, Läden, Glas-/Wasser-Escape und emulierte Touch-Steuerung. Die Tests verändern für gezielte Szenarien die Test-Szene; Produktionscode enthält dafür keine Cheat-API.

## Veröffentlichung und Quellen

`.github/workflows/pages.yml` liefert ausschließlich Spiel, Bibliotheken, Assets und Lizenzseite auf GitHub Pages aus. Kein Multiplayer-Backend. Ein Push auf `main` aktualisiert dieselbe öffentliche Adresse.

Car Concept: **Eric Chadwick / Darmstadt Graphics Group GmbH, 2024**, CC-BY-4.0, aus Khronos glTF Sample Assets, basierend auf einem CC0-Ausgangsmodell von Unity Fan. Anpassungen für Darstellung, Farbe, Maßstab und ausgeblendete Emblem-/Kennzeichen-Geometrie. Siehe [Quellen & Lizenzen](credits.html), `assets/car-concept/LICENSE.md` und `metadata.json`.

Poly Haven: ausgewählte Texturkarten und HDRI unter CC0-1.0; genaue Quellen und Urheber im mitgelieferten Manifest. Es werden keine Website-Galeriebilder, Logos oder Layouts kopiert.

Three.js r170 mit GLTFLoader, RGBELoader und BufferGeometryUtils: MIT, siehe `vendor/THREE-LICENSE.txt`. Lokale Importpfade wurden angepasst. Das Projekt ist nicht mit Rockstar Games, Nintendo, Mojang oder den Modellurhebern als Spielepartner verbunden.
