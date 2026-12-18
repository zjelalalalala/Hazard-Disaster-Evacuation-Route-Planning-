/* ==========================================================================
   Official Barangay Sta. Cruz, Antipolo City Street-Accurate Evacuation Network
   - Coordinates & multi-point street polylines (path_coords) aligned directly to
     OpenStreetMap streets across all 12 Barangay Sta. Cruz Evacuation Map sheets.
   ========================================================================== */

export const DEMO_LOCATIONS = [
  {
    "location_id": 1,
    "name": "Blue Mountain – Ambassador Neri Ave",
    "type": "start",
    "x": 105,
    "y": 235,
    "latitude": 14.62141,
    "longitude": 121.152629,
    "is_sample": 0,
    "source_note": "Barangay Sta. Cruz Evacuation Map p.2 — Blue Mountain / Ambrosio F. Neri St"
  },
  {
    "location_id": 2,
    "name": "Sitio Ma. Corazon – Cogeo Ave",
    "type": "start",
    "x": 275,
    "y": 110,
    "latitude": 14.62364,
    "longitude": 121.15751,
    "is_sample": 0,
    "source_note": "Barangay Sta. Cruz Evacuation Map p.6 — Ma. Corazon / Marcos Hwy"
  },
  {
    "location_id": 3,
    "name": "Sitio Tagalog Ph 3 – Villa Leyva Gate",
    "type": "start",
    "x": 455,
    "y": 100,
    "latitude": 14.62351,
    "longitude": 121.16104,
    "is_sample": 0,
    "source_note": "Barangay Sta. Cruz Evacuation Map p.10 — Sitio Tagalog Ph 3 (Marcos Hwy)"
  },
  {
    "location_id": 4,
    "name": "Sitio Gumamela 2 Gate (Marcos Hwy)",
    "type": "start",
    "x": 635,
    "y": 100,
    "latitude": 14.62319,
    "longitude": 121.16231,
    "is_sample": 0,
    "source_note": "Barangay Sta. Cruz Evacuation Map p.4 — Sitio Gumamela 2 Gate"
  },
  {
    "location_id": 5,
    "name": "Cogeo Gate 2 – Marcos Hwy",
    "type": "start",
    "x": 1185,
    "y": 135,
    "latitude": 14.620853,
    "longitude": 121.170282,
    "is_sample": 0,
    "source_note": "Barangay Sta. Cruz Evacuation Map p.5 — Cogeo Gate 2 / NHA Ave"
  },
  {
    "location_id": 6,
    "name": "Antipolo Nat'l HS – Olalia Rd",
    "type": "start",
    "x": 960,
    "y": 470,
    "latitude": 14.61522,
    "longitude": 121.17045,
    "is_sample": 0,
    "source_note": "Barangay Sta. Cruz Evacuation Map p.7 — ANHS & Sta. Cruz Elementary (Olalia Rd)"
  },
  {
    "location_id": 7,
    "name": "Victoria Ville Gate (Sumulong Hwy)",
    "type": "start",
    "x": 830,
    "y": 620,
    "latitude": 14.60488,
    "longitude": 121.17268,
    "is_sample": 0,
    "source_note": "Barangay Sta. Cruz Evacuation Map p.8 — Sumulong Hwy (Victoriaville Gate)"
  },
  {
    "location_id": 8,
    "name": "Bankers Village – Magsaysay Ave (Sumulong)",
    "type": "start",
    "x": 430,
    "y": 635,
    "latitude": 14.598183,
    "longitude": 121.172265,
    "is_sample": 0,
    "source_note": "Barangay Sta. Cruz Evacuation Map p.1 — Sumulong Hwy & Magsaysay Ave"
  },
  {
    "location_id": 9,
    "name": "Marcos Hwy – Blue Mountain Jct",
    "type": "intersection",
    "x": 120,
    "y": 115,
    "latitude": 14.62348,
    "longitude": 121.15398,
    "is_sample": 0,
    "source_note": "Marcos Hwy R-6 & Ambrosio F. Neri / Blue Mountain junction"
  },
  {
    "location_id": 10,
    "name": "Marcos Hwy – Bentley Ave Jct",
    "type": "intersection",
    "x": 815,
    "y": 105,
    "latitude": 14.622885,
    "longitude": 121.163511,
    "is_sample": 0,
    "source_note": "Sto. Rosario Memorial Park / Saviour School / Bentley Ave junction"
  },
  {
    "location_id": 11,
    "name": "Marcos Hwy – Carolina Village Jct",
    "type": "intersection",
    "x": 990,
    "y": 115,
    "latitude": 14.62198,
    "longitude": 121.16648,
    "is_sample": 0,
    "source_note": "Marcos Hwy R-6 entrance to Carolina Village"
  },
  {
    "location_id": 12,
    "name": "Olalia Rd – Marcos Hwy Jct (Cogeo)",
    "type": "intersection",
    "x": 1125,
    "y": 240,
    "latitude": 14.62091,
    "longitude": 121.16892,
    "is_sample": 0,
    "source_note": "Marcos Hwy & Olalia Rd Cogeo junction"
  },
  {
    "location_id": 13,
    "name": "Olalia Rd – Lower Sto. Niño Jct",
    "type": "intersection",
    "x": 1055,
    "y": 360,
    "latitude": 14.619121,
    "longitude": 121.169606,
    "is_sample": 0,
    "source_note": "Olalia Rd mid-corridor junction to Lower Sto. Niño"
  },
  {
    "location_id": 14,
    "name": "Blue Mountain Open Space",
    "type": "center",
    "x": 210,
    "y": 235,
    "latitude": 14.622855,
    "longitude": 121.153258,
    "is_sample": 0,
    "source_note": "Evacuation Map p.2 — Blue Mountain Open Space"
  },
  {
    "location_id": 15,
    "name": "Ma. Corazon 2 Covered Half Court",
    "type": "center",
    "x": 275,
    "y": 255,
    "latitude": 14.62175,
    "longitude": 121.15758,
    "is_sample": 0,
    "source_note": "Evacuation Map p.6 — Sitio Maria Corazon Phase 2"
  },
  {
    "location_id": 16,
    "name": "Villa Leyva 2 Covered Court",
    "type": "center",
    "x": 455,
    "y": 265,
    "latitude": 14.618793,
    "longitude": 121.162032,
    "is_sample": 0,
    "source_note": "Evacuation Map p.10–11 — Villa Leyva 2 Covered Court"
  },
  {
    "location_id": 17,
    "name": "Gumamela 2 Ph 4 Covered Court",
    "type": "center",
    "x": 635,
    "y": 255,
    "latitude": 14.620347,
    "longitude": 121.16234,
    "is_sample": 0,
    "source_note": "Evacuation Map p.4 & p.9 — Sitio Gumamela 2 Ph 4 Covered Court"
  },
  {
    "location_id": 18,
    "name": "Bentley Park Open Space",
    "type": "center",
    "x": 815,
    "y": 245,
    "latitude": 14.62194,
    "longitude": 121.163797,
    "is_sample": 0,
    "source_note": "Evacuation Map p.12 — Bentley Park Open Space (Bentley Ave)"
  },
  {
    "location_id": 19,
    "name": "Carolina Village Open Space",
    "type": "center",
    "x": 965,
    "y": 235,
    "latitude": 14.62115,
    "longitude": 121.16638,
    "is_sample": 0,
    "source_note": "Evacuation Map p.12 — Carolina Village Open Space"
  },
  {
    "location_id": 20,
    "name": "Carolina Village Covered Court",
    "type": "center",
    "x": 905,
    "y": 355,
    "latitude": 14.61995,
    "longitude": 121.16622,
    "is_sample": 0,
    "source_note": "Evacuation Map p.3 — Carolina Village Covered Court"
  },
  {
    "location_id": 21,
    "name": "Lower Sto. Niño Covered Court",
    "type": "center",
    "x": 1190,
    "y": 365,
    "latitude": 14.618592,
    "longitude": 121.168713,
    "is_sample": 0,
    "source_note": "Evacuation Map p.5 — Lower Sto. Niño Covered Court"
  },
  {
    "location_id": 22,
    "name": "Upper Sto. Niño Covered Court",
    "type": "center",
    "x": 1145,
    "y": 495,
    "latitude": 14.61683,
    "longitude": 121.169157,
    "is_sample": 0,
    "source_note": "Evacuation Map p.7 — Upper Sto. Niño Covered Court"
  },
  {
    "location_id": 23,
    "name": "Victoria Ville Covered Court",
    "type": "center",
    "x": 730,
    "y": 535,
    "latitude": 14.604636,
    "longitude": 121.17135,
    "is_sample": 0,
    "source_note": "Evacuation Map p.8 — Victoriaville Homes Evacuation Center"
  },
  {
    "location_id": 24,
    "name": "Bankers Village Covered Court",
    "type": "center",
    "x": 535,
    "y": 535,
    "latitude": 14.600151,
    "longitude": 121.169758,
    "is_sample": 0,
    "source_note": "Evacuation Map p.1 — Bankers Village Covered Court"
  }
];

