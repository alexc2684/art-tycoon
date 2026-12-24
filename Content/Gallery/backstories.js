'use strict';
// Studio practice, personal history, representation.
const studioLines = [
  [
    "On the fire stairs, where my mother used to smoke. I can balance a whole tin of gouache on the railing.",
    "She taught me to watch the light without asking the people inside to perform for me.",
    "The exact address. I said no. Somebody still lives behind that curtain."
  ],
  [
    "I cut obsolete bus timetables into collage and square every edge with my father’s line gauge.",
    "That line gauge was my father’s. He used to check my homework margins with it at the kitchen table.",
    "The date you pay me. Last time I got six months of “the check went out Friday.”"
  ],
  [
    "I use oils to paint the bruised fruit at my aunt’s market, and on Sundays the still life becomes lunch.",
    "My aunt taught me to wait for the orange that looks least promising because it is usually sweetest.",
    "My aunt, obviously. Give her a spare chair for the bag of oranges. She’ll bring one either way."
  ],
  [
    "I photograph strangers before the city wakes, then keep each print in the darkroom until every face has dissolved.",
    "The darkroom is the one place I can give a morning back without asking anyone to remember me.",
    "You can name the station. Nobody on that platform agreed to put their name on a wall."
  ],
  [
    "I taped a brush to my forearm and let my shoulder swing. Each arc is one pass in acrylic.",
    "I couldn’t lift my arm as far as I used to. One morning I decided to paint exactly as far as I could reach.",
    "Leave out “triumph over injury.” I still have to tape the brush on every morning."
  ],
  [
    "Three retired conductors. One of them made me unpick an entire express stop last week.",
    "They still argue over a transfer like it is a family recipe, and that argument keeps the weave honest.",
    "Three retired conductors and the whole sewing circle. They’ll correct the route map if I get it wrong."
  ],
  [
    "I model the knots in my father’s fishing line digitally and price the render time to the cent.",
    "He taught me knots on the pier, and now I keep his line beside the studio machine while the pixels settle.",
    "When the transfer clears. The studio computer shuts off Friday if I miss the rental payment."
  ],
  [
    "I paint rooms just after people leave, using oil to hold the warmth that has not quite gone from the chair.",
    "The woman who ran the diner saw the first one. She knew exactly who’d left the chair like that.",
    "The people who usually work the coat check. I’d like to hear what they think happened in that room."
  ],
  [
    "I sketch the signs from the back seat after my mother’s late shift, then screenprint the reflections one color at a time.",
    "She would point out the good glow through the windshield, and I still look for it after the car is parked.",
    "The block and the hour. My mother could tell you which shift was getting off just from the shop lights."
  ],
  [
    "I build quiet acrylic color fields in my uncle’s old hardware cups and measure each square before I let it dry.",
    "Those cups held the first paint I mixed with him, and I am still saving toward the storefront where my niece can work.",
    "My cut and the date it lands. My niece and I are looking at a storefront on Saturday."
  ],
  [
    "I cut birds from memory in linocut and keep a notebook of calls I hear above the elevated train.",
    "My father taught me to sharpen the block, not the story, so I carry his little stone in my pocket.",
    "Give them the bird’s name and where I saw it. People can figure out the rest."
  ],
  [
    "I paint boxers and dancers in oil from the same rehearsal room, catching the breath before the final round.",
    "My sister runs the gym, and I learned to see a body’s rhythm while patching its leaky roof with her.",
    "My sister’s gym and the dancers next door. They’ve shared that floor for years and barely met."
  ],
  [
    "I carve waves in woodcut every morning and teach printmaking at night, leaving the horizon low.",
    "My aunt checks the seawall in the coastal town I send money to, so every wave carries a small account of her weather.",
    "The name of the town. I’m mailing a copy to my aunt, and she’ll check the spelling."
  ],
  [
    "I layer patterned portraits from fabrics traded among cousins, letting textile carry the faces into one another.",
    "My younger brother is learning to read, so I buy one more book for the house whenever a piece sells.",
    "A payment date for every edition. My cousins supply the cloth. I pay them as soon as I’m paid."
  ],
  [
    "I spray-paint plywood before construction crews arrive, working fast while the wall is still temporary.",
    "The youth studio gave me my first key, and I am fighting to keep that door open at the zoning hearing.",
    "The kids at the youth studio. They’ll want to know if they can keep their keys after the zoning hearing."
  ],
  [
    "I draw buildings from bus windows in pastel and keep a folder of every stairwell I have climbed.",
    "My parents are moving, so I began drawing each landing to make one room feel permanent before the boxes arrived.",
    "An itemized receipt. I keep every one in the envelope with the plans for that building."
  ],
  [
    "I press garden leaves and harbor weeds into cyanotype paper, then compare specimens with children beside the river.",
    "The children taught me that blue can be loud when a leaf has survived the winter and still shows its veins.",
    "The names the kids gave the plants. One of the weeds is called Mr. Tuesday."
  ],
  [
    "I paint deserts and mountains in watercolor from postcards my grandmother mailed without return addresses.",
    "She left the map unfinished on purpose, and I learned to keep painting where the family story changes direction.",
    "Whatever’s written on the back of the postcard. Leave the return address blank, like she did."
  ],
  [
    "I build impossible clocks and fruit from ceramic, then give the broken test pieces to our neighborhood repair club.",
    "The club keeps my studio open when rent is late, and every repaired shard comes back with a new hour in it.",
    "The repair club. Tell them to bring a broken clock and I’ll bring the glue."
  ],
  [
    "Three seconds with a train at the end of the platform. I finish the drawing from memory before I pull the screenprint.",
    "I am saving the first month’s rent for a print shop where teens can learn without a portfolio, just as I did.",
    "The day each sale clears. The print shop won’t hold the space on a promise."
  ],
  [
    "I cut ceramic into small bright pieces after my day job and fit them into mosaics one fragment at a time.",
    "My aunt calls the garden wall a family calendar, so I keep looking for the missing years in the grout.",
    "My aunt’s dates. She can point to the tile we put in the morning my cousin was born."
  ],
  [
    "I paint the water before sunrise and the harbor after the ferries leave, both in oil and both with the boats moving.",
    "I learned that horizon while caring for my partner in the old house, waiting for a repair permit and the next tide.",
    "The ferry schedule. If you know which boat just left, you can tell who’s still out there."
  ],
  [
    "I paint market flowers in watercolor before they wilt and birds from the sounds outside my studio.",
    "I am making a book for my grandmother one page at a time, so I know a small bloom can hold a whole morning.",
    "A single line in my grandmother’s handwriting. I’ve saved a little space at the bottom for it."
  ],
  [
    "I fold metal into light sculptures in the repair shop my father left me, designing each piece to use less electricity.",
    "The shop taught me to treat a loose wire like a confession, and I still hear his tools when the shadows come on.",
    "A separate line for electricity and a firm payment date. I can’t keep borrowing power from the shop downstairs."
  ]
];

