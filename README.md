# Daba Daba

Ten small games in Albanian for a child of 3 years. The games use three.js.

| Game | What the child does |
| --- | --- |
| Ferma e kafshëve | 16 animals walk on the farm. The child finds the animal that the caption shows. The animal then leaves and a new animal arrives. |
| Tullumbacet | Pops the balloons that have the colour in the caption. |
| Ushqe kafshën | The animal asks for one food. The child taps only that food. The game counts from 1 to 5. |
| Treni i formave | Taps the shape that the caption shows. The shape then goes into its wagon. From level 3, the child must also match the colour of the wagon. |
| Shkronjat | Taps the first letter of a figure, or the letter that the caption shows. |
| Numrat | Counts the objects and taps the number, or taps the number that the caption shows. |
| Labirinti | Helps an animal to find its food in a maze. |
| Pazëlli | Moves the tiles to build a picture. |
| Kujtesa | Turns two cards to find the same animal. In the first levels, the child sees all the cards for a moment before the game starts. |
| Kush fshihet? | An animal hides behind the gate of a castle and makes its sound. The child taps the sign with the picture of that animal. The gate then opens and the animal comes out. |

The child chooses a game on a map. The map also has a place named Koleksioni im, which shows the animals that the child found.

## Points and levels

- Each game shows the level (🏆) and the points (⭐) at the top right.
- A correct tap gives 1 point. A wrong tap does not remove a point, because a child of 3 years learns by trying.
- The level goes up when the child has sufficient points. The level does not go down.
- The points and the level start again each time the child opens a game.
- In Kujtesa, a pair gives 1 point.
- The shared code is in `src/kit/progress.js`.

## Help for the child

The child cannot read, so the voice and small hints lead the game. The shared code is in `src/kit/hints.js`.

- When the child taps a wrong balloon, shape, number or animal sign, the voice says its name and then asks the question again.
- When the child waits for 15 seconds, the voice asks the question again.
- After two wrong taps, or after 30 seconds, the correct answer hops or wobbles, and the friend of the child comes to point.
- A correct tap starts the wait again and forgets the wrong taps. A child who plays well does not get a hint.
- A tap on the caption at the top says the question again.

## Things that make the child want to play

- **The friend.** A small animal greets the child in each game, points to the answer and cheers at a new level. At the start it is the chick. A tap on the friend on the map changes it to the next animal. The child can choose the chick, the cat, the dog, the rabbit and each animal in the collection. A tap on an animal in Koleksioni im also makes it the friend. The code is in `src/kit/mascot.js`.
- **The collection.** When the child finds an animal in a game, the animal goes into Koleksioni im and a sticker shows on the screen. An animal that the child did not find yet is a grey statue. The code is in `src/kit/collection.js` and `src/games/collection.js`.
- **Stars that fly.** After a correct tap, stars fly from the finger to the points at the top.
- **A new level is a party.** The level shows fireworks, falling paper or balloons, and the friend cheers. Then a new thing grows in the scene, for example a tree or a toy. Each game has its own list (`growingProps` or `growingToys`).
- **The world answers.** A tap on a tree, a house, a toy or other scenery makes it hop, wobble, drive or fly. This is `makePlayful` in `src/kit/props.js`.
- **The time of day.** Each time the child opens a game, the sky can be day, sunset or night. The night has stars, fireflies and a moon. The code is in `paintSky` in `src/kit/scenery.js`.

The games have no timer, no lives and no prize that depends on luck.

## Pictures

Each game is a 3D scene. The animals, the food, the train, the scenery and the furniture are 3D models. The shapes, the balloons, the ball, the letter and number blocks, the rails, the fences and the hedges are built with code. The flowers, the grass tufts, the clouds and the sun are pictures that always look at the camera. The caption, the home button and the points use pictures too.

### Animals

Each animal is a 3D model, so the child sees it from all sides when it turns. The files are in `public/models/`, one `<animal>.glb` for each animal.

A model file must be like this:

