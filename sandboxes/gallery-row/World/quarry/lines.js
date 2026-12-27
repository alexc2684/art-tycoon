// One reveal per node. The simulation tracks consumption by (person, node)
// and checks the conditions before applying any effect.
const line=(id,ask,say,reveal,trust,affinity,requires={})=>({id,ask,say,reveal,trust,affinity,requires});
export const DIALOGUE={
 bob:[
  line('need','Shopping for someone?','My kid got the keys to a first home on Tuesday. Hauled a couch up two flights. Still got four bare walls.','A housewarming gift for his grown child.',4,3),
  line('taste','What would feel like home?','The sea. I’ve been fishing since I could lift a trap. I’d like the kid to have a little of that view.','Looks for boats and the sea.',4,3,{node:'need'}),
  line('budget','What price feels comfortable?','I put a bit aside from the last good season. Somewhere under three thousand, if we can.','Has a little under $3,000 set aside.',3,1,{node:'need'}),
  line('mitten','How did your kid spot your boat?','Red mitten on a stick. I’d see it waving from the end of the wharf before I could make out a single face.','His kid waved a red mitten from the wharf.',2,5,{node:'taste'}),
  line('rod','Still got that red mitten?','Hangs over my tackle box. You remembered. Remind me to show you the rod my father made.','Keeps his father’s fishing rod.',5,6,{node:'mitten',day:2}),
  line('retire','What comes after fishing?','Fifty-six and I still wake up at four. Might start taking the grandkids out and letting the fish sleep.','Wants more mornings with his grandkids.',3,5,{affinity:10}),
  line('keys','How did the gift go over?','Got a photograph of it on the wall. Couch is still in the wrong spot, but I kept that to myself.','The gift has pride of place in the new house.',3,4,{sale:true,day:2})
 ],
 stella:[
  line('need','What brought you to Alder Cove?','Twenty years of investment banking. I’d like to build a collection here. A modest one. Ask me again in a year.','Starting her first collection after leaving banking.',3,2),
  line('taste','What do you look at first?','The career. Where have they shown? Any auction record? A good answer can be “too early to tell.”','Checks an artist’s history and values honest answers.',5,1),
  line('budget','Should I work within a range?','A thousand or two is fine. Five, for something I can defend. I won’t be rushed.','Can stretch to about $5,000 for a well-documented piece.',3,1),
  line('risk','I can show you sales. Future prices are a guess.','Good. The last dealer promised me a ten percent return. I left before the coffee came.','Distrusts a promise of guaranteed returns.',6,2,{node:'taste'}),
  line('neighbors','Who gets the first look at your collection?','The neighbors. They brought chairs when the movers lost mine. I’m rather fond of them.','Her neighbors helped her settle in.',1,5,{trust:8}),
  line('family','Who taught you to collect?','My father collected stamps. Always thought I’d pass his books on to my own children. Things worked out differently.','Treasures her father’s stamp books.',3,6,{node:'neighbors',day:3}),
  line('tickets','Still going to previews?','Occasionally. I get two passes and my ex-husband is welcome to find his own. Keep an evening free.','May share a guest pass to a preview.',4,3,{trust:15,sale:true})
 ],
 ethan:[
  line('need','What would make work a little nicer?','Retiring. Failing that, something for the office wall that isn’t a reminder about flood coverage.','Wants a break from the office routine.',2,3),
  line('taste','Where would you go if you could?','Somewhere green. Mountains, maybe. I like photographs. Someone stood right there and saw that view.','Loves photographs of green mountains and faraway places.',4,3),
  line('budget','Is there an office allowance?','I wish. It’s my money. I can do about two thousand, assuming the cat stays out of the vet’s office.','Can spend around $2,000 of his own money.',3,2),
  line('cat','You have a cat?','Theordore. Five years together this winter. He sleeps in the recycling tray like he’s waiting for the copier.','His cat Theordore naps in the recycling tray.',2,5,{node:'budget'}),
  line('tray','How’s Theordore’s paperwork?','You remembered his name! He’s just approved three claims with his left paw.','He lights up when someone remembers Theordore.',5,6,{node:'cat',day:2}),
  line('walk','Join me for a walk by the water?','Sure. Thanks for picking the wharf. My ex works behind the counter at the café. I give that place a wide berth.','Avoids the café. His ex works there.',2,4,{affinity:8}),
  line('water','Do you ever get out on the water?','Under it, actually. My sister and I go snorkeling. Down there nobody asks me what I do for a living.','Goes snorkeling with his sister.',4,5,{node:'walk',trust:9})
 ],
 andy:[
  line('need','Who’s the room for?','A couple who just moved in. I studied interior design at BU and came home to help Mom. Word’s finally getting around.','Growing a design practice while caring for her mom.',3,3),
  line('taste','What have they ruled out?','Abstracts. Honestly, me too. Give me a landscape or a great still life and I can build the whole room around it.','Wants landscapes or still lifes. Avoids abstract art.',4,2),
  line('budget','How much have they set aside?','Up to thirty-six hundred, framed. If I bring them in, please keep the numbers between us.','Client budget near $3,600. Keep her in the sale.',4,1),
  line('terms','I’ll send all quotes through you.','Thank you! A dealer went straight to a client of mine last spring. That was a very long car ride home.','Values dealers who respect the client relationship.',6,2,{node:'budget'}),
  line('soil','What’s growing in the pot?','Lemon thyme. Mom and I start a whole tray every spring. It survives my sailing schedule, which is saying something.','Grows lemon thyme with her mother.',1,5),
  line('race','How’d the last race go?','We beat Bob to the buoy. He says he was fishing. Funny how the rods stayed in the cabin.','Races boats with Bob.',3,4,{node:'soil',day:2}),
  line('clients','How did the room turn out?','They sent a photo to three friends. I think I’m going to need a real office and a lot more wall space.','A happy client has sent friends her way.',4,4,{sale:true,day:2})
 ],
 julia:[
  line('need','Still saving for an original?','Every Sunday I put my tips in a jam jar. It used to say “new boots.” I crossed that out.','Saving tips to buy her first original.',3,3),
  line('taste','What do you daydream about?','City lights in the rain. I love Impressionism. All those little bits of color turn into a whole place once you step back.','Dreamy Impressionism, especially city scenes.',3,3),
  line('budget','How full is that jar?','Just over six hundred, mostly ones. Please tell me nobody here minds small bills.','Her savings are a little over $600.',3,2,{node:'need'}),
  line('shift','What’s the special this morning?','Rosemary cold brew. On paper, terrible. In the cup, somehow, also terrible. Want to split a regular one?','Likes trying an unfamiliar drink before a shift.',1,5,{until:12}),
  line('city','Would you move to the city?','I’ve got twelve apartments saved. Haven’t called a single one. Here, if I mess up, at least I know who’ll laugh.','Dreams of a city move and worries about the risk.',3,5,{node:'taste',affinity:6}),
  line('gossip','What’s the news behind the counter?','May asked for the darkest coffee we had, then painted with it. I’m sworn to secrecy, obviously.','May experiments with pigments at the café.',3,3,{trust:8,day:2}),
  line('coffee','Need a hand with the closing shift?','I’ve got it. Your next coffee’s on me. I still remember all those Saturdays you covered.','Offers coffee to an old friend.',3,4,{trust:10,hour:15})
 ],
 sam:[
  line('need','What’s missing from the studio?','One spot to rest your eyes during a balance pose. At the moment everybody’s staring at the thermostat.','Needs a quiet focal point for his yoga studio.',3,2),
  line('taste','What would help people settle?','An open horizon, maybe. Or branches with a little sky between them. Leave some room to breathe.','Prefers quiet landscapes and natural forms.',4,2),
  line('budget','Have you priced out the room?','After mats and rent I’ve got just shy of two grand. Small is fine. People sit pretty close.','Studio funds run just under $2,000.',3,2),
  line('goa','How long did you live in India?','A few years. In Goa I’d listen to the tide coming in through an open window. The harbor here has a similar rhythm.','The cove reminds him of Goa.',2,4),
  line('morning','Is this your favorite time of day?','First the gulls, then the bell, then Bob starting the engine. I could teach a whole class by those three sounds.','Knows the sounds of the working harbor.',2,4,{node:'goa',until:11}),
  line('wall','How do the new students like it?','Yesterday the whole front row held tree pose through a delivery truck backing up. I’d call that progress.','His students have found their focus.',3,4,{sale:true,day:2})
 ],
 nia:[
  line('need','Tell me about the music room.','It was my grandmother’s. Same piano, same bench. I’d like to add one thing that’s mine.','Wants a personal addition to an inherited music room.',4,3),
  line('taste','What catches your eye on the walk home?','Apartment buildings at dusk. All those different colors in the windows. Every family on its own little beat.','Looks for warm windows as the sun goes down.',4,2),
  line('budget','Do you have a ceiling in mind?','About thirty-five hundred. I set it aside over three summers of giving extra lessons.','Saved about $3,500 over three summers.',3,2),
  line('students','How are lessons going?','One of my students asked if she could bring her dad. He practices on his lunch break so he can catch up with her.','A pupil’s father is learning piano too.',1,4),
  line('duet','How did that father and daughter do?','She counted him in. Neither of them missed a beat. I nearly spoiled the ending by clapping.','The first duet went well.',4,5,{day:2,node:'students'}),
  line('cover','I’ll wrap the corners before it travels.','Thank you. The turn on the stairs is awfully tight. Ask the piano movers.','Worries about the narrow stairs to the music room.',4,2,{node:'need'})
 ],
 teo:[
  line('need','Settling into the new place?','Got the couch upstairs. The walls still have those pale squares where somebody else’s pictures used to be.','Furnishing his first apartment.',3,2),
  line('taste','What keeps pulling you back?','Pictures of lit windows. They make a place feel less empty. Is that a good enough reason to buy art?','Loves pictures of lit windows.',4,3),
  line('budget','Would a price range help?','Under fifteen hundred? I’d like enough left over for a kitchen table.','Wants to stay around $1,500 or less.',3,2),
  line('couch','How tight a fit was the couch?','We had to take the legs off. My neighbor came out with the right wrench on the first try. I owe him dinner.','A neighbor helped him move.',1,4,{node:'need'}),
  line('dinner','Did you ever cook for your neighbor?','Made pasta. We ate on the couch. Still no table.','Cooked pasta for the neighbor who helped.',4,5,{node:'couch',day:2}),
  line('time','Take another look whenever you’re ready.','Thanks. I’ve never done this before. I thought I’d have to decide right away.','Wants time to look without an audience.',4,2,{node:'taste'})
 ],
 ruby:[
  line('practice','How do those white lines get there?','The cuts stay white. I roll ink over what’s left of the block, lay paper on it and rub with the back of a spoon.','Cuts the white lines into a linoleum block.',4,2),
  line('goal','What are you working toward?','A field guide to this cove. Birds, boats, weather. Things I could draw if you covered my eyes.','Planning a field guide to Alder Cove.',4,2),
  line('names','Can you check the species on my labels?','Gladly. I once spent an opening standing in front of a label that called a grackle a crow.','Wants to approve bird names on labels.',5,2,{node:'practice'}),
  line('train','Where did you start birding?','Under the elevated train in Astoria. I’d scribble the calls in a notebook during the gaps between trains.','Started recording bird calls in Astoria.',2,5),
  line('water','What makes a good print of the sea?','You need one thing holding still. A boat, a rock, the moon. Otherwise the whole page just boils.','Builds a moving sea around one still shape.',3,3,{node:'train',day:2}),
  line('proof','Who gets the first impression?','Bob gets a look before the ink dries. If he says a boat sits wrong, I cut another block.','Asks Bob to check the boats in her prints.',4,3,{trust:12})
 ],
 may:[
  line('practice','How does gouache differ from watercolor?','Same water, more pigment. See this yellow? I painted it right over the dark blue. Thin watercolor would have gone green.','Uses opaque gouache to lay light over dark.',4,2),
  line('goal','What comes after the windows?','I want to see how much of the building I can take away before all you have left is the color of evening.','Wants to move toward abstraction.',4,2),
  line('labels','How should we label the buildings?','No addresses. A landlord once tried to match the lit windows to his tenants. I’d like to see the labels before you print.','Protects residents’ privacy. No addresses.',5,2),
  line('mother','Where did you learn to watch windows?','My mother used to smoke on the landing in Two Bridges. I’d go out with her and count the kitchen lights.','Learned to watch windows with her mother.',2,5,{node:'labels'}),
  line('water','Why paint here on the steps?','At this hour the water turns every white wall in town pale blue. Lasts about as long as a cup of coffee.','Looks for blue light reflected off the harbor.',3,3,{hour:14}),
  line('blank','Would you show me the unfinished ones?','Only if you promise to leave the white spaces alone. I spend half my time deciding what gets to stay blank.','Trusts someone who respects unfinished work.',4,3,{trust:12,day:2})
 ],
 ines:[
  line('practice','Why paint fruit with bruises?','That’s the fruit my aunt brought home from the market. The soft spots are where you get the best purples.','Paints bruised fruit in oils.',4,2),
  line('goal','What belongs together in a show?','The Sunday lunches. Start with the fruit, then the people, then the view from the kitchen after everyone’s gone.','Wants to sell her Sunday lunch series.',4,2),
  line('family','Who should get the first invitation?','Save my aunt a seat up front. She’ll bring enough for everyone and tell you which pears I got wrong.','Wants her aunt and neighbors included.',5,2),
  line('time','How long does the paint take to dry?','Long enough for the flowers to wilt. I make the first marks thick and fast, then fuss over the vase for a week.','Paints flowers quickly and finishes the details later.',2,4,{node:'practice'}),
  line('market','What do you miss about East Harlem?','The men outside the market playing dominoes. They knew exactly when to send me home for lunch.','Remembers the domino games at the market.',3,4,{affinity:6}),
  line('table','What if we showed a portrait with the fruit?','Finally! My aunt wants to see the people who ate all those oranges. I’ve got sketches I haven’t shown anybody.','Ready to try portraits alongside still lifes.',4,3,{trust:12,day:2})
 ],
 kit:[
  line('practice','Why work before sunrise?','A face slips into shadow and the whole story moves into the shoulders. I can photograph someone without giving their name away.','Shoots anonymous silhouettes before dawn.',4,2),
  line('goal','Where does the mountain work fit in?','I’m tinting the prints by hand. I want the people who know my black and whites to give the color work a chance.','Wants support for hand-colored landscapes.',4,2),
  line('privacy','Should I leave names off the contact sheet?','Always. A stranger at a station agreed to a picture, not to being recognized at work on Monday.','No names or identifiable strangers in public images.',5,2),
  line('trains','Did you take that first train?','Almost never. I’d get to the platform in Sunnyside by five and watch four or five go by before the light changed.','Waited out the morning rush for the right light.',2,4,{node:'practice'}),
  line('price','How do you price an edition?','I number every print. If the first buyer paid full price, I owe them some consistency when I sell the next one.','Prefers steady edition prices.',4,2,{node:'goal'}),
  line('wash','Will the green wash survive a sunny office?','With UV glass, yes. I promised Ethan a view of the mountains that’ll last longer than his lease.','Has discussed a mountain print with Ethan.',3,4,{trust:10,day:2})
 ]
};

