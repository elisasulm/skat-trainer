# Skat-Trainer

Eine Web-App, mit der man Skat lernt, übt und gezielt besser wird. Gespielt wird nach der
Internationalen Skatordnung (ISkO) gegen zwei Computergegner. Abgerechnet wird nach dem
Seeger-Fabian-System.

Die App läuft komplett im Browser. Sie lässt sich als App installieren (PWA), funktioniert
offline und speichert alles lokal auf dem Gerät (IndexedDB). Es gibt keinen Server und
kein Konto.

## Stand: Stufe 1 (spielbare Grundversion)

- Vollständiges Spiel: Reizen, Hand oder Skat, Drücken, Ansagen (auch Hand, Schneider und
  Schwarz angesagt, Ouvert, Null-Varianten), Ausspielen, Abrechnen
- Überreizen nach ISkO, Bedienpflicht, Trumpfreihenfolge
- Optional: Kontra/Re, Ramsch statt Einpassen (mit Jungfrau und Durchmarsch), Bock-Runden
- Spielliste mit laufendem Punktestand, Serien mit 12 oder 36 Spielen oder freiem Spiel
- Sechs fiktive Computergegner in drei Stufen:
  - **Anfänger**: vorsichtiges Reizen, einfache Kartenwahl mit gelegentlichen Fehlern
  - **Fortgeschritten**: Faustregeln, Mitzählen, Fehlfarben merken, Schmieren
  - **Profi**: Kartenwahl per Monte-Carlo-Simulation über mögliche Kartenverteilungen
- Übungsmodus mit „Rückgängig“, Ansicht des letzten Stichs, einstellbares Tempo
- Eigene SVG-Karten: französisches Blatt, Turnierbild, deutsches Blatt
- Tisch-Szene: Marmortisch mit Spritz-Gläsern und Snacks, abschaltbar („Ruhiger Tisch“),
  helles und dunkles Farbschema

## Hausregel

Nullspiele, deren fester Wert unter dem Reizwert liegt, lassen sich nicht ansagen.
Farb- und Grandspiele sind immer ansagbar, auch wenn sie überreizt sein könnten.

## Starten

Voraussetzung: Node.js 22 oder neuer.

```bash
npm install
```

```bash
npm run dev
```

Danach die angezeigte Adresse im Browser öffnen (normalerweise http://localhost:5173).

Produktionsbuild mit Service Worker (für die Offline-Nutzung):

```bash
npm run build
```

```bash
npm run preview
```

## Testen

```bash
npm test
```

Die Tests liegen als `*.test.ts(x)` direkt neben dem Code. Abgedeckt sind:

- Karten, Augen (Summe 120), Trumpfreihenfolge, Stichgewinn, Bedienpflicht
- Reizwerte und Reizablauf (Mittelhand sagt, Vorhand hört, dann Hinterhand)
- Spielwert: Spitzen mit und ohne, alle Stufen, Nullwerte, Überreizen
- Abrechnung nach Seeger-Fabian, Kontra/Re, Bock, Ramsch
- Spielablauf als Zustandsautomat, dazu ein Simulationstest mit 2000 Zufallsspielen
- KI: Blattbewertung, Mitzählen, Schmieren, Regeltreue aller Stufen, Spielstärke
- Oberfläche: Hand, Reizleiste, Ergebnisfenster

Weitere Befehle:

```bash
npm run lint
```

```bash
npm run typecheck
```

KI-Statistik (wie oft gespielt und gewonnen wird, je Stufe):

```bash
npx tsx scripts/ai-stats.ts 300
```

Die Kartengalerie zur Sichtprüfung aller Blätter ist unter `/?galerie` erreichbar.

## Aufbau

```
src/
├─ engine/          Spiel-Engine, reines TypeScript ohne UI
│  ├─ cards.ts      Karten, Augen, Hilfsfunktionen
│  ├─ rules/        Trumpf, Stichgewinn, Bedienpflicht
│  ├─ bidding.ts    Reizen
│  ├─ gameValue.ts  Spielwert, Spitzen, Überreizen
│  ├─ scoring.ts    Seeger-Fabian, Kontra/Re, Bock, Ramsch
│  ├─ game.ts       Spielablauf (Zustandsautomat), Spielersicht
│  ├─ sheet.ts      Spielliste
│  ├─ explain.ts    verständliche Erklärungen
│  └─ ai/           KI: Blattbewertung, Regelspiel, Monte Carlo
├─ ui/              React-Oberfläche (Karten-SVGs, Tisch, Bildschirme)
├─ storage/         IndexedDB
└─ workers/         KI im Web Worker
```

Die Engine arbeitet mit unveränderlichen Zuständen: `applyAction(zustand, aktion)` liefert
einen neuen Zustand und wirft bei jeder regelwidrigen Aktion einen Fehler. Oberfläche, KI
und Tests nutzen denselben Code. Jedes Spiel hat einen Startwert, damit es sich exakt
wiederholen lässt.

## Nächste Stufen

- **Stufe 2**: Reiztrainer, Mitzähl-Trainer, Drück-Trainer, Ausspiel-Quiz, Hinweis-Modus
- **Stufe 3**: Nachbesprechung, Statistik, persönlicher Lernpfad, Lektionen
