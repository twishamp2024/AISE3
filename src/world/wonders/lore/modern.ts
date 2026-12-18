import type { Lore } from './lore';

/*
 * The New Seven Wonders of the World, chosen in 2007 in a public vote run by
 * the New7Wonders Foundation. Dates are those most historians give.
 */

const VOTE = 'Named one of the New Seven Wonders in a worldwide public vote in 2007.';

export const GREAT_WALL: Lore = {
  place: 'great-wall',
  name: 'Great Wall of China',
  built: 'Built and rebuilt over some two thousand years. Most of what stands today is from the Ming dynasty, 1368 to 1644.',
  status: 'Standing in many places, ruined in others.',
  history: [
    'Rival states in northern China built defensive walls from at least the 7th century BC.',
    'After unifying China in 221 BC, the first emperor, Qin Shi Huang, joined and extended several of them against peoples from the northern steppe.',
    'Later dynasties built their own walls. The Ming rebuilt long stretches in brick and stone after being driven from the north in the 14th and 15th centuries.',
    'A survey published by China’s heritage administration in 2012 measured all known sections, built in many periods, at 21,196 kilometres.',
  ],
  architecture: [
    'It is not one wall but many: rammed earth in the deserts of the west, stone and fired brick on the mountains near Beijing.',
    'Ming sections like this one are about 7 metres high, with a walkway wide enough for soldiers to march along, and watchtowers within signalling distance of each other.',
    'Studies of Ming mortar found sticky rice soup mixed with lime, which made it unusually strong.',
    'Garrisons sent warnings along the wall with smoke by day and fire by night.',
  ],
  significance: [
    'It is the largest construction project in history, and a symbol of China.',
    VOTE,
  ],
  hearsay: [
    { kind: 'Myth', text: 'That it can be seen from the Moon, or from orbit with the naked eye. Astronauts, including China’s first, Yang Liwei, have said they could not see it.' },
    { kind: 'Legend', text: 'Meng Jiangnü wept so bitterly for her husband, who died building the wall, that a stretch of it collapsed and revealed his bones.' },
    { kind: 'Rumour', text: 'That wolf dung was burned for the signal smoke. Old texts mention it, but how often it was used is not known.' },
  ],
  reconstruction: 'A short Ming-style section with two watchtowers, at a smaller scale, on mountains like those north of Beijing.',
};