// Occupation, destination, personal detail.
const visitorLines = [
  [
    "I teach music. My youngest student calls the black keys the rooftops.",
    "Over the piano. My students look up when they lose their place, so it’ll get plenty of attention.",
    "That little square of sun by the stove. My grandmother stood in it to peel apples, even in July."
  ],
  [
    "I advise art buyers, which means I read the fine print before I let myself fall in love with a picture.",
    "My client has an apartment full of beautiful things. The empty spot is right across from the dinner table.",
    "I used to be a registrar, so I can spot a missing signature from across the room."
  ],
  [
    "I run hotels, and I spend my days deciding what a stranger should see in the first ten seconds.",
    "In the lobby, just past the doorman. He’s the one who’ll see it eight hours a day.",
    "My father once used the service entrance, and I still notice who gets shown the front door."
  ],
  [
    "I edit sound for films, building a whole room out of footsteps, cloth and one honest breath.",
    "There’s a listening room at the back of my place. The people who stay for the credits usually end up there.",
    "I carry a recorder everywhere, even to dinner, because the room always tells on itself."
  ],
  [
    "I advise designers on the things a room needs before anyone calls it finished.",
    "Imagine you’re in a waiting room. You’ve read every magazine twice. I want something you can keep finding things in.",
    "My clients arrive at six, so I have learned to make a decision while the coffee is still hot."
  ],
  [
    "I spent forty years as a printer, lining up type until the page looked inevitable.",
    "Right here, if you’d let me. This used to be my print shop. People would stand in that very spot waiting for proofs.",
    "I still keep the shop key in my pocket, though the lock has been changed twice."
  ],
  [
    "I design book covers, so I get close enough to see whether an edge is doing real work.",
    "Beside my desk, for the nights when a manuscript stops talking back.",
    "I saved my first dust jacket. The publisher spelled my name wrong on the flap."
  ],
  [
    "First time buying anything with a frame. Am I allowed to come back three times?",
    "Above my kitchen table. Five paper outlines on the wall already. My friends each have a theory.",
    "I saved my café tips in an envelope marked wall, which felt ambitious until today."
  ],
  [
    "I direct creative teams, turning a loose feeling into something people can actually put on a wall.",
    "Our new studio, somewhere you can see it when you’re working late. That’s when the place still feels empty.",
    "After rain, every neon sign becomes a second city, and I always look down to catch it."
  ],
  [
    "I’m a community lawyer. I spend my mornings making sure the smallest sentence cannot be ignored.",
    "There’s a bench outside the meeting room at our tenant center. The wall above it gets a lot of anxious looks.",
    "I read the label first because someone once hid the important part in the last line of a lease."
  ],
  [
    "I own a restaurant, and every table has to welcome people before the food arrives.",
    "Across from the till at our restaurant. My dad still comes in to count the drawer.",
    "The first key he gave me opened the back door, and I still turn it twice out of habit."
  ],
  [
    "I design sound, shaping silence until it has a pulse you can feel through the floor.",
    "My sister and I are building a listening room. I’d like to put it where the bass comes up through the floor.",
    "She taps the table when she likes a song, and I have learned to watch the glass for the answer."
  ],
  [
    "I coach young athletes, so I know the difference between a pose and the second before someone commits.",
    "At the gym, beside the ring. My kids could spend a whole practice arguing about a picture.",
    "The gym stays open after school because one of my first fighters needed somewhere to be at five."
  ],
  [
    "I work as a museum registrar, keeping materials, conditions and histories from slipping apart.",
    "The library has a perfect spot by the returns desk. I’ve already typed up half the accession note.",
    "I still carry cotton gloves in my coat pocket, even when I am nowhere near a collection."
  ],
  [
    "I produce music, and I know a studio wall can change the nerve of an entire record.",
    "Above the mixing desk. Somewhere to rest your eyes on take seventeen.",
    "When a track finally works, I take off my cap and leave it on the console like a small ceremony."
  ],
  [
    "I’m retired from nursing. I still notice who is tired before they say so.",
    "My grandson’s first apartment. I want him to wake up to something familiar.",
    "I know a shoreline from before the bridge, and my hands remember the shape of its wind."
  ],
  [
    "I edit books, which means I spend months protecting one necessary sentence from being crowded out.",
    "Over my desk. I need a little reminder of the manuscript that made it through this year.",
    "I keep rejected pages in a drawer because sometimes the wrong version knows what the right one needed."
  ],
  [
    "I make bow ties by hand, measuring every fold until the fabric has a little confidence.",
    "In the fitting room. My late husband’s sewing table is still there, just under the empty spot.",
    "He could tie a bow tie one-handed, and I still leave the left drawer open for him."
  ],
  [
    "I’m an architect. I watch how light finds a room before I decide what the room is for.",
    "Halfway up a public staircase. If you stop to catch your breath you’ll be right at eye level.",
    "My first drawing was a staircase on the back of a grocery receipt, and I kept it folded in my wallet."
  ],
  [
    "I’m an electrician. I spend my days persuading old buildings to stay safe a little longer.",
    "We’ve got room in the shop. The apprentices could learn something just from how a sculpture like that is wired.",
    "I fixed the lights on my way in because a dark exit is never just atmosphere."
  ],
  [
    "I write about food, chasing the moment a dish turns into a memory instead of just a recipe.",
    "My mother and I write recipes together in the kitchen. She’s left a rectangle between the shelves.",
    "She tastes a sauce with her eyes closed, and I wait for the tiny nod before I pick up my pen."
  ],
  [
    "I run a school, so I choose things that can hold a hundred different opinions without going quiet.",
    "Outside my office at school. That hallway can be a long wait for a kid with bad news.",
    "I keep a small bell on my desk from my first classroom, though I never use it to call anyone back."
  ],
  [
    "I repair watches, listening for the smallest irregularity before I touch the mechanism.",
    "Above the bench where my daughter learned to repair her first watch.",
    "She was seven and furious with the spring, which is how I knew she would be good at it."
  ],
  [
    "I edit photographs for a newsroom, asking every image what it is willing to prove.",
    "The newsroom. If there’s a problem with the crop I guarantee you somebody will find it before lunch.",
    "I keep a red pencil behind my ear even when I am not marking a crop."
  ]
];

