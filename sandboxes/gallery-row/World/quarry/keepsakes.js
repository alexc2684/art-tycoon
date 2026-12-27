// Small ink and gouache illustrations for the field book. Only the lookup key
// comes from game state. Paths, colors and transforms are all authored here.
const ink='#283b34',ivory='#fff1cd',gold='#edbc56';
const path=(d,fill,stroke=ink,width=1.8)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const wash=(d,fill)=>path(d,fill,'none');
const line=(d,color=ink,width=1.5)=>path(d,'none',color,width);
const oval=(cx,cy,rx,ry,fill,stroke='none')=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="1.7"/>`;
const shadow=(x,y,w)=>`<g opacity=".16">${oval(x,y,w,4,'#684421')}</g>`;

function ticket(turn,y,paper,print){
 return `<g transform="rotate(${turn} 50 50) translate(0 ${y})">`+
  path('M11 0H88V12Q79 17 88 22V34H11V22Q20 17 11 12Z',paper)+
  line('M16 4H83M16 30H83M67 0V3M67 7V10M67 14V17M67 21V24M67 28V34',print,1.2)+
  wash('M40 7L54 14H26ZM28 16H32V24H28ZM34 16H38V24H34ZM42 16H46V24H42ZM48 16H52V24H48ZM26 25H54V27H26Z',print)+
  wash('M75 10Q76 16 81 17Q76 18 75 24Q74 18 69 17Q74 16 75 10',print)+
  '</g>';
}
function swatch(turn,top,middle,base){
 return `<g transform="rotate(${turn} 50 78)">`+
  path('M38 88V13Q38 10 41 10H59Q62 10 62 13V88Q62 91 59 91H41Q38 91 38 88Z',ivory)+
  wash('M40 13H60V30H40Z',top)+wash('M40 31H60V48H40Z',middle)+wash('M40 49H60V66H40Z',base)+
  line('M43 62H49M43 44H49M43 26H49',ivory,1)+
  '</g>';
}

const drawings={
 // A carved boat, with the grain still visible beneath the red paint.
 bob:shadow(49,87,32)+
  line('M20 69L44 19M45 18L84 65','#98734c',1.2)+
  path('M42 68L43 9L46 9L47 68Z','#b37b44')+
  path('M43 10C33 7 27 17 17 12L22 18L18 24C27 27 33 15 43 20Z','#d74d33')+
  path('M49 18Q70 40 81 59Q62 55 48 63Q55 44 49 18Z',ivory)+
  wash('M51 23Q63 42 72 56Q59 56 50 61Q68 50 51 23','#ebc98c')+
  line('M54 28Q64 38 73 52','#bd8f5d',1.1)+
  path('M10 64Q44 70 91 61L75 83Q54 90 25 84Z','#cf482f')+
  wash('M21 76Q54 82 80 74L74 82Q54 89 26 83Z','#963629')+
  line('M15 68Q49 74 86 65',ivory,2.8)+
  line('M25 75L39 76M45 77L51 77M57 81L70 79','#ec8353',1.5),

 stella:shadow(49,82,34)+
  ticket(-20,23,gold,'#673b53')+ticket(12,42,'#713e59','#ffda86'),

 // The tip of the tail tucks under the sleeping cat's cheek.
 ethan:shadow(51,81,39)+
  path('M20 55C17 34 37 16 59 18C82 19 94 40 90 61Q84 84 51 81L26 74Z','#ef9d43')+
  wash('M42 23Q50 19 55 19Q50 26 52 35Q43 29 42 23M61 19L70 22Q61 27 60 35Q56 27 61 19M77 26L83 32Q70 31 67 37Q69 28 77 26','#ba562c')+
  wash('M57 61Q56 39 78 40C61 42 54 62 75 63L47 70Z','#ca642d')+
  oval(46,68,11,6,ivory,ink)+line('M47 66L48 70M51 65L53 68','#a97145',1.2)+
  path('M13 45L13 26Q21 28 27 35Q32 33 38 35L50 26L49 45C59 67 27 79 13 63Q7 55 13 45Z','#f5ad52')+
  wash('M16 32L23 37L16 42ZM46 32L40 38L46 42Z','#c56043')+
  wash('M24 36L29 35L28 44ZM31 35L36 36L33 43Z','#b55228')+
  wash('M15 59Q21 53 30 57Q41 53 46 58Q39 69 28 68Q19 67 15 59',ivory)+
  line('M16 50Q20 55 24 50M35 50Q39 55 43 50M26 60Q29 61 30 58Q32 61 34 60')+
  wash('M26 55H34L30 59Z',ink)+line('M18 57L7 55M18 60L8 62M41 58L52 56M41 61L50 63',ink,1.1)+
  path('M89 47C99 85 57 87 28 79C18 76 21 67 30 68C52 72 81 73 79 54','#df8033')+
  wash('M27 69Q33 68 39 70Q35 74 36 80L28 78Q20 74 27 69',ivory)+
  wash('M46 71H53L49 80ZM61 71L68 69L66 80ZM74 67L79 62L83 72Z','#a74f28'),

 andy:shadow(48,90,22)+
  swatch(-31,'#ddd782','#b6b852','#849345')+
  swatch(-10,'#b2cd93','#729953','#48673e')+
  swatch(11,'#a1c8aa','#498d71','#296253')+
  swatch(32,'#8bb9a9','#377e72','#184d46')+
  oval(50,78,6.5,6.5,'#b57935',ink)+oval(49,77,4.8,4.8,gold)+
  oval(50,78,2.4,2.4,ink)+line('M46 76Q47 74 49 74',ivory),

 julia:shadow(50,81,34)+
  oval(48,71,41,13,'#e5a19b',ink)+oval(48,69,35,10,'#ffdbc4')+
  oval(48,71,26,8,'#af605a')+
  path('M68 37C94 19 103 57 67 61L65 54C91 50 88 30 70 44Z','#f4b4aa')+
  path('M14 33Q14 71 35 73Q43 76 56 72Q73 67 73 33Z','#f0a6a0')+
  wash('M60 42Q64 63 47 73Q71 73 72 36Z','#cf7376')+
  wash('M19 47Q23 63 29 66L29 58L34 59V51L40 52V60H44V55H47V48H49V45H51V48H53V56L58 55V51L63 49V57L69 54Q65 64 59 67Q41 74 25 65Z','#484257')+
  line('M36 55V57M36 61V63M49 51V53M51 59V62M60 55V57M31 62V63',gold,1.8)+
  oval(43.5,33,29.5,11,'#ffe0c8',ink)+oval(43.5,34,26,8,'#793f2b')+
  oval(45,35,21,6,'#b66a3b')+
  wash('M42 39C21 34 38 28 43 34C49 27 64 33 42 39',ivory)+
  line('M22 45L24 53M76 37Q83 32 86 36',ivory,2.1),

 sam:shadow(51,79,34)+
  path('M8 55C9 37 34 18 59 20C79 21 94 40 92 57C90 75 69 84 40 81C19 79 7 69 8 55Z','#233d3e')+
  wash('M10 53C15 34 38 18 61 21Q84 25 89 48C82 65 64 73 37 71Q9 68 10 53Z','#405d59')+
  wash('M15 49Q32 22 57 24Q74 26 81 40C68 34 58 53 32 54Q20 55 15 49','#577873')+
  wash('M30 29Q34 26 39 25L44 36L49 40L52 47L62 57L65 63L77 75L70 78L60 69L57 63L47 54L43 46L36 41Z','#ede5c9')+
  wash('M31 29L36 27L41 38L48 43L51 51L58 57L49 53L44 45L36 39Z','#fff9dc')+
  line('M23 43L27 39M43 30Q53 26 61 29','#a8bdb0',2.3)+
  line('M22 62L25 63M69 46L71 45M34 66L35 66M73 52L74 52M81 48L82 47','#899d83',1.6)+
  line('M75 69Q83 65 86 58M16 64L21 68','#192e30',1.5),

 nia:shadow(50,91,31)+
  path('M23 82L25 90H32L33 83M67 83L69 90H76L79 81Z',ink)+
  path('M38 11L52 8L66 13L82 81L67 87L19 85Z','#a5602f')+
  path('M38 11L53 12L67 87L19 85Z','#e4a246')+
  wash('M24 82L39 15L45 15L31 81Z','#f6c969')+
  line('M60 22L72 72M61 43L66 68M30 69L27 79M61 77L62 82','#88442d',1.2)+
  path('M41 17H50L59 68L30 67Z','#343e35')+
  line('M44 21V59M42 24H46M41 29H47M42 34H46M40 39H48M41 44H47M39 49H49M40 54H48','#f3cd84',1.2)+
  line('M21 76L65 78L80 73M38 14L54 15L66 15',ink)+
  line('M43 67L66 20',ink,4.5)+line('M43 67L66 20',gold,2.5)+
  path('M54 30L67 36L62 44L51 39Z',gold)+line('M55 33L63 37',ivory)+
  oval(43,67,5,5,gold,ink)+oval(42,66,1.7,1.7,ivory)+
  path('M77 61L86 58L87 62L78 65Z',gold)+
  path('M84 57Q85 53 89 54Q92 55 91 59Q95 62 91 65Q88 68 86 63Z',gold),

 teo:shadow(40,82,30)+
  path('M55 51L88 21C94 16 100 24 94 30L62 59Z','#205d74')+
  line('M66 44L87 25','#6eb2bd',2)+oval(91,25,2,2,ivory)+
  path('M10 45L13 72C15 87 65 86 68 71L70 45Z','#317a96')+
  wash('M47 54L65 51L68 49L66 71Q64 80 45 81Z','#174d68')+
  wash('M14 71Q36 83 67 69Q64 84 32 81Q17 80 14 71Z','#1d5773')+
  line('M19 55L20 66M23 57L24 63','#a1d8d8',2.2)+
  oval(58,61,2.7,2.7,gold,ink)+oval(65,59,2.1,2.1,gold,ink)+
  oval(40,45,31,10,'#236079',ink)+
  path('M9 44Q15 28 39 28Q62 27 71 43Q72 52 40 52Q10 52 9 44Z','#cf7546')+
  wash('M45 30Q65 33 70 44Q62 49 40 49Q63 44 45 30Z','#984532')+
  line('M11 43Q35 54 69 43','#80382c')+
  line('M18 40Q21 35 33 33M23 43L28 44','#ffcb82',2.5)+
  path('M34 32V25Q27 18 39 18Q52 18 45 25V32Q40 35 34 32Z','#403d32')+
  line('M34 22Q37 20 41 21','#ad9671',1.8)
};

export function keepsake(id){
 if(!Object.hasOwn(drawings,id))return '';
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" class="keepsake-art" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">${drawings[id]}</svg>`;
}
