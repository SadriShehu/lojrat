"""Make the App Store pictures: a real capture of the game on a card, in front of a 3D scene, with a title.

usage: python3 tools/store-pictures.py
The game must run at http://localhost:5173 (npm run dev). The script needs Google Chrome and ImageMagick.
The pictures go to store/screenshots/<language>/<device>/. A capture that is already in store/work/raw is kept.
"""
import html
import json
import pathlib
import subprocess

GAME = pathlib.Path(__file__).resolve().parent.parent
STORE = GAME / 'store'
ART = STORE / 'art'
WORK = STORE / 'work'
GAME_ADDRESS = 'http://localhost:5173/'
COLLECTED_ANIMALS = ['cow', 'dog', 'cat', 'sheep', 'duck', 'rabbit', 'horse', 'pig', 'chick', 'hen', 'goat']
GAME_IS_READY = (
    "document.querySelector('#welcome')?.classList.contains('welcome-over')"
    " && document.querySelectorAll('#gallery-cards button').length > 0"
)
PAGE_IS_READY = "[...document.images].every((picture) => picture.complete && picture.naturalWidth > 0) && document.fonts.status === 'loaded'"
JPEG_QUALITY = '92'
SMALLER_COPIES = {'iphone': {'iphone-medium': '2622x1206!'}}

DEVICES = {
    'iphone': {'width': 2868, 'height': 1320, 'screen': (956, 440), 'scale': 3, 'safe': {'left': 62, 'right': 62, 'bottom': 21}, 'art': 'iphone', 'card': 'beside'},
    'ipad': {'width': 2752, 'height': 2064, 'screen': (1376, 1032), 'scale': 2, 'safe': {'bottom': 20}, 'art': 'ipad', 'card': 'below'},
    'duo': {'width': 2853, 'height': 2007, 'screen': (951, 669), 'scale': 3, 'safe': {'bottom': 21}, 'art': 'ipad', 'card': 'below'},
}

SCENES = ['map', 'farm', 'balloons', 'letters', 'memory', 'collection']
SHOT_WITH_BADGES = 6

SUBLINES = {
    'en': [
        '10 games for little ones',
        '16 animals and their sounds',
        'Balloons and a shape train',
        'First letters, counting to 10',
        'Gentle levels, no timer',
        'To learn and to have fun',
    ],
    'de': [
        '10 Spiele für die Kleinsten',
        '16 Tiere und ihre Laute',
        'Luftballons und ein Formenzug',
        'Erste Buchstaben, zählen bis 10',
        'Sanfte Stufen, ohne Zeitdruck',
        'Lernen mit Freude',
    ],
    'sq': [
        '10 lojëra për më të vegjlit',
        '16 kafshë dhe zërat e tyre',
        'Tullumbace dhe treni i formave',
        'Shkronja e parë, numërim deri në 10',
        'Nivele të buta, pa kohëmatës',
        'Për të mësuar dhe për t’u kënaqur',
    ],
}

BADGES = {
    'en': ['No ads', 'No purchases', 'No data collected'],
    'de': ['Keine Werbung', 'Keine Käufe', 'Keine Datensammlung'],
    'sq': ['Pa reklama', 'Pa blerje', 'Pa mbledhje të dhënash'],
}

