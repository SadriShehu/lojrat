# Daba Daba

Eleven small games for a child of 3 years, in Albanian, English and German. The games use three.js.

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
| Sistemi diellor | The sun goes down and the child starts a rocket. The rocket flies to the planets, the moons, the stars and the satellites. The child finds the one that the caption shows, and the voice says one thing about it. |

The child chooses a game on a map. The map also has a place named Koleksioni im, which shows the animals that the child found.

## Points and levels

- Each game shows the level (🏆) and the points (⭐) at the top right.
- A correct tap gives 1 point. A wrong tap does not remove a point, because a child of 3 years learns by trying.
- The level goes up when the child has sufficient points. The level does not go down.
- The points and the level start again each time the child opens a game.
- In Kujtesa, a pair gives 1 point.
- In Sistemi diellor, each level is one mission. The level goes up when the mission is complete.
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

## Settings for the parent

The map has a small button with a gear at the top right. The button is for the parent, so it first shows a task: three numbers are written as words, and the parent types them on a number pad. A child of 3 years cannot read the words. A wrong number gives a new task.

The settings have:

- **Muzika.** A switch that stops the music or starts it again. The voice and the other sounds do not change. The game remembers the choice.
- **Gjuha.** Three buttons with a flag: English, Deutsch and Shqip. A new language starts the game again in that language.
- **Rreth lojës.** A short text about the game.
- **Privatësia.** The privacy text of the game.
- **Fshi përparimin.** Removes the animals of Koleksioni im and the chosen friend, after one more question.
- The version of the game. It comes from `package.json`.

The code is in `src/kit/parentCorner.js` and `src/kit/settings.js`. The words are `parentWords` in the file of each language (see "Languages").

The game keeps four things on the device, in the local storage of the browser: the collection, the chosen friend, the music setting and the language. It sends nothing to a server.

The file `public/privacy.html` is the same privacy text as a page, in Albanian, English and German. The built site has it as `privacy.html`. App Store Connect asks for the address of a privacy page, and this page can be that address.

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

### The solar system game

The code of the game is in `src/games/solar.js`. The planets, the spacecraft and the sky of stars are in `src/kit/space.js`. The words are in `src/words/solarWords.js` and in `solarWords` in the file of each language.

1. The game starts on the meadow. The sun goes down, the night comes and the stars show. The child taps the rocket, the voice counts from 3 to 1 and the rocket flies up.
2. Each level is one mission. The list is `missions` in `src/games/solar.js`:

| Level | What the child sees |
| --- | --- |
| 1 | The Sun, the Earth and the Moon |
| 2 | The Earth and its satellites: the space station, Hubble, a train of Starlink satellites, a GPS satellite and a weather satellite |
| 3 | Mercury, Venus, the Earth and Mars |
| 4 | Jupiter, Saturn, Uranus and Neptune |
| 5 | The moons Io, Europa, Ganymede and Titan |
| 6 | The Sun with its eight planets |

3. After the missions 1, 2 and 3, the child taps the stars of a star picture, and lines join them: the Big Dipper, then Cassiopeia, then Orion.
4. When the child finds all eight planets in level 6, the game cheers and goes back to the map. The other games have no end.

A tap on the rocket makes it fly a loop.

What is true and what is not:

- **True:** the maps of the planets, the order of the planets, which one is bigger, how much each planet leans, the direction of its spin, the size of the rings of Saturn, and the places, the brightness and the colours of the stars. A thing that is farther out moves more slowly. The GPS satellite goes around the Earth two times in one turn of the Earth. The weather satellite always stays above the same place. The Moon and the other moons always show the same side to their planet.
- **Not true:** the sizes and the distances are pressed together, because the real ones do not fit on a screen. The satellites are much too big. Time is much too fast, and it is not the same for all things.
- Uranus and Titan have one plain colour, because they show almost nothing in normal light.
- The map of Venus shows its clouds, and the map of the Earth has no clouds.

The files are in `public/space/`. The game loads them only when the child opens it. The map needs only the picture of Saturn.

