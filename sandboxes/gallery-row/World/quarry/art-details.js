const comments={
 bay:'I painted the cottage’s single glowing window against the violet dusk.',
 fruit:'I kept three pears bright against my aunt’s striped cloth.',
 boat:'I carved the red sail low over the choppy teal water.',
 moon:'I left the moon bright above the curling, broken waves.',
 cardinal:'I cut every berry around the cardinal’s scarlet wing.',
 headland:'I carved the white surf into the quarry’s dark ledges.',
 fox:'I printed one rust-colored fox between the tall trees.',
 cherry:'I set one red sun against waves curling in opposite directions.',
 crow:'I gave the crow a blue sky and a branch to call from.',
 canopy:'I turned the block upward until the trees opened onto sky.',
 cloth:'I pulled one blue stroke through the orange and cream shapes.',
 lamps:'I held three warm windows apart in the deep blue wall.',
 yellow:'I followed the fire escape’s hard blue shadow across yellow plaster.',
 jade:'I left one peach-lit window awake in the green darkness.',
 rail:'I split the pink wall with a red fire escape and its shadow.',
 arches:'I reduced a pink staircase and archway to quiet, flat shapes.',
 air:'I layered a soft pink haze over a deepening blue field.',
 cloud:'I placed a pink cloud beneath a window’s square of sunlight.',
 bowl:'I piled bright oranges in a blue bowl above a turquoise cloth.',
 peonies:'I pushed pink and red blooms out from a white vase.',
 radish:'I set glossy red radishes against pale blue patterned wallpaper.',
 dinner:'I wrapped her in citrus, leaves, and a patterned scarf.',
 berry:'I let one enormous strawberry hover above the farm.',
 evening:'I caught the sailboat crossing a band of molten orange light.',
 lemons:'I threaded yellow lemons through a tiled garden path.',
 ridge:'I brushed transparent green across the folds of the mountain ridge.',
 platform:'I hid the traveler’s face beneath the station roof’s shadow.',
 neon:'I stretched pink signs into reflections beneath one still umbrella.',
 bridge:'I let fog swallow the second bridge tower and distant skyline.',
 blue:'I kept a narrow strip of sunset on the far snowy ridge.',
 steam:'I used the umbrella to frame steam rising beside the avenue.',
 roost:'I printed pigeons scattering above the rooftop water tank.',
 empty:'I left the café’s blue booths glowing after closing.'
};

const details={
 bay:'A single orange window glows in the white cottage.',
 fruit:'Three pears sit on striped cloth beside the sea.',
 boat:'A red sail leans over a dark, foaming sea.',
 moon:'A full moon hangs over a curling wave.',
 cardinal:'A scarlet cardinal perches among red berries.',
 headland:'Dark cliffs rise above white spray and blue water.',
 fox:'A rust-colored fox crosses a red-brown forest.',
 cherry:'A large red sun rises behind curling teal waves.',
 crow:'A black crow opens its beak on a bare branch.',
 canopy:'Black tree trunks frame a pale opening overhead.',
 cloth:'A cream ribbon curves between orange fields and a blue line.',
 lamps:'Three lit windows puncture a deep blue wall.',
 yellow:'Blue fire-escape shadows cut across yellow plaster.',
 jade:'One peach-lit window breaks through the green façade.',
 rail:'Red fire escapes cast violet shadows across a pink wall.',
 arches:'Pink stairs rise between two walls beneath a blue sky.',
 air:'Pink fades into violet before settling into deep blue.',
 cloud:'A pink cloud floats inside a turquoise room.',
 bowl:'Five oranges fill a blue bowl on turquoise cloth.',
 peonies:'Pink and red flowers crowd a white vase.',
 radish:'Glossy red radishes spill beside a blue-patterned bowl.',
 dinner:'A woman wears citrus-patterned fabric beneath orange fruit.',
 berry:'An oversized strawberry floats above orderly farm rows.',
 evening:'A sailboat crosses the orange reflection of the setting sun.',
 lemons:'Yellow lemons hang over a tiled garden path.',
 ridge:'Orange peaks rise behind a dark green foreground ridge.',
 platform:'A lone traveler stands beneath the platform roof as headlights approach.',
 neon:'One umbrella figure stands amid pink reflections.',
 bridge:'A fog-softened bridge spans gray water before a skyline.',
 blue:'A thin pink light catches the distant mountain ridge.',
 steam:'An umbrella fills the foreground beneath a steaming city street.',
 roost:'Pigeons scatter around a rooftop water tank.',
 empty:'Blue booth lights reflect across the rain-dark sidewalk.'
};

function key(work){
 const id=typeof work==='string'?work:work?.id;
 return typeof id==='string'?id.split('~',1)[0]:undefined;
}

export function artistComment(work){
 return comments[key(work)];
}

export function visibleDetail(work){
 return details[key(work)];
}
