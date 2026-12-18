import type { Lore } from './lore';

/*
 * The Seven Wonders of the Ancient World, as Greek writers listed them. Dates
 * are those most historians give, and are approximate where marked.
 */

export const GREAT_PYRAMID: Lore = {
  place: 'great-pyramid',
  name: 'Great Pyramid of Giza',
  built: 'Built for the pharaoh Khufu of the Fourth Dynasty, finished around 2560 BC.',
  status: 'The oldest of the seven, and the only one still standing.',
  history: [
    'It was built as Khufu’s tomb on the Giza plateau, beside the Nile. Two later pharaohs, Khafre and Menkaure, built their own pyramids next to it.',
    'For about 3,800 years it was the tallest structure people had made, until the spire of Lincoln Cathedral in the 14th century AD.',
    'Its builders were paid workers, fed and housed in a town excavated south of the plateau. Papyri found at Wadi al-Jarf, the oldest inscribed papyri known, include the logbook of an official named Merer, who shipped limestone from Tura for the pyramid.',
    'Most of its smooth white casing was stripped away in the Middle Ages, much of it after an earthquake in 1303 AD, to build Cairo. What you see is the stepped core underneath.',
  ],
  architecture: [
    'It was about 146.6 metres tall when finished, and is about 138.5 metres today. Its base is almost a perfect square of about 230 metres a side, aligned closely to north.',
    'An estimated 2.3 million blocks of limestone went into it. The King’s Chamber is lined with red granite brought about 800 kilometres down the Nile from Aswan.',
    'Inside, a passage climbs from the north face to the Grand Gallery, a corbelled hall about 8.6 metres high. It leads to the King’s Chamber, where an empty, lidless granite sarcophagus still stands.',
    'Above the King’s Chamber are five low “relieving chambers”. Workers’ paint marks inside them name gangs such as “Friends of Khufu”.',
  ],
  significance: [
    'Every list of the ancient Wonders included it. It is the only one anyone alive has seen.',
    'When the New Seven Wonders were chosen in 2007, it was given an honorary place rather than competing.',
    'In 2017 the ScanPyramids project used particles from cosmic rays to detect a large empty space above the Grand Gallery. It is documented, but what it was for is not known.',
  ],
  hearsay: [
    { kind: 'Myth', text: 'That slaves built it. The workers’ town, their tombs and their pay records point to organised, paid labour.' },
    { kind: 'Uncertain', text: 'The Greek writer Herodotus, visiting some 2,000 years later, said 100,000 men worked in three-month shifts for twenty years. Nobody knows where his figures came from.' },
    { kind: 'Legend', text: 'Medieval travellers told each other that the pyramids were the granaries Joseph filled in the Bible.' },
    { kind: 'Rumour', text: 'That the three Giza pyramids copy the three stars of Orion’s Belt. Egyptologists do not accept it.' },
  ],
  reconstruction: 'The pyramid is shown as it is now, stepped and without its casing, at half its real size outside. The rooms are close to their real size, the passages are wider and taller than the real ones so they can be walked, and the relieving chambers, really about a metre high, are tall enough to stand in. Every space is labelled: documented spaces follow the surveys, and anything inferred, legendary or imagined says so.',
  spaces: [
    { id: 'approach', name: 'Stairs up the north face', certainty: 'Inferred', text: 'Modern stairs lead to the robbers’ tunnel, where visitors go in today, and on up to the original entrance. Their exact form here is a simplification.' },
    { id: 'entrance', name: 'The original entrance and its chevrons', certainty: 'Documented', text: 'The way in was on the north face, about 17 metres up and about 7 metres east of the middle. Two pairs of huge limestone beams, set as gables over it, still carry the weight above.' },
    { id: 'descending', name: 'The Descending Passage', certainty: 'Documented', text: 'About 105 metres long at a slope of about 26°, it runs down through the masonry and into the bedrock. The real passage is only about 1.05 metres wide and 1.2 metres high, with a smooth floor; it is wider here, with steps.' },
    { id: 'subterranean', name: 'The Subterranean Chamber', certainty: 'Documented', text: 'About 30 metres below the base and about 14 by 8 metres, it was never finished: the ceiling is smoothed but ridges of rock still stand in the floor. A pit in it was dug deeper by explorers in the 1830s; here it is covered with a grate. A narrow passage runs on south from the chamber and stops, unfinished.' },
    { id: 'squeeze', name: 'The worked-loose block', certainty: 'Imagined', text: 'At the end of the dead-end passage a block has been worked out of the face, and a squeeze goes on beyond it. Nothing like this is known: it is the way this reconstruction leads to the island of Herodotus’s story.' },
    { id: 'island', name: 'The island of Herodotus', certainty: 'Legendary', text: 'Herodotus wrote that Khufu was buried in chambers under the pyramid, on an island made by a channel brought from the Nile. No such chambers have been found, and the Nile is far below and away from the plateau. The hall, the channel and the bier here are imagined from his story.' },
    { id: 'robbers', name: 'The robbers’ tunnel', certainty: 'Documented', text: 'A rough tunnel hacked into the north face below the true entrance, now the visitors’ way in. Tradition says the men of the Caliph al-Ma’mun dug it around 820 AD, searching for treasure. Some think it is older.' },
    { id: 'cave', name: 'The cave round the plugs', certainty: 'Inferred', text: 'The robbers tunnelled through the softer limestone round the granite plugs to reach the Ascending Passage. The real cavity is rough and irregular; its shape here, and the steps in it, are a reconstruction.' },
    { id: 'plugs', name: 'The granite plugs', certainty: 'Documented', text: 'Three blocks of granite still seal the bottom of the Ascending Passage, slid down after the burial. They are seen here from the side, through the robbers’ cut, and from below, in the roof of the Descending Passage.' },
    { id: 'ascending', name: 'The Ascending Passage', certainty: 'Documented', text: 'About 39 metres long, it climbs at the same slope from the plugs to the foot of the Grand Gallery.' },
    { id: 'queens', name: 'The Queen’s Chamber', certainty: 'Documented', text: 'Misnamed by early Arab explorers: nobody knows it was meant for a queen. It has a gabled roof and a tall corbelled niche in its east wall, and is reached along a horizontal passage with a step down near its end. Two narrow shafts leave its north and south walls but never reach the outside. In 1993 a robot found a small stone door with copper pins in the southern one, and in 2011 another looked behind it and saw red painted marks.' },
    { id: 'hunters', name: 'The treasure hunters’ tunnel', certainty: 'Documented', text: 'Treasure hunters cut a tunnel into the back of the niche, looking for a hidden chamber. They found none. Its length here is a guess.' },
    { id: 'well', name: 'The well shaft and the grotto', certainty: 'Documented', text: 'A rough shaft runs from the foot of the Grand Gallery down to the bottom of the Descending Passage, passing through a grotto in a natural fissure of the bedrock, where a block of granite lies. It may have been a way out for the last workers. The real shaft winds and slopes; here it is straightened into two climbs.' },
    { id: 'gallery', name: 'The Grand Gallery', certainty: 'Documented', text: 'About 47 metres long and 8.6 metres high, its walls step inwards in seven courses to a narrow roof. Ramps with rows of paired slots run along both sides. The first stretch of its floor is missing, leaving the mouth of the passage to the Queen’s Chamber open beneath; the wooden stairs and handrails are modern. At its top is the Great Step.' },
    { id: 'antechamber', name: 'The Antechamber', certainty: 'Documented', text: 'A small room partly lined with granite, with grooves in its walls for stone portcullis slabs that were never all found. A granite leaf with a round boss on its face still hangs across it, low enough that everyone must stoop. It is higher here.' },
    { id: 'kings', name: 'The King’s Chamber', certainty: 'Documented', text: 'About 10.5 by 5.2 metres and 5.8 metres high, it is built entirely of red granite, roofed with nine beams. The lidless granite sarcophagus at its west end is too wide to have come through the passages, so it was put in place as the pyramid rose. Two narrow shafts lead from it to the outside.' },
    { id: 'relieving', name: 'The relieving chambers', certainty: 'Documented', text: 'Five low spaces stacked over the King’s Chamber, separated by granite beams, the top one roofed with a gable. Nathaniel Davison found the lowest in 1765 through a hole at the top of the Grand Gallery; Howard Vyse blasted up to the four above in 1837. Builders’ marks in red ochre cover their walls, with Khufu’s name and gang names such as “Friends of Khufu”. The real chambers are about a metre high.' },
    { id: 'void-crawl', name: 'The crawl to the Big Void', certainty: 'Imagined', text: 'A cramped way up from Davison’s chamber to the Big Void. No such passage is known: the Void has no known entrance.' },
    { id: 'void', name: 'The Big Void', certainty: 'Imagined', text: 'In 2017 the ScanPyramids project detected, with particles from cosmic rays, an empty space at least 30 metres long above the Grand Gallery, with a cross-section like the gallery’s. Its existence is documented; nothing else about it is known. The corbelled hall here, the builders’ sledge and the block on it are imagined.' },
    { id: 'corridor', name: 'The North Face Corridor', certainty: 'Documented', text: 'A corridor about 9 metres long and 2 metres across, found behind the chevrons in 2023 by the same method and then seen through an endoscope. What it was for is unknown. Its roof is drawn here like the chevrons: a guess.' },
    { id: 'corridor-gap', name: 'The way into the North Face Corridor', certainty: 'Imagined', text: 'The real corridor is sealed. The gap above the chevrons that lets you climb into it is invented.' },
    { id: 'summit', name: 'The summit and its mast', certainty: 'Documented', text: 'The top ten metres or so are gone, leaving a small platform. A mast set up there by astronomers in 1874 shows where the point once was.' },
  ],
};

