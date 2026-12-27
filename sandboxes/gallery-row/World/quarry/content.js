// Script and balance extensions for the first tab. Source text stays intact in cast.json.
import drafts from './cast.json' with {type:'json'};
import {DIALOGUE} from './lines.js';
export {WORKS} from './works.js';
export const PLAYER=drafts.you;
export const COLLECTORS=['bob','stella','ethan','andy','julia','sam','nia','teo'];
export const ARTISTS=['ruby','may','ines','kit'];
const list=s=>s.split('|');
function taste(styles,subjects,dislikes,media,colors,tones,budget,motivation,need,pitch,sensitivity,openness,impulse,reputation,reliance){
 return {styles:list(styles),subjects:list(subjects),dislikes:list(dislikes),media:list(media),colors:list(colors),tones:list(tones),
  budget,motivation,need,pitch,sensitivity,openness,impulse,reputation,reliance};
}
const buyers={
 bob:{
  job:'Fisherman',traits:['Wistful','Gruff at first'],interests:['Fishing','Grandchildren'],
  schedule:[[6,'waterfront'],[18,null]],
  hello:'Your gran used to let me look around in my work boots. Hope you don’t mind.',
  returning:'Boats are in. Got a minute before I head up the hill.',
  taste:taste('Impressionism|Realism|Expressionism','maritime|boats','abstract|urban life','Linocut|Oil','blue|red|teal|cream','nostalgic|quiet|wistful',[1600,2850],'gift','A gift for my kid’s first home','personal',.6,.29,.63,.08,.81)
 },
 stella:{
  job:'Former investment banker',traits:['Direct','Private'],interests:['Auction records','Neighborhood projects'],
  schedule:[[10,'street'],[12,'insurance'],[15,'waterfront'],[19,null]],
  hello:'Stella. I’m new to town. Do you keep records of what actually sells?',
  returning:'I left my spreadsheet at home. Let’s see how long that lasts.',
  taste:taste('Minimalism|Expressionism|Abstract Expressionism|Contemporary Figurative','architecture|identity|abstract|urban life','fruit','Photography|Gouache|Oil','black|amber|violet|blue','bold|quiet|wistful',[1200,5200],'investment','A first acquisition with a history I can verify','market',.22,.8,.18,.95,.38)
 },
 ethan:{
  job:'Insurance agent',traits:['Reserved','Self-deprecating'],interests:['His cat','Snorkeling'],
  schedule:[[8,'insurance'],[18,null]],
  hello:'Oh. I thought you were here about a deductible. Sorry, that’s usually how these things start.',
  returning:'Glad you came by. I was about to alphabetize the forms again.',
  taste:taste('Realism|Impressionism','mountain|landscape','urban life|portraiture','Photography','green|blue|gold','quiet|wistful',[850,2180],'escape','A distant view for my office','emotion',.73,.27,.26,.08,.68)
 },
 andy:{
  job:'Interior designer',traits:['Outgoing','Particular'],interests:['Gardening','Boat races'],
  schedule:[[8,'steps'],[18,null]],
  hello:'Hi! Andy. I’ve got a client with a great wall and terrible overhead lights.',
  returning:'You caught me between appointments. Show me what came in!',
  taste:taste('Realism|Impressionism','landscape|still life|garden|nature','abstract|portraiture','Oil|Gouache|Linocut','green|pink|yellow|blue','warm|bright|quiet',[1250,3650],'decoration','A landscape or still life for a client','space',.46,.18,.45,.33,.51)
 },
 julia:{
  job:'Barista',traits:['Curious','Cautious'],interests:['City life','New coffees'],
  schedule:[[7,'cafe'],[19,null]],
  hello:'Hey, stranger. How’s life on the other side of the counter?',
  returning:'I tried that thing you used to do with the milk. Still looks like a potato.',
  taste:taste('Impressionism|Surrealism','urban life|windows|garden|nature','portraiture','Gouache|Oil|Photography','pink|violet|yellow|blue','dreamy|bright|playful',[320,685],'identity','A little city dream on a barista’s savings','story',.94,.78,.34,.18,.86)
 },
 sam:{
  job:'Yoga instructor',traits:['Easygoing','Observant'],interests:['Breathwork','Tides'],
  goal:'Open a yoga studio near home with a view that reminds him of Goa.',
  schedule:[[7,'waterfront'],[10,'steps'],[13,'cafe'],[16,null]],
  hello:'Feel that breeze? Closest thing I’ve found to Goa within a day’s drive of my folks.',
  returning:'I’ve got a little time before class. How’s the gallery?',
  taste:taste('Minimalism|Realism|Abstract Expressionism','landscape|maritime|abstract|forest','urban life','Linocut|Gouache|Photography','green|blue|cream','quiet|dreamy',[550,1950],'business','A calm focal point for the yoga studio','technique',.57,.86,.38,.09,.55)
 },
 nia:{
  name:'Nia Brooks',job:'Music teacher',traits:['Warm','Reflective'],interests:['Piano duets','Twilight walks'],
  goal:'Find one picture for the music room she inherited.',history:'Nia gives piano lessons in her grandmother’s old music room.',
  schedule:[[9,'cafe'],[12,'street'],[15,'steps'],[17,null]],
  hello:'I teach piano. I’m looking for something to hang where the kids can see it while they wait.',
  returning:'I had a cancellation. A whole half hour of quiet.',
  taste:taste('Impressionism|Realism','windows|dusk','abstract|portraiture','Gouache|Oil','amber|blue|green|gold','warm|wistful|quiet',[900,3620],'memory','The light in my grandmother’s music room','emotion',.43,.44,.29,.16,.66)
 },
 teo:{
  name:'Teo Cruz',job:'Theater usher',traits:['Sincere','Careful'],interests:['Cooking','Evening walks'],
  goal:'Make his first apartment feel lived in.',history:'Teo just moved into a place of his own above a shop.',
  schedule:[[8,'street'],[10,null],[13,'steps'],[15,null],[16,'street'],[20,null]],
  hello:'I’ve never bought an original before. Can I look around for a bit?',
  returning:'Couch is in. I finally know which wall I’ll be looking at.',
  taste:taste('Impressionism|Realism','windows|architecture','abstract','Gouache|Photography|Oil','amber|blue|yellow','warm|bright|wistful',[480,1510],'home','A first piece for my new apartment','space',.85,.37,.24,.12,.91)
 }
};

