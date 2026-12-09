# City Theft — Alpha 0.11

Eigenständiges Browser-Stadtspiel. Kein GTA-, Zelda- oder Dude-Theft-Wars-Port.

**Aktuelle Stadtversion:** https://ninjajavamc.github.io/playroom-game-portal/?v=tunnel-11&map=1

## In diesem Versionsstand

**Neu in 0.11 – Steuerung und echte Tunneldurchfahrt:** A/D und Pfeiltasten waren in der neuen Stadt relativ zur +Z-Kamera gespiegelt. Die seitliche Lauf-/Übersichtsbewegung und die Autolenkung sind jetzt korrekt zugeordnet. Regressionen prüfen die tatsächliche Three.js-Kameraprojektion bei vier Blickrichtungen sowie echte Tastatureingaben im Browser. Die bisherige Stadt hatte bereits eine andere, korrekte Lenkvorzeichen-Konvention und bleibt unverändert.

Die Bewegung kollidiert in der neuen Stadt jetzt gegen die **echte 3D-Modellgeometrie**, beschleunigt durch lokal mitgeliefertes three-mesh-bvh (MIT). Keine durchgezogenen 2D-Kollisionswände in Tunnelöffnungen; unterirdische Straßen werden nicht mehr bei y < −0,4 m abgeschnitten. Bodenproben folgen der aktuellen Höhenebene, die menschliche Kapsel und das geneigte Fahrzeugvolumen prüfen echte Wände und Decken. Die Kamera wird vor Tunnelwänden/-decken abgefangen statt durch den Hügel zu schauen. Rückkehr zu Fuß beim Aussteigen benutzt dieselbe echte Fahrbahnhöhe. Wasser zählt nicht als begehbare Straße. Die Rasterkarte bleibt für die vorhandene Navigation bestehen; die Navigation kann unterirdische Verbindungen deshalb weiterhin vorsichtig umfahren.

Der automatische Originalmap-Test findet unterirdische Asphaltflächen bis etwa −11 m und prüft das tatsächliche Car-Concept-Volumen durch **beide Portale** des rund 330 m langen Tunnels bei x ≈ 505 m. Die Ausgänge müssen wieder oberirdische Fahrbahn und freie Höhe haben – kein Teleportieren zwischen Portalen. Zusätzliche synthetische Tunneltests prüfen die Kamera und zu hohe Fahrzeuge.

Plausiblere Arcade-Fahrdynamik: geglättete Lenkräder, begrenzte Querbeschleunigung, lineare statt schlagartig exponentielle Bremsung, Verzögerung vor dem Richtungswechsel und mildere Karosserieneigung. Kein vollständiger Reifen-/Fahrwerks- oder Starrkörpersimulator. Rasen allein löst weiterhin keine Fahndung aus; Systeme der bisherigen Stadt werden dadurch nicht umgeschrieben.

**Neu in 0.10 – zusammenhängende Figur und ruhigere Gestaltung:** Die Spielerfigur verwendet jetzt ein vollständiges geriggtes CC0-Modell aus der kostenlosen Quaternius-Standardversion statt eines fremden Kopfes auf dem alten prozeduralen Körper. Eigene einfache Materialbereiche, Haargeometrie und prozedurale Gelenkbewegungen; weiterhin stilisiert, keine fotorealistische Straßenkleidung. Die ursprüngliche Topologie/Skin-Gewichte bleiben erhalten; saubere Kleidungsgrenzen werden mit interpolierten Rig-Gewichten abgeleitet. Standardhöhe 1,82 m. NPCs behalten vorerst ihre bisherigen Körper.

Die neue Stadt startet in der Außenansicht. **V / Kamera** wechselt zwischen Außen- und Egoansicht. **Figur** im Hauptmenü oder im Spiel lädt eine eigene geriggte, eingebettete **GLB bis 12 MB**. Datei, Texturen und Modell bleiben in IndexedDB dieses Browsers, ohne Upload oder Cloud-Synchronisation. Auf anderen Geräten muss die Datei erneut gewählt werden. Externe Ressourcenadressen werden beim Import abgewiesen. Unterstützte Gelenknamen umfassen Quaternius-, Mixamo- und die geprüfte persönliche GTA-Konvertierung. Keine Behauptung, beliebige Rigs automatisch korrekt zu retargeten.