STYLE = '''
* { box-sizing: border-box; }
html, body { margin: 0; }
body {
  position: relative;
  width: var(--width);
  height: var(--height);
  overflow: hidden;
  font-family: 'Arial Rounded MT Bold', 'Arial Rounded MT', sans-serif;
  color: #2c3a63;
}
.scene { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center bottom; }
.words { position: absolute; display: flex; flex-direction: column; align-items: flex-start; gap: calc(var(--unit) * 2.4); }
.title { display: block; object-fit: contain; object-position: left top; filter: drop-shadow(0 calc(var(--unit) * 0.9) calc(var(--unit) * 1.2) rgba(20, 40, 90, 0.3)); }
.sub {
  padding: calc(var(--unit) * 1.5) calc(var(--unit) * 3.2);
  border-radius: 999px;
  background: #ffffff;
  font-size: var(--subline);
  white-space: nowrap;
  box-shadow: 0 calc(var(--unit) * 0.7) 0 rgba(20, 40, 90, 0.18);
}
.badges { position: absolute; display: flex; justify-content: center; gap: calc(var(--unit) * 1.6); }
.badge {
  display: flex;
  align-items: center;
  gap: calc(var(--unit) * 1.2);
  padding: calc(var(--unit) * 1.2) calc(var(--unit) * 2.6) calc(var(--unit) * 1.2) calc(var(--unit) * 1.6);
  border-radius: 999px;
  background: #2c3a63;
  color: #ffffff;
  font-size: calc(var(--subline) * 0.82);
  white-space: nowrap;
  box-shadow: 0 calc(var(--unit) * 0.6) 0 rgba(10, 20, 50, 0.25);
}
.badge::before {
  content: '✓';
  display: grid;
  place-items: center;
  width: 1.5em;
  height: 1.5em;
  border-radius: 50%;
  background: #5cd27a;
  font-size: 0.8em;
}
.device {
  position: absolute;
  padding: var(--bezel);
  border-radius: var(--corner);
  background: #ffffff;
  box-shadow: 0 calc(var(--unit) * 3) calc(var(--unit) * 6) rgba(20, 40, 90, 0.4);
  transform: rotate(var(--tilt));
}
.device img { display: block; width: 100%; border-radius: calc(var(--corner) - var(--bezel)); }
.centred { align-items: center; }
.centred .title { object-position: center top; }
'''


def address(path):
    return pathlib.Path(path).resolve().as_uri()


def title_picture(language, shot_number, card_place):
    wide = ART / 'titles' / f'{language}-{shot_number}-wide.webp'
    if card_place == 'below' and wide.exists():
        return wide
    return ART / 'titles' / f'{language}-{shot_number}.webp'


def page(language, device_name, index):
    device = DEVICES[device_name]
    width, height = device['width'], device['height']
    screen_width, screen_height = device['screen']
    shot_number = index + 1
    scene_name = SCENES[index]
    subline = SUBLINES[language][index]
    badges = BADGES[language] if shot_number == SHOT_WITH_BADGES else []
    art_name = device['art']
    scene = address(ART / 'scenes' / f'{art_name}-{shot_number}-{scene_name}.jpg')
    title = address(title_picture(language, shot_number, device['card']))
    capture = address(WORK / 'raw' / language / device_name / f'{scene_name}.png')
    if device['card'] == 'beside':
        unit = height / 100
        frame_width = 0.545 * width
        bezel = frame_width * 0.014
        frame_height = (frame_width - 2 * bezel) * screen_height / screen_width + 2 * bezel
        frame_left = width - frame_width - 0.022 * width
        frame_top = (height - frame_height) / 2 - (0.03 * height if badges else 0)
        corner = frame_width * 0.05
        tilt = '-2deg'
        text_width = 0.34 * width
        subline_size = min(height * 0.046, (text_width - 7 * unit) / (len(subline) * 0.56))
        words_class = 'words'
        words_style = f'left:{0.035 * width}px; top:{0.045 * height}px; width:{text_width}px'
        title_style = f'max-width:{0.33 * width}px; max-height:{(0.31 if badges else 0.28) * height}px'
        badges_style = f'left:{frame_left}px; width:{frame_width}px; top:{frame_top + frame_height + 0.04 * height}px'
    else:
        unit = height / 130
        frame_width = 0.54 * width
        bezel = frame_width * 0.014
        frame_height = (frame_width - 2 * bezel) * screen_height / screen_width + 2 * bezel
        frame_left = (width - frame_width) / 2
        frame_top = height - frame_height - 0.03 * height
        corner = frame_width * 0.04
        tilt = '0deg'
        text_width = 0.9 * width
        subline_size = min(height * 0.03, (text_width - 7 * unit) / (len(subline) * 0.56))
        words_class = 'words centred'
        words_style = f'left:{0.05 * width}px; top:{0.03 * height}px; width:{text_width}px'
        title_style = f'max-width:{0.66 * width}px; max-height:{(0.2 if badges else 0.26) * height}px'
        badges_style = f'left:0; width:{width}px; top:{frame_top - 0.062 * height}px'
    badge_row = ''
    if badges:
        badge_row = f'<div class="badges" style="{badges_style}">' + ''.join(f'<div class="badge">{html.escape(badge)}</div>' for badge in badges) + '</div>'
    return f'''<!doctype html>
<html lang="{language}">
<meta charset="utf-8">
<style>
:root {{ --width:{width}px; --height:{height}px; --unit:{unit}px; --subline:{subline_size}px; --bezel:{bezel}px; --corner:{corner}px; --tilt:{tilt}; }}
{STYLE}
</style>
<body>
<img class="scene" src="{scene}">
<div class="{words_class}" style="{words_style}"><img class="title" src="{title}" style="{title_style}"><div class="sub">{html.escape(subline)}</div></div>
<div class="device" style="left:{frame_left}px; top:{frame_top}px; width:{frame_width}px"><img src="{capture}"></div>
{badge_row}
</body>
</html>
'''