export const PETRA: Lore = {
  place: 'petra',
  name: 'Petra',
  built: 'Capital of the Nabataeans. The Treasury was carved around the 1st century AD.',
  status: 'Standing. Most of it is carved straight into the cliffs.',
  history: [
    'The Nabataeans were Arab traders who grew rich on the caravan routes carrying incense, spices and other goods between Arabia and the Mediterranean.',
    'Petra was reached through the Siq, a narrow gorge about 1.2 kilometres long. The Treasury is the first great monument at its end.',
    'Rome annexed the Nabataean kingdom in 106 AD. An earthquake in 363 AD damaged the city badly, and it slowly emptied.',
    'The Swiss traveller Johann Ludwig Burckhardt, disguised as a pilgrim, brought it to European attention in 1812. Local Bedouin had always known it.',
  ],
  architecture: [
    'The Treasury, Al-Khazneh, is about 40 metres high and carved from the sandstone cliff from the top down, with columns, pediments and statues of gods.',
    'Inside, behind the elaborate front, are plain rooms cut into the rock.',
    'It was probably a royal tomb, perhaps of King Aretas IV. Excavations in 2003 found further tombs beneath the square in front of it.',
    'The Nabataeans were expert water engineers. Channels, dams and cisterns caught rare flash floods and carried water through the city.',
  ],
  significance: [
    'It is one of the most famous archaeological sites in the world, and a UNESCO World Heritage Site since 1985.',
    VOTE,
  ],
  hearsay: [
    { kind: 'Legend', text: 'Bedouin told that a pharaoh, or pirates, hid treasure in the stone urn at the top of the front, which is how it got its name. The urn is scarred by bullets from people trying to break it open.' },
    { kind: 'Uncertain', text: 'Whose tomb it was. Aretas IV is the favourite suggestion, but nothing found there names him.' },
  ],
  reconstruction: 'Petra from the Siq\u2019s mouth to the Monastery, greatly shortened: the Siq is about a tenth of its real length, the Treasury and the Monastery are a little over half size, and the walk between the monuments takes minutes rather than an afternoon. The square before the Treasury is widened so the factory fits. You can walk through the Siq, into the Treasury\u2019s portico, side rooms and chamber, down into the excavated tombs beneath its square, along the Street of Facades into three of its tombs, over the theatre\u2019s seats, under and into the Urn Tomb, and up the rock-cut stairs to the High Place of Sacrifice and the Monastery. The city centre, with its colonnaded street, temples and Qasr al-Bint, is left out. Every space is labelled: documented spaces follow the surveys and excavations, and anything inferred, legendary or imagined says so.',
  spaces: [
    { id: 'mouth', name: 'Bab as-Siq, the gate of the Siq', certainty: 'Documented', text: 'The open ground where the Wadi Musa reaches the cliffs and the Siq begins. The road from the spring at Wadi Musa came down this way, past rock-cut tombs and the great god-blocks now called the Djinn blocks, which are not shown here.' },
    { id: 'dam', name: 'The dam and the flood tunnel', certainty: 'Documented', text: 'The Nabataeans dammed the wadi at the Siq\u2019s mouth and cut a tunnel about 88 metres long through the rock beside it, so flash floods ran off down the Wadi al-Muzlim instead of through the Siq. A modern dam was rebuilt on the old line after a flash flood in 1963 drowned a party of tourists in the Siq. The tunnel can still be walked through.' },
    { id: 'siq-arch', name: 'The arch over the Siq', certainty: 'Inferred', text: 'A monumental arch once spanned the Siq\u2019s entrance. Only its abutments, with their niches, survive; the span fell in 1896. David Roberts drew it standing in 1839. Its exact shape here is rebuilt from those drawings and the abutments.' },
    { id: 'siq', name: 'The Siq', certainty: 'Documented', text: 'A cleft about 1.2 kilometres long, split open by tectonic forces and worn by water, between walls up to 80 metres high and in places only three metres apart. Parts of its paving, laid in Roman times, survive. Here it is about a tenth of its length and the walls are lower.' },
    { id: 'channels', name: 'The water channels', certainty: 'Documented', text: 'One wall of the Siq carries a channel cut into the rock; the other has a line of clay pipes set into a groove, the joints sealed with mortar. Together they brought water from the spring at Wadi Musa into the city, to cisterns, fountains and gardens.' },
    { id: 'caravan', name: 'The caravan relief', certainty: 'Documented', text: 'Life-size figures of two camels and their drivers, walking towards the city, cut into the Siq\u2019s wall. They were found in 1998 when the Siq\u2019s floor was lowered to its ancient level. Only their lower parts survive; the upper parts have weathered away.' },
    { id: 'betyls', name: 'The god-blocks in their niches', certainty: 'Documented', text: 'Niches along the Siq hold betyls: plain blocks of stone that stood for Nabataean gods, chief among them Dushara. Nabataean religion rarely showed its gods as people. Travellers passing through the Siq could stop to pray at them.' },
    { id: 'square', name: 'The square before the Treasury', certainty: 'Documented', text: 'Where the Siq opens out and the Treasury\u2019s front appears. The real square is much narrower; it is widened here for the factory. Floods have raised the ground here by several metres since Nabataean times.' },
    { id: 'treasury', name: 'The Treasury\u2019s portico', certainty: 'Documented', text: 'Al-Khazneh, about 40 metres high and 25 wide, carved from the top down in the early first century AD, probably under King Aretas IV. Six columns front a portico, with the Dioscuri and their horses in the end bays. Stairs lead up into it from the square. Its name, the Treasury, comes from Bedouin stories, not from any use it had.' },
    { id: 'chamber', name: 'The main chamber', certainty: 'Documented', text: 'Behind the great door, a plain cube of a room about 12 metres each way, with no decoration at all, and recesses opening off its back and side walls. It was most probably a royal tomb, though nothing found in it names who was buried here.' },
    { id: 'side-rooms', name: 'The side rooms', certainty: 'Documented', text: 'Two smaller rooms open off the ends of the portico, plain like the main chamber. What they were for is not known; they may have held the burials of the royal family or served the rites held for the dead.' },
    { id: 'pit', name: 'The excavation before the Treasury', certainty: 'Documented', text: 'In 2003 Jordanian archaeologists dug down in front of the Treasury and found that its front continued below today\u2019s ground, with tombs cut into the rock beneath the forecourt. The excavated area is shown open here with a stair down; the real excavation was filled in again.' },
    { id: 'below', name: 'The tombs beneath the Treasury', certainty: 'Documented', text: 'The tombs found under the forecourt held the remains of at least eleven people in niches and graves. In 2024 another sealed tomb there was opened, with twelve skeletons and grave goods of bronze, iron and pottery. This chamber combines what was found; its exact plan is simplified.' },
    { id: 'treasury-stair', name: 'The stair to the upper storey', certainty: 'Imagined', text: 'There is no such stair. The upper storey can only be reached by climbing, and the rows of footholds the carvers cut up either side of the front are still there. The stair is made up here so the ledge, the tholos and the urn can be seen up close.' },
    { id: 'urn', name: 'The urn on the tholos', certainty: 'Legendary', text: 'Bedouin told that a pharaoh, or bandits, hid treasure in the stone urn on top of the tholos, which is how the Treasury got its name. People shot at the urn to break it open; it is solid, and the bullet marks are still there. The ledge and tholos are real; the urn holds no treasure.' },
    { id: 'facades', name: 'The Street of Facades', certainty: 'Documented', text: 'Rows of tomb fronts cut into the cliffs along the Outer Siq, many crowned with rows of steps, a Nabataean motif borrowed from Mesopotamia. They are among the older monuments of Petra, from the first century BC and the first century AD. Behind most of them is a single plain room.' },
    { id: 'tomb', name: 'A burial chamber', certainty: 'Documented', text: 'A plain room cut behind a tomb\u2019s front, with long niches, called loculi, cut into its walls for the dead, and graves cut into its floor. A tomb served one family over generations. This one stands for the many like it; it is not one particular tomb.' },
    { id: 'triclinium', name: 'A banqueting hall', certainty: 'Documented', text: 'A triclinium: a room with benches cut along three walls, where families and religious associations met to eat and drink in memory of the dead and of their gods. Many tombs at Petra have one nearby. This one stands for the type.' },
    { id: 'dwelling', name: 'A tomb that was a home', certainty: 'Documented', text: 'The Bdul Bedouin lived in Petra\u2019s tombs and caves, closing the fronts with stone walls and blackening the ceilings with their fires, until 1985, when they were moved to the new village of Umm Sayhoun nearby. The rugs, hearth and jar here are typical, not taken from a record of one home.' },
    { id: 'theatre', name: 'The theatre', certainty: 'Documented', text: 'Carved into the hillside in the first century AD and enlarged after the Romans took over in 106, with about 45 rows of seats in three tiers; estimates of how many it held range from about 4,000 to 8,500. Cutting the seats sliced open older tombs, whose chambers still gape in the rock above the top row. Here it has 20 rows.' },
    { id: 'stage', name: 'The stage building', certainty: 'Inferred', text: 'The stage and the building behind it were built of masonry, not carved, and fell in the earthquake of 363. Excavation in the 1960s found its foundations and fallen columns. The front wall with three doors and two storeys of columns is rebuilt from the usual Roman pattern and those remains.' },
    { id: 'high-stair', name: 'The stair to the High Place', certainty: 'Documented', text: 'A processional way of steps cut into the rock climbs Jabal al-Madhbah, the Mountain of the Altar, from near the theatre. The real climb winds for most of an hour; here it is one straight flight.' },
    { id: 'high-place', name: 'The High Place of Sacrifice', certainty: 'Documented', text: 'On the levelled summit: a rectangular court cut down into the rock, a low platform in its middle, and on its west side an altar reached by steps, with a round basin beside it and channels that may have carried away the blood of sacrifices or libations. Who was worshipped here, and how, is inferred from these features.' },
    { id: 'obelisks', name: 'The obelisks', certainty: 'Documented', text: 'Two obelisks about six metres high, made not by carving them but by cutting away the whole hilltop around them. They may stand for Dushara and al-Uzza, as the betyls do, though no inscription says so.' },
    { id: 'aaron', name: 'Aaron\u2019s tomb on Jabal Harun', certainty: 'Legendary', text: 'Tradition holds that Aaron, brother of Moses, died and was buried on Mount Hor, and has long identified it with Jabal Harun, the highest peak near Petra. A white shrine stands on its summit, rebuilt in the fourteenth century. Whether Aaron, or Mount Hor, was ever there cannot be shown.' },
    { id: 'urn-tomb', name: 'The Urn Tomb', certainty: 'Documented', text: 'The first of the Royal Tombs, perhaps of King Malichus II or Aretas IV. Behind its front is a single hall about 19 by 17 metres. In 446 or 447 Bishop Jason made it a church, as an inscription painted on its wall records, and the two middle burial niches in its back wall were cut back into an apse.' },
    { id: 'vaults', name: 'The vaults under the terrace', certainty: 'Documented', text: 'The Urn Tomb\u2019s courtyard stands on two storeys of built vaults. Locals call them as-Sijn, the Prison, but what they were used for is not known. The lower vaults can be walked into here; the upper storey is shown only by its arches.' },
    { id: 'royal-tombs', name: 'The Royal Tombs', certainty: 'Documented', text: 'Along the eastern cliff: the Silk Tomb, named for the swirling bands of colour in its stone; the Corinthian Tomb, its upper storey copying the Treasury\u2019s; and the Palace Tomb, three storeys high, its top storey built of blocks because the cliff was not tall enough. Who was buried in them is not known.' },
    { id: 'monastery-stair', name: 'The stair to the Monastery', certainty: 'Documented', text: 'About 800 steps, cut into the rock or built, climb the mountain to the Monastery. Here the climb is one straight flight of 94.' },
    { id: 'monastery-plaza', name: 'The Monastery\u2019s plaza', certainty: 'Documented', text: 'The Monastery faces a broad levelled space, once ringed with walls and a colonnade, where large gatherings could stand before it. Nearby an inscription mentions the association of Obodas the god, so the Monastery was probably a meeting place for the cult of the deified king Obodas I.' },
    { id: 'monastery', name: 'Ad Deir, the Monastery', certainty: 'Documented', text: 'About 47 metres wide and 48 high, from the mid-first century AD, with a tholos and urn above like the Treasury but plainer. Behind the eight-metre door is a single hall with a raised niche in its back wall, reached by steps, where an altar or a betyl stood. Its name comes from crosses cut on its walls in Byzantine times; it was never a monastery.' },
  ],
};

