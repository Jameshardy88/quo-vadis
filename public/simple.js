// Everyday things to do again and again. Nothing here is about any one family or place.
// Each is: key, name, what it is, picture, then extras. "home" means no drive, "any" means it's always open.
const it = (key, name, blurb, art, setting, more = {}) => ({ key, name, blurb, art, setting, ...more });
const free = true, any = true, home = true;
// The kind of day out, for the choices in Plan. Everything at home is "home" as well.
const KIND = {
  playground: 'active', woods: 'nature', puddles: 'nature', ducks: 'animals nature', bikes: 'active', picnic: 'nature food', football: 'active', kite: 'active nature', hunt: 'nature', geocache: 'nature active', birds: 'animals nature', river: 'nature', stars: 'nature', beach: 'nature', train: 'show',
  swimming: 'active', softplay: 'active', bowling: 'active', trampoline: 'active', climbing: 'active', skating: 'active', minigolf: 'active', skatepark: 'active',
  library: 'make', cinema: 'show', museum: 'museum', farm: 'animals', gardencentre: 'nature food', petshop: 'animals', charity: 'show', market: 'show food', pottery: 'make', grandparents: '',
  hotchoc: 'food nature', icecream: 'food', breakfast: 'food', pizza: 'food make', baking: 'food make',
  film: 'show', boardgames: '', den: 'make', crafts: 'make', treasure: 'active', disco: 'active', camp: 'nature', gardening: 'nature', science: 'make', show: 'show', lego: 'make',
};
export const SIMPLE = [
  ['Outdoors', [
    it('playground', 'Go to the playground', 'Swings, slides and climbing. Try one you haven\'t been to for a while.', 'swing', 'outdoor', { free, any }),
    it('woods', 'Woodland walk', 'Look for sticks, bugs and animal tracks, and build a den.', 'tree', 'outdoor', { free, any }),
    it('puddles', 'Puddle jumping', 'Wellies on, find the biggest puddle.', 'swim', 'outdoor', { free, any }),
    it('ducks', 'Feed the ducks', 'Take oats, peas or sweetcorn to the river or pond.', 'swim', 'outdoor', { free, any }),
    it('bikes', 'Bike or scooter ride', 'A traffic-free path or a quiet park is best.', 'bike', 'outdoor', { free, any }),
    it('picnic', 'Picnic', 'Pack some lunch and find a good spot.', 'hills', 'outdoor', { free, any }),
    it('football', 'Kickabout in the park', 'Take a ball and use jumpers for goalposts.', 'ball', 'outdoor', { free, any }),
    it('kite', 'Fly a kite', 'Pick a breezy day and a big open field.', 'hills', 'outdoor', { free, any }),
    it('hunt', 'Nature scavenger hunt', 'Write a list, such as a feather, a red leaf and a smooth stone.', 'tree', 'outdoor', { free, any }),
    it('geocache', 'Geocaching', 'Use a phone to find little hidden boxes near you.', 'signpost', 'outdoor', { free, any, ageMin: 4 }),
    it('birds', 'Birdwatching', 'See how many different birds you can spot.', 'owl', 'outdoor', { free, any }),
    it('river', 'Riverside walk', 'Watch the boats and count the bridges.', 'swim', 'outdoor', { free, any }),
    it('stars', 'Stargazing', 'Wrap up warm on a clear night and look for the moon and stars.', 'night', 'outdoor', { free, any, ageMin: 3 }),
    it('beach', 'Day at the beach', 'Sandcastles, paddling and chips.', 'swim', 'outdoor', { any }),
    it('train', 'Ride a train or bus', 'Just for fun. Pick a stop, look around and come back.', 'signpost', 'both'),
  ]],
  ['Get active', [
    it('swimming', 'Go swimming', 'Check the pool\'s family swim times before you go.', 'swim', 'indoor'),
    it('softplay', 'Soft play', 'A good one for wet days and lots of energy.', 'ball', 'indoor', { ageMax: 11 }),
    it('bowling', 'Bowling', 'Ask for the ramp and bumpers for little ones.', 'ball', 'indoor', { ageMin: 3 }),
    it('trampoline', 'Trampoline park', 'Look out for toddler sessions. You may need special socks.', 'ball', 'indoor', { ageMin: 3 }),
    it('climbing', 'Climbing wall', 'Many have easy walls for beginners.', 'hills', 'indoor', { ageMin: 4 }),
    it('skating', 'Ice or roller skating', 'Most rinks have aids to help small skaters balance.', 'ball', 'indoor', { ageMin: 4 }),
    it('minigolf', 'Mini golf', 'Play a round and let the winner choose the snack.', 'ball', 'both', { ageMin: 3 }),
    it('skatepark', 'Skate park', 'Take helmets and pads, and go early when it\'s quiet.', 'bike', 'outdoor', { free, any, ageMin: 5 }),
  ]],
  ['Out and about', [
    it('library', 'Visit the library', 'Choose new books, and ask about free story times.', 'book', 'indoor', { free }),
    it('cinema', 'Cinema trip', 'Weekend morning showings for children often cost less.', 'curtain', 'indoor', { ageMin: 3 }),
    it('museum', 'Local museum', 'Ask at the desk for a children\'s trail.', 'book', 'indoor'),
    it('farm', 'Visit a farm', 'Meet the animals and see what\'s new.', 'barn', 'outdoor'),
    it('gardencentre', 'Garden centre', 'Look at the fish, choose a plant and stop for cake.', 'snowdrop', 'both'),
    it('petshop', 'Look round a pet shop', 'Say hello to the rabbits and fish.', 'croc', 'indoor'),
    it('charity', 'Charity shop challenge', 'Give everyone a small amount to spend on one treasure.', 'arcade', 'indoor', { ageMin: 4 }),
    it('market', 'Market or car boot sale', 'Have a wander and pick up something tasty.', 'arcade', 'outdoor'),
    it('pottery', 'Paint some pottery', 'Paint a mug or plate and pick it up later.', 'cake', 'indoor', { ageMin: 2 }),
    it('grandparents', 'Visit family or friends', 'Call ahead and take some biscuits.', 'cake', 'both', { free }),
  ]],
  ['Food and treats', [
    it('hotchoc', 'Walk and a hot chocolate', 'A short stroll that ends somewhere warm.', 'cake', 'both'),
    it('icecream', 'Go for ice cream', 'Everyone chooses a flavour they\'ve never had.', 'cake', 'both'),
    it('breakfast', 'Breakfast out', 'Start the day at a café.', 'cake', 'indoor'),
    it('pizza', 'Make your own pizza', 'Set out the toppings and let everyone design one.', 'cake', 'indoor', { any, home }),
    it('baking', 'Baking', 'Cakes, biscuits or bread. Lick the spoon.', 'cake', 'indoor', { any, home }),
  ]],
  ['At home', [
    it('film', 'Film night', 'Blankets, popcorn and lights down.', 'curtain', 'indoor', { free, any, home }),
    it('boardgames', 'Board games', 'Take turns to choose the game.', 'arcade', 'indoor', { free, any, home, ageMin: 3 }),
    it('den', 'Build a den', 'Sheets, chairs, cushions and torches.', 'hut', 'indoor', { free, any, home }),
    it('crafts', 'Craft box', 'Glue, paint, card and whatever is in the recycling.', 'book', 'indoor', { free, any, home, ageMin: 2 }),
    it('treasure', 'Treasure hunt', 'Hide clues around the house or garden.', 'signpost', 'both', { free, any, home, ageMin: 3 }),
    it('disco', 'Kitchen disco', 'Everyone picks a song.', 'night', 'indoor', { free, any, home }),
    it('camp', 'Camp in the garden', 'Or put the tent up in the living room.', 'hut', 'both', { free, any, home, ageMin: 3 }),
    it('gardening', 'Plant something', 'Try seeds in a pot, then watch them grow.', 'snowdrop', 'outdoor', { any, home }),
    it('science', 'Kitchen science', 'Make a volcano with vinegar and bicarbonate of soda.', 'arcade', 'indoor', { any, home, ageMin: 3 }),
    it('show', 'Put on a show', 'Dress up, make tickets and perform for everyone.', 'curtain', 'indoor', { free, any, home, ageMin: 3 }),
    it('lego', 'Building challenge', 'Pick a theme and see what everyone builds with bricks or boxes.', 'barn', 'indoor', { free, any, home, ageMin: 2 }),
  ]],
];

/** One of these as a full idea, or null. */
export const simpleIdea = (key) => {
  const s = SIMPLE.flatMap(([, l]) => l).find((x) => x.key === key);
  if (!s) return null;
  const { name, blurb, art, setting, ageMin = null, ageMax = null } = s;
  const types = [...KIND[key].split(' '), s.home && 'home'].filter(Boolean);
  return { name, blurb, art, setting, types, ageMin: ageMin ?? (ageMax == null ? null : 0), ageMax: ageMax ?? (ageMin == null ? null : 17),
    tickets: s.free ? [{ from: 0, to: 120, price: 0 }] : [], days: s.any ? [0, 1, 2, 3, 4, 5, 6] : null, driveUs: s.home ? 0 : null, place: s.home ? 'At home' : '' };
};
