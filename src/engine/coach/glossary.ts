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
  Ausspielen:
    'Die erste Karte eines Stichs legen. Wer den letzten Stich gewonnen hat, spielt den nächsten aus.',
  Stechen:
    'Eine Farbe mit einem Trumpf schlagen. Das darfst du nur, wenn du die ausgespielte Farbe nicht hast.',
  Abwerfen:
    'Eine Karte legen, die den Stich nicht gewinnen kann, meist eine mit wenig Augen. Das passiert, wenn du nicht bedienen musst oder zu schwach bist.',
  Grundwert: 'Der feste Wert jeder Spielart: Karo 9, Herz 10, Pik 11, Kreuz 12, Grand 24.',
  Stufen:
    'Womit der Grundwert malgenommen wird: Spitzen („mit 2“ = 2) plus 1 für das Spiel, dazu je 1 für Hand, Schneider, Schwarz und Ansagen.',
  'Seeger-Fabian':
    'Die übliche Art, Punkte in die Liste zu schreiben: Gewonnen bringt Spielwert + 50. Verloren kostet doppelten Spielwert + 50, und die anderen bekommen je 40.',
  Eingepasst: 'Alle haben gepasst, niemand spielt. Das Spiel zählt nicht, es wird neu gegeben.',
  Liste:
    'Der Zettel, auf dem die Punkte aller Spiele zusammengezählt werden. Wer nach allen Spielen die meisten Punkte hat, gewinnt den Abend.',
  Fehlfarbe: 'Eine Farbe, die gerade nicht Trumpf ist.',
};

/** Der Sinn des Spiels in wenigen Sätzen. */
export const GAME_IN_BRIEF: string[] = [
  'Skat spielen drei Personen. In jedem Spiel spielt eine allein gegen die beiden anderen.',
  'Wer allein spielt, wird beim Reizen entschieden: Man bietet, wie viel das eigene Spiel wert wäre. Wer am meisten bietet, spielt allein.',
  'Dann wird in 10 Stichen gespielt. Jeder legt reihum eine Karte, die höchste gewinnt den Stich.',
  'Am Ende zählen die Augen in den Stichen: Der Alleinspieler braucht mindestens 61 der 120 Augen, die beiden anderen zusammen 60.',
  'Gewonnene und verlorene Spiele bringen Punkte auf die Liste. Über viele Spiele gewinnt, wer die meisten Punkte sammelt.',
];

/**
 * Erkennt Fachbegriffe in einem Text, auch in gebeugter Form („Trümpfe“, „bedienen“, „gereizt“).
 * Lange Begriffe stehen vorn, damit „Trumpf ziehen“ vor „Trumpf“ erkannt wird.
 */
const PATTERNS: [string, string][] = [
  ['Kurzer Weg, lange Farbe', '[„]?(?:Kurzer|Langer) Weg, (?:lange|kurze) Farbe[“]?'],
  ['Trumpf ziehen', 'Trumpf ziehen'],
  ['Seeger-Fabian', 'Seeger-Fabian'],
  ['Überreizen', '[Üü]berreiz\\p{L}*'],
  ['Alleinspieler', 'Alleinspieler\\p{L}*'],
  ['Gegenspieler', 'Gegenspieler\\p{L}*'],
  ['Spielwert', 'Spielwert\\p{L}*'],
  ['Grundwert', 'Grundwert\\p{L}*'],
  ['Spitzen', '„(?:mit|ohne) \\d+“|Spitzen'],
  ['Reizen', '[Rr]eizen|reizt|gereizt|Reizwert\\p{L}*'],
  ['Trumpf', 'Trumpf\\p{L}*|Trümpf\\p{L}*'],
  ['Bedienen', '[Bb]edien\\p{L}*'],
  ['Schmieren', '[Ss]chmier\\p{L}*'],
  ['Stechen', '[Ss]techen|sticht|gestochen'],
  ['Abwerfen', '[Aa]bwerfen|abgeworfen'],
  ['Ausspielen', '[Aa]usspielen|ausgespielt\\p{L}*'],
  ['Drücken', '[Dd]rücken|drückst|drückt|gedrückt\\p{L}*'],
  [
    'Hand',
    'Handspiel\\p{L}*|(?<=(?:Kreuz|Pik|Herz|Karo|Grand|Null|Eichel|Grün|Rot|Schellen) )Hand|„Hand“',
  ],
  ['Skat', 'Skat(?!-)'],
  ['Stich', 'Stich(?:e|en|s)?'],
  ['Augen', 'Augen?'],
  ['Schneider', 'Schneider'],
  ['Schwarz', 'Schwarz'],
  ['Null', 'Nullspiel\\p{L}*'],
  ['Ramsch', 'Ramsch'],
  ['Kontra', 'Kontra'],
  ['Vorhand', 'Vorhand'],
  ['Mittelhand', 'Mittelhand'],
  ['Hinterhand', 'Hinterhand'],
  ['Eingepasst', '[Ee]ingepasst'],
  ['Liste', 'Liste'],
  ['Stufen', 'Stufen'],
];

const TERM_RE = new RegExp(PATTERNS.map(([, p]) => `(?<!\\p{L})(${p})(?!\\p{L})`).join('|'), 'gu');

export interface TextPart {
  text: string;
  /** Lexikon-Eintrag, falls dieser Teil ein Fachbegriff ist. */
  term?: string;
}

/** Teilt einen Text in Stücke; jeder Begriff wird nur beim ersten Vorkommen markiert. */
export function findTerms(text: string): TextPart[] {
  const parts: TextPart[] = [];
  const seen = new Set<string>();
  let last = 0;
  for (const m of text.matchAll(TERM_RE)) {
    const group = m.slice(1).findIndex((g) => g !== undefined);
    const term = PATTERNS[group]![0];
    if (seen.has(term)) continue;
    seen.add(term);
    if (m.index > last) parts.push({ text: text.slice(last, m.index) });
    parts.push({ text: m[0], term });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}
