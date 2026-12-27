// The three decks. One card per line: "Category | item, item, ... (10 items)".
// Stick to things the whole family would know without looking them up (ages 12 and over).
// To add or change a card, edit a line here and run `npm test` to check the format.

const EASY = `
At the Zoo | Lion, Elephant, Giraffe, Monkey, Penguin, Snake, Zebra, Crocodile, Bear, Flamingo
On the Farm | Cow, Pig, Tractor, Barn, Chicken, Sheep, Scarecrow, Haystack, Horse, Egg
Under the Sea | Shark, Octopus, Crab, Starfish, Whale, Jellyfish, Submarine, Seahorse, Sea turtle, Treasure chest
In the Kitchen | Fork, Frying pan, Fridge, Toaster, Mug, Rolling pin, Kettle, Oven mitt, Whisk, Sink
Fruit Bowl | Banana, Apple, Pineapple, Grapes, Strawberry, Watermelon, Cherry, Pear, Orange, Lemon
Veggie Patch | Carrot, Corn, Broccoli, Mushroom, Pumpkin, Peas, Onion, Chili pepper, Potato, Lettuce
At the Beach | Sandcastle, Bucket, Beach ball, Sunglasses, Palm tree, Surfboard, Beach umbrella, Seashell, Flip-flops, Seagull
Things That Fly | Airplane, Helicopter, Kite, Butterfly, Rocket, Hot air balloon, Bee, Bat, Superhero, Paper airplane
Things With Wheels | Bicycle, Skateboard, School bus, Shopping cart, Wheelbarrow, Roller skate, Train, Motorcycle, Stroller, Race car
Birthday Party | Cake, Balloon, Present, Party hat, Candle, Clown, Piñata, Cupcake, Streamers, Goody bag
Up in the Sky | Sun, Moon, Cloud, Rainbow, Star, Lightning, Bird, Parachute, Planet, Shooting star
Things You Wear | Hat, Sock, Glove, Scarf, Shoe, T-shirt, Pants, Dress, Belt, Necklace
Camping Trip | Tent, Campfire, Marshmallow, Flashlight, Sleeping bag, Backpack, Canoe, Lantern, Pine tree, Map
On the Playground | Swing, Slide, Seesaw, Sandbox, Monkey bars, Jump rope, Merry-go-round, Bench, Climbing wall, Soccer ball
Winter Fun | Snowman, Snowflake, Sled, Mittens, Ice skate, Igloo, Skis, Hot chocolate, Icicle, Snowball
Halloween Night | Ghost, Jack-o'-lantern, Witch hat, Spider web, Bat, Skeleton, Black cat, Candy corn, Haunted house, Mummy
Pet Shop | Dog, Cat, Goldfish, Hamster wheel, Parrot, Rabbit, Bone, Dog house, Leash, Turtle
Creepy Crawlies | Spider, Ladybug, Ant, Caterpillar, Snail, Worm, Bee, Dragonfly, Butterfly, Grasshopper
In the Bathroom | Toilet, Bathtub, Toothbrush, Soap, Mirror, Towel, Rubber duck, Toilet paper, Shower, Comb
In the Bedroom | Bed, Pillow, Lamp, Teddy bear, Alarm clock, Slippers, Dresser, Curtains, Blanket, Bookshelf
At School | Pencil, Backpack, Desk, Scissors, Globe, Glue stick, Ruler, Chalkboard, Lunch box, Crayon
In the Toolbox | Hammer, Saw, Screwdriver, Nail, Ladder, Wrench, Tape measure, Drill, Paintbrush, Flashlight
Music Makers | Guitar, Drum, Piano, Trumpet, Violin, Triangle, Maracas, Flute, Microphone, Harp
Fast Food | Burger, Fries, Pizza, Hot dog, Taco, Soda, Milkshake, Ketchup, Chicken nuggets, Onion rings
Sweet Treats | Ice cream cone, Donut, Lollipop, Cookie, Chocolate bar, Cupcake, Candy cane, Popsicle, Gummy bear, Cotton candy
Breakfast Time | Fried egg, Pancakes, Cereal, Bacon, Toast, Waffle, Orange juice, Bagel, Muffin, Teapot
Fairy Tales | Castle, Dragon, Crown, Magic wand, Unicorn, Glass slipper, Knight, Frog prince, Beanstalk, Mermaid
Pirate Ship | Pirate flag, Eye patch, Hook hand, Parrot, Treasure map, Cannon, Anchor, Sword, Peg leg, Telescope
Outer Space | Rocket, Alien, Astronaut, Moon, Saturn, Flying saucer, Star, Telescope, Satellite, Comet
Dinosaur Days | T. rex, Triceratops, Long-neck dinosaur, Dinosaur egg, Volcano, Footprint, Pterodactyl, Fossil, Stegosaurus, Cave
Game Day | Basketball hoop, Football, Baseball bat, Tennis racket, Bowling pin, Golf club, Soccer goal, Boxing glove, Trophy, Whistle
In the Garden | Flower, Watering can, Shovel, Tree, Birdhouse, Fence, Butterfly, Garden gnome, Wheelbarrow, Cactus
On the Road | Car, Traffic light, Bridge, Ambulance, Fire truck, Traffic cone, Gas pump, Taxi, Tow truck, Tunnel
Head to Toe | Eye, Nose, Hand, Foot, Ear, Mouth, Tooth, Knee, Elbow, Belly button
Christmas Time | Christmas tree, Candy cane, Reindeer, Stocking, Santa hat, Snowman, Gingerbread man, Wreath, Sleigh, Ornament
At the Carnival | Ferris wheel, Popcorn, Cotton candy, Carousel horse, Roller coaster, Circus tent, Ticket, Clown, Bumper car, Balloon animal
Things That Are Round | Basketball, Pizza, Clock, Coin, Donut, Button, Wheel, Globe, Cookie, Moon
Things That Are Tall | Giraffe, Skyscraper, Lighthouse, Ladder, Palm tree, Flagpole, Crane, Eiffel Tower, Mountain, Basketball player
In the Jungle | Tiger, Monkey, Vine, Toucan, Gorilla, Waterfall, Snake, Tree frog, Explorer, Banana
Forest Friends | Owl, Fox, Deer, Squirrel, Raccoon, Bear, Hedgehog, Acorn, Skunk, Beaver
Weather Report | Sun, Rain, Tornado, Snow, Lightning, Rainbow, Wind, Fog, Puddle, Umbrella
In the Toy Box | Yo-yo, Teddy bear, Building blocks, Robot, Doll, Toy train, Spinning top, Kite, Puzzle piece, Jack-in-the-box
At the Pond | Duck, Frog, Lily pad, Fish, Fishing rod, Rowboat, Dragonfly, Swan, Turtle, Tadpole
In the Living Room | Couch, TV, Remote control, Fireplace, Rug, Picture frame, Lamp, Fish tank, Rocking chair, Vase
Monster Party | Vampire, Werewolf, Zombie, Mummy, One-eyed monster, Bigfoot, Frankenstein's monster, Ghost, Three-headed monster, Swamp monster
`;

