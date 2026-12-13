# Projekte Energieberatung (v0.1)

Eigene Projektmanagement-App für Energieberatung, Aufbau nach eigenen Wünschen und Vorgaben:
Projekt aus Vorlage → Arbeitspakete mit Fristen relativ zu Projektstart (S), Zusage (Z) oder Fertigstellung (F) → Aufgaben.
Eine Codebasis (TypeScript, React) als Browser-App/PWA; Verpackung mit Tauri 2 für Mac/iOS folgt.

## Was v0.1 kann

- Projekte aus 15 Vorlagen anlegen (14 aus verschiedenen Vorlagen überarbeitet, Stand 13.12.2026, plus Entwurf „Nachweis Sanierung/Erweiterung im Bestand“), optionale Pakete und Aufgaben wählbar
- Leistungsart (Akquise, Beratung, Förderung, Nachweis, Energieausweis), Vorhaben (Neubau, Sanierung, Erweiterung, Bestand), Gebäudeart (WG/NWG), Rechtsgrundlage je Projekt und Vorlage
- Fristen rechnen sich aus Bezugsdaten; fehlt z. B. das Zusagedatum, bleibt die Frist „offen“; manuelle Fristen möglich
- Übersicht (überfällig, 7 Tage, bei Kund:in), Aufgabenliste über alle Projekte, Fristenmonitor (FRIST-Pakete + Bewilligungsenden), Projektliste und Board
- Förderungen optional und mehrfach je Projekt (Antragsnummer, Zusage, Bewilligungsende, VN, Auszahlung)
- Projektnummer JJMMNN (z. B. 261201), Zähler je Monat
- Kontakte, Vorlagen bearbeiten, Vorlagen importieren/exportieren (Format `pm-vorlagen` v1), Sicherung als JSON
- Projektstatus aktiv / wartend / pausiert / abgeschlossen / archiviert; nur aktive und wartende erscheinen in Aufgaben und Fristen

## Sync über OneDrive (Konzept Option A)

Jedes Gerät hält seine Daten lokal (IndexedDB) und schreibt nur eigene Änderungsdateien nach
`<Sync-Ordner>/geraete/<geräte-id>/<von>-<bis>.json`. Die anderen Geräte lesen sie ein; je Feld gewinnt die jüngere Änderung.
Die Datenbank selbst liegt nie auf OneDrive. Zwei Wege, in den Einstellungen wählbar:

| Weg | Geräte | Voraussetzung |
| --- | --- | --- |
| Lokaler OneDrive-Ordner | Mac und Windows in Edge oder Chrome | keine; Ordner z. B. `OneDrive/PM-App/sync` auswählen |
| OneDrive online (Microsoft Graph) | alle, auch iPhone/iPad | App-Registrierung in Microsoft Entra (Client-ID) |

Beide Wege nutzen dieselbe Ordnerstruktur und lassen sich mischen (Mac lokal, iPhone online), solange sie auf denselben Ordner zeigen.

### App-Registrierung für OneDrive online

Eigene Kenntnis, Stand der Portal-Bezeichnungen nicht geprüft:

1. https://entra.microsoft.com → Anwendungen → App-Registrierungen → Neue Registrierung.
2. Name „PM Energieberatung“. Kontotyp passend zu deinem OneDrive (privat: persönliche Microsoft-Konten; Microsoft 365: dein Verzeichnis).
3. Umleitungs-URI: Plattform „Single-Page-Anwendung (SPA)“, Adresse der App (z. B. `https://<deine-app-adresse>/` und für Tests `http://localhost:5173/`).
4. API-Berechtigungen: Microsoft Graph, delegiert, `Files.ReadWrite` und `User.Read`.
5. Anwendungs-ID (Client-ID) kopieren und in der App unter Einstellungen → OneDrive online eintragen.

## Entwickeln

```
npm install
npm run dev        # http://localhost:5173
npm test           # Fristen, Vorlagen-Import, Sync-Zusammenführung
npm run build      # PWA nach dist/ (statisch hostbar)
npm run vorschau   # Einzeldatei-Vorschau nach dist-vorschau/
```

## Aufbau

- `src/model` Datentypen, Fristberechnung, Vorlagen-Import
- `src/data` lokale Datenbank (Dexie), Änderungsprotokoll mit HLC-Zeitstempeln, Abfragen
- `src/sync` Sync-Engine und Transporte (lokaler Ordner, Microsoft Graph)
- `src/views` Oberflächen
- `src/seed/vorlagen-v1.json` Startvorlagen

## Nächste Schritte

- Hosting der PWA (HTTPS) und Tauri-Paket für Mac/iOS (dort Sync per Graph oder direktem Dateizugriff)
- OneDrive-Projektordner aus Vorlage anlegen und öffnen
- Erinnerungen/Mitteilungen, Kalender-Export (ICS)
- Sync-Dateien zusammenfassen (Snapshot), wenn sie zahlreich werden