export const CHRIST_THE_REDEEMER: Lore = {
  place: 'christ-the-redeemer',
  name: 'Christ the Redeemer',
  built: 'Built from 1922 to 1931 on the summit of Corcovado, above Rio de Janeiro.',
  status: 'Standing.',
  history: [
    'The idea of a religious monument on Corcovado was first raised in the 1850s. A Catholic campaign in the 1920s raised money for it through donations across Brazil.',
    'It was designed by the Brazilian engineer Heitor da Silva Costa, with the French sculptor Paul Landowski. The face was sculpted by the Romanian Gheorghe Leonida.',
    'It was opened on 12 October 1931.',
    'A small chapel in the base was consecrated in 2006, on the statue’s 75th anniversary.',
  ],
  architecture: [
    'The statue is 30 metres tall on an 8-metre pedestal, and its arms span 28 metres.',
    'It is made of reinforced concrete, covered in a mosaic of small triangular tiles of soapstone.',
    'Corcovado is about 700 metres high. Lightning strikes the statue several times a year, and in 2014 a strike damaged the tips of its fingers.',
  ],
  significance: [
    'It is the best-known image of Rio de Janeiro and of Brazil, and one of the largest Art Deco sculptures in the world.',
    VOTE,
  ],
  hearsay: [
    { kind: 'Rumour', text: 'That the women who fixed the soapstone tiles wrote names and messages on the backs of them, which are now hidden in the statue.' },
    { kind: 'Uncertain', text: 'Popular histories credit different people with the final design, partly because of a disagreement over the sculptor’s role.' },
  ],
  reconstruction: 'The summit and the statue at a smaller scale, with the chapel in the base. The forest and the bay below are simplified.',
};