// These are lines of speech, without quote marks. No reply assumes a
// particular title, medium, visit number, budget or sale history.
export const RESPONSES={
 bob:{
  buy:'Know what? I’ve been standing here grinning like a fool. Wrap it up for me.',
  reject:'That’d take a whole lot of good mornings on the water. I can’t stretch that far.',
  another:'I keep thinking about the water. Got anything that takes me back out there?',
  later:'Let me sleep on it. Things look a little clearer to me around four in the morning.',
  hold:'Set it aside till I get back from the boats tomorrow, would you?',
  counter:'I like it. Could we shake on {price}?',
  decline:'Doesn’t quite do it for me. Guess I’m looking for a bit of the sea.',
  over:'Can’t do it. I’ve still got a family to think about.',
  interest:'Who made this one? They’ve got a good eye.',
  thanks:'Funny thing. I’ve had three people ask where I got that picture already.'
 },
 stella:{
  buy:'I can stand behind this one. Let’s put it in the collection.',
  reject:'That’s outside my range. I set the limit before I came in for a reason.',
  another:'Before I decide, show me a different artist. I want some context for the price.',
  later:'Let me look into the artist’s earlier sales. We can speak tomorrow.',
  hold:'Give me a day with the exhibition history. Would you take it off the market in the meantime?',
  counter:'Based on what I’ve seen, I’d be comfortable at {price}.',
  decline:'I’m unconvinced. I’d like to see a stronger case for the artist.',
  over:'I’ve done the arithmetic. That number doesn’t work for me.',
  interest:'Which artist is this? Where else have they shown?',
  thanks:'I had the neighbors over. One of them asked for your card before I’d even poured the coffee.'
 },
 ethan:{
  buy:'I just caught myself looking at it instead of checking the time. Sold.',
  reject:'That’s more than I can take out of savings. Sorry, I should’ve said.',
  another:'Could we try a different view? Someplace a long way from the office.',
  later:'Can I think it over on the walk home? I make better decisions out of that chair.',
  hold:'Would you keep it for me? I’d like to measure the wall one more time.',
  counter:'I wrote down {price} before I came in. Is that anywhere close?',
  decline:'I can still hear the copier when I look at it. I was hoping to forget the place for a minute.',
  over:'I’d have to put that on a card. I don’t want to do that.',
  interest:'Do you know who made it? I’d love to know where they were standing.',
  thanks:'Somebody came in yesterday and stayed to talk about the picture. Twenty minutes. That’s a record.'
 },
 andy:{
  buy:'Yes! I know exactly where to put it. I’ll take it.',
  reject:'Oof. My client would have my head if I went that far over.',
  another:'Can we try a landscape? A still life could work too.',
  later:'I want to check the swatches in daylight. Can we pick this up tomorrow?',
  hold:'Can you hold it while I run it by the client? I’ll keep the measurements handy.',
  counter:'I can get a yes today at {price}. How does that sound?',
  decline:'I can’t see it in the room. I’d have to change everything around it.',
  over:'That’s past what I’m authorized to spend. I gave them my word.',
  interest:'I love that bit of color. Who’s the artist?',
  thanks:'We put it up yesterday. They moved the good chair so they could look straight at it.'
 },
 julia:{
  buy:'Okay, I’m doing it. I want to wake up and see this every morning.',
  reject:'That’s a few too many double shifts away for me.',
  another:'Can I see one with softer edges? I like it when the colors run together a little.',
  later:'I’ll see if I’m still thinking about it on my shift tomorrow. I kind of hope I am.',
  hold:'Could you save it for me till tomorrow? I have to count some very small bills.',
  counter:'I could swing {price}. Is that a ridiculous thing to ask?',
  decline:'I think I want something I can get lost in a little more.',
  over:'That’s more than I’ve got saved. Even with the weekend tips.',
  interest:'Wait, who made this? I want to hear the whole story.',
  thanks:'I’ve been showing everyone a picture of it on my phone. The morning regulars are getting a little tired of me.'
 },
 sam:{
  buy:'I let out a breath I didn’t know I was holding. I’d like to take it.',
  reject:'That would eat into the rent on the studio. I have to leave it here.',
  another:'Could we look at one with a little more breathing room?',
  later:'Let me try looking again after tomorrow’s class. I’m a bit scattered today.',
  hold:'Would you put it aside for a day? I’d like to check the light in the studio.',
  counter:'I’ve got {price} in the studio fund. Would that cover it?',
  decline:'My eyes keep darting around. I want a place for them to rest.',
  over:'I need to leave a little in the studio fund for repairs.',
  interest:'Who made this? I’m curious how they got that effect.',
  thanks:'We finished class yesterday and two people stayed on their mats just to look at it.'
 },
 nia:{
  buy:'I can picture the room with it there. Yes, please.',
  reject:'That’s more than I put away this term. I’ll have to pass.',
  another:'Do you have anything with that little glow you see in windows at dusk?',
  later:'Could I come back after lessons tomorrow? I’d like to look again in the afternoon light.',
  hold:'Can you keep it for a day? I’d like to walk through the music room with it in mind.',
  counter:'Would {price} work for you and the artist?',
  decline:'It’s lovely. Somehow it doesn’t feel like it belongs in the music room.',
  over:'That would take more lessons than I can fit in this term.',
  interest:'Who’s the artist? There’s a lovely rhythm to the way they work.',
  thanks:'A little girl waiting for her lesson made up a song about it. I wish you could’ve heard her.'
 },
 teo:{
  buy:'I’ve been trying to think of a smart reason. I just really like it. Let’s do it.',
  reject:'I can’t afford that and still make rent. Thanks for showing me, though.',
  another:'Could I look at one with a window in it? I keep coming back to those.',
  later:'I’d like to walk home and think about it. Is it all right if I come by again tomorrow?',
  hold:'Can you hold it till tomorrow? I want to check how wide the wall is.',
  counter:'I can do {price}. I’m still getting the hang of asking.',
  decline:'I can’t really see myself living with it. Is that a terrible thing to say?',
  over:'I’d be cutting it too close with rent. I’ve got to stick to my number.',
  interest:'Do you know the person who made it? I’d like to hear about them.',
  thanks:'The place feels different with that picture up. Kind of like I live there now.'
 }
};