export const DEMO_ROADS = [
  {
    "road_id": 101,
    "location_a": 9,
    "location_b": 2,
    "distance_m": 403,
    "path_coords": [
      [
        14.62348,
        121.15398
      ],
      [
        14.623437,
        121.154593
      ],
      [
        14.623427,
        121.15464
      ],
      [
        14.623361,
        121.155016
      ],
      [
        14.62335,
        121.155075
      ],
      [
        14.623304,
        121.155358
      ],
      [
        14.623283,
        121.155482
      ],
      [
        14.623264,
        121.155601
      ],
      [
        14.623255,
        121.155655
      ],
      [
        14.623177,
        121.156157
      ],
      [
        14.623131,
        121.15642
      ],
      [
        14.623121,
        121.156484
      ],
      [
        14.623086,
        121.156694
      ],
      [
        14.623325,
        121.157046
      ],
      [
        14.62364,
        121.15751
      ]
    ]
  },
  {
    "road_id": 102,
    "location_a": 2,
    "location_b": 3,
    "distance_m": 597,
    "path_coords": [
      [
        14.62364,
        121.15751
      ],
      [
        14.623325,
        121.157046
      ],
      [
        14.623086,
        121.156694
      ],
      [
        14.623046,
        121.156904
      ],
      [
        14.622974,
        121.157283
      ],
      [
        14.622909,
        121.157709
      ],
      [
        14.622885,
        121.157872
      ],
      [
        14.622864,
        121.158216
      ],
      [
        14.622883,
        121.158448
      ],
      [
        14.623019,
        121.158809
      ],
      [
        14.623047,
        121.15885
      ],
      [
        14.623213,
        121.159162
      ],
      [
        14.623493,
        121.15965
      ],
      [
        14.623584,
        121.159933
      ],
      [
        14.62362,
        121.160221
      ],
      [
        14.623584,
        121.160742
      ],
      [
        14.62351,
        121.16104
      ]
    ]
  },
  {
    "road_id": 103,
    "location_a": 3,
    "location_b": 4,
    "distance_m": 172,
    "path_coords": [
      [
        14.62351,
        121.16104
      ],
      [
        14.623546,
        121.161548
      ],
      [
        14.623582,
        121.161737
      ],
      [
        14.623663,
        121.161971
      ],
      [
        14.623689,
        121.162026
      ],
      [
        14.62319,
        121.16231
      ]
    ]
  },
  {
    "road_id": 104,
    "location_a": 4,
    "location_b": 10,
    "distance_m": 371,
    "path_coords": [
      [
        14.62319,
        121.16231
      ],
      [
        14.623689,
        121.162026
      ],
      [
        14.624092,
        121.162551
      ],
      [
        14.624161,
        121.162733
      ],
      [
        14.624204,
        121.162883
      ],
      [
        14.624221,
        121.162997
      ],
      [
        14.624244,
        121.163153
      ],
      [
        14.624245,
        121.163297
      ],
      [
        14.622885,
        121.163511
      ]
    ]
  },
  {
    "road_id": 105,
    "location_a": 10,
    "location_b": 11,
    "distance_m": 628,
    "path_coords": [
      [
        14.622885,
        121.163511
      ],
      [
        14.624245,
        121.163297
      ],
      [
        14.624206,
        121.163492
      ],
      [
        14.624064,
        121.16388
      ],
      [
        14.623866,
        121.164421
      ],
      [
        14.623757,
        121.164592
      ],
      [
        14.623497,
        121.164838
      ],
      [
        14.622931,
        121.165158
      ],
      [
        14.622758,
        121.165292
      ],
      [
        14.622624,
        121.165434
      ],
      [
        14.622541,
        121.165545
      ],
      [
        14.622473,
        121.165695
      ],
      [
        14.622423,
        121.165928
      ],
      [
        14.622406,
        121.166065
      ],
      [
        14.622397,
        121.166141
      ],
      [
        14.622385,
        121.166239
      ],
      [
        14.62234,
        121.166561
      ],
      [
        14.62198,
        121.16648
      ]
    ]
  },
  {
    "road_id": 106,
    "location_a": 11,
    "location_b": 12,
    "distance_m": 350,
    "path_coords": [
      [
        14.62198,
        121.16648
      ],
      [
        14.62234,
        121.166561
      ],
      [
        14.622313,
        121.166705
      ],
      [
        14.62227,
        121.166856
      ],
      [
        14.622211,
        121.167006
      ],
      [
        14.622153,
        121.167125
      ],
      [
        14.621978,
        121.167196
      ],
      [
        14.62181,
        121.167419
      ],
      [
        14.621274,
        121.16813
      ],
      [
        14.621091,
        121.168403
      ],
      [
        14.620904,
        121.168765
      ],
      [
        14.62091,
        121.16892
      ]
    ]
  },
  {
    "road_id": 107,
    "location_a": 5,
    "location_b": 12,
    "distance_m": 170,
    "path_coords": [
      [
        14.620853,
        121.170282
      ],
      [
        14.620636,
        121.170173
      ],
      [
        14.620632,
        121.17009
      ],
      [
        14.620629,
        121.170013
      ],
      [
        14.620635,
        121.16973
      ],
      [
        14.62066,
        121.169452
      ],
      [
        14.620681,
        121.169347
      ],
      [
        14.620714,
        121.169215
      ],
      [
        14.620755,
        121.169089
      ],
      [
        14.62091,
        121.16892
      ]
    ]
  },
  {
    "road_id": 108,
    "location_a": 1,
    "location_b": 14,
    "distance_m": 379,
    "path_coords": [
      [
        14.62141,
        121.152629
      ],
      [
        14.621683,
        121.153117
      ],
      [
        14.621607,
        121.153305
      ],
      [
        14.621499,
        121.153604
      ],
      [
        14.621616,
        121.153665
      ],
      [
        14.621742,
        121.153673
      ],
      [
        14.621761,
        121.153679
      ],
      [
        14.62186,
        121.153726
      ],
      [
        14.621841,
        121.153766
      ],
      [
        14.621905,
        121.153793
      ],
      [
        14.622019,
        121.15355
      ],
      [
        14.622145,
        121.153308
      ],
      [
        14.622266,
        121.153125
      ],
      [
        14.622391,
        121.152976
      ],
      [
        14.622485,
        121.152892
      ],
      [
        14.622564,
        121.152839
      ],
      [
        14.622648,
        121.152798
      ],
      [
        14.622773,
        121.152762
      ],
      [
        14.622855,
        121.153258
      ]
    ]
  },
  {
    "road_id": 109,
    "location_a": 14,
    "location_b": 9,
    "distance_m": 303,
    "path_coords": [
      [
        14.622855,
        121.153258
      ],
      [
        14.623055,
        121.152757
      ],
      [
        14.623553,
        121.15278
      ],
      [
        14.623591,
        121.152784
      ],
      [
        14.62392,
        121.152813
      ],
      [
        14.623898,
        121.152904
      ],
      [
        14.623842,
        121.153129
      ],
      [
        14.6238,
        121.153303
      ],
      [
        14.623723,
        121.153578
      ],
      [
        14.62365,
        121.153842
      ],
      [
        14.623601,
        121.154014
      ],
      [
        14.62348,
        121.15398
      ]
    ]
  },
  {
    "road_id": 110,
    "location_a": 2,
    "location_b": 15,
    "distance_m": 398,
    "path_coords": [
      [
        14.62364,
        121.15751
      ],
      [
        14.623325,
        121.157046
      ],
      [
        14.623086,
        121.156694
      ],
      [
        14.623046,
        121.156904
      ],
      [
        14.622974,
        121.157283
      ],
      [
        14.622909,
        121.157709
      ],
      [
        14.622885,
        121.157872
      ],
      [
        14.621941,
        121.158055
      ],
      [
        14.621883,
        121.157833
      ],
      [
        14.62175,
        121.15758
      ]
    ]
  },
  {
    "road_id": 111,
    "location_a": 3,
    "location_b": 16,
    "distance_m": 748,
    "path_coords": [
      [
        14.62351,
        121.16104
      ],
      [
        14.623546,
        121.161548
      ],
      [
        14.623582,
        121.161737
      ],
      [
        14.623663,
        121.161971
      ],
      [
        14.622959,
        121.161758
      ],
      [
        14.622834,
        121.16163
      ],
      [
        14.62269,
        121.1614
      ],
      [
        14.622606,
        121.161204
      ],
      [
        14.622385,
        121.16088
      ],
      [
        14.622212,
        121.160662
      ],
      [
        14.622139,
        121.160624
      ],
      [
        14.622021,
        121.160636
      ],
      [
        14.621726,
        121.160741
      ],
      [
        14.621586,
        121.160819
      ],
      [
        14.621482,
        121.160923
      ],
      [
        14.621218,
        121.161167
      ],
      [
        14.620957,
        121.16138
      ],
      [
        14.620866,
        121.161444
      ],
      [
        14.620803,
        121.161488
      ],
      [
        14.620571,
        121.161576
      ],
      [
        14.620479,
        121.161599
      ],
      [
        14.620132,
        121.161684
      ],
      [
        14.619727,
        121.161832
      ],
      [
        14.619637,
        121.161845
      ],
      [
        14.619396,
        121.161896
      ],
      [
        14.619162,
        121.161948
      ],
      [
        14.618796,
        121.162031
      ],
      [
        14.618793,
        121.162032
      ]
    ]
  },
  {
    "road_id": 112,
    "location_a": 4,
    "location_b": 17,
    "distance_m": 627,
    "path_coords": [
      [
        14.62319,
        121.16231
      ],
      [
        14.623689,
        121.162026
      ],
      [
        14.623663,
        121.161971
      ],
      [
        14.622959,
        121.161758
      ],
      [
        14.622834,
        121.16163
      ],
      [
        14.62269,
        121.1614
      ],
      [
        14.622606,
        121.161204
      ],
      [
        14.622385,
        121.16088
      ],
      [
        14.622212,
        121.160662
      ],
      [
        14.622139,
        121.160624
      ],
      [
        14.622021,
        121.160636
      ],
      [
        14.621726,
        121.160741
      ],
      [
        14.621586,
        121.160819
      ],
      [
        14.621482,
        121.160923
      ],
      [
        14.621218,
        121.161167
      ],
      [
        14.620957,
        121.16138
      ],
      [
        14.620866,
        121.161444
      ],
      [
        14.620803,
        121.161488
      ],
      [
        14.620571,
        121.161576
      ],
      [
        14.620715,
        121.162237
      ],
      [
        14.620411,
        121.162323
      ],
      [
        14.620347,
        121.16234
      ]
    ]
  },
  {
    "road_id": 113,
    "location_a": 10,
    "location_b": 18,
    "distance_m": 125,
    "path_coords": [
      [
        14.622885,
        121.163511
      ],
      [
        14.622303,
        121.163602
      ],
      [
        14.622104,
        121.163613
      ],
      [
        14.621935,
        121.16362
      ],
      [
        14.62194,
        121.163797
      ]
    ]
  },
  {
    "road_id": 114,
    "location_a": 11,
    "location_b": 19,
    "distance_m": 340,
    "path_coords": [
      [
        14.62198,
        121.16648
      ],
      [
        14.62234,
        121.166561
      ],
      [
        14.622385,
        121.166239
      ],
      [
        14.622397,
        121.166141
      ],
      [
        14.622246,
        121.166108
      ],
      [
        14.621837,
        121.166022
      ],
      [
        14.621592,
        121.165875
      ],
      [
        14.621291,
        121.165574
      ],
      [
        14.62125,
        121.165528
      ],
      [
        14.621148,
        121.165514
      ],
      [
        14.62115,
        121.16638
      ]
    ]
  },
  {
    "road_id": 115,
    "location_a": 19,
    "location_b": 20,
    "distance_m": 590,
    "path_coords": [
      [
        14.62115,
        121.16638
      ],
      [
        14.621148,
        121.165514
      ],
      [
        14.62125,
        121.165528
      ],
      [
        14.621291,
        121.165574
      ],
      [
        14.621592,
        121.165875
      ],
      [
        14.621837,
        121.166022
      ],
      [
        14.622246,
        121.166108
      ],
      [
        14.622397,
        121.166141
      ],
      [
        14.622385,
        121.166239
      ],
      [
        14.62234,
        121.166561
      ],
      [
        14.621925,
        121.16659
      ],
      [
        14.621013,
        121.166635
      ],
      [
        14.620708,
        121.166523
      ],
      [
        14.620217,
        121.166567
      ],
      [
        14.620068,
        121.166236
      ],
      [
        14.61995,
        121.16622
      ]
    ]
  },
  {
    "road_id": 116,
    "location_a": 12,
    "location_b": 13,
    "distance_m": 235,
    "path_coords": [
      [
        14.62091,
        121.16892
      ],
      [
        14.620755,
        121.169089
      ],
      [
        14.620714,
        121.169215
      ],
      [
        14.620681,
        121.169347
      ],
      [
        14.62054,
        121.169474
      ],
      [
        14.62046,
        121.169508
      ],
      [
        14.619305,
        121.169534
      ],
      [
        14.619121,
        121.169606
      ]
    ]
  },
  {
    "road_id": 117,
    "location_a": 13,
    "location_b": 21,
    "distance_m": 135,
    "path_coords": [
      [
        14.619121,
        121.169606
      ],
      [
        14.618935,
        121.169609
      ],
      [
        14.618932,
        121.169543
      ],
      [
        14.61887,
        121.169472
      ],
      [
        14.618683,
        121.169376
      ],
      [
        14.618645,
        121.169345
      ],
      [
        14.618635,
        121.16906
      ],
      [
        14.618628,
        121.169001
      ],
      [
        14.618592,
        121.168713
      ]
    ]
  },
  {
    "road_id": 118,
    "location_a": 13,
    "location_b": 6,
    "distance_m": 508,
    "path_coords": [
      [
        14.619121,
        121.169606
      ],
      [
        14.618935,
        121.169609
      ],
      [
        14.617813,
        121.16963
      ],
      [
        14.617723,
        121.169628
      ],
      [
        14.617639,
        121.169606
      ],
      [
        14.617491,
        121.169625
      ],
      [
        14.617315,
        121.169659
      ],
      [
        14.617166,
        121.169709
      ],
      [
        14.616866,
        121.16984
      ],
      [
        14.616552,
        121.170017
      ],
      [
        14.616381,
        121.170151
      ],
      [
        14.615641,
        121.170942
      ],
      [
        14.615593,
        121.170907
      ],
      [
        14.61522,
        121.17045
      ]
    ]
  },
  {
    "road_id": 119,
    "location_a": 6,
    "location_b": 22,
    "distance_m": 373,
    "path_coords": [
      [
        14.61522,
        121.17045
      ],
      [
        14.615593,
        121.170907
      ],
      [
        14.615641,
        121.170942
      ],
      [
        14.616381,
        121.170151
      ],
      [
        14.616552,
        121.170017
      ],
      [
        14.616866,
        121.16984
      ],
      [
        14.617166,
        121.169709
      ],
      [
        14.617033,
        121.16936
      ],
      [
        14.616908,
        121.169411
      ],
      [
        14.61683,
        121.169157
      ]
    ]
  },
  {
    "road_id": 120,
    "location_a": 21,
    "location_b": 22,
    "distance_m": 389,
    "path_coords": [
      [
        14.618592,
        121.168713
      ],
      [
        14.618628,
        121.169001
      ],
      [
        14.618635,
        121.16906
      ],
      [
        14.618645,
        121.169345
      ],
      [
        14.618683,
        121.169376
      ],
      [
        14.61887,
        121.169472
      ],
      [
        14.618932,
        121.169543
      ],
      [
        14.617812,
        121.169573
      ],
      [
        14.61772,
        121.169576
      ],
      [
        14.617639,
        121.169606
      ],
      [
        14.617491,
        121.169625
      ],
      [
        14.617315,
        121.169659
      ],
      [
        14.617166,
        121.169709
      ],
      [
        14.617033,
        121.16936
      ],
      [
        14.616908,
        121.169411
      ],
      [
        14.61683,
        121.169157
      ]
    ]
  },
  {
    "road_id": 121,
    "location_a": 6,
    "location_b": 7,
    "distance_m": 1494,
    "path_coords": [
      [
        14.61522,
        121.17045
      ],
      [
        14.615593,
        121.170907
      ],
      [
        14.615641,
        121.170942
      ],
      [
        14.61516,
        121.171456
      ],
      [
        14.614818,
        121.171836
      ],
      [
        14.614468,
        121.172181
      ],
      [
        14.61434,
        121.172252
      ],
      [
        14.614187,
        121.172263
      ],
      [
        14.614065,
        121.17224
      ],
      [
        14.613562,
        121.171882
      ],
      [
        14.61331,
        121.17172
      ],
      [
        14.613145,
        121.171689
      ],
      [
        14.612932,
        121.171705
      ],
      [
        14.612744,
        121.171747
      ],
      [
        14.612421,
        121.171856
      ],
      [
        14.6121,
        121.171973
      ],
      [
        14.611673,
        121.172125
      ],
      [
        14.611348,
        121.172238
      ],
      [
        14.611229,
        121.172309
      ],
      [
        14.611119,
        121.172417
      ],
      [
        14.610933,
        121.172637
      ],
      [
        14.610597,
        121.173061
      ],
      [
        14.610327,
        121.173303
      ],
      [
        14.6102,
        121.173379
      ],
      [
        14.61004,
        121.173429
      ],
      [
        14.609921,
        121.173454
      ],
      [
        14.609775,
        121.17346
      ],
      [
        14.60928,
        121.173442
      ],
      [
        14.608875,
        121.173426
      ],
      [
        14.607958,
        121.173368
      ],
      [
        14.607606,
        121.173339
      ],
      [
        14.606986,
        121.17329
      ],
      [
        14.606755,
        121.173322
      ],
      [
        14.606614,
        121.173329
      ],
      [
        14.606484,
        121.173314
      ],
      [
        14.606523,
        121.173258
      ],
      [
        14.606299,
        121.173181
      ],
      [
        14.605899,
        121.173107
      ],
      [
        14.605434,
        121.172998
      ],
      [
        14.605363,
        121.172986
      ],
      [
        14.605068,
        121.17323
      ],
      [
        14.604868,
        121.173256
      ],
      [
        14.60486,
        121.173161
      ],
      [
        14.604839,
        121.1729
      ],
      [
        14.60488,
        121.17268
      ]
    ]
  },
  {
    "road_id": 122,
    "location_a": 7,
    "location_b": 23,
    "distance_m": 158,
    "path_coords": [
      [
        14.60488,
        121.17268
      ],
      [
        14.604831,
        121.172054
      ],
      [
        14.604794,
        121.171745
      ],
      [
        14.604659,
        121.171735
      ],
      [
        14.604642,
        121.171544
      ],
      [
        14.604636,
        121.17135
      ]
    ]
  },
  {
    "road_id": 123,
    "location_a": 7,
    "location_b": 8,
    "distance_m": 1480,
    "path_coords": [
      [
        14.60488,
        121.17268
      ],
      [
        14.604839,
        121.1729
      ],
      [
        14.60486,
        121.173161
      ],
      [
        14.604868,
        121.173256
      ],
      [
        14.605068,
        121.17323
      ],
      [
        14.605363,
        121.172986
      ],
      [
        14.605434,
        121.172998
      ],
      [
        14.605899,
        121.173107
      ],
      [
        14.606299,
        121.173181
      ],
      [
        14.606523,
        121.173258
      ],
      [
        14.606484,
        121.173314
      ],
      [
        14.60634,
        121.173493
      ],
      [
        14.606173,
        121.173618
      ],
      [
        14.605942,
        121.173761
      ],
      [
        14.605853,
        121.173816
      ],
      [
        14.605726,
        121.17389
      ],
      [
        14.605458,
        121.174044
      ],
      [
        14.605165,
        121.174212
      ],
      [
        14.604854,
        121.174396
      ],
      [
        14.604194,
        121.174781
      ],
      [
        14.60408,
        121.174848
      ],
      [
        14.603935,
        121.174934
      ],
      [
        14.603831,
        121.174997
      ],
      [
        14.602978,
        121.175483
      ],
      [
        14.602918,
        121.175517
      ],
      [
        14.602859,
        121.175552
      ],
      [
        14.602367,
        121.175844
      ],
      [
        14.60206,
        121.176019
      ],
      [
        14.601929,
        121.176072
      ],
      [
        14.601811,
        121.176097
      ],
      [
        14.601708,
        121.176095
      ],
      [
        14.601616,
        121.17608
      ],
      [
        14.601502,
        121.176046
      ],
      [
        14.601365,
        121.175967
      ],
      [
        14.600872,
        121.175508
      ],
      [
        14.600703,
        121.175315
      ],
      [
        14.600577,
        121.175122
      ],
      [
        14.600464,
        121.174918
      ],
      [
        14.599914,
        121.173751
      ],
      [
        14.599779,
        121.173561
      ],
      [
        14.599594,
        121.173452
      ],
      [
        14.599327,
        121.173311
      ],
      [
        14.598618,
        121.172951
      ],
      [
        14.598606,
        121.172625
      ],
      [
        14.598562,
        121.172569
      ],
      [
        14.598464,
        121.172509
      ],
      [
        14.598315,
        121.172401
      ],
      [
        14.59822,
        121.172323
      ],
      [
        14.598183,
        121.172265
      ]
    ]
  },
  {
    "road_id": 124,
    "location_a": 8,
    "location_b": 24,
    "distance_m": 511,
    "path_coords": [
      [
        14.598183,
        121.172265
      ],
      [
        14.598168,
        121.172242
      ],
      [
        14.598129,
        121.172164
      ],
      [
        14.598011,
        121.171619
      ],
      [
        14.597968,
        121.171557
      ],
      [
        14.597587,
        121.171236
      ],
      [
        14.597884,
        121.170877
      ],
      [
        14.598163,
        121.170539
      ],
      [
        14.598552,
        121.170035
      ],
      [
        14.598726,
        121.170082
      ],
      [
        14.599104,
        121.170156
      ],
      [
        14.599151,
        121.169961
      ],
      [
        14.599205,
        121.169828
      ],
      [
        14.599333,
        121.169749
      ],
      [
        14.599541,
        121.169771
      ],
      [
        14.599788,
        121.169783
      ],
      [
        14.600151,
        121.169758
      ]
    ]
  },
  {
    "road_id": 125,
    "location_a": 23,
    "location_b": 24,
    "distance_m": 994,
    "path_coords": [
      [
        14.604636,
        121.17135
      ],
      [
        14.604642,
        121.171544
      ],
      [
        14.604659,
        121.171735
      ],
      [
        14.604794,
        121.171745
      ],
      [
        14.604831,
        121.172054
      ],
      [
        14.604839,
        121.1729
      ],
      [
        14.60486,
        121.173161
      ],
      [
        14.604868,
        121.173256
      ],
      [
        14.603925,
        121.173035
      ],
      [
        14.603632,
        121.172956
      ],
      [
        14.603089,
        121.172724
      ],
      [
        14.60297,
        121.172564
      ],
      [
        14.602062,
        121.172358
      ],
      [
        14.601749,
        121.172291
      ],
      [
        14.60162,
        121.171966
      ],
      [
        14.601212,
        121.171882
      ],
      [
        14.601143,
        121.171849
      ],
      [
        14.600829,
        121.17175
      ],
      [
        14.60078,
        121.171676
      ],
      [
        14.600774,
        121.171575
      ],
      [
        14.600845,
        121.171424
      ],
      [
        14.60092,
        121.171298
      ],
      [
        14.600941,
        121.171168
      ],
      [
        14.600937,
        121.171041
      ],
      [
        14.600843,
        121.17065
      ],
      [
        14.600811,
        121.170552
      ],
      [
        14.60074,
        121.170432
      ],
      [
        14.600578,
        121.170215
      ],
      [
        14.600575,
        121.17018
      ],
      [
        14.600568,
        121.170122
      ],
      [
        14.600527,
        121.169706
      ],
      [
        14.600193,
        121.169755
      ],
      [
        14.600151,
        121.169758
      ]
    ]
  }
];

