// @ts-check
// Perguntas de exemplo em inglês.
// Usadas só na primeira execução, quando ainda não há perguntas salvas. Só dados.

/** @typedef {import('../../../../entities/question/index.js').Question} Question */
/** @typedef {Omit<import('../../../../entities/question/index.js').MultipleQuestion, 'id' | 'createdAt'>} MultipleSample */
/** @typedef {Omit<import('../../../../entities/question/index.js').CompleteQuestion, 'id' | 'createdAt'>} CompleteSample */
/** @typedef {Omit<import('../../../../entities/question/index.js').PerformQuestion, 'id' | 'createdAt'>} PerformSample */
/** @typedef {MultipleSample | CompleteSample | PerformSample} Sample */

/** @type {(text: string, options: string[], correct: number) => MultipleSample} */
const m = (text, options, correct) => ({ type: 'multiple', text, options, correct });
/** @type {(text: string, blanks: string[][]) => CompleteSample} */
const c = (text, blanks) => ({ type: 'complete', text, blanks });
/** @type {(text: string, ...hints: string[]) => PerformSample} */
const i = (text, ...hints) => ({ type: 'mimic', text, hints });
/** @type {(text: string, ...hints: string[]) => PerformSample} */
const d = (text, ...hints) => ({ type: 'draw', text, hints });

/** @type {readonly Sample[]} */
export const ENGLISH = Object.freeze([
  m('What is the largest planet in the Solar System?', ['Earth', 'Jupiter', 'Saturn', 'Mars'], 1),
  m('How many legs does a spider have?', ['6', '8', '10', '12'], 1),
  m('What is the capital of Brazil?', ['Rio de Janeiro', 'São Paulo', 'Brasília', 'Salvador'], 2),
  m('What color do you get by mixing blue and yellow?', ['Green', 'Purple', 'Orange', 'Brown'], 0),
  m('How many days are there in a leap year?', ['364', '365', '366', '367'], 2),
  m('Which animal is known as the "king of the jungle"?', ['Tiger', 'Elephant', 'Lion', 'Gorilla'], 2),
  m("Which chemical element has the symbol 'Au'?", ['Silver', 'Gold', 'Aluminum', 'Argon'], 1),
  m('In what year did humans first walk on the Moon?', ['1965', '1969', '1972', '1959'], 1),
  m('What is the longest bone in the human body?', ['Humerus', 'Tibia', 'Femur', 'Radius'], 2),
  m("What is the largest ocean on Earth?", ['Atlantic', 'Indian', 'Arctic', 'Pacific'], 3),
  m('How many sides does a heptagon have?', ['6', '7', '8', '9'], 1),
  m('Which country had the largest population in the world in 2024?', ['China', 'India', 'United States', 'Indonesia'], 1),

  c('The sun rises in the ___ and sets in the ___.', [['east'], ['west']]),
  c('An apple a day keeps the ___ away.', [['doctor']]),
  c('The ___ is the natural satellite of the Earth.', [['moon']]),
  c('A week has ___ days.', [['7', 'seven']]),
  c('The chemical formula for water is ___.', [['h2o']]),
  c("Don't count your chickens before they ___.", [['hatch']]),
  c('The process plants use to make energy from light is called ___.', [['photosynthesis']]),
  c('The human heart has ___ chambers: two atria and two ___.', [['4', 'four'], ['ventricles']]),

  i('Elephant', 'Animal', 'It is very big', 'It has a trunk'),
  i('Monkey', 'Animal', 'Lives in trees', 'Loves bananas'),
  i('Chicken', 'Animal', 'Has feathers', 'Lays eggs'),
  i('Brushing teeth', 'Action', 'Done in the bathroom', 'Uses toothpaste'),
  i('Driving a car', 'Action', 'Uses a steering wheel', 'You need a license'),
  i('Fishing', 'Action', 'Done at a river or the sea', 'Uses a rod and a hook'),
  i('Dog', 'Animal', "Man's best friend", 'Barks'),
  i('Playing guitar', 'Action', 'Music', 'String instrument'),
  i('Swimming', 'Action', 'Done in the water', 'Pool sport'),
  i('Sleeping', 'Action', 'Done at night', 'In bed'),
  i('Astronaut', 'Job', 'Wears a helmet', 'Goes to space'),
  i('Penguin', 'Animal', 'Lives on the ice', 'Waddles'),
  i('Making pizza', 'Action', 'Italian food', 'Stretch the dough and bake it'),
  i('Painter', 'Job', 'Uses a brush', 'Works with paint'),
  i('Diver', 'Job', 'Stays underwater', 'Uses an oxygen tank'),
  i('Tightrope walker', 'Circus', 'Needs balance', 'Walks on a rope'),
  i('Dentist', 'Job', 'Takes care of teeth', 'Uses a drill'),
  i('Photographer', 'Job', 'Uses a camera', 'Asks you to smile'),

  d('House', 'Place', 'Has a roof', 'Where people live'),
  d('Sun', 'Nature', 'Up in the sky', 'Warms up the day'),
  d('Tree', 'Nature', 'Has a trunk', 'Gives shade and fruit'),
  d('Cat', 'Animal', 'Says meow', 'Has whiskers'),
  d('Bicycle', 'Vehicle', 'Has two wheels', 'You pedal it'),
  d('Umbrella', 'Object', 'Used when it rains', 'Opens and closes'),
  d('Airplane', 'Vehicle', 'It flies', 'Has wings and a pilot'),
  d('Fish', 'Animal', 'Lives in the water', 'Has fins'),
  d('Birthday cake', 'Food', 'Sweet', 'Has candles'),
  d('Castle', 'Place', 'Has towers', 'Where the king lives'),
  d('Rocket', 'Vehicle', 'Goes to space', 'Fire comes out the bottom'),
  d('Glasses', 'Object', 'Worn on the face', 'Help you see'),
  d('Clock', 'Object', 'Has hands', 'Tells the time'),
  d('Boat', 'Vehicle', 'Moves on water', 'May have a sail'),
  d('Ice cream', 'Food', 'Cold', 'Comes in a cone'),
  d('Mountain', 'Nature', 'Very tall', 'You can climb it'),
]);
