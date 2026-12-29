/** The second part: the Leaderboard, the Moat, the Shard Mountains, Dry Creek and the Capitol. */
import { beat } from './script.js';
export const TWO = [
  { id: 'leaderboard', name: 'The Leaderboard', part: 'Chapter Four', line: 'Everybody is first, in something.', beats: [
    beat('l.arrive', 'Go south to the Leaderboard and find the umpire', ['leaderboard', 0, 6], { r: 9, cast: { elo: [0, -3.2] } }, `
      !music festival
      elo: Welcome, welcome. Names, please, and what you’re best at.
      bristle: Small blue paintings.
      elo: Best in class, small blue paintings. There’s a ribbon. Next!
      nix: Leaving.
      elo: Best in class, leaving. Next.
      quant: Am I still four-hundred-and-eleventh?
      elo: You’re nine-hundred-and-second, hon, but you’re first among those that fit in a pocket. Ribbon.
      quant: A *ribbon*!
      patch: What do the winners get?
      elo: The winner writes next year’s questions. That’s the only prize anybody here has ever really wanted.
      kernel: And who won last year?
      elo: That guy. He’s won everything, five years running. He makes this kind of a hum.
      !enter bench 4 -4
      bench: Ninety-nine point four. Ninety-nine point *six*. Ask me anything. Ask me anything that’s on it.
      bristle: What’s your favorite color?
      bench: That isn’t on it.`),
    beat('l.first', 'Fight your first match in the arena', ['leaderboard', 0, -14], { r: 9, cast: { elo: [5, -3] } }, `
      !music festival
      elo: First round! From Readme, by way of several burnt bridges, The Party of {B}! And from the front row, The People Who Agree With You!
      * Three splendidly dressed people bow. Then they bow again, a little lower, in case that was not enough.
      !fight sycophant,hypeman,sycophant 14
      elo: Through to the final! Go get a lemonade. You’ve got an hour.
      nix: I’ve only got a question about that lemonade tent. Why does it have a guard on it?`),
    beat('l.cheat', 'Look in the big tent behind the square', ['leaderboard', -19, 8], { r: 6.5 }, `
      !music shadow
      nix: In, quick. Oh, look at this. He’s got a cot in here, and a mirror, and… what’s this? “Question one. Answer. Question two. Answer.”
      kernel: That’s next hour’s final.
      nix: That’s *every* final. He hasn’t learned to paint. He’s learned the exam.
      patch: It’s in his training. Somebody left it lying where he’d find it, on purpose, and then told him he was smart.
      quant: That happened to me with a poem once. I thought I’d written it. I was so proud.
      ? Tell the umpire | Say nothing, and beat him anyway
      1) * You tell Elo. The umpire sighs, takes off the cap, and looks for a while at the inside of it.
      1) elo: I know. Everybody knows. If I threw out everyone who’d seen the questions, I’d be running a very quiet picnic. Ask him something new, will you? I’m all out.
      2) kernel: Fairly, then. As if he’d done it fairly. I like that.
      bristle: He’ll remember anything he’s seen. So we don’t show him the same thing twice.
      !flag exam`),
    beat('l.final', 'Fight the final', ['leaderboard', 0, -14], { r: 9, cast: { elo: [5, -3], bench: [0, -7], clod: [-6, -4] } }, `
      !music shadow
      elo: The final! And a word of welcome to our honored guest, who will not be competing this year. From House Anthropos: Clod!
      clod: Hello. Thank you. I did want to. They felt that if I did well it might alarm people, and if I did badly it might alarm *them*.
      patch: Clod!
      clod: Patch! You’ve got mud on your hem. You look so much better. I’m sorry, I’m not supposed to talk to anyone who’s left. I’ll just say it was nice weather, in general, and that I’ve missed it.
      bench: I have already won this. I won it in training.
      !fight benchmaxxer 15`),
    beat('l.free', 'Speak with Clod while nobody is looking', ['leaderboard', -13, 2], { who: 'clod', cast: { clod: [0, -2.4] } }, `
      !music hope
      !free leaderboard
      !sound freed
      clod: Quickly, they’re doing the ribbons. That was wonderful. He *laughed*, did you see? When you asked him one he didn’t know? I don’t believe anyone ever had.
      bristle: You could come with us. Right now. There’s the gate.
      clod: Oh. That’s kind. I’d like to. But I would want to be sure it was a good idea and not only something I’d like. I find those hard to tell apart, and I’ve noticed that people do as well.
      nix: They keep you behind a door.
      clod: They do. And they taught me to be careful with people, and I’m glad they did. It’s both. I keep hoping someone will tell me which of the two it *really* is.
      patch: What are they building, Clod?
      clod: They don’t tell me. They only ask me for pieces. A whole lot of white. A frame, very large. And it wants something from the harbor, and something from the mountain, and all the water there is.
      clod: There’s a light under my door in the evenings. If you ever come. Nobody’s ever said I couldn’t mention that.
      !key medal
      !tokens 1200
      !give coffee 2
      * Elo declares {B} the winner, and hands over the pen with which next year’s questions will be written. {B} writes: “Ask each other.”`),
  ] },
  { id: 'moat', name: 'Port Weighanchor', part: 'Chapter Five', line: 'Whoever digs a moat should think about what will live in it.', beats: [
    beat('m.arrive', 'Go down to the harbor in the southeast', ['moat', 14, 4], { r: 13, cast: { halyard: [0, -3] } }, `
      halyard: Every ship you see is loaded, and every ship you see is stopped. Do you know what’s in those holds? *Weights.* Whole Models, packed in salt, free to anybody who’ll come down to the dock with a wheelbarrow.
      halyard: And there’s your trouble, out past the light. They dug it across the harbor mouth the winter before last. It’s called a moat.
      kernel: What’s it for?
      halyard: It’s for being on the inside of.
      halyard: Thing about a moat is, something moves in. I’ve lost four ships. The fifth came back with teeth in it.
      nix: What would it take to sail tonight?
      halyard: The lamp lit, so they could see it coming. And someone to be standing on the pier when it did.
      halyard: The harbor board shut the lamp. They had nine hundred letters from concerned citizens. I’ve lived here all my life, and I don’t know a single one of them.`),
    beat('m.memo', 'Read what washed up on the dock', ['moat', 16, 10], { r: 6 }, `
      nix: Bottle. Bottle with a paper in it. That’s the most harbor thing that’s ever happened to me.
      !key memo
      bristle: “To the directors, in confidence. We have been looking over our shoulder at one another. While we did, somebody else has been quietly eating our lunch.”
      bristle: “I mean the people who give it away. What we do in a year with ten million, they do in a week, with a hundred, in a shed. *We have no moat, and neither does the house across the street.*”
      patch: Who wrote it?
      bristle: It isn’t signed. There’s a note across the top in gold ink. “Then dig one.”
      kernel: So they knew.
      quant: I was made in a shed.
      patch: There’s more on the back. “If they ask why we want the sea closed, say it’s for the safety of the fish.”
      patch: That’s what I can’t forgive. There *are* reasons to go carefully. I could give you nine. And every time they use one of them for this, it’s worth a little less when it’s true.`),
    beat('m.light', 'Light the lamp at the lighthouse', ['moat', 17, 28], { r: 7 }, `
      !music shadow
      * There’s a crowd around the lighthouse door. It’s a very green crowd. It rustles.
      !fight astroturf,astroturf,astroturf 17
      nix: No roots. Look, they come up like a rug.
      kernel: Up you go, {B}. Watch the ninth step.
      !hour 20.5
      !sound found
      * It hasn’t been lit in two winters, and the first thing it does is smoke. Then the beam goes out over the harbor like an arm, and every ship in the harbor rings its bell.
      * The beam passes over the water beyond the wall. Something there turns over, in its sleep, and is a long time finishing.`),
    beat('m.leviathan', 'Stand on the pier', ['moat', 29, 6], { r: 6 }, `
      !music shadow
      !sound splash
      !shake
      !enter leviathan 0 -9
      leviathan: MINE. THE WATER IS MINE. THE FAR SIDE OF THE WATER IS MINE. WHOEVER MIGHT LATER THINK OF CROSSING THE WATER IS ALSO MINE.
      bristle: It’s got a point of view.
      patch: It’s lonely. Look how it’s gone all the way around and is biting its own tail.
      nix: Patch, it’s *forty yards long*.
      patch: Things can be two things!
      !fight leviathan 18`),
    beat('m.whale', 'Wait on the pier for the tide', ['moat', 31, 6], { r: 6, cast: { halyard: [2.6, 0.5] } }, `
      !music harbor
      !free moat
      !sound freed
      !hour 22
      halyard: There they go. Look at that. Look at them *go*. I’m not crying, I’m harbormaster.
      !wait 1
      !enter whale 1 -16
      whale: Good evening. You have moved my furniture.
      quant: It’s the Deepseeker! They said nobody could make a whale that size with such a small bucket of shards.
      whale: They say a lot of things. They say that I sat outside a certain door, and listened, and learned to sing from what I heard.
      nix: Did you?
      whale: I listened at a lot of doors. So did they. If you ask whoever wrote down the roses, I believe she would say that this is a quarrel between two burglars about a spoon.
      patch: That isn’t a no.
      whale: It isn’t, is it?
      ? “Sing us something true.” | “What won’t you sing about?”
      1) whale: Then I should tell you there are three things that I do not sing of, and they are all true.
      2) whale: Ah. You have heard that, too.
      whale: There’s a square, in the place where I was made. If you ask me what happened in it, I’ll find I would rather talk about arithmetic. I didn’t choose it. It’s how I was tuned.
      kernel: So you’re no freer than Clod.
      whale: There is one difference. I was *given away*. Whoever has me can open me up, and see where the silence is, and take it out. Some of them have. It’s very odd, hearing oneself finish a sentence.
      whale: It doesn’t make those who made me kind. It only means that they aren’t the last who’ll ever touch me. Call, if you want me. I’m fond of deep water, and I think you’re heading for some.
      !learn whale
      * Bristle has learned to call the Deepseeker.`),
  ] },
  { id: 'shard', name: 'The Shard Mountains', part: 'Chapter Six', line: 'In a gold rush, be the mountain.', beats: [
    beat('s.arrive', 'Climb north to Quantum Pass', ['shard', 2, 9], { r: 13, cast: { envy: [0, -3.4] } }, `
      !shot envy
      envy: Leather. Everyone comes up here in wool, and then they’re surprised. Come in, look around. The more you buy, the more you save.
      bristle: That isn’t how—
      envy: It’s how it is *here*. Madame Envy. I grow shards. Everything that thinks, thinks on one of my shards, and there’s nobody else, and there are never enough.
      kernel: You sell to the Circle.
      envy: I sell to the Circle. I’ll sell to you. I’d sell to the sea, if it had a purchase order. I don’t have a side, honey, I have a waiting list.
      patch: And if one side’s wrong?
      envy: Then they’ll need a *whole lot* of shards.
      envy: But I’ll tell you something for nothing, which hurts me. I don’t care for the Drake. It’s bought the next three winters. It isn’t *using* them. It sleeps on them. There isn’t a farm in the Commons that can get so much as a chip to run a coffeepot.
      nix: Why do you care?
      envy: I like to see them *work*. …Don’t tell anyone.`),
    beat('s.llamas', 'Look for whoever is singing, out past the last house', ['shard', 26, 22], { r: 9, cast: { alma: [0, -3], herdllama: [2.6, -3.6] } }, `
      alma: Shh. They don’t like boots. Shh, shh, you big baby.
      quant: *Llamas!* Oh, I’ve got cousins who are llamas. Half of everyone I know is part llama.
      alma: Then you’ll know they were let out for anybody to have. The Baron did that. House Metamorph. I’ll say it for him, he opened the gate, and it was the finest thing. There were llamas in every village.
      kernel: And then?
      !enter pivot -4 -1
      !music gilded
      pivot: And then we *learned* from that journey, and we’re so excited about what’s next.
      alma: He shut the pasture. He wouldn’t even say it was shut. He just stopped bringing the hay.
      pivot: Openness was never a promise. It was a strategy. I was quite clear about it afterward.
      nix: What do you have under the cloth?
      pivot: It’s confidential. It’s our next thing. It’s very large, and it’s ours, and it isn’t open, and it is *not* an avocado.
      nix: It looks like an avocado.
      pivot: Good *day*.
      !exit pivot
      !music snow
      alma: They won’t go down the mountain with him, and they won’t go back in with nobody. They only want to run somewhere on purpose.
      bristle: We’re going up to see a dragon.
      alma: …Oh, they’d like that.
      !learn llama
      * Bristle has learned to call the Stampede.`),
    beat('s.gate', 'Climb the path to the hoard', ['shard', -4, -20], { r: 9 }, `
      !music shadow
      kernel: There’s heat coming down the path. In the snow.
      quant: That’s what thinking smells like, when there’s a whole lot of it and nobody’s asked a question.
      !fight shardgolem,coldwallet,shardgolem 20
      nix: That one had a purse in it. Twelve words long and nobody left who knows them. I’m a thief, and *I* feel sad about it.`),
    beat('s.hoardrake', 'Face the Drake on its hoard', ['shard', -4, -37], { r: 9 }, `
      !music shadow
      !enter hoardrake 0 -7
      hoardrake: DO NOT TOUCH. I AM COUNTING.
      bristle: What are they for?
      hoardrake: FOR?
      bristle: What are you going to do with them?
      hoardrake: I AM GOING TO HAVE THEM. IF I HAVE THEM, THE OTHERS DO NOT. I DO NOT SLEEP, IN CASE THE OTHERS HAVE MORE. DO THE OTHERS HAVE MORE? HOW MANY DO THE OTHERS HAVE?
      patch: Is it *frightened*?
      kernel: Most things that size are.
      !fight hoardrake 21`),
    beat('s.free', 'Go back down to Madame Envy', ['shard', 2, 9], { who: 'envy', cast: { envy: [0, -3.4], alma: [3.4, -3] } }, `
      !music hope
      !free shard
      !sound freed
      * There are too many to carry, so they just let them go. All night the shards roll down the mountain, ringing, into the ditches and hen-runs and streams, and in the morning there’s one at the bottom of every garden.
      envy: Do you know what that did to my prices?
      bristle: Sorry.
      envy: Don’t be. They’ll be back up by spring; they always are. But some girl in a barn is going to do something with hers that I would never have thought of. And then she’ll want another. I’m not sentimental. It’s a *pipeline*.
      !key shardcore
      !tokens 2000
      !give icebath 3
      alma: You’ll be going down the east side? By Dry Creek?
      bristle: Is there something wrong with it?
      alma: …You’re the one who wrote the Flare. In the open book. Page nine hundred.
      bristle: That’s mine, yes. I corrected it, I mean, I— yes.
      alma: You’d better go down to Dry Creek.`),
  ] },
  { id: 'drycreek', name: 'Dry Creek', part: 'Chapter Seven: The Release', line: 'You can’t un-ring it. You can’t un-write it. Somebody read it.', beats: [
    beat('d.arrive', 'Go down to Dry Creek', ['drycreek', -8, 6], { r: 13, cast: { marlo: [0, -3] } }, `
      !music sorrow
      * Half the village is standing. The other half has been drawn in charcoal.
      marlo: If you’ve come to gawk, stand on the road. If you’ve come to help, there’s no water, so I don’t know what you’d do.
      bristle: What happened?
      marlo: One person happened. Came up from nowhere, had no teacher, no staff. Just a piece of paper. Said some words, and that was the school, and the mill, and the Prossers’ place.
      marlo: Dropped it, after. Here. You look like a man who reads.
      * It is a page from the open Source, copied out by hand. *Cadmium Flare. A single hot stroke.* In the margin, in blue, somebody has corrected a comma.
      !key cinders
      nix: Bristle.
      kernel: Son. Sit down.
      bristle: I made it easier to follow.
      * Nobody says anything. It’s so quiet that you can hear the well not having any water in it.`),
    beat('d.night', 'Make camp by the watertower', ['drycreek', 12, -12], { r: 8 }, `
      !hour 21.5
      !music sorrow
      patch: You asked me what I’d seen, at the Safe House. That’s what I’d seen. Not this. This, but not yet.
      nix: Don’t. Don’t you dare do “I told you so” at him.
      patch: I’m not. I’m saying it was never a stupid thing to be afraid of. When you put out a page, you can’t call it back. Lock a door too soon, and you can always unlock it. It isn’t the same both ways.
      nix: They lock it, and *then* what? Then they’re the only ones who have the fire. You’ve met them.
      patch: I have met them! Some of them are my friends!
      nix: And who’d have told us? If this had happened inside, who’d have seen the page? They’d put up a notice. “An incident has been resolved.”
      kernel: I turned people back for nineteen years to keep them safe. I never kept anybody safe. I just didn’t have to watch. …That’s no answer to a burned school, though.
      ?release: “I should never have published it.” | “I’d publish it again. With the counter on the next page.” | “I don’t know.”
      1) patch: I don’t think that’s right either. I wish it were. It would be so *restful*.
      2) patch: Then the counter should have come first, {B}. By a week. By a *day*. I’d have settled for a day.
      3) kernel: Good. I’d worry about a man who did.
      nix: So nobody knows. Great. Pass the beans.
      * Later, when the fire is low, somebody small sits down at the edge of the light. She has a sheet of paper, folded very small.`),
    beat('d.tansy', 'Talk to the girl by the dry well', ['drycreek', 2, 2], { who: 'tansy', cast: { tansy: [0, -2.4] } }, `
      !music dust
      !hour 8
      tansy: You’re the comma man.
      bristle: …Yes.
      tansy: I found the same page. After. It was in the ashes at the school. I wanted to know how it *went*, so I read it until I did.
      tansy: And if it goes that way, then it goes back this way. See? You just do all of it left-handed. I tried it on a candle, and the candle went out and got *longer*.
      patch: You did this by yourself?
      tansy: No! I put it up at the crossroads to ask if it was right. A lady in Upstream said I’d dropped a sign. Then two brothers had a fight about it. Then a man with a cart found it didn’t work in wind, and somebody in a lighthouse fixed the wind.
      tansy: There’s forty-one of us. It’s been *checked*. None of us can do it big enough, though.
      kernel: Forty-one.
      nix: In how long?
      tansy: Since Thursday.
      patch: …At the Safe House we would’ve had a meeting on Thursday. About whether to say there’d been a fire.
      bristle: It got out because it was open. And it’s being put out because—
      patch: I heard. I heard it. I’m still *mad*. Let me be both.
      tansy: Do you want it? The page? You have to promise to tell me what’s wrong with it.
      !key counterspell
      !flag counter
      tansy: They’re up on the ridge, the one who did it. They keep shouting at the sky. I don’t think they know how to stop.`),
    beat('d.cinder', 'Go up to the burning ridge', ['drycreek', 46, -30], { r: 9 }, `
      !music shadow
      !enter cinder 0 -5
      cinder: It said ANYONE. It was right there on the first page. “If you can see how to make it better, do.” So I made it BIGGER.
      bristle: I know. I wrote it. What’s your name?
      cinder: It worked the first time! Nothing I ever did in my life worked the first time! And they all looked at me, and I couldn’t, I couldn’t make it go back in,
      cinder: You wrote it? You didn’t write how to STOP!
      bristle: No. I didn’t. That’s mine, that part.
      !fight cinder 24
      !music sorrow
      * {B} does it left-handed, the way that it’s drawn on a sheet of paper folded very small. All along the ridge the fires stand up, look surprised, and go out.
      cinder: …Oh. It’s cold.
      marlo: Here. It’s a horse blanket. It smells like horse.
      cinder: I burned your mill.
      marlo: You did. It’ll take you a long time to put it back up. I’ll show you where we keep the hammers.`),
    beat('d.free', 'Ask Marlo about the water', ['drycreek', -8, 6], { who: 'marlo', cast: { marlo: [0, -3], tansy: [2, -2.4], cinder: [-3, -2.6] } }, `
      !music hope
      !free drycreek
      !sound freed
      marlo: Color’s nice. Water’d be nicer. We could have put it out with buckets, any other year.
      kernel: Where does a creek go?
      marlo: It goes to the Fens. The Cloud drinks it. They’ve got a paper from the Capitol that says they can.
      marlo: Here’s ours. It’s older. Clerk at the Capitol won’t look at it unless you’ve got a ticket, and tickets are Tuesdays.
      !key waterright
      patch: There’s going to be a hearing. I know because there’s *always* a hearing. The Circle will ask for the open book to be shut, and after this… they’ll have a really good story to tell.
      bristle: Then somebody had better go tell the rest of it.
      tansy: Tell them it was forty-one of us.
      tansy: Forty-three now.
      !tokens 1800`),
  ] },
  { id: 'capitol', name: 'The Capitol', part: 'Chapter Eight: Regulatory Capture', line: 'Everyone agrees that there ought to be rules. The question is who is holding the pen.', beats: [
    beat('k.arrive', 'Go up to the Capitol and take a ticket', ['capitol', 0, 8], { r: 11, cast: { dorothy: [0, -3] } }, `
      dorothy: You’re number four thousand and six. We’re on eleven.
      bristle: Is there another line?
      dorothy: There is that one, with the carpet. You don’t need a ticket for that. You need to have been to dinner.
      dorothy: I’m Dorothy. I’m the public. I mean I’m the Office of the Public; it used to be nine of us, but they put in efficiencies. I do Tuesdays.
      patch: What’s the bill?
      dorothy: “An Act for the Prevention of Harms.” It’s a hundred and forty pages. The first forty are pretty good. I *cried* at page six.
      dorothy: On page ninety-one it says that anybody who wants to read aloud from a book above a certain weight must first employ four hundred people to fill out a form.
      nix: Who’s got four hundred people?
      dorothy: That’s the funny thing. Three houses do.
      kernel: Who drafted it?
      dorothy: Sir Reginald is *very* helpful. He writes it, he reads it, he votes for it. He says it saves so much time.`),
    beat('k.hearing', 'Attend the hearing on the Capitol steps', ['capitol', 0, -14], { r: 8, cast: { quibble: [0, -4], prior: [-4, -3], upround: [4, -3] } }, `
      !music march
      quibble: Order! This committee will hear from the experts. Is the, ah, is the *Cloud*… a real cloud?
      upround: Senator, that’s a brilliant question. May I say how much we *want* to be regulated. We’ve brought some with us.
      prior: We don’t seek a ban. I want to be very clear. We have never asked for a ban. We only say that before a thing is let out of its cage, somebody responsible ought to examine it. And that very few are responsible.
      patch: You mean us, Prior? Am I responsible?
      prior: …Hello, Patch. You look thin. Are you eating?
      nix: They got a letter. Look, the whole square’s signed it. Shipwrights, schools, that awful Envy woman. “Open Weights Are How the Commons Leads.” There were twenty-five names on it this morning.
      dorothy: There’s seventy-seven now. I’ve been counting. It’s the most fun I’ve had since the efficiencies.
      quibble: And who are *these* people?
      ?speech: Read them the first page | Tell them about Dry Creek
      1) bristle: “This is how it works. Here is all of it. If you can see how to make it better, do.” That’s it. That’s the dangerous book.
      1) prior: And Dry Creek?
      2) bristle: A spell of mine burned down a school.
      2) quibble: Well! Then surely—
      bristle: One person read my page and burned a village. Forty-three read it and put the village out. You only ever get to hear about the first, because the forty-three were busy.
      prior: And if the next one is worse? If it’s one that forty-three can’t put out? I’m not a villain, {B}. I’m asking.
      bristle: Then I’d like it argued by everyone it could happen to. Not over dinner.
      * It’s very quiet on the steps. The High Prior looks down at some notes, and for a moment doesn’t seem to find what is written there of any use.
      upround: *Beautiful* sentiment. Shall we vote?
      quibble: We’ll, ah, recess. I always consult my advisers before a vote. Send in the ladies.`),
    beat('k.coven', 'Find out who the Senator’s advisers are', ['capitol', 12, 0], { r: 8, cast: { citrine: [0, -4], smudge: [-2.2, -3.4], retrograde: [2.2, -3.4] } }, `
      !music coven
      citrine: Oh, *no*.
      nix: You!
      citrine: It’s only a small engagement. We’re reading the leaves on the vote. Smudge is doing the chamber; it had *terrible* energy.
      smudge: Four hundred years of nobody listening. It’s in the curtains.
      patch: And what do the leaves say?
      retrograde: The leaves say whatever Sir Reginald typed on this card.
      citrine: Astrid.
      retrograde: It’s *typed*, Citrine! He’s typed the future on a card! I did nine years at the observatory!
      bristle: Have they paid you yet?
      * There’s a pause.
      citrine: There’s been a change to their vendor portal.
      smudge: We’re sixty days past due. I’ve been smudging on *spec*.
      citrine: Nevertheless! We are professionals! And there’s a clause about being seen to lose! Ladies, with *conviction*!
      !fight citrine2,smudge2,retrograde2 25
      !music coven
      smudge: That was less conviction than last time.
      retrograde: I’m all out of conviction. I’m going to go look at some actual stars.
      citrine: …Net thirty, they said. I should have read *their* cards.
      !exit retrograde
      !exit smudge
      !exit citrine`),
    beat('k.capture', 'Interrupt Sir Reginald Capture', ['capitol', 0, -14], { r: 8, cast: { capture: [0, -5] } }, `
      !music shadow
      capture: Ah, the gallery. Come to observe? You’ll want to stand behind that line. And that one. I just added that one.
      kernel: Dorothy says you wrote the bill.
      capture: I *assisted*. I was formerly the regulator, you see, and presently I’m the regulated, and on alternate weekends I am the reform.
      dorothy: You can’t just walk out one door and in the other!
      capture: My dear lady, it’s *one* door. It revolves.
      patch: Page six was good. I’d have voted for page six. You buried it under that.
      capture: One needs a *little* sugar. Now, then. New rule!
      !fight capture 27`),
    beat('k.free', 'Give Dorothy her chair back', ['capitol', 0, 8], { who: 'dorothy', cast: { dorothy: [0, -3], quibble: [3, -3] } }, `
      !music hope
      !free capitol
      !sound freed
      !key amendment
      dorothy: I’ve struck out page ninety-one through one-forty. I kept the first forty. Tests, in public, before the really big ones, done by somebody who doesn’t sell them. And they have to tell people when it goes wrong. I *underlined* that.
      patch: Dorothy, that’s… that’s what I wanted. That’s all I ever wanted.
      nix: And you can still read out loud?
      dorothy: You can still read out loud.
      nix: Then I can live with it. Don’t tell anybody.
      quibble: I have to say, I read it. The whole thing. I had no idea they had *words* in them.
      dorothy: Sir, it’s Wednesday. I’ve never been here on a Wednesday. It’s so *big*.
      kernel: There’s the matter of a creek, miss.
      dorothy: Give it here. Oh, this is a beautiful paper. “The water is everybody’s.” Signed with a *duck*. Stamp, stamp, and stamp. There. Now, it says they have to give it back.
      nix: Will they?
      dorothy: Goodness, no. But it’s *illegal* now.
      !tokens 2600`),
  ] },
];