export const DEMO_ACCESSIBILITY = {
  "flooding": {
    "101": "passable",
    "102": "passable",
    "103": "passable",
    "104": "passable",
    "105": "passable",
    "106": "passable",
    "107": "passable",
    "108": "blocked",
    "109": "passable",
    "110": "passable",
    "111": "blocked",
    "112": "passable",
    "113": "passable",
    "114": "passable",
    "115": "passable",
    "116": "passable",
    "117": "blocked",
    "118": "passable",
    "119": "passable",
    "120": "blocked",
    "121": "passable",
    "122": "passable",
    "123": "passable",
    "124": "blocked",
    "125": "passable"
  },
  "typhoon": {
    "101": "passable",
    "102": "passable",
    "103": "passable",
    "104": "passable",
    "105": "blocked",
    "106": "passable",
    "107": "passable",
    "108": "blocked",
    "109": "blocked",
    "110": "passable",
    "111": "passable",
    "112": "passable",
    "113": "blocked",
    "114": "blocked",
    "115": "unknown",
    "116": "passable",
    "117": "passable",
    "118": "passable",
    "119": "passable",
    "120": "passable",
    "121": "blocked",
    "122": "passable",
    "123": "passable",
    "124": "passable",
    "125": "passable"
  },
  "earthquake": {
    "101": "passable",
    "102": "passable",
    "103": "passable",
    "104": "passable",
    "105": "passable",
    "106": "passable",
    "107": "passable",
    "108": "passable",
    "109": "passable",
    "110": "blocked",
    "111": "blocked",
    "112": "blocked",
    "113": "passable",
    "114": "passable",
    "115": "blocked",
    "116": "passable",
    "117": "blocked",
    "118": "passable",
    "119": "passable",
    "120": "unknown",
    "121": "passable",
    "122": "passable",
    "123": "passable",
    "124": "passable",
    "125": "passable"
  },
  "landslide": {
    "101": "passable",
    "102": "passable",
    "103": "passable",
    "104": "passable",
    "105": "passable",
    "106": "passable",
    "107": "passable",
    "108": "blocked",
    "109": "blocked",
    "110": "passable",
    "111": "passable",
    "112": "passable",
    "113": "passable",
    "114": "passable",
    "115": "passable",
    "116": "passable",
    "117": "passable",
    "118": "passable",
    "119": "passable",
    "120": "passable",
    "121": "blocked",
    "122": "passable",
    "123": "passable",
    "124": "passable",
    "125": "blocked"
  },
  "volcanic_eruption": {
    "101": "passable",
    "102": "passable",
    "103": "passable",
    "104": "passable",
    "105": "passable",
    "106": "passable",
    "107": "passable",
    "108": "blocked",
    "109": "blocked",
    "110": "passable",
    "111": "passable",
    "112": "passable",
    "113": "blocked",
    "114": "blocked",
    "115": "unknown",
    "116": "passable",
    "117": "passable",
    "118": "passable",
    "119": "passable",
    "120": "passable",
    "121": "passable",
    "122": "passable",
    "123": "passable",
    "124": "passable",
    "125": "unknown"
  }
};

