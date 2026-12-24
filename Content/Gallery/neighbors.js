'use strict';

// Each answer stores a reply for today and a consequence for a later meeting.
const neighborStories = {
  "0": {
    "cafe": "Nia is marking music on a napkin beside her cooling tea.",
    "grocery": "Nia compares two oranges like they are notes in a chord.",
    "fair": "Nia taps the beat of the footsteps on the red carpet.",
    "question": "My class insists the radiator deserves a solo. How do I put that on the program?",
    "options": [
      [
        "Give it a stage name",
        "Nia writes “Clank Sinatra” on her cuff.",
        "Nia shows you the program. Clank Sinatra gets top billing."
      ],
      [
        "Let it improvise",
        "Nia grins. “It’s been rehearsing since October.”",
        "The heat cut out mid-solo. Nia’s class filled in with spoons."
      ]
    ],
    "friend": "Nia hands you a spare key to the music room. The piano bench has a drawer of your opening postcards.",
    "collector": "Nia’s class thinks {title} looks different on Fridays. They’re keeping a chart.",
    "habit": "Taps a spoon to find the room’s tempo"
  },
  "3": {
    "cafe": "Samir is recording the milk steamer, very quietly, for later.",
    "grocery": "Samir holds a melon to his ear and apologizes to it.",
    "fair": "Samir asks whether the crowd has a key signature today.",
    "question": "I need a dragon for a radio play. The milk steamer’s close, but it sounds too polite.",
    "options": [
      [
        "Record Biscuit snoring",
        "Samir slips the microphone under a striped paw.",
        "Samir plays back the dragon. Right at the end, it purrs."
      ],
      [
        "Try the subway brakes",
        "He scribbles “F train, front car” on his hand.",
        "The dragon sounds terrifying. In the distance, someone asks if this train goes to Queens."
      ]
    ],
    "friend": "Samir has recorded your gallery door in every kind of weather. He lets you pick the sound of spring.",
    "collector": "Samir hung {title} opposite the recording booth. It makes nervous actors ask questions.",
    "habit": "Records the sounds nobody thinks to keep"
  },
  "5": {
    "cafe": "Lenny saves the corner chair and still knows the barista’s first job.",
    "grocery": "Lenny studies the paper bags as if they might need a new typeface.",
    "fair": "Lenny checks the booth corners for square before he says hello.",
    "question": "A squirrel stole my last handbill. It says “GRAND OPEING.” Worth a reprint?",
    "options": [
      [
        "Keep the typo",
        "Lenny takes out his pencil. “A limited editon.”",
        "You get copy number two of GRAND OPEING. The squirrel has number one."
      ],
      [
        "Send the squirrel an N",
        "He folds a tiny envelope. “First-class, naturally.”",
        "Lenny points up. A paper N is wedged in the crook of the sycamore."
      ]
    ],
    "friend": "Lenny finds the first flyer he printed at your address. He gives it to you, ink stains and all.",
    "collector": "Lenny set {title} above his press. There’s a clean rectangle in the ink dust beneath it.",
    "habit": "Folds every receipt into a tiny book"
  },
  "7": {
    "cafe": "Teo pours a leaf into the foam, then gives it six tiny legs.",
    "grocery": "Teo holds an empty cereal box at arm’s length like a picture frame.",
    "fair": "Teo arrives early and asks if looking counts as a plan.",
    "question": "I’ve taped five paper frames to my wall. The landlord thinks it’s a show. Do I invite him?",
    "options": [
      [
        "Give him a guided tour",
        "Teo practices. “And here we see the good patch of plaster.”",
        "The landlord took the tour. He promised to fix the crack in frame three."
      ],
      [
        "Charge a button at the door",
        "Teo counts the buttons on his apron. “I can make change.”",
        "Teo tips a handful of buttons into your palm. Your share of the door."
      ]
    ],
    "friend": "Teo shows you his first sketchbook. All five pages are drawings of your gallery from the coffee counter.",
    "collector": "Teo took down four paper frames. The fifth still borders {title}.",
    "habit": "Tapes paper frames to blank walls"
  },
  "8": {
    "cafe": "Ava photographs the window reflection before ordering anything.",
    "grocery": "Ava chooses the bruised fruit because it has better color.",
    "fair": "Ava has a camera full of pictures of people looking at pictures.",
    "question": "I’m photographing a puddle for a poster. A pigeon keeps wandering into the shot. Any ideas?",
    "options": [
      [
        "Hire the pigeon",
        "Ava offers one sesame crumb for worldwide rights.",
        "Ava unrolls the poster. The pigeon has a tiny credit line."
      ],
      [
        "Turn the camera upside down",
        "She kneels by the curb. “Oh. A whole second city.”",
        "Ava made a city out of reflections. Your gallery floats above a cloud."
      ]
    ],
    "friend": "Ava slips you a contact sheet of Orchard Street on your opening day. She was there before you unlocked the door.",
    "collector": "Ava moved {title} three times so it would turn up in the reflection on her desk.",
    "habit": "Collects reflections in other people’s windows"
  },
  "11": {
    "cafe": "Ravi warms his hands on a cup and watches the room’s vibrations.",
    "grocery": "Ravi tests the shopping cart wheel like a tiny instrument.",
    "fair": "Ravi finds the quietest corner and offers you half of it.",
    "question": "I built a bass shaker for my sister. Now the upstairs neighbor’s spoons dance. What do I do?",
    "options": [
      [
        "Invite the spoons downstairs",
        "Ravi sets another place at the table, just in case.",
        "Ravi’s neighbor brought a cutlery tray. His sister picked the dessert spoons."
      ],
      [
        "Put it on tennis balls",
        "He pulls a ball from his bag. “My dog is going to have questions.”",
        "The upstairs spoons are still. The dog keeps staring under the floorboards."
      ]
    ],
    "friend": "Ravi saves you a place on the listening bench he built for his sister. You can feel a passing truck in your heels.",
    "collector": "Ravi and his sister chose the wall for {title} by sitting in every chair in the room.",
    "habit": "Feels bass through tabletops"
  },
  "12": {
    "cafe": "Darius drinks his coffee in three gulps before practice.",
    "grocery": "Darius carries a basket for an elderly neighbor without being asked.",
    "fair": "Darius points at the strongest print and asks who will argue with it.",
    "question": "The kids want a squirrel on our boxing jackets. I’m worried it’ll look too friendly.",
    "options": [
      [
        "Give it a black eye",
        "Darius sketches a fierce little acorn bandage.",
        "The team voted for the bandage. Their squirrel is winning on points."
      ],
      [
        "Give it enormous gloves",
        "Darius holds two fists up to his ears. “About this big?”",
        "Darius brings a team patch. The gloves take up most of it."
      ]
    ],
    "friend": "Darius saves a spot for you on the gym wall. The kids drew your portrait from memory. You have three elbows.",
    "collector": "Darius put {title} by the water cooler. Even the fastest kids stay for a second look.",
    "habit": "Counts steps between every doorway"
  },
  "15": {
    "cafe": "Teresa warms her hands around tea and watches the street wake up.",
    "grocery": "Teresa chooses the peaches by smell and gives one to a child in line.",
    "fair": "Teresa brings a postcard of the old shoreline and finds its matching blue.",
    "question": "My grandson wants a postcard from the old neighborhood. His apartment is two blocks away.",
    "options": [
      [
        "Mail it the long way",
        "Teresa addresses it to his aunt in Milwaukee first.",
        "The postcard came back by way of Milwaukee and Buffalo. A cousin added a tiny lake."
      ],
      [
        "Deliver it by paper airplane",
        "Teresa creases a very precise wing. “I was good at this.”",
        "The postcard landed in a geranium. Her grandson is taking flying lessons from her."
      ]
    ],
    "friend": "Teresa saves a photograph of Orchard Street for you. The little girl with the bicycle is her.",
    "collector": "Teresa’s grandson calls to describe where the morning sun lands on {title}.",
    "habit": "Carries postcards in every coat pocket"
  },
  "24": {
    "cafe": "Mara writes overheard weather reports on her coffee sleeve.",
    "grocery": "Mara buys one pear and asks what story it would tell.",
    "fair": "Mara arrives with a notebook full of questions for strangers.",
    "question": "I’ve got ninety seconds of dead air on the radio tonight. What does Orchard Street sound like?",
    "options": [
      [
        "The gallery doorbell",
        "Mara holds out her recorder. “Will you let me in twice?”",
        "Mara opens her show with your doorbell. Three listeners got up to answer it."
      ],
      [
        "Biscuit demanding breakfast",
        "Mara pencils in a guest interview with the shop cat.",
        "Biscuit meowed once and walked off. Mara calls it her finest interview."
      ]
    ],
    "friend": "Mara gives you one earbud. On tape, a dozen neighbors are trying to remember the first work they saw at your gallery.",
    "collector": "Mara described {title} on air. Someone called in to ask if it came in a radio size.",
    "habit": "Writes questions on coffee sleeves"
  },
  "25": {
    "cafe": "Owen folds sugar packets into little stage curtains.",
    "grocery": "Owen rehearses a grocery list as though it has an audience.",
    "fair": "Owen bows to the nearest sculpture and waits for it to bow back.",
    "question": "The theater’s lost and found has one left glove and a glass eye. Who gets the lead?",
    "options": [
      [
        "The glove, obviously",
        "Owen bows with one hand. “An understudy at last.”",
        "The glove got a standing ovation. Owen says it waved for five minutes."
      ],
      [
        "The eye has stage presence",
        "Owen nods. “It never breaks character.”",
        "The glass eye sold out two matinees. Owen saved you a seat in the front row."
      ]
    ],
    "friend": "Owen offers you a key to the costume cupboard. He’s saved the velvet offcuts for your next opening.",
    "collector": "Owen hung {title} at coat check. People keep leaving their scarves for a second look.",
    "habit": "Turns errands into rehearsals"
  },
  "26": {
    "cafe": "Suki holds a fan of paint chips up to the lamps.",
    "grocery": "Suki lines up jars by color, then laughs at herself and buys three.",
    "fair": "Suki greets each maker before she looks at the price tags.",
    "question": "I need a name for the exact yellow of the light in Half Moon at closing time.",
    "options": [
      [
        "Last cup of sunshine",
        "Suki writes it on a paint chip and slips it into her sleeve.",
        "Suki brings a swatch of Last Cup of Sunshine. There’s a coffee ring on the back."
      ],
      [
        "Butter after dark",
        "She laughs so hard her color fan snaps shut.",
        "The diner on the corner ordered three gallons of Butter After Dark."
      ]
    ],
    "friend": "Suki mixes a green just for your gallery door. She’s named it after the first day you met.",
    "collector": "Suki matched a strip of paint to the smallest fleck in {title}. Now it runs around her whole kitchen.",
    "habit": "Arranges colors before making decisions"
  },
  "27": {
    "cafe": "Cal draws tiny houses in the foam of his cappuccino.",
    "grocery": "Cal compares two bunches of bananas like a pair of chandeliers.",
    "fair": "Cal brings his niece and lets her choose the first picture.",
    "question": "The laundry room keeps eating socks. My niece thinks we should open a museum.",
    "options": [
      [
        "Give each sock a label",
        "Cal measures his shirt pocket for a stack of tiny labels.",
        "Cal hands you a catalogue. “Tube Sock, circa Tuesday” is the cover piece."
      ],
      [
        "Hold a reunion night",
        "Cal pins a notice to the nearest corkboard. “Singles welcome.”",
        "Three pairs reunited. Cal’s niece reports one promising friendship between mittens."
      ]
    ],
    "friend": "Cal has made you a folding chair out of old gallery floorboards. It still has the red paint on one leg.",
    "collector": "Cal’s tenants take turns choosing where to hang {title}. This week the third floor won.",
    "habit": "Carries one extra folding chair"
  }
};