export const MACHU_PICCHU: Lore = {
  place: 'machu-picchu',
  name: 'Machu Picchu',
  built: 'Built in the 15th century, probably as a royal estate for the Inca emperor Pachacuti.',
  status: 'Standing, with its roofs gone and its stonework intact.',
  history: [
    'It stands about 2,430 metres up, on a ridge above the Urubamba river in the Andes of Peru.',
    'It was lived in for less than a century, and abandoned around the time of the Spanish conquest. The Spanish never found it.',
    'The American explorer Hiram Bingham brought it to world attention in 1911, guided by local farmers who lived there. A Peruvian, Agustín Lizárraga, had left his name on a wall in 1902.',
    'It has been a UNESCO World Heritage Site since 1983.',
  ],
  architecture: [
    'Its finest walls are ashlar: blocks cut so precisely that they fit without mortar.',
    'Doorways and windows are trapezoidal, narrower at the top, which helps them stand through earthquakes.',
    'Hundreds of terraces held soil for crops and drained the heavy rains, which kept the mountain from sliding.',
    'Among its buildings are the curved Temple of the Sun, the Temple of the Three Windows and the carved Intihuatana stone.',
  ],
  significance: [
    'It is the best-preserved Inca site, and shows how the Incas shaped whole mountains.',
    VOTE,
  ],
  hearsay: [
    { kind: 'Myth', text: 'That it was the “Lost City of the Incas”. Bingham believed it was Vilcabamba, the last Inca refuge. Vilcabamba was a different place, now identified at Espíritu Pampa.' },
    { kind: 'Uncertain', text: 'What the Intihuatana stone was for. Its name, “hitching post of the sun”, was given in modern times, and astronomical uses for it are proposed rather than proven.' },
    { kind: 'Uncertain', text: 'Its original name. A study in 2021 of old maps and documents suggested the Incas may have called it Huayna Picchu, or simply Picchu.' },
  ],
  reconstruction: 'A few terraces, houses and temples on a levelled ridge, with roofs of thatch put back. The real site is much larger and steeper.',
};

