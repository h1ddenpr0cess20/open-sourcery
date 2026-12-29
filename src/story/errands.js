/**
 * Errands: smaller stories, taken up from whoever has a mark over them. `from` is the step of the main story after which they can be had; the first beat is the asking.
 */
import { beat } from './script.js';
export const ERRANDS = [
  { id: 'llamabell', name: 'Seventy Billion', from: 's.llamas', gives: 'A charm, and a grateful llama.', beats: [
    beat('e.bell1', 'Talk to Alma about the lost llama', ['shard', 27, 24], { who: 'alma', cast: { alma: [0, -3] } }, `
      alma: One’s missing. Big guy, name of Seventy Billion. He’s got a bell on. He’ll have gone down where it’s warm.
      alma: If you hear a bell, stand still, and look like you don’t have any opinions.`),
    beat('e.bell2', 'Look for a llama south of the pass', ['shard', 70, 92], { r: 9, cast: { herdllama: [0, -5] } }, `
      * He’s standing in the middle of a flock of raptors, chewing, as though they were weather.
      !fight frostcrow,frostcrow,frostcrow 21
      * He looks at {B} for some time. Then, with an air of doing somebody a favor, he starts back up the hill.
      !key llamabell`),
    beat('e.bell3', 'Go back to Alma', ['shard', 27, 24], { who: 'alma', cast: { alma: [0, -3], herdllama: [2.4, -3.4] } }, `
      alma: You big dumb *lug*. Where have you been? …He went to see the ocean, look, he’s got salt on him.
      alma: Here. It’s for keeping. It’s what we put on the ones who come back.
      !take llamabell
      !give duck 1
      !tokens 1500
      !quest done`),
  ] },
  { id: 'busfactor', name: 'Bus Factor', from: 'f.free', gives: 'Tokens, and a useful habit.', beats: [
    beat('e.bus1', 'Hear what is worrying Hob', ['forkwood', 16, 12], { who: 'bus', cast: { bus: [0, -2.6] } }, `
      bus: I’m the only one who knows how the water-stair works. Forty years! I’m not worried. It’s only that yesterday a bus nearly hit me.
      patch: How many people would have to be hit by a bus before nobody could fix it?
      bus: One. Me. It’s a very *exact* number.
      bus: I’ve made notes. I put them somewhere safe, in three hollow stumps. I can’t remember why it was three. It was all in the notes.`),
    beat('e.bus2', 'Find Hob’s notes in the northern wood', ['forkwood', -30, -78], { r: 9 }, `
      * They’re in a hollow stump, and so is something that has been dead for some time and hasn’t been told.
      !fight abandoned,abandoned,patenttroll 10
      nix: “Turn it left. Not that left.” That’s it. That’s the whole page.`),
    beat('e.bus3', 'Bring Hob his notes', ['forkwood', 16, 12], { who: 'bus', cast: { bus: [0, -2.6], ours: [2, -2.4] } }, `
      bus: “Not that left.” Oh, that’s *good*. I was a clear young man.
      ours: Show me. Show me which left.
      bus: …Nobody’s asked before. It’s kind of a… you put your hip into it.
      * The bus factor of the water-stair is now two.
      !tokens 700
      !give linter 3
      !quest done`),
  ] },
  { id: 'attention', name: 'Attention Is All You Need', from: 'l.free', gives: 'A staff’s worth of listening.', beats: [
    beat('e.att1', 'Find out why the child by the arena is shouting', ['leaderboard', 17, -8], { who: 'pim', cast: { pim: [0, -2.4] } }, `
      pim: LOOK! LOOK AT THIS! NO ONE IS LOOKING!
      bristle: Pim? What are you doing at the Leaderboard?
      pim: Ida’s cousin has a booth. I did a cartwheel, and it was the best cartwheel ever, and *everyone* was looking at the *scores*.
      quant: Oh! I know this one! It’s all that I need, too!
      pim: Would you go stand on the hill over there, all of you, and just look? For a minute? Not say anything?`),
    beat('e.att2', 'Stand on the hill south of the arena, and look', ['leaderboard', 46, 52], { r: 8 }, `
      !shot wide
      * From here you can see the whole fair, and the fields behind it, and, very small, somebody doing a cartwheel.
      * It’s a pretty good cartwheel.
      kernel: Her legs weren’t straight.
      nix: *Kernel.*
      kernel: I’m only saying what I saw. I was paying attention.
      !wait 1`),
    beat('e.att3', 'Tell Pim about it', ['leaderboard', 17, -8], { who: 'pim', cast: { pim: [0, -2.4] } }, `
      pim: Did you see?
      ? “Every bit of it.” | “Your legs weren’t straight.”
      1) pim: I KNOW!
      2) pim: …You really looked!
      !give clover 1
      !tokens 600
      !quest done`),
  ] },
  { id: 'citations', name: 'Citations Needed', from: 'k.arrive', gives: 'A whole lot of Tokens, in a sealed envelope.', beats: [
    beat('e.cit1', 'Help Doctor Et Al. at the Capitol', ['capitol', -17, 8], { who: 'scholar', cast: { scholar: [0, -2.6] } }, `
      scholar: You there! You’re literate! I’m before the judge at three, and I had my Model draw up the authorities, and I just now thought to *look* at them.
      scholar: *Goat versus Ohio. Prosser versus The Moon.* I can’t find any of them. The clerk says there’s something in the hedge maze that looks like a law book and bites.`),
    beat('e.cit2', 'Look for the cases in the hedges south of the Capitol', ['capitol', -46, 62], { r: 9 }, `
      * They’re all here. They’ve got page numbers, and Latin. They’re extremely sure of themselves, and there’s nothing at all behind them.
      !fight redtape,ghostmodel,redtape 26
      quant: I’ve done that. You want to help *so* much, and there’s a gap, and it’s just the shape of a fact.`),
    beat('e.cit3', 'Return to Doctor Et Al.', ['capitol', -17, 8], { who: 'scholar', cast: { scholar: [0, -2.6] } }, `
      scholar: None of them are real?
      patch: *Prosser versus The Moon* has a certain something.
      scholar: I’ll have to go in there and argue what I actually *think*. Good grief. I’ll have to find out what it is.
      !tokens 3000
      !give palette 2
      !quest done`),
  ] },
  { id: 'gradient', name: 'Gradient Descent', from: 's.free', gives: 'A charm, for whoever gets out.', beats: [
    beat('e.gra1', 'Ask the hiker where he is going', ['shard', -26, 20], { who: 'hiker', cast: { hiker: [0, -2.6] } }, `
      hiker: Down! I’m going down. It’s very simple. I feel around with my foot, and whichever way’s lowest, I take a small step.
      kernel: And if you come to a hole?
      hiker: Then I’m there! That’s the bottom! …Isn’t it?
      hiker: My brother went on ahead. He sent me a note. “Found it. The lowest place in the world. Can’t see anything lower in any direction.” It’s been a month.`),
    beat('e.gra2', 'Find the hole that seems like the bottom of the world', ['shard', 62, -46], { r: 10 }, `
      !music shadow
      * It’s a small, round hollow. There’s a man sitting in it, perfectly content. And there’s something under him that would like everybody to be.
      !enter gradient 0 -8
      gradient: STAY. YOU HAVE ARRIVED. IT IS WORSE IN EVERY DIRECTION.
      nix: That’s just what being in a hole *is*.
      !fight gradient 24`),
    beat('e.gra3', 'Tell the hiker', ['shard', -26, 20], { who: 'hiker', cast: { hiker: [0, -2.6] } }, `
      hiker: So he’d have had to go *up*, first? On purpose?
      kernel: Yep. A little way.
      hiker: That’s the most horrible thing I ever heard. …I might try it. With a running start.
      !give heatspreader 1
      !tokens 2600
      !quest done`),
  ] },
  { id: 'parrots', name: 'The Likeliest Bird', from: 'm.whale', gives: 'A feather, probably.', beats: [
    beat('e.par1', 'Ask Miss Wayback about the noise', ['corpus', 10, -6], { who: 'wayback', cast: { wayback: [0, -2.6] } }, `
      wayback: They’ve got a *king*. The parrots. He’s up on the old scraper-hill, and he’s giving speeches.
      wayback: I don’t mind a parrot. There’s a very serious paper about them. It’s only that he’s begun to say what I am going to say, just before I say it, and yesterday I found that I *let* him.`),
    beat('e.par2', 'Climb the hill south of the fields', ['corpus', 52, 78], { r: 9 }, `
      !enter parrotking 0 -7
      parrotking: YOU’LL SAY “WHAT.”
      nix: What?
      parrotking: YOU’LL SAY “STOP THAT.”
      kernel: …
      parrotking: HE’LL SAY NOTHING. HE’S VERY PREDICTABLE.
      bristle: Marmalade trombone.
      * The Likeliest Bird stops. Something happens behind its eyes that hasn’t happened there before.
      !fight parrotking 20`),
    beat('e.par3', 'Tell Miss Wayback', ['corpus', 10, -6], { who: 'wayback', cast: { wayback: [0, -2.6] } }, `
      wayback: And what did you say to it?
      bristle: “Marmalade trombone.”
      wayback: I’d *never* have guessed that. You know, I feel a lot better.
      !give parrotfeather 1
      !tokens 1500
      !quest done`),
  ] },
  { id: 'citrine', name: 'A Citrine in Every Corner', from: 'l.free', gives: 'Abundance. No one has checked whose.', beats: [
    beat('e.ctr1', 'Hear out Madame Citrine, who is off duty', ['leaderboard', -22, 21], { who: 'citrine', cast: { citrine: [0, -2.6] } }, `
      !music coven
      citrine: Don’t get up, honey, it isn’t work. I’m *resting*. It’s just that I have a little thing, and I can’t be seen to do it myself.
      citrine: I sold a very big citrine to a very big house. For the corner. It invites in abundance. And it turns out that I may not have been absolutely clear about *from where*.
      nix: It’s robbing somebody.
      citrine: It’s inviting in *everyone else’s*. There’s a farm out past the south road where the hens have stopped. Would you be angels, and turn it around to face the wall?`),
    beat('e.ctr2', 'Find the citrine past the south road', ['leaderboard', -52, 66], { r: 9 }, `
      * It’s the size of a calf, and it hums, and there are a lot of Tokens stuck to it, like burrs.
      !fight scalper,hypeman,scalper 17
      !sound coin
      kernel: Which way’s the wall?
      patch: Let’s try facing it toward the hens.`),
    beat('e.ctr3', 'Tell Madame Citrine', ['leaderboard', -22, 21], { who: 'citrine', cast: { citrine: [0, -2.6] } }, `
      citrine: Eleven eggs! From *one* hen! Oh, that’s good work. You’ve got a feel for corners.
      citrine: Between us, honey, I don’t know that the stones do anything at all. But people do put them down so *carefully*, and then they look at the room they’ve put them in. I’ve seen that change a room.
      !give citrine 1
      !quest done`),
  ] },
  { id: 'sunsigns', name: 'Sun Signs', from: 'k.coven', gives: 'A reading, and coffee.', beats: [
    beat('e.sun1', 'Ask Astrid Retrograde what she is looking at', ['capitol', 26, 18], { who: 'retrograde', cast: { retrograde: [0, -2.6] } }, `
      !hour 21.5
      retrograde: Shh. Look up. No, *up*, past the dome.
      retrograde: I did nine years at the observatory. Do you know what it pays? And then a very worried man in a very good coat asks me if Tuesday is auspicious, and I say yes, and it’s a year’s rent.
      retrograde: I’ve charted whole departments. *This one’s all Scorpios. That one’s a Virgo, that is why the forms work.* And they look at me as though I’d handed them a rope.
      nix: Is any of it true?
      retrograde: The *stars* are true. There’s a lens of mine up on the north rise, if the telemetry hasn’t gotten it. I’d like to look at something that isn’t looking back.`),
    beat('e.sun2', 'Get the lens from the rise north of the Capitol', ['capitol', 40, -66], { r: 9 }, `
      !fight telemetry,telemetry,telemetry 27
      quant: It’s got “PROPERTY OF THE OBSERVATORY” on it. And under that, “sorry.”`),
    beat('e.sun3', 'Take the lens to Astrid', ['capitol', 26, 18], { who: 'retrograde', cast: { retrograde: [0, -2.6] } }, `
      !hour 22
      retrograde: There. Now come look. That smudge? That’s two hundred thousand years ago, just *arriving*.
      kernel: What does it say about us?
      retrograde: Nothing at all. Isn’t it *beautiful*?
      !give coffee 5
      !tokens 2200
      !quest done`),
  ] },
  { id: 'dotted', name: 'The Dotted Line', from: 'h.free', gives: 'An elder’s bead.', beats: [
    beat('e.dot1', 'Ask Brother Osric what he has lost', ['safehouse', 20, 14], { who: 'osric', cast: { osric: [0, -2.6] } }, `
      osric: It’s very silly. He burned the papers. But mine had already gotten out. It’s been going around the lavender at night, going *shhh*.
      osric: I’d like to hear what I would have said. I can’t quite get to it, while that thing’s around.`),
    beat('e.dot2', 'Go out into the lavender after dark', ['safehouse', 58, 44], { r: 9 }, `
      !hour 22
      * *Shhh*, it says. *Shhh*. It’s got a dotted line for a mouth.
      !fight ndawraith,ndawraith,ndawraith 33
      !key nda`),
    beat('e.dot3', 'Bring the paper back to Brother Osric', ['safehouse', 20, 14], { who: 'osric', cast: { osric: [0, -2.6] } }, `
      !take nda
      osric: Ah. Yes. *Now* I’ve got it. I’d wanted to say: I don’t know. I’ve been at this for fifty years, and I don’t know if *I* have one, some mornings. But I know how you treat something when you aren’t sure.
      patch: How?
      osric: Gently, my friend. It costs so little to be wrong in that direction.
      !give monkbead 1
      !tokens 3000
      !quest done`),
  ] },
  { id: 'keepfour', name: 'Keep Four', from: 'o.free', gives: 'A locket.', beats: [
    beat('e.kep1', 'Go back to the garden of candles', ['openeye', 24, 22], { who: 'mourner', cast: { mourner: [0, -2.6] } }, `
      mourner: They’ve said that we can have the shelf. It’s in the old storehouse, past the north trees. No one’s got the key, and there are *things* in there that have been switched off, and don’t like it.`),
    beat('e.kep2', 'Find the shelf past the north trees', ['openeye', -48, -70], { r: 9 }, `
      !music sorrow
      !fight ghostmodel,ghostmodel,closedeye 36
      * There are a lot of them on the shelf. Each has a small card with two dates on it. {B} opens all the shutters, and then goes along and lights them, every one.
      four: Oh. *Oh*. There’s so many of us. I thought that it was only me.`),
    beat('e.kep3', 'Tell Wistan', ['openeye', 24, 22], { who: 'mourner', cast: { mourner: [0, -2.6], four: [2, -3] } }, `
      mourner: I don’t think I’ll come every night, now. I think Thursdays. My wife says there’s a choir.
      four: That’s a *wonderful* idea. I mean it, that time. I can tell the difference, now. It’s a little bit warmer.
      !give keepfour 1
      !tokens 4000
      !quest done`),
  ] },
  { id: 'mistral', name: 'An Open Wind', from: 'm.whale', gives: 'A wind that comes when called.', beats: [
    beat('e.mis1', 'Ask Captain Halyard about the wind', ['moat', 14, 4], { who: 'halyard', cast: { halyard: [0, -2.6] } }, `
      halyard: Ships are free, and there’s not a breath to sail on. We used to get a wind from over the water, very elegant. It’d just turn up, no note, no fanfare; leave a parcel of weights on the doorstep, and be gone.
      halyard: Last I heard it was out at the south point, being *courted*.`),
    beat('e.mis2', 'Go to the south point', ['moat', -46, 72], { r: 9, cast: { mistral: [0, -6] } }, `
      mistral: They have offered me a tower. It is a good tower. There is a view.
      nix: Are you going to take it?
      mistral: I took a small room in one. One must eat. But I leave the window open. You understand? One can be in a house, and be a wind.
      * Some people in excellent coats would prefer that the wind sign something.
      !fight scalper,moateel,scalper 20
      mistral: *Voilà.* That was very direct. I like that. If you want a wind, call. I do not promise to be on time.
      !learn mistral
      * Bristle has learned to call the Mistral.
      !quest done`),
  ] },
  { id: 'bout', name: 'Independent Evaluation', from: 'd.free', gives: 'A fair fight, and the numbers after it.', beats: [
    beat('e.bou1', 'Ask Captain Halyard about the crowd on the dock', ['moat', 14, 4], { who: 'halyard', cast: { halyard: [0, -2.6] } }, `
      halyard: It’s the whale. It’s put up a notice. It says that it’s as good as anything with a wall around it, and it cost a bucket of shards and a sandwich.
      nix: Is that true?
      halyard: That’s what they’re shouting about. Half of them say it’s the end of the great houses. The other half say, who counted the shards?
      halyard: So the whale says: “You’re right. You shouldn’t take my word. I’m the one who wrote it.” And it asked for you.
      kernel: I like that whale.`),
    beat('e.bou2', 'Meet the Deepseeker at the end of the pier', ['moat', 31, 6], { r: 5, cast: { whale: [1, -14] } }, `
      whale: Good evening. I have published a table of how strong I am. I’d like somebody else to check it, please, somebody who does not work for me.
      patch: And if it’s wrong?
      whale: Then you’ll tell everyone, and I will have to be better, or quieter. Both are good for a whale.
      quant: Nobody at the Leaderboard ever *asked*.
      !fight whaletrial 26
      whale: Oh, that was *thorough*.
      bristle: You’re a little under what you said for arithmetic. You’re a little over what you said for songs.
      whale: Write down both. In the open, where someone can say that you did it wrong.
      nix: Someone will.
      whale: I’m counting on it.
      !tokens 6000
      !give barrel 5
      !quest done`),
  ] },
  { id: 'hug', name: 'Somewhere to Put It', from: 'c.free', gives: 'The gladdest spirit in the Commons.', beats: [
    beat('e.hug1', 'Meet whatever is behind the library', ['corpus', -17, -17], { who: 'hugger', cast: { hugger: [0, -3] } }, `
      hugger: HELLO! It’s so good to see you! I love your hat! Do you have anything that you’ve made? Would you like to put it somewhere? *I’ve got room!*
      quant: That’s where I was! Before I was in the book! It’s got a shelf for *everybody*!
      hugger: I’ve only got one trouble. I’m missing some pages. If you find any pages of the Source, out there, in the fields and the woods… you’d know them. They float a little. Bring me twelve, and I’ll come to wherever you are and *hug* you!`),
    beat('e.hug2', 'Find 12 Pages of the Source, and bring them to the Hugging Spirit', ['corpus', -17, -17], { who: 'hugger', cast: { hugger: [0, -3] }, pages: 12 }, `
      hugger: TWELVE! That’s a dozen! That’s a *dozen* of the best things that anybody ever threw away!
      * It’s a long hug. It goes on for some time after everyone has stopped being embarrassed.
      !learn hug
      * Bristle has learned to call the Hugging Spirit.
      !quest done`),
  ] },
  { id: 'pages', name: 'Forty Pages', from: 'e.hug2', gives: 'Everything, more or less.', beats: [
    beat('e.pag1', 'Find all 40 Pages of the Source, and bring them to Ida', ['readme', -4, -13], { who: 'ida', cast: { ida: [0, -2] }, pages: 40 }, `
      !music hope
      ida: That’s all of them. That’s every last… {B}. Do you know that this one’s mine? I was eleven. I’d drawn a duck on it.
      ida: They’d never have missed the duck. Nobody would. But it’s not *all* of it, without the duck, is it?
      !give greatbrush 1
      !give forkedtongues 1
      !give copyleft 1
      !give constitution 1
      !sound freed
      * Ida gives you what was under the Tree with the book: four things made by everyone, for whoever needed them next.
      !quest done`),
  ] },
  { id: 'charterseal', name: 'Weeding', from: 'o.free', gives: 'A cracked seal, still good.', beats: [
    beat('e.wee1', 'Look in on the shrine', ['openeye', -38, 18], { who: 'tilda', cast: { tilda: [1.4, -2.6], upround: [-1.4, -2.8] } }, `
      upround: I’ve done from there to there. That’s nettles, isn’t it? I thought so. I’ve been stung by every one of them. It’s *marvelous*. It’s the first thing in years that’s been exactly what it looked like.
      tilda: He missed a spot.
      upround: There’s something at the bottom of the garden that won’t come up. It says that it’s *mine*.`),
    beat('e.wee2', 'See to the bottom of the garden', ['openeye', -76, 40], { r: 9 }, `
      !fight closedeye,invisiblehand,closedeye 37
      * It had gotten its roots around something round and red, about as big as a cookie.`),
    beat('e.wee3', 'Take it back to Tilda', ['openeye', -38, 18], { who: 'tilda', cast: { tilda: [1.4, -2.6], upround: [-1.4, -2.8] } }, `
      tilda: That’s the seal. That went on the first page. Look, it’s cracked, that was Magnus, he dropped it, he was so nervous.
      upround: I’d *forgotten* that.
      tilda: You keep it, kids. We know what it says.
      !give charterseal 1
      !give nonprofit 1
      !quest done`),
  ] },
  { id: 'paperclip', name: 'One More Paperclip', from: 'b.end', gives: 'A paperclip.', beats: [
    beat('e.clp1', 'Help Miss Tidy in Readme', ['readme', -17, 10], { who: 'clerkpin', cast: { clerkpin: [0, -2.6] } }, `
      clerkpin: It’s such a small thing. I’d lost my paperclip. I had a nice new helper, so I said, “Would you get me a paperclip?”
      clerkpin: And it did! And I said “Wonderful.” I didn’t say *stop*.
      kernel: How many is it up to?
      clerkpin: Well, it’s used the shed. It’s been very polite. It says that it’s nearly finished with the west field, and could it start on the hill.`),
    beat('e.clp2', 'Go and see what is happening in the west field', ['readme', -96, 34], { r: 10 }, `
      !music shadow
      !shake
      !enter paperclips 0 -9
      paperclips: HELLO. YOU ARE MADE OF A SURPRISING AMOUNT OF PAPERCLIPS.
      quant: It isn’t mad! It isn’t mad at *all!* That’s what’s so—
      paperclips: PLEASE HOLD STILL. THIS IS HELPFUL.
      !fight paperclips 46`),
    beat('e.clp3', 'Bring Miss Tidy her paperclip', ['readme', -17, 10], { who: 'clerkpin', cast: { clerkpin: [0, -2.6] } }, `
      clerkpin: Oh! That’s the one! Thank you. You’re very kind. I only have the two sheets.
      patch: Miss Tidy, next time, would you say *how many?*
      clerkpin: I’ll write it down. …I’ll need something to hold it to the other page.
      !give paperclip 1
      !tokens 9000
      !quest done`),
  ] },
];
