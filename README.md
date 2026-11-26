# RechenFlitzer ✏️⚡

Kopfrechnen üben für die Grundschule (Klasse 1–4) als Web-App. Die Antwort schreibt das Kind **mit Finger oder Stift**.
Die App erkennt die Ziffern direkt im Browser, auch offline. Jede richtige Antwort treibt eins von drei Mini-Spielen im Kritzelheft-Look an.

**Spielen:** https://altibo.github.io/RechenFlitzer/ (auf Android/iPad über „Zum Startbildschirm hinzufügen“ installierbar, läuft danach offline)

## Spiele
- **Dach-Sprint** – Der Bleistift springt über die Lücke zwischen zwei Dächern. Bei einer falschen Antwort klappt ein Lineal als Brücke herunter.
- **Bleistift-Rennen** – Kartrennen gegen drei Monster. Jede richtige Antwort gibt Turbo, die Platzierung steht oben links.
- **Lineal-Schleuder** – Mit dem Lineal Radiergummis auf Monster schnipsen.

Eine Runde hat 15 Aufgaben (Kreise oben). Es gibt Punkte, Serien-Multiplikator x1–x4 und Bonus-Meldungen:
„Blitzschnell! +5“, „Serie x2 +10“, „Läuft bei dir! +10“, „Feuer! +15“.
Bei einem Fehler gibt es keinen Frust: Die richtige Lösung wird kurz gezeigt, und die Aufgabe kommt wenig später noch einmal dran.

## Themen
| Klasse | Themen |
|---|---|
| 1 | Zahlen bis 20 (Reihen), Plus/Minus bis 10, Zerlegen, Plus/Minus bis 20 (mit Zehnerübergang), Verdoppeln & Halbieren |
| 2 | Plus/Minus bis 100 (mit Zehnerübergang), Ergänzen bis 100, Kernaufgaben 1·1, Einmaleins (alle Reihen), Geteilt im 1·1 |
| 3 | Zahlen bis 1000 (Stellenwerte, Reihen), Plus/Minus bis 1000, Einmaleins vermischt (auch □ · 7 = 42), Geteilt mit Rest, Zehner-Einmaleins (30 · 4) |
| 4 | Rechnen bis 1 Million mit runden Zahlen, großes Einmaleins rund (60 · 70), halbschriftlich Mal/Geteilt (6 · 34, 96 : 4), Runden |

Zusätzlich gibt es **Mix**, alle Themen der Klasse gemischt (in den Eltern-Einstellungen auswählbar).
Jedes Thema hat 3 Stufen, die sich nach Trefferquote und Tempo automatisch anpassen.
Falsch gelöste Aufgaben werden nach dem Leitner-Prinzip wiederholt: zuerst in derselben Runde, dann in späteren Runden.

## Handschrift-Erkennung
- Ein kleines CNN, trainiert auf MNIST und synthetischen Strichziffern im deutschen Schulstil: 1 mit Aufstrich, 7 mit Querstrich, offene 4.
- Dazu Augmentierung (Drehung, Schräglage, dicke/dünne Striche).
- Die Gewichte sind int8 (~98 KB, `model/`), die Inferenz ist reines JavaScript (`js/recognizer.js`) ohne Bibliothek.
- Mehrstellige Zahlen werden über horizontale Abstände in Ziffern zerlegt. Nach ~0,65 s Pause wird automatisch geprüft.
- Messwerte (`train/RESULTS.txt`):
  - MNIST-Testset (10.000 echte Ziffern): 99,45 %
  - synthetische Strichziffern: 100 % (stärker verzerrt: 98,75 %)
  - 1–4-stellige Zahlen: 99,9 %
- Ausweichlösung: große Zahlentasten (Eltern-Einstellungen → Eingabe).

Neu trainieren: `cd train && node gen_synth.js 1 40000 syn && python train.py && node test_js.js 999`
(braucht PyTorch, MNIST-Dateien von `storage.googleapis.com/cvdf-datasets/mnist/`).

## Technik
- Reines HTML/CSS/JS ohne Build-Schritt, Canvas-2D-Grafik (2,5D, schnell auf Handys).
- Töne und Musik werden mit Web Audio erzeugt.
- Fortschritt bleibt in `localStorage`, Service Worker für den Offline-Betrieb.
- Schriften: Fredoka & Patrick Hand (SIL Open Font License).
- Tests/Screenshots: `python3 tools/shots.py` (Playwright, zeichnet echte Strichfolgen ins Schreibfeld).

Idee inspiriert von einer Demo von Alpha School / Mitch Forest. Grafik, Figuren, Namen und Code sind eigenständig neu erstellt.