export const CHICHEN_ITZA: Lore = {
  place: 'chichen-itza',
  name: 'Chichén Itzá',
  built: 'A Maya city in the north of the Yucatán peninsula, at its greatest from about 600 to 1200 AD.',
  status: 'Standing and partly restored.',
  history: [
    'It was one of the largest Maya cities, with a mixed population and strong ties across Mesoamerica.',
    'Its name means “at the mouth of the well of the Itza”, after the Sacred Cenote, a deep natural sinkhole north of El Castillo.',
    'Offerings of jade, gold, pottery and human remains were dredged from the Sacred Cenote in the early 1900s.',
  ],
  architecture: [
    'El Castillo, the Temple of Kukulcán, is a stepped pyramid about 30 metres high, with a stairway on each of its four sides.',
    'Each stairway has 91 steps. Together with the platform at the top, that makes 365, the number of days in the solar year.',
    'Inside it is an older pyramid, with a stone Chac Mool figure and a red jaguar throne. In 2016 researchers detected a third, smaller pyramid inside that one.',
    'The Great Ball Court nearby is the largest known in Mesoamerica.',
  ],
  significance: [
    'It shows how closely Maya builders tied their architecture to the sky and the calendar.',
    VOTE,
  ],
  hearsay: [
    { kind: 'Uncertain', text: 'Near the equinoxes, afternoon sun casts a zigzag of light and shadow down the northern stairway, like a serpent joining the carved head at its foot. The effect is real. Whether the builders intended it is debated.' },
    { kind: 'Uncertain', text: 'A handclap in front of the stairway echoes back as a chirp, said to resemble the call of the quetzal bird. Whether this was designed is not known.' },
    { kind: 'Legend', text: 'Kukulcán, the feathered serpent god, descends the pyramid to visit his people.' },
  ],
  reconstruction: 'El Castillo at a smaller scale, with fewer steps, and the passage to the inner temple opened up. The plaza and the cenote are simplified.',
};

