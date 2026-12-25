
'use strict';
// Stable numeric IDs link the catalog, portraits, conversations, story and native tour.
const artists=[
 {name:'May Lin',home:'Two Bridges',medium:'Gouache',trait:'Observant',bio:'May paints from the landings where her mother took cigarette breaks. She keeps the windows anonymous.',quote:'A landlord once asked for the addresses of every window. What would you have told him?',want:0,yes:'Give me the wall labels before they go to print.',titles:['No. 6, Rear','Three Late Lights'],prices:[3400,4000]},
 {name:'Leon Bell',home:'Bedford-Stuyvesant',medium:'Collage',trait:'Exacting',bio:'A night-shift typesetter, Leon cuts up obsolete bus timetables. He squares every edge with his father’s line gauge.',quote:'I’ve had a handshake deal. I spent six months chasing my half.',want:1,yes:'Put that on paper and I’ll bring my line gauge.',titles:['Crosstown','Last Transfer'],prices:[3600,2800]},
 {name:'Inés Mercado',home:'East Harlem',medium:'Oil',trait:'Generous',bio:'Inés paints the fruit that arrives bruised at her aunt’s market. On Sundays the still lifes become lunch.',quote:'My aunt saved every bruised orange I painted. Will she feel at home here?',want:2,yes:'Save her a seat up front. She’ll bring enough for everyone.',titles:['Half a Dozen','Sunday Flowers'],prices:[3200,3800]},
 {name:'Kit Doyle',home:'Sunnyside',medium:'Photography',trait:'Private',bio:'Kit photographs strangers before the city wakes. A print stays in the darkroom until every face has dissolved.',quote:'Someone wanted the name of the man on the platform. I won’t give it out.',want:0,yes:'All right. No names on the wall, and I’ll check the captions.',titles:['First Local','East in Fog'],prices:[2400,3000]},
 {name:'Dalia Nassar',home:'Bay Ridge',medium:'Acrylic',trait:'Independent',bio:'Dalia tapes a brush to her forearm to record the arcs of a shoulder recovering from injury. She refuses a tidy ending.',quote:'My last dealer sold a story about recovery. I want to choose the words this time.',want:0,yes:'Leave me the last hour before the opening and a pencil.',titles:['Full Reach','Low Tide'],prices:[4800,4600]},
 {name:'Ruth Booker',home:'Harlem',medium:'Textile',trait:'Collective',bio:'Ruth turns worn transit uniforms into woven maps. Three retired conductors still help her get the routes right.',quote:'A quilt takes four hands, sometimes eight. Who gets the microphone?',want:2,yes:'We’ll all be there. Make room for the sewing circle.',titles:['Night Route','Stairwell Choir'],prices:[5200,4400]},
 {name:'Joon Park',home:'Long Island City',medium:'Digital',trait:'Pragmatic',bio:'Joon models the knots in his father’s fishing line. He can price render time to the cent and has learned to ask for it.',quote:'Rent on my studio machine is due Friday. When do the checks clear?',want:1,yes:'Same day works. I’ll send the master files tonight.',titles:['Slip Loop','Light Leak'],prices:[5800,5000]},
 {name:'Eve Pike',home:'Red Hook',medium:'Oil',trait:'Restless',bio:'Eve paints rooms just after people leave. She has a waiting list and no patience for another quiet preview.',quote:'Can you get strangers talking in front of a painting of an empty room?',want:2,yes:'I’ll start by asking who they think just left that diner.',titles:['Check, Please','Last Swim'],prices:[6000,5600]}
];
const works=artists.flatMap((a,i)=>a.titles.map((name,k)=>({id:i*2+k,a:i,name,price:a.prices[k],medium:a.medium})));
const people=[
 {name:'Nia Brooks',job:'Music teacher',trait:'Reflective',cap:3800,likes:[0,2,5],style:0,intro:'I keep thinking about the windows in my grandmother’s kitchen.',clue:'Give me a little time and space. I need to see it there, over the piano.',buy:'That’s the light. Could you wrap it for the train?',leave:'You turned this into a test. I’m going to leave.',bio:'Saving for one picture for the music room she inherited. Her students get the first look.'},
 {name:'Ken Mori',job:'Art advisor',trait:'Analytical',cap:5400,likes:[1,3,6],style:1,intro:'My client hates surprises, especially on invoices.',clue:'I need the process, the artist’s share and a firm price. Then I can make the call.',buy:'That gives me everything for the file. We’ll take it.',leave:'You’ve given me a deadline instead of an answer. We’re done.',bio:'A former registrar who spots the one line missing from a consignment agreement.'},
 {name:'Vera Hale',job:'Hotel collector',trait:'Decisive',cap:6800,likes:[0,4,7],style:2,intro:'You have until the car gets here. Which one?',clue:'Choose one for the lobby. I need a decision before the car gets here.',buy:'Good. I’ll put it where the doorman can see it.',leave:'I asked for a decision. My car is here.',bio:'A hotelier collecting for a new lobby. She remembers when her father had to use the service door.'},
 {name:'Samir Aziz',job:'Sound editor',trait:'Curious',cap:3600,likes:[1,3,5],style:1,intro:'What did this sound like while they made it?',clue:'I buy the process. Tell me what their hands actually did.',buy:'I can almost hear it. Let’s do the paperwork.',leave:'Keep the pitch. I came to listen.',bio:'An obsessive field recordist putting together a room for late-night listening.'},
 {name:'Priya Rao',job:'Design advisor',trait:'Time-conscious',cap:5900,likes:[2,4,6],style:2,intro:'I have a bare wall and a client arriving at six.',clue:'Just tell me what you’d hang. I can buy it right now.',buy:'Sold. You saved me a second trip.',leave:'The deadline passed while we were talking.',bio:'She designs waiting rooms and refuses to call the art a finishing touch.'},
 {name:'Lenny Watts',job:'Retired printer',trait:'Sentimental',cap:4200,likes:[0,1,5],style:0,intro:'Still smells like wet ink in here. Or maybe that’s just me.',clue:'I spent forty years behind that counter. Give me a minute to take it in.',buy:'I’ll pick it up tomorrow. I still have a key.',leave:'I didn’t give you the keys for this. I’m done coming by.',bio:'The last tenant of your storefront. He printed birth announcements, eviction notices and a poetry magazine here.'},
 {name:'Jo Winters',job:'Book designer',trait:'Meticulous',cap:4600,likes:[1,3,7],style:1,intro:'I get too close. Occupational hazard.',clue:'I’m looking for a reason that edge is there. Walk me through the technique.',buy:'That edge is going to keep me up all night. Yes.',leave:'I asked about the work. You gave me an ultimatum. I won’t be back.',bio:'Jo designs dust jackets. She admires things that still work from the other side of a train.'},
 {name:'Teo Cruz',job:'First-time buyer',trait:'Cautious',cap:3200,likes:[0,2,3],style:0,intro:'Do people come in here just to look?',clue:'Could I sit with it for a minute before I decide?',buy:'My first one. Can I take a picture before you wrap it?',leave:'This was exactly what I was afraid of. I won’t come back.',bio:'He saved his first year of tips from the café. His blank wall has five taped paper outlines.'}
];
const hostPlans=[
 {name:'Host',cost:1400,limit:1},
 {name:'Senior host',cost:2400,limit:2},
 {name:'Client director',cost:3400,limit:3}
];
const staff=[
 {name:'Cleo Price',job:'Gallery host',cost:hostPlans[0].cost},
 {name:'Omar Vega',job:'Sales assistant',cost:2100,bonus:'After you ask a question, Omar can follow up as a visitor leaves. He can close up to two sales a month.'}
];
const fixtures=[
 {name:'Walnut bench',cost:1100,bonus:'Visitors stay 3 days longer.'},
 {name:'Ficus tree',cost:650,bonus:'Guests arrive a day sooner.'},
 {name:'Inquiries desk',cost:1800,bonus:'A chance for another inquiry on day 16 after a successful recommendation.'},
 {name:'Sculpture plinth',cost:2400,bonus:'Gain 1 extra reputation per in-person sale.'}
];
const modes=[['Easy',32000],['Standard',18000],['Hard',9000],['Sandbox',0]];
const months='January February March April May June July August September October November December'.split(' ');
const fairs=['Essex Print Room','Gowanus Works','Queens Paper Fair','Pier 33','Canal Print Hall','Bronx Open Studios','Greenpoint Hall','Harlem Yard','Atlantic Rooms','Ridgewood Exchange','Bowery Salon','Winter Arcade'];
const pitches=['You approve every wall label.','We split each sale 50/50 that day.','Let’s host a public artist talk.'];
const chapters=[
 ['The spare key','Lenny slid a brass key across the print counter. On the tag he wrote, “Keep one wall for the block.” His old customers are outside with folding chairs. Vera’s hotel wants a private preview tonight.', 'Host the neighbors',-400,4,'Rent the room to Vera',900,1,
 'Someone leaves a chair for the next visitor.','A hotel van pulls up before the paint is dry.'],
 ['A chair by the window','Nia wants her students to hear the gallery before they see it. A listening session would take the same Saturday morning a design firm wants for a photo shoot.', 'Invite the class',-300,4,'Book the shoot',1000,0,
 'The students clap once to measure the room.','A stylist takes the chair out of frame.'],
 ['The bottom drawer','Inés and Leon find Lenny’s neighborhood negatives. No one signed a release. A magazine will pay for the empty storefronts. Neighbors want time to identify the people in the other pictures.', 'Print contact sheets for the neighbors',-600,5,'License empty storefronts',1250,1,
 'Someone recognizes a long-lost cousin’s coat.','The first proof arrives without a single face.'],
 ['Permission to look','May recognizes her mother’s window in the archive. She asks for an evening to hang her own version. A hotel curator offers a paid installation with May’s approval.', 'Give May the keys',-450,4,'Take the commission',1400,1,
 'She hangs the picture a handspan lower than you would.','May keeps the street number off the label.'],
 ['Two sides of the aisle','There’s one hour left at the fair. Ruth wants the conductors to show how they made the quilts. Ken’s clients want the booth to themselves.', 'Share the booth',-700,5,'Run a private viewing',900,2,
 'The conductors draw a new subway map in chalk.','One client waits until closing to ask about the stitching.'],
 ['Waterline','A downpour floods the print shop cellar. The work is safe upstairs. Your one dry room can house the neighborhood archive, or a production crew willing to pay for shelter.', 'Dry the archive',-550,5,'Lease the dry room',1200,0,
 'A line of photographs dries between the windows.','The archive goes into storage across the river.'],
 ['The thin month','July empties the block. Your bookkeeper finds two ways to cover a slow week. Run a low-cost print workshop or host a dinner for advisors who rarely come downtown.', 'Teach the workshop',350,3,'Host the advisors',1500,0,
 'A child prints the fire escape upside down.','The last advisor stays to help with the dishes.'],
 ['Folding chairs','Nia has a permit to close the street for one afternoon. A hotel brand will cover the music if it gets every seat in the front row.', 'Leave the front row open',-850,6,'Reserve the front row',1250,1,
 'An audience spills onto the stoops.','Every seat is taken before the first note.'],
 ['The envelope','Vera’s office offers to underwrite the winter show. The catch is a brass plaque bearing the Hale name. Lenny’s tag still hangs from your key ring.', 'Pass the hat instead',200,4,'Accept the plaque',2500,-1,
 'Forty-three names go into the program.','The plaque is surprisingly heavy.'],
 ['Return address','A museum asks to borrow the archive. A local library is ready to display it for free. Both need the same wooden crates by dawn.', 'Ship to the library',-650,5,'Collect a museum fee',1350,2,
 'A librarian puts the lowest print at child height.','A registrar insists on crediting every printer.'],
 ['One wall left','Four walls are booked for the anniversary. The fifth can carry anonymous neighborhood prints or a commission selected by the people who funded the show.', 'Hang the neighbors’ prints',-800,6,'Hang the commission',1800,1,
 'The artists arrive carrying their own hammers.','The collectors choose a picture of the old storefront.'],
 ['The fifth wall','Snow has buried the curb. The benefit guest list is full, and the block is lined up outside. Do you open the doors to everyone?', 'Let everyone in',-500,5,'Hold a ticketed benefit',1600,2,
 'Wet boots draw a winding path to the fifth wall.','The coat check fills with expensive black wool.']
];
const endings=[
 ['The open house','The spare key hangs in the library. Nia’s students lead the Saturday tours. When someone asks who runs the place, three people start answering at once.'],
 ['The fifth wall','Vera buys a print of the old storefront and lends it back. Beneath it, you hang a frame anyone on the block can fill. The first thing inside is a brass key.'],
 ['The Hale rooms','The hotel sends a car each Friday. It takes visitors downtown to see the gallery that changed the lobby. Beside the front door, Lenny’s handwritten tag still hangs from the key.']
];


