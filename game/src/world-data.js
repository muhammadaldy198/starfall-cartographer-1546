// The fixed atlas: 24 named worlds in 6 regions, 4 sites and 2 relics on every world.
export const REGIONS = [
  { name: "AURELIAN REACH", color: "#ffc857", glow: "rgba(255,180,60,0.20)", note: "gilded ports" },
  { name: "VERDANT DRIFT", color: "#69e58a", glow: "rgba(70,220,130,0.18)", note: "living oceans" },
  { name: "CRIMSON SHOALS", color: "#ff7a66", glow: "rgba(255,90,80,0.18)", note: "hot reefs" },
  { name: "VIOLET DEEP", color: "#b18cff", glow: "rgba(150,100,255,0.20)", note: "old signals" },
  { name: "CYAN EXPANSE", color: "#43e8d8", glow: "rgba(50,220,220,0.17)", note: "ice and glass" },
  { name: "EMBER FRINGE", color: "#ff9f43", glow: "rgba(255,130,40,0.19)", note: "ash worlds" },
];

// name, region, map x, map y, radius, hue, kind, danger 1-5, is a refit port
const WORLD_ROWS = [
  ["Veyra Prime", 0, 0.085, 0.20, 21, 42, "Gilded port", 1, true],
  ["Solmere", 0, 0.215, 0.105, 16, 36, "Amber desert", 2, false],
  ["Kestrel's Rest", 0, 0.175, 0.375, 15, 52, "Canyon haven", 2, false],
  ["Orun Vale", 0, 0.315, 0.255, 18, 28, "Ringed savanna", 3, false],
  ["Mossveil", 1, 0.685, 0.125, 19, 138, "Rain ocean", 2, false],
  ["Tern Hollow", 1, 0.825, 0.215, 15, 158, "Reef archipelago", 2, true],
  ["Verdigris", 1, 0.925, 0.095, 17, 126, "Copper jungle", 3, false],
  ["Lumen Fen", 1, 0.755, 0.355, 14, 96, "Glow marsh", 3, false],
  ["Pyre Shoal", 2, 0.075, 0.625, 18, 8, "Lava reef", 4, false],
  ["Saffron Wreck", 2, 0.195, 0.795, 15, 18, "Wreck field", 3, false],
  ["Cinderbloom", 2, 0.295, 0.605, 20, 348, "Ash garden", 4, true],
  ["Rook's Lantern", 2, 0.115, 0.905, 14, 24, "Beacon rock", 2, false],
  ["Nocturne", 3, 0.425, 0.185, 20, 268, "Violet twilight", 3, false],
  ["The Listening", 3, 0.535, 0.355, 16, 288, "Signal world", 4, false],
  ["Umbra Minor", 3, 0.405, 0.495, 14, 252, "Eclipse desert", 3, false],
  ["Pale Choir", 3, 0.595, 0.145, 17, 312, "Crystal choir", 2, true],
  ["Glassmere", 4, 0.705, 0.625, 19, 188, "Glass ocean", 2, false],
  ["Frost Anvil", 4, 0.845, 0.755, 16, 202, "Ice forge", 3, true],
  ["Tideglass", 4, 0.935, 0.575, 15, 176, "Tidal mirrors", 3, false],
  ["Aurora Deep", 4, 0.775, 0.905, 18, 164, "Aurora trench", 4, false],
  ["Emberfall", 5, 0.425, 0.735, 18, 22, "Falling embers", 4, false],
  ["Copper Saint", 5, 0.545, 0.875, 15, 32, "Oxide shrine", 2, false],
  ["Ashen Crown", 5, 0.615, 0.605, 21, 14, "Crowned caldera", 5, false],
  ["Low Lantern", 5, 0.335, 0.895, 14, 46, "Last lighthouse", 1, true],
];

