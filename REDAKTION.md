# CoolSounds: Redaktionsanleitung (ohne Programmieren)

**Die Website wird über eine grafische Redaktionsoberfläche gepflegt.** Keine Templates, keine JSON-Dateien und keine Befehlszeile sind für die laufende Redaktion erforderlich.

## Wo ist die Redaktion?

Nach der einmaligen technischen Einrichtung: **https://app.pagescms.org**

Mit dem von der Administration freigegebenen GitHub-Konto anmelden, das CoolSounds-Repository auswählen, fertig. Die Redaktion zeigt acht Bereiche:

- **01 · Bands & Künstler**: Bandprofil, Foto, Beschreibung, Musikrichtung, Links
- **02 · Festival-Jahre & Timetable**: Ausgabe, Jahrgang, Bühne, Band und Uhrzeiten
- **03 · Startseite (Festival)**: öffentliche Einleitungstexte und Banner-Video
- **04 · Website-Einstellungen**: welches Jahr aktuell auf der Startseite steht
- **05 · News**: Neuigkeiten mit Datum, Bild, Teaser und Text
- **06 · Über uns**: Text, Bild, Eckdaten, Team und Kontakt der Seite „Über uns“
- **07 · Impressum**: der komplette Impressumstext als ein Textfeld (Link im Footer)
- **07b · Datenschutz**: Datenschutzerklärung als ein Textfeld plus Dateien zum Download (Link im Footer)
- **08 · Sponsoren**: Logos mit Link für das laufende Sponsorenband über dem Footer
- **09 · FAQ**: häufige Fragen und Antworten der Seite „FAQ“

Der Login setzt einen GitHub-Account mit Zugriff auf das Repository voraus. Die Verantwortlichen verbinden das Repository einmalig mit Pages CMS. Danach arbeiten die Redakteurinnen und Redakteure in Formularen.

## 1. Eine neue Band hinzufügen

1. Links **01 · Bands & Künstler** öffnen und **New** wählen.
2. **Bandname** eintragen.
3. Bei **Bandfoto** das Bild vom Rechner hochladen oder ein bestehendes Bild auswählen.
4. **Musikrichtungen / Genre-Tags**, **Kurztext** und **Bandbeschreibung** ausfüllen. Mehrere Stile einfach mit Komma trennen, z. B. `Indie, Pop, Rock`.
5. Website-, Instagram- und Spotify-Links bei Bedarf hinterlegen. Alle Links mit `https://` beginnen.
6. **Save** drücken.

Die Band hat eine eigene Seite unter `/bands/<bandname>/`. Ein Foto ist optional: Fehlt es, sieht man eine typografische CoolSounds-Karte statt eines kaputten Bildes. Das **Foto bleibt beim selben Bandprofil**, auch wenn die Band in mehreren Jahren spielt.

**Bild-Tipp:** Querformat 4:3 oder Quadrat, mindestens ca. 1200 Pixel breit, JPG/WebP, mit Nutzungsrechten. Längere Texte in die Bandbeschreibung, höchstens zwei Sätze in den Kurztext.


### Genre-Tags anzeigen, pflegen und danach filtern

Für jede Band gibt es **genau ein Musikrichtungen-Feld** im Bereich **Bands & Künstler**. Eintragen kann man etwa `Jazz` oder `Indie, Pop, Rock`. Nach dem Speichern erscheinen automatisch einzelne **kleine Genre-Tags** auf den Bandkarten im Archiv und Line-up, im **Bühnen-Timetable** und bei **NOW PLAYING**. Auch die Suche im Timetable findet Bands nach dem Genre.

Bereits gespeicherte Werte mit dem Trennzeichen `·` (z. B. `Pop · Rock · Jazz`) funktionieren weiterhin. Bei neuen Einträgen genügt das Komma. Bei Platzmangel zeigt der Timetable höchstens zwei Tags und gegebenenfalls `+1`; die vollständigen Genres bleiben für Hilfstechnologien verfügbar. Sind keine Genres angegeben, werden keine Genre-Tags angezeigt. **Genre-Tags werden nicht je Festivaljahr oder Bühne nochmals eingegeben.**

### Genre-Filter für Besucher

Die Webseite erstellt **aus denselben Genre-Tags automatisch Filter-Buttons**. Es gibt nichts zusätzlich zu pflegen:

