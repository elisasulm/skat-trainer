/**
 * Kleines Skat-Lexikon: Fachbegriffe in einem oder zwei Sätzen.
 * Die Tipps verweisen über `terms` auf diese Einträge.
 */
export const GLOSSARY: Record<string, string> = {
  Augen:
    'Die Punkte der Karten: Ass 11, Zehn 10, König 4, Dame 3, Bube 2. Sieben, Acht und Neun zählen nichts. Zusammen sind es 120 Augen.',
  Stich:
    'Jeder legt reihum eine Karte. Die höchste Karte gewinnt, und wer sie gelegt hat, bekommt alle drei Karten und spielt die nächste aus.',
  Alleinspieler:
    'Wer das Reizen gewinnt, spielt allein gegen die beiden anderen und braucht mindestens 61 Augen.',
  Gegenspieler:
    'Die beiden, die nicht Alleinspieler sind. Sie spielen zusammen und brauchen gemeinsam 60 Augen, um zu gewinnen.',
  Reizen:
    'Vor dem Spiel wird mit Zahlen geboten (18, 20, 22, 23, 24 …). Wer am höchsten bietet, wird Alleinspieler. Man darf nur so hoch reizen, wie das eigene Spiel wert ist.',
  Überreizen:
    'Hast du höher gereizt, als dein Spiel am Ende wert ist, verlierst du das Spiel, auch wenn du genug Augen hast.',
  Skat: 'Die zwei verdeckten Karten in der Mitte. Der Alleinspieler darf sie aufnehmen und danach zwei Karten wieder ablegen.',
  Hand: 'Ein Spiel ohne den Skat aufzunehmen. Das ist schwerer und zählt deshalb eine Stufe mehr.',
  Drücken:
    'Nach dem Aufnehmen legt der Alleinspieler zwei Karten verdeckt ab. Ihre Augen zählen am Ende für ihn.',
  Trumpf:
    'Trümpfe sind die stärksten Karten. Sie schlagen jede Karte einer anderen Farbe. Im Farbspiel sind es die vier Buben und die Karten der Trumpffarbe.',
  'Trumpf ziehen':
    'Der Alleinspieler spielt Trumpf aus, damit die Gegner ihre Trümpfe abgeben müssen. Danach sind seine Asse sicher.',
  Bedienen:
    'Du musst die Farbe zugeben, die ausgespielt wurde. Wurde Trumpf ausgespielt, musst du Trumpf zugeben. Nur wer die Farbe nicht hat, darf eine beliebige Karte legen.',
  Abziehen:
    'Ein Ass ausspielen, das sicher den Stich bekommt, solange alle anderen noch bedienen müssen.',
  Schmieren:
    'Bekommt dein Partner den Stich sicher, gibst du ihm eine Karte mit vielen Augen dazu, zum Beispiel ein Ass oder eine Zehn.',
  'Kurzer Weg, lange Farbe':
    'Sitzt der Alleinspieler direkt hinter dir (kurzer Weg), spielst du deine lange Farbe. Sitzt er am Ende (langer Weg), spielst du eine kurze Farbe.',
  Null: 'Ein Spiel ohne Trumpf, bei dem der Alleinspieler keinen einzigen Stich bekommen darf.',
  Ramsch:
    'Wenn alle passen, wird Ramsch gespielt: Jeder spielt für sich, und wer die meisten Augen bekommt, verliert.',
  Spielwert:
    'Was ein Spiel zählt: Grundwert der Spielart mal Stufen. Grundwerte: Karo 9, Herz 10, Pik 11, Kreuz 12, Grand 24.',
  Spitzen:
    'Die obersten Trümpfe ab dem Kreuz-Buben. „Mit 2“ heißt: Du hast die zwei höchsten. „Ohne 2“: Dir fehlen die zwei höchsten. Beides zählt gleich.',
  Kontra:
    'Ein Gegenspieler glaubt, dass der Alleinspieler verliert, und verdoppelt den Wert. Mit Re verdoppelt der Alleinspieler noch einmal.',
  Schneider: 'Wer 30 Augen oder weniger bekommt, ist Schneider. Das zählt eine Stufe mehr.',
  Schwarz: 'Wer gar keinen Stich bekommt, ist Schwarz. Das zählt noch eine Stufe mehr.',
  Vorhand: 'Sitzt links vom Geber, spielt die erste Karte aus und wird beim Reizen zuerst gefragt.',
  Mittelhand: 'Sitzt nach der Vorhand und bietet beim Reizen als Erste.',
  Hinterhand: 'Der Geber selbst. Bietet beim Reizen zuletzt.',
};
