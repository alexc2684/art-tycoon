'use strict';
// Each branch keeps the player's answer, immediate reply, follow-up pair and later callback together.
const neighborStories = {
  "0": {
    "question": "My class insists the radiator deserves a solo. How do I put that on the program?",
    "options": [
      [
        "Give it a stage name.",
        "How do you feel about Clank Sinatra?",
        "Top billing.",
        "Right above the fourth-grade recorders. They’ll be furious.",
        "Clank Sinatra got a standing ovation. The custodian came up for the bow."
      ],
      [
        "Let it improvise.",
        "It’s been rehearsing since October.",
        "What if the heat cuts out?",
        "I’ve got twenty kids with spoons. We’ll manage.",
        "The heat cut out mid-solo. You should’ve heard those spoons."
      ]
    ],
    "artAsk": "What would go above the piano?",
    "friend": "My students drew your gallery from memory. Apparently you have a moat.",
    "collector": "The class thinks {title} looks different on Fridays. We’re keeping a chart.",
    "habit": "Taps a spoon to find the room’s tempo"
  },
  "3": {
    "question": "I need a dragon for a radio play. The milk steamer sounds too polite.",
    "options": [
      [
        "Record Biscuit snoring.",
        "Can you get a dragon to sleep on cue?",
        "Put the recorder in a shoebox.",
        "Biscuit can’t resist an empty shoebox. Give me ten minutes.",
        "We kept the purr at the end. Turns out the dragon likes having its ears scratched."
      ],
      [
        "Try the subway brakes.",
        "That squeal on the bend before Delancey?",
        "Exactly. From the front car.",
        "I’ll get on one stop early and hold the mic down by the floor.",
        "The dragon sounds terrifying. In the distance, someone asks if this train goes to Queens."
      ]
    ],
    "artAsk": "What kind of picture would you put in the studio?",
    "friend": "I recorded your doorbell in the rain. Want to hear it slowed down?",
    "collector": "I put {title} opposite the booth. Nervous actors always ask about it.",
    "habit": "Records the sounds nobody thinks to keep"
  },
  "5": {
    "question": "A squirrel stole my last handbill. It says “GRAND OPEING.” Worth a reprint?",
    "options": [
      [
        "Keep the typo.",
        "A limited editon.",
        "You missed another letter.",
        "Good. You’re hired. Proofreaders start at eight.",
        "I saved you copy number two of GRAND OPEING. The squirrel has number one."
      ],
      [
        "Send the squirrel an N.",
        "Where do I address the envelope?",
        "Third branch up, by the fire escape.",
        "Excellent. The mail carrier knows that tree.",
        "Look up. See that paper N tucked into the nest?"
      ]
    ],
    "artAsk": "What would you keep from the old print shop?",
    "friend": "I found the first flyer I printed at your address. It’s yours if you want it.",
    "collector": "I put {title} over the press. It’s the one place I can’t get ink on it.",
    "habit": "Folds every receipt into a tiny book"
  },
  "7": {
    "question": "I’ve taped five paper frames to my wall. The landlord thinks it’s a show. Do I invite him?",
    "options": [
      [
        "Give him a guided tour.",
        "And here we see the good patch of plaster.",
        "What’s in the next frame?",
        "A crack I’ve been asking him to fix since June.",
        "The tour worked. He’s coming Tuesday to fix the crack in frame three."
      ],
      [
        "Charge a button at the door.",
        "What if he only has a zipper?",
        "That’s a season pass.",
        "I’ll put him on the guest list through December.",
        "I made six buttons and a zipper. You get first pick of the buttons."
      ]
    ],
    "artAsk": "What do you picture inside those frames?",
    "friend": "You know those paper frames? My friends have started leaving little drawings in them.",
    "collector": "I took down four of the paper frames. The fifth still goes around {title}.",
    "habit": "Tapes paper frames to blank walls"
  },
  "8": {
    "question": "I’m photographing a puddle for a poster. A pigeon keeps getting in the shot.",
    "options": [
      [
        "Hire the pigeon.",
        "What’s the going rate for a pigeon?",
        "Half a bagel and a photo credit.",
        "I’ll put “Bird by Bird” in the corner.",
        "The poster’s up. My client wants the same pigeon for the winter campaign."
      ],
      [
        "Turn the camera upside down.",
        "Oh. A whole second city.",
        "Where’s the pigeon now?",
        "Walking across the sky like it owns the place.",
        "I printed it upside down. Your gallery floats above a cloud."
      ]
    ],
    "artAsk": "What would you put on your studio wall?",
    "friend": "I found some shots of your first opening. Want the one where everyone’s laughing?",
    "collector": "I moved {title} three times. Now I can see it reflected in my desk.",
    "habit": "Collects reflections in other people’s windows"
  },
  "11": {
    "question": "I built a bass shaker for my sister. Now the upstairs neighbor’s spoons dance.",
    "options": [
      [
        "Invite the spoons downstairs.",
        "I’ll set another place. How many are coming?",
        "Just the teaspoons.",
        "Good. The soup spoons always bring friends.",
        "Our neighbor brought the whole cutlery tray. My sister picked the dessert spoons."
      ],
      [
        "Put it on tennis balls.",
        "My dog’s going to have questions.",
        "Save one for the dog.",
        "Make that two. He likes to carry one in each cheek.",
        "The spoons stopped dancing. The dog still checks under the floorboards."
      ]
    ],
    "artAsk": "What would fit in the listening room?",
    "friend": "My sister saved you the good spot on the bench. You can feel the trucks pass in your heels.",
    "collector": "We tried every seat in the room before we picked a wall for {title}.",
    "habit": "Feels bass through tabletops"
  },
  "12": {
    "question": "The kids want a squirrel on our boxing jackets. How do I make it look tough?",
    "options": [
      [
        "Give it a black eye.",
        "Can it still be the champ?",
        "It won on points.",
        "I’ll give it a tiny belt and an ice pack.",
        "The kids voted for the ice pack. Now they all want one shaped like an acorn."
      ],
      [
        "Give it enormous gloves.",
        "How big are we talking?",
        "Big enough to hide behind.",
        "Two gloves and a tail. Saves me drawing the face.",
        "Our patches came in. You can just see the tail sticking out between the gloves."
      ]
    ],
    "artAsk": "What would the kids like on the gym wall?",
    "friend": "The kids drew your portrait from memory. You’ve got three elbows and excellent form.",
    "collector": "I put {title} by the water cooler. Even the fastest kids stop for a second look.",
    "habit": "Counts steps between every doorway"
  },
  "15": {
    "question": "My grandson wants a postcard from the old neighborhood. He lives two blocks away.",
    "options": [
      [
        "Mail it the long way.",
        "My sister lives in Milwaukee. Is that far enough?",
        "Have her add a picture of the lake.",
        "She draws a very convincing duck, too.",
        "It came back by way of Milwaukee and Buffalo. My grandson is tracing the route."
      ],
      [
        "Fold it into a paper airplane.",
        "I used to be good at those. Where should I aim?",
        "The flower box.",
        "The geraniums should cushion the landing.",
        "Right in the geraniums. He wants flying lessons on Saturday."
      ]
    ],
    "artAsk": "What view would you give him for his apartment?",
    "friend": "I found a photograph of Orchard Street for you. That’s me with the bicycle.",
    "collector": "My grandson called to tell me where the morning sun lands on {title}.",
    "habit": "Carries postcards in every coat pocket"
  },
  "24": {
    "question": "I’ve got ninety seconds to fill on the radio tonight. What does Orchard Street sound like?",
    "options": [
      [
        "The gallery doorbell.",
        "Will you let me in twice? I want a good clean take.",
        "Come by before we open.",
        "Perfect. Just me, the bell, and whoever’s sweeping the sidewalk.",
        "I opened the show with your doorbell. Three listeners got up to answer it."
      ],
      [
        "Biscuit demanding breakfast.",
        "I’ve never interviewed a cat. What’s my first question?",
        "Wet food or dry?",
        "Finally, a guest with a firm opinion.",
        "Biscuit meowed once and walked off. Best interview I’ve done in years."
      ]
    ],
    "artAsk": "What picture would you describe on air?",
    "friend": "I asked twelve neighbors what they remember about your first show. Want to hear the tape?",
    "collector": "I described {title} on air. A listener called in to ask if it came in a radio size.",
    "habit": "Writes questions on coffee sleeves"
  },
  "25": {
    "question": "The theater lost and found has one left glove and a glass eye. Who gets the lead?",
    "options": [
      [
        "The glove, obviously.",
        "A left glove in its first leading role. Who plays the right hand?",
        "I’ll audition.",
        "Hold out your hand. Perfect. Can you do Thursdays?",
        "We sold out Thursday. People kept asking if the glove was signing autographs."
      ],
      [
        "The eye has stage presence.",
        "It never breaks character. I’m a little worried about the love scene.",
        "Can it wink?",
        "Only if somebody works the curtain.",
        "We tried your wink. The curtain came down, and the entire front row winked back."
      ]
    ],
    "artAsk": "What would you hang in the theater?",
    "friend": "I saved you a seat by the aisle. You can see the whole stage from there.",
    "collector": "I hung {title} by the coat check. People keep leaving their scarves there for a second look.",
    "habit": "Turns errands into rehearsals"
  },
  "26": {
    "question": "I need a name for the exact yellow of the light in Half Moon at closing time.",
    "options": [
      [
        "Last cup of sunshine.",
        "I can almost see it on a paint chip.",
        "What goes on the back?",
        "A coffee ring. For authenticity.",
        "I brought you a swatch of Last Cup of Sunshine. Don’t mind the coffee ring."
      ],
      [
        "Butter after dark.",
        "I’m stealing that. Where would you use it?",
        "The diner on the corner.",
        "I know the owner. She’s been looking for a yellow for months.",
        "The diner ordered three gallons of Butter After Dark. You get a free pancake."
      ]
    ],
    "artAsk": "What would you hang beside your color samples?",
    "friend": "I mixed a green for your gallery door. Want to try a little on the frame?",
    "collector": "I matched the smallest fleck of color in {title}. Now it runs around my whole kitchen.",
    "habit": "Arranges colors before making decisions"
  },
  "27": {
    "question": "The laundry room keeps eating socks. My niece thinks we should open a museum.",
    "options": [
      [
        "Give each sock a label.",
        "What do we call this one?",
        "Tube Sock, circa Tuesday.",
        "I’ll print that on a little brass plaque.",
        "My niece put Tube Sock, circa Tuesday on the cover of the catalogue."
      ],
      [
        "Hold a reunion night.",
        "What goes on the invitation?",
        "Singles welcome.",
        "I’ll tape it to the dryer. Nobody reads the bulletin board.",
        "Three pairs reunited. My niece reports a promising friendship between mittens."
      ]
    ],
    "artAsk": "What would look good in the lobby?",
    "friend": "I made you a folding chair out of the old floorboards. Still a bit of red paint on one leg.",
    "collector": "The tenants take turns choosing where to hang {title}. This week the third floor won.",
    "habit": "Carries one extra folding chair"
  }
};