- Unter **Festival / Line-up** und auf den **Jahres-Seiten** kann man die Bands nach Genre einschränken.
- Im **Bandverzeichnis** und im **Archiv** lassen sich Genres mit der Bandsuche kombinieren.
- Im **Timetable** funktionieren Genre-Tags zusammen mit Bandsuche, Bühnenauswahl und Favoriten.
- Mehrere gewählte Genres zeigen Bands, die **mindestens eines** davon haben. **ALLE** setzt die Genre-Auswahl zurück.
- **Wichtig im Timetable:** Alle Bühnen und Auftrittsblöcke bleiben an ihrer richtigen Uhrzeit stehen. Nicht passende Bands werden **ausgegraut**, nicht ausgeblendet. Das gilt auch für Suche, Favoriten und Bühnenauswahl. Die Zählung zeigt Treffer von allen Auftritten.

Neue Genres erscheinen nach dem Speichern des Bandprofils automatisch im passenden Filter. Bei einer Ausgabe ohne angekündigte Bands wird noch kein Genre-Filter angezeigt.


## 2. Ein neues Festivaljahr anlegen

1. **02 · Festival-Jahre & Timetable** öffnen und **New** wählen.
2. **Titel** z. B. `CoolSounds 2028`, **Festivaljahr** `2028`, Datum und Untertitel eintragen.
   Optional **Beginn (Uhrzeit)** im Format `HH:MM`: Danach richtet sich der Tage-Countdown („NOCH 62 TAGE“, am Festivaltag „HEUTE“) im Header und neben WANN auf der Startseite: Ab dieser Uhrzeit steht dort „JETZT LIVE“, nach dem letzten Auftritt wieder das Datum. Leer gelassen gilt der erste Auftritt im Timetable, solange es noch keinen gibt 18:00 Uhr.
3. **Status** auf `In Vorbereitung` stellen. **Als Entwurf zurückhalten** nur einschalten, wenn die Ausgabe noch nicht veröffentlicht werden soll.
4. Unter **Bands dieser Ausgabe** die bereits angelegten Künstler auswählen. **Noch keine Spielzeiten nötig.**
5. **Save** drücken.

Das Jahr erscheint im Archiv unter `/years/2028/`. Seine Künstlerprofile verlinken automatisch auf dieses Festivaljahr. Fehlt ein Künstler in der Auswahl, zuerst sein Profil unter **Bands** erstellen.

## 3. Bühnen und Spielplan pflegen

Im gleichen **Festivaljahr** nach unten zu **Bühnen und Auftrittszeiten** scrollen.

**Bühnenkarte:** Jede Bühne kann eine **Adresse** sowie **Breitengrad** und **Längengrad** bekommen (auf openstreetmap.org per Rechtsklick → „Adresse anzeigen“ ablesen). Bühnen mit Koordinaten erscheinen unter dem Timetable in „WO SPIELT WAS?“: als Liste und, nach Klick auf **KARTE LADEN**, auf einer OpenStreetMap-Karte. Ohne Koordinaten bleibt der Bereich ausgeblendet. Kachel-Server und Kartennachweis lassen sich unter **04 · Website-Einstellungen** ändern.

1. **Add item / Element hinzufügen** für die erste Bühne wählen.
2. **Bühnenname** eingeben, beispielsweise `Bürgerhaus`. Eine Farbe ist optional.
3. Bei **Auftritte dieser Bühne** einen weiteren Eintrag hinzufügen.
4. **Band auswählen**: nach dem Namen suchen, aus der Liste anklicken.
5. **Start** und **Ende** im Format `18:30` eingeben.
6. Für weitere Acts in derselben Bühne zusätzliche Auftritte hinzufügen; für neue Bühnen neue Bühnen-Einträge anlegen.
7. **Save** drücken.

**Du musst keine Künstlerdaten ein zweites Mal eingeben.** Jeder Timetable-Eintrag verweist auf das vorhandene Bandprofil. Ein Act, der nur im Timetable eingetragen ist, erscheint automatisch auch im Line-up des entsprechenden Jahres.

Die Bühnen und Auftritte dürfen in der gleichen Bühne **zeitlich nicht überlappen**. Die automatische Inhaltsprüfung erkennt fehlerhafte Uhrzeiten, fehlende Bandverknüpfungen und Doppelbelegungen.