const newNeighbors = [
  {
    "ask": "What would your listeners ask?",
    "person": {
      "name": "Mara Quill",
      "job": "Radio essayist",
      "trait": "Inquisitive",
      "cap": 4200,
      "likes": [
        0,
        1,
        3
      ],
      "style": 1,
      "intro": "The rain gave everyone a better opening line.",
      "clue": "I need the piece that leaves a question after the room goes quiet.",
      "buy": "That one keeps talking after I leave. I’ll take it.",
      "leave": "You answered before I finished asking. I’m going.",
      "bio": "She is recording a neighborhood series about the places that teach people how to stay curious."
    },
    "voice": {
      "art": "One lit window on a dark block. I always want to know who’s still up.",
      "pace": "How was it made? Give me the details so I can tell it right."
    }
  },
  {
    "ask": "When do you know it’s the one?",
    "person": {
      "name": "Owen Bell",
      "job": "Theater usher",
      "trait": "Playful",
      "cap": 3600,
      "likes": [
        1,
        2,
        3
      ],
      "style": 0,
      "intro": "I saw the queue from half a block away and called it an audience.",
      "clue": "Show me the work with the best entrance and the strangest exit.",
      "buy": "That has timing. Put my name on it.",
      "leave": "The scene is over and I missed the point.",
      "bio": "He is saving for a work to hang above the theater coat check where every night starts with a small performance."
    },
    "voice": {
      "art": "I love cut paper. Two scraps of a timetable and suddenly you’ve got a whole set.",
      "pace": "I stay when the crowd clears. Give me a minute with it."
    }
  },
  {
    "ask": "How do you choose a color?",
    "person": {
      "name": "Suki Adeyemi",
      "job": "Color consultant",
      "trait": "Impulsive",
      "cap": 5100,
      "likes": [
        0,
        2,
        3
      ],
      "style": 2,
      "intro": "The blue in that corner is doing more work than the ceiling.",
      "clue": "I want the color that changes when someone walks past it.",
      "buy": "It moves without moving. That is the one.",
      "leave": "You made color sound like paperwork.",
      "bio": "She helps small restaurants find their own palette and wants one work for the studio where she mixes samples."
    },
    "voice": {
      "art": "A kitchen table with a bowl of oranges. All those yellows trying to get along.",
      "pace": "Pick one and make me commit, or we’ll be here until Tuesday."
    }
  },
  {
    "ask": "Where would you put a picture?",
    "person": {
      "name": "Cal Reyes",
      "job": "Building superintendent",
      "trait": "Practical",
      "cap": 3600,
      "likes": [
        0,
        1,
        2,
        15
      ],
      "style": 0,
      "intro": "I fixed the lobby buzzer before I came in. You are welcome.",
      "clue": "Point to the work that can survive a hallway full of people.",
      "buy": "That one has good bones. I’ll make a place for it.",
      "leave": "Pretty is not enough for my building.",
      "bio": "He is choosing a work for a tenants’ common room where the folding chairs are always in use."
    },
    "voice": {
      "art": "I’d like to see our windows the way they look from across the street.",
      "pace": "The lobby. Mind if I stand here a bit and picture it there?"
    }
  }
];
