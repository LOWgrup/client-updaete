# LOW CLIENT-Mod für alle Minecraft-Versionen

## Wie es funktioniert
- Der Launcher listet alle Minecraft-Releases ab 1.8. Das LOW-CLIENT-Mod (`launcher/client-mods/<version>`) wird nur gestartet, wenn für die Version ein Build existiert. Ohne Build läuft Minecraft mit Fabric, aber ohne LOW-CLIENT-Mod.
- Jede Version braucht eine Datei `mod/versions/<mc>.properties` (Fabric-API, Java, Mappings) und für Umbenennungen optional `mod/versions/<mc>.renames`. Für 1.8–1.13 gibt es `mod-legacy/versions/`.

## Eine Liste aller fehlenden Versionen erzeugen
1. Internet muss verfügbar sein.
2. `node scripts/gen-mod-versions.mjs` ausführen. Das schreibt nur Dateien für Versionen, die noch fehlen, und überschreibt nichts.
3. Die neuen `.properties`-Dateien prüfen.
4. `build-mod.bat` ausführen. Jede Version wird bis zu 3-mal versucht.
5. Fehlgeschlagene Versionen in der Liste am Ende nachschauen. Meist fehlen Umbenennungen (`.renames`), weil der Quelltext an die Version angepasst werden muss.

## Grenzen
- Das Skript ist nicht gegen die echten Server getestet (aus der Entwicklungsumgebung nicht erreichbar). Die Auswahl der Fabric-API-Version folgt den Namensregeln der bestehenden Dateien.
- Für Versionen ohne Build bleibt das LOW-CLIENT-Mod aus. Der Launcher startet sie trotzdem.
- Jede Version braucht einen erfolgreichen Build; das ist die eigentliche Arbeit, nicht das Erzeugen der Dateien.
- Legacy-Versionen (1.9–1.13) werden nicht automatisch erzeugt; dafür gibt es `mod-legacy/versions/` mit eigenen Legacy-Fabric-Werten.
