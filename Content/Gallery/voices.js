// What draws each person to a work, and how they tell you about it.
const buyerVoices = [
  {art:'A row of lit windows. I always wonder who’s still awake.',pace:'Late afternoon. Let me have a minute with it and I can hear her humming.'},
  {art:'A torn edge can be just as deliberate as a ruler line.',pace:'The maker’s steps, the split, and a receipt my client can defend.'},
  {art:'I’d put a view of a walk-up in the fanciest lobby in town.',pace:'The lobby. Which one would you put there if I handed you the keys?'},
  {art:'An empty platform just before the train pulls in. I can hear that picture.',pace:'The handwork. Could you walk me through what made those marks?'},
  {art:'A bowl of fruit in a waiting room beats another ocean view.',pace:'Six sharp. I need your best bet before the cab gets here.'},
  {art:'The old bus timetables. I’d frame a whole sheet of the scraps I trimmed off.',pace:'The ink, the counter. Mind if I stand here a little longer?'},
  {art:'I keep imagining a book jacket built out of those torn bits of paper.',pace:'I want to know where the hand stopped. How did they decide on that edge?'},
  {art:'The train coming out of the fog. I used to see it from my old apartment.',pace:'I can finally afford something. I still get nervous when someone watches me choose.'},
  {art:'I’d hang a rainy commute in the studio. The whole street goes quiet.',pace:'I wait for the room to empty and see which one I go back to.'},
  {art:'A bright patchwork of colors. The rest of the room is gray.',pace:'Who made it, who got paid, how it all fits together. The details matter.'},
  {art:'An apartment window with one light on. I know that hour from closing up.',pace:'Above the table by the door. Which one would you pick?'},
  {art:'A black-and-white photograph of the bridge disappearing into the fog.',pace:'My sister and I listen with our eyes closed. Give me a minute to try that.'},
  {art:'A collage of old bus tickets. The kids would try to piece the routes back together.',pace:'You pick. If it holds their attention for a round, I’m in.'},
  {art:'I’m drawn to a figure you can barely make out in the distance.',pace:'I need the material record and a clear explanation of the process.'},
  {art:'I want the colors of the flowers outside the club. You can see them from a block away.',pace:'No, just give me your strongest recommendation.'},
  {art:'The view from our old kitchen. You could see half the windows on the block.',pace:'Before they built the bridge. I’d like to stay there a little while.'},
  {art:'An old ticket stub is practically a page layout on its own.',pace:'Tell me which decision survived the edits, and why.'},
  {art:'I’d love a picture with a little of that early train station drama.',pace:'As bold as you like. Pick one and I’ll sign.'},
  {art:'A few pieces of fruit can tell you where the sun is coming from.',pace:'Show me how the edge meets the light. I’m curious about the material.'},
  {art:'A lamp in the window across the street still catches me after a long shift.',pace:'Just point to one. I’ll take your word for it.'},
  {art:'An empty train platform reminds me of the ride back after a late dinner.',pace:'A pepper stew. Give me a second. I can almost smell it.'},
  {art:'A timetable cut to ribbons. The kids would have opinions about that.',pace:'The hallway is long. I need one strong choice, and I trust your eye.'},
  {art:'I miss the fruit stand next to my first workshop. My daughter loved the oranges.',pace:'I’d like to sit with it until the ticking fades.'},
  {art:'The instant somebody switches on a light across the street. I always miss it.',pace:'The glare in a window. I’d want to know how the artist caught it.'}
];
// Art seen in the gallery, recorded in words a host might jot down.
const motifs=[
  'the light in apartment windows','edges cut from paper','what’s on the kitchen table','the city in black and white',
  'the sweep of a brush','patterns made of thread','reflections on curved surfaces','rooms after everyone has left',
  'lights on wet pavement','big fields of color','the lines in a carved block','figures in motion',
  'water breaking against the shore','patterns in clothing','layers of street paint','the shadows cast by buildings',
  'the shape of leaves and fronds','the distant horizon','ordinary things at impossible sizes','getting around the city',
  'patterns built from fragments','boats and changing weather','delicate petals','light bending around a form'
];

// Interviews give a clue, never the visitor's exact ceiling or a list of artists.
const firstInterview=[
 ['What do you notice on the walk home?','Did you save up for this?','A year of Saturday lessons. Three thousand, plus a little I was keeping for a piano tuner.'],
 ['What do you look at up close?','What can you approve yourself?','I’ve got a little over five thousand to work with. Six would mean another committee.'],
 ['What would surprise a guest?','How much is left after the renovation?','We came in under budget on the marble. I’ve got most of seven thousand left.'],
 ['Where would you put a microphone?','Has the film paid out yet?','Enough to get into the threes. At four I’d have to sell a microphone.'],
 ['What would you put in a waiting room?','Did the client give you a limit?','I promised I’d keep the whole wall under six thousand. I intend to.'],
 ['What did you cut at the print shop?','How much have you put aside?','I sold the last press. Four thousand and change, all told.'],
 ['Would anything here make a cover?','Do you need room in the budget for framing?','I can do the framing. If the print lands in the middle fours I’m happy.'],
 ['What view do you miss?','What felt possible when you walked in?','I counted a little over three thousand in the envelope. Once was enough.'],
 ['What would you bring in from the street?','Is the studio paying?','We can spend about five thousand. We’ve still got to buy chairs.'],
 ['What would cheer up the meeting room?','What did the board approve?','Less than five thousand. They want the frame in that figure too.'],
 ['What stays with you after closing?','Are we using the opening budget?','Six thousand, give or take a couple of busy lunches.'],
 ['What’s the quietest picture you can imagine?','What did you set aside for the room?','Somewhere between five and six thousand. Depends on the speakers.'],
 ['What would your kids recognize?','Is the team chipping in?','We cleared four thousand at the fundraiser. There’s a bit left from last year too.'],
 ['Where does your eye go first?','How large is the acquisition fund?','Nearly seven thousand. That includes any conservation work.'],
 ['What would wake up the studio?','How much can the label clear?','Something in the high fives. I can probably round up if I love it.'],
 ['What could you see from the kitchen?','How much were you hoping to spend?','About three and a half thousand. I’ve got to get it to his place, too.'],
 ['What would make a good endpaper?','Are we waiting for an advance?','The advance cleared. Four thousand is easy. Five would take the lot.'],
 ['What feels like an entrance to you?','Is this coming out of the wedding fee?','Yes, and it’s a big wedding. I can get close to six thousand.'],
 ['Which detail tells you where the light is?','What’s left after construction?','We saved a little over six thousand by keeping the original banister.'],
 ['What do you see on the way off shift?','Is the shop covering it?','We passed the hat. Four and a half thousand, more or less.'],
 ['What do you remember about the trip home?','Did the publisher come through?','Yes. About four thousand, once my agent takes her cut.'],
 ['What would get the kids talking?','How far did the fundraiser get you?','We passed five thousand just before the raffle closed. The parents were generous.'],
 ['What do you miss about your first shop?','What price range suits you?','I’d like to stay below four thousand.'],
 ['What do you wish you’d caught on film?','How much can the picture desk spare?','Nearly seven thousand, if I get the expense form in before lunch.']
];
