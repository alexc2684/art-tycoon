'use strict'

artists.push(
 {id:8,name:'Mika Santos',home:'Jackson Heights',medium:'Screenprint',trait:'Alert',bio:'Mika paints neon signs from the back seat after her mother’s late shift. She saves every reflection that makes a stranger look briefly at home.',quote:'My mother says the city never sleeps. It just changes who gets to turn on the light.',want:0,yes:'Give me the wall labels tonight. I want every block named.',titles:['Wet Signal','After the Last Train','Diner Blue','Rain Check'],prices:[2400,2800,3200,3600]},
 {id:9,name:'Marcus Reed',home:'Crown Heights',medium:'Acrylic',trait:'Measured',bio:'Marcus builds quiet color fields from paint mixed in his uncle’s old hardware cups. He is saving for a storefront where his niece can work after school.',quote:'A clean square can hold a whole argument. Don’t decorate it into silence.',want:1,yes:'Put the measurements in the contract and we can breathe.',titles:['Red Interval','Red Margin','Soft Voltage','Small Weather'],prices:[3000,3400,3800,4200]},
 {id:10,name:'Ruby O’Connell',home:'Astoria',medium:'Linocut',trait:'Patient',bio:'Ruby cuts birds from memory and keeps a notebook of the calls she hears over the elevated train. Her father taught her to sharpen the block, not the story.',quote:'The bird is not a symbol. It is a bird, and it still has somewhere to go.',want:0,yes:'Leave a little air around the print. It needs to fly.',titles:['Blue Crow','Cardinal','Woodland Map','Through the Trees'],prices:[2600,3000,3400,3800]},
 {id:11,name:'Mateo Ruiz',home:'Washington Heights',medium:'Oil',trait:'Restless',bio:'Mateo paints boxers and dancers from the same rehearsal room. His sister runs the gym, and he wants the building’s leaky roof fixed before winter.',quote:'Everybody wants the final round. I paint the breath before it.',want:2,yes:'Put the first piece where people have to turn their heads.',titles:['Southpaw Morning','Corner Bell','Two Counts','Floor Work'],prices:[3600,4000,4400,4800]},
 {id:12,name:'Akiko Sato',home:'Sunnyside',medium:'Woodcut',trait:'Steady',bio:'Akiko carves waves in the mornings and teaches printmaking at night. She sends money to a coastal town where her aunt still checks the seawall.',quote:'The ocean does not need me to make it dramatic. It already keeps receipts.',want:0,yes:'Leave the horizon low. Let the wall do some work.',titles:['Tide Grammar','Blue Break','Rock Shelf','Storm Coast'],prices:[2800,3200,3600,4000]},
 {id:13,name:'Zainab Okoye',home:'Flatbush',medium:'Textile',trait:'Attentive',bio:'Zainab layers patterned portraits from fabrics traded among cousins. Her younger brother is learning to read, and each sale pays for one more book in the house.',quote:'A pattern can be a face without asking the face to perform.',want:1,yes:'Put the family names in the program. They made half the color.',titles:['Sunday Pattern','Gold Thread','Kitchen Table','Family Weather'],prices:[3400,3800,4200,4600]},
 {id:14,name:'Nico Green',home:'Bushwick',medium:'Spray paint',trait:'Direct',bio:'Nico paints over construction plywood before the crews arrive. He is fighting a zoning hearing for the youth studio that gave him his first key.',quote:'The wall is temporary. The question is who gets to leave a mark before it goes.',want:2,yes:'Give me the corner and a deadline. I work better with both.',titles:['Green Fuse','Open Circuit','Signal Bloom','Overpass Color'],prices:[3000,3400,3800,4200]},
 {id:15,name:'Arjun Mehta',home:'Elmhurst',medium:'Pastel',trait:'Precise',bio:'Arjun draws buildings from bus windows and keeps a folder of every stairwell he has climbed. His parents are moving, so he is making one room feel permanent.',quote:'Architecture is a promise somebody has to keep walking up to.',want:1,yes:'Show the small studies too. The staircase starts there.',titles:['Corner Light','Four Windows','Up One Flight','Staircase North'],prices:[2600,3000,3400,3800]},
 {id:16,name:'Lila Baptiste',home:'Harlem',medium:'Cyanotype',trait:'Curious',bio:'Lila presses garden leaves and harbor weeds into blue paper. She is building a free field guide with the children who collect specimens beside the river.',quote:'Blue is not calm by default. Ask what it had to survive.',want:0,yes:'Keep the table clear. The kids need room to compare the leaves.',titles:['Cyan Garden','Night Leaves','Tidal Specimen','Blue Kelp'],prices:[3200,3600,4000,4400]},
 {id:17,name:'Claire Rosen',home:'Park Slope',medium:'Watercolor',trait:'Wry',bio:'Claire paints deserts and mountains from postcards her grandmother mailed without return addresses. She is trying to learn what family means when the map keeps changing.',quote:'The mountain is not lonely. We are the ones who showed up without a plan.',want:0,yes:'Hang them low enough for a kid to find the horizon.',titles:['Dry Country','Red Pass','Snow Line','White Range'],prices:[2800,3200,3600,4000]},
 {id:18,name:'Sol Reyes',home:'Lower East Side',medium:'Ceramic',trait:'Playful',bio:'Sol builds impossible clocks and fruit from clay, then gives the broken test pieces to a neighborhood repair club. Their rent is late, but the studio stays open for everyone.',quote:'Time is a bad landlord. I keep making things it cannot repossess.',want:2,yes:'Put the strawberry where the door can see it. It has a job.',titles:['Clock Orchard','Strawberry Hour','Big Shoes','Weather Walk'],prices:[4000,4400,4800,5200]},
 {id:19,name:'Devin Cole',home:'Mott Haven',medium:'Screenprint',trait:'Keen',bio:'Devin draws subway trains from the end of the platform. He is saving the first month’s rent for a print shop where teens can learn without a portfolio.',quote:'The train gives you three seconds. Make the line count.',want:1,yes:'List the route and the transfer. People trust what they can follow.',titles:['Lexington Local','Night Express','Chrome Line','Old Station'],prices:[3000,3400,3800,4200]},
 {id:20,name:'Parisa Darzi',home:'Jackson Heights',medium:'Mosaic',trait:'Patient',bio:'Parisa cuts ceramic into small bright pieces after her day job. Her aunt calls the garden wall a family calendar, and Parisa refuses to let the missing years stay blank.',quote:'Nothing is too small until you are the person fitting it back together.',want:0,yes:'Give the fragments a little distance. They need to be seen as choices.',titles:['Turquoise Grid','Blue Lattice','Mosaic Garden','Green Courtyard'],prices:[3600,4000,4400,4800]},
 {id:21,name:'Walter Finch',home:'Rockaway',medium:'Oil',trait:'Openhearted',bio:'Walter paints the water before sunrise and the harbor after the ferries leave. He is caring for his partner while their old house waits on a repair permit.',quote:'The horizon is not an escape route. It is the thing that keeps the room honest.',want:0,yes:'Put the harbor by the window. Let the boats keep moving.',titles:['First Swell','Low Water','Harbor Light','Pier Weather'],prices:[3200,3600,4000,4400]},
 {id:22,name:'Mina Kim',home:'Flushing',medium:'Watercolor',trait:'Tender',bio:'Mina paints flowers from the market before they wilt and birds from the sound outside her studio. She is making a book for her grandmother, one page at a time.',quote:'A bloom does not need a grand entrance. It needs the right hour.',want:0,yes:'Keep one quiet corner. The small birds will find it.',titles:['Paper Poppies','Window Bloom','Bird in Rain','Garden Chorus'],prices:[2400,2800,3200,3600]},
 {id:23,name:'Daniel Wu',home:'Chinatown',medium:'Sculpture',trait:'Inventive',bio:'Daniel folds metal into light sculptures in the repair shop his father left him. The electricity bill rises every month, so he designs each piece to use less than the last.',quote:'Light is a material. Treat it like rent and it tells you the truth.',want:1,yes:'Give me a dark wall and no apology for the shadows.',titles:['Low Lumen','Bright Fold','Night Plane','Orange Arc'],prices:[4400,4800,5200,5600]}
)

