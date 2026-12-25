// What draws each person to a work, and how they tell you about it.
const buyerVoices = [
  {art:'A row of lit apartment windows. I always wonder who’s still awake.',pace:'Late afternoon. Give me a little time alone with it and I can hear her humming.'},
  {art:'The edges of a collage. You can tell which cuts were made by hand.',pace:'How it was made, what the artist gets, and an itemized invoice.'},
  {art:'I’d put a view of a walk-up in the fanciest lobby in town.',pace:'The lobby. Which one would you put there if I handed you the keys?'},
  {art:'An empty platform just before the train pulls in. I can hear that picture.',pace:'Scissors on paper, the click of a shutter. How did they make those marks?'},
  {art:'A bowl of fruit in a waiting room beats another ocean view.',pace:'Six sharp. I need your best bet before the cab gets here.'},
  {art:'The old bus timetables. I’d frame a whole sheet of the scraps I trimmed off.',pace:'The ink, the counter. Mind if I stand here a little longer?'},
  {art:'I’d build a whole jacket out of scraps of old timetables.',pace:'I want to know where the hand stopped. How did they decide on that edge?'},
  {art:'The train coming out of the fog. I used to see it from my old apartment.',pace:'I can finally afford something. I still get nervous when someone watches me choose.'},
  {art:'I’d hang a rainy commute in the studio. The whole street goes quiet.',pace:'I wait for the room to empty and see which one I go back to.'},
  {art:'A bright patchwork of colors. The rest of the room is gray.',pace:'The artist and the materials. Then I ask how you split the sale.'},
  {art:'An apartment window with one light on. I know that hour from closing up.',pace:'Above the table by the door. Which one would you pick?'},
  {art:'A black-and-white photograph of the bridge disappearing into the fog.',pace:'My sister and I listen with our eyes closed. Give me a minute to try that.'},
  {art:'A collage of old bus schedules. The kids would piece the routes back together.',pace:'You pick. If it holds the kids’ attention for a round, I’m in.'},
  {art:'I’m drawn to a figure you can barely make out in the distance.',pace:'A list of materials, a condition report and a note on how it was made.'},
  {art:'I want the colors of the flowers outside the club. You can see them from a block away.',pace:'No, just give me your strongest recommendation.'},
  {art:'The fishing boats at low tide. You could see them from our kitchen.',pace:'I need to stand with it a while. Sometimes the whole morning comes back.'},
  {art:'An old ticket stub is practically a page layout on its own.',pace:'What did you almost cut, and why did you keep it?'},
  {art:'An empty platform just as the first train comes into view.',pace:'As bold as you like. Pick one and I’ll sign.'},
  {art:'A few pieces of fruit can tell you where the sun is coming from.',pace:'Show me how the edge meets the light. I’m curious about the material.'},
  {art:'A lamp in the window across the street still catches me after a long shift.',pace:'Just point to one. I’ll take your word for it.'},
  {art:'In the poppies at the market. My mother buys a bunch every Friday.',pace:'A pepper stew. Give me a second. I can almost smell it.'},
  {art:'A timetable cut to ribbons. The kids would have opinions about that.',pace:'The hallway is long. I need one strong choice, and I trust your eye.'},
  {art:'The fruit stand across the street. We kept a bowl of oranges on the bench.',pace:'I’d like to sit with it until the ticking fades.'},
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
 ['What do you notice on the walk home?','What range feels comfortable?','I saved a little over $3,500 by teaching on Saturdays. Four thousand is too much for me.'],
 ['What do you look at up close?','What can you approve yourself?','I’ve got a little over five thousand to work with. Six would mean another committee.'],
 ['What would surprise a guest?','What can you spend on the art?','The marble came in under budget. I’ve got nearly seven thousand left for the art.'],
 ['Where would you put a microphone?','How much can you spend on a piece?','Just under four thousand. I still need to replace a microphone.'],
 ['What would you put in a waiting room?','Did the client give you a limit?','I promised I’d keep the whole wall under six thousand. I intend to.'],
 ['What did you cut at the print shop?','How much have you put aside?','I sold the last press. Four thousand and change, all told.'],
 ['What would you put on a book cover?','Do you need room in the budget for framing?','I can frame it myself. Around forty-five hundred would work.'],
 ['What view do you miss?','What price should I stay under?','I counted a little over three thousand in the envelope. Once was enough.'],
 ['What would you bring in from the street?','How much can you spend on the piece?','We can spend about five thousand. We’ve still got to buy chairs.'],
 ['What would brighten up the space?','What’s the budget with framing?','A little under five thousand, with the frame included.'],
 ['What stays with you after closing?','What can you spend on that wall?','Six thousand, give or take a couple of busy lunches.'],
 ['What’s the quietest picture you can imagine?','What’s left for art?','About fifty-five hundred, now that I’ve paid for the speakers.'],
 ['What would your kids recognize?','Is the team chipping in?','We cleared four thousand at the fundraiser. There’s a bit left from last year too.'],
 ['Where does your eye go first?','How large is the acquisition fund?','A little under seven thousand, including conservation work.'],
 ['What would wake up the studio?','How much can the label clear?','A bit under six thousand. I can round up for the right piece.'],
 ['What do you miss about that shore?','How much were you hoping to spend?','About thirty-five hundred. I still have to ship it to my grandson.'],
 ['What would make a good endpaper?','How much have you set aside?','I put away a little over forty-five hundred during revisions.'],
 ['What kind of scene would catch your eye?','Is this coming out of the wedding fee?','Yes, and it’s a big wedding. I can get close to six thousand, but not over.'],
 ['Which detail tells you where the light is?','What’s left after construction?','We saved a little over six thousand by keeping the original banister.'],
 ['What catches your eye on the way home from work?','Is the shop covering it?','We passed the hat. Four and a half thousand, more or less.'],
 ['Where else do you see that red?','Are you buying this with your writing income?','Yes. A little under four thousand after my agent takes her cut.'],
 ['What would get the kids talking?','What can the school spend?','A little over five thousand, if we keep the frame modest.'],
 ['What do you miss about your first shop?','What price range suits you?','I’d like to stay below four thousand, if I can.'],
 ['What do you wish you’d caught on film?','How much can the picture desk spare?','Just under seven thousand, if I get the expense form in before lunch.']
];