Das vom Nutzer gelieferte Claude-FBX wurde technisch lokal repariert: Die Armature hing unter dem von ihr deformierten Mesh und bildete beim Import einen Zyklus. Orientierung, Maßstab und eine falsche Transparenz wurden korrigiert; eine persönliche GLB liegt außerhalb der Veröffentlichung. Diese Datei wird NICHT ins Repository oder Pages kopiert. Ein Download allein ersetzt keine Rechteklärung zur öffentlichen Veröffentlichung von Rockstars Originalfigur. Die öffentliche Standardfigur bleibt die CC0-Ableitung.

Weniger Platzhalter-Anmutung: kompakter HUD, kleinere und nur nah sichtbare Beschriftungen mit Tiefenprüfung, unaufdringlichere Zielmarkierungen, detailliertere Paketfächer/Werkzeugschubladen/Erste-Hilfe-Station und eine Bank aus einzelnen Leisten mit Metallstützen statt großer Klötze. Hinweise blenden nach kurzer Zeit aus. Die ursprüngliche Map bleibt teilweise niedrig aufgelöst; dieser Schritt ist keine komplette künstlerische Überarbeitung aller Gebäude.

**Neu in 0.9 – spielbarer Kern auf deiner Map:** Der bisherige Maßstabsfehler ist korrigiert: Das zum Export auf 880 m verkleinerte Modell wird zur Laufzeit wieder auf seine ursprünglichen Metermaße gebracht, etwa **1675 × 2522 m**. Das Auto bleibt **4,6 m** lang; die Augenhöhe beim Laufen beträgt 1,7 m. Gebäude und Straßen werden nicht mehr mit lebensgroßen Autos in einer zu kleinen Modellstadt gemischt. Der veränderte Maßstab benötigt keinen neuen 59-MB-Modellexport.

Die neue Stadt startet jetzt im freien Spiel statt in einer reinen Übersicht. Drei wiederholbare Kurierlieferungen mit Belohnungen, gespeichertes Geld/Lieferzähler, Leben, Fahrzeugschäden, Minikarte und blaue Straßenrouten. Die Routen werden aus dem Asphalt der importierten Map berechnet, mit passierbaren Verbindungen und Höhenprüfung – nicht aus dem alten Straßengitter. Vorsichtige 0,75-m-Boden-/Wand-Rasterung, Fahrzeug-Fußabdruck anhand sichtbarer Länge und Breite statt einer viel zu breiten Kugel, kleine Bewegungsschritte und Unterstützung zweier übereinanderliegender Fahrbahnhöhen. Noch kein vollständiges Dreiecks-/Mehrstockwerks-Physiksystem.

**I / Benutzen** an farbigen Markierungen: Kurierdepot für Aufträge, Werkstatt für Reparatur ($35) und Abschleppen ($20), Erste Hilfe für Behandlung ($20), Parkbank zum Sitzen/Ausruhen mit langsamer Gesundheitsregeneration. Diese Orte sind eigens ergänzte Außen-Servicepunkte, keine behaupteten Innenräume der Originalgebäude. Lieferpunkte ohne aktiven Auftrag und andere Fassaden sind ausdrücklich nicht benutzbar. Die kleine Karte zeigt die wirklichen Straßen und Servicepunkte. Pause per Escape, kein Zurücksetzen des Geldes durch Pausieren. R setzt zur Startstraße zurück und erhält Fahrzeugschaden.

Stärkere Aufpralle beschädigen das Auto (Kontakt-Cooldown statt Dauer-DPS), schwere Aufpralle können Gesundheit kosten. Totalschaden wird nach acht Sekunden zum explodierten, matten schwarzen Wrack; Aussteigen ist nötig. Eine bezahlte Werkstatt-Reparatur kann es zurücksetzen. Aussteigen bei hohem Tempo und durch blockierte Seiten wird verhindert. Reifen drehen und lenken sichtbar. Gameplay/Wirtschaft sind getrennt von den Speicherständen der bisherigen Stadt.

**Weiter offen in dieser Stadt:** Verkehr und Polizeiverfolgung, Waffen/Kampf, begehbare Gebäude und Laden-Innenräume, eigene freie Karten-Wegpunkte, vollständige Stunts und Schwimmen, das Labor und ein neuer kompletter Charakter. Die bisherigen umfangreicheren Systeme bleiben unter „Spielen / bisherige Stadt“ erhalten. Deshalb ist 0.9 ein spielbarer Free-Roam-/Kurierkern, noch keine vollständige Übertragung aller alten Spielsysteme. Touch-Bedienung wird emuliert getestet; echter iPad-/Safari-Test steht aus.