// Each visitor's first report back, reason for a hold, and first bid.
const returnLines=[
 ['I put # above the piano. Now the little ones look up at it when they lose their place.','Could you keep # up for two days? My students want a vote.','I taught three extra Saturdays for this. Would @ buy #?'],
 ['My client had # hung before he’d even opened the invoice. That’s a first.','Leave # here for two days. I want my client to see it without me selling him on it.','For # I can authorize @ myself. Any higher and I need a phone call.'],
 ['Guests slow down under #. The doorman noticed before I did.','Give me two days with # on view. I want to hear what the night shift thinks.','I’ve got a car outside and @ for #. Are we close?'],
 ['I hung # between the speakers. I caught myself putting the sound of that street into a film.','Could # stay up two days? I’d like to come back when the street is quiet.','I’ve just been paid for a job. @ for # before I spend it on another microphone?'],
 ['People keep asking the receptionist where we got #. She has your address on a sticky note.','Two days. Leave # up and I’ll get the client in here before her flight.','I can move @ out of the furniture budget for #. Do we have a deal?'],
 ['Three of my old customers came by to see #. One of them brought a print job.','Two days with # on view, if you can. A friend from the old shop wants a look.','What do you say to @ for #? I can pay in cash, or a million business cards.'],
 ['I’ve put # beside the computer. It looks better than every jacket I sent out this week.','Keep # up two days? I want to see if I can pick it out from across the street.','The publisher finally paid. How about @ for #?'],
 ['# went over the kitchen table. I still reach up to straighten it every time I walk past.','I’m going to measure that wall again. Could you keep # up for two days?','I’ve never done this part. Can I say @ for #?'],
 ['The team voted to keep # on the one wall we never photograph for clients. Just for us.','Can we leave # up for two days? I need to get the late crew in here.','We’ve got @ left from the studio move. I’d put all of it into #.'],
 ['The tenant center put # over the bench. Someone brought in a cushion to match.','We have two days before the board meets. Keep # up so the members can drop in?','The board gave me @ for #. I can make a case for it at that price.'],
 ['Dad moved the specials board twice so you can see # from the door.','Can you keep # here two days? My dad’s only off on the second day.','I’m due back for service. @ for # and I can still catch the train.'],
 ['My sister put # where the bass comes up through the floor. She picked that spot herself.','My sister’s coming in two days. Would you leave # up for her?','My sister and I pooled our money. How does @ sound for #?'],
 ['The kids named a drill after #. I should probably show you a video.','Let # hang two days. I’ll bring the kids over after practice.','@ for # leaves enough for new gloves. Help me make both happen.'],
 ['Three people asked to check out #. We’ve never had that with a picture before.','May I have two days with # on view? Our conservator wants to see it in daylight.','The library has @ earmarked for #. I can start the paperwork today.'],
 ['# is over the mixing desk. The drummer asked if we could put it on the record sleeve.','Leave # right there for two days. The band gets back from Boston then.','The label owes me a favor. I can get you @ for #.'],
 ['My grandson unpacked # before he found the kettle. I think we picked well.','Could # stay up two days? I want to pretend we just happened to walk in and let him choose.','I’ve set aside @ for a housewarming present. Is that enough for #?'],
 ['I moved # over the desk. My author saw it on a call and asked for another week on the ending.','Keep # up for two days, please. I need to look again after I’ve slept off a deadline.','I could part with @ for #. That’s my final edit. Well, probably.'],
 ['A groom asked me for a tie that looked like #. We had to order new silk.','Two days with # still here? The wedding party wants to see what got me so excited.','@ for #. I’ve made worse decisions in the time it takes to tie a bow.'],
 ['People pause on the landing for #. We used to have to put a bench there to get them to stop.','Leave # up two days. I’d like to see the shadows in the morning and again at four.','The stairwell budget has @ left for #. Can we make that work?'],
 ['The apprentices leveled # four times. Turned out the floor was crooked.','Could you leave # up for two days? I want the first-year apprentices to have a look.','I can hang # myself. Does that get me down to @?'],
 ['My mother moved # away from the stove. Now she can see it while she chops.','My mother wants to see # before I decide. Can we have two days?','The cookbook advance came in. How about @ for #?'],
 ['Two students asked if they could sit by # during lunch. That hallway used to clear in seconds.','Leave # up two days. I promised the student council a say this time.','The PTA raised @ for #. Can I go back to school with good news?'],
 ['My daughter leveled # by eye. I got out the instruments. She was right.','Could you keep # hanging for two days? I won’t close the shop early twice in a week.','A customer finally picked up a clock I finished last winter. @ for #?'],
 ['Nobody in the newsroom agreed on where to hang #. It’s above my desk until they do.','Keep # there for two days. I want my picture editor to see the whole thing before she asks for a crop.','I can put @ on # before the next edition goes to press.']
];