export const HANGING_GARDENS: Lore = {
  place: 'hanging-gardens',
  name: 'Hanging Gardens of Babylon',
  built: 'Said to have been built by King Nebuchadnezzar II, who ruled Babylon from 605 to 562 BC.',
  status: 'If they existed, nothing of them has been identified. Whether they did is still argued over.',
  history: [
    'No Babylonian text yet found mentions them, although Nebuchadnezzar left many inscriptions about his building works.',
    'The story that he made them for his wife Amytis, who missed the green mountains of her homeland in Media, comes from Berossus, a Babylonian priest writing in Greek around 290 BC. His work survives only in quotations by later writers.',
    'Greek and Roman authors, including Diodorus Siculus, Strabo, Philo of Byzantium and Quintus Curtius Rufus, describe terraces planted with trees, rising like a theatre, watered by machines that lifted water from the Euphrates. None of them saw the gardens.',
    'The archaeologist Robert Koldewey, digging at Babylon from 1899, suggested a vaulted building in the Southern Palace as their base. It is now usually thought to have been storerooms.',
  ],
  architecture: [
    'Babylon itself is well documented. It had massive walls, the Ishtar Gate faced with blue glazed brick and rows of lions and dragons, and the great ziggurat Etemenanki.',
    'The descriptions agree on terraces supported by vaults or pillars, waterproofed with bitumen and lead, deep enough for trees to root.',
    'Mesopotamia had little stone, so the city was built of mud brick and fired brick. Water could have been raised by a chain of buckets or a water screw.',
  ],
  significance: [
    'They are the only ancient Wonder whose location has never been confirmed.',
    'The historian Stephanie Dalley has argued that the gardens were at Nineveh, built by the Assyrian king Sennacherib around 700 BC, whose inscriptions describe a palace garden watered by a screw cast in bronze. Others disagree.',
    'Some scholars think the gardens were a poetic idea, or a memory of several royal gardens merged into one story.',
  ],
  hearsay: [
    { kind: 'Uncertain', text: 'Whether the gardens existed at all, and if so whether in Babylon.' },
    { kind: 'Legend', text: 'That they were built for a homesick queen. The story is late, and Amytis is not named in any inscription about them.' },
    { kind: 'Legend', text: 'Some Greek writers credited them to Semiramis, a legendary queen of Assyria.' },
  ],
  reconstruction: 'Imagined. These terraces, trees and water lifts follow the ancient descriptions, set beside the Euphrates with a stretch of blue-glazed city wall. Nobody knows what the gardens looked like, or whether they stood here.',
};

