export const snapshots = [
  {
    "catalog": {
      "schemaVersion": "1.0.0",
      "id": "io.github.gl0wa.official",
      "name": "FlipperCast Official",
      "publisher": "gl0wa",
      "source": "https://github.com/gl0wa/flippercast-catalog",
      "releases": [
        {
          "schemaVersion": "1.0.0",
          "manifest": {
            "schemaVersion": "1.0.0",
            "id": "io.github.gl0wa.controller",
            "version": "1.0.0",
            "name": "Controller Hub",
            "description": "Connect two players, check player slots and see live button and axis input.",
            "author": "gl0wa",
            "source": "https://github.com/gl0wa/flippercast-apps",
            "license": "MIT",
            "category": "tools",
            "artwork": {
              "glyph": "PAD",
              "color": "#8A450B"
            },
            "entry": "main",
            "runtime": "^1.0.0",
            "sdk": "^1.0.0",
            "boards": [
              "any"
            ],
            "modes": [
              "local",
              "hybrid"
            ],
            "permissions": [
              "controller.input"
            ]
          },
          "path": "controller.fcp.json",
          "size": 740,
          "sha256": "517820e884f5f16695d310cef8a7f32dd62b6a79b830d3793434763e84582e72"
        },
        {
          "schemaVersion": "1.0.0",
          "manifest": {
            "schemaVersion": "1.0.0",
            "id": "io.github.gl0wa.player",
            "version": "1.0.0",
            "name": "SD MP3 Player",
            "description": "Browse MP3s on your Flipper microSD card and control local playback on the TV.",
            "author": "gl0wa",
            "source": "https://github.com/gl0wa/flippercast-apps",
            "license": "MIT",
            "category": "media",
            "artwork": {
              "glyph": "MP3",
              "color": "#923654"
            },
            "entry": "main",
            "runtime": "^1.0.0",
            "sdk": "^1.0.0",
            "boards": [
              "any"
            ],
            "modes": [
              "local",
              "hybrid"
            ],
            "permissions": [
              "player.sd"
            ]
          },
          "path": "player.fcp.json",
          "size": 709,
          "sha256": "ed53e70fdad1b058dc36892dedfc590fc58f24a2dd1d060c98690afaba9c78ad"
        },
        {
          "schemaVersion": "1.0.0",
          "manifest": {
            "schemaVersion": "1.0.0",
            "id": "io.github.gl0wa.signal",
            "version": "1.0.0",
            "name": "Signal Viewer",
            "description": "See sampled 2.4 GHz Wi-Fi channel use and recent signal strength. This is not a calibrated spectrum analyser.",
            "author": "gl0wa",
            "source": "https://github.com/gl0wa/flippercast-apps",
            "license": "MIT",
            "category": "tools",
            "artwork": {
              "glyph": "WIFI",
              "color": "#03665B"
            },
            "entry": "main",
            "runtime": "^1.0.0",
            "sdk": "^1.0.0",
            "boards": [
              "any"
            ],
            "modes": [
              "local",
              "hybrid"
            ],
            "permissions": [
              "signal.wifi"
            ]
          },
          "path": "signal.fcp.json",
          "size": 778,
          "sha256": "b86d871a01e56f4f06e92d7dca15eaf686380ffc22060361a1aef61aced8c2d8"
        },
        {
          "schemaVersion": "1.0.0",
          "manifest": {
            "schemaVersion": "1.0.0",
            "id": "io.github.gl0wa.subghz",
            "version": "1.0.0",
            "name": "Sub-GHz Monitor",
            "description": "See receive-only signal strength and recent history on supported Flipper bands. No payloads or transmission.",
            "author": "gl0wa",
            "source": "https://github.com/gl0wa/flippercast-apps",
            "license": "MIT",
            "category": "tools",
            "artwork": {
              "glyph": "RSSI",
              "color": "#504395"
            },
            "entry": "main",
            "runtime": "^1.0.0",
            "sdk": "^1.0.0",
            "boards": [
              "any"
            ],
            "modes": [
              "local",
              "hybrid"
            ],
            "permissions": [
              "signal.subghz"
            ]
          },
          "path": "subghz.fcp.json",
          "size": 783,
          "sha256": "2dd9a8985e3b62eccdab7cbac62135b05d5647869b6801d972640fa349aa2e6e"
        }
      ]
    },
    "files": {
      "517820e884f5f16695d310cef8a7f32dd62b6a79b830d3793434763e84582e72": "{\n  \"schemaVersion\": \"1.0.0\",\n  \"manifest\": {\n    \"schemaVersion\": \"1.0.0\",\n    \"id\": \"io.github.gl0wa.controller\",\n    \"version\": \"1.0.0\",\n    \"name\": \"Controller Hub\",\n    \"description\": \"Connect two players, check player slots and see live button and axis input.\",\n    \"author\": \"gl0wa\",\n    \"source\": \"https://github.com/gl0wa/flippercast-apps\",\n    \"license\": \"MIT\",\n    \"category\": \"tools\",\n    \"artwork\": {\n      \"glyph\": \"PAD\",\n      \"color\": \"#8A450B\"\n    },\n    \"entry\": \"main\",\n    \"runtime\": \"^1.0.0\",\n    \"sdk\": \"^1.0.0\",\n    \"boards\": [\n      \"any\"\n    ],\n    \"modes\": [\n      \"local\",\n      \"hybrid\"\n    ],\n    \"permissions\": [\n      \"controller.input\"\n    ]\n  },\n  \"main\": {\n    \"type\": \"controller\",\n    \"players\": 2\n  }\n}\n",
      "ed53e70fdad1b058dc36892dedfc590fc58f24a2dd1d060c98690afaba9c78ad": "{\n  \"schemaVersion\": \"1.0.0\",\n  \"manifest\": {\n    \"schemaVersion\": \"1.0.0\",\n    \"id\": \"io.github.gl0wa.player\",\n    \"version\": \"1.0.0\",\n    \"name\": \"SD MP3 Player\",\n    \"description\": \"Browse MP3s on your Flipper microSD card and control local playback on the TV.\",\n    \"author\": \"gl0wa\",\n    \"source\": \"https://github.com/gl0wa/flippercast-apps\",\n    \"license\": \"MIT\",\n    \"category\": \"media\",\n    \"artwork\": {\n      \"glyph\": \"MP3\",\n      \"color\": \"#923654\"\n    },\n    \"entry\": \"main\",\n    \"runtime\": \"^1.0.0\",\n    \"sdk\": \"^1.0.0\",\n    \"boards\": [\n      \"any\"\n    ],\n    \"modes\": [\n      \"local\",\n      \"hybrid\"\n    ],\n    \"permissions\": [\n      \"player.sd\"\n    ]\n  },\n  \"main\": {\n    \"type\": \"player\"\n  }\n}\n",
      "b86d871a01e56f4f06e92d7dca15eaf686380ffc22060361a1aef61aced8c2d8": "{\n  \"schemaVersion\": \"1.0.0\",\n  \"manifest\": {\n    \"schemaVersion\": \"1.0.0\",\n    \"id\": \"io.github.gl0wa.signal\",\n    \"version\": \"1.0.0\",\n    \"name\": \"Signal Viewer\",\n    \"description\": \"See sampled 2.4 GHz Wi-Fi channel use and recent signal strength. This is not a calibrated spectrum analyser.\",\n    \"author\": \"gl0wa\",\n    \"source\": \"https://github.com/gl0wa/flippercast-apps\",\n    \"license\": \"MIT\",\n    \"category\": \"tools\",\n    \"artwork\": {\n      \"glyph\": \"WIFI\",\n      \"color\": \"#03665B\"\n    },\n    \"entry\": \"main\",\n    \"runtime\": \"^1.0.0\",\n    \"sdk\": \"^1.0.0\",\n    \"boards\": [\n      \"any\"\n    ],\n    \"modes\": [\n      \"local\",\n      \"hybrid\"\n    ],\n    \"permissions\": [\n      \"signal.wifi\"\n    ]\n  },\n  \"main\": {\n    \"type\": \"signal\",\n    \"bands\": [\n      \"wifi\"\n    ]\n  }\n}\n",
      "2dd9a8985e3b62eccdab7cbac62135b05d5647869b6801d972640fa349aa2e6e": "{\n  \"schemaVersion\": \"1.0.0\",\n  \"manifest\": {\n    \"schemaVersion\": \"1.0.0\",\n    \"id\": \"io.github.gl0wa.subghz\",\n    \"version\": \"1.0.0\",\n    \"name\": \"Sub-GHz Monitor\",\n    \"description\": \"See receive-only signal strength and recent history on supported Flipper bands. No payloads or transmission.\",\n    \"author\": \"gl0wa\",\n    \"source\": \"https://github.com/gl0wa/flippercast-apps\",\n    \"license\": \"MIT\",\n    \"category\": \"tools\",\n    \"artwork\": {\n      \"glyph\": \"RSSI\",\n      \"color\": \"#504395\"\n    },\n    \"entry\": \"main\",\n    \"runtime\": \"^1.0.0\",\n    \"sdk\": \"^1.0.0\",\n    \"boards\": [\n      \"any\"\n    ],\n    \"modes\": [\n      \"local\",\n      \"hybrid\"\n    ],\n    \"permissions\": [\n      \"signal.subghz\"\n    ]\n  },\n  \"main\": {\n    \"type\": \"signal\",\n    \"bands\": [\n      \"subghz\"\n    ]\n  }\n}\n"
    }
  },
  {
    "catalog": {
      "schemaVersion": "1.0.0",
      "id": "io.github.gl0wa.dice.catalog",
      "name": "Dice Roller Catalogue",
      "publisher": "gl0wa",
      "source": "https://github.com/gl0wa/flippercast-dice",
      "releases": [
        {
          "schemaVersion": "1.0.0",
          "manifest": {
            "schemaVersion": "1.0.0",
            "id": "io.github.gl0wa.dice",
            "version": "1.0.0",
            "name": "Dice Roller",
            "description": "Press OK to roll one six-sided die. Press again to reroll.",
            "author": "gl0wa",
            "source": "https://github.com/gl0wa/flippercast-dice",
            "license": "MIT",
            "category": "games",
            "artwork": {
              "glyph": "D6",
              "color": "#B73C22"
            },
            "entry": "main",
            "runtime": "^1.0.0",
            "sdk": "^1.0.0",
            "boards": [
              "any"
            ],
            "modes": [
              "local",
              "hybrid"
            ],
            "permissions": []
          },
          "path": "dice.fcp.json",
          "size": 732,
          "sha256": "ffc5ce71106a20705468ad908b8b147f67aa3544c3c5b4f1350091d90acd2ed6"
        }
      ]
    },
    "files": {
      "ffc5ce71106a20705468ad908b8b147f67aa3544c3c5b4f1350091d90acd2ed6": "{\n  \"schemaVersion\": \"1.0.0\",\n  \"manifest\": {\n    \"schemaVersion\": \"1.0.0\",\n    \"id\": \"io.github.gl0wa.dice\",\n    \"version\": \"1.0.0\",\n    \"name\": \"Dice Roller\",\n    \"description\": \"Press OK to roll one six-sided die. Press again to reroll.\",\n    \"author\": \"gl0wa\",\n    \"source\": \"https://github.com/gl0wa/flippercast-dice\",\n    \"license\": \"MIT\",\n    \"category\": \"games\",\n    \"artwork\": {\n      \"glyph\": \"D6\",\n      \"color\": \"#B73C22\"\n    },\n    \"entry\": \"main\",\n    \"runtime\": \"^1.0.0\",\n    \"sdk\": \"^1.0.0\",\n    \"boards\": [\"any\"],\n    \"modes\": [\"local\", \"hybrid\"],\n    \"permissions\": []\n  },\n  \"main\": {\n    \"type\": \"action\",\n    \"label\": \"Roll\",\n    \"action\": {\n      \"type\": \"roll\",\n      \"sides\": 6,\n      \"count\": 1\n    }\n  }\n}\n"
    }
  }
];
export const exampleHost = {
  "schemaVersion": "1.0.0",
  "runtime": "1.1.0",
  "sdk": "1.1.0",
  "board": "esp32-s2",
  "mode": "local",
  "permissions": [
    "signal.wifi",
    "player.sd",
    "controller.input"
  ]
};