// The opening freight request, agreement and pushback for each studio.
const studioAsks=[
 ['I can carry the small gouaches over. Could you cover the van for the framed ones?','That works. I’ll mark the back of each frame so you know which way is up.','The glass is most of the weight. I can’t take it out for the trip.'],
 ['The old timetables have started curling. I’ve had flat cases made. Can you cover the trip?','The numbers add up. Send me a copy to keep.','I’ve paid for the cases already. Meet me a little closer on the truck.'],
 ['My aunt just filled the van with peaches. Can we hire someone to bring the oils downtown?','I can do that. I’ll give my aunt the good news.','I can pay the driver or the framer this week. I’ve already paid the framer.'],
 ['The prints are ready. I need a courier who’ll keep them flat.','That’ll do. I’ll put the prints in order tonight.','I lost an entire print to a bent corner last year. I’m sticking with this courier.'],
 ['The big acrylics won’t make the turn on my stairs. Could you cover a lift and a truck from Bay Ridge?','I can make that work. I’ll get the lift booked as soon as you sign.','The lift alone eats most of that. I can take on more now if I keep more of each sale.'],
 ['We rolled the quilt around a tube longer than my kitchen. Can you get it to Orchard Street?','Everyone at the table just nodded. Let’s put it in writing.','We’ve got four people splitting my end. Let’s try this instead.'],
 ['The files travel for free. The aluminum panels are another story. Can you cover freight?','I ran it twice. We’re good.','I still owe the print shop for the panels. I need a little more room.'],
 ['The diner series is dry at last. I’d like it out of my studio before I paint another chair into it.','Deal. I’ll stop touching up the chairs.','At that figure I’d have to drive them over one at a time. How about this?'],
 ['The printer can release the neon series today if we sort out delivery.','We’ve got a plan. I’ll call the printer.','The printer charges by the day for storage. This is where I land.'],
 ['The loading dock is ours for an hour on Friday. Could you book the truck?','That leaves me enough to hire a second pair of hands.','One person can’t get those panels off the truck. I have to pay for help.'],
 ['I’ve packed the birds in shallow drawers. Will you cover the courier from Astoria?','Good. I can get back to the block now.','The drawers have to travel flat. I’ve only found one driver who’ll do it.'],
 ['We have to clear the gym before the roof crew starts. Can you take care of the move?','I’ll tell my sister she can have the ring back.','The driver has to come before practice. That early slot costs extra.'],
 ['I’ve wrapped the woodcuts against the rain. Can we split the work of getting them downtown?','Yes. I’ll take the morning off and meet the driver.','I’d be giving up two nights of teaching to cover that much.'],
 ['My cousins stitched the travel sleeves by hand. Can you handle the trip itself?','That works for all of us. I’ll send the inventory.','My cousins get paid first. I need to keep some of the sale for myself.'],
 ['The crew takes down the plywood on Friday. Can you have a truck waiting?','Done. I’ll mark the panels before they pull the screws.','I have to pay two guys to get those panels down. Try these numbers.'],
 ['The pastels have to ride upright. Can you get them here from Elmhurst?','Yes. I’ll number the cases by floor.','The driver needs a rack for the glass. That’s the part I can’t trim.'],
 ['The class helped pack the cyanotypes. Can the gallery pay the courier?','That’ll work. The kids want to draw you a packing list.','I’m saving enough for the next batch of paper. Can you meet me here?'],
 ['I’ve run out of space between the maps and the frames. Will you cover the trip from Park Slope?','Yes. For once I know exactly where these are going.','I tried the cheapest mover once. He stacked my frames under a piano.'],
 ['I’ve counted every ceramic pear twice. Can you cover a van with proper padding?','I’ll take it. I’ll count the pears once more for luck.','The quote includes breakage cover. I won’t send a box without it.'],
 ['The last batch of screenprints is drying. Could you cover the pickup from the Bronx?','That lands right on time. I’ll give the driver your address.','The shop wants its deposit back before I can hire a van. Can we do this?'],
 ['The mosaics are heavier than they look. Can you arrange the trip from Queens?','That covers it. I’ll pack the corners tonight.','I need a second mover. My aunt has firmly retired from lifting tiles.'],
 ['I’ve got a ride for the paintings as far as the ferry. Can you handle the rest?','That’s fair. I’ll check the tides and get moving.','The ferry alone won’t get them to your door. Here’s what the driver quoted.'],
 ['The watercolors are framed. Delivery from Flushing is the last loose end.','I can do that. I’ll send the flowers first.','I’m trying to keep enough for the bookbinder. Would this work?'],
 ['The fixtures need a padded crate with a separate tray for the wiring. Can you cover transport?','We’re set. I’ll label the cables before I close the crate.','I can save on packing. I can’t save on the electrician who disconnects the work.']
];