## 4. LIVE-Anzeige: Uhrzeit und gerade spielende Bands

Der Timetable zeigt **automatisch die aktuelle Uhrzeit und die gerade auftretenden Bands**, sobald das Festival tatsächlich läuft. Dafür braucht die Redaktion **keine zusätzlichen Felder und keinen Live-Schalter**.

- Oben im Timetable steht die **aktuelle Uhrzeit in Weisenheim am Berg** (`Europe/Berlin`). Die Anzeige aktualisiert sich selbst.
- Während der tatsächlichen Spielzeiten werden **NOW PLAYING** mit Bühne, Band, Ende und Restzeit eingeblendet. Laufende Auftritte werden farblich hervorgehoben und eine **JETZT-Linie** läuft durch den Zeitplan.
- Zwischen den Konzerten zeigt die Box die **nächsten Bands**. Vor dem Festival und nach dessen Ende gibt es einen passenden neutralen Status.
- Die Informationen stammen immer aus den normalen Feldern **Band + Start + Ende** im CMS. Änderungen an Zeiten erscheinen nach dem nächsten Website-Build automatisch auf der Seite.

**Vorab selbst ausprobieren (Testmodus):** Der Testmodus ist standardmäßig **aus**. Zum Proben unter **04 · Website-Einstellungen** den Schalter **Live-Demo (Testmodus) erlauben** einschalten und speichern. Danach die Startseite öffnen und `?liveDemo=19:35` an die URL anhängen, z. B. `/?liveDemo=19:35`. Der Browser simuliert dann 19:35 Uhr im Timetable des **aktuellen** Jahres; die Webseite markiert die Anzeige deutlich als **SIMULATION**. Ist der Timetable des aktuellen Jahres noch leer, gibt es nichts zu simulieren. Nach dem Proben den Schalter wieder ausschalten. Die Startseite zeigt **immer nur das aktuelle Jahr**; vergangene Timetables stehen im **Archiv**.

**Falls ein Konzert über Mitternacht geht:** Start z. B. `23:40`, Ende `00:20` eintragen. Das System behandelt das Ende automatisch als nächsten Kalendertag. Sets, die erst nach Mitternacht beginnen (`00:30`), werden bei Festivalabenden mit vorhergehenden Nachmittags-/Abendauftritten ebenfalls dem Folgetag zugeordnet.

**Technischer Hinweis:** Der Live-Status verwendet die Uhrzeit des Endgeräts und rechnet sie nach `Europe/Berlin` um. Er zeigt den **geplanten** Spielplan, nicht eine tatsächliche Bühnenmeldung. Bei Verspätungen müssen Spielzeiten von der Redaktion korrigiert und veröffentlicht werden; es gibt keine automatische Echtzeitdaten-Übertragung vom Veranstaltungsort.

## 5. Das neue Jahr als nächstes Festival anzeigen

Erst wenn das neue Jahr erstellt wurde, **04 · Website-Einstellungen** öffnen und bei **Aktuelles Festivaljahr** die neue Jahreszahl eintragen (z. B. `2028`). **Save** drücken.

Danach zeigen die Startseite, die Hauptnavigation und der Timetable auf diese Ausgabe. **Alte Jahre bleiben automatisch im Archiv:** Unter `/archiv/` lässt sich jede vergangene Ausgabe auswählen, mit Timetable (falls Bühnen und Zeiten eingetragen sind) und Line-up.

**Startseite, Bereich „Who's playing?“:** zeigt eine Reihe zufälliger Bands aus dem Line-up des aktuellen Jahres, ohne Genre-Filter. Ist das Line-up länger, führt ein Button zum ganzen Line-up auf der Jahresseite.

## Farbpalette wechseln

Unter **04 · Website-Einstellungen → Farbpalette** lässt sich das Farbschema der ganzen Website umschalten:

- **Indigo** (Standard): Sanzo-Wada-Kombinationen 139, 155 und 211, verbunden durch Deep Indigo; dazu Apricot Orange, Benzol Green, Salvia Blue und Neutral Gray.
- **Lyons**: Sanzo-Wada-Kombination 247 mit Deep Lyons Blue, Apricot Yellow und Benzol Green.