const SITE_KINDS = [
  ["Sunken Observatory", "a dome still tracking a star that vanished"],
  ["Crystal Field", "singing crystals warm to the glove"],
  ["Signal Spire", "a needle repeating yesterday's weather"],
  ["Fossil Reef", "stone whales curled around a dry lagoon"],
  ["Ruin of Bells", "bronze bells tuned to different gravities"],
  ["Ice Vent Garden", "white flowers opening in steam"],
  ["Wreck of the Meridian", "a chart-room preserved under clear ice"],
  ["Garden of Mirrors", "pools that reflect the wrong sky"],
  ["Magnetic Maze", "compasses point at memories here"],
  ["Salt Cathedral", "arches grown, not built, from brine"],
  ["Clockwork Canyon", "gears turning once per season"],
  ["The Quiet Market", "stalls set for traders who never landed"],
];

const RELIC_FORMS = [
  "Glass Astrolabe", "Tide Compass", "Ember Loom", "Star Sextant",
  "Moonlit Abacus", "Copper Orrery", "Whispering Key", "Aurora Lens",
  "Pilgrim's Gyroscope", "Salt Crown", "Echo Harp", "Comet Ledger",
];

export function buildWorlds() {
  return WORLD_ROWS.map((row, index) => {
    const [name, region, x, y, radius, hue, kind, danger, port] = row;
    const sites = [0, 1, 2, 3].map((slot) => {
      const siteKind = SITE_KINDS[(index * 5 + slot * 3) % SITE_KINDS.length];
      return {
        id: `${index}-${slot}`,
        world: index,
        slot,
        name: siteKind[0],
        clue: siteKind[1],
        // Surface positions are spread so a rover run crosses the whole scene.
        sx: 0.14 + slot * 0.24 + ((index + slot) % 3) * 0.035,
        sy: 0.58 + ((index * 7 + slot * 11) % 4) * 0.09,
        science: 6 + ((index + slot * 3) % 9),
        credits: 25 + ((index * 13 + slot * 29) % 70),
        relic: slot === 0 || slot === 2,
      };
    });
    const relics = [0, 1].map((slot) => ({
      id: `${index}-relic-${slot}`,
      world: index,
      name: `${RELIC_FORMS[(index * 2 + slot * 5) % RELIC_FORMS.length]} of ${name.split(" ")[0]}`,
    }));
    return {
      index, name, region, x, y, radius, hue, kind, danger, port, sites, relics,
      ringed: index % 4 === 1,
      moons: index % 3,
      fuelPrice: port ? 2 + (index % 3) : 0,
      repairPrice: port ? 3 + (index % 4) : 0,
    };
  });
}

export const CONTRACTS = [
  { id: "chart6", title: "Six New Shores", task: "Chart 6 worlds", goal: 6, reward: 180, metric: "charted" },
  { id: "relic4", title: "Cabinet of Wonders", task: "Recover 4 relics", goal: 4, reward: 260, metric: "relics" },
  { id: "sites12", title: "Boots on the Ground", task: "Visit 12 surface sites", goal: 12, reward: 300, metric: "sites" },
  { id: "science80", title: "The Long Survey", task: "Earn 80 science", goal: 80, reward: 240, metric: "scienceTotal" },
  { id: "regions", title: "Every Colour of Sky", task: "Chart a world in all 6 regions", goal: 6, reward: 420, metric: "regions" },
  { id: "chart18", title: "Nearly the Whole Atlas", task: "Chart 18 worlds", goal: 18, reward: 650, metric: "charted" },
  { id: "relic20", title: "The Starfall Collection", task: "Recover 20 relics", goal: 20, reward: 900, metric: "relics" },
  { id: "chart24", title: "Grand Cartographer", task: "Chart all 24 worlds", goal: 24, reward: 1500, metric: "charted" },
];

export const REFITS = [
  { id: "engine", name: "Ion Sails", icon: "»", blurb: "-18% fuel per jump, per level", base: 160 },
  { id: "scanner", name: "Deep Scanner", icon: "◎", blurb: "+6 science per scan, per level", base: 140 },
  { id: "plating", name: "Storm Plating", icon: "⬢", blurb: "halves storm and landing damage", base: 150 },
  { id: "tanks", name: "Long Tanks", icon: "▭", blurb: "+25 maximum fuel, per level", base: 130 },
  { id: "rover", name: "Rover Treads", icon: "◉", blurb: "faster rover, +40% site credits", base: 120 },
];

export const STORM_NAMES = ["The Veil", "Widow's Weather", "Static Bloom"];
