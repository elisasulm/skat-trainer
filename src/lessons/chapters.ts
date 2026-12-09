/**
 * „Skat in kleinen Schritten“: kurze Kapitel mit Erklärungen und Übungen.
 *
 * Karten werden in Kurzschrift notiert („♣B ♠A“). Bei Kartenübungen berechnet die
 * Engine, welche Antworten richtig sind; `solution` hält fest, was der Text erwartet,
 * und ein Test prüft, dass beides übereinstimmt.
 */
import type { GameType } from '../engine/types';

export type Step =
  | { kind: 'text'; title: string; body: string[]; cards?: string }
  | {
      kind: 'quiz';
      title: string;
      question: string;
      cards?: string;
      options: string[];
      answer: number;
      explain: string;
    }
  /** Tippe eine Karte aus deiner Hand an. */
  | {
      kind: 'karte';
      title: string;
      question: string;
      hand: string;
      /** Karten, die schon im Stich liegen (in Reihenfolge, ausgespielte zuerst). */
      trick: string;
      game: GameType;
      /** erlaubt: jede regelkonforme Karte. vorn: eine Karte, mit der du den Stich (bisher) gewinnst. */
      goal: 'erlaubt' | 'vorn';
      solution: string;
      explain: string;
    }
  /** Tippe die Karte an, die den Stich gewinnt. */
  | {
      kind: 'stich';
      title: string;
      question: string;
      trick: string;
      game: GameType;
      solution: string;
      explain: string;
    };

export interface Chapter {
  id: string;
  title: string;
  summary: string;
  steps: Step[];
}

const GRAND: GameType = { kind: 'grand' };
const HERZ: GameType = { kind: 'farbe', trump: 'herz' };