export const STATUE_OF_ZEUS: Lore = {
  place: 'statue-of-zeus',
  name: 'Statue of Zeus at Olympia',
  built: 'Made by the sculptor Phidias around 435 BC, for the Temple of Zeus at Olympia.',
  status: 'Lost in late antiquity. The temple’s ruins can still be visited.',
  history: [
    'Olympia, in the western Peloponnese, was the sanctuary of Zeus where the Olympic Games were held every four years from 776 BC, by tradition.',
    'The temple was finished around 456 BC to designs by the architect Libon of Elis. The statue was added about twenty years later.',
    'Archaeologists excavating Phidias’s workshop at Olympia in the 1950s found his tools, clay moulds for the statue’s gold drapery, and a cup inscribed “I belong to Pheidias”.',
    'The statue was lost in the 5th century AD. One account says it was taken to Constantinople and burned in a palace fire around 475. Others say it was destroyed at Olympia with the temple.',
  ],
  architecture: [
    'The statue was about 12 metres tall and seated, so his head nearly touched the ceiling of the temple.',
    'It was chryselephantine: ivory for the skin and sheets of gold for the robe, over a wooden frame. Zeus held a small figure of Nike, the goddess of victory, in his right hand and a sceptre topped by an eagle in his left.',
    'The throne was of cedar, inlaid with ebony, ivory, gold and precious stones, and painted with figures from myth.',
    'A shallow pool of olive oil lay in front of it. The traveller Pausanias, in the 2nd century AD, said the oil protected the ivory from the damp of the marshy site.',
  ],
  significance: [
    'Ancient writers thought it the finest of Phidias’s works. The geographer Strabo remarked that if Zeus stood up, he would take the roof off the temple.',
    'Its likeness survives on coins struck at Elis, which are the main evidence for its pose.',
  ],
  hearsay: [
    { kind: 'Legend', text: 'Pausanias says that when the statue was finished, Phidias prayed for a sign, and lightning struck the floor where a bronze jar later stood.' },
    { kind: 'Legend', text: 'The Roman writer Suetonius says the emperor Caligula ordered the statue shipped to Rome with its head replaced by his own, and that it burst out laughing so that the workmen fled.' },
  ],
  reconstruction: 'Rebuilt from coins and descriptions. The temple is simplified, and the statue is in the same pose but plainer. Its exact appearance is unknown.',
};