- The animal is 1 unit tall.
- The feet are at height 0 and the animal stands on the centre.
- The animal looks to +Z.
- The file uses Draco compression and has its texture inside.

The folder `public/draco/` has the Draco decoder of three.js. The game needs it to open the models.

Each animal also has one picture, `public/animals/<animal>.webp`. The caption, the memory cards and the puzzle use it. The game also shows this picture in place of the model when the model does not load.

The size of each animal in the games is in `animalDesigns` in `src/kit/animals.js`.

Each animal has a second model, `<animal>-happy.glb`, with a laughing face: the mouth is open and the eyes are closed. The function `showHappy` in `src/kit/animals.js` changes between the two models. The farm shows the happy animal when the child finds it. The feeding game shows it when the animal opens its mouth to eat and when it says thank you.

The models were made from the pictures with an AI model (Hunyuan3D v3, through Higgsfield). The script `tools/clean-model.py` cleans a model with Blender: it turns the animal to the front, puts it on the ground, makes it 1 unit tall, removes triangles and makes the file small. The first lines of the script show how to run it.

### Objects

The files are in `public/objects/`, one file for each object. The list of the objects is in `src/kit/objects.js`.

The pictures with `white` in the name, the `balloon` and the `wagon` are white. The game gives them a colour.

The objects in `modelObjectIds` also have a 3D model in `public/models/`. The game shows the model and keeps the picture for the caption.

The flowers (`daisies`, `tulips` and `pinkFlowers`) and the grass tufts (`grassTuftLow` and `grassTuftTall`) stand up from the ground. Each game says where they can grow, so that they do not cover the things that the child must tap.

### Scenery and furniture

The things around a game are 3D models too: the mountain, the trees, the station, the tunnel, the windmill, the tractor, the well, the fountain, the castle, the bookshelf, the teddy bear and more. The map and the castle game also have fairy-tale things: a dragon, a unicorn, a wizard tower, a tree house, a mushroom house, crystals, a gate with a star and an island that floats. The files are in `public/models/` and have the same form as the animal models.

- `buildProp` and `buildProps` in `src/kit/props.js` put a model in a scene. A game gives a list with the model, the place, the size and the turn of each thing.
- `buildLandscape` in `src/kit/scenery.js` makes the land of the outdoor games: flat grass in the middle, hills around it, trees on the hills and a ring of mountains far away. The same file builds the fence, the pond and the bushes.
- `buildRoom` in `src/kit/rooms.js` makes the room of the letters, numbers, memory and puzzle games: the floor, the rug, four walls with windows, a door and pictures, and the furniture. The room stands on the same land.

### Textures

The files are in `public/textures/`:

- `grass.webp` covers the ground.
- `hedge.webp` covers the hedges of the maze and the bushes.
- `path.webp` covers the floor of the maze. The game gives it a colour.

Each texture repeats with no visible edge. To get this, each file is a small picture with its mirror images next to it.

### Camera

- The camera looks at each scene from an angle. Things that are far are small.
- The child can turn the camera: a drag on the background moves the camera around the scene, all the way round, and up or down. A short tap is still a tap for the game.
- The function `frameAround` of the stage puts the camera where a list of points fits on the screen. A game gives it the corners of a box around its scene, so the scene fits from each side.
- When a tree, a house or other scenery comes between the camera and the play area, it shrinks out of the way. This is `keepViewClear` in `src/kit/props.js`. The castle gate does the same when it hides the signs. A wall of a room hides when the camera is behind it.
- The animals, the food, the blocks, the hedges and the scenery have a soft shadow below them. The shadows come from `src/kit/shade.js`.

### The maze

The walls of the maze are trimmed hedges with gravel paths between them. The shape of the maze changes with the level: a block, a corner, a block with cut corners, a ring around a fountain and a diamond. The shapes are in `mazeShapes` in `src/games/maze.js`.

### The castle game

