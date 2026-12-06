/** The places on Fraction Island: names, look, and what Captain Pi says about them. */
(function (FI) {
  'use strict';

  const { F } = FI.fractions;

  const PLACES = [
    {
      id: 'pizza',
      name: 'Pizza Parlor',
      icon: '🍕',
      theme: 'theme-pizza',
      roundIcon: '🍕',
      skill: 'What a fraction means: equal parts, top and bottom numbers.',
      intro: [
        ['Welcome to the *Pizza Parlor*! The animals are hungry!'],
        ['In ', F(3, 4), ' the *bottom* number says how many *equal* slices. The *top* number says how many slices we use.'],
      ],
      praise: ['Yum! Perfect pizza!', 'Delicious!', 'The customer loves it!', 'Mamma mia, that\'s right!'],
    },
    {
      id: 'cake',
      name: 'Cake Factory',
      icon: '🍰',
      theme: 'theme-cake',
      roundIcon: '🍰',
      skill: 'Equivalent fractions: 1/2 = 2/4 = 4/8.',
      intro: [
        ['The *Cake Factory* has a magic cutting machine!'],
        ['When we cut every piece smaller, the amount of frosting stays the *same*. So ', F(1, 2), ' is the same as ', F(2, 4), '!'],
      ],
      praise: ['Sweet! That\'s right!', 'Frosting-tastic!', 'You\'re a cake genius!', 'Yummy and correct!'],
    },
    {
      id: 'harbor',
      name: 'Windy Harbor',
      icon: '⛵',
      theme: 'theme-harbor',
      roundIcon: '⛵',
      skill: 'Comparing fractions, with < > and =.',
      intro: [
        ['Welcome to *Windy Harbor*! It\'s boat race day!'],
        ['Each boat sails its fraction of the way to Treasure Rock. The bigger the fraction, the farther it goes!'],
      ],
      praise: ['Full speed ahead! Correct!', 'Ahoy, you got it!', 'What a race!', 'Splendid sailing!'],
    },
    {
      id: 'potion',
      name: 'Potion Tower',
      icon: '🧪',
      theme: 'theme-potion',
      roundIcon: '🧪',
      skill: 'Adding fractions with the same bottom number.',
      intro: [
        ['Welcome to the *Potion Tower*! Let\'s brew some magic!'],
        ['Pour ', F(2, 8), ' and ', F(3, 8), ' together and you get ', F(5, 8), '. Same bottom number? Just add the tops!'],
      ],
      praise: ['Magical! It worked!', 'Abracadabra, correct!', 'Bubbling brilliant!', 'Perfect potion!'],
    },
    {
      id: 'pirate',
      name: 'Pirate Cove',
      icon: '🦀',
      theme: 'theme-pirate',
      roundIcon: '💣',
      skill: 'Everything together: a boss battle!',
      intro: [
        ['Arr! *Captain Pinch* the crab stole our treasure!'],
        ['Answer right to fire cream pies at his ship. Use everything you learned!'],
      ],
      praise: ['Direct hit!', 'Splat! Bullseye!', 'Take that, Captain Pinch!', 'Boom! Great answer!'],
      boss: true,
    },
  ];

  const byId = Object.fromEntries(PLACES.map((p) => [p.id, p]));

  FI.places = { list: PLACES, byId };
})(globalThis.FI = globalThis.FI || {});