**Neu in 0.8 – echte importierte City Map:** Im Hauptmenü öffnet **„Deine neue Map testen“** jetzt tatsächlich die vom Nutzer heruntergeladene City Map von Pasha. Die Originalstadt wurde aus Collada nach glTF konvertiert: 1.106.452 Dreiecke, 142 Materialbatches, längste Kante etwa 880 m. Eine falsche Höhenbasis der Quelle wurde auf die Straßenhöhe korrigiert. HDR-Licht, Schatten, fotografierte Asphalt-/Gras-/Ziegeloberflächen und reflektierendes Glas verbessern die Darstellung. Die ursprünglichen Fassadentexturen sind teilweise niedrig aufgelöst; das ist keine Zusage fotorealistischer Architektur. Erster Besuch der neuen Map: ungefähr 70–80 MB einschließlich Foto-/Automodellressourcen. Möglichst WLAN verwenden.

Die neue Map ist ein **separater Lauf-/Fahrtest**, noch kein vollständiger Ersatz der bisherigen Spielwelt. Übersicht mit WASD, Rechtsziehen und Mausrad; „Straßenhöhe“ für einen einfachen Ego-Laufmodus. **E** am Car-Concept-Testauto steigt ein/aus, WASD fährt, Leertaste bremst. Eine einmalig vorberechnete Boden-/Wand-Rasterung vermeidet Millionen Dreieckstests pro Frame; konservative Kreis-Fahrzeugkollision, vereinfachte Höhen, keine vollständigen Innenräume, kein Schwimmen oder Sprung-/Schadenssystem in diesem Testgebiet. Aufträge, Polizei, Inventar und das bisherige vollständige Spiel bleiben unter „Spielen“ in der alten Stadt. Keine echte iPad-Hardwareprüfung und keine feste FPS-Zusage.

Das originale **Ramp Car von overheat** ist außerdem als kostenloses fahrbares Modell an der Jump Area der bisherigen Stadt eingefügt, neben dem Sportwagen. Seine Fahrzeugrampe hebt andere Autos noch nicht an. Auf Hoch/Ausgewogen nutzen eigene Limousinen/Kompakt-/Sportwagen wieder Car Concept als bessere Darstellungsreferenz. Nicht alle Transporter, SUVs und Verkehrsmodelle sind dadurch schon realistisch ersetzt.

Quellen, Bearbeitungen und CC-BY-4.0-Lizenzen: `assets/sketchfab/LICENSE.md`, SHA-256-Manifest: `assets/sketchfab/manifest.json`. Build: `scripts/build-city-map.mjs` erwartet die offiziell extrahierte Collada-Quelle und die r170-Three.js-Build-Hilfsdateien im TEMP-Verzeichnis; `scripts/build-ramp-car.py` läuft mit dem vorhandenen Blender, Hintergrundmodus und abgeschalteter Skriptautomatik. Originalarchive bleiben außerhalb des Repositories.

Weiter offen: Optimierung/Einbau des 845-MB-Labors (Pinterest-UI ausschließen), Claude-Rechteklärung/geeigneter kompletter Charakter, Festnahme-/Rettungswagen-Zwischenszenen und Übertragung der Spielsysteme auf die neue Stadt. Private lokale Modellversuche unter `assets/local-only/` werden weder eingecheckt noch über Pages ausgeliefert.

**Neu in 0.7:** Kreuzungen werden vor der Einfahrt reserviert; bei blockierter Ausfahrt wird vor der Kreuzung gewartet. Größerer Abstand zwischen Autos, gemeinsame Kreuzungsfreigabe für Streifen und Verkehr und eine korrigierte Polizeibremse: Autos hinter einer Streife halten sie nicht mehr dauerhaft fest. Eine 150-Sekunden-Kreuzungssimulation prüft dauerhafte Blockaden. Normale kurze Ampelstaus bleiben möglich.