The castle gate is one model with a real opening (`castleGate.glb`). The two door leaves are flat panels that use the picture `public/objects/gateDoors.webp`. Each leaf turns on its outer edge. The signs use the picture `public/objects/shield.webp` with the picture of an animal on it. The numbers that put the doors in the opening are in `ARCH` and `DOOR` in `src/games/castle.js`.

In the first four levels, the game does not show two animals with a similar sound together, for example the sheep and the goat. The list is `soundFamilies` in the same file.

### Game select screen

The game select screen is a 3D map. The code is in `src/games/menu.js`.

- The land has real hills. One function gives the height of the land at each point. The road, the places, the flowers and the scenery all use it. `buildRollingLand` and `buildRoad` in `src/kit/scenery.js` build the land and the road.
- Each game is a place on the road, with its name above it. The road starts at the gate with the star and ends at the castle on the highest hill.
- The map has three layouts: two rows for a wide screen, two rows with more space for a long phone screen, and a road that goes up for a tall screen.
- The page also has one hidden button for each place, for a keyboard and for a screen reader.

The files are in `public/ui/`:

- `title.webp` is the name of the game.
- `covers/<game>.webp` is the cover picture of a game, in the 16:9 format. The rooms show these pictures in frames on the walls.
- `logos/<game>.webp` is the name of a game or of a place, as a picture with a transparent background.
- `roundPlate.webp` is the plate of the home button.

A new game needs a logo with the id of the game in the file name, a line in `places` in `src/main.js` and a small scene in `placeBuilders` in `src/games/menu.js`.

### To change a picture or to add one

- Make each file 512 pixels tall, with a transparent background.
- Make the figure 488 pixels tall and put a clear margin of 12 pixels on all sides. The feet are then at the same height in all pictures.
- For a new animal, add the picture and the model, and add the animal to `animalDesigns`.
- For a new object, add the file and add its name to `objectIds`.
- For new scenery, add the model to `public/models/` and add it to the list of a game.

Note: the pictures were made with an AI image model (Nano Banana 3, through Higgsfield). Each model was made from one of these pictures.

## Sounds

The files are in `public/sounds/`.

The 16 animal sounds are made with the ElevenLabs sound effects model. They are not recordings of real animals. Each animal has one short, friendly sound.

The two train sounds are real recordings from Wikimedia Commons. Both are in the public domain.

The file `public/sounds/CREDITS.md` lists every sound and its source.

The other sounds (pop, chime, hop) are made by code. Each animal also has a sound made by code. The game plays it only when the MP3 file does not load.

## Run

```sh
npm install
npm run dev
```

## Build

```sh
npm run build
```

The command writes a static site to `dist/`. The site uses relative paths, so it works from any folder of a bucket or a server.

## Deploy

A push to the `main` branch starts the workflow in `.github/workflows/deploy.yml`. The workflow builds the site and puts it on GitHub Pages.

## Words

All Albanian text is in `src/strings.js`.

## Recorded voice

The games speak Albanian. Each phrase is an MP3 file in `public/audio/`. The file `public/audio/manifest.json` lists the keys of all the phrases that have a file. There are 249 files.

Note: the voice is an AI voice (ElevenLabs, model Eleven v4, voice "Bella"). A person who speaks Albanian must listen to the files. If a phrase sounds wrong, replace its file.

To change a phrase or to add one:

1. Find the key of the phrase. The phrases are in `src/strings.js` and in the files in `src/words/`. For example, the key `find-animal-cow` is for "Ku është lopa?".
2. Record the phrase as an MP3 file.
3. Save the file as `public/audio/<key>.mp3`, for example `public/audio/find-animal-cow.mp3`.
4. Make sure that the key is in the `clips` list in `public/audio/manifest.json`.

The game plays a clip only if its key is in the manifest. A phrase with no clip stays silent, unless the browser has an Albanian voice.

Two groups of files do not say the same words as the caption:

- `animal-<id>` says only the name of the animal, because the sound of the animal plays at the same time.
- `level-2` to `level-6` say "Bravo, ia dole!" before the level.

Note: the clip player passed a test in desktop Chrome. It has no test on a real phone yet.