Bühnen ohne eigene Farbe übernehmen automatisch die Farben der gewählten Palette.

## 6. Texte der Startseite ändern

**03 · Startseite (Festival)** öffnen und Einleitung oder den Hinweis über dem Line-up direkt im Formular editieren. Die allgemeinen Hero-Kurztexte und der Festivalort stehen in den Website-Einstellungen. Dort stehen auch **Festivalort für Karten** sowie **Breitengrad** und **Längengrad** (derzeit Dorfplatz, Weisenheim am Berg). Damit wird der Ort unter WO auf der Startseite zu einem Karten-Link: Ein Klick öffnet eine Auswahl Google Maps, Apple Karten oder OpenStreetMap. Koordinaten leer lassen entfernt die Links.

**Banner-Video:** Unter **03 · Startseite (Festival)** läuft das **Banner-Video** ohne Ton in Schleife direkt unter „TURN IT UP“. Hochladen:

1. **Banner-Video (MP4)**: MP4 mit H.264, ohne Tonspur, 5-15 Sekunden, möglichst unter 2 MB. Das Video füllt die ganze Bildschirmbreite (Höhe passt sich an), daher am besten 1920 px breit, sonst wirkt es unscharf.
2. Optional **AV1-Version**: dasselbe Video als AV1-MP4 (kleiner). Browser ohne AV1 nehmen automatisch das MP4.
3. **Banner-Vorschaubild**: das erste Bild des Videos in genau derselben Größe. Es erscheint, bis das Video lädt, und bleibt stehen bei Besuchern, die „Bewegung reduzieren“ eingestellt haben.

Feld **Banner-Video** leeren entfernt den Banner.

## 7. News veröffentlichen

1. **05 · News** öffnen und **New** wählen.
2. **Überschrift** und **Datum** eintragen. Optional ein **Bild** hochladen und einen **Kurztext / Teaser** (ein bis zwei Sätze) schreiben.
3. Den eigentlichen Text unter **Beitrag** schreiben.
4. **Save** drücken.

Die News erscheint unter `/news/`, neueste zuerst, und hat eine eigene Seite. **Als Entwurf zurückhalten** blendet einen Beitrag aus, bis er fertig ist. Beiträge mit einem Datum in der Zukunft erscheinen erst beim ersten Website-Build nach diesem Tag (also nach der nächsten gespeicherten Änderung ab diesem Datum).

## 8. Seite „Über uns“ ändern

**06 · Über uns** öffnen. Dort lassen sich Einleitung, Bild, der Text und die **Eckdaten** (z. B. `Seit` · `2018`) bearbeiten. Eckdaten werden als Liste gepflegt: Einträge hinzufügen, löschen oder verschieben. Eine **Kontakt-E-Mail** erscheint als Button, wenn sie ausgefüllt ist. Unter **Team** stehen die Orgas mit Name, Rolle, Beschreibung und optionalem Foto (nur mit Einverständnis der Person); ohne Foto wird der Anfangsbuchstabe angezeigt. Die Seite liegt unter `/ueber-uns/`.

**Der Verein / Mitglied werden:** Im selben Formular stehen **Der Verein - Text**, **Mitglied werden - Text** und **Beitrittsformular (PDF)**. Vereinsname und Vorsitz stehen in **Der Verein - Name** und **Der Verein - Vorsitz**. Ist ein PDF hochgeladen (aktuell `Mitgliedsantrag.pdf`), erscheint der Button **Mitgliedsantrag (PDF)**, dazu der Hinweis, den unterschriebenen Antrag per Post an die **Postanschrift für Mitgliedsanträge** zu schicken. Beiträge stehen im Feld **Mitglied werden - Text** und müssen bei Änderungen dort und im PDF angepasst werden. Ohne PDF öffnet der Button eine E-Mail an die Kontakt-Adresse, um das Formular anzufordern. Der Link **Mitglied werden** oben auf der Seite springt direkt zu diesem Bereich.