Kenney Car Kit 3.1 (CC0) liefert unterschiedliche Formen für Limousine, Kompaktwagen, Transporter, SUV und auf Tablets Sportlimousine. Hochwertige Sportwagen verwenden weiter Car Concept. Alle normalen Fahrzeugtypen werden bei Hoch/Ausgewogen im Hintergrund ersetzt, mit eigenen Farben und drehenden/lenkenden Rädern. Das sind bewusst teilweise stilisierte Modelle, keine Zusage fotorealistischer Autos. Ein aus der kostenlosen CC0-Standardversion von Quaternius Universal Base Characters abgeleitetes, texturiertes Gesicht ersetzt die primitive Kopfform im Nahbereich. Kleidung, Körper und Haare bleiben vereinfachte eigene Geometrien. Niedrige Grafik behält die leichten Ersatzmodelle. Quellen und SHA-256-Dateiliste: `assets/model-sources.json`.

Im Westen liegen runde Geländewellen: langsam folgen Autos dem Boden, bei genügend Tempo heben sie durch die Kuppenkrümmung kurz ab und federn auf den Reifen zurück. `/hills` setzt das Navi zur Hügelstrecke (lokale Entwickler werden dorthin versetzt); ein kostenloser SUV steht bereit. Die große Jump Area bleibt zusätzlich erhalten. Nah sichtbare Fenster erhalten begrenzte 3D-Rahmen und die Rampen fotografierte Fahrflächen, andere Seitenmaterialien und Randmarkierungen.

Die Lebensanzeige ist größer und hat einen eigenen Balken. Faustschläge wählen ein erreichbares Ziel in Blickrichtung der Kamera, drehen die Figur dazu und prüfen die Sichtlinie; Wände sollen Treffer verhindern. Die Schlagbewegung wird animiert statt nur statisch gehalten. Ein indeterminierter Ladebildschirm mit Spielwelt-Hintergrund überbrückt den initialen Modul-/Szenenaufbau; Modelle und Fotos laden weiterhin im Hintergrund.

Noch nicht Teil von 0.7: Rettungswagen-/Festnahme-Zwischenszenen, begehbare Laden-Innenräume, Kassenraub, Professor-Labor, fliegendes Laborauto oder bewegliche Rampen-Anhänger. Die verlinkten Sketchfab-Modelle sind nicht heimlich aus Viewern übernommen. Für freigegebene Downloads sind die Originaldateien und ihre Lizenzunterlagen erforderlich.

**Neu in 0.6:** Die Insel ist jetzt **1202 × 1202 m** groß (mehr als doppelte Landfläche). Die bisherige Stadt bleibt erhalten; außen kommen fotografierte Wiesen, weitere Bäume, Blattkronen statt Kugelkronen und Uferschaum hinzu. Östlich liegt eine freie **Jump Area** mit 1000-m-Streifen, rund 250 m Anfahrt, einer 18 m hohen und 18 m breiten Rampe sowie reichlich freier Landefläche. Ein kostenloser Sportwagen steht am Start. Bei Höchsttempo sind im Test über 200 m Flug möglich, ohne das Wasser oder Gebäude zu treffen. Gas halten erzwingt keinen Salto mehr; für bewusste Pitch-Steuerung W zuerst loslassen und neu drücken.

Rampeneinfahrt bei voller Geschwindigkeit wird auch bei längeren Frames kontinuierlich geprüft und verursacht keinen falschen Crash. Autos fahren über niedrige Bordsteine und berücksichtigen die komplette Aufstandsfläche beim Herunterfahren. Explodierte Fahrzeuge erhalten matte, rußige Materialien auch für Glas, Chrom und Lampen und bleiben fahruntüchtige Wracks; normale Pannenhilfe belebt sie nicht wieder. Der Entwickler-Reparaturknopf darf sie für Tests zurücksetzen.

Menschen haben überarbeitete Proportionen, geformte Oberkörper, kleinere Köpfe mit Gesichtszügen, Hals, Hände/Daumen, Kleidung mit Gewebestruktur und unterschiedliche Haut-/Haarfarben. Weiterhin eigene vereinfachte Figuren, keine fotorealistischen Personenmodelle. Fußgänger fallen erst bis zum Wasser und wechseln dann ins Schwimmen. Linke Maustaste hält nun auch beim Schwimmen den Vortrieb. Am Ufer wird die korrekte Standhöhe sofort wiederhergestellt.

**B** öffnet das Waffeninventar; gekaufte Waffen, Munition und Ausrüsten/Entwaffnen sind sichtbar. **T / Enter** oder Chat-Taste öffnet einen ausschließlich lokalen Befehlschat: `/dev`, `/developer` oder `dev` öffnet auf Loopback-Servern das Entwickler-Handy; öffentlich wird der Befehl mit Erklärung abgelehnt. `/jump` setzt ein Navi-Ziel zur Jump Area und versetzt lokale Entwickler direkt dorthin. `/map`, `/inventory`, `/help` ergänzen die Bedienung. Kein Mehrspielerchat.