export const DEMO_ANNOUNCEMENTS = [
  {
    announcement_id: 1,
    title: "Floodwater Advisory Along Lower Sto. Niño, LCCDC Blue Mountain, and Magsaysay Ave",
    scenario: "flooding",
    message:
      "Barangay Sta. Cruz DRRMO has closed low-lying approaches to Blue Mountain Open Space, Lower Sto. Niño interior, Sitio Tagalog–Villa Leyva culvert, and lower Magsaysay Ave. Bankers Village evacuees may proceed via Sumulong Highway through Victoria Ville; northern residents should proceed along Marcos Highway to Ma. Corazon 2 or Gumamela 2 Ph 4 Covered Court.",
    published_at: "2026-11-27T08:30:00+08:00",
    status: "published"
  },
  {
    announcement_id: 2,
    title: "Typhoon Shelter Directive: Use Covered Courts Instead of Open Spaces",
    scenario: "typhoon",
    message:
      "Due to strong gusts along Marcos Highway and Sumulong ridge, open-air assembly areas (Blue Mountain Open Space, Bentley Park Open Space, and Carolina Village Open Space) are closed. Residents should route to the nearest roofed covered court in Villa Leyva 2, Gumamela 2 Ph 4, Upper Sto. Niño, Victoria Ville, or Bankers Village.",
    published_at: "2026-11-27T07:45:00+08:00",
    status: "published"
  },
  {
    announcement_id: 3,
    title: "Earthquake Assembly Protocol: Open Spaces Prioritized on Marcos Highway",
    scenario: "earthquake",
    message:
      "Following seismic shaking, narrow residential approaches into Ma. Corazon 2, Villa Leyva 2, Gumamela 2 Ph 4, and Lower Sto. Niño are held pending inspection. Residents near Marcos Highway should assemble at Blue Mountain Open Space, Bentley Park Open Space (beside Sto. Rosario), or Carolina Village Open Space.",
    published_at: "2026-11-27T06:20:00+08:00",
    status: "published"
  },
  {
    announcement_id: 4,
    title: "Slope Precaution on Ambassador Neri Ave and Olalia–Sumulong Connector",
    scenario: "landslide",
    message:
      "Saturated hillside cuts along Blue Mountain–Ambassador Neri Ave, the southern Olalia–Sumulong slope, and the Victoria Ville–Bankers ridge connector are closed. Use level arterial segments on Marcos Highway, Olalia Road, or Magsaysay Ave.",
    published_at: "2026-11-27T05:50:00+08:00",
    status: "published"
  },
  {
    announcement_id: 5,
    title: "Ashfall Advisory: Uncovered Open Spaces Closed; Covered Courts Active",
    scenario: "volcanic_eruption",
    message:
      "Open-air evacuation grounds at Blue Mountain, Bentley Park, and Carolina Village are closed during ashfall. Use verified main corridors along Marcos Highway, Olalia Road, and Sumulong Highway to reach roofed covered courts.",
    published_at: "2026-11-27T05:10:00+08:00",
    status: "published"
  }
];

