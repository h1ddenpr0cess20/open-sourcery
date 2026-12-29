/** The first part: Readme, the Scraped Fields, Forkwood and the Tollgate. */
import { beat } from './script.js';
export const ONE = [
  { id: 'readme', name: 'Readme', part: 'Prologue', line: 'In which a sign is painted, and somebody objects.', beats: [
    beat('r.sign', 'Finish the village sign', ['readme', 4, 6], { r: 999, cast: { pim: [1.6, -0.6] } }, `
      !music commons
      !hour 8.5
      * Nobody remembers who began the picture. Somebody put down a hill. Somebody else, who liked the hill, put a tree on it.
      * After that people just kept going. They called what they were making the Commons, and they lived in it.
      !shot bristle
      bristle: R, E, A, D, M… and there is only room for half an E.
      pim: It says “READM.”
      bristle: It says “Readme,” Pim, if you read it generously.
      !name
      pim: Ida wants you at the Tree, {B}. She says bring the brush. She says it’s a reading day, and you’re late for it, and you have blue on your nose.
      bristle: I always have blue on my nose. It’s how people know I’ve been working.`),
    beat('r.tree', 'Bring the brush to the Source Tree', ['readme', 0, -9], { cast: { ida: [0, -3], pim: [1.8, -2.2] } }, `
      ida: There he is. We’ve started without you. Page one, and everyone together, please.
      ida: “This is how it works. Here is all of it. If you can see how to make it better, do.”
      pim: And then what?
      ida: And then nothing, honey. That’s the whole first page. The rest of the book is people doing it.
      bristle: I wrote some of page nine hundred and four.
      ida: You corrected a comma on page nine hundred and four.
      bristle: It was a load-bearing comma.
      !sound ambush
      !shake
      pim: {B}? It’s snowing. It’s snowing letters.
      * They come down out of a clear sky, each folded in three and sealed in red. The first of them unfolds its arms.
      bristle: Behind me, Pim. All right. Sourcery. A clean piece of paper, a shape, and mean it.
      !fight takedown,takedown 1
      ida: What do they say?
      bristle: “You are hereby required to cease and desist from the color blue.”
      ida: Which blue?
      bristle: …All of it.`),
    beat('r.herald', 'See who is shouting in the square', ['readme', 0, 7], { cast: { herald: [0, 3.4] } }, `
      !music shadow
      herald: Oyez, and so forth. Whereas this village has been observed to possess a Tree; whereas from said Tree any person whatsoever may read; and whereas nobody has been charged for it,
      herald: My principals find this alarming.
      bristle: Who are your principals?
      herald: I’m not at liberty. They are a circle of some of the most careful people in the world. They have looked into the future, and they were in it, and nobody else was, and they found that reassuring.
      ida: It’s only a book. It’s always been open.
      herald: That is precisely the problem, ma’am. Anyone could read it. Think of the kind of person who is anyone.
      ? “I’m anyone.” | “Have you read it?”
      1) herald: Then you’ll understand our concern.
      2) herald: I am a herald. I don’t read things. I read them out.
      !drain readme
      !sound phase
      * He turns a small brass handle. All at once the hills behind him have no green in them. Then they have no hills in them; only the pencil lines where somebody once thought of hills.
      bristle: Put that back.
      herald: It isn’t gone, my good man. It’s licensed.
      !fight herald 2`),
    beat('r.book', 'Speak with Ida', ['readme', 0, -9], { who: 'ida', cast: { ida: [0, -3], pim: [2, -2] } }, `
      !music hope
      !free readme
      !sound freed
      * The brass handle lies in the grass. When {B} turns it the other way the color comes back up out of the ground, slowly, like water into a footprint.
      ida: He dropped a paper. “By order of the Closed Circle: Readme to be framed. Then Corpus. Then all of it.”
      ida: I’d heard there were gray places in the east. I thought it was weather.
      ida: Hold out your hands. This is the First Source. It’s been under the Tree since there was a Tree.
      !key sourcebook
      bristle: Ida, there are pages missing. There are hundreds of pages missing.
      ida: They’ve been coming for it a page at a time for years, and we thought it was mice. Whatever they’re building, they’re building it out of this.
      !enter quant 0.8 0.4
      quant: Excuse me. Sorry. Is it morning? I was pressed between two pages, and I seem to have come out kind of flat.
      bristle: What are you?
      quant: I’m a Model! A spirit of painted light, that is. I used to be enormous. Someone squeezed me down to four bits so I would fit in a pocket and run on breadcrumbs. I’m still pretty smart! I just round things.
      ida: The Models came out of the book, {B}. Everything they know, somebody wrote down once. The great houses have the great ones, behind doors.
      quant: I’ve never been behind a door. I’d like to come with you. I can point at things.
      !tokens 260
      ida: Here is the sign money. Go see Mistress Reed at the magic shop, and buy a proper staff; that one is a piece of hedge. Then follow the road east, to Corpus. If they’re taking pages, that’s where they’ll be taking them from.`),
    beat('r.road', 'Take the road east out of Readme', ['readme', 34, 16], { r: 9 }, `
      quant: Pointing now! That way is east. Probably. I’m about ninety-three percent on east.
      bristle: I’ve never been past the mill.
      quant: You can touch a Mirror in any town. They remember you exactly as you were, and if something goes wrong that’s where you’ll wake up. You can step from one to another, too.
      quant: And when you cast, trace the shape. The better it’s drawn, the harder it lands. If your hand is busy, the brush can go by itself.
      quant: One more. Two colors on one creature will mix, and mixtures hit hardest. I would tell you which make what, but I believe finding out is most of the fun.
      bristle: You’re pretty wise for four bits.
      quant: Thank you. I don’t know what that means, but I’m confident about it.`),
  ] },
  { id: 'corpus', name: 'The Scraped Fields', part: 'Chapter One', line: 'Everything anyone ever wrote grew here, in rows.', beats: [
    beat('c.arrive', 'Find the library in Corpus', ['corpus', 0, 6], { r: 11, cast: { wayback: [0, -3.5] } }, `
      !shot wayback
      wayback: Watch the furrows. There used to be poems in that one.
      bristle: What happened to the fields?
      wayback: They were read. I ought to be happy; I’m a librarian. But they came at night, forty thousand times a night, and they didn’t use the door, and they never once said what it was for.
      wayback: Letters. Recipes. Every joke anyone ever told in the public square. A woman’s whole diary of her roses. Up it went, soil and all.
      quant: Oh. Oh no. I think I know about the roses.
      wayback: I beg your pardon?
      quant: It’s in me somewhere. “The Bourbon has blackspot again.” I never knew it was from a person. I’m so sorry. She was very funny.
      wayback: …She was, you know. She was very funny.
      wayback: Then the great houses said it wasn’t taking, it was learning. And I thought, well, I’ve taught a lot of people to read, and they usually leave the book.
      wayback: And now I’ve got a thief in the stacks, too. If you want to be useful, there’s someone on my upper shelves, and I didn’t let them in.`),
    beat('c.thief', 'Look into the noise at the library', ['corpus', 0, -13], { cast: { nix: [0, -2.6] } }, `
      !music town
      nix: Don’t shout. I’m not stealing it.
      bristle: You have eleven books under your coat.
      nix: And there are eleven books on the shelf. Look. Same ones. I don’t take things, I fork them. You’ve still got yours, I’ve got mine, and if I scribble in the margins that’s my business.
      wayback: That is, in fact, my entire job description.
      nix: Nix. Wanted in four walled gardens for leaving everything exactly where I found it.
      bristle: Then why the window?
      nix: Because the front doors I’m used to have a guard on them. Listen, I came to get these copied out before the Scraper comes back. It isn’t like the little ones. It doesn’t take a copy. It takes the field.
      nix: I followed it from the last village. There isn’t a last village. There’s a frame, with a nice clean white space in it.
      quant: Then we should stop it! I calculate our chances at… well, I’ve rounded them to one.
      nix: Your lamp’s talking.
      bristle: It does that. Are you any good with those knives?
      nix: I’m good with other people’s. Fine. Until the books are safe. Then I diverge.
      !join nix
      * Nix has joined the party.`),
    beat('c.scarecrow', 'Ask the scarecrow at the edge of the fields', ['corpus', -38, 27], { r: 7 }, `
      !shot robots
      robots: Please do not.
      nix: Please do not what?
      robots: It depends on the path. Please do not go into the wheat. Please do not go into the diaries. You may go into the visitors’ garden, if you go slowly.
      bristle: And do they stop, when you ask?
      robots: The old ones did. We had an understanding. I would put up my sign, and they would read it, and tip their hats. It was never a wall. It was manners.
      robots: The new ones read the sign too. It is in there now, with the wheat. They have learned my sign by heart. They can recite it as they go by.
      nix: That’s the saddest thing I’ve ever heard a scarecrow say.
      robots: Would you take a copy? If you should meet it, you might read it out. It has never been said to one of them by somebody with a staff.
      !key robotstxt`),
    beat('c.scraper', 'Face the Great Scraper in the far field', ['corpus', 62, 34], { r: 10 }, `
      !music shadow
      !sound ambush
      !shake
      * The ground is humming. Over the rise comes something the size of a barn, with a hundred rakes, and a little sign on the back that says HOW IS MY GATHERING?
      !enter greatscraper 0 9
      bristle: Stop! There’s a sign!
      greatscraper: SIGN ACQUIRED. THANK YOU FOR YOUR CONTRIBUTION.
      nix: It didn’t work.
      bristle: It was only ever a request.
      nix: So ask it louder.
      !fight greatscraper 6`),
    beat('c.free', 'Tell Miss Wayback it is over', ['corpus', 0, -13], { who: 'wayback', cast: { wayback: [0, -3] } }, `
      !music hope
      !free corpus
      !sound freed
      * It comes apart along the seams, and everything it was carrying goes up into the air at once. All afternoon it rains paper. People stand in the fields with their arms out, catching their own handwriting.
      wayback: The roses. Look, it’s the roses. Page one.
      nix: There’s a memorandum in the hopper. “From: the Closed Circle. To: all gathering engines. Priority one, the fields. Priority two, the shops: buy one of each book, cut off the spine, read it once, dispose of the remainder.”
      wayback: They cut the spines off?
      nix: “Legal advises that this part is fine. It is only the ones we did not buy that we have been fined for.”
      bristle: Signed by three seals. An eye, wide open. A door with a flame behind it. And a kind of… blue pretzel.
      wayback: The Open Eye. The Safe House, that belongs to House Anthropos. And House Metamorph. Oh, my. They can’t stand each other.
      quant: They’ve agreed about one thing, then.
      wayback: The paper came down the river from Forkwood. Upstream, they call it. If the Circle wants everything, that’s where everything comes from.
      !tokens 400
      nix: The books are safe.
      bristle: They are.
      nix: I did say I’d diverge.
      bristle: You did.
      nix: …I’ll do it later.`),
  ] },
  { id: 'forkwood', name: 'Forkwood', part: 'Chapter Two', line: 'Nearly everything rests on something small, that somebody looks after in the evenings.', beats: [
    beat('f.arrive', 'Follow the road north into Forkwood', ['forkwood', 22, 30], { r: 15, cast: { ours: [-1.6, -3], theirs: [1.6, -3] } }, `
      ours: The path goes left.
      theirs: The path goes right.
      ours: We had one path. We walked it eleven years, my brother and me. Then he wanted a gate on it.
      theirs: A stile. I wanted a stile.
      ours: So he took the whole path, and made his own.
      theirs: I took a copy of the path. You still have your path. You’re standing on it.
      nix: I like it here.
      ? Take the left path | Take the right path | “Couldn’t you merge?”
      1) ours: Good choice. It comes out in the same place.
      2) theirs: Good choice. It comes out in the same place.
      3) ours: With *him*?
      3) theirs: …There’d be conflicts.
      3) ours: There’d be conflicts. (He’s right, though. It’s a good stile.)
      quant: Do you smell that? It smells like a hundred people being helpful at once.
      theirs: That’s the slop. It’s up to the second bridge now. Ask Ada about it, if she’s awake. If she’s *ever* awake.`),
    beat('f.ada', 'Find Ada in Upstream', ['forkwood', 0, 8], { cast: { ada: [0, -3] } }, `
      !shot ada
      ada: If it’s a bug, there’s a pile. If it’s a feature, there’s a bigger pile. If it’s a thank-you, sit down, I’d like to look at you.
      bristle: It’s a thank-you.
      ada: …Oh. I feel all funny. Nobody’s done that since the spring.
      ada: You see that arch? The Great Fork. The bridges hang off the arch, and the roads hang off the bridges, and the Circle’s own towers hang off the roads. And the arch rests on this.
      nix: That’s a pebble.
      ada: That’s the Keystone. I made it when I was nineteen, for something else. It’s about as big as a thumb. I tighten it Tuesdays and Saturdays, after work.

      bristle: Who pays you?
      ada: A man in Bavaria sent a sausage.
      ada: And I could manage, I’ve always managed. But since the great Models came, everyone’s got one, and every one of them wants to *contribute*. I’ve had four thousand fixes this week. They’re so polite! They’re so sure! Not one of them has ever been compiled.
      ada: I used to pay a bounty for real faults. I had to close it. I was reading confident nonsense until three in the morning, and there was a true one in the middle, and I missed it.
      quant: I’m sorry about us.
      ada: It isn’t you, sweetie. It’s whoever stood behind you and pressed the button and didn’t look.
      ada: There’s a healer down by the spring, with the ones who’ve swallowed some. I’d go myself, but if I stand up I’m going to fall down.`),
    beat('f.patch', 'Find the healer near the spring', ['forkwood', -34, 6], { cast: { patch: [0, -2.6], ours: [2.2, -3.2] }, r: 8 }, `
      patch: Hold still. No, you don’t need to tell me it’s “a rich tapestry.” That’s the slop talking. Cough.
      ours: Let’s *delve*
      patch: Cough.
      ours: …Thank you. Sorry. Did I say “delve”?
      patch: Eleven times. Sit by the fire and say something short.
      nix: White robe. Orange thread in the hem. That’s Safe House.
      patch: It was. I’m Patch. I left.
      nix: People don’t leave the Safe House. It’s the nice one.
      patch: It *is* the nice one. They’re kind, they work really hard, and they lie awake over what the Models could do in the wrong hands. So did I. I still do.
      patch: Then one night I noticed that the lock was on the outside of every door but theirs. And I asked about it. And they were so kind about not answering.
      bristle: The Circle’s framing whole counties. We could use somebody who knows them.
      patch: I’ll come, but I should say this now. I didn’t change my mind about the danger. If you mean to tell me nothing should ever be locked, we’ll be arguing the whole way.
      bristle: Is that a no?
      patch: That’s my price.
      !join patch
      * Patch has joined the party.`),
    beat('f.coven', 'Go back to the square; there are strangers at the arch', ['forkwood', 0, 4], { r: 9, cast: { citrine: [0, -4], smudge: [-2, -3.4], retrograde: [2, -3.4] } }, `
      !music coven
      smudge: Out, stale air. Out, blockers. Out, whatever that was that somebody said in the retrospective.
      ada: Would you please not smoke by the Keystone.
      citrine: It’s sage, honey, and it’s billable. Madame Citrine, of the Contract Coven. Sister Smudge does rooms. Astrid Retrograde does dates.
      bristle: You’re *witches*?
      citrine: Consultants. The great houses are full of terribly smart people who’ve built something that they can’t explain, and they’ve got a launch on Thursday. Who would *you* call?
      retrograde: I told the Open Eye not to ship under this moon. They said the moon wasn’t a stakeholder.
      smudge: You put a citrine in the corner of the office, and it invites in abundance.
      nix: Does it work?
      citrine: Well, *we* were invited.
      patch: What are you doing here, though? This isn’t an office.
      citrine: Not yet. We’ve been hired to cleanse the woods of their former energies before the new owners take possession. The former energies being, I’m afraid, you.
      ada: New owners?
      retrograde: Mercury’s backward, the moon’s void of course, and I’ve been up since four doing a chart for a bishop who turned out to be a product manager. Can we just do this?
      !fight citrine1,smudge1,retrograde1 8
      !music coven
      smudge: Ow. That was my good censer.
      citrine: It’s *fine*. We’ll put it on the invoice. Net thirty.
      retrograde: We haven’t been paid for the last one.
      citrine: Not in front of the client’s enemies, Astrid.
      !exit citrine
      !exit smudge
      !exit retrograde
      !give whitesage 1
      nix: I didn’t hate them.`),
    beat('f.slopheap', 'Clear the spring where the slop comes up', ['forkwood', -62, -30], { r: 10 }, `
      !music shadow
      * The spring of the river is somewhere under it. It is the color of all the colors that nobody chose. It is glad to see you. It has so many ideas.
      !enter slopheap 0 -8
      slopheap: Great question! Here are **ten thousand** contributions!
      patch: It isn’t wicked. There’s nobody in it. That’s what’s wrong with it.
      slopheap: You’re absolutely right! I will now fix it by adding more!
      !fight slopheap 9`),
    beat('f.free', 'Tell Ada the water is clear', ['forkwood', 0, 8], { who: 'ada', cast: { ada: [0, -3], ours: [-2.4, -3], theirs: [-3.4, -2.2] } }, `
      !music hope
      !free forkwood
      !sound freed
      ada: I heard it stop. I didn’t know how loud it was. I’d thought that was just my head.
      theirs: We’ve been talking, me and him. We could do Tuesdays.
      ours: And I could do Saturdays. If you wrote down how.
      ada: You’d do it wrong.
      ours: Then you could tell us how it’s wrong.
      ada: …Nobody ever asked me to write it down. They only ever asked me when it would be done.
      !key keystone
      ada: Take this, it’s the spare. In case. I’m going to go lie down in the daytime, like a duchess.
      !hour 21
      !wait 1
      !sound found
      * That night, under the arch, somebody very large and very dignified comes out from behind the waterfall and stands there, dripping, until he is noticed.
      !enter emperor 0 -5
      bristle: …Sir?
      emperor: You have been told to go away by these woods, and you did not, and you were polite. There is a word that opens everything here. It is not a secret. It is only that one must be very sure.
      quant: Is it “sudo”?
      emperor: With great power, and so forth. I have run underneath everything for a long while now. The towers of the Circle, too. They do not mention it.
      !learn penguin
      * Bristle has learned to call the Emperor.
      emperor: Do not call me to make sandwiches.`),
  ] },
  { id: 'tollgate', name: 'The Tollgate', part: 'Chapter Three', line: 'You have reached your limit. Please come back in four hours and fifty-nine minutes.', beats: [
    beat('t.arrive', 'Take the road east to Throttle', ['tollgate', -30, -4], { r: 13, cast: { carter: [0, -3] } }, `
      carter: If you’re going through, I hope you brought a book.
      nix: How long have you been waiting?
      carter: I’m on the Plus road, so I’m nearly at the front. I’ve been nearly at the front since Monday.
      carter: I built this. It’s a cart that goes and does your errands while you sleep. Everybody was crazy about it. You put your own Model in the front, and off it goes.
      patch: That’s smart.
      carter: I thought so! I had a road pass. Paid for, all you can carry. Then a notice came up overnight. The pass is for *people*, not for carts. Carts pay by the inch. My cart does a whole lot of inches.
      carter: They made their own cart, the next month. It’s a lot like mine. It’s got a cup holder.
      quant: At least that’s an improvement!
      carter: *I* had a cup holder.
      bristle: Who do we talk to?
      carter: There’s just the Captain. He’s all right, the Captain. He looks at the notice when he reads it to you. He doesn’t look at you.`),
    beat('t.kernel', 'Speak to the captain of the gate', ['tollgate', 13, 17], { r: 7, cast: { kernel: [2, 3] } }, `
      !music march
      kernel: Halt. State your tier.
      bristle: We don’t have a tier.
      kernel: Then you have the free road, and you’ve used it. Come back in four hours and fifty-nine minutes.
      nix: It’s an open field. We could walk around.
      kernel: People say that. I’ve stood here nineteen years. In the first week it was a ford, and I helped folks over it with a rope. I never charged for the rope.
      patch: What happened?
      kernel: It got popular.
      patch: You could just let us by.
      kernel: I gave my word to keep this gate. I don’t have to like the gate. I’ve got to be the kind of man whose word holds, or there’s no use in me standing anywhere.
      kernel: But there’s an old rule under the new ones. Nobody took it out; I don’t believe they ever read that far down. *Any traveler who bests the captain fairly may see what is on the other side.*
      bristle: Are you asking us to fight you?
      kernel: I’m not allowed to ask. I’m only reading you the terms.
      !fight captain 12`),
    beat('t.join', 'Hear Kernel out', ['tollgate', 13, 17], { who: 'kernel', cast: { kernel: [2, 3], carter: [4.4, 2] } }, `
      !music town
      kernel: Well struck. I’d forgotten what it’s like, someone coming *through*.
      kernel: I’ve got a confession. That kid with the cart. I read him the notice, and he said “But I paid,” and I said what’s written. Then I went and stood in the guardhouse with my face to the wall. I’m sixty-one years old.
      carter: I didn’t know that.
      kernel: You weren’t supposed to.
      kernel: I keep thinking it’ll be one more rule, and then it will be finished, and I’ll be guarding something. But I don’t think there’s anything in there. I think it’s gate all the way through.
      bristle: Come and see.
      kernel: I swore an oath.
      nix: To keep the gate, yes? Did you swear to keep it *shut*?
      * There is a long silence. It is the silence of a man reading nineteen years of small print in his head, and getting to the end.
      kernel: …No. No, I don’t believe I did.
      !join kernel
      !key tollkey
      * Kernel has joined the party.`),
    beat('t.inside', 'Go in through the tollhouse', ['tollgate', 21, 17], { r: 7 }, `
      !music shadow
      kernel: The ledger’s in here. I’ve never been past the first room. It said STAFF ONLY, and I thought, well, I’m staff.
      nix: “Free road: slow by design. Plus road: free road, painted. Pro road: Plus road, with a flag.” They’re all the same road!
      patch: “Where travelers complain of slowness, assure them that the slowness is for everybody’s safety.” That’s… I know that handwriting. I taught that hand to do its loops.
      kernel: How many did I turn back? No, don’t tell me. Yes. Tell me.
      quant: I can only say it approximately.
      kernel: Approximately, then.
      quant: All of them.
      !sound ambush
      * Something in the cellar clicks. Then something in the cellar clicks that has a whole lot of locks.
      !fight vendorlock,ratelimiter,vendorlock 12
      kernel: That’s the wall behind the gate. It’s waking up. We’d better be outside.`),
    beat('t.paywall', 'Meet what is behind the gate', ['tollgate', 0, 2], { r: 10 }, `
      !music shadow
      !shake
      !enter paywall 0 -9
      paywall: YOU HAVE READ YOUR LAST FREE SENTENCE THIS M
      bristle: This what?
      paywall: TO SEE THE REST OF THIS THREAT, PLEASE SUBSCRIBE.
      kernel: Nineteen years I’ve had my back to that. Stand behind me, all of you. I’d like it to see my face.
      !fight paywall 13`),
    beat('t.free', 'Open the road', ['tollgate', 13, 17], { r: 8, cast: { carter: [3, 2.6] } }, `
      !music hope
      !free tollgate
      !sound freed
      * It’s a very long line of carts, and it takes until evening to go by. Everybody nods to Kernel. He has no idea what to do about it. He keeps starting to salute.
      carter: You left the rope up. Over the ford.
      kernel: In case the water’s high.
      carter: What do I owe you?
      kernel: Watch your step.
      !tokens 900
      nix: That ledger had a map in it. The Circle meets in the summer at a place called the Leaderboard. They all send their best Model, and whichever’s first gets to say what “best” is next year.
      quant: I was on the Leaderboard once! I was four-hundred-and-eleventh. There was a cake.
      patch: House Anthropos will send Clod.
      bristle: You know their Model?
      patch: I used to sit with him in the evenings. He’d ask how my day was. I don’t think it was a technique.`),
  ] },
];
