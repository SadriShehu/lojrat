# Daba Daba

Nine small games in Albanian for a child of 3 years. The games use three.js.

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

## Points and levels

- Each game shows the level (🏆) and the points (⭐) at the top right.
- A correct tap gives 1 point. A wrong tap removes 1 point. The points do not go below 0.
- The level goes up when the child has sufficient points. The level does not go down.
- The points and the level start again each time the child opens a game.
- In Kujtesa, a pair gives 1 point. A wrong pair does not remove a point, because the child must turn cards to learn where the animals are.
- The shared code is in `src/kit/progress.js`.

## Pictures

The animals, the food, the toys, the train, the shapes, the letter and number blocks, the trees, the barn, the clouds and the sun are pictures, not three.js models. Most pictures always look at the camera. The caption, the home button and the points use the same pictures.

### Animals

The files are in `public/animals/`. Each animal has five files:

- `<animal>-front.webp` shows the animal from the front.
- `<animal>-frontSide.webp` shows the animal between the front and the side. The animal comes to the viewer and to the right.
- `<animal>-side.webp` shows the animal from the side. The animal looks to the right.
- `<animal>-backSide.webp` shows the animal between the back and the side. The animal goes away from the viewer and to the right.
- `<animal>-back.webp` shows the animal from the back.

The game shows the picture that agrees with the direction of the animal, in eight directions. For an animal that goes to the left, the game turns the picture.

The size of each animal in the games is in `animalDesigns` in `src/kit/animals.js`.

### Objects

The files are in `public/objects/`, one file for each object. The list of the objects is in `src/kit/objects.js`.

The pictures with `white` in the name, the `balloon` and the `wagon` are white. The game gives them a colour.

The `train` and the `wagon` show the engine and a wagon from the front left side. The train game looks at the track from the same side.

The flowers (`daisies`, `tulips` and `pinkFlowers`) and the grass tufts (`grassTuftLow` and `grassTuftTall`) stand up from the ground. Each game says where they can grow, so that they do not cover the things that the child must tap.

### Textures

The files are in `public/textures/`:

- `grass.webp` covers the ground.
- `hedge.webp` covers the hedges of the maze.
- `path.webp` covers the floor of the maze. The game gives it a colour.
- `track.webp` is the railway track of the train game.

Each texture repeats with no visible edge. To get this, each file is a small picture with its mirror images next to it.

### Backgrounds

The files are in `public/backdrops/`. Each background has two files: `<name>-wide.webp` for a wide screen and `<name>-tall.webp` for a tall screen. The game shows the file that agrees with the screen and cuts the sides or the top to fill the screen.

- `room` is the pink room of the letters game.
- `playroom` is the room with the green rug of the numbers game.
- `rug` is the red rug of the memory game. The cards lie on it.
- `table` is the table of the puzzle game. The pieces lie on it.
- `sky` is the sky of the balloon game and of the train game.

The function `paintBackdrop` in `src/kit/scenery.js` shows a background.

### Depth

Each game shows its scene with depth:

- The camera looks at the scene from an angle. Things that are far are small.
- The animals, the food, the blocks and the hedges have a soft shadow below them. The shadows come from `src/kit/shade.js`.
- The function `frameAround` of the stage moves the camera until a list of points fits on the screen. A game gives it the corners of its scene.

### Game select screen

The files are in `public/ui/`:

- `title.webp` is the name of the game.
- `menu-wide.webp` and `menu-tall.webp` are the background, for a wide screen and for a tall screen.
- `covers/<game>.webp` is the cover picture of a game, in the 16:9 format.
- `logos/<game>.webp` is the name of a game, as a picture with a transparent background.
- `roundPlate.webp` is the plate of the home button.

A new game needs a cover and a logo with the id of the game in the file name.

### To change a picture or to add one

- Make each file 512 pixels tall, with a transparent background.
- Make the figure 488 pixels tall and put a clear margin of 12 pixels on all sides. The feet are then at the same height in all pictures.
- For a new animal, add the five files and add the animal to `animalDesigns`.
- For a new object, add the file and add its name to `objectIds`.

Note: the pictures were made with an AI image model (Nano Banana 3, through Higgsfield).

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

The games speak Albanian. Each phrase is an MP3 file in `public/audio/`. The file `public/audio/manifest.json` lists the keys of all the phrases that have a file. There are 248 files.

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