export const COLOSSEUM: Lore = {
  place: 'colosseum',
  name: 'Colosseum',
  built: 'Begun under the emperor Vespasian around 70 AD and opened by his son Titus in 80 AD.',
  status: 'Standing, though about two-thirds of it has been lost to earthquakes and stone robbers.',
  history: [
    'Its Roman name was the Flavian Amphitheatre, after the family of Vespasian, Titus and Domitian.',
    'It was built where Nero’s private lake had been, and paid for in part with spoils from the Jewish War.',
    'Its opening games lasted 100 days. It held gladiator fights, wild animal hunts and public executions for over four centuries.',
    'An earthquake in 1349 brought down the south side. Its fallen stone was used for buildings across Rome for centuries.',
  ],
  architecture: [
    'It is an ellipse about 189 by 156 metres, and about 48 metres high. It may have held 50,000 people or more.',
    'Its outside has three storeys of arches framed by half-columns: Doric below, then Ionic, then Corinthian, with a solid top storey.',
    'Under the arena floor is the hypogeum, a maze of tunnels and cages where animals and fighters waited to be raised by lifts.',
    'An awning, the velarium, could be stretched over the seats by sailors of the Roman navy.',
    'Behind the outer wall run two vaulted corridors on each storey, joined by stairs. Passages called vomitoria lead from them out onto the seats, which rise in tiers by rank: senators on the podium at the front, then knights, then citizens, then women and the poor on wooden benches at the very top.',
  ],
  significance: [
    'It is the largest amphitheatre ever built, and a model for stadiums to this day.',
    VOTE,
  ],
  hearsay: [
    { kind: 'Uncertain', text: 'Ancient writers mention the arena flooded for mock sea battles. Whether that happened here, before the hypogeum was built, is debated.' },
    { kind: 'Uncertain', text: 'That Christians were martyred here. It is an old tradition, but the evidence for executions of Christians in this building is thin.' },
    { kind: 'Legend', text: 'A saying attributed to the English monk Bede: while the Colosseum stands, Rome stands; when it falls, Rome falls, and with it the world.' },
    { kind: 'Uncertain', text: 'Its name probably comes from the Colossus of Nero, a giant bronze statue that stood beside it. That statue was named after the Colossus of Rhodes.' },
  ],
  reconstruction: 'At half its real size, with the outer wall whole on the north side and broken on the south, as it is today. You can walk in through the arches, round the corridors, up the stairs to every storey, out through the vomitoria onto the seats, and down into the hypogeum, where part of the arena floor has been restored as it has been in Rome. Passages and stairs are wider and simpler than the real ones, and the seating has fewer rows. The ruin is tidied: the seats are drawn whole, though most of their marble was taken long ago. Every space is labelled: documented spaces follow the surveys, and anything inferred or imagined says so.',
  spaces: [
    { id: 'outer-wall', name: 'The outer wall', certainty: 'Documented', text: 'Eighty arches on each of three storeys, framed by half-columns, under a solid top storey with small windows. Along its top are the stone brackets that held the masts for the awning. The south side fell in the earthquake of 1349; the brick buttresses at the ends of the surviving stretch were built in the early 1800s to hold it up.' },
    { id: 'north-entrance', name: 'The northern entrance', certainty: 'Documented', text: 'The four arches on the axes had no numbers and were kept for the emperor and the officials. The northern one faced the Esquiline hill. Everyone else came in through the 76 numbered arches, whose numbers you can still read over them; their tickets told them which.' },
    { id: 'ambulacra', name: 'The vaulted corridors', certainty: 'Documented', text: 'Two ring corridors, one behind the other, run right round the building on the ground floor and the storey above, letting a crowd fill or empty the seats in minutes. Their real vaults are curved; here they have flat ceilings.' },
    { id: 'stairs', name: 'The stairs between storeys', certainty: 'Inferred', text: 'Stairs rose between the corridors to every level. Many survive, but where each flight ran is only partly known; these follow the outer corridor and are wider than the real ones.' },
    { id: 'vomitoria', name: 'The vomitoria', certainty: 'Documented', text: 'Passages from the corridors out onto the seats, named from the Latin for \u2018to spew forth\u2019 because they poured people out. There were about 64 to 80; here there are fewer.' },
    { id: 'podium', name: 'The podium', certainty: 'Documented', text: 'A broad terrace at the front, a few metres above the arena, where the senators sat on their own chairs. Names of senators carved into its seats have been found.' },
    { id: 'primum', name: 'The first tier', certainty: 'Documented', text: 'The rows behind the podium, kept for the knights, the equites. The marble seats here are restored in the reconstruction; in Rome most were taken for other buildings.' },
    { id: 'secundum', name: 'The second tier', certainty: 'Documented', text: 'Above a walkway, the rows for ordinary citizens, divided again by rank. The walkways between tiers, the praecinctiones, kept the classes apart.' },
    { id: 'gallery', name: 'The top gallery', certainty: 'Inferred', text: 'At the very top, under a colonnaded roof, wooden benches for women, slaves and the poor. Only fragments of its columns survive; its form here is a reconstruction.' },
    { id: 'velarium', name: 'The masts of the awning', certainty: 'Inferred', text: 'Masts stood in the brackets on the outer wall, and an awning was hauled out on ropes over the seats to shade them. How it was rigged is debated; the masts are shown, the awning is not.' },
    { id: 'tribunal', name: 'The magistrates\u2019 box', certainty: 'Inferred', text: 'Across from the emperor\u2019s box, on the northern side, sat the official who paid for the games. That there was a box here is documented; its form is not.' },
    { id: 'pulvinar', name: 'The emperor\u2019s box', certainty: 'Inferred', text: 'The emperor watched from a box in the middle of the southern side. It is lost, and its form here is a guess.' },
    { id: 'commodus', name: 'The Passage of Commodus', certainty: 'Documented', text: 'A passage under the southern seats, decorated with stucco, that let the emperor reach his box without crossing the crowds. It is named after Commodus, who is said to have survived an assassination attempt in it, though it is older than him. It was opened to visitors in 2025.' },
    { id: 'triumphalis', name: 'The Gate of Triumph', certainty: 'Documented', text: 'The western gate on the long axis, the Porta Triumphalis, through which the procession and the fighters entered the arena.' },
    { id: 'libitinensis', name: 'The Gate of Libitina', certainty: 'Documented', text: 'The eastern gate, named after Libitina, the goddess of funerals: the dead were carried out through it.' },
    { id: 'arena', name: 'The restored arena floor', certainty: 'Documented', text: 'The arena floor was wooden planks covered with sand, the harena that gave it its name. Part of it was rebuilt in the 2000s, as here, over the hypogeum. The trapdoors over the lifts are marked in it.' },
    { id: 'hypogeum', name: 'The hypogeum', certainty: 'Documented', text: 'Two storeys of corridors and cages under the arena, added under Domitian. A central corridor runs the length of it, with long walls either side holding the lifts. Its walls are drawn lower and its corridors wider than the real ones, and it has one storey here, not two.' },
    { id: 'lift', name: 'The lifts', certainty: 'Documented', text: 'Animals and scenery were hoisted up in cages by capstans to trapdoors in the arena floor. There were perhaps 28, and later as many as 60, though the count is uncertain. A working one was rebuilt in 2015 and hoisted to the floor in a demonstration.' },
    { id: 'nemesis', name: 'The shrine of Nemesis', certainty: 'Imagined', text: 'Fighters in other amphitheatres prayed to Nemesis, goddess of fate, at shrines near the arena. None is known in the Colosseum\u2019s hypogeum; this one is imagined.' },
    { id: 'tunnel', name: 'The tunnel to the gladiators\u2019 school', certainty: 'Inferred', text: 'A tunnel led from the hypogeum to the Ludus Magnus, the gladiators\u2019 school next door. That it existed is documented; its route here is a guess.' },
    { id: 'ludus', name: 'The Ludus Magnus', certainty: 'Documented', text: 'The largest gladiators\u2019 school in Rome, with its own small arena for training, ringed by the fighters\u2019 rooms. Half of it was excavated in the 1930s and can be seen from the street; the rest lies under the street.' },
    { id: 'colossus', name: 'The base of the Colossus', certainty: 'Documented', text: 'A bronze statue of Nero over 30 metres high stood here, later turned into the sun god. The building may have taken its name from it. Its base stood until 1933 and is marked in the paving.' },
    { id: 'arch', name: 'The Arch of Constantine', certainty: 'Documented', text: 'Built in 315 AD for Constantine\u2019s victory at the Milvian Bridge, much of it from sculpture taken off older monuments.' },
    { id: 'cross', name: 'The cross', certainty: 'Documented', text: 'Set up on the edge of the arena in memory of Christian martyrs. The cross is real; whether Christians died here is not known.' },
  ],
};