Die iPad-Autolenkung hat eine ruhige Mittelzone, nichtlinearen Analogverlauf und mit höherem Tempo geringeren Ausschlag. Drehen zu Fuß ist begrenzt statt abrupt. Das reduziert Übersteuern, ist aber keine Zusage höherer Bildrate auf echter Hardware.

**Neu in 0.5:** Maus-Orbitkamera (rechte Taste, Mausrad; rechts wischen auf Tablets), Höhen-/Fenster-/OBB-Kamerakollisionen, Fußabdruck-basierter Stufenausgleich und Landen auf festen Oberseiten. Nachgestellte Bürgersteig-, Eingangsstufen- und Bankfehler sind korrigiert; Kopfkollisionen und Schuhsohlen werden berücksichtigt. Die km/h-Anzeige misst die tatsächliche Bewegung und zeigt Rennen schneller als Gehen. Rampenseiten lassen keine niedrige Seiteneinfahrt mehr zu.

Mehr geparkte Fahrzeuge, 20 normale Verkehrsfahrzeuge, weniger Ampeln ohne Küsten-Ampelwald. Das kostenlose Startauto gehört dem Spieler. Bei Fahrer-Herauswerfen gibt es fünf Sekunden Dispatch-Verzögerung; schwere Angriffe alarmieren die Polizei sofort. Verfolgungsfahrzeuge fahren etwas langsamer. Fallback-Lampen und Stoßfänger folgen der eingedrückten Karosserie. Harte Reifenlandungen erzeugen einen kurzen Abpraller ohne Zusatzschaden oder doppeltes Stuntgeld. Explosionen zeigen Feuer, Rauch, Lichtblitz und Druckring; Nachbarautos erhalten einmaligen Abstandsschaden, auch am Rand des Radius.

Die große Karte zeigt Gebäudegrundrisse, Zoom und anklickbare violette Ziele. Blaue Straßenroute, Richtungspfeil und Restweg führen zum Ziel. Einfache Straßengitter-Navigation, keine vollständige dynamische GPS-/Verkehrsplanung.

**Nur lokale Testversion:** Entwickler-Handy per F2, Fahrzeugkatalog, Flug/No-Clip bis 100 m/s, Unverwundbarkeit, Karten-Teleport, Geld, Reparatur und Explosionstest. Siehe unten. Kein abgesicherter Online-Owner-Login.

**Neu in 0.4:** Fotografierte CC0-Materialien von Poly Haven ersetzen weitere prozedurale Platzhalter: Ziegel, Beton, Asphalt, Gehwege, Gras und Dächer. Farb-, Normal- und Rauheitskarten werden in metrischer Größe verwendet. Ein fotografierter HDR-Himmel liefert Hintergrund und Reflexionsbeleuchtung. Hoch: 1K-Texturen; Ausgewogen: auf 512 Pixel verkleinert; Niedrig: leichte Ersatzmaterialien. Die neuen Dateien laden beim ersten Start im Hintergrund. Das ist keine neue fotorealistische Gebäude- oder Figurenbibliothek – vereinfachte Geometrien bleiben teilweise erhalten.

Quellen, Künstler, Lizenz und Prüfsummen: `assets/polyhaven/manifest.json`, `assets/polyhaven/LICENSE.txt` und [Quellen & Lizenzen](credits.html). Reproduzierbarer Entwickler-Download: `node scripts/fetch-photo-assets.mjs` (nicht zum Spielen nötig).