- `<planet>.webp` is a flat map of a planet or of a moon.
- `iss.glb`, `hubble.glb` and `weatherSatellite.glb` are models from NASA. The GPS satellite and the Starlink satellites are built with code.
- `stars.json` has the 1,832 brightest stars of the catalogue (four numbers for each star: the place in two numbers, the brightness and the colour) and the three star pictures.
- `pictures/<id>.webp` are the pictures for the caption. They were made from the models of the game.

The file `public/space/CREDITS.md` lists the source of each file and of each fact. The maps, the models and the stars come from NASA and from the US Geological Survey. They did not make or check this game, and the game must not say that they did.

### Game select screen

The game select screen is a 3D map. The code is in `src/games/menu.js`.

- The land has real hills. One function gives the height of the land at each point. The road, the places, the flowers and the scenery all use it. `buildRollingLand` and `buildRoad` in `src/kit/scenery.js` build the land and the road.
- Each game is a place on the road, with its name above it. The road starts at the gate with the star and ends at the castle on the highest hill.
- The map has three layouts: two rows for a wide screen, two rows with more space for a long phone screen, and a road that goes up for a tall screen.
- The page also has one hidden button for each place, for a keyboard and for a screen reader.

The files are in `public/ui/`:

- `title.webp` is the name of the game.
- `covers/<game>.webp` is the cover picture of a game, in the 16:9 format. The rooms show these pictures in frames on the walls.
- `logos/<language>/<game>.webp` is the name of a game or of a place, as a picture with a transparent background. Each language has its own folder (`sq`, `en`, `de`).
- `roundPlate.webp` is the plate of the home button.

A new game needs a logo in each language with the id of the game in the file name, a line in `places` in `src/main.js` and a small scene in `placeBuilders` in `src/games/menu.js`.

### To change a picture or to add one

- Make each file 512 pixels tall, with a transparent background.
- Make the figure 488 pixels tall and put a clear margin of 12 pixels on all sides. The feet are then at the same height in all pictures.
- For a new animal, add the picture and the model, and add the animal to `animalDesigns`.
- For a new object, add the file and add its name to `objectIds`.
- For new scenery, add the model to `public/models/` and add it to the list of a game.

Note: the pictures were made with an AI image model (Nano Banana 3, through Higgsfield). Each model was made from one of these pictures. The files in `public/space/` are different: see "The solar system game". The name picture `solar.webp` was drawn with code.

## Sounds

The files are in `public/sounds/`.

The 16 animal sounds are made with the ElevenLabs sound effects model. They are not recordings of real animals. Each animal has one short, friendly sound.

The two train sounds are real recordings from Wikimedia Commons. Both are in the public domain.

The file `public/sounds/CREDITS.md` lists every sound and its source.

The other sounds (pop, chime, hop) are made by code. Each animal also has a sound made by code. The game plays it only when the MP3 file does not load.

### Music

The map and each game have soft music. The music of a game is more quiet than the music of the map, because the voice leads the game.

| Music | Where it plays | Instruments | Beats in a minute | Loop |
| --- | --- | --- | --- | --- |
| `menu` | The map and Koleksioni im | ukulele, marimba, glockenspiel | 104 | 36.9 s |
| `farm` | Ferma e kafshëve, Ushqe kafshën | guitar, banjo, recorder | 96 | 40.0 s |
| `sky` | Tullumbacet, Sistemi diellor | plucked strings, glockenspiel, celesta | 100 | 36.0 s |
| `train` | Treni i formave | brush drum, guitar, harmonica | 92 | 41.7 s |
| `room` | Shkronjat, Numrat, Pazëlli, Kujtesa | music box, soft piano, xylophone | 84 | 45.7 s |
| `story` | Labirinti, Kush fshihet? | flute, harp, plucked strings | 88 | 43.6 s |

- The files are in `public/music/`. The file `public/music/manifest.json` gives for each music its file, the second where the loop starts, the length of the loop and the volume.
- The `places` list in `src/main.js` gives the music of each game.
- All the music is AI music (ElevenLabs Music v2.5). It has no singing.
- The end of each loop blends into its start. Each file also has a quarter of a second of the same music before and after the loop, so that the loop has no gap in any browser.
- The music becomes quiet while the voice speaks, and it stops when the page is not in view. The code is in `src/kit/audio.js` (`playMusic`, `stopMusic`, `setMusicOn`).
- In a browser, the music starts with the first tap, because a browser does not let a page play sound before that. In the iPhone and iPad app, it starts when the app opens.
- A parent can stop the music in the settings (see "Settings for the parent").
- To change a music, replace its MP3 file and write the new loop start and loop length in the manifest. The loop length must be exact, or the music jumps at the end of each loop.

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