export const TEMPLE_OF_ARTEMIS: Lore = {
  place: 'temple-of-artemis',
  name: 'Temple of Artemis at Ephesus',
  built: 'Rebuilt several times. The famous temple was begun around 550 BC, and rebuilt after a fire in 356 BC.',
  status: 'Destroyed. A single column has been re-erected from fragments on the marshy site.',
  history: [
    'Ephesus was a Greek city on the coast of Anatolia, in what is now Turkey. A sanctuary of Artemis stood there for centuries before the great temple.',
    'The archaic temple was paid for in part by Croesus, king of Lydia, and designed by Chersiphron and his son Metagenes.',
    'In 356 BC a man named Herostratus set it on fire to make his name remembered. The Ephesians condemned him and forbade anyone to speak his name.',
    'The Ephesians rebuilt it on the same plan. Raiders, recorded as Goths, damaged it in the 3rd century AD, and its stone was later taken for other buildings. The English engineer John Turtle Wood found its remains in 1869.',
  ],
  architecture: [
    'It was among the largest Greek temples ever built, of marble, in the Ionic order. Pliny the Elder recorded 127 columns, each 60 feet tall.',
    'Some column drums at the base were carved with figures. Pieces of them are in the British Museum.',
    'It was dipteral: a double row of columns ran all the way round the inner hall that held the statue of the goddess.',
  ],
  significance: [
    'Antipater of Sidon, who wrote one of the lists of Wonders, said that beside it the others lost their brightness.',
    'The temple was also a place of refuge and something like a bank, where people deposited money under the goddess’s protection.',
    'The statue of Artemis of Ephesus was hung with rounded objects, often called breasts. Scholars disagree about what they were meant to be.',
  ],
  hearsay: [
    { kind: 'Legend', text: 'Plutarch says the temple burned on the night Alexander the Great was born, because Artemis was away attending his birth.' },
    { kind: 'Uncertain', text: 'Strabo reports that Alexander later offered to pay for the rebuilding, and the Ephesians refused, saying it was not fitting for one god to make offerings to another.' },
  ],
  reconstruction: 'Rebuilt from excavated plans and Pliny’s description, at a smaller scale and with fewer columns. Its sculpture and colour are simplified.',
};

