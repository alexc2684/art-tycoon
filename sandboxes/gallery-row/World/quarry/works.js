// Permanent IDs are save keys. A release of -1 is inherited, 0 is at the studio,
// and positive numbers order future releases for that artist.
const mediums={may:'Gouache',ines:'Oil',ruby:'Linocut',kit:'Photography'};
const split=s=>s.split('|');
const works=[];
function work(id,title,artist,visual,price,release,size,style,subject,palette,tone,abstraction,complexity,keywords,description){
 const subjects=split(subject),tags=split(keywords);
 const asset=typeof visual==='number'?'w'+visual:visual;
 const base=release===-1?2020:2025;
 works.push({id,title,artist,asset,price,cost:release===-1?0:Math.round(price*(size==='Large'?.58:.54)/5)*5,
  release,size,year:release>0?2026:base,medium:mediums[artist],style,subjects,colors:split(palette),
  tone,abstraction,complexity,tags,description,
  weights:Object.fromEntries(subjects.map((key,i)=>[key,[1,.8,.6][i]??.4]))});
}

// The three paintings already in the room and a fourth tucked into the flat file.
work('bay','Last Light','may','cove-window',3400,-1,'Large','Impressionism','maritime|landscape|windows','blue|violet|amber','wistful',.25,.56,'home|gift|memory|dusk',
 'One square of yellow holds the whole shoreline together. May painted the cottage at dusk, then waited on the rocks for someone to turn the lamp on.');
work('fruit','Three Pears','ines','cove-fruit',3200,-1,'Large','Impressionism','still life|domestic life|fruit','yellow|violet|green','warm',.18,.72,'decoration|home|memory|kitchen',
 'Inés set the fruit on her aunt’s striped tea towel. The deep violet between the pears came from a bruise she’d meant to leave out.');
work('boat','The Red Sail','ruby','cove-boat',2800,-1,'Medium','Expressionism','maritime|boats|landscape','red|teal|cream','nostalgic',.28,.84,'gift|home|memory|fishing',
 'Ruby carved the wake first, taking tiny curls out of the block with a V-shaped blade. The little boat rides low in the water, on the way home with a full hold.');
work('moon','A Night Crossing','ruby',41,1750,-1,'Small','Realism','maritime|landscape|nature','blue|cream|gold','quiet',.14,.66,'gift|home|memory|night',
 'Your grandmother kept this proof in its tissue. Ruby left the moon uninked, so the same paper shines through in each broken line of its reflection.');

// Ruby O’Connell • linocuts
work('cardinal','The Winter Feeder','ruby',37,480,0,'Small','Realism','nature|birds|garden','red|black|cream','warm',.23,.69,'gift|decoration|home',
 'A northern cardinal holds still among the berries. Ruby printed the red first and cut around every seed before rolling black ink over the same block.');
work('headland','At the Foot of the Quarry','ruby',72,1360,0,'Medium','Impressionism','maritime|landscape|nature','blue|cream|green','brisk',.29,.79,'gift|escape|home|business',
 'The ledge is nearly black against the surf. Look closely at the spray and you can see the exact moment Ruby lifted the blade out of the block.');
work('fox','The Long Way Round','ruby',68,880,0,'Medium','Realism','nature|landscape|forest','red|cream','playful',.24,.58,'gift|decoration|home',
 'A fox cuts across a stand of trees. Ruby drew it from the footprints behind her cabin, then printed a single rusty color on oat paper.');
work('cherry','Low Sun, High Water','ruby',40,1880,1,'Large','Expressionism','maritime|landscape|nature','red|teal|cream','bold',.47,.88,'investment|gift|business|weather',
 'Ruby saved one clean circle of vermilion for the sun. All the motion comes from short, hooked cuts that point against the swell.');
work('crow','American Crow, 5 a.m.','ruby',36,1120,2,'Medium','Expressionism','nature|birds|identity','blue|black|cream','bold',.3,.7,'identity|business|memory',
 'Four rough calls from a bare branch woke the whole inn. Ruby used the gaps between those calls to space the cuts in the crow’s throat.');
work('canopy','From the Hammock','ruby',69,1490,3,'Medium','Minimalism','nature|forest|landscape','green|black|cream','quiet',.48,.91,'business|escape|home',
 'The trees make a ragged opening overhead. Ruby turned the block as she carved, following each trunk from the edge of the paper toward the sky.');

// May Lin • paintings on paper
work('lamps','Three Suppers','may',1,1260,0,'Medium','Impressionism','windows|urban life|domestic life','blue|amber|gold','warm',.2,.49,'home|memory|identity|dusk',
 'On a fire escape, May counted three families eating at three different hours. The walls were still wet when she pressed the last amber window into place.');
work('yellow','South Stair','may',16,590,0,'Small','Impressionism','windows|architecture|urban life','yellow|blue|gold','bright',.27,.43,'identity|home|business',
 'May used a strip of a train ticket to paint the sharp blue shadow of the stairs. The sunlight is the color of the old bakery downstairs.');
work('jade','Still Awake','may',17,1920,0,'Medium','Realism','windows|urban life|domestic life','green|amber|black','wistful',.12,.64,'home|memory|dusk',
 'The last tenant awake is making tea. A small stroke of peach cuts through layers of dark green, the only warm spot on an entire block.');
work('rail','Rose Landing','may',0,920,1,'Small','Contemporary Figurative','architecture|windows|urban life','pink|red|violet','playful',.35,.69,'identity|home|business',
 'The red rail and its purple shadow make two sets of stairs. May remembers counting both on the climb up to her mother’s apartment.');