- Eigenständiger Titelbildschirm: Spielen, echte Grafik-/Lautstärkeoptionen und Steuerung. Das frühere Fake-Spiele-Portal wurde entfernt.
- Materialbasierte Grafik mit gerichteten Schatten, fotografierten Oberflächen mit prozeduralen Fallbacks, Fensterrahmen und Innenraum-Andeutungen, HDR-Reflexionshimmel, Fahrzeuglack und niedrigerer, kollisionsgeprüfter Kamera. Schatten abhängig von Qualitätsstufe/Gerät.
- Verschiedene CC0-Karosseriemodelle von Kenney; **Car Concept** für Sportwagen auf hoher Grafikstufe. Modellladen im Hintergrund mit einfachen Fallbacks. Quellen und Lizenz: [credits.html](credits.html).
- 1202 × 1202 Meter große Insel mit ursprünglicher Innenstadt, äußeren Wiesen und Jump Area; Stadtbereich mit 256 Straßenblöcken, vier Parks, größeren Polizei-/Krankenhaus-/Feuerwehrgebäuden und Uhrturm. Eine geschwungene Küstenstraße ergänzt das Straßengitter.
- Ladenbeschriftungen an den echten Fassadenmaßen; räumliche Bänke und gemeinsam registrierte Kollisionskörper für kleine Gebäude, Stadtmöbel und Fahrzeuge.
- Spatial-Hash-Kollisionen mit Höhenprüfung, gedrehten Fahrzeug-Hitboxen, kleinen Bewegungsschritten gegen Durchtunneln und Rückwärtslösen aus bereits überlappenden Kontakten. Rampen sind begehbare Flächen mit soliden hohen Seiten.
- Verschiedene Fahrzeugtypen mit unterschiedlicher Höchstgeschwindigkeit/Beschleunigung. Zusätzliche Bordstein-Parkplätze über das Straßengitter verteilt, 20 normale Verkehrsfahrzeuge plus drei Polizeistreifen. Weitere Autos sind kaufbar.
- Verkehr bremst vor Personen, anderen Fahrzeugen und roten/gelben Ampeln. Einsteigen nur bei ausreichend geringem Tempo. Beim Herauswerfen eines Fahrers wird eine Person ausgesetzt und die Polizei alarmiert.
- Rasen und reine Blechschäden lösen keine automatische Fahndung aus. Anfahren, Schlagen oder Beschießen von Personen dagegen schon.
- Zusammenhängende Aufprallkontakte verursachen keinen permanenten Dauerschaden. Der Fahrer wird nicht zusätzlich allein durch das Anfahren einer Person verletzt.
- Dellen am Fahrzeugmodell, Rauch, Totalschaden und nach **acht Sekunden** eine einmalige Explosion mit entfernungsabhängigem Umgebungsschaden. Zeit zum Aussteigen und Weglaufen. Pannenhilfe repariert vor einer Explosion bei fehlender Fahndung.
- Laternen können durch stärkere Aufpralle umkippen und bleiben als übersteigbares Hindernis liegen. Gebäude und die meisten Stadtmöbel bleiben statisch.
- Rampensprünge mit Schwerkraft, linearem Flugimpuls und Winkelgeschwindigkeit. W/S und A/D ermöglichen Drehungen in der Luft. Reifenlandungen ohne Landeschaden und mit kurzem Abpraller bei höherem Aufpralltempo; schlechte Dach-/Seitenlandungen mit Schäden. Stuntgeld für größere saubere Sprünge und vollständige Drehungen. Kein vollständiger Starrkörper-/Reifensimulator.
- Laufen, Rennen, Springen sowie geglättete Grundanimationen mit Knie-/Ellbogengelenken. Schwimmbewegungen und Rückkehr ans Ufer.
- Polizei steigt aus, verfolgt zu Fuß und kann erst in unmittelbarer Nähe festnehmen. **Sechs Sekunden** Festnahme mit Fortschrittsanzeige am Rand. Bei höherer Fahndung schießen Beamte, wenn eine freie Sichtlinie besteht.
- Festnahme → Polizeiwache, bis zu $150 Strafe. Gesundheit null → Krankenhaus, bis zu $100 Behandlungskosten und volle Gesundheit. Kein negativer Kontostand.
- Polizeiaufträge wechseln zwischen Fundtasche, Medizintransport, Hafenpatrouille und Parkkontrolle, mit unterschiedlichen Zielen und Belohnungen. Fünf Kurierziele und Stuntbelohnungen. Dies sind kleine Aufgaben, keine vollständigen Story-Missionen.
- Waffenladen und Autohaus: funktionierende Kaufdialoge gegen erspieltes Geld. Munition, Schüsse und Treffer, Gesundheitswerte, gespeichertes Inventar. Keine blutigen Effekte. Kaufdialoge sind noch keine begehbaren Laden-Innenräume.
- Minikarte mit Nahbereichszoom; vergrößerbare Übersichtskarte mit Gebäudegrundrissen, nummerierten Orten, Auftragsziel, Vierteln und anklickbarer eigener Navi-Markierung.
- Screenshots per P oder Foto-Taste: PNG der Spielwelt mit Position und Versionskennung zur Fehlerbeschreibung.
- Synthetische Motor-, Sirenen-, Schritt-, Wasser-, Glas-, Schuss-, Aufprall- und Explosionsgeräusche. Browser kann erst nach einer Eingabe Ton freigeben. Lautstärkeoption und Stummschaltung möglich.
- iPad-/Tablet-Joystick mit analoger Laufgeschwindigkeit sowie Aktions-, Sprung-/Brems-, Drift- und Zieltasten. Emulierte Touch-Tests; echter iPad-/Safari-Hardwaretest steht aus.