export const MAUSOLEUM: Lore = {
  place: 'mausoleum',
  name: 'Mausoleum at Halicarnassus',
  built: 'Built around 350 BC as the tomb of Mausolus, ruler of Caria, and finished after his death in 353 BC.',
  status: 'Destroyed. Earthquakes brought it down, and its stones were built into a castle.',
  history: [
    'Mausolus governed Caria for the Persian empire from Halicarnassus, now Bodrum in Turkey. His wife and sister, Artemisia II, continued the tomb after he died.',
    'According to Pliny the Elder, the architects were Satyros and Pytheos, and four famous sculptors, Scopas, Bryaxis, Leochares and Timotheus, each carved one side.',
    'Earthquakes between the 12th and 15th centuries toppled it. The Knights of St John used its stone to strengthen their castle at Bodrum around 1500.',
    'The archaeologist Charles Newton excavated the site in 1856 and 1857. Sculptures from it, including two great statues of a man and a woman, are in the British Museum.',
  ],
  architecture: [
    'Pliny gives its height as 140 feet, about 45 metres.',
    'It stood on a high podium. Above that was a colonnade of 36 Ionic columns, then a stepped pyramid roof of 24 steps, crowned by a marble chariot drawn by four horses.',
    'It was lavishly sculpted, with friezes of battles between Greeks and Amazons, and between Lapiths and Centaurs.',
  ],
  significance: [
    'It was so famous that the word “mausoleum” now means any grand tomb.',
    'It mixed Greek, Lycian and Egyptian ideas: a Greek temple set on a tomb, capped by a pyramid.',
  ],
  hearsay: [
    { kind: 'Uncertain', text: 'Whether the two great statues show Mausolus and Artemisia. They are often called that, but no inscription says so.' },
    { kind: 'Legend', text: 'Roman writers say Artemisia was so grief-stricken that she mixed her husband’s ashes into her drink.' },
  ],
  reconstruction: 'Rebuilt from Pliny’s description and modern studies of the excavated remains. The proportions are one of several proposed, and the sculpture is simplified.',
};

