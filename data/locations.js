/* City map locations and their activities. Safe to load from file://.
   Each activity: cost (coins), weightDelta (kg), fitnessDelta, optional earn (coins),
   optional grants ({ itemId: count }), optional wardrobe (true = buys an outfit),
   and lines by stage tier: base | fit | soft (Fat 1-2) | heavy (Fat 3-5).
   Optional topHeavy lines are used instead of soft/heavy for bodyType "top-heavy".
   {name} is replaced with the character's short name. */
window.GAME_LOCATIONS = [
  {
    id: "home", name: "Home", emoji: "🏠", x: 18, y: 22, color: "#f0c36a",
    blurb: "Your apartment. Couch, kitchen, and a very forgiving sofa.",
    activities: [
      { id: "cook-healthy", name: "Cook a healthy dinner", emoji: "🥦", cost: 40, weightDelta: -0.6, fitnessDelta: 2,
        lines: { base: ["Stir-fry and brown rice? {name} is impressed you own a wok."], fit: ["{name} plates it like a meal-prep influencer. \"Macros: perfect.\""], soft: ["\"Vegetables. In my mouth. On purpose,\" {name} says, chewing bravely."], heavy: ["{name} eats every bite, then eyes the freezer. \"For dessert I'm having… more broccoli. Wow.\""] } },
      { id: "movie-snacks", name: "Movie night & snacks", emoji: "🍿", cost: 60, weightDelta: 2.4, fitnessDelta: -0.5,
        lines: { base: ["{name} builds a snack fort out of popcorn tubs and chips."], fit: ["\"One cheat night won't undo my gains.\" {name} says, opening a third bag."], soft: ["{name} sinks into the sofa with a family-size bag. The sofa sinks too."], heavy: ["{name} balances the popcorn bowl on her lap… which is roomier than it used to be."], topHeavy: ["{name} rests the popcorn bowl on her chest. \"Built-in tray. I'm a home theater now.\""] } },
      { id: "breakfast-bed", name: "Breakfast in bed", emoji: "🥞", cost: 70, weightDelta: 3.0, fitnessDelta: 0,
        lines: { base: ["Pancakes, syrup, bacon. {name} looks at you like you hung the moon."], fit: ["{name} tries to negotiate for egg whites, then eats every pancake anyway."], soft: ["\"Stack them higher,\" {name} mumbles, still half asleep and very soft."], heavy: ["{name} doesn't even sit up. She just opens her mouth. Efficient."] } },
      { id: "couch-chat", name: "Chat on the couch", emoji: "🛋️", cost: 0, weightDelta: 0, fitnessDelta: 0,
        lines: { base: ["You talk for an hour. {name} laughs at all your jokes, even the bad one."], fit: ["{name} talks about her workout split for twenty minutes. You nod a lot."], soft: ["{name} pulls a blanket over her lap and tells you about her week."], heavy: ["{name} leans into the cushions, warm and soft and sleepy. \"Stay a while.\""] } }
    ]
  },
  {
    id: "mall", name: "Starlight Mall", emoji: "🛍️", x: 52, y: 20, color: "#d980b0",
    blurb: "Three floors of shops, a food court, an arcade, and a candy store that smells like spun sugar.",
    activities: [
      { id: "food-court", name: "Food court platter", emoji: "🍱", cost: 80, weightDelta: 3.5, fitnessDelta: -0.5,
        lines: { base: ["Orange chicken, lo mein, a pretzel, and a cinnamon bun. {name} calls it 'a sampler'."], fit: ["{name} orders the grilled bowl… and also the pretzel. Balance."], soft: ["{name} clears the tray, then glances at the pretzel stand. \"We're walking past it anyway.\""], heavy: ["The food court staff recognize {name} now. Her usual is 'one of everything'."] } },
      { id: "try-on", name: "Clothing store: try on outfits", emoji: "👗", cost: 0, weightDelta: 0, fitnessDelta: 0,
        lines: { base: ["{name} twirls in a sundress. \"Size small, fits perfectly. I love it here.\""], fit: ["{name} tries a fitted tank. The arms are snug in a very flattering way."], soft: ["The jeans make it over {name}'s hips with a little hop. \"Next size up. For comfort.\"", "{name} tugs a crop top down. It does not go down. It just shows more soft tummy."], heavy: ["{name} sucks in, zips, and the zipper gives up. \"Okay. The XL rack and I need to talk.\"", "The top stretches across {name}'s soft middle. \"It's a crop top now. It wasn't before.\""], topHeavy: ["{name} buttons the blouse. Ping. A button bounces off the mirror. \"Everything else fit!\"", "The dress fits at the waist and absolutely not at the chest. {name} sighs. \"Story of my life lately.\""] } },
      { id: "buy-outfit", name: "Clothing store: buy a new outfit", emoji: "🛍️", cost: 150, weightDelta: 0, fitnessDelta: 0, wardrobe: true,
        lines: { base: ["{name} picks out a breezy summer outfit and wears it out of the store."], fit: ["{name} buys athleisure that shows off the arms. \"I earned these.\""], soft: ["{name} buys the next size up and immediately looks more comfortable."], heavy: ["{name} finds a stretchy, cute outfit in her new size and beams. \"Soft and stylish.\""], topHeavy: ["{name} finally buys a top sized for her chest instead of her waist. \"Oh. Breathing. I remember breathing.\""] } },
      { id: "candy-shop", name: "Boba & candy shop", emoji: "🧋", cost: 50, weightDelta: 2.0, fitnessDelta: 0, grants: { "sugar-boba": 1 },
        lines: { base: ["{name} gets a boba and a bag of gummies, plus a boba to go 'for later'."], fit: ["\"Half sugar,\" {name} says. Then: \"Actually, full sugar. And one to go.\""], soft: ["{name} fills a whole bag at the candy wall. The scale at checkout is very honest."], heavy: ["{name} has a loyalty card for the boba shop. It's full. Again."] } },
      { id: "arcade-dance", name: "Arcade dance machine", emoji: "🕹️", cost: 40, weightDelta: -1.0, fitnessDelta: 2,
        lines: { base: ["{name} gets an A rank and a crowd of onlookers."], fit: ["{name} plays on expert and doesn't even breathe hard."], soft: ["{name} makes it through two songs, flushed and laughing."], heavy: ["{name} jiggles through an entire song on easy and is very proud of it. She should be."] } }
    ]
  },
  {
    id: "beach", name: "Sunset Beach", emoji: "🏖️", x: 80, y: 80, color: "#5cc3d6",
    blurb: "Warm sand, cold waves, a lifeguard tower, and a snack shack famous for fish tacos.",
    activities: [
      { id: "swim-laps", name: "Swim laps", emoji: "🏊", cost: 50, weightDelta: -1.5, fitnessDelta: 3,
        lines: { base: ["{name} swims out to the buoy and back, glowing."], fit: ["{name} cuts through the water like a pro. The lifeguard gives her a nod."], soft: ["{name} swims a slow, happy loop. \"I float better now, at least.\""], heavy: ["{name} mostly floats on her back, which is very relaxing and technically exercise."] } },
      { id: "ice-cream", name: "Snack shack ice cream", emoji: "🍦", cost: 40, weightDelta: 2.8, fitnessDelta: 0,
        lines: { base: ["{name} gets a double scoop and races the drips."], fit: ["\"Sun's out, I'm allowed,\" {name} declares over a triple cone."], soft: ["{name} orders a sundae and eats it with her feet in the sand, totally content."], heavy: ["Ice cream drips onto {name}'s soft tummy. She doesn't even mind. \"Another, please.\""] } },
      { id: "taco-basket", name: "Fish taco basket", emoji: "🌮", cost: 60, weightDelta: 3.2, fitnessDelta: -0.5,
        lines: { base: ["Three tacos, extra lime. {name} says it's the best food on the coast."], fit: ["{name} earns these after a swim. Allegedly."], soft: ["{name} asks for the basket 'with the extra fries, the secret way'."], heavy: ["The snack shack makes {name} a custom 'Big Basket' now. It's mostly fries."] } },
      { id: "volleyball", name: "Pickup volleyball", emoji: "🏐", cost: 40, weightDelta: -1.2, fitnessDelta: 3,
        lines: { base: ["{name} spikes one and celebrates like she won the Olympics."], fit: ["{name} carries her team to victory. Strangers high-five her."], soft: ["{name} dives for a ball, lands in the sand, and laughs too hard to get up."], heavy: ["{name} plays back row, which mostly means bumping the ball and cheering."] } },
      { id: "sunbathe", name: "Sunbathe & people-watch", emoji: "🕶️", cost: 0, weightDelta: 0, fitnessDelta: 0,
        lines: { base: ["{name} stretches out on a towel. \"Wake me up for snacks.\""], fit: ["{name} works on her tan lines. Toned shoulders, very golden."], soft: ["{name} lounges in her swimsuit, belly soft and warm in the sun."], heavy: ["{name} spreads out on two towels. \"This is the life.\""], topHeavy: ["{name} adjusts her swim top for the third time. \"These were not designed for this.\""] } }
    ]
  },
  {
    id: "gym", name: "Iron Peak Gym", emoji: "🏋️", x: 20, y: 58, color: "#7fd18a",
    blurb: "Mira's front desk, a spin studio, free weights, and a smoothie bar that is not as healthy as it claims.",
    activities: [
      { id: "spin-class", name: "Spin class", emoji: "🚴", cost: 60, weightDelta: -2.0, fitnessDelta: 4,
        lines: { base: ["{name} keeps up with the instructor the whole way. Barely."], fit: ["{name} takes the front bike and sets the pace for everyone."], soft: ["{name} pedals bravely, red-faced. \"Why is the hill song SO long?\""], heavy: ["{name} finishes the class. Slowly, wobbling, triumphantly."] } },
      { id: "weights", name: "Weights session", emoji: "🏋️", cost: 70, weightDelta: -1.5, fitnessDelta: 5,
        lines: { base: ["{name} learns proper squat form and feels unstoppable."], fit: ["{name} adds another plate. The regulars take notice."], soft: ["{name} curls the pink dumbbells with determination."], heavy: ["{name} sits on the bench between sets for a long time. Every set still counts."] } },
      { id: "yoga-class", name: "Yoga class", emoji: "🧘", cost: 40, weightDelta: -0.8, fitnessDelta: 3,
        lines: { base: ["{name} nails tree pose and wobbles only once."], fit: ["{name} flows through the advanced sequence like water."], soft: ["{name}'s soft tummy gets in the way of touching her toes. She touches her knees instead."], heavy: ["{name} does the gentle version. Child's pose is very comfy now."], topHeavy: ["Downward dog is… complicated for {name} now. She improvises."] } },
      { id: "smoothie-bar", name: "Smoothie bar 'protein' shake", emoji: "🥤", cost: 35, weightDelta: 1.5, fitnessDelta: 0,
        lines: { base: ["It has protein in it. Also peanut butter, whipped cream, and a cookie."], fit: ["{name} gets a real protein shake… with a cookie on the side."], soft: ["{name} orders the 'Bulk-Up Blast'. She is mostly bulking the soft parts."], heavy: ["{name} skips the workout and goes straight to the smoothie bar. Again."] } }
    ]
  },
  {
    id: "park", name: "Greenway Park", emoji: "🌳", x: 48, y: 52, color: "#6dbb5a",
    blurb: "A jogging loop, a duck pond, paddle boats, and a churro cart that is always open.",
    activities: [
      { id: "jog", name: "Jog the loop", emoji: "🏃", cost: 20, weightDelta: -1.0, fitnessDelta: 2,
        lines: { base: ["One lap, then another. {name} grins at the finish."], fit: ["{name} laps you twice and jogs backward to tease you."], soft: ["{name} jogs, everything bouncing, and stops at the water fountain a lot."], heavy: ["{name} power-walks the loop. It counts. It absolutely counts."] } },
      { id: "picnic", name: "Picnic basket", emoji: "🧺", cost: 70, weightDelta: 3.0, fitnessDelta: 0,
        lines: { base: ["Sandwiches, cookies, and lemonade on a checkered blanket."], fit: ["{name} brought fruit. You brought a pie. The pie wins."], soft: ["{name} lies back on the blanket with a hand on her full, soft tummy."], heavy: ["The picnic basket is empty and {name} is asking if there's a second basket."] } },
      { id: "churros", name: "Churro cart", emoji: "🥨", cost: 40, weightDelta: 2.5, fitnessDelta: -0.5,
        lines: { base: ["Cinnamon sugar everywhere. {name} has zero regrets."], fit: ["{name} splits a churro with you. Then buys her own."], soft: ["{name} brushes sugar off her shirt. Then off her shirt again."], heavy: ["The churro guy just hands {name} the bag when he sees her coming."] } },
      { id: "paddle-boats", name: "Paddle boats", emoji: "🦆", cost: 40, weightDelta: -0.8, fitnessDelta: 2,
        lines: { base: ["You race the ducks. The ducks win."], fit: ["{name} pedals so hard the boat leaves a wake."], soft: ["{name} pedals, rests, pedals, rests. The ducks are patient."], heavy: ["The boat sits a little lower on {name}'s side. You pedal harder."] } },
      { id: "feed-ducks", name: "Feed the ducks", emoji: "🍞", cost: 0, weightDelta: 0, fitnessDelta: 0,
        lines: { base: ["{name} names every duck. They are all named after desserts."], fit: ["{name} lectures the ducks about protein."], soft: ["{name} sneaks a bite of the duck bread. \"Quality control.\""], heavy: ["{name} and the ducks have a lot in common now. They both love bread."] } }
    ]
  },
  {
    id: "cafe", name: "Café & Bakery Row", emoji: "☕", x: 78, y: 42, color: "#c99566",
    blurb: "Rika's café, a French bakery, a salad bar, and Bellamy's, the fancy restaurant with the dessert cart.",
    activities: [
      { id: "latte-pastry", name: "Latte & pastry", emoji: "🥐", cost: 45, weightDelta: 2.0, fitnessDelta: 0,
        lines: { base: ["An almond croissant and a latte with a heart on top."], fit: ["{name} orders black coffee and steals your croissant."], soft: ["{name} gets the pastry flight. It's four pastries. She calls it 'a flight'."], heavy: ["{name} is on a first-name basis with every pastry in the case."] } },
      { id: "bakery-dozen", name: "Bakery haul to go", emoji: "🍩", cost: 90, weightDelta: 0, fitnessDelta: 0, grants: { "donut-box": 1, "chocolate-cake": 1 },
        lines: { base: ["You leave with a donut box and a cake slice in a pink bag. For later. Supposedly."], fit: ["{name} carries the bakery bag like a trophy. \"For you. Obviously. Mostly.\""], soft: ["{name} peeks into the bakery bag every thirty seconds on the walk home."], heavy: ["{name} has already opened the box by the time you reach the corner."] } },
      { id: "fancy-dinner", name: "Dinner at Bellamy's", emoji: "🍝", cost: 180, weightDelta: 5.0, fitnessDelta: -1,
        lines: { base: ["Pasta, steak, and the dessert cart. {name} says yes to the cart."], fit: ["{name} orders the fish… and three desserts. \"It's a special occasion.\""], soft: ["{name} unbuttons her skirt under the tablecloth before dessert arrives."], heavy: ["The waiter brings {name} a sturdier chair without being asked, and a bigger dessert menu."], topHeavy: ["{name} gets crumbs on her chest. The crumbs have a lot of room to land now."] } },
      { id: "salad-bar", name: "Salad bar", emoji: "🥗", cost: 40, weightDelta: -0.8, fitnessDelta: 2,
        lines: { base: ["Kale, quinoa, lemon. {name} feels very virtuous."], fit: ["{name} builds a salad that is 60% chicken."], soft: ["{name} drowns the salad in ranch, but it's still a salad."], heavy: ["{name} eats the salad bravely while staring at the bakery across the street."] } }
    ]
  },
  {
    id: "market", name: "Lantern Night Market", emoji: "🏮", x: 22, y: 86, color: "#ef7b5a",
    blurb: "Open after dark: street food stalls, a dumpling-eating contest, and strings of paper lanterns.",
    activities: [
      { id: "street-crawl", name: "Street food crawl", emoji: "🥟", cost: 100, weightDelta: 4.5, fitnessDelta: -1,
        lines: { base: ["Skewers, bao, takoyaki, and mango sticky rice. {name} tries it all."], fit: ["{name} says the walking between stalls cancels it out. It does not."], soft: ["{name} has a skewer in each hand and a bao bun waiting."], heavy: ["Vendors start waving {name} over by name. She waves back with a dumpling."] } },
      { id: "dumpling-contest", name: "Dumpling-eating contest", emoji: "🏆", cost: 120, weightDelta: 6.0, fitnessDelta: -1.5, earn: 150,
        lines: { base: ["{name} eats thirty dumplings and wins a little trophy and a prize purse!"], fit: ["{name} competes like it's a sport. It sort of is. She wins the prize money."], soft: ["{name} wins, then lies down on a bench, tummy round and full. Prize money secured."], heavy: ["{name} is a legend at this contest. Champion again. The crowd chants her name."] } },
      { id: "lantern-walk", name: "Lantern walk", emoji: "🏮", cost: 0, weightDelta: 0, fitnessDelta: 0,
        lines: { base: ["The lanterns glow gold. {name} goes quiet and takes your arm."], fit: ["{name} walks the whole market twice, chatting the whole time."], soft: ["{name} walks slowly, sipping a melon soda under the lights."], heavy: ["{name} stops at every bench, which is fine. The view is lovely."] } }
    ]
  },
  {
    id: "spa", name: "Hot Springs Spa", emoji: "♨️", x: 58, y: 80, color: "#9a8cf0",
    blurb: "Mineral pools, a sauna, massages, and a tea lounge with mochi.",
    activities: [
      { id: "sauna", name: "Sauna & cold plunge", emoji: "🧖", cost: 60, weightDelta: -1.0, fitnessDelta: 2,
        lines: { base: ["{name} survives the cold plunge with a shriek and a grin."], fit: ["{name} stays in the sauna longest and does the plunge twice."], soft: ["{name} sits wrapped in a towel, pink and soft and steaming."], heavy: ["{name} fills most of the sauna bench, very relaxed, a little sleepy."] } },
      { id: "massage", name: "Massage", emoji: "💆", cost: 90, weightDelta: 0, fitnessDelta: 1,
        lines: { base: ["{name} melts into the table. Total bliss."], fit: ["The masseuse works out every knot from {name}'s workouts."], soft: ["{name} comes out glowing and boneless."], heavy: ["{name} falls asleep on the table and snores softly."] } },
      { id: "tea-mochi", name: "Tea & mochi lounge", emoji: "🍡", cost: 50, weightDelta: 2.0, fitnessDelta: 0,
        lines: { base: ["Matcha and strawberry mochi. {name} sighs happily."], fit: ["{name} gets one mochi. Then the sampler box."], soft: ["{name} pats her soft tummy and orders more mochi."], heavy: ["{name} and the mochi are soft in exactly the same way. She points this out herself."] } }
    ]
  }
];