## Steuerung

| Eingabe | Aktion |
| --- | --- |
| WASD / Pfeile | Laufen / Auto fahren / schwimmen |
| W doppelt antippen oder Shift halten | Rennen zu Fuß |
| Linksklick | Angreifen zu Fuß; Gas halten im Auto |
| Rechte Maustaste ziehen / Mausrad | Kamera umsehen / Abstand ändern; auf Tablets rechts auf freier Spielfläche wischen |
| Leertaste | Zu Fuß springen, im Auto bremsen; kein Auto-Sprungknopf |
| Shift im Auto | Handbremse / Drift |
| W/S und A/D in der Luft | W zuerst loslassen, dann W/S für bewusste Drehung; A/D für Rollen |
| E | Bei langsamem Auto ein-/aussteigen |
| I | Interagieren, Auftrag, Laden, Krankenhaus |
| Q | Zielen |
| J | Angreifen / schießen |
| 1 / 2 | Gekaufte Waffe wählen; alternativ „Waffe wechseln“ |
| M | Große Stadtkarte mit Pause; klicken/tippen setzt Navi-Ziel, +/− zoomt |
| B / Inventar | Gekaufte Waffen, Munition, Ausrüsten / Entwaffnen |
| T / Enter / Chat | Lokaler Befehlschat: /help, /dev, /developer, /jump, /hills, /map, /inventory |
| P / Foto | Screenshot speichern |
| R | Aufrichten/zur freien Startposition; keine Reparatur und keine Fahndungslöschung |
| F | Pannenhilfe bei Stillstand und ohne Fahndung |
| Escape | Pause |

Im Wasser dreimal direkt auf die Autoscheibe drücken. Eine lange gehaltene Taste oder Wischbewegung malt keine Linien und zählt nicht mehrfach. Alternativ Enter. Danach zum Ufer schwimmen; Ausdauer beobachten.

## Noch offen / Grenzen

Die Stadt und Figuren sind weiterhin stilisiert, nicht fotorealistisch. Normale Autos und einige Modelle sind einfache eigene Geometrien. Fahrmodell, Fußgängerverhalten, KI, Waffen und Aufträge sind vereinfachte Systeme. Nicht alle Gebäude sind begehbar. Individuelle Innenräume, große Gebirgs-/Steinlandschaften jenseits der vorhandenen sanften Hügel, Flughafen, Geheimlabor, Flug-/Spring-Spezialautos, mehrsprachige Schilder/Sprachauswahl, Festnahme-Zwischenszene, Brücken, Wetter-/Tag-Nacht-/Jahreszeitenwechsel und Multiplayer sind **noch nicht umgesetzt**. Kein Spielkonto, kein Online-Mehrspielerserver.

Geld, Kurierfortschritt, Inventar und Optionen speichern lokal. Position, Gesundheit und aktive Aufträge werden nicht über einen Seitenneustart hinweg gespeichert.

## Lokal starten

`Starten.bat` doppelklicken, dann http://localhost:3000 öffnen. Oder mit Node.js 20+:

```sh
npm start
```

Das Serverfenster offen lassen. `index.html` nicht direkt öffnen, da Module einen Webserver brauchen. Der lokale Server lauscht nur auf diesem Computer. Zum Spielen ist kein npm install nötig; Bibliotheken und Modelle liegen lokal. Nur optionale Google-Schriften verwenden Internet.

## Lokales Entwickler-Handy

