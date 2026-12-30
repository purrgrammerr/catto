(function (global) {
  'use strict';

  global.Catto = global.Catto || {};

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var MAP_W = 1000;
  var MAP_H = 500;
  var VIEWBOX_WORLD = '0 0 1000 500';
  var VIEWBOX_EUROPE = '435 58 185 115';

  var flagDataUrlCache = {};

  // Exact Equirectangular projection: lon [-180..180] -> [0..1000], lat [90..-90] -> [0..500]
  function project(lon, lat) {
    return [
      Math.round(((lon + 180) / 360) * MAP_W * 10) / 10,
      Math.round(((90 - lat) / 180) * MAP_H * 10) / 10
    ];
  }

  function ringToPath(ring) {
    var parts = [];
    for (var i = 0; i < ring.length; i++) {
      var pt = project(ring[i][0], ring[i][1]);
      parts.push((i === 0 ? 'M' : 'L') + pt[0] + ',' + pt[1]);
    }
    parts.push('Z');
    return parts.join(' ');
  }

  function ringsToPath(rings) {
    var parts = [];
    for (var i = 0; i < rings.length; i++) {
      parts.push(ringToPath(rings[i]));
    }
    return parts.join(' ');
  }

  // Neutral non-playable base continents so the global blank-map silhouette is 100% cohesive
  var BASE_LANDMASSES = [
    // North America & Central America
    [
      [-166, 65], [-163, 70], [-156, 71], [-141, 70], [-130, 70], [-115, 69],
      [-95, 69], [-82, 66], [-80, 63], [-90, 62], [-95, 58], [-88, 55],
      [-80, 52], [-78, 56], [-77, 62], [-68, 61], [-64, 59], [-56, 52],
      [-60, 46], [-66, 44], [-70, 42], [-74, 40], [-76, 35], [-81, 31],
      [-80, 25], [-82, 25], [-83, 29], [-89, 30], [-97, 26], [-97, 19],
      [-91, 18], [-87, 21], [-88, 16], [-83, 15], [-83, 10], [-78, 8],
      [-80, 8], [-85, 10], [-92, 14], [-100, 17], [-105, 20], [-108, 24],
      [-112, 28], [-114, 31], [-112, 27], [-110, 23], [-111, 23], [-114, 27],
      [-117, 32], [-121, 35], [-123, 38], [-124, 42], [-124, 48], [-130, 54],
      [-138, 59], [-148, 60], [-154, 57], [-162, 55], [-165, 59], [-162, 63]
    ],
    // Greenland
    [
      [-44, 60], [-52, 65], [-54, 72], [-68, 77], [-60, 82], [-35, 83],
      [-18, 81], [-20, 74], [-25, 68], [-37, 65]
    ],
    // Baffin Island
    [
      [-80, 72], [-72, 72], [-64, 67], [-66, 63], [-75, 65], [-82, 69]
    ],
    // Hispaniola
    [
      [-74, 19], [-71, 20], [-68, 18.5], [-71, 18], [-74, 18.5]
    ],
    // South America
    [
      [-78, 8], [-75, 11], [-70, 12], [-62, 10], [-51, 2], [-49, 0],
      [-41, -3], [-35, -6], [-35, -9], [-39, -15], [-41, -22], [-48, -26],
      [-53, -34], [-58, -38], [-65, -42], [-67, -50], [-67, -55], [-72, -54],
      [-75, -48], [-73, -40], [-71, -30], [-70, -18], [-76, -14], [-81, -5],
      [-79, 1]
    ],
    // Eurasia (Russia, Siberia, Central Asia, Middle East, Baltics, Balkans)
    [
      [-6, 36], [-9, 37], [-9, 43], [-2, 43], [-5, 48], [2, 51],
      [5, 53], [8, 54], [8, 57], [10, 57], [11, 55], [14, 54],
      [19, 55], [21, 57], [24, 59], [28, 60], [21, 61], [21, 64],
      [25, 66], [20, 63], [18, 60], [16, 56], [13, 56], [11, 59],
      [5, 59], [5, 62], [10, 64], [15, 68], [20, 70], [28, 71],
      [37, 69], [42, 66], [45, 68], [60, 70], [72, 72], [88, 74],
      [105, 77], [125, 73], [145, 71], [170, 69], [178, 66], [170, 62],
      [162, 56], [157, 51], [156, 57], [145, 59], [138, 54], [141, 50],
      [135, 44], [131, 42], [129, 35], [126, 35], [126, 39], [122, 40],
      [119, 38], [122, 37], [120, 34], [122, 30], [120, 25], [114, 22],
      [108, 21], [109, 13], [105, 9], [100, 13], [103, 1], [100, 5],
      [98, 16], [92, 21], [88, 22], [80, 13], [77, 8], [73, 16],
      [72, 22], [68, 23], [62, 25], [56, 26], [50, 29], [55, 24],
      [60, 22], [52, 16], [44, 12], [39, 21], [34, 29], [32, 31],
      [35, 33], [36, 37], [27, 37], [26, 40], [31, 41], [41, 41],
      [38, 45], [33, 45], [30, 46], [28, 42], [26, 40], [23, 37],
      [20, 40], [16, 44], [13, 46], [13, 44], [16, 41], [18, 40],
      [16, 38], [13, 41], [9, 44], [5, 43], [3, 42], [0, 39], [-2, 37]
    ],
    // Africa
    [
      [32, 31], [34, 27], [38, 20], [43, 12], [51, 11], [49, 5],
      [41, -2], [40, -11], [35, -18], [33, -26], [28, -33], [18, -34],
      [15, -26], [12, -16], [12, -6], [9, 4], [2, 6], [-8, 5],
      [-16, 12], [-17, 15], [-16, 21], [-10, 30], [-6, 35], [0, 36],
      [10, 37], [12, 33], [20, 32], [25, 31]
    ],
    // Madagascar
    [
      [49, -12], [50, -16], [47, -25], [44, -25], [44, -18], [47, -14]
    ],
    // Sri Lanka
    [
      [80, 9.5], [81.8, 7.5], [80.5, 6], [79.7, 7.5]
    ],
    // Taiwan
    [
      [120.5, 22], [122, 25], [121, 25], [120, 23]
    ],
    // Papua New Guinea east
    [
      [141, -2.5], [150, -10], [146, -9], [141, -8.5]
    ]
  ];

  var ANTARCTICA = [
    [-180, -79], [-120, -74], [-70, -72], [-60, -64], [-55, -65],
    [-30, -75], [20, -70], [70, -68], [120, -67], [165, -72],
    [180, -79], [180, -90], [-180, -90]
  ];

  // All 50 individual playable country polygons (array of rings per country code, [lon, lat])
  var COUNTRY_SHAPES = {
    // --- Europe (25) ---
    PT: [[[-9.5, 37.0], [-9.5, 42.0], [-6.5, 42.0], [-7.2, 37.0]]],
    ES: [[[-6.5, 42.0], [-9.2, 43.5], [-1.8, 43.4], [3.2, 42.4], [0.8, 40.5], [-0.5, 38.0], [-2.0, 36.8], [-5.6, 36.0], [-7.4, 37.2], [-7.2, 37.0]]],
    FR: [[[-4.8, 48.4], [2.5, 51.0], [4.2, 50.0], [6.2, 49.5], [8.2, 49.0], [7.6, 47.6], [6.0, 46.2], [7.5, 43.8], [5.0, 43.3], [3.2, 42.4], [-1.8, 43.4], [-1.2, 46.2]]],
    BE: [[[2.5, 51.0], [3.4, 51.4], [5.8, 51.1], [6.2, 50.2], [5.8, 49.5], [4.2, 50.0]]],
    NL: [[[3.4, 51.4], [4.8, 53.0], [7.2, 53.2], [7.0, 51.9], [5.8, 51.1]]],
    DE: [[[7.2, 53.2], [8.6, 54.9], [9.8, 54.8], [14.2, 53.9], [14.8, 51.1], [12.1, 50.3], [13.8, 48.8], [12.9, 47.6], [9.6, 47.5], [7.6, 47.6], [8.2, 49.0], [6.2, 49.5], [6.2, 50.2], [5.8, 51.1], [7.0, 51.9]]],
    DK: [[[8.2, 55.0], [8.6, 57.1], [10.6, 57.7], [10.9, 56.0], [12.6, 56.0], [12.2, 54.8], [9.8, 54.8]]],
    CH: [[[6.0, 46.2], [7.6, 47.6], [9.6, 47.5], [10.5, 46.8], [10.1, 46.2], [9.0, 45.8], [7.0, 45.9]]],
    AT: [[[9.6, 47.5], [12.9, 47.6], [13.8, 48.8], [16.9, 48.6], [17.1, 47.8], [16.4, 46.9], [13.7, 46.5], [10.5, 46.8]]],
    IT: [
      [[6.7, 45.8], [7.0, 45.9], [9.0, 45.8], [10.5, 46.8], [13.7, 46.5], [13.8, 45.6], [12.5, 45.2], [12.6, 44.0], [15.0, 42.0], [18.4, 40.2], [17.0, 40.2], [16.6, 38.0], [15.6, 38.0], [15.8, 39.5], [13.8, 41.2], [11.5, 42.4], [10.0, 44.0], [7.5, 43.8]],
      [[12.5, 38.0], [15.6, 38.2], [15.1, 36.7], [12.4, 37.6]]
    ],
    CZ: [[[12.1, 50.3], [14.8, 51.1], [16.9, 50.2], [18.8, 49.5], [16.9, 48.6], [13.8, 48.8]]],
    SK: [[[16.9, 48.6], [18.8, 49.5], [22.5, 49.1], [22.1, 48.4], [19.5, 48.1], [17.1, 47.8]]],
    PL: [[[14.2, 53.9], [16.0, 54.5], [19.6, 54.5], [23.5, 54.3], [24.0, 51.2], [22.5, 49.1], [18.8, 49.5], [16.9, 50.2], [14.8, 51.1]]],
    HU: [[[16.4, 46.9], [17.1, 47.8], [19.5, 48.1], [22.1, 48.4], [22.8, 47.9], [21.2, 46.2], [18.8, 45.8], [16.4, 46.5]]],
    HR: [[[13.6, 45.5], [16.4, 46.5], [18.8, 45.8], [19.2, 45.2], [16.2, 44.8], [18.2, 42.6], [17.4, 42.9], [15.2, 44.1], [14.4, 45.2]]],
    RO: [[[21.2, 46.2], [22.8, 47.9], [26.7, 48.2], [28.2, 46.8], [29.6, 45.2], [28.6, 43.8], [22.7, 44.1], [20.3, 46.1]]],
    BG: [[[22.7, 44.1], [28.6, 43.8], [28.0, 42.0], [26.3, 41.7], [22.9, 41.4], [22.4, 42.8]]],
    GR: [
      [[19.4, 39.8], [21.0, 40.9], [23.0, 41.4], [26.3, 41.7], [25.5, 40.8], [23.8, 40.0], [24.0, 37.8], [22.5, 36.5], [21.2, 37.6], [20.0, 39.0]],
      [[23.5, 35.5], [26.3, 35.3], [26.2, 34.9], [23.6, 35.1]]
    ],
    UA: [[[22.5, 49.1], [24.0, 51.2], [27.0, 51.8], [32.8, 52.3], [38.5, 49.8], [40.2, 48.2], [38.0, 47.0], [34.0, 46.0], [36.4, 45.2], [33.5, 44.5], [30.5, 46.4], [29.6, 45.2], [28.2, 46.8], [26.7, 48.2], [22.8, 47.9], [22.1, 48.4]]],
    GB: [
      [[-5.6, 50.1], [-3.2, 51.4], [-4.8, 53.2], [-3.2, 54.8], [-5.5, 56.2], [-5.0, 58.6], [-1.8, 58.6], [-1.8, 57.0], [-1.0, 54.6], [1.7, 52.6], [1.3, 51.1], [-2.0, 50.6]],
      [[-8.1, 54.5], [-6.0, 55.2], [-5.5, 54.4], [-7.5, 54.1]]
    ],
    IE: [[[-10.2, 51.5], [-9.8, 54.3], [-8.1, 54.5], [-7.5, 54.1], [-6.1, 53.8], [-6.2, 52.2], [-8.5, 51.5]]],
    IS: [[[-24.2, 64.0], [-22.5, 66.2], [-15.2, 66.3], [-13.6, 64.8], [-18.0, 63.4], [-22.6, 63.9]]],
    NO: [[[5.0, 59.0], [5.0, 62.0], [9.5, 64.0], [14.0, 67.5], [19.5, 70.2], [28.5, 71.1], [31.0, 69.8], [25.0, 68.8], [19.5, 68.4], [14.2, 64.5], [12.0, 61.5], [11.2, 59.0], [8.0, 58.0]]],
    SE: [[[11.2, 59.0], [12.0, 61.5], [14.2, 64.5], [19.5, 68.4], [23.8, 68.5], [24.1, 65.8], [21.2, 63.8], [17.8, 60.5], [18.6, 59.2], [16.0, 56.2], [13.0, 55.4], [12.0, 57.6]]],
    FI: [[[21.0, 60.5], [21.4, 63.5], [24.1, 65.8], [23.8, 68.5], [28.5, 70.0], [29.8, 66.5], [30.8, 63.0], [27.8, 60.5], [23.0, 59.9]]],

    // --- Americas (9) ---
    CA: [[[-141.0, 69.5], [-125.0, 70.0], [-105.0, 69.0], [-83.0, 66.0], [-80.0, 62.0], [-93.0, 60.0], [-94.0, 57.0], [-80.0, 52.0], [-78.0, 57.0], [-66.0, 61.0], [-55.0, 52.0], [-60.0, 46.0], [-67.0, 45.0], [-75.0, 45.0], [-83.0, 42.0], [-95.0, 49.0], [-123.0, 49.0], [-130.0, 54.0], [-141.0, 60.0]]],
    US: [
      [[-124.5, 48.5], [-95.0, 49.0], [-83.0, 42.0], [-75.0, 45.0], [-67.0, 45.0], [-70.0, 42.0], [-75.0, 38.0], [-81.0, 31.0], [-80.0, 25.0], [-82.0, 25.0], [-83.0, 29.0], [-90.0, 29.5], [-97.0, 26.0], [-104.0, 29.0], [-111.0, 31.5], [-117.0, 32.5], [-122.0, 37.5], [-124.5, 42.0]],
      [[-166.0, 65.0], [-162.0, 70.5], [-156.0, 71.2], [-141.0, 69.5], [-141.0, 60.0], [-150.0, 60.0], [-161.0, 55.5], [-165.0, 60.0]]
    ],
    MX: [[[-117.0, 32.5], [-111.0, 31.5], [-104.0, 29.0], [-97.0, 26.0], [-97.0, 19.0], [-91.0, 18.5], [-87.0, 21.4], [-88.0, 18.0], [-92.2, 14.6], [-100.0, 16.8], [-105.5, 20.2], [-109.0, 25.0], [-114.0, 31.0], [-111.0, 23.0], [-114.5, 28.0]]],
    CU: [[[-85.0, 21.9], [-81.5, 23.2], [-75.0, 21.2], [-74.1, 20.2], [-78.2, 20.0], [-82.0, 21.8]]],
    CO: [[[-78.0, 8.5], [-75.0, 11.0], [-71.5, 12.0], [-67.0, 6.0], [-67.0, 1.0], [-70.0, -4.0], [-75.5, 0.0], [-79.0, 1.5], [-77.5, 5.0]]],
    PE: [[[-81.3, -4.5], [-75.5, 0.0], [-70.0, -4.0], [-70.5, -10.0], [-69.0, -17.5], [-71.0, -18.3], [-76.5, -14.0], [-81.3, -5.0]]],
    BR: [[[-70.0, -4.0], [-67.0, 1.0], [-61.0, 4.5], [-51.0, 2.0], [-49.0, 0.0], [-41.0, -3.0], [-35.0, -6.0], [-35.0, -9.5], [-39.0, -15.0], [-41.0, -22.5], [-48.5, -27.0], [-53.5, -33.5], [-58.0, -30.0], [-57.0, -22.0], [-60.0, -16.0], [-65.0, -10.0], [-73.0, -7.5]]],
    AR: [[[-67.0, -22.0], [-62.0, -22.0], [-54.0, -26.0], [-58.0, -30.0], [-57.0, -35.0], [-58.0, -38.5], [-65.0, -42.0], [-67.0, -50.0], [-67.0, -55.0], [-71.0, -54.0], [-72.0, -46.0], [-70.0, -36.0], [-69.0, -27.0]]],
    CL: [[[-70.0, -18.0], [-69.0, -27.0], [-70.0, -36.0], [-72.0, -46.0], [-71.0, -54.0], [-74.0, -54.0], [-75.5, -47.0], [-73.5, -39.0], [-71.5, -30.0], [-70.5, -18.3]]],

    // --- Africa (4) ---
    MA: [[[-13.0, 27.7], [-9.8, 30.5], [-6.0, 35.8], [-2.0, 35.2], [-1.5, 32.0], [-8.5, 27.7]]],
    EG: [[[25.0, 31.6], [32.3, 31.3], [34.5, 29.5], [36.8, 22.0], [25.0, 22.0]]],
    KE: [[[34.0, 4.5], [41.0, 4.0], [41.5, -1.5], [39.3, -4.7], [37.5, -3.2], [34.0, -1.0]]],
    ZA: [[[16.5, -28.5], [20.0, -26.5], [26.0, -24.5], [31.5, -22.3], [32.8, -26.8], [29.5, -31.5], [25.5, -34.0], [18.4, -34.3], [17.0, -31.0]]],

    // --- Asia & Middle East (10) ---
    TR: [[[26.3, 41.7], [29.0, 41.2], [36.0, 42.0], [42.5, 41.3], [44.5, 39.5], [43.5, 37.2], [36.0, 36.8], [30.0, 36.2], [26.5, 38.0], [26.2, 40.2]]],
    IN: [[[68.5, 23.5], [71.0, 27.5], [74.5, 32.5], [78.0, 35.0], [80.5, 30.5], [88.0, 27.5], [96.5, 28.5], [94.5, 23.5], [88.5, 21.5], [85.0, 19.5], [80.2, 13.0], [77.5, 8.1], [74.0, 15.0], [72.5, 21.5], [68.5, 22.5]]],
    NP: [[[80.1, 30.2], [83.5, 29.2], [88.1, 27.8], [88.0, 26.5], [83.5, 27.4], [80.1, 28.8]]],
    CN: [[[74.0, 39.5], [82.0, 44.5], [88.0, 49.0], [96.0, 44.0], [105.0, 42.0], [116.0, 46.0], [121.0, 53.0], [134.5, 48.0], [130.5, 42.5], [124.0, 40.0], [119.5, 38.5], [122.0, 37.0], [120.0, 34.0], [122.0, 30.0], [120.0, 25.0], [114.0, 22.2], [108.0, 21.5], [101.0, 21.5], [97.5, 28.0], [88.1, 27.8], [80.5, 30.5], [78.0, 35.0]]],
    KR: [[[126.2, 37.8], [128.4, 38.5], [129.5, 35.2], [126.5, 34.5], [126.1, 36.2]]],
    JP: [
      [[130.0, 31.2], [132.0, 34.0], [136.0, 34.6], [140.2, 35.5], [141.5, 38.2], [141.2, 41.3], [139.2, 39.0], [136.2, 36.2], [131.0, 34.2]],
      [[140.0, 42.0], [142.0, 45.2], [145.6, 43.5], [143.0, 42.0]]
    ],
    TH: [[[97.8, 20.2], [101.5, 19.5], [105.5, 15.5], [102.5, 12.5], [100.5, 13.5], [99.5, 8.0], [101.5, 6.0], [99.5, 6.5], [98.5, 12.0], [98.0, 16.5]]],
    VN: [[[102.2, 22.5], [107.8, 21.5], [106.0, 18.0], [109.2, 13.0], [105.0, 8.8], [104.5, 10.5], [107.5, 12.5], [106.0, 16.0], [103.5, 20.5]]],
    PH: [[[119.8, 18.5], [122.6, 17.0], [123.5, 13.0], [126.2, 8.0], [124.2, 6.2], [122.0, 8.5], [120.0, 14.5]]],
    ID: [
      [[95.3, 5.5], [99.0, 3.2], [105.8, -5.8], [103.5, -5.8], [98.0, 0.0]],
      [[105.5, -6.4], [114.6, -8.0], [114.2, -8.7], [106.0, -7.4]],
      [[109.0, 1.2], [117.5, 4.2], [117.2, -3.5], [111.0, -3.2]],
      [[131.0, -1.0], [141.0, -2.5], [141.0, -8.5], [136.0, -5.0], [132.0, -3.0]]
    ],

    // --- Oceania (2) ---
    AU: [
      [[114.0, -22.0], [122.0, -18.0], [131.0, -12.0], [136.0, -12.0], [136.0, -15.0], [141.0, -17.0], [142.5, -11.0], [146.0, -18.0], [153.0, -27.0], [150.0, -37.0], [144.0, -38.0], [138.0, -35.0], [131.0, -32.0], [122.0, -34.0], [115.0, -34.0], [114.0, -26.0]],
      [[145.0, -41.0], [148.0, -41.0], [147.0, -43.5], [145.0, -42.5]]
    ],
    NZ: [
      [[173.0, -35.0], [178.0, -38.0], [175.0, -41.5], [174.0, -39.0]],
      [[172.0, -41.0], [174.0, -42.0], [170.0, -46.0], [167.0, -46.0], [170.0, -43.0]]
    ]
  };

  function createSvgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i++) {
        el.setAttribute(keys[i], String(attrs[keys[i]]));
      }
    }
    return el;
  }

  function getWorldCountries() {
    var biomes = global.Catto && global.Catto.Biomes;
    var levels = biomes && Array.isArray(biomes.LEVELS) ? biomes.LEVELS : [];
    var countries = [];
    for (var i = 0; i < levels.length; i++) {
      var lvl = levels[i];
      if (!lvl || lvl.countryCode === 'SPACE') continue;
      countries.push({
        level: i + 1,
        countryCode: lvl.countryCode || '',
        name: lvl.name || ('Země ' + (i + 1)),
        subtitle: lvl.subtitle || '',
        isMountain: !!lvl.isMountain,
        lat: typeof lvl.lat === 'number' ? lvl.lat : 0,
        lon: typeof lvl.lon === 'number' ? lvl.lon : 0
      });
      if (countries.length >= 50) break;
    }
    return countries;
  }

  function drawMiniFlag(canvas, code) {
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    var biomes = global.Catto && global.Catto.Biomes;
    if (biomes && typeof biomes.drawStaticFlag === 'function') {
      biomes.drawStaticFlag(ctx, 0, 0, canvas.width, canvas.height, code);
      return;
    }
    if (biomes && typeof biomes.drawWavingFlag === 'function') {
      biomes.drawWavingFlag(ctx, 2, 2, canvas.width - 4, canvas.height - 4, code, 0);
      return;
    }
    ctx.fillStyle = '#29406e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(code || '?'), canvas.width / 2, canvas.height / 2);
  }

  function getFlagPatternDataUrl(code) {
    if (flagDataUrlCache[code]) return flagDataUrlCache[code];
    var canvas = document.createElement('canvas');
    canvas.width = 90;
    canvas.height = 60;
    drawMiniFlag(canvas, code);
    var url = '';
    try {
      if (typeof canvas.toDataURL === 'function') {
        url = canvas.toDataURL('image/png');
      }
    } catch (e) {
      url = '';
    }
    if (url) {
      flagDataUrlCache[code] = url;
    }
    return url;
  }

  function fallbackCountryPath(country) {
    var pt = project(country.lon, country.lat);
    var r = 6;
    return (
      'M' + (pt[0] - r) + ',' + (pt[1] - r) +
      ' L' + (pt[0] + r) + ',' + (pt[1] - r) +
      ' L' + (pt[0] + r) + ',' + (pt[1] + r) +
      ' L' + (pt[0] - r) + ',' + (pt[1] + r) + ' Z'
    );
  }

  function render(containerEl, bestLevel) {
    if (!containerEl) return;

    var countries = getWorldCountries();
    var totalCount = countries.length;
    var reached = Math.max(0, Math.min(totalCount, Math.floor(Number(bestLevel) || 0)));

    containerEl.innerHTML = '';

    var wrap = document.createElement('div');
    wrap.className = 'world-map-wrap';

    // 1. Summary header + progress bar
    var header = document.createElement('div');
    header.className = 'world-map-header';

    var countText = document.createElement('div');
    countText.className = 'world-map-count';
    countText.textContent = 'Procestováno: ' + reached + ' / ' + totalCount + ' zemí';

    var pct = totalCount > 0 ? Math.round((reached / totalCount) * 100) : 0;
    var barOuter = document.createElement('div');
    barOuter.className = 'world-map-progress';
    barOuter.setAttribute('role', 'progressbar');
    barOuter.setAttribute('aria-valuenow', String(reached));
    barOuter.setAttribute('aria-valuemin', '0');
    barOuter.setAttribute('aria-valuemax', String(totalCount));

    var barFill = document.createElement('div');
    barFill.className = 'world-map-progress-fill';
    barFill.style.width = pct + '%';
    barOuter.appendChild(barFill);

    header.appendChild(countText);
    header.appendChild(barOuter);
    wrap.appendChild(header);

    // 2. View Zoom Toggle (Celý svět / Detail Evropy)
    var toggleBar = document.createElement('div');
    toggleBar.className = 'map-view-toggle';

    var btnWorld = document.createElement('button');
    btnWorld.type = 'button';
    btnWorld.className = 'map-view-btn active';
    btnWorld.setAttribute('data-view', 'world');
    btnWorld.textContent = '🌍 Celý svět';

    var btnEurope = document.createElement('button');
    btnEurope.type = 'button';
    btnEurope.className = 'map-view-btn';
    btnEurope.setAttribute('data-view', 'europe');
    btnEurope.textContent = '🇪🇺 Detail Evropy';

    toggleBar.appendChild(btnWorld);
    toggleBar.appendChild(btnEurope);
    wrap.appendChild(toggleBar);

    // 3. Political Blank Map SVG ("Slepá mapa")
    var svgWrap = document.createElement('div');
    svgWrap.className = 'world-map-stage';

    var svg = createSvgEl('svg', {
      viewBox: VIEWBOX_WORLD,
      class: 'world-map-svg',
      role: 'img',
      'aria-label': 'Slepá politická mapa světa s 50 zeměmi'
    });

    var defs = createSvgEl('defs');

    // Calm cartographic ocean gradient
    var oceanGrad = createSvgEl('linearGradient', {
      id: 'cattoBlankOcean',
      x1: '0%', y1: '0%', x2: '0%', y2: '100%'
    });
    oceanGrad.appendChild(createSvgEl('stop', { offset: '0%', 'stop-color': '#bfd7ea' }));
    oceanGrad.appendChild(createSvgEl('stop', { offset: '55%', 'stop-color': '#d2e4f2' }));
    oceanGrad.appendChild(createSvgEl('stop', { offset: '100%', 'stop-color': '#b6cfe4' }));
    defs.appendChild(oceanGrad);

    // Build SVG <pattern> flag-fills for every unlocked country
    var flagPatternAvailable = {};
    for (var f = 0; f < countries.length; f++) {
      var fc = countries[f];
      if (fc.level > reached) continue;
      var dataUrl = getFlagPatternDataUrl(fc.countryCode);
      if (dataUrl) {
        var pat = createSvgEl('pattern', {
          id: 'wm-flag-' + fc.countryCode,
          patternContentUnits: 'objectBoundingBox',
          width: '1',
          height: '1'
        });
        var img = createSvgEl('image', {
          href: dataUrl,
          x: '0',
          y: '0',
          width: '1',
          height: '1',
          preserveAspectRatio: 'xMidYMid slice'
        });
        pat.appendChild(img);
        defs.appendChild(pat);
        flagPatternAvailable[fc.countryCode] = true;
      }
    }

    svg.appendChild(defs);

    // Ocean backdrop
    svg.appendChild(createSvgEl('rect', {
      x: 0, y: 0, width: MAP_W, height: MAP_H,
      fill: 'url(#cattoBlankOcean)'
    }));

    // Subtle cartographic graticule
    var gridGroup = createSvgEl('g', { class: 'world-map-graticule', 'pointer-events': 'none' });
    var lons = [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150];
    for (var gLon = 0; gLon < lons.length; gLon++) {
      var gx = project(lons[gLon], 0)[0];
      gridGroup.appendChild(createSvgEl('line', {
        x1: gx, y1: 0, x2: gx, y2: MAP_H,
        stroke: lons[gLon] === 0 ? 'rgba(55, 75, 105, 0.22)' : 'rgba(55, 75, 105, 0.11)',
        'stroke-width': lons[gLon] === 0 ? 0.9 : 0.6
      }));
    }
    var lats = [-60, -30, 0, 30, 60];
    for (var gLat = 0; gLat < lats.length; gLat++) {
      var gy = project(0, lats[gLat])[1];
      gridGroup.appendChild(createSvgEl('line', {
        x1: 0, y1: gy, x2: MAP_W, y2: gy,
        stroke: lats[gLat] === 0 ? 'rgba(55, 75, 105, 0.28)' : 'rgba(55, 75, 105, 0.11)',
        'stroke-width': lats[gLat] === 0 ? 1.0 : 0.6,
        'stroke-dasharray': lats[gLat] === 0 ? '4 4' : ''
      }));
    }
    svg.appendChild(gridGroup);

    // Non-playable base continents (neutral light gray so silhouette is cohesive)
    var baseGroup = createSvgEl('g', { class: 'world-map-base-land', 'pointer-events': 'none' });
    for (var b = 0; b < BASE_LANDMASSES.length; b++) {
      baseGroup.appendChild(createSvgEl('path', {
        d: ringToPath(BASE_LANDMASSES[b]),
        fill: '#e3e8ef',
        stroke: '#8b98ab',
        'stroke-width': 0.8,
        'stroke-linejoin': 'round'
      }));
    }
    baseGroup.appendChild(createSvgEl('path', {
      d: ringToPath(ANTARCTICA),
      fill: '#eef3f8',
      stroke: '#9aa8bc',
      'stroke-width': 0.7
    }));
    svg.appendChild(baseGroup);

    // 4. Detail bar & passport grid
    var detailBar = document.createElement('div');
    detailBar.className = 'world-map-detail';

    var passportGrid = document.createElement('div');
    passportGrid.className = 'world-map-passport';

    var countryEls = {};
    var cardEls = {};
    var selectedLevel = reached > 0 ? reached : (totalCount > 0 ? 1 : 0);

    function selectCountry(country) {
      if (!country) return;
      selectedLevel = country.level;

      for (var i = 0; i < countries.length; i++) {
        var lvl = countries[i].level;
        if (countryEls[lvl]) {
          countryEls[lvl].classList.toggle('selected', lvl === selectedLevel);
        }
        if (cardEls[lvl]) {
          cardEls[lvl].classList.toggle('selected', lvl === selectedLevel);
        }
      }

      var unlocked = country.level <= reached;
      detailBar.innerHTML = '';
      detailBar.className = 'world-map-detail ' + (unlocked ? 'unlocked' : 'locked');

      if (unlocked) {
        var flagCanvas = document.createElement('canvas');
        flagCanvas.width = 48;
        flagCanvas.height = 32;
        flagCanvas.className = 'world-map-detail-flag';
        drawMiniFlag(flagCanvas, country.countryCode);

        var info = document.createElement('div');
        info.className = 'world-map-detail-info';

        var title = document.createElement('div');
        title.className = 'world-map-detail-title';
        title.textContent = 'Level ' + country.level + ' • ' + country.name;

        var sub = document.createElement('div');
        sub.className = 'world-map-detail-sub';
        sub.textContent = country.subtitle || '';

        var badges = document.createElement('div');
        badges.className = 'world-map-detail-badges';

        var doneBadge = document.createElement('span');
        doneBadge.className = 'world-map-badge visited';
        doneBadge.textContent = '✓ Procestováno';
        badges.appendChild(doneBadge);

        if (country.isMountain) {
          var mtnBadge = document.createElement('span');
          mtnBadge.className = 'world-map-badge mountain';
          mtnBadge.textContent = '🎿 Horská země';
          badges.appendChild(mtnBadge);
        }

        info.appendChild(title);
        if (country.subtitle) info.appendChild(sub);
        info.appendChild(badges);

        detailBar.appendChild(flagCanvas);
        detailBar.appendChild(info);
      } else {
        var lockIcon = document.createElement('div');
        lockIcon.className = 'world-map-detail-lock';
        lockIcon.textContent = '🔒';

        var lockText = document.createElement('div');
        lockText.className = 'world-map-detail-info';
        lockText.textContent =
          '🔒 Zamčeno — Level ' + country.level + ' • ' + country.name +
          ' — Dosáhni Levelu ' + country.level + ' pro odemknutí!';

        detailBar.appendChild(lockIcon);
        detailBar.appendChild(lockText);
      }
    }

    // 5. Individual 50 Country Polygons (flag-filled when unlocked, monochrome grayscale when locked)
    var countriesGroup = createSvgEl('g', { class: 'world-map-countries' });

    for (var c = 0; c < countries.length; c++) {
      (function (country) {
        var unlocked = country.level <= reached;
        var rings = COUNTRY_SHAPES[country.countryCode];
        var d = rings ? ringsToPath(rings) : fallbackCountryPath(country);
        var fillVal = unlocked
          ? (flagPatternAvailable[country.countryCode] ? 'url(#wm-flag-' + country.countryCode + ')' : '#ffd24d')
          : '#d1d8e0';

        var path = createSvgEl('path', {
          d: d,
          class: 'world-map-country ' + (unlocked ? 'unlocked' : 'locked'),
          fill: fillVal,
          stroke: unlocked ? '#1e293b' : '#3b465c',
          'stroke-width': 0.9,
          'stroke-linejoin': 'round',
          tabindex: '0',
          role: 'button',
          'data-level': country.level,
          'data-code': country.countryCode,
          'aria-label': (unlocked ? 'Odemčeno: ' : 'Zamčeno: ') + 'Level ' + country.level + ' ' + country.name
        });

        var titleEl = createSvgEl('title');
        titleEl.textContent = (unlocked ? '✓ ' : '🔒 ') + 'Level ' + country.level + ' • ' + country.name;
        path.appendChild(titleEl);

        path.addEventListener('click', function () {
          selectCountry(country);
        });
        path.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            selectCountry(country);
          }
        });

        countryEls[country.level] = path;
        countriesGroup.appendChild(path);
      })(countries[c]);
    }
    svg.appendChild(countriesGroup);

    // Wire Zoom Toggle buttons
    function setMapView(mode) {
      var isEurope = mode === 'europe';
      svg.setAttribute('viewBox', isEurope ? VIEWBOX_EUROPE : VIEWBOX_WORLD);
      svg.classList.toggle('europe-zoom', isEurope);
      btnWorld.classList.toggle('active', !isEurope);
      btnEurope.classList.toggle('active', isEurope);

      // Keep border strokes crisp at both zoom levels
      var strokeW = isEurope ? '0.35' : '0.9';
      for (var i = 0; i < countries.length; i++) {
        var el = countryEls[countries[i].level];
        if (el) el.setAttribute('stroke-width', strokeW);
      }
    }

    btnWorld.addEventListener('click', function () { setMapView('world'); });
    btnEurope.addEventListener('click', function () { setMapView('europe'); });

    svgWrap.appendChild(svg);
    wrap.appendChild(svgWrap);
    wrap.appendChild(detailBar);

    // 6. Compact 50-Country Passport Grid
    for (var p = 0; p < countries.length; p++) {
      (function (country) {
        var unlocked = country.level <= reached;
        var card = document.createElement('button');
        card.type = 'button';
        card.className = 'passport-item ' + (unlocked ? 'unlocked' : 'locked');
        card.setAttribute('data-level', String(country.level));
        card.setAttribute('data-code', country.countryCode);

        var num = document.createElement('span');
        num.className = 'passport-num';
        num.textContent = '#' + country.level;
        card.appendChild(num);

        if (unlocked) {
          var miniCanvas = document.createElement('canvas');
          miniCanvas.width = 24;
          miniCanvas.height = 16;
          miniCanvas.className = 'passport-flag';
          drawMiniFlag(miniCanvas, country.countryCode);
          card.appendChild(miniCanvas);
        } else {
          var lockSpan = document.createElement('span');
          lockSpan.className = 'passport-lock';
          lockSpan.textContent = '🔒';
          card.appendChild(lockSpan);
        }

        var label = document.createElement('span');
        label.className = 'passport-name';
        label.textContent = country.name;
        card.appendChild(label);

        card.addEventListener('click', function () {
          selectCountry(country);
        });

        cardEls[country.level] = card;
        passportGrid.appendChild(card);
      })(countries[p]);
    }
    wrap.appendChild(passportGrid);

    containerEl.appendChild(wrap);

    if (countries.length > 0) {
      var initial = countries[Math.max(0, Math.min(countries.length - 1, selectedLevel - 1))];
      selectCountry(initial);
    }
  }

  global.Catto.WorldMap = {
    render: render,
    project: project,
    COUNTRY_SHAPES: COUNTRY_SHAPES
  };
})(typeof window !== 'undefined' ? window : globalThis);