people.push(
 {name:'Ava Mercer',job:'Creative director',trait:'Open-minded',cap:5200,likes:[8,1,3,16],style:0,intro:'The rain made every sign look expensive tonight.',clue:'I need space to see what the piece does before I decide.',buy:'That reflection found me. I’ll take it.',leave:'You rushed the room. I’m not buying under pressure.',bio:'She is commissioning one work for a new studio and wants it to feel lived in, not branded.'},
 {name:'Gloria James',job:'Community lawyer',trait:'Exacting',cap:4800,likes:[9,5,12,2],style:1,intro:'I read the label before I look at the frame.',clue:'Tell me who made it, who gets paid and what changed along the way.',buy:'Now I can defend the choice to myself. Yes.',leave:'Details are not a mood. I’m leaving.',bio:'She buys one work each year for a tenant center where the walls have heard everything.'},
 {name:'Ethan Liang',job:'Restaurant owner',trait:'Decisive',cap:6200,likes:[8,11,21,0],style:2,intro:'I have one wall and a reservation in twenty minutes.',clue:'Pick the piece and make the case. I don’t need a parade.',buy:'That is the one. Send it to the restaurant.',leave:'I asked for a call, not a seminar.',bio:'He wants a work for the family restaurant after his father finally hands over the keys.'},
 {name:'Ravi Singh',job:'Sound designer',trait:'Reflective',cap:5600,likes:[10,15,19,3],style:0,intro:'The room has a pulse under the traffic.',clue:'Give me a minute. I want to hear what the image leaves open.',buy:'It has a rhythm I can live with. Wrap it.',leave:'You filled every quiet second. I’m done.',bio:'He is building a listening room for his sister, who lost her hearing and still loves vibration.'},
 {name:'Darius Cole',job:'Youth coach',trait:'Brisk',cap:4200,likes:[14,19,10,1],style:2,intro:'I coach at four and I buy before that.',clue:'Show me the strongest one and tell me why it belongs in the gym.',buy:'Good. The kids will argue about it.',leave:'We missed the window. I have a team waiting.',bio:'He is choosing a work for a boxing gym that stays open after school.'},
 {name:'Nour Haddad',job:'Museum registrar',trait:'Thorough',cap:6800,likes:[12,13,9,3],style:1,intro:'I can tell which frame has been moved twice.',clue:'I want the maker’s process, the materials and the exact condition.',buy:'That record is clean. I’ll make the call.',leave:'A vague answer is still an answer. No.',bio:'She is building a small collection for a public library and keeps every accession note.'},
 {name:'Finn Doyle',job:'Music producer',trait:'Decisive',cap:6000,likes:[14,8,18,2],style:2,intro:'The cap is staying on. The clock is not.',clue:'Choose one for the studio wall. I will know if you mean it.',buy:'That has the nerve. Put it on the invoice.',leave:'You hesitated past the beat. I’m out.',bio:'He wants a bright work above the mixing desk after a difficult record finally ships.'},
 {name:'Teresa Alvarez',job:'Retired nurse',trait:'Sentimental',cap:3600,likes:[10,13,21,0],style:0,intro:'I know a shoreline that looked just like this before the bridge.',clue:'Let me stand with it. I am buying a memory, not a speed test.',buy:'There. That is the morning I remember.',leave:'Please do not turn my memory into a deadline.',bio:'She is saving for one picture to give her grandson when he moves into his first apartment.'},
 {name:'June Park',job:'Book editor',trait:'Curious',cap:5000,likes:[15,17,22,1],style:1,intro:'The paper has a better argument than most manuscripts.',clue:'I want to know why this detail survived the edit.',buy:'That answer was worth the wall space. Yes.',leave:'You skipped the good part. I’m not ready.',bio:'She is looking for a work to mark the book that got her through a year of revisions.'},
 {name:'Leonard Price',job:'Bow tie maker',trait:'Decisive',cap:5800,likes:[11,18,23,3],style:2,intro:'I have a wedding party downstairs and one blank wall upstairs.',clue:'Give me the boldest choice. I can handle the color.',buy:'Exactly. It will make the room stand up.',leave:'I asked for bold. You gave me options.',bio:'He is opening a fitting room with his late husband’s sewing table at the center.'},
 {name:'Yuki Tanaka',job:'Architect',trait:'Attentive',cap:6400,likes:[12,15,17,2],style:1,intro:'The light is doing more work than the track fixtures.',clue:'Explain the material and the edge. I notice both.',buy:'That construction will hold. I’m in.',leave:'A beautiful answer without a detail is not enough.',bio:'She is selecting a work for a public stairwell designed to welcome people who avoid elevators.'},
 {name:'Caleb Moore',job:'Union electrician',trait:'Practical',cap:4600,likes:[23,14,19,0],style:2,intro:'I fixed the lights on the way in. You are welcome.',clue:'Point to the one that earns its place and give me the number.',buy:'That is clear. I like clear.',leave:'You made a simple choice heavy. I’m gone.',bio:'He wants a sculpture for the shop where apprentices learn to make old buildings safe.'},
 {name:'Marisol Vega',job:'Food writer',trait:'Warm',cap:4000,likes:[8,10,22,3],style:0,intro:'The red in that print tastes like a late dinner.',clue:'I need room to remember the dish before you tell me what to buy.',buy:'Yes. That one has a little hunger in it.',leave:'You hurried the memory out of the room.',bio:'She is buying a work for the kitchen where she writes recipes with her mother.'},
 {name:'Ifeoma Okafor',job:'School principal',trait:'Firm',cap:5400,likes:[13,14,9,1],style:2,intro:'I have a hallway and a very short faculty meeting.',clue:'Choose the work that can hold a hundred different opinions.',buy:'That will start a conversation. Send the paperwork.',leave:'The meeting won. Maybe next month.',bio:'She is choosing art for a school hallway where students wait for difficult news.'},
 {name:'Arthur Bell',job:'Watch repairer',trait:'Patient',cap:3800,likes:[18,20,12,2],style:0,intro:'A clock can be wrong and still be useful.',clue:'Give me a quiet minute with it. I do my best thinking slowly.',buy:'It keeps better time than most people. I’ll take it.',leave:'You made me rush a thing built for patience.',bio:'He is buying a work for the bench where his daughter learned to repair her first watch.'},
 {name:'Noah Santos',job:'Photo editor',trait:'Analytical',cap:6800,likes:[8,11,23,0],style:1,intro:'The orange hat is not subtle. I respect that.',clue:'Show me the crop, the material and the decision behind the glare.',buy:'That is a frame I can stand behind. Done.',leave:'You skipped the evidence. I’ll keep looking.',bio:'He is choosing a work for a newsroom where every image gets questioned before it runs.'}
)

