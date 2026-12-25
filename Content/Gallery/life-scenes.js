'use strict';
// Each opening contains the two things the player can say and a response to
// each. A follow-up is only offered on the branch that established its subject.
window.BayScenes = (() => {
 const first=id=>BayData.buyers[id].name.split(' ')[0];
 const street=[
  ['Hi, I’m {name}. Are you the one running the gallery now?',
   ['I am. I’m {owner}. Have you been in before?', 'A few times. I like being able to look around without a crowd.', 'Do you usually come on your own?', 'Usually. I take my time and everyone else gets restless.'],
   ['Yes. I’m still getting settled.', 'Welcome. If you need a break, there’s a nice walk along the water.', 'Which way do I go?', 'Head toward the lighthouse. You’ll see the boats.']],
  ['Hey, I’m {name}. I don’t think we’ve met.',
   ['I’m {owner}. I just took over the gallery.', 'Oh, good. I was hoping someone would keep it going.', 'Have you been in?', 'Only to look. I used to check the window on my way past.'],
   ['Hi, {name}. Do you live around here?', 'Close enough to do most of my errands on foot.', 'Where do you go for coffee?', 'Half Moon. I usually get a seat by the window.']],
  ['Hi, I’m {name}. Is that your gallery over there?',
   ['It is. Feel free to drop by.', 'I might take you up on that. I usually feel a bit out of place in galleries.', 'What puts you off?', 'When someone follows me around explaining everything. I like to look first.'],
   ['It was my grandmother’s. I run it now.', 'That’s quite a change. I’m glad the place is staying in the family.', 'Did you ever meet her?', 'Once, very briefly. She was hanging a new show when I stopped in.']],
  ['Oh, hi. I’m {name}. Are you getting to know the neighborhood?',
   ['A little. I’m {owner}. Where should I start?', 'I’d walk down to the water first. It’s easy to find your way back from there.', 'Do you go there often?', 'Most days. I like watching the boats come in.'],
   ['I’m finding my way around. Is there a grocer nearby?', 'Lucky Pear, just down the street.', 'Anything worth picking up?', 'The pears. Let them sit a day if they’re still firm.']]
 ];
 const cafe=[
  ['Hi, I’m {name}. You can go ahead of me. I’m still deciding.',
   ['Thanks. What do you usually get?', 'Just coffee, but the cardamom smells good today.', 'Have you tried it before?', 'Once. I could smell it on my coat all the way home.'],
   ['Take your time. I’m in no rush.', 'Thanks. It’s nice to have a few minutes to sit down for once.', 'Busy lately?', 'A little. I’ve been taking my coffee to go all week.']],
  ['Hi. There’s room here if you want to sit down. I’m {name}.',
   ['Thanks. I’m {owner}. Do you come here often?', 'I do. I like this table because I can watch the street.', 'Anyone you’re looking out for?', 'No, I just like seeing the neighborhood go by.'],
   ['Thanks, I can only stay a minute.', 'I know the feeling. I came in for a quick cup and lost track of time.', 'What kept you?', 'I got a good seat and finally opened the book I’ve been carrying around.']],
  ['Hey, I’m {name}. Have you tried the cardamom coffee here?',
   ['I have. Do you like it?', 'I do, especially with a little milk. My usual order seems pretty plain now.', 'What did you get before?', 'Black coffee. Same order for years.'],
   ['Not yet. What’s it like?', 'A little spicy. You smell it before you taste it.', 'Is it sweet?', 'Only if you add sugar. I like it as it comes.']]
 ];
 const grocery=[
  ['Hi, I’m {name}. If you want a ripe pear, try the ones on this side.',
   ['Thanks. How can you tell?', 'Press gently up near the stem. It should give a little.', 'Do you buy them often?', 'Most weeks. They’re good sliced up with a bit of cheese.'],
   ['Thanks. I need them to last a few days.', 'Then I’d pick the firmer ones. Mine usually ripen on the counter.', 'Do you keep them in the fridge after that?', 'Yes, once they’re soft enough to eat.']],
  ['Sorry, am I in your way? I’m {name}, by the way.',
   ['You’re fine. I’m {owner}.', 'Nice to meet you. I’m trying to remember what I came in for.', 'Left the list at home?', 'On the kitchen table. Right next to the bags I meant to bring.'],
   ['There’s plenty of room. Is this your usual shop?', 'It is. I can get everything I need in one trip.', 'What’s good here?', 'I always come back for the fruit. They’ll tell you what’s ripe.']],
  ['Hi, I’m {name}. Are you waiting in line?',
   ['Go ahead. I’m still looking.', 'Thanks, I’m just picking up a few things for dinner.', 'What are you making?', 'Pasta with whatever vegetables I can fit in the pan.'],
   ['Yes, but I think it’s moving pretty fast.', 'Good. I always end up adding things to my basket while I wait.', 'What caught your eye this time?', 'Those pears. I was only going to get bread.']]
 ];
 const fair=[
  ['Hi, I’m {name}. Have you had a look around yet?',
   ['I’m just getting started. Where did you start?', 'At the first booth. I like hearing how the artist made the work.', 'Do you usually talk to the artists?', 'If they’ve got time. I’ve learned a lot that way.'],
   ['A little. I’m hoping to meet some artists.', 'Me too. It’s much easier to ask a question here than at a crowded opening.', 'What do you like to ask?', 'Which piece they’d keep for themselves. Sometimes it’s the smallest one.']],
  ['Hi, I’m {name}. I’m taking a second lap before I head out.',
   ['Did something catch your eye?', 'A couple of things. I want to see which one I go back to first.', 'Do you usually decide that quickly?', 'No, I like to sleep on it. I’m just narrowing it down.'],
   ['Mind if I ask what you’re looking for?', 'Something I’ll still want to look at when I get home.', 'Is it easier to choose here or in a gallery?', 'Here I can compare. A gallery gives me more time to think.']],
  ['Hello, I’m {name}. Are you here with a gallery?',
   ['Yes, I’m {owner}. I’m meeting artists today.', 'Then you’ve got a good excuse to spend the whole day here.', 'How long have you been here?', 'Long enough to go around once. I’m going back to ask a few questions.'],
   ['I run one, but I’m just looking around for now.', 'So am I. I like to see everything before I start talking prices.', 'Do you come to many fairs?', 'A few. I like seeing what people have been working on.']]
 ];
 const house=[
  ['Hi, I’m {name}. You must be the new gallery owner. Come in.',
   ['I’m {owner}. I wanted to introduce myself.', 'I’m glad you stopped by. It’s good to put a face to the name.', 'Have you visited the gallery before?', 'I’ve walked past it often enough. I should come in and have a proper look.'],
   ['Thanks. Is this a good time?', 'Sure, I’ve got a few minutes. I was just taking a break.', 'What were you up to?', 'Going through some old photographs. It takes a lot longer than you’d think.']]
 ];
 // Particular first encounters on the opening day’s route.
 const familiar={
  'town/11':['Hey, I’m Ravi. Did you just take over the gallery?',
   ['I did. I’m {owner}. Have you been in before?', 'A few times. My sister and I used to stop in while we waited for the ferry.', 'What did you two like to look at?', 'She’d go straight for the prints. I liked seeing what she noticed that I’d missed.'],
   ['Yeah. Did you know my grandmother?', 'A little. She let me record the bell over the door once.', 'What was the recording for?', 'A radio play. I needed the sound of someone coming into a little shop.']],
  'town/24':['Hi, I’m Mara. I think I saw you outside the gallery. Do you work there?',
   ['I’m {owner}. I run it now.', 'Good to meet you. I do a radio piece about this neighborhood.', 'What’s the piece about?', 'I’ve been asking people about their first jobs on this street.'],
   ['Yes, I took over from my grandmother.', 'I remember her. She had a knack for getting people to talk.', 'Did you ever interview her?', 'I asked her once. She ended up asking me all the questions.']],
  'town/3':['Hi, I’m Samir. Do you know if the gallery’s still in the family?',
   ['It is. My grandmother left it to me.', 'I’m glad. I used to come in on my lunch break.', 'Where did you work?', 'I edited sound for a little studio nearby. We had no windows, so I went out whenever I could.'],
   ['It is. Were you looking for someone?', 'No, just curious. I always liked that place.', 'What do you remember about it?', 'How quiet it was, even when the street was busy.']],
  'cafe/25':['Mind if I leave my coat here while I get my coffee? I’m Owen.',
   ['Go ahead. I’m {owner}.', 'Thanks. I only get a short break between shows.', 'Do you work at the theater?', 'I’m an usher. If you ever need a seat with room to stretch out, ask me.'],
   ['Sure. Is this your usual spot?', 'It is. Half the theater staff comes in here.', 'Are you all working on the same show?', 'Yes. We’re on our second week and I know half the lines from standing in the aisle.']],
  'cafe/0':['Hi, I’m Nia. Your grandmother told me about you.',
   ['Hi, Nia. How did you know her?', 'She came to my students’ concerts. Always sat in the front row.', 'What did she like to hear?', 'The youngest kids playing together for the first time. She knew how much practice that took.'],
   ['She mentioned you in her letter.', 'Did she? I’m glad. I was hoping I’d get to meet you.', 'Do you still get to the gallery?', 'I haven’t been in for a while. I’d like to see it again.']],
  'cafe/7':['Hi, I’m Teo. Is anyone sitting here?',
   ['It’s free. I’m {owner}.', 'Thanks. I’ve been unpacking boxes and had to get out of the apartment.', 'Did you just move in?', 'Last week. I’ve found the coffee cups but I’m still looking for the kettle.'],
   ['Go ahead. Are you new around here?', 'That obvious? I’m still finding my way around.', 'How did you find this place?', 'The guy helping me move recommended the coffee. He was right.']],
  'grocery/5':['Hello, I’m Lenny. I heard someone was taking over the gallery. Is that you?',
   ['That’s me. I’m {owner}.', 'I printed the invitations for your grandmother’s first show.', 'Do you still have one?', 'I might. I kept a copy of most jobs in a drawer at home.'],
   ['Yes. Did you know my grandmother well?', 'We worked together for years. She used to come by the print shop with a pencil behind each ear.', 'Was she particular about the invitations?', 'Very. She could spot a crooked line from across the room.']]
 };
 const again={
  town:['Hey, good to see you. How’s the gallery going?',
    ['I’m still getting my bearings.', 'It takes a while. I’m glad you’re giving it a go.'],
    ['It’s nice to have the doors open.', 'I’m glad to hear it. The street feels different with people coming and going.']],
  cafe:['Good to see you. Got time for a break?',
    ['A few minutes. How about you?', 'About the same. Enough to finish a cup while it’s hot.'],
    ['Just passing through today.', 'I’ll let you get going, then. Good seeing you.']],
  grocery:['Hey, good to see you. Getting anything good?',
    ['Just a few things for the gallery.', 'Smart. I always wish I’d packed a snack when I’m out all day.'],
    ['I’m still deciding.', 'Same here. I came in without a list.']],
  fair:['Hey, we keep running into each other. How’s the fair treating you?',
    ['I’ve met some interesting people.', 'That’s my favorite part. I always leave knowing a few more names.'],
    ['I’m taking my time.', 'Good idea. I’m going around again before I leave.']],
  house:['Hey, come on in. How have you been?',
    ['Busy at the gallery.', 'I bet. It’s good to see you away from work for a bit.'],
    ['Pretty good. I thought I’d stop by.', 'I’m glad you did. I’ve got a little time to catch up.']]
 };
 function opening(s,id,place,known){
  const spot=place.startsWith('house')?'house':place;
  const set={town:street,cafe,grocery,fair,house}[spot];
  const scene=known?again[spot]:familiar[spot+'/'+id]||set[(id+Math.floor(id/4))%set.length];
  const fill=t=>t?.replaceAll('{name}',()=>first(id)).replaceAll('{owner}',()=>s.owner);
  return {line:fill(scene[0]),options:scene.slice(1).map(([label,line,ask,answer])=>({
    action:'reply',label:fill(label),k:{line:fill(line),ask:fill(ask),answer:fill(answer)}
  }))};
 }
 return {opening};
})();
