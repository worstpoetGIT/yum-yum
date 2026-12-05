import test from 'node:test'
import assert from 'node:assert/strict'
import { coverFor, ingredientIcon } from '../src/icons.js'

// every picture must be right or neutral: these are the traps found while writing the rules
test('ingredient pictures are right, or a neutral bowl, never a wrong drawing', () => {
  const cases = {
    'Eggs': 'i-eggs', 'Hard-boiled eggs': 'i-eggs', 'Brinjal (cubed)': 'i-bowl', 'Eggplant': 'i-bowl', 'Chickpeas': 'i-seeds|#c9a06a', 'Green peas': 'i-pea',
    'Nutmeg': 'i-bowl', 'Cashews (kaju)': 'i-nut', 'Dried red chillies': 'i-chilli|#c8342a', 'Green chillies, slit': 'i-chilli',
    'Red chilli powder': 'i-powder|#d8412f', 'Kashmiri red chilli powder': 'i-powder|#d8412f', 'Turmeric powder (pasupu)': 'i-powder|#f0b81c',
    'Coriander leaves': 'i-leaf', 'Coriander powder': 'i-powder|#b99a4a', 'Ginger garlic paste': 'i-jar|#d9d19a', 'Garlic cloves': 'i-garlic', 'Cloves (laung)': 'i-clove',
    'Sole fish (manthal)': 'i-fish', 'Basmati rice': 'i-rice', 'Toor dal': 'i-seeds|#e2b04a', 'Curry leaves': 'i-bay|#3f8f3a', 'Bay leaves': 'i-bay',
    'Biryani masala powder': 'i-powder|#8a5a2e', 'Milk powder': 'i-powder|#f7f1df', 'Warm milk': 'i-milk', 'Paneer (cottage cheese)': 'i-paneer',
    'Chicken (curry cut)': 'i-chicken', 'Onions, thinly sliced': 'i-onion', 'Something unheard of': 'i-bowl',
  }
  for (const [name, want] of Object.entries(cases)) assert.equal(ingredientIcon(name), want, name)
})

test('covers show the finished dish by name, then by category', () => {
  assert.equal(coverFor({ title: 'Hyderabadi Chicken Dum Biryani' }), 'c-rice-yellow-chicken')
  assert.equal(coverFor({ title: 'Vegetable Sambar' }), 'c-bowl-yellow-veg')
  assert.equal(coverFor({ title: 'Egg Curry' }), 'c-bowl-red-egg')
  assert.equal(coverFor({ title: 'Kerala Fish Curry', category: 'Curry' }), 'c-bowl-red-fish')
  assert.equal(coverFor({ title: 'Mango Lassi' }), 'd-lassi')
  assert.equal(coverFor({ title: 'Mystery', category: 'Breakfast' }), 'd-plate')
})

test('the dish picture shows what is really in it', async () => {
  const { coverFor } = await import('../src/icons.js')
  const I = (...a) => a.map(([name, grams]) => ({ name, grams }))
  const c = (title, category, ...ings) => coverFor({ title, category, tags: [], ingredients: I(...ings) })
  assert.equal(c('Hyderabadi Hara Chicken Curry', 'Curry', ['Coriander leaves', 65], ['Chicken', 500]), 'c-bowl-green-chicken') // not paneer
  assert.equal(c('Palak Paneer', 'Curry', ['Spinach', 300], ['Paneer', 200]), 'c-bowl-green-paneer')
  assert.equal(c('Kerala Thick Fish Curry', 'Curry', ['Sole fish', 500]), 'c-bowl-red-fish') // "Kerala" is not "eral" (prawn)
  assert.equal(c('Mutton Rogan Josh', 'Curry', ['Mutton', 700]), 'c-bowl-red-mutton')
  assert.equal(c('Chicken Korma', 'Curry', ['Chicken', 600]), 'c-bowl-white-chicken')
  assert.equal(c('Veg Biryani', 'Rice', ['Basmati rice', 500], ['Carrot', 100]), 'c-rice-yellow-veg') // no chicken legs
  assert.equal(c('Egg Biryani', 'Rice', ['Basmati rice', 500], ['Eggs', 300]), 'c-rice-yellow-egg')
  assert.equal(c('Butter Chicken', 'Curry', ['Chicken masala powder', 10], ['Chicken', 600]), 'c-bowl-red-chicken')
  assert.equal(c('Chicken 65 Fry', 'Starter', ['Chicken', 500]), 'c-plate-dry-chicken') // dry dish: chicken on a plate, not gravy
  assert.equal(c('Dal Tadka', 'Soup', ['Toor dal', 200]), 'd-dal')
})

