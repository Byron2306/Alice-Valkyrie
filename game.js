"use strict";
(() => {
  const canvas = document.querySelector("#game");
  let g = canvas.getContext("2d");
  g.imageSmoothingEnabled = false;
  // ============ AUDIO SYSTEM ============
  let audioCtx = null;
  let musicGain = null;
  let sfxGain = null;

  function initAudio() {
    if (audioCtx) return;
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    musicGain = audioCtx.createGain();
    musicGain.gain.value = 0.39;
    musicGain.connect(audioCtx.destination);
    sfxGain = audioCtx.createGain();
    sfxGain.gain.value = 0.62;
    sfxGain.connect(audioCtx.destination);
    loadSound();
    mix();
  }

  function playNote(
    freq,
    duration,
    type = "square",
    gain = 0.3,
    dest = sfxGain,
  ) {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    g.gain.setValueAtTime(gain, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(g);
    g.connect(dest);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  }

  const samples = {};
  let mixKey = "";
  function loadSound() {
    for (const [key, url] of Object.entries({
      alice: "audio/alice.mp3",
      cut: "audio/cut.mp3",
      hit: "audio/hit.mp3",
    })) {
      fetch(url)
        .then((r) => r.arrayBuffer())
        .then((bytes) => audioCtx.decodeAudioData(bytes))
        .then((buffer) => {
          samples[key] = buffer;
        })
        .catch(() => {
          console.warn("Audio unavailable:", key);
        });
    }
  }
  // The performance is a single local sound bank. Cue boundaries sit in pauses.
  const dialogue = [
    [
      0.36,
      6.48,
      "My little brother and I had a code. Two knocks meant, “Are you there?”",
    ],
    [6.56, 9.7, "One knock back meant, “I’m here.”"],
    [
      10.18,
      14.7,
      "Three winters ago, I carried Finn’s shield home from the sea.",
    ],
    [15.08, 19.67, "This morning, something under the orchard knocked twice."],
    [20.15, 24.65, "Finn? It’s Alice. I’m coming down."],
    [
      25.1,
      29.7,
      "Lovely. A haunted hole in the ground. He knows I hate those.",
    ],
    [
      30.1,
      34.73,
      "That’s his whistle! He used to drive the gulls mad with it.",
    ],
    [35.08, 39.85, "Light the harbour lamp. If he’s out there, he’ll see it."],
    [40.22, 44.9, "A ferry full of souls, frozen halfway home."],
    [45.21, 49.72, "The King chained the ferry to his crown."],
    [50.09, 54.87, "Right. Let’s see how His Majesty likes a hot forge."],
    [55.19, 59.87, "Get that airship up! I’ll cut the last chain myself."],
    [60.13, 64.94, "You’ve kept them waiting long enough. Let them go."],
    [65.84, 69.85, "Two knocks. I hear you, Finn."],
    [70.18, 74.69, "I’m here. You can go home now."],
    [75.25, 79.83, "Oh, I’m absolutely keeping that."],
    [80.27, 84.65, "That went beautifully. Nobody saw it, did they?"],
    [88.04, 89.72, "Out of my way!"],
  ];
  let speech = null,
    pendingLines = [],
    voiceNode = null,
    portrait,
    act = 0,
    response = false,
    answered = false;
  const heard = new Set();
  const cast = [
    [
      "Tor",
      [
        "My daughter took the last ferry. The harbour lamp went out before she turned.",
        "Dad's compass points west. That's where he promised to meet Mum.",
        "That little silver oar? She carved it the year she learned to swim.",
        "Red sails! That's my girl at the tiller. Look at her go!",
      ],
    ],
    [
      "Ylva",
      [
        "The King took the ember. Now even the sparks freeze in midair.",
        "See those dents? Finn used my best tongs to crack walnuts.",
        "This mould cast the anchor that held the ferry through three storms.",
        "The furnace is singing again. Take the wings. Mind the eyebrows.",
      ],
    ],
    [
      "Eir",
      [
        "I can get you above the clouds. The last chain is yours to cut.",
        "That star was our compass when the night swallowed the mountains.",
        "My pilot pin. I gave it to Finn before his first crossing.",
        "Sunlight on both wings. I never thought I'd fly home in daylight.",
      ],
    ],
    [
      "Liv",
      [
        "Listen to the roots, Alice. Something down there remembers you.",
        "That bronze bell called the children home before the first frost.",
        "Finn rang the silver one twice. You always answered him.",
        "The trees have blossom again. Here, smell the first apple.",
      ],
    ],
    [
      "Pip",
      [
        "I'm Pip. Official guide to the underworld. Please ignore the screaming.",
        "The Thornback! When those tusks drop, jump!",
        "Old Ironclaw. Three claws, no manners. Mind the snap!",
        "The furnace queen! Watch the sparks. They're coming in pairs!",
        "That's the Frost King. I thought he'd be shorter.",
        "Hold still. I'm very good at mending people. Mostly.",
        "Hey! I found something. Try your sword on that cracked stone.",
        "I used to ride on Finn's shoulder. He saved this spot for you.",
      ],
    ],
    [
      "Frost King",
      [
        "A Valkyrie. Come to claim one more soul for the sky?",
        "My daughter is on that ferry. If it sails, I lose her twice.",
        "Stay, Alice. In my winter, no one ever has to say goodbye.",
        "You broke the chain. I can hear her singing.",
        "Go on, little one. I'll watch from here.",
      ],
    ],
  ];
  let faces,
    guardian,
    drop,
    pip,
    page = 0,
    returnState = "map",
    sequence = [];
  const order = [3, 0, 1, 2],
    guardians = ["Old Ironclaw", "Furnace Queen", "Frost King", "Thornback"];
  const gifts = ["Tide Lantern", "Forge Wings", "Dawn Crown", "Echo Feather"];
  const power = [
    "Stars recharge faster. Go right to the Forge.",
    "Hold jump as you fall to glide. Fly to Winter.",
    "The ferry sails. Revisit any coast.",
    "Jump again in midair. Go left to Sunspire.",
  ];
  const artifacts = [
    [
      "Brass compass",
      "Tor filed away the north mark. His wife lived west of the harbour and that was the only direction he needed.",
    ],
    [
      "Silver oar",
      "A tiny oar with six teeth marks. Tor’s daughter held it between her teeth the first time she swam out to the boat.",
    ],
    [
      "Smith’s tongs",
      "Finn cracked a walnut with these and left a dent. Ylva hammered the other jaw to match. Now every nail bears his mark.",
    ],
    [
      "Anchor mould",
      "Two handprints in the clay. Ylva and Finn poured the ferry’s anchor together. Its chain was meant to save lives.",
    ],
    [
      "Fallen star",
      "Eir navigated three sunless winters by this cold shard. Its glow always grew stronger just above the frozen ferry.",
    ],
    [
      "Pilot pin",
      "Finn pinned a note inside the wings. “Save me a window seat.” Eir still leaves the seat beside her empty.",
    ],
    [
      "Bronze bell",
      "Liv rang this at dusk to call the children home. Finn always waited until Alice came looking for him.",
    ],
    [
      "Silver bell",
      "A scratch on the rim, then two close together. Liv heard the same rhythm in the roots the morning the orchard froze.",
    ],
  ];
  const pairPower = [
    "One extra heart",
    "+1 finishing strike",
    "Glide slows falls further",
    "Pip heals an extra heart",
  ];
  const recovered = new Set();
  try {
    for (let i = 0; i < 8; i++)
      if (localStorage.getItem("alice-cache-" + (i >> 1) + "-" + (i % 2)))
        recovered.add(i);
  } catch {}
  const pair = (n) => recovered.has(2 * n) && recovered.has(2 * n + 1);
  const maxHP = () =>
    (pair(0) ? 6 : 5) +
    D.stats[3] +
    2 * Number(wear(1)) +
    lifeBonus() +
    Number(bond(2, 2)) +
    Number(charter(1, 0));
  const keyOf = (n, i) => 20 + n * 10 + i;
  const hasRelic = (n) => resolved(n) || (n === 3 && cleared > 0);
  const locked = (n) => n !== 3 && !hasRelic(n === 0 ? 3 : n - 1);
  const recordings = {
    book0: [
      [
        0.16,
        11.6,
        "Pip, you stole my blue ribbon again. Tie it to the far rail this time. Alice always looks for a scrap of sky when she’s afraid to jump.",
      ],
      [
        12.36,
        23.1,
        "Ylva let me stamp our tune into the mould. One day when the whole harbour rings the hour, Alice will hear us practising on the pots.",
      ],
      [
        23.86,
        36.1,
        "You always waited for my answer. This time I waited for yours. I heard you, Alice. There’s warm bread on the other side, and someone saved me a window seat.",
      ],
      [
        36.86,
        49.4,
        "I left two lamps burning. One for the boats going out, one for the boats coming back. Tell Liv I know it costs oil. I’ll pay her when I get home.",
      ],
    ],
    book1: [
      [
        0.16,
        9,
        "Tor filed away the north mark. His wife lived west of the harbour and that was the only direction he needed.",
      ],
      [
        9.76,
        19.3,
        "A tiny oar with six teeth marks. Tor’s daughter held it between her teeth the first time she swam out to the boat.",
      ],
      [
        20.06,
        29.6,
        "Finn cracked a walnut with these and left a dent. Ylva hammered the other jaw to match. Now every nail bears his mark.",
      ],
      [
        30.36,
        38.8,
        "Two handprints in the clay. Ylva and Finn poured the ferry’s anchor together. Its chain was meant to save lives.",
      ],
      [
        39.56,
        47.6,
        "Eir navigated three sunless winters by this cold shard. Its glow always grew stronger just above the frozen ferry.",
      ],
      [
        48.36,
        56.8,
        "Finn pinned a note inside the wings. “Save me a window seat.” Eir still leaves the seat beside her empty.",
      ],
      [
        57.56,
        65.6,
        "Liv rang this at dusk to call the children home. Finn always waited until Alice came looking for him.",
      ],
      [
        66.36,
        75.6,
        "A scratch on the rim, then two close together. Liv heard the same rhythm in the roots the morning the orchard froze.",
      ],
    ],
    pip: [
      [
        0.03,
        5.3,
        "I'm Pip. Official guide to the underworld. Please ignore the screaming.",
      ],
      [5.53, 9.2, "The Thornback! When those tusks drop, jump!"],
      [9.43, 13.9, "Old Ironclaw. Three claws, no manners. Mind the snap!"],
      [
        14.13,
        19.0,
        "The furnace queen! Watch the sparks. They're coming in pairs!",
      ],
      [19.23, 23.7, "That's the Frost King. I thought he'd be shorter."],
      [23.93, 28.4, "Hold still. I'm very good at mending people. Mostly."],
      [
        28.63,
        33.9,
        "Hey! I found something. Try your sword on that cracked stone.",
      ],
      [
        34.13,
        40.2,
        "I used to ride on Finn's shoulder. He saved this spot for you.",
      ],
      [40.43, 44.1, "You left me room on your shoulder."],
      [44.33, 49.6, "That book knows my name. What if I start forgetting yours?"],
      [49.83, 54.3, "Then say it with me. Alice. There. Still here."],
      [54.53, 59.0, "Fair enough. You carry it. I'll watch your back."],
      [59.23, 64.1, "That's my name in the ink. Don't let it dry."],
      [64.33, 68.4, "Left wing, right wing. We'll get there together."],
      [68.63, 72.3, "If I start smoking, turn me over."],
      [72.53, 75.1, "Two tugs. I promise."],
      [75.33, 80.2, "She drew a raven here. Look at his ridiculous feet."],
    ],
    star: [
      [
        0.03,
        13.0,
        "The bell came back with a child’s mitten in it. Still warm. Pip, if I tug the rope twice, haul us up. If I tug three times… bring a bigger sword.",
      ],
      [
        13.23,
        23.5,
        "Pip, those pipes are singing the names from your ledger. I can hear a second voice underneath. It’s teaching the children how to answer.",
      ],
      [
        23.73,
        35.5,
        "Three little lights ahead. Each one blinks when I say a name. The beast is using the prisoners as bait. Let’s give it something else to chew on.",
      ],
      [
        35.73,
        48.7,
        "Pip, she wasn’t running away from us. See the little marks on the rail? She carried me this far. Every time I cried she put me down and drew another bird.",
      ],
      [
        48.93,
        59.2,
        "Mum, I’ve spent half my life trying to remember your face. I’m going to sit right here and learn it. Pip, shut the book.",
      ],
      [59.43, 63.1, "It was Finn's idea. Mind the braid."],
      [63.33, 65.9, "I packed a fork."],
      [66.13, 69.1, "Three if you see teeth."],
      [69.33, 72.3, "He's got your feet, Pip."],
      [72.53, 76.2, "Then we'll write it in my hand."],
      [76.43, 79.8, "Keep the book. I trust you."],
      [80.03, 83.0, "I'll carry it from here."],
    ],
    feathers: [
      [0.03, 3.7, "I checked the ledger. You're still here."],
      [3.93, 8.4, "First rule of flying. Never look at your feet."],
      [8.63, 11.6, "My tail's on fire, Alice!"],
      [11.83, 15.2, "Two pulls on the rope, right?"],
      [15.43, 20.3, "That bird on the bridge. Did your mum draw him?"],
      [20.53, 25.4, "I miss the weight of the book. Silly, isn't it?"],
      [25.63, 30.5, "You trusted me with this. I'll keep your name safe."],
      [30.73, 34.1, "Finn would have loved that jump."],
      [34.33, 38.8, "Did you hear it? The bell rang for us."],
      [39.03, 43.1, "It's so quiet. Even the roots are listening."],
    ],
    liv: [
      [
        0.03,
        4.9,
        "Listen to the roots, Alice. Something down there remembers you.",
      ],
      [
        5.13,
        10.4,
        "That bronze bell called the children home before the first frost.",
      ],
      [10.63, 15.5, "Finn rang the silver one twice. You always answered him."],
      [15.73, 20.6, "The trees have blossom again. Here, smell the first apple."],
      [20.83, 24.9, "Shall I ring the bell for Finn tonight?"],
      [25.13, 28.8, "One stroke for every boat still out."],
      [29.03, 33.9, "Then sit with me. The roots can do the talking."],
    ],
    runa: [
      [
        0.03,
        9.1,
        "Three mornings now, the ferry’s come in empty. Even the dead have stopped arriving. Someone’s put a padlock on the river.",
      ],
      [
        9.33,
        16.9,
        "My sister baked for every crossing. Find her three flour sacks and I’ll light the ovens again.",
      ],
      [
        17.13,
        22.8,
        "Smell that? The first loaf goes to the ferryman. The second’s yours.",
      ],
      [
        23.03,
        31.7,
        "The mill’s turning! A passenger left this branch on the dock. It’s growing towards the oak, even in the dark.",
      ],
      [31.93, 35.3, "One loaf left. Who gets it?"],
      [35.53, 40.4, "I'll wrap it for the crossing. He forgets to eat."],
      [40.63, 44.7, "Here. Break it down the middle. We'll share."],
    ],
    alder: [
      [
        0.03,
        9.1,
        "They drilled into my heart to make a toll road. Wake my roots before the last of the old paths closes.",
      ],
      [
        9.33,
        16.5,
        "Three gilded eggs fell when the branches shook. Bring them back before the crows spot them.",
      ],
      [
        16.73,
        22.4,
        "Three little heartbeats. Hold still, little raven. They think you’re their father.",
      ],
      [
        22.63,
        31.7,
        "The old trail is open. Something below the Warrens is counting the dead. Listen for the chime of a silver coin.",
      ],
    ],
    siv: [
      [
        0.03,
        9.5,
        "A bird in a silver mask has been taking names off the passenger list. Your raven knows his whistle. Ask him why.",
      ],
      [
        9.73,
        16.9,
        "Look for three lost names in the caves. I can stitch them back onto the list.",
      ],
      [
        17.13,
        22.4,
        "Anja. Leif. Inge. I’ll read them aloud so the river remembers.",
      ],
    ],
    brokk: [
      [
        0.03,
        12.6,
        "A mail skiff landed with no pilot. Just a page from Pip’s ledger, folded round a lump of iron. The iron was singing. I’ve never hated a tune so much.",
      ],
      [
        12.83,
        21.9,
        "A soul for every wagon of ore. That’s the price they wrote into the ledger. Send two freight cars back empty.",
      ],
      [
        22.13,
        30.5,
        "The Warden keeps winding the same hour. Break his gear locks and the prisoners can finally reach the river.",
      ],
      [
        30.73,
        40.6,
        "Something was scratching inside the last ore car. Pip found a list of names under the floorboards. They’re shipping them to the Cathedral.",
      ],
      [
        40.83,
        49.9,
        "The last fire went out. For a moment, the entire mountain breathed. Then every clock in Ironheart began to strike thirteen.",
      ],
      [
        50.13,
        59.2,
        "The old mail skiff needs a patch. Get me silk from the falls, then get that owl off the flight path.",
      ],
      [
        59.43,
        66.6,
        "She floats! Take the pilot’s star. It earns extra experience. Next mail run’s for the Emberlands.",
      ],
      [66.83, 72.5, "My boy stamped his name into that hammer. Can you read it?"],
      [72.73, 77.2, "Aye. If I say it every morning, it stays."],
      [77.43, 81.9, "Good. Leave the rust. Those little dents are his."],
    ],
    rival: [
      [
        0.03,
        10.3,
        "I’ll trade you this brass key for a sack of bread. Proper bread, mind you. The last one had a weevil with a family.",
      ],
      [
        10.53,
        16.2,
        "Take the key. And mind the waterfall. The stag there collects debts.",
      ],
    ],
    rain: [
      [
        0.03,
        8.7,
        "The brass key fits a lock cut into the cliff. Behind the spray, antlers catch a strip of silver sailcloth.",
      ],
      [
        8.93,
        17.6,
        "A scrap of sky silk. The mark on the edge belongs to a ship that went down in the clouds.",
      ],
    ],
    yrsa: [
      [
        0.03,
        11.8,
        "Your mother paid the ferryman with a memory. Yours. I stitched your name into this coat before you forgot it. See the crooked A? You insisted on helping.",
      ],
    ],
    svala: [
      [
        0.03,
        12.6,
        "I watched Sigrun cross the bridge barefoot with you in her arms. She left a flame at this end. It’s been waiting nineteen winters for you to pick it up.",
      ],
      [
        12.83,
        24.2,
        "I swore I’d put an arrow through the first thing that opened that door. Good thing I recognised your terrible footwork. You’ve got your mother’s left knee.",
      ],
      [24.43, 28.9, "Your left knee still turns in. Want a lesson?"],
      [29.13, 33.6, "Feet apart. Good. Now try to knock me down."],
      [33.83, 37.5, "A race, then. Last one home cooks."],
    ],
    sigrun: [
      [
        0.03,
        12.2,
        "The man in the raven mask writes names into the ledger. You put mine there to find me. He’s been trying to teach you to write yours ever since.",
      ],
      [
        12.43,
        25.0,
        "You used to sleep with your fist round my braid. For years I woke up holding my own hair. Come here, little star. For one minute, let the dead wait.",
      ],
      [25.23, 30.5, "She whistles a tune I knew before I knew my name."],
      [30.73, 36.0, "You were trying to whistle. All I could hear was wind."],
      [36.23, 39.9, "Tomorrow, then. We'll make a new one."],
    ],
    west: [
      [
        0.03,
        13.0,
        "Spring at last. The ferryman’s been sailing all week without a single passenger. I know a place where the river goes under the trees. And yes, I know who lives there.",
      ],
      [
        13.23,
        25.0,
        "I used to carry his ledger. Every name I crossed out bought me another day in the sun. Then I saw Finn’s name. Alice… I stole the book.",
      ],
      [
        25.23,
        34.7,
        "Those furnaces run on names. The first one I heard was my own. Alice, put the fires out before they finish reading.",
      ],
      [
        34.93,
        45.9,
        "The river’s moving again. A brass diving bell just surfaced with a message etched into the glass. “Don’t follow the lights.” Naturally, Alice has already packed.",
      ],
      [
        46.13,
        56.0,
        "That brass bell from Ironheart? It’s knocking. Two taps, then silence. That’s the signal to haul somebody up. Alice… the bell is empty.",
      ],
      [
        56.23,
        62.6,
        "Alice… I can’t. Someone’s still writing in it. And it’s my name this time.",
      ],
    ],
    deep: [
      [
        0.03,
        8.4,
        "Under the crab’s shell Alice finds a knotted rope. Two tugs. She pulls back twice. Far below, someone answers.",
      ],
      [
        8.63,
        18.9,
        "The last chord fades. A girl’s voice comes through the pipe. “When you reach the bottom, shut your eyes. It knows who you miss.”",
      ],
      [
        19.13,
        31.3,
        "Alice cuts the nets. One by one, little hands close around the rope. Pip counts every name home. There’s one left in the ledger, in Alice’s own handwriting. Mother.",
      ],
      [
        31.53,
        41.0,
        "One name left in the ledger. Mother. Look, Alice. There’s gold thread running out of the ink. It’s pointing to the mountains.",
      ],
      [
        41.23,
        52.3,
        "The bell washed up with a page from the ledger. Your handwriting. Just one word. Mother. That gold thread in the paper leads to the mountains.",
      ],
    ],
    enemy0: [
      [0.03, 5.7, "The river feeds my pack. I will not let your boats pass."],
    ],
    enemy1: [
      [0.03, 5.3, "Every toll they paid put another iron nail through my roots."],
    ],
    enemy2: [[0.03, 4.9, "Ask the raven who entered those names in my book."]],
    enemy3: [
      [
        0.03,
        5.7,
        "You’ve cost me a fortune, Valkyrie. I’ll take the balance in feathers!",
      ],
    ],
    enemy4: [
      [0.03, 5.3, "Every flame is a memory. Which one would you let die?"],
    ],
    enemy5: [[0.03, 4.1, "My clock has no hands. It has fists."]],
    enemy6: [
      [
        0.03,
        7.2,
        "My divers cut that rope to keep you safe. Now you’ll have to go through me.",
      ],
    ],
    enemy7: [
      [
        0.03,
        6.8,
        "I sang the children to sleep. If they wake, so will the mouth beneath us.",
      ],
    ],
    enemy8: [
      [
        0.03,
        6.4,
        "Your mother followed the lights too, Alice. Would you like to hear her voice?",
      ],
    ],
    enemy9: [
      [
        0.03,
        9.5,
        "I know every step your mother took. I followed her all the way to the water. Jump my charge if you can.",
      ],
    ],
    enemy10: [
      [
        0.03,
        8.0,
        "I kept her fire alive through nineteen winters. Fly under my feathers and prove you can carry it.",
      ],
    ],
    enemy11: [
      [
        0.03,
        9.1,
        "I offered her a kingdom. She chose a little girl with a wooden sword. Shall we see what that cost her?",
      ],
    ],
    fjord0: [
      [
        0.03,
        6.4,
        "I've buried a hundred blades beneath this tree. Yours will take root beside them.",
      ],
    ],
    fjord1: [
      [0.03, 5.3, "Little bird, the sea has teeth. Come closer and count them."],
    ],
    fjord2: [
      [
        0.03,
        7.6,
        "Your brother left an ember in my keeping. I'll see you burn before I let it go.",
      ],
    ],
  };
  // Compressed banks are cached by the browser. Keep only four decoded banks.
  const readings = new Map();
  let speechDecoder;

  function requestBank(bank) {
    if (
      !audioCtx ||
      !(bank?.startsWith("voices/") || bank?.startsWith("cast")) ||
      samples[bank] ||
      readings.has(bank)
    )
      return;
    readings.set(bank, true);
    fetch("audio/" + bank + ".mp3")
      .then((r) => {
        if (!r.ok) throw Error("No voice bank");
        return r.arrayBuffer();
      })
      .then((b) => {
        speechDecoder ??= typeof OfflineAudioContext === "function" ? new OfflineAudioContext(1,1,24000) : audioCtx;
        return speechDecoder.decodeAudioData(b);
      })
      .then((buffer) => {
        samples[bank] = buffer;
        const cached = Object.keys(samples).filter((k) =>
          k.startsWith("voices/") || k.startsWith("cast"),
        );
        while (cached.length > 4) {
          const key = cached.shift();
          if (key === speech?.bank) cached.push(key);
          else delete samples[key];
        }
      })
      .catch(() => {})
      .finally(() => readings.delete(bank));
  }
  function cue(key, role = -1) {
    const [bank, index] = key.split("/");
    const [a, b, line] = recordings[bank][index];
    return [a, b, line, "voices/" + bank, role];
  }
  function readLine(key, role = -1) {
    silence();
    const [a, b, line, bank] = cue(key, role);
    speech = { id: 100, a, b, line, bank, role, elapsed: 0, wait: 0 };
    requestBank(bank);
  }
  function spokenPart(line) {
    for (const [bank, lines] of Object.entries(recordings)) {
      const idx = lines.findIndex(([, , words]) => line.startsWith(words));
      if (idx >= 0) return bank + "/" + idx;
    }
  }
  const travelScreens = ["map", "continent", "east", "sea", "home"];
  const bonds = [
    [
      "Pip",
      9,
      "pip/9",
      "The black ledger",
      () => true,
      "",
      ["Keep the book. I trust you.", "One extra rescue per level"],
      ["I'll carry it from here.", "Start with 15 more fury"],
    ],
    [
      "Liv",
      -1,
      "liv/4",
      "The evening bell",
      () => hasRelic(3),
      "Clear Rootfall Hollow.",
      ["Ring it for every boat.", "Start with 10 more fury"],
      ["Just sit with me.", "Recover 1 more spirit per second"],
    ],
    [
      "Runa",
      0,
      "runa/4",
      "The last loaf",
      () => D.jobs[0] === 2,
      "Return the flour to Runa in Mossbell.",
      ["Save it for the ferryman.", "Gain 2 extra coins per boss"],
      ["Stay. We'll share it.", "Gain one heart"],
    ],
    [
      "Brokk",
      3,
      "brokk/7",
      "His son's hammer",
      () => E.done > 0,
      "Clear Cinderrail Mines.",
      ["Read it with me.", "Gain 10 maximum spirit"],
      ["I can feel the letters.", "Guard lasts 0.3 seconds longer"],
    ],
    [
      "Svala",
      18,
      "svala/2",
      "A friendly wager",
      () => D.line.done > 0,
      "Rescue Svala and clear the Hearth.",
      ["Show me how you stand.", "Perfect guard window +0.1 seconds"],
      ["Race you to the gate.", "Dash recovers 15% faster"],
    ],
    [
      "Sigrun",
      16,
      "sigrun/2",
      "A borrowed winter",
      () => D.line.done === 3,
      "Finish the Bloodlines chapter.",
      ["What did I sound like?", "Gain 15 maximum spirit"],
      ["Can we make a new tune?", "Pip restores one extra heart"],
    ],
  ];
  const bond = (i, n) => D.bonds[i] === n;
  let campFrom,
    friend = 0,
    reply = 0;
  function campButton() {
    panel(119, 52, 110, 19);
    text(
      "O • SHORES" + (civic.jobs.some((_, i) => jobReady(i)) ? " !" : ""),
      174,
      65,
      10,
      gold,
    );
    panel(7, 52, 104, 19);
    const fresh = bonds.some((b, i) => b[4]() && !D.bonds[i]);
    text("T • BONDS" + (fresh ? "  ✦" : ""), 59, 65, 10, fresh ? gold : cyan);
  }
  function bondLine() {
    const key = bonds[friend][2],
      [bank, index] = key.split("/");
    return bank + "/" + (+index + (D.bonds[friend] || 0));
  }
  function sit(i) {
    silence();
    friend = (i + bonds.length) % bonds.length;
    reply = 0;
    if (bonds[friend][4]()) readLine(bondLine());
  }
  function answer() {
    if (!bonds[friend][4]()) return;
    if (!D.bonds[friend]) {
      D.bonds[friend] = reply + 1;
      saveRPG();
      playCheckpointSFX();
    }
    if (friend === 0) {
      readLine("star/" + (9 + D.bonds[0]));
      pendingLines.push(bondLine());
    } else readLine(bondLine());
  }
  function campKeys(ok) {
    if (state !== "camp") {
      if (!travelScreens.includes(state) || !hit("camp")) return false;
      campKeysFromRoad();
      return true;
    }
    if (hit("pause") || hit("camp")) {
      silence();
      state = campFrom;
    } else if (hit("down") || hit("up")) sit(friend + (hit("down") ? 1 : -1));
    else if (hit("right") || hit("left")) reply = 1 - reply;
    else if (ok) answer();
    return true;
  }
  function campTap(x, y) {
    if (
      travelScreens.includes(state) &&
      x >= 7 &&
      x <= 111 &&
      y >= 52 &&
      y <= 71
    ) {
      press("camp");
      down.delete("camp");
      return true;
    }
    if (state !== "camp") return false;
    if (y < 33 && x > 382) {
      silence();
      state = campFrom;
    } else if (x < 126 && y >= 38 && y < 254) sit(Math.floor((y - 38) / 36));
    else if (x >= 130 && y >= 158 && y < 238 && !D.bonds[friend])
      reply = Number(y >= 198);
    else if (x >= 130 && y >= 238) answer();
    else if (x >= 130 && y < 158) sit(friend);
    return true;
  }
  function drawCamp() {
    g.drawImage(wood, 0, 0, W, H);
    rect(0, 0, W, H, "#090f26cb");
    text("By the fire", 15, 23, 19, gold, "left", "Georgia");
    text("↑ ↓ FRIEND     ◀ ▶ REPLY", 253, 21, 10, cyan);
    panel(387, 5, 85, 23);
    text("ESC • BACK", 429, 20, 10);
    bonds.forEach(([name, , , , open], i) => {
      const y = 38 + i * 36;
      if (friend === i) panel(6, y, 116, 32);
      else rect(6, y, 116, 32, "#10142edb");
      gem(20, y + 16, 4, D.bonds[i] ? cyan : open() ? gold : "#615978");
      text(
        open() ? name : "???",
        34,
        y + 21,
        12,
        friend === i ? gold : white,
        "left",
      );
      if (open() && !D.bonds[i]) text("!", 110, y + 20, 12, gold);
    });
    const [name, i, , title, open, hint] = bonds[friend],
      choice = D.bonds[friend];
    panel(129, 38, 344, 114);
    if (!open()) {
      text("Paths yet to cross", 301, 83, 16, gold, "center", "Georgia");
      printLines(hint, 155, 112, 291, 11);
      return;
    }
    const aliceTalking = speech?.bank === "voices/star";
    if (aliceTalking) face(137, 46, 96, 0);
    else if (i === 9) raven(185, 137, 94, 1, speech ? "talk" : "hover");
    else citizen([0, 16, 17, 20, 26, 24][friend], 185, 143, 106, 1,
      speech ? "talk" : "idle");
    text(title, 241, 60, 15, gold, "left", "Georgia");
    printLines(
      aliceTalking ? speech.line : cue(bondLine())[2],
      241,
      81,
      218,
      11,
    );
    text(
      aliceTalking
        ? "ALICE"
        : name.toUpperCase() + (choice ? "  •  BONDED" : "  •  LISTEN"),
      241,
      141,
      9,
      cyan,
      "left",
    );
    for (let j = 0; j < 2; j++) {
      if (choice && choice !== j + 1) continue;
      const y = choice ? 176 : 158 + 40 * j,
        active = choice || j === reply;
      rect(131, y, 340, 37, active ? "#34416a" : "#131934");
      rect(131, y, 3, 37, active ? gold : ink);
      text(
        bonds[friend][6 + j][0],
        144,
        y + 15,
        11,
        active ? gold : white,
        "left",
      );
      text(bonds[friend][6 + j][1], 144, y + 30, 10, cyan, "left");
    }
    text(
      choice ? "ENTER / TAP • REPLAY" : "ENTER / TAP • KEEP THIS CHOICE",
      300,
      254,
      10,
      gold,
    );
  }
  // Wait for a quiet stretch so dialogue never interrupts a warning or a boss.
  const travelTalk = new Set();
  function banter() {
    if (speech || time < 4 || ride || chamber || guardian?.active || p.hp <= 2)
      return;
    const zone = region < 0 ? 0 : 1 + Math.floor(region / 3);
    const key = zone + "-" + (zone < 2 ? D.bonds[1 - zone] || 0 : 0);
    if (travelTalk.has(key)) return;
    let pair;
    if (zone === 0) {
      if (!D.bonds[1] && !p.vault) return;
      pair = [
        bond(1, 1) ? 8 : bond(1, 2) ? 9 : 7,
        bond(1, 1) ? 13 : bond(1, 2) ? 5 : "star/5",
      ];
    } else if (zone === 1)
      pair = [
        bond(0, 1) ? 6 : bond(0, 2) ? 5 : 0,
        bond(0, 1) ? "star/10" : bond(0, 2) ? "star/11" : "star/9",
      ];
    else if (zone === 2) pair = [2, "star/6"];
    else if (zone === 3) pair = [3, "star/7"];
    else if (region >= 10) pair = [4, "star/8"];
    if (!pair) return;
    travelTalk.add(key);
    speak("feathers/" + pair[0]);
    speak(pair[1]);
  }

  function lineFor(id) {
    if (typeof id === "string") {
      if (id.startsWith("fjord")) return cue(id, 6 + Number(id[5]));
      return cue(id, id.startsWith("star") ? -1 : 4);
    }
    if (id < 20) return [...dialogue[id], "alice", -1];
    const role = Math.floor((id - 20) / 10),
      i = id % 10;
    if (role === 3 || role === 4)
      return cue((role === 3 ? "liv/" : "pip/") + i, role);
    return [i * 6, (i + 1) * 6 - 0.025, cast[role][1][i], "cast" + role, role];
  }
  function actor(i, x, y, size) {
    let w = faces.width / 3,
      h = faces.height / 3;
    g.drawImage(
      faces,
      (i % 3) * w,
      Math.floor(i / 3) * h,
      w,
      h,
      x,
      y,
      size,
      size,
    );
  }
  // Side rooms borrow the stage physics and keep the main route frozen.
  const echoes = new Set();
  try {
    for (let n of order)
      if (localStorage.getItem("fjord-echo-" + n) === "1") echoes.add(n);
  } catch {}
  const vaults = [
    [
      "The Broken Aqueduct",
      "Forge Wings",
      "Launch with Z or LEAP, then hold jump to glide across.",
      "Gullwind",
      "Longer grace after leaving a ledge",
      "Pip, you stole my blue ribbon again. Tie it to the far rail this time. Alice always looks for a scrap of sky when she’s afraid to jump.",
    ],
    [
      "The Bell Foundry",
      "Dawn Crown",
      "Strike the bells in the order stamped above.",
      "Ember Edge",
      "Stronger finishing blows",
      "Ylva let me stamp our tune into the mould. One day when the whole harbour rings the hour, Alice will hear us practising on the pots.",
    ],
    [
      "The Last Crossing",
      "Three other letters and Dawn Crown",
      "Our old code. Are you there? Then answer.",
      "Home Light",
      "Pip can rescue you twice per visit",
      "You always waited for my answer. This time I waited for yours. I heard you, Alice. There’s warm bread on the other side, and someone saved me a window seat.",
    ],
    [
      "The Lantern Loft",
      "Tide Lantern",
      "Light both lamps with stars before either fades.",
      "Lamplight",
      "Faster star throws",
      "I left two lamps burning. One for the boats going out, one for the boats coming back. Tell Liv I know it costs oil. I’ll pay her when I get home.",
    ],
  ];
  const ready = (n) =>
    n === 2
      ? hasRelic(2) && [3, 0, 1].every((i) => echoes.has(i))
      : hasRelic([1, 2, 2, 0][n]);
  const threshold = () => (stage === 3 ? 240 : 432);
  const atVault = () => abs(p.x - 33) < 31 && abs(p.y - threshold()) < 9;
  let chamber = null;
  function enterVault() {
    if (!ready(stage)) {
      tell("Return with " + vaults[stage][1]);
      return;
    }
    silence();
    const original = [
      battle,
      stars,
      doors,
      beacons,
      rooms,
      p,
      land,
      ropes,
      foes,
      loot,
      shots,
      fx,
      cam,
      gate,
      spawn,
      spikes,
      signs,
      caches,
      worldW,
      worldH,
      pip,
      time,
    ];
    chamber = {
      first: !echoes.has(stage),
      restore() {
        [
          battle,
          stars,
          doors,
          beacons,
          rooms,
          p,
          land,
          ropes,
          foes,
          loot,
          shots,
          fx,
          cam,
          gate,
          spawn,
          spikes,
          signs,
          caches,
          worldW,
          worldH,
          pip,
          time,
        ] = original;
        p.hp = Math.min(maxHP(), p.hp);
        battle.mana = Math.min(spiritMax(), battle.mana);
        p.inv = 1;
        p.v = 0;
        chamber = null;
        notice = 0;
        silence();
      },
      lit: [0, 0],
      step: 0,
      solved: false,
    };
    newBattle();
    doors = [];
    beacons = [];
    rooms = [];
    land = [];
    ropes = [];
    foes = [];
    loot = [];
    shots = [];
    fx = [];
    spikes = [];
    signs = [];
    caches = [];
    worldW = 30 * T;
    worldH = 16 * T;
    notice = 0;
    function shelf(x, y, w, one = false) {
      land.push({
        x: x * T,
        y: y * T,
        w: w * T,
        h: one ? 10 : (16 - y) * T,
        one,
      });
    }
    let y = stage === 0 ? 10 : 13;
    spawn = { x: 2 * T, y: y * T };
    gate = { x: 28 * T, y: 13 * T };
    if (stage === 0) {
      shelf(0, 10, 6);
      shelf(22, 13, 8);
      for (let j = 0; j < 13; j++)
        loot.push({ x: (6 + j * 1.3) * T, y: (5.5 + j * 0.52) * T, k: "star" });
    } else {
      shelf(0, 13, 30);
      if (stage === 3) {
        shelf(7, 10, 6, true);
      }
      if (stage === 1) {
        shelf(7, 10, 4, true);
        shelf(13, 9.8, 4, true);
        shelf(19, 10, 4, true);
      }
      if (stage === 2) {
        shelf(6, 10, 4, true);
        shelf(16, 10, 4, true);
      }
    }
    p = {
      ...p,
      ...spawn,
      v: 0,
      u: 0,
      rope: null,
      ground: land[0],
      d: 1,
      cut: 0,
      dive: false,
      vault: false,
      queue: 0,
      bolt: 0,
      buffer: 0,
      chain: 0,
      drop: 0,
    };
    pip = { ...pip, x: p.x, y: p.y - 40 };
    cam = { x: 0, y: worldH - H };
    chamber.nodes =
      stage === 3
        ? [
            [5, 10],
            [15, 10],
          ]
        : stage === 1
          ? [
              [9, 10],
              [15, 9.8],
              [21, 10],
            ]
          : [
              [8, 10],
              [18, 10],
            ];
    chamber.code = stage === 1 ? [1, 0, 2, 1] : [0, 0, 1];
    playCheckpointSFX();
  }
  function solveVault() {
    chamber.solved = true;
    burst(gate.x, gate.y - 30, gold, 22);
    playCheckpointSFX();
    tell("A letter from Finn • go right");
  }
  function vaultTick(dt) {
    const c = chamber;
    if (stage === 0) {
      if (p.y > worldH - 4) {
        Object.assign(p, spawn, {
          u: 0,
          v: 0,
          ground: land[0],
          air: true,
          dive: false,
          vault: false,
        });
        cam.x = 0;
        cam.y = worldH - H;
        pip.x = p.x;
        pip.y = p.y - 40;
        tell("Try a running leap • jump again at the top");
        return;
      }
      if (p.ground === land[1] && !c.solved) solveVault();
    } else if (!c.solved) {
      c.nodes.forEach(([x, y], i) => {
        let dx = x * T - p.x,
          dy = y * T - p.y;
        if (stage === 3) {
          c.lit[i] = Math.max(0, c.lit[i] - dt);
          for (let s of shots)
            if (
              s.life > 0 &&
              abs(s.x - x * T) < 13 &&
              abs(s.y - y * T + 17) < 14
            ) {
              c.lit[i] = 1.65;
              s.life = 0;
              burst(s.x, s.y, cyan);
              playNote(560 + i * 220, 0.15);
            }
        } else if (
          p.cut > 0.05 &&
          !p.hit.has(c) &&
          abs(dx) < 48 &&
          dx * p.d >= -9 &&
          abs(dy) < 24
        ) {
          p.hit.add(c);
          knock();
          burst(x * T, y * T - 20, gold);
          playNote([392, 523, 659][i], 0.32);
          if (i === c.code[c.step]) c.step++;
          else {
            c.step = 0;
            tell("A sour note • start again");
          }
        }
      });
      if (stage === 3 ? c.lit.every((v) => v > 0) : c.step === c.code.length)
        solveVault();
    }
    if (c.solved && abs(p.x - gate.x) < 22 && abs(p.y - gate.y) < 32) {
      echoes.add(stage);
      try {
        localStorage.setItem("fjord-echo-" + stage, "1");
      } catch {}
      playExitSFX();
      state = "letter";
      readLine("book0/" + stage);
    }
  }
  function vaultHint() {
    if (chamber.solved) return "Finn’s letter • far right";
    if (abs(p.x - spawn.x) < 30 && abs(p.y - spawn.y) < 16)
      return "↑ Leave • " + vaults[stage][2];
    if (stage === 1) return "Strike with X • II   I   III   II";
    if (stage === 2) return "X • Two knocks to ask. One to answer.";
    return vaults[stage][2];
  }
  function vaultDraw() {
    const c = chamber;
    arch(spawn.x, spawn.y, true);
    if (stage !== 0)
      c.nodes.forEach(([a, b], i) => {
        let x = a * T,
          y = b * T;
        const glow = stage === 3 ? c.lit[i] > 0 : c.code[c.step - 1] === i;
        for (let j = y - 46; j > 0; j -= 7) {
          rect(x - 2, j, 4, 6, ink);
          rect(x - 1, j, 2, 4, "#b59175");
        }
        rect(x - 15, y - 43, 30, 4, gold);
        rect(x - 3, y - 39, 6, 6, gold);
        rect(x - 10, y - 34, 20, 23, ink);
        rect(x - 8, y - 32, 16, 20, glow ? cyan : "#94512f");
        if (stage === 3) {
          gem(x, y - 22, 7, glow ? white : gold);
          rect(x - 15, y - 53, 30, 4, ink);
          rect(x - 15, y - 53, (30 * c.lit[i]) / 1.65, 4, cyan);
        } else {
          rect(x - 13, y - 13, 26, 4, gold);
          gem(x, y - 6, 4);
          text(
            stage === 1 ? ["I", "II", "III"][i] : ["ASK", "ANSWER"][i],
            x,
            y - 50,
            10,
            white,
          );
        }
      });
    if (c.solved) {
      let x = gate.x,
        y = gate.y - 32 + Math.sin(clock * 4) * 3;
      rect(x - 13, y - 8, 26, 16, ink);
      rect(x - 11, y - 6, 22, 12, white);
      poly("#cf9c62", x - 11, y - 6, x + 11, y - 6, x, y + 2);
      gem(x, y, 4, "#a32a45");
    } else {
      for (let i = 0; i < 5; i++)
        rect(gate.x - 12 + i * 6, gate.y - 42, 3, 42, "#776188");
    }
  }
  function letter(n) {
    const [title, need, tip, gift, effect, body] = vaults[n],
      got = echoes.has(n);
    citizen(33, 74, 147, 98, 1, got ? "talk" : "idle");
    text(names[n], 137, 65, 10, cyan, "left");
    text(title, 137, 86, 16, gold, "left", "Georgia");
    printLines(
      got ? "“" + body + "”" : ready(n) ? tip : "Return with " + need + ".",
      137,
      104,
      303,
      10,
    );
    text(
      got
        ? "FINN  •  " + gift + "  •  " + effect
        : "Look left of your starting point. Press ↑ at the arch.",
      240,
      190,
      10,
      gold,
    );
    text(
      got && n === 2
        ? "Pip folds the letter. For once, he has nothing to say."
        : "Letters found  •  " + echoes.size + " / 4",
      240,
      209,
      9,
      cyan,
    );
  }

  function talk() {
    mapNote = "";
    mapTalk = 6.3;
    speak(keyOf(stage, resolved(stage) ? 3 : 0), true);
  }
  function book() {
    silence();
    if (state === "book") {
      state = returnState;
      return;
    }
    returnState = state;
    state = "book";
    page = 0;
  }
  function browse(d) {
    silence();
    page = (page + d + 13) % 13;
    if (page && page <= 8 && recovered.has(page - 1)) {
      readLine("book1/" + (page - 1));
      pendingLines.push(keyOf((page - 1) >> 1, 1 + ((page - 1) % 2)));
    } else if (page > 8 && echoes.has(order[page - 9]))
      readLine("book0/" + order[page - 9]);
  }

  function journal() {
    rect(0, 0, W, H, "#0c132c");
    panel(13, 10, 454, 250);
    text("THE FJORD CHRONICLE", 240, 33, 15, gold);
    if (page > 8) letter(order[page - 9]);
    else if (!page) {
      text(
        "RELICS   •   " + order.filter(hasRelic).length + " / 4",
        240,
        52,
        10,
        cyan,
      );
      order.forEach((n, i) => {
        let y = 72 + i * 33;
        gem(41, y, 8, hasRelic(n) ? gold : "#565572");
        text(gifts[n], 56, y, 11, hasRelic(n) ? gold : white, "left");
        text(
          hasRelic(n) ? power[n] : "Defeat " + guardians[n] + " in " + names[n],
          56,
          y + 12,
          9,
          white,
          "left",
        );
      });
      text(
        "Heirlooms " +
          recovered.size +
          "/8   •   Letters " +
          echoes.size +
          "/4   •   ◀ Read letters",
        240,
        209,
        10,
      );
    } else {
      let i = page - 1,
        n = i >> 1,
        got = recovered.has(i);
      actor(n, 30, 62, 102);
      text(cast[n][0].toUpperCase(), 81, 180, 12, gold);
      text(
        got ? artifacts[i][0] : "Missing heirloom",
        146,
        66,
        14,
        cyan,
        "left",
      );
      printLines(got ? artifacts[i][1] : tales[n][i % 2], 146, 87, 295, 10);
      if (got)
        printLines("“" + cast[n][1][(i % 2) + 1] + "”", 146, 165, 292, 9);
      text(
        (pair(n) ? "GIFT ACTIVE • " : "FIND BOTH • ") + pairPower[n],
        240,
        211,
        10,
        gold,
      );
    }
    text(
      "◀ PREV        " + (page + 1) + " / 13        NEXT ▶",
      240,
      232,
      11,
      cyan,
    );
    text("V REPLAY   •   H / ENTER / TAP CENTRE TO RETURN", 240, 249, 9);
  }
  function meet() {
    if (!guardian || guardian.active || guardian.hp <= 0 || !taskMet()) return;
    if (abs(p.x - gate.x) > 205 || abs(p.y - gate.y) > 65) return;
    foes.push(guardian);
    guardian.active = true;
    state = "encounter";
    shots = [];
    p.inv = 1;
    sequence =
      stage === 2
        ? [60 + 4, 70, 71, 72, 12]
        : [keyOf(4, [2, 3, 0, 1][stage]), "fjord" + [1, 2, 0, 0][stage] + "/0"];
    advanceScene();
  }
  function advanceScene() {
    silence();
    if (sequence.length) {
      speak(sequence.shift());
      return;
    }
    if (state === "lastWords") {
      state = "farewell";
      response = answered = false;
      knock();
      setTimeout(knock, 360);
      speak(13);
    } else {
      state = "play";
      p.inv = 1;
      guardian.cd = 1.1;
    }
  }
  function cinematic() {
    const i = speech?.role ?? -1,
      sp = i < 0 ? "Alice" : i >= 6 ? guardians[stage] : cast[i][0];
    scene();
    rect(0, 0, W, H, "#090923cc");
    const enemy = [7, 8, 5, 6][stage];
    panel(12, 15, 456, 238);
    actor(enemy, 20, 24, 143);
    text(
      state === "lastWords"
        ? "THE CHAIN BREAKS"
        : "GUARDIAN OF " + names[stage].toUpperCase(),
      180,
      48,
      10,
      cyan,
      "left",
    );
    text(guardians[stage], 180, 79, 23, gold, "left", "Georgia");
    printLines(
      state === "lastWords"
        ? "At last, the ice beneath the ferry begins to move."
        : [
            "Leap over the ground wave. Strike after the claw snaps.",
            "Watch for twin shots. Aim up when she climbs.",
            "Leap over the ice waves. Listen to what he has to say.",
            "Vault the charge. Come down on his back.",
          ][stage],
      180,
      104,
      265,
      11,
    );
    rect(20, 172, 438, 1, gold);
    if (i < 0) face(23, 180, 61, 12);
    else drawSpeaker(i, 23, 180, 61, true);
    text(sp.toUpperCase(), 94, 191, 11, gold, "left");
    printLines(speech?.line || "", 94, 207, 350, 10);
    text("ENTER / TAP • NEXT", 452, 242, 9, cyan, "right");
  }
  // The first sixteen rows follow missing[] so a rescued traveller keeps
  // the same identity in the street at home. The remaining rows are actors.
  let people, pipArt;
  const hosts = [32, 17, 20, 22, 26];
  const residents = [
    [16, 23, 35], [32, 34, 35], [21, 20, 35], [22, 35, 23],
    [17, 23, 34], [18, 23, 35], [19, 34, 23], [20, 21, 35],
    [21, 20, 23], [35, 21, 20], [34, 22, 32], [22, 32, 34],
    [32, 34, 22], [25, 35, 23], [35, 26, 25], [25, 35, 24],
  ];
  const localActor = (id, n) => residents[id][n % 3];
  function drawSpeaker(i, x, y, size, active) {
    if (i === 4)
      raven(x + size / 2, y + size, size, 1, active ? "talk" : "hover");
    else if (i >= 0 && i < 4)
      citizen([32, 21, 22, 16][i], x + size / 2, y + size,
        size * 1.06, 1, active ? "talk" : "idle");
    else actor(i, x, y, size);
  }
  function citizenPose(id, mode, phase) {
    if (mode === "shoot") return 3;
    if (mode === "walk") return [1, 0, 2, 0][Math.floor(phase * 7) % 4];
    if (mode === "talk" && id !== 26)
      return phase % 1.65 < .94 ? 3 : 0;
    return 0;
  }
  function citizen(id, x, y, size, d = 1, mode = "idle", offset = 0) {
    const phase = clock + id * .41 + offset;
    const pose = citizenPose(id, mode, phase);
    // A shallow breath and a nod about the planted feet keep the stance
    // distinct from a stride, including when dialogue pauses the level.
    const breathe = mode === "walk" ? 0 : Math.sin(phase * 3.1) * .014;
    const nod = mode === "talk" ? Math.sin(phase * 8) * .036 : 0;
    g.save();
    g.translate(round(x), round(y));
    g.scale(d || 1, 1 + breathe);
    g.rotate(nod);
    sprite(people[id >> 2], (id % 4) * 4 + pose, 0, 0, size);
    g.restore();
  }
  function greet(id, x, y, size) {
    const near = abs(p.x - x) < 62 && abs(p.y - y) < 42;
    citizen(id, x, y, size, p.x < x ? -1 : 1, near ? "talk" : "idle");
  }
  function raven(x, y, size, d, mode) {
    const beat = Math.floor(clock * 12);
    const frame = mode === "heal" ? 14 + ((beat >> 1) % 2)
      : mode === "talk" ? 12 + ((beat >> 1) % 2)
      : mode === "hop" ? 8 + (beat % 4)
      : mode === "flight" ? 4 + (beat % 4)
      : [0, 1, 2, 3, 2, 1][beat % 6];
    const lift = mode === "hover" ? 2 * Math.sin(clock * 6)
      : mode === "hop" ? -abs(Math.sin(clock * 9)) * 3 : 0;
    sprite(pipArt, frame, x, y + lift, size, d);
  }
  function pipMode() {
    if (pip.heal > 0) return "heal";
    if (speech?.role === 4 || speech?.bank === "voices/pip") return "talk";
    if (ride || abs(p.v) > 30 || abs(p.u) > 65) return "flight";
    return pip.hopping && pip.rest > 2 ? "hop" : "hover";
  }
  function companion() {
    const mode = pipMode();
    const d = mode === "flight" ? p.d : Math.sign(p.x - pip.x) || p.d;
    raven(pip.x, pip.y, 32, d, mode);
    if (mode === "heal") {
      for (let i = 0; i < 5; i++) {
        const t = (1 - pip.heal + i / 5) % 1;
        sparkle(pip.x + (p.x - pip.x) * t + Math.sin(t * 9) * 4,
          pip.y - 10 + (p.y - pip.y - 4) * t, 2.8, i % 2 ? cyan : gold);
      }
    }
  }
  function pipUpdate(dt) {
    pip.heal = Math.max(0, (pip.heal || 0) - dt);
    const perch = p.ground && !ride && !seaLevel() && !p.cut && !pip.heal &&
      abs(p.v) < 1 && !p.rope && speech?.role !== 4 && speech?.bank !== "voices/pip";
    pip.rest = perch ? (pip.rest || 0) + dt : 0;
    const hop = pip.rest > 1.65 && !p.ground?.slope &&
      p.x - 35 >= p.ground.x && p.x + 35 <= p.ground.x + p.ground.w;
    pip.hopping = hop;

    pip.x += (p.x - p.d * 29 - pip.x) * dt * 6;
    pip.y += (p.y - (hop ? 0 : 44) - pip.y) * dt * 9;
    if (
      !speech &&
      caches.some((c) => !c.open && abs(c.x - p.x) < 108 && abs(c.y - p.y) < 35)
    )
      once(66);
    if (p.hp > 0 && p.hp <= 2 && pip.aid) {
      pip.aid--;
      pip.heal = 1;
      pip.rest = 0;
      p.hp = Math.min(
        maxHP(),
        p.hp + (pair(3) ? 3 : 2) + Number(bond(5, 2)) + Number(charter(4, 1)),
      );
      burst(p.x, p.y - 12, cyan);
      playHealSFX();
      once(65);
    }
    if (drop && abs(p.x - drop.x) < 26 && abs(p.y - drop.y) < 39) {
      drop = null;
      claim = true;
      playCheckpointSFX();
      burst(p.x, p.y - 15, gold, 20);
      tell(region >= 0 ? "Gate opened" : gifts[stage] + " • enter the arch");
    }
  }
  let claim = false;

  function silence() {
    if (voiceNode) {
      voiceNode.stop();
      voiceNode.disconnect();
      voiceNode = null;
    }
    speech = null;
    pendingLines = [];
    mixKey = "";
  }
  function knock() {
    sweep(166, 62, 0.16, 0.52);
    sample("hit", 1.56, 0.43);
  }
  function speak(id, priority = false) {
    if (priority) silence();
    if (speech) {
      if (
        (typeof id === "string" || id < 15 || id >= 20) &&
        !pendingLines.includes(id)
      )
        pendingLines.push(id);
      return;
    }
    const [a, b, line, bank, role] = lineFor(id);
    requestBank(bank);
    speech = { id, a, b, line, bank, role, elapsed: 0, wait: 0 };
    mixKey = "";
  }
  function once(id) {
    if (!heard.has(id)) {
      heard.add(id);
      speak(id);
    }
  }
  let memories,
    replyDue = false,
    prologueDestination = "roads",
    titleChoice = 0,
    manualPage = 0,
    manualFrom = "title";
  const returningPlayer = () => returning || hasRelic(3);
  function beginFlight(replay = false) {
    prologueDestination = replay ? state : "root";
    prologue();
  }
  function turnMemory() {
    silence();
    if (act < 3) speak(++act);
    else replyDue = true;
  }
  function chooseTitle(i) {
    if (i === 0) {
      if (!returningPlayer()) beginFlight();
      else {
        overworld(true);
        openRoads();
      }
    }
    if (i === 1) cycleMode();
    if (i === 2) showManual();
    if (i === 3) beginFlight(true);
    if (i === 4) {
      if (audioCtx) {
        muted = !muted;
        muted ? audioCtx.suspend() : audioCtx.resume();
      }
    }
  }
  function titleKeys(ok) {
    if (hit("pause")) {
      titleChoice = 0;
      return;
    }
    if (hit("voice")) return beginFlight(true);
    if (hit("difficulty")) return cycleMode();
    if (hit("guide")) return showManual();
    if (hit("down") || hit("up"))
      titleChoice = (titleChoice + (hit("down") ? 1 : 4)) % 5;
    if (hit("left") || hit("right")) {
      if (titleChoice === 1) {
        if (hit("left")) D.difficulty = (D.difficulty + 1) % 3;
        cycleMode();
      } else titleChoice = titleChoice === 4 ? 3 : 4;
    }
    if (ok) chooseTitle(titleChoice);
  }
  function drawMemory() {
    const t = stillSky ? 0 : clock,
      elapsed = speech?.elapsed || 0;
    const w = memories.width / 2,
      h = memories.height / 2;
    g.save();
    g.imageSmoothingEnabled = true;
    g.drawImage(
      memories,
      (act % 2) * w + 4,
      (act >> 1) * h + 4,
      w - 8,
      h - 8,
      0,
      0,
      W,
      H,
    );
    const dusk = g.createLinearGradient(0, 0, 0, H);
    for (const [v, c] of [
      [0, "#060c21d9"],
      [0.19, "#060c2100"],
      [0.56, "#060c2100"],
      [0.79, "#060c21ec"],
      [1, "#060c21"],
    ])
      dusk.addColorStop(v, c);
    rect(0, 0, W, H, dusk);
    for (let j = 0; j < 42; j++) {
      const snow = act === 2;
      const y = (j * 53 + t * (snow ? 27 + (j % 17) : 5 + (j % 7))) % 212;
      const x = (j * 103 + Math.sin(t + j) * 7 + (snow ? 10 * t : 0)) % W;
      g.globalAlpha = 0.45 + 0.3 * Math.sin(j + t * 2);
      rect(x, snow ? y : 212 - y, 1 + (j % 2), 1 + (j % 2), snow ? white : gold);
    }
    g.globalAlpha = 1;
    if (!stillSky)
      for (const at of [[2.18, 2.56], [1.48], [], [4.08, 4.46]][act]) {
        const age = elapsed - at;
        if (age < 0 || age > 0.62) continue;
        const [x, y] = [[370, 157], [152, 118], [], [139, 168]][act];
        g.globalAlpha = (0.62 - age) * 0.75;
        g.strokeStyle = gold;
        g.lineWidth = 1.3;
        g.beginPath();
        g.arc(x, y, 9 + age * 73, 0, Math.PI * 2);
        g.stroke();
      }
    g.globalAlpha = 1;
    text(
      [
        "I    TWO KNOCKS",
        "II   THE ANSWER",
        "III  THREE WINTERS AGO",
        "IV   ROOTFALL ORCHARD",
      ][act],
      17,
      20,
      10,
      gold,
      "left",
    );
    text("SKIP  ›", 457, 20, 10, white, "right");
    for (let i = 0; i < 4; i++)
      rect(19 + i * 111, 189, 107, 1, i <= act ? gold : "#696779");
    text("ALICE", 20, 206, 10, gold, "left");
    printLines(dialogue[act][2], 20, 222, 440, 11);
    text(
      replyDue ? "ENTER / TAP    •    KNOCK ONCE" : "ENTER / TAP    ›    NEXT",
      240,
      259,
      10,
      replyDue ? gold : cyan,
    );
    g.restore();
  }

  const fieldNotes = [
    [
      "Wings & steel",
      "Move",
      "← →",
      "◀ ▶",
      "Follow the oak leaves up the ridge.",
      "Jump",
      "Space",
      "JUMP",
      "Hold for height. Tap for a short hop.",
      "Wing leap",
      "Hold Z",
      "Hold LEAP",
      "Keep holding to spring again on landing.",
      "Sword",
      "X",
      "CUT",
      "Chain three swings. Try ↓ in the air.",
    ],
    [
      "Into the roots",
      "Throw stars",
      "C",
      "STAR",
      "Hold to fire. Aim up or down as well.",
      "Climb",
      "↑ ↓",
      "▲ ▼",
      "Stand over the chain, then hold down.",
      "Drop",
      "↓ + Space",
      "▼ + JUMP",
      "Slip through thin wooden platforms.",
      "Enter",
      "Enter",
      "Tap door",
      "Visit houses. Use ↑ at paired shortcuts.",
    ],
    [
      "The deep well",
      "Chart",
      "Tab",
      "MAP",
      "Find the horn on the deep well ledge.",
      "Heirlooms",
      "X",
      "CUT",
      "Strike cracked stones. Find both for a gift.",
      "Beacons",
      "Walk past",
      "Walk past",
      "Restore health and mark your return point.",
      "Thornback",
      "Space",
      "JUMP",
      "Watch his tusks. Jump when they drop.",
    ],
  ];
  function showManual() {
    manualFrom = state;
    manualPage = 0;
    state = "guide";
  }
  function drawManual() {
    g.drawImage(cover, 0, 0, W, H);
    rect(0, 0, W, H, "#070f28d9");
    const a = fieldNotes[manualPage];
    raven(48, 46, 37, 1, "hover");
    text(
      "PIP’S FIELD NOTES    /    0" + (manualPage + 1),
      78,
      24,
      10,
      cyan,
      "left",
    );
    text(a[0], 78, 48, 22, gold, "left", "Georgia");
    text("CLOSE ×", 451, 27, 10, white, "right");
    for (let i = 0; i < 4; i++) {
      let y = 60 + i * 42,
        k = 1 + 4 * i;
      rect(26, y, 428, 39, i % 2 ? "#0b142add" : "#192947e6");
      rect(26, y, 2, 39, gold);
      text(a[k], 40, y + 15, 11, gold, "left");
      text(
        a[k + (navigator.maxTouchPoints ? 2 : 1)],
        438,
        y + 15,
        11,
        cyan,
        "right",
      );
      text(a[k + 3], 40, y + 31, 10, white, "left");
    }
    text("◀  PREV", 63, 249, 11, cyan);
    text("NEXT  ▶", 416, 249, 11, cyan);
    text("ENTER / TAP TO RETURN", 240, 249, 9);
  }
  function frontMenu(t) {
    const ready = readyArt === artCount;
    const focus = ready ? titleChoice : -1;
    const actions = [
      returningPlayer() ? "CONTINUE" : "BEGIN JOURNEY",
      "‹ DIFFICULTY   " + modes[D.difficulty].toUpperCase() + " ›",
      "PIP’S FIELD NOTES",
      "V  STORY",
      muted ? "M  UNMUTE" : !audioCtx ? "M  THEME" : "M  MUTE",
    ];
    const percent = Math.floor((100 * readyArt) / artCount);
    for (let i = 0; i < 5; i++) {
      const x = i < 3 ? 0 : i === 3 ? -47 : 47,
        y = [158, 182, 204, 226, 226][i],
        w = i < 3 ? 92 : 45;
      const hot = i === focus;
      if (hot) {
        g.shadowBlur = 8 + 3 * Math.sin(t * 3);
        g.shadowColor = "#58cfff";
      }
      poly(
        hot ? "#ffe092" : "#99734a",
        x - w,
        y,
        x - w + 8,
        y - 10,
        x + w - 8,
        y - 10,
        x + w,
        y,
        x + w - 8,
        y + 10,
        x - w + 8,
        y + 10,
      );
      g.shadowBlur = 0;
      const enamel = g.createLinearGradient(0, y - 9, 0, y + 9);
      enamel.addColorStop(0, hot ? "#286391" : "#152849");
      enamel.addColorStop(1, "#070e25");
      poly(
        enamel,
        x - w + 2,
        y,
        x - w + 9,
        y - 9,
        x + w - 9,
        y - 9,
        x + w - 2,
        y,
        x + w - 9,
        y + 9,
        x - w + 9,
        y + 9,
      );
      if (!i && !ready) rect(-80, 164, (160 * percent) / 100, 2, cyan);
      text(
        !i && !ready ? "LOADING  " + percent + "%" : actions[i],
        x,
        y + 4,
        i ? 10 : 12,
        hot ? gold : white,
      );
    }
    text(
      ready ? "↑ ↓ SELECT    ENTER / TAP" : "THE FIRST FLIGHT",
      0,
      249,
      9,
      cyan,
    );
    text("TREASURES OF MIDGARD   •   R11C", 0, 264, 8, white);
  }
  // Lessons are driven by the actual move or location, never a countdown.
  const mastered = new Set();
  function orchard() {
    return stage === 3 && region < 0 && !chamber && !inside;
  }
  function learning() {
    return orchard() && !hasRelic(3);
  }
  function observeFlight() {
    if (!learning()) return;
    if (p.vault) mastered.add("leap");

    if (p.cut) mastered.add("cut");
    if (p.bolt) mastered.add("star");
    if (!p.ground && p.u < 0 && held("jump")) mastered.add("jump");
    if (p.x > 114) mastered.add("walk");
  }
  function flightHint() {
    const touch = navigator.maxTouchPoints;
    const key = (a, b) => (touch ? b : a);
    if (
      region < 0 &&
      stage === 0 &&
      !cleared &&
      hasRelic(3) &&
      time < 8 &&
      p.y <= 18 * T
    )
      return (
        key("Space twice", "JUMP twice") + " • Echo Feather gives a second jump"
      );
    if (!learning()) return "";
    if (claim || drop) return rootGoal();
    if (guardian.active)
      return guardian.cast
        ? "Leave the marked ground!"
        : "Tusks down? Jump over Thornback.";
    if (taskMet())
      return p.y > 12 * T
        ? "Deep well • ↑ at the east door for daylight"
        : "Thornback guards the eastern arch →";
    if (p.rope) return "← → to leave the chain";
    if (!mastered.has("walk") && p.x < 114)
      return "← →   Follow the oak leaves uphill";
    if (ropes.some((r) => abs(r.x - p.x) < 38 && abs(r.y - p.y) < 10))
      return "Centre on the chain • hold ↓";
    const danger = foes.some(
      (e) => e.hp > 0 && abs(p.x - e.x) < 138 && abs(p.y - e.y) < 42,
    );
    if (danger && !mastered.has("cut"))
      return key("X", "CUT") + " • tap again for a combo";
    if (danger && !mastered.has("star"))
      return key("Hold C", "Hold STAR") + " • throw stars from safety";
    if (p.y <= 12 * T) {
      if (p.x < 266 && !mastered.has("jump"))
        return key("Space", "JUMP") + " • hold to jump higher";
      if (p.x > 370 && p.x < 530)
        return "First chain • stand above it and hold ↓";
    }
    if (p.y > 12 * T && p.y < 22 * T) {
      if (p.x < 7 * T)
        return key("Hold Z", "Hold LEAP") + " • reach the sealed note";
      if (p.x < 27 * T) return "← Sealed note    Deep well →";
    }
    if (p.y > 22 * T && p.y < 33 * T && !mastered.has("map"))
      return key("Tab", "MAP") + " • locate the horn and return doors";
    if (p.y > 53 * T)
      return p.x > 26 * T
        ? "← Horn on the high ledge"
        : key("Hold Z", "Hold LEAP") + " • spring up to the horn";
    if (p.y > 33 * T && p.y < 53 * T && p.ground && !mastered.has("leap"))
      return key("Hold Z", "Hold LEAP") + " • bounce across gaps";
    return "";
  }
  function rootGoal() {
    if (claim) return "Step through the eastern arch";
    if (drop) return "Collect the Echo Feather at the arch";
    if (guardian.active) return "Defeat Thornback";
    if (!taskMet()) return "Find Finn’s horn in the deep well";
    return p.y > 12 * T
      ? "Deep well • take the east door to daylight"
      : "Face Thornback at the eastern arch";
  }
  function retryBeacon() {
    silence();
    Object.assign(p, spawn, {
      hp: maxHP(),
      u: 0,
      v: 0,
      ground: null,
      rope: null,
      inv: 2,
      dive: false,
      vault: false,
      drop: 0,
      buffer: 0,
      cut: 0,
      queue: 0,
      recoil: 0,
    });
    shots = [];
    fx = [];
    shake = freeze = 0;
    if (guardian.active && guardian.hp > 0) {
      foes = foes.filter((e) => e !== guardian);
      Object.assign(guardian, {
        active: false,
        hp: guardian.max,
        x: 42 * T,
        y: 10 * T,
        rank: 1,
        cast: null,
        wind: 0,
        rush: 0,
        special: 0,
        cd: 1.1,
      });
    }
    cam.x = clamp(p.x - 215, westEdge(), worldW - W);
    cam.y = clamp(p.y - 166, 0, worldH - H);
    pip.x = p.x;
    pip.y = p.y - 42;
    state = "play";
    tell("Beacon • " + rootGoal());
  }
  function hasBeacon() {
    return learning() && beacons.some((b) => b.lit);
  }

  function prologue() {
    replyDue = false;
    silence();
    state = "intro";
    act = 0;
    speak(0);
  }
  function finishIntro() {
    silence();
    const dest = prologueDestination;
    prologueDestination = "roads";
    replyDue = false;
    if (dest === "title" || dest === "map") {
      state = dest;
      return;
    }
    if (dest === "root") {
      level(3);
      tell("Rootfall Hollow • Find Finn’s horn below");
    } else {
      overworld(true);
      openRoads();
    }
    try {
      localStorage.setItem("alice-knocks", "heard");
    } catch {}
  }

  function progressVoice(dt) {
    let s = speech;
    if (!s) return;
    if (audioCtx && !samples[s.bank] && !s.wait) requestBank(s.bank);
    if (s.wait >= 4 && !samples[s.bank]) s.bank = null;
    if (
      s.bank &&
      audioCtx &&
      !samples[s.bank] &&
      !muted &&
      s.wait < (s.bank.startsWith("voices/") ? 4 : 2)
    ) {
      s.wait += dt;
      return;
    }
    if (
      !voiceNode &&
      audioCtx &&
      samples[s.bank] &&
      !muted &&
      s.elapsed < s.b - s.a
    ) {
      voiceNode = audioCtx.createBufferSource();
      voiceNode.buffer = samples[s.bank];
      voiceNode.connect(audioCtx.destination);
      s.started = audioCtx.currentTime - s.elapsed;
      voiceNode.start(0, s.a + s.elapsed, s.b - s.a - s.elapsed);
    }
    const prev = s.elapsed;
    if (muted && voiceNode) {
      voiceNode.stop();
      voiceNode.disconnect();
      voiceNode = null;
    }
    s.elapsed = voiceNode ? audioCtx.currentTime - s.started : s.elapsed + dt;
    if (s.id === 0 || s.id === 3 || s.id === 1) {
      const taps =
        s.id === 0 ? [2.18, 2.56] : s.id === 1 ? [1.48] : [4.08, 4.46];
      for (let t of taps) if (prev < t && s.elapsed >= t) knock();
    }
    if (s.elapsed < s.b - s.a + 0.19) return;
    if (voiceNode) {
      voiceNode.disconnect();
      voiceNode = null;
    }
    if (s.segments?.length) {
      const [,a,b]=lastCues[s.segments.shift()];
      Object.assign(s,{a,b,elapsed:0,wait:0});
      return;
    }
    speech = null;
    mixKey = "";
    if (state === "intro") {
      turnMemory();
    } else if (state === "encounter" || state === "lastWords") advanceScene();
    else if (s.id === 13 && state === "farewell") response = true;
    else if (s.id === 14 && state === "farewell") {
      answered = true;
    } else if (pendingLines.length) speak(pendingLines.shift());
  }
  function face(x, y, w, id) {
    let mood = [2, 13, 14].includes(id)
      ? 3
      : [5, 10, 15, 16].includes(id)
        ? 2
        : 0;
    if (
      mood === 0 &&
      speech &&
      speech.elapsed > 0.15 &&
      speech.elapsed < speech.b - speech.a - 0.38 &&
      Math.sin(speech.elapsed * 15) + Math.cos(speech.elapsed * 8) > 0.21
    )
      mood = 1;
    const size = portrait.width / 2;
    g.drawImage(
      portrait,
      (mood % 2) * size,
      Math.floor(mood / 2) * size,
      size,
      size,
      x,
      y,
      w,
      w,
    );
  }
  function printLines(s, x, y, width, size) {
    let row = "";
    g.font = "bold " + size + "px monospace";
    for (let word of s.split(" ")) {
      const next = row ? row + " " + word : word;
      if (g.measureText(next).width > width) {
        text(row, x, y, size, white, "left");
        y += size + 4;
        row = word;
      } else row = next;
    }
    text(row, x, y, size, white, "left");
  }
  function storyScene() {
    const id = answered || speech?.id === 14 ? 14 : 13;
    g.drawImage(sky, -16 + Math.sin(clock * 0.3) * 10, -20, 535, 318);
    rect(0, 0, W, H, "#1912376a");
    const x = answered ? 342 + Math.sin(clock) * 7 : 342;
    sprite(village, 0, x, 149 + Math.sin(clock * 2) * 2, 95);
    for (let j = 0; j < 22; j++)
      gem(x - 50 + j * 5, 145 - ((clock * 18 + j * 31) % 105), 2, cyan);
    panel(13, 14, 203, 24);
    text("FJORDS • THE LAST FERRY", 114, 30, 11, gold);
    panel(13, 155, 454, 101);
    face(19, 161, 89, id);
    text("ALICE", 119, 177, 13, gold, "left");
    printLines(dialogue[id][2], 119, 196, 329, 11);
    text(
      response
        ? "ENTER / TAP • KNOCK ONCE"
        : answered
          ? "ENTER / TAP • RETURN"
          : "",
      454,
      244,
      9,
      cyan,
      "right",
    );
  }

  function voiceCaption() {
    if (!speech) return;
    const y = p.y - cam.y < 133 ? 167 : 54;
    panel(72, y, 336, 55);
    if (speech.role >= 0) drawSpeaker(speech.role, 77, y + 4, 47, true);
    else face(77, y + 4, 47, speech.id);
    text(
      speech.role >= 0 ? cast[speech.role][0].toUpperCase() : "ALICE",
      132,
      y + 14,
      10,
      gold,
      "left",
    );
    printLines(speech.line, 132, y + 28, 269, 9);
  }
  // Stream only the current score and its outgoing crossfade. Retain
  // playback offsets so short trips to the map don't restart a region.
  const musicOffsets = new Map(),
    musicFailures = new Set();
  let desiredScore = "",
    score = null,
    loadingScore = null;
  function scoreForScene() {
    if(state==="guide")return desiredScore||"starlight";
    if (state === "finale") {
      const { mode, scene, trial } = finalRun;
      return (mode === "story" && scene === "challenge") ||
        (trial && ["trial", "pause", "lost"].includes(mode))
        ? "score/5"
        : "score/4";
    }
    if (["title", "intro", "map", "roads"].includes(state)) return "starlight";
    if (["street", "market", "board"].includes(state))
      return portIndex ? "score/" + (portIndex - 1) : "day";
    if (state === "chat" && region < 0)
      return kinChat
        ? "score/3"
        : seaChat
          ? "score/2"
          : eastChat
            ? "score/1"
            : "score/0";
    if (state === "smith" || state === "forge") return "score/1";
    const zone = ["continent", "east", "sea", "home"].indexOf(state);
    if (zone >= 0) return "score/" + zone;
    if (
      ["sheet", "skills", "runes", "book", "camp", "chart", "pause"].includes(
        state,
      )
    )
      return desiredScore || "day";
    if (region >= 0) return "score/" + Math.floor(region / 3);
    if (
      ["play", "dead"].includes(state) &&
      (stage === 2 ||
        stage === 1 ||
        p.y > 22 * T ||
        (stage === 3 && p.y > 12 * T))
    )
      return "deep";
    return "day";
  }
  function quietScore() {
    return muted
      ? 0
      : speech
        ? 0.19
        : ["pause", "chart"].includes(state) ||
            (state === "finale" && finalRun.mode === "pause")
          ? 0.32
          : 1;
  }
  function releaseScore(track) {
    if (!track) return;
    track.media.pause();
    track.media.removeAttribute("src");
    track.media.load();
    track.node.disconnect();
    track.bus.disconnect();
  }
  let fadingScore;
  function streamScore(key) {
    desiredScore = key;
    if (loadingScore) {
      const prior = loadingScore;
      loadingScore = null;
      releaseScore(prior);
    }
    if (score?.key === key) return;
    const media = new Audio();
    media.loop = true;
    media.preload = "auto";
    const bus = audioCtx.createGain(),
      node = audioCtx.createMediaElementSource(media);
    bus.gain.value = 0;
    node.connect(bus);
    bus.connect(musicGain);
    const next = (loadingScore = { key, media, bus, node });
    function failed() {
      if (next !== loadingScore && next !== score) return;
      musicFailures.add(key);
      if (key === "starlight") themeFailed = true;
      if (next === loadingScore) loadingScore = null;
      if (next === score) score = null;
      releaseScore(next);
      desiredScore = "";
      mixKey = "";
    }
    media.onerror = failed;
    media.onloadedmetadata = () => {
      if (next === loadingScore && musicOffsets.has(key))
        media.currentTime = musicOffsets.get(key) % media.duration;
    };
    media.onplaying = () => {
      if (loadingScore !== next) return;
      releaseScore(fadingScore);
      const old = (fadingScore = score);
      if (old) {
        musicOffsets.set(old.key, old.media.currentTime);
        old.bus.gain.setTargetAtTime(0, audioCtx.currentTime, 0.18);
        setTimeout(() => {
          if (fadingScore === old) {
            releaseScore(old);
            fadingScore = null;
          }
        }, 1050);
      }
      score = next;
      loadingScore = null;
      mixKey = "";
      mix();
    };
    media.src = "audio/" + key + ".mp3";
    media.play().catch(failed);
  }
  function mix() {
    if (!audioCtx) return;
    const wanted = scoreForScene();
    const key = musicFailures.has(wanted) ? "day" : wanted;
    if (!musicFailures.has(key) && key !== desiredScore) streamScore(key);
    const gain = quietScore();
    if (!score || mixKey === gain) return;
    mixKey = gain;
    score.bus.gain.setTargetAtTime(gain, audioCtx.currentTime, 0.17);
  }

  function sample(key, rate = 1, volume = 1) {
    if (!samples[key] || muted) return;
    const src = audioCtx.createBufferSource(),
      amp = audioCtx.createGain();
    src.buffer = samples[key];
    src.playbackRate.value = rate;
    amp.gain.value = volume;
    src.connect(amp);
    amp.connect(sfxGain);
    src.start();
  }
  function sweep(a, b, d, v, type = "triangle") {
    if (!audioCtx || muted) return;
    let t = audioCtx.currentTime,
      o = audioCtx.createOscillator(),
      amp = audioCtx.createGain();
    o.type = type;
    o.frequency.value = a;
    o.frequency.exponentialRampToValueAtTime(b, t + d);
    amp.gain.value = v;
    amp.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(amp);
    amp.connect(sfxGain);
    o.start();
    o.stop(t + d);
  }
  function playJumpSFX() {
    sweep(185, p.vault ? 1090 : 665, 0.22, 0.29);
    if (p.vault) sample("cut", 1.75, 0.48);
  }
  function playAttackSFX() {
    sample("cut", [1.35, 1.13, 0.88][p.combo], 1.4);
    sweep(440, 75, 0.13, 0.21);
  }
  function playHurtSFX() {
    sample("hit", 0.78, 1.55);
    sweep(265, 55, 0.29, 0.24, "sawtooth");
  }
  function playDeathSFX() {
    for (let i = 0; i < 6; i++) {
      setTimeout(() => playNote(350 - i * 50, 0.15, "sawtooth", 0.15), i * 80);
    }
  }

  function playHealSFX() {
    playNote(523, 0.12, "sine", 0.15);
    setTimeout(() => playNote(659, 0.12, "sine", 0.15), 80);
    setTimeout(() => playNote(784, 0.15, "sine", 0.2), 160);
  }

  function playCollectSFX() {
    playNote(880, 0.08, "sine", 0.12);
    setTimeout(() => playNote(1100, 0.1, "sine", 0.15), 60);
  }

  function playCheckpointSFX() {
    playNote(392, 0.15, "triangle", 0.15);
    setTimeout(() => playNote(494, 0.15, "triangle", 0.15), 120);
    setTimeout(() => playNote(587, 0.2, "triangle", 0.2), 240);
  }

  function playExitSFX() {
    [392, 494, 587, 784, 988].forEach((n, i) =>
      setTimeout(() => playNote(n, 0.25, "sine", 0.15), i * 120),
    );
  }
  const W = 480,
    H = 270,
    T = 24,
    STEP = 1 / 120,
    gold = "#ffdf75",
    ink = "#14132f",
    white = "#fff8e1",
    cyan = "#6efaff";
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
    abs = Math.abs,
    round = Math.round;
  let state = "title",
    time = 0,
    clock = 0,
    stage = 0,
    muted = false,
    stars = 0,
    cleared = 0;
  try {
    const save = JSON.parse(localStorage.getItem("valkyrie-r1"));
    if (save) {
      cleared = save.cleared | 0;
      stage = Math.min(2, cleared);
    }
  } catch {}
  const down = new Set(),
    tap = new Set(),
    held = (k) => down.has(k),
    hit = (k) => tap.has(k);
  const binding = {
    F1: "guide",
    KeyU: "passage",
    KeyY: "difficulty",
    KeyO: "roads",
    KeyT: "camp",
    KeyJ: "home",
    KeyL: "runes",
    Digit1: "spell0",
    Digit2: "spell1",
    Digit3: "spell2",
    Digit4: "spell3",
    KeyK: "skills",
    KeyQ: "guard",
    KeyE: "dash",
    KeyR: "restart",
    Backspace: "refund",
    BracketLeft: "prev",
    BracketRight: "next",
    KeyN: "depth",
    KeyG: "east",
    KeyF: "ferry",
    KeyB: "smith",
    KeyI: "pack",
    KeyH: "book",
    KeyV: "voice",
    Tab: "chart",
    KeyA: "left",
    KeyD: "right",
    KeyW: "up",
    KeyS: "down",
    ArrowUp: "up",
    ArrowLeft: "left",
    ArrowRight: "right",
    ArrowDown: "down",
    KeyX: "sword",
    KeyC: "shot",
    KeyZ: "vault",
    Space: "jump",
    Enter: "ok",
    Escape: "pause",
    KeyP: "pause",
    KeyM: "sound",
  };
  function press(k) {
    const firstListen = !audioCtx && state === "title" && (k === "sound" || (k==="ok"&&titleChoice===4));
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext))
      initAudio();
    if (firstListen) {
      audioCtx?.resume();
      return;
    }
    if (audioCtx && !muted) audioCtx.resume();
    if (!held(k)) tap.add(k);
    down.add(k);
  }
  onkeydown = (e) => {
    let k = binding[e.code];
    if (k) {
      e.preventDefault();
      if (!e.repeat) press(k === "restart" && state === "play" ? "sigil" : k);
    }
  };
  onkeyup = (e) => {
    down.delete(binding[e.code]);
    if (e.code === "KeyR") down.delete("sigil");
  };
  function blurGame() {
    if (state==="finale" && finalRun.mode==="trial") finalMenu("pause");
    if (state === "play") state = "pause";
    tap.clear();
    down.clear();
    document
      .querySelectorAll(".held")
      .forEach((b) => b.classList.remove("held"));
  }
  window.addEventListener("blur", blurGame);
  window.addEventListener("pointerup", () => {
    if (!muted && audioCtx?.state === "suspended") audioCtx.resume();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      blurGame();
      audioCtx?.suspend();
    } else if (!muted) audioCtx?.resume();
  });
  for (let [k, label, x, y] of [
    ["left", "◀", 0, 1],
    ["right", "▶", 2, 1],
    ["up", "▲", 1, 2],
    ["down", "▼", 1, 0],
    ["sword", "CUT", -2, 0],
    ["jump", "JUMP", -1, 1],
    ["vault", "LEAP", -2, 2],
    ["shot", "STAR", -3, 1],
    ["guard", "Q", -4, 0],
    ["dash", "E", -3, 0],
    ["sigil", "R", -1, 0],
    ["pause", "II", -1, -1],
    ["chart", "MAP", -2, -1],
    ["sound", "SND", -3, -1],
  ]) {
    let b = document.createElement("button");
    b.textContent = label;
    b.style[x < 0 ? "right" : "left"] =
      "calc(var(--edge) + var(--b)*" + (x < 0 ? -x - 1 : x) + ")";
    if (y < 0) {
      b.style.top = "5px";
      b.style.width = b.style.height = "calc(var(--b)*.65)";
      b.style.right = "calc(var(--edge) + var(--b)*" + (-x - 1) * 0.7 + ")";
      b.style.fontSize = "calc(var(--b)*.17)";
    } else b.style.bottom = "calc(6px + var(--b)*" + y + ")";
    b.onpointerdown = (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      b.classList.add("held");
      press(k);
    };
    b.onlostpointercapture = () => {
      b.classList.remove("held");
      down.delete(k);
    };
    document.querySelector("nav").append(b);
  }
  canvas.onpointerdown = (e) => {
    let r = canvas.getBoundingClientRect(),
      x = ((e.clientX - r.left) * W) / r.width,
      y = ((e.clientY - r.top) * H) / r.height;
    if (
      state === "roads" &&
      line.done >= 3 &&
      y >= 32 &&
      y <= 51 &&
      x >= 147 &&
      x <= 333
    )
      return homelandMap();
    if (state === "finale") return finalTap(x, y);
    if (
      state === "home" &&
      line.done >= 3 &&
      x >= 133 &&
      x <= 347 &&
      y >= 166 &&
      y <= 191
    )
      return lastGate();
    if (state === "guide") {
      tap.add(y > 216 && x < 135 ? "left" : y > 216 && x > 345 ? "right" : "ok");
      return;
    }
    if (state === "pause" && !inside && y > 207 && y < 252) {
      tap.add("guide");
      return;
    }
    if (state === "title") {
      if (x < 222 && y >= 146 && y <= 238)
        titleChoice = y < 171 ? 0 : y < 193 ? 1 : y < 215 ? 2 : x < 121 ? 3 : 4;
      else titleChoice = 0;
      const key =
        titleChoice === 4
          ? "sound"
          : titleChoice === 1 && x < 121
            ? "left"
            : "ok";
      press(key);
      down.delete(key);
      return;
    }
    if (inside) {
      if (
        y < 90 ||
        state === "pause" ||
        tappedDoor(inside.gates.find(closeTo), x, y)
      )
        tap.add("ok");
      return;
    }
    if (
      state === "play" &&
      entryAt() >= 0 &&
      ((y >= 43 && y < 70 && abs(x - 240) < 140) ||
        tappedDoor(entrances()[entryAt()], x, y))
    ) {
      tap.add("ok");
      return;
    }
    if (state === "play") {
      const door = passage();
      if (
        door &&
        abs(door.x - cam.x - x) < 65 &&
        abs(door.y - 60 - cam.y - y) < 15
      ) {
        tap.add("passage");
        return;
      }
    }

    if (worldTap(x, y)) return;
    if (campTap(x, y)) return;
    if (eTap(x, y)) return;
    if (seaTap(x, y)) return;
    if (emberTap(x, y)) return;
    if (skillTap(x, y)) return;
    if (woodTap(x, y)) return;
    if (state === "book") {
      if (x < 195) browse(-1);
      else if (x > 285) browse(1);
      else book();
      return;
    }
    if (
      y < 31 &&
      ((state === "map" && x >= 155 && x < 300) ||
        (state === "play" && x > 106 && x < 198))
    ) {
      book();
      return;
    }
    if (state === "intro" && x > 390 && y < 45) {
      tap.add("pause");
      return;
    }
    if (state === "map" && x < 155 && y < 32) {
      beginFlight(true);
      return;
    }
    if (state === "map") {
      mapClick(x, ((e.clientY - r.top) * H) / r.height);
      return;
    }
    if (state === "play" && abs(x - 240) < 34 && y < 31) {
      press("chart");
      down.delete("chart");
      return;
    }
    if (state !== "play") {
      press("ok");
      down.delete("ok");
    }
  };

  const names = [
    "Sunspire Landing",
    "The Hanging Forge",
    "Crown of Winter",
    "Rootfall Hollow",
  ];
  let doors,
    beacons,
    rooms,
    p,
    land,
    ropes,
    foes,
    loot,
    shots,
    fx,
    cam,
    flag,
    gate,
    spawn,
    spikes,
    signs,
    freeze,
    shake,
    message,
    notice,
    secret,
    caches,
    found;
  let worldW = 2400,
    worldH = 504;
  function tell(s) {
    message = s;
    notice = 2;
  }
  // Whisperwood has a separate save so the original campaign can still migrate independently.
  let atlas,
    scapes,
    folk,
    region = -1,
    port = 0,
    boat = 0,
    backStage = 3,
    screenFrom,
    tab = 0,
    row = 0,
    toast = "",
    toastEnd = 0,
    dialog,
    devices = [],
    errands = [],
    moon = 0;
  const towns = [
    "Mossbell Village",
    "The Hollow Oak",
    "Moonlit Warrens",
    "Cinderrail Mines",
    "The Molten Cathedral",
    "Ironheart Citadel",
    "Keelgrave Reef",
    "The Drowned Choir",
    "Lantern Trench",
    "Hearth of Exiles",
    "The Skyroad",
    "Hall of Names",
  ];
  const bosses = [
    "Briarjaw",
    "The Withered One",
    "The Tollkeeper",
    "Coalbeard",
    "Vesta the Cinder Saint",
    "The Hour Warden",
    "Hullbreaker",
    "Cantora",
    "Maw Below",
    "Garmr",
    "Skadi’s Hawk",
    "The Scribe",
  ];
  const locals = ["Runa the miller", "Elder Alder", "Siv of the moon"];
  const missions = [
    "Open any sluice with ↑. Extra gates earn gold.",
    "Wake the heartwood with ↑ in order. Seed, leaf, then crown.",
    "Use ↑ at a moon dial to change the light. Bind the rose star with ↑.",
  ];
  const briefs = [
    "Three mornings now, the ferry’s come in empty. Even the dead have stopped arriving. Someone’s put a padlock on the river.",
    "They drilled into my heart to make a toll road. Wake my roots before the last of the old paths closes.",
    "A bird in a silver mask has been taking names off the passenger list. Your raven knows his whistle. Ask him why.",
  ];
  const side = [
    [
      "Bread for the crossing",
      "flour sacks",
      "My sister baked for every crossing. Find her three flour sacks and I’ll light the ovens again.",
      "Smell that? The first loaf goes to the ferryman. The second’s yours.",
    ],
    [
      "A nest in winter",
      "gilded eggs",
      "Three gilded eggs fell when the branches shook. Bring them back before the crows spot them.",
      "Three little heartbeats. Hold still, little raven. They think you’re their father.",
    ],
    [
      "Names in the dark",
      "lost names",
      "Look for three lost names in the caves. I can stitch them back onto the list.",
      "Anja. Leif. Inge. I’ll read them aloud so the river remembers.",
    ],
  ];
  const kit = [
    ["Millstone ring", "Sword hits deal +1 damage", 0],
    ["Nestling cloak", "Two extra hearts", 0],
    ["Moon glass", "Stars deal +1 damage", 0],
    ["Copper spurs", "Run 12% faster", 55],
    ["Sunsteel edge", "Finishers deal +3 damage", 85],
    ["Raven brooch", "One extra rescue per stage", 110],
    ["Pilot’s star", "Bonus XP on every coin pickup", 0],
  ];
  const stats = ["Might", "Agility", "Spirit", "Vitality"];
  const benefits = [
    "+1 finisher damage",
    "+4% run speed",
    "6% faster star recharge",
    "+1 heart",
  ];
  let heroData = {
    legacies: [],
    proceeds: {},
    minedDay: {},
    keepsakes: [],
    rescues: [],
    difficulty: 1,
    bonds: [],
    civic: {
      day: 0,
      rep: [0, 0, 0, 0, 0],
      jobs: [null, null, null, null, null],
      goods: [],
      lastOre: -1,
    },
    line: { done: 0, story: false, swift: false },
    sea: { done: 0, story: false },
    ember: { story: false, ore: [0, 0, 0], edges: [], mail: [], done: 0 },
    skills: [],
    stash: [],
    weapon: 0,
    armour: 8,
    level: 1,
    xp: 0,
    coin: 0,
    points: 1,
    stats: [0, 0, 0, 0],
    bag: [],
    wear: -1,
    done: 0,
    jobs: [0, 0, 0],
    bits: [0, 0, 0],
    chests: [],
    story: false,
    sites: 0,
  };
  try {
    const saved = JSON.parse(localStorage.getItem("alice-continent-1"));
    if (saved?.stats?.length === 4) Object.assign(heroData, saved);
  } catch {}
  const D = heroData,
    wear = (i) => D.wear === i,
    needed = () => 35 + D.level * 15 + Math.round(3.8 * Math.max(0, D.level - 5) ** 2);
  // R8B • The five ports. Only completed crossings advance the calendar.
  // Jobs are indexed by their home port, even while Alice works overseas.
  let roadArt,
    streetArt,
    courtArt,
    portIndex = 0,
    streetX = 240,
    walkToX = 240,
    streetDir = 1,
    stall = 0,
    shopRow = 0;
  const ports = [
    [
      "Sunhaven",
      "Fjords",
      62,
      112,
      "Tor",
      "The lamp is dark. Boats are waiting beyond the reef.",
      "Tor lights the headland. The night ferry is running.",
      "Finn’s old crew teach the children to sail.",
      1,
    ],
    [
      "Mossbell",
      "Whisperwood",
      169,
      61,
      "Runa",
      "The mill is silent. Families queue for flour.",
      "The wheel turns again. Runa opens the ovens.",
      "Bread boats leave for every shore at dawn.",
      2,
    ],
    [
      "Ironheart",
      "Emberlands",
      394,
      166,
      "Brokk",
      "Cold chimneys. Nobody dares ring the shift bell.",
      "The foundry takes on its first apprentices.",
      "A new mail skiff slides off Brokk’s rails.",
      3,
    ],
    [
      "Pearl Quay",
      "The Depths",
      197,
      208,
      "Eir",
      "The diving crews are still missing bells.",
      "A salvage crew opens the old pressure gate.",
      "The rescued choir sings through the copper pipes.",
      0,
    ],
    [
      "Highcourt",
      "Bloodlines",
      378,
      57,
      "Svala",
      "Snow lies deep across the road to the palace.",
      "Svala has opened the shelter for lost travellers.",
      "Every window burns gold for the returning exiles.",
      4,
    ],
  ];
  const traffic = [0, 1, 4, 2, 3],
    counterX = [77, 240, 403];
  const letters = [
    [
      "The night boat has only one lamp. I need oil before the fog rolls in.",
      "Something on the cliffs is hunting my lookouts.",
      "Runa keeps losing her way in the mist. Take my spare compass.",
      "A chain has fouled the harbour mouth again.",
    ],
    [
      "Six empty bowls at the mill. Help me stretch the flour.",
      "Keep the orchard safe until the last apple falls.",
      "The miners sent iron for our ovens. Send bread back.",
      "The wheel cannot turn with that brute upstream.",
    ],
    [
      "One more plate and this skiff will float.",
      "Nobody works alone on the night shift. Take a patrol.",
      "The divers have no way to call for help. Carry this bell.",
      "The foreman locked the lift with my people inside.",
    ],
    [
      "There are still tools scattered across the seabed.",
      "Nothing gets through while the reef hunters circle.",
      "Svala wants pearls to mark the names of the missing.",
      "The sounding line is caught. Cut it free.",
    ],
    [
      "We leave a light for every lost family.",
      "Three sets of tracks lead away from the shelter.",
      "Tor thinks we lost the crew. Take him their letter.",
      "Help the last refugees cross before the pass freezes.",
    ],
  ];
  const facilities = ["Market", "Notice board", "Region gate"];
  const workNames = [
    ["Lamp oil", "First watch", "A compass for Runa", "Break the blockade"],
    [
      "Flour on the wind",
      "Orchard patrol",
      "Bread for the miners",
      "Clear the millrace",
    ],
    [
      "Scrap for the keel",
      "Furnace watch",
      "A bell for the divers",
      "The last shift",
    ],
    [
      "Salvage rights",
      "A quiet channel",
      "Pearls for Svala",
      "Free the sounding line",
    ],
    [
      "Lights for the lost",
      "Winter patrol",
      "A letter to Tor",
      "The queen’s road",
    ],
  ];
  const stock = [
    [
      ["Storm flask", 36, 1, "Pip gets one extra rescue each level."],
      ["Helmsman’s chart", 56, 8, "Begin each level with 12 fury."],
    ],
    [
      ["Hearth loaf", 44, 7, "Gain one extra heart."],
      ["Moonleaf", 62, 14, "Regenerate 2 more spirit each second."],
    ],
    [
      ["Tempered hammer", 48, 5, "Gain 2 gold per ordinary enemy."],
      ["Brass die", 64, 11, "Claim a brass cog on each level clear."],
    ],
    [
      ["Pearl valve", 40, 11, "Gain 15 seconds of diving air."],
      ["Tide shell", 60, 9, "Gain 15 maximum spirit."],
    ],
    [
      ["Winged boots", 52, 15, "Dash cooldown is 10% shorter."],
      ["Crown of light", 78, 6, "Pip heals one extra heart."],
    ],
  ];
  const civic = D.civic;
  const charter = (i, j) => civic.goods.includes(i * 2 + j);
  const localRegion = () => (region < 0 ? 0 : 1 + Math.floor(region / 3));
  const townRank = (i) =>
    Math.min(
      2,
      Number([hasRelic(3), D.done, E.done, sea.done, line.done][i] > 0) +
        civic.rep[i] +
        Number(returned(i).length > 0),
    );
  const fair = () => traffic[civic.day % 5];
  const orderType = (i) => civic.rep[i] % 4;
  const destination = (i) => (orderType(i) === 2 ? (i + 1) % 5 : i);
  const quota = (i) => [6, 3, 1, 1][orderType(i)];
  const activeJob = (i) => civic.jobs[i] !== null;
  const jobReady = (i) => activeJob(i) && civic.jobs[i] >= quota(i);
  function taskText(i) {
    const target = ports[destination(i)];
    return [
      "Collect 6 trail items in " + target[1] + ".",
      "Defeat 3 enemies in " + target[1] + ".",
      "Visit the notice board in " + target[0] + ".",
      "Defeat a guardian in " + target[1] + ".",
    ][orderType(i)];
  }
  function countWork(type, i = localRegion()) {
    if (!activeJob(i) || jobReady(i) || orderType(i) !== type) return;
    civic.jobs[i]++;
    saveRPG();
    const msg = jobReady(i)
      ? "Return to " + ports[i][0] + " • board"
      : workNames[i][type] + " • " + civic.jobs[i] + "/" + quota(i);
    if (state === "play") flash(msg);
  }
  function crossing() {
    civic.day++;
    if (charter(2, 1)) E.ore[2]++;
    saveRPG();
  }
  function visitBoard() {
    stall = 1;
    state = "board";
    for (let i = 0; i < 5; i++)
      if (
        orderType(i) === 2 &&
        destination(i) === portIndex &&
        activeJob(i) &&
        !jobReady(i)
      ) {
        countWork(2, i);
        flash("Delivered • return to " + ports[i][0]);
      }
  }
  function signOrder() {
    const i = portIndex;
    if (!activeJob(i)) {
      civic.jobs[i] = 0;
      saveRPG();
      playCheckpointSFX();
      flash("Accepted • " + taskText(i));
    } else if (jobReady(i)) {
      const money = 25 + 5 * orderType(i);
      civic.jobs[i] = null;
      civic.rep[i]++;
      earn(30, money);
      playCollectSFX();
      flash("Paid • 30 XP + " + money + " coins • new work posted");
    } else flash(taskText(i));
  }
  function discount(i) {
    return (
      (fair() === i ? 20 : 0) +
      (D.bonds[ports[i][8]] ? 10 : 0) +
      Math.min(10, civic.rep[i] * 5)
    );
  }
  function goodsPrice(i, j) {
    const list = j === 2 ? 10 : stock[i][j][1];
    return Math.ceil((list * (100 - discount(i))) / 100);
  }
  function trade() {
    const i = portIndex,
      j = shopRow,
      cost = goodsPrice(i, j);
    if (j !== 2 && charter(i, j)) return flash("Already equipped • permanent");
    if (j === 2 && civic.lastOre === civic.day)
      return flash("New shipment after your next level clear");
    if (cost > D.coin) return flash("Need " + (cost - D.coin) + " more coins");
    D.coin -= cost;
    if (j === 2) {
      E.ore[civic.day % 3]++;
      civic.lastOre = civic.day;
    } else civic.goods.push(i * 2 + j);
    saveRPG();
    playCollectSFX();
    flash(j === 2 ? "Delivered to Brokk’s forge" : "Equipped • permanent");
  }
  function openRoads() {
    if (state === "map") backStage = stage;
    portIndex = travelScreens.indexOf(state);
    if (portIndex < 0) portIndex = 0;
    silence();
    toastEnd = 0;
    state = "roads";
  }
  function toRegion() {
    silence();
    toastEnd = 0;
    stage = backStage;
    [overworld, continent, eastMap, soundings, homelandMap][portIndex]();
  }
  function goTown() {
    streetX = walkToX = 240;
    streetDir = 1;
    stall = 1;
    state = "street";
    toastEnd = 0;
  }
  function useDoor() {
    if (stall === 0) {
      shopRow = 0;
      state = "market";
    } else if (stall === 1) visitBoard();
    else toRegion();
  }
  function roadBack() {
    toastEnd = 0;
    if (state === "roads") toRegion();
    else if (state === "street") state = "roads";
    else state = "street";
  }
  function campKeysFromRoad() {
    silence();
    campFrom = state;
    state = "camp";
    const next = bonds.findIndex((b, i) => b[4]() && !D.bonds[i]);
    sit(next < 0 ? 0 : next);
  }
  function worldKeys(ok, dt) {
    if (travelScreens.includes(state) && hit("roads")) {
      openRoads();
      return true;
    }
    if (!["roads", "street", "market", "board"].includes(state)) return false;
    if (hit("pause") || hit("roads")) {
      roadBack();
      return true;
    }
    const d =
      Number(hit("right") || hit("down")) - Number(hit("left") || hit("up"));
    if (state === "roads") {
      if (hit("home")) { homelandMap(); return true; }
      if (hit("difficulty")) cycleMode();
      if (hit("camp")) {
        campKeysFromRoad();
        return true;
      }
      if (d) portIndex = traffic[(traffic.indexOf(portIndex) + d + 5) % 5];
      if (hit("sword")) toRegion();
      else if (ok) goTown();
    } else if (state === "street") {
      if (d) walkToX = counterX[clamp(counterX.indexOf(walkToX) + d, 0, 2)];
      const dx = walkToX - streetX;
      if (dx) streetDir = Math.sign(dx);
      streetX += clamp(dx, -dt * 235, dt * 235);
      stall = counterX.indexOf(streetX);
      if (ok && stall >= 0) useDoor();
    } else if (state === "market") {
      if (d) shopRow = (shopRow + d + 3) % 3;
      if (ok) trade();
    } else if (ok) signOrder();
    return true;
  }
  function worldTap(x, y) {
    if (
      travelScreens.includes(state) &&
      y >= 52 &&
      y <= 71 &&
      x >= 119 &&
      x <= 229
    ) {
      openRoads();
      return true;
    }
    if (!["roads", "street", "market", "board"].includes(state)) return false;
    if (y < 31 && x > 389) {
      roadBack();
      return true;
    }
    if (state === "roads") {
      if (y >= 31 && y <= 52 && x < 117) cycleMode();
      else if (y < 30 && x >= 145 && x <= 228) campKeysFromRoad();
      else if (y >= 233) {
        if (x < 260) goTown();
        else toRegion();
      } else {
        const i = ports.findIndex(
          ([, , a, b]) => abs(x - a) < 53 && y > b - 36 && y < b + 19,
        );
        if (i === portIndex) goTown();
        else if (i >= 0) portIndex = i;
      }
    } else if (state === "street") {
      const i = clamp(Math.floor(x / 160), 0, 2);
      if (stall === i && walkToX === streetX) useDoor();
      else walkToX = counterX[i];
    } else if (state === "market") {
      if (y >= 75 && y < 204) shopRow = Math.floor((y - 75) / 43);
      else if (y >= 214) trade();
    } else if (y >= 214) signOrder();
    return true;
  }
  function worldHeader(label, back) {
    rect(0, 0, W, 29, "#081329eb");
    text(label, 10, 19, 14, gold, "left", "Georgia");
    text(
      "Day " + (civic.day + 1) + "   •   " + D.coin + " gold",
      375,
      19,
      10,
      white,
      "right",
    );
    panel(394, 3, 81, 22);
    text(back, 434, 18, 10, cyan);
  }
  function drawRoads() {
    g.drawImage(roadArt, 0, 0, W, H);
    if (civic.day % 3 === 2) rect(0, 0, W, H, "#11194c56");
    // The travelling fair follows the five roads. The mail boat follows the inlet.
    const paths = [
      [
        [62, 112],
        [98, 119],
        [129, 82],
        [169, 61],
      ],
      [
        [169, 61],
        [210, 71],
        [264, 85],
        [316, 90],
        [378, 57],
      ],
      [
        [378, 57],
        [412, 87],
        [432, 125],
        [394, 166],
      ],
      [
        [394, 166],
        [338, 189],
        [290, 202],
        [197, 208],
      ],
      [
        [197, 208],
        [157, 171],
        [124, 145],
        [62, 112],
      ],
    ];
    paths.forEach((points, i) => {
      const active = traffic[i] === fair();
      for (let k = 1; k < points.length; k++) {
        const [x, y] = points[k - 1],
          [a, b] = points[k];
        const steps = Math.ceil(Math.hypot(a - x, b - y) / 7);
        for (let j = 0; j < steps; j++) {
          const p = (j + (active ? (clock * 1.5) % 1 : 0)) / steps;
          const sx = x + (a - x) * p,
            sy = y + (b - y) * p;
          rect(sx - 1, sy - 1, 4, 4, "#1516338a");
          rect(sx, sy, 2, 2, active ? gold : "#fff5d4ce");
        }
      }
    });
    const u = (clock * 0.12) % 1;
    sprite(village, 0, 190 + 100 * u, 117 + 6 * Math.sin(clock * 2), 25);
    const [, , a, b] = ports[fair()],
      [, , c, d] = ports[traffic[(civic.day + 1) % 5]];
    sprite(
      village,
      1,
      a + (c - a) * u,
      b + (d - b) * u - 24 - Math.sin(u * Math.PI) * 29,
      32,
      c > a ? 1 : -1,
    );
    ports.forEach(([name, , x, y], i) => {
      const selected = i === portIndex;
      if (selected) {
        sprite(hero, 0, x, y - 2 + Math.sin(clock * 3) * 1.6, 38);
        sparkle(x + 12, y - 27, 4, gold);
      }
      panel(x - 50, y, 100, 18);
      text(name, x, y + 13, 10, selected ? gold : white);
      if (activeJob(i)) text(jobReady(i) ? "!" : "•", x + 41, y + 13, 12, cyan);
      if (
        activeJob((i + 4) % 5) &&
        orderType((i + 4) % 5) === 2 &&
        !jobReady((i + 4) % 5)
      )
        sprite(spoils, 12, x + 35, y - 3, 23);
      if (townRank(i)) gem(x - 42, y + 9, 3, townRank(i) === 2 ? gold : cyan);
    });
    worldHeader("The Five Shores", "ESC • MAP");
    if (line.done >= 3) {
      panel(147, 32, 186, 19);
      text("J • THE LAST VALKYRIE", 240, 45, 10, gold);
    }
    panel(7, 32, 106, 19);
    text("Y • " + modes[D.difficulty], 60, 45, 10, gold);
    panel(145, 3, 82, 22);
    text("T • BONDS", 186, 18, 10, gold);
    rect(0, 233, W, 37, "#09122bf5");
    text(
      "◀ ▶  " +
        ports[portIndex][1] +
        "   •   Market day in " +
        ports[fair()][0],
      240,
      245,
      10,
      white,
    );
    text("ENTER • Visit " + ports[portIndex][0], 122, 262, 11, gold);
    text("X • Regional map", 362, 262, 11, cyan);
  }
  function drawStreet() {
    const i = portIndex,
      rank = townRank(i),
      night = civic.day % 3 === 2;
    if (i === 4) g.drawImage(courtArt, 0, 0, W, H);
    else {
      const w = streetArt.width / 2,
        h = streetArt.height / 2;
      g.drawImage(
        streetArt,
        (i % 2) * w + 4,
        Math.floor(i / 2) * h + 5,
        w - 8,
        h - 10,
        0,
        0,
        W,
        H,
      );
    }
    if (night) rect(0, 0, W, H, "#0a135b69");
    for (let k = 0; k < 30; k++) {
      const t = (k * 47 + clock * (i === 3 ? -16 : 12) + 27000) % 270;
      rect(
        (k * 67 + Math.sin(clock + k) * 6 + 480) % 480,
        t,
        2,
        2,
        i === 2 ? gold : "#f1ffff99",
      );
    }
    if (rank >= 1) sprite(village, [2, 3, 7, 14, 13][i], 325, 210, 58);
    if (rank >= 2) sprite(village, 15, 150, 212, 57);
    if (fair() === i)
      sprite(
        village,
        1,
        360 + Math.sin(clock * 0.4) * 70,
        94 + Math.cos(clock) * 3,
        57,
      );
    for (let n = 0; n <= rank; n++) {
      const t = clock * (0.24 + n * 0.035) + n * 2;
      const u = clamp(Math.sin(t) * 1.13, -1, 1);
      const x = 240 + u * 177;
      citizen([35, 28, 34][n], x, 218 + 3 * n, 40 + n * 2,
        Math.cos(t) > 0 ? 1 : -1, abs(u) < 1 ? "walk" : "idle", n);
    }
    const localsHome = returned(i);
    localsHome.forEach((id, j) => {
      const x = [99, 161, 340, 397][j];
      const close = abs(x - streetX) < 31;
      citizen(id, x, 204, 41, streetX < x ? -1 : 1, close ? "talk" : "idle");
      if (close) text(missing[id][0], x, 161, 9, gold);
    });
    citizen(23, 42, 217, 54, 1, abs(streetX - 42) < 67 ? "talk" : "idle");
    citizen(hosts[i], 277, 217, 52, streetX < 277 ? -1 : 1,
      abs(streetX - 277) < 60 ? "talk" : "idle");
    sprite(village, 12, 442, 212, 62);
    const moving = streetX !== walkToX;
    rect(streetX - 14, 230, 28, 3, "#1b163b70");
    sprite(
      hero,
      moving ? 4 + (Math.floor(clock * 10) % 8) : 0,
      streetX,
      234,
      57,
      streetDir,
    );
    worldHeader(
      ports[i][0] + "   •   " + ["Dawn", "Daylight", "Dusk"][civic.day % 3],
      "ESC • MAP",
    );
    rect(0, 29, W, 21, "#09152bd9");
    const arrival = localsHome[Math.floor(clock / 8) % localsHome.length];
    text(
      arrival !== undefined && clock % 8 < 4
        ? missing[arrival][0] +
            " the " +
            missing[arrival][1] +
            " came home • " +
            localsHome.length +
            " rescued"
        : ports[i][5 + rank],
      240,
      43,
      10,
      white,
    );
    counterX.forEach((x, j) => {
      panel(x - 54, 116, 108, 20);
      text(
        facilities[j] + (j === 1 && jobReady(i) ? " !" : ""),
        x,
        130,
        11,
        stall === j ? gold : white,
      );
    });
    rect(0, 237, W, 33, "#081328ef");
    text(
      "◀ ▶ Walk   •   ENTER / TAP  " + (moving ? "…" : facilities[stall]),
      240,
      250,
      10,
      cyan,
    );
    text(
      i === fair()
        ? "Market day • 20% off   /   Clear a level to move the fleet"
        : "Favour " + civic.rep[i] + "   •   Market day in " + ports[fair()][0],
      240,
      264,
      9,
      gold,
    );
  }
  function drawServices() {
    const i = portIndex;
    drawStreet();
    rect(0, 0, W, H, "#050d22bb");
    rect(0, 238, W, 32, "#081328");
    const buy = state === "market";
    worldHeader(ports[i][0] + (buy ? " market" : " post"), "ESC • OUT");
    panel(19, 36, 442, 202);
    if (buy) {
      citizen(23, 48, 73, 41, 1, "talk");
      const savings = discount(i);
      text(
        "Permanent gear   •   " +
          (savings ? savings + "% off" : "Standard prices"),
        240,
        61,
        12,
        gold,
      );
      for (let j = 0; j < 3; j++) {
        const [name, f, info] =
          j === 2
            ? [
                metal[civic.day % 3],
                5,
                "One shipment per day • delivered to the forge",
              ]
            : [stock[i][j][0], stock[i][j][2], stock[i][j][3]];
        const y = 75 + j * 43,
          owned = j === 2 ? civic.day === civic.lastOre : charter(i, j);
        rect(28, y, 424, 40, shopRow === j ? "#354268" : "#171831");
        if (j === 2) emberIcon(3 + civic.day % 3, 31, y + 1, 37);
        else sprite(spoils, f, 50, y + 38, 38);
        text(name, 75, y + 16, 12, shopRow === j ? gold : white, "left");
        text(info, 75, y + 31, 10, white, "left");
        text(
          owned ? (j === 2 ? "SOLD" : "EQUIPPED") : goodsPrice(i, j) + " gold",
          442,
          y + 17,
          10,
          cyan,
          "right",
        );
      }
      text("↑ ↓ Choose    ENTER / TAP • Purchase", 240, 224, 11, gold);
    } else {
      const k = orderType(i),
        who = ports[i][4];
      citizen(hosts[i], 66, 118, 78, 1, "talk");
      text(
        who + "   •   " + workNames[i][k],
        113,
        65,
        14,
        gold,
        "left",
        "Georgia",
      );
      printLines(letters[i][k], 113, 82, 328, 9);
      text(
        "30 XP  +  " + (25 + 5 * k) + " gold     •     Favour " + civic.rep[i],
        113,
        115,
        10,
        cyan,
        "left",
      );
      rect(32, 131, 416, 1, "#a28a67");
      text(taskText(i), 240, 149, 11, gold);
      ports.forEach(([name], j) => {
        const x = 73 + 83 * j;
        text(name, x, 168, 9, white);
        text(
          !activeJob(j)
            ? "—"
            : jobReady(j)
              ? "CLAIM"
              : civic.jobs[j] + "/" + quota(j),
          x,
          185,
          10,
          cyan,
        );
      });
      text(
        jobReady(i)
          ? "ENTER / TAP • Claim reward"
          : activeJob(i)
            ? "In progress • return when ready"
            : "ENTER / TAP • Accept order",
        240,
        224,
        11,
        gold,
      );
    }
    text(
      clock < toastEnd ? toast : "ESC / TAP OUT • Back to the street",
      240,
      257,
      10,
      cyan,
    );
  }

  // The Emberlands use their own travel and crafting progress. R7B item IDs stay stable.
  let eastChat = false,
    emberMap,
    emberItems,
    emberAtlas,
    emberScenery,
    east = 0,
    flightX = 0,
    recipe = 0,
    task = null,
    furnace = null,
    ride = null,
    pits = [],
    veins = [],
    rollers = [];
  const E = D.ember;
  const eastPorts = [
    [101, 147],
    [243, 106],
    [393, 151],
  ];
  // Preserve the original chest keys. A plan needs one find in each
  // distinct level, so existing saves qualify without replaying a wing.
  let hoardArt;
  function heirloom(i,x,y,size){
    g.save();
    g.imageSmoothingEnabled=true;
    g.drawImage(hoardArt,(i%3)*512,Math.floor(i/3)*512,512,512,x-size/2,y-size/2,size,size);
    g.restore();
  }
  const legacies = [
    ["Fjord whistle", 0, "Begin each level with 15 extra fury.", 55, [1, 1, 1]],
    ["Thornwood quill", 1, "Stars recharge 15% faster.", 80, [2, 1, 2]],
    [
      "Kilnmaster’s die",
      2,
      "Brokk needs one less of the main metal.",
      95,
      [3, 1, 2],
    ],
    ["Tideglass", 3, "Runes recharge 12% faster.", 110, [1, 3, 2]],
    ["Sigrun’s clasp", 4, "A perfect guard restores 20 spirit.", 135, [3, 3, 3]],
  ];
  const hasLegacy = (i) => D.legacies.includes(i);
  const regionalStart = (i) => (i === 0 ? 0 : 1 + 3 * i);
  const chapterName = (id) => (id < 4 ? names[order[id]] : towns[id - 4]);
  const originalCaches = [
    [49, 2],
    [37, 2],
    [52, 4],
    [55, 3],
    [51, 3],
    [2, 45],
    [41, 3, 42],
    [41, 3, 42],
    [41, 3, 42],
  ];
  function treasureKeys(id) {
    const base =
      id < 4
        ? ["fjord-" + id]
        : id < 13
          ? originalCaches[id - 4].map((x) => id - 4 + "-" + x)
          : Array.from(
              { length: id === 15 ? 5 : 4 },
              (_, i) => id - 4 + "-hall-" + (2 * i + 1),
            );
    return base.concat(wings[id].map((w) => "wing-" + id + "-" + w[4]));
  }
  function finds(id) {
    const keys = treasureKeys(id);
    return [keys.filter((k) => D.chests.includes(k)).length, keys.length];
  }
  function missingFind(i) {
    for (let id = regionalStart(i); id < regionalStart(i + 1); id++)
      if (!finds(id)[0]) return chapterName(id);
    return "";
  }
  function legacyStatus(i) {
    if (hasLegacy(i)) return "ACTIVE";
    const next = missingFind(i);
    if (next) return "Seek a chest in " + next;
    const [, , , cost, ore] = legacies[i];
    if (D.coin < cost) return "Need " + (cost - D.coin) + " more gold";
    for (let k = 0; k < 3; k++)
      if (E.ore[k] < ore[k])
        return "Need " + (ore[k] - E.ore[k]) + " more " + metal[k];
    if (!travelScreens.includes(screenFrom)) return "Craft on any regional map";
    return "";
  }
  function makeLegacy() {
    if(state!=="sheet"||tab!==4)return;
    const error = legacyStatus(row);
    if (error) return flash(error);
    const [name, , , cost, ore] = legacies[row];
    D.coin -= cost;
    ore.forEach((v, i) => (E.ore[i] -= v));
    D.legacies.push(row);
    saveRPG();
    playExitSFX();
    flash(name + " • permanent");
  }
  function treasury() {
    const [name, iconId, perk, cost, ore] = legacies[row];
    text("TREASURES OF MIDGARD", 21, 53, 12, gold, "left");
    text(D.coin + " gold", 456, 53, 11, white, "right");
    for (let i = 0; i < 5; i++) {
      const y = 62 + i * 29;
      rect(18, y, 167, 27, i === row ? "#414775" : "#141932");
      heirloom(legacies[i][1],34,y+13,24);
      text(ports[i][1], 51, y + 17, 10, i === row ? gold : white, "left");
      const n = regionalStart(i + 1) - regionalStart(i);
      let done = 0;
      for (let j = regionalStart(i); j < regionalStart(i + 1); j++)
        done += Number(finds(j)[0] > 0);
      text(hasLegacy(i) ? "✓" : done + "/" + n, 176, y + 17, 10, cyan, "right");
    }
    rect(193, 62, 269, 143, "#101631");
    heirloom(iconId,218,84,39);
    text(name, 245, 80, 13, gold, "left", "Georgia");
    text(
      hasLegacy(row) ? "PERMANENT" : cost + " gold  •  one chest per level",
      245,
      98,
      9,
      cyan,
      "left",
    );
    for (let j = regionalStart(row); j < regionalStart(row + 1); j++) {
      const y = 119 + (j - regionalStart(row)) * 14,
        [n, total] = finds(j);
      text(chapterName(j), 205, y, 10, n ? white : "#a2a6c9", "left");
      text(n + "/" + total, 448, y, 10, n ? cyan : gold, "right");
    }
    for (let k = 0; k < 3; k++) {
      const x = 201 + k * 86;
      emberIcon(k + 3, x, 171, 29);
      text(
        E.ore[k] + "/" + ore[k],
        x + 33,
        189,
        10,
        E.ore[k] >= ore[k] ? cyan : "#ff988b",
        "left",
      );
    }
    text(perk, 240, 219, 10, white);
    text(
      clock < toastEnd
        ? toast
        : legacyStatus(row) || "ENTER / TAP • craft " + name,
      240,
      236,
      10,
      gold,
    );
    text(
      "↑ ↓ Region    •    Materials held / needed    •    I / ESC close",
      240,
      253,
      9,
      cyan,
    );
  }
  function openTreasure(a) {
    if (D.chests.includes(a.id)) return;
    const id = chapterIndex(),
      zone = homePort(id),
      first = !finds(id)[0];
    D.chests.push(a.id);
    const kind = (id + finds(id)[0] - 1) % 3;
    E.ore[kind]++;
    const cash = a.note ? 35 : 25;
    earn(a.note ? 32 : 20, cash);
    secret = true;
    stars += 25;
    const salvage = [
      "Silver button • Ivar",
      "Torn sail • Astrid",
      "Whale tooth • Tor",
      "Cracked flute • Lise",
      "Tiny boot • Bjorn",
      "Brass reed • Asa",
      "Blindfold • Dag",
      "Warm mitten • Edda",
      "A lock of hair • Mother",
    ];
    const story =
      a.note ||
      (seaLevel()
        ? salvage[(region - 6) * 3 + [41, 3, 42].indexOf(a.x / T)]
        : "");
    tell(story || legacies[zone][0] + " • " + chapterName(id));
    flash(
      "+" +
        cash +
        " gold • +1 " +
        metal[kind] +
        (first && !missingFind(zone) ? " • Plan found!" : " • I / Hoard"),
    );
  }

  const metal = ["Blood iron", "Rime crystal", "Brass cog"];
  const designs = [
    ["Caldera", "Third hit erupts in a fiery wave.", [5, 1, 1]],
    ["Glacier Pike", "Freezes foes and launches ice shards.", [2, 5, 1]],
    ["Hourfall", "Piercing bolts slow enemies and refund spirit.", [2, 2, 5]],
  ];
  const instructions = [
    "Ride any two carts. Jump red, duck yellow. Hold against travel to brake.",
    "Cool the top pool. Other valves are optional. Match the lit channels to cool the pools.",
    "Align any gear train. Each dial moves its neighbour. Watch the floor saws.",
  ];
  const prologues = [
    "A soul for every wagon of ore. That’s the price they wrote into the ledger. Send two freight cars back empty.",
    "Those furnaces run on names. The first one I heard was my own. Alice, put the fires out before they finish reading.",
    "The Warden keeps winding the same hour. Break his gear locks and the prisoners can finally reach the river.",
  ];
  const taunts = [
    "You’ve cost me a fortune, Valkyrie. I’ll take the balance in feathers! Vault his rush and strike his back.",
    "Every flame is a memory. Which one would you let die? Move between her volleys and fire upwards.",
    "My clock has no hands. It has fists. Jump his shockwaves and keep clear when the hammer drops.",
  ];
  const ends = [
    "Something was scratching inside the last ore car. Pip found a list of names under the floorboards. They’re shipping them to the Cathedral.",
    "The last fire went out. For a moment, the entire mountain breathed. Then every clock in Ironheart began to strike thirteen.",
    "The river’s moving again. A brass diving bell just surfaced with a message etched into the glass. “Don’t follow the lights.” Naturally, Alice has already packed.",
  ];
  function emberIcon(i, x, y, w) {
    const row = Math.floor(i / 3);
    const top = [0, 276, 537, 900];
    g.drawImage(emberItems, (i % 3) * 300 + 2, top[row] + 2,
      296, top[row+1] - top[row] - 4, x, y, w, w);
  }
  function eastMap() {
    if (state === "map") backStage = stage;
    silence();
    region = -1;
    stage = backStage;
    chamber = ride = task = furnace = null;
    state = "east";
    toastEnd = 0;
    if (!E.story)
      conversation(
        3,
        "Brokk • The black ledger",
        "A mail skiff landed with no pilot. Just a page from Pip’s ledger, folded round a lump of iron. The iron was singing. I’ve never hated a tune so much.",
        () => {
          E.story = true;
          saveRPG();
          state = "east";
        },
        "Dock at Cinderrail",
      );
  }
  function chooseEast(i) {
    east = clamp(i, 0, 2);
    toastEnd = 0;
    playNote(460, 0.08);
  }
  function visitEast() {
    if (east > E.done) return flash("Restore " + towns[east + 2] + " first");
    conversation(
      east === 1 ? 9 : 3,
      towns[3 + east],
      prologues[east],
      () => level(3, 3 + east),
      "Descend",
    );
  }
  function clearEast() {
    const i = region - 3,
      first = i === E.done;
    if (first) {
      E.done++;
      E.ore[i] += 3;
      E.ore[(i + 1) % 3]++;
      E.ore[(i + 2) % 3]++;
      earn(110, 60);
    }
    playExitSFX();
    conversation(
      i === 2 ? 9 : 3,
      first ? "Blueprint • " + designs[i][0] : towns[region],
      ends[i],
      () => {
        eastMap();
        if (first) flash("+110 XP • 60 coins • 5 materials • B to forge");
      },
      "Return to port",
    );
  }
  function drawEast() {
    g.drawImage(emberMap, 0, 0, W, H);
    for (let i = 0; i < 65; i++) {
      let z = clock * (14 + (i % 11));
      rect(
        (77 * i + Math.sin(z / 25 + i) * 7 + 480) % 480,
        224 - ((i * 31 + z) % 224),
        i % 3 ? 1 : 2,
        2,
        i % 2 ? gold : "#ff6225",
      );
    }
    eastPorts.forEach(([x, y], i) => {
      panel(x - 46, y - 43, 92, 17);
      text(
        ["CINDERRAIL", "CATHEDRAL", "IRONHEART"][i],
        x,
        y - 31,
        10,
        i === east ? gold : white,
      );
      gem(x, y - 12, 7, i < E.done ? cyan : i === E.done ? gold : "#775764");
    });
    let k = Math.min(1, Math.floor(flightX)),
      t = flightX - k,
      [x, y] = eastPorts[k],
      [u, v] = eastPorts[k + 1];
    sprite(
      village,
      1,
      x + (u - x) * t,
      y + (v - y) * t + 32 + Math.sin(clock * 3) * 3,
      46,
      flightX > east ? -1 : 1,
    );
    ["G • WHISPERWOOD", "I • ALICE", "B • FORGE"].forEach((s, i) => {
      panel(6 + i * 158, 5, 151, 21);
      text(s, 81 + i * 158, 19, 10, i === 2 ? gold : white);
    });
    panel(6, 201, 468, 64);
    emberIcon(east + 6, 11, 206, 54);
    text(towns[east + 3], 73, 218, 13, gold, "left", "Georgia");
    text(
      east < E.done ? "RESTORED" : east > E.done ? "LOCKED" : "OPEN",
      460,
      218,
      10,
      cyan,
      "right",
    );
    printLines(clock < toastEnd ? toast : instructions[east], 73, 232, 384, 9);
    text(
      "◀ ▶ Travel     ENTER / TAP • Explore     B • Forge",
      265,
      258,
      9,
      cyan,
    );
  }
  function forgeOpen() {
    state = "forge";
    recipe = 0;
    swap = false;
    furnace = null;
    toastEnd = 0;
  }
  function price(i) {
    const amounts = i < 3 ? designs[i][2].slice() : i===3?[3,2,1]:i===4?[2,1,2]:[0,0,0];
    if(hasLegacy(2)&&i<5) amounts[amounts.indexOf(Math.max(...amounts))]--;
    return amounts;
  }
  const craftName = (i) =>
    i < 3
      ? designs[i][0]
      : ["Temper weapon", "Reinforce armour", "Material trade"][i - 3];
  let supply = 0, swap = false;
  function donor(){
    const a=(supply+1)%3,b=(supply+2)%3;
    return E.ore[a]>=E.ore[b]?a:b;
  }
  function forgeStart() {
    if (recipe === 5) {
      if(swap){
        const from=donor();
        if(E.ore[from]<3)return flash("Need three of another material");
        E.ore[from]-=3;
      }else{
        if (D.coin < 12) return flash("Need 12 coins");
        D.coin -= 12;
      }
      E.ore[supply]++;
      saveRPG();
      playCollectSFX();
      return flash("+1 " + metal[supply]);
    }
    if (recipe < 3 && recipe >= E.done)
      return flash("Clear " + towns[3 + recipe] + " for the plan");
    if (recipe < 3 && owned(recipe + 22)) return flash("Weapon already forged");
    if (recipe === 3 && E.edges.includes(D.weapon))
      return flash("Already tempered");
    if (recipe === 4 && E.mail.includes(D.armour))
      return flash("Already reinforced");
    if (price(recipe).some((v, i) => v > E.ore[i]))
      return flash("Mine deposits with X or buy materials below");
    furnace = { phase: 0, hammer: 0, perfect: true };
    toastEnd = 0;
  }
  const heat = () => 0.5 - 0.5 * Math.cos(furnace.phase);
  const sweet = () => [0.38, 0.72, 0.49][furnace.hammer];
  function hammer() {
    const error = abs(heat() - sweet());
    if (error>0.045) furnace.perfect=false;
    if (error > 0.135) {
      sweep(270, 70, 0.2, 0.28);
      flash("Outside the gold • try again");
      return;
    }
    toastEnd = 0;
    sample("hit", 1.4);
    playNote(420 + 120 * furnace.hammer, 0.15);
    if (++furnace.hammer < 3) {
      furnace.phase = 0;
      return;
    }
    const amounts=price(recipe);
    const rebate=furnace.perfect ? amounts.indexOf(Math.max(...amounts)) : -1;
    amounts.forEach((v, i) => (E.ore[i] -= v-Number(i===rebate)));
    if (recipe < 3) {
      D.stash.push(22 + recipe);
      D.weapon = 22 + recipe;
      focusGear = D.weapon;
    } else if (recipe === 3) E.edges.push(D.weapon);
    else E.mail.push(D.armour);
    furnace = null;
    saveRPG();
    playExitSFX();
    flash(
      rebate>=0 ? craftName(recipe)+" • saved 1 "+metal[rebate] :
      recipe < 3 ? "Equipped • " + craftName(recipe) : "Masterwork complete",
    );
  }
  function paintForge() {
    rect(0, 0, W, H, ink);
    g.drawImage(
      emberScenery,
      0,
      emberScenery.height / 3,
      emberScenery.width,
      emberScenery.height / 3,
      0,
      0,
      W,
      H,
    );
    rect(0, 0, W, H, "#100c22bc");
    panel(6, 6, 468, 35);
    text("BROKK’S FORGE", 83, 28, 13, gold, "center", "Georgia");
    E.ore.forEach((v, i) => {
      emberIcon(3 + i, 161 + 70 * i, 10, 25);
      text(v, 204 + 70 * i, 27, 11);
    });
    text(D.coin + " g", 430, 27, 11, gold);
    if (furnace) {
      panel(36, 55, 408, 171);
      sprite(emberAtlas, 14, 240, 143, 68);
      text(
        ["HEAT", "STRIKE", "QUENCH"][furnace.hammer] +
          " • " +
          craftName(recipe),
        240,
        78,
        12,
        gold,
      );
      rect(67, 151, 346, 17, ink);
      rect(70, 154, 340, 11, "#983727");
      rect(70 + 340 * (sweet() - 0.135), 154, 340 * 0.27, 11, gold);
      rect(70+340*(sweet()-.045),154,340*.09,11,cyan);
      text(furnace.perfect?"Three cyan strikes save one material":"Gold still counts • no cost for misses",240,181,9,cyan);
      rect(68 + heat() * 340, 148, 4, 23, white);
      text(
        clock < toastEnd ? toast : "ENTER / TAP when the marker crosses gold",
        240,
        197,
        11,
        white,
      );
    } else {
      panel(6, 46, 199, 173);
      panel(210, 46, 264, 173);
      for (let j = 0; j < 6; j++) {
        let y = 51 + 27 * j;
        if (j === recipe) rect(11, y, 189, 25, "#71402f");
        if (j < 3) emberIcon(j, 13, y, 25);
        else if (j < 5) gearIcon(j === 3 ? D.weapon : D.armour, 13, y, 25);
        else emberIcon(supply + 3, 13, y, 25);
        text(craftName(j), 43, y + 17, 10, j === recipe ? gold : white, "left");
        if (j < 3 && owned(22 + j)) text("✓", 188, y + 17, 11, cyan);
      }
      if (recipe < 3) emberIcon(recipe, 222, 54, 63);
      else if (recipe === 5) emberIcon(supply + 3, 222, 54, 63);
      else gearIcon(recipe === 3 ? D.weapon : D.armour, 222, 54, 63);
      text(
        recipe === 5
          ? metal[supply]
          : recipe < 3
            ? craftName(recipe)
            : goods[recipe === 3 ? D.weapon : D.armour][0],
        293,
        79,
        12,
        gold,
        "left",
      );
      text(
        recipe === 5
          ? swap ? "3 × "+metal[donor()] : "12 gold"
          : recipe < 3 && recipe >= E.done
            ? "Plan locked"
            : "BLACKSMITHING",
        293,
        99,
        10,
        cyan,
        "left",
      );
      printLines(
        recipe < 3
          ? recipe >= E.done
            ? "Plan from " + towns[recipe + 3]
            : designs[recipe][1]
          : [
              "+1 attack damage on this weapon.",
              "+1 maximum heart in this armour.",
              "← → Choose output. Enter confirms. X / tap here to switch.",
            ][recipe - 3],
        225,
        136,
        233,
        10,
      );
      if (recipe !== 5)
        price(recipe).forEach((v, i) => {
          emberIcon(i + 3, 222 + i * 81, 169, 31);
          text(
            E.ore[i] + "/" + v,
            255 + i * 81,
            190,
            9,
            v > E.ore[i] ? "#ff9982" : cyan,
            "left",
          );
        });
      else text("◀    " + metal[supply] + "    ▶", 340, 193, 12, gold);
      if(recipe===5)text(swap?"EXCHANGE   •   3 for 1":"PURCHASE   •   12 gold",340,161,10,cyan);
      if(recipe<5){
        const deficit=price(recipe).reduce((sum,n,k)=>sum+Math.max(0,n-E.ore[k]),0);
        const done = recipe<3?owned(22+recipe):recipe===3?E.edges.includes(D.weapon):E.mail.includes(D.armour);
        text(done?"COMPLETE":recipe<3&&recipe>=E.done?"PLAN REQUIRED":"Held / need   •   "+(deficit?deficit*12+" g shortfall":"READY"),342,211,9,gold);
      }
      text(
        clock < toastEnd ? toast : "↑ ↓ Select   •   ENTER / tap twice to work",
        240,
        235,
        10,
        white,
      );
    }
    text(
      "ESC / TAP HERE • " + (furnace ? "Cancel without cost" : "Back to map"),
      240,
      256,
      10,
      cyan,
    );
  }
  function emberKeys(ok, h, v, dt) {
    if (state === "east") {
      flightX += clamp(east - flightX, -dt * 2, dt * 2);
      if (hit("pause") || hit("east")) continent();
      else if (hit("smith")) forgeOpen();
      else if (h || v) chooseEast(east + (h || v));
      else if (ok) visitEast();
      return true;
    }
    if (state === "forge") {
      if (hit("pause") || hit("smith")) {
        if (furnace) furnace = null;
        else state = "east";
      } else if (furnace) {
        furnace.phase += dt * 2.7;
        if (ok) hammer();
      } else if (v) {
        recipe = (recipe + v + 6) % 6;
        toastEnd = 0;
      } else if(recipe===5 && hit("sword")) {swap=!swap;toastEnd=0;}
      else if (h && recipe === 5) supply = (supply + h + 3) % 3;
      else if (ok) forgeStart();
      return true;
    }
    if (state === "mechanism") {
      if (hit("pause")) state = "play";
      else if (h) task.slot = (task.slot + 3 + h) % 3;
      else if (ok || v) turnDial(task.slot);
      return true;
    }
    if (hit("east") && ["map", "continent"].includes(state)) {
      eastMap();
      return true;
    }
    return false;
  }
  function emberTap(x, y) {
    if (state === "east") {
      if (y < 32) {
        if (x < 160) continent();
        else if (x < 320) sheet();
        else forgeOpen();
      } else if (y >= 201) visitEast();
      else {
        let i = x < 168 ? 0 : x < 316 ? 1 : 2;
        if (i === east) visitEast();
        else chooseEast(i);
      }
      return true;
    }
    if (state === "forge") {
      if (y > 242) {
        if (furnace) furnace = null;
        else state = "east";
      } else if (furnace) hammer();
      else if (x < 209 && y >= 50 && y < 213) {
        let i = clamp(Math.floor((y - 51) / 27), 0, 5);
        if (i === recipe) forgeStart();
        else {
          recipe = i;
          toastEnd = 0;
        }
      } else if (recipe === 5 && y>=116 && y<=166){swap=!swap;toastEnd=0;}
      else if (recipe === 5 && y > 166 && y<212)
        supply = (supply + (x < 340 ? 2 : 1)) % 3;
      else if (y > 45) forgeStart();
      return true;
    }
    if (state === "mechanism") {
      if (y > 228) state = "play";
      else turnDial(clamp(Math.floor((x - 63) / 118), 0, 2));
      return true;
    }
    if (state === "continent" && x < 140 && y > 28 && y < 53) {
      eastMap();
      return true;
    }
    if (state === "map" && x < 147 && y > 28 && y < 51) {
      eastMap();
      return true;
    }
    return false;
  }
  function emberButton() {
    panel(7, 30, 129, 19);
    text("G • EMBERLANDS", 71, 43, 10, "#ffb571");
  }
  function emberStage(n, { slab, shaft, ledge, sign, mob, trail, item, trap }) {
    const j = n - 3;
    const floors = [
        [
          [8, 52],
          [4, 30, 48],
          [10, 54],
          [5, 26, 46],
          [9, 52],
          [17, 37, 55],
          [6, 31],
          [],
        ],
        [
          [6, 29, 48],
          [16, 42],
          [4, 24, 46],
          [12, 39],
          [7, 31, 49],
          [18, 44],
          [6, 24, 41],
          [13, 34],
          [],
        ],
        [
          [12, 37],
          [5, 22, 43],
          [16, 35],
          [7, 29, 42],
          [14, 36],
          [4, 22, 40],
          [12, 32],
          [7, 26, 43],
          [17, 38],
          [],
        ],
      ][j],
      width = [60, 54, 48][j],
      y = (r) => 9 + 8 * r,
      end = floors.length - 1,
      up = j === 1;
    worldW = width * T;
    worldH = (y(end) + 3) * T;

    found = 0;
    doors = [];
    beacons = [];
    caches = [];
    pits = [];
    rollers = [];
    veins = [];
    ride = task = null;
    spawn = point(3, y(up ? end : 0));
    gate = point(width - 3, y(up ? 0 : end));
    let at = ([x, r]) => point(x, y(r));
    const nodes = [
      [
        [6, 0],
        [50, 2],
        [7, 4],
      ],
      [
        [9, 7],
        [43, 4],
        [11, 1],
      ],
      [
        [41, 1],
        [6, 5],
        [37, 8],
      ],
    ][j];
    devices = nodes.map((a, i) => ({
      ...at(a),
      index: i,
      on: false,
      dir: j === 0 && i === 1 ? -1 : 1,
    }));
    const blocks = [
      [
        [14, 1],
        [37, 1],
        [10, 3],
        [32, 3],
        [21, 5],
        [44, 5],
        [14, 6],
        [41, 6],
        [26, 7],
      ],
      [
        [18, 8],
        [37, 8],
        [27, 7],
        [32, 6],
        [10, 5],
        [36, 5],
        [20, 4],
        [29, 3],
        [34, 2],
        [29, 1],
        [17, 0],
      ],
      [
        [19, 0],
        [8, 1],
        [29, 1],
        [24, 2],
        [14, 3],
        [33, 3],
        [24, 4],
        [12, 5],
        [30, 5],
        [18, 6],
        [19, 7],
        [30, 8],
        [22, 9],
      ],
    ][j];
    for (let [r, holes] of floors.entries()) {
      let start = 0,
        h = y(r);
      for (let x of holes) {
        slab(start, h, x - 1 - start);
        shaft(x, h, h + 8);
        start = x + 1;
      }
      slab(start, h, width - start, r === end ? 3 : 1);
      const rail = j === 0 && r <= 4 && r % 2 === 0;
      if (!rail) {
        for (let x = 6 + (r % 3) * 2; x < width - 3; x += 10) {
          if (
            [
              ...holes,
              ...(floors[r - 1] || []),
              ...nodes.filter((a) => a[1] === r).map((a) => a[0]),
            ].some((a) => abs(a - x) < 4)
          )
            continue;
          ledge(x - 2, h - 4, 4, r % 3 === 1 ? 1 : 0, r % 3 === 0 ? 1 : 0);
          trail(x - 1, h - 4, 3);
        }
        for (let x = 10 + (r % 2) * 4; x < width - 3; x += 13) {
          if (
            (h === gate.y / T && x > width - 16) ||
            blocks.some(([a, b]) => b === r && abs(a - x) < 4) ||
            nodes.some(([a, b]) => b === r && abs(a - x) < 4)
          )
            continue;
          mob(
            [
              [0, 2, 6],
              [5, 1, 2],
              [2, 4, 7],
            ][j][(x + r) % 3],
            x,
            h,
            x - 3,
            x + 3,
          );
        }
      }
      let vx = r % 2 ? width - 2 : 2;
      if (r > 0 && r < end) {
        const key=n+"-"+r;
        veins.push({ ...point(vx,h),kind:(r+j)%3,key,mined:D.minedDay[key]===civic.day });
      }
      if (r % 2 === 0 && r !== end) item(width - 4, h, "heart");
    }
    for (let [x, r] of blocks) {
      slab(x, y(r) - 2, 2, 2);
      trail(x, y(r) - 2, 2);
    }
    for (let [x, r] of [
      [
        [22, 1],
        [41, 3],
        [26, 5],
        [20, 6],
      ],
      [
        [25, 8],
        [29, 5],
        [17, 3],
        [21, 2],
      ],
      [
        [25, 0],
        [33, 4],
        [23, 6],
        [14, 7],
      ],
    ][j])
      trap(x, y(r), 1);
    if (j === 1)
      pits = [
        [15, 7],
        [33, 4],
        [18, 1],
      ].map(([x, r], i) => ({ ...point(x, y(r)), index: i }));
    if (j === 2)
      rollers = [
        [26, 1],
        [19, 3],
        [26, 5],
        [9, 6],
        [22, 8],
      ].map(at);
    for (let [x, r] of [
      [
        [55, 1],
        [3, 5],
      ],
      [
        [51, 5],
        [3, 2],
      ],
      [
        [2, 4],
        [45, 7],
      ],
    ][j]) {
      if (!D.chests.includes(n + "-" + x)) item(x, y(r), "secret");
    }
    beacons = [
      [
        [45, 1],
        [20, 3],
        [42, 5],
        [34, 7],
      ],
      [
        [32, 7],
        [13, 5],
        [26, 3],
        [26, 0],
      ],
      [
        [33, 2],
        [18, 4],
        [36, 6],
        [27, 9],
      ],
    ][j].map(at);
    doors = [
      [
        [4, 0],
        [39, 5],
      ],
      [
        [7, 8],
        [42, 3],
      ],
      [
        [6, 0],
        [24, 7],
      ],
    ][j].map(at);
    doors[0].seen = true;
    sign(
      3,
      y(up ? end : 0),
      [
        "↑ Board the cart • jump red • duck yellow",
        "↑ Climb to coolant shrines • Tab for map",
        "Wind any lock • jump the saws",
      ][j],
    );
    mob([0, 5, 3][j], width - 6, gate.y / T, width - 13, width - 2);
    guardian = foes.pop();
    const hp = [16, 20, 25][j];
    Object.assign(guardian, {
      boss: true,
      active: false,
      hp,
      max: hp,
      h: 48,
      w: 52,
    });
    spawnPlayer();
  }
  function eastObjective(a) {
    if (a.on) return tell("Station restored");
    if (region === 3) {
      const lengths = [41, 38, 42],
        cuts = [
          [8, 20, 33],
          [7, 16, 26, 34],
          [7, 14, 22, 30, 38],
        ][a.index];
      ride = {
        a,
        distance: 0,
        lift: 0,
        vy: 0,
        duck: false,
        length: lengths[a.index] * T,
        obstacles: cuts.map((v, i) => ({
          at: v * T,
          low: (i + a.index) % 2 === 0,
        })),
      };
      Object.assign(p, {
        x: a.x,
        y: a.y - 12,
        u: 0,
        v: 0,
        d: a.dir,
        rope: null,
        ground: null,
        dive: false,
        cut: 0,
      });
      battle.dash = 0;
      notice = 0;
      shots = [];
      playCheckpointSFX();
    } else {
      task = {
        a,
        slot: 0,
        turns: [0, 0, 0],
        target: (region === 4
          ? [
              [1, 1, 0],
              [1, 2, 1],
              [2, 0, 1],
            ]
          : [
              [1, 2, 1],
              [2, 1, 3],
              [1, 3, 2],
            ])[a.index],
      };
      state = "mechanism";
      silence();
    }
  }
  function restoreStation(a) {
    a.on = true;
    p.runes++;
    state = "play";
    fieldPay("stations",15,6,devices.length);
    playCheckpointSFX();
    burst(p.x, p.y - 22, gold, 20);
    tell(
      taskMet()
        ? "Route restored • follow the gold"
        : ["Wagon delivered", "Lava cooled", "Drive engaged"][region - 3] +
            " • " +
            goalName(),
    );
  }
  function railTick(dt) {
    const r = ride,
      a = r.a;
    if (hit("pause")) {
      state = "pause";
      return;
    }
    if ((hit("jump") || hit("vault") || hit("up")) && !r.lift) r.vy = 315;
    r.lift = Math.max(0, r.lift + r.vy * dt);
    r.vy -= 1120 * dt;
    r.duck = held("down") && !r.lift;
    const speed =
      (held("left") && a.dir > 0) || (held("right") && a.dir < 0)
        ? 116
        : 202 + a.index * 17;
    r.distance += dt * speed;
    p.x = a.x + r.distance * a.dir;
    p.y = a.y - 12 - r.lift;
    p.d = a.dir;
    pip.x = p.x - a.dir * 34;
    pip.y = p.y - 48;
    cam.x = clamp(p.x - 240 + a.dir * 104, westEdge(), worldW - W);
    cam.y = clamp(a.y - 178, 0, worldH - H);
    if (
      Math.floor(r.distance / 50) !== Math.floor((r.distance - speed * dt) / 50)
    )
      sweep(125, 47, 0.066, 0.16);
    for (let o of r.obstacles)
      if (!o.done && r.distance >= o.at) {
        if (o.low ? r.lift < 19 : !r.duck) {
          ride = null;
          Object.assign(p, { x: a.x, y: a.y, inv: 1 });
          cam.x = clamp(p.x - 240, westEdge(), worldW - W);
          playHurtSFX();
          tell(
            o.low
              ? "Jump red barriers • ↑ retry"
              : "Hold ↓ for yellow beams • ↑ retry",
          );
          return;
        }
        o.done = true;
        playNote(540, 0.08);
      }
    if (r.distance >= r.length) {
      ride = null;
      p.y = a.y;
      p.inv = 1;
      restoreStation(a);
    }
  }
  function turnDial(i) {
    const t = task;
    t.slot = i;
    const mod = region === 4 ? 3 : 4;
    t.turns[i] = (t.turns[i] + 1) % mod;
    if (region === 4 && i < 2) t.turns[i + 1] = (t.turns[i + 1] + 1) % 3;
    if (region === 5 && i > 0) t.turns[i - 1] = (t.turns[i - 1] + 3) % 4;
    playNote(280 + 120 * i, 0.1);
    if (t.turns.every((a, j) => a === t.target[j])) {
      restoreStation(t.a);
      task = null;
      p.inv = 1;
    }
  }
  function paintDials() {
    scene();
    rect(0, 0, W, H, "#100923b9");
    panel(19, 17, 442, 238);
    const lava = region === 4;
    text(lava ? "THE COOLANT MANIFOLD" : "THE ESCAPEMENT", 240, 42, 15, gold);
    text(
      lava
        ? "Raise a valve and its right neighbour. After 2 comes 0."
        : "Turn a cog forward. Its left neighbour turns backwards.",
      240,
      63,
      10,
    );
    text(
      lava
        ? "Work from left to right."
        : "Work from right to left. After 3 comes 0.",
      240,
      78,
      10,
      cyan,
    );
    for (let i = 0; i < 3; i++) {
      let x = 122 + i * 118,
        n = task.turns[i],
        col = n === task.target[i] ? cyan : gold;
      if (i === task.slot) panel(x - 49, 87, 98, 113);
      text("GOAL " + task.target[i], x, 104, 10, col);
      if (lava) {
        rect(x - 12, 113, 24, 58, ink);
        rect(x - 10, 114, 20, 55, "#794031");
        rect(x - 10, 169 - 18 * n, 20, 18 * n, cyan);
        for (let k = 0; k < 3; k++) rect(x + 10, 167 - 18 * k, 7, 2, white);
      } else {
        g.save();
        g.translate(x, 140);
        g.rotate((n * Math.PI) / 2);
        sprite(emberAtlas, 15, 0, 29, 58);
        gem(0, -20, 5, col);
        g.restore();
      }
      text("◆  " + n + "  ◆", x, 190, 12, col);
    }
    text("◀ ▶ Select     ENTER / TAP • Turn", 240, 220, 10, cyan);
    text("ESC / TAP HERE TO LEAVE", 240, 243, 9);
  }
  function eastTick() {
    for (let a of veins)
      if (!a.mined && abs(p.x - a.x) < 44 && abs(p.y - a.y) < 30 && p.cut > 0) {
        a.mined = true;
        D.minedDay[a.key]=civic.day;
        E.ore[a.kind] += 2;
        saveRPG();
        tell("+2 " + metal[a.kind]);
        burst(a.x, a.y - 10, gold, 12, true);
        sample("hit", 0.67);
      }
    for (let pit of pits)
      if (
        !devices[pit.index].on &&
        p.x > pit.x &&
        p.x < pit.x + 4 * T &&
        abs(p.y - pit.y) < lavaHeight(pit)
      )
        hurt();
    for (let a of rollers)
      if (abs(p.x - sawX(a)) < 20 && abs(p.y - a.y) < 27) hurt();
    if (state !== "play") return;
    if (
      !guardian.active &&
      taskMet() &&
      p.ground &&
      abs(p.y - gate.y) < 25 &&
      abs(p.x - gate.x) < 248
    ) {
      guardian.active = true;
      foes.push(guardian);
      shots = [];
      conversation(
        10 + region - 3,
        bosses[region],
        taunts[region - 3],
        () => {
          state = "play";
          p.inv = 1;
        },
        "Fight",
      );
    }
  }
  const lavaHeight = (a) => 16 + 12 * (1 + Math.sin(time * 2 + a.index)),
    sawX = (a) => a.x + Math.sin(time * 2.5 + a.x) * 48;
  function eastProps() {
    if (region === 3)
      for (let a of devices) {
        let r = ride?.a === a ? ride : null,
          len = [41, 38, 42][a.index] * T,
          dir = a.dir;
        let left = Math.min(a.x, a.x + dir * len);
        if (a.y < cam.y - 20 || a.y > cam.y + H + 100) continue;
        rect(left, a.y - 6, len, 5, "#171529");
        rect(left, a.y - 6, len, 2, "#caa38b");
        for (let x = left; x < left + len; x += 18)
          rect(x, a.y - 7, 5, 7, "#604342");
        if (r)
          for (let o of r.obstacles) {
            let x = a.x + dir * o.at,
              y = a.y - (o.low ? 23 : 74);
            rect(x - 10, y, 20, o.low ? 23 : 44, o.low ? "#f23129" : "#ffd742");
            for (let j = 0; j < (o.low ? 3 : 5); j++)
              rect(x - 10, y + j * 9, 20, 4, ink);
            text(o.low ? "JUMP" : "DUCK", x, y - 7, 10, white);
          }
        sprite(
          emberAtlas,
          12,
          r ? p.x : a.x + (a.on ? dir * len : 0),
          a.y - (r ? r.lift : 0),
          43,
          dir,
        );
      }
    for (let a of pits) {
      const cold = devices[a.index].on,
        h = cold ? 5 : lavaHeight(a);
      rect(a.x, a.y - h, 96, h + 4, cold ? "#247997" : "#cb3216");
      for (let i = 0; i < 96; i += 4)
        rect(
          a.x + i,
          a.y - h + (cold ? 0 : Math.sin(clock * 7 + i) * 3),
          4,
          5,
          cold ? cyan : gold,
        );
    }
    for (let a of rollers) {
      wire(a.x - 48, a.y - 12, a.x + 48, a.y - 12, ink, 5);
      g.save();
      g.translate(sawX(a), a.y - 14);
      g.rotate(clock * 6);
      sprite(emberAtlas, 15, 0, 18, 36);
      g.restore();
    }
    for (let a of veins)
      if (
        !a.mined &&
        abs(a.x - cam.x - 240) < 270 &&
        abs(a.y - cam.y - 135) < 170
      ) {
        emberIcon(a.kind + 3, a.x - 15, a.y - 30, 30);
        sparkle(a.x + 6, a.y - 21, 2.5 + 1.5 * Math.sin(clock * 4), white);
      }
    for (let a of devices) {
      if (region !== 3)
        sprite(emberAtlas, region === 4 ? 13 : 15, a.x, a.y, 52);
    }
  }
  function eastChart(scale) {
    g.save();
    g.translate(38 - westEdge() * scale, 24);
    for (let a of devices)
      gem(a.x * scale, a.y * scale - 4, 5, a.on ? cyan : gold);
    for (let a of veins)
      if (!a.mined) gem(a.x * scale, a.y * scale - 4, 3, "#ff80af");
    g.restore();
    text(bosses[region], 256, 50, 14, gold, "left");
    printLines(instructions[region - 3], 256, 72, 202, 10);
    text(goalName(), 256, 134, 10, gold, "left");
    text("X • Ore returns after a clear", 256, 152, 10, "#ff80af", "left");
    E.ore.forEach((v, i) => {
      emberIcon(i + 3, 254 + i * 65, 166, 28);
      text(v, 296 + i * 65, 184, 10);
    });
    text("TAB / TAP TO RETURN", 240, 253, 10, cyan);
  }

  // The Drowned Choir. Inventory IDs 25–27 stay separate from Brokk's recipes.
  const sea = D.sea,
    treasures = [
      ["Undertow", "Trident hits launch two splitting waves."],
      ["Pearlguard", "+2 hearts and twice the air supply."],
      ["Siren’s Eye", "Half current drift and +5 spirit per hit."],
    ];
  const orders = [
    "Hunt Hullbreaker. Pumps reverse currents if needed.",
    "Free the deepest choir. Watch the notes light up.",
    "Extinguish two lures. Beware the amber lanterns.",
  ];
  const diveLines = [
    "The bell came back with a child’s mitten in it. Still warm. Pip, if I tug the rope twice, haul us up. If I tug three times… bring a bigger sword.",
    "Pip, those pipes are singing the names from your ledger. I can hear a second voice underneath. It’s teaching the children how to answer.",
    "Three little lights ahead. Each one blinks when I say a name. The beast is using the prisoners as bait. Let’s give it something else to chew on.",
  ];
  const replies = [
    "My divers cut that rope to keep you safe. Now you’ll have to go through me. Watch for his charge across the hull.",
    "I sang the children to sleep. If they wake, so will the mouth beneath us. Slip between her rings of sound.",
    "Your mother followed the lights too, Alice. Would you like to hear her voice? Dodge the golden volleys.",
  ];
  const returns = [
    "Under the crab’s shell Alice finds a knotted rope. Two tugs. She pulls back twice. Far below, someone answers.",
    "The last chord fades. A girl’s voice comes through the pipe. “When you reach the bottom, shut your eyes. It knows who you miss.”",
    "Alice cuts the nets. One by one, little hands close around the rope. Pip counts every name home. There’s one left in the ledger, in Alice’s own handwriting. Mother.",
  ];
  let seaMap,
    seaBG,
    seaAtlas,
    dive = 0,
    seaChat = false,
    streams = [],
    vents = [],
    mines = [],
    lock = null;
  const airMax = () => (D.armour === 26 ? 60 : 30) + 15 * Number(charter(3, 0));
  function soundings() {
    if (state === "map") backStage = stage;
    region = -1;
    stage = backStage;
    ride = task = chamber = lock = null;
    state = "sea";
    silence();
    toastEnd = 0;
    if (!sea.story)
      conversation(
        9,
        "Pip • Two tugs",
        "That brass bell from Ironheart? It’s knocking. Two taps, then silence. That’s the signal to haul somebody up. Alice… the bell is empty.",
        () => {
          sea.story = true;
          saveRPG();
          state = "sea";
        },
        "Lower the bell",
      );
  }
  function diveFromBell() {
    if (dive > sea.done) return flash("Clear " + towns[dive + 5] + " first");
    conversation(
      20,
      "Alice • " + towns[6 + dive],
      diveLines[dive],
      () => level(3, dive + 6),
      "Dive",
    );
  }
  function surfaceBell() {
    let j = region - 6,
      first = sea.done === j;
    if (first) {
      sea.done++;
      D.stash.push(j + 25);
      earn(125, 70);
    }
    playExitSFX();
    conversation(
      9,
      first ? "Legendary • " + treasures[j][0] : towns[region],
      returns[j],
      () => {
        soundings();
        if (first) flash("I • Gear to equip " + treasures[j][0]);
      },
      "Surface",
    );
  }
  function bellButton() {
    panel(343, 30, 130, 19);
    text("N • DIVING BELL", 408, 43, 10, cyan);
  }
  function drawSea() {
    g.drawImage(seaMap, 0, 0, W, H);
    for (let j = 0; j < 55; j++)
      rect(
        (j * 73 + Math.sin(clock + j) * 4 + W) % W,
        207 - ((j * 23 + clock * (8 + (j % 11))) % 207),
        2,
        2,
        "#bdfbff9a",
      );
    [
      [89, 107],
      [239, 136],
      [392, 164],
    ].forEach(([x, y], i) => {
      if (dive === i) {
        wire(x, 0, x, y - 35, gold, 1);
        sprite(seaAtlas, 15, x, y + Math.sin(clock * 2) * 3, 55);
      }
      panel(x - 52, y, 104, 18);
      text(
        ["WRECK", "CHOIR", "TRENCH"][i],
        x,
        y + 12,
        10,
        dive === i ? gold : i > sea.done ? "#9692a5" : cyan,
      );
    });
    ["G • EMBERLANDS", "I • ALICE", "ESC • HOME"].forEach((s, i) => {
      panel(6 + i * 158, 5, 151, 21);
      text(s, 81 + i * 158, 19, 10, white);
    });
    panel(6, 201, 468, 64);
    sprite(seaAtlas, 12 + dive, 38, 260, 55);
    text(towns[dive + 6], 72, 218, 14, gold, "left", "Georgia");
    text(
      dive < sea.done ? "RESCUED" : dive === sea.done ? "OPEN" : "LOCKED",
      457,
      218,
      10,
      cyan,
      "right",
    );
    text(orders[dive], 72, 235, 10, white, "left");
    text(
      clock < toastEnd
        ? toast
        : "◀ ▶ Travel     ENTER / TAP • Dive     " + treasures[dive][0],
      253,
      255,
      10,
      cyan,
    );
  }
  function seaKeys(ok, h, v, dt) {
    if (hit("depth") && ["map", "continent", "east"].includes(state)) {
      soundings();
      return true;
    }
    if (state === "sea") {
      if (hit("pause") || hit("depth")) overworld();
      else if (hit("east")) eastMap();
      else if (h || v) {
        dive = clamp(dive + (h || v), 0, 2);
        toastEnd = 0;
        playNote(520, 0.1);
      } else if (ok) diveFromBell();
      return true;
    }
    if (state !== "lock") return false;
    if (hit("pause")) {
      state = "play";
      lock = null;
      return true;
    }
    let a = lock;
    if (a.listen > 0) {
      a.listen -= dt;
      let n = Math.floor((a.song.length * 0.65 - a.listen) / 0.65);
      if (n < a.song.length && n !== a.note) {
        a.note = n;
        chime(a.song[n]);
      }
    } else if (h || v)
      a.cursor =
        (a.cursor + h + (region === 7 ? v : v * 3) + a.cells.length) %
        a.cells.length;
    else if (ok) operate(a.cursor);
    else if (hit("sword")) startLock(a.device);
    return true;
  }
  function seaTap(x, y) {
    if (
      ["map", "continent", "east"].includes(state) &&
      x >= 343 &&
      y >= 30 &&
      y <= 49
    ) {
      soundings();
      return true;
    }
    if (state === "sea") {
      let i = clamp(Math.floor(x / 160), 0, 2);
      if (y < 32) {
        if (!i) eastMap();
        else if (i === 1) sheet();
        else overworld();
      } else if (y >= 200 || i === dive) diveFromBell();
      else {
        dive = i;
        toastEnd = 0;
      }
      return true;
    }
    if (state !== "lock") return false;
    if (y > 226) {
      if (x < 240) startLock(lock.device);
      else {
        state = "play";
        lock = null;
      }
    } else if (!(lock.listen > 0)) {
      if (region === 7) {
        if (y > 80 && y < 180 && x > 90 && x < 390)
          operate(Math.floor((x - 90) / 100));
      } else if (x >= 177 && x < 303 && y >= 73 && y < 199)
        operate(Math.floor((x - 177) / 42) + 3 * Math.floor((y - 73) / 42));
    }
    return true;
  }
  const chime = (i) => playNote([330, 440, 554][i], 0.34, "sine", 0.23);
  function flipReef(c, i) {
    for (let j = 0; j < 9; j++)
      if (
        abs((j % 3) - (i % 3)) + abs(Math.floor(j / 3) - Math.floor(i / 3)) <=
        1
      )
        c[j] ^= 1;
  }
  function startLock(device) {
    state = "lock";
    silence();
    let i = device.index;
    lock = { device, cursor: 0, cells: Array(9).fill(0), listen: 0 };
    if (region === 6) {
      // Bit masks clockwise from north. Each network has a complete west-east path.
      lock.cells = [
        [12, 6, 12, 3, 9, 5, 6, 10, 3],
        [10, 10, 12, 9, 6, 9, 10, 3, 10],
        [12, 6, 12, 5, 5, 5, 3, 9, 3],
      ][i].map((m, j) => rotatePipe(m, (j * 5 + 1 + i) % 4));
    } else if (region === 7) {
      let song = [
        [0, 2, 1],
        [1, 0, 1, 2],
        [2, 1, 0, 2, 0],
      ][i];
      Object.assign(lock, {
        cells: [0, 1, 2],
        song,
        listen: song.length * 0.65,
        note: -1,
        step: 0,
      });
    } else
      for (let j of [
        [0, 4],
        [1, 5, 6],
        [0, 2, 4, 7],
      ][i])
        flipReef(lock.cells, j);
  }
  function rotatePipe(m, n = 1) {
    return ((m << n) | (m >> (4 - n))) & 15;
  }
  function flood(c) {
    let seen = new Set(c[0] & 8 ? [0] : []);
    for (let i of seen)
      for (let [d, k] of [-3, 1, 3, -1].entries()) {
        if ((d === 1 && i % 3 === 2) || (d === 3 && i % 3 === 0)) continue;
        if (c[i] & (1 << d) && c[i + k] & (1 << ((d + 2) % 4))) seen.add(i + k);
      }
    return seen;
  }
  function operate(i) {
    const a = lock,
      c = a.cells;
    a.cursor = i;
    let solved;
    if (region === 6) {
      c[i] = rotatePipe(c[i]);
      solved = flood(c).has(8) && c[8] & 2;
    }
    if (region === 7) {
      chime(i);
      if (a.song[a.step] !== i) {
        startLock(a.device);
        return;
      }
      solved = ++a.step === a.song.length;
    }
    if (region === 8) {
      flipReef(c, i);
      solved = !c.some(Boolean);
    }
    if (region !== 7) playNote(240 + i * 35, 0.09);
    if (!solved) return;
    a.device.on = true;
    p.runes++;
    p.air = airMax();
    p.inv = 1.5;
    state = "play";
    lock = null;
    fieldPay("locks",18,9,devices.length);
    playCheckpointSFX();
    burst(p.x, p.y - 16, cyan, 18);
    tell(
      taskMet()
        ? "Follow the gold to the guardian"
        : ["Flow reversed", "Choir freed", "Lure silenced"][region - 6] +
            " • " +
            goalName(),
    );
  }
  function drawLock() {
    scene();
    rect(0, 0, W, H, "#010923ba");
    panel(21, 10, 438, 248);
    let a = lock,
      c = a.cells,
      j = region - 6;
    text(
      ["BILGE PUMP", "ECHO SHELLS", "FALSE STARS"][j] +
        "   " +
        (a.device.index + 1) +
        " / 3",
      240,
      34,
      15,
      gold,
    );
    text(
      [
        "Connect the inlet to the outlet. Turn one pipe at a time.",
        a.listen > 0
          ? "Listen and watch the order of the shells."
          : "Repeat the call. A wrong note replays it.",
        "Darken every lure. Each flips its four neighbours too.",
      ][j],
      240,
      56,
      10,
    );
    if (j === 1) {
      for (let k = 0; k < 3; k++) {
        let x = 140 + 100 * k,
          lit = a.listen > 0 && a.song[a.note] === k;
        panel(x - 40, 89, 80, 75);
        if (lit) rect(x - 37, 92, 74, 69, "#147393");
        gem(x, 116, lit ? 18 : 12, lit ? white : [cyan, gold, "#ff80b9"][k]);
        text(
          ["LOW", "MID", "HIGH"][k],
          x,
          151,
          11,
          a.cursor === k ? gold : white,
        );
        if (a.cursor === k) rect(x - 35, 166, 70, 3, gold);
      }
      text(
        a.listen > 0
          ? "LISTEN"
          : "YOUR TURN    " + a.step + " / " + a.song.length,
        240,
        195,
        11,
        cyan,
      );
    } else {
      const wet = flood(c);
      if (!j) {
        text("IN ▶", 150, 98, 11, cyan);
        text("▶ OUT", 335, 182, 11, gold);
      }
      c.forEach((v, i) => {
        let x = 198 + (i % 3) * 42,
          y = 94 + Math.floor(i / 3) * 42;
        rect(x - 20, y - 20, 40, 40, i === a.cursor ? gold : "#476984");
        rect(x - 18, y - 18, 36, 36, "#102140");
        if (j) gem(x, y, v ? 12 : 5, v ? gold : "#415178");
        else
          [
            [0, -20],
            [20, 0],
            [0, 20],
            [-20, 0],
          ].forEach(([u, w], d) => {
            if (v & (1 << d))
              wire(x, y, x + u, y + w, wet.has(i) ? cyan : "#95a0b4", 7);
          });
      });
    }
    text(
      "Arrows • select    Enter / tap • " + ["rotate", "sound", "toggle"][j],
      240,
      217,
      10,
      cyan,
    );
    text("X • RESTART", 130, 242, 10);
    text("ESC • LEAVE", 345, 242, 10);
  }
  // Current and oxygen routes. carveReef builds the final collision walls.
  const cuts = [
    [
      [8, 35],
      [5, 24, 40],
      [13, 32],
      [6, 23, 42],
      [14, 37],
      [5, 26],
    ],
    [
      [14, 37],
      [7, 22],
      [11, 28, 41],
      [4, 19, 35],
      [10, 29],
      [16, 39],
    ],
    [
      [6, 21, 40],
      [12, 31],
      [5, 24, 38],
      [10, 34],
      [4, 17, 28],
      [8, 36],
    ],
  ];
  function reefStage(n, { mob, item, trail, sign }) {
    const j = n - 6;
    worldW = 46 * T;
    worldH = 65 * T;
    doors = [];
    beacons = [];
    caches = [];
    found = 0;

    veins = [];
    mines = [];
    streams = [];
    vents = [];
    spawn = point(3, 6);
    gate = point(43, 61);
    const nodes = [
      [
        [18, 1],
        [7, 3],
        [40, 5],
      ],
      [
        [40, 1],
        [6, 3],
        [35, 5],
      ],
      [
        [12, 1],
        [41, 3],
        [6, 5],
      ],
    ][j];
    devices = nodes.map(([x, r], i) => ({
      ...point(x, 6 + r * 9),
      index: i,
      on: false,
    }));

    cuts[j].forEach((holes, r) => {
      let y = 6 + r * 9;
      for (let x of holes) {
        trail(x - 1, y + 3, 3);
      }

      let post = [
        [27, 12, 20, 28, 9, 16],
        [23, 29, 6, 25, 17, 21],
        [14, 24, 18, 14, 36, 22],
      ][j][r];
      let ledgeX = r % 2 ? 31 : 10;
      let air = point(holes[0], y + 2);
      vents.push(air);
      if (r % 2) beacons.push({ ...air });
      vents.push(point(holes.at(-1), y + 1));
      streams.push({
        ...point(r % 2 ? 13 : 15, y - 3),
        w: 16 * T,
        h: 4 * T,
        dx: ((j + r) % 2 ? -1 : 1) * (68 + j * 12),
        dy: 0,
        index: r >> 1,
      });
      streams.push({
        ...point(holes.at(-1) - 2, y + 2),
        w: 4 * T,
        h: 6 * T,
        dx: 0,
        dy: r % 2 ? 80 : -78,
        index: r >> 1,
      });
      const span = r % 2 ? 4 : 3;
      for (let x of [5, 21, 38]) {
        if (
          abs(post - x) < 5 ||
          nodes.some(([u, v]) => v === r && abs(u - x) < 5) ||
          abs(ledgeX - x) < 4
        )
          continue;
        mob(
          [0, 1, 5][(r + j + Math.floor(x / 8)) % 3],
          x,
          y,
          x - span,
          x + span,
        );
      }
      if (r % 2 === 0) {
        let x = [41, 3, 42][r >> 1];
        if (!D.chests.includes(n + "-" + x)) item(x, y - 2, "secret");
        item(3, y + 2, "heart");
      }
      if (j === 2 || r % 2)
        mines.push({ ...point(r % 2 ? 18 : 32, y + 1), index: r >> 1 });
    });
    vents.push(point(23, 60));
    beacons.push(point(23, 60));
    sign(3, 6, "Swim • Space kick • ↑ at seals • bubbles refill air");
    mob([0, 1, 5][j], 36, 61, 25, 43);
    guardian = foes.pop();
    let hp = [17, 22, 26][j];
    Object.assign(guardian, {
      hp,
      max: hp,
      w: 55,
      h: 52,
      active: false,
      boss: true,
    });
    spawnPlayer();
    p.air = airMax();
    p.kick = 0;
    p.ground = null;
  }
  function swim(dt, dx, dy) {
    p.air = Math.min(p.air, airMax()) - dt;
    p.kick = Math.max(0, p.kick - dt);
    if (dx) p.d = dx;
    let len = Math.hypot(dx, dy) || 1,
      speed = 157 * (1 + D.stats[1] * 0.04 + Number(wear(3)) * 0.12);
    if ((hit("jump") || hit("vault")) && !p.kick) {
      p.kick = 0.72;
      p.v = ((dx || (!dy ? p.d : 0)) * 390) / len;
      p.u = (dy * 390) / len;
      burst(p.x, p.y - 12, cyan, 6);
      sweep(190, 460, 0.11, 0.11);
    }
    if (p.kick < 0.55 && battle.dash <= 0) {
      p.v += ((dx * speed) / len - p.v) * dt * 10;
      p.u += ((dy * speed) / len - p.u) * dt * 10;
    }
    let u = p.v,
      v = p.u;
    for (let a of streams)
      if (p.x > a.x && p.x < a.x + a.w && p.y > a.y && p.y < a.y + a.h) {
        let k = (devices[a.index].on ? -1 : 1) * (wear(12) ? 0.5 : 1);
        u += k * a.dx;
        v += k * a.dy;
      }
    for (let axis of [0, 1]) {
      if (!axis) p.x = clamp(p.x + u * dt, 10, worldW - 10);
      else p.y += v * dt;
      for (let l of land) {
        if (
          !l.solid ||
          p.x + 9 <= l.x ||
          p.x - 9 >= l.x + l.w ||
          p.y <= l.y ||
          p.y - 30 >= l.y + l.h
        )
          continue;
        if (!axis) {
          p.x = u > 0 ? l.x - 9 : l.x + l.w + 9;
          p.v = 0;
        } else {
          p.y = v > 0 ? l.y : l.y + l.h + 30;
          p.u = 0;
        }
      }
    }
    if (vents.some((a) => abs(p.x - a.x) < 32 && abs(p.y - a.y) < 53))
      p.air = airMax();
    if (p.air <= 0) {
      p.air = airMax();
      hurt(true);
      tell("Out of air • returned to beacon");
    }
  }
  function reefTick() {
    if (region === 7)
      for (let m of mines)
        m.y = (16 + 18 * m.index) * T + Math.sin(time * 2.2 + m.index) * 44;
    if (region === 8)
      for (let m of mines)
        m.x =
          (Math.round(m.y / T) % 2 ? 32 : 18) * T +
          Math.cos(time * 1.6 + m.index) * 60;
    for (let m of mines)
      if (!devices[m.index].on && Math.hypot(p.x - m.x, p.y - m.y) < 28) hurt();
    if (state !== "play") return;
    if (!guardian.active && taskMet() && p.y >= 58 * T && p.x >= 22 * T) {
      guardian.active = true;
      foes.push(guardian);
      shots = [];
      conversation(
        13 + region - 6,
        bosses[region],
        replies[region - 6],
        () => {
          state = "play";
          p.inv = 1.5;
        },
        "Fight",
      );
    }
  }
  function leviathan(e, dt) {
    const j = region - 6;
    e.y += clamp(p.y - e.y, -48 * dt, 48 * dt);
    e.y = clamp(e.y, 58 * T + 16, 63 * T);
    if (e.wind > 0) {
      e.wind -= dt;
      if (e.wind <= 0) {
        if (j !== 1) e.rush = 0.55;
        else e.release = .21;
        if (j > 0)
          for (let k = 0; k < (j === 1 ? 10 : 5); k++) {
            let angle =
              j === 1
                ? (k * Math.PI) / 5 + time
                : Math.atan2(p.y - e.y, p.x - e.x) + (k - 2) * 0.29;
            fire(
              e.x,
              e.y - 18,
              Math.cos(angle) * 135,
              Math.sin(angle) * 135,
              true,
            );
          }
      }
    } else if (e.rush > 0) {
      e.rush -= dt;
      e.x += e.d * 282 * dt;
    } else if (e.cd <= 0) {
      e.d = Math.sign(p.x - e.x) || 1;
      e.wind = 0.62;
      e.cd = j === 2 ? 2.25 : 2.8;
    } else e.x += Math.sign(p.x - e.x) * dt * (j === 1 ? 28 : 47);
  }
  function reefProps() {
    // Tether chains, pipework and luminous fans identify the three depths.
    for (let l of land) {
      if (!l.solid || l.y > cam.y + H + 65 || l.y + l.h < cam.y - 52) continue;
      for (let x = l.x + 19; x < l.x + l.w - 5; x += 67) {
        if (x < cam.x - 30 || x > cam.x + W + 30) continue;
        let seed = (x * 17 + l.y * 3) % 11;
        if (region === 6 && seed < 4) {
          for (let n = 0; n < seed + 3; n++) {
            let y = l.y + l.h + n * 6;
            rect(x - 2, y, 5, 7, "#291d27");
            rect(x - 1, y + 1, 3, 5, "#916046");
            rect(x, y + 2, 1, 3, ink);
          }
        }
        if (region === 7) {
          for (let k = 0; k < 3; k++) {
            let h = 10 + ((seed + k * 7) % 13) * 2;
            rect(x + k * 7, l.y - h, 6, h, "#442660");
            rect(x + k * 7 + 2, l.y - h, 2, h, "#bf89b0");
            rect(x + k * 7 - 1, l.y - h, 8, 3, "#fce4b6");
          }
        } else
          for (let k = -1; k <= 1; k++) {
            let px = x,
              py = l.y;
            for (let z = 1; z < 6 + (seed % 5); z++) {
              let nx =
                x +
                k * z * 1.6 +
                Math.sin(time * 1.8 + x + z * 0.55) * z * 0.55;
              wire(px, py, nx, py - 4, region === 6 ? "#126356" : "#42377a", 3);
              if (z % 2)
                rect(
                  nx - 2,
                  py - 5,
                  5,
                  3,
                  region === 6 ? "#39b789" : "#9364ca",
                );
              px = nx;
              py -= 4;
            }
            rect(px - 1, py, 3, 3, region === 6 ? "#a4e881" : "#ff98c9");
          }
      }
    }
    const inView = (a) =>
      abs(a.x - cam.x - 240) < 300 && abs(a.y - cam.y - 135) < 225;
    for (let a of streams) {
      if (a.y > cam.y + H + 30 || a.y + a.h < cam.y) continue;
      let on = devices[a.index].on,
        d = Math.sign(a.dx || a.dy) * (on ? -1 : 1);
      rect(a.x, a.y, a.w, a.h, on ? "#4ef4d51b" : "#67c2ff24");
      for (let k = 0; k < 17; k++) {
        let x =
            a.x +
            ((((k * 53 + (a.dx ? d * clock * 72 : 0)) % a.w) + a.w) % a.w),
          y =
            a.y +
            ((((k * 23 + (a.dy ? d * clock * 72 : 0)) % a.h) + a.h) % a.h);
        text(
          a.dx ? (d > 0 ? "»" : "«") : d > 0 ? "↓" : "↑",
          x,
          y,
          13,
          on ? "#90ffde" : "#8ddcff",
        );
      }
    }
    g.save();
    for (let a of vents)
      if (inView(a)) {
        for (let k = 0; k < 10; k++) {
          let x = a.x + Math.sin(clock * 2 + k) * 11,
            y = a.y + 14 - ((clock * 40 + k * 11) % 82);
          g.strokeStyle = cyan;
          g.lineWidth = 1;
          g.beginPath();
          g.arc(x, y, 2 + (k % 4), 0, 7);
          g.stroke();
          rect(x - 2, y - 2, 2, 2, white);
        }
        text("AIR", a.x, a.y + 25, 10, cyan);
      }
    g.restore();
    for (let a of mines)
      if (!devices[a.index].on && inView(a)) {
        let r = 14 + Math.sin(clock * 4) * 3;
        for (let j = 0; j < 8; j++)
          wire(
            a.x,
            a.y - 14,
            a.x + r * Math.cos(j * 0.785),
            a.y - 14 + r * Math.sin(j * 0.785),
            gold,
            2,
          );
        gem(a.x, a.y - 14, 10, "#ff5e40");
      }
    for (let a of devices)
      if (inView(a)) {
        sprite(seaAtlas, 15, a.x, a.y + 8, 48);
      }
    for (let k = 0; k < 25; k++)
      rect(
        cam.x + ((k * 89 + Math.sin(k + clock) * 5 + W) % W),
        cam.y + H - ((k * 41 + clock * 19) % H),
        2,
        2,
        "#baf7ff8a",
      );
  }
  function reefChart(scale) {
    for (let a of [...devices, ...vents])
      gem(
        38 + a.x * scale,
        24 + a.y * scale - 3,
        a.on === undefined ? 2 : 5,
        a.on === undefined ? cyan : a.on ? white : gold,
      );
    text(bosses[region], 256, 48, 14, gold, "left");
    printLines(orders[region - 6], 256, 72, 198, 10);
    text(
      progressText() + " • Air " + Math.ceil(p.air) + "s",
      256,
      136,
      11,
      cyan,
      "left",
    );
    printLines(
      "Swim with arrows. Space to kick against the flow. Press up at gold seals. Blue vents refill air.",
      256,
      155,
      195,
      10,
    );
    text("TAB / TAP TO RETURN", 240, 253, 10, cyan);
  }

  // Skill points are derived from level, including levels earned before R7B.
  let icons,
    armourFaces,
    branch = 0,
    node = 0,
    focusGear = 0,
    returnMenu = "map",
    battle;
  // A level's goal is independent of its optional treasures and bonus stations.
  let questArt, spoils, homeland, hallows;
  const seaLevel = () => !inside && region >= 6 && region < 9;
  const ancient = [
    ["Find Tor’s compass in the docks", 8],
    ["Stoke the deep bellows", 5],
    ["Challenge the Frost King", 6],
    ["Sound the horn in the deep well", 4],
  ];
  function questItem(a) {
    return (
      a.k === "rune" && (stage === 3 ? a.y > 40 * T : stage < 2 && a.y > 22 * T)
    );
  }
  function taskMet() {
    if (region >= 9) return kinReady();
    if (region < 0)
      return stage === 2 || loot.some((a) => a.got && questItem(a));
    switch (region) {
      case 0:
        return p.runes >= 1;
      case 1:
        return devices.slice(0, 3).every((a) => a.on);
      case 2:
        return devices[1].on;
      case 3:
        return p.runes >= 2;
      case 4:
        return devices[2].on;
      case 5:
        return p.runes >= 1;
      case 6:
        return true;
      case 7:
        return devices[2].on;
      case 8:
        return p.runes >= 2;
    }
  }
  function goalName() {
    if (region >= 9) return kinGoal();
    if (orchard()) return rootGoal();
    if (region < 0) return ancient[stage][0];
    return [
      "Open any sluice",
      "Seed → Leaf → Crown",
      "Bind the rose star",
      "Deliver any two carts",
      "Cool the top pool",
      "Engage any gear",
      "Hunt Hullbreaker",
      "Free the last choir",
      "Darken any two lures",
    ][region];
  }
  function goalTarget() {
    if (region >= 9) return kinTarget();
    if (taskMet()) return gate;
    if (region < 0) return loot.find(questItem) || gate;
    if (region === 2) return moon ? devices[1] : devices[4];
    if (region === 4 || region === 7) return devices[2];
    return devices.slice(0, 3).find((a) => !a.on) || gate;
  }
  function progressText() {
    if (chamber) return "TRIAL";
    if (claim) return "EXIT";
    if (drop) return "KEY";
    if (guardian.active) return "FIGHT";
    if (taskMet()) return "BOSS";
    if (region >= 9) return ["RESCUE", "ASCEND", "MIRROR"][region - 9];
    if (region < 0) return ["COMPASS", "FORGE", "KING", "HORN"][stage];
    return [
      "GATES",
      "ROOTS",
      "ROSE",
      "CART " + p.runes + "/2",
      "COOL",
      "GEAR",
      "HUNT",
      "CHOIR",
      "LURE " + p.runes + "/2",
    ][region];
  }
  function lootArt(a) {
    if (a.k === "heart") return 1;
    if (a.k === "secret") return 2;
    if (a.k === "rune")
      return questItem(a) ? ancient[stage][1] : [13, 15, 6, 12][stage];
    return region < 0
      ? [11, 0, 9, 7][stage]
      : [10, 7, 0, 8, 11, 5, 9, 11, 9, 7, 0, 14][region];
  }
  function showItem(a) {
    if (abs(a.x - cam.x - 240) > 270 || abs(a.y - cam.y - 135) > 160) return;
    const size =
      a.k === "star"
        ? 20
        : a.k === "heart"
          ? 26
          : a.k === "rune" && questItem(a)
            ? 39
            : 31;
    const y = a.y + Math.sin(time * 3 + a.x) * 1.7;
    if(a.k==="secret" && a.note) heirloom(5,a.x,y,size);
    else if (questItem(a) && stage === 1)
      sprite(questArt, 3, a.x, y + size / 2, size);
    else sprite(spoils, lootArt(a), a.x, y + size / 2, size);
    if (size > 28) sparkle(a.x + 9, y - 9, 3 + 2 * Math.sin(clock * 4), gold);
  }
  const spells = [
    [
      "Kenaz",
      "Ember Spears",
      "#ff9656",
      28,
      2.5,
      "Loose five blazing spears. Pierce enemies and shatter frozen targets.",
    ],
    [
      "Isa",
      "Winter’s Hold",
      cyan,
      38,
      5,
      "Freeze nearby foes into steps and slow guardians. Erase hostile shots.",
    ],
    [
      "Thurisaz",
      "Storm Chain",
      "#cd9dff",
      46,
      4,
      "Call lightning down on up to six foes. Frozen enemies take extra damage.",
    ],
    [
      "Sowilo",
      "Dawn of Wings",
      gold,
      0,
      10,
      "Spend 100 fury to rain spears, heal two hearts and block damage for two seconds.",
    ],
  ];
  let selectedSpell = 0;
  function runeMark(i, x, y, s) {
    const strokes = [
      [
        [1, -1],
        [-1, 0],
        [1, 1],
      ],
      [
        [0, -1],
        [0, 1],
      ],
      [
        [0, 1],
        [0, -1],
        [0, -0.65],
        [0.8, 0],
        [0, 0.65],
      ],
      [
        [0.6, -1],
        [-0.7, 0.25],
        [0.7, -0.25],
        [-0.6, 1],
      ],
    ][i];
    for (let j = 1; j < strokes.length; j++) {
      let [a, b] = strokes[j - 1],
        [c, d] = strokes[j];
      wire(
        x + a * s,
        y + b * s,
        x + c * s,
        y + d * s,
        spells[i][2],
        Math.max(1.6, s / 5),
      );
    }
  }
  function runeCost(i) {
    return Math.round(spells[i][3] * (learned(19) ? 0.7 : 1));
  }
  function openRunes() {
    if (state === "play" && !ride && !chamber) {
      state = "runes";
      toastEnd = 0;
    }
  }
  function spellNotice(msg) {
    if (state === "runes") flash(msg);
    else tell(msg);
  }
  function invoke(i) {
    const b = battle,
      [name, full, col, , delay] = spells[i],
      cost = runeCost(i);
    if (b.cool[i] > 0)
      return spellNotice(name + " • " + Math.ceil(b.cool[i]) + "s");
    if (i === 3 && b.fury < 100)
      return spellNotice(
        "Build fury by fighting • " + Math.floor(b.fury) + "/100",
      );
    if (b.mana < cost) return spellNotice("Need " + cost + " spirit");
    if (state === "runes") state = "play";
    b.mana -= cost;
    b.cool[i] = delay * (hasLegacy(3) ? 0.88 : 1);
    b.glyph = { i, x: p.x, y: p.y - 20, t: 0.58 };
    const power = Number(learned(18)) + Number(D.line.done > i),
      range = learned(16) ? 228 : 175;
    burst(p.x, p.y - 16, col, 16);
    sweep(160 + 140 * i, 1250, 0.3, 0.24);
    const nearby = foes.filter(
      (e) => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < range + 90,
    );
    if (i === 0) {
      const wave = new Set();
      for (let k = -2; k <= 2; k++) {
        fire(p.x, p.y - 17, p.d * 455, k * 85);
        Object.assign(shots.at(-1), {
          flame: true,
          wave,
          power: 3 + power,
          life: 0.66,
          pierce: new Set(),
        });
      }
    } else if (i === 1) {
      shots = shots.filter(
        (a) => !a.evil || Math.hypot(a.x - p.x, a.y - p.y) > range,
      );
      for (let e of nearby)
        if (Math.hypot(e.x - p.x, e.y - p.y) < range) {
          damage(e, 2 + power);
          if (e.boss) e.slow = 3;
          else frost(e);
        }
      b.circles.push({ x: p.x, y: p.y, r: range, col, t: 0.35 });
    } else if (i === 2) {
      let x = p.x,
        y = p.y - 24;
      for (let e of nearby
        .sort((a, b) => abs(a.x - p.x) - abs(b.x - p.x))
        .slice(0, 6)) {
        b.arcs.push(
          { x, y, a: e.x, b: e.y - 16, t: 0.39 },
          { x: e.x - 15, y: e.y - 175, a: e.x, b: e.y - 16, t: 0.32 },
        );
        damage(e, 6 + power + (e.chill > 0 ? 5 : 0));
        x = e.x;
        y = e.y - 16;
      }
      if (!nearby.length)
        b.arcs.push({ x, y, a: p.x + p.d * 190, b: y, t: 0.35 });
      shake = 4;
    } else {
      b.fury = 0;
      b.dawn = 2;
      b.rain = 0;
      p.hp = Math.min(maxHP(), p.hp + 2);
      p.inv = Math.max(p.inv, 2);
      shots = shots.filter((a) => !a.evil);
    }
    tell(name + " • " + full);
    kinCast(i);
  }
  function runicTick(dt) {
    let b = battle;
    if (b.glyph) b.glyph.t -= dt;
    for (let i = 0; i < 4; i++) {
      b.cool[i] = Math.max(0, b.cool[i] - dt);
      if ((hit("spell" + i) || b.queuedRune === i) && !chamber) {
        b.queuedRune = null;
        invoke(i);
      }
    }
    if (b.dawn > 0) {
      b.dawn -= dt;
      b.rain -= dt;
      if (b.rain <= 0) {
        b.rain = 0.38;
        for (let e of foes)
          if (e.hp > 0 && abs(e.x - p.x) < 240 && abs(e.y - p.y) < 136) {
            b.arcs.push({
              x: e.x + 45,
              y: e.y - 210,
              a: e.x,
              b: e.y,
              t: 0.3,
              dawn: true,
            });
            damage(e, 3);
            burst(e.x, e.y - 21, gold);
          }
      }
    }
  }
  function drawRunicFX() {
    const a = battle.glyph;
    if (a?.t > 0) {
      g.save();
      g.globalAlpha = Math.min(1, a.t * 4);
      let r = 33 + (0.58 - a.t) * 34;
      for (let k = 0; k < 8; k++) {
        const angle = (k * Math.PI) / 4 + a.t;
        runeMark(
          (a.i + k) % 4,
          a.x + r * Math.cos(angle),
          a.y + r * Math.sin(angle),
          6,
        );
      }
      runeMark(a.i, a.x, a.y - 33, 15);
      g.restore();
    }
    if (battle.dawn > 0)
      for (let d of [-1, 1])
        for (let j = 0; j < 6; j++) {
          const x = p.x + d * (70 - 8 * j),
            y = p.y - 54 + j * 9 + Math.sin(time * 11) * 10;
          poly(j % 2 ? gold : white, p.x, p.y - 17, x, y, x - 13 * d, y + 15);
        }
  }
  function drawGrimoire() {
    scene();
    rect(0, 0, W, H, "#05091ecb");
    panel(22, 13, 436, 243);
    text("THE ELDER RUNES", 240, 37, 16, gold, "center", "Georgia");
    text(
      "SPIRIT " +
        Math.floor(battle.mana) +
        "   •   FURY " +
        Math.floor(battle.fury) +
        "/100",
      240,
      54,
      10,
      cyan,
    );
    spells.forEach(([name, full, c], i) => {
      let x = 94 + i * 97;
      if (i === selectedSpell) panel(x - 46, 64, 92, 80);
      runeMark(i, x, 85, 13);
      text(i + 1 + " " + name, x, 115, 10, c);
      text(
        battle.cool[i] > 0
          ? Math.ceil(battle.cool[i]) + "s"
          : i === 3
            ? "100 fury"
            : runeCost(i) + " spirit",
        x,
        132,
        9,
      );
    });
    let [name, full, c, , , info] = spells[selectedSpell];
    text(full + (selectedSpell < D.line.done ? "  +1" : ""), 240, 165, 14, c);
    printLines(info, 54, 183, 373, 10);
    text(
      clock < toastEnd ? toast : "◀ ▶ Select   •   Enter / tap again to cast",
      240,
      224,
      10,
      gold,
    );
    text("L / ESC / TAP HERE   •   BACK", 240, 244, 9, cyan);
  }
  function runeHUD() {
    if (chamber || ride) return;
    panel(8, 50, 96, 19);
    for (let i = 0; i < 4; i++) {
      let x = 19 + i * 24;
      if (battle.cool[i] > 0) text(Math.ceil(battle.cool[i]), x, 63, 9);
      else runeMark(i, x, 59, 5);
    }
    rect(9, 70, 94, 3, ink);
    rect(9, 70, (94 * battle.fury) / 100, 3, gold);
    rect(9,73,94,12,"#0b1023d9");
    text("L • RUNES   1–4", 56, 83, 9, white);
  }
  // Bloodlines — Sigrun's ascent.
  const line = D.line;
  let homeIndex = 0,
    kin,
    kinChat = false;
  const briefsKin = [
    "Cut Svala’s cage with X. She’ll cover the way out.",
    "Carry the living flame to the summit. Beat the storm for extra gold.",
    "Read the mirror. Cast the runes it remembers in order.",
  ];
  const kinIntro = [
    [
      17,
      "Yrsa • The weaver",
      "Your mother paid the ferryman with a memory. Yours. I stitched your name into this coat before you forgot it. See the crooked A? You insisted on helping.",
    ],
    [
      18,
      "Svala • The archer",
      "I watched Sigrun cross the bridge barefoot with you in her arms. She left a flame at this end. It’s been waiting nineteen winters for you to pick it up.",
    ],
    [
      16,
      "Sigrun • Through the glass",
      "The man in the raven mask writes names into the ledger. You put mine there to find me. He’s been trying to teach you to write yours ever since.",
    ],
  ];
  const kinEnd = [
    [
      18,
      "Svala • A debt",
      "I swore I’d put an arrow through the first thing that opened that door. Good thing I recognised your terrible footwork. You’ve got your mother’s left knee.",
    ],
    [
      20,
      "Alice • The crossing",
      "Pip, she wasn’t running away from us. See the little marks on the rail? She carried me this far. Every time I cried she put me down and drew another bird.",
    ],
    [
      16,
      "Sigrun • The last page",
      "You used to sleep with your fist round my braid. For years I woke up holding my own hair. Come here, little star. For one minute, let the dead wait.",
    ],
  ];
  const kinThreat = [
    "I know every step your mother took. I followed her all the way to the water. Jump my charge if you can.",
    "I kept her fire alive through nineteen winters. Fly under my feathers and prove you can carry it.",
    "I offered her a kingdom. She chose a little girl with a wooden sword. Shall we see what that cost her?",
  ];
  function homelandMap() {
    if (state === "map") backStage = stage;
    silence();
    region = -1;
    stage = backStage;
    state = "home";
    chamber = ride = lock = task = null;
    toastEnd = 0;
    if (!line.story)
      conversation(
        9,
        "Pip • A loose thread",
        sea.done === 3
          ? "One name left in the ledger. Mother. Look, Alice. There’s gold thread running out of the ink. It’s pointing to the mountains."
          : "The bell washed up with a page from the ledger. Your handwriting. Just one word. Mother. That gold thread in the paper leads to the mountains.",
        () => {
          line.story = true;
          saveRPG();
          state = "home";
        },
        "Follow the thread",
      );
  }
  // The last crossing has its own checkpoint. Replaying it never rolls back
  // campaign progress, and the three conclusions can coexist in one save.
  let finalRun;
  const plates = new Map();
  function illustration(index) {
    if (typeof Image==="undefined") return null;
    if (plates.has(index)) return plates.get(index);
    const img=new Image();
    img.decoding="async";
    img.src="art/final"+index+".webp";
    plates.set(index,img);
    if(plates.size>4) plates.delete(plates.keys().next().value);
    return img;
  }
  const endings = ["The Red Scarf", "The Night Watch", "A Thousand Oars"];
  const logbook = (D.finale ??= { mark: 0, seen: [] });
  const friendsHome = () => D.rescues.length;
  const hearths = () => D.bonds.filter(Boolean).length;
  const shareWatch = () => friendsHome() >= 8 && hearths() >= 3;
  const finalScenes = {
    open: [
      [
        0,
        "Sigrun",
        "Hold his wing still. I can stitch a cut. I don’t know how to stitch a word.",
      ],
      [
        0,
        "Pip",
        "I stole the ledger to save Finn. Been keeping my foot on the last line ever since. Bit of a job, sleeping.",
      ],
      [0, "Alice", "Move your foot, Pip. Let me see what you signed."],
      [
        1,
        "The last article",
        "One living keeper shall guide the dead. When the keeper leaves, the bearer of this book takes the oar.",
      ],
      [
        1,
        "Sigrun",
        "Once, every house kept a lamp on the shore. Then the man in the mask offered to take all our shifts.",
      ],
      [
        1,
        "Alice",
        "And now he wants a replacement. Mum, light our lamp. I’m going to wake the neighbours.",
      ],
      [
        1,
        "Pip",
        "Three bells in the nave. Ring them as we climb. When that black tide comes in, get your boots off the floor.",
      ],
    ],
    challenge: [
      [
        2,
        "The Scrivener",
        "I was a boy when I took this oar. My sisters promised to come at first light. Do you see a sunrise here?",
      ],
      [2, "Alice", "I see a man who’s had a very long night. Give me the book."],
      [2, "The Scrivener", "Give me the bird."],
    ],
    glass: [
      [
        3,
        "Two knocks",
        "On the other side of the glass, a boy with a chipped front tooth lifts his hand.",
      ],
      [3, "Alice", "One knock back. I’m here, Finn."],
      [
        3,
        "Finn",
        "You can stop looking under the ice now. I got across. I came back to see who was rowing.",
      ],
      [
        3,
        "Alice",
        "I brought your shield home. I kept thinking if I’d been quicker…",
      ],
      [
        3,
        "Finn",
        "You were nine. You couldn’t even lift it. Tor told me you dragged it up the beach.",
      ],
      [
        3,
        "Pip",
        "I can do the job, Alice. I know every shoal. I just wanted someone to ask me first.",
      ],
      [
        3,
        "Sigrun",
        "The mask is broken. The water still needs a light. Whose name shall I write?",
      ],
    ],
    0: [
      [4, "Alice", "Pip, would you take them across?"],
      [
        4,
        "Pip",
        "On two conditions. I get the scarf. And nobody calls me Captain unless they mean it.",
      ],
      [4, "Alice", "Aye, Captain."],
      [
        4,
        "The first spring",
        "Every evening Alice leaves a walnut on the sill. Every morning the shell lies neatly split in two.",
      ],
    ],
    1: [
      [
        5,
        "Alice",
        "Write Alice. Leave the rest of the line blank. I’ll tell you when I’m finished.",
      ],
      [5, "Sigrun", "I only just got you back."],
      [
        5,
        "Alice",
        "Then come down to the jetty at dusk. Bring a second bowl. We’ve got years of suppers to catch up on.",
      ],
      [
        5,
        "The last Valkyrie",
        "Some nights the crossing takes a hundred years. On shore the soup is always warm.",
      ],
    ],
    2: [
      [6, "Alice", "Leave it open. We’ll need more pages."],
      [
        6,
        "Tor",
        "I’ll take Mondays. There’s a queue all the way up the hill for Tuesday.",
      ],
      [
        6,
        "Pip",
        "I have inspected the rota. Whoever put me down for dawn is an enemy of this household.",
      ],
      [
        6,
        "Sigrun",
        "The last Valkyrie put down her sword. Then she went door to door, teaching people how to row.",
      ],
      [
        6,
        "Finn",
        "From the far bank I could see every lamp. For the first time I could see the way back, too.",
      ],
    ],
  };
  // Each subtitle owns its own performance. Tor's roll call uses the
  // same rescue order as the caption, including when replaying an ending.
  const lastCues = {
    "0_0": [0, 0.16, 3.2],
    "0_2": [0, 3.96, 5.4],
    "1_0": [0, 6.16, 12.7],
    "1_2": [0, 13.46, 22.4],
    "2_0": [0, 23.16, 26.6],
    open_2: [0, 27.36, 32],
    open_5: [0, 32.76, 39.7],
    challenge_1: [0, 40.46, 46.6],
    glass_1: [0, 47.36, 50.4],
    glass_3: [0, 51.16, 56.6],
    "0_1": [1, 0.16, 7.1],
    "2_2": [1, 7.86, 15.2],
    open_1: [1, 15.96, 25.3],
    open_6: [1, 26.06, 35.4],
    glass_5: [1, 36.16, 43.9],
    carried: [1, 44.66, 54.8],
    "0_3": [2, 0.16, 7.9],
    "1_1": [2, 8.66, 11.7],
    "1_3": [2, 12.46, 19],
    "2_3": [2, 19.76, 27.5],
    open_0: [2, 28.26, 35.6],
    open_3: [2, 36.36, 44.5],
    open_4: [2, 45.26, 54.2],
    glass_0: [2, 54.96, 62.3],
    glass_6: [2, 63.06, 69.6],
    "2_1": [3, 0.16, 2],
    name0: [3, 2.76, 4.6],
    name1: [3, 5.36, 7.2],
    name2: [3, 7.96, 9.8],
    name3: [3, 10.56, 12.4],
    name4: [3, 13.16, 15],
    name5: [3, 15.76, 17.6],
    name6: [3, 18.36, 20.2],
    name7: [3, 20.96, 22.8],
    name8: [3, 23.56, 25.4],
    name9: [3, 26.16, 28],
    name10: [3, 28.76, 30.6],
    name11: [3, 31.36, 33.2],
    name12: [3, 33.96, 35.8],
    name13: [3, 36.56, 38.4],
    name14: [3, 39.16, 41],
    name15: [3, 41.76, 43.6],
    rest: [3, 45.36, 49.4],
    "2_4": [4, 0.16, 8.7],
    glass_2: [4, 9.46, 17.6],
    glass_4: [4, 18.36, 25.7],
    letters: [4, 26.46, 35],
    challenge_0: [5, 1.16, 9.9],
    challenge_2: [5, 10.66, 12.9],
  };
  function pageCues(scene, page) {
    if (scene === "open" && page === 1 && bond(0, 2)) return ["carried"];
    if (scene === "glass" && page === 4 && echoes.size === 4) return ["letters"];
    if (scene === 2 && page === 1) return ["2_1", "name" + D.rescues[0], "rest"];
    return [scene + "_" + page];
  }
  function readPage() {
    silence();
    const f = finalRun;
    const pages = finalScenes[f.scene];
    illustration(pages[f.page][0]);
    if (pages[f.page + 1]) illustration(pages[f.page + 1][0]);
    else if (f.scene === "challenge" || f.scene === "open") illustration(7);
    const keys = pageCues(f.scene, f.page);
    const [bank, a, b] = lastCues[keys[0]];
    speech = {
      bank: "voices/last" + bank,
      a,
      b,
      elapsed: 0,
      wait: 0,
      id: 101,
      segments: keys.slice(1),
    };
    requestBank(speech.bank);
    const next = lastCues[f.scene + "_" + (f.page + 1)];
    if (next) requestBank("voices/last" + next[0]);
  }

  function lastGate() {
    silence();
    finalRun = { oldPlayer: p, mode: "gate", cursor: 0, age: 0 };
    state = "finale";
    illustration(1); illustration(0);
  }
  function turnPage(scene) {
    Object.assign(finalRun, { mode: "story", scene, page: 0, age: 0 });
    if (scene === "glass") knock();
    readPage();
  }
  function bookmark(mark) {
    logbook.mark = Math.max(logbook.mark, mark);
    saveRPG();
  }
  function finalMenu(mode) {
    silence();
    Object.assign(finalRun, { mode, cursor: 0, age: 0 });
  }
  function turnLeaf() {
    const f = finalRun;
    if (f.scene === "glass" && f.page === 0) knock();
    f.age = 0;
    if (++f.page < finalScenes[f.scene].length) return readPage();
    if (f.scene === "open") return finalTrial(0);
    if (f.scene === "challenge") return finalTrial(1);
    if (f.scene === "glass") return finalMenu("choice");
    finalMenu("credits");
    playExitSFX();
  }
  function lastOptions() {
    const f = finalRun;
    switch (f.mode) {
      case "gate":
        return [
          [
            "Begin the crossing",
            "Resume at the Scrivener",
            "Return to the last page",
          ][logbook.mark],
          logbook.mark ? "Replay from the beginning" : "How to play",
          "Endings   " + logbook.seen.length + " / 3",
          "Back to Bloodlines",
        ];
      case "archive":
        return [
          ...endings.map((s, i) => (logbook.seen.includes(i) ? s : "Unwritten")),
          "Back",
        ];
      case "choice":
        return [
          "Ask Pip to take the oar",
          "Take the watch yourself",
          shareWatch()
            ? "Share the watch with the shores"
            : "Share the watch  •  locked",
          "Return to the shores",
        ];
      case "pause":
        return ["Resume", "Restart this trial", "Return to Bloodlines"];
      case "lost":
        return ["Retry this trial", "Return to Bloodlines"];
    }
  }
  function closeLast() {
    p = finalRun.oldPlayer;
    finalRun = null;
    homelandMap();
  }
  function lastSelect(i) {
    const f = finalRun;
    if (f.mode === "gate") {
      if (i === 3) return closeLast();
      if (i === 2) return finalMenu("archive");
      if (i === 1 && !logbook.mark) return finalMenu("help");
      return turnPage(i ? "open" : ["open", "challenge", "glass"][logbook.mark]);
    }
    if (f.mode === "archive") {
      if (i === 3) return finalMenu("gate");
      if (logbook.seen.includes(i)) turnPage(i);
      else knock();
    } else if (f.mode === "choice") {
      if (i === 3) return closeLast();
      if (i === 2 && !shareWatch()) return knock();
      if (!logbook.seen.includes(i)) logbook.seen.push(i);
      logbook.last = i;
      bookmark(2);
      turnPage(i);
    } else if (f.mode === "pause" && i === 0) f.mode = "trial";
    else if (i === lastOptions().length - 1) closeLast();
    else finalTrial(f.trial);
  }
  function finalTap(x, y) {
    const f = finalRun;
    if (f.mode === "trial") return;
    if (f.mode==="story" && y<36 && x<110) return readPage();
    const opts = lastOptions();
    if (!opts) return tap.add("ok");
    const i = Math.floor((y - 85) / 32);
    if (x >= 66 && x <= 414 && i >= 0 && i < opts.length) lastSelect(i);
  }
  function finalTick(dt, ok) {
    const f = finalRun;
    f.age += dt;
    if (f.mode === "help") {
      if (ok || hit("pause")) finalMenu("gate");
      return;
    }
    if (f.mode === "trial") {
      if (hit("pause") || hit("chart")) return finalMenu("pause");
      return lastFight(dt);
    }
    if (hit("pause")) {
      if (f.mode === "pause") f.mode = "trial";
      else if (f.mode === "gate") closeLast();
      else finalMenu("gate");
      return;
    }
    if (f.mode === "story") {
      progressVoice(dt);
      if(hit("voice")) return readPage();
      if (
        f.scene === "glass" &&
        f.page === 0 &&
        f.age >= 0.33 &&
        f.age - dt < 0.33
      )
        knock();
      if (ok && !(f.scene === "glass" && f.page === 0 && f.age < 0.55))
        turnLeaf();
    } else if (f.mode === "credits") {
      if (ok) finalMenu("gate");
    } else {
      const n = lastOptions().length;
      if (hit("up") || hit("left")) f.cursor = (f.cursor + n - 1) % n;
      if (hit("down") || hit("right")) f.cursor = (f.cursor + 1) % n;
      if (ok) lastSelect(f.cursor);
    }
  }
  const nave = [
    [0, 426, 480],
    [114, 365, 121],
    [277, 307, 154],
    [152, 247, 102],
    [39, 188, 98],
    [194, 132, 102],
    [336, 77, 114],
  ];
  const chimes = [2, 4, 6];
  const finalPier = [[0, 223, 480]];
  function finalTrial(trial) {
    silence();
    const max = [33, 45, 60][D.difficulty];
    Object.assign(finalRun, {
      mode: "trial",
      trial,
      age: 0,
      t: 0,
      chimes: 0,
      bolts: [],
      flash: 0,
      hp: max,
      max,
      round: 0,
      bx: 394,
      delay: 1.9,
      turn: 0,
      dash: 0,
      guard: 0,
      cool: 0,
      pulse: 0,
      target: 0,
      spark: 0,
      strike: 0,
      storm: 0,
    });
    p = {
      x: 42,
      y: trial ? 223 : 426,
      v: 0,
      u: 0,
      ground: true,
      d: 1,
      cut: 0,
      combo: 0,
      hp: maxHP(),
      inv: 0,
    };
  }
  function lastHurt() {
    const f = finalRun;
    if (p.inv > 0 || f.dash > 0) return;
    if (f.guard > 0) {
      p.inv = 0.45;
      f.pulse = 0;
      return playCheckpointSFX();
    }
    p.inv = [2, 1.4, 1][D.difficulty];
    playHurtSFX();
    if (--p.hp <= 0) finalMenu("lost");
  }
  function lastFight(dt) {
    const f = finalRun,
      floor = f.trial ? finalPier : nave;
    f.t += dt;
    for (const k of [
      "dash",
      "guard",
      "cool",
      "pulse",
      "flash",
      "spark",
      "strike",
      "storm",
    ])
      f[k] = Math.max(0, f[k] - dt);
    p.inv -= dt;
    p.cut = Math.max(0, p.cut - dt);
    const dir = Number(held("right")) - Number(held("left"));
    if (dir && !f.dash) p.d = dir;
    if (hit("guard") && !f.cool) {
      f.guard = learned(0) ? 0.72 : 0.46;
      f.cool = 1.2;
    } else if (hit("dash") && !f.cool) {
      f.dash = 0.18;
      f.cool = learned(7) ? 0.7 : 1.1;
    }
    if ((hit("jump") || hit("up") || hit("vault")) && p.ground) {
      p.u = -395;
      playJumpSFX();
    }
    p.v = f.dash ? p.d * 470 : dir * (190 + 3 * D.stats[1]);
    p.x = clamp(p.x + p.v * dt, 12, 468);
    const prev = p.y;
    p.u += 885 * dt;
    p.y += p.u * dt;
    p.ground = false;
    for (const [x, y, w] of floor) {
      if (p.x >= x - 3 && p.x <= x + w + 3 && prev <= y && p.y >= y) {
        p.y = y;
        p.u = 0;
        p.ground = true;
      }
    }
    if (!f.trial) {
      const [x, y, w] = nave[chimes[f.chimes]];
      if (abs(p.x - x - w / 2) < 32 && p.y === y) {
        playNote(420 + 165 * f.chimes, 1.2, "triangle");
        f.spark = 0.6;
        if (++f.chimes === 3) {
          bookmark(1);
          return turnPage("challenge");
        }
      }
      if (f.t % 5 > 4 && p.y > 389) lastHurt();
      return;
    }
    // The keeper alternates sweeps with targeted columns. Each broken
    // seal forces a crossing, even if a late-game build overkills it.
    f.delay -= dt;
    if (f.delay <= 0.82 && !f.target) {
      f.target = p.x;
      playNote(115, 0.36, "triangle");
    }
    if (f.delay <= 0) {
      const sign = Math.sign(f.target - f.bx) || 1;
      if (f.round && f.turn % 2) {
        f.storm = 0.32;
        f.column = f.target;
      } else {
        f.bolts.push({ x: f.bx, y: 211, v: sign * (142 + f.round * 29) });
        if (f.round === 2) f.bolts.push({ x: f.bx, y: 159, v: sign * 155 });
      }
      f.turn++;
      f.target = 0;
      f.delay = [2.25, 1.88, 1.61][D.difficulty] - f.round * 0.18;
      sweep(292, 66, 0.35, 0.25);
    }
    for (const b of f.bolts) {
      b.x += b.v * dt;
      if (abs(b.x - p.x) < 15 && abs(b.y - p.y + 17) < 20) {
        lastHurt();
        b.spent = true;
      }
    }
    f.bolts = f.bolts.filter((b) => !b.spent && b.x > 0 && b.x < W);
    if (f.storm && abs(f.column - p.x) < 25) lastHurt();
    if (f.mode !== "trial") return;
    const dx = f.bx - p.x,
      type = weaponType();
    const rune = hit("sigil") || hit("restart") || hit("spell0");
    const cut = held("sword") || hit("sword");
    if (rune && !f.pulse) {
      f.pulse = 5;
      f.spark = 0.42;
      f.bolts = [];
      finalHit(3 + D.stats[2] + Number(learned(14)));
    } else if (!f.strike && (cut || hit("shot") || held("shot"))) {
      p.d = Math.sign(dx) || p.d;
      p.combo = (p.combo + 1) % 3;
      p.cut = cutTime();
      playAttackSFX();
      const range = !cut || type === 3;
      f.strike = range ? 0.55 : type === 2 ? 0.52 : 0.36;
      if (range || abs(dx) < [60, 83, 65, 480][type]) {
        if (range) f.spark = 0.16;
        finalHit(
          (!cut ? 1 : [3, 3, 5, 2][type]) +
            Number(D.weapon >= 22) +
            (p.combo === 2 ? 1 + D.stats[0] : 0),
        );
      }
    }
  }
  function finalHit(n) {
    const f = finalRun;
    f.flash = 0.15;
    sample("hit", 0.82, 1);
    f.hp = Math.max(f.hp - n, (f.max * (2 - f.round)) / 3);
    if (!f.hp) {
      bookmark(2);
      playExitSFX();
      return turnPage("glass");
    }
    if (f.hp === (f.max * (2 - f.round)) / 3) {
      f.round++;
      f.bx = W - f.bx;
      f.bolts = [];
      f.target = f.storm = f.turn = 0;
      f.delay = 1.7;
      playCheckpointSFX();
    }
  }
  function lastBackdrop(index) {
    g.save();
    g.imageSmoothingEnabled = true;
    const img=illustration(index);
    g.drawImage(img?.naturalWidth ? img : homeland, 0, 0, W, H);
    g.restore();
    for (let n = 0; n < 42; n++) {
      const y = (n * 61 + 540 - ((clock * (6 + (n % 11))) % 270)) % 270;
      const x = (n * 139 + 12 * Math.sin(clock + n) + W) % W;
      sparkle(x, y, 1.3 + Math.sin(clock * 2 + n), n % 3 ? "#ffdd8cbb" : "#fff9");
    }
  }
  function lastDeck([x, y, w], i) {
    const sw = materials.width / 4,
      sh = materials.height / 4;
    if (i) {
      for (const u of [x + 13, x + w - 13]) {
        wire(u, -20, u, y, ink, 4);
        wire(u, -20, u, y, "#ae8962", 1);
        for (let v = y - 8; v > 0; v -= 18) rect(u - 2, v, 5, 2, gold);
      }
    }
    g.save();
    g.beginPath();
    g.moveTo(x - 3, y);
    g.lineTo(x + w + 3, y);
    g.lineTo(x + w - 10, y + 14);
    g.lineTo(x + 10, y + 14);
    g.closePath();
    g.clip();
    g.drawImage(materials, 3 * sw, 2 * sh, sw, sh * 0.32, x - 4, y, w + 8, 14);
    rect(x - 3, y, w + 6, 2, gold);
    g.restore();
    if (!i) {
      for (let u = 0; u < W; u += 80)
        g.drawImage(materials, sw, 2 * sh, sw, sh * 0.5, u, y + 14, 80, 38);
    }
  }
  function drawNave(f) {
    const scroll = clamp(p.y - 176, 0, 205);
    g.save();
    g.translate(0, -round(scroll));
    nave.forEach(lastDeck);
    chimes.forEach((index, i) => {
      const [x, y, w] = nave[index],
        u = x + w / 2;
      g.save();
      g.translate(u, y - 49);
      if (i < f.chimes) g.rotate(Math.sin(clock * 6) * 0.24);
      const color = i === f.chimes ? gold : i < f.chimes ? cyan : "#99868c";
      wire(0, -7, 0, 8, color, 3);
      rect(-3, 20, 6, 5, color);
      poly(ink, -15, 22, -10, 13, -8, 3, 0, -2, 8, 3, 10, 13, 15, 22);
      poly(color, -12, 20, -8, 14, -6, 4, 0, 1, 6, 4, 8, 14, 12, 20);
      poly("#874e3e", 2, 3, 5, 6, 7, 15, 0, 15);
      rect(-5, 6, 2, 8, white);
      rect(-10, 16, 20, 2, "#572c37");
      if (i === f.chimes) sparkle(-10, 6, 4 + Math.sin(clock * 6) * 2, white);
      g.restore();
    });
    const tide = f.t % 5;
    if (tide > 3) {
      const h = clamp((tide - 3) * 40, 0, 40);
      rect(0, 429 - h, W, h, "#280f3cea");
      for (let j = 0; j < W; j += 4)
        rect(j, 429 - h + Math.sin(j * 0.1 + clock * 10) * 2, 4, 3, "#ff8273");
    }
    g.restore();
    return scroll;
  }
  function drawKeeper(f) {
    lastDeck(finalPier[0], 0);
    const side = Math.sign((f.target || p.x) - f.bx) || 1;
    if ((f.target && f.round && f.turn % 2) || f.storm) {
      const x = f.storm ? f.column : f.target;
      rect(x - 25, 0, 50, 223, f.storm ? "#f6c689cc" : "#f242503b");
      for (const d of [-25, 25]) wire(x + d, 0, x + d, 223, "#ff9b7d", 2);
      if (f.storm) wire(x, 0, x, 223, white, 6);
    } else if (f.target) {
      wire(f.bx, 211, f.bx + side * 91, 211, "#ff8953", 2);
      if (f.round === 2) wire(f.bx, 159, f.bx + side * 91, 159, "#ff8953", 2);
    }
    const y = 215 + Math.sin(clock * 3) * 5;
    citizen(27, f.bx, y, 111, side, f.target ? "shoot" : "idle");
    if (f.flash) sparkle(f.bx, y - 45, 16, gold);
    for (const b of f.bolts) {
      poly(
        "#431444",
        b.x - Math.sign(b.v) * 29,
        b.y,
        b.x,
        b.y - 12,
        b.x + Math.sign(b.v) * 10,
        b.y,
        b.x,
        b.y + 12,
      );
      sparkle(b.x, b.y, 11, "#ff7260");
      sparkle(b.x, b.y, 5, white);
    }
    if (f.spark) {
      wire(p.x, p.y - 19, f.bx, y - 42, cyan, 3);
      for (let i = 0; i < 15; i++)
        sparkle(
          f.bx + Math.sin(i * 11) * f.spark * 109,
          y - 42 + Math.cos(i * 11) * f.spark * 109,
          4,
          gold,
        );
    }
    panel(137, 6, 206, 30);
    text(
      ["I • THE SCRIVENER", "II • BLACK RAIN", "III • THE LAST LINE"][f.round],
      240,
      19,
      10,
      gold,
    );
    rect(145, 24, 190, 5, ink);
    rect(145, 24, (190 * f.hp) / f.max, 5, "#f56761");
  }
  function drawLastTrial(f) {
    lastBackdrop(7);
    rect(0, 0, W, H, "#040d246e");
    const scroll = f.trial ? 0 : drawNave(f);
    if (f.trial) drawKeeper(f);
    const y = p.y - scroll;
    if (p.inv <= 0 || Math.floor(clock * 14) % 2)
      drawFighter(
        p.cut
          ? poseAt(strikePhase())
          : !p.ground
            ? 2
            : p.v
              ? 4 + (Math.floor(clock * 10) % 8)
              : 0,
        y,
      );
    raven(
      clamp(p.x - p.d * 32, 15, 465),
      y - 39,
      27,
      p.d,
      p.v ? "flight" : "hover",
    );
    if (f.guard) {
      g.strokeStyle = cyan;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(p.x, y - 19, 27, 0, Math.PI * 2);
      g.stroke();
    }
    panel(5, 6, 97, 23);
    text("♥ " + p.hp + " / " + maxHP(), 54, 22, 11, white);
    if (!f.trial) {
      panel(140, 6, 200, 23);
      text(
        f.t % 5 > 3
          ? "INK TIDE • CLIMB!"
          : "RING THE BELLS   " + f.chimes + " / 3",
        240,
        22,
        11,
        gold,
      );
    }
    text(
      f.trial
        ? "X Cut   C Star   Q Guard   E Dash   R Storm " +
            (Math.ceil(f.pulse) || "✦")
        : "Move ◀ ▶    Jump SPACE    Land beneath the gold bell",
      240,
      259,
      10,
      white,
    );
  }
  function drawFinale() {
    const f = finalRun;
    if (f.mode === "trial") return drawLastTrial(f);
    if (f.mode === "story") {
      const pages = finalScenes[f.scene];
      const [art, name, words] = pages[f.page];
      lastBackdrop(art);
      rect(0, 0, W, H, "rgba(4,9,25," + Math.max(0, 0.85 - f.age * 3) + ")");
      rect(7,7,83,19,"#09122bcc");
      text("V • REPLAY",48,20,10,cyan);
      rect(0, 193, W, 77, "#070d20ee");
      rect(0, 193, W, 1, gold);
      text(name, 17, 211, 14, gold, "left", "Georgia");
      let caption = words;
      if (f.scene === "open" && f.page === 1 && bond(0, 2))
        caption =
          "You carried the book for me. But it still has my claw print at the bottom. I signed before I knew what it meant.";
      if (f.scene === "glass" && f.page === 4 && echoes.size === 4)
        caption =
          "You found all four letters. Did you notice? I left the last one unsigned. I knew you’d recognise the knocks.";
      if (f.scene === 2 && f.page === 1)
        caption =
          "I’ll take Mondays. " +
          missing[D.rescues[0]][0] +
          " has Tuesdays. There’s a queue all the way up the hill for Wednesday.";
      printLines(caption, 17, 229, 444, 10);
      text(
        f.scene === "glass" && f.page === 0
          ? f.age < 0.55
            ? "Listen…"
            : "ENTER / TAP • Knock once"
          : f.page + 1 + " / " + pages.length + "   ENTER / TAP ›",
        461,
        210,
        9,
        cyan,
        "right",
      );
      return;
    }
    if (f.mode === "help") {
      lastBackdrop(1);
      panel(30, 34, 420, 200);
      text("The crossing", 240, 65, 21, gold, "center", "Georgia");
      [
        "Arrows move. Space or Z jumps. Land at each bell.",
        "Above the tide, jump through the hanging bridges.",
        "X strikes. Hold C to fire stars. Jump the low ink.",
        "Q blocks. E dashes. Move out of marked columns.",
        "R clears ink and calls the storm every 5 seconds.",
        "Your gear, stats and difficulty carry over.",
      ].forEach((s, i) => text(s, 240, 93 + i * 18, 11));
      text("ENTER / TAP • Back", 240, 217, 10, cyan);
      return;
    }
    if (f.mode === "credits") {
      lastBackdrop(4 + f.scene);
      rect(0, 177, W, 93, "#070d20e8");
      text("ALICE   •   THE LAST VALKYRIE", 240, 193, 10, cyan);
      text(endings[f.scene], 240, 216, 21, gold, "center", "Georgia");
      text(
        friendsHome() +
          " rescued   •   " +
          hearths() +
          " bonds   •   " +
          logbook.seen.length +
          " of 3 endings",
        240,
        235,
        10,
      );
      text("ENTER / TAP  •  Return to the ledger", 240, 255, 10, cyan);
      return;
    }
    lastBackdrop(f.mode === "choice" ? 3 : f.mode === "lost" ? 2 : 1);
    rect(0, 0, W, H, "#04061685");
    text("A L I C E    /    V A L K Y R I E   S T A R", 240, 24, 9, cyan);
    text(
      {
        gate: "The Last Valkyrie",
        archive: "Pages of the Ledger",
        choice: "Who takes the oar?",
        lost: "The ink closes over you",
        pause: "The crossing waits",
      }[f.mode],
      240,
      59,
      24,
      gold,
      "center",
      "Georgia",
    );
    lastOptions().forEach((opt, i) => {
      const y = 85 + 32 * i;
      panel(66, y, 348, 27);
      text(
        (f.cursor === i ? "›  " : "") + opt,
        240,
        y + 18,
        12,
        f.cursor === i ? gold : white,
      );
    });
    if (f.mode === "choice" || f.mode === "gate")
      text(
        "Shared watch   •   " +
          friendsHome() +
          "/8 rescued   •   " +
          hearths() +
          "/3 bonds",
        240,
        231,
        10,
        shareWatch() ? cyan : gold,
      );
    text("↑ ↓ Select    ENTER / Tap    ESC Back", 240, 256, 10);
  }

  function homeEnter() {
    if (homeIndex === 3 && line.done >= 3) return lastGate();
    if (homeIndex > line.done)
      return flash("Finish " + towns[8 + homeIndex] + " first");
    const j = homeIndex;
    conversation(
      ...kinIntro[j],
      () => level(3, 9 + j),
      "Enter " + towns[9 + j],
    );
  }
  function homeEnd() {
    const j = region - 9,
      first = line.done === j;
    if (first) {
      line.done++;
      earn(130, 75);
    }
    playExitSFX();
    const back = () => {
      homelandMap();
      if (first) flash("Bloodline • " + spells[j][0] + " gains +1 power");
    };
    conversation(
      ...kinEnd[j],
      () => {
        if (j !== 2) return back();
        conversation(
          20,
          "Alice • The ledger",
          "Mum, I’ve spent half my life trying to remember your face. I’m going to sit right here and learn it. Pip, shut the book.",
          () =>
            conversation(
              9,
              "Pip • An honest answer",
              "Alice… I can’t. Someone’s still writing in it. And it’s my name this time.",
              back,
              "Stay with Sigrun",
            ),
          "Listen",
        );
      },
      "Continue",
    );
  }
  function homeButton() {
    panel(173, 30, 134, 19);
    text("J • BLOODLINES", 240, 43, 10, gold);
  }
  function paintHome() {
    g.drawImage(homeland, 0, 0, W, H);
    for (let k = 0; k < 55; k++)
      rect(
        (k * 139 + clock * 13) % 480,
        (k * 41 + clock * 12) % 205,
        1,
        2,
        "#fff9ccbc",
      );
    [
      [83, 145],
      [236, 113],
      [397, 83],
    ].forEach(([x, y], i) => {
      if (i === homeIndex) sprite(hero, 0, x, y + Math.sin(clock * 3) * 2, 48);
      panel(x - 53, y, 106, 18);
      text(
        ["HEARTH", "BRIDGE", "PALACE"][i],
        x,
        y + 12,
        10,
        i === homeIndex ? gold : i > line.done ? "#928aaa" : cyan,
      );
    });
    ["ESC • HOME", "K • PATHS", "I • ALICE"].forEach((s, i) => {
      panel(6 + 158 * i, 5, 151, 21);
      text(s, 81 + 158 * i, 19, 10, white);
    });
    if (line.done >= 3) {
      panel(133,166,214,24);
      text("F • THE LAST VALKYRIE",240,182,12,homeIndex===3?gold:cyan);
      if (homeIndex===3) {
        panel(6,196,468,69);
        raven(43,253,54,1,"hover");
        text("The Last Valkyrie",81,215,15,gold,"left","Georgia");
        text("Pip’s name is fading. Cross the sea of ink.",81,233,10,white,"left");
        text("◀  Palace    ENTER / TAP • Open the ledger",251,254,10,cyan);
        return;
      }
    }
    panel(6, 196, 468, 69);
    citizen([25, 26, 24][homeIndex], 42, 262, 67, 1, "talk");
    text(towns[9 + homeIndex], 79, 214, 14, gold, "left", "Georgia");
    text(
      homeIndex < line.done
        ? "CLEARED"
        : homeIndex > line.done
          ? "LOCKED"
          : "OPEN",
      453,
      214,
      10,
      cyan,
      "right",
    );
    text(briefsKin[homeIndex], 79, 232, 9, white, "left");
    text(
      clock < toastEnd
        ? toast
        : "◀ ▶ Travel    ENTER / TAP • Explore    " +
            spells[homeIndex][0] +
            " +1",
      259,
      252,
      10,
      cyan,
    );
  }
  const kinY = (r) => 9 + r * 8;
  function homelandStage(
    n,
    { slab, shaft, item, trail, mob, trap, sign, ledge },
  ) {
    const j = n - 9;
    const ways = [
      [
        [9, 33],
        [5, 23, 45],
        [15, 36],
        [6, 29, 42],
        [13, 34],
        [4, 26, 44],
        [14, 38],
        [],
      ],
      [
        [5, 36],
        [11, 26, 42],
        [6, 31],
        [16, 39],
        [7, 24, 43],
        [13, 33],
        [4, 21, 41],
        [15, 37],
        [],
      ],
      [
        [12, 35],
        [6, 22, 42],
        [14, 31],
        [7, 26, 40],
        [11, 36],
        [4, 21, 43],
        [16, 32],
        [8, 24, 41],
        [13, 35],
        [],
      ],
    ][j];
    const end = ways.length - 1,
      up = j === 1;
    kin = { history: [], arrow: 0, flame: 75, step: 0, code: [1, 0, 2, 1] };
    worldW = 50 * T;
    worldH = (kinY(end) + 3) * T;
    found = 0;
    doors = [];
    caches = [];
    veins = [];
    beacons = [];
    devices = [];
    spawn = point(3, kinY(up ? end : 0));
    gate = point(47, kinY(up ? 0 : end));
    if (j === 0) devices.push({ ...point(43, kinY(4)), on: false });
    if (j === 1) devices.push({ ...point(19, kinY(0)), on: false });
    if (j === 2) devices.push({ ...point(6, kinY(7)), on: false });
    for (let [r, holes] of ways.entries()) {
      let y = kinY(r),
        edge = 0;
      for (let x of holes) {
        slab(edge, y, x - 1 - edge);
        shaft(x, y, y + 8);
        edge = x + 1;
      }
      slab(edge, y, 50 - edge, r === end ? 3 : 1);
      let crowded = (x) =>
        [...holes, ...(ways[r - 1] || [])].some((h) => abs(x - h) < 3) ||
        devices.some((a) => a.y === y * T && abs(a.x / T - x) < 4) ||
        (y === gate.y / T && x > 30);
      for (let x of [8, 18, 29, 39]) {
        if (crowded(x)) continue;
        if ((x + r + j) % 3 === 0) {
          slab(x - 1, y - 2, 2, 2);
          trail(x - 1, y - 2, 2);
        } else {
          ledge(x - 2, y - 4, 4);
          trail(x - 1, y - 4, 3);
        }
      }
      for (let x of [11, 25, 40]) {
        if (
          crowded(x) ||
          land.some(
            (l) => l.solid && l.y === (y - 2) * T && abs(l.x / T - x) < 4,
          )
        )
          continue;
        mob([0, 1, 2, 6, 5][(x + r + j) % 5], x, y, x - 3, x + 3);
      }
      for (let x of [19, 32, 12, 38, 28])
        if (
          !crowded(x) &&
          !land.some((l) => l.y === (y - 2) * T && abs(l.x / T - x) < 3)
        ) {
          trap(x, y, 1);
          break;
        }
      if (r % 2 === 1) {
        let x = r % 4 === 1 ? 2 : 48,
          id = n + "-hall-" + r;
        if (!D.chests.includes(id)) {
          item(x, y, "secret");
          loot.at(-1).id = id;
        }
      }
      if (r % 2 === 0) item(48, y, "heart");
      if (r > 0 && r < end && r % 2) beacons.push(point(ways[r][0] + 2, y));
    }
    sign(
      3,
      spawn.y / T,
      j === 0
        ? "Find Svala • X to cut her cage • L for runes"
        : j === 1
          ? "Carry the flame up • hurry for bonus gold"
          : "Find the mirror • L opens the rune book",
    );
    mob([0, 1, 2][j], 43, gate.y / T, 36, 48);
    guardian = foes.pop();
    let hp = [22, 26, 32][j];
    Object.assign(guardian, {
      boss: true,
      hp,
      max: hp,
      w: 48,
      h: 49,
      active: false,
      phase: 0,
    });
    spawnPlayer();
  }
  function kinReady() {
    return devices[0].on;
  }
  function kinGoal() {
    if (drop || claim) return "Return through the arch";
    if (kinReady()) return "Defeat " + bosses[region];
    return [
      "Cut Svala’s cage with X",
      "Reach the summit brazier",
      "Solve Sigrun’s mirror",
    ][region - 9];
  }
  function kinTarget() {
    return kinReady() ? gate : devices[0];
  }
  function kinNear() {
    return abs(devices[0].x - p.x) < 54 && abs(devices[0].y - p.y) < 44;
  }
  function kinUnlock(msg) {
    devices[0].on = true;
    playCheckpointSFX();
    burst(p.x, p.y - 12, gold, 24);
    tell(msg);
    p.inv = 1.5;
  }
  function kinCast(i) {
    if (region !== 11 || kinReady() || !kinNear()) return;
    kin.step =
      i === kin.code[kin.step] ? kin.step + 1 : i === kin.code[0] ? 1 : 0;
    if (kin.step > 0) {
      spirit(40);
      battle.cool[i] = 0;
    }
    if (kin.step === kin.code.length)
      kinUnlock("The glass breaks • descend to the throne");
    else
      tell(
        kin.step
          ? "The mirror answers • " + kin.step + "/4"
          : "Broken rhythm • begin again",
      );
  }
  function kinTick(dt) {
    const j = region - 9;
    if (j === 0) {
      if (!kinReady() && kinNear() && p.cut > 0) {
        kinUnlock("Svala joins you • covering fire");
        kin.archer = { x: p.x, y: p.y };
      }
      if (kinReady()) {
        kin.history.push({ x: p.x - p.d * 16, y: p.y });
        kin.archer ??= { x: p.x, y: p.y };
        const lastX = kin.archer.x;
        if (kin.history.length > 45) kin.archer = kin.history.shift();
        const a = kin.archer;
        kin.stride = Math.sign(a.x - lastX);
        kin.arrow -= dt;
        if (kin.arrow <= 0) {
          const enemy = foes.find(
            (e) => e.hp > 0 && abs(e.x - a.x) < 210 && abs(e.y - a.y) < 40,
          );
          if (enemy) {
            kin.aim = enemy.x < a.x ? -1 : 1;
            fire(a.x, a.y - 19, Math.sign(enemy.x - a.x || 1) * 320, 0);
            Object.assign(shots.at(-1), { power: 2, arrow: true });
            kin.arrow = 1.4;
          }
        }
      }
    } else if (j === 1 && !kinReady()) {
      kin.flame = Math.max(0, kin.flame - dt);
      if (kinNear()) {
        const fast = kin.flame > 0;
        kinUnlock(
          fast && !line.swift
            ? "Flame delivered • swift crossing +40 gold"
            : "Brazier lit • the storm breaks",
        );
        if (fast && !line.swift) {
          line.swift = true;
          earn(35, 40);
        }
      } else if (p.ground && Math.sin(time * 1.75) > 0.72) p.v -= dt * 480;
    }
    if (
      kinReady() &&
      !guardian.active &&
      abs(p.y - gate.y) < 26 &&
      abs(p.x - gate.x) < 240 &&
      p.ground
    ) {
      guardian.active = true;
      foes.push(guardian);
      shots = [];
      conversation(
        j + 21,
        bosses[region],
        kinThreat[j],
        () => {
          state = "play";
          p.inv = 1.5;
        },
        "Fight",
      );
    }
  }
  function kinBoss(e, dt) {
    let j = region - 9,
      angry = e.hp <= e.max * 0.5;
    if (angry && !e.phase) {
      e.phase = 1;
      burst(e.x, e.y - 28, gold, 20);
      e.cd = 0.18;
      tell(
        [
          "Fen rush • jump!",
          "Ice rain • keep moving",
          "Raven oath • duck and weave",
        ][j],
      );
    }
    if (e.wind > 0) {
      e.wind -= dt;
      if (e.wind <= 0) {
        e.rush = 0.43;
        if (j === 0 && angry) fire(e.x, e.y - 8, e.d * 185, 0, true);
        if (j === 1)
          for (let i = -1; i <= 1; i++)
            fire(e.x, e.y - 15, e.d * 157, 55 * i, true);
        if (j === 2)
          for (let i = 0; i < (angry ? 5 : 3); i++)
            fire(p.x + (i - (angry ? 2 : 1)) * 49, e.y - 142, 0, 180, true);
      }
    } else if (e.rush > 0) {
      e.rush -= dt;
      if (j !== 1) e.x += e.d * (angry ? 322 : 242) * dt;
    } else if (e.cd <= 0) {
      e.wind = angry ? 0.35 : 0.61;
      e.d = Math.sign(p.x - e.x) || 1;
      e.cd = angry ? 1.58 : 2.16;
    } else e.x += Math.sign(p.x - e.x) * dt * 39;
  }
  function kinProps() {
    let a = devices[0],
      j = region - 9;
    if (j === 0) {
      let { x, y } = kin.archer || a;
      const firing = kin.arrow > 1.08;
      citizen(26, x, y, 55, firing ? kin.aim : kin.stride || Math.sign(p.x - x) || 1,
        firing ? "shoot" : kin.stride ? "walk" : "idle");
      if (!a.on) {
        for (let k = -2; k <= 2; k++)
          wire(x + k * 10, y, x + k * 10, y - 48, "#b69b85", 3);
        rect(x - 24, y - 48, 48, 5, ink);
        sprite(spoils, 3, x, y - 8, 25);
        text("X • FREE SVALA", x, y - 56, 10, gold);
      }
    }
    if (j === 1) {
      rect(a.x - 16, a.y - 12, 32, 12, "#764436");
      let x = a.on ? a.x : p.x - 19 * p.d,
        y = (a.on ? a.y : p.y) - 16;
      for (let i = 0; i < 7; i++)
        poly(
          i % 2 ? gold : "#f65b23",
          x - 5,
          y,
          x + 6,
          y,
          x + Math.sin(time * 8 + i) * 6,
          y - 13 - 6 * Math.sin(i + time * 5),
        );
      text("BRAZIER", a.x, a.y - 50, 10, gold);
      if (!a.on)
        for (let i = 0; i < 46; i++) {
          let xx = cam.x + 480 - ((time * 190 + i * 47) % 480),
            yy = cam.y + ((i * 83 + time * 19) % 270);
          wire(xx, yy, xx + 7, yy - 2, "#deffffaa");
        }
    }
    if (j === 2 && !a.on) {
      panel(a.x - 23, a.y - 58, 46, 58);
      greet(24, a.x, a.y - 5, 51);
      panel(a.x - 53, a.y - 88, 106, 27);
      kin.code.forEach((id, i) => {
        runeMark(id, a.x - 38 + i * 25, a.y - 75, 7);
        if (i < kin.step) rect(a.x - 43 + i * 25, a.y - 65, 11, 2, white);
      });
    }
  }
  function kinChart(scale) {
    let a = kinTarget();
    gem(38 + (a.x - westEdge()) * scale, 24 + a.y * scale - 4, 5, cyan);
    text(bosses[region], 260, 52, 14, gold, "left");
    printLines(kinGoal(), 260, 80, 192, 11);
    printLines(briefsKin[region - 9], 260, 123, 193, 10);
    text("L • Runes    Tab • Return", 250, 241, 11, cyan);
  }
  function eKeys(ok, h, v) {
    if (state === "runes") {
      if (hit("pause") || hit("runes")) state = "play";
      else if (h || v) selectedSpell = (selectedSpell + (h || v) + 4) % 4;
      else if (ok) invoke(selectedSpell);
      else for (let i = 0; i < 4; i++) if (hit("spell" + i)) invoke(i);
      return true;
    }
    if (hit("runes") && state === "play" && !ride && !chamber) {
      openRunes();
      return true;
    }
    if (hit("home") && ["map", "continent", "east", "sea"].includes(state)) {
      homelandMap();
      return true;
    }
    if (state !== "home") return false;
    if (hit("pause") || hit("home")) overworld();
    else if (hit("ferry") && line.done>=3) lastGate();
    else if (hit("depth")) soundings();
    else if (h || v) {
      homeIndex = clamp(homeIndex + (h || v), 0, line.done>=3?3:2);
      toastEnd = 0;
    } else if (ok) homeEnter();
    return true;
  }
  function eTap(x, y) {
    if (
      state === "play" &&
      x < 108 &&
      y >= 48 &&
      y <= 92 &&
      !chamber &&
      !ride
    ) {
      openRunes();
      return true;
    }
    if (state === "runes") {
      if (y >= 230) state = "play";
      else if (y >= 60 && y < 149) {
        let i = clamp(Math.floor((x - 45) / 97), 0, 3);
        if (selectedSpell === i) invoke(i);
        else {
          selectedSpell = i;
          toastEnd = 0;
        }
      } else if (y >= 149) invoke(selectedSpell);
      return true;
    }
    if (
      ["map", "continent", "east", "sea"].includes(state) &&
      x >= 173 &&
      x <= 307 &&
      y >= 30 &&
      y <= 50
    ) {
      homelandMap();
      return true;
    }
    if (state !== "home") return false;
    let i = clamp(Math.floor(x / 160), 0, 2);
    if (y < 30) {
      if (!i) overworld();
      else if (i === 1) skillScreen();
      else sheet();
    } else if (y >= 196 || homeIndex === i) homeEnter();
    else {
      homeIndex = i;
      toastEnd = 0;
    }
    return true;
  }

  const trees = ["Shieldmaiden", "Stormwing", "Runekeeper"],
    hues = ["#ffcc65", "#60eaff", "#e6a0ff"];
  const talents = [
    [
      "Shieldwall",
      "Q • Guard for 1.2s. Time the first 0.3s to parry and counter nearby foes.",
    ],
    ["Iron Root", "Guard lasts 0.7s longer. A strong defence against a rush."],
    [
      "Riposte",
      "Parry window widens to 0.52s. Counterstrikes deal 2 more damage.",
    ],
    ["Hearth", "Your first block per guard restores 1 heart."],
    ["Mirror Steel", "Guard reflects enemy shots back across the battlefield."],
    ["Last Stand", "Survive one lethal hit per stage with 2 hearts."],
    [
      "Valkyrie’s Oath",
      "Perfect parries unleash a second, wider shockwave and restore 30 spirit.",
    ],
    [
      "Gale Step",
      "E • Dash through enemies and deal 2 damage. Use in the air to cross gaps.",
    ],
    ["Tailwind", "Dash lasts longer and carries you farther."],
    ["Storm Edge", "Dash hits deal 2 additional damage."],
    ["Updraft", "Dashing in midair restores your Echo Feather jump."],
    ["Forked Sky", "Your dash arcs lightning into the nearest enemy ahead."],
    ["Second Wind", "Reduces dash cooldown from 2.2s to 1.2s."],
    [
      "Thunderhead",
      "End each dash with a lightning blast that hits nearby enemies.",
    ],
    [
      "Ember Sigil",
      "R • Lay a burning rune at your feet. It pulses for 3 seconds.",
    ],
    [
      "Deep Well",
      "Gain 40 maximum spirit and regenerate 4 extra spirit per second.",
    ],
    ["Wildfire", "Rune pulses reach 50% farther."],
    ["Blood Ink", "Every killing blow restores 12 spirit."],
    ["Searing Script", "Rune pulses deal one additional damage."],
    ["Quiet Mind", "All three combat abilities cost 30% less spirit."],
    [
      "Raven Pact",
      "Pip sends a seeking bolt at a nearby enemy with each rune pulse.",
    ],
  ];
  const parents = [[], [0], [0], [1], [2], [3], [4]];
  const learned = (i) => D.skills.includes(i);
  const freeSkills = () => Math.max(0, D.level + 2 - D.skills.length);
  const canLearn = (i) => parents[i % 7].every((v) => learned(i - (i % 7) + v));
  const skillXY = [
    [115, 74],
    [67, 113],
    [163, 113],
    [67, 152],
    [163, 152],
    [67, 191],
    [163, 191],
  ];
  const arsenal = [
    ["Fjord blade", "Balanced three-hit combo.", 0],
    ["Boar spear", "Long thrust. Reach enemies from 72 pixels away.", 40],
    ["Hewer", "Slow, heavy swing. +1 damage and hits behind you.", 55],
    ["Yew bow", "X fires fast arrows. Close strikes still open caches.", 65],
    [
      "Hrimfang",
      "Freezes common foes into stepping stones. +1 melee damage.",
      "Crown of Winter",
    ],
    ["Skybreaker", "Long spear. Hits arc to a second enemy.", "The Hollow Oak"],
    [
      "Ash Eater",
      "Heavy axe. Finishers ignite the ground.",
      "The Hanging Forge",
    ],
    ["Boughsong", "Three spectral arrows with every shot.", "Moonlit Warrens"],
    ["Wayfarer", "Light leather. No bonuses.", 0],
    ["Harbour mail", "+2 maximum hearts.", 45],
    ["Pine scout", "+10% running speed.", 50],
    ["Seer’s robes", "+6 spirit per second.", 60],
    ["Sun Guard", "+3 hearts. Melee hits return 4 spirit.", "Mossbell Village"],
    [
      "Rimeplate",
      "+2 hearts. Hitting Alice freezes nearby common enemies.",
      "All eight heirlooms",
    ],
    [
      "Starweave",
      "+30 spirit. Abilities recharge 25% faster.",
      "All four letters",
    ],
  ];
  const goods = [
      ...arsenal,
      ...kit,
      ...designs.map(([name, body]) => [name, body, "Brokk’s forge"]),
      ...treasures,
    ],
    shopList = [18, 19, 20, 1, 2, 3, 9, 10, 11];
  const legends = [4, 5, 6, 7, 12, 13, 14];
  function owned(i) {
    if (i >= 22) return D.stash.includes(i);
    if (i >= 15) return D.bag.includes(i - 15);
    if (legends.includes(i))
      return {
        4: cleared >= 3,
        5: D.done >= 2,
        6: cleared >= 2,
        7: D.done >= 3,
        12: D.done >= 1,
        13: recovered.size === 8,
        14: echoes.size === 4,
      }[i];
    return i === 0 || i === 8 || D.stash.includes(i);
  }
  const equipped = (i) =>
    i < 8 || (i >= 22 && i <= 25)
      ? D.weapon === i
      : i < 15 || i === 26
        ? D.armour === i
        : wear(i - 15);
  const slot = (i) =>
    i < 8 || (i >= 22 && i <= 25)
      ? "Weapon"
      : i < 15 || i === 26
        ? "Armour"
        : "Accessory";
  const weaponType = () =>
    D.weapon >= 22
      ? [0, 1, 3, 1][D.weapon - 22]
      : [0, 1, 2, 3, 0, 1, 2, 3][D.weapon];
  const lifeBonus = () =>
    Number(E.mail.includes(D.armour)) +
    ({ 9: 2, 12: 3, 13: 2, 26: 2 }[D.armour] || 0);
  const spiritMax = () =>
    100 +
    15 * Number(charter(3, 1)) +
    10 * Number(bond(3, 1)) +
    15 * Number(bond(5, 1)) +
    40 * Number(learned(15)) +
    30 * Number(D.armour === 14);
  function newBattle() {
    battle = {
      mana: spiritMax(),
      fury:
        15 * Number(hasLegacy(0)) +
        12 * Number(charter(0, 1)) +
        15 * Number(bond(0, 2)) +
        10 * Number(bond(1, 1)),
      cool: [0, 0, 0, 0],
      dawn: 0,
      cd: [0, 0, 0],
      guard: 0,
      perfect: 0,
      blocked: false,
      last: false,
      dash: 0,
      dir: 1,
      targets: new Set(),
      circles: [],
      arcs: [],
      plates: [],
      lastFire: 0,
    };
  }
  function equipItem(i) {
    if (!owned(i)) return flash("Find this item first");
    if (i < 8 || (i >= 22 && i <= 25)) D.weapon = i;
    else if (i < 15 || i === 26) D.armour = i;
    else D.wear = equipped(i) ? -1 : i - 15;
    if (screenFrom === "play") {
      p.hp = Math.min(maxHP(), p.hp);
      battle.mana = Math.min(battle.mana, spiritMax());
    }
    saveRPG();
    playCollectSFX();
    flash(equipped(i) ? "Equipped • " + goods[i][0] : "Accessory removed");
  }
  function skillScreen() {
    returnMenu = state;
    state = "skills";
    toastEnd = 0;
    silence();
  }
  function learn() {
    const i = branch * 7 + node;
    if (learned(i)) return flash("Already learned");
    if (!canLearn(i))
      return flash(
        "Learn " + talents[branch * 7 + parents[node][0]][0] + " first",
      );
    if (!freeSkills()) return flash("Level up to earn another point");
    D.skills.push(i);
    saveRPG();
    playCheckpointSFX();
    flash(talents[i][0] + " learned");
  }
  function respec() {
    if (
      returnMenu === "play" ||
      (returnMenu === "sheet" && screenFrom === "play")
    )
      return flash("Reset on either world map");
    D.skills = [];
    saveRPG();
    flash("All skill points returned");
  }
  function icon(i, x, y, w) {
    const a = icons.width / 5,
      b = icons.height / 5;
    g.drawImage(icons, (i % 5) * a, Math.floor(i / 5) * b, a, b, x, y, w, w);
  }
  function outfit(i, x, y, w) {
    let a = armourFaces.width / 3,
      b = armourFaces.height / 3;
    g.drawImage(
      armourFaces,
      (i % 3) * a,
      Math.floor(i / 3) * b,
      a,
      b,
      x,
      y,
      w,
      w,
    );
  }
  function wire(x, y, a, b, c, w = 1) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(a, b);
    g.stroke();
  }
  function paintSkills() {
    rect(0, 0, W, H, ink);
    panel(5, 5, 470, 260);
    trees.forEach((name, i) => {
      if (branch === i) rect(12 + i * 153, 11, 150, 29, "#473653");
      icon(22 + i, 15 + i * 153, 12, 26);
      text(name, 97 + i * 153, 30, 12, hues[i]);
    });
    const c = hues[branch],
      k = branch * 7 + node;
    for (let [j, [x, y]] of skillXY.entries()) {
      for (let prev of parents[j])
        wire(
          x,
          y,
          ...skillXY[prev],
          learned(branch * 7 + j) ? c : "#605571",
          3,
        );
    }
    for (let [j, [x, y]] of skillXY.entries()) {
      const id = branch * 7 + j,
        filled = learned(id);
      if (node === j) rect(x - 19, y - 18, 38, 36, c);
      rect(x - 16, y - 15, 32, 30, filled ? "#583347" : "#202241");
      icon(
        j === 0
          ? 22 + branch
          : [
              [9, 0, 16, 13, 12, 15],
              [18, 1, 23, 5, 7, 6],
              [17, 6, 4, 11, 14, 20],
            ][branch][j - 1],
        x - 12,
        y - 12,
        24,
      );
      if (filled) text("✓", x + 12, y + 12, 11, cyan);
      else if (!canLearn(id)) rect(x - 16, y - 15, 32, 30, "#0d0d2266");
    }
    wire(222, 50, 222, 213, "#655478");
    text("SKILL POINTS   " + freeSkills(), 239, 66, 11, gold, "left");
    text(talents[k][0], 239, 91, 17, c, "left", "Georgia");
    printLines(talents[k][1], 239, 112, 215, 10);
    text(
      learned(k)
        ? "LEARNED"
        : canLearn(k)
          ? "ENTER • Learn for 1 point"
          : "Needs " + talents[branch * 7 + parents[node][0]][0],
      239,
      181,
      10,
      gold,
      "left",
    );
    text(
      ["Q • Guard", "E • Dash", "R • Rune"][branch] +
        "    " +
        cost(branch) +
        " spirit",
      239,
      201,
      10,
      c,
      "left",
    );
    text(
      clock < toastEnd
        ? toast
        : "◀ ▶ Path    ↑ ↓ Skill    Enter or tap twice to learn",
      240,
      229,
      10,
    );
    text("Backspace • Reset", 108, 251, 10, gold);
    text("K / Esc • Return", 366, 251, 10, cyan);
  }
  function gearIcon(i, x, y, w) {
    if (i >= 25) sprite(seaAtlas, i - 13, x + w / 2, y + w, w);
    else if (i >= 22) emberIcon(i - 22, x, y, w);
    else icon(i, x, y, w);
  }
  function inventory() {
    const i = focusGear,
      entry = goods[i],
      legend = i >= 22 || legends.includes(i);
    outfit(D.armour === 26 ? 5 : D.armour - 8, 17, 51, 104);
    text("ALICE   Lv " + D.level, 69, 170, 11, gold);
    [D.weapon, D.armour, D.wear < 0 ? -1 : D.wear + 15].forEach((v, j) => {
      rect(17 + j * 36, 179, 32, 32, "#4b4360");
      if (v >= 0) gearIcon(v, 18 + j * 36, 180, 30);
    });
    for (let n = 0; n < goods.length; n++) {
      let x = 130 + (n % 7) * 31,
        y = 50 + Math.floor(n / 7) * 36;
      rect(
        x,
        y,
        30,
        30,
        n === i
          ? white
          : equipped(n)
            ? cyan
            : n >= 22 || legends.includes(n)
              ? gold
              : "#564365",
      );
      rect(x + 2, y + 2, 26, 26, ink);
      gearIcon(n, x + 2, y + 2, 26);
      if (!owned(n)) rect(x + 2, y + 2, 26, 26, "#0a0d2675");
      if (equipped(n)) text("✓", x + 27, y + 30, 11, cyan);
    }
    gearIcon(i, 366, 49, 72);
    text(slot(i).toUpperCase(), 402, 136, 10, cyan);
    text(
      legend ? "LEGENDARY" : owned(i) ? "OWNED" : "LOCKED",
      402,
      152,
      10,
      legend ? gold : white,
    );
    text(
      equipped(i) ? "EQUIPPED" : owned(i) ? "ENTER • USE" : "",
      402,
      172,
      10,
      gold,
    );
    text(
      entry[0] +
        (E.mail.includes(i)
          ? " • Reinforced"
          : E.edges.includes(i)
            ? " • Tempered"
            : ""),
      134,
      201,
      13,
      legend ? gold : white,
      "left",
    );
    const where =
      i >= 25
        ? towns[i - 19]
        : i >= 22
          ? "Emberlands"
          : i >= 15
            ? [
                "Runa",
                "Elder Alder",
                "Siv",
                "Smith",
                "Smith",
                "Smith",
                "Sky pier",
              ][i - 15]
            : legend
              ? entry[2]
              : "Smith • " + smithPrice(i) + " g";
    text(
      owned(i) ? entry[1] : "Find at " + where + " • " + entry[1],
      240,
      224,
      9,
      white,
    );
    text(
      clock < toastEnd
        ? toast
        : "Arrows • Inspect   Enter • Equip   Tab • Page   I • Close",
      240,
      247,
      10,
      cyan,
    );
  }
  function gearMove(h, v) {
    focusGear = (focusGear + h + v * 7 + goods.length) % goods.length;
    toastEnd = 0;
  }
  function combatMenus(ok, h, v) {
    if (state === "skills") {
      if (hit("pause") || hit("skills")) state = returnMenu;
      else if (hit("refund")) respec();
      else if (h) {
        branch = (branch + h + 3) % 3;
        node = 0;
        toastEnd = 0;
      } else if (v) {
        node = (node + v + 7) % 7;
        toastEnd = 0;
      } else if (ok) learn();
      return true;
    }
    if (
      hit("skills") &&
      ["sheet", "map", "continent", "play", "east", "sea", "home"].includes(
        state,
      )
    ) {
      skillScreen();
      return true;
    }
    if (state !== "sheet") return false;
    if (hit("pack") || hit("pause")) state = screenFrom;
    else if (hit("chart") || hit("next") || hit("prev")) {
      tab = (tab + (hit("prev") ? 4 : 1)) % 5;
      row = 0;
      toastEnd = 0;
    } else if (tab === 1) {
      if (h || v) gearMove(h, v);
      else if (ok) equipItem(focusGear);
    } else if (h) {
      tab = (tab + h + 5) % 5;
      row = 0;
      toastEnd = 0;
    } else if (v) row = (row + v + rows()) % rows();
    else if (ok) sheetAction();
    return true;
  }
  function skillTap(x, y) {
    if (state === "skills") {
      if (y < 44) {
        branch = clamp(Math.floor(x / 158), 0, 2);
        node = 0;
        toastEnd = 0;
      } else if (y > 236) {
        if (x < 221) respec();
        else state = returnMenu;
      } else if (x > 220 && y > 156) learn();
      else
        skillXY.forEach(([a, b], i) => {
          if (abs(a - x) < 22 && abs(b - y) < 20) {
            if (i === node) learn();
            else {
              node = i;
              toastEnd = 0;
            }
          }
        });
      return true;
    }
    if (state !== "sheet") return false;
    if (y < 40) {
      const next = clamp(Math.floor((x - 10) / 77), 0, 5);
      if (next === 5) skillScreen();
      else {
        tab = next;
        row = 0;
        toastEnd = 0;
      }
      return true;
    }
    if(tab===4){
      if(y>=244)state=screenFrom;
      else if(y>=62&&y<207&&x<187){row=Math.floor((y-62)/29);toastEnd=0;}
      else if(y>=220)makeLegacy();
      return true;
    }
    if (tab === 1) {
      const col = Math.floor((x - 130) / 31),
        r = Math.floor((y - 50) / 36),
        i = r * 7 + col;
      if (y > 235) state = screenFrom;
      else if (col >= 0 && col < 7 && r >= 0 && i < goods.length) {
        if (focusGear === i) equipItem(i);
        else {
          focusGear = i;
          toastEnd = 0;
        }
      } else if (x >= 349 && y < 182) equipItem(focusGear);
      return true;
    }
    return false;
  }
  const cost = (i) => Math.round([24, 26, 40][i] * (learned(19) ? 0.7 : 1));
  function spirit(n) {
    battle.mana = Math.min(spiritMax(), battle.mana + n);
  }
  function pulse(x, y, r, n, col) {
    battle.circles.push({ x, y, r, col, t: 0.3 });
    for (let e of foes)
      if (e.hp > 0 && abs(e.y - y) < 55 && abs(e.x - x) < r) damage(e, n);
  }
  function arc(x, y, skip, damageN, forward = false) {
    const victim = foes
      .filter(
        (e) =>
          e !== skip &&
          e.hp > 0 &&
          abs(e.y - y) < 60 &&
          abs(e.x - x) < 165 &&
          (!forward || (e.x - x) * p.d >= 0),
      )
      .sort((a, b) => abs(a.x - x) - abs(b.x - x))[0];
    if (!victim) return;
    battle.arcs.push({
      x,
      y: y - 17,
      a: victim.x,
      b: victim.y - victim.h * 0.5,
      t: 0.21,
    });
    damage(victim, damageN);
    sweep(900, 80, 0.15, 0.25);
  }
  function guardHit() {
    if (battle.blocked) return;
    battle.blocked = true;
    if (learned(3)) p.hp = Math.min(maxHP(), p.hp + 1);
    if (battle.perfect > 0) {
      pulse(p.x, p.y, 80, learned(2) ? 4 : 2, gold);
      if(hasLegacy(4)) spirit(20);
      flash(hasLegacy(4)?"Perfect parry • +20 spirit":"Perfect parry!");
      if (learned(6)) {
        pulse(p.x, p.y, 141, 2, white);
        spirit(30);
      }
    }
    burst(p.x, p.y - 14, gold);
    sample("cut", 0.75);
  }
  function castArt(i) {
    if (!learned(i * 7)) return flash("K • Learn " + talents[i * 7][0]);
    if (battle.cd[i] > 0) return;
    if (battle.mana < cost(i)) return flash("Spirit recharging");
    battle.mana -= cost(i);
    battle.cd[i] =
      [3.6, learned(12) ? 1.2 : 2.2, 5][i] * (D.armour === 14 ? 0.75 : 1);
    if (i === 0) {
      battle.guard = (learned(1) ? 1.9 : 1.2) + (bond(3, 2) ? 0.3 : 0);
      battle.perfect = (learned(2) ? 0.52 : 0.3) + (bond(4, 1) ? 0.1 : 0);
      battle.blocked = false;
      sweep(350, 820, 0.28, 0.23);
    }
    if (i === 1) {
      if (bond(4, 2)) battle.cd[i] *= 0.85;
      if (charter(4, 0)) battle.cd[i] *= 0.9;
      battle.dash = learned(8) ? 0.255 : 0.17;
      battle.dir = held("left") ? -1 : held("right") ? 1 : p.d;
      p.d = battle.dir;
      p.rope = null;
      p.dive = false;
      p.inv = Math.max(p.inv, battle.dash);
      battle.targets.clear();
      if (learned(10) && !p.ground) p.air = true;
      if (learned(11)) arc(p.x, p.y, null, 2, true);
      sweep(120, 1500, 0.24, 0.2);
    }
    if (i === 2) {
      battle.sigil = { x: p.x, y: p.y, t: 3, next: 0 };
      sweep(180, 680, 0.5, 0.23);
    }
  }
  function bloodTick(dt) {
    runicTick(dt);
    const b = battle;
    spirit(
      dt *
        (8 +
          2 * Number(charter(1, 1)) +
          Number(bond(1, 2)) +
          D.stats[2] +
          4 * Number(learned(15)) +
          6 * Number(D.armour === 11)),
    );
    b.guard -= dt;
    b.perfect -= dt;
    for (let i = 0; i < 3; i++) {
      b.cd[i] = Math.max(0, b.cd[i] - dt);
      if (hit(["guard", "dash", "sigil"][i])) castArt(i);
    }
    if (b.dash > 0) {
      p.v = 435 * b.dir;
      p.u = 0;
      b.dash -= dt;
      for (let e of foes)
        if (
          e.hp > 0 &&
          !b.targets.has(e) &&
          abs(e.x - p.x) < 30 &&
          abs(e.y - p.y) < 40
        ) {
          b.targets.add(e);
          damage(e, learned(9) ? 4 : 2);
        }
      if (b.dash <= 0) {
        p.v = 0;
        if (learned(13)) pulse(p.x, p.y, 94, 3, cyan);
      }
    }
    if (b.sigil) {
      const a = b.sigil;
      a.next -= dt;
      a.t -= dt;
      if (a.next <= 0) {
        pulse(a.x, a.y, learned(16) ? 105 : 70, learned(18) ? 2 : 1, hues[2]);
        if (learned(20)) arc(pip.x, pip.y + 35, null, 2);
        a.next = 0.62;
      }
      if (a.t <= 0) b.sigil = null;
    }
    for (let key of ["arcs", "circles"])
      b[key] = b[key].filter((v) => (v.t -= dt) > 0);
    for (let l of b.plates)
      if ((l.t -= dt) <= 0) {
        land = land.filter((q) => q !== l);
        if (p.ground === l) p.ground = null;
      }
    b.plates = b.plates.filter((l) => l.t > 0);
  }
  function frost(e) {
    if (e.boss || e.hp <= 0) return;
    e.chill = 2.4;
    burst(e.x, e.y - e.h, cyan, 8);
    let l = battle.plates.find((a) => a.src === e);
    if (!l) {
      l = { x: e.x - 23, y: e.y - e.h, w: 46, h: 6, one: true, src: e };
      battle.plates.push(l);
      land.push(l);
    }
    l.t = 2.4;
  }
  function onStrike(e) {
    if (wear(12)) spirit(5);
    if (D.weapon === 25)
      for (let slope of [-80, 80]) {
        fire(e.x + p.d * 28, e.y - 16, 290 * p.d, slope);
        shots.at(-1).power = 2;
      }
    if (D.armour === 12) spirit(4);
    if (D.weapon === 22 && p.combo === 2 && !battle.flame) {
      battle.flame = true;
      pulse(e.x, e.y, 118, 5, "#ff913f");
    }
    if (D.weapon === 23) {
      frost(e);
      for (let d of [-1, 1]) {
        fire(e.x + d * 20, e.y - 15, d * 288, 0);
        Object.assign(shots.at(-1), { power: 2, ice: true });
      }
    }
    if (D.weapon === 4) frost(e);
    if (D.weapon === 5) arc(e.x, e.y, e, 2);
    if (D.weapon === 6 && p.combo === 2 && !battle.flame) {
      battle.flame = true;
      pulse(e.x, e.y, 78, 3, "#ff812e");
    }
  }
  function bloodFX() {
    drawRunicFX();
    const b = battle;
    g.save();
    for (let l of b.plates) {
      rect(l.x, l.y, 46, 5, cyan);
      rect(l.x + 1, l.y + 4, 44, l.src.h - 4, "#88eaff77");
    }
    for (let a of b.arcs) {
      if (a.dawn) {
        wire(a.x, a.y, a.a, a.b, gold, 6);
        wire(a.x, a.y, a.a, a.b, white, 2);
        continue;
      }
      let x = a.x,
        y = a.y;
      for (let j = 1; j <= 8; j++) {
        let u = a.x + ((a.a - a.x) * j) / 8,
          v = a.y + ((a.b - a.y) * j) / 8 + (j < 8 ? (j % 2 ? 6 : -6) : 0);
        wire(x, y, u, v, cyan, 4);
        wire(x, y, u, v, white);
        x = u;
        y = v;
      }
    }
    for (let a of b.circles) {
      g.globalAlpha = clamp(a.t * 4, 0, 1);
      g.beginPath();
      g.ellipse(a.x, a.y - 7, a.r * (1 - a.t * 2), 20, 0, 0, 7);
      g.strokeStyle = a.col;
      g.lineWidth = 3;
      g.stroke();
    }
    g.globalAlpha = 1;
    if (b.sigil) {
      const a = b.sigil;
      for (let j = 0; j < 8; j++) {
        const t = (j * Math.PI) / 4 + clock;
        gem(
          a.x + Math.cos(t) * (learned(16) ? 99 : 64),
          a.y - 7 + Math.sin(t) * 9,
          4,
          hues[2],
        );
      }
      text("ᛟ", a.x, a.y - 13, 23, hues[2]);
    }
    if (b.guard > 0) {
      g.beginPath();
      g.arc(p.x, p.y - 18, 25, 0, 7);
      g.strokeStyle = b.perfect > 0 ? white : gold;
      g.lineWidth = 3;
      g.stroke();
      g.fillStyle = "#ffc24238";
      g.fill();
      gem(p.x + p.d * 23, p.y - 17, 8, gold);
    }
    if (b.dash > 0)
      for (let i = 0; i < 6; i++)
        rect(
          p.x - b.dir * (16 + i * 7),
          p.y - 4 - i * 5,
          20,
          2,
          i % 2 ? cyan : white,
        );
    g.restore();
  }
  // The forge sheet has two short rows of items above taller portraits.
  // Key just the navy matte on item rows once, never the portrait shadows.
  function cutoutSheet(img, forge) {
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0);
    const pixels = ctx.getImageData(0, 0, c.width, forge ? 537 : c.height);
    const data = pixels.data;
    for (let i = 0; i < data.length; i += 4) {
      const d = Math.max(data[i], data[i+1], Math.abs(data[i+2] - (forge ? 24 : 44)));
      const alpha = clamp((d - (forge ? 25 : 14)) / 24, 0, 1);
      data[i+3] = 255 * alpha;
      if (alpha && alpha < 1) {
        data[i] /= alpha;
        data[i+1] /= alpha;
        data[i+2] = (data[i+2] - (1-alpha) * (forge ? 24 : 44)) / alpha;
      }
    }
    ctx.putImageData(pixels, 0, 0);
    return c;
  }

  // Row order matches weaponType. Each row has its own anticipation,
  // contact and recovery timing within the existing combat window.
  let strikes, guardianArt, rivalArt;
  const beats = [
    [.18, .34, .72], [.12, .27, .64], [.16, .40, .72], [.10, .23, .56],
  ];
  const stance = [
    [0, 2, 6, 5], [1, 4, 8, 4], [0, 1, 4, 3], [0, 0, 1, 0],
  ];
  const cutTime = () => (p.combo === 2 ? .32 : .225) + (weaponType() === 2 ? .11 : 0);
  function strikePhase() {
    return p.dive ? .66 : clamp(1 - p.cut / cutTime(), 0, 1);
  }
  function poseAt(t) {
    if (p.dive) return 15;
    const type = weaponType();
    const [a, b, c] = beats[type];
    return 4 * type + (t < a ? 0 : t < b ? 1 : t < c ? 2 : 3);
  }
  function edgeLight() {
    if (D.weapon === 22 || D.weapon === 6) return "#ff803d";
    if (D.weapon === 24) return "#dd87ff";
    if (D.weapon === 7) return "#67ffbc";
    return p.combo === 2 || D.weapon === 1 ? gold : cyan;
  }
  // Local hand and blade coordinates measured on a 200-unit pose.
  // Replace only the short sword while travelling. The combat sheet
  // already includes the whole weapon and both hands in every pose.
  const grips = [
    [132,152,166,133], [133,174,167,157], [139,135,169,111], [132,155,164,135],
    [133,146,167,128], [132,155,166,141], [132,149,166,133], [133,153,165,137],
    [134,154,166,137], [134,162,167,149], [139,154,169,137], [133,154,166,139],
    [91,85,127,52], [139,137,173,124], [87,155,53,183], [134,171,165,196],
  ];
  function travelPose(f, type) {
    if (D.weapon === 0 || ride) return sprite(hero, f, 0, 0, 57);
    const [hx, hy, tx, ty] = grips[f];
    const angle = Math.atan2(ty - hy, tx - hx);
    const x = (hx - 100) * .285, y = (hy - 200) * .285 + 1;
    const mask = new Path2D(), blade = new Path2D();
    mask.rect(-50, -68, 100, 90);
    blade.rect(-.45, -2.65, 16, 5.3);
    mask.addPath(blade, new DOMMatrix().translate(x, y).rotate(angle * 180 / Math.PI));
    g.save();
    g.clip(mask, "evenodd");
    sprite(hero, f, 0, 0, 57);
    g.restore();
    g.save();
    g.translate(x, y);
    g.rotate(type === 3 ? -.78 : angle + (type === 2 && D.weapon === 2 ? 1.21 : .82));
    g.imageSmoothingEnabled = true;
    const w = [20, 34, 27, 26][type];
    if (D.weapon === 25) {
      g.scale(-1, 1);
      sprite(seaAtlas, 12, -w * .27, w * .2, w);
    } else if (type === 3) gearIcon(D.weapon, -w/2, -w/2, w);
    else gearIcon(D.weapon, -w * (D.weapon === 2 ? .35 : .23), -w * .8, w);
    g.restore();
  }
  function drawFighter(f, y) {
    const attacking = p.cut > 0 || p.dive;
    const t = strikePhase(), type = weaponType();
    const thrust = type === 1, bow = type === 3;
    const reach = attacking && !p.dive ? Math.sin(Math.PI*t) ** 2 : 0;
    const striking = attacking && !p.dive && !ride;
    const x = p.x + (striking ? p.d * stance[type][f % 4] : 0);
    const light = edgeLight();
    g.save();
    g.translate(round(x), round(y));
    g.scale(p.d,1);
    // The arc travels with the active part of the cut and trails off
    // during recovery. Keep thrusts flat and alternate the return cut.
    const sweep = clamp((t - (type === 2 ? .29 : .14)) / (type === 2 ? .46 : .61), 0, 1);
    const rise = p.combo === 1 && !p.dive && type === 0;

    const radius = p.dive ? 23 : p.combo === 2 ? 54 : 42;
    if (attacking && (!bow || p.dive) && (type !== 2 || sweep > 0) && t > .12 && t < .94) {
      g.save();
      g.translate(0,-18);
      g.globalAlpha = Math.min(1,(t-.12)*9,(.94-t)*5);
      if (thrust && !p.dive) {
        const tip = 32+36*Math.sin(Math.PI*t);
        for (let side of [-1,1])
          poly(light+"ac", 10,side*8,tip,0,tip-18,side*5);
        sparkle(tip,0,5,white);
      } else {
        if (p.dive) g.rotate(.66);
        if (rise) g.scale(1,-1);
        const head = -1.2 + 2*sweep;
        const span = Math.min(1.85,.1 + sweep*2.7);
        for (const [offset,width,color] of [[0,13,light+"45"],[0,7,light],[0,2,white],[-10,1.5,light]]) {
          g.fillStyle = color;
          g.beginPath();
          for (let j=0;j<=40;j++) {
            const q = j<=20 ? j/20 : (40-j)/20;
            const a = head - span*(1-q);
            const r = radius + offset - (j>20 ? width*Math.sin(Math.PI*q*.88)*q : 0);
            g.lineTo(r*Math.cos(a), r*.68*Math.sin(a));
          }
          g.closePath();
          g.fill();
        }
        for (let i=0;i<8;i++) {
          const a = head - span*(i/8);
          const r = radius + 2 + (i*7%9)*sweep;
          sparkle(r*Math.cos(a),r*.68*Math.sin(a),i%3 ? 1.2 : 2.6,i%2 ? white : light);
        }
      }
      g.restore();
    }
    if (striking) {
      sprite(strikes, f, 0, 0, 57);
      if (bow && f === 14) sparkle(17, -21, 2 + reach * 3, light);
    } else travelPose(f, type);
    g.restore();
  }
  function bloodHUD() {
    runeHUD();
    rect(8, 28, 95, 4, ink);
    rect(9, 29, (93 * battle.mana) / spiritMax(), 2, cyan);
    for (let i = 0; i < 3; i++) {
      const x = 10 + i * 31;
      rect(x, 34, 29, 13, "#12132dcc");
      text(
        ["Q", "E", "R"][i] +
          (battle.cd[i] > 0
            ? " " + Math.ceil(battle.cd[i])
            : learned(i * 7)
              ? " ◆"
              : " –"),
        x + 14,
        44,
        9,
        learned(i * 7) && battle.mana >= cost(i) ? hues[i] : "#acacc6",
      );
    }
  }

  function saveRPG() {
    try {
      localStorage.setItem("alice-continent-1", JSON.stringify(D));
    } catch {
      flash("Storage unavailable • session only");
    }
  }
  function flash(s) {
    toast = s;
    toastEnd = clock + 2.7;
  }
  // Restarts share the same allowance. A successful crossing refreshes it.
  // Contracts, bosses, crafting and first discoveries always pay in full.
  function fieldPay(kind,xp,gold,limit) {
    const key=chapterIndex()+"-"+kind;
    const record=D.proceeds[key];
    const count=record?.day===civic.day?record.count:0;
    if(count>=limit)return false;
    D.proceeds[key]={day:civic.day,count:count+1};
    earn(xp,gold);
    return true;
  }
  function earn(xp, cash) {
    D.coin += cash;
    if (D.level < 16) D.xp += xp + Number(wear(6) && cash > 0);
    while (D.level < 16 && D.xp >= needed()) {
      D.xp -= needed();
      D.level++;
      D.points++;
      if(D.level===16) D.xp=0;
      flash("Level " + D.level + " • +1 training / +1 path");
      playCheckpointSFX();
    }
    saveRPG();
  }
  const countJob = (i) => [1, 2, 4].filter((b) => D.bits[i] & b).length;
  function portraitW(i, x, y, w) {
    const a = folk.width / 3,
      b = folk.height / 3;
    g.drawImage(folk, (i % 3) * a, Math.floor(i / 3) * b, a, b, x, y, w, w);
  }
  function conversation(i, title, line, next, action = "Continue") {
    silence();
    kinChat = state === "home";
    seaChat = state === "sea";
    eastChat = state === "east";
    const key = spokenPart(line);
    if (key) readLine(key);
    dialog = { i, title, line, next, action, key };
    state = "chat";
  }
  function paintChat() {
    if (region >= 0) scene();
    else if (kinChat) paintHome();
    else if (seaChat) drawSea();
    else if (eastChat) drawEast();
    else drawContinent();
    rect(0, 0, W, H, "#080c26ae");
    panel(12, 108, 456, 151);
    if (dialog.i === 20) face(22, 122, 114, 0);
    else if (dialog.i >= 21) sprite(guardianArt[3], (dialog.i - 20) * 4, 77, 232, 110);
    else if (dialog.i >= 16) citizen(24 + dialog.i - 16, 77, 232, 116, 1, "talk");
    else if (dialog.i >= 13)
      sprite(guardianArt[(dialog.i - 3) >> 2], ((dialog.i - 3) % 4) * 4, 78, 232, 113);
    else if (dialog.i >= 10) emberIcon(dialog.i - 4, 22, 122, 114);
    else if (dialog.i === 9) raven(77, 227, 104, 1, "talk");
    else if (dialog.i >= 0 && dialog.i < 4)
      citizen(17 + dialog.i, 77, 232, 116, 1, "talk");
    else portraitW(dialog.i, 22, 122, 114);
    text(dialog.title, 149, 134, 15, gold, "left", "Georgia");
    printLines(dialog.line, 149, 154, 304, 10);
    if (dialog.key) text("V • Replay", 76, 246, 9, gold);
    text("ENTER / TAP • " + dialog.action, 450, 245, 10, cyan, "right");
  }
  function continent() {
    if (state === "map") backStage = stage;
    silence();
    chamber = null;
    sight = -1;
    region = -1;
    stage = backStage;
    state = "continent";
    boat = docks[port];
    if (!D.story)
      conversation(
        9,
        "Pip • westbound",
        "Spring at last. The ferryman’s been sailing all week without a single passenger. I know a place where the river goes under the trees. And yes, I know who lives there.",
        () => {
          D.story = true;
          saveRPG();
          state = "continent";
        },
        "Sail to Mossbell",
      );
  }
  function job(i, inLevel = false) {
    if (i > D.done) return flash("Clear " + towns[i - 1] + " first");
    const [quest, , start, end] = side[i],
      j = D.jobs[i],
      paid = j !== 2 && D.bits[i] === 7;
    conversation(
      i,
      locals[i] + " • " + quest,
      j === 2
        ? end
        : paid
          ? end + " Take the " + kit[i][0] + "."
          : start + " Found " + countJob(i) + "/3.",
      () => {
        if (paid) {
          D.jobs[i] = 2;
          D.bag.push(i);
          earn(65, 30);
          flash(kit[i][0] + " • I to equip");
        } else if (!j) {
          D.jobs[i] = 1;
          saveRPG();
          flash("Quest accepted • " + quest);
        }
        state = inLevel ? "play" : "continent";
      },
      paid ? "Claim reward" : !j ? "Accept quest" : "Close",
    );
  }
  function visit() {
    if (port > D.done) return flash("Clear " + towns[port - 1] + " first");
    conversation(
      port,
      locals[port],
      briefs[port] + " " + missions[port],
      () => level(3, port),
      "Explore",
    );
  }
  function finishWood() {
    let n = region;
    const first = D.done === n;
    if (first) {
      D.done++;
      earn(90, 45);
    }
    playExitSFX();
    conversation(
      n === 2 ? 9 : n,
      first ? "Crossing cleared  •  +90 XP  +45 coins" : towns[n],
      [
        "The mill’s turning! A passenger left this branch on the dock. It’s growing towards the oak, even in the dark.",
        "The old trail is open. Something below the Warrens is counting the dead. Listen for the chime of a silver coin.",
        "I used to carry his ledger. Every name I crossed out bought me another day in the sun. Then I saw Finn’s name. Alice… I stole the book.",
      ][n],
      () => {
        continent();
        flash(
          countJob(n) === 3 && D.jobs[n] !== 2
            ? "X • return to " + locals[n]
            : "Crossing restored",
        );
      },
      first ? "Legendary • " + goods[[12, 5, 7][n]][0] : "Return to the map",
    );
  }
  function sheet(shop = false) {
    screenFrom = state;
    tab = shop ? 3 : 0;
    row = 0;
    state = "sheet";
    silence();
    toastEnd = 0;
  }
  const pages = ["TRAIN", "GEAR", "QUESTS", "SMITH", "HOARD", "K • PATHS"];
  function rows() {
    if(tab===4)return legacies.length;
    return tab === 0
      ? 4
      : tab === 1
        ? goods.length
        : tab === 3
          ? shopList.length
          : 3;
  }
  function smithPrice(i){
    return Math.ceil(goods[i][2]*(100-discount(1))/100);
  }
  function sheetAction() {
    if(tab===4)return makeLegacy();
    if (tab === 0) {
      if (!D.points) return flash("Gain XP to earn a point");
      if (D.stats[row] >= 4) return flash("Attribute mastered");
      D.stats[row]++;
      D.points--;
      if (row === 3 && screenFrom === "play") p.hp++;
    } else if (tab === 1) {
      return equipItem(focusGear);
    } else if (tab === 2) {
      if (screenFrom !== "continent")
        return flash("Visit Whisperwood to speak to locals");
      port = row;
      state = "continent";
      job(port);
      return;
    } else {
      let i = shopList[row],
        price = smithPrice(i);
      if (screenFrom !== "continent")
        return flash("Trade on the Whisperwood map");
      if (owned(i)) return flash("Already owned");
      if (D.coin < price)
        return flash("Need " + (price - D.coin) + " more coins");
      D.coin -= price;
      if (i >= 15) D.bag.push(i - 15);
      else D.stash.push(i);
      flash("Purchased • equip in Gear");
    }
    saveRPG();
    playCollectSFX();
  }
  function drawShop() {
    const i = shopList[row];
    text("BROKK’S SMITHY   •   " + D.coin + " gold"+(discount(1)?"   •   "+discount(1)+"% off":""), 240, 52, 11, gold);
    icon(i, 23, 68, 90);
    text(slot(i), 68, 174, 10, cyan);
    shopList.forEach((n, j) => {
      let y = 60 + j * 16;
      if (row === j) rect(124, y, 337, 16, "#375273");
      text(goods[n][0], 132, y + 12, 10, row === j ? gold : white, "left");
      text(
        owned(n) ? "Owned" : smithPrice(n) + " g",
        453,
        y + 12,
        10,
        cyan,
        "right",
      );
    });
    text(clock < toastEnd ? toast : goods[i][1], 240, 218, 10, gold);
    text("↑ ↓ Inspect   •   Enter / tap twice to buy", 240, 234, 9);
    text("I / ESC / TAP HERE TO CLOSE", 240, 251, 10, cyan);
  }
  function drawSheet() {
    rect(0, 0, W, H, ink);
    panel(7, 5, 466, 259);
    pages.forEach((s, i) => {
      if (tab === i) rect(12 + i * 77, 12, 73, 23, "#593a5e");
      text(s, 48 + i * 77, 28, 10, tab === i ? gold : white);
    });
    if (tab === 4) return treasury();
    if (tab === 1) {
      inventory();
      return;
    }
    if (tab === 3) {
      drawShop();
      return;
    }
    text(
      "Lv " +
        D.level +
        "    XP " +
        (D.level >= 16 ? "MAX" : D.xp + "/" + needed()) +
        "    " +
        D.points +
        " pts    " +
        D.coin +
        " coins",
      240,
      52,
      11,
      cyan,
    );
    if (tab === 0) outfit(D.armour === 26 ? 5 : D.armour - 8, 21, 68, 100);
    else portraitW(tab === 3 ? 3 : tab === 1 ? 4 : row, 21, 68, 100);
    text(
      tab === 0
        ? "ALICE"
        : tab === 3
          ? "BROKK"
          : tab === 1
            ? "SATCHEL"
            : locals[row],
      71,
      182,
      10,
      gold,
    );
    for (let i = 0; i < rows(); i++) {
      let item = tab === 1 ? D.bag[i] : i + 3;
      const name =
        tab === 0
          ? stats[i] + "   " + D.stats[i] + "/4"
          : tab === 2
            ? side[i][0]
            : kit[item]?.[0] || "No gear yet";
      const mark =
        tab === 0
          ? "+"
          : tab === 2
            ? D.jobs[i] === 2
              ? "DONE"
              : countJob(i) + "/3"
            : tab === 3
              ? D.bag.includes(item)
                ? "OWNED"
                : kit[item][2] + " g"
              : wear(item)
                ? "WORN"
                : "";
      let y = 64 + i * 19;
      if (i === row) rect(132, y, 326, 19, "#385278");
      text(name, 140, y + 15, 11, i === row ? gold : white, "left");
      text(mark, 450, y + 15, 10, cyan, "right");
    }
    const detail =
      tab === 0
        ? benefits[row]
        : tab === 2
          ? towns[row] +
            " • " +
            side[row][1] +
            (D.jobs[row] === 0
              ? " • speak to local"
              : D.jobs[row] === 2
                ? " • complete"
                : " • return at 3/3")
          : kit[tab === 1 ? D.bag[row] : row + 3]?.[1] || "One accessory slot";
    if(tab===0){
      rect(133,154,324,5,ink);
      rect(133,154,324*(D.level>=16?1:D.xp/needed()),5,cyan);
      text("K • "+freeSkills()+" path points    HOARD • "+D.legacies.length+"/5",295,181,10,cyan);
    }
    text(clock < toastEnd ? toast : detail, 240, 211, 10, gold);
    text(
      "◀ ▶ Page   ↑ ↓ Select   ENTER / tap • " +
        ["Train", "Equip", "Talk", "Buy"][tab],
      240,
      232,
      10,
    );
    text("I / ESC / TAP HERE TO CLOSE", 240, 251, 10, cyan);
  }
  const route = [
    [108, 172],
    [151, 180],
    [204, 171],
    [243, 147],
    [288, 148],
    [311, 130],
    [279, 115],
    [304, 100],
    [278, 88],
    [304, 100],
    [279, 115],
    [311, 130],
    [288, 148],
    [349, 159],
    [394, 163],
    [423, 151],
  ];
  const docks = [0, 8, 15];
  function drawContinent() {
    g.drawImage(atlas, 0, 0, W, H);
    for (let i = 0; i < 48; i++) {
      const x = (i * 137 + clock * 7) % 480,
        y = 220 + ((i * 23) % 47);
      if (x > 130) rect(x, y, 3 + Math.sin(i + clock) * 2, 1, "#bdfffd9a");
    }
    for (let i = 0; i < 3; i++) {
      let [x, y] = route[docks[i]],
        w = [78, 74, 78][i];
      panel(x - w / 2, y - 50, w, 17);
      text(
        ["MOSSBELL", "HOLLOW OAK", "WARRENS"][i],
        x,
        y - 38,
        10,
        port === i ? gold : white,
      );
      gem(
        x,
        y - 27 + 2 * Math.sin(clock * 3),
        6,
        D.done > i ? cyan : D.done === i ? gold : "#907f91",
      );
      if (D.jobs[i] === 1)
        text(D.bits[i] === 7 ? "!" : "?", x + 14, y - 22, 13, gold);
    }
    discoveries();
    const i = Math.floor(boat),
      a = route[i],
      b = route[i + 1] || a,
      t = boat - i,
      x = a[0] + (b[0] - a[0]) * t,
      y = a[1] + (b[1] - a[1]) * t;
    sprite(
      hero,
      boat === docks[port] ? 0 : 4 + (Math.floor(clock * 9) % 8),
      x,
      y,
      32,
      boat > docks[port] ? -1 : 1,
    );
    raven(x - 16, y - 17, 21, boat > docks[port] ? -1 : 1,
      boat === docks[port] ? "hover" : "flight");
    for (let i = 0; i < 3; i++) {
      panel(5 + 159 * i, 5, 152, 21);
      text(
        ["F • FJORDS", "I • ALICE   K • PATHS", "B • SMITH   " + D.coin + " g"][
          i
        ],
        81 + i * 159,
        19,
        10,
        i === 1 ? gold : white,
      );
    }
    panel(6, 205, 468, 60);
    portraitW(port, 11, 210, 50);
    text(sight < 0 ? towns[port] : sites[sight][2], 69, 220, 12, gold, "left");
    text(
      sight >= 0
        ? D.sites > sight
          ? "FOUND"
          : "DISCOVERY"
        : D.done > port
          ? "RESTORED"
          : port === D.done
            ? "OPEN"
            : "SEALED",
      461,
      220,
      10,
      cyan,
      "right",
    );
    text(
      sight >= 0
        ? sites[sight][4] +
            " • " +
            (D.sites > sight ? "Visited" : sites[sight][6])
        : clock < toastEnd
          ? toast
          : port > D.done
            ? "Restore " + towns[port - 1] + " to open this road."
            : D.jobs[port] === 1
              ? side[port][0] +
                " • " +
                countJob(port) +
                "/3   •   X to visit " +
                locals[port]
              : missions[port].split(".")[0],
      69,
      237,
      9,
      white,
      "left",
    );
    text(
      sight >= 0
        ? "◀ ▶ Sites    ↓ Roads    ENTER / TAP • Visit"
        : "◀ ▶ Travel    ↑ Sites    X • Talk    ENTER • Explore",
      69,
      254,
      10,
      cyan,
      "left",
    );
  }
  function selectPort(i) {
    port = clamp(i, 0, 2);
    toastEnd = 0;
    playNote(660, 0.08);
  }
  function woodKeys(ok, dt) {
    if (worldKeys(ok, dt)) return true;
    if (campKeys(ok)) return true;
    if (state === "chat") {
      if (ok || hit("pause")) {
        silence();
        dialog.next();
      } else if (hit("voice") && dialog.key) readLine(dialog.key);
      return true;
    }
    const h = Number(hit("right")) - Number(hit("left")),
      v = Number(hit("down")) - Number(hit("up"));
    if (combatMenus(ok, h, v)) return true;
    if (
      ["play", "continent", "map", "east", "sea", "home"].includes(state) &&
      hit("pack")
    ) {
      sheet();
      return true;
    }
    if (eKeys(ok, h, v)) return true;
    if (seaKeys(ok && !hit("sword"), h, v, dt)) return true;
    if (emberKeys(ok, h, v, dt)) return true;
    if (state === "map" && hit("ferry")) {
      continent();
      return true;
    }
    if (state !== "continent") return false;
    if (hit("ferry") || hit("pause")) overworld();
    else if (hit("smith")) sheet(true);
    else if (v) sight = v > 0 ? -1 : port;
    else if (h && sight >= 0) sight = (sight + 3 + h) % 3;
    else if (ok && sight >= 0) discovery(sight);
    else if (h) selectPort(port + h);
    else if (hit("sword")) job(port);
    else if (ok) visit();
    boat += clamp(docks[port] - boat, -0.095, 0.095);
    return true;
  }
  function woodTap(x, y) {
    if (state === "sheet") {
      if (tab === 3 && y >= 60 && y < 204 && x >= 124) {
        const j = Math.floor((y - 60) / 16);
        if (j === row) sheetAction();
        else {
          row = j;
          toastEnd = 0;
        }
        return true;
      }
      if (tab === 3 && y < 220) return true;
      if (y < 40) {
        tab = clamp(Math.floor((x - 10) / 113), 0, 3);
        row = 0;
        toastEnd = 0;
      } else if (y >= 239) state = screenFrom;
      else if (y >= 64 && y < 64 + 19 * rows() && x >= 130) {
        row = Math.floor((y - 64) / 19);
        sheetAction();
      } else if (y >= 215) sheetAction();
      return true;
    }
    if (state === "map" && y < 32 && x >= 275 && x < 375) {
      continent();
      return true;
    }
    if (state === "play" && y < 31 && x > 273 && x < 345) {
      sheet();
      return true;
    }
    if (state !== "continent") return false;
    if (y < 32) {
      if (x < 160) overworld();
      else sheet(x >= 320);
    } else if (y >= 204) {
      if (sight >= 0) discovery(sight);
      else if (x < 155) job(port);
      else visit();
    } else if (y > 175 && x < 76) overworld();
    else {
      let landmark = sites.findIndex(([a, b]) => Math.hypot(a - x, b - y) < 22);
      if (landmark >= 0) {
        discovery(landmark);
        return true;
      }
      sight = -1;
      let i = x < 201 ? 0 : x < 352 ? 1 : 2;
      if (i === port) visit();
      else selectPort(i);
    }
    return true;
  }
  const point = (x, y) => ({ x: x * T, y: y * T });
  function woodStage(n, { slab, ledge, shaft, mob, sign, item, trap, trail }) {
    // Floor plans run from the canopy down. Each shaft has a one-way lip.
    const sections = [
      [[11, 34], [6, 26, 44], [17, 40], [9, 32], [20, 45], [7, 36], []],
      [
        [6, 24],
        [15, 34],
        [5, 27],
        [12, 32],
        [7, 23],
        [17, 35],
        [5, 28],
        [14, 33],
        [],
      ],
      [
        [8, 34, 48],
        [17, 43],
        [6, 26],
        [14, 39, 50],
        [22, 45],
        [9, 31],
        [17, 44],
        [],
      ],
    ][n];
    const width = [52, 40, 56][n],
      floor = (j) => 9 + j * 7,
      end = sections.length - 1;
    worldW = width * T;
    worldH = (floor(end) + 3) * T;
    doors = [];
    beacons = [];
    caches = [];
    found = 0;

    moon = 0;
    spawn = point(3, floor(n === 1 ? end : 0));
    gate = point(width - 3, floor(n === 1 ? 0 : end));
    for (let [j, holes] of sections.entries()) {
      let y = floor(j),
        left = 0;
      for (let x of holes) {
        slab(left, y, x - 1 - left);
        shaft(x, y, y + 7);
        left = x + 1;
      }
      slab(left, y, width - left, j === end ? 3 : 1);
      for (let x = 3 + (j % 3); x < width - 3; x += 9) {
        if (
          !(n === 1 && j === 1 && x > 27) &&
          !holes.some((a) => abs(a - x) < 3) &&
          !sections[j - 1]?.some((a) => abs(a - x) < 3)
        ) {
          ledge(x - 2, y - 3, 4, 0, j % 3 === 1 ? 1 : 0);
          trail(x - 1, y - 3, 3);
        }
      }
    }
    const plans = [
      {
        nodes: [
          [41, 0],
          [4, 3],
          [43, 5],
        ],
        extras: [
          [2, 2],
          [49, 3],
          [3, 6],
        ],
        crates: [
          [49, 1],
          [2, 5],
        ],
        flags: [
          [30, 2],
          [24, 4],
          [23, 6],
        ],
        short: [
          [7, 0],
          [6, 4],
        ],
        rocks: [
          [22, 0],
          [35, 1],
          [11, 2],
          [27, 3],
          [34, 4],
          [15, 5],
        ],
        traps: [
          [16, 1],
          [23, 2],
          [38, 3],
          [9, 4],
          [28, 5],
        ],
      },
      {
        nodes: [
          [31, 7],
          [4, 4],
          [30, 1],
        ],
        extras: [
          [3, 7],
          [37, 4],
          [3, 0],
        ],
        crates: [
          [37, 6],
          [2, 2],
        ],
        flags: [
          [19, 6],
          [17, 4],
          [10, 1],
        ],
        short: [
          [4, 8],
          [19, 3],
        ],
        rocks: [
          [23, 8],
          [22, 7],
          [12, 6],
          [24, 5],
          [18, 4],
          [21, 3],
          [11, 2],
          [27, 1],
        ],
        traps: [
          [9, 7],
          [23, 6],
          [15, 5],
          [29, 4],
          [7, 3],
          [22, 2],
        ],
      },
      {
        nodes: [
          [51, 1],
          [5, 4],
          [50, 6],
        ],
        extras: [
          [53, 0],
          [2, 3],
          [3, 7],
        ],
        crates: [
          [52, 4],
          [4, 6],
        ],
        flags: [
          [33, 2],
          [31, 4],
          [29, 7],
        ],
        short: [
          [14, 0],
          [26, 5],
        ],
        rocks: [
          [20, 0],
          [30, 1],
          [38, 2],
          [23, 3],
          [17, 4],
          [37, 5],
          [26, 6],
        ],
        traps: [
          [40, 0],
          [12, 1],
          [16, 2],
          [33, 3],
          [38, 4],
          [19, 5],
          [35, 6],
        ],
      },
    ][n];
    const pos = ([x, j]) => point(x, floor(j));
    devices = plans.nodes.map(pos);
    errands = plans.extras.map(pos);
    if (n === 2)
      devices.push(
        ...[
          [38, 1],
          [11, 4],
          [39, 6],
        ].map(pos),
      );
    beacons = plans.flags.map(pos);
    doors = plans.short.map(pos);
    doors[0].seen = true;
    for (let [x, j] of plans.rocks) {
      slab(x, floor(j) - 2, 2, 2);
      trail(x, floor(j) - 2, 2);
    }
    for (let [x, j] of plans.traps) trap(x, floor(j), 1);
    for (let [x, j] of plans.crates) {
      if (!D.chests.includes(n + "-" + x)) item(x, floor(j), "secret");
    }
    for (let j = 0; j <= end; j++) {
      const y = floor(j),
        arena = j === (n === 1 ? 0 : end);
      for (let x = 10; x < width - (arena ? 14 : 4); x += 14) {
        if (abs(x - spawn.x / T) < 4 && y === spawn.y / T) continue;
        if (plans.rocks.some(([a, b]) => j === b && abs(a - x) < 4)) continue;
        const k = [0, 2, 5, 6, 7, 4][(j + n + x) % 6];
        mob(k, x, y, x - 3, x + 3);
      }
      if (j % 2) item(width - 2, y, "heart");
    }
    sign(
      4,
      spawn.y / T,
      [
        "Mill tunnels • ↓ at chains • Tab for sluices",
        "Climb ↑ • Seed, leaf, crown",
        "Moon dials • ↑ to shift the light",
      ][n],
    );
    mob([0, 3, 5][n], width - 6, gate.y / T, width - 12, width - 2);
    guardian = foes.pop();
    let life = [10, 16, 20][n];
    Object.assign(guardian, {
      boss: true,
      active: false,
      hp: life,
      max: life,
      h: 50,
      w: 50,
    });
    spawnPlayer();
  }
  function spawnPlayer() {
    p = {
      ...spawn,
      h: 32,
      w: 18,
      v: 0,
      u: 0,
      hp: maxHP(),
      d: 1,
      ground: land.find(
        (l) => l.y === spawn.y && l.x < spawn.x && l.x + l.w > spawn.x,
      ),
      coyote: 0,
      buffer: 0,
      drop: 0,
      inv: 1,
      cut: 0,
      combo: 0,
      chain: 0,
      bolt: 0,
      runes: 0,
    };

    pip = {
      x: p.x,
      y: p.y - 40,
      aid:
        1 +
        Number(echoes.has(2)) +
        Number(wear(5)) +
        Number(bond(0, 1)) +
        Number(charter(0, 0)),
    };
    drop = null;
    claim = false;
    cam = { x: 0, y: clamp(p.y - 166, 0, worldH - H) };
    silence();
  }
  let forest;
  const deviceName = (i) =>
    region >= 6
      ? ["Pump", "Choir", "Lure"][region - 6] + " " + (i + 1)
      : region >= 3
        ? ["Cart", "Valve", "Gear"][region - 3] + " " + (i + 1)
        : region === 0
          ? ["Mill gate", "Cellar gate", "Spillway"][i]
          : region === 1
            ? ["Seed", "Leaf", "Crown"][i]
            : i >= 3
              ? "Dial • shift light"
              : ["Azure star", "Rose star", "Azure star"][i];
  const byDevice = () =>
    devices.findIndex((a) => abs(a.x - p.x) < 29 && abs(a.y - p.y) < 28);
  function woodAction(i) {
    const a = devices[i];
    if (a.on) return tell(region === 0 ? "Already open" : "Already lit");
    if (i >= 3) {
      moon = 1 - moon;
      playNote(moon ? 523 : 392, 0.3);
      tell(moon ? "Rose moon" : "Azure moon");
      return;
    }
    if (region === 2 && moon !== i % 2)
      return tell("Wrong moon • use the nearby dial");
    if (region === 1 && p.runes !== i)
      return tell("Wake the " + deviceName(p.runes) + " first");
    a.on = true;
    p.runes++;
    fieldPay("stations",8,3,devices.length);
    playCheckpointSFX();
    burst(a.x, a.y - 20, cyan, 22);
    tell(
      taskMet()
        ? "Passage opened • follow the gold"
        : deviceName(i) + " • " + goalName(),
    );
  }
  function woodTick() {
    errands.forEach((a, i) => {
      if (
        !(D.bits[region] & (1 << i)) &&
        abs(p.x - a.x) < 19 &&
        abs(p.y - a.y) < 25
      ) {
        D.bits[region] |= 1 << i;
        earn(8, 4);
        playCollectSFX();
        tell(side[region][1] + " • " + countJob(region) + "/3");
        burst(a.x, a.y - 15, gold);
      }
    });
    if (
      !guardian.active &&
      taskMet() &&
      abs(p.y - gate.y) < 25 &&
      p.ground &&
      abs(p.x - gate.x) < 248
    ) {
      guardian.active = true;
      foes.push(guardian);
      shots = [];
      conversation(
        region + 6,
        bosses[region],
        [
          "The river feeds my pack. I will not let your boats pass.   •   Vault over the charge and strike from behind.",
          "Every toll they paid put another iron nail through my roots.   •   Jump the ground waves when the fists fall.",
          "Ask the raven who entered those names in my book.   •   Keep moving between the twin bolts.",
        ][region],
        () => {
          p.inv = 1;
          state = "play";
        },
        "Fight",
      );
    }
  }
  function atLocal() {
    return abs(p.x - 1.35 * T) < 23 && abs(p.y - crypt.entry) < 20;
  }
  function woodProps() {
    const base = crypt.entry;
    greet(17 + region, 1.35 * T, base, 49);
    text(
      D.jobs[region] === 2
        ? "✓"
        : D.jobs[region] === 1 && D.bits[region] !== 7
          ? "?"
          : "!",
      1.35 * T,
      base - 48 + Math.sin(clock * 4) * 2,
      13,
      gold,
    );
    devices.forEach(woodMechanism);
    errands.forEach(({ x, y }, i) => {
      if (!(D.bits[region] & (1 << i))) {
        let yy = y - 19 + Math.sin(clock * 3) * 3;
        sprite(questArt, region, x, yy + 17, 34);
      }
    });
  }
  function woodBG() {
    const backdrop =
      region >= 9
        ? hallows
        : region >= 6
          ? seaBG
          : region >= 3
            ? emberScenery
            : scapes;
    let h = backdrop.height / 3;
    if (seaLevel()) {
      g.drawImage(
        backdrop,
        ((backdrop.width - 400) * cam.x) / (worldW - W),
        (region - 6) * h + 4,
        400,
        h - 8,
        0,
        -cam.y * 0.04,
        560,
        342,
      );
      rect(0, 0, W, H, "#02122969");
      return;
    }
    for (let i = -1; i < 2; i++)
      g.drawImage(
        backdrop,
        0,
        (region % 3) * h,
        backdrop.width,
        h,
        Math.round(i * 828 - ((cam.x * 0.19) % 828)),
        -Math.round(cam.y * 0.04),
        828,
        342,
      );
    rect(
      0,
      0,
      W,
      H,
      region === 2 ? (moon ? "#82064a70" : "#003e6970") : "#0d112a38",
    );
    for (let i = 0; i < 46; i++)
      rect(
        (i * 197 + clock * 5) % 480,
        135 + 120 * Math.sin(i * 93 + clock * 0.35),
        2,
        2,
        i % 2 ? gold : cyan,
      );
  }
  function woodChart(scale) {
    if (region >= 9) return kinChart(scale);
    if (region >= 6) return reefChart(scale);
    if (region >= 3) return eastChart(scale);
    g.save();
    g.translate(38 - westEdge() * scale, 24);
    devices.forEach((a, i) =>
      gem(a.x * scale, a.y * scale - 4, 4, a.on ? gold : i >= 3 ? white : cyan),
    );
    errands.forEach((a, i) => {
      if (!(D.bits[region] & (1 << i)))
        gem(a.x * scale, a.y * scale - 3, 3, "#ff90e6");
    });
    g.restore();
    text(bosses[region], 267, 49, 14, gold, "left");
    printLines(missions[region], 267, 72, 188, 10);
    text(goalName(), 267, 144, 10, cyan, "left");
    text(
      "◆ " + side[region][1] + " " + countJob(region) + "/3",
      267,
      163,
      10,
      "#ff90e6",
      "left",
    );
    text("↑ Interact     ◆ Exit", 267, 185, 10, gold, "left");
    text("I • Equipment and quests", 267, 207, 10, white, "left");
    text("TAB / TAP TO RETURN", 240, 254, 10, cyan);
  }
  const sites = [
    [
      163,
      110,
      "Windmill",
      4,
      "Pip’s old rival",
      "I’ll trade you this brass key for a sack of bread. Proper bread, mind you. The last one had a weevil with a family.",
      "Return all the flour to Runa.",
      "Take the key. And mind the waterfall. The stag there collects debts.",
    ],
    [
      65,
      72,
      "Falls",
      5,
      "The keeper of rain",
      "The brass key fits a lock cut into the cliff. Behind the spray, antlers catch a strip of silver sailcloth.",
      "Bring the windmill key and restore the oak.",
      "A scrap of sky silk. The mark on the edge belongs to a ship that went down in the clouds.",
    ],
    [
      379,
      55,
      "Sky pier",
      3,
      "Brokk • shipwright",
      "The old mail skiff needs a patch. Get me silk from the falls, then get that owl off the flight path.",
      "Find sky silk and clear the Warrens.",
      "She floats! Take the pilot’s star. It earns extra experience. Next mail run’s for the Emberlands.",
    ],
  ];
  let sight = -1;
  function discovery(i) {
    const [, , , who, title, body, hint, end] = sites[i];
    const found = D.sites > i,
      can = D.sites === i && [D.jobs[0] === 2, D.done >= 2, D.done === 3][i];
    conversation(
      who,
      title,
      can || found ? end : body + " " + hint,
      () => {
        if (can) {
          D.sites++;
          if (i === 2) D.bag.push(6);
          earn(30, 15);
          flash(
            [
              "Brass key • visit the Falls",
              "Sky silk • visit the Sky pier",
              "Pilot’s star • I to equip",
            ][i],
          );
        }
        state = "continent";
        sight = -1;
      },
      can ? ["Trade bread", "Unlock", "Mend the ship"][i] : "Back",
    );
  }
  function discoveries() {
    for (let i = 0; i < 3; i++) {
      const [x, y, name] = sites[i],
        focus = sight === i;
      sprite(i===1?spoils:village,[3,3,1][i],x,y+8,focus?34:25);
      if(D.sites>i) text("✓",x+10,y,10,cyan);
      if (focus) {
        panel(x - 37, y - 27, 74, 16);
        text(name, x, y - 15, 10, gold);
      }
    }
    if (D.sites === 3) {
      const x = 327 + 75 * Math.sin(clock * 0.32),
        y = 64 + 8 * Math.cos(clock);
      sprite(village, 1, x, y, 36, Math.cos(clock * 0.32) > 0 ? 1 : -1);
    }
  }

  // R9. Each entry describes a cut through the old galleries, its sightlines,
  // then the places people use. Dimensions are in tiles, measured from the top.
  let strata, landmarks, crossings, neighbourhood;
  const chapterIndex = () => (region < 0 ? (stage + 1) % 4 : region + 4);
  const districts = [
    [
      "The bell tree",
      0,
      [
        [10, 17, 41, 6],
        [36, 25, 41, 3],
      ],
      [
        [5, 10, 0],
        [25, 8, 5],
        [17, 25, 6],
        [28, 41, 14],
      ],
    ],
    [
      "The drowned gantry",
      1,
      [
        [20, 28, 49, 4],
        [42, 28, 42, 5],
      ],
      [
        [5, 18, 1],
        [28, 18, 7],
        [11, 28, 10],
        [34, 49, 11],
        [91, 19, 1],
      ],
    ],
    [
      "The piston house",
      3,
      [
        [37, 28, 56, 7],
        [9, 28, 49, 4],
      ],
      [
        [6, 18, 2],
        [23, 19, 8],
        [16, 35, 9],
        [29, 56, 2],
        [94, 19, 8],
      ],
    ],
    [
      "The thawing spire",
      2,
      [
        [34, 28, 42, 8],
        [7, 28, 49, 3],
      ],
      [
        [6, 18, 3],
        [25, 18, 13],
        [12, 28, 15],
        [18, 49, 3],
        [88, 19, 14],
      ],
    ],
    [
      "Millrace",
      0,
      [
        [14, 9, 37, 7],
        [42, 37, 51, 5],
      ],
      [
        [7, 9, 4],
        [42, 9, 1],
        [8, 30, 0],
        [35, 44, 4],
      ],
    ],
    [
      "The crow stairs",
      0,
      [
        [21, 37, 65, 7],
        [8, 9, 37, 5],
      ],
      [
        [7, 65, 5],
        [29, 58, 0],
        [10, 37, 6],
        [29, 16, 5],
      ],
    ],
    [
      "Moonwell",
      5,
      [
        [29, 9, 37, 9],
        [13, 37, 58, 4],
      ],
      [
        [5, 9, 6],
        [41, 16, 11],
        [5, 37, 15],
        [25, 51, 6],
      ],
    ],
    [
      "The ore chute",
      1,
      [
        [18, 9, 41, 6],
        [33, 41, 65, 5],
      ],
      [
        [9, 9, 7],
        [46, 25, 2],
        [18, 41, 8],
        [43, 57, 9],
      ],
    ],
    [
      "The chimney",
      3,
      [
        [4, 41, 73, 5],
        [22, 9, 33, 6],
      ],
      [
        [9, 73, 8],
        [39, 41, 2],
        [12, 17, 14],
        [44, 9, 9],
      ],
    ],
    [
      "Pendulum court",
      3,
      [
        [18, 9, 49, 4],
        [35, 49, 73, 7],
      ],
      [
        [7, 9, 9],
        [39, 17, 7],
        [6, 49, 8],
        [31, 73, 2],
      ],
    ],
    [
      "The broken keel",
      4,
      [
        [34, 6, 42, 7],
        [5, 33, 60, 4],
      ],
      [
        [8, 10, 10],
        [29, 28, 11],
        [16, 46, 12],
        [35, 64, 10],
      ],
    ],
    [
      "The organ pipes",
      4,
      [
        [15, 6, 51, 4],
        [39, 15, 60, 5],
      ],
      [
        [6, 10, 11],
        [35, 19, 10],
        [11, 37, 12],
        [37, 55, 11],
      ],
    ],
    [
      "The whale road",
      4,
      [
        [29, 15, 51, 9],
        [7, 6, 33, 5],
      ],
      [
        [7, 10, 12],
        [33, 28, 10],
        [8, 46, 11],
        [32, 64, 12],
      ],
    ],
    [
      "The exiles’ watch",
      1,
      [
        [26, 9, 41, 8],
        [10, 41, 65, 4],
      ],
      [
        [5, 9, 13],
        [24, 25, 3],
        [37, 41, 7],
        [30, 65, 14],
      ],
    ],
    [
      "The updraft",
      2,
      [
        [10, 25, 73, 7],
        [34, 9, 25, 5],
      ],
      [
        [6, 73, 14],
        [27, 57, 13],
        [35, 33, 3],
        [19, 9, 14],
      ],
    ],
    [
      "The looking glass",
      5,
      [
        [2, 9, 65, 3],
        [30.75, 33, 57, 4],
      ],
      [
        [7, 9, 15],
        [32, 25, 14],
        [7, 65, 11],
        [40, 81, 15],
      ],
    ],
  ];
  // R9B. Two back exits, then the cross section of each inhabited building.
  // Upper platforms are [left, height above the floor, length] in tiles.
  // The first and last platforms lead back into the field.
  let quarters, inside, wards, walkers;
  const houses = [
    [
      "Belfry",
      [25, 8],
      [28, 33],
      [
        [2, 3, 5],
        [7, 5, 6],
        [13, 8, 5],
        [18, 5, 4],
        [22, 3, 6],
      ],
      "The clapper is wrapped in a baby blanket. A tag reads, ‘Let the patrol pass before you ring.’",
      "Tove rings twice. Little feet run home.",
    ],
    [
      "Dry dock",
      [28, 18],
      [19, 49],
      [
        [8, 3, 6],
        [14, 6, 6],
        [19, 3, 7],
        [25, 5, 5],
        [30, 7, 4],
      ],
      "Someone fitted the lifeboat with a false bottom. Six pairs of small boots lie underneath.",
      "Rune filed the Royal Seal off the keel.",
    ],
    [
      "Piston works",
      [23, 19],
      [24, 49],
      [
        [3, 6, 6],
        [7, 3, 5],
        [12, 5, 5],
        [18, 7, 5],
        [20, 3, 5],
      ],
      "A shift card bears the same thumbprint for nine days straight. The last punch is a bloody smear.",
      "Dag’s crew have cut the whistle cord.",
    ],
    [
      "Snow court",
      [36, 18],
      [21, 35],
      [
        [14, 7, 8],
        [9, 5, 5],
        [5, 3, 4],
        [21, 4, 5],
        [27, 3, 6],
      ],
      "Two worn hollows flank the throne. The smaller one still holds a wooden crown.",
      "Idun took the toy back to the nursery.",
    ],
    [
      "Mill bakery",
      [38, 9],
      [24, 30],
      [
        [4, 3, 6],
        [10, 5, 5],
        [15, 3, 6],
        [21, 6, 5],
        [26, 8, 6],
      ],
      "One loaf in every dozen is hollow. Inside this one, a sluice key and a note in flour. ‘For the cellars.’",
      "Maja puts a thirteenth loaf in the window.",
    ],
    [
      "Bee keep",
      [28, 58],
      [13, 37],
      [
        [3, 8, 5],
        [6, 5, 5],
        [10, 3, 5],
        [14, 5, 5],
        [18, 8, 4],
        [22, 5, 4],
      ],
      "The bees have sealed a royal tax writ in wax. Fresh comb fills the lines where names once were.",
      "Nils has painted flowers over the levy marks.",
    ],
    [
      "Moon shrine",
      [38, 16],
      [31, 51],
      [
        [23, 4, 6],
        [17, 6, 6],
        [11, 8, 6],
        [8, 5, 5],
        [4, 3, 4],
        [12, 3, 6],
      ],
      "A stag has worn the stone smooth below the names of the drowned. A salt lick sits in the offering bowl.",
      "Una leaves a lantern for the herd.",
    ],
    [
      "Rail shed",
      [46, 25],
      [19, 57],
      [
        [5, 3, 8],
        [14, 3, 4],
        [18, 6, 7],
        [25, 3, 4],
        [30, 5, 6],
      ],
      "The cart manifest says iron. The straw is still warm. A little hand has drawn the sun on the lid.",
      "The night shift carries passengers again.",
    ],
    [
      "Kiln chapel",
      [37, 41],
      [14, 49],
      [
        [4, 6, 4],
        [8, 3, 5],
        [13, 6, 5],
        [16, 3, 6],
        [23, 6, 5],
        [27, 8, 4],
      ],
      "A sword mould is full of spoons. Every handle bears the stamp of the King’s armoury.",
      "Hot soup for twelve. Bring your own bowl.",
    ],
    [
      "Watchmaker",
      [39, 17],
      [22, 57],
      [
        [6, 3, 4],
        [10, 6, 4],
        [14, 8, 6],
        [18, 5, 4],
        [21, 3, 5],
        [26, 6, 6],
        [31, 3, 4],
      ],
      "Every clock lost seven minutes the night the prison emptied. Nobody has wound them since.",
      "The first clock ticks. The others follow.",
    ],
    [
      "Captain’s hold",
      [27, 28],
      [15, 37],
      [
        [3, 3, 8],
        [6, 6, 5],
        [13, 4, 7],
        [21, 3, 4],
        [24, 6, 6],
      ],
      "Finn’s knot holds the cabin shut from inside. The captain’s log ends with a drawing of a bell.",
      "Astrid cut the last net off the wreck.",
    ],
    [
      "Reed loft",
      [33, 19],
      [22, 46],
      [
        [3, 8, 8],
        [8, 5, 6],
        [13, 3, 5],
        [18, 5, 5],
        [22, 8, 7],
      ],
      "Air runs through a cracked pipe. Put your ear to it and you can hear the harbour market.",
      "Sol plays a chord. The divers sing back.",
    ],
    [
      "Lantern ribs",
      [42, 28],
      [18, 37],
      [
        [7, 5, 6],
        [4, 3, 4],
        [12, 3, 5],
        [17, 5, 5],
        [22, 3, 5],
        [28, 6, 6],
      ],
      "A sailor carved a star into each rib. Follow the brightest ones and they lead back to the breathing hole.",
      "Lise keeps the lamps lit for the calves.",
    ],
    [
      "Red loom",
      [21, 25],
      [26, 57],
      [
        [3, 3, 4],
        [8, 6, 8],
        [14, 3, 5],
        [19, 6, 4],
        [24, 4, 8],
      ],
      "The royal tapestry has a second picture on the back. Mother, without her wings, leading the exiles out.",
      "Kari hangs it with the back facing the door.",
    ],
    [
      "Star deck",
      [27, 57],
      [18, 41],
      [
        [5, 7, 7],
        [11, 5, 4],
        [15, 3, 5],
        [20, 5, 5],
        [25, 7, 5],
        [30, 4, 6],
      ],
      "A brass pointer tracks the road below. Mother scratched ‘home’ beside a dot too small for the map.",
      "Freja has left a letter at every crossing.",
    ],
    [
      "Glass archive",
      [36, 25],
      [24, 57],
      [
        [3, 5, 6],
        [8, 3, 4],
        [12, 6, 5],
        [17, 8, 5],
        [22, 6, 5],
        [26, 3, 5],
        [31, 6, 5],
      ],
      "I breathe on the mirror. Under the frost is my name in Mother’s hand. She left room for me to write beside it.",
      "Arne has set out two pens.",
    ],
  ];
  function rebuild() {
    const id = chapterIndex(),
      [, east, deep] = houses[id];
    inside = null;
    const entrance = [0, 3.25, 3.25, 3.25, 5.1, 0, 0, 0, 0, 8.25][id];
    if (id === 10) neighbourhood[0].x = 4 * T;
    if (id === 12) neighbourhood[0].x = 11 * T;
    if (id === 11) neighbourhood[3].x = 31 * T;
    wards = [
      entrance ? { x: entrance * T, y: neighbourhood[0].y } : neighbourhood[0],
      point(...east),
      point(...deep),
    ];
    Object.assign(neighbourhood[1], wards[1]);
    // Replace the repeated aerial shelves with local rooflines. Keep quest and moving machinery intact.
    if (region >= 0 && !seaLevel()) {
      land = land.filter((l) => {
        if (!l.one || l.h !== 10 || l.w !== 4 * T || l.lift || l.catwalk)
          return true;
        loot = loot.filter(
          (a) =>
            a.k !== "star" ||
            abs(a.y + 15 - l.y) > 2 ||
            a.x < l.x ||
            a.x > l.x + l.w,
        );
        return false;
      });
    }
    // Open galleries into double-height courts. Bridges keep the original footpath.
    const courts = [
      [[27, 33, 7]],
      [
        [14, 35, 9],
        [32, 42, 7],
      ],
      [[22, 42, 6]],
      [[22, 35, 11]],
      [
        [23, 16, 8],
        [24, 23, 12],
        [24, 30, 6],
      ],
      [
        [13, 51, 8],
        [9, 44, 6],
        [13, 37, 5],
      ],
      [
        [43, 30, 9],
        [48, 37, 6],
        [44, 44, 7],
      ],
      [
        [36, 33, 10],
        [43, 41, 10],
      ],
      [
        [25, 33, 15],
        [19, 41, 11],
        [12, 49, 6],
      ],
      [
        [25, 33, 6],
        [26, 41, 9],
        [27, 49, 5],
        [22, 57, 7],
      ],
      [
        [17, 19, 7],
        [22, 28, 9],
      ],
      [
        [22, 37, 6],
        [20, 46, 6],
      ],
      [
        [15, 10, 5],
        [18, 19, 6],
        [15, 28, 9],
      ],
      [
        [36, 33, 7],
        [24, 41, 12],
      ],
      [
        [31, 57, 10],
        [26, 65, 9],
      ],
      [
        [17, 33, 6],
        [20, 41, 9],
        [13, 49, 6],
        [9, 57, 7],
      ],
    ][id];
    for (const [cx, row, width] of courts) {
      const next = [];
      for (const l of land) {
        const a = Math.max(l.x, (cx - width / 2) * T),
          b = Math.min(l.x + l.w, (cx + width / 2) * T);
        if (!l.solid || l.slope || l.h > 2 * T || l.y !== row * T || b <= a) {
          next.push(l);
          continue;
        }
        if (a > l.x) next.push({ ...l, w: a - l.x });
        if (!seaLevel())
          next.push({
            x: a,
            y: l.y,
            w: b - a,
            h: 9,
            one: true,
            catwalk: true,
            arcade: true,
          });
        if (b < l.x + l.w) next.push({ ...l, x: b, w: l.x + l.w - b });
      }
      land = next;
    }
    // Each stair follows its own roof. Additional awnings mark the two back streets.
    const roofs = [
      [
        [1, 7, 3],
        [5, 5, 4],
      ],
      [
        [1, 15, 4],
        [5, 12, 4],
      ],
      [
        [1, 15, 3],
        [8, 12, 5],
      ],
      [
        [1, 15, 4],
        [9, 12, 3],
      ],
      [
        [10, 6, 5],
        [15, 4, 6],
        [22, 6, 6],
        [32, 5, 5],
      ],
      [
        [2, 62, 6],
        [9, 61, 5],
        [16, 62, 3],
      ],
      [
        [12, 6, 4],
        [17, 4, 9],
        [26, 6, 4],
      ],
      [
        [12, 6, 7],
        [20, 4, 3],
      ],
      [
        [16, 70, 4],
        [21, 68, 9],
        [31, 70, 7],
      ],
      [
        [2, 6, 3],
        [6, 4, 4],
        [11, 6, 6],
      ],
      [],
      [],
      [],
      [
        [10, 6, 11],
        [21, 4, 5],
        [27, 6, 3],
      ],
      [
        [15, 70, 4],
        [20, 68, 4],
        [25, 70, 4],
        [30, 68, 4],
      ],
      [
        [11, 6, 5],
        [16, 4, 8],
        [24, 6, 5],
        [31, 4, 4],
      ],
    ][id];
    for (const [x, y, w] of roofs) {
      land.push({ ...point(x, y), w: w * T, h: 10, one: true, roof: true });
      for (let k = 1; k < w; k += 2)
        loot.push({ x: (x + k) * T, y: y * T - 16, k: "star" });
    }
    walkers = [];
    for (let l of land) {
      if (l.one || l.slope || l.w < 5 * T || l.y < 4 * T || l.y === guardian.y)
        continue;
      const route = wards.find(
        (a) => a.y === l.y && a.x >= l.x && a.x <= l.x + l.w,
      );
      if (!route && l.w < 12 * T) continue;
      let x = route?.x ?? l.x + l.w / 2;
      for (let side of route ? [-1, 1] : [1]) {
        const from = Math.max(l.x + 16, x + (side < 0 ? -103 : 32)),
          to = Math.min(l.x + l.w - 16, x + (side < 0 ? -32 : 106));
        if (
          to - from < 18 ||
          land.some(
            (b) =>
              !b.one &&
              b !== l &&
              b.x < to &&
              b.x + b.w > from &&
              b.y < l.y &&
              b.y + b.h > l.y - 32,
          ) ||
          spikes.some(
            (s) => abs(l.y - s.y) < 10 && s.x < to && s.x + s.w > from,
          )
        )
          continue;
        walkers.push({ from, to, y: l.y, f: walkers.length + id });
      }
    }
  }
  // Street doors sit on surveyed, stationary landings. The fourth field is
  // the object in the loft, followed by the owner's handwritten message.
  const streetDoors = [
    [
      [
        27.5,
        8,
        "Bellfounder's Loft",
        6,
        "The horn shakes dust from the bell. I hear a second note below the well.",
      ],
      [
        2.5,
        10,
        "Seedkeeper's Hut",
        3,
        "Finn planted the last acorn in my kettle. I have had no tea for three years.",
      ],
    ],
    [
      [
        8,
        18,
        "Sailmaker",
        14,
        "Cut two sails from the red cloth. The little one is for the lifeboat.",
      ],
      [
        51.75,
        15,
        "Gull Watch",
        6,
        "Three ships at sundown. Only two shadows on the water.",
      ],
      [
        53.5,
        18,
        "Customs Office",
        15,
        "One compass declared. One compass gone missing. Tor owes me an explanation.",
      ],
      [
        95,
        19,
        "Net Loft",
        9,
        "The nets came up full of ice again. In midsummer.",
      ],
      [
        86.5,
        19,
        "Cooper's Yard",
        9,
        "Nine barrels floated home. The last one had a name carved inside.",
      ],
    ],
    [
      [
        7.25,
        18,
        "Charcoal House",
        10,
        "Keep the charcoal dry. The furnace breathes backwards when the wings wake.",
      ],
      [
        95,
        19,
        "Toolmaker",
        6,
        "Someone has filed the royal seal off every hammer.",
      ],
      [
        86.5,
        19,
        "Brassworks",
        4,
        "The new alloy sings when struck. It sings in Mother's voice.",
      ],
    ],
    [
      [18.75, 16, "Ice Survey", 11, "The glacier moved uphill last night."],
      [
        48,
        18,
        "Sled Barn",
        9,
        "Leave the harness loose. The dogs smell the King long before we do.",
      ],
      [
        56,
        18,
        "Lantern House",
        5,
        "We keep one lamp burning for every patrol still out there.",
      ],
      [
        62,
        18,
        "Winter Stores",
        15,
        "No more bread for the palace until the village has eaten.",
      ],
      [
        95,
        19,
        "Crown Archive",
        13,
        "The first oath was sworn to the valley. The crown came later.",
      ],
      [
        86.5,
        19,
        "Snow Warden",
        7,
        "Two sets of tracks lead into the ossuary. One leads out.",
      ],
    ],
    [
      [
        13,
        9,
        "Wheelwright",
        0,
        "A broken tooth from the old wheel. Count the rings. This mill is older than the village.",
      ],
      [
        18.5,
        9,
        "Flour Store",
        9,
        "The children left flour on the sill. Tiny footprints lead straight up the wall.",
      ],
      [
        25,
        9,
        "Honey Kitchen",
        2,
        "Warm the honey slowly. The bees can taste impatience.",
      ],
      [
        35.75,
        9,
        "Weir Keeper",
        1,
        "When the gate lifted, the river gave us back a little wooden horse.",
      ],
    ],
    [
      [
        11.5,
        81,
        "Sap Pharmacy",
        3,
        "One drop for a cough. Two drops and you will dream the oak's dreams.",
      ],
      [
        17.5,
        81,
        "Comb Loft",
        2,
        "The queen moved the nursery up a branch. A storm is coming.",
      ],
    ],
    [
      [
        19.25,
        9,
        "Moth House",
        5,
        "They gather on the glass when the moon is new.",
      ],
      [
        23.5,
        9,
        "Antler Carver",
        7,
        "Every spring the stag leaves a crown. We carve it into cradles.",
      ],
      [
        27.75,
        9,
        "Night Garden",
        3,
        "The roses turn towards the tunnels after dusk.",
      ],
    ],
    [
      [
        15.5,
        9,
        "Rail Office",
        15,
        "The last cart rolled in empty. Its brake was hot enough to boil water.",
      ],
      [
        21.75,
        9,
        "Lamp Repair",
        4,
        "If your flame burns blue, drop the pick and run.",
      ],
    ],
    [
      [
        18,
        89,
        "Kiln Lodge",
        10,
        "The last firing left a handprint inside the clay.",
      ],
      [
        23.25,
        89,
        "Glassblower",
        5,
        "I trapped a coal in this glass. It has burned for seven winters.",
      ],
      [
        28,
        89,
        "Choir Loft",
        13,
        "The choir fell silent. The pipes kept singing.",
      ],
      [
        35.25,
        89,
        "Ash Collector",
        2,
        "The orchard above us needs the ash. Save every handful.",
      ],
    ],
    [
      [
        3.5,
        9,
        "Clockmaker",
        6,
        "The tower lost a minute when the heart started beating.",
      ],
      [
        14.5,
        9,
        "Gear Registry",
        15,
        "Someone ordered a gear with thirteen teeth. There is no such size on the plans.",
      ],
    ],
    [],
    [],
    [],
    [
      [
        14,
        9,
        "Hearth Kitchen",
        2,
        "Set another place. The snow is still soft on the doorstep.",
      ],
      [
        18.25,
        9,
        "Weaving Room",
        14,
        "We sew the names into the hems so the children can find their families.",
      ],
      [
        23.75,
        9,
        "Shield Hall",
        7,
        "Your mother hung her shield here. Nobody has dared to move it.",
      ],
      [
        28.5,
        9,
        "Ember Post",
        9,
        "Deliver this coal to the next cold hearth. Pass it on.",
      ],
    ],
    [
      [
        17,
        91,
        "Star Survey",
        6,
        "The constellations are steady. It is the road that moves.",
      ],
      [
        27,
        91,
        "Cloud Harbour",
        11,
        "A shard of frozen cloud. Hold it to your ear to hear the bells below.",
      ],
    ],
    [
      [
        14.25,
        9,
        "Ink Kitchen",
        2,
        "We mix the ink with rain from the first storm of spring.",
      ],
      [
        21.25,
        9,
        "Oath Library",
        15,
        "Look beneath the gold leaf. The scribes wrote a second promise.",
      ],
      [
        26.5,
        9,
        "Mirror Studio",
        5,
        "I polish the glass until it remembers a face.",
      ],
      [
        32.75,
        9,
        "Last Scribe",
        13,
        "I left the last line empty for you, Alice.",
      ],
    ],
  ];
  const entrances = () => crypt.entries;
  const tappedDoor = (a, x, y) =>
    a && abs(x + cam.x - a.x) < 24 && abs(y + cam.y - a.y + 21) < 27;
  const closeTo = (a) => abs(a.x - p.x) < 33 && abs(a.y - p.y) < 36;
  const entryAt = () =>
    !chamber && !ride && !inside && crypt?.entries
      ? entrances().findIndex(
          (a) => abs(a.x - p.x) < 21 && abs(a.y - p.y) < (seaLevel() ? 33 : 13),
        )
      : -1;
  const exitNames = ["Front street", "Side street", "Back lane"];
  function visitHouse(n) {
    const id = chapterIndex(),
      room = entrances()[n],
      privateRoom = n >= wards.length,
      index = room.layout || 0;
    const plan = privateRoom
      ? [
          [4 + (index % 3), 2 + (index % 2), 4 + (index % 3)],
          [11 + (index % 3), 4 + (index % 3), 4],
          [17 + (index % 3), 2 + ((index * 3) % 5), 4 + (index % 4)],
        ]
      : houses[id][3];
    const old = {
      p,
      land,
      worldW,
      worldH,
      ropes,
      doors,
      spikes,
      caches,
      beacons,
      loot,
      shots,
      fx,
      cam,
      time,
      shake,
    };
    const gates = [
      point(2, 11),
      ...[plan[0], plan.at(-1)].map(([x, h, w]) => point(x + w / 2, 11 - h)),
    ];
    if (privateRoom) gates.length = 1;
    inside = {
      old,
      gates,
      id,
      origin: n,
      read: false,
      room: privateRoom ? room : null,
    };
    if (privateRoom) {
      const [x, h, w] = plan.at(-1);
      inside.display = point(x + w / 2, 11 - h);
    }
    worldW = (Math.max(...plan.map(([x, h, w]) => x + w)) + 2) * T;
    worldH = 12 * T;
    land = [{ x: 0, y: 11 * T, w: worldW, h: T, solid: true }];
    ropes = [];
    doors = [];
    spikes = [];
    caches = [];
    beacons = [];
    loot = [];
    shots = [];
    fx = [];
    for (const [x, h, w] of plan) {
      const a = point(x, 11 - h);
      land.push({ ...a, w: w * T, h: 12, one: true, catwalk: true });
      // Continuous ladders allow climbing through the balcony or dropping back to street level.
      const mid = a.x + (w * T) / 2;
      ropes.push({ x: mid, y: a.y, end: 11 * T });
    }
    p = {
      ...old.p,
      ...gates[privateRoom ? 0 : n],
      v: 0,
      u: 0,
      ground: null,
      rope: null,
      dive: false,
      cut: 0,
      queue: 0,
      drop: 0,
      inv: 0,
      buffer: 0,
    };
    cam = {
      x: clamp(p.x - 240, westEdge(), worldW - W),
      y: clamp(p.y - 180, 0, worldH - H),
    };
    playCheckpointSFX();
  }
  function leaveHouse(n) {
    const a = entrances()[inside.room ? inside.origin : n];
    ({
      p,
      land,
      worldW,
      worldH,
      ropes,
      doors,
      spikes,
      caches,
      beacons,
      loot,
      shots,
      fx,
      cam,
      time,
      shake,
    } = inside.old);
    inside = null;
    Object.assign(p, a, {
      u: 0,
      v: 0,
      ground: null,
      rope: null,
      dive: false,
      drop: 0,
      inv: Math.max(0.9, p.inv),
    });
    if (seaLevel()) p.air = airMax();
    cam.x = clamp(p.x - 240, westEdge(), worldW - W);
    cam.y = clamp(p.y - 166, 0, worldH - H);
    battle.dash = 0;
    pip.x = p.x;
    pip.y = p.y - 40;
    notice = 0;
    playCheckpointSFX();
  }
  function houseTick(dt) {
    const n = inside.gates.findIndex(closeTo);
    if (hit("pause")) return leaveHouse(inside.origin);
    if (hit("ok") && n >= 0) return leaveHouse(n);
    time += dt;
    move(dt);
    shots.length = fx.length = 0;
    cam.x += (clamp(p.x - 240, westEdge(), worldW - W) - cam.x) * dt * 9;
    cam.y += (clamp(p.y - 170, 0, worldH - H) - cam.y) * dt * 8;
    if (inside.room) {
      const { room, display } = inside;
      inside.read = abs(p.x - display.x) < 32 && abs(p.y - display.y) < 10;
      if (inside.read && !D.chests.includes(room.key)) {
        D.chests.push(room.key);
        earn(4, 3);
        playCollectSFX();
      }
      return;
    }
    if (abs(p.x - worldW * 0.5) < 34 && p.y > 10 * T) {
      inside.read = true;
      if (!D.keepsakes.includes(inside.id)) {
        D.keepsakes.push(inside.id);
        earn(18, 9);
        playCollectSFX();
      }
    } else inside.read = false;
  }
  function woodwork(x, y, w, h) {
    rect(x, y, w, h, "#170e20");
    rect(x + 1, y + 1, w - 2, h - 2, "#583036");
    rect(x + 2, y + 1, w - 4, 2, "#ba7850");
    rect(x + 2, y + 3, 2, h - 5, "#9d5941");
  }
  function portal(a, label) {
    const { x, y } = a;
    doorway(x, y, 1, 46);
    text(label, x, y - 51, 11, cyan);
  }
  function houseView() {
    const { id, gates, read, room, display } = inside;
    const [name, , , , note, after] = houses[id];
    // One continuous back wall. Keep the atlas gutters outside the crop
    // and allow a little travel without exposing an edge at either door.
    const w = quarters.width / 4, h = quarters.height / 4;
    const span = W + Math.ceil(Math.max(0, worldW - W) * 0.22);
    const height = Math.ceil((h - 10) * span / (w - 10));
    const framing = [0.48, 0.22, 0.72][(room?.layout ?? id) % 3];
    g.drawImage(
      quarters,
      (id % 4) * w + 5,
      Math.floor(id / 4) * h + 5,
      w - 10,
      h - 10,
      -round(clamp(cam.x * 0.22, 0, span - W)),
      -round((height - H) * framing),
      span,
      height,
    );
    // Retain the lantern light overhead. Recess the wall behind the
    // climbing route and floor before drawing any interactive elements.
    const shade = g.createLinearGradient(0, 0, 0, H);
    shade.addColorStop(0, "#0a101759");
    shade.addColorStop(0.6, "#0a101778");
    shade.addColorStop(1, "#070c14ac");
    g.fillStyle = shade;
    g.fillRect(0, 0, W, H);
    g.save();
    g.translate(-round(cam.x), -round(cam.y));
    for (const l of land)
      if (l.one) {
        bearing(
          {
            a: l.x,
            b: l.x + l.w,
            y: l.y + 6,
            end: [11 * T, 11 * T, 11 * T],
            bottom: 11 * T,
            type: "gallery",
            seed: 0,
          },
          id,
          1,
        );
      }
    for (let a of ropes) {
      for (const dx of [-6, 5]) {
        rect(a.x + dx - 1, a.y, 6, a.end - a.y, "#120e12e6");
        woodwork(a.x + dx, a.y, 4, a.end - a.y);
      }
      for (let y = a.y + 4; y < a.end; y += 9) {
        rect(a.x - 7, y - 1, 17, 5, "#1d1212");
        rect(a.x - 6, y, 15, 3, "#bf7941");
        rect(a.x - 6, y, 15, 1, "#ffe09b");
      }
    }
    for (const l of land) {
      if (l.one)
        for (let x of [l.x + 12, l.x + l.w - 12]) {
          poly(
            "#412437",
            x,
            l.y + 10,
            x + (x < l.x + l.w / 2 ? 23 : -23),
            l.y + 10,
            x,
            l.y + 34,
          );
        }
      platform(l);
    }
    gates.forEach((a, i) => portal(a, ["I", "II", "III"][i]));
    if (room) {
      fixture(room.object, display.x, display.y, 44, 43);
      greet(localActor(id, room.layout), 5 * T, 11 * T, 52);
      fixture([9, 15, 3, 10][room.layout % 4], worldW - 54, 11 * T, 67, 60);
    } else {
      greet(localActor(id, 0), worldW / 2 - 39, 11 * T, 52);
      woodwork(worldW / 2 - 16, 11 * T - 17, 32, 17);
      text("✦", worldW / 2, 11 * T - 23 + Math.sin(time * 4) * 2, 16, gold);
    }
    sprite(
      hero,
      p.rope
        ? 12 + (Math.floor(time * 6) % 2)
        : !p.ground
          ? 2
          : abs(p.v) > 10
            ? 4 + (Math.floor(time * 12) % 8)
            : 0,
      p.x,
      p.y,
      57,
      p.d,
    );
    g.restore();
    const n = gates.findIndex(closeTo);
    panel(74, 4, 332, 22);
    text(
      (room?.name || name) +
        "  •  " +
        (n < 0 ? "↑ ↓ climb   Esc return" : "Enter / tap • " + exitNames[n]),
      240,
      19,
      10,
      gold,
    );
    if (!read && n < 0) rect(149, 27, 182, 16, "#080d18c9");
    if (room) {
      if (read) {
        panel(56, 36, 368, 58);
        printLines(room.note, 69, 54, 340, 10);
      } else if (n < 0)
        text(
          D.chests.includes(room.key)
            ? "Revisit the loft"
            : "Climb to the loft  +3 gold",
          240,
          39,
          10,
          gold,
        );
      return;
    }
    if (read) {
      panel(49, 42, 382, 86);
      text(
        missing[id][0] +
          "  •  " +
          missing[id][1] +
          "  /  " +
          D.keepsakes.length +
          " of 16",
        240,
        60,
        11,
        gold,
      );
      printLines(note, 60, 78, 356, 10);
      text(
        D.rescues.includes(id) ? after : localHelp[id][1],
        240,
        117,
        10,
        cyan,
      );
    } else if (n < 0) {
      text(
        "✦  " +
          (D.keepsakes.includes(id)
            ? "Read the record"
            : "Find the record  +9 gold"),
        240,
        39,
        10,
        cyan,
      );
    }
  }
  // Timberwork is behind collision surfaces. Every post starts at the actual lip.
  // The wildlife lives on a specific stretch of street. It can be used once
  // per expedition, independently of gold or the saved house records.
  const localHelp = [
    ["Bell moths", "Feed on the moss. Their dust renews magic."],
    ["Harbour gulls", "Watch for gulls over the dock. They mark a shortcut."],
    ["Coal finches", "Follow the sparks up to the works."],
    ["Snow ravens", "Hear them calling? The snow court is east."],
    ["Mill bees", "Fresh honey for the road."],
    ["Wax bees", "The queen has opened the comb."],
    ["Moon moths", "Silver wings lead to the shrine."],
    ["Cinder gnats", "The furnace draws them to the shafts."],
    ["Fireflies", "Embers gather where the glass cools."],
    ["Brass beetles", "They feed on the oil under the clock."],
    ["Silver shoal", "Follow the bubbles for air."],
    ["Reedfish", "The little ones breathe out as they sing."],
    ["Glow fry", "A school of living lanterns."],
    ["Loom moths", "Silk catches in the old threads."],
    ["Star swifts", "They ride the warm air."],
    ["Ghost moths", "Each light remembers a name."],
  ];
  function fieldLife() {
    const id = chapterIndex();
    for (const a of walkers) {
      if (abs(a.y - p.y) > 55 || abs(a.from - p.x) > 135) continue;
      const { x, near } = wander(a);
      if (!near || a.spent || abs(x - p.x) > 28) continue;
      const water = seaLevel(),
        heal = [4, 5, 13].includes(id);
      if (
        water
          ? p.air >= airMax() - 3
          : heal
            ? p.hp >= maxHP()
            : battle.mana >= spiritMax() - 10
      )
        continue;
      a.spent = true;
      if (water) p.air = airMax();
      else if (heal) p.hp++;
      else spirit(16);
      burst(x, a.y - 20, cyan, 8);
      if (notice <= 0)
        tell(
          localHelp[id][0] +
            (water
              ? " • air refilled"
              : heal
                ? " • +1 heart"
                : " • +16 spirit"),
        );
      break;
    }
  }
  function wander({ from, to, y, f, path }) {
    const t = time * (0.42 + 0.06 * (f % 4)) + f * 2.4;
    const x = (from + to) / 2 + (clamp(Math.sin(t) * 1.12, -1, 1) * (to - from)) / 2;
    if (path) y = path(x);
    return { x, y, t, near: abs(p.x - x) < 62 && abs(p.y - y) < 46 };
  }

  function streetscape(id) {
    const wet = seaLevel(),
      green = id === 0 || (id >= 4 && id <= 6);
    const open = D.keepsakes.includes(id),
      returnedHome = D.rescues.includes(id);
    for (let a of wards) {
      const { x, y } = a;
      if (abs(x - cam.x - 240) > 360 || abs(y - cam.y - 135) > 260) continue;
      if (!wet) {
        const side = x > worldW / 2 ? -1 : 1;
        const safeAt = (u, w) =>
          land.some(
            (l) => !l.one && l.y === y && l.x <= u - w && l.x + l.w >= u + w,
          );
        if (returnedHome && safeAt(x - side * 58, 20))
          sprite(village, 12, x - side * 58, y, 54);
      }
    }
    for (let walker of walkers) {
      const { from, to, f } = walker;
      const { x, y, t, near } = wander(walker);
      if (
        to < cam.x - 45 ||
        from > cam.x + 520 ||
        y < cam.y - 10 ||
        y > cam.y + H + 96
      )
        continue;

      if (!walker.spent && near) text("✦", x, y - 48, 9, cyan);
      const d = near ? Math.sign(p.x - x) || 1 : Math.sign(Math.cos(t)) || 1;
      if (wet) {
        for (let j = 0; j < 4; j++) {
          let X = x + j * 9,
            Y = y - 37 - 11 * Math.sin(j + t * 3) - (near ? 20 : 0);
          citizen(30, X, Y, 17, d, "walk", j * .21);
        }
        continue;
      }
      let animal = f % 3 === 0 && (green || id >= 13);
      const size = animal ? 30 : 38;
      rect(x - 10, y - 2, 20, 3, "#150b2399");
      const stopped = abs(Math.sin(t)) * 1.12 >= 1;
      const mode = !stopped ? "walk" : near ? "talk" : "idle";
      citizen(animal ? 28 + f % 2 : localActor(id, f), x, y, size + 6,
        stopped ? d : Math.sign(Math.cos(t)), mode, f);
      if (near && animal) text("♪", x, y - 34, 10, gold);
      if (!animal && near && f % 3 === 1 && Math.sin(time * 0.9 + f) > 0.35) {
        const words = returnedHome
          ? missing[id][0] + " is safe!"
          : open
            ? "You found it!"
            : [
                "Mind the tide",
                "Bees are back",
                "Shift change",
                "Air ahead",
                "For the exiles",
              ][homePort(id)];
        const width = words.length * 5 + 12;
        panel(x - width / 2, y - 67, width, 15);
        text(words, x, y - 56, 8, gold);
      }
      if (green || id >= 13) {
        for (let j = 0; j < 4; j++) {
          const u = t * 2 + j * 1.6,
            X = x + Math.cos(u) * 20,
            Y = y - 40 - Math.sin(u * 2) * 9 - (near ? 24 : 0);
          citizen(31, X, Y, 10, d, "walk", j * .2);
        }
      } else if (id >= 7 && id <= 9) {
        for (let j = 0; j < 5; j++)
          rect(
            to + Math.sin(j + t) * 6,
            y - ((time * 39 + j * 16) % 74),
            2,
            3,
            j % 2 ? gold : "#ff5f39",
          );
      } else {
        const X = from + Math.sin(t) * 55,
          Y = y - 72 - Math.cos(t * 2) * 16;
        for (let a of [-1, 1])
          poly("#18132b", X, Y, X + 8 * a, Y + Math.sin(t * 12) * 4, X, Y + 3);
      }
    }
  }

  function shapeDistrict() {
    const id = chapterIndex(),
      [name, material, plan, places] = districts[id];
    neighbourhood = places.map(([x, y, f], i) => ({ ...point(x, y), f, i }));
    crossings = [];
    for (const [x, top, end, width] of plan) {
      const a = x * T,
        lo = top * T,
        hi = end * T;
      const span = { x: a, y: lo, end: hi, w: width * T, material };
      crossings.push(span);
      // Replace masonry with narrow drop-through catwalks. Keep ledges where
      // a chain meets an existing route so the player can leave at any floor.
      const pieces = [];
      for (const l of land) {
        if (
          !l.solid ||
          l.slope ||
          l.y < lo ||
          l.y >= hi ||
          l.h > 2 * T ||
          l.w < 2.5 * T
        ) {
          pieces.push(l);
          continue;
        }
        const left = Math.max(l.x, a - span.w / 2),
          right = Math.min(l.x + l.w, a + span.w / 2);
        if (right <= left) {
          pieces.push(l);
          continue;
        }
        if (l.x < left) pieces.push({ ...l, w: left - l.x });
        if (!seaLevel())
          pieces.push({
            x: left,
            y: l.y,
            w: right - left,
            h: 9,
            one: true,
            catwalk: true,
          });
        if (right < l.x + l.w)
          pieces.push({ ...l, x: right, w: l.x + l.w - right });
      }
      land = pieces;
      if (seaLevel()) {
        vents.push(point(x, (top + end) / 2));
      } else {
        ropes.push(span);
        // Travelling cabins use the same collision and carry logic as moving ledges.
        if ([1, 2, 7, 9, 13].includes(id)) {
          const range = (end - top) * T;
          land.push({
            x: a - T,
            y: lo,
            w: 2 * T,
            h: 9,
            one: true,
            x0: a - T,
            y0: lo,
            dy: end - top,
            lift: true,
            rate: 155 / range,
          });
        }
      }
      for (let y = top + 2; y < end; y += 3)
        loot.push({ x: a, y: y * T - 15, k: "star" });
    }
    const [x, y] = [crossings[0].x, crossings[0].y];
    signs.push({
      x,
      y,
      s: name + " • " + (seaLevel() ? "swim the cut" : "↑ ↓ express route"),
    });
    guardian.rank = 1;
    if (D.difficulty !== 1) {
      const factor = D.difficulty === 0 ? 0.8 : 1.25;
      guardian.hp = guardian.max = Math.ceil(guardian.max * factor);
    }
  }
  // The missing people are remembered per level, independently of repeating orders.
  const missing = [
    ["Tove", "bell keeper"],
    ["Rune", "boatwright"],
    ["Dag", "stoker"],
    ["Idun", "pilot"],
    ["Maja", "baker"],
    ["Nils", "beekeeper"],
    ["Una", "moon reader"],
    ["Ivar", "miner"],
    ["Helle", "glassblower"],
    ["Leif", "clockmaker"],
    ["Astrid", "diver"],
    ["Sol", "organist"],
    ["Lise", "lantern keeper"],
    ["Kari", "weaver"],
    ["Freja", "courier"],
    ["Arne", "scribe"],
  ];
  const homePort = (id) => (id < 4 ? 0 : 1 + Math.floor((id - 4) / 3));
  const returned = (i) => D.rescues.filter((id) => homePort(id) === i);
  function castaway() {
    const id = chapterIndex();
    if (chamber || D.rescues.includes(id)) return null;
    return neighbourhood[2];
  }
  function rescue() {
    const a = castaway();
    if (!a || abs(p.x - a.x) > 38 || abs(p.y - a.y) > 44) return;
    const id = chapterIndex();
    D.rescues.push(id);
    earn(24, 12);
    playHealSFX();
    burst(a.x, a.y - 17, gold, 16);
    flash(
      missing[id][0] + " is safe • " + ports[homePort(id)][0] + " • +12 gold",
    );
  }
  function passage() {
    if (inside) return null;
    if (ride || chamber || !D.rescues.includes(chapterIndex())) return null;
    return neighbourhood.find(
      (a) =>
        (a.i === 0 || a.i === 2) && abs(p.x - a.x) < 38 && abs(p.y - a.y) < 44,
    );
  }
  function travelPassage(a) {
    const { x, y } = neighbourhood[2 - a.i];
    Object.assign(p, {
      x,
      y,
      v: 0,
      u: 0,
      rope: null,
      ground: null,
      dive: 0,
      inv: Math.max(p.inv, 1),
    });
    battle.dash = 0;
    cam.x = clamp(x - 240, westEdge(), worldW - W);
    cam.y = clamp(y - 166, 0, worldH - H);
    pip.x = x;
    pip.y = y - 45;
    burst(x, y - 20, cyan, 20);
    playCheckpointSFX();
  }
  function stranded() {
    if (D.rescues.includes(chapterIndex())) {
      const here = passage();
      for (const a of [neighbourhood[0], neighbourhood[2]]) {
        const { x, y } = a;
        if (!wards.some((b) => abs(b.x - x) < 33 && b.y === y))
          doorway(x, y, 1, 46);
        if (a === here) {
          panel(x - 65, y - 70, 130, 20);
          text(
            a.i === 2 ? "U • Back to start" : "U • Secret passage",
            x,
            y - 57,
            10,
            cyan,
          );
        }
      }
      return;
    }
    const a = castaway();
    if (!a || abs(a.x - cam.x - 240) > 300 || abs(a.y - cam.y - 135) > 200)
      return;
    const id = chapterIndex();
    greet(id, a.x, a.y, 49);
    if (seaLevel()) {
      g.beginPath();
      g.arc(a.x, a.y - 20, 24, 0, Math.PI * 2);
      g.strokeStyle = cyan;
      g.stroke();
    }
    panel(a.x - 38, a.y - 61, 76, 16);
    text("SOS • " + missing[id][0], a.x, a.y - 50, 9, gold);
  }

  // Structure is attached to world coordinates. Recessed faces are scenery:
  // only the bright lips in land are walkable. Plan once, after all cuts.
  let facades, joinery, masonry, barkArt, materials;
  function planStructure(id) {
    const wet = seaLevel(),
      green = [0, 4, 5, 6].includes(id);
    const fixed = land.filter((l) => !l.dx && !l.dy && !l.lift && !l.wall);
    const rock = fixed.filter((l) => !l.one);
    const foundation = (x, y) => {
      let foot = worldH;
      for (const b of rock) {
        if (x < b.x || x >= b.x + b.w) continue;
        const v = surface(b, x);
        if (v >= y - 1) foot = Math.min(foot, v);
        else if (b.y + b.h > y + 1) foot = y;
      }
      return foot;
    };
    const spans = [],
      frames = [],
      rails = [];
    for (const l of land) {
      if (l.wall || l.vaultBridge) continue;
      if (l.dx || l.dy || l.lift) {
        const x = l.x0 + l.w / 2,
          y = l.y0 + 6,
          run = abs(l.dx || 0) * T,
          travel = (l.dy || 0) * T;
        const a = x - run,
          b = x + run,
          end = y + Math.max(0, travel);
        const posts = run ? [a, b] : [x - l.w * 0.32, x + l.w * 0.32];
        rails.push({
          a,
          b,
          y: y + Math.min(0, travel),
          end,
          l,
          feet: posts.map((u) => [u, foundation(u, end)]),
        });
        continue;
      }
      if (l.one) continue;
      spans.push({ x: l.x, y: l.y + l.h, w: l.w });
    }
    // Rejoin adjoining pieces of a hillside before fitting the vault beneath it.
    spans.sort((a, b) => a.y - b.y || a.x - b.x);
    const banks = [];
    for (const s of spans) {
      const last = banks.at(-1);
      if (last && abs(last.y - s.y) < 0.1 && last.x + last.w >= s.x - 0.1)
        last.w = Math.max(last.w, s.x + s.w - last.x);
      else banks.push({ ...s });
    }
    const add = (x, top, w, type) => {
      const n = Math.max(1, Math.ceil(w / (wet ? 164 : 198)));
      for (let j = 0; j < n; j++) {
        let y = top;
        const a = round(x + (j * w) / n),
          b = round(x + ((j + 1) * w) / n),
          mid = round((a + b) / 2);
        const end = [a + 4, mid, b - 4].map((u) => round(foundation(u, y)));
        if (Math.max(...end) <= y + 2) continue;
        const seed = grain(a + id * 43, y);
        if (type === "house" || type === "hall") {
          // A room ends at its deck even over a shaft. The cellar opens into an arcade.
          let deck = Math.min(...end, y + 6 * T);
          for (const l of fixed)
            if (
              l.one &&
              l.y > y + 32 &&
              l.y < deck &&
              l.x <= mid &&
              l.x + l.w > mid
            )
              deck = l.y;
          if (deck > y + 16) {
            frames.push({
              a,
              b,
              y: round(y),
              end: [deck, deck, deck],
              bottom: deck,
              type,
              seed,
            });
            if (deck >= Math.max(...end)) continue;
            y = deck;
          }
          frames.push({
            a,
            b,
            y: round(y),
            end,
            bottom: Math.max(...end),
            type: "vault",
            seed,
          });
        } else
          frames.push({
            a,
            b,
            y: round(y),
            end,
            bottom: Math.max(...end),
            type,
            seed,
          });
      }
    };
    for (const s of banks) {
      if (s.y >= worldH || s.w < 10) continue;
      const street = id >= 1 && id <= 3 && s.y <= 18 * T;
      add(
        s.x,
        s.y,
        s.w,
        wet ? "reef" : street ? "hall" : green ? "root" : "vault",
      );
    }
    for (const l of fixed) {
      if (!l.one || l.vaultBridge) continue;
      const street =
        l.roof ||
        (!wet && l.y < crypt.top - 4 * T && l.w >= 3 * T && !l.catwalk);
      add(l.x, l.y + 4, l.w, street ? "house" : green ? "branch" : "gallery");
    }
    // Assign different wall panels along the same street.
    let prev = -1;
    for (const f of frames
      .filter((f) => f.type === "house")
      .sort((a, b) => a.a - b.a)) {
      if (f.seed % 5 === prev) f.seed++;
      prev = f.seed % 5;
    }
    const lastBark = new Map();
    for (const f of frames
      .filter((f) => f.type === "root" || f.type === "branch")
      .sort((a, b) => a.a - b.a)) {
      const key = f.type + round(f.y / 48);
      const recent = lastBark.get(key) || [];
      const choices = f.type === "root" ? 8 : 4;
      while (recent.includes(f.seed % choices)) f.seed++;
      lastBark.set(key, [f.seed % choices, ...recent.slice(0, 2)]);
    }
    // Pick the actual footing after insetting a balcony. A lower fixed
    // gallery can support the upper one. Never attach a brace to a lift.
    for (const f of frames) {
      if (f.type !== "gallery" && f.type !== "branch") continue;
      const inset = Math.min(10, Math.floor((f.b - f.a) * 0.21));
      f.end = [f.a + inset + 4, (f.a + f.b) / 2, f.b - inset - 4].map((x) => {
        let foot = foundation(x, f.y);
        for (const b of fixed) {
          if (!b.one || b.vaultBridge || x < b.x + 6 || x > b.x + b.w - 6)
            continue;
          if (b.y > f.y + 10) foot = Math.min(foot, b.y);
        }
        return Math.max(f.y, round(foot));
      });
      f.bottom = Math.max(...f.end);
    }
    // Recessed foundations under the submerged doors stop at the next
    // reef, so a swimmer can still pass in front of them.
    const moorings = wet
      ? [...wards, gate].map(({ x, y }, i) => ({
          x,
          y,
          base: foundation(x, y),
          exit: i === wards.length,
        }))
      : [];
    return { frames, rails, moorings };
  }

  // Integer mixing avoids the repeating motifs produced by tile-aligned
  // coordinates modulo a small number. Shared world samples survive camera pans.
  function grain(x, y) {
    let v = Math.imul(round(x), 0x45d9f3b) ^ Math.imul(round(y), 0x27d4eb2d);
    v = Math.imul(v ^ (v >>> 16), 0x7feb352d);
    return (v ^ (v >>> 15)) >>> 0;
  }
  // Select the district's material family and keep its original signature
  // panel as a fifth choice. Adjacent structures cycle through the family.
  const finishRows = [0, 1, 7, 4, 0, 0, 2, 3, 7, 7, 5, 5, 5, 2, 4, 6];
  function facing(img, id, x, y, w, h, unit = 112, seed = grain(x, y)) {
    const family = finishRows[id],
      cols = Math.max(1, round(w / unit)),
      step = w / cols;
    const first = Math.max(0, Math.floor((cam.y - y - 4) / unit));
    for (let j = 0; j < cols; j++) {
      if (x+j*step>cam.x+W+4 || x+(j+1)*step<cam.x-4) continue;
      for (let k = first; k * unit < h && y + k * unit < cam.y + H + 6; k++) {
        const len = Math.min(unit, h - k * unit),
          v = (seed + j + 3 * k) % 5;
        const sheet = v === 4 ? img : family < 4 ? joinery : masonry;
        const tile = v === 4 ? id : (family % 4) * 4 + v;
        panelSample(
          sheet,
          tile,
          round(x + j * step),
          y + k * unit,
          Math.ceil(step),
          len,
          0,
          len / unit,
        );
      }
    }
  }
  function panelSample(
    sheet,
    tile,
    x,
    y,
    w,
    h,
    u = 0,
    v = 1,
    width = 1,
    start = 0,
  ) {
    const sw = sheet.width / 4,
      sh = sheet.height / 4,
      pad = 8;
    g.drawImage(
      sheet,
      (tile % 4) * sw + pad + u * (sw - 2 * pad),
      Math.floor(tile / 4) * sh + pad + start * (sh - 2 * pad),
      width * (sw - 2 * pad),
      v * (sh - 2 * pad),
      x,
      y,
      w,
      h,
    );
  }
  // Tall trunks have bark, a separate flare at ground level and individual
  // changes of direction. Alternate the growth direction at a joint so that
  // long shafts do not show a horizontal tile boundary.
  function bark(f) {
    const { a, b, y, end, seed, type } = f,
      foot = end[1] + 17,
      top = y - 2;
    const w = b - a,
      h = foot - top;
    const count = Math.max(1, round(h / (144 + (seed % 81))));
    const tile = type === "branch" ? 8 + (seed % 4) : seed % 8;
    for (
      let k = Math.max(0, Math.floor(((cam.y - top - 4) * count) / h));
      k < count;
      k++
    ) {
      const yy = round(top + (k * h) / count),
        len = round(top + ((k + 1) * h) / count) - yy;
      if (yy > cam.y + H + 5) break;
      g.save();
      g.translate(a, k % 2 ? yy + len : yy);
      if (k % 2) g.scale(1, -1);
      panelSample(barkArt, tile, 0, 0, w, len);
      g.restore();
    }
    if (h > 78 && foot > cam.y && foot < cam.y + H + 80) {
      const len = Math.min(70, h * 0.34);
      g.save();
      g.beginPath();
      g.moveTo(a, foot - len);
      g.lineTo(a + w * 0.28, foot - len * 0.56);
      g.lineTo(a + w * 0.67, foot - len * 0.84);
      g.lineTo(b, foot - len * 0.4);
      g.lineTo(b, foot);
      g.lineTo(a, foot);
      g.closePath();
      g.clip();
      panelSample(
        barkArt,
        8 + ((seed >>> 6) % 4),
        a,
        foot - len,
        w,
        len,
        0,
        0.63,
      );
      g.restore();
    }
  }
  // Earth shares a world-space grid, including across the narrow slices
  // that make up a slope. Only the grass lip follows the local height.
  // Cache a small set of irregular, overlapping soil edges. An edge always
  // belongs to the tile on the right, including on camera and slope boundaries.
  const soilTiles = new Map();
  function soil(tile) {
    if (soilTiles.has(tile)) return soilTiles.get(tile);
    const c = document.createElement("canvas");
    c.width = 168;
    c.height = 136;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.beginPath();
    ctx.moveTo(0, 136);
    for (let y = 136; y >= 0; y -= 4)
      ctx.lineTo(10 + 7 * Math.sin(y * 0.09 + tile) + (grain(y, tile) % 7), y);
    for (let x = 0; x <= 168; x += 4)
      ctx.lineTo(x, 10 + 6 * Math.cos(x * 0.13 + tile) + (grain(tile, x) % 7));
    ctx.lineTo(168, 136);
    ctx.closePath();
    ctx.clip();
    const w = barkArt.width / 4,
      h = barkArt.height / 4;
    ctx.drawImage(
      barkArt,
      (tile % 4) * w + 8,
      Math.floor(tile / 4) * h + 8,
      w - 16,
      h - 16,
      0,
      0,
      168,
      136,
    );
    soilTiles.set(tile, c);
    return c;
  }
  function earth(l) {
    const { x, y, w, h } = l;
    const width = 144,
      height = 112;
    for (
      let j = Math.floor(Math.max(y, cam.y - 4) / height);
      j * height < y + h + 24 && j * height < cam.y + H + 29;
      j++
    )
      for (
        let i = Math.floor(Math.max(x, cam.x - 4) / width);
        i * width < x + w + 24 && i * width < cam.x + W + 29;
        i++
      ) {
        const family = grain(Math.floor(i / 4), j);
        const tile = 8 + ((i * 3 + j * 5 + (family % 4) + 800) & 7);
        g.drawImage(soil(tile), i * width - 24, j * height - 24);
      }
    if (l.buried) return;
    const sw = strata.width,
      tw = sw * 0.42;
    const step = Math.floor((y + h) / 72);
    for (
      let i = Math.floor((Math.max(x, cam.x - 4) + step * 71) / tw);
      i * tw - step * 71 < x + w && i * tw - step * 71 < cam.x + W + 5;
      i++
    ) {
      const a = i * tw - step * 71;
      g.drawImage(strata, 0, 3, sw, 33, a, y, tw, 13);
    }
    rect(x, y + 12, w, 2, "#1c100a62");
  }
  function pier(x, y, w, h, row) {
    if (h <= 0) return;
    const sy = strata.height / 6;
    for (
      let i = Math.max(0, Math.floor((cam.y - y - 2) / 52) * 52);
      i < h && y + i < cam.y + H + 3;
      i += 52
    ) {
      const len = Math.min(52, h - i);
      g.drawImage(
        strata,
        150 + (abs(x * 7) % 720),
        (row + 0.31) * sy,
        w * 2,
        (sy * 0.61 * len) / 52,
        x,
        y + i,
        w,
        len,
      );
    }
    rect(x, y, w, h, "#060d1660");
    rect(x, y, 2, h, "#100c16");
    rect(x + w - 3, y, 3, h, "#130d17ac");
    rect(x + 2, y, 1, h, "#efbb7570");
  }
  function streetFront(f, id, row) {
    const { a, b, y, end } = f,
      w = b - a,
      base = Math.min(...end),
      h = base - y;
    if (h > 8) {
      if (f.type === "house" && w >= 65 && y > 44) {
        // Recessed gable with a ridge beam. The actual balcony runs across its face.
        const peak = round(a + w * (0.39 + (f.seed % 4) * 0.07)),
          rise = Math.min(44, round(w * 0.32)),
          top = y - rise;
        const cap = [3, 14].includes(id)
          ? "#9ccae1"
          : id >= 13
            ? "#c29550"
            : "#93613d";
        if ([0, 1, 2, 4, 7, 9, 13].includes(id)) {
          const u = b - 24;
          pier(u, top - 6, 13, rise + 6, row);
          pier(u - 2, top - 10, 17, 6, row);
        }
        g.save();
        g.beginPath();
        g.moveTo(a - 4, y);
        g.lineTo(peak, top);
        g.lineTo(b + 4, y);
        g.closePath();
        g.clip();
        facing(facades, id, a, top, w, rise, w, f.seed);
        rect(a, top, w, rise, "#10091860");
        g.restore();
        for (const x of [a - 5, b + 5]) {
          wire(x, y, peak, top, "#1a1118", 8);
          wire(x, y - 1, peak, top - 1, cap, 3);
        }
        pier(peak - 3, top - 5, 6, rise + 6, row);
      }
      const unit = h / Math.max(1, round(h / 115));
      facing(facades, id, a, y, w, h, unit, f.seed);
      rect(a, y, w, h, "#110e1848");
      rect(a, y, w, 10, "#0d0817a1");
      for (let u = y + unit; u < base - 8; u += unit) pier(a, u - 4, w, 8, row);
      pier(a, base - 8, w, 10, row);
    }
    for (const [x, foot] of [
      [a + 2, end[0]],
      [b - 12, end[2]],
    ]) {
      pier(x, y, 10, foot - y + 1, row);
      for (const v of [y + 6, foot - 10]) {
        if (v < y || v + 4 > foot) continue;
        rect(x - 2, v, 14, 5, "#231720");
        rect(x - 1, v, 12, 1, "#b88852");
      }
    }
  }
  function bearing(f, id, row) {
    // Set the braces back from the lip to leave daylight under the ends.
    if (f.type === "gallery" || f.type === "branch") {
      const inset = Math.min(10, Math.floor((f.b - f.a) * 0.21));
      f = { ...f, a: f.a + inset, b: f.b - inset };
    }
    const { a, b, y, end, bottom, seed, type } = f,
      w = b - a,
      m = round((a + b) / 2);
    const reef = type === "reef",
      root = type === "root" || type === "branch",
      slim = type === "gallery" || type === "branch";
    if (w < 19) {
      pier(a, y, w, bottom - y, row);
      return;
    }
    function shoulder() {
      if (slim && bottom - y > 14) {
        const brace = root ? "#765134" : "#825538";
        for (const d of [-1, 1]) {
          const u = d < 0 ? a : b,
            v = root ? m : u - d * 5;
          const depth = Math.min(30, (root ? end[1] : end[d < 0 ? 0 : 2]) - y);
          if (depth < 12) continue;
          const q = root ? u : u - d * Math.min(19, w * 0.41);
          wire(q, y + 2, v, y + depth, "#151017", 7);
          wire(q, y + 2, v, y + depth, brace, 4);
          wire(q, y + 1, v, y + depth - 1, root ? "#a59356" : "#d09862", 1);
        }
      }
    }
    const path = new Path2D();
    if (root || reef) {
      // A forked trunk or buttress broadens at both the ledge and its footing.
      const cx = clamp(m + round((w * ((seed % 9) - 4)) / 20), a + 5, b - 5);
      const foot = end[1],
        r = Math.min(w * 0.44, Math.max(8, w * (reef ? 0.26 : 0.17)));
      if (foot <= y + 3) {
        pier(a, y, 8, end[0] - y, row);
        pier(b - 8, y, 8, end[2] - y, row);
        return;
      }
      const h = foot - y,
        form = reef ? 0 : (seed >>> 8) % 5;
      const flare = Math.min(w * 0.49, r * (1.6 + (seed % 5) * 0.3));
      const lean = (seed & 1 ? 1 : -1) * w * 0.14,
        waist = h * (0.29 + ((seed >>> 4) % 20) / 70);
      path.moveTo(a, y - 2);
      if (form === 1 || form === 3) {
        path.lineTo(a + w * 0.05, y + h * 0.22);
        path.quadraticCurveTo(cx + r * 0.7, y + waist, cx - r, y + h * 0.74);
      } else {
        path.bezierCurveTo(
          a,
          y + h * 0.19,
          cx - r + lean,
          y + h * 0.1,
          cx - r,
          y + waist,
        );
        path.quadraticCurveTo(
          cx - r - lean,
          y + h * 0.63,
          m - flare * 0.52,
          foot - h * 0.14,
        );
      }
      // Let the roots run into sloping ground rather than terminate on a flat cut.
      const drop = Math.min(16, h * 0.21);
      path.lineTo(m - flare, foot + drop);
      path.lineTo(m - flare * 0.3, foot + 3);
      path.lineTo(m, foot + drop);
      path.lineTo(m + flare * 0.41, foot + 1);
      path.lineTo(m + flare, foot + drop);
      if (form === 2 || form === 4) {
        path.quadraticCurveTo(
          cx - r * 0.7,
          y + waist,
          b - w * 0.03,
          y + h * 0.19,
        );
      } else {
        path.bezierCurveTo(
          cx + r + lean,
          foot - h * 0.28,
          cx + r,
          y + h * 0.45,
          cx + r,
          y + h * 0.35,
        );
        path.quadraticCurveTo(cx + r, y + h * 0.15, b, y + 4);
      }
      path.lineTo(b, y - 2);
      path.closePath();
      // Split a mature tree into two boughs around a window onto the forest.
      if (form === 0 && root && w > 100 && h > 86) {
        path.moveTo(cx, y + h * 0.45);
        path.bezierCurveTo(
          cx + w * 0.21,
          y + h * 0.19,
          cx + w * 0.14,
          y + 4,
          cx,
          y + 8,
        );
        path.bezierCurveTo(
          cx - w * 0.22,
          y + 6,
          cx - w * 0.09,
          y + h * 0.23,
          cx,
          y + h * 0.45,
        );
        path.closePath();
      }
    } else {
      const leg = Math.min(w * 0.46, slim ? 9 : 16 + (seed % 13));
      const rise = Math.min(w * 0.49, (bottom - y) * 0.6);
      path.moveTo(a, y - 2);
      path.lineTo(a, end[0] + 1);
      path.lineTo(a + leg, end[0] + 1);
      path.lineTo(a + leg, y + rise);
      path.bezierCurveTo(a + leg, y + 4, b - leg, y + 4, b - leg, y + rise);
      path.lineTo(b - leg, end[2] + 1);
      path.lineTo(b, end[2] + 1);
      path.lineTo(b, y - 2);
      path.closePath();
    }
    g.save();
    g.clip(path);
    if (root) bark(f);
    else blocks(reef ? 4 : row, a, y - 2, w, bottom - y + 20);
    rect(
      a,
      y - 2,
      w,
      bottom - y + 20,
      reef
        ? "#00192880"
        : root
          ? slim
            ? "#050f1244"
            : "#050f1288"
          : "#090a1274",
    );
    rect(a, y, w, 9, "#0a070d82");
    g.lineWidth = slim ? 3 : 5;
    g.strokeStyle = slim ? "#8e684380" : "#0b0b13ab";
    g.stroke(path);
    g.restore();
    if (root || reef) {
      if (end[1] - y > 44 && (reef ? seed % 3 === 0 : seed % 11 === 0))
        fixture(
          reef ? 12 : 8,
          m,
          end[1],
          Math.min(w, 78),
          Math.min(60, end[1] - y),
        );
    } else {
      for (const [x, foot] of [
        [a, end[0]],
        [b - 8, end[2]],
      ]) {
        pier(x, y, 8, foot - y, row);
        if (foot - y > 32) pier(x - 3, foot - 10, 14, 11, row);
      }
    }
    shoulder();
  }
  function mooring({ x, y, base, exit }, id) {
    if (
      x < cam.x - 75 ||
      x > cam.x + W + 75 ||
      base < cam.y - 5 ||
      y > cam.y + H + 6
    )
      return;
    const w = exit ? 34 : 26,
      h = base - y;
    if (h < 1) return;
    g.save();
    g.beginPath();
    g.moveTo(x - w, y - 1);
    g.lineTo(x + w, y - 1);
    g.bezierCurveTo(
      x + w,
      y + h * 0.16,
      x + 6,
      y + h * 0.11,
      x + 14,
      base - h * 0.22,
    );
    g.lineTo(x + w + 8, base + 6);
    g.lineTo(x - w - 8, base + 6);
    g.bezierCurveTo(x - 4, base - h * 0.17, x - 10, y + h * 0.22, x - w, y + 3);
    g.closePath();
    g.clip();
    panelSample(masonry, 4 + (id % 4), x - w - 9, y - 2, 2 * w + 18, h + 10);
    for (const d of [-1, 1]) {
      wire(x + d * 11, y + 5, x + d * 8, base, "#3a756f", 6);
      wire(x + d * 11, y + 5, x + d * 8, base, "#cbad66", 2);
    }
    rect(x - w - 9, y, 2 * w + 18, h + 6, "#031b2a66");
    g.restore();
    poly(
      "#091d28",
      x - w - 3,
      y - 2,
      x + w + 3,
      y - 2,
      x + w - 3,
      y + 6,
      x + 12,
      y + 11,
      x - 12,
      y + 11,
      x - w + 3,
      y + 6,
    );
    wire(x - w, y, x + w, y, "#699b95", 3);
    if (h >= 28) {
      const prop = id === 10 ? 9 : id === 11 ? 13 : 12;
      fixture(prop, x - 14, base + 3, 52, Math.min(42, h));
    }
  }
  function exteriorFront(f) {
    if (f.type !== "house" && f.type !== "hall") return false;
    // Some districts climb from a buried settlement. Allow those
    // storefronts only where a door actually opens onto the landing.
    return f.bottom <= crypt.top || crypt.entries.some(
      (door) => door.x >= f.a - 12 && door.x <= f.b + 12 &&
        abs(door.y - f.bottom) < 15,
    );
  }
  function structure() {
    const id = chapterIndex(),
      row = districts[id][1] || 1;
    const { frames, rails, moorings } = crypt.structure;
    for (const f of frames) {
      if (
        f.b < cam.x - 10 ||
        f.a > cam.x + W + 10 ||
        f.bottom < cam.y - 6 ||
        f.y > cam.y + H + 65
      )
        continue;
      if (exteriorFront(f)) streetFront(f, id, row);
      else bearing(f, id, row);
    }
    for (const a of moorings) mooring(a, id);
    for (const { a, b, y, end, l, feet } of rails) {
      if (b < cam.x - 50 || a > cam.x + W + 50 || y > cam.y + H + 12) continue;
      for (const [x, base] of feet) {
        if (base >= cam.y) pier(round(x) - 4, end - 1, 8, base - end + 2, row);
      }
      if (end < cam.y - 12) continue;
      for (const dx of a === b ? [-l.w * 0.32, l.w * 0.32] : [0]) {
        wire(a + dx, y, b + dx, end, "#17101b", 7);
        wire(a + dx, y, b + dx, end, "#917456", 2);
        for (const [u, v] of [
          [a, y],
          [b, end],
        ]) {
          woodwork(u + dx - 6, v - 5, 12, 11);
          rect(u + dx - 2, v - 2, 4, 4, "#e7be73");
        }
      }
    }
  }
  function districtArt() {
    const id = chapterIndex();
    for (const r of crossings) {
      const x = r.x - r.w / 2,
        y = r.y,
        h = r.end - y;
      if (x > cam.x + W || x + r.w < cam.x || r.end < cam.y || y > cam.y + H)
        continue;
      const industrial = [1, 3].includes(r.material);
      if (industrial)
        for (let side of [x, x + r.w - 7]) woodwork(side, y, 7, h);
      for (let j = 0; j < 16; j++) {
        const v = (time * 47 + j * 83) % h,
          yy = seaLevel() || id === 14 ? r.end - v : y + v;
        rect(
          x + 6 + ((j * 49) % (r.w - 16)),
          yy,
          2,
          seaLevel() ? 2 : 6,
          industrial ? "#ffb955ab" : "#bcefffab",
        );
      }
    }
    for (const { x, y, i, f } of neighbourhood) {
      if (abs(x - cam.x - 240) > 390 || y < cam.y || y > cam.y + H + 230)
        continue;
      const size = i === 0 ? 180 : i === 2 ? 128 : 154;
      g.save();
      const porch = crypt.structure.frames.find(
        (f) =>
          exteriorFront(f) &&
          x >= f.a - 12 &&
          x <= f.b + 12 &&
          abs(f.bottom - y) < 15,
      );
      if (porch) {
        g.restore();
        continue;
      }
      g.globalAlpha *= y > crypt.top ? 0.65 : 0.82;
      const w = landmarks.width / 4;
      g.drawImage(
        landmarks,
        (f % 4) * w,
        Math.floor(f / 4) * w,
        w,
        w,
        x - size / 2,
        y - size + 4,
        size,
        size,
      );
      g.restore();
      if ([2, 7, 8, 9, 13].includes(f))
        for (let k = 0; k < 6; k++) {
          const t = (k / 6 + time * 0.34) % 1;
          rect(
            x + 12 + t * 17,
            y - size + 10 - t * 38,
            4 + 7 * t,
            5,
            "#ebd8c962",
          );
        }
      if (seaLevel()) {
        for (let k = 0; k < 3; k++) {
          const u = time * 0.7 + i + k * 0.32;
          const xx = x + Math.sin(u) * 95,
            yy = y - 82 - k * 10,
            dir = Math.sign(Math.cos(u));
          poly("#87f6d5", xx, yy, xx - 9 * dir, yy - 3, xx - 8 * dir, yy + 3);
          poly(
            "#42c6d9",
            xx - 7 * dir,
            yy,
            xx - 12 * dir,
            yy - 3,
            xx - 12 * dir,
            yy + 3,
          );
        }
      }
    }
    streetscape(id);
  }
  // World-aligned material courses run behind the thin playable trim.
  // Overlap the courses on a staggered bond to break vertical tiling.
  const blockRows = [0, 0, 4, 8, 12, 14];
  const courseCache = new Map();
  function course(tile, unit, rh) {
    if (courseCache.has(tile)) return courseCache.get(tile);
    const c = document.createElement("canvas"),
      ctx = c.getContext("2d");
    c.width = unit + 24;
    c.height = rh + 24;
    ctx.imageSmoothingEnabled = false;
    // Let the stone break across courses. Timber joins follow the frame.
    if (tile >= 4) {
      ctx.beginPath();
      ctx.moveTo(0, c.height);
      for (let v = c.height; v >= 0; v -= 6)
        ctx.lineTo(4 + (grain(tile, v) % 17), v);
      for (let u = 0; u <= c.width; u += 7)
        ctx.lineTo(u, 3 + (grain(u, tile) % 16));
      ctx.lineTo(c.width, 0);
      ctx.lineTo(c.width, c.height);
      ctx.closePath();
      ctx.clip();
    }
    const sw = materials.width / 4,
      sh = materials.height / 4;
    ctx.drawImage(
      materials,
      sw * (tile % 4) + 9,
      sh * Math.floor(tile / 4) + 9,
      sw - 18,
      sh - 18,
      0,
      0,
      c.width,
      c.height,
    );
    if (tile < 4) {
      ctx.fillStyle = "#1b1113";
      ctx.fillRect(0, 0, 6, c.height);
      ctx.fillRect(0, 0, c.width, 6);
      ctx.fillStyle = "#81533a";
      ctx.fillRect(1, 0, 3, c.height);
      ctx.fillRect(0, 1, c.width, 3);
      ctx.fillStyle = "#d3a66b";
      ctx.fillRect(2, 2, 2, 2);
    }
    courseCache.set(tile, c);
    return c;
  }
  function blocks(row, x, y, w, h) {
    const unit = [120, 120, 147, 106, 134, 128][row],
      rh = row === 2 ? 107 : 82;
    const choices = row >= 4 ? 2 : 4;
    const left = Math.max(x, cam.x - 6),
      right = Math.min(x + w, cam.x + W + 6);
    const top = Math.max(y, cam.y - 6),
      bottom = Math.min(y + h, cam.y + H + 6);
    for (let j = Math.floor(top / rh); j * rh < bottom + 24; j++) {
      const shift = row === 1 ? 0 : (j & 1) * round(unit * 0.5);
      for (
        let i = Math.floor((left - shift) / unit);
        i * unit + shift < right + 24;
        i++
      ) {
        const tile = blockRows[row] + ((i + 3 * j + 4096) % choices);
        g.drawImage(course(tile, unit, rh), i * unit + shift - 24, j * rh - 24);
      }
    }
  }
  function terrain(l) {
    const { x, y, w, h } = l,
      id = chapterIndex();
    const row = l.catwalk || l.lift || l.roof ? 1 : districts[id][1];
    const height = strata.height / 6,
      sw = strata.width;
    const sy = row * height + 3;
    // One source pixel scale for the entire wall. Never stretch a brick across a room.
    const scale = 0.42,
      tw = sw * scale;
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    rect(x, y, w, h, ink);
    if (row === 0 && !l.one) earth(l);
    else {
      if (!l.one) blocks(row, x, y, w, h);
      if (!l.buried || l.one) {
        const offset = grain(row, Math.floor((y + h) / 32)) % round(tw);
        const trim = l.one ? 18 : row === 2 ? 15 : 10;
        const start =
          Math.floor((Math.max(x, cam.x - 5) + offset) / tw) * tw - offset;
        for (let a = start; a < x + w && a < cam.x + W + 6; a += tw) {
          g.drawImage(
            strata,
            0,
            sy,
            sw,
            l.one ? height - 7 : (height * trim) / 48,
            a,
            y,
            tw,
            trim,
          );
        }
        if (!l.one) rect(x, y + trim - 2, w, 3, "#100d1966");
      }
    }
    if (!l.buried)
      rect(
        x,
        y,
        w,
        1,
        l.one
          ? gold
          : ["#b4f764", "#ffdc91", "#dcffff", "#ffb057", "#73fdd4", "#ffe48d"][
              row
            ],
      );
    rect(x, y + h - 2, w, 2, "#100b0699");
    g.restore();
    if (l.car) {
      woodwork(x, y + 6, w, 6);
      rect(x + 5, y + 9, w - 10, 2, gold);
    }
    if (l.lift || l.dx || l.dy)
      for (let off of [2, w - 6]) rect(x + off, y, 4, 8, cyan);
  }

  // The negative space matters as much as the ledges. Each row is a cut in
  // an existing floor, in tiles. An empty cut opens into the storey below.
  // A span marked with a profile has a walkable curved bridge instead.
  let northVaults, southVaults, works, thresholds, crypt;
  const crypts = [
    [
      "The Hanging Orchard",
      [
        [17, 28, 32],
        [25, 1, 6],
        [33, 7, 13],
        [41, 1, 5],
        [41, 19, 23, -0.7],
      ],
      [
        [30, 17, 25],
        [9, 33, 41],
      ],
    ],
    [
      "Keel House",
      [
        [28, 25, 37],
        [35, 41, 45],
        [42, 19, 28],
        [49, 27, 32],
        [35, 22, 28, -1],
      ],
      [
        [32, 28, 35],
        [24, 42, 49],
      ],
    ],
    [
      "The Bellows",
      [
        [28, 16, 32],
        [35, 29, 34],
        [42, 9, 15],
        [49, 1, 6],
        [49, 18, 23, -1],
      ],
      [
        [24, 28, 35],
        [13, 42, 49],
      ],
    ],
    [
      "Winter Ossuary",
      [
        [28, 1, 6],
        [35, 1, 9],
        [42, 36, 45],
        [49, 41, 45],
        [42, 14, 19, -1],
      ],
      [
        [3, 28, 42],
        [41, 42, 49],
      ],
    ],
    [
      "Floodgate Reservoir",
      [
        [16, 38, 43],
        [23, 45, 52],
        [30, 42, 48, -0.7],
        [37, 26, 31, -0.6],
        [44, 10, 19, -1.6],
      ],
      [[47, 23, 30]],
    ],
    [
      "Royal Comb",
      [
        [16, 17, 23],
        [23, 17, 21],
        [30, 14, 18, -0.6],
        [37, 33, 36, -0.6],
        [44, 27, 34],
        [51, 30, 34],
        [58, 16, 22, -0.6],
        [30, 19, 26, -1.5],
      ],
      [
        [19, 16, 30],
        [32, 44, 58],
      ],
    ],
    [
      "Sanctum of Antlers",
      [
        [16, 1, 7],
        [23, 45, 56],
        [30, 41, 49],
        [37, 33, 37],
        [44, 1, 8],
        [51, 19, 24, -0.6],
        [23, 11, 16, -1],
      ],
      [
        [3, 16, 23],
        [47, 23, 37],
        [5, 44, 51],
      ],
    ],
    [
      "The Tipping Floor",
      [
        [17, 32, 37],
        [33, 48, 52],
        [49, 47, 51, -0.6],
        [57, 25, 30],
        [33, 7, 10, -0.6],
        [49, 19, 25, -1],
      ],
      [
        [35, 17, 25],
        [50, 33, 41],
        [27, 57, 65],
      ],
    ],
    [
      "The Crucible",
      [
        [17, 32, 39],
        [25, 26, 34],
        [33, 32, 38, -0.6],
        [41, 23, 30],
        [49, 20, 26],
        [57, 26, 32, -0.6],
        [65, 43, 54],
        [33, 5, 11, -1.3],
      ],
      [
        [34, 17, 25],
        [26, 41, 49],
        [47, 65, 73],
      ],
    ],
    [
      "The Escapement",
      [
        [17, 24, 29, -0.6],
        [25, 27, 32],
        [33, 44, 48],
        [41, 20, 24],
        [49, 24, 30],
        [57, 25, 31, -0.6],
        [65, 1, 6],
        [73, 1, 6],
        [25, 6, 10, -0.8],
      ],
      [
        [26, 17, 25],
        [27, 49, 65],
        [3, 65, 81],
      ],
    ],
    [
      "The Split Hull",
      [
        [10, 14, 24],
        [19, 8, 13],
        [28, 2, 9],
        [37, 11, 18],
        [46, 21, 33],
        [55, 29, 39],
      ],
      [],
    ],
    [
      "The Resonator",
      [
        [10, 21, 32],
        [19, 25, 31],
        [28, 19, 25],
        [37, 26, 32],
        [46, 23, 27],
        [55, 21, 33],
      ],
      [],
    ],
    [
      "Ribcage Narrows",
      [
        [10, 26, 35],
        [19, 36, 42],
        [28, 40, 44],
        [37, 38, 43],
        [46, 34, 41],
        [55, 15, 25],
      ],
      [],
    ],
    [
      "The Refuge",
      [
        [17, 11, 18, -0.6],
        [25, 30, 35, -0.6],
        [33, 1, 5],
        [41, 1, 5],
        [49, 28, 33, -0.6],
        [57, 20, 25],
        [33, 16, 22, -1],
      ],
      [
        [3, 33, 49],
        [22, 57, 65],
      ],
    ],
    [
      "The Broken Orrery",
      [
        [17, 28, 35],
        [25, 20, 25],
        [33, 41, 47],
        [41, 26, 38],
        [49, 45, 50],
        [57, 15, 20],
        [65, 43, 47],
        [49, 15, 23, -1.5],
      ],
      [
        [30, 17, 25],
        [45, 33, 41],
        [28, 41, 49],
      ],
    ],
    [
      "Scribes’ Stair",
      [
        [17, 27, 31],
        [25, 1, 5],
        [33, 33, 39],
        [41, 42, 47],
        [49, 23, 28],
        [57, 34, 39],
        [65, 26, 31],
        [73, 1, 7],
        [17, 13, 20, -1.6],
        [73, 25, 33, -1.5],
      ],
      [
        [29, 17, 25],
        [45, 41, 49],
        [37, 57, 65],
      ],
    ],
  ];
  function excavate() {
    const id = chapterIndex(),
      [name, cuts, hoists] = crypts[id];
    crypt = {
      name,
      cuts,
      hoists,
      top: (id === 0 ? 12 : id < 4 ? 22 : seaLevel() ? 0 : 11) * T,
    };
    // Retire the old two-tile cubes. Scenery on the walkable floor has
    // no invisible box around its silhouette. Preserve the pickup trails.
    crypt.props = [];
    if (id === 0)
      spikes = spikes.filter((s) => s.y !== 17 * T || s.x !== 29 * T);
    land = land.filter((l) => {
      if (
        l.solid &&
        l.w === 2 * T &&
        l.h === 2 * T &&
        !l.slope &&
        id >= 4 &&
        !seaLevel()
      ) {
        crypt.props.push({ x: l.x + T, y: l.y + l.h });
        return false;
      }
      return true;
    });
    for (const [row, left, right, rise] of cuts) {
      const y = row * T,
        x = left * T,
        end = right * T;
      const pieces = [];
      for (const l of land) {
        if (
          l.y !== y ||
          l.slope ||
          l.h > 2 * T ||
          l.x >= end ||
          l.x + l.w <= x ||
          l.lift ||
          l.dx ||
          l.dy
        ) {
          pieces.push(l);
          continue;
        }
        if (l.x < x) pieces.push({ ...l, w: x - l.x });
        if (l.x + l.w > end) pieces.push({ ...l, x: end, w: l.x + l.w - end });
      }
      land = pieces;
      if (rise) {
        // Parabolic cambers return to the original lip at both ends.
        const count = right - left,
          at = (i) => (rise * T * 4 * i * (count - i)) / (count * count);
        for (let i = 0; i < count; i++) {
          land.push({
            x: x + i * T,
            y: y + at(i),
            w: T,
            h: 10,
            one: true,
            vaultBridge: true,
            slope: at(i + 1) - at(i),
          });
        }
      } else if (seaLevel()) {
        vents.push(point((left + right) / 2, row));
      } else {
        // Balconies project into each void from opposite abutments.
        const width = right - left;
        for (const [u, v, len] of [
          [left, row + 2, Math.min(3, width * 0.42)],
          [
            right - Math.min(3, width * 0.42),
            row + 4,
            Math.min(3, width * 0.42),
          ],
        ]) {
          land.push({
            ...point(u, v),
            w: len * T,
            h: 9,
            one: true,
            catwalk: true,
            balcony: true,
          });
        }
      }
    }
    // Keep residents, pickups and patrolling enemies on intact lips.
    const footing = (x, y) =>
      land.find(
        (l) =>
          !l.lift && x >= l.x && x <= l.x + l.w && abs(surface(l, x) - y) < 2,
      );
    if (!seaLevel())
      walkers = walkers.filter(
        (a) =>
          !cuts.some(
            ([row, x, z]) => a.y === row * T && a.from < z * T && a.to > x * T,
          ),
      );
    crypt.props = crypt.props.filter(
      (a) =>
        footing(a.x, a.y) &&
        !cuts.some(
          ([row, x, z]) =>
            a.y === row * T && a.x >= (x - 1) * T && a.x <= (z + 1) * T,
        ),
    );
    for (const e of foes)
      if (!seaLevel() && !e.boss && ![1, 5, 7].includes(e.k)) {
        for (const [row, x, z] of cuts)
          if (e.y === row * T) {
            if (e.x <= x * T) e.b = Math.min(e.b, x * T);
            if (e.x >= z * T) e.a = Math.max(e.a, z * T);
          }
      }
    for (const [u, a, b] of hoists) {
      const top = point(u - 1.5, a);
      land.push({
        ...top,
        x0: top.x,
        y0: top.y,
        dy: b - a,
        rate: 190 / ((b - a) * T),
        w: 3 * T,
        h: 11,
        one: true,
        lift: true,
        car: true,
      });
    }
  }
  // Each backdrop is sampled as a single continuous panorama, with a
  // separate world-space layer for moving water, machinery and bridges.
  function deepView() {
    const id = chapterIndex(),
      top = crypt.top;
    // Hide the panorama boundary inside the first playable floor.
    // Both wells cut straight through the soil, so follow their bridge decks.
    const lip = id === 0 ? 8 * T : id < 4 ? 18 * T : seaLevel() ? 0 : 9 * T;
    if (cam.y + H <= lip) return;
    const atlas = id < 8 ? northVaults : southVaults,
      w = atlas.width / 2,
      h = atlas.height / 4;
    const u = clamp((cam.x - westEdge()) / (worldW - westEdge() - W), 0, 1),
      v = clamp((cam.y - top) / (worldH - top - H), 0, 1);
    g.save();
    const sx = (id % 2) * w + 5 + u * (w - 410),
      sy = Math.floor((id % 8) / 2) * h + 6 + v * (h - 237);
    const edge = lip - round(cam.y);
    g.beginPath();
    if (id === 0) {
      const x = -round(cam.x);
      g.moveTo(x + westEdge(), edge + 2 * T + 3);
      for (const [u, v] of [
        [7, 2],
        [12, 0],
        [31, 0],
        [36, 2],
        [worldW / T, 2],
      ])
        g.lineTo(x + u * T, edge + v * T + 3);
      g.lineTo(x + worldW, H + 4);
      g.lineTo(x + westEdge(), H + 4);
    } else if (id < 4) {
      // The descent cuts through a four-tile island. Its rim is above the vault.
      const x = -round(cam.x);
      g.moveTo(x, edge + 3);
      g.lineTo(x + (firstWell[stage] + 1.5) * T, edge + 3);
      g.lineTo(x + (firstWell[stage] + 1.5) * T, edge + 4 * T + 3);
      g.lineTo(x + worldW, edge + 4 * T + 3);
      g.lineTo(x + worldW, H + 4 * T + 4);
      g.lineTo(x, H + 4 * T + 4);
    } else g.rect(0, edge + (seaLevel() ? 0 : 3), W, H - edge + 4);
    g.clip();
    g.drawImage(atlas, sx, sy, 400, 225, 0, 0, W, H);
    rect(0, 0, W, H, "#03090669");
    const ember = [2, 7, 8, 9].includes(id);
    for (let j = 0; j < 20; j++) {
      const y = (((j * 29 + clock * (ember ? -18 : 9)) % H) + H) % H,
        x = (j * 103 + Math.sin(time + j) * 7 + W) % W;
      rect(x, y, 1, ember ? 3 : 1, ember ? "#ffac50cf" : "#d7ffefb0");
    }
    g.restore();
  }
  function vaultDetails() {
    const id = chapterIndex();
    if (id < 4)
      for (const r of ropes) {
        if (
          id === 0
            ? r.y > 10 * T
            : r.x !== firstWell[stage] * T || r.y !== 18 * T
        )
          continue;
        const x = r.x,
          y = r.y;
        for (const d of [-1, 1]) {
          woodwork(x + d * 30 - 4, y - 14, 8, 25);
          rect(x + d * 30 - 4, y - 12, 8, 3, gold);
          wire(x + d * 34, y + 32, x + d * 13, y + 6, "#221610", 7);
          wire(x + d * 34, y + 32, x + d * 13, y + 6, "#925731", 3);
        }
        woodwork(x - 33, y - 9, 66, 5);
      }
    for (const [row, a, b, rise] of crypt.cuts) {
      const x = a * T,
        y = row * T,
        w = (b - a) * T;
      if (
        x > cam.x + W ||
        x + w < cam.x ||
        y > cam.y + H + 70 ||
        y + 260 < cam.y
      )
        continue;
      if (rise) {
        for (let d of [0, w - 7]) {
          woodwork(x + d, y - 22, 7, 33);
          rect(x + d - 1, y - 23, 9, 4, gold);
        }
        for (let j = 0; j < w; j += 12) {
          const t = j / w,
            Y = y + rise * T * 4 * t * (1 - t);
          const q = (j + 12) / w;
          wire(
            x + j,
            Y - 19,
            x + j + 12,
            y + rise * T * 4 * q * (1 - q) - 19,
            "#d1a472",
            2,
          );
          if (j % 24 === 0) wire(x + j, Y - 19, x + j, Y, "#775345", 2);
        }
        continue;
      }
      if (seaLevel()) {
        for (let j = 0; j < 9; j++) {
          let yy = y + 87 - ((time * 34 + j * 19) % 170);
          g.beginPath();
          g.arc(x + w * 0.5 + Math.sin(j + time) * 10, yy, 1 + (j % 3), 0, 7);
          g.strokeStyle = "#94f9ff99";
          g.stroke();
        }
      } else if (id === 4 || id === 3) {
        const stream = id === 4;
        for (let j = 0; j < 6; j++) {
          const xx = x + 8 + j * 4,
            h = stream ? 7 * T : 26 + ((j * 13) % 43);
          if (stream) {
            rect(xx, y, 4, h, j % 2 ? "#58c1de5e" : "#adebfa70");
            rect(
              xx,
              y + ((time * 150 + j * 53) % (h - 14)),
              2,
              14,
              "#d4ffffbd",
            );
          } else poly("#77ceffbe", xx, y, xx + 10, y, xx + 2, y + h);
        }
      } else if (id === 13 || id === 15) {
        for (let xx of [x - 20, x + w + 5]) {
          rect(xx, y + 6, 15, 63, id === 13 ? "#861d3f" : "#452167");
          rect(xx + 2, y + 8, 1, 60, gold);
          rect(xx + 12, y + 8, 1, 60, gold);
          text("ᛟ", xx + 7, y + 36, 12, gold);
        }
      } else if (id === 0 || id === 5 || id === 6) {
        for (let j = 0; j < 10; j++) {
          const xx = x - 12 + j * 2,
            yy = y + 17 + ((j * 31) % 55);
          wire(xx, y + 6, xx + 2, yy, "#36493b", 2);
          poly(
            id === 5 ? "#e79939" : "#579447",
            xx,
            yy,
            xx + 7,
            yy - 5,
            xx + 2,
            yy - 8,
          );
        }
      }
    }
    for (let l of land)
      if (l.car && l.x < cam.x + W && l.x + l.w > cam.x) {
        for (let x of [l.x + 3, l.x + l.w - 4]) {
          wire(x, l.y0, x, l.y, "#1c1120", 3);
          wire(x, l.y0, x, l.y, "#c89660", 1);
        }
      }
    for (let a of crypt.props) {
      if (abs(a.x - cam.x - 240) > 300 || abs(a.y - cam.y - 135) > 210)
        continue;
      const f = [8, 9, 10, 11, 9, 8, 13, 10, 13, 10, 12, 12, 12, 14, 11, 15][
        id
      ];
      fixture(f, a.x, a.y, 45, 41);
    }
  }
  function fixture(frame, x, y, w, h) {
    const tile = works.width / 4;
    const bounds = [
      [20, 46, 217, 177],
      [21, 46, 217, 180],
      [62, 79, 129, 146],
      [51, 12, 143, 213],
      [48, 16, 159, 212],
      [50, 16, 157, 212],
      [30, 19, 193, 209],
      [16, 19, 220, 205],
      [17, 18, 221, 181],
      [18, 18, 221, 181],
      [21, 17, 214, 183],
      [19, 7, 218, 192],
      [20, 13, 217, 206],
      [15, 0, 222, 224],
      [21, 4, 215, 220],
      [19, 19, 220, 204],
    ][frame];
    const [sx, sy, sw, sh] = bounds;
    g.drawImage(
      works,
      (frame % 4) * tile + sx,
      Math.floor(frame / 4) * tile + sy,
      sw,
      sh,
      round(x - w / 2),
      round(y - h + 1),
      w,
      h,
    );
  }
  function woodMechanism({ x, y, on }, i) {
    if (abs(x - cam.x - 240) > 310 || abs(y - cam.y - 135) > 220) return;
    if (region === 0) {
      fixture(on ? 1 : 0, x, y, 68, 50);
      if (on)
        for (let j = 0; j < 8; j++)
          rect(
            x - 16 + j * 4,
            y - 12 + ((time * 38 + j * 7) % 10),
            2,
            3,
            "#c7fcff",
          );
    } else if (region === 1) {
      fixture(on ? 3 : 2, x, y, on ? 42 : 33, on ? 57 : 28);
      if (!on) text(["ᚠ", "ᛒ", "ᛟ"][i], x, y - 34, 12, gold);
    } else {
      fixture(i >= 3 ? 6 : on ? 7 : 4 + (i % 2), x, y, 44, 49);
      if (i >= 3) rect(x + 11, y - 43, 5, 4, moon ? "#db699a" : cyan);
    }
  }

  // R9D. Authored elevations in tiles, indexed by the original landing numbers.
  // Relocate each landing with its occupants. A shaft spans both adjacent decks.
  const firstWell = [14, 8, 10];
  const contours = [
    [17, 30, 38, 51, 59], // root canopy
    [28, 35, 43, 50, 57], // dry dock
    [31, 44, 51, 65, 73], // furnace
    [28, 38, 50, 58, 70], // glacier
    [9, 16, 28, 35, 45, 52, 59],
    [9, 20, 27, 35, 48, 55, 63, 74, 81],
    [9, 17, 24, 37, 44, 51, 62, 69],
    [9, 17, 25, 37, 45, 56, 64, 72],
    [9, 23, 31, 40, 52, 60, 72, 80, 89],
    [9, 17, 29, 37, 45, 57, 65, 73, 85, 93],
    null,
    null,
    null,
    [9, 17, 25, 38, 46, 54, 68, 76],
    [9, 17, 31, 39, 51, 59, 71, 79, 91],
    [9, 21, 29, 39, 47, 57, 65, 75, 83, 95],
  ];
  function setElevations(id) {
    const rows = contours[id],
      start = id === 0 ? 17 : id < 4 ? 28 : 9,
      pitch = id === 0 || id >= 7 ? 8 : 7;
    const offset = (y) => {
      const r = clamp(round((y / T - start) / pitch), 0, rows.length - 1);
      return y < (start - 3.5) * T ? 0 : (rows[r] - start - r * pitch) * T;
    };
    const at = (y) => y + offset(y);
    const row = (y) => at(y * T) / T;
    for (const l of land) {
      const d = offset(l.y);
      if (l.lift) {
        const range = (at(l.y + l.dy * T) - at(l.y)) / T;
        l.rate *= l.dy / range;
        l.dy = range;
      }
      // Full-height partitions terminate at the next floor. Keep thin
      // decks, steps, overhangs and one-way bridge cambers at native scale.
      if (l.solid && l.h >= 5 * T && l.y >= 22 * T)
        l.h += offset(l.y + l.h) - d;
      l.y += d;
      if (l.y0 !== undefined) l.y0 += d;
    }
    const inhabitants = [
      p,
      spawn,
      gate,
      guardian,
      ...foes,
      ...spikes,
      ...beacons,
      ...doors,
      ...wards,
      ...neighbourhood,
      ...walkers,
      ...crypt.props,
      ...signs,
      ...caches,
      ...loot,
    ];
    if (id >= 4) inhabitants.push(...devices);
    if (id >= 4 && id <= 6) inhabitants.push(...errands);
    if (id >= 7 && id <= 9) inhabitants.push(...veins, ...pits, ...rollers);
    for (const a of new Set(inhabitants)) {
      const d = offset(a.k && typeof a.k === "string" ? a.y + 15 : a.y);
      a.y += d;
      if (a.base !== undefined) a.base += d;
    }
    for (const r of ropes) {
      r.y = at(r.y);
      r.end = at(r.end);
    }
    crypt.cuts = crypt.cuts.map(([y, ...args]) => [row(y), ...args]);
    crypt.hoists = crypt.hoists.map(([x, y, z]) => [x, row(y), row(z)]);
    worldH = at(worldH);
    pip.y = p.y - 40;
    cam.y = clamp(p.y - 166, 0, worldH - H);
    crypt.entry = spawn.y;
  }

  // The underwater rooms are contiguous masses with swimmable channels.
  // Each list traces a hull, an organ pipe or a rib in world coordinates.
  function carveReef(id) {
    const stone = (x, y, w, h) =>
      land.push({
        ...point(x, y),
        w: w * T,
        h: h * T,
        solid: true,
        reef: true,
      });
    land = [];
    stone(0, 0, 46, 1);
    stone(0, 64, 46, 1);
    const reef = [
      // Broken keel. Two ragged halves separated by a diagonal breach.
      [
        [0, 10, 8, 3],
        [8, 11, 5, 2],
        [10, 13, 5, 2],
        [16, 18, 7, 2],
        [21, 20, 4, 2],
        [25, 7, 7, 4],
        [28, 4, 2, 3],
        [35, 9, 11, 3],
        [39, 12, 7, 1],
        [0, 18, 4, 4],
        [0, 25, 14, 3],
        [9, 28, 9, 2],
        [15, 30, 5, 2],
        [25, 27, 8, 2],
        [28, 23, 3, 4],
        [35, 24, 11, 4],
        [38, 28, 8, 2],
        [0, 36, 4, 9],
        [7, 37, 4, 3],
        [9, 40, 8, 2],
        [14, 42, 8, 2],
        [17, 44, 4, 4],
        [25, 34, 8, 3],
        [28, 37, 6, 2],
        [35, 38, 11, 1],
        [36, 39, 4, 6],
        [8, 53, 10, 3],
        [13, 51, 3, 2],
        [18, 54, 8, 2],
        [40, 55, 6, 2],
      ],
      // Choir. Tall pipes around an open central nave.
      [
        [0, 10, 5, 2],
        [2, 12, 2, 3],
        [8, 12, 2, 6],
        [19, 1, 2, 11],
        [25, 1, 3, 5],
        [32, 1, 3, 10],
        [35, 10, 3, 2],
        [42, 1, 4, 10],
        [31, 19, 6, 2],
        [33, 21, 3, 9],
        [26, 15, 3, 12],
        [17, 18, 2, 9],
        [0, 28, 13, 2],
        [11, 22, 3, 2],
        [0, 37, 13, 2],
        [1, 39, 3, 13],
        [8, 39, 2, 8],
        [12, 39, 1, 4],
        [19, 34, 3, 12],
        [17, 46, 6, 2],
        [28, 31, 2, 10],
        [30, 38, 5, 3],
        [32, 41, 3, 5],
        [41, 23, 5, 8],
        [41, 44, 5, 2],
        [17, 53, 3, 4],
        [33, 55, 4, 2],
      ],
      // Trench. A winding channel inside opposing sets of bone spurs.
      [
        [0, 10, 6, 3],
        [9, 10, 12, 2],
        [18, 12, 5, 2],
        [21, 14, 3, 3],
        [36, 9, 10, 3],
        [33, 12, 8, 2],
        [32, 14, 4, 3],
        [0, 19, 6, 6],
        [10, 20, 6, 2],
        [14, 22, 5, 2],
        [17, 24, 3, 3],
        [33, 19, 3, 5],
        [30, 24, 5, 2],
        [0, 28, 6, 3],
        [9, 29, 9, 2],
        [15, 31, 7, 2],
        [20, 33, 3, 3],
        [44, 28, 2, 8],
        [32, 34, 6, 2],
        [30, 36, 4, 3],
        [0, 37, 10, 2],
        [13, 39, 6, 2],
        [17, 41, 6, 2],
        [21, 43, 3, 3],
        [41, 45, 5, 2],
        [36, 47, 8, 2],
        [33, 49, 5, 3],
        [0, 46, 10, 2],
        [10, 46, 4, 3],
        [12, 49, 5, 2],
        [15, 51, 3, 3],
        [0, 55, 13, 2],
        [25, 55, 21, 2],
      ],
    ][id - 10];
    // Keep the two long currents and marked entrances clear of the hull.
    const holes = [
      ...crypt.cuts.map(([y, x, z]) => [x, y - 1.5, z, y + 1]),
      ...crossings.map((r) => [
        r.x / T - 1,
        r.y / T - 2,
        r.x / T + 1,
        r.end / T + 1,
      ]),
      ...[
        ...wards,
        ...neighbourhood,
        ...devices,
        ...beacons,
        ...vents,
        ...loot.filter((a) => a.k !== "star"),
      ].map((a) => [a.x / T - 1, a.y / T - 2, a.x / T + 1, a.y / T + 1]),
    ];
    for (const [x, y, w, h] of reef) {
      let pieces = [[x, y, x + w, y + h]];
      for (const [a, b, c, d] of holes) {
        pieces = pieces.flatMap(([u, v, z, t]) => {
          if (a >= z || b >= t || c <= u || d <= v) return [[u, v, z, t]];
          return [
            [u, v, z, b],
            [u, d, z, t],
            [u, Math.max(v, b), a, Math.min(t, d)],
            [c, Math.max(v, b), z, Math.min(t, d)],
          ].filter(([l, k, r, s]) => r - l >= 1 && s - k >= 1);
        });
      }
      for (const [u, v, z, t] of pieces)
        if (z - u !== 2 || t - v !== 2) stone(u, v, z - u, t - v);
    }
    const free = (a) =>
      !land.some(
        (b) =>
          a.x + 10 > b.x &&
          a.x - 10 < b.x + b.w &&
          a.y > b.y &&
          a.y - 30 < b.y + b.h,
      );
    loot = loot.filter((a) => a.k !== "star" || free(a));
    foes = foes.filter(free);
    walkers = land
      .filter(
        (l) =>
          l.w >= 4 * T && l.y >= 5 * T && free({ x: l.x + l.w / 2, y: l.y }),
      )
      .map((l, i) => ({
        from: l.x + 22,
        to: l.x + l.w - 22,
        y: l.y,
        f: id + i,
      }));
  }

  // Each wing is a playable loop. [side, landings, reach at each landing,
  // route through the wing, place, local discovery]. Reach is measured
  // outward from the old edge. The island annexes tuck below the fortress.
  const wings = [
    [
      [
        1,
        [17, 30, 38],
        [19, 32, 14],
        "bough",
        "Apple loft",
        "Pip found the ladder the pickers used.",
      ],
      [
        -1,
        [30, 38, 51],
        [12, 23, 9],
        "bough",
        "Badger stairs",
        "There are teeth marks in the rungs.",
      ],
    ],
    [
      [
        1,
        [28, 35, 43, 50],
        [19, 43, 43, 30],
        "keel",
        "Ferry slip",
        "A passenger list. Mother's name is crossed out.",
      ],
    ],
    [
      [
        1,
        [31, 44, 51, 65, 73],
        [14, 14, 28, 14, 14],
        "stack",
        "Blast chimney",
        "The master smith hid a cold hammer here.",
      ],
    ],
    [
      [
        1,
        [28, 38, 50, 58, 70],
        [48, 39, 29, 19, 10],
        "steps",
        "Blue moraine",
        "A line of tiny footprints ends in the ice.",
      ],
    ],
    [
      [
        -1,
        [16, 28, 35, 45],
        [35, 32, 20, 9],
        "spill",
        "Millrace",
        "The lower sluice once watered three farms.",
      ],
    ],
    [
      [
        1,
        [20, 27, 35],
        [12, 19, 10],
        "comb",
        "Queen’s cell",
        "The bees have sealed a crown in amber.",
      ],
      [
        -1,
        [35, 48, 55],
        [10, 22, 12],
        "comb",
        "Wax chapel",
        "Someone lit these candles this morning.",
      ],
      [
        1,
        [55, 63, 74],
        [10, 19, 11],
        "comb",
        "Honey cellar",
        "Pip finds a bear asleep behind the vats.",
      ],
    ],
    [
      [
        -1,
        [17, 24, 37],
        [32, 21, 9],
        "steps",
        "West tine",
        "The stag left one half of its rack here.",
      ],
      [
        1,
        [17, 37, 44],
        [28, 17, 10],
        "bough",
        "East tine",
        "The carvings point back toward the dial.",
      ],
    ],
    [
      [
        1,
        [45, 56, 64, 72],
        [13, 42, 42, 16],
        "rail",
        "Ore exchange",
        "An empty truck still bears the royal seal.",
      ],
    ],
    [
      [
        -1,
        [31, 40, 52],
        [12, 29, 13],
        "arch",
        "West transept",
        "The fire priests carried snow in copper bowls.",
      ],
      [
        1,
        [31, 40, 52],
        [12, 29, 13],
        "arch",
        "East transept",
        "Their last prayer is a list of miners.",
      ],
    ],
    [
      [
        1,
        [17, 29],
        [17, 17],
        "gear",
        "First tooth",
        "An iron key turns once each winter.",
      ],
      [
        1,
        [45, 57],
        [24, 24],
        "gear",
        "Second tooth",
        "The clock stopped on the night of the raid.",
      ],
      [
        1,
        [73, 85],
        [17, 17],
        "gear",
        "Third tooth",
        "A feather jams the last escapement.",
      ],
    ],
    [],
    [],
    [],
    [
      [
        -1,
        [25, 38, 46, 54, 68, 76],
        [10, 12, 12, 14, 29, 39],
        "steps",
        "Refuge road",
        "Sixteen families carved their names here.",
      ],
    ],
    [
      [
        1,
        [17, 31, 39],
        [16, 35, 18],
        "orbit",
        "Morning arc",
        "A cold star throws two shadows.",
      ],
      [
        -1,
        [59, 71, 79],
        [16, 35, 18],
        "orbit",
        "Evening arc",
        "Her flight path is etched around the sun.",
      ],
    ],
    [
      [
        1,
        [21, 29, 39, 47, 57, 65, 75, 83],
        [9, 15, 21, 27, 33, 39, 45, 51],
        "steps",
        "Index of wings",
        "The last entry is in Alice’s handwriting.",
      ],
    ],
  ];
  const westEdge = () => (chamber || inside ? 0 : crypt?.west || 0);
  function expand(id) {
    crypt.coreWidth = worldW;
    crypt.west = 0;
    crypt.wings = [];
    const island = id > 0 && id < 4;
    const east = island ? 45 : worldW / T;
    const block = (x, y, w, h, opts = {}) => {
      if (w > 0 && h > 0)
        land.push({
          ...point(x, y),
          w: w * T,
          h: h * T,
          extension: true,
          solid: true,
          ...opts,
        });
    };

    for (const side of [-1, 1]) {
      const plan = wings[id].filter((a) => a[0] === side);
      if (!plan.length) continue;
      const edge = side === 1 ? east : 0,
        outward = (u) => edge + side * u;
      const ledge = (u, v, y, h, opts) =>
        block(Math.min(outward(u), outward(v)), y, v - u, h, opts);
      const lip = (u, v, y) =>
        ledge(u, v, y, 0.4, { one: true, solid: false, catwalk: true });
      const wall = (u, v, y, h) =>
        ledge(u, v, y, h, { buried: true, wall: true });
      const extent = Math.max(...plan.flatMap((a) => a[2])) + 2;
      if (side < 0) crypt.west = -extent * T;
      else worldW = Math.max(worldW, (east + extent) * T);
      let roof = island ? 23 : -12;
      for (const [, ys, widths, shape, name, note] of plan) {
        const last = ys.length - 1;
        // Buttresses seal the unused portions of the old boundary.
        wall(0, 2, roof, ys[0] - 5 - roof);
        ledge(0, widths[0] + 2, ys[0] - 6, 1.25, { buried: true });
        const stamp = "wing-" + id + "-" + name;
        const link = shape === "stack" ? 6 : shape === "gear" ? 4 : 0;
        const runs = [];
        for (let k = 0; k <= last; k++) {
          const y = ys[k],
            w = widths[k],
            next = widths[k + 1];
          const lane =
            k === last
              ? 0
              : link ||
                Math.min(w, next) - (shape === "orbit" ? 4 : k % 2 ? 6 : 3);
          const lo = k === 0 ? y - 5 : ys[k - 1];
          // Outside face steps backwards or forwards at the landings.
          const span = Math.max(w, widths[k - 1] || w);
          wall(span, span + 2, lo, y - lo + 1);
          if (k && w !== widths[k - 1]) {
            const a = Math.min(w, widths[k - 1]);
            if (w > widths[k - 1]) ledge(a, span, lo, 1.1, { buried: true });
            else ledge(a, span, y, 1.1);
          }
          if (k === last) ledge(0, w, y, 2.5);
          else {
            const bottom = ys[k + 1];
            ledge(0, lane - 1.5, y, 1.15);
            lip(lane - 1.5, lane + 1.5, y);
            ledge(lane + 1.5, w, y, 1.15);
            const r = {
              ...point(outward(lane), y),
              end: bottom * T,
              wing: true,
            };
            ropes.push(r);
            runs.push(r);
            for (let j = y + 2; j < bottom - 1; j += 3)
              loot.push({ ...point(outward(lane), j), k: "star" });
          }
          if (k) {
            const gap = y - lo,
              outer = span - 2;
            // A second way across the tall chamber, with clear landings
            // on either side of the chain. Each step is a normal jump.
            const count = Math.ceil(gap / 3.5);
            for (let j = 1; j < count; j++) {
              const t = j / count;
              const z =
                shape === "comb"
                  ? outer - abs(t - 0.5) * 10
                  : shape === "arch"
                    ? outer - Math.sin(t * Math.PI) * 8
                    : shape === "bough" || shape === "gear"
                      ? outer - (j % 2) * 4
                      : shape === "orbit"
                        ? outer - 12 * (1 - Math.sin(t * Math.PI))
                        : shape === "rail" || shape === "keel"
                          ? outer * t
                          : outer - 3 * j;
              const u = clamp(z, 3, outer),
                v = y - round(t * gap * 2) / 2;
              lip(u - 1.75, u + 1.75, v);
              loot.push({ ...point(outward(u), v - 0.65), k: "star" });
            }
            if (span >= 14) {
              const a = outward(span - 7),
                b = outward(span - 2);
              const kind = [0, 4, 5, 6, 0, 5, 7, 4, 1, 6, 0, 0, 0, 2, 5, 1][id];
              const hp = 2 + Math.floor(id / 6);
              foes.push({
                ...point((a + b) / 2, y),
                base: y * T,
                k: kind,
                w: 30,
                h: 30,
                hp,
                max: hp,
                a: Math.min(a, b) * T,
                b: Math.max(a, b) * T,
                d: -side,
                phase: k,
                cd: 1,
                wind: 0,
                rush: 0,
                hurt: 0,
              });
            }
          }
        }
        const best = widths.indexOf(Math.max(...widths));
        const chest = point(outward(widths[best] - 1.75), ys[best] - 0.65);
        if (!D.chests.includes(stamp))
          loot.push({ ...chest, id: stamp, k: "secret", note });
        signs.push({
          ...point(outward(2), ys[0]),
          s: name + " • " + (side === 1 ? "east" : "west") + " passage",
        });
        crypt.wings.push({ name, stamp, runs, chest, side, edge, ys, widths });
        roof = ys[last] + 1;
      }
      wall(0, 2, roof, worldH / T + 1 - roof);
    }
  }

  function sculpt(id) {
    if (seaLevel()) return;
    // Shape the core itself. Each relief is an interval on one solid
    // deck, with a signed peak and a fixed underside. Leave both ends
    // level for doors and chain landings.
    const profiles = [
      [
        [30, 19, 26, -1.2],
        [17, 14, 18, -0.65],
        [51, 29, 33, -0.8],
      ],
      [
        [28, 1, 7, -0.8],
        [43, 6, 11, -1],
        [50, 8, 12, -0.5],
      ],
      [
        [44, 22, 28, -1.1],
        [65, 10, 15, -1],
      ],
      [
        [58, 19, 27, -1.5],
        [28, 13, 18, -1],
      ],
      [
        [16, 28, 37, -1.3],
        [28, 31, 38, -1],
        [52, 21, 27, -0.85],
      ],
      [
        [27, 29, 38, -1.35],
        [74, 4, 8, -0.6],
      ],
      [
        [24, 35, 43, -1.3],
        [51, 17, 24, -1.2],
        [62, 32, 38, -1],
      ],
      [
        [17, 37, 44, -1],
        [56, 3, 14, -1.4],
        [64, 39, 49, -1.6],
      ],
      [
        [31, 8, 17, -1.6],
        [60, 31, 42, -1.5],
        [72, 9, 18, -1.25],
      ],
      [
        [29, 36, 43, -1.15],
        [37, 31, 39, -1.3],
        [85, 22, 31, -1.4],
      ],
      [],
      [],
      [],
      [
        [17, 31, 40, -1.4],
        [25, 2, 12, -1.7],
        [54, 34, 42, -1.2],
      ],
      [
        [17, 1, 8, -1.1],
        [39, 22, 33, -1.75],
        [59, 36, 44, -1.5],
      ],
      [
        [29, 21, 29, -1],
        [65, 17, 22, -0.8],
        [83, 38, 48, -1.6],
      ],
    ][id];
    const anchors = [
      ...ropes.map((r) => ({ x: r.x, y: r.end })),
      ...land
        .filter((l) => l.lift)
        .map((l) => ({ x: l.x + l.w / 2, y: l.y0 + l.dy * T })),
      ...wards,
      ...neighbourhood,
      ...doors,
      ...beacons,
      ...spikes,
      ...signs,
      ...caches,
      ...crypt.props,
      ...(region >= 0 ? devices : []),
      ...(id >= 4 && id <= 6 ? errands : []),
      ...(id >= 7 && id <= 9 ? [...veins, ...pits, ...rollers] : []),
    ];
    function ridge(l, a, b, peak) {
      // Keep flat loading pads under both ends of every transport.
      let spans = [[a, b]];
      for (const o of anchors) {
        if (o.y !== l.y) continue;
        const x = o.x / T;
        spans = spans
          .flatMap(([u, v]) => [
            [u, Math.min(x - 1.25, v)],
            [Math.max(x + 1.25, u), v],
          ])
          .filter(([u, v]) => v - u >= 4);
      }
      if (!spans.length) return;
      [a, b] = spans.sort(([u, v], [x, z]) => z - x - (v - u))[0];
      peak = Math.max(peak, -(b - a) * 0.16);

      const mid = a + (b - a) * [0.38, 0.52, 0.56, 0.44][id % 4],
        start = l.x / T,
        end = (l.x + l.w) / T;
      const parts = [];
      const flat = [2, 7, 9, 13, 15].includes(id) ? 0.13 : 0;
      const left = mid - flat * (b - a),
        right = mid + flat * (b - a);
      for (const [u, v, h, k] of [
        [start, a, 0, 0],
        [a, left, 0, peak],
        [left, right, peak, peak],
        [right, b, peak, 0],
        [b, end, 0, 0],
      ]) {
        if (v <= u) continue;
        parts.push({
          ...l,
          x: u * T,
          w: (v - u) * T,
          y: l.y + h * T,
          h: l.h - h * T,
          slope: (k - h) * T,
          relief: true,
        });
      }
      land.splice(land.indexOf(l), 1, ...parts);
      const path = (x) => {
        const part = parts.find((q) => x >= q.x && x <= q.x + q.w);
        return part ? surface(part, x) : l.y;
      };
      for (const w of walkers)
        if (w.y === l.y && w.from < b * T && w.to > a * T) w.path = path;
      for (const e of foes)
        if (
          e.base === l.y &&
          e.a < b * T &&
          e.b > a * T &&
          ![1, 5, 7].includes(e.k)
        )
          e.path = path;
      for (const o of [...loot, ...foes, ...signs, ...crypt.props]) {
        if (
          o.x <= a * T ||
          o.x >= b * T ||
          abs(o.y + (typeof o.k === "string" ? 15 : 0) - l.y) > 2
        )
          continue;
        o.y = path(o.x) - (typeof o.k === "string" ? 15 : 0);
        if (o.base !== undefined) o.base = o.y;
      }
    }
    for (const [y, a, b, h] of profiles) {
      const l = land.find(
        (o) =>
          o.solid &&
          !o.slope &&
          o.y === y * T &&
          o.x <= a * T &&
          o.x + o.w >= b * T,
      );
      if (l) ridge(l, a, b, h);
    }
    for (const l of [...land]) {
      if (!l.extension || l.wall || l.buried || l.one || l.w < 11 * T) continue;
      const x = l.x / T,
        w = l.w / T;
      ridge(l, x + 2, x + w - 2, -Math.min(2.25, (w - 4) * 0.17));
    }
  }

  let fieldLimits={trail:0,foes:0};
  function level(n, woodLevel = -1) {
    buildLevel(n, woodLevel);
    shapeDistrict();
    rebuild();
    excavate();
    if (seaLevel()) carveReef(chapterIndex());
    const id = chapterIndex();
    if (!seaLevel()) setElevations(id);
    expand(id);
    sculpt(id);
    fieldLimits={trail:loot.filter(a=>a.k==="star").length,foes:foes.length};
    for (const a of loot) if (a.k==="secret") {
      a.id ??= region<0?"fjord-"+id:region+"-"+a.x/T;
    }
    loot=loot.filter(a=>a.k!=="secret"||!D.chests.includes(a.id));
    crypt.structure = planStructure(id);
    crypt.entries = [
      ...wards,
      ...streetDoors[id].map(([x, y, name, object, note], i) => ({
        ...point(x, y),
        name,
        object,
        note,
        key: "loft-" + id + "-" + i,
        layout: i + id * 5,
      })),
    ];
    for (const l of land) {
      if (!l.solid || l.slope) continue;
      l.buried =
        l.buried ||
        land.some(
          (b) =>
            !b.one && b.y + b.h === l.y && b.x <= l.x && b.x + b.w >= l.x + l.w,
        );
    }
  }
  function buildLevel(n, woodLevel) {
    region = woodLevel;
    ride = task = null;
    newBattle();
    chamber = null;
    stage = n;
    worldW = n === 3 ? 46 * T : 2400;
    worldH = n === 3 ? 52 * T : 59 * T;
    time = 0;
    state = "play";
    rooms = [];
    land = [];
    ropes = [];
    foes = [];
    loot = [];
    shots = [];
    fx = [];
    spikes = [];
    signs = [];
    freeze = shake = notice = 0;
    secret = false;
    stars = 0;
    // Coordinates are in tiles. Bridges are one-way. Solid islands extend to the sea.
    function island(x, y, w) {
      land.push({ x: x * T, y: y * T, w: w * T, h: (22 - y) * T });
    }
    function ledge(x, y, w, dx = 0, dy = 0) {
      land.push({
        x: x * T,
        y: y * T,
        w: w * T,
        h: 10,
        one: true,
        dx,
        dy,
        x0: x * T,
        y0: y * T,
      });
    }
    function rope(x, y, end) {
      ropes.push({ x: x * T, y: y * T, end: end * T });
    }
    function item(x, y, k = "star") {
      loot.push({ x: x * T, y: y * T - 15, k });
    }
    function trail(x, y, count) {
      for (let i = 0; i < count; i++) item(x + i, y);
    }
    function mob(k, x, y, a, b) {
      let h = [27, 30, 37, 68, 26, 28, 30, 32][k],
        hp = [2, 1, 3, 14, 3, 2, 2, 2][k];
      foes.push({
        k,
        x: x * T,
        y: y * T,
        base: y * T,
        a: a * T,
        b: b * T,
        h,
        w: [32, 29, 30, 62, 34, 26, 34, 27][k],
        hp,
        max: hp,
        d: -1,
        cd: 1,
        wind: 0,
        rush: 0,
        hurt: 0,
        phase: x,
      });
    }
    function trap(x, y, w) {
      spikes.push({ x: x * T, y: y * T, w: w * T });
    }
    function sign(x, y, s) {
      signs.push({ x: x * T, y: y * T, s });
    }
    function post(x, y, end, z) {
      flag = { x: x * T, y: y * T };
      gate = { x: end * T, y: z * T };
    }
    // The lower passage and gallery share real ceilings. Each break in a
    // gallery has a return chain so a missed seal can always be recovered.
    function slab(x, y, w, h = 1) {
      land.push({ x: x * T, y: y * T, w: w * T, h: h * T, solid: true });
    }
    function room(x, y, w, h, ice = false) {
      rooms.push({ x: x * T, y: y * T, w: w * T, h: h * T, ice });
    }
    function shaft(x, y, z) {
      rope(x, y, z);
      ledge(x - 1, y, 2);
    }
    if (region >= 0)
      return (
        region >= 9
          ? homelandStage
          : region >= 6
            ? reefStage
            : region >= 3
              ? emberStage
              : woodStage
      )(region, {
        slab,
        ledge,
        shaft,
        mob,
        sign,
        item,
        trap,
        trail,
      });
    // Rootfall Hollow. Each cut in the bedrock joins two playable floors.
    if (n === 3) {
      const floor = (x, y, w, h = 2) => slab(x, y, w, h);
      function hill(x, y, w, rise) {
        land.push({
          x: x * T,
          y: y * T,
          w: w * T,
          h: (12 - y) * T,
          solid: true,
          slope: rise * T,
        });
      }
      function well(x, y, z) {
        rope(x, y, z);
        ledge(x - 1.5, y, 3);
        for (let j = y + 2; j < z; j += 2) item(x, j);
      }
      spawn = { x: 2.5 * T, y: 10 * T };

      floor(0, 10, 7);
      hill(7, 10, 5, -2);
      floor(12, 8, 6, 4);
      well(19.5, 8, 17);
      floor(21, 8, 10, 4);
      hill(31, 8, 5, 2);
      floor(36, 10, 4);
      well(41.5, 10, 17);
      floor(43, 10, 3);
      sign(4, 10, "Oak trail • ↓ climb down • Tab map");
      trail(5, 10, 2);
      for (let i = 0; i < 5; i++) item(7.5 + i, 9.8 - i * 0.4);
      mob(0, 15, 8, 13, 17);
      sign(17, 8, "↓ into the roots • find the horn below");
      ledge(24, 5, 5);
      trail(25, 5, 3);
      item(30, 8, "heart");
      gate = { x: 44.5 * T, y: 10 * T };
      // Root gallery and split bell chamber
      floor(0, 17, 5);
      well(6.5, 17, 25);
      floor(8, 17, 17);
      well(26.5, 17, 25);
      floor(28, 17, 18);
      ledge(1, 14, 3);
      item(2, 14, "rune");
      trail(10, 17, 5);
      mob(2, 13, 17, 10, 16);
      mob(0, 36, 17, 31, 39);
      trap(29, 17, 1);
      // A low arch under the ridge links the return well to the orchard lift.
      // Taper the actual collision ceiling with the hanging roots.
      [
        5, 9, 13, 16, 18, 19, 21, 26, 32, 30, 33, 39, 45, 41, 37, 36, 31, 28,
        25, 26, 20, 14, 12, 7,
      ].forEach((depth, i) => {
        floor(31 + i / 4, 12, 0.25, depth / T);
      });
      ledge(36, 14.5, 3);
      item(36.5, 14.5, "rune");
      item(38, 14.5);
      item(39.5, 14);
      for (const l of land)
        if (l.one && [19.5, 41.5].includes(l.x / T + 1.5)) l.catwalk = true;
      sign(22, 17, "West • sealed note    East • deep shaft");
      floor(0, 25, 13);
      well(14.5, 25, 33);
      floor(16, 25, 21);
      well(38.5, 25, 33);
      floor(40, 25, 6);
      ledge(9, 22, 4);
      trail(9.5, 22, 3);
      ledge(19, 22, 4, 2, 0);
      item(21, 21, "heart");
      mob(1, 18, 22, 15, 24);
      mob(2, 32, 25, 29, 35);
      floor(24, 19, 1, 3);
      ledge(41, 22, 4);
      item(43, 22, "rune");
      trap(34, 25, 2);
      // Central bridge, treasure vault and the ice works
      floor(0, 33, 4);
      well(5.5, 33, 41);
      floor(7, 33, 15);
      well(23.5, 33, 41);
      floor(25, 33, 21);
      ledge(1, 30, 4);
      item(2, 30, "secret");
      trail(8, 33, 5);
      mob(0, 20, 33, 16, 21);
      floor(30, 27, 2, 6);
      ledge(34, 30, 3);
      trail(34.5, 30, 3);
      item(43, 33, "heart");
      floor(0, 41, 11);
      well(12.5, 41, 49);
      floor(14, 41, 20);
      well(35.5, 41, 49);
      floor(37, 41, 9);
      mob(1, 9, 38, 3, 12);
      mob(2, 28, 41, 25, 32);
      trap(17, 41, 2);
      ledge(16, 38, 5);
      ledge(39, 38, 5, 0, -2);
      trail(40, 36, 3);
      floor(0, 49, 46, 4);
      floor(0, 43, 5, 2);
      trail(7, 49, 4);
      mob(0, 17, 49, 14, 20);
      ledge(20, 46, 6);
      item(23, 46, "rune");
      trap(28, 49, 2);
      mob(2, 32, 49, 31, 34);
      item(43, 49, "heart");
      doors = [
        [3, 17],
        [42, 33],
        [8, 25],
        [40, 41],
        [39, 49],
        [38, 10],
      ].map(([x, y], i) => ({ x: x * T, y: y * T, seen: i === 5 }));
      beacons = [
        [19.5, 17],
        [27, 25],
        [23.5, 41],
      ].map(([x, y]) => ({ x: x * T, y: y * T }));
      sign(37, 49, "Root door • ↑ back to daylight");
      sign(40, 17, "↑ to the arch   •   west to orchard lift");
    } else {
      spawn = { x: 60, y: 432 };

      if (n === 0) {
        island(0, 18, 21);
        island(24, 18, 12);
        island(39, 16, 9);
        island(51, 18, 15);
        sign(3.9, 18, "Move ◀ ▶    Space • jump    X • cut");
        trail(5, 18, 4);
        ledge(7, 15, 5);
        ledge(13, 13, 5);
        rope(16, 9, 18);
        ledge(12, 9, 6);
        ledge(6, 7, 4);
        trail(8, 15, 3);
        item(14, 13, "rune");
        item(7, 7, "secret");
        trail(13, 9, 3);
        mob(0, 15, 18, 11, 20);
        sign(17, 18, "↑ ↓ climb chains   •   ↓ + jump drops");
        ledge(20, 15, 4);
        trail(21, 15, 3);
        mob(1, 24, 13, 20, 28);
        post(29, 18, 63, 18);
        sign(30, 18, "Hold Z • wing bounce    C • throw star");
        ledge(27, 13, 6);
        item(29, 13, "heart");
        ledge(34, 11, 5);
        trail(35, 11, 3);
        ledge(36, 17, 2, 1, 0);
        mob(2, 44, 16, 40, 47);
        ledge(42, 13, 4);
        rope(44, 8, 16);
        ledge(43, 8, 5);
        trail(44, 8, 3);
        ledge(49, 10, 4);
        item(51, 10, "rune");
        ledge(51, 15, 5);
        trail(52, 15, 3);
        mob(1, 54, 12, 52, 58);
        trap(56, 18, 2);
        mob(0, 61, 18, 59, 64);
      } else if (n === 1) {
        island(0, 18, 12);
        island(16, 19, 10);
        island(29, 17, 8);
        island(42, 18, 9);
        island(54, 16, 12);
        sign(3.9, 18, "Hold Z to spring high   •   ↓ + X dives");
        ledge(5, 15, 4);
        ledge(10, 12, 4);
        ledge(15, 10, 5);
        rope(18, 6, 19);
        ledge(14, 6, 5);
        item(15, 6, "secret");
        trail(6, 15, 3);
        trail(11, 12, 3);
        item(16, 10, "rune");
        mob(1, 12, 10, 8, 14);
        mob(0, 21, 19, 17, 25);
        ledge(23, 14, 3, 0, -4);
        ledge(28, 10, 5);
        item(30, 10, "heart");
        trap(32, 17, 2);
        post(35, 17, 64, 16);
        ledge(38, 15, 3, 1.7, 0);
        mob(1, 40, 11, 36, 45);
        trail(38, 13, 3);
        mob(2, 48, 18, 43, 50);
        rope(46, 11, 18);
        ledge(44, 11, 5);
        ledge(50, 8, 4);
        ledge(55, 6, 5);
        item(58, 6, "rune");
        trail(51, 8, 3);
        ledge(55, 12, 4);
        rope(57, 6, 16);
        mob(1, 55, 9, 53, 60);
        trap(60, 16, 1);
        mob(0, 58, 16, 55, 59);
      } else {
        island(0, 18, 15);
        island(18, 16, 9);
        island(31, 18, 10);
        island(44, 18, 22);
        ledge(5, 15, 4);
        ledge(10, 12, 4);
        rope(12, 7, 18);
        ledge(9, 7, 5);
        item(10, 7, "rune");
        mob(2, 10, 18, 7, 14);
        trail(6, 15, 3);
        mob(1, 17, 11, 14, 20);
        ledge(16, 13, 4);
        ledge(22, 12, 3, 0, -4);
        ledge(26, 8, 5);
        item(28, 8, "secret");
        trail(27, 8, 3);
        trap(21, 16, 2);
        ledge(27, 15, 3, 1, 0);
        rope(34, 10, 18);
        ledge(32, 10, 5);
        item(36, 10, "rune");
        post(39, 18, 64, 18);
        sign(39, 18, "Frost King   •   jump his ground waves");
        ledge(46, 15, 4);
        ledge(54, 14, 4);
        ledge(60, 15, 4);
        item(61, 15, "heart");
        mob(3, 57, 18, 46, 62);
      }

      if (n === 0) {
        room(10, 4, 10, 14);
        slab(10, 4, 10);
        slab(11, 9, 4);
        slab(12, 13, 3);
        room(24, 7, 14, 13);
        slab(24, 7, 14);
        slab(26, 13, 6);
        shaft(33, 11, 18);
        trail(26, 13, 3);
        mob(2, 29, 13, 27, 31);
        room(40, 4, 9, 12, true);
        slab(40, 4, 9);
        slab(45, 8, 3);
        slab(41, 13, 2);
        room(57, 8, 9, 10);
        slab(57, 8, 4);
        slab(63, 8, 3);
        slab(58, 13, 7);
        trail(59, 13, 4);
        shaft(62, 8, 13);
      } else if (n === 1) {
        room(0, 6, 12, 12);
        slab(0, 6, 12);
        slab(0, 11, 2);
        slab(4, 11, 2);
        shaft(3, 11, 18);
        trail(4, 11, 2);
        room(12, 2, 10, 17);
        slab(12, 2, 10);
        slab(13, 6, 4);
        slab(14, 10, 3);
        slab(19, 14, 3);
        room(26, 5, 12, 14);
        slab(26, 5, 12);
        slab(28, 10, 5);
        shaft(34, 10, 17);
        room(42, 2, 24, 16);
        slab(42, 2, 24);
        slab(42, 11, 3);
        slab(47, 11, 3);
        slab(54, 6, 2);
        slab(58, 6, 6);
        slab(58, 12, 8);
        mob(2, 62, 12, 59, 64);
        trail(60, 12, 4);
      } else {
        room(0, 3, 16, 15, true);
        slab(0, 3, 16);
        slab(5, 7, 6);
        slab(13, 7, 3);
        slab(7, 12, 4);
        slab(13, 12, 2);
        trail(6, 7, 3);
        room(18, 3, 20, 16, true);
        slab(18, 3, 20);
        slab(26, 8, 5);
        slab(31, 10, 2);
        slab(35, 10, 3);
        room(44, 5, 22, 13);
        slab(44, 5, 22);
        slab(44, 10, 7);
        slab(54, 10, 6);
        slab(62, 10, 4);
        shaft(52, 10, 18);
        shaft(61, 10, 18);
        trail(55, 10, 5);
        mob(2, 48, 10, 45, 50);
        foes = foes.filter((e) => e.k !== 3);
        mob(2, 56, 18, 53, 59);
      }
      // Each stronghold folds its route back across three storeys.
      room(66, 4, 34, 16, n === 2);
      slab(66, 4, 34, 2);
      island(66, 19, 34);
      slab(82, 10, 2, 9);
      slab(99, 6, 1, 13);
      if (n === 0) {
        slab(66, 14, 13);
        slab(70, 10, 12);
        shaft(80, 14, 19);
        shaft(68, 10, 14);
        ledge(69, 10, 1);
        // The west chain only connects the upper storeys.
        slab(66, 10, 1, 4);
        item(76, 14, "rune");
        trail(71, 14, 4);
        mob(2, 72, 19, 70, 76);
        trap(75, 19, 2);
        trail(77, 19, 3);
        sign(69, 19, "East chain ↑   •   gallery returns west");
      } else if (n === 1) {
        slab(66, 13, 4);
        slab(74, 13, 8);
        slab(66, 9, 12);
        shaft(72, 13, 19);
        ledge(70, 13, 1);
        ledge(73, 13, 1);
        shaft(80, 9, 13);
        item(68, 13, "rune");
        mob(2, 77, 13, 75, 79);
        trail(75, 19, 5);
        item(80, 19, "heart");
        trap(69, 19, 1);
        trail(70, 9, 5);
        // A passage through the upper landing leads out over the central wall.
      } else {
        slab(66, 14, 7);
        slab(76, 14, 6);
        slab(70, 10, 12);
        shaft(74, 14, 19);
        ledge(75, 14, 1);
        shaft(68, 10, 14);
        ledge(69, 10, 1);
        item(80, 14, "rune");
        mob(0, 78, 14, 77, 81);
        mob(2, 70, 19, 67, 72);
        trail(76, 19, 5);
        trap(71, 14, 1);
      }
      if (n === 1) {
        slab(82, 9, 2);
        slab(78, 9, 1);
        slab(81, 9, 1);
      }
      trail(77, n === 1 ? 9 : 10, 3);
      // The last chamber has its own return ladder, dais and entry balcony.
      slab(84, 10, 4);
      shaft(89, 10, 19);
      slab(90, 10, 5);
      ledge(94, 14, 4);
      ledge(85, 15, 3);
      trail(91, 10, 3);
      item(96, 14, "heart");
      if (n === 2) {
        sign(85, 10, "Frost King below • jump the shockwaves");
      } else {
        mob(1, 94, 13, 91, 97);
        mob(n === 1 ? 2 : 0, 90, 19, 86, 95);
      }
      gate = { x: 97 * T, y: 19 * T };
      beacons = [flag, { x: 67 * T, y: 19 * T }];
      // Paired passage doors make backtracking for seals inexpensive.
      doors = [
        [5, 18],
        [64, n === 1 ? 16 : 18],
        [81, 19],
        [92, 19],
      ].map(([x, y]) => ({ x: x * T, y: y * T }));
    }
    // Connect the surface to a lower district through the first island.
    caches = [];
    found = 0;
    function cache(x, y) {
      const taken = recovered.has(n * 2 + caches.length);
      if (taken) found++;
      caches.push({ x: x * T, y: y * T, open: taken });
    }
    if (n === 3) {
      cache(3, 25);
      cache(43, 41);
      mob(7, 25, 33, 24, 29);
      mob(4, 39, 49, 37, 44);
    } else {
      const mouth = firstWell[n],
        first = land[0],
        end = first.w / T;
      first.w = (mouth - 1.5) * T;
      island(mouth + 1.5, 18, end - mouth - 1.5);
      const descent = (x, y, z) => {
        shaft(x, y, z);
        ledge(x - 1.5, y, 3);
        for (let j = y + 2; j < z; j += 2) item(x, j);
      };
      descent(mouth, 18, 28);
      slab(0, 22, mouth - 1.5);
      slab(mouth + 1.5, 22, 46 - mouth - 1.5);

      sign(
        mouth + 1,
        18,
        [
          "↓ Drowned docks • find the compass",
          "↓ Machine hall • restart the bellows",
          "↓ Ice crypt • optional relic",
        ][n],
      );
      // Solid shelves are split at each shaft. The entire loop is reversible.
      function shelf(y, holes) {
        let edge = 0;
        for (let x of holes) {
          slab(edge, y, x - 1.5 - edge, 2);
          descent(x, y, y + 7);
          edge = x + 1.5;
        }
        slab(edge, y, 45 - edge, 2);
      }
      function bridge(x, y, w) {
        ledge(x, y, w);
        trail(x + 0.5, y, w);
      }
      if (n === 0) {
        shelf(28, [16, 39]);
        shelf(35, [5, 29]);
        shelf(42, [13, 37]);
        shelf(49, [6, 25]);
        slab(21, 23, 2, 5);
        slab(17, 37, 2, 5);
        slab(32, 44, 2, 5);
        bridge(2, 25, 4);
        bridge(25, 32, 6);
        bridge(34, 39, 5);
        bridge(18, 46, 4);
        trap(10, 35, 2);
        trap(31, 42, 2);
        trap(14, 49, 2);
        mob(4, 12, 28, 10, 15);
        mob(7, 21, 35, 18, 26);
        mob(4, 40, 42, 39, 44);
        mob(4, 20, 49, 18, 23);
        mob(1, 34, 32, 30, 39);
        item(41, 28, "heart");
        item(9, 42, "heart");
        cache(3, 35);
        cache(42, 49);
        sign(15, 28, "The lamp sank with the last ferry.");
        sign(28, 35, "Follow the drowned bells to the seabed.");
      } else if (n === 1) {
        shelf(28, [4, 34]);
        shelf(35, [19, 41]);
        shelf(42, [7, 31]);
        shelf(49, [17, 39]);
        slab(27, 30, 2, 5);
        slab(15, 37, 2, 5);
        slab(26, 44, 2, 5);
        ledge(10, 32, 4, 3, 0);
        ledge(22, 39, 4, 2, 0);
        ledge(30, 46, 4, 3, 0);
        trap(12, 35, 3);
        trap(22, 42, 3);
        trap(32, 49, 3);
        bridge(21, 25, 4);
        bridge(2, 39, 3);
        bridge(10, 46, 4);
        mob(5, 14, 27, 11, 19);
        mob(2, 23, 35, 21, 26);
        mob(5, 38, 41, 34, 43);
        mob(5, 11, 48, 8, 15);
        mob(4, 5, 35, 3, 9);
        item(31, 35, "heart");
        item(23, 49, "heart");
        cache(42, 28);
        cache(3, 49);
        sign(6, 28, "No bellows. No lift. No way to the crown.");
        sign(20, 35, "Three furnaces still breathe below.");
      } else {
        shelf(28, [20, 40]);
        shelf(35, [10, 31]);
        shelf(42, [4, 25]);
        shelf(49, [13, 36]);
        slab(28, 23, 2, 5);
        slab(16, 30, 2, 5);
        slab(21, 44, 2, 5);
        bridge(12, 25, 4);
        bridge(35, 32, 4);
        bridge(16, 39, 5);
        bridge(2, 46, 3);
        trap(26, 35, 2);
        trap(13, 42, 2);
        trap(30, 49, 2);
        mob(6, 14, 28, 11, 18);
        mob(7, 34, 35, 33, 40);
        mob(6, 19, 42, 17, 23);
        mob(7, 8, 49, 5, 11);
        mob(6, 40, 49, 38, 44);
        item(21, 35, "heart");
        item(27, 49, "heart");
        cache(42, 28);
        cache(43, 42);
        sign(11, 28, "The King hid the dawn behind his mirror.");
        sign(32, 35, "Listen for the howl. Jump the pounce.");
      }
      // The lowest passage rises and falls across a stone causeway.
      const ridge = [7, 8, 27][n];
      slab(0, 56, ridge, 3);
      land.push({
        solid: true,
        x: ridge * T,
        y: 56 * T,
        w: 3 * T,
        h: 3 * T,
        slope: -T,
      });
      slab(ridge + 3, 55, 2, 4);
      land.push({
        solid: true,
        x: (ridge + 5) * T,
        y: 55 * T,
        w: 3 * T,
        h: 4 * T,
        slope: T,
      });
      slab(ridge + 8, 56, 38 - ridge, 3);
      trail(ridge + 3, 55, 2);
      const relic = [19, 31, 8][n];
      ledge(relic - 2, 53, 4);
      item(relic, 53, "rune");
      trail(relic - 1, 56, 3);
      mob([4, 5, 6][n], 24, n === 1 ? 55 : 56, 20, 28);
      item(3, 56, "heart");
      item(42, 56, "heart");
      beacons.push(
        { x: mouth * T, y: 28 * T },
        { x: [29, 19, 31][n] * T, y: 35 * T },
        { x: [25, 17, 13][n] * T, y: 49 * T },
      );
      doors.push(
        { x: (relic + 4) * T, y: 56 * T },
        { x: (n === 2 ? 7.5 : 10) * T, y: 18 * T, seen: true },
      );
      sign(relic + 4, 56, "↑ Lift to the surface");
    }
    p = {
      ...spawn,
      h: 32,
      w: 18,
      v: 0,
      u: 0,
      hp: maxHP(),
      d: 1,
      ground: land[0],
      coyote: 0,
      buffer: 0,
      drop: 0,
      inv: 0,
      cut: 0,
      combo: 0,
      chain: 0,
      bolt: 0,
      runes: 0,
    };
    pip = {
      x: p.x,
      y: p.y - 40,
      aid:
        1 +
        Number(echoes.has(2)) +
        Number(wear(5)) +
        Number(bond(0, 1)) +
        Number(charter(0, 0)),
    };
    drop = null;
    claim = false;
    mob(
      [4, 5, 3, 0][n],
      n === 3 ? 42 : 94,
      n === 3 ? 10 : 19,
      n === 3 ? 37 : 85,
      n === 3 ? 44 : 97,
    );
    guardian = foes.pop();
    const life = [8, 9, 14, 6][n];
    Object.assign(guardian, {
      boss: true,
      active: false,
      hp: life,
      max: life,
      h: n === 2 ? 68 : 44,
      w: n === 2 ? 62 : 50,
    });
    cam = { x: 0, y: n === 3 ? 74 : 218 };
    silence();
    once([7, 10, 9, 4][n]);
    once(60);
  }
  function drawParticles() {
    g.save();
    for (const a of fx) {
      if (Math.abs(a.x-cam.x-W/2)>W/2+30 || Math.abs(a.y-cam.y-H/2)>H/2+30) continue;
      const q = clamp(a.life/a.duration,0,1);
      g.globalAlpha = Math.min(1,q*2);
      if (a.flash) {
        sparkle(a.x,a.y,q*16,a.color+"80");
        sparkle(a.x,a.y,q*10,white);
      } else if (a.star) {
        sparkle(a.x,a.y,q*3.5,a.color);
      } else {
        const tail = q * (a.hit ? .065 : .028);
        wire(a.x-a.v*tail,a.y-a.u*tail,a.x,a.y,a.color,1.9*q);
        wire(a.x-a.v*tail*.4,a.y-a.u*tail*.4,a.x,a.y,white,q);
      }
    }
    g.restore();
  }
  function burst(x, y, color, count = 9, hit = false) {
    if (hit) fx.push({x,y,color,v:0,u:0,life:.115,duration:.115,flash:true});
    for (let i = 0; i < count; i++) {
      const duration = .16 + Math.random()*.26;
      fx.push({
        duration,hit,star:i%4===0,
        x,
        y,
        color,
        v: hit ? Math.cos(i*2.4)*143 : Math.random()*175-88,
        u: hit ? Math.sin(i*2.4)*119-38 : -Math.random()*135,
        life: duration,
      });
    }
    if (fx.length>220) fx.splice(0,fx.length-220);
  }
  function hurt(fall = false) {
    if (state !== "play" || (!fall && p.inv > 0)) return;
    if (fall) {
      battle.dash = 0;
      battle.guard = 0;
    }
    if (!fall && battle.guard > 0) {
      guardHit();
      return;
    }
    if (!fall && D.armour === 13)
      for (let e of foes)
        if (abs(e.x - p.x) < 85 && abs(e.y - p.y) < 40) frost(e);
    p.recoil = .13;
    p.hp--;
    if (!p.hp && learned(5) && !battle.last) {
      battle.last = true;
      p.hp = 2;
      flash("Last Stand");
      burst(p.x, p.y, gold, 25);
    }
    p.inv = [2, 1.35, 1.03][D.difficulty];
    p.u = -175;
    p.v = -p.d * 140;
    p.ground = p.rope = null;
    p.dive = false;
    shake = 4;
    playHurtSFX();
    if (!p.hp) {
      state = "dead";
      playDeathSFX();
      return;
    }
    if (fall) {
      once(16);
      Object.assign(p, spawn, { v: 0, u: 0 });
      cam.x = clamp(p.x - 215, westEdge(), worldW - W);
      cam.y = clamp(p.y - 166, 0, worldH - H);
    }
  }
  function damage(e, n) {
    if (e.hp <= 0) return;
    if (battle.dawn <= 0)
      battle.fury = Math.min(100, battle.fury + Math.min(e.hp, n) * 5);
    // Strong builds can burst through a phase, but cannot erase both thresholds in a single hit.
    if (e.boss && e.active && e.rank && e.hp > 0 && D.difficulty > 0) {
      const limit = e.rank === 1 ? 0.65 : e.rank === 2 ? 0.3 : 0;
      n = Math.max(0, Math.min(n, e.hp - Math.floor(e.max * limit)));
      if (!n) return;
    }
    e.hp -= n;
    e.hurt = 0.14;
    freeze = 0.045;
    shake = 2;
    burst(e.x, e.y - e.h * 0.6, e.hp > 0 ? edgeLight() : gold, 13, true);
    sample("hit", e.k === 3 ? 0.66 : 1.12, 1.55);
    playNote(e.hp > 0 ? 160 : 480, 0.1, "triangle");
    if (e.hp <= 0) {
      if (!chamber) {
        countWork(1);
        if (e.boss) countWork(3);
      }
      stars += 5;
      if (learned(17)) spirit(12);
      if(e.boss)earn(40,18+2*Number(bond(2,1)));
      else if(!chamber)fieldPay("foes",6,2+2*Number(charter(2,0)),fieldLimits.foes);
      burst(e.x, e.y - 14, cyan, 18);
      if (e.boss) {
        drop = { ...gate };
        tell(
          region >= 0
            ? "Key at the arch"
            : gifts[stage] + " awaits at the arch",
        );
      }
    }
  }
  function fire(x, y, v, u, evil = false) {
    shots.push({ x, y, v, u, evil, life: evil ? 2 : 1.15 });
  }
  function atDoor() {
    return doors.findIndex((a) => abs(p.x - a.x) < 13 && abs(p.y - a.y) < 6);
  }
  function surface(l, x) {
    return l.y + (l.slope || 0) * clamp((x - l.x) / l.w, 0, 1);
  }
  function move(dt) {
    let door = atDoor();
    if (hit("up") && door >= 0 && doors[door ^ 1].seen) {
      Object.assign(p, doors[door ^ 1], {
        u: 0,
        v: 0,
        ground: null,
        rope: null,
        inv: 1.2,
      });
      cam.x = clamp(p.x - 240, westEdge(), worldW - W);
      cam.y = clamp(p.y - 166, 0, worldH - H);
      burst(p.x, p.y - 22, cyan, 18);
      playCheckpointSFX();
      return;
    }
    for (let a of doors)
      if (abs(p.x - a.x) < 30 && abs(p.y - a.y) < 48) a.seen = true;
    for (const l of land)
      if (l.dx || l.dy) {
        let x = l.x0 + T * (l.dx || 0) * Math.sin(time * 1.6),
          y = l.y0 + (T * l.dy * (1 - Math.cos(time * (l.rate || 1.4)))) / 2;
        // Catch a rider standing on the landing as the cabin rises.
        if (
          l.lift &&
          y < l.y &&
          p.ground &&
          !p.ground.lift &&
          !p.drop &&
          !p.rope &&
          p.x > l.x + 4 &&
          p.x < l.x + l.w - 4 &&
          p.y <= l.y + 0.01 &&
          p.y >= y - 0.01 &&
          !held("down") &&
          !held("left") &&
          !held("right")
        ) {
          p.ground = l;
          p.y = l.y;
        }
        if (p.ground === l) {
          p.x += x - l.x;
          p.y += y - l.y;
        }
        l.x = x;
        l.y = y;
      }
    for (let k of [
      "coyote",
      "drop",
      "buffer",
      "inv",
      "cut",
      "recoil",
      "chain",
      "bolt",
      "queue",
    ])
      p[k] = Math.max(0, (p[k] || 0) - dt);
    const dx = +held("right") - held("left"),
      dy = +held("down") - held("up");
    if (seaLevel()) {
      if (hit("sword")) p.queue = 0.15;
      swim(dt, dx, dy);
    } else {
      if (hit("jump")) p.buffer = 0.13;
      if (hit("sword")) p.queue = 0.15;
      if (p.ground || p.rope) p.air = true;
      if (p.ground) p.coyote = echoes.has(0) ? 0.165 : 0.095;
      if (
        hit("jump") &&
        p.air &&
        !p.coyote &&
        !p.rope &&
        !p.dive &&
        hasRelic(3)
      ) {
        p.air = false;
        p.buffer = 0;
        p.u = -365;
        p.vault = true;
        burst(p.x, p.y, cyan);
        playJumpSFX();
      }
      if (dy && !p.dive && p.u >= 0 && !p.drop && !p.buffer && !held("vault"))
        p.rope =
          ropes.find(
            (r) =>
              abs(p.x - r.x) < 11 &&
              p.y >= r.y - 1 &&
              p.y <= r.end + 1 &&
              (dy > 0 ? p.y < r.end : p.y > r.y),
          ) || p.rope;
      if (p.rope) {
        let r = p.rope;
        p.x = r.x;
        p.y = clamp(p.y + dy * 118 * dt, r.y, r.end);
        p.v = p.u = 0;
        p.ground = null;
        if (dy < 0 && p.y - r.y < 1) p.y = r.y;
        if (dx || p.buffer || p.y === r.end || p.y === r.y) {
          p.rope = null;
          p.drop = 0.001;
          p.coyote = 0.1;
          if (!dx && !p.buffer) p.drop = 0;
        }
      }
      if (dx && !p.cut) p.d = dx;
      if (!p.rope) {
        let accel = (p.ground ? 1500 : 980) * dt;
        p.v += clamp(
          dx *
            161 *
            (1 +
              Number(D.armour === 10) * 0.1 +
              0.04 * D.stats[1] +
              0.12 * Number(wear(3))) -
            p.v,
          -accel,
          accel,
        );
        if (
          p.buffer &&
          held("down") &&
          p.ground?.one &&
          !land.some(
            (l) =>
              l.solid && p.y === l.y && p.x > l.x - 9 && p.x < l.x + l.w + 9,
          )
        ) {
          p.drop = 0.2;
          p.y += 3;
          p.buffer = p.coyote = 0;
          p.ground = null;
        }
        if ((p.buffer || held("vault")) && p.coyote) {
          p.vault = held("vault");
          p.u = p.vault ? -547 : -424;
          p.buffer = p.coyote = 0;
          p.ground = null;
          burst(p.x, p.y, p.vault ? cyan : white, 5);
          playJumpSFX();
        }
        if (!held("jump") && !p.vault && p.u < -190) p.u = -190;
        p.u = Math.min(
          hasRelic(1) && held("jump") && !p.dive ? (pair(2) ? 65 : 105) : 580,
          p.u + 1030 * dt,
        );
        p.x = clamp(p.x + p.v * dt, westEdge() + 10, worldW - 10);
        if (
          (stage === 3 || p.y > 22 * T) &&
          p.ground &&
          !p.ground.lift &&
          !p.rope
        ) {
          const next = land.find(
            (l) =>
              (!l.one || l.vaultBridge) &&
              p.x >= l.x &&
              p.x < l.x + l.w &&
              abs(surface(l, p.x) - p.y) < (l.vaultBridge ? 5 : 2),
          );
          if (next) p.y = surface(next, p.x);
        }
        for (let l of land)
          if (
            !l.one &&
            p.y - 32 < l.y + l.h &&
            p.y > surface(l, p.x) + 0.1 &&
            !(
              (stage === 3 || p.y > 22 * T) &&
              abs(p.y - surface(l, p.x)) < 5
            ) &&
            p.x + 9 > l.x &&
            p.x - 9 < l.x + l.w
          ) {
            p.x = p.x < l.x + l.w / 2 ? l.x - 9 : l.x + l.w + 9;
            p.v = 0;
          }
        const cabin =
          p.ground?.lift &&
          p.u >= 0 &&
          !p.drop &&
          p.x + 9 > p.ground.x &&
          p.x - 9 < p.ground.x + p.ground.w
            ? p.ground
            : null;
        let prev = p.y;
        p.y += p.u * dt;
        p.ground = null;
        for (let l of land)
          if (
            l.solid &&
            p.u < 0 &&
            prev - 32 >= l.y + l.h &&
            p.y - 32 < l.y + l.h &&
            p.x + 9 > l.x &&
            p.x - 9 < l.x + l.w
          ) {
            p.y = l.y + l.h + 32;
            p.u = 0;
            p.vault = false;
          }
        for (let l of land)
          if (
            (!cabin || l === cabin) &&
            p.u >= 0 &&
            prev <= surface(l, p.x) + 0.01 &&
            p.y >= surface(l, p.x) &&
            p.x + 9 > l.x &&
            p.x - 9 < l.x + l.w &&
            !(l.one && p.drop)
          ) {
            if (p.dive || p.u > 490) {
              burst(p.x, l.y, gold);
              sample("hit", 1.3, 0.52);
            }
            p.y = surface(l, p.x);
            p.u = 0;
            p.ground = l;
            p.dive = p.vault = false;
            break;
          }
      }
      if (p.ground && abs(p.v) > 80 && time > (p.stepAt || 0)) {
        p.stepAt = time + 0.18;
        sweep(p.ground.one ? 175 : 107, 54, 0.074, 0.14);
      }
      if (p.rope && dy && time > (p.chainAt || 0)) {
        p.chainAt = time + 0.19;
        playNote(1175, 0.07, "triangle", 0.085);
      }
    }
    if (inside) return;
    if (p.queue && !p.cut && !p.dive) {
      p.queue = 0;
      p.combo = p.chain ? (p.combo + 1) % 3 : 0;
      p.chain = 0.61;
      p.cut = cutTime();
      battle.flame = false;
      if (weaponType() === 3 && !(!seaLevel() && held("down") && !p.ground)) {
        for (let slope of D.weapon === 7 ? [-68, 0, 68] : [0]) {
          fire(p.x, p.y - 17, p.d * 430, slope);
          Object.assign(shots.at(-1), {
            arrow: true,
            power:
              1 +
              Number(p.combo === 2) +
              Number(wear(0)) +
              Number(E.edges.includes(D.weapon)) +
              Number(D.weapon === 24),
            pierce: D.weapon === 24 ? new Set() : null,
          });
        }
      }
      p.hit = new Set();
      playAttackSFX();
      if (!seaLevel() && held("down") && !p.ground && !p.rope) {
        p.dive = true;
        p.u = 510;
      }
    }
    if (held("shot") && !p.bolt) {
      p.bolt = echoes.has(3) ? 0.245 : hasRelic(0) ? 0.34 : 0.52;
      p.bolt *= (1 - 0.06 * D.stats[2]) * (hasLegacy(1) ? 0.85 : 1);
      fire(p.x, p.y - 17, dy ? 0 : p.d * 335, dy * 335);
      sweep(1400, 240, 0.26, 0.22);
    }
    if (
      p.y > worldH + 22 ||
      (stage !== 3 &&
        p.y > 21 * T &&
        p.y < 22 * T &&
        abs(p.x - firstWell[stage] * T) > 1.5 * T)
    ) {
      hurt(true);
      return;
    }
    for (let t of spikes)
      if (
        p.x > t.x - 4 &&
        p.x < t.x + t.w + 4 &&
        p.y > t.y - 10 &&
        p.y <= t.y + 4
      )
        hurt();
    for (let flag of beacons)
      if (!flag.lit && abs(p.x - flag.x) < 17 && abs(p.y - flag.y) < 40) {
        flag.lit = true;
        spawn = { x: flag.x, y: flag.y };
        p.hp = maxHP();
        playCheckpointSFX();
        tell("Beacon lit • health restored");
      }
    for (let a of caches)
      if (
        !a.open &&
        abs(p.x - a.x) < 44 &&
        abs(p.y - a.y) < 28 &&
        p.cut > 0 &&
        (a.x - p.x) * p.d >= -6
      ) {
        a.open = true;
        found++;
        recovered.add(stage * 2 + caches.indexOf(a));
        if (recovered.size === 8) flash("Legendary • Rimeplate");
        speak(keyOf(stage, 1 + caches.indexOf(a)), true);
        p.hp = maxHP();
        stars += 35;
        burst(a.x, a.y - 15, gold, 28);
        sample("hit", 0.9);
        playHealSFX();
        tell(
          artifacts[stage * 2 + caches.indexOf(a)][0] +
            " • +35 score and full health",
        );
        try {
          localStorage.setItem(
            "alice-cache-" + stage + "-" + caches.indexOf(a),
            "1",
          );
        } catch {}
      }
    for (let a of loot)
      if (!a.got && abs(p.x - a.x) < 17 && abs(p.y - 16 - a.y) < 22) {
        a.got = true;
        burst(a.x, a.y, gold);
        playCollectSFX();
        if (a.k === "rune") {
          p.runes++;
          if (orchard() && questItem(a)) {
            sweep(950, 1430, 0.24, 0.17);
            setTimeout(() => sweep(1210, 860, 0.22, 0.12), 260);
            once(6);
            once(67);
          }
          if (stage === 0 && a.y > 22 * T) once(8);
          if (stage === 1 && a.y > 22 * T) once(11);
          if (questItem(a)) tell(orchard()?"Horn sounded • east door ↑ to daylight":"Trail open • seek the guardian");
          else {
            const paid=fieldPay("relic",14,12,loot.filter(v=>v.k==="rune"&&!questItem(v)).length);
            spirit(30);
            tell(paid?"Relic • +14 XP  +12 gold  +30 spirit":"Relic • +30 spirit");
          }
          if (stage !== 3 && a.y > 22 * T && stage !== 2)
            tell(
              [
                "Compass recovered • use the return door",
                "Bellows lit • use the return door",
                "Mirror shattered • use the return door",
              ][stage],
            );
        }
        if (a.k === "heart") {
          playHealSFX();
          p.hp = maxHP();
        }
        if (a.k === "secret") openTreasure(a);
        if (a.k === "star") {
          stars++;
          if (!chamber) {
            countWork(0);
            fieldPay("trail",1,1,fieldLimits.trail);
            spirit(3);
          }
        }
      }
  }
  // Enemies commit to their aim before the strike. A nearby ally can screen
  // an archer, but another attacker must wait until the current tell is over.
  const modes = ["Story", "Valkyrie", "Ragnarök"];
  function cycleMode() {
    D.difficulty = (D.difficulty + 1) % 3;
    saveRPG();
    playNote(350 + D.difficulty * 160, 0.14);
  }
  function seesAlice(e, dx) {
    const y = e.y - Math.min(20, e.h / 2),
      dy = p.y - 16 - y;
    if (Math.abs(dx) > 260 || Math.abs(dy) > 164) return false;
    const steps = Math.ceil(Math.hypot(dx, dy) / 10);
    for (let i = 1; i < steps; i++) {
      const x = e.x + (dx * i) / steps,
        sy = y + (dy * i) / steps;
      if (
        land.some(
          (l) =>
            !l.one &&
            x > l.x &&
            x < l.x + l.w &&
            sy > surface(l, x) &&
            sy < l.y + l.h,
        )
      )
        return false;
    }
    return true;
  }
  function tactics(e, dt, dx, dir, dist) {
    if (e.boss || e.wind > 0 || e.rush > 0 || e.hurt > 0) return;
    if ((e.scan ?? 0) <= time) {
      e.scan = time + 0.14;
      e.visible = seesAlice(e, dx);
      e.support =
        e.visible &&
        foes.find(
          (a) =>
            a !== e &&
            a.hp > 0 &&
            !a.boss &&
            abs(a.y - e.y) < 38 &&
            abs(a.x - e.x) < 115,
        );
    }
    if (!e.visible) {
      e.cd = Math.max(0.12, e.cd);
      return;
    }
    const ranged = e.k === 1 || e.k === 5;
    if (ranged) {
      e.d = dist < 86 ? -dir : dir;
      if (dist > 85 && dist < 145) e.x -= e.d * 48 * dt;
      e.lead = clamp(p.u * 0.16, -27, 27);
    } else if (e.k !== 7 && dist < 152) {
      e.d = dir;
      if (e.support && dist > 55) e.x += dir * dt * 11;
    }
    if (e.support?.hp > 0 && e.support.wind > 0 && D.difficulty !== 2)
      e.cd = Math.max(e.cd, 0.31);
  }
  const attacks = [
    ["Briar wake", "Stampede", 0, 1],
    ["High tide", "Undertow", 1, 2],
    ["Hot slag", "Furnace breath", 2, 3],
    ["Hailstorm", "Winter’s eye", 2, 4],
    ["Root snare", "Briar wave", 2, 0],
    ["Falling bough", "Seed burst", 2, 4],
    ["Silver toll", "Last payment", 3, 1],
    ["Coal seam", "Cave-in", 0, 2],
    ["Ash crown", "Sunburst", 3, 4],
    ["Pendulum", "Midnight", 1, 0],
    ["Riptide", "Hull breach", 3, 1],
    ["Siren call", "Dead chorus", 4, 3],
    ["False light", "Feeding time", 2, 4],
    ["Wolf hunt", "Blood moon", 0, 1],
    ["Ice talons", "Snow squall", 2, 3],
    ["Black quill", "Final decree", 4, 2],
  ];
  function bossTurn(e, dt) {
    const [second, last, a, b] = attacks[chapterIndex()];
    const next = e.hp <= e.max * 0.32 ? 3 : e.hp <= e.max * 0.67 ? 2 : 1;
    if (next > e.rank) {
      e.rank = next;
      e.special = 0;
      e.wind = 0;
      e.rush = 0;
      e.cast = null;
      burst(e.x, e.y - 23, next === 2 ? gold : cyan, 18);
      sweep(116, 440, 0.25, 0.22);
    }
    if (e.rank === 1) return false;
    if (!e.cast) {
      e.special -= dt;
      if (e.special > 0 || e.rush > 0 || e.wind > 0) return false;
      const kind = e.rank === 2 ? a : b;
      const warn = [1.1, 0.82, 0.61][D.difficulty];
      e.cast = {
        kind,
        x: clamp(p.x + p.v * 0.14, e.a, e.b),
        left: warn,
        span: warn,
        y: e.y - (kind === 0 ? 9 : 22),
        d: p.x < e.x ? -1 : 1,
      };
      tell(
        (e.rank === 2 ? second : last) +
          " • " +
          [
            "Jump the wave",
            "Move inside",
            "Leave the marks",
            "Slip between bolts",
            "Dodge the ring",
          ][kind],
      );
    }
    const c = e.cast;
    c.left -= dt;
    if (c.left <= 0) {
      const speed = [108, 143, 178][D.difficulty],
        n = e.rank === 3 ? 2 : 1;
      if (c.kind === 0)
        for (let d of [-1, 1]) fire(e.x, c.y, d * speed * 1.35, 0, true);
      if (c.kind === 1)
        for (let d of [-1, 1]) fire(c.x + d * 96, c.y - 8, -d * speed, 0, true);
      if (c.kind === 2)
        for (let i = -n; i <= n; i++)
          fire(c.x + i * 52, c.y - 104, 0, speed * 1.15, true);
      if (c.kind === 3)
        for (let i = -n; i <= n; i++) fire(e.x, c.y, c.d * speed, i * 54, true);
      if (c.kind === 4)
        for (let i = 0; i < 6 + n * 2; i++) {
          const t = (2 * Math.PI * (i + 0.5)) / (6 + n * 2);
          fire(e.x, c.y, speed * Math.cos(t), speed * Math.sin(t), true);
        }
      e.cast = null;
      e.release = .21;
      e.cd = 0.68;
      e.special = (e.rank === 3 ? 2.4 : 3.6) * [1.25, 1, 0.8][D.difficulty];
      sample("hit", 0.73, 0.7);
    }
    return true;
  }
  function showIntent(e) {
    const c = e.cast;
    if (!c) return;
    const col = c.left < 0.26 ? "#ff6652" : gold;
    if (c.kind === 2) {
      for (let i = 1 - e.rank; i < e.rank; i++) {
        const x = c.x + i * 52;
        wire(x, c.y - 104, x, c.y + 19, "#ffbc605c", 3);
        text("▼", x, c.y - 80, 14, col);
      }
    } else if (c.kind === 1) {
      for (let d of [-1, 1])
        text(d > 0 ? "◀" : "▶", c.x + 96 * d, c.y - 5, 14, col);
    } else if (c.kind === 4) {
      g.beginPath();
      g.arc(e.x, c.y, 18 + (22 * c.left) / c.span, 0, Math.PI * 2);
      g.strokeStyle = col;
      g.lineWidth = 2;
      g.stroke();
    } else if (c.kind === 3) {
      for (let j = 1 - e.rank; j < e.rank; j++)
        wire(e.x, c.y, e.x + 92 * c.d, c.y + j * 35, col + "88", 1);
    } else wire(e.x - 110, c.y, e.x + 110, c.y, col + "aa", 2);
    rect(e.x - 15, e.y - e.h - 16, 30, 4, ink);
    rect(e.x - 14, e.y - e.h - 15, 28 * (1 - c.left / c.span), 2, col);
  }

  function combat(dt) {
    for (let e of foes) {
      if (e.hp <= 0) continue;
      if (e.chill > 0) {
        e.chill -= dt;
        e.hurt = 0;
        continue;
      }
      let dx = p.x - e.x,
        dist = abs(dx),
        dir = Math.sign(dx) || 1,
        near = abs(p.y - e.y) < 32;
      if (e.slow > 0) {
        e.slow -= dt;
        if (Math.floor(e.slow / STEP) % 2) continue;
      }
      e.cd -= dt * [0.81, 1, 1.18][D.difficulty];
      e.hurt -= dt;
      if (e.release > 0) e.release -= dt;
      tactics(e, dt, dx, dir, dist);
      const casting = e.boss && bossTurn(e, dt);
      if (!casting) {
        if (region >= 9 && e.boss) kinBoss(e, dt);
        else if (region >= 6 && e.boss) leviathan(e, dt);
        else if (e.k >= 4) {
          if (e.k === 5 || e.k === 7)
            e.y = e.base + Math.sin(time * 3 + e.phase) * 12;
          if (e.wind > 0) {
            e.wind -= dt;
            if (e.wind <= 0) {
              if (e.boss && e.k === 4) fire(e.x, e.y - 8, e.d * 160, 0, true);
              e.rush = [0.28, 0.25, 0.5, 0.3][e.k - 4];
              if (e.k === 5)
                for (let du of [-0.19, 0.19])
                  fire(
                    e.x,
                    e.y - 16,
                    e.d * 135,
                    clamp(
                      135 *
                        ((p.y - e.y + (e.lead || 0)) / Math.max(dist, 38) + du),
                      -185,
                      185,
                    ),
                    true,
                  );
              if (e.k === 7) {
                fire(e.x, e.y - 15, e.d * 94, 0, true);
                e.x = clamp(2 * p.x - e.x, e.a, e.b);
                burst(e.x, e.y - 15, cyan);
              }
              if (e.k === 6) sweep(290, 70, 0.33, 0.24);
            }
          } else if (e.rush > 0) {
            e.rush -= dt;
            if (e.k === 6) {
              e.x += e.d * 205 * dt;
              e.y = e.base - 44 * Math.sin(Math.PI * Math.max(0, e.rush) * 2);
            }
            if (e.k === 4 && near && dist < 48 && dx * e.d > 0) hurt();
          } else if (
            e.cd <= 0 &&
            abs(p.y - e.y) < (e.k === 5 ? 75 : 40) &&
            dist < [e.boss ? 180 : 47, 180, 135, 150][e.k - 4]
          ) {
            e.wind = 0.55;
            e.d = dir;
            e.cd = 2.3;
          } else if (e.hurt <= 0) e.x += e.d * [27, 48, 40, 32][e.k - 4] * dt;
        } else if (e.wind > 0) {
          e.wind -= dt;
          if (e.wind <= 0) {
            if (dist < 210 && abs(p.y - e.y) < 92) {
              if (e.k === 3) sample("hit", 0.51, 1.45);
              else if (e.k === 2) sample("cut", 0.72, 0.87);
              else
                sweep(
                  e.k === 0 ? 139 : 610,
                  e.k === 0 ? 52 : 210,
                  0.24,
                  0.16,
                  "sawtooth",
                );
            }
            e.rush = [0.36, 0.35, 0.24, 0.32][e.k];
            if (e.k === 1)
              fire(
                e.x,
                e.y - 12,
                dir * 115,
                clamp(
                  ((p.y - e.y + (e.lead || 0)) * 115) / (dist || 1),
                  -155,
                  155,
                ),
                true,
              );
            if (e.k === 3) {
              shake = 5;
              for (let d of [-1, 1]) fire(e.x, e.y - 9, d * 160, 0, true);
            }
          }
        } else if (e.rush > 0) {
          e.rush -= dt;
          if (!e.k) e.x += e.d * 227 * dt;
          if (e.k === 2 && near && dist < 54 && dx * e.d >= 0) hurt();
        } else if (e.hurt <= 0) {
          if (
            e.cd <= 0 &&
            dist < [115, 170, 49, 220][e.k] &&
            (near || e.k === 1 || e.k === 3) &&
            abs(p.y - e.y) < 180
          ) {
            e.wind = [0.49, 0.58, 0.45, 0.68][e.k];
            e.cd = [2, 2.7, 1.65, 2.25][e.k];
            e.d = dir;
          } else {
            if (e.k >= 2 && near && dist < 140) e.d = dir;
            e.x += e.d * [32, 48, 31, 34][e.k] * dt;
          }
        }
      }
      if (e.x <= e.a || e.x >= e.b) {
        e.d = e.x <= e.a ? 1 : -1;
        e.x = clamp(e.x, e.a, e.b);
        if (e.k === 0) e.rush = 0;
      }
      if (e.k === 1 && !(seaLevel() && e.boss))
        e.y = e.base + Math.sin(time * 3 + e.phase) * 16;
      if (e.path) e.y = e.base = e.path(e.x);
      let vertical = p.y > e.y - e.h - 2 && p.y - 29 < e.y;
      if (
        (p.dive || (p.vault && p.u > 0)) &&
        dist < e.w / 2 + 9 &&
        p.y >= e.y - e.h - 3 &&
        p.y < e.y - e.h + 15
      ) {
        damage(e, 2);
        p.dive = false;
        p.vault = true;
        p.u = -405;
        p.ground = null;
        continue;
      }
      if (
        p.cut > 0.05 &&
        vertical &&
        !p.hit.has(e) &&
        (weaponType() === 2 || -dx * p.d >= -9) &&
        weaponType() !== 3 &&
        dist < e.w / 2 + (weaponType() === 1 ? 72 : p.combo === 2 ? 57 : 45)
      ) {
        p.hit.add(e);
        damage(
          e,
          Number(wear(0)) +
            Number(E.edges.includes(D.weapon)) +
            Number(D.weapon >= 22) +
            Number(weaponType() === 2 || D.weapon === 4) +
            (p.combo === 2
              ? 2 +
                Number(pair(1)) +
                Number(echoes.has(1)) +
                D.stats[0] +
                3 * Number(wear(4))
              : 1),
        );
        onStrike(e);
      }
      if (e.hp > 0 && e.hurt <= 0 && vertical && dist < e.w * 0.39 + 6) hurt();
    }
    for (let s of shots) {
      s.x += s.v * dt;
      s.y += s.u * dt;
      s.life -= dt;
      if (
        land.some(
          (l) =>
            !l.one &&
            s.y < l.y + l.h &&
            s.y > surface(l, s.x) &&
            s.x > l.x &&
            s.x < l.x + l.w,
        )
      ) {
        s.life = 0;
        continue;
      }
      if (s.evil) {
        if (abs(p.x - s.x) < 12 && abs(p.y - 16 - s.y) < 19) {
          if (battle.guard > 0 && learned(4)) {
            guardHit();
            s.evil = false;
            s.v = -s.v;
            s.u = -s.u;
            s.power = 3;
            s.life = 1.5;
            continue;
          }
          hurt();
          s.life = 0;
        }
      } else
        for (let e of foes)
          if (
            e.hp > 0 &&
            abs(s.x - e.x) < e.w / 2 + 4 &&
            s.y >= e.y - e.h - 3 &&
            s.y < e.y + 3
          ) {
            if (s.pierce?.has(e)) continue;
            if (s.flame) {
              if (s.wave.has(e)) continue;
              s.wave.add(e);
              damage(e, s.power + (e.chill > 0 ? 4 : 0));
              burst(e.x, e.y - 15, "#ff8e38", 5);
              continue;
            }
            damage(e, s.power || 1 + Number(wear(2)));
            if (wear(12)) spirit(5);
            if (s.ice) frost(e);
            if (s.pierce) {
              s.pierce.add(e);
              e.slow = 1.7;
              spirit(5);
              continue;
            }
            s.life = 0;
            break;
          }
    }
    shots = shots.filter((s) => s.life > 0);
  }
  const path = [
    [84, 210],
    [118, 204],
    [132, 188],
    [154, 186],
    [184, 178],
    [214, 170],
    [217, 157],
    [242, 149],
    [279, 143],
    [285, 131],
    [280, 116],
    [308, 105],
    [312, 93],
    [351, 90],
    [372, 76],
    [411, 69],
    [419, 57],
  ];
  const stops = [0, 7, 16, 3];
  let hollowDone = false,
    walk = 3,
    goal = 3,
    walkDir = 1,
    autoEnter = false;
  try {
    hollowDone = localStorage.getItem("rootfall-cleared") === "yes";
  } catch {}
  let overview = false,
    mapTalk = 0,
    mapNote = "",
    cacheCount = 0;
  const titles = names;
  const chapters = [
    ["TOR • HARBOURMASTER", "No lamp, no ferry. Dive under the pier for it."],
    ["YLVA • SMITH", "Cold bellows. Bring up the ember and we can fly."],
    ["EIR • SKY PILOT", "Break his mirror. Bring the sun back to the fjord."],
    [
      "LIV • ORCHARD KEEPER",
      "The King's winter stole our spring. Ring the root bells.",
    ],
  ];
  const after = [
    [
      "TOR • HARBOURMASTER",
      "See those red sails? My daughter is on her way home.",
    ],
    ["YLVA • SMITH", "The skyship flies! Follow it to the ice palace."],
    [
      "EIR • SKY PILOT",
      "Sun on the water. I thought I'd forgotten that colour.",
    ],
    [
      "LIV • ORCHARD KEEPER",
      "The bells woke the orchard. Take apples to the harbour!",
    ],
  ];
  const tales = [
    [
      "Dad kept a brass compass near the west chain.",
      "His silver oar washed up east of the lower wall.",
    ],
    [
      "My tongs lie past the high eastern furnace.",
      "The old mould fell down the west shaft.",
    ],
    [
      "A little star lies beyond the frozen wall.",
      "My pilot pin is buried in the eastern ice.",
    ],
    [
      "The flood took my bronze bell west, below the gallery.",
      "Look east of the ice works for my silver bell.",
    ],
  ];
  function rumour() {
    for (let i = 0; i < 2; i++) {
      if (recovered.has(stage * 2 + i)) continue;
      return tales[stage][i];
    }
    return [
      "Dad has his compass and his oar again. Thank you.",
      "Now I can cast the ship's new anchor.",
      "Both wings back on my coat. Ready to fly!",
      "Listen. My bells are singing together again.",
    ][stage];
  }
  const resolved = (i) => (i === 3 ? hollowDone : i < cleared);
  function position() {
    let i = Math.min(15, Math.floor(walk)),
      [x, y] = path[i],
      [a, b] = path[i + 1];
    return [x + (a - x) * (walk - i), y + (b - y) * (walk - i)];
  }
  function lens() {
    let [x, y] = position(),
      z = overview ? 1 : 2.35;
    return {
      z,
      u: round(clamp(x * z - 231, 0, W * z - W)),
      v: round(clamp(y * z - 151, 0, H * z - H)),
    };
  }
  function mapClick(x, y) {
    if (y < 32 && x > 370) {
      overview = !overview;
      return;
    }
    if (y >= 222) {
      if (x < 85) {
        talk();
        return;
      }
      press("ok");
      down.delete("ok");
      return;
    }
    let { z, u, v } = lens();
    let near = stops.map((a) =>
      Math.hypot(path[a][0] * z - u - x, path[a][1] * z - v - y - 15),
    );
    let i = near.indexOf(Math.min(...near));
    if (near[i] < 52) {
      choose(i, true);
      overview = false;
    } else overview = !overview;
  }
  function overworld(first = false) {
    chamber = null;
    silence();
    if (first && !hasRelic(3)) stage = 3;
    state = "map";
    walk = goal = stops[stage];
    autoEnter = false;
    overview = false;
    mapTalk = 0;
    mapNote = "";
    cacheCount = recovered.size;
  }
  const road = (i) =>
    "Requires " +
    gifts[i === 0 ? 3 : i - 1] +
    " • clear " +
    names[i === 0 ? 3 : i - 1];
  function choose(i, enter = false) {
    if (locked(i)) {
      silence();
      autoEnter = false;
      playNote(113, 0.14);
      mapNote = road(i);
      mapTalk = 3;
      return;
    }
    silence();
    stage = i;
    goal = stops[i];
    autoEnter = enter;
    mapTalk = 0;
    mapNote = "";
    playNote(585, 0.09);
  }
  function travel(dt, ok) {
    mapTalk -= dt;
    if (hit("chart")) overview = !overview;
    if (hit("sword")) {
      autoEnter = false;
      mapNote = "";
      talk();
      return;
    }
    let d =
      Number(hit("right") || hit("up")) - Number(hit("left") || hit("down"));
    if (d) {
      const nodes = [0, 3, 7, 16],
        next = nodes[clamp(nodes.indexOf(goal) + d, 0, 3)];
      silence();
      stage = stops.indexOf(next);
      goal = next;
      autoEnter = false;
      mapTalk = 0;
      mapNote = "";
    }
    if (goal !== walk) {
      walkDir = Math.sign(goal - walk);
      walk += clamp(goal - walk, -dt * 5.8, dt * 5.8);
    }
    if (ok || (autoEnter && walk === goal)) {
      if (locked(stage)) {
        choose(stage);
        return;
      }
      if (walk !== goal) {
        autoEnter = true;
        return;
      }
      autoEnter = false;
      level(stage);
    }
  }
  function drawMap() {
    const { z, u, v } = lens(),
      [ax, ay] = position(),
      t = clock;
    const X = (x) => round(x * z - u),
      Y = (y) => round(y * z - v);
    g.drawImage(world, -u, -v, W * z, H * z);
    // Objects share a baseline with Alice. Walkers pass behind the trees.
    const layer = [];
    function prop(f, x, y, size, flip = 1, bob = 0) {
      layer.push({ f, x, y, size, flip, bob });
    }
    for (let [x, y] of [
      [121, 175],
      [138, 159],
      [163, 161],
      [167, 204],
      [207, 183],
      [268, 168],
      [291, 156],
      [319, 127],
      [331, 120],
      [342, 104],
      [382, 105],
      [389, 90],
      [409, 89],
      [452, 72],
      [202, 129],
      [220, 110],
      [265, 94],
      [44, 137],
      [65, 149],
      [112, 219],
      [293, 192],
      [306, 195],
      [323, 194],
      [369, 147],
      [377, 141],
      [400, 153],
    ]) {
      prop(hollowDone && x < 210 && y < 200 ? 5 : 4, x, y, 14 + (x % 6));
    }
    prop(2, 53, 223, 30);
    prop(3, 111, 176, 24);
    prop(15, 108, 201, 20);
    prop(14, 148, 181, 19);
    prop(6, 175, 167, 23);
    prop(12, 211, 148, 24);
    prop(7, 270, 138, 24);
    prop(13, 306, 84, 19);
    prop(6, 323, 87, 19);
    prop(12, 367, 72, 18);
    prop(13, 440, 65, 20);
    for (let i = 0; i < 3; i++)
      prop(
        10,
        91 + 8 * i + Math.sin(t * 0.68 + i) * 3,
        155 + i * 3,
        8,
        1,
        Math.sin(t * 4 + i) * 0.45,
      );
    prop(
      11,
      137 + Math.sin(t * 0.53) * 6,
      171,
      13,
      Math.cos(t * 0.53) > 0 ? -1 : 1,
    );
    prop(9, 143 + Math.sin(t * 0.6) * 5, 191, 12, 1, Math.sin(t * 6) * 0.45);
    prop(8, 93 + Math.cos(t * 0.68) * 8, 211, 13, 1, Math.sin(t * 7) * 0.4);
    prop(8, 254 + Math.cos(t) * 8, 146, 12, -1, Math.sin(t * 6) * 0.5);
    prop(9, 406, 68, 12);
    if (hollowDone) {
      prop(15, 130, 203, 17);
      prop(9, 122, 207, 11);
      prop(5, 177, 210, 16);
    }
    if (cleared > 0) {
      prop(
        0,
        76 + Math.sin(t * 0.24) * 38,
        244,
        29,
        Math.cos(t * 0.24) > 0 ? -1 : 1,
        Math.sin(t * 3),
      );
      g.save();
      g.globalAlpha = 0.2 + 0.08 * Math.sin(t * 4);
      poly(gold, X(53), Y(201), X(4), Y(213), X(4), Y(229));
      g.restore();
    }
    if (cleared > 1)
      for (let i = 0; i < 10; i++) {
        const f = (t * 0.4 + i * 0.1) % 1;
        g.globalAlpha = (1 - f) * 0.7;
        rect(
          X(264 + f * 9),
          Y(118 - f * 27),
          z * (2 + f * 3),
          z * (2 + f * 3),
          "#f5dbc0",
        );
      }
    g.globalAlpha = 1;
    if (cleared > 2) {
      g.globalAlpha = 0.15;
      rect(0, 0, W, H, gold);
      g.globalAlpha = 1;
    }
    for (let [x, y] of path) {
      rect(X(x) - 2, Y(y) - 2, 4, 4, ink);
      rect(X(x) - 1, Y(y) - 1, 2, 2, gold);
    }
    layer.push({ f: -1, x: ax, y: ay, size: 16, flip: walkDir, bob: 0 });
    for (const a of layer.sort((a, b) => a.y - b.y)) {
      let x = X(a.x),
        y = Y(a.y),
        w = a.size * z;
      if (x < -w || x > W + w || y < 0 || y > H + w) continue;
      g.fillStyle = "#120c2f70";
      g.beginPath();
      g.ellipse(x, y, w * 0.33, w * 0.073, 0, 0, 7);
      g.fill();
      if (a.f === -1)
        sprite(
          hero,
          goal === walk ? 0 : 4 + (Math.floor(t * 13) % 8),
          x,
          y,
          overview ? 24 : w,
          a.flip,
        );
      else if (a.f >= 8 && a.f <= 11) {
        const id = a.f === 8 ? (a.x > 200 ? 21 : 32)
          : a.f === 9 ? (a.x > 300 ? 22 : 16) : a.f + 18;
        const speed = a.f === 10 ? Math.cos(t * .68 + Math.round((a.y - 155) / 3))
          : a.f === 11 ? Math.cos(t * .53)
          : a.f === 8 ? -Math.sin(t * (a.x > 200 ? 1 : .68))
          : a.y === 191 ? Math.cos(t * .6) : 0;
        citizen(id, x, y, w * 1.18, Math.sign(speed) || a.flip,
          abs(speed) > .24 ? "walk" : "idle", a.y);
      } else sprite(village, a.f, x, y + a.bob * z, w, a.flip);
    }
    let flight = cleared > 1 ? 0.5 - 0.5 * Math.cos(t * 0.23) : 0;
    sprite(
      village,
      1,
      X(268 + flight * 135),
      Y(104 - flight * 53 + Math.sin(t) * 2),
      z * 32,
      1,
    );
    for (let i = 0; i < 4; i++) {
      let [a, b] = path[stops[i]],
        x = X(a),
        y = Y(b) - (overview ? 26 : 51);
      if (x < -20 || x > W + 20 || y > 212) continue;
      y = Math.max(36, y);
      let label = ["LANDING", "FORGE", "CROWN", "ROOTFALL"][i],
        w = label.length * 5.5 + 20;
      x = clamp(x, w / 2 + 2, W - w / 2 - 2);
      panel(x - w / 2, y - 9, w, 15);
      gem(
        x - w / 2 + 7,
        y - 2,
        4,
        resolved(i) ? cyan : locked(i) ? "#858596" : gold,
      );
      text(label, x + 4, y + 2, 9, stage === i ? gold : white);
    }
    panel(6, 6, 146, 19);
    panel(164, 6, 108, 19);
    text("H • JOURNAL", 218, 19, 10, cyan);
    text("V • REPLAY STORY", 79, 19, 10, gold);
    panel(280, 6, 88, 19);
    text("F • FERRY", 324, 19, 10, gold);
    panel(376, 6, 99, 19);
    text(overview ? "TAB • CLOSE" : "TAB • WORLD", 425, 19, 10);
    const [speaker, line] = (resolved(stage) ? after : chapters)[stage];
    if (mapTalk > 0 || !overview) {
      panel(10, 214, 460, 49);
      drawSpeaker(stage, 16, 220, 36, mapTalk > 0);
      text(mapTalk > 0 ? speaker : titles[stage], 59, 229, 11, gold, "left");
      text("Caches " + cacheCount + "/8", 457, 229, 9, cyan, "right");
      text(
        mapTalk > 0
          ? mapNote || speech?.line || rumour()
          : locked(stage)
            ? road(stage)
            : ready(stage) && !echoes.has(stage)
              ? vaults[stage][0] + " • open left of the start"
              : line,
        59,
        243,
        9,
        white,
        "left",
      );
      text(
        mapTalk > 0
          ? cacheCount === 8
            ? "Eight lost heirlooms returned. The bells ring for Alice."
            : rumour()
          : "◀ ▶ TRAVEL    X • TALK   ENTER • EXPLORE    F • WHISPERWOOD",
        59,
        256,
        9,
        cyan,
        "left",
      );
    }
  }
  function drawChart() {
    if (chamber) {
      rect(0, 0, W, H, ink);
      panel(18, 30, 444, 210);
      text(vaults[stage][0], 240, 66, 17, gold);
      printLines(
        [
          "Use a running wing leap. Press jump again as you reach the peak, then hold it until you land on the opposite bank.",
          "Climb the platforms. Face a bell and strike with your sword. Read the marks from left to right. II, I, III, II.",
          "Strike the asking bell twice. Cross to the answering bell and strike once.",
          "Stand on the middle shelf between the lanterns. Fire a star left, turn, then fire right before the light fades.",
        ][stage],
        52,
        100,
        380,
        12,
      );
      text(
        "↑ at the entrance to leave    •    TAB / TAP to return",
        240,
        211,
        10,
        cyan,
      );
      return;
    }
    rect(0, 0, W, H, "#090e24f5");
    const scale = Math.min(
      (stage === 3 ? 199 : 282) / (worldW - westEdge()),
      190 / worldH,
    );
    const dense = stage === 3,
      x = dense ? 38 - westEdge() * scale : 13,
      y = 24;
    text(
      (p.y >= crypt.top
        ? crypt.name
        : region >= 0
          ? towns[region]
          : names[stage]
      ).toUpperCase(),
      240,
      17,
      12,
      gold,
    );
    g.save();
    g.translate(x, y);
    for (let l of land) {
      let top = l.y * scale;
      if (l.slope) {
        poly(
          "#97db77",
          l.x * scale,
          top,
          (l.x + l.w) * scale,
          top + l.slope * scale,
          (l.x + l.w) * scale,
          top + l.h * scale,
          l.x * scale,
          top + l.h * scale,
        );
        continue;
      }
      if (l.wall) continue;
      rect(l.x * scale, top, l.w * scale, l.h * scale, "#385866");
      if (l.buried) continue;
      rect(l.x * scale, top, l.w * scale, 1.5, l.one ? gold : "#8fcc84");
    }
    if (!chamber)
      for (let r of crossings)
        rect(r.x * scale - 1, r.y * scale, 3, (r.end - r.y) * scale, cyan);
    for (let r of ropes)
      rect(r.x * scale, r.y * scale, 1, (r.end - r.y) * scale, gold);
    for (let a of loot)
      if (!a.got && a.k === "rune")
        gem(
          a.x * scale,
          a.y * scale - 2,
          questItem(a) ? 5 : 2,
          questItem(a) ? cyan : gold,
        );
    for (let a of doors) rect(a.x * scale - 2, a.y * scale - 6, 4, 6, "#dc85ff");
    for (let a of beacons)
      rect(a.x * scale, a.y * scale - 6, 3, 6, a.lit ? cyan : "#ff504c");
    for (const a of entrances())
      text("⌂", a.x * scale, a.y * scale - 2, 12, cyan);
    for (const a of loot)
      if (a.k === "secret" && !a.got) sprite(spoils, 2, a.x * scale, a.y * scale + 2, 11);
    const lost = castaway();
    if (lost) text("!", lost.x * scale, lost.y * scale - 2, 11, gold);
    gem(gate.x * scale, gate.y * scale - 3, 5, gold);
    gem(p.x * scale, p.y * scale - 4, 5 + Math.sin(clock * 6), white);
    g.restore();
    const [taken,total]=finds(chapterIndex());
    text("Chests "+taken+"/"+total,464,17,9,cyan,"right");
    if (region >= 0) {
      woodChart(scale);
      return;
    }
    if (dense) {
      const row = [10, ...contours[0]].reduce(
        (best, y, i, ys) =>
          abs(p.y - y * T) < abs(p.y - ys[best] * T) ? i : best,
        0,
      );
      for (let [i, label] of [
        "Pine ridge",
        "Bell gallery",
        "The split",
        "Crown vault",
        "Ice works",
        "Deep well",
      ].entries()) {
        let yy = 24 + [10, ...contours[0]][i] * T * scale;
        rect(238, yy - 3, 8, 1, "#797392");
        text(label, 251, yy, 11, row === i ? gold : white, "left");
        if (i === row) text("◀ YOU", 346, yy, 9, gold, "left");
        if (i === 5 && !taskMet()) sprite(spoils, 4, 423, yy + 4, 24);
        if (i === 5 && taskMet() && p.y > 12 * T)
          text("↑ DOOR", 431, yy, 9, cyan);
        if (i === 0 && taskMet()) text("ARCH", 431, yy, 9, cyan);
      }
    }
    if (!dense) {
      const wing = crypt.wings[0];
      text(
        ["DROWNED DOCKS", "MACHINE HALL", "ICE CRYPT"][stage],
        385,
        63,
        11,
        gold,
      );
      text("↓ Chain at tile " + firstWell[stage], 385, 86, 10);
      text("Cracked stones  " + found + " / 2", 385, 105, 10);
      text(wing.name, 385, 141, 11, gold);
      text(
        D.chests.includes(wing.stamp)
          ? "Chest recovered"
          : "Chest east of the well",
        385,
        159,
        9,
      );
      text("↑ Door to daylight", 385, 191, 10, cyan);
    }
    text("◆ Alice", 60, 245, 10);
    text(progressText(), 165, 245, 10, cyan);
    text(goalName(), 240, 225, 10, gold);
    text("■ Doors", 278, 245, 10, "#e69efa");
    text("◆ Exit", 390, 245, 10, gold);
    text("TAB / TAP TO RETURN", 240, 262, 9);
  }

  function unlocked() {
    if (chamber) return chamber.solved;
    return taskMet() && claim;
  }
  function update(dt) {
    clock += dt;
    mix();
    if (hit("sound") && audioCtx) {
      muted = !muted;
      muted ? audioCtx.suspend() : audioCtx.resume();
    }
    let ok = hit("ok") || hit("jump") || hit("sword");
    if (state === "guide") {
      if (ok || hit("pause") || hit("guide")) state = manualFrom;
      else if (hit("left") || hit("right"))
        manualPage = (manualPage + (hit("right") ? 1 : 2)) % 3;
      return;
    }
    if (state === "pause" && !inside && hit("guide")) return showManual();
    if (state === "finale") return finalTick(dt, ok);
    if (inside) {
      if (state === "pause") {
        if (hit("pause") || ok) state = "play";
        return;
      }
      return houseTick(dt);
    }
    const prior = state,
      priorAct = act;
    progressVoice(dt);
    if (prior === "intro" && priorAct !== act && !hit("pause")) return;
    if (prior !== state) return;
    if (woodKeys(ok, dt)) return;
    if (state === "letter") {
      if (ok || hit("pause")) {
        silence();
        const first = chamber.first;
        chamber.restore();
        state = "play";
        if (first && stage === 2) pip.aid = Math.max(2, pip.aid);
        tell(vaults[stage][3] + " • " + vaults[stage][4]);
        if (first && echoes.size === 4) flash("Legendary • Starweave");
      } else if (hit("voice")) readLine("book0/" + stage);
      return;
    }
    if (state === "book") {
      if (ok || hit("book") || hit("pause")) book();
      else if (hit("voice")) browse(0);
      else if (hit("left")) browse(-1);
      else if (hit("right")) browse(1);
      return;
    }
    if ((state === "play" || state === "map") && hit("book")) {
      book();
      return;
    }
    if (state === "lastWords" || state === "encounter") {
      if (hit("ok") || hit("pause") || hit("jump")) advanceScene();
      return;
    }
    if (state === "intro") {
      if (hit("pause")) finishIntro();
      else if (ok && replyDue) {
        knock();
        finishIntro();
      } else if (ok) turnMemory();
      return;
    }
    if (state === "farewell") {
      if (response && ok) {
        response = false;
        knock();
        speak(14);
      } else if (answered && ok) {
        state = "win";
        playExitSFX();
      }
      return;
    }
    if (state === "title") return titleKeys(ok);
    if (state === "map") {
      if (hit("voice")) {
        beginFlight(true);
        return;
      }
      travel(dt, ok);
      return;
    }
    if (state === "chart") {
      if (ok || hit("pause") || hit("chart")) state = "play";
      return;
    }
    if (state === "play" && hit("chart")) {
      if (learning()) mastered.add("map");
      state = "chart";
      return;
    }
    if (state === "dead" || state === "win") {
      if (ok) {
        if (state === "dead") hasBeacon() ? retryBeacon() : level(stage, region);
        else {
          overworld();
          talk();
        }
      }
      return;
    }
    if (hit("pause")) {
      state = state === "pause" ? "play" : "pause";
      return;
    }
    if (state === "pause") {
      if (hit("restart")) level(stage, region);
      else if (hit("up"))
        region >= 9
          ? homelandMap()
          : region >= 6
            ? soundings()
            : region >= 3
              ? eastMap()
              : region >= 0
                ? continent()
                : overworld();
      else if (ok) state = "play";
      return;
    }
    if (freeze > 0) {
      for (let i = 0; i < 4; i++) if (hit("spell" + i)) battle.queuedRune = i;
      freeze -= dt;
      return;
    }
    time += dt;
    shake = Math.max(0, shake - dt * 29);
    notice -= dt;
    if (ride) {
      railTick(dt);
      return;
    }
    if (hit("ok") && entryAt() >= 0) {
      visitHouse(entryAt());
      return;
    }
    if (hit("passage") && passage()) {
      travelPassage(passage());
      return;
    }
    if (hit("up")) {
      if (chamber && abs(p.x - spawn.x) < 30 && abs(p.y - spawn.y) < 16) {
        chamber.restore();
        return;
      }
      if (region >= 0 && region < 3 && atLocal()) {
        job(region, true);
        return;
      }
      if (region >= 0 && region < 9 && byDevice() >= 0) {
        if (seaLevel()) {
          let a = devices[byDevice()];
          if (!a.on) startLock(a);
        } else if (region >= 3) eastObjective(devices[byDevice()]);
        else woodAction(byDevice());
        return;
      }
      if (region < 0 && !chamber && atVault()) {
        enterVault();
        return;
      }
    }
    bloodTick(dt);
    move(dt);
    observeFlight();
    combat(dt);
    if (state !== "play") return;
    pipUpdate(dt);
    if (!chamber) {
      rescue();
      fieldLife();
    }
    if (region >= 9) kinTick(dt);
    else if (region >= 6) reefTick();
    else if (region >= 3) eastTick();
    else if (region >= 0) woodTick();
    else if (chamber) vaultTick(dt);
    else meet();
    if (state !== "play") return;
    if (region < 0 && !chamber && stage === 3 && p.y > 12 * T) once(5);
    banter();

    if (
      !speech &&
      p.cut &&
      foes.some((e) => e.hp > 0 && abs(e.x - p.x) < 55 && abs(e.y - p.y) < 38)
    )
      once(17);
    for (let a of fx) {
      a.x += a.v * dt;
      a.y += a.u * dt;
      a.u += 320 * dt;
      a.life -= dt;
    }
    fx = fx.filter((a) => a.life > 0);
    // Keep the exterior camera inside the skyline while the tunnels extend beneath it.
    const exterior =
      !chamber &&
      !inside &&
      !seaLevel() &&
      p.y <= (chapterIndex() === 0 ? 10 : 9) * T + 8;
    cam.x +=
      (clamp(
        p.x - 240 + 45 * p.d,
        exterior ? 0 : westEdge(),
        (exterior ? crypt.coreWidth : worldW) - W,
      ) -
        cam.x) *
      dt *
      5;
    cam.y +=
      (clamp(p.y - 166 + clamp(p.u * 0.085, -30, 35), 0, worldH - H) - cam.y) *
      dt *
      7;
    if (
      !chamber &&
      state === "play" &&
      abs(p.x - gate.x) < 18 &&
      abs(p.y - gate.y) < 42 &&
      unlocked()
    ) {
      crossing();
      if (region >= 0) {
        if (region >= 9) homeEnd();
        else if (region >= 6) surfaceBell();
        else if (region >= 3) clearEast();
        else finishWood();
        return;
      }
      if (stage === 3) {
        hollowDone = true;
        try {
          localStorage.setItem("rootfall-cleared", "yes");
        } catch {}
      } else cleared = Math.max(cleared, stage + 1);
      silence();
      state = "win";
      if (stage === 2) {
        state = "lastWords";
        sequence = [73, 74];
        advanceScene();
      } else playExitSFX();
      try {
        localStorage.setItem("valkyrie-r1", JSON.stringify({ cleared }));
      } catch {}
    }
  }

  // Draw large screens directly from the source atlases at 3x or 4x.
  // Keep small devices at the original backing resolution.
  function fitArt() {
    const scaleArt = clamp(Math.ceil((canvas.clientWidth || 960) / W), 2, 4);
    if (canvas.width === W * scaleArt && canvas.height === H * scaleArt &&
        g.getTransform?.().a === scaleArt) return;
    canvas.width = W * scaleArt;
    canvas.height = H * scaleArt;
    g.scale(scaleArt, scaleArt);
    g.imageSmoothingEnabled = false;
  }
  fitArt();
  window.addEventListener("resize", fitArt);
  const rect = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(round(x), round(y), round(w), round(h));
  };
  function poly(c, ...pts) {
    g.fillStyle = c;
    g.beginPath();
    for (let i = 0; i < pts.length; i += 2)
      g.lineTo(round(pts[i]), round(pts[i + 1]));
    g.closePath();
    g.fill();
  }
  function text(
    s,
    x,
    y,
    size = 10,
    c = white,
    align = "center",
    font = "monospace",
  ) {
    g.font = "bold " + size + "px " + font;
    g.textAlign = align;
    g.fillStyle = ink;
    g.fillText(s, x, y + 1);
    g.fillStyle = c;
    g.fillText(s, x, y);
  }
  function panel(x, y, w, h) {
    rect(x + 2, y + 3, w - 4, h, ink);
    rect(x, y + 2, w, h - 4, ink);
    rect(x + 2, y, w - 4, h, gold);
    rect(x + 3, y + 1, w - 6, h - 2, "#202143");
    rect(x + 4, y + 2, w - 8, 2, "#454675");
  }
  function gem(x, y, r, c = gold) {
    for (let [v, col] of [
      [r + 1, ink],
      [r, c],
      [r * 0.45, white],
    ])
      poly(col, x, y - v, x + v * 0.72, y, x, y + v, x - v * 0.72, y);
  }
  function heart(x, y, on = true) {
    let c = on ? "#ff425f" : "#444775";
    poly(
      c,
      x - 5,
      y - 3,
      x - 2,
      y - 4,
      x,
      y - 2,
      x + 2,
      y - 4,
      x + 5,
      y - 3,
      x + 5,
      y,
      x,
      y + 5,
      x - 5,
      y,
    );
    if (on) rect(x - 4, y - 2, 2, 2, white);
  }
  let hero, sky, hall, ice, world, wood, wild, village;
  function sprite(img, f, x, y, size, d = 1) {
    g.save();
    g.translate(round(x), round(y));
    g.scale(d, 1);
    // Alpha-aware downsampling preserves fine highlights and dark outlines.
    g.imageSmoothingEnabled = true;
    g.drawImage(
      img,
      (f % 4) * 320,
      (f >> 2) * 320,
      320,
      320,
      -size / 2,
      -size + 1,
      size,
      size,
    );
    g.restore();
  }
  function scenery(x = 0, y = 0, n = 0) {
    g.drawImage(sky, -round(x * 0.047), -round(y * 0.39), 572, 381);
    if (n) rect(0, 0, W, H, n === 1 ? "#7e174358" : "#16185880");
    for (let i = 0; i < 45; i++) {
      let a = (i * 67 + clock * 11 - x * 0.24 + 960) % 480,
        b = (i * i * 31 + clock * (n === 2 ? 26 : 6)) % 270;
      rect(a, b, i % 3 ? 1 : 2, 1, n === 1 ? gold : "#ffffffaa");
    }
  }
  const palettes = [
    [
      "#f6f29d",
      "#91d852",
      "#36965c",
      "#185066",
      "#594569",
      "#392e54",
      "#887196",
    ],
    [
      "#ffdf86",
      "#ff9544",
      "#b44840",
      "#542641",
      "#73415a",
      "#49264a",
      "#b1605c",
    ],
    [
      "#ffffff",
      "#84edff",
      "#479ed3",
      "#194584",
      "#425697",
      "#2c306c",
      "#728dc8",
    ],
  ];
  // Keep the walkable crest aligned with surface(). Only exposed ends turn
  // under the lip. A thin deck meeting a bank covers just the upper seam.
  const rimCache = new WeakMap();
  function rimJoins(l) {
    if (l.dx || l.dy || l.lift || l.src) return [0, 0];
    const cached = rimCache.get(l);
    if (cached) return cached;
    const joins = [-1, 1].map((d) => {
      const x = l.x + (d > 0 ? l.w : 0),
        top = surface(l, x),
        depth = l.y + l.h - top;
      let covered = 0;
      for (const b of land) {
        if (b === l || b.dx || b.dy || b.lift || b.src) continue;
        const sample = x + d * 0.1;
        if (sample < b.x || sample > b.x + b.w || surface(b, x) > top + 0.6)
          continue;
        covered = Math.max(covered, b.y + b.h - top);
      }
      return Math.min(depth, covered);
    });
    rimCache.set(l, joins);
    return joins;
  }
  function rimShape(l, side, covered, row) {
    const x = l.x + (side > 0 ? l.w : 0),
      y = surface(l, x);
    const h = l.y + l.h - y,
      depth = h - covered;
    if (depth < 1 || l.w < 2) return null;
    const seed = grain((l.x0 ?? l.x) + side * l.w, l.y0 ?? l.y);
    const w = Math.min(
      l.w * 0.42,
      depth * 1.14,
      (l.one ? 12 : 22) + (seed % 6),
    );
    const t = y + covered,
      lip = covered ? 0 : Math.min(4, depth * 0.32);
    // First point lies on the actual contact line. The staggered return
    // under the lip varies with material and the available wall depth.
    const profile =
      row === 1 || row === 5
        ? [
            [0, 0],
            [-lip, 0.21],
            [0, 0.44],
            [w * 0.36, 0.58],
            [w * 0.49, 0.82],
            [w, 1],
          ]
        : row === 2
          ? [
              [0, 0],
              [-lip, 0.16],
              [w * 0.26, 0.53],
              [w * 0.19, 0.76],
              [w, 1],
            ]
          : [
              [0, 0],
              [-lip, 0.14],
              [-lip * 0.65, 0.3],
              [w * 0.25, 0.45],
              [w * 0.17, 0.62],
              [w * 0.55, 0.82],
              [w, 1],
            ];
    const points = [[x, y]];
    if (covered > 0) points.push([x, t]);
    const turn = Math.min(21, depth);
    for (const [u, v] of profile.slice(1)) {
      const drop = depth > turn && v > 0.5 ? depth - (1 - v) * turn : v * turn;
      points.push([x - side * u, t + drop]);
    }
    if (depth > turn + 15) {
      // Leave most of a tall, collidable wall intact. Chips along the face
      // need to stay close to the collision line.
      const first = points.findIndex((p) => p[1] > t + turn * 0.5);
      const chips = [];
      for (let v = turn * 0.5; v < depth - turn * 0.5; v += 9) {
        const n = grain(seed, v);
        chips.push([x - side * (n % (row === 2 || row === 4 ? 7 : 4)), t + v]);
      }
      points.splice(first, 0, ...chips);
    }
    return { x, y, h, points, side, seed, w, covered };
  }
  const trimColors = [
    "#9cc650",
    "#e3ac68",
    "#a9efff",
    "#d0824c",
    "#6bd5bd",
    "#e9cd85",
  ];
  function finishRim(r, row) {
    const { x, y, h, points, side, seed, w, covered } = r;
    const start = covered ? 1 : 0;
    g.beginPath();
    for (const [u, v] of points.slice(start)) g.lineTo(u, v);
    g.strokeStyle = "#100d17";
    g.lineWidth = 2;
    g.lineJoin = "round";
    g.stroke();
    const edge = trimColors[row];
    if (!covered) {
      const d = side,
        lip = Math.min(4, h * 0.32),
        tip = x + d * lip;
      // Wrap the top colour down around the nose, without extending the
      // horizontal landing line beyond the end of the collision surface.
      poly(
        edge,
        x - d * Math.min(5, w),
        y,
        x,
        y,
        tip,
        y + 2,
        x,
        y + 4,
        x - d * 2,
        y + 2,
      );
      if (row === 0 || row === 4 || row === 2) {
        const ice = row === 2,
          shadow = ice ? "#315487" : row === 4 ? "#165052" : "#415b20";
        for (let j = 0; j < 3; j++) {
          const a = x + d * (lip - 1 - j * 2.4);
          const drop = Math.min(h + 4, 4 + ((seed >>> (j * 4)) % 10));
          poly(shadow, a - 2, y + 3, a + 2, y + 3, a - d * 2, y + drop + 2);
          poly(
            j === 1
              ? edge
              : ice
                ? "#67b2db"
                : row === 4
                  ? "#43a397"
                  : "#79972e",
            a - 1,
            y + 2,
            a + 2,
            y + 2,
            a - d * 2,
            y + drop,
          );
        }
      } else {
        const u = x - d * Math.min(4, w * 0.5);
        wire(tip, y + 2, u, y + Math.min(6, h * 0.55), "#845132", 2);
        rect(u - 1, y + 2, 2, 2, edge);
      }
    }
  }
  function rimMaterial(l) {
    return l.src
      ? 2
      : l.catwalk || l.lift || l.roof || l.vaultBridge
        ? 1
        : districts[chapterIndex()][1];
  }
  function platform(l) {
    const top = Math.min(l.y, l.y + (l.slope || 0));
    if (
      l.x + l.w < cam.x - 10 ||
      l.x > cam.x + W + 10 ||
      l.y + l.h < cam.y - 12 ||
      top > cam.y + H + 8
    )
      return;
    const row = rimMaterial(l);
    const joins = rimJoins(l);
    const left = rimShape(l, -1, joins[0], row),
      right = rimShape(l, 1, joins[1], row);
    if (!left && !right) return platformFace(l);
    const bottom = l.y + l.h;
    g.save();
    g.beginPath();
    // Use the original face renderer for slopes. Clip once around the
    // whole span so its internal three-pixel texture strips never get caps.
    if (left) for (const [u, v] of left.points) g.lineTo(u, v);
    else {
      g.moveTo(l.x, top - 3);
      g.lineTo(l.x, bottom);
    }
    if (right) {
      for (let i = right.points.length - 1; i >= 0; i--)
        g.lineTo(...right.points[i]);
    } else {
      g.lineTo(l.x + l.w, bottom);
      g.lineTo(l.x + l.w, top - 3);
    }
    g.lineTo(l.x + l.w, top - 3);
    g.lineTo(l.x, top - 3);
    g.closePath();
    g.clip();
    platformFace(l);
    g.restore();
    g.save();
    if (left) finishRim(left, row);
    if (right) finishRim(right, row);
    g.restore();
  }
  // World-space chunks keep the stationary masonry and the walkable
  // surface separate so ladders, lifts and actors retain their depth.
  const landscape = new Map();
  let landscapeOwner, landscapeScale;
  function environment(layer) {
    const scale = Math.min(3, canvas.width / W),
      w = 240,
      h = 135;
    if (landscapeOwner !== crypt.structure || landscapeScale !== scale) {
      for (const tile of landscape.values()) tile.width = tile.height = 0;
      landscape.clear();
      landscapeOwner = crypt.structure;
      landscapeScale = scale;
    }
    const screen = g,
      view = cam;
    const x0 = round(view.x),
      y0 = round(view.y);
    for (let x = Math.floor((x0 - 5) / w) * w; x < x0 + W + 5; x += w)
      for (let y = Math.floor(y0 / h) * h; y < y0 + H; y += h) {
        const key = layer + ":" + x + ":" + y;
        let tile = landscape.get(key);
        if (!tile) {
          if (landscape.size >= 32) {
            const oldest = landscape.keys().next().value;
            tile = landscape.get(oldest);
            landscape.delete(oldest);
            tile.getContext("2d").clearRect(0, 0, tile.width, tile.height);
          } else {
            tile = document.createElement("canvas");
            tile.width = w * scale;
            tile.height = h * scale;
          }
          try {
            g = tile.getContext("2d");
            g.save();
            g.imageSmoothingEnabled = false;
            g.scale(scale, scale);
            g.translate(-x, -y);
            cam = { x: x - 24, y: y - 42 };
            if (layer === 0) structure();
            else for (const l of land) if (!l.dx && !l.dy && !l.src) platform(l);
          } finally {
            g.restore();
            g = screen;
            cam = view;
          }
        } else landscape.delete(key);
        landscape.set(key, tile);
        g.drawImage(tile, x, y, w, h);
      }
    if (layer === 1) {
      for (const l of land) if (l.dx || l.dy || l.src) platform(l);
    } else {
      const id = chapterIndex();
      if (![0, 1, 2, 4, 7, 9, 13].includes(id)) return;
      for (const f of crypt.structure.frames) {
        const { a, b, y, end } = f,
          w = b - a;
        if (
          f.type !== "house" ||
          w < 65 ||
          y <= 44 ||
          Math.min(...end) - y <= 8 ||
          !exteriorFront(f)
        )
          continue;
        const u = b - 24,
          top = y - Math.min(44, round(w * 0.32));
        for (let j = 0; j < 4; j++) {
          const t = (time * 0.32 + j * 0.25) % 1;
          rect(
            u + 2 + Math.sin(t * 5) * 4 + t * 13,
            top - 12 - 32 * t,
            6 + t * 7,
            5 + t * 8,
            "#bcb4a838",
          );
        }
      }
    }
  }

  function platformFace(l) {
    let { x, y, w, h } = l,
      [a, b, c, d, rock, shade, edge] =
        palettes[
          region >= 0 ? region % 3 : stage === 3 ? (y > 32 * T ? 2 : 0) : stage
        ];

    if (
      inside ||
      ((l.buried || l.reef || l.extension || l.relief) && !l.slope && !chamber)
    )
      return terrain(l);
    if (
      !chamber &&
      region >= 0 &&
      l.solid &&
      !l.slope &&
      w === 2 * T &&
      h === 2 * T
    ) {
      fixture(11, x + w / 2, y + h, w + 4, h);
      return;
    }
    // Floor cuts sometimes leave a short masonry lip. Render the lip as a
    // tapered corbel, never as a cropped square of the surrounding texture.
    if (
      !chamber &&
      !l.one &&
      !l.slope &&
      !l.src &&
      w <= 2 * T &&
      h <= 2 * T &&
      w <= h * 1.45
    ) {
      const edge = seaLevel() ? "#63babb" : region >= 9 ? "#dcb363" : "#af9378";
      const end = x + w,
        foot = x + w * 0.5;
      poly(
        "#140f23",
        x,
        y,
        end,
        y,
        end,
        y + 6,
        foot + 3,
        y + h,
        foot - 3,
        y + h,
        x,
        y + 6,
      );
      poly(
        "#635064",
        x + 2,
        y + 5,
        end - 2,
        y + 5,
        foot + 1,
        y + h - 2,
        foot - 1,
        y + h - 2,
      );
      poly("#3c344a", foot, y + 5, end - 2, y + 5, foot + 1, y + h - 2);
      rect(x - 1, y, w + 2, 3, edge);
      rect(x, y + 4, w, 2, "#352339");
      rect(foot - 4, y + h - 5, 8, 2, edge);
      return;
    }
    if (l.vaultBridge) {
      const y2 = y + l.slope;
      poly("#281927", x, y, x + w, y2, x + w, y2 + 10, x, y + 10);
      poly("#94634b", x, y + 2, x + w - 1, y2 + 2, x + w - 1, y2 + 7, x, y + 7);
      wire(x, y, x + w, y2, "#edbb70", 2);
      return;
    }
    if (!l.src && !chamber) {
      if (!l.slope) return terrain(l);
      const first = Math.max(0,Math.floor((cam.x-x-4)/3)*3);
      for(let i=first;i<w && x+i<cam.x+W+5;i+=3){
        const yy=surface(l,x+i);
        terrain({x:x+i,y:yy,w:Math.min(3,w-i),h:y+h-yy});
      }
      return;
    }
    if ((stage === 3 || y >= 22 * T) && !l.one) {
      const top = Math.min(y, y + (l.slope || 0)),
        bottom = y + h;
      const colors =
        region >= 0
          ? [
              ["#1c1425", "#613b34", "#976144", "#c48551"],
              ["#160f24", "#472238", "#703740", "#ac6053"],
              ["#131331", "#34225c", "#5b3892", "#9b6fd0"],
              ["#141321", "#42383b", "#735347", "#ba8555"],
              ["#180a1b", "#51202d", "#a23829", "#ed7033"],
              ["#121b32", "#443047", "#895734", "#efa342"],
              ["#041422", "#0b3547", "#126465", "#35be9e"],
              ["#0c0828", "#322050", "#733779", "#e57bbc"],
              ["#040822", "#142446", "#254966", "#708ba8"],
              ["#170f22", "#55332d", "#8b5340", "#cf875c"],
              ["#121837", "#344061", "#536e93", "#91bfd2"],
              ["#130e32", "#453569", "#755293", "#b078d6"],
            ][region]
          : y < 12 * T
            ? ["#28182a", "#523034", "#764136", "#a76040"]
            : y < 32 * T
              ? ["#130e26", "#312039", "#493054", "#6b4771"]
              : ["#0b1630", "#132f53", "#1b4873", "#346397"];
      g.save();
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + w, y + (l.slope || 0));
      g.lineTo(x + w, bottom);
      g.lineTo(x, bottom);
      g.closePath();
      g.clip();
      rect(x, top, w, bottom - top, colors[0]);
      for (let row = 0; row < bottom - top; row += 12) {
        for (let i = -((row / 12) % 2) * 8; i < w; i += 16) {
          if (x + i < cam.x - 18 || x + i > cam.x + W) continue;
          let xx = x + i,
            yy = top + row,
            k = ((xx + 13) * 31 + yy * 7) % 11;
          poly(
            colors[1],
            xx,
            yy + 4,
            xx + 3,
            yy,
            xx + 13,
            yy,
            xx + 15,
            yy + 6,
            xx + 11,
            yy + 11,
            xx + 2,
            yy + 10,
          );
          poly(
            colors[2],
            xx + 1,
            yy + 4,
            xx + 4,
            yy + 1,
            xx + 12,
            yy + 1,
            xx + 10,
            yy + 5,
            xx + 3,
            yy + 8,
          );
          rect(xx + 3, yy + 2, 2 + (k % 5), 1, colors[3]);
          if (k < 3) rect(xx + 6, yy + 4, 3, 2, colors[1]);
        }
      }
      g.restore();
      for (let i = 0; i < w; i += 2) {
        if (x + i < cam.x - 4 || x + i > cam.x + W + 4) continue;
        let t = surface(l, x + i),
          v = ((x + i) * 27) % 13;
        rect(x + i, t, 2, 10 + (v % 5), d);
        rect(x + i, t, 2, 7 + (v % 4), c);
        rect(x + i, t, 2, 4 + (v % 3), b);
        rect(x + i, t, 2, 2, a);
        if (v === 5)
          poly(
            b,
            x + i,
            t,
            x + i - 2,
            t - 4,
            x + i + 1,
            t - 2,
            x + i + 3,
            t - 5,
            x + i + 2,
            t,
          );
      }
      return;
    }
    rect(x - 1, y - 1, w + 2, h + 2, ink);
    if (l.one) {
      rect(x, y, w, 9, "#874138");
      rect(x, y, w, 2, gold);
      rect(x, y + 3, w, 2, "#d57739");
      for (let i = x + 3; i < x + w; i += 12) {
        rect(i, y + 2, 2, 7, "#472641");
        rect(i, y + 3, 1, 1, white);
      }
      for (let t of [x + 6, x + w - 6]) {
        rect(t - 3, y, 6, 10, ink);
        rect(t - 2, y, 4, 8, l.dx || l.dy ? cyan : b);
        rect(t - 1, y + 3, 2, 2, white);
      }
      if (l.dx || l.dy) {
        poly(
          cyan,
          x + w / 2 - 6,
          y + 12,
          x + w / 2 + 6,
          y + 12,
          x + w / 2,
          y + 17,
        );
      }
      return;
    }
    for (let j = 0; j < h; j += 12)
      for (let i = 0; i < w; i += 24) {
        let xx = x + i,
          yy = y + j,
          v = (i * 3 + j * 7 + x) % 13;
        rect(xx, yy, 23, 11, shade);
        rect(xx + 1, yy, 21, 9, rock);
        rect(xx + 2, yy, 18, 1, edge);
        rect(xx + 2, yy + 1, 1, 6, edge);
        rect(xx + 5 + v, yy + 4, 4, 2, shade);
        if (v < 3)
          poly(
            shade,
            xx + 9,
            yy + 12,
            xx + 10,
            yy + 5,
            xx + 16,
            yy + 1,
            xx + 12,
            yy + 6,
            xx + 13,
            yy + 12,
          );
      }
    rect(x, y, w, 12, d);
    rect(x, y, w, 8, c);
    rect(x, y, w, 5, b);
    rect(x, y, w, 2, a);
    for (let i = 0; i < w; i += 8) {
      let u = ((x + i) * 17) % 7;
      rect(x + i, y + 5, 4, 2 + u, c);
      rect(x + i + 1, y + 3, 3, 1 + u, b);
      rect(x + i + 4, y + 8, 3, 3 + u, d);
      if (u === 2 || u === 4) {
        poly(
          c,
          x + i,
          y,
          x + i - 3,
          y - 6,
          x + i + 2,
          y - 2,
          x + i + 4,
          y - 8,
          x + i + 5,
          y,
        );
        rect(x + i + 3, y - 7, 1, 5, b);
      }
    }
  }
  // Single leaves are shortcuts, double leaves are occupied houses.
  function doorway(x, y, column, size) {
    const row = [0, 1, 2, 1, 0, 0, 0, 2, 2, 2, 3, 3, 3, 3, 1, 3][
      chapterIndex()
    ];
    const base = [236, 236, 234, 238][row];
    g.drawImage(
      thresholds,
      256 * column + 8,
      256 * row + base - 234,
      240,
      234,
      round(x - size / 2),
      round(y - size),
      size,
      size,
    );
  }
  function arch(x, y, lit) {
    doorway(x, y, lit ? 3 : 2, 66);
  }
  // Rows follow the enemy behaviour index in each region. Guardians
  // have one row per chapter, independent of their underlying AI.
  const enemiesByRegion = [
    [0, 1, 2, 2, 3, 4, 5, 6],
    [7, 9, 8, 8, 10, 9, 10, 6],
    [11, 12, 11, 13, 13, 12, 11, 13],
    [14, 15, 16, 16, 14, 16, 16, 15],
    [17, 18, 19, 19, 17, 18, 17, 19],
  ];
  function opponentRow(e) {
    return e.boss ? chapterIndex() :
      enemiesByRegion[region < 0 ? 0 : 1 + Math.floor(region / 3)][e.k];
  }
  function opponentPose(e) {
    if (e.hurt > 0) return 3;
    if (e.rush > 0 || e.release > 0) return 2;
    if (e.wind > 0 || e.cast) return 1;
    return 0;
  }
  function drawOpponent(e) {
    const row = opponentRow(e), pose = opponentPose(e);
    const sheet = (e.boss ? guardianArt : rivalArt)[row >> 2];
    const size = e.boss ? (e.h >= 60 ? 96 : 79)
      : [49, 48, 56, 80, 49, 45, 54, 48][e.k];
    const flying = e.k === 1 || e.k === 5 || e.k === 7;
    const bob = pose || e.chill > 0 ? 0 :
      Math.sin(time * (flying ? 8 : 6) + (e.phase || 0)) * (flying ? 2 : .85);
    const kick = pose === 3 ? -3 : pose === 2 ? 3 : 0;
    g.save();
    if (pose === 3 && e.hurt > .095) g.filter = "brightness(155%)";
    sprite(sheet, (row % 4) * 4 + pose, e.x + e.d * kick,
      e.y + Math.min(0, bob), size, e.d);
    g.restore();
  }
  function offscreen(a) {
    return a.x<cam.x-44 || a.x>cam.x+W+44 || a.y<cam.y-18 || a.y>cam.y+H+70;
  }
  function scene() {
    if (region >= 0) woodBG();
    else if (chamber) {
      g.drawImage(
        [sky, hall, ice, wood][stage],
        -round(cam.x * 0.2),
        -round(cam.y * 0.13),
        544,
        315,
      );
      rect(
        0,
        0,
        W,
        H,
        ["#06113665", "#21103280", "#06264580", "#0e102985"][stage],
      );
      for (let j = 0; j < 28; j++) {
        let x = (j * 97 + clock * 9) % 480,
          y = 270 - ((clock * 19 + j * 71) % 270);
        rect(x, y, 2, 2, j % 2 ? gold : cyan);
      }
    } else if (stage === 3) {
      rect(0, 0, W, H, ink);
      if (cam.y < 12 * T)
        g.drawImage(
          wood,
          -round(clamp(cam.x * 0.14, 0, 98)),
          -round(cam.y),
          578,
          326,
        );
    } else {
      scenery(cam.x, Math.min(234, cam.y), stage);
    }
    if (!chamber) deepView();

    g.save();
    g.translate(
      -round(cam.x) + round((Math.random() - 0.5) * shake),
      -round(cam.y),
    );

    for (let r of rooms) {
      if (!chamber && r.y >= crypt.top) continue;
      if (r.y + r.h < cam.y || r.x > cam.x + 480 || r.x + r.w < cam.x) continue;
      g.save();
      g.beginPath();
      g.rect(r.x, r.y, r.w, r.h);
      g.clip();
      g.drawImage(r.ice ? ice : hall, r.x, r.y, r.w, r.h);
      rect(r.x, r.y, r.w, r.h, "#0f103050");
      for (let i of [r.x, r.x + r.w - 9]) {
        rect(i, r.y, 9, r.h, "#181433");
        rect(i + 2, r.y, 2, r.h, "#625075");
        for (let j = 0; j < r.h; j += 48) rect(i, r.y + j, 9, 4, "#c79057");
      }
      g.restore();
    }
    if (!chamber) {
      environment(0);
      vaultDetails();
      districtArt();
    } else
      for (const l of land)
        if (l.one) {
          bearing(
            {
              a: l.x,
              b: l.x + l.w,
              y: l.y + 5,
              end: [13 * T, 13 * T, 13 * T],
              bottom: 13 * T,
              type: "gallery",
              seed: 0,
            },
            chapterIndex(),
            1,
          );
        }
    for (let r of ropes) {
      if (
        r.x < cam.x - 8 ||
        r.x > cam.x + W + 8 ||
        r.y > cam.y + H ||
        r.end < cam.y
      )
        continue;
      rect(r.x - 2, r.y, 5, r.end - r.y, ink);
      for (let i = r.y+8*Math.max(0,Math.floor((cam.y-r.y)/8)); i < Math.min(r.end,cam.y+H+4); i += 8) {
        rect(r.x - 2, i, 5, 6, gold);
        rect(r.x - 1, i + 1, 3, 4, "#784333");
        rect(r.x, i + 4, 1, 4, white);
      }
    }
    if(chamber) {for(const l of land) platform(l);} else environment(1);
    for (let t of spikes)
      if(t.y>=cam.y-4 && t.y<cam.y+H+16 && t.x+t.w>cam.x && t.x<cam.x+W) for (let i = t.x; i < t.x + t.w; i += 8) {
        poly(ink, i, t.y, i + 4, t.y - 15, i + 8, t.y);
        poly("#ff6555", i + 1, t.y, i + 4, t.y - 12, i + 6, t.y);
        rect(i + 3, t.y - 7, 1, 5, white);
      }
    for (let a of signs) {
      if(offscreen(a))continue;
      if (
        !chamber &&
        (crossings.some((r) => r.x === a.x && r.y === a.y) ||
          (abs(a.x - wards[0].x) < 100 && a.y === wards[0].y))
      )
        continue;
      woodwork(a.x - 3, a.y - 20, 6, 20);
      const x=a.x,y=a.y-18;
      poly("#241723",x-14,y-7,x+8,y-7,x+16,y,x+8,y+7,x-14,y+7,x-10,y);
      poly("#844124",x-11,y-5,x+7,y-5,x+13,y,x+7,y+5,x-11,y+5,x-8,y);
      wire(x-9,y-5,x+7,y-5,"#e4a156",1);
      wire(x-4,y,x+7,y,gold,2);
      poly(gold,x+2,y-4,x+9,y,x+2,y+4);
    }
    for (let a of caches) {
      if(offscreen(a))continue;
      const x = a.x,
        y = a.y;
      rect(x - 13, y - 8, 26, 8, ink);
      rect(x - 11, y - 6, 22, 4, "#99666a");
      if (a.open) continue;
      fixture(13,x,y,31,33);
      poly(
        gold,
        x - 4,
        y - 23,
        x + 3,
        y - 18,
        x - 1,
        y - 15,
        x + 4,
        y - 9,
        x - 5,
        y - 15,
        x,
        y - 18,
      );
      sparkle(x+8,y-23,2+Math.sin(time*5),gold);
    }
    arch(gate.x, gate.y, unlocked());
    if (region >= 9) kinProps();
    else if (region >= 6) reefProps();
    else if (region >= 3) eastProps();
    else if (region >= 0) woodProps();
    else if (chamber) vaultDraw();
    else {
      arch(33, threshold(), ready(stage));
      sprite(spoils, echoes.has(stage)?12:3, 33, threshold()-45, 20);
      if (ready(stage))
        text("↑", 33, threshold() - 71 + Math.sin(time * 4) * 3, 13, gold);
    }
    for (let a of doors) {
      if(offscreen(a))continue;
      doorway(a.x, a.y, 0, 44);
    }
    if (!chamber)
      for (const a of entrances()) {
        if (
          abs(a.x - cam.x - W / 2) < W / 2 + 38 &&
          a.y >= cam.y &&
          a.y < cam.y + H + 60
        )
          doorway(a.x, a.y, 1, 52);
      }
    for (let flag of beacons) {
      if(offscreen(flag))continue;
      rect(flag.x - 1, flag.y - 51, 3, 51, ink);
      rect(flag.x, flag.y - 50, 1, 50, gold);
      poly(
        flag.lit ? cyan : "#ea2d51",
        flag.x,
        flag.y - 48,
        flag.x + 26,
        flag.y - 46 + Math.sin(time * 4) * 3,
        flag.x + 20,
        flag.y - 39,
        flag.x + 26,
        flag.y - 32,
        flag.x,
        flag.y - 34,
      );
      rect(flag.x - 2, flag.y - 53, 5, 3, gold);
    }
    for (let a of loot) if (!a.got) showItem(a);
    for (let e of foes)
      if (
        e.hp > 0 &&
        abs(e.x - cam.x - 240) < 320 &&
        abs(e.y - cam.y - 135) < 225
      ) {
        drawOpponent(e);
        if (e.wind > 0) {
          rect(e.x - 5, e.y - e.h - 21, 10, 13, ink);
          text("!", e.x, e.y - e.h - 10, 13, gold);
        }
        showIntent(e);
        if (e.max > 1 && e.hp < e.max) {
          rect(e.x - 12, e.y - e.h - 7, 24, 4, ink);
          rect(e.x - 11, e.y - e.h - 6, (22 * e.hp) / e.max, 2, "#ff595a");
        }
      }
    for (let s of shots) {
      if (s.flame) {
        wire(
          s.x - 22 * Math.sign(s.v),
          s.y - s.u * 0.05,
          s.x,
          s.y,
          "#ff5324",
          6,
        );
        wire(s.x - 10 * Math.sign(s.v), s.y, s.x, s.y, gold, 3);
        continue;
      }
      if (s.arrow) {
        g.save();
        g.translate(s.x, s.y);
        g.rotate(Math.atan2(s.u, s.v));
        poly(edgeLight()+"70", -34,0,-10,-2,0,0,-10,2);
        poly(edgeLight(), -16,-3,-10,-1,-10,1,-16,3,-14,0);
        wire(-15,0,0,0,gold,1.5);
        poly(white, 4, 0, -3, -3, -3, 3);
        g.restore();
        continue;
      }
      const c = s.evil ? "#ff4e49" : cyan;
      g.save();
      g.translate(s.x, s.y);
      g.rotate(Math.atan2(s.u, s.v));
      const pulse = Math.sin(time * 24 + s.x * .1);
      poly(c+"50", -24,0, -3,-6, 6,0, -3,6);
      poly(c, -16,-2, -3,-4, 6,0, -3,4, -16,2, -8,0);
      sparkle(0,0,4.5+pulse,white);
      sparkle(-12,4*pulse,1.8,c);
      g.restore();
    }
    bloodFX();
    if (!chamber) stranded();
    if (drop)
      sprite(
        spoils,
        region < 0 ? [8, 15, 6, 0][stage] : 3,
        drop.x,
        drop.y - 14 + Math.sin(clock * 4) * 3,
        39,
      );
    companion();
    if (p.recoil > 0 || p.inv <= 0 || Math.floor(time * 14) % 2) {
      const f = p.dive || p.cut
        ? poseAt(strikePhase())
        : p.recoil > 0 ? 14
        : p.rope
          ? 12 + (Math.floor(time * 6) % 2)
          : !p.ground
            ? p.u < 0
              ? 2
              : 3
            : abs(p.v) > 12
              ? 4 + (Math.floor(time * 12) % 8)
              : held("down")
                ? 1
                : 0;
      if (p.ground) rect(p.x - 10, p.y - 1, 20, 2, "#15102fa0");
      if (seaLevel()) {
        g.save();
        g.translate(p.x, p.y - 18);
        g.rotate(p.d * clamp(abs(p.v) / 210, 0, 0.82));
        g.translate(-p.x, -p.y + 18);
      }
      drawFighter(
        ride?.duck ? 1 : seaLevel() && !p.cut && !p.dive && !p.recoil
          ? 4 + (Math.floor(time * 7) % 8) : f,
        p.y + (f || p.cut ? 0 : Math.sin(time * 4) * 0.65),
      );
      if (seaLevel()) g.restore();
      if (D.armour !== 8) {
        const tone = ["", "#83ccff", "#76f799", "#d690ff", gold, cyan, white][
          D.armour === 26 ? 5 : D.armour - 8
        ];
        rect(p.x - 7, p.y - 20, 14, 3, ink);
        rect(p.x - 6, p.y - 20, 12, 2, tone);
        gem(p.x + 4 * p.d, p.y - 19, D.armour > 11 ? 4 : 2, tone);
        if (D.armour > 11)
          for (let j = 0; j < 3; j++)
            rect(
              p.x + Math.cos(clock * 3 + j * 2) * 16,
              p.y - 15 + Math.sin(clock * 3 + j * 2) * 13,
              2,
              2,
              tone,
            );
      }
    }
    drawParticles();
    if (worldH-10<cam.y+H) for (let x = Math.max(westEdge(),Math.floor(cam.x/8)*8-8); x < Math.min(worldW,cam.x+W+8); x += 8) {
      let y = worldH - 7 + Math.sin(time * 3 + x) * 2;
      rect(x, y, 8, 50, "#217ca8");
      rect(x, y, 8, 2, cyan);
    }
    g.restore();
    if(!learning()||p.y>20*T||battle.cool.some(v=>v>0))bloodHUD();
    panel(7, 7, 97, 20);
    if (maxHP() > 6) {
      heart(20, 17, true);
      text(p.hp + " / " + maxHP(), 63, 21, 11);
    } else for (let i = 0; i < maxHP(); i++) heart(20 + i * 14, 17, p.hp > i);
    g.save();
    if (navigator.maxTouchPoints) g.translate(0, 26);
    panel(346, 7, 127, 20);
    sprite(spoils, 0, 357, 26, 17);
    text(String(stars).padStart(3, "0"), 381, 21, 11);
    text(progressText(), 436, 20, 9, cyan);
    g.restore();
    if (seaLevel()) {
      panel(172, 30, 136, 16);
      text(
        "AIR " + Math.ceil(p.air),
        197,
        42,
        9,
        p.air < 8 ? "#ff8777" : white,
      );
      rect(221, 36, 80, 5, ink);
      rect(221, 36, (80 * p.air) / airMax(), 5, p.air < 8 ? "#ff7755" : cyan);
    }
    if (seaLevel()) {
      rect(221, 42, 80 * (1 - p.kick / 0.72), 2, gold);
    }
    let boss = !chamber && guardian.active && guardian.hp > 0 ? guardian : null;
    if (!boss) {
      panel(111, 7, 89, 18);
      text("H • JOURNAL", 155, 19, 9, cyan);
      panel(209, 7, 62, 18);
      text("TAB • MAP", 240, 19, 9, gold);
      panel(276, 7, 65, 18);
      text("I • Lv " + D.level + (D.points ? "+" : ""), 308, 19, 9, cyan);
    }
    if (boss) {
      panel(119, 7, 220, 20);
      text(
        region >= 0 ? bosses[region] : guardians[stage],
        126,
        20,
        8,
        white,
        "left",
      );
      text(["I", "II", "III"][boss.rank - 1], 322, 20, 9, gold);
      rect(239, 14, 72, 6, ink);
      rect(
        239,
        14,
        (72 * boss.hp) / boss.max,
        6,
        [cyan, gold, "#ff7462"][boss.rank - 1],
      );
      for (let x of [262, 287]) rect(x, 14, 1, 6, ink);
    }
    if (chamber) {
      panel(102, 32, 276, 21);
      text(
        vaults[stage][0] +
          ([1, 2].includes(stage)
            ? "   •   " + chamber.step + "/" + chamber.code.length
            : ""),
        240,
        46,
        11,
        gold,
      );
      let msg = notice > 0 ? message : vaultHint();
      if (navigator.maxTouchPoints) return touchHint(msg);
      panel(5, 236, 470, 23);
      text(msg, 240, 251, 10, white);
      return;
    }
    if (ride) {
      const obstacle = ride.obstacles.find((a) => !a.done);
      panel(108, 34, 264, 23);
      text(
        obstacle
          ? (obstacle.low ? "JUMP • Space" : "DUCK • Hold ↓") +
              "   " +
              Math.ceil((obstacle.at - ride.distance) / 24) +
              " tiles"
          : "Depot ahead",
        240,
        49,
        11,
        gold,
      );
      return;
    }
    if (entryAt() >= 0 && (!speech || p.y-cam.y<133)) {
      panel(116, 49, 248, 20);
      text(
        "Enter / tap • " +
          (entrances()[entryAt()].name || houses[chapterIndex()][0]),
        240,
        63,
        10,
        gold,
      );
    }
    let hint = signs.find((a) => abs(p.x - a.x) < 46 && abs(p.y - a.y) < 36)?.s;
    if (
      caches.some((a) => !a.open && abs(a.x - p.x) < 55 && abs(a.y - p.y) < 35)
    )
      hint = "A cracked stone • strike it with your sword";
    if (atDoor() >= 0)
      hint = doors[atDoor() ^ 1].seen
        ? "↑ • take shortcut"
        : "Shortcut • discover the other door";
    if (abs(p.x - gate.x) < 75 && !unlocked())
      hint = !taskMet()
        ? goalName()
        : drop
          ? "Collect " + gifts[stage]
          : "Defeat " + guardians[stage];
    if (region >= 0) {
      let i = byDevice();
      if (region >= 9) {
        if (kinNear() && !kinReady())
          hint =
            region === 11 ? "Cast the carved runes in order • L" : kinGoal();
        else if (region === 10 && !kinReady())
          hint = "Brazier • " + Math.ceil(kin.flame) + "s for swift bonus";
        else hint = hint || kinGoal();
      } else if (region >= 6 && p.air < 8)
        hint = "Low air • find a bubble vent";
      else if (
        region >= 3 &&
        veins.some(
          (a) => !a.mined && abs(a.x - p.x) < 48 && abs(a.y - p.y) < 28,
        )
      )
        hint = "X • mine deposit";
      else if (region < 3 && atLocal()) hint = "↑ Talk • " + locals[region];
      else if (i >= 0)
        hint =
          region === 0
            ? devices[i].on
              ? "Water flowing"
              : "↑ Raise the gate"
            : "↑ " + deviceName(i) + (devices[i].on ? " • active" : "");
      else if (abs(p.x - gate.x) < 75 && abs(p.y - gate.y) < 60 && !unlocked())
        hint = !taskMet()
          ? goalName()
          : drop
            ? "Collect the key"
            : "Defeat " + bosses[region];
      else if (abs(p.x - gate.x) < 75 && abs(p.y - gate.y) >= 60) hint = "";
    } else if (atVault()) {
      hint = ready(stage)
        ? "↑ " +
          vaults[stage][0] +
          (echoes.has(stage) ? " • letter found" : " • enter")
        : "Sealed • return with " + vaults[stage][1];
    }
    if (
      !chamber &&
      crossings.some(
        (r) => abs(p.x - r.x) < 20 && p.y >= r.y - 8 && p.y <= r.end + 2,
      )
    )
      hint =
        districts[chapterIndex()][0] +
        (seaLevel() ? " • dive through" : " • ↑ ↓ express route");
    if (atDoor()<0 && !caches.some(a=>!a.open&&abs(a.x-p.x)<55&&abs(a.y-p.y)<35) && !passage())
      hint=flightHint()||hint;
    if (hint && navigator.maxTouchPoints)
      hint = hint
        .replace("Space • jump    X • cut", "JUMP    CUT")
        .replace("Hold Z", "Hold LEAP")
        .replace("C • throw star", "STAR • throw")
        .replace("↓ + X", "↓ + CUT");
    if (notice > 0 || hint || time < 3) {
      let s = notice > 0 ? message : hint || goalName(),
        w = s.length * 6.1 + 20;
      if (navigator.maxTouchPoints) return touchHint(s);
      if (w > 466) {
        panel(7,225,466,38);
        return printLines(s,17,240,445,10);
      }
      panel(240 - w / 2, 237, w, 21);
      text(s, 240, 251, 10);
    }
  }
  function touchHint(msg) {
    panel(132, 225, 174, 43);
    printLines(msg, 139, 238, 160, 9);
  }
  // Title art is drawn at native canvas resolution. Keep the type and sparks
  // separate so the menu stays legible and only the highlights move.
  let cover,
    themeFailed = false,
    readyArt = 0,
    artCount = 0;
  const returning = (() => {
    try {
      return localStorage.getItem("alice-knocks") === "heard";
    } catch {
      return false;
    }
  })();
  const stillSky = window.matchMedia?.(
    "(prefers-reduced-motion: reduce)",
  )?.matches;
  function sparkle(x, y, r, color) {
    g.save();
    g.translate(x, y);
    g.scale(r, r);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, -1);
    for (let i = 0; i < 4; i++) {
      g.quadraticCurveTo(0.065, -0.065, 1, 0);
      g.rotate(Math.PI / 2);
    }
    g.fill();
    g.restore();
  }
  function titleScreen() {
    const t = stillSky ? 0 : clock;
    g.save();
    g.drawImage(cover, 0, 0, W, H);
    for (let i = 0; i < 42; i++) {
      const x = (i * 137 + 12) % 263;
      const y = 255 - ((i * 79 + t * (2 + (i % 4))) % 250);
      g.globalAlpha = 0.38 + 0.34 * Math.sin(t * 1.6 + i);
      sparkle(x, y, 1 + (i % 4) * 0.47, i % 3 ? white : cyan);
    }
    g.globalAlpha = 1;
    sparkle(274, 36, 5 + 7 * Math.pow(Math.cos(t * 0.86), 8), "#fffce7");
    sparkle(315, 58, 3 + 3 * Math.cos(t * 1.8), white);
    g.translate(121, 0);
    const metal = g.createLinearGradient(0, 55, 0, 108);
    ["#fffde6", "#ffe9a6", "#ffcc66", "#e99032", "#fff5ac"].forEach((c, i) =>
      metal.addColorStop(i / 4, c),
    );
    // Wings framing the north star
    for (let d of [-1, 1]) {
      g.save();
      g.scale(d, 1);
      for (let i = 0; i < 3; i++) {
        let y = 32 + i * 4,
          w = 43 - i * 9;
        poly(
          i ? "#db963e" : gold,
          7,
          y,
          w,
          y - 7 + i * 2,
          w - 7,
          y - 1 + i,
          7,
          y + 2,
        );
      }
      wire(47, 31, 84, 31, "#b58a51", 0.6);
      sparkle(88, 31, 2.6, gold);
      g.restore();
    }
    sparkle(0, 34, 16, "#ffd179");
    sparkle(0, 34, 10, "#fffce6");
    gem(0, 34, 4, cyan);
    g.textAlign = "center";
    g.font = "900 69px Georgia, 'Times New Roman', serif";
    g.lineJoin = "round";
    g.lineWidth = 5;
    g.strokeStyle = "#090b28";
    g.strokeText("ALICE", 0, 105, 213);
    g.fillStyle = "#813c26";
    g.fillText("ALICE", 0, 106, 213);
    g.lineWidth = 1;
    g.strokeStyle = "#ffeda6";
    g.strokeText("ALICE", 0, 103, 213);
    g.fillStyle = metal;
    g.fillText("ALICE", 0, 103, 213);
    sparkle(-72, 59, 4 + 4 * Math.sin(t * 1.4), white);
    text(
      "V A L K Y R I E   S T A R",
      0,
      123,
      11,
      "#fff1c4",
      "center",
      "Georgia, serif",
    );
    for (let d of [-1, 1]) {
      wire(7 * d, 134, 82 * d, 134, "#be9056", 0.65);
      sparkle(86 * d, 134, 2.5, gold);
    }
    gem(0, 134, 4, cyan);
    frontMenu(t);
    g.restore();
  }

  function draw() {
    document
      .querySelector("nav")
      .classList.toggle(
        "active",
        state === "play" ||
          state === "pause" ||
          (state === "finale" && finalRun.mode === "trial"),
      );
    if (state === "guide") return drawManual();
    if (state === "finale") return drawFinale();
    if (inside) {
      houseView();
      if (state === "pause") text("Paused • P / tap", 240, 133, 14, gold);
      return;
    }
    if (state === "east") {
      drawEast();
      bellButton();
      homeButton();
      campButton();
      return;
    }
    if (state === "runes") return drawGrimoire();
    if (state === "roads") return drawRoads();
    if (state === "street") return drawStreet();
    if (state === "market" || state === "board") return drawServices();
    if (state === "camp") return drawCamp();
    if (state === "home") {
      paintHome();
      campButton();
      return;
    }
    if (state === "sea") {
      drawSea();
      homeButton();
      campButton();
      return;
    }
    if (state === "lock") return drawLock();
    if (state === "mechanism") {
      paintDials();
      return;
    }
    if (state === "forge") {
      paintForge();
      return;
    }
    if (state === "chat") {
      paintChat();
      return;
    }
    if (state === "skills") {
      paintSkills();
      return;
    }
    if (state === "sheet") {
      drawSheet();
      return;
    }
    if (state === "continent") {
      drawContinent();
      emberButton();
      bellButton();
      homeButton();
      campButton();
      return;
    }
    if (state === "letter") {
      rect(0, 0, W, H, ink);
      panel(13, 10, 454, 250);
      text("A LETTER FROM FINN", 240, 34, 15, gold);
      letter(stage);
      text("ENTER / TAP TO RETURN", 240, 242, 10, cyan);
      return;
    }
    if (state === "book") {
      journal();
      return;
    }
    if (state === "encounter" || state === "lastWords") {
      cinematic();
      return;
    }
    if (state === "intro") return drawMemory();
    if (state === "farewell") {
      storyScene();
      return;
    }
    if (state === "title") {
      titleScreen();
      return;
    }
    if (state === "map") {
      drawMap();
      emberButton();
      bellButton();
      homeButton();
      campButton();
      return;
    }
    if (state === "chart") {
      drawChart();
      return;
    }
    scene();
    if (state === "play") {
      voiceCaption();
      if (clock < toastEnd && !speech) {
        panel(105, 206, 270, 21);
        text(toast, 240, 220, 10, gold);
      }
      return;
    }
    rect(0, 0, W, H, "#101330aa");
    panel(74, 67, 332, 136);
    const pause = state === "pause",
      dead = state === "dead";
    text(
      pause
        ? "PAUSED"
        : dead
          ? "WINGS FALLEN"
          : stage === 2
            ? "CROWN RESTORED"
            : "FJORD CLEARED",
      240,
      94,
      19,
      gold,
    );
    text(
      pause
        ? "Arrows • move & climb    Space • jump"
        : dead
          ? "Check the map for your next objective."
          : stars +
            " stars    •    " +
            ("Chests " + finds(chapterIndex()).join("/")),
      240,
      117,
    );
    text(
      pause
        ? "X • combo    ↓ X • dive    C • aim & fire"
        : dead
          ? hasBeacon()
            ? "Beacon lit • keep your finds"
            : "Hold Z to bounce on foes."
          : gifts[stage] + " • " + power[stage],
      240,
      136,
      9,
    );
    text(
      pause
        ? "Z • bounce   M • audio   R • retry   ↑ • map"
        : dead
          ? ""
          : stage === 1 || stage === 2
            ? "Legendary • " +
              goods[stage === 1 ? 6 : 4][0] +
              "   |   Heirlooms " +
              found +
              "/2"
            : "Heirlooms recovered • " + found + "/2",
      240,
      155,
    );
    text(
      pause
        ? "ENTER / TAP TO RESUME"
        : dead
          ? hasBeacon()
            ? "ENTER / TAP FOR BEACON"
            : "ENTER / TAP TO RETRY"
          : "ENTER / TAP FOR MAP",
      240,
      184,
      12,
      cyan,
    );
    if (pause) {
      panel(128, 213, 224, 26);
      text("F1 / TAP • PIP’S FIELD NOTES", 240, 230, 10, gold);
    }
  }

  let last = 0,
    acc = 0;
  function loop(now) {
    acc += Math.min(0.075, (now - last) / 1000);
    last = now;
    while (acc >= STEP) {
      update(STEP);
      tap.clear();
      acc -= STEP;
    }
    draw();
    requestAnimationFrame(loop);
  }
  // Bound simultaneous decodes on memory-constrained devices. Keep the
  // original sheet order even when requests complete out of order.
  function artQueue() {
    const files = [
      "art/starlight.webp",
      "art/knocks.webp",
      "art/hoard.webp",
      "art/valkyrie.webp",
      "art/pip.webp",
      "art/fjord.webp",
      "art/hall.webp",
      "art/ice.webp",
      "art/world.webp",
      "art/wood.webp",
      "art/rival0.webp",
      "art/portrait.webp",
      "art/village.webp",
      "art/cast.webp",
      "art/continent.webp",
      "art/whisper.webp",
      "art/locals.webp",
      "art/rival1.webp",
      "art/gear.webp",
      "art/wardrobe.webp",
      "art/embermap.webp",
      "art/embers.webp",
      "art/anvil.webp",
      "art/brass.webp",
      "art/bell.webp",
      "art/abyss.webp",
      "art/tide.webp",
      "art/spoils.webp",
      "art/homeland.webp",
      "art/hallows.webp",
      "art/quest.webp",
      "art/roads.webp",
      "art/streets.webp",
      "art/highcourt.webp",
      "art/strata.webp",
      "art/landmarks.webp",
      "art/quarters.webp",
      "art/deep-north.webp",
      "art/deep-south.webp",
      "art/works.webp",
      "art/thresholds.webp",
      "art/facades.webp",
      "art/joinery.webp",
      "art/masonry.webp",
      "art/roots.webp",
      "art/materials.webp",
      "art/strikes.webp",
      ...[0, 1, 2, 3].map(i => "art/guardian" + i + ".webp"),
      ...[2, 3, 4].map(i => "art/rival" + i + ".webp"),
      ...Array.from({ length: 9 }, (_, i) => "art/people" + i + ".webp"),
    ];
    artCount = files.length;
    const images = new Array(artCount);
    let next = 0;
    async function worker() {
      while (next < artCount) {
        const i = next++, src = files[i];
        for (let attempt = 0; attempt < 2; attempt++) {
          const img = new Image();
          img.src = attempt ? src + "?retry=1" : src;
          try {
            await img.decode();
            images[i] = img;
            break;
          } catch (error) {
            if (attempt) throw new Error("Unable to decode " + src, { cause: error });
          }
        }
        readyArt++;
        if (src === "art/starlight.webp") cover = images[i];
        if (cover && (readyArt % 6 === 0 || readyArt === artCount || images[i] === cover)) {
          titleScreen();
        }
      }
    }
    return { images, worker };
  }
  const artworkQueue = artQueue();
  Promise.all(Array.from({ length: 4 }, artworkQueue.worker))
    .then(() => {
      [
        cover,
        memories,
        hoardArt,
        hero,
        pipArt,
        sky,
        hall,
        ice,
        world,
        wood,
        wild,
        portrait,
        village,
        faces,
        atlas,
        scapes,
        folk,
        forest,
        icons,
        armourFaces,
        emberMap,
        emberScenery,
        emberItems,
        emberAtlas,
        seaMap,
        seaBG,
        seaAtlas,
        spoils,
        homeland,
        hallows,
        questArt,
        roadArt,
        streetArt,
        courtArt,
        strata,
        landmarks,
        quarters,
        northVaults,
        southVaults,
        works,
        thresholds,
        facades,
        joinery,
        masonry,
        barkArt,
        materials,
        strikes,
        ...guardianArt
      ] = artworkQueue.images;
      // Finale paintings load only when the ledger opens.
      people = guardianArt.splice(7);
      rivalArt = [wild, forest, ...guardianArt.splice(4)];
      icons = cutoutSheet(icons, false);
      emberItems = cutoutSheet(emberItems, true);
      requestAnimationFrame(loop);
    })
    .catch((e) => {
      console.error(e);
      panel(72, 117, 336, 30);
      text("Unable to load artwork. Reload to retry.", 240, 135);
    });
})();
