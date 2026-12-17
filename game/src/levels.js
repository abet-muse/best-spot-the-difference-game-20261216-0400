// Frostlight: Second Snowfall — the three twin plates and their five
// differences each. Coordinates are fractions of the plate (x right,
// y down); r is the click radius as a fraction of plate width. Every
// difference is a whole object changing colour, shape or state, so a
// fair click anywhere on that object counts. The short chip text is
// what the found-list shows; the label is the full found message.
// subtletyRank orders the hunt: 1 is the subtlest difference in its
// scene (the hint lantern glows there first), 5 the most obvious.
// chapter/tagline carry the one-night arc — nightfall platform,
// warm glass, first light — so the three plates read as chapters
// of one storybook, each with its own lighting colour in the UI.

export const SCENES = [
  {
    id: "station",
    name: "Frostlight Station",
    short: "Frostlight Station",
    chapter: "Chapter One",
    tagline: "Nightfall on the platform",
    a: "assets/station-a.jpg",
    b: "assets/station-b.jpg",
    intro: "The night train is in, and something on the platform has changed.",
    diffs: [
      { x: 0.765, y: 0.14, r: 0.062, hitR: 0.075, subtletyRank: 4, label: "The full moon thinned to a crescent", chip: "Moon → crescent" },
      { x: 0.8, y: 0.66, r: 0.115, hitR: 0.13, subtletyRank: 5, label: "The locomotive turned crimson", chip: "Locomotive crimson" },
      { x: 0.385, y: 0.775, r: 0.056, hitR: 0.07, subtletyRank: 1, label: "The snowman's scarf turned teal", chip: "Scarf teal" },
      { x: 0.457, y: 0.465, r: 0.054, hitR: 0.065, subtletyRank: 2, label: "The signal lantern turned green", chip: "Signal green" },
      { x: 0.178, y: 0.24, r: 0.055, hitR: 0.08, subtletyRank: 3, label: "The tower clock went dark", chip: "Clock dark" },
    ],
  },
  {
    id: "glasshouse",
    name: "The Glasshouse",
    short: "The Glasshouse",
    chapter: "Chapter Two",
    tagline: "Warm glass, cold snow",
    a: "assets/glasshouse-a.jpg",
    b: "assets/glasshouse-b.jpg",
    intro: "Warm air, cold glass — and five quiet changes among the leaves.",
    diffs: [
      { x: 0.325, y: 0.68, r: 0.065, hitR: 0.075, subtletyRank: 5, label: "The white cat turned black", chip: "Cat black" },
      { x: 0.815, y: 0.87, r: 0.064, hitR: 0.07, subtletyRank: 2, label: "The watering can turned teal", chip: "Can teal" },
      { x: 0.105, y: 0.708, r: 0.073, hitR: 0.085, subtletyRank: 4, label: "The magenta orchids turned gold", chip: "Orchids gold" },
      { x: 0.908, y: 0.462, r: 0.065, hitR: 0.075, subtletyRank: 1, label: "The oranges became red apples", chip: "Oranges → apples" },
      { x: 0.64, y: 0.16, r: 0.1, hitR: 0.115, subtletyRank: 3, label: "The sky beyond the dome turned to sunset", chip: "Sunset sky" },
    ],
  },
  {
    id: "bakery",
    name: "Bakery Lane",
    short: "Bakery Lane",
    chapter: "Chapter Three",
    tagline: "First light on the lane",
    a: "assets/bakery-a.jpg",
    b: "assets/bakery-b.jpg",
    intro: "Morning bread, fresh snow, and a lane that is not quite itself.",
    diffs: [
      { x: 0.415, y: 0.265, r: 0.082, hitR: 0.11, subtletyRank: 5, label: "The awning stripes turned teal", chip: "Awning teal" },
      { x: 0.41, y: 0.85, r: 0.06, hitR: 0.075, subtletyRank: 2, label: "The brown dog turned white", chip: "Dog white" },
      { x: 0.79, y: 0.8, r: 0.08, hitR: 0.09, subtletyRank: 4, label: "The bicycle turned red", chip: "Bicycle red" },
      { x: 0.93, y: 0.28, r: 0.07, hitR: 0.0875, subtletyRank: 1, label: "The pine baubles turned blue", chip: "Baubles blue" },
      { x: 0.068, y: 0.72, r: 0.065, hitR: 0.075, subtletyRank: 3, label: "The pumpkins turned white", chip: "Pumpkins white" },
    ],
  },
];