const HARD = `
What's My Job? | Dentist, Firefighter, Plumber, Judge, Chef, Magician, Astronaut, Mail carrier, Photographer, Beekeeper
Famous Landmarks | Eiffel Tower, Statue of Liberty, Great Wall of China, Pyramids, Leaning Tower of Pisa, Big Ben, Golden Gate Bridge, White House, Mount Rushmore, Taj Mahal
Dog Breeds | Poodle, Wiener dog, Dalmatian, Pug, Chihuahua, Bulldog, Golden retriever, German shepherd, Husky, Corgi
Winter Olympics | Bobsled, Figure skating, Curling, Ski jumping, Ice hockey, Snowboarding, Speed skating, Downhill skiing, Gold medal, Olympic torch
Summer Olympics | Pole vault, Archery, Diving, Weightlifting, Hurdles, Swimming, Gymnastics, Beach volleyball, Fencing, Relay race
How Do You Feel? | Angry, Sleepy, Scared, Embarrassed, Surprised, Bored, In love, Confused, Proud, Sick
At the Hospital | Stethoscope, Wheelchair, Cast, Bandage, X-ray, Crutches, Thermometer, Getting a shot, Ambulance, Hospital bed
Nursery Rhymes | Humpty Dumpty, Three Blind Mice, Jack and Jill, Itsy Bitsy Spider, Baa Baa Black Sheep, Little Miss Muffet, Twinkle Twinkle Little Star, Rock-a-bye Baby, London Bridge, Old MacDonald
Chore Chart | Vacuuming, Washing dishes, Mowing the lawn, Folding laundry, Taking out the trash, Making the bed, Walking the dog, Raking leaves, Ironing, Mopping
Bird Watching | Peacock, Pelican, Woodpecker, Hummingbird, Ostrich, Vulture, Toucan, Turkey, Eagle, Owl
Places to Live | Igloo, Tree house, Houseboat, Castle, Log cabin, Tent, Lighthouse, Apartment building, Camper, Cave
At the Airport | Suitcase, Pilot, Control tower, Runway, Passport, Metal detector, Baggage claim, Window seat, Neck pillow, Airplane
Eat Around the World | Sushi, Spaghetti, Croissant, Burrito, Egg roll, Tacos, Pretzel, Fortune cookie, Pizza, Ramen noodles
On the Dance Floor | Ballet, Breakdancing, Tap dancing, The robot, Chicken dance, Limbo, Moonwalk, Square dancing, Hula, Disco ball
Detective Work | Magnifying glass, Fingerprint, Footprint, Handcuffs, Trench coat, Security camera, Mask, Police car, Bank robber, Jail
Game Night | Chess, Dominoes, Dice, Jenga, Darts, Checkers, Pool table, Playing cards, Ping-pong, Monopoly
Wild West | Cowboy boot, Lasso, Cactus, Horseshoe, Sheriff's badge, Saloon doors, Covered wagon, Wanted poster, Tumbleweed, Rattlesnake
Ancient Egypt | Pyramid, Sphinx, Mummy, Pharaoh, Camel, Nile River, Tomb, Snake, Cleopatra, Desert
Medieval Times | Catapult, Drawbridge, Jousting, Suit of armor, Bow and arrow, Dungeon, Throne, Jester, Shield, Castle
Superpowers | Invisibility, Super strength, Flying, X-ray vision, Laser eyes, Freezing things, Stretchy arms, Super speed, Shape-shifting, Mind reading
At the Office | Stapler, Paper clip, Printer, Office chair, Water cooler, Paper shredder, Sticky note, Filing cabinet, Briefcase, Coffee break
Hair Salon | Mohawk, Ponytail, Braids, Bald head, Afro, Pigtails, Bun, Mullet, Bowl cut, Beard
Science Lab | Microscope, Test tube, Magnet, Atom, Explosion, Goggles, Lab coat, Skeleton, DNA, Battery
Construction Site | Bulldozer, Crane, Hard hat, Cement mixer, Brick wall, Wrecking ball, Jackhammer, Ladder, Toolbox, Dump truck
Shoe Store | High heel, Cowboy boot, Flip-flop, Ballet slipper, Ski boot, Roller skate, Clown shoe, Soccer cleat, Rain boot, Bunny slipper
Hats Off | Top hat, Sombrero, Baseball cap, Chef's hat, Crown, Beret, Graduation cap, Viking helmet, Wizard hat, Beanie
Things in Pairs | Socks, Twins, Chopsticks, Dice, Earrings, Headphones, Scissors, Salt and pepper, Handcuffs, Skis
Things That Are Sticky | Honey, Glue, Bubble gum, Tape, Spider web, Maple syrup, Lollipop, Bandage, Melted marshmallow, Caramel apple
Things That Are Cold | Ice cube, Refrigerator, Polar bear, Snowman, Popsicle, North Pole, Air conditioner, Ice cream, Iceberg, Penguin
Things That Are Hot | Volcano, Sun, Campfire, Soup, Oven, Desert, Chili pepper, Hair dryer, Hot tub, Candle
Things That Open | Door, Umbrella, Book, Present, Can of beans, Jar of pickles, Treasure chest, Curtains, Envelope, Flower
Things That Are Loud | Fire alarm, Crying baby, Rooster, Drum kit, Thunder, Lawn mower, Snoring, Fireworks, Doorbell, Chainsaw
Mythical Creatures | Unicorn, Dragon, Mermaid, Fairy, Bigfoot, Loch Ness Monster, Medusa, Genie, Giant, Troll
At the Grocery Store | Shopping cart, Cash register, Milk carton, Egg carton, Paper bag, Receipt, Cereal box, Free sample, Checkout line, Coupon
Circus Acts | Tightrope walker, Juggler, Human cannonball, Lion tamer, Trapeze artist, Fire breather, Strongman, Unicyclist, Stilt walker, Sword swallower
At the Wedding | Bride, Groom, Wedding ring, Bouquet, Wedding cake, First dance, Best man, Flower girl, Veil, Honeymoon
At the Movies | Popcorn, 3-D glasses, Movie ticket, Director's chair, Movie camera, Red carpet, Long line, Big screen, Candy, Crying at the end
At the Gym | Treadmill, Push-up, Dumbbell, Yoga, Jump rope, Sit-up, Punching bag, Sweat, Handstand, Water bottle
Countries of the World | Italy, Japan, Egypt, Australia, Mexico, Canada, France, Brazil, Ireland, India
Road Trip | Flat tire, Traffic jam, Gas station, Hotel, Car seat, Toll booth, Seat belt, Road map, Speeding ticket, Car sickness
Ouch! | Bee sting, Black eye, Sunburn, Broken arm, Paper cut, Splinter, Stubbed toe, Toothache, Bump on the head, Brain freeze
Old-Fashioned Things | Typewriter, Record player, Pay phone, Feather pen, Horse and buggy, Candlestick, Cassette tape, Oil lamp, Top hat, Floppy disk
Inside the Body | Brain, Heart, Skull, Stomach, Ribs, Lungs, Tongue, Muscle, Spine, Intestines
Storybook Characters | Cinderella, Three Little Pigs, Pinocchio, Rapunzel, Little Red Riding Hood, Peter Pan, Goldilocks, Robin Hood, Gingerbread Man, Snow White
Big Family Dinner | Turkey leg, Gravy, Mashed potatoes, Pumpkin pie, Kids' table, Stuffing, Dinner rolls, Nap on the couch, Dirty dishes, Setting the table
`;