def capture_job(language, device_name, scene):
    device = DEVICES[device_name]
    screen_width, screen_height = device['screen']
    safe_area = ' '.join(f"root.style.setProperty('--safe-{side}', '{size}px');" for side, size in device['safe'].items())
    steps = [
        {'until': GAME_IS_READY},
        {'run': f"const root = document.documentElement; {safe_area} window.dispatchEvent(new Event('resize')); true"},
        {'wait': 1.0},
    ]
    if scene != 'map':
        steps.append({'run': f"document.querySelector('[data-game={scene}]').click(); true"})
    steps.append({'wait': 2.5 if scene == 'map' else 4.5})
    return {
        'url': GAME_ADDRESS, 'width': screen_width, 'height': screen_height, 'scale': device['scale'],
        'file': str(WORK / 'raw' / language / device_name / f'{scene}.png'),
        'storage': {
            'daba-daba-settings': {'musicIsOn': False, 'language': language},
            'daba-daba-collection': COLLECTED_ANIMALS,
        },
        'steps': steps,
    }


def run_jobs(name, jobs):
    if not jobs:
        return
    job_file = WORK / f'{name}.json'
    job_file.write_text(json.dumps(jobs, indent=1))
    subprocess.run(['node', str(GAME / 'tools/chrome-shots.mjs'), str(job_file)], check=True)


def main():
    WORK.mkdir(parents=True, exist_ok=True)
    captures = [
        capture_job(language, device_name, scene)
        for language in SUBLINES for device_name in DEVICES for scene in SCENES
    ]
    run_jobs('capture-jobs', [job for job in captures if not pathlib.Path(job['file']).exists()])
    pages = []
    for language in SUBLINES:
        for device_name, device in DEVICES.items():
            for index, scene in enumerate(SCENES):
                name = f'{index + 1}-{scene}'
                source = WORK / 'frames' / language / device_name / f'{name}.html'
                source.parent.mkdir(parents=True, exist_ok=True)
                source.write_text(page(language, device_name, index))
                pages.append({
                    'url': source.as_uri(), 'width': device['width'], 'height': device['height'], 'scale': 1,
                    'file': str(WORK / 'png' / language / device_name / f'{name}.png'),
                    'steps': [{'until': PAGE_IS_READY}, {'wait': 0.4}],
                })
    run_jobs('page-jobs', pages)
    for job in pages:
        drawn = pathlib.Path(job['file'])
        target = STORE / 'screenshots' / drawn.parent.parent.name / drawn.parent.name / f'{drawn.stem}.jpg'
        target.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(['magick', str(drawn), '-background', 'white', '-alpha', 'remove', '-quality', JPEG_QUALITY, str(target)], check=True)
        for folder, size in SMALLER_COPIES.get(drawn.parent.name, {}).items():
            smaller = target.parent.parent / folder / target.name
            smaller.parent.mkdir(parents=True, exist_ok=True)
            subprocess.run(['magick', str(target), '-resize', size, '-quality', JPEG_QUALITY, str(smaller)], check=True)
    print(len(pages), 'pictures in', STORE / 'screenshots')


main()