## iPhone and iPad app

The folder `ios/` has an Xcode project that shows the game as an app for iPhone and iPad. Capacitor copies the built site into the app, and the app shows the site in a web view. The app needs no internet.

```sh
npm install
npm run ios
npx cap open ios
```

- `npm run ios` builds the site and copies it into the Xcode project. Run it again after each change to the game.
- `npx cap open ios` opens the project in Xcode. Choose a simulator or a device, and then choose Run.
- You need a Mac with Xcode, and Node 24 or later for the Capacitor commands.

The app does not use the SwiftUI start of the Capacitor template. `ios/App/App/AppDelegate.swift` makes the window, and `GameViewController` is the root of the window. Only the root can ask iPad to stay in landscape.

What the app sets:

- The app holds the game in landscape. On iPhone, `ios/App/App/Info.plist` lists only the two landscape orientations. On iPad, the file must list all four orientations, because App Store Connect refuses an iPad app with fewer. So `GameViewController` in `ios/App/App/GameViewController.swift` asks for landscape when the app runs, and from iOS 26 it also locks the orientation while the screen is in landscape. Apple does not promise to obey this on iPad. If an iPad shows the game on a tall screen, the game uses its tall layout.
- The app has no status bar. A swipe from an edge of the screen must be done two times to leave the app, so the child does not leave the game by accident. This is in `capacitor.config.json` (`SystemBars`) and in `GameViewController`.
- The sound plays when the switch of the phone is on silent, because the voice leads the game. This is in `unlockAudio` in `src/kit/audio.js`.
- The scene stays clear of the camera and of the round corners of the screen. The stage reads the safe area of the screen in `measureSafeBands` in `src/kit/stage.js`. The buttons and the caption use the same safe area in `src/styles.css`.
- The name of the game shows in the middle of the screen until the map is ready. `src/start.js` waits for this picture and only then loads the game. The same picture is the launch picture of the app, and the app keeps it behind the web view until the page draws (`GameViewController`).
- The icon and the launch picture are in `ios/App/App/Assets.xcassets`.
- The identifier of the app is `com.dabadaba.app`. It is in `capacitor.config.json` and in the Xcode project. Change it to your own identifier before you send the app to Apple.

The app collects no data. It has no ads, no purchases and no links that go out of the game.

### The game on your own iPhone or iPad

You can put the game on a device with a cable. The device needs no Apple account and no TestFlight.

1. Make the file `ios/App/exportOptions.plist` (see the next part). The command reads the team identifier from it.
2. Connect the device to the Mac with a cable. On the device, choose Trust and give its passcode.
3. On the device, open Settings, Privacy & Security, Developer Mode, and turn it on. The device starts again and asks one more time.
4. Run:

```sh
npm run ios:device
```

- The command builds the site, builds the app for the device, installs the app and opens it. The script is `tools/ios-device.sh`.
- The first time, Xcode adds the device to the devices of your team at Apple. A team has 100 places for devices each year.
- The first time, the device can refuse to open the app ("its profile has not been explicitly trusted"). On the device, open Settings, General, VPN & Device Management, choose the developer and then Trust. The device needs internet for this. Then open the game from its icon, or run the command again.
- An app from a cable works for about one year. After that, run the command again.

### A build for the App Store

Make the file `ios/App/exportOptions.plist` one time. Git does not keep this file, because it has the team identifier of one developer. Put your team identifier in place of `YOUR_TEAM_ID`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>method</key>
	<string>app-store-connect</string>
	<key>destination</key>
	<string>export</string>
	<key>teamID</key>
	<string>YOUR_TEAM_ID</string>
	<key>signingStyle</key>
	<string>automatic</string>
	<key>manageAppVersionAndBuildNumber</key>
	<false/>