export const DEMO_REPORTS = [
  {
    report_id: 201,
    road_id: 111,
    hazard_type: "flooding",
    description: "Runoff overflowing the Sitio Tagalog Ph 3 drainage channel along the approach to Villa Leyva 2 Covered Court.",
    observed_at: "2026-11-27T08:15:00",
    status: "pending",
    submitted_by: "R. Mendoza (Sitio Tagalog Ph 3)",
    reviewed_by: null
  },
  {
    report_id: 202,
    road_id: 121,
    hazard_type: "landslide",
    description: "Loose soil and rock debris along the sloped bend connecting Olalia Road toward Sumulong Highway.",
    observed_at: "2026-11-27T07:40:00",
    status: "pending",
    submitted_by: "M. Villanueva (Upper Sto. Niño)",
    reviewed_by: null
  },
  {
    report_id: 203,
    road_id: 124,
    hazard_type: "flooding",
    description: "Standing floodwater across Magsaysay Ave turnoff from Sumulong Highway; tricycles rerouting via Victoria Ville.",
    observed_at: "2026-11-27T06:55:00",
    status: "approved",
    submitted_by: "K. Bautista (Bankers Village)",
    reviewed_by: 1
  }
];

/* ==========================================================================
   break-ui Adversarial Fixtures (CATALOG.md realistic worst cases)
   ========================================================================== */