test('a sandwich is a sandwich (not a palak curry), with its filling; other dishes by what they are', () => {
  const sand = { title: 'Cafe Style Palak Corn Cheese Sandwich', category: 'Breakfast', ingredients: [{ name: 'Butter' }, { name: 'Frozen corn' }, { name: 'Spinach' }, { name: 'Cheese slices' }, { name: 'Bread slices' }] }
  assert.equal(coverFor(sand), 'c-sand-green-cheese')
  assert.equal(coverFor({ title: 'Bombay Veg Sandwich', ingredients: [{ name: 'Tomato' }] }), 'c-sand-red-plain')
  assert.equal(coverFor({ title: 'Chicken Burger' }), 'd-burger')
  assert.equal(coverFor({ title: 'Paneer Tikka Pizza' }), 'd-pizza')
  assert.equal(coverFor({ title: 'Chicken Kathi Roll' }), 'd-wrap')
  assert.equal(coverFor({ title: 'Aloo Paratha' }), 'd-roti')
  assert.equal(coverFor({ title: 'White Sauce Pasta' }), 'd-pasta')
  assert.equal(coverFor({ title: 'Rava Idli' }), 'd-idli')
  assert.equal(coverFor({ title: 'Punjabi Samosa' }), 'd-samosa')
  assert.equal(coverFor({ title: 'Palak Paneer' }), 'c-bowl-green-paneer') // still a curry
  assert.equal(ingredientIcon('Frozen corn'), 'i-corn')
  assert.equal(ingredientIcon('Corn flour'), 'i-flour')
  assert.equal(ingredientIcon('Cheese slices'), 'i-cheese')
  assert.equal(ingredientIcon('Bread slices'), 'i-bread')
})

test('the reader\'s description of the dish decides the picture', () => {
  const P = (form, main = 'none', colour = 'red', cheese = false) => coverFor({ title: 'Anything Palak Curry', picture: { form, main, colour, cheese } })
  assert.equal(P('sandwich', 'veg', 'green', true), 'c-sand-green-cheese') // even with "Palak Curry" in the name
  assert.equal(P('curry_bowl', 'chicken', 'green'), 'c-bowl-green-chicken')
  assert.equal(P('rice', 'mutton', 'yellow'), 'c-rice-yellow-mutton')
  assert.equal(P('dry_plate', 'chicken'), 'c-plate-dry-chicken')
  assert.equal(P('fried_snack'), 'd-fritters'); assert.equal(P('samosa'), 'd-samosa'); assert.equal(coverFor({ title: 'Masala Vada' }), 'd-fritters')
  assert.equal(P('curry_bowl', 'egg', 'brown'), 'c-bowl-red-egg')
  assert.equal(coverFor({ title: 'Egg Curry', picture: { form: 'nonsense' } }), 'c-bowl-red-egg') // falls back to the words
})

test('sweets and drinks look like what they are, in their own colour; only hot things steam', async () => {
  const { coverSymbol } = await import('../src/icons.js')
  const c = (title, picture) => coverFor({ title, picture, tags: [] })
  assert.equal(c('White Christmas Cake'), 'c-sw-cake-white')
  assert.equal(c('White Christmas Cake', { form: 'dry_plate', main: 'none', colour: 'yellow' }), 'c-sw-cake-white') // the name wins over an old guess
  assert.equal(c('Chocolate Truffle Cake'), 'c-sw-cake-brown')
  assert.equal(c('Red Velvet Cupcakes'), 'c-sw-cupcake-red')
  assert.equal(c('Chocolate Chip Cookies'), 'c-sw-cookies-yellow')
  assert.equal(c('Fudgy Brownies'), 'c-sw-bars-brown')
  assert.equal(c('Kaju Barfi'), 'c-sw-bars-white')
  assert.equal(c('Apple Pie'), 'c-sw-pie-red')
  assert.equal(c('Mango Kulfi'), 'c-sw-ice-yellow')
  assert.equal(c('Fluffy Pancakes'), 'c-sw-pancakes-yellow')
  assert.equal(c('Hot Chocolate'), 'c-sw-mug-brown')
  assert.equal(c('Masala Chai'), 'c-sw-cup-yellow')
  assert.equal(c('Cappuccino'), 'c-sw-cup-brown')
  assert.equal(c('Strawberry Milkshake'), 'c-sw-shake-red')
  assert.equal(c('Watermelon Juice'), 'c-sw-juice-red')
  assert.equal(c('Mango Lassi'), 'd-lassi')
  assert.equal(c('Thai Fish Cakes', { form: 'fried_snack', main: 'fish', colour: 'yellow' }), 'd-fritters') // not a cake
  assert.equal(c('Chicken Pot Pie'), 'c-plate-dry-chicken')
  assert.equal(c('Grandma Special', { form: 'cake', main: 'none', colour: 'green' }), 'c-sw-cake-green') // by what the reader saw
  assert.equal(c('Morning Warmer', { form: 'hot_chocolate', main: 'none', colour: 'brown' }), 'c-sw-mug-brown')
  assert.match(coverSymbol('c-sw-mug-brown'), /M100 46C92/) // steam
  assert.doesNotMatch(coverSymbol('c-sw-cake-white'), /M100 46C92/)
  assert.doesNotMatch(coverSymbol('c-sw-shake-red'), /M100 46C92/)
  assert.equal(coverSymbol('c-sw-cake-purple'), null)
})