work('arches','High Noon','may',78,1750,2,'Medium','Minimalism','architecture|landscape|abstract','pink|blue|violet','quiet',.62,.26,'business|escape|investment',
 'A staircase leads to a blank wall. In this study May pared a holiday photograph down to a handful of flat shapes, then moved the sun.');
work('air','The Hour Between','may',66,2460,3,'Large','Abstract Expressionism','abstract|sky','pink|violet|blue','dreamy',.96,.3,'identity|investment|business|dusk',
 'May layered the colors left in her water jar at the end of a week of painting sunsets. The low blue band is as close as she gets to a horizon.');
work('cloud','Rain Indoors','may',85,2850,4,'Large','Surrealism','domestic life|windows|sky','teal|pink|green','dreamy',.51,.45,'identity|investment|home|memory',
 'A pink cloud has taken up residence in an empty room. The rectangle of sun on the floor still tells you exactly where the window is.');

// Inés Mercado • oils
work('bowl','Six O’Clock Citrus','ines',4,1170,0,'Medium','Impressionism','still life|fruit|domestic life','orange|blue|teal','bright',.22,.54,'decoration|home|business',
 'One orange rolled loose when the table wobbled. Inés kept it there, catching the late light in a thick curl of yellow paint.');
work('peonies','Last Bunch at the Market','ines',5,560,0,'Small','Impressionism','still life|nature|garden','pink|green|red','dreamy',.31,.64,'decoration|identity|gift',
 'The florist threw in the flowers that had already opened. Inés painted quickly, laying on the pink with a palette knife before the petals fell.');
work('radish','Sunday Salt','ines',21,1580,0,'Medium','Realism','still life|domestic life|garden','red|blue|green','quiet',.1,.8,'decoration|memory|home',
 'A bowl of radishes sits against blue wallpaper. The loose one was washed and set aside for the painter, who always ate hers with salt.');
work('dinner','Seat at the Table','ines',42,2790,1,'Large','Contemporary Figurative','portraiture|identity|fruit','orange|green|gold','bold',.38,.91,'identity|investment|memory',
 'A woman tips her face toward the light. Inés threaded whole oranges through the pattern of the cloth, a nod to the family fruit stall.');
work('berry','A Very Good Year','ines',53,1930,2,'Medium','Surrealism','fruit|landscape|nature','red|blue|green','playful',.47,.51,'gift|identity|business',
 'The strawberry grew in the telling of a family story. By the time Inés painted it, the fruit was big enough to cast a shadow over the whole farm.');
work('evening','One Place Left','ines',58,2330,3,'Large','Impressionism','maritime|boats|landscape','orange|gold|blue','nostalgic',.19,.69,'gift|memory|decoration|dusk',
 'Inés usually paints what’s on the table. One evening she turned her easel around to catch the last boat before the soup got cold.');
work('lemons','Lunch Outside','ines',89,3100,4,'Large','Impressionism','landscape|garden|nature','green|yellow|pink','warm',.27,.92,'decoration|escape|investment',
 'The path bends just before the lunch table. Inés built up each lemon with dots of yellow and ochre, leaving cool blue shadows between the tiles.');

// Kit Doyle • the mountain studies are hand-colored enlargements.
work('ridge','The Green Traverse','kit',51,1470,0,'Medium','Realism','mountain|landscape|nature','green|gold|blue','quiet',.16,.63,'escape|business|decoration',
 'Kit walked up before dawn with a folding camera. Back in the studio they brushed transparent green over the silver print, following each fold in the ridge.');
work('platform','First Train','kit',6,990,0,'Medium','Realism','urban life|architecture|identity','black|white|gray','wistful',.08,.5,'identity|investment|escape',
 'The train is still two lights in a bank of fog. Kit waited until the platform roof cast the traveler’s face entirely into shadow.');
work('neon','Last Bus Home','kit',32,470,0,'Small','Impressionism','urban life|windows|night','pink|violet|blue','dreamy',.32,.82,'identity|escape|home',
 'A slow shutter stretches shop signs down the wet pavement. The person under the umbrella stood perfectly still for half a second.');
work('bridge','Fog Line','kit',7,1690,1,'Large','Minimalism','maritime|architecture|urban life','gray|white|black','quiet',.34,.39,'business|investment|home',
 'The second tower barely registers on the negative. Kit kept the paper in the developer a few extra seconds to see how far the bridge could disappear.');
work('blue','Beyond the Tree Line','kit',82,1870,2,'Large','Impressionism','mountain|landscape|nature','blue|violet|green','quiet',.24,.52,'escape|business|home',
 'Kit stained this print with a thin blue wash. On the far ridge, the last of the evening sun survives as a narrow strip of untouched paper.');
work('steam','Rain on Fifth','kit',22,2020,3,'Large','Realism','urban life|architecture|identity','gray|black|white','wistful',.1,.78,'identity|memory|investment',
 'An umbrella blocks the view of the crossing just as steam rises from a grate. Kit used the wet road to fit a second skyline underfoot.');
work('roost','Startled','kit',23,1390,4,'Medium','Expressionism','birds|urban life|nature','black|gray|white','brisk',.23,.61,'gift|identity|business',
 'A pigeon lifted off from a rooftop tank and the whole flock followed. Kit printed the sky dark to keep the scissoring wings in silhouette.');
work('empty','After the Last Cup','kit',65,2600,5,'Large','Realism','windows|urban life|architecture','blue|teal|white','quiet',.17,.48,'home|memory|business|night',
 'The café has shut for the night. A long exposure lets the blue lights seep across the sidewalk and erases the last customer walking home.');

export const WORKS=Object.fromEntries(works.map(work=>[work.id,work]));