export const TAJ_MAHAL: Lore = {
  place: 'taj-mahal',
  name: 'Taj Mahal',
  built: 'Built by the Mughal emperor Shah Jahan, from about 1632. The tomb was finished around 1643, and the whole complex around 1653.',
  status: 'Standing.',
  history: [
    'Shah Jahan built it in memory of his wife Mumtaz Mahal, who died in 1631 giving birth to their fourteenth child.',
    'Its chief architect was probably Ustad Ahmad Lahauri. Thousands of craftsmen worked on it, from across the Mughal empire and beyond.',
    'In 1658 Shah Jahan was deposed by his son Aurangzeb and confined in Agra Fort, across the river, until his death in 1666. He was buried beside his wife.',
  ],
  architecture: [
    'The tomb is white marble from Makrana in Rajasthan, inlaid with semi-precious stones in floral designs, a technique called pietra dura.',
    'Verses from the Quran in black marble frame its arches. The calligrapher Amanat Khan signed his work.',
    'Its four minarets lean very slightly outwards. A common explanation is that they would fall away from the tomb in an earthquake.',
    'Inside, a marble screen surrounds the cenotaphs. The real graves are in a crypt below. Shah Jahan’s cenotaph, added later, is the only thing not placed symmetrically.',
    'It stands at the far end of a walled garden divided into four by water channels, in the Persian style called charbagh.',
  ],
  significance: [
    'It is often called the finest building of Mughal architecture, and is a UNESCO World Heritage Site.',
    VOTE,
  ],
  hearsay: [
    { kind: 'Myth', text: 'That Shah Jahan cut off the hands of the craftsmen so they could never build anything as beautiful. There is no evidence for it.' },
    { kind: 'Legend', text: 'That he planned a matching black marble tomb for himself across the river. The story comes from a 17th-century European traveller, and excavations found no sign of it.' },
  ],
  reconstruction: 'The whole complex can be explored, from the gateway through the garden to the tomb, then down to the river and across it. The tomb is at about 0.6 of its real size and everything else at about half, and the garden is much shortened. Inside the tomb you can visit both storeys of rooms, the stairs inside its walls, the roof, the hollow inside the dome, the crypt and the minaret stairs. The inlay and calligraphy are only suggested. The inner dome is stepped rather than curved, and the forecourt and its bazaars are left out. Visitors cannot enter the crypt, the upper rooms, the roof, the minarets or the riverside cells today; here they can.',
  spaces: [
    { id: 'gate', name: 'The great gateway', certainty: 'Documented', text: 'The Darwaza-i Rauza, of red sandstone outlined in white marble. An octagonal hall lies between its two great arches, so the tomb appears framed in the arch only as you pass through. Verses of the Quran inviting the faithful into paradise frame the outer arch. Along its top run rows of small domed pavilions: eleven on each face, twenty-two in all.' },
    { id: 'gate-roof', name: 'The gateway roof', certainty: 'Inferred', text: 'The gateway has upper rooms and a roof terrace reached by stairs inside its walls. Where those stairs run is not published, and visitors are not allowed up. This flight is placed where one could fit.' },
    { id: 'garden', name: 'The charbagh', certainty: 'Documented', text: 'A walled garden divided into four by raised walks and water channels, then into smaller beds again, in the Persian pattern meant to recall the four rivers of paradise. In the real garden it is about 300 metres from the gate to the tomb; here it is far shorter. The cypresses are a later planting; the Mughal garden was fuller, with fruit trees and flowers.' },
    { id: 'tank', name: 'The raised tank', certainty: 'Documented', text: 'Where the channels cross is a raised marble tank, called al-Hawd al-Kawthar after the pool of abundance in paradise. Its still water reflects the tomb. The bench beside it is where so many photographs are taken.' },
    { id: 'plinth', name: 'The plinth', certainty: 'Documented', text: 'The tomb stands on a square marble platform about seven metres high, with a minaret at each corner. It is reached by a stair at the middle of its south side, as here.' },
    { id: 'entrance', name: 'The great arch', certainty: 'Documented', text: 'Each face has a tall arch, the iwan, inside a rectangular frame, the pishtaq, with a band of black marble calligraphy around it. The letters grow larger towards the top so that they look the same size from the ground. Only the southern arch has an open door into the tomb.' },
    { id: 'crypt-stair', name: 'The stair to the crypt', certainty: 'Documented', text: 'In the southern entrance room, a stair under a pointed vault goes down into the plinth to the real tomb chamber below. It is closed to visitors.' },
    { id: 'chamber', name: 'The central hall', certainty: 'Documented', text: 'An octagonal hall about 24 metres high under the inner dome, with an arch on each side. Its walls are carved with flowers and inlaid with stone, and the whole hall echoes. It is lit only through marble lattices. The lamp is a copy of a lamp in a Cairo mosque, given by Lord Curzon in 1909.' },
    { id: 'cenotaphs', name: 'The cenotaphs and the screen', certainty: 'Documented', text: 'Inside an octagonal marble lattice screen are two empty tombs. Mumtaz Mahal\u2019s is in the exact centre. Shah Jahan\u2019s, added at his burial in 1666, lies beside it to the west, and is the only thing in the whole complex placed off its axis.' },
    { id: 'rooms', name: 'The ground-floor rooms', certainty: 'Documented', text: 'The hall is ringed by eight rooms: one behind each great arch and one in each corner, linked by passages. The plan is called hasht bihisht, \u2018eight paradises\u2019. In the building the corner rooms are octagonal; here they are square.' },
    { id: 'tomb-stairs', name: 'The stairs in the walls', certainty: 'Inferred', text: 'Stairs inside the thickness of the walls lead to the upper rooms and the roof. Their exact courses are not published; these, in the corner rooms, follow the usual Mughal arrangement.' },
    { id: 'upper-rooms', name: 'The upper rooms', certainty: 'Documented', text: 'A second storey of eight rooms, the same plan as below, with lattice openings looking down into the central hall. They are closed to visitors.' },
    { id: 'roof', name: 'The roof', certainty: 'Documented', text: 'A flat terrace around the drum of the dome, with an open pavilion called a chhatri at each corner. From here the frames of the great arches rise above the parapet.' },
    { id: 'dome-hatch', name: 'The door in the drum', certainty: 'Imagined', text: 'Invented so that the hollow inside the dome can be explored. How the real hollow is reached for maintenance is not published.' },
    { id: 'dome-void', name: 'The hollow between the domes', certainty: 'Documented', text: 'The dome is double. The inner dome over the hall is much lower than the outer one, leaving a tall empty space between them inside the drum. The hollow is real. The wooden deck you stand on is invented.' },
    { id: 'crypt', name: 'The lower tomb chamber', certainty: 'Documented', text: 'The real graves of Mumtaz Mahal and Shah Jahan are in a plain chamber in the plinth, directly below the cenotaphs and in the same arrangement, because Islamic tradition discourages decorating a grave. Visitors are let in only during the Urs, the three days marking Shah Jahan\u2019s death anniversary.' },
    { id: 'minaret', name: 'The minarets', certainty: 'Documented', text: 'Each minaret has a winding stair inside, two balconies and an open pavilion at the top. They lean very slightly outwards. Their stairs were closed to the public in the 1980s, after a crowd crush and a number of suicides. Here they are shorter than the real ones, which are about 40 metres tall.' },
    { id: 'mosque', name: 'The mosque', certainty: 'Documented', text: 'A red sandstone mosque with three domes to the west of the tomb, facing Mecca. It is still used for Friday prayers, when the complex is closed to tourists. The black outlines on its floor mark places for 569 worshippers.' },
    { id: 'jawab', name: 'The jawab', certainty: 'Documented', text: 'A matching building to the east, called the jawab or \u2018answer\u2019. It cannot be a mosque because it faces the wrong way. It was built to keep the complex symmetrical, and may have been used as a guesthouse.' },
    { id: 'cells', name: 'The rooms under the terrace', certainty: 'Documented', text: 'Under the riverside terrace is a long arched corridor with rooms off it, their arches to the river bricked up. These are the \u201822 sealed rooms\u2019 of rumour. In 2022 the Archaeological Survey of India published photographs of them, taken during repairs, showing nothing but empty plastered rooms. The claim that they hide a Hindu temple has no historical basis.' },
    { id: 'cells-breach', name: 'The broken arch', certainty: 'Imagined', text: 'The real arches are all sealed. This one is shown broken through so that the rooms can be entered from the riverbank.' },
    { id: 'ghat', name: 'The stair to the river', certainty: 'Inferred', text: 'Mughal riverfront gardens along the Yamuna had stairs and landings down to the water, the usual way in by boat. This one\u2019s place and form are guessed.' },
    { id: 'ford', name: 'The Yamuna', certainty: 'Imagined', text: 'The river once ran right below the terrace. Here it is shallow enough to wade across to the far bank; the real river would be crossed by boat.' },
    { id: 'mehtab', name: 'The moonlight garden', certainty: 'Documented', text: 'Mehtab Bagh, a garden across the river laid out on the same axis as the tomb. Excavations from the 1990s found a large octagonal pool, placed to reflect the tomb, and the walls and towers of the garden\u2019s riverside edge.' },
    { id: 'black-taj', name: 'The black Taj', certainty: 'Legendary', text: 'The story that Shah Jahan meant to build a black marble tomb for himself here, joined to the white one by a bridge, comes from the French traveller Tavernier, who visited in 1665. Excavations found the garden, not a tomb. The black stones that were found turned out to be white marble darkened with age. These dark foundations are invented.' },
  ],
};

export const MODERN_LORE: readonly Lore[] = [
  GREAT_WALL, PETRA, CHRIST_THE_REDEEMER, MACHU_PICCHU, CHICHEN_ITZA, COLOSSEUM, TAJ_MAHAL,
];