const newNeighbors = [
  {
    "ask": "What do your listeners want to know?",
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
      "intro": "I’m looking for something to hang opposite the microphone.",
      "clue": "I need the piece that leaves a question after the room goes quiet.",
      "buy": "That one keeps talking after I leave. I’ll take it.",
      "leave": "You answered before I finished asking. I’m going.",
      "bio": "She is recording a neighborhood series about the places that teach people how to stay curious."
    },
    "voice": {
      "art": "One lit window on a dark block. I always want to know who’s still up.",
      "pace": "How it was made. Give me the details so I can tell it right."
    },
    "interview": [
      "What would make you stop on the way home?",
      "How much can you spend on the studio?",
      "About four thousand. A little more if the next episode sells."
    ]
  },
  {
    "ask": "Would you like me to show you around?",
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
      "intro": "I’m choosing a picture for the coat check. People spend half the evening in that line.",
      "clue": "Show me the work with the best entrance and the strangest exit.",
      "buy": "That has timing. Put my name on it.",
      "leave": "The scene is over and I missed the point.",
      "bio": "He is saving for a work to hang above the theater coat check where every night starts with a small performance."
    },
    "voice": {
      "art": "A collage of old ticket stubs. Something to look at while you wait for your coat.",
      "pace": "Thanks, but I like to take a lap on my own once the crowd clears."
    },
    "interview": [
      "What belongs by the coat check?",
      "What’s the theater budget?",
      "I can go a little past three thousand. Four would mean selling the seats."
    ]
  },
  {
    "ask": "How do you narrow it down?",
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
      "intro": "I spend all day picking colors for other people. Today I’m stuck on my own studio.",
      "clue": "I want the color that changes when someone walks past it.",
      "buy": "It moves without moving. That is the one.",
      "leave": "You made color sound like paperwork.",
      "bio": "She helps small restaurants find their own palette and wants one work for the studio where she mixes samples."
    },
    "voice": {
      "art": "The yellows in a bowl of oranges. Put them next to each other and they’re all different.",
      "pace": "Give me your strongest pick. I’ll be here until Tuesday if you let me deliberate."
    },
    "interview": [
      "What colors do you come back to?",
      "What’s the budget for the studio?",
      "Around five thousand. I’ve still got to buy paint."
    ]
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
      "intro": "We’ve finally got the lobby painted. It could use a picture.",
      "clue": "Point to the work that can survive a hallway full of people.",
      "buy": "That one has good bones. I’ll make a place for it.",
      "leave": "Pretty is not enough for my building.",
      "bio": "He is choosing a work for a tenants’ common room where the folding chairs are always in use."
    },
    "voice": {
      "art": "Our windows, seen from across the street. I’d know that row of lights anywhere.",
      "pace": "The lobby. Mind if I stand here a bit and picture it there?"
    },
    "interview": [
      "What view would the tenants recognize?",
      "How much did the tenants raise?",
      "A little over three thousand. We’re saving the rest for a frame."
    ]
  }
];
