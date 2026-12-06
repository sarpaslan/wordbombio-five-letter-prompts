export interface Question {
  question: string;
  answers: string[];
}

export const QUESTION_LANGUAGE = "en-US";

export const QUESTIONS: readonly Question[] = [
  { question: "Capital of Peru?", answers: ["LIMA"] },
  { question: "Capital of Japan?", answers: ["TOKYO"] },
  { question: "Capital of Canada?", answers: ["OTTAWA"] },
  { question: "Capital of Australia?", answers: ["CANBERRA"] },
  { question: "Capital of Egypt?", answers: ["CAIRO"] },
  { question: "Capital of Kenya?", answers: ["NAIROBI"] },
  { question: "Capital of Norway?", answers: ["OSLO"] },
  { question: "Capital of Italy?", answers: ["ROME"] },
  { question: "Largest planet in the solar system?", answers: ["JUPITER"] },
  { question: "Which planet is called the red planet?", answers: ["MARS"] },
  { question: "Closest planet to the sun?", answers: ["MERCURY"] },
  { question: "Hottest planet in the solar system?", answers: ["VENUS"] },
  { question: "Star at the center of our solar system?", answers: ["SUN"] },
  { question: "Fastest land animal?", answers: ["CHEETAH"] },
  { question: "Tallest animal?", answers: ["GIRAFFE"] },
  { question: "Largest mammal?", answers: ["WHALE"] },
  { question: "Bird that can't fly and lives in Antarctica?", answers: ["PENGUIN"] },
  { question: "A baby cat is called a?", answers: ["KITTEN"] },
  { question: "A baby dog is called a?", answers: ["PUPPY"] },
  { question: "Largest ocean on Earth?", answers: ["PACIFIC"] },
  { question: "Longest river in Africa?", answers: ["NILE"] },
  { question: "Largest hot desert on Earth?", answers: ["SAHARA"] },
  { question: "Metal with the symbol Fe?", answers: ["IRON"] },
  { question: "Gas we breathe in to stay alive?", answers: ["OXYGEN"] },
  { question: "Frozen water?", answers: ["ICE"] },
  { question: "Organ that pumps blood?", answers: ["HEART"] },
  { question: "Mix blue and yellow and you get?", answers: ["GREEN"] },
  { question: "Color of a ripe banana?", answers: ["YELLOW"] },
  { question: "Shape with three sides?", answers: ["TRIANGLE"] },
  { question: "How many legs does a spider have?", answers: ["EIGHT"] },
  { question: "How many days are in a week?", answers: ["SEVEN"] },
  { question: "First month of the year?", answers: ["JANUARY"] },
  { question: "Opposite of north?", answers: ["SOUTH"] },
  { question: "Opposite of hot?", answers: ["COLD"] },
  { question: "Instrument with 88 keys?", answers: ["PIANO"] },
  { question: "Sport played at Wimbledon?", answers: ["TENNIS"] },
  { question: "Who wrote Hamlet?", answers: ["SHAKESPEARE"] },
  { question: "Currency of Japan?", answers: ["YEN"] },
  { question: "Main language spoken in Brazil?", answers: ["PORTUGUESE"] },
  { question: "Animal that says moo?", answers: ["COW", "CATTLE"] },
];