export const CHAPTERS: Chapter[] = [
  {
    id: 'ziel',
    title: 'Worum geht es?',
    summary: 'Drei Personen, 32 Karten, einer gegen zwei.',
    steps: [
      {
        kind: 'text',
        title: 'Drei am Tisch',
        body: [
          'Skat spielt man zu dritt mit 32 Karten. Jeder bekommt 10 Karten. Zwei Karten liegen verdeckt in der Mitte: der Skat.',
          'In jedem Spiel spielt eine Person allein gegen die beiden anderen. Sie heißt Alleinspieler.',
          'Die beiden anderen sind die Gegenspieler. Sie halten in diesem Spiel zusammen.',
        ],
      },
      {
        kind: 'text',
        title: 'Wer gewinnt?',
        body: [
          'Gespielt wird in Stichen: Jeder legt reihum eine Karte, die höchste gewinnt alle drei Karten.',
          'Am Ende zählt man die Augen in den gewonnenen Stichen. Insgesamt gibt es 120 Augen.',
          'Der Alleinspieler braucht mindestens 61 Augen. Die Gegenspieler gewinnen schon mit 60.',
        ],
      },
      {
        kind: 'text',
        title: 'Was macht das Spiel spannend?',
        body: [
          'Beim Reizen schätzt du ab, wie gut dein Blatt ist. Traust du dir zu, allein zu gewinnen, bietest du mit.',
          'Beim Spielen merkst du dir, welche Karten schon gefallen sind, und arbeitest als Gegenspieler mit deinem Partner zusammen.',
          'Jedes Spiel bringt Punkte auf die Liste. Ein Abend hat viele Spiele, und am Ende gewinnt, wer die meisten Punkte gesammelt hat.',
          'Glück beim Kartengeben gehört dazu, aber auf Dauer gewinnt, wer gut reizt und klug spielt.',
        ],
      },
      {
        kind: 'quiz',
        title: 'Kurze Frage',
        question: 'Der Alleinspieler hat am Ende genau 60 Augen. Wer hat gewonnen?',
        options: ['Der Alleinspieler', 'Die Gegenspieler', 'Niemand, unentschieden'],
        answer: 1,
        explain:
          'Der Alleinspieler braucht 61 Augen. Mit 60 Augen haben die Gegenspieler gewonnen.',
      },
      {
        kind: 'quiz',
        title: 'Noch eine',
        question: 'Wie viele Karten hat jeder auf der Hand?',
        options: ['8', '10', '12'],
        answer: 1,
        explain: 'Jeder bekommt 10 Karten. 3 × 10 = 30, die übrigen 2 bilden den Skat.',
      },
    ],
  },
  {
    id: 'augen',
    title: 'Karten und Augen',
    summary: 'Welche Karte wie viel zählt.',
    steps: [
      {
        kind: 'text',
        title: 'Vier Farben',
        cards: '♣A ♠A ♥A ♦A',
        body: [
          'Es gibt vier Farben: Kreuz, Pik, Herz und Karo. Im deutschen Blatt heißen sie Eichel, Grün, Rot und Schellen.',
          'Jede Farbe hat acht Karten: Ass, Zehn, König, Dame, Bube, Neun, Acht und Sieben.',
        ],
      },
      {
        kind: 'text',
        title: 'Was die Karten zählen',
        cards: '♣A ♣10 ♣K ♣D ♣B ♣9 ♣8 ♣7',
        body: [
          'Ass 11, Zehn 10, König 4, Dame 3, Bube 2.',
          'Neun, Acht und Sieben zählen nichts.',
          'Merke: Asse und Zehnen sind die wertvollen Karten. Um sie dreht sich das ganze Spiel.',
        ],
      },
      {
        kind: 'quiz',
        title: 'Augen zählen',
        question: 'Wie viele Augen liegen in diesem Stich?',
        cards: '♠A ♠10 ♠K',
        options: ['21', '25', '24'],
        answer: 1,
        explain: 'Ass 11 + Zehn 10 + König 4 = 25 Augen.',
      },
      {
        kind: 'quiz',
        title: 'Und hier?',
        question: 'Wie viele Augen liegen in diesem Stich?',
        cards: '♥D ♥B ♥7',
        options: ['5', '6', '12'],
        answer: 0,
        explain: 'Dame 3 + Bube 2 + Sieben 0 = 5 Augen.',
      },
    ],
  },
  {
    id: 'bedienen',
    title: 'Stiche und Bedienen',
    summary: 'Welche Karte du legen darfst und wer den Stich bekommt.',
    steps: [
      {
        kind: 'text',
        title: 'Bedienen',
        body: [
          'Wer zuerst eine Karte legt, spielt aus. Die anderen müssen dieselbe Farbe legen, wenn sie können. Das heißt bedienen.',
          'Wer die Farbe nicht hat, darf jede beliebige Karte legen.',
          'In diesem Kapitel lassen wir die Buben noch weg. Um die kümmern wir uns im nächsten.',
        ],
      },
      {
        kind: 'text',
        title: 'Die Reihenfolge',
        cards: '♥A ♥10 ♥K ♥D ♥9 ♥8 ♥7',
        body: [
          'Innerhalb einer Farbe gilt: Ass, Zehn, König, Dame, Neun, Acht, Sieben. Die Zehn ist also stärker als der König!',
          'Den Stich bekommt die höchste Karte der Farbe, die ausgespielt wurde. Eine Karte einer anderen Farbe gewinnt nie, außer sie ist Trumpf.',
        ],
      },
      {
        kind: 'karte',
        title: 'Bedienen üben',
        question: 'Jo spielt die Herz-Neun aus. Welche Karte darfst du legen?',
        hand: '♥K ♠A ♠10 ♦7 ♣8',
        trick: '♥9',
        game: GRAND,
        goal: 'erlaubt',
        solution: '♥K',
        explain:
          'Du hast noch eine Herz-Karte, also musst du Herz bedienen. Auch das schöne Pik-Ass darfst du jetzt nicht legen.',
      },
      {
        kind: 'karte',
        title: 'Keine passende Farbe',
        question: 'Jo spielt die Pik-Sieben aus. Welche Karte darfst du legen?',
        hand: '♥K ♥A ♦7 ♣8',
        trick: '♠7',
        game: GRAND,
        goal: 'erlaubt',
        solution: '♥K ♥A ♦7 ♣8',
        explain: 'Du hast kein Pik. Dann darfst du jede Karte legen.',
      },
      {
        kind: 'stich',
        title: 'Wer bekommt den Stich?',
        question: 'Karo wurde ausgespielt. Tippe die Karte an, die den Stich gewinnt.',
        trick: '♦K ♦10 ♠A',
        game: GRAND,
        solution: '♦10',
        explain:
          'Das Pik-Ass ist zwar ein Ass, aber die falsche Farbe. Die Karo-Zehn ist die höchste Karo-Karte.',
      },
      {
        kind: 'karte',
        title: 'Vorne liegen',
        question: 'Jo spielt die Kreuz-Dame aus. Mit welcher Karte liegst du vorn?',
        hand: '♣10 ♣9 ♥A ♠K',
        trick: '♣D',
        game: GRAND,
        goal: 'vorn',
        solution: '♣10',
        explain:
          'Die Zehn ist höher als die Dame. Das Herz-Ass darfst du gar nicht legen: Du musst Kreuz bedienen.',
      },
    ],
  },
  {
    id: 'trumpf',
    title: 'Trumpf und Buben',
    summary: 'Die stärksten Karten im Spiel.',
    steps: [
      {
        kind: 'text',
        title: 'Die Buben',
        cards: '♣B ♠B ♥B ♦B',
        body: [
          'In den meisten Spielen gibt es Trumpf. Ein Trumpf schlägt jede Karte einer anderen Farbe.',
          'Die vier Buben sind immer die höchsten Trümpfe, in dieser Reihenfolge: Kreuz, Pik, Herz, Karo.',
        ],
      },
      {
        kind: 'text',
        title: 'Das Farbspiel',
        cards: '♣B ♠B ♥B ♦B ♥A ♥10 ♥K ♥D ♥9 ♥8 ♥7',
        body: [
          'Im Farbspiel bestimmt der Alleinspieler eine Trumpffarbe, zum Beispiel Herz.',
          'Dann sind die vier Buben und alle Herz-Karten Trumpf, zusammen 11 Trümpfe, von stark nach schwach so wie hier.',
          'Wichtig: Ein Bube gehört nicht mehr zu seiner Farbe. Der Pik-Bube ist ein Trumpf, keine Pik-Karte.',
        ],
      },
      {
        kind: 'stich',
        title: 'Trumpf sticht',
        question: 'Herz ist Trumpf. Wer bekommt diesen Stich?',
        trick: '♠A ♠10 ♥7',
        game: HERZ,
        solution: '♥7',
        explain:
          'Die Herz-Sieben ist ein Trumpf und schlägt sogar das Pik-Ass. Das nennt man stechen.',
      },
      {
        kind: 'stich',
        title: 'Buben sind höher',
        question: 'Herz ist Trumpf. Wer bekommt diesen Stich?',
        trick: '♥A ♦B ♥10',
        game: HERZ,
        solution: '♦B',
        explain: 'Der Karo-Bube ist der kleinste Bube, aber jeder Bube ist höher als das Herz-Ass.',
      },
      {
        kind: 'karte',
        title: 'Stechen',
        question:
          'Herz ist Trumpf. Jo spielt das Pik-Ass aus, du hast kein Pik. Mit welcher Karte liegst du vorn?',
        hand: '♥8 ♣A ♦10 ♦7',
        trick: '♠A',
        game: HERZ,
        goal: 'vorn',
        solution: '♥8',
        explain:
          'Du hast kein Pik, darfst also stechen. Die kleine Herz-Acht ist Trumpf und schlägt das Ass.',
      },
      {
        kind: 'karte',
        title: 'Die Falle',
        question: 'Herz ist Trumpf. Jo spielt den Kreuz-Buben aus. Welche Karte darfst du legen?',
        hand: '♥10 ♠B ♣A ♣7',
        trick: '♣B',
        game: HERZ,
        goal: 'erlaubt',
        solution: '♥10 ♠B',
        explain:
          'Ein Bube ist Trumpf, also wurde Trumpf ausgespielt. Du musst Trumpf zugeben: einen Buben oder eine Herz-Karte. Das Kreuz-Ass ist kein Trumpf.',
      },
      {
        kind: 'text',
        title: 'Grand und Null',
        body: [
          'Beim Grand sind nur die vier Buben Trumpf. Alle vier Farben sind dann gleich viel wert.',
          'Beim Null gibt es gar keinen Trumpf. Der Alleinspieler gewinnt nur, wenn er keinen einzigen Stich bekommt.',
        ],
      },
    ],
  },
  {
    id: 'reizen',
    title: 'Reizen',
    summary: 'Wie entschieden wird, wer allein spielt.',
    steps: [
      {
        kind: 'text',
        title: 'Wozu reizen?',
        body: [
          'Bevor gespielt wird, wird gereizt. So wird entschieden, wer Alleinspieler wird.',
          'Man bietet Zahlen: 18, 20, 22, 23, 24, 27, 30 und so weiter. Wer am meisten bietet, spielt allein.',
          'Du darfst nur so hoch reizen, wie dein Spiel wert ist. Sonst hast du dich überreizt und verlierst.',
        ],
      },
      {
        kind: 'text',
        title: 'Wer fängt an?',
        body: [
          'Links neben dem Geber sitzt die Vorhand, dann kommt Mittelhand, dann Hinterhand. Hinterhand ist der Geber selbst.',
          'Mittelhand fragt zuerst die Vorhand: „18?“ Vorhand antwortet „Ja“ oder „Passe“. Wer passt, ist raus.',
          'Danach reizt Hinterhand gegen den, der übrig ist. Wer am Ende übrig bleibt, wird Alleinspieler.',
        ],
      },
      {
        kind: 'text',
        title: 'Was ist ein Spiel wert?',
        cards: '♣B ♠B',
        body: [
          'Jede Spielart hat einen Grundwert: Karo 9, Herz 10, Pik 11, Kreuz 12, Grand 24.',
          'Dazu kommen die Spitzen: die obersten Trümpfe, die du lückenlos hast, angefangen beim Kreuz-Buben.',
          'Beispiel: Du hast Kreuz-Bube und Pik-Bube, aber nicht den Herz-Buben. Das heißt „mit 2“. Rechne 2 + 1 = 3 Stufen.',
          'Mit Kreuz als Trumpf ist das Spiel dann 3 × 12 = 36 wert.',
        ],
      },
      {
        kind: 'text',
        title: 'Mit oder ohne',
        body: [
          'Fehlt dir der Kreuz-Bube, zählst du, wie viele oberste Trümpfe dir fehlen.',
          'Hast du weder Kreuz- noch Pik-Buben, aber den Herz-Buben, heißt das „ohne 2“. Das zählt genauso viel wie „mit 2“.',
        ],
      },
      {
        kind: 'quiz',
        title: 'Rechnen',
        question:
          'Du hast den Kreuz-Buben, aber nicht den Pik-Buben. Du möchtest Herz spielen. Was ist dein Spiel wert?',
        cards: '♣B ♥B ♥A ♥10',
        options: ['10', '20', '30'],
        answer: 1,
        explain: '„Mit 1“, also 1 + 1 = 2 Stufen. 2 × 10 = 20.',
      },
      {
        kind: 'quiz',
        title: 'Ohne Buben',
        question:
          'Du hast keinen einzigen Buben, aber das Pik-Ass. Du möchtest Pik spielen. Was ist dein Spiel wert?',
        cards: '♠A ♠10 ♠K ♠D',
        options: ['22', '44', '55'],
        answer: 2,
        explain: 'Dir fehlen die vier Buben: „ohne 4“, also 4 + 1 = 5 Stufen. 5 × 11 = 55.',
      },
      {
        kind: 'quiz',
        title: 'Der Anfang',
        question: 'Mit welchem Wert beginnt das Reizen?',
        options: ['10', '18', '20'],
        answer: 1,
        explain:
          '18 ist der kleinste Reizwert. Das kleinste Spiel ist Karo mit oder ohne 1: 2 × 9 = 18.',
      },
      {
        kind: 'text',
        title: 'Ein Tipp',
        body: [
          'Sag immer nur den nächsten Wert, nicht gleich deinen höchsten. So verrätst du wenig über dein Blatt.',
          'Im Spiel rechnet dir der Trainer vor, bis wohin du mitgehen kannst.',
        ],
      },
    ],
  },
  {
    id: 'skat',
    title: 'Skat, Drücken, Ansagen',
    summary: 'Was der Alleinspieler vor dem ersten Stich macht.',
    steps: [
      {
        kind: 'text',
        title: 'Der Skat',
        body: [
          'Wer das Reizen gewinnt, darf den Skat aufnehmen. Dann hat er 12 Karten und legt zwei davon verdeckt wieder weg. Das heißt drücken.',
          'Die gedrückten Karten zählen am Ende für den Alleinspieler.',
          'Danach sagt er an, was gespielt wird: eine Trumpffarbe, Grand oder Null.',
        ],
      },
      {
        kind: 'text',
        title: 'Was drückt man?',
        body: [
          'Keine Trümpfe! Die brauchst du zum Stechen.',
          'Gut sind Zehnen ohne das Ass dazu, denn die gehen im Spiel leicht verloren. Im Skat sind ihre Augen dir sicher.',
          'Gut sind auch einzelne Karten einer Farbe: Danach ist die Farbe frei, und du kannst dort mit Trumpf stechen.',
        ],
      },
      {
        kind: 'quiz',
        title: 'Drücken üben',
        question: 'Herz ist Trumpf. Welche zwei Karten drückst du am besten?',
        cards: '♠10 ♠8 ♥A ♣B',
        options: ['Pik-Zehn und Pik-Acht', 'Herz-Ass und Kreuz-Bube', 'Kreuz-Bube und Pik-Acht'],
        answer: 0,
        explain:
          'Die Pik-Zehn ohne Pik-Ass ist gefährdet. Im Skat bringt sie dir sicher 10 Augen. Danach hast du kein Pik mehr und kannst Pik stechen.',
      },
      {
        kind: 'text',
        title: 'Hand spielen',
        body: [
          'Du darfst auch ohne den Skat spielen. Das heißt Hand und zählt eine Stufe mehr.',
          'Das ist riskanter, weil du dein Blatt nicht verbessern kannst. Für den Anfang: lieber den Skat aufnehmen.',
        ],
      },
      {
        kind: 'quiz',
        title: 'Hand rechnen',
        question: 'Du spielst Kreuz „mit 1“ und Hand. Was ist das Spiel wert?',
        options: ['24', '36', '48'],
        answer: 1,
        explain: '„Mit 1“ ergibt 2 Stufen, Hand eine dazu: 3 Stufen. 3 × 12 = 36.',
      },
    ],
  },
  {
    id: 'gewinnen',
    title: 'Gewinnen und Punkte',
    summary: 'Wie abgerechnet wird.',
    steps: [
      {
        kind: 'text',
        title: 'Die Abrechnung',
        body: [
          'Nach 10 Stichen werden die Augen gezählt. Der Alleinspieler braucht 61.',
          'Gewinnt er, bekommt er den Spielwert plus 50 Punkte.',
          'Verliert er, werden ihm der doppelte Spielwert plus 50 abgezogen, und die beiden anderen bekommen je 40 Punkte.',
          'So zählt man nach Seeger-Fabian, wie es auch in Turnieren üblich ist.',
        ],
      },
      {
        kind: 'text',
        title: 'Schneider und Schwarz',
        body: [
          'Bekommt eine Seite 30 Augen oder weniger, ist sie Schneider. Das zählt eine Stufe mehr.',
          'Bekommt eine Seite gar keinen Stich, ist sie schwarz. Das zählt noch eine Stufe mehr.',
          'Überreizt: Ist dein Spiel am Ende weniger wert als dein Gebot, hast du verloren, egal wie viele Augen du hast.',
        ],
      },
      {
        kind: 'quiz',
        title: 'Gewonnen',
        question:
          'Du spielst Herz „mit 1“ und gewinnst ohne Schneider. Wie viele Punkte bekommst du?',
        options: ['20', '70', '40'],
        answer: 1,
        explain: 'Das Spiel ist 2 × 10 = 20 wert. Plus 50 für den Sieg: 70 Punkte.',
      },
      {
        kind: 'quiz',
        title: 'Verloren',
        question: 'Du verlierst ein Spiel, das 24 wert ist. Was passiert?',
        options: [
          'Dir werden 24 Punkte abgezogen.',
          'Dir werden 98 Punkte abgezogen, die anderen bekommen je 40.',
          'Die anderen bekommen je 24 Punkte.',
        ],
        answer: 1,
        explain: '2 × 24 + 50 = 98 Punkte Abzug. Die beiden Gegenspieler bekommen je 40 Punkte.',
      },
      {
        kind: 'text',
        title: 'Geschafft!',
        body: [
          'Du kennst jetzt die Grundregeln. Probier sie in einem Lernspiel aus.',
          'Der Trainer erklärt dir dort jeden Zug, und du kannst jederzeit einen Begriff antippen.',
        ],
      },
    ],
  },
];