</dict>
</plist>
```

Then run:

```sh
npm run ios:release
```

- The command builds the site, makes an archive with no signature and then signs it for the App Store. The result is `ios/App/build/export/App.ipa`. The script is `tools/ios-release.sh`.
- The archive has no signature because a team with no registered device cannot get a development profile. The signature for the App Store does not need a device.
- Xcode must be signed in to the Apple developer account (Xcode, Settings, Accounts). The first time, Xcode registers the identifier of the app with Apple and makes the profile.
- Before each new upload, increase `CURRENT_PROJECT_VERSION` in the Xcode project.
- To send a build to App Store Connect, first make the app there with the same identifier. You can do this only on the App Store Connect website. Then run `npm run ios:upload`. It does the same steps as `npm run ios:release`, and it sends the build in place of the file.
- After the upload, the build shows in TestFlight when Apple has processed it.

## App Store pictures and texts

The folder `store/` has what the App Store page needs.

- `store/listing.md` has the name, the subtitle, the description and the other texts, in English and in German. The App Store has no Albanian language.
- `store/screenshots/<language>/<device>/` has six pictures for each language and each device. Git does not keep this folder, because the pictures are large. Make them with:

```sh
npm run dev
npm run store:pictures
```

- The first command runs the game, and the second command makes the pictures. Run them in two terminals.
- The script is `tools/store-pictures.py`. It opens the game in Google Chrome with no window (`tools/chrome-shots.mjs`) and takes a capture of the map and of five games. Then it puts each capture on a white card, in front of a 3D scene, with a title. It needs Google Chrome and ImageMagick.
- The scenes and the titles are in `store/art/`. They are AI pictures (Nano Banana 3, through Higgsfield). Each scene was made with the animals of the game as the reference, and each title with a game name picture as the reference.
  - `store/art/scenes/<device>-<number>-<scene>.jpg` is the scene behind the card. iPhone and iPad have different scenes, because the card is in a different place. The iPhone Duo pictures use the iPad scenes.
  - `store/art/titles/<language>-<number>.webp` is the title, as 3D letters with a transparent background. A file with `-wide` in the name is the same title on fewer lines, for iPad and for iPhone Duo.
- The capture on the card is the real game. Do not put a drawn game screen in its place: Apple asks that the pictures show the app.
- The pictures have the sizes that App Store Connect asks for: 2868 x 1320 for iPhone, 2752 x 2064 for iPad and 2853 x 2007 for iPhone Duo (the open screen). The folder `iphone-medium` has the iPhone pictures again at 2622 x 1206, for the iPhone place in App Store Connect that asks for this size.
- The script keeps a capture that is already in `store/work/raw/`. Delete that folder to take all the captures again.
- The small line under each title is in `SUBLINES` in the script. Do not write "free" or a price in a picture: Apple can refuse it. The description in `store/listing.md` can say it.

The App Store asks for a public page for help and for privacy. This page is at https://jusaprint.github.io/dabadaba/.

- `store/site/index.html` is the help page. It has the contact address and a link to the privacy page.
- The privacy page is `public/privacy.html`, the same file that the game has.
- To publish the two pages again after a change:

```sh
npm run store:site
```

- The script is `tools/store-site.sh`. It puts the two pages and the name picture in `store/work/site/` and pushes them to the GitHub repository `jusaprint/dabadaba`. GitHub Pages serves that repository. The address of another repository can be the first argument.

## Languages

The game has three languages: Albanian (`sq`), English (`en`) and German (`de`).

- When the game opens for the first time, it shows the name of the game and three buttons with a flag: English, Deutsch and Shqip. The game starts after the parent chooses one. The code is in `src/start.js` and `src/kit/languageChoice.js`.
- The parent can change the language in the settings. The game then starts again.
- The game keeps the language in the local storage of the browser, with the other settings.
- All the text of one language is in one file: `src/languages/sq.js`, `src/languages/en.js` and `src/languages/de.js`. The three files have the same names in them.
- `src/kit/language.js` reads the chosen language one time, when the game loads. `src/strings.js` and the files in `src/words/` take their text from it and add the parts that are the same in each language (the ids, the emoji and the keys of the voice).
- The letters game uses the first letter of the word in the chosen language. For example, the cow is L (Lopa) in Albanian, C (Cow) in English and K (Kuh) in German. So each language has its own letters and its own wrong letters.
- German words have an article where a child learns it with the word, for example "Die Kuh!".

Each language has four things that are not text in the code:

| What | Where |
| --- | --- |
| The recorded voice | `public/audio/<language>/` |
| The names of the games as pictures | `public/ui/logos/<language>/` |
| The privacy page | one part of `public/privacy.html` |
| The flag on the language button | `public/ui/flags/<language>.svg` |

The three flags are from the flag-icons project (https://github.com/lipis/flag-icons, MIT licence): the flag of the United Kingdom for English, of Germany for German and of Albania for Albanian.

To add a language:

1. Copy `src/languages/en.js` to a new file and translate each text. Keep the names and the ids.
2. Add the file to `languages` in `src/kit/language.js`. Add the code and the name of the language to `languageChoices` in `src/kit/languageChoice.js`, and put a flag in `public/ui/flags/`. The order in `languageChoices` is the order of the buttons.
3. Record the phrases (see "Recorded voice") and make the 12 name pictures.
4. Add the language to `CFBundleLocalizations` in `ios/App/App/Info.plist`.

## Recorded voice

Each phrase is an MP3 file in `public/audio/<language>/`. The file `manifest.json` in the same folder lists the keys of all the phrases that have a file.

| Language | Files | Voice |
| --- | --- | --- |
| Albanian | 319 | a copy of the voice of a person who speaks Albanian; Sistemi diellor: Kore, a voice of Google's Gemini TTS (see below) |
| English | 242 | "Bella", a voice of ElevenLabs |
| German | 241 | "Rika Sturm", a voice from the ElevenLabs voice library |

The number of files is different because the letters game has other letters in each language.

Note: all the voices are AI voices (ElevenLabs, model Eleven v4). Eleven v4 does not know Albanian: a voice that was made from English speech reads the Albanian letters wrong (for example "q" as "k"). So the Albanian voice is a copy of the voice of a person who speaks Albanian. A person who speaks the language must listen to the files. If a phrase sounds wrong, replace its file.

Note: a speech-to-text model checked each file against its text. Nobody has listened to all the English and German files.

Note: the phrases of Sistemi diellor (keys that start with `solar-`) have files in Albanian only. In English and in German the browser reads them until they have files.

### The voice of Sistemi diellor

The Albanian phrases of Sistemi diellor were made with Gemini TTS of Google (the model `gemini-2.5-pro-tts`, the voice Kore), with this direction for the delivery:

> A warm, cheerful young woman speaks standard Albanian to a child of 3 years, like a kind kindergarten teacher: excited and smiling, clear, not too fast, with natural Albanian stress and short vowels.

Each file was cut to the words and brought to the loudness of the other files (-17 LUFS), as an MP3 at 44.1 kHz and 64 kb/s. The game does not call Google: the files are in `public/audio/sq/` like the other clips. The voice is not the voice of a real person.

`tools/voice-clips.mjs` records the phrases that have no file with a voice that runs on the Mac, [local-voice](https://github.com/sadrishehu/local-voice) (`node tools/voice-clips.mjs sq --list` shows them), and adds them to the manifest. `tools/spoken.sq.json` gives the text that is said where it differs from the caption, for both ways of recording: a name from another language as it is said ("Habëll" for Hubble), and letters by their Albanian names ("gë, pë, së" for GPS).

To change a phrase or to add one:

1. Find the key of the phrase. The phrases are in the file of the language in `src/languages/`. `src/strings.js` and the files in `src/words/` give each phrase its key. For example, the key `find-animal-cow` is for "Ku është lopa?".
2. Record the phrase as an MP3 file.
3. Save the file as `public/audio/<language>/<key>.mp3`, for example `public/audio/sq/find-animal-cow.mp3`.
4. Make sure that the key is in the `clips` list in `public/audio/<language>/manifest.json`.

The game plays a clip only if its key is in the manifest. A phrase with no clip stays silent, unless the browser has a voice for the language.

Two groups of files do not say the same words as the caption:

- `animal-<id>` says only the name of the animal, because the sound of the animal plays at the same time.
- `level-2` to `level-6` say a cheer before the level, for example "Bravo, ia dole! Niveli dy!".

Note: the clip player passed a test in desktop Chrome. It has no test on a real phone yet.