asks.push(
 'Which reflection did you trust?',
 'What detail would you defend in court?',
 'Which wall gets the call?',
 'What sound should this leave behind?',
 'What belongs above the ring?',
 'Who can verify the material?',
 'Which one has the nerve?',
 'What morning are you carrying?',
 'Why did that detail survive?',
 'What should the room remember?',
 'How does the edge hold?',
 'Which piece earns the circuit?',
 'What flavor is hiding in the red?',
 'Which work can start an argument?',
 'What keeps time here?',
 'What would you crop last?'
)

const firstWorks=[
 ['Wet Signal','After the Last Train'],['Red Interval','Red Margin'],['Blue Crow','Cardinal'],['Southpaw Morning','Corner Bell'],
 ['Tide Grammar','Blue Break'],['Sunday Pattern','Gold Thread'],['Green Fuse','Open Circuit'],['Corner Light','Four Windows'],
 ['Cyan Garden','Night Leaves'],['Dry Country','Red Pass'],['Clock Orchard','Strawberry Hour'],['Lexington Local','Night Express'],
 ['Turquoise Grid','Blue Lattice'],['First Swell','Low Water'],['Paper Poppies','Window Bloom'],['Low Lumen','Bright Fold']
]
const secondWorks=[
 ['Diner Blue','Rain Check'],['Soft Voltage','Small Weather'],['Woodland Map','Through the Trees'],['Two Counts','Floor Work'],
 ['Rock Shelf','Storm Coast'],['Kitchen Table','Family Weather'],['Signal Bloom','Overpass Color'],['Up One Flight','Staircase North'],
 ['Tidal Specimen','Blue Kelp'],['Snow Line','White Range'],['Big Shoes','Weather Walk'],['Chrome Line','Old Station'],
 ['Mosaic Garden','Green Courtyard'],['Harbor Light','Pier Weather'],['Bird in Rain','Garden Chorus'],['Night Plane','Orange Arc']
]
for(let j=0;j<16;j++){
  for(let k=0;k<2;k++){
    const a=8+j
    const id=32+j*2+k
    works.push({id,a,name:firstWorks[j][k],price:artists[a].prices[k],medium:artists[a].medium})
  }
}
for(let j=0;j<16;j++){
  for(let k=0;k<2;k++){
    const a=8+j
    const id=64+j*2+k
    works.push({id,a,name:secondWorks[j][k],price:artists[a].prices[k+2],medium:artists[a].medium})
  }
}