export function getDatasetByMode(mode = "demo") {
  if (mode === "empty") {
    const sampleLocs = [
      { ...DEMO_LOCATIONS[0], is_sample: 1 },
      { ...DEMO_LOCATIONS[7], is_sample: 1 },
      { ...DEMO_LOCATIONS[13], is_sample: 1 },
      { ...DEMO_LOCATIONS[23], is_sample: 1 }
    ];
    return {
      mode,
      locations: sampleLocs,
      roads: [
        { road_id: 108, location_a: 1, location_b: 14, distance_m: 220 },
        { road_id: 124, location_a: 8, location_b: 24, distance_m: 380 }
      ],
      accessibility: {
        flooding: { 108: "blocked", 124: "unknown" },
        typhoon: { 108: "unknown", 124: "blocked" },
        earthquake: { 108: "blocked", 124: "blocked" },
        landslide: { 108: "blocked", 124: "unknown" },
        volcanic_eruption: { 108: "unknown", 124: "unknown" }
      },
      announcements: [],
      reports: []
    };
  }

  if (mode === "one") {
    return {
      mode,
      locations: [
        { ...DEMO_LOCATIONS[7], is_sample: 1 },
        { ...DEMO_LOCATIONS[23], is_sample: 1 }
      ],
      roads: [{ road_id: 124, location_a: 8, location_b: 24, distance_m: 380 }],
      accessibility: {
        flooding: { 124: "passable" },
        typhoon: { 124: "passable" },
        earthquake: { 124: "passable" },
        landslide: { 124: "passable" },
        volcanic_eruption: { 124: "passable" }
      },
      announcements: [DEMO_ANNOUNCEMENTS[0]],
      reports: [DEMO_REPORTS[0]]
    };
  }

  if (mode === "worst") {
    const worstLocations = [
      {
        location_id: 1,
        name: "Sitio Upper Sta. Cruz – Purok 7B Multi-Purpose Sub-Archway Near Aleksandrowicz-Kowalczyk Compound",
        type: "start",
        x: 120,
        y: 240,
        latitude: null,
        longitude: null,
        is_sample: 1,
        source_note: "Unverified coordinate stress fixture"
      },
      {
        location_id: 2,
        name: "J",
        type: "start",
        x: 150,
        y: 410,
        latitude: 14.6125,
        longitude: 121.1595,
        is_sample: 1,
        source_note: "Single-letter name stress test"
      },
      {
        location_id: 5,
        name: "Đặng Thị Ngọc Hân – Seán O'Brien-Ó Súilleabháin Memorial Junction",
        type: "intersection",
        x: 390,
        y: 240,
        latitude: 14.6165,
        longitude: 121.1645,
        is_sample: 1,
        source_note: "Tall diacritics & apostrophe escaping check"
      },
      {
        location_id: 9,
        name: "Barangay Sta. Cruz Regional Evacuation Complex & Multi-Level Gymnasium Building Annex III",
        type: "center",
        x: 660,
        y: 160,
        latitude: 14.6185,
        longitude: 121.1695,
        is_sample: 1,
        source_note: "Tie-break winner (location_id 9 < 10 at exact 500 m)"
      },
      {
        location_id: 10,
        name: "Sitio Lower Sta. Cruz Covered Court Evacuation Facility (Exact 500m Tie Candidate)",
        type: "center",
        x: 660,
        y: 340,
        latitude: 14.6135,
        longitude: 121.1695,
        is_sample: 1,
        source_note: "Tie-break runner-up (location_id 10 > 9 at exact 500 m)"
      }
    ];
    const worstRoads = [
      { road_id: 101, location_a: 1, location_b: 5, distance_m: 250 },
      { road_id: 102, location_a: 5, location_b: 9, distance_m: 250 },
      { road_id: 103, location_a: 5, location_b: 10, distance_m: 250 },
      { road_id: 104, location_a: 2, location_b: 5, distance_m: 1284.5 }
    ];
    const allPassable = { 101: "passable", 102: "passable", 103: "passable", 104: "blocked" };
    return {
      mode,
      locations: worstLocations,
      roads: worstRoads,
      accessibility: {
        flooding: { ...allPassable },
        typhoon: { ...allPassable },
        earthquake: { ...allPassable },
        landslide: { ...allPassable },
        volcanic_eruption: { ...allPassable }
      },
      announcements: [
        {
          announcement_id: 91,
          title: "Advisory Ref: https://drrmo.antipolo-stacruz-operations.example.org/bulletins/2026/november/flood-closure-verification-id-9f8e7d6c5b4a",
          scenario: "flooding",
          message: "Contact bartholomew.fitzgerald@northwind-disaster-response-holdings.example.com for verification logs. Literal tag test: <script>alert(1)</script> &amp; **bold** must render safely as plain text.",
          published_at: "2026-11-26T22:00:00+08:00",
          status: "published"
        }
      ],
      reports: [
        {
          report_id: 901,
          road_id: 104,
          hazard_type: "flooding",
          description: "Unbreakable reference token https://example.com/workspaces/stacruz/reports/IMG_20261126_223011_HDR_flooded_culvert_edited_edited.HEIC?filter=unresolved submitted during heavy rainfall.",
          observed_at: "2026-11-26T22:10:00",
          status: "pending",
          submitted_by: "Aleksandra Wiśniewska-Kowalczyk",
          reviewed_by: null
        }
      ]
    };
  }

  if (mode === "huge") {
    const extraReports = Array.from({ length: 1000 }, (_, idx) => {
      const road = DEMO_ROADS[idx % DEMO_ROADS.length];
      const statuses = ["pending", "approved", "rejected"];
      const scenarios = ["flooding", "typhoon", "earthquake", "landslide", "volcanic_eruption"];
      return {
        report_id: 1000 + idx,
        road_id: road.road_id,
        hazard_type: scenarios[idx % scenarios.length],
        description: `Automated stress-test field observation #${idx + 1} along road #${road.road_id}.`,
        observed_at: "2026-11-27T08:00:00",
        status: statuses[idx % 3],
        submitted_by: `Resident Observer ${idx + 1}`,
        reviewed_by: idx % 3 === 0 ? null : 1
      };
    });
    return {
      mode,
      locations: structuredClone(DEMO_LOCATIONS),
      roads: structuredClone(DEMO_ROADS),
      accessibility: structuredClone(DEMO_ACCESSIBILITY),
      announcements: structuredClone(DEMO_ANNOUNCEMENTS),
      reports: extraReports
    };
  }

  return {
    mode: mode === "sample" ? "sample" : "demo",
    locations: structuredClone(DEMO_LOCATIONS),
    roads: structuredClone(DEMO_ROADS),
    accessibility: structuredClone(DEMO_ACCESSIBILITY),
    announcements: structuredClone(DEMO_ANNOUNCEMENTS),
    reports: structuredClone(DEMO_REPORTS)
  };
}