// Conversations that take several visits to earn. Each turn leaves a clue for
// a future placement or picks up a detail the player already knows.
const later={
 bob:[
  line('nail','Did they get it hung straight?','Three tries. The grandkids think the two extra nail holes look like gulls. Told them that part cost extra.','His grandkids helped hang the gift.',1,4,{node:'keys',day:3}),
  line('weather','Would you take the family out in weather like that?','These days I take them out when the sea’s flat. Funny thing is, I still like a little trouble in a picture.','Likes rough water in art more than in real life.',2,3,{node:'retire',day:5}),
  line('tackle','How’s your father’s rod holding up?','Still got his thumbprint in the cork. Next time Ruby’s doing a boat, tell her little marks like that are what get to me.','Notices the marks of a working life in Ruby’s prints.',3,4,{node:'rod',trust:14,day:8})
 ],
 stella:[
  line('ledger','Have you kept a record of the purchase?','Date, price, provenance. On the next line I wrote down what the woman next door said when she saw it. A first for my ledger.','Keeps the neighbors’ reactions with her receipts.',2,4,{day:3,sale:true}),
  line('album','Did you ever finish your father’s albums?','I left the gaps. They tell me what he was looking for. I suppose that’s why I like the empty parts of Kit’s photographs.','Finds meaning in the empty space of Kit’s photographs.',3,3,{node:'family',day:5}),
  line('preview','Who would you invite to a private viewing?','The woman who lent me those chairs. She knew more about the piece than I did. Put her on your list before the bankers.','Wants local collectors at previews.',2,4,{node:'ledger',trust:15,day:8})
 ],
 ethan:[
  line('break','Any new visitors at the office?','The grocery crew came in on their break to see the picture. They usually wave through the glass. I bought an extra chair.','The grocery staff now stop by to see his art.',2,4,{sale:true,day:3}),
  line('green','Did your sister ever take you up into the hills?','Once. She still has a photo of the two of us in cheap green raincoats. You can barely pick us out against all the trees.','Green mountain views remind him of his sister.',3,4,{node:'water',day:5}),
  line('chair','Who gets the extra chair these days?','Theordore. Of course. But he moves if I ask nicely. You should come sit in it sometime.','Welcomes company even on a workday.',2,5,{node:'break',affinity:15,day:8})
 ],
 andy:[
  line('samples','What did the new clients pick out?','The same rug in three different colors. I’m building one room around garden greens and one around a big bowl of oranges.','Has clients looking for garden greens and citrus.',3,3,{node:'clients',day:3}),
  line('garden','How’s the lemon thyme doing?','Taking over. Mom tied up a bunch for you. Smell that? If I could find a painting that did that to a room, I’d buy it myself.','Her mother sends herbs from the garden.',1,5,{node:'soil',day:5}),
  line('office','Found an office yet?','Looked at a place this morning. Beautiful light. I’d put a big Inés Mercado on the first wall people see when they walk in.','Pictures a large Inés Mercado in her future office.',3,3,{node:'samples',trust:14,day:8})
 ],
 julia:[
  line('tips','Thinking of going soon?','I’m saving for a train ticket in a jam jar. Just a day trip, but I did write a date on the lid this time.','Has a date in mind for a city visit.',1,4,{node:'city',day:3}),
  line('print','What’s it like having a piece of your own?','I put a chair in front of it and now I drink my morning coffee sitting down. Didn’t know I could do that.','Makes time to look at her art before work.',3,4,{sale:true,day:5}),
  line('train','Did you make it to the city?','I did! Spent two hours in a print shop and ten minutes looking at apartments. I think I’ve got room for a little print.','Back from the city and interested in small prints.',3,4,{node:'tips',trust:12,day:8})
 ],
 sam:[
  line('balance','Any poses that work well with art?','Tree pose. I have people pick one small mark at eye level. If their attention wanders, the mark is still there.','Looks for one steady point in a picture.',2,4,{day:3,node:'need'}),
  line('lights','How’s the light in the studio?','At sunset it comes straight through the high windows. The whole place goes gold. I’d love something blue to sit against that.','Wants blue tones to balance the evening light.',3,3,{node:'wall',day:5}),
  line('sound','Still using Bob’s engine to keep time?','It failed on Tuesday. We sat there listening for it until somebody started laughing. Best class I’ve taught all month.','His morning class knows Bob’s boat by ear.',2,5,{node:'morning',day:8})
 ],
 nia:[
  line('bench','Did your grandmother teach you at that piano?','She’d make me close my eyes while she played one note. I had to name a color. Middle C was always honey yellow.','Associates honey yellow with her grandmother.',2,4,{day:3,node:'need'}),
  line('lesson','What do the kids see in the picture?','One of them points out a different detail every week. She’s started bringing a little notebook so she won’t repeat herself.','Her pupils enjoy finding small details.',3,3,{day:5,sale:true}),
  line('recital','How’s that duet coming along?','They played it for the neighbors. He got nervous, so his daughter made him look at the light in the window across the street. Worked like a charm.','The father and daughter played their first recital.',2,5,{day:8,node:'duet'})
 ],
 teo:[
  line('level','Did you hang it yourself?','Tried to. My neighbor showed up with a level and fixed it. I think he keeps tools in his pockets just in case.','His neighbor helped hang the work.',2,4,{day:3,sale:true}),
  line('table','How’s the search for a kitchen table?','Found a folding one at a yard sale. When it’s up I can see the lights from three apartments on the next street.','His new table faces a row of lit apartments.',1,4,{day:5,node:'dinner'}),
  line('supper','Invited the neighbor back for dinner?','This time he brought his daughter. She wants to paint the view from our window. I told her I know a gallery owner. Hope that’s okay.','A young neighbor wants to paint his view.',3,4,{day:8,node:'table',trust:12})
 ],
 ruby:[
  line('proofing','Do you keep the blocks after printing?','Every one. Here, tilt this one into the light. See that little slip by the wing? That’s how I know which print came first.','Recognizes early prints by small cuts in the block.',3,3,{day:3,node:'practice'}),
  line('call','Heard anything new over the water?','A crow that sounds like a hinge on the bait shed. Wrote it down as two long squeaks and a click. There’s a print in that.','Is studying crow calls for a new block.',2,3,{day:5,node:'train'}),
  line('guide','How’s the field guide taking shape?','I laid out the birds, then the boats. Something didn’t sit right. Now I’ve got a gull following each boat home. Much better.','Wants birds and boats shown side by side.',3,4,{day:8,node:'goal',trust:12})
 ],
 may:[
  line('number','Did anybody recognize a building?','Three people claimed the same window. Good. It means the painting belongs to all three of them.','Welcomes different memories of the same window.',2,4,{day:3,node:'labels'}),
  line('paper','How do you start a new color study?','I tape four sheets together and paint across all of them. Sometimes one corner has everything I need.','Makes small studies by dividing a larger sheet.',3,3,{day:5,node:'goal'}),
  line('color','Which color survived the last study?','That pink you see just before the streetlights switch on. I’ve started looking for it in rooms where it couldn’t possibly be.','Exploring dreamlike interiors in pink light.',3,4,{day:8,node:'paper',trust:12})
 ],
 ines:[
  line('peels','What happens to the oranges?','My aunt saves the peel for cake. She makes me take a picture before I eat it, in case she wants a painting of that too.','Her aunt bakes with the fruit from her paintings.',2,4,{day:3,node:'family'}),
  line('salad','Who made the striped cloth?','My aunt bought it for a quarter. She says the trick with a still life is to put one thing on the table you’d never sell.','Keeps a familiar object in each still life.',3,3,{day:5,node:'practice'}),
  line('coast','Have you tried facing the harbor?','I turned the easel around at supper. The water went orange and the whole family got out of their chairs to look. I think we have our last painting.','Wants a harbor scene to finish the lunch series.',3,4,{day:8,node:'goal',trust:12})
 ],
 kit:[
  line('paper','Why this paper for the mountains?','It drinks up the first wash. If I miss the line of the ridge I have to start over. You can see my hand shake in the trees.','Colors each mountain print by hand.',3,3,{day:3,node:'goal'}),
  line('street','How do you keep people out of a busy street?','I leave the shutter open. Anyone moving fast enough disappears. The light stays. Try it some evening.','Uses long exposures to empty a busy street.',2,4,{day:5,node:'privacy'}),
  line('night','What happens after the café closes?','Julia leaves one light on for me. I wait across the road for the sidewalk to clear. Sometimes she brings out two cups.','Making a night study of Julia’s café.',3,4,{day:8,node:'street',trust:12})
 ]
};
for(const [id,entries] of Object.entries(later))DIALOGUE[id].push(...entries);
