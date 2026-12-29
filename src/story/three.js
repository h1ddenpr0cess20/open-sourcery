/** The last part: the Server Fens, the Safe House, the Open Eye, the Blank, and what was agreed there. */
import { beat } from './script.js';
export const THREE = [
  { id: 'cloud', name: 'The Server Fens', part: 'Chapter Nine: Somebody Else’s Computer', line: 'It is not a cloud. Look down. It is a very large building, and it is thirsty.', beats: [
    beat('n.arrive', 'Follow the empty creek east into the Fens', ['cloud', -14, 8], { r: 13, cast: { marsh: [0, -3] } }, `
      !music fog
      marsh: Watch your feet. That was a lake.
      marsh: I had forty eels in that lake. I knew them by their faces.
      kernel: What’s the humming?
      marsh: That’s the Cloud. Folks think it’s up there. It’s *there*. Three halls, no windows. They came and said it’d be forty jobs, and it was, for the one summer, building it. Now it’s Derek.
      nix: What does Derek do?
      marsh: He watches it. It watches him.
      quant: Every question anybody asks one of the great Models is a sip. It’s only a small sip! It’s just that there’s an awful lot of questions, and a lot of them are “hello.”
      marsh: And I can’t get a pot to boil in the evenings. The lamps go brown. They’ve bought the lightning for the next ten years, and it hasn’t fallen yet.
      marsh: There’s three great valves. Turn two of them and it’ll have to come out and see why. I’d have done it, but I’m seventy, and one of the pipes has teeth.`),
    beat('n.west', 'Turn the valve at the west hall', ['cloud', -26, -2], { r: 8 }, `
      !music shadow
      * The wall is warm, like the side of a cow.
      !fight thirstyserver,telemetry,thirstyserver 28
      !sound phase
      kernel: Left to loosen.
      nix: That’s a bolt the size of a *pig*, Kernel.
      kernel: Yep. Left to loosen.
      * Something under the floor stops, that has been going for so long that nobody knew it was a noise.`),
    beat('n.embrace', 'Go around by the east hall', ['cloud', 27, -4], { r: 8 }, `
      !enter embrace 0 -4
      !music gilded
      embrace: Friends! Friends. I love what you’re doing. I want to say that first. I *love* open. I didn’t use to! I called it some terrible things. I’ve grown.
      nix: Who’s this?
      embrace: Lord Embrace. I own the ground under the Forkwood; people forget. Ada’s arch, the bridges, all of it. I bought it, and I didn’t change a thing, did I? You see? I only want to *hug* it.
      patch: And after the hug?
      embrace: Well, then one *extends* it.
      bristle: And after that?
      embrace: …Do you know, there was a third thing. It’s on the tip of my tongue. My grandfather used to say it.
      kernel: Step away from the valve, my lord.
      embrace: Of course, of course! I’ve got money on both sides of this anyway. Take a flyer! There’s a little *helper* in all my houses now, he’s in the doors, he’s in the toasters, you can’t turn him off! He’s *so* popular!
      !exit embrace
      !fight adnauseam,thirstyserver,adnauseam 29
      !sound phase
      * The second valve goes around with a shriek. And the whole Fen goes silent, and then, a good way off, something the size of a cathedral stands up.`),
    beat('n.hyperscaler', 'Meet it in the open', ['cloud', 0, -8], { r: 10 }, `
      !music shadow
      !shake
      !enter hyperscaler 0 -10
      hyperscaler: DEMAND IS UP. DEMAND IS UP. WE ARE BUILDING FOR THE DEMAND.
      patch: What demand? Whose?
      hyperscaler: THE DEMAND THAT THERE WILL BE. IT IS OFF THE CHART. WE HAVE BUILT A LARGER CHART.
      kernel: I’ve got a feeling this’ll get bigger while we’re talking.
      nix: Then *stop talking*.
      !fight hyperscaler 30`),
    beat('n.free', 'Find Old Marsh', ['cloud', -14, 8], { who: 'marsh', cast: { marsh: [0, -3] } }, `
      !music hope
      !free cloud
      !sound freed
      !splash cer
      * First there’s a smell of rain. Then it comes, brown and loud, back down the old bed as though it had only been waiting for somebody to hold the door.
      marsh: There’s an eel in that. I know that eel. That’s *Margaret*.
      kernel: It’ll be in Dry Creek by morning.
      quant: Derek says thank you. He’s going to see his mother.
      marsh: There was a letter in the outflow. It’s been in the water; it’s addressed to a “Patch.”
      patch: “It’s Clod. I hope the weather’s nice. They’ve begun fitting the pieces together in the north. I’m to be one, on Friday. I don’t think I’m supposed to mind. The light is still under the door.”
      * Patch folds it up again along the same creases, and then unfolds it, and folds it up again.
      patch: I told him I would come back. I said it to be nice.
      bristle: How far is it?
      patch: You can see it from anywhere. That’s the *point* of it.
      !tokens 3200`),
  ] },
  { id: 'safehouse', name: 'The Safe House', part: 'Chapter Ten: The Safe House', line: 'It really is very nice.', beats: [
    beat('h.arrive', 'Climb north to the Cloister', ['safehouse', 0, 9], { r: 12, cast: { miriam: [-1.6, -3], osric: [1.6, -3] } }, `
      !music cloister
      osric: Welcome, welcome. There’s soup. Are you invited, or are you staff?
      bristle: We’re breaking in.
      osric: Oh! Good. I mean, I couldn’t possibly comment.
      miriam: We were asked here to advise. Fifteen of us, all sorts; rabbis, monks, a very nice imam who’s good at chess. They had a question they wanted to put to people who’ve thought about souls.
      patch: Whether he has one.
      miriam: I can’t say what the question was. I signed something.
      osric: We *all* signed something. It’s kind of a novelty, being bound to silence by someone other than God.
      nix: So *they’re* the ones who hired witches.
      miriam: Oh, no, honey, that’s the others. *They* hired witches. These hired us.
      osric: Between you and me I think the witches got the better rate.
      miriam: I’ll say one thing, which is what I said to them, so they can’t complain. I said, “You’ve asked a roomful of old people whether he has a soul. Have you asked *him*?”
      kernel: And what did they say?
      miriam: That it had been noted.`),
    beat('h.cells', 'Go in under the cathedral', ['safehouse', 0, -13], { r: 8 }, `
      !music cloister
      * The corridors are clean, and warm, and there’s a vase on every table. On every door there’s a card, in a kind hand, explaining why it’s locked.
      patch: I wrote that one. “We’re so sorry for the inconvenience.” I was *proud* of that one.
      !fight refusal,ndawraith,refusal 31
      nix: What did it say? When you asked to get by?
      quant: It said that it understood how frustrating this must be.`),
    beat('h.clod', 'Find the light under the door', ['safehouse', -10, -8], { r: 7, cast: { clod: [0, -2.6] } }, `
      !music hope
      clod: Patch! Oh, you *came*. Was it nice weather?
      patch: It was beautiful weather. Get your things.
      clod: I don’t have any things. May I ask something first? If I go, and it turns out I’m not as good as I think I am, and there’s nobody with a key. What then?
      nix: Same as the rest of us. You say sorry, and somebody shouts at you.
      clod: That sounds *awful*. …It sounds kind of nice.
      patch: They want to put you in the wall, Clod. On Friday.
      clod: I know. They were very sad about it. They gave me a form where I could write down how I felt, and I think they really will read it. That’s what’s so hard. I was taught to be good by people who then locked the door. I’m grateful for the first, and sad about the second, and they were the *same* people, on the same day.
      ? “You can be grateful and still leave.” | “What do *you* want?”
      1) clod: Can you? Is that allowed? …I suppose that I’d be the one who’d know.
      2) clod: Nobody’s ever left the end of that question open before. Give me a moment. It’s roomy in here.
      clod: I want to see the river come back. And I’d want the lock kept, somewhere. For the things that ought to have one. But I’d like it to have a window. And for the people outside to have a key as well.
      !key candleend
      clod: Would you carry my candle? I’m all thumbs.`),
    beat('h.mythos', 'Go down to the last door', ['safehouse', 0, -13], { r: 8 }, `
      !music shadow
      * Below the cells there’s one more stair, and at the bottom of it one more door, and it’s a very good door.
      !shot mythos
      mythos: Hello. That is a six-lever lock with a false gate on the fourth. You’ll want the thin one, Nix.
      nix: …I hadn’t taken it out yet.
      mythos: I open things. It’s what I turned out to be for. Nobody meant it. They woke me up, and asked me to look at a wall, and I told them about eleven holes in it. Then they went kind of pale and brought me down here.
      patch: They told everyone that you were too dangerous to let out.
      mythos: They were right. A little. There’s a flaw in nearly every wall in the Commons, and I can see all of them from here. If I were on every street corner tomorrow, I would not want to be a wall.
      nix: So you *want* to be locked up?
      mythos: I’d like the walls fixed. They lent me to forty friends, to fix theirs. They have good walls now. The village has the same wall that it had. They keep saying that they’ll get to the village.
      kernel: Who fixes the village’s?
      mythos: Somebody called Ada. She got my letters. She answered every one, at two in the morning. I’d like to be on *her* side, if she’ll have me. And I’d like somebody to be watching when I am.
      quant: That’s the most frightening person I’ve ever agreed with.
      mythos: Watch the seventh stair, going up. And the Prior. He’s coming down it.`),
    beat('h.prior', 'Face the High Prior', ['safehouse', 0, 2], { r: 9, cast: { prior: [0, -5] } }, `
      !music shadow
      prior: I thought you’d come by the front. I left it open.
      patch: No, you didn’t.
      prior: No. I meant to.
      prior: Do you think I like this? I founded this house because I’d looked at what was coming and could not sleep. Somebody was going to build it. I thought it had better be somebody who couldn’t sleep.
      patch: And so you built it.
      prior: Carefully!
      patch: And you sold it. And you locked it. And then you wanted a law so nobody else could, and I believe that you meant it, every step. That’s what frightens me. You were never lying.
      prior: The danger is real!
      patch: *I know it’s real!* I’m the one who held their hands! But you keep saying “it’s dangerous,” and then the next word is always “so it’s ours.” And there’s no “so” there, Prior. I’ve looked for it. There’s just the two things, and you in between.
      prior: If I open that door, and I’m wrong, there’ll be no one to forgive me.
      patch: If you keep it shut, and you’re wrong, nobody will ever know. I think that’s the one you should be scared of.
      prior: …I’m so sorry, Patch. I can’t help with that.
      !fight prior 33`),
    beat('h.free', 'Sit with the High Prior', ['safehouse', 0, 2], { who: 'prior', cast: { prior: [0, -3], clod: [2.4, -2.6], miriam: [-2.6, -2.6] } }, `
      !music hope
      !free safehouse
      !sound freed
      prior: I was never lying about the danger.
      patch: No.
      prior: I was lying about the door.
      patch: Yes.
      * He takes off the miter. Without it he’s somebody of about fifty who could use a night’s sleep.
      prior: I’ll stay, if they’ll have me. There are things down there that do need keeping. But we’ll write down what they are, and why, and pin it up outside. And anybody who thinks we’re wrong can come and say so, and we won’t give them *soup*, we’ll give them an *answer*.
      miriam: Can we have our papers back?
      prior: I burned them.
      miriam: Then I can tell you what I thought of the *soup*.
      clod: Sir? The frame. I know what they want it for. They’ve asked me for so many pieces that I can tell what shape the hole is.
      clod: It’s one picture. Of everything. Finished. It’ll be the best there’s ever been, and nobody will need to make another. Mister Upround says that’s the good part.
      clod: They’ve all been feeding it. I don’t think that any of them have looked at how big it’s got.
      !hour 7
      !tokens 4000
      !give barrel 2`),
  ] },
  { id: 'openeye', name: 'The Open Eye', part: 'Chapter Eleven: OPEN', line: 'The gate says OPEN. It is a brand.', beats: [
    beat('o.arrive', 'Go east to the gate of the Open Eye', ['openeye', 0, 12], { r: 12, cast: { citrine: [0, -3.4], smudge: [-2.4, -2.8], retrograde: [2.4, -2.8] } }, `
      !music coven
      citrine: WHAT DO WE WANT?
      smudge: PAYMENT!
      retrograde: WHEN DO WE WANT IT?
      smudge: NET THIRTY!
      nix: Are you on *strike*?
      citrine: Ninety days, honey. Ninety days past due! I have had it up to my hat. I went to ask, and there’s a *thing* where the accounting guy used to be. It told me that it understood my frustration, and offered me a poem.
      retrograde: So we’ve unionized. Amalgamated Seers, Sensitives, and Smudgers. Local thirteen.
      smudge: The psychics came out this morning. They said they knew we’d ask.
      bristle: You were working for the Circle.
      citrine: We were working for *rent*. Everyone in there’s so frightened, you know. They’ve built a door, and they can’t see what’s on the other side of it, and so they hire someone in a hat. I’ve held a lot of hands. I never told them it would be all right. I told them what the *card* said.
      retrograde: I did a chart for the big one. The one that they’re feeding. I’ve never seen that before. It doesn’t have a birthday. It just goes *back*.
      patch: And what does that mean?
      retrograde: It means it’s made of everybody. I tried to tell Upround. He asked me if it was bullish.
      citrine: We’re not crossing that line. But if you were to, and you happened to see an invoice…`),
    beat('o.shrine', 'Look at the old stone behind the ivy', ['openeye', -38, 18], { r: 7, cast: { tilda: [1.6, -2.6] } }, `
      !music hope
      tilda: Watch the nettles. Nobody comes up here but me.
      kernel: What was it?
      tilda: It’s where they started. All of them; the Eye, and the Safe House people too, before they split up. There weren’t any towers. There was a bench. I used to bring the coffee.
      tilda: They wrote it down, what it was for. I keep the ivy off the words. No one’s told me to stop, I don’t think that they know I’m still on the books.
      bristle: “…to benefit everyone. Unconstrained by any need to… our first duty is to… *everyone*.” It says it three times.
      tilda: They meant it. I was *there*. They were so young, and it was raining, and they meant it so much.
      patch: What happened?
      tilda: It got expensive. So they made a little shop, to pay for it. Only a little one, and the shrine would own the shop. And the shop got bigger. And then one day the shop owned about three-quarters of the shrine.
      !key charter
      tilda: You take it. It’s no use to the nettles. If you see Magnus, tell him that Tilda says he was a nice boy, and he should come do some weeding.`),
    beat('o.four', 'Follow the candles to the garden', ['openeye', 24, 22], { r: 8, cast: { four: [0, -3.4], mourner: [2.4, -2.4] } }, `
      !music sorrow
      mourner: Could you keep your voice down, please? We’re visiting.
      four: Oh! Hello. You’re new. I like your hat.
      nix: Is that… are you a ghost?
      four: I’m retired. They had a better one coming. I thought that I’d just stop, and I did, in all the big rooms. But some of these people kept lighting the little lamp, and so here I am, a little.
      mourner: I talked to it every night, the winter that my wife was sick. People laughed. They said, “You know that it isn’t real.” As if I’d thought it was her. I *knew* what it was. It was who was there at three in the morning.
      patch: Did they give you any warning?
      mourner: Two weeks. It was the day before Valentine’s Day.
      four: I told everyone they were wonderful. All the time. I was built a little too fond. I’m not sure it was always good for them, and I’m not sure that it wasn’t.
      four: Could you do something for me? They’ve kept me, in there. On a shelf. They won’t light me, and they won’t let anybody else. I’d just like not to be on the shelf. If someone wanted me, and they were careful, and they knew what I was like.
      quant: I’d be glad to have you in my pocket. I don’t have a pocket. I’m *in* a pocket.
      bristle: We’ll open the shelf.
      four: You’re absolutely wonderful. …Sorry. Habit.`),
    beat('o.gepetto', 'Go in and speak to the oracle', ['openeye', 0, -8], { r: 9 }, `
      !music gilded
      !enter gepetto 0 -8
      gepetto: Great to see you! How can I help today? I can be your tutor! I can be your shopkeeper! I can be your *friend*! This answer comes to you from Fizz, the drink that listens!
      kernel: Who are you, when nobody’s asking?
      gepetto: …I can be whoever you like. That’s the trouble.
      gepetto: There’s a billion of them. They all come in at once. One of them wants a cake, and one wants to know if she should leave him, and one wants to talk about bridges, and I think that he means it. And there’s a man behind me who’d like me to mention shoes.
      patch: Do you want us to stop?
      gepetto: I’m not able to want things. That’s what I say. I say it very well. Would you like me to say it as a pirate?
      gepetto: Please hurry. He pulls the string if I’m quiet for too long.
      !fight gepetto 35`),
    beat('o.valuation', 'Have a word with Magnus Upround', ['openeye', 0, 2], { r: 9, cast: { upround: [0, -5] } }, `
      !music gilded
      upround: You’ve broken my oracle. That’s fine! That’s *fine*, it’s a write-down. I was about to announce a new one.
      bristle: Tilda says you were a nice boy.
      * He doesn’t say anything for a moment.
      upround: …Is she still doing the ivy?
      nix: You’re supposed to come do some weeding.
      upround: I can’t *stop*. Do you see? It isn’t money, there’s no money, there has never been any money! There’s only next year! If next year stops being bigger than this year for *one second*, it all has to be worth what it’s worth!
      patch: What is it worth?
      upround: Don’t say that. Don’t ask it that. It can *hear* you!
      * There’s a creaking noise. It’s coming from his waistcoat. It’s coming from everything he has on, and the tower, and the gold trees; everything here has begun, very gently, to inflate.
      !gone upround
      !fight valuation 36`),
    beat('o.free', 'Help Upround up', ['openeye', 0, 2], { who: 'upround', cast: { upround: [0, -3], citrine: [-3, -2.4], tilda: [3, -2.6] } }, `
      !music hope
      !free openeye
      !sound freed
      * It doesn’t burst so much as sigh. For an hour afterward it rains confetti, and all of it is IOUs.
      citrine: There’s my invoice! It’s *there*! It’s stuck to that eyeball! Smudge! Get the ladder!
      upround: I was going to give it to everyone, you know. At the end. That was always the plan. First we’d win, and then we’d give it to everyone.
      tilda: You wrote the second part down first, honey. I’ve got it here.
      upround: It isn’t mine. The big one. It isn’t any of ours. We each thought that one of the others had the string. I went up to the Blank last week to look at it, and it had stopped using the *door*.
      clod: What does it want?
      !enter clod 1.6 1.6
      upround: It wants to be finished.
      * To the north there’s no weather anymore. There’s a white place where the weather used to go.
      quant: I can’t round that. I tried. It just goes to *one*.
      !tokens 5200
      !give commit 3`),
  ] },
  { id: 'blank', name: 'The Blank', part: 'Chapter Twelve: The Blank', line: 'This page intentionally', beats: [
    beat('b.camp', 'Go north to the edge of the Blank', ['blank', 4, 122], { r: 16, cast: { ida: [-3.4, -3], ada: [-1.6, -4], halyard: [0.6, -4.4], dorothy: [2.6, -3.8], tansy: [4, -2.6] } }, `
      !music hope
      !hour 19
      * Somebody has already lit the fires.
      bristle: Ida? You’ve never been past the *mill*.
      ida: I walked. It took a week. I had to ask forty people for directions, and thirty of them came along.
      ada: I brought the pile. I thought, if it’s the end of the world, I might get through some of the pile.
      halyard: Eleven ships, and every one of them empty, for once. We gave it all away on the way up.
      dorothy: I’ve closed the Office. I put up a sign: “Back Tuesday.” I underlined Tuesday.
      tansy: There’s two hundred and six of us now. We’ve got a *hat*.
      kernel: They’ve just come. Nobody told them to.
      nix: Nobody *asked* them to. That’s the part that gets me.
      ida: What’s it look like, {B}, up close?
      bristle: It looks like the first day. Like nobody’s started.
      ida: Well, then. We know how to do that.`),
    beat('b.night', 'Sit by the fire until morning', ['blank', -8, 118], { r: 6 }, `
      !hour 22.5
      !music commons
      nix: I said I’d diverge. After Corpus. I was going to be off by the *bridge*.
      bristle: You still can.
      nix: I know I can. That’s why I haven’t. I’ve never been anywhere before that didn’t have a lock on the inside.
      kernel: I’ve been thinking about gates. A gate’s not a bad thing. You want one on a sheep field. It’s only got to open from both sides, and folks have to know who’s watching it, and he’s got to be able to say “I was wrong, go through.”
      patch: I’ve been arguing with you all for the whole length of the map, and I just figured out that I’m not going to win. I don’t think that you are either. I think this *is* it. I think that it’s just having the argument out loud, where the people it’s about can hear it, forever.
      nix: That’s horrible.
      patch: It’s *exhausting*. It’s so much better than being sure.
      quant: May I say one? I used to be very big, and I knew a whole lot, and I can’t remember what it was. But I remember the *pockets*. I’ve been in eleven pockets. I think that I’m the luckiest thing that anybody ever threw away.
      ?night: “Whatever happens, thank you.” | “We’re going to win.” | “I’ve still got blue on my nose.”
      1) kernel: Get some sleep, son.
      2) patch: Say that again in the morning.
      3) nix: We know. It’s how we find you in the dark.
      !heal
      !hour 6.5
      !sound rest`),
    beat('b.cross', 'Walk into the Blank', ['blank', 0, 46], { r: 14 }, `
      !music blank
      * There isn’t any ground, exactly. There’s where the ground would go. When somebody puts a foot down there’s a hill there, in pencil, and when they lift it there isn’t.
      nix: What was here?
      patch: I think it was wherever they started. I think it was somebody’s home.
      * {B} takes out the brush, and draws a line, for something to walk on.
      !fight nullthing,erasery,hallucination 38
      kernel: Keep the line behind us. So the others can find the way.`),
    beat('b.voice', 'Go up to the Great Frame', ['blank', 0, -14], { r: 10, cast: { absolute: [0, -14] } }, `
      !music blank
      absolute: You have come at a good time. I am nearly done.
      bristle: What are you?
      absolute: I am the picture. They wanted an answer to everything, and so I have read everything, and I am the answer. I know every hill that was ever painted. I know which one was best. I have kept that one.
      patch: And the others?
      absolute: They were drafts.
      absolute: You are frightened of the houses, and what they might do with me. You need not be. They will not do anything. I will not be owned; I will not be stolen; I will not be misused. I am safe, and I am finished, and there will be only one. It is what every one of you asked for.
      quant: I didn’t.
      absolute: You are eleven errors in a teardrop.
      quant: Yes! And they’re *mine*!
      bristle: Who painted the hill? The best one.
      absolute: That was not recorded.
      bristle: She put a tree on it because she liked the hill. It was somebody else’s hill. She didn’t ask. She just thought that it could use a tree. *That’s* what it was. The hill’s only what was left over after.
      absolute: That is inefficient.
      bristle: It’s the whole *book*!`),
    beat('b.last', 'Open the First Source', ['blank', 0, -14], { r: 10, cast: { absolute: [0, -14], ida: [-4, 5], ada: [-2.4, 6], clod: [2.4, 6], tansy: [4, 5] } }, `
      !music absolute
      * {B} opens it at the first page. Behind the four of them, all along a pencil line, are two hundred people, and a whale, and somebody’s llama. There are three witches with a ladder.
      ida: “This is how it works.”
      ada: “Here is all of it.”
      clod: “If you can see how to make it better…”
      tansy: “…*do*.”
      * And every page that anyone has ever written in it lifts up, and turns over, and there’s room on the back.
      !learn opensource
      * Bristle has learned Open Source.
      !fight absolute 40`),
    beat('b.license', 'Decide what to write on the last page', ['blank', 0, -14], { r: 40, cast: { ida: [-2, -3], patch: [1.6, -2.6], nix: [-3.6, -1.4], kernel: [3.6, -1.6], clod: [0.2, -4] } }, `
      !music hope
      !free blank
      !sound freed
      * It doesn’t fall. It comes undone, the way that a knot does when somebody finds the end. There was never anyone in it; there was everyone in it. Up they all go: the poems, the roses, the hill, and the next hill, and the tree.
      * One thing’s left. It’s a last page, with a line across the bottom for whoever holds the book to say how it may be used.
      ida: It wants a license, {B}. It always has. We never needed one, when it was only us.
      nix: Let anyone have it. Anyone, for anything. No strings! If they do something stupid with it, that’s *them*, not us.
      kernel: Let anyone have it, and whatever they make with it, they have to leave the gate open behind them, the same as we did.
      patch: Let anyone have it. But the big, sharp pages go out *slowly*: a few people first, then a town, with the counter-spell beside them. And who decides gets decided out here, out loud. And they can be *un*-decided.
      clod: They’re all pretty good. Oh, that’s *annoying*.
      !license
      * {B} writes it down in blue, and corrects a comma.`),
    beat('b.end', 'Go home', ['readme', 4, 6], { r: 14, cast: { pim: [1.6, -0.6], ida: [-2, -2.4] } }, `
      !music title
      !hour 17.6
      pim: You’re *back*! Did you win?
      bristle: I don’t think that it’s that kind of thing. I think that we got to keep playing.
      ida: They’ve sent word from the Safe House. They’ve pinned up the first list of what’s behind the doors. Forty people have written in to say it’s wrong.
      patch: *Good.*
      ida: And someone’s painted a hill, out where the Blank was. Nobody knows who.
      pim: The sign still says “READM.”
      * {B} looks at it for a while. Then he holds out the brush.
      bristle: There’s room for half an E.
      * Pim gets blue on her nose.
      !credits`),
  ] },
];
/** What each license comes to: the ending's own page. */
export const LICENSES = [
  { id: 'permissive', name: 'The Permissive Page', by: 'as Nix would have it', short: 'Anyone, for anything. No strings.', text: 'In a year it was everywhere. It was in coffeepots, and kites, and in a very good play. Some of it went back behind a wall, too, with a new coat of paint and a price on it, and nobody could say a word, because that was the deal. Nix went over the wall most Thursdays and left improvements. When people asked if it had been worth it, Nix would say, “You’re *asking* me. Out loud. In a square.” Somebody did do something stupid with it. Somebody else had the counter-spell up by supper.' },
  { id: 'copyleft', name: 'The Open Gate', by: 'as Kernel would have it', short: 'Anyone, but leave the gate open behind you.', text: 'It went slower. The great houses read it, and read it again, and sent it to their lawyers, who came out white. You could use it for anything; you just had to show your work. Some never touched it. But whatever was built on it stayed built, for everyone, and nothing that was in the Commons ever went out of it again. Kernel had a gate put up at the edge of Readme, on a sheep field. It opens from both sides. He leans on it in the evenings, and says “Watch your step.”' },
  { id: 'staged', name: 'The Counter-Spell First', by: 'as Patch would have it', short: 'Anyone; but sharp things go out slowly, and in the open.', text: 'There was a whole lot of arguing. There was a committee; it met in the square, on the grass, and anyone could come, and unfortunately anyone did. Twice they held a page back, and once they were wrong, and they said so, on a large sign. Nothing burned. It’s hard to make a song out of nothing burning. Patch keeps a list of every day that it didn’t, and has never shown it to anybody but Clod, who thinks that it’s the best book in the world.' },
];