const artists={
 ruby:{
  name:'Ruby O’Connell',job:'Printmaker',studio:'waterfront',schedule:[[8,'waterfront'],[17,null]],
  history:'In Astoria, Ruby kept a notebook of bird calls she could hear above the train.',
  traits:['Exacting','Dry humor'],interests:['Bird calls','Fishing boats'],
  goal:'Cut a field guide to the cove from memory.',
  hello:'Careful of the ink. I’m Ruby. Those gulls give me about three seconds to get the feet right.',
  returning:'You can turn that block over. Easier to see what I’ve cut away.',
  career:{medium:'Linocut',style:'Expressionism',themes:['Birds','Working boats'],stage:'Regional following',affiliations:['Astoria Print Club'],
   approach:'Let me check the captions and give the prints room to breathe.',
   technical:81,originality:65,consistency:77,ambition:61,productivity:78,market:34,critical:42,need:53,reliability:90,
   freedom:65,commercial:48,confidence:68,loyalty:82,sensitivity:39,risk:47}
 },
 may:{
  name:'May Lin',job:'Gouache painter',studio:'steps',schedule:[[9,'steps'],[18,null]],
  history:'May learned to paint windows on the landings where her mother took cigarette breaks in Two Bridges.',
  traits:['Discreet','Inquisitive'],interests:['Window light','Architecture'],
  goal:'Make a series of anonymous windows that leads into abstraction.',
  hello:'Stand here for a second. See how the water changes the color of the window above the café?',
  returning:'The light moved again. Good thing I’ve got another sheet of paper.',
  career:{medium:'Gouache',style:'Impressionism',themes:['Windows','Privacy'],stage:'Emerging',affiliations:[],
   approach:'Show me the label before it goes up. No street numbers.',
   technical:68,originality:85,consistency:57,ambition:81,productivity:71,market:21,critical:48,need:76,reliability:66,
   freedom:92,commercial:39,confidence:42,loyalty:63,sensitivity:77,risk:86}
 },
 ines:{
  name:'Inés Mercado',job:'Oil painter',studio:'cafe',schedule:[[10,'cafe'],[17,null]],
  history:'Inés painted the bruised fruit her aunt brought home from the market in East Harlem.',
  traits:['Generous','Practical'],interests:['Family recipes','Markets'],
  goal:'Sell a series of Sunday lunches with her aunt.',
  hello:'Inés. I paint the fruit, then we eat it. It’s a good arrangement.',
  returning:'My aunt says you’re too thin. She says that about everybody.',
  career:{medium:'Oil',style:'Impressionism',themes:['Kitchen tables','Family'],stage:'Local favorite',affiliations:['East Harlem market co-op'],
   approach:'Invite the neighbors. My aunt gets the front seat.',
   technical:76,originality:64,consistency:86,ambition:69,productivity:55,market:55,critical:23,need:86,reliability:83,
   freedom:48,commercial:89,confidence:87,loyalty:74,sensitivity:43,risk:29}
 },
 kit:{
  name:'Kit Doyle',job:'Photographer',studio:'insurance',schedule:[[11,'insurance'],[19,null]],
  history:'Kit photographed strangers in Sunnyside before dawn, letting shadows protect their identities.',
  traits:['Patient','Guarded'],interests:['Early trains','Hand coloring'],
  goal:'Earn a place for hand-colored landscapes alongside the city prints.',
  hello:'Kit. I’m using the office after the morning rush. That window faces north, so the light holds steady.',
  returning:'Glad you’re here. Fresh prints on the drying rack.',
  career:{medium:'Photography',style:'Realism',themes:['Anonymity','Distance'],stage:'Critics’ pick',affiliations:['Sunnyside Darkroom'],
   approach:'No names on the contact sheet. Keep the edition prices steady.',
   technical:87,originality:80,consistency:61,ambition:91,productivity:61,market:28,critical:67,need:65,reliability:72,
   freedom:83,commercial:72,confidence:39,loyalty:45,sensitivity:84,risk:74}
 }
};
export const PEOPLE={};
for(const [id,person] of Object.entries({...buyers,...artists})){
 const draft=drafts[id],role=person.career?'artist':draft?.role==='Neighbor'?'neighbor':'collector';
 PEOPLE[id]={id,role,name:draft?.name,history:draft?.history,goal:draft?.ambition,...person,dialogue:DIALOGUE[id]};
 if(person.career)person.career.goal=person.goal;
 if(draft?.seed)PEOPLE[id].hello=draft.seed;
 if(draft?.callback)PEOPLE[id].returning=draft.callback;
}

// Each row is an independent relationship. Order within each pair does not imply priority.
export const EDGES=[
 ['bob','ruby','fishing friends',.96],['bob','andy','sailing club',.88],['bob','teo','neighbors',.78],
 ['stella','kit','acquaintances',.71],['stella','andy','client',.83],['stella','nia','neighbors',.74],
 ['ethan','kit','shared workspace',.9],['ethan','sam','client',.67],['ethan','teo','neighbors',.62],
 ['andy','ines','design clients',.93],['andy','nia','school friends',.8],['andy','sam','studio design',.75],
 ['julia','may','friends',.93],['julia','ines','shared workspace',.84],['julia','teo','former coworkers',.86],
 ['julia','sam','regular customer',.7],['sam','ruby','morning walks',.85],['sam','may','neighbors',.62],
 ['nia','may','former classmates',.89],['nia','teo','music lessons',.66],['teo','may','neighbors',.85],
 ['teo','kit','theater regular',.65],['may','ines','mentorship',.81],['kit','ruby','print exchange',.8]
].map(([from,to,type,strength])=>({from,to,type,strength}));

export {RESPONSES} from './lines.js';