export const COLOSSUS_OF_RHODES: Lore = {
  place: 'colossus-of-rhodes',
  name: 'Colossus of Rhodes',
  built: 'Cast in bronze by Chares of Lindos between about 292 and 280 BC.',
  status: 'Destroyed. It stood for about fifty-four years.',
  history: [
    'In 305 and 304 BC the island city of Rhodes survived a year-long siege by Demetrius Poliorcetes. The Rhodians are said to have paid for the statue by selling the war machines he left behind.',
    'It was a statue of Helios, the sun god and patron of the island, by the sculptor Chares of Lindos.',
    'An earthquake in about 226 BC broke it at the knees. An oracle was said to have warned against rebuilding it, and it lay where it fell for centuries.',
    'Pliny the Elder, who saw the remains, wrote that few people could put their arms around its thumb.',
  ],
  architecture: [
    'It was about 70 cubits, or 33 metres, tall: roughly the height of the Statue of Liberty from heel to head.',
    'Bronze plates were fixed over an iron framework, and the lower part was weighted with stone.',
    'Its pose is not known. No accurate ancient image of it survives.',
  ],
  significance: [
    'It was the tallest statue of the ancient world.',
    'The Statue of Liberty was inspired in part by it, and Emma Lazarus’s poem on its base is called “The New Colossus”.',
  ],
  hearsay: [
    { kind: 'Myth', text: 'That it straddled the harbour entrance with ships sailing between its legs. The idea dates from the Middle Ages. A bronze figure that size could not have stood that way, and it would have fallen into the harbour.' },
    { kind: 'Uncertain', text: 'Where exactly it stood. Suggestions include the harbour breakwater and the sanctuary of Helios on the hill above the town.' },
    { kind: 'Legend', text: 'Byzantine chroniclers say that when its remains were sold in the 7th century AD, it took 900 camels to carry away the bronze.' },
  ],
  reconstruction: 'Shown standing on a pedestal at the harbour, one arm raised. Its pose and place are guesses.',
};

export const LIGHTHOUSE_OF_ALEXANDRIA: Lore = {
  place: 'lighthouse-of-alexandria',
  name: 'Lighthouse of Alexandria',
  built: 'Built on the island of Pharos under Ptolemy I and Ptolemy II, finished around 280 BC.',
  status: 'Destroyed by earthquakes. Its blocks lie in the harbour, and a fort stands where it was.',
  history: [
    'Alexandria was founded by Alexander the Great in 331 BC and became the capital of the Ptolemies, the Greek kings of Egypt.',
    'The lighthouse was dedicated by the architect Sostratus of Cnidus, according to ancient writers. A causeway, the Heptastadion, joined the island to the city.',
    'Earthquakes damaged it badly, including those of 1303 and 1323 AD. The traveller Ibn Battuta found its door impossible to reach in 1349.',
    'In 1477 the Mamluk sultan Qaitbay built a fort on the site, partly from its stones. Divers in the 1990s mapped hundreds of large blocks on the harbour floor.',
  ],
  architecture: [
    'Estimates of its height range from about 100 to 130 metres, which would have made it one of the tallest buildings in the world for centuries.',
    'Arab writers describe three tiers: a square base, an octagonal middle and a round top where a fire burned.',
    'Coins struck in Alexandria show a statue on its summit. Who it showed is uncertain.',
  ],
  significance: [
    'It became the model for lighthouses, and its name went with it: “faro” in Italian and Spanish, “phare” in French.',
    'It is the only ancient Wonder that had a practical use, guiding ships into one of the busiest ports of the Mediterranean.',
  ],
  hearsay: [
    { kind: 'Legend', text: 'Medieval writers said it held a great mirror of polished metal that reflected sunlight by day and could set enemy ships on fire. There is no evidence for the burning.' },
    { kind: 'Rumour', text: 'That its light could be seen 50 kilometres out to sea. Ancient distances like this were rarely measured.' },
  ],
  reconstruction: 'Rebuilt from Arab descriptions and Roman coins: three tiers on a walled base. Its height, decoration and summit statue are simplified guesses.',
};

export const ANCIENT_LORE: readonly Lore[] = [
  GREAT_PYRAMID, HANGING_GARDENS, STATUE_OF_ZEUS, TEMPLE_OF_ARTEMIS, MAUSOLEUM, COLOSSUS_OF_RHODES, LIGHTHOUSE_OF_ALEXANDRIA,
];
