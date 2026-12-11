# Daba Daba

Nine small games in Albanian for a child of 3 years. The games use three.js.

| Game | What the child does |
| --- | --- |
| Ferma e kafshëve | 16 animals walk on the farm. The child finds the animal that the caption shows. The animal then leaves and a new animal arrives. |
| Tullumbacet | Pops the balloons that have the colour in the caption. |
| Ushqe kafshën | The animal asks for one food. The child taps only that food. The game counts from 1 to 5. |
| Treni i formave | Taps the shape that the caption shows. From level 3, the child must also match the colour of the wagon. |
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

The files are in `public/animals/`. Each animal has three files:

- `<animal>-side.webp` shows the animal from the side. The animal looks to the right.
- `<animal>-front.webp` shows the animal from the front.
- `<animal>-back.webp` shows the animal from the back.

The game shows the picture that agrees with the direction of the animal. For an animal that goes to the left, the game turns the side picture.

The size of each animal in the games is in `animalDesigns` in `src/kit/animals.js`.

### Objects

The files are in `public/objects/`, one file for each object. The list of the objects is in `src/kit/objects.js`.

The pictures with `white` in the name, the `balloon` and the `wagon` are white. The game gives them a colour.

The flowers (`daisies`, `tulips` and `pinkFlowers`) and the grass tufts (`grassTuftLow` and `grassTuftTall`) stand up from the ground. Each game says where they can grow, so that they do not cover the things that the child must tap.

### Textures

The files are in `public/textures/`:

- `grass.webp` covers the ground.
- `hedge.webp` covers the round bushes that make the walls and the hedges of the maze.
- `path.webp` covers the floor of the maze. The game gives it a colour.
- `track.webp` is the railway track of the train game.

Each texture repeats with no visible edge. To get this, each file is a small picture with its mirror images next to it.

### Game select screen

The files are in `public/ui/`:

- `title.webp` is the name of the game.
- `covers/<game>.webp` is the cover picture of a game, in the 16:9 format.
- `logos/<game>.webp` is the name of a game, as a picture with a transparent background.
- `roundPlate.webp` is the plate of the home button.

A new game needs a cover and a logo with the id of the game in the file name.

### To change a picture or to add one

- Make each file 512 pixels tall, with a transparent background.
- Make the figure 488 pixels tall and put a clear margin of 12 pixels on all sides. The feet are then at the same height in all pictures.
- For a new animal, add the three files and add the animal to `animalDesigns`.
- For a new object, add the file and add its name to `objectIds`.

Note: the pictures were made with an AI image model (Nano Banana 3, through Higgsfield).

## Sounds

The animal sounds and the train sounds are real recordings from Wikimedia Commons. The files are in `public/sounds/`.

Note: 6 of the 14 recordings have a CC BY or CC BY-SA licence. These licences require credit to the author. The credits are in `public/sounds/CREDITS.md`. Keep that file with the site.

The other sounds (pop, chime, hop, and the goat, rabbit, mouse and chick) are made by code.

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

The games have no spoken voice. Most browsers have no Albanian voice. To add a voice:

1. Open `src/strings.js`. The function `buildVoiceLines` gives one key for each phrase, for example `animal-cow` for "Lopa! Muuu!".
2. Record each phrase as an MP3 file.
3. Save each file as `public/audio/<key>.mp3`, for example `public/audio/animal-cow.mp3`.
4. Add each key to the `clips` list in `public/audio/manifest.json`.

The game plays a clip only if its key is in the manifest. A phrase with no clip stays silent.

Note: the clip player passed a test in desktop Chrome with a test tone. It has no test on a real phone yet.

The keys are:

- `animal-<id>`, `find-animal-<id>`, `feed-<id>` for `cow`, `dog`, `cat`, `sheep`, `pig`, `duck`
- `color-<id>`, `find-color-<id>` for `red`, `blue`, `yellow`, `green`, `orange`, `pink`
- `shape-<id>`, `find-shape-<id>` for `circle`, `square`, `triangle`, `star`, `heart`, `diamond`, `moon`
- `find-shape-<shape id>-<colour id>` for each shape with each colour, for example `find-shape-heart-red`
- `level-2` to `level-6`
- `number-1` to `number-5`
- `praise-0` to `praise-2`
- `thanks`, `train`
- `memory-look`, `memory-start`, and `memory-<id>` for each of the 16 animals, for example `memory-cow` for "Lopa!"