`Developer.bat` doppelklicken. Der Starter öffnet `http://127.0.0.1:3002/?dev=1&v=variety-7` und startet bei Bedarf den lokalen Server. Im Spiel F2 oder den Handy-Knopf drücken. Alternativ T und `/dev` bzw. `/developer`; das funktioniert auch auf einem normalen lokalen Startserver und aktiviert dort das lokale Testprofil. Flug: WASD, Leertaste hoch, C runter; rechte Maustaste zum Umsehen. Der Temporegler steuert 5–100 m/s. Unverwundbarkeit ist für Tests anfangs aktiv; zum Testen von Verletzung/Festnahme abschalten. Maximal zwölf zusätzliche Testautos pro Sitzung; Die Typen verwenden bei Hoch/Ausgewogen unterschiedliche importierte Modelle; niedrige Grafik behält die eigenen Ersatzmodelle. Es werden keine beliebigen fremden Fahrzeugdateien heruntergeladen.

Karte öffnen, Ziel markieren und im Handy „Zum Karten-Ziel“ wählen, um schnell über die Karte zu testen. „Auto beschädigen“ startet den normalen Acht-Sekunden-Brandtimer, „Explosion testen“ löst nach Schließen des Handys einen kurzen Testtimer aus.

`developer-tools.js` und `Developer.bat` werden **nicht nach GitHub Pages kopiert**. Zusätzlich ist der Einstieg auf Loopback-Hostnamen beschränkt; der lokale Chatbefehl setzt dazu `?dev=1`. Das ist eine lokale Testhilfe, **keine Identitätsprüfung**: Ein ausschließlich statisches öffentliches Spiel kann keinen sicheren Nur-für-den-Besitzer-Online-Modus bieten. Der Repository-Quellcode bleibt öffentlich und kann von anderen für eigene lokale Kopien verwendet werden.

## Tests

```sh
npm test
npm install
npm run test:browser
```

Node-Tests prüfen unter anderem Rampen/Hitboxen, Fahrzeugkontakte, Rückwärtslösen, Springen, schadensfreie Reifenlandungen, Fahndung/Festnahme, Ampeln, Käufe und Speichern. Playwright verwendet installiertes Microsoft Edge für Spielstart, Grafikfehler, Modellladen, Screenshots, Aufträge, Polizei zu Fuß, Personentreffer, Läden, Glas-/Wasser-Escape und emulierte Touch-Steuerung. Die Tests verändern für gezielte Szenarien die Test-Szene; es gibt dafür keine globale Produktions-Cheat-API. Neue Regressionen prüfen Bordstein-/Stufenabstieg, Banklandungen, Kopf-/Schuhkontakt, Rampenseiten, Rückfederung, Anbauteile, Explosionsradius, Kamera, Navi und lokale Entwicklerfreigabe. Browser-Tests prüfen auch Handy, Flug, Fahrzeugspawn, Karten-Teleport, echte Sprintanzeige und eine tatsächliche Stadtbank.

## Aktuelle Fahndungsauslöser

- Person anfahren, schlagen oder mit einer Schusswaffe treffen: schwere Straftat, sofortige Alarmierung.
- Fahrer aus besetztem Auto werfen: Alarm mit fünf Sekunden Dispatch-Verzögerung.
- Keine automatische Fahndung für Rasen, reine Blechschäden oder Einsteigen in fahrerlose Autos.
- Ladenraub ist noch nicht implementiert; dafür existiert derzeit kein aktiver Fahndungsauslöser.

## Veröffentlichung und Quellen

`.github/workflows/pages.yml` liefert ausschließlich Spiel, Bibliotheken, Assets und Lizenzseite auf GitHub Pages aus. Kein Multiplayer-Backend. Ein Push auf `main` aktualisiert dieselbe öffentliche Adresse.

Car Concept: **Eric Chadwick / Darmstadt Graphics Group GmbH, 2024**, CC-BY-4.0, aus Khronos glTF Sample Assets, basierend auf einem CC0-Ausgangsmodell von Unity Fan. Anpassungen für Darstellung, Farbe, Maßstab und ausgeblendete Emblem-/Kennzeichen-Geometrie. Siehe [Quellen & Lizenzen](credits.html), `assets/car-concept/LICENSE.md` und `metadata.json`.

Poly Haven: ausgewählte Texturkarten und HDRI unter CC0-1.0; genaue Quellen und Urheber im mitgelieferten Manifest. Es werden keine Website-Galeriebilder, Logos oder Layouts kopiert.

Three.js r170 mit GLTFLoader, RGBELoader und BufferGeometryUtils: MIT, siehe `vendor/THREE-LICENSE.txt`. Lokale Importpfade wurden angepasst. Das Projekt ist nicht mit Rockstar Games, Nintendo, Mojang oder den Modellurhebern als Spielepartner verbunden.
