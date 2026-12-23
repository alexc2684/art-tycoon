
// What draws each person to a work, and how they tell you about it.
const buyerVoices = [
  {art:'I like looking up from the street and imagining who lives behind those windows.',pace:'Late afternoon. Let me have a minute with it and I can hear her humming.'},
  {art:'A torn edge can be just as deliberate as a ruler line.',pace:'The maker’s steps, the split, and a receipt my client can defend.'},
  {art:'I’d put a view of a walk-up in the fanciest lobby in town.',pace:'The lobby. Which one would you put there if I handed you the keys?'},
  {art:'An empty platform just before the train pulls in. I can hear that picture.',pace:'The handwork. Could you walk me through what made those marks?'},
  {art:'A bowl of fruit in a waiting room beats another ocean view.',pace:'Six sharp. I need your best bet before the cab gets here.'},
  {art:'I used to trim stacks of bus timetables. Even the scraps had a good rhythm.',pace:'The ink, the counter. Mind if I stand here a little longer?'},
  {art:'I keep imagining a book jacket built out of those torn bits of paper.',pace:'I want to know where the hand stopped. How did they decide on that edge?'},
  {art:'The train home looks better in the fog. I miss that view.',pace:'I can finally afford something. I still get nervous when someone watches me choose.'},
  {art:'I’d hang a rainy commute in the studio. The whole street goes quiet.',pace:'The one I kept coming back to when everyone had gone.'},
  {art:'A garden full of petals would do that meeting room some good.',pace:'Who made it, who got paid, how it all fits together. The details matter.'},
  {art:'An apartment window with one light on. I know that hour from closing up.',pace:'The table by the door. Pick one. My first seating is in twenty minutes.'},
  {art:'You can almost hear the bridge disappear into the fog.',pace:'My sister and I listen with our eyes closed. Give me a minute to try that.'},
  {art:'The kids would recognize old bus tickets, even cut to pieces.',pace:'You pick. If it holds their attention for a round, I’m in.'},
  {art:'I’m drawn to a figure you can barely make out in the distance.',pace:'I need the material record and a clear explanation of the process.'},
  {art:'You know those ridiculous flowers outside the club? I’d put them in the studio.',pace:'Make the call. I’ve got a band waiting in a van.'},
  {art:'From the kitchen we could see half the windows on the block.',pace:'Before they built the bridge. I’d like to stay there a little while.'},
  {art:'An old ticket stub is practically a page layout on its own.',pace:'Tell me which decision survived the edits, and why.'},
  {art:'I’d love a picture with a little of that early train station drama.',pace:'It’s for a wedding. Give me the boldest one and I’ll sign.'},
  {art:'A few pieces of fruit can tell you where the sun is coming from.',pace:'Show me how the edge meets the light. I’m curious about the material.'},
  {art:'A lamp in the window across the street still catches me after a long shift.',pace:'Just point to one. I’ll take your word for it.'},
  {art:'An empty train platform reminds me of the ride back after a late dinner.',pace:'I’m trying to remember the taste. Give me a second.'},
  {art:'A timetable cut to ribbons. The kids would have opinions about that.',pace:'The hallway is long. I need one strong choice, and I trust your eye.'},
  {art:'I miss the fruit stand next to my first workshop. My daughter loved the oranges.',pace:'I’d like to sit with it until the ticking fades.'},
  {art:'That split second when a city window switches on. I’m always missing it.',pace:'I’d crop the glare last. First I’d ask how the artist put it there.'}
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