const IMPOSSIBLE = `
Figures of Speech | Raining cats and dogs, Piece of cake, Break a leg, Sick as a dog, Butterflies in your stomach, When pigs fly, Spill the beans, Couch potato, Let the cat out of the bag, Time flies
As the Saying Goes | Bull in a china shop, Elephant in the room, Barking up the wrong tree, Crying over spilled milk, The early bird gets the worm, Fish out of water, Ants in your pants, Cat got your tongue, Head in the clouds, Hold your horses
Disney Characters | Elsa, Ariel, Buzz Lightyear, Goofy, Donald Duck, Dumbo, Bambi, Tinker Bell, Captain Hook, Aladdin
Famous Toys | Barbie, LEGO bricks, Slinky, Rubik's Cube, Mr. Potato Head, Etch A Sketch, Play-Doh, Hot Wheels, Nerf blaster, Hula hoop
Moments in History | Moon landing, Sinking of the Titanic, Building the pyramids, Boston Tea Party, Discovery of fire, Ben Franklin's kite, Invention of the wheel, Declaration of Independence, First airplane flight, The first Thanksgiving
Famous Paintings | Mona Lisa, The Scream, Lily Pads, Starry Night, Sunflowers, The Last Supper, Dogs Playing Poker, Soup Cans, Girl with a Pearl Earring, Farmer couple with a pitchfork
Famous People | Albert Einstein, Abraham Lincoln, Cleopatra, William Shakespeare, George Washington, Elvis Presley, Michael Jackson, Taylor Swift, Benjamin Franklin, Walt Disney
U.S. States | Texas, Florida, Hawaii, Alaska, California, New York, Idaho, Kansas, Louisiana, Colorado
Famous Cities | Paris, London, Venice, Rome, New York, Las Vegas, Los Angeles, Tokyo, San Francisco, Washington D.C.
Italian Restaurant | Spaghetti, Meatballs, Pizza, Ravioli, Lasagna, Garlic bread, Bow-tie pasta, Breadsticks, Salad, Parmesan cheese
Say Cheese | Swiss cheese, Cheddar, Mozzarella stick, String cheese, Cottage cheese, Nacho cheese, Cream cheese, Grilled cheese, Cheese puffs, Mac and cheese
Kinds of Bread | Baguette, Bagel, Croissant, Breadstick, Banana bread, Hot dog bun, Dinner roll, Tortilla, Cinnamon roll, Sliced bread
Board Games | Candy Land, Operation, Twister, Battleship, Connect Four, Guess Who?, Hungry Hungry Hippos, Clue, Mouse Trap, Chutes and Ladders
Famous Movies | Titanic, Jaws, Star Wars, Frozen, Finding Nemo, Jurassic Park, The Lion King, Toy Story, Home Alone, Shrek
Times of the Day | Sunrise, Breakfast, Rush hour, Recess, Lunchtime, Nap time, Snack time, Sunset, Bedtime, Midnight
Holidays | Valentine's Day, Groundhog Day, Thanksgiving, New Year's Eve, Fourth of July, Mother's Day, Easter, St. Patrick's Day, Earth Day, April Fools' Day
Life's Big Moments | First steps, Graduation, Getting a driver's license, First day of school, Losing a tooth, Retirement, Learning to ride a bike, Getting married, Buying a house, Turning one hundred
Fears | Heights, The dark, Public speaking, Small spaces, Spiders, Clowns, Germs, Flying, Getting lost, Being late
Christmas Songs | Jingle Bells, Rudolph, Frosty the Snowman, Silent Night, Deck the Halls, Twelve Days of Christmas, Let It Snow, O Christmas Tree, Little Drummer Boy, Winter Wonderland
Science Class | Gravity, Magnets, Solar eclipse, Dinosaurs going extinct, Food chain, Water cycle, Global warming, Electricity, Earthquake, Evolution
Lookalike Animals | Alligator, Crocodile, Frog, Toad, Rabbit, Kangaroo, Mouse, Rat, Horse, Donkey
Superstitions | Black cat, Broken mirror, Walking under a ladder, Four-leaf clover, Friday the thirteenth, Crossed fingers, Wishing on a star, Lucky penny, Lucky horseshoe, Knock on wood
Famous Books | Harry Potter, The Cat in the Hat, Alice in Wonderland, Charlotte's Web, The Wizard of Oz, Frankenstein, Romeo and Juliet, The Very Hungry Caterpillar, Where the Wild Things Are, The Jungle Book
Kinds of Movies | Scary movie, Love story, Western, Comedy, Science fiction, Musical, Cartoon, Action, Mystery, Superhero
Kinds of Music | Country, Heavy metal, Jazz, Hip-hop, Opera, Classical, Disco, Marching band, Rock and roll, Lullaby
Famous Superheroes | Superman, Batman, Spider-Man, Wonder Woman, The Hulk, Iron Man, Captain America, Thor, The Flash, Aquaman
Good Manners | Saying please, Sharing, Holding the door, Waiting your turn, Chewing with your mouth closed, Covering a sneeze, Apologizing, Writing a thank-you note, Shaking hands, Whispering
Oh No! | Flat tire, Burnt toast, Clogged toilet, Locked out, Spilled coffee, Dropped phone, Missed the bus, Power outage, Lost luggage, Shrunken sweater
Candy Jar | Gummy worms, Jelly beans, Gumball, Hershey's Kiss, Tootsie Roll, Licorice, Candy corn, Candy necklace, Peppermint, Marshmallow
The Cat Family | Lion, Tiger, Leopard, Cheetah, Black panther, House cat, Kitten, Mountain lion, Saber-toothed tiger, Hairless cat
Every Kind of Ball | Basketball, Baseball, Golf ball, Tennis ball, Bowling ball, Beach ball, Football, Meatball, Crystal ball, Snowball
Something to Drink | Milk, Water, Lemonade, Coffee, Tea, Hot chocolate, Orange juice, Root beer, Smoothie, Tomato juice
Ice Cream Flavors | Vanilla, Chocolate, Strawberry, Mint chocolate chip, Cookies and cream, Cookie dough, Rocky road, Rainbow sherbet, Cotton candy, Banana split
Name That Tree | Palm tree, Pine tree, Oak tree, Weeping willow, Cherry tree, Apple tree, Maple tree, Orange tree, Christmas tree, Family tree
Flower Shop | Rose, Tulip, Sunflower, Daisy, Dandelion, Lily, Daffodil, Venus flytrap, Bouquet, Cactus
Boats and Ships | Canoe, Kayak, Sailboat, Cruise ship, Tugboat, Submarine, Pirate ship, Speedboat, Rowboat, Raft
Cars and Trucks | Limousine, Convertible, Pickup truck, Minivan, Race car, Monster truck, Jeep, Police car, Ice cream truck, Garbage truck
Tricky Jobs | Lawyer, Teacher, President, Weather reporter, Spy, Mime, Babysitter, Librarian, Movie star, Tooth fairy
Family Reunion | Grandma, Uncle, Twin sister, Stepbrother, Cousin, Mother-in-law, Great-grandfather, Only child, Nephew, Godmother
The Solar System | The Sun, Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune, Pluto
Cartoon Characters | Mickey Mouse, SpongeBob, Bugs Bunny, Scooby-Doo, Homer Simpson, Charlie Brown, Garfield, Tom and Jerry, Winnie the Pooh, Pikachu
World Records | Tallest person, Longest fingernails, Biggest pumpkin, Fastest runner, Loudest burp, Oldest person, Strongest person, Most tattoos, Longest beard, Largest pizza
Bad Ideas | Touching a hot stove, Texting while walking, Running with scissors, Petting a shark, Eating yellow snow, Forgetting your parachute, Waking a bear, Cutting your own hair, Licking a frozen pole, Shaking a soda can
Money Matters | Rich, Broke, Taxes, Bank robbery, Tip jar, Piggy bank, Winning the lottery, Shopping spree, Allowance, Yard sale
Body Language | Shrug, Wink, Thumbs up, Eye roll, Yawn, Facepalm, High five, Goosebumps, Blushing, Crossed arms
`;

const parse = (tier, text) =>
  text.trim().split('\n').map((line, i) => {
    const [category, items] = line.split(' | ');
    return { id: `${tier}-${i}`, tier, category, items: items.split(', ') };
  });

export const DECKS = {
  easy: parse('easy', EASY),
  hard: parse('hard', HARD),
  impossible: parse('impossible', IMPOSSIBLE),
};

export const DECK_NAMES = { easy: 'Easy', hard: 'Hard', impossible: 'Impossible', mix: 'Mix' };

const ALL = [...DECKS.easy, ...DECKS.hard, ...DECKS.impossible];
export const cardsIn = (deck) => (deck === 'mix' ? ALL : DECKS[deck]);
export const cardById = (id) => ALL.find((c) => c.id === id);