// Sell two works by an artist to secure the next studio visit.
['Shade Index','Across the Alley','Punch Ticket','Wet Paste','Greenmarket','The Radish Bowl','Southbound','Roof Music','One Turn','Second Wind','Union Square','Loops and Lines','In Tension','Gravity Well','Intermission','Spin Cycle'].forEach((name,i)=>{
  const w=works[i];works.push({...w,id:i+16,name,price:w.price-200});
});
const lines=[
 ['The folding chair is still by the window.','The photos from opening night turn up in a hotel brochure.'],
 ['The students slip drawings under the door.','The photo assistant leaves a thank-you note on the print counter.'],
 ['The neighbors carry the contact sheets from stoop to stoop.','The magazine comes back with a familiar window on the cover.'],
 ['Visitors keep bending a little to see May’s picture.','The hotel sends a van for the next picture.'],
 ['One of the conductors sends everyone home with a patch.','The clients have started lending each other art.'],
 ['The negatives still curl where the clothespins were.','The boxes come back with Brooklyn storage labels still attached.'],
 ['A child brings the upside-down print to the party.','The advisors send over a case of wine and a thank-you note.'],
 ['A folding chair from the block party sits in the hall.','A reservation tag is still looped around a chair.'],
 ['The names spill onto a second page of the program.','The brass plaque catches the afternoon light.'],
 ['The librarian brings a notebook full of comments.','A registrar in white gloves unpacks the prints for you.'],
 ['A neighbor slips an unsigned print onto the wall at closing time.','A title card credits the patrons who paid for the last picture.']
];
const asks=[
 'What kind of light do you remember?','What will your client want in the file?','Which room is this for?','What do you listen for?','How much time do we have?','What do you remember about this place?','What do you look for up close?','Of course. What brought you in?'
];
const awards=[
 ['First red dot','Sell your first work.',s=>s.sold>0],
 ['Close listening','Ask each visitor a question.',s=>s.contacts.every(x=>x.known)],
 ['A full house','Represent all 24 artists.',s=>s.roster.length===24],
 ['A complete studio','Unlock every studio series.',s=>artists.every((_,i)=>countBy(s,i)>=2)],
 ['The long game','Sell three works to the same visitor.',s=>s.contacts.some(x=>x.bought.length>=3)],
 ['A room of your own','Install all four furnishings.',s=>s.items.length===4],
 ['In the black','Finish a month with $5,000 profit.',s=>s.history.some(x=>x.net>=5000)],
 ['Premier in NYC','Earn premier status after a full year.',s=>s.awarded]
];