**Bands & Acts / Helfer:** Ebenfalls unter **06 · Über uns**. Für Bands gibt es Einleitung, **Infokarten** (Überschrift + Punkte, z. B. Spielzeit, Gage, Technik), einen Nonprofit-Hinweis und den Text am Bewerben-Button; der nächste Festivaltermin wird automatisch aus dem aktuellen Festivaljahr ergänzt. Für Helfer gibt es Einleitung, die Liste der **gesuchten Aufgaben** und einen kurzen Text. Die Buttons **Jetzt bewerben** und **Als Helfer melden** öffnen eine vorausgefüllte E-Mail an die **Kontakt-E-Mail** (ein Kontaktformular gibt es auf der statischen Website nicht).

## 9. Impressum und Datenschutz ändern

**07 · Impressum** öffnen. Der ganze Impressumstext steht in einem einzigen Textfeld und erscheint auf `/impressum/`.

**07b · Datenschutz** öffnen. Die Datenschutzerklärung steht ebenfalls in einem Textfeld und erscheint auf `/datenschutz/`. Unter **Dateien zum Download** lassen sich PDFs (oder Word-Dateien) hochladen, jeweils mit Bezeichnung; sie erscheinen als Liste unter dem Text.

Beide Seiten sind im Footer jeder Seite verlinkt. Bei Änderungen an Rechtstexten im Zweifel rechtlich prüfen lassen.

## 10. Sponsoren

**08 · Sponsoren** öffnen und unter **Sponsoren** einen Eintrag hinzufügen: **Name**, **Logo** (am besten SVG oder PNG mit transparentem Hintergrund) und **Link** zur Website des Sponsors (mit `https://`). Die Logos laufen als Band über dem Footer jeder Seite durch; beim Draufzeigen hält das Band an, ein Klick öffnet die Sponsoren-Website in einem neuen Tab. Ohne Logo wird der Name angezeigt. **Ist kein Sponsor eingetragen, erscheint das Band gar nicht.**

## 11. FAQ pflegen

**09 · FAQ** öffnen. Die Fragen sind in **Themenblöcke** gegliedert (z. B. Allgemeines, Programm, Anreise & Versorgung). Je Block gibt es eine Überschrift und eine Liste von **Fragen** mit Antwort. Blöcke und Fragen lassen sich hinzufügen, löschen und per Ziehen umsortieren. In Antworten sind **fett** und Links möglich, z. B. `[Timetable](/#timetable)`. Der **Schlusstext** steht unter den Fragen; daneben erscheint ein Button „Frage stellen“, der eine E-Mail an die Kontakt-E-Mail aus **06 · Über uns** öffnet. Die Seite liegt unter `/faq/` und ist im Hauptmenü verlinkt.

### Direkt auf einen Bereich verlinken

Beim Scrollen zeigt die Adresszeile automatisch den aktuellen Bereich, z. B. `/ueber-uns/#helfer` oder `/faq/#programm`. Zum Verlinken einfach zum Bereich scrollen und die Adresse kopieren. Bei der FAQ entsteht der Name aus der Überschrift des Themenblocks: Wird sie geändert, springen alte Links nicht mehr zum Block.

## 12. Veröffentlichen und Korrekturen

Die Redaktion speichert Änderungen im GitHub-Repository. Wenn GitHub Pages oder ein anderer Hosting-Anbieter mit dem Repository verbunden ist, erstellt dessen Build-Prozess die Webseite neu. Bei der mitgelieferten GitHub-Pages-Konfiguration erfolgt vorher automatisch eine **Inhaltsprüfung**.

Wenn ein Build fehlschlägt, korrigiere die bemängelte Zeit oder fehlende Bandzuordnung im CMS. Bei Problemen muss eine technisch zuständige Person die GitHub-Actions-Protokolle prüfen; das ist **kein** normaler Redaktionseinsatz.

## Was die Redaktion nicht tun muss

- Keine HTML-, CSS-, Go-Template- oder JavaScript-Dateien bearbeiten
- Keine JSON-Dateien kopieren oder Künstler mehrfach anlegen
- Keine Jahres-URLs von Hand hinzufügen
- Keine Timetable-Zeilen im Code schreiben
- Keine Stage-IDs auswendig kennen: Bühne anlegen, Auftritte darunter hinzufügen

## Hinweise zu den bestehenden Daten

Für **2024** und **2025** sind die Line-ups teilweise unvollständig; fehlende Bands können jederzeit im jeweiligen Festivaljahr ergänzt werden. Fotos in den Bandprofilen fehlen noch und können mit Nutzungsrechten nachgetragen werden.