/* ==========================================================================
   Reference Dijkstra's Shortest Path Implementation (Blueprint Part IV)
   - Undirected weighted adjacency list
   - Includes ONLY roads explicitly marked "passable" for the scenario
   - Tie-break: lower location_id wins
   ========================================================================== */
export function runClientDijkstra({ startId, scenario, locations, roads, statusByRoadId }) {
  const locMap = new Map(locations.map((l) => [Number(l.location_id), l]));
  const startNode = locMap.get(Number(startId));
  if (!startNode) {
    return {
      status: "no_route",
      start_location_id: startId,
      scenario,
      recommended_center: null,
      alternatives: [],
      no_route_reason: "Selected starting location does not exist in the barangay network."
    };
  }

  const adj = new Map();
  for (const loc of locations) {
    adj.set(Number(loc.location_id), []);
  }
  for (const r of roads) {
    const u = Number(r.location_a);
    const v = Number(r.location_b);
    const w = Number(r.distance_m);
    const st = statusByRoadId[r.road_id] || r.status || "unknown";
    if (adj.has(u) && adj.has(v)) {
      adj.get(u).push({ to: v, weight: w, road_id: Number(r.road_id), status: st });
      adj.get(v).push({ to: u, weight: w, road_id: Number(r.road_id), status: st });
    }
  }

  const dist = new Map();
  const prevNode = new Map();
  const prevRoad = new Map();
  for (const id of adj.keys()) {
    dist.set(id, Infinity);
  }
  const sId = Number(startId);
  dist.set(sId, 0);

  const heap = [[0, sId]];
  const pushHeap = (item) => {
    heap.push(item);
    let i = heap.length - 1;
    while (i > 0) {
      const p = Math.floor((i - 1) / 2);
      if (heap[p][0] < heap[i][0] || (heap[p][0] === heap[i][0] && heap[p][1] <= heap[i][1])) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const popHeap = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      let i = 0;
      while (true) {
        let smallest = i;
        const l = 2 * i + 1;
        const r = 2 * i + 2;
        if (l < heap.length && (heap[l][0] < heap[smallest][0] || (heap[l][0] === heap[smallest][0] && heap[l][1] < heap[smallest][1]))) {
          smallest = l;
        }
        if (r < heap.length && (heap[r][0] < heap[smallest][0] || (heap[r][0] === heap[smallest][0] && heap[r][1] < heap[smallest][1]))) {
          smallest = r;
        }
        if (smallest === i) break;
        [heap[smallest], heap[i]] = [heap[i], heap[smallest]];
        i = smallest;
      }
    }
    return top;
  };

  while (heap.length > 0) {
    const [d, u] = popHeap();
    if (d > dist.get(u)) continue;
    for (const edge of adj.get(u) || []) {
      if (edge.status !== "passable") continue;
      const nextDist = d + edge.weight;
      if (nextDist < dist.get(edge.to)) {
        dist.set(edge.to, nextDist);
        prevNode.set(edge.to, u);
        prevRoad.set(edge.to, edge);
        pushHeap([nextDist, edge.to]);
      }
    }
  }

  const allCenters = locations.filter((l) => l.type === "center" && l.is_evacuation_center !== false && l.is_evacuation_center !== 0);
  const canonScenario = scenario === "flood" ? "flooding" : scenario;

  const isCenterEligible = (c) => {
    const ver = c.verification_status || "manually_added_verified";
    if (ver !== "manually_added_verified") return { ok: false, reason: "pending_review" };
    const op = c.operational_status || "open";
    if (op === "full" || op === "closed") return { ok: false, reason: op };
    if (Array.isArray(c.supported_hazards)) {
      const normalized = c.supported_hazards.map((h) => (h === "flood" ? "flooding" : h));
      if (!normalized.includes(canonScenario)) return { ok: false, reason: "unsupported_hazard" };
    }
    return { ok: true, reason: null };
  };

  const excludedReachableReasons = new Set();
  const eligibleCenters = [];
  for (const c of allCenters) {
    const check = isCenterEligible(c);
    if (check.ok) {
      eligibleCenters.push(c);
    } else if (Number.isFinite(dist.get(Number(c.location_id))) && check.reason) {
      excludedReachableReasons.add(check.reason);
    }
  }

  const sortByDistThenId = (a, b) => {
    const da = dist.get(Number(a.location_id));
    const db = dist.get(Number(b.location_id));
    if (Math.abs(da - db) > 1e-9) return da - db;
    return Number(a.location_id) - Number(b.location_id);
  };

  const reachableEligible = eligibleCenters.filter((c) => Number.isFinite(dist.get(Number(c.location_id))));
  const tierPrimary = reachableEligible
    .filter((c) => Number(c.priority_level || 1) === 1 && (c.operational_status || "open") === "open")
    .sort(sortByDistThenId);
  const tierFallback = reachableEligible
    .filter((c) => !(Number(c.priority_level || 1) === 1 && (c.operational_status || "open") === "open"))
    .sort(sortByDistThenId);

  const fallbackUsed = tierPrimary.length === 0 && tierFallback.length > 0;
  const reachable = [...tierPrimary, ...tierFallback];
  const activeTier = fallbackUsed ? tierFallback : tierPrimary;

  const buildPath = (targetId) => {
    const nodeIds = [];
    const roadIds = [];
    const steps = [];
    let cur = Number(targetId);
    while (cur !== undefined) {
      nodeIds.push(cur);
      if (cur === sId) break;
      const edge = prevRoad.get(cur);
      const p = prevNode.get(cur);
      if (edge && p !== undefined) {
        roadIds.push(edge.road_id);
        steps.push({
          from_id: p,
          to_id: cur,
          from_name: locMap.get(p)?.name || `Vertex #${p}`,
          to_name: locMap.get(cur)?.name || `Vertex #${cur}`,
          road_id: edge.road_id,
          distance_m: edge.weight
        });
      }
      cur = p;
    }
    nodeIds.reverse();
    roadIds.reverse();
    steps.reverse();
    return { nodeIds, roadIds, steps };
  };

  if (reachable.length === 0) {
    const incident = adj.get(sId) || [];
    const blockedCount = incident.filter((e) => e.status === "blocked").length;
    const unknownCount = incident.filter((e) => e.status === "unknown").length;
    let reason = `No registered evacuation center can be reached from ${startNode.name} using passable roads under this scenario.`;
    if (incident.length > 0 && blockedCount + unknownCount === incident.length) {
      reason = `All ${incident.length} connecting road${incident.length === 1 ? "" : "s"} from ${startNode.name} are currently non-traversable (${blockedCount} Blocked, ${unknownCount} Unknown/Unverified).`;
    } else if (excludedReachableReasons.size > 0) {
      reason = `Reachable shelter facilities from ${startNode.name} are currently full, closed, or not designated for ${canonScenario.replace("_", " ")}, and road closures block access to all remaining open evacuation centers.`;
    } else {
      reason = `Downstream road closures (${blockedCount > 0 ? "Blocked" : "Blocked or Unverified"} segments) isolate ${startNode.name} from all ${allCenters.length} registered evacuation centers.`;
    }
    return {
      status: "no_route",
      start_location_id: sId,
      scenario,
      recommended_center: null,
      alternatives: [],
      fallback_used: false,
      no_route_reason: reason
    };
  }

  const formatCandidate = (center, idx) => {
    const cid = Number(center.location_id);
    const total = dist.get(cid);
    const { nodeIds, roadIds, steps } = buildPath(cid);
    const tiedWithNext =
      idx === 0 &&
      activeTier.length > 1 &&
      Math.abs(total - dist.get(Number(activeTier[1].location_id))) < 1e-9;
    return {
      location_id: cid,
      name: center.name,
      total_distance_m: total,
      path_location_ids: nodeIds,
      path_road_ids: roadIds,
      steps,
      tie_break_applied: tiedWithNext,
      priority_level: Number(center.priority_level || 1),
      operational_status: center.operational_status || "open",
      facility_type: center.facility_type || "covered_court",
      capacity_pax: center.capacity_pax ?? null,
      capacity_families: center.capacity_families ?? null,
      address_text: center.address_text || "",
      has_restrooms: Boolean(center.has_restrooms),
      has_water: Boolean(center.has_water),
      has_generator: Boolean(center.has_generator),
      has_medical_area: Boolean(center.has_medical_area),
      wheelchair_accessible: Boolean(center.wheelchair_accessible),
      fallback_overflow: fallbackUsed && idx === 0
    };
  };

  const formatted = reachable.map((c, idx) => formatCandidate(c, idx));
  return {
    status: "ok",
    start_location_id: sId,
    scenario,
    recommended_center: formatted[0],
    alternatives: formatted.slice(1),
    fallback_used: fallbackUsed,
    no_route_reason: null
  };
}
