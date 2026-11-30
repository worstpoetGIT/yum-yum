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
  assert.equal(coverFor({ title: 'Hyderabadi Chicken Dum Biryani' }), 'd-biryani')
  assert.equal(coverFor({ title: 'Vegetable Sambar' }), 'd-dal')
  assert.equal(coverFor({ title: 'Egg Curry' }), 'd-egg')
  assert.equal(coverFor({ title: 'Kerala Fish Curry', category: 'Curry' }), 'd-curry')
  assert.equal(coverFor({ title: 'Mango Lassi' }), 'd-lassi')
  assert.equal(coverFor({ title: 'Mystery', category: 'Breakfast' }), 'd-plate')
})
