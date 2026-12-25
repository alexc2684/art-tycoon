'use strict';
// Each branch keeps the player's answer, immediate reply, follow-up pair and later callback together.
const neighborStories = {
  "0": {
    "question": "My class insists the radiator deserves a solo. How should I put that on the program?",
    "options": [
      [
        "Give it a stage name.",
        "How do you feel about Clank Sinatra?",
        "Top billing.",
        "Right above the fourth-grade recorders. They will be furious.",
        "Clank Sinatra got a standing ovation. The custodian came up for the bow."
      ],
      [
        "Let it improvise.",
        "It has been rehearsing since October.",
        "What if the heat cuts out?",
        "I have twenty kids with spoons. We will manage.",
        "The heat cut out in the middle of the solo. You should have heard those spoons."
      ]
    ],
    "artAsk": "What would go above the piano?",
    "friend": "My students drew your gallery from memory. Apparently you have a moat.",
    "collector": "The class thinks {title} looks different on Fridays. We’re keeping a chart.",
    "habit": "Taps a spoon to find the room’s tempo"
  },
  "3": {
    "question": "I need a dragon sound for a radio play. The milk steamer is too polite.",
    "options": [
      [
        "Record Biscuit snoring.",
        "Can you get a cat to sleep on cue?",
        "Put the recorder in a shoebox.",
        "Biscuit cannot resist a shoebox. Give me ten minutes.",
        "We kept the purr at the end. It turns out the dragon likes having its ears scratched."
      ],
      [
        "Try the subway brakes.",
        "The squeal on the bend before Delancey?",
        "Exactly. From the front car.",
        "I will get on one stop early and hold the microphone near the floor.",
        "The dragon sounds terrifying. In the background, someone asks whether this train goes to Queens."
      ]
    ],
    "artAsk": "What kind of picture would you put in the studio?",
    "friend": "I recorded your doorbell in the rain. Want to hear it slowed down?",
    "collector": "I put {title} opposite the booth. Nervous actors always ask about it.",
    "habit": "Records the sounds nobody thinks to keep"
  },
  "5": {
    "question": "A squirrel stole my last handbill. It says “GRAND OPEING.” Should I make another one?",
    "options": [
      [
        "Keep the typo.",
        "Then the squirrel can be our proofreader. It found the mistake first.",
        "I hope it accepts payment in acorns.",
        "It does. I am paying it one acorn at a time.",
        "The squirrel brought the handbill back. There’s an acorn where the N should be."
      ],
      [
        "Send the squirrel an N.",
        "Where should I address the envelope?",
        "Third branch up, by the fire escape.",
        "Excellent. The mail carrier knows that tree.",
        "I left the paper N at the base of the tree. The squirrel can take it from there."
      ]
    ],
    "artAsk": "If you ran an old print shop, what would you keep?",
    "friend": "I found the first flyer I printed at your address. It’s yours if you want it.",
    "collector": "I put {title} in a glazed frame above the press. It is safe from ink there.",
    "habit": "Folds every receipt into a tiny book"
  },
  "7": {
    "question": "I have taped five paper frames to my wall. The landlord thinks it is a show. Should I invite him?",
    "options": [
      [
        "Give him a guided tour.",
        "And here we see the best patch of plaster.",
        "What’s in the next frame?",
        "A crack I have been asking him to fix since June.",
        "The tour worked. He is coming Tuesday to fix the crack in frame three."
      ],
      [
        "Ask for a button at the door.",
        "What if he only has a zipper?",
        "Then call it a season pass.",
        "I will put him on the guest list through December.",
        "I collected six buttons and one zipper this week. You get first pick of the buttons."
      ]
    ],
    "artAsk": "What do you picture inside those frames?",
    "friend": "You know those paper frames? My friends have started leaving little drawings in them.",
    "collector": "I took down four of the paper frames. The fifth one is still around {title}.",
    "habit": "Tapes paper frames to blank walls"
  },
  "8": {
    "question": "I am photographing a puddle for a poster, but a pigeon keeps getting in the shot.",
    "options": [
      [
        "Hire the pigeon.",
        "What is the going rate for a pigeon?",
        "Half a bagel and a photo credit.",
        "I will put “Bird by Bird” in the corner.",
        "The poster is up. My client wants the same pigeon for the winter campaign."
      ],
      [
        "Turn the camera upside down.",
        "Oh. A whole second city.",
        "Where’s the pigeon now?",
        "It is walking across the sky like it owns the place.",
        "I printed it upside down. Your gallery now floats above a cloud."
      ]
    ],
    "artAsk": "What would you put on your studio wall?",
    "friend": "I caught your gallery reflected in a puddle. Want a print?",
    "collector": "I moved {title} three times. Now I can see it reflected in my polished glass desk.",
    "habit": "Collects reflections in other people’s windows"
  },
  "11": {
    "question": "I built a bass shaker for my sister. Now the upstairs neighbor’s spoons are dancing.",
    "options": [
      [
        "Invite the spoons downstairs.",
        "I will set another place. How many are coming?",
        "Just the teaspoons.",
        "Good. The soup spoons always bring friends.",
        "Our neighbor brought the whole cutlery tray. The soup spoons brought friends, just as promised."
      ],
      [
        "Put it on tennis balls.",
        "My dog’s going to have questions.",
        "Save one for the dog.",
        "Make that two. He likes to carry one on each side of his mouth.",
        "The spoons stopped dancing. The dog still checks under the bass shaker for tennis balls."
      ]
    ],
    "artAsk": "What would fit in the listening room?",
    "friend": "My sister saved you the best spot on the bench. You can feel the trains pass through your heels.",
    "collector": "We tried every seat in the room before we picked a wall for {title}.",
    "habit": "Feels bass through tabletops"
  },
  "12": {
    "question": "The kids want a squirrel on our boxing jackets. How can I make it look tough?",
    "options": [
      [
        "Give it a black eye.",
        "Can it still be the champ?",
        "It won on points.",
        "I will give it a tiny belt and an ice pack.",
        "The kids voted for the ice pack. Now they all want one shaped like an acorn."
      ],
      [
        "Give it enormous gloves.",
        "How big are we talking?",
        "Big enough for the squirrel to hide behind.",
        "Two gloves and a tail. That saves me from drawing the face.",
        "Our patches came in. You can just see the tail sticking out between the gloves."
      ]
    ],
    "artAsk": "What would the kids like on the gym wall?",
    "friend": "The kids drew your portrait from memory. You’ve got three elbows and excellent form.",
    "collector": "I put {title} by the water cooler. Even the fastest kids stop for a second look.",
    "habit": "Counts steps between every doorway"
  },
  "15": {
    "question": "My grandson wants a postcard from the old neighborhood, even though he lives two blocks away.",
    "options": [
      [
        "Mail it the long way.",
        "My sister lives in Milwaukee. Would that be far enough?",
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
    "question": "I have ninety seconds to fill on the radio tonight. What does Orchard Street sound like?",
    "options": [
      [
        "The gallery doorbell.",
        "Will you let me ring it twice? I want a clean recording.",
        "Come by before we open.",
        "Perfect. Just me, the bell, and whoever is sweeping the sidewalk.",
        "I opened the show with your doorbell. Three listeners got up to answer it."
      ],
      [
        "Biscuit demanding breakfast.",
        "I have never interviewed a cat. What is my first question?",
        "Wet food or dry?",
        "Finally, a guest with a firm opinion.",
        "Biscuit meowed once and walked off. It was the best interview I have done in years."
      ]
    ],
    "artAsk": "What picture would you describe on air?",
    "friend": "I asked twelve neighbors what they remember about your gallery. Want to hear the tape?",
    "collector": "I described {title} on air. A listener called to ask whether it would fit beside a radio.",
    "habit": "Writes questions on coffee sleeves"
  },
  "25": {
    "question": "The theater lost and found has one left glove and a glass eye. Which one should get the lead?",
    "options": [
      [
        "The glove, obviously.",
        "A left glove in its first leading role. Who will play the right hand?",
        "I’ll audition.",
        "Hold out your hand. Perfect. Can you perform on Thursdays?",
        "Thursday sold out. People kept asking whether the glove would sign autographs."
      ],
      [
        "The eye has stage presence.",
        "It never breaks character. I am a little worried about the love scene.",
        "Can it wink?",
        "Only if someone works the curtain.",
        "We tried your wink. The curtain came down, and the entire front row winked back."
      ]
    ],
    "artAsk": "What would you hang in the theater?",
    "friend": "I saved you a seat by the aisle. You can see the whole stage from there.",
    "collector": "I hung {title} by the coat check. People pause to look at it while they collect their scarves.",
    "habit": "Turns errands into rehearsals"
  },
  "26": {
    "question": "I need a name for the exact yellow of the light in Half Moon at closing time.",
    "options": [
      [
        "Last cup of sunshine.",
        "I can almost see it on a paint chip.",
        "What goes on the back?",
        "A coffee ring, for authenticity.",
        "I brought you a swatch of Last Cup of Sunshine. Ignore the coffee ring."
      ],
      [
        "Butter after dark.",
        "I am stealing that name. Where would you use it?",
        "The diner on the corner.",
        "I know the owner. She has been looking for a yellow for months.",
        "The diner ordered three gallons of Butter After Dark. You get a free pancake."
      ]
    ],
    "artAsk": "What would you hang beside your color samples?",
    "friend": "I mixed a green for your gallery door. Want to try a little on the frame?",
    "collector": "I matched the smallest fleck of color in {title}. Now that color runs around my whole kitchen.",
    "habit": "Arranges colors before making decisions"
  },
  "27": {
    "question": "The laundry room keeps eating socks. My niece thinks we should open a museum.",
    "options": [
      [
        "Give each sock a label.",
        "What do we call this one?",
        "Tube Sock, circa Tuesday.",
        "I will print that on a small brass plaque.",
        "My niece put “Tube Sock, circa Tuesday” on the exhibit sign."
      ],
      [
        "Hold a reunion night.",
        "What goes on the invitation?",
        "Singles welcome.",
        "I will tape it to the dryer. Nobody reads the bulletin board.",
        "Three pairs reunited. My niece reports a promising friendship between mittens."
      ]
    ],
    "artAsk": "What would look good in the lobby?",
    "friend": "I made you a folding chair out of the old floorboards. Still a bit of red paint on one leg.",
    "collector": "The tenants vote on where to hang {title}. This week, the third floor won.",
    "habit": "Carries one extra folding chair"
  }
};

const newNeighbors = [
  {
    "ask": "Would you like to hear how the artist made it?",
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
      "clue": "I want a piece that leaves me with a question after the room goes quiet.",
      "buy": "That one will keep me thinking after I leave. I’ll take it.",
      "leave": "I still have more questions, so I am going to keep looking.",
      "bio": "She is recording a neighborhood series about the places that teach people how to stay curious."
    },
    "voice": {
      "art": "A single lit window on a dark block. I always wonder who is still awake.",
      "pace": "Yes, please. I’d like to be able to explain the process to my listeners."
    },
    "interview": [
      "What would make you stop on the way home?",
      "What is your art budget for the studio?",
      "I have a modest budget for the piece, with a little room to stretch if the next episode sells."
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
      "intro": "I’m choosing a picture for the coat check. People spend half the evening waiting there.",
      "clue": "Show me the work with the best entrance and the most surprising exit.",
      "buy": "That has timing. Put my name on it.",
      "leave": "The scene is over, and I still missed the point.",
      "bio": "He is saving for a work to hang above the theater coat check where every night starts with a small performance."
    },
    "voice": {
      "art": "A collage of old ticket stubs. It gives people something to look at while they wait for their coats.",
      "pace": "Thanks, but I like taking a lap on my own after the crowd clears."
    },
    "interview": [
      "What belongs by the coat check?",
      "What budget do you have for the picture?",
      "I have a modest budget, but I can stretch for the right work."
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
      "intro": "I spend all day choosing colors for other people. Today I cannot choose one for my own studio.",
      "clue": "I want a color that seems to change when someone walks past it.",
      "buy": "The colors shift as you pass it. That is the one.",
      "leave": "You made choosing a color sound like paperwork.",
      "bio": "She helps small restaurants find their own palette and wants one work for the studio where she mixes samples."
    },
    "voice": {
      "art": "The yellows in a bowl of oranges. Put them side by side and each one looks different.",
      "pace": "Give me your strongest choice. I could deliberate until Tuesday."
    },
    "interview": [
      "What colors do you come back to?",
      "What is your art budget for the studio?",
      "I have a comfortable mid-range budget, but I still need to buy paint."
    ]
  },
  {
    "ask": "Do you want a few minutes to look on your own?",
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
      "intro": "We finally painted the lobby. It could use a picture.",
      "clue": "Show me a work that can stand up to a busy hallway.",
      "buy": "That one has good bones. I can find a place for it.",
      "leave": "It needs to be sturdy as well as pretty. I will keep looking.",
      "bio": "He is choosing a picture for the lobby of the building he looks after."
    },
    "voice": {
      "art": "Our windows, seen from across the street. I would recognize that row of lights anywhere.",
      "pace": "Yes, thanks. I need a minute to picture it in our lobby."
    },
    "interview": [
      "What view would the tenants recognize?",
      "What budget did the tenants set aside for the picture?",
      "We have a modest shared budget for the picture, and we are saving some for a frame."
    ]
  }
];
