# Selangor JPS water-level verification

Read-only check on 10 November 2026. The 67 online stations come from the current Water Level CSV source table. CSV observations ranged from 10/11/2026 00:45 to 10/11/2026 01:45 MYT. No database changes were made.

- [Current CSV view](https://publicinfobanjir.water.gov.my/aras-air-cfop/?state=SEL) and [its source table](https://publicinfobanjir.water.gov.my/index.php/aras-air-data-cognos/?state=SEL&district=ALL&station=ALL)
- [JPS public station map](https://publicinfobanjir.water.gov.my/) and [its station point data](https://publicinfobanjir.water.gov.my/wp-content/themes/enlighten/data/latestreadingstrendabc.json)

Coordinates are JPS map point coordinates. They were joined on the gauge history key and checked against the station name and district. They are not independent survey measurements. Comparison uses the displayed level from the CSV source table and the history Clean value at the exact same MYT timestamp. JPS uses -9999 for missing history values.

Kg. Lubuk Jaya is linked as history/map key **27235**. The current export leaves its gauge ID blank. The JPS Selangor district listing identifies it as **0210671WL**. [JPS Kuala Selangor listing](https://infobanjirjps.selangor.gov.my/water-level-data.html?districtld=6&lang=en)

All 67 coordinates match JPS map points. Teluk Penyamun is written as “Teluk Penyamun (Jeti)” in the export and “Jeti Teluk Penyamun” in JPS map and history records. The history key, district and station-name words match.

At the same observation timestamps, 51 displayed levels matched the history Clean value and 16 differed. Every difference was in the 01:45 MYT observations, where the displayed value was 0.00 m and the Clean value was nonzero.

## Gombak (7)

| Station | Gauge ID | Latitude, longitude | Coordinate check | Observed MYT | CSV level (m) | Clean (m) | Comparison |
|---|---|---|---|---|---:|---:|---|
| [Sg. Rawang di Taman Tun Teja](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3315042_&lang=en) | 3315401 | 3.304694, 101.591944 | Verified | 10/11/2026 01:00 | 32.96 | 32.96 | Match |
| [Sg. Rawang di Rawang Tin](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=RAWANGTIN&lang=en) | 3315443 | 3.31749, 101.571222 | Verified | 10/11/2026 01:30 | 25.89 | 25.89 | Match |
| [Sg. Gong di Country Homes Rawang](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3315038_&lang=en) | 3315480 | 3.322972, 101.525666 | Verified | 10/11/2026 01:30 | 16.09 | 16.09 | Match |
| [Sg. Kuang di Kg. Melayu Seri Kundang](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3215080_&lang=en) | 3215480 | 3.261111, 101.526888 | Verified | 10/11/2026 01:00 | 21.66 | 21.66 | Match |
| [Sg. Batu di Batu Caves](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3216067_&lang=en) | 3216467 | 3.236266, 101.680223 | Verified | 10/11/2026 01:30 | 48.92 | 48.92 | Match |
| [Sg. Gombak di Batu 10](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=BT10GOMBAK&lang=en) | 3217401 | 3.267279, 101.726657 | Verified | 10/11/2026 01:30 | 75.42 | 75.42 | Match |
| [Sg. Kemensah di Kg. Kemensah](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=26557&lang=en) | 0232941WL | 3.214139, 101.767611 | Verified | 10/11/2026 01:15 | 59.48 | 59.48 | Match |

## Hulu Langat (14)

| Station | Gauge ID | Latitude, longitude | Coordinate check | Observed MYT | CSV level (m) | Clean (m) | Comparison |
|---|---|---|---|---|---:|---:|---|
| [Sg. Ampang di Kg. Lembah Jaya Utara](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3117482_&lang=en) | 3117482 | 3.148075, 101.79086 | Verified | 10/11/2026 01:30 | 61.66 | 61.66 | Match |
| [Sg. Lui di Kg. Sg. Lui](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3118103_&lang=en) | 3118445 | 3.173611, 101.872222 | Verified | 10/11/2026 01:45 | 0.00 | 74.78 | Different |
| [Sg. Langat di TNB Pangsun](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3218101_&lang=en) | 3218401 | 3.209638, 101.875861 | Verified | 10/11/2026 01:45 | 0.00 | 132.42 | Different |
| [Sg. Langat di Batu 20](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3118104_&lang=en) | 3118446 | 3.194027, 101.85525 | Verified | 10/11/2026 01:15 | 88.67 | 88.67 | Match |
| [Sg. Langat di Batu 15](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3018104_&lang=en) | 3018402 | 3.136888, 101.834722 | Verified | 10/11/2026 01:30 | 53.61 | 53.61 | Match |
| [Sg. Langat di Batu 12](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3017082_&lang=en) | 3017482 | 3.093388, 101.797777 | Verified | 10/11/2026 01:45 | 0.00 | 40.86 | Different |
| [Sg. Balak di Kg. Baru Balakong](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=KGBARUBALAKONG&lang=en) | 3017408 | 3.027667, 101.748778 | Verified | 10/11/2026 01:30 | 35.46 | 35.46 | Match |
| [Sg. Jelok di Taman TTDI Grove](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=TMNTTDIGROVEKAJANG&lang=en) | 3115404 | 2.997946, 101.809367 | Verified | 10/11/2026 01:30 | 34.26 | 34.26 | Match |
| [Sg. Kantan](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=SGKANTANKAJANG&lang=en) | 3017409 | 3.003463, 101.788466 | Verified | 10/11/2026 01:30 | 26.30 | 26.3 | Match |
| [Sg. Langat di Taman West Country Kajang](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=TMNWESTCOUNTRYKAJANG&lang=en) | 2917402 | 2.964028, 101.784194 | Verified | 10/11/2026 01:00 | 18.76 | 18.76 | Match |
| [Sg. Semenyih di Kg. Pasir](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3018103_&lang=en) | 3018401 | 3.013444, 101.866055 | Verified | 10/11/2026 01:45 | 0.00 | 48.05 | Different |
| [Sg. Semenyih di Jalan Seri Tanjung](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=2918080_&lang=en) | 2918403 | 2.958777, 101.849472 | Verified | 10/11/2026 01:30 | 31.36 | 31.36 | Match |
| [Sg. Semenyih di Pekan Bangi Lama](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=2817180_&lang=en) | 2817480 | 2.896389, 101.775 | Verified | 10/11/2026 01:15 | 13.95 | 13.95 | Match |
| [Sg. Beranang di Kg. Sesapan Batu Rembau](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=26556&lang=en) | 0241301WL | 2.878951, 101.871569 | Verified | 10/11/2026 01:45 | 0.00 | 32.38 | Different |

## Hulu Selangor (8)

| Station | Gauge ID | Latitude, longitude | Coordinate check | Observed MYT | CSV level (m) | Clean (m) | Comparison |
|---|---|---|---|---|---:|---:|---|
| [Sg. Kerling di Kerling](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3516026_&lang=en) | 3516423 | 3.588361, 101.606333 | Verified | 10/11/2026 01:45 | 0.00 | 44.14 | Different |
| [Sg. Selangor di Ampang Pecah](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3516025_&lang=en) | 3516424 | 3.541416, 101.662333 | Verified | 10/11/2026 01:15 | 3.91 | 3.91 | Match |
| [Sg. Batang Kali di Batang Kali](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3416027_&lang=en) | 3416403 | 3.469917, 101.639805 | Verified | 10/11/2026 01:30 | 32.70 | 32.7 | Match |
| [Sg. Serendah di Serendah](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3316029_&lang=en) | 3316401 | 3.363889, 101.606806 | Verified | 10/11/2026 01:15 | 34.41 | 34.41 | Match |
| [Sg. Selangor di Kg. Timah](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3415001_&lang=en) | 3415401 | 3.248472, 101.536948 | Verified | 10/11/2026 01:45 | 0.00 | 18.33 | Different |
| [Sg. Bernam di Tanjung Malim](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3615003_&lang=en) | 3615412 | 3.677916, 101.520666 | Verified | 10/11/2026 01:30 | 37.02 | 37.02 | Match |
| [Sg. Bernam di Kg. Sg. Selisek](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3714080_&lang=en) | 3714480 | 3.738611, 101.445833 | Verified | 10/11/2026 01:30 | 25.15 | 25.15 | Match |
| [Sg. Bernam di Jambatan SKC](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3813001_&lang=en) | 3813411 | 3.804416, 101.361611 | Verified | 10/11/2026 01:15 | 18.56 | 18.56 | Match |

## Klang (8)

| Station | Gauge ID | Latitude, longitude | Coordinate check | Observed MYT | CSV level (m) | Clean (m) | Comparison |
|---|---|---|---|---|---:|---:|---|
| [Sg. Klang di Kg. Lombong](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=27233&lang=en) | 0232961WL | 2.977138, 101.560105 | Verified | 10/11/2026 01:15 | 0.63 | 0.63 | Match |
| [Sg. Klang di Taman Sri Muda](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3015084_&lang=en) | 3015432 | 3.037722, 101.5345 | Verified | 10/11/2026 01:15 | 1.65 | 1.65 | Match |
| [Sg. Rasau di Taman Desa Kemuning](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=DESAKEMUNING&lang=en) | 3015402 | 3.021509, 101.524216 | Verified | 10/11/2026 01:45 | 0.00 | 2.31 | Different |
| [Sg. Rasau di Tugu Keris](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3015089_&lang=en) | 3015482 | 3.059166, 101.480111 | Verified | 10/11/2026 01:15 | 2.17 | 2.17 | Match |
| [Sg. Klang di Bandar Klang](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3014080_&lang=en) | 3014401 | 3.048056, 101.444806 | Verified | 10/11/2026 01:15 | -0.39 | -0.39 | Match |
| [Sg. Binjai di Pekan Meru](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=PEKANMERU&lang=en) | 3112401 | 3.136456, 101.438946 | Verified | 10/11/2026 01:45 | 0.00 | 3.48 | Different |
| [Sg. Kapar Kechil di Kg. Perepat, Kapar](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=26558&lang=en) | 0220301WL | 3.107821, 101.355571 | Verified | 10/11/2026 01:45 | 0.00 | 0.35 | Different |
| [P/A Pandamaran](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=PANDAMARAN&lang=en) | 3014402 | 3.000872, 101.420448 | Verified | 10/11/2026 01:45 | 0.00 | 0.3 | Different |

## Kuala Langat (5)

| Station | Gauge ID | Latitude, longitude | Coordinate check | Observed MYT | CSV level (m) | Clean (m) | Comparison |
|---|---|---|---|---|---:|---:|---|
| [Sg. Langat di Bukit Changgang](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=2816138_&lang=en) | 2816443 | 2.813472, 101.641916 | Verified | 10/11/2026 01:30 | 3.63 | 3.63 | Match |
| [Sg. Langat di JPS Sg. Manggis](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=2815180_&lang=en) | 2815480 | 2.825278, 101.542778 | Verified | 10/11/2026 01:30 | 1.12 | 1.12 | Match |
| [P/A Kg. Teluk Pulai](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=KGTELUKPULAI&lang=en) | 2814401 | 2.863142, 101.445427 | Verified | 10/11/2026 01:30 | 0.04 | 0.04 | Match |
| [RS Batu 8](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=25939&lang=en) | 2914401 | 2.939051, 101.422061 | Verified | 10/11/2026 01:15 | -0.16 | -0.16 | Match |
| [Sg. Kundang di Kg. Kundang](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=2615180_&lang=en) | 2615480 | 2.685, 101.536111 | Verified | 10/11/2026 01:30 | 1.53 | 1.53 | Match |

## Kuala Selangor (9)

| Station | Gauge ID | Latitude, longitude | Coordinate check | Observed MYT | CSV level (m) | Clean (m) | Comparison |
|---|---|---|---|---|---:|---:|---|
| [P/A Pekan Tg. Karang](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=PATGKARANG&lang=en) | 3411418 | 3.428279, 101.176409 | Verified | 10/11/2026 01:15 | -0.32 | -0.32 | Match |
| [Sg. Kajang di Tg. Karang](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=27237&lang=en) | 0200101WL | 3.411906, 101.166955 | Verified | 10/11/2026 01:45 | 0.00 | -0.17 | Different |
| [Sg. Selangor di Rantau Panjang](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3414032_&lang=en) | 3414421 | 3.402777, 101.443055 | Verified | 10/11/2026 01:30 | 7.03 | 7.03 | Match |
| [Sg. Selangor di Kg. Asahan](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=KGASAHAN&lang=en) | 3313445 | 3.363861, 101.361944 | Verified | 10/11/2026 01:30 | 3.16 | 3.16 | Match |
| [Sg. Selangor di Kg. Lubuk Jaya](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=27235&lang=en) | 0210671WL (blank in CSV) | 3.385003, 101.299811 | Verified | 10/11/2026 01:15 | 0.31 | 0.31 | Match |
| [Sg. Selangor di Teluk Penyamun (Jeti)](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=25942&lang=en) | 3312446 | 3.333427, 101.258929 | Verified via Jeti Teluk Penyamun alias | 10/11/2026 01:15 | 0.25 | 0.25 | Match |
| [P/A Sg. Yu 1](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=PASGYU1&lang=en) | 3312447 | 3.363235, 101.239092 | Verified | 10/11/2026 01:15 | 0.02 | 0.02 | Match |
| [Sg. Buloh di Parit Mahang](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3313070_&lang=en) | 3313470 | 3.306722, 101.386444 | Verified | 10/11/2026 01:45 | 0.00 | 4.01 | Different |
| [Sg. Sembilang di Kg. Bukit Kerayong](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=27236&lang=en) | 0200111WL | 3.197979, 101.400665 | Verified | 10/11/2026 01:45 | 0.00 | 2.37 | Different |

## Petaling (8)

| Station | Gauge ID | Latitude, longitude | Coordinate check | Observed MYT | CSV level (m) | Clean (m) | Comparison |
|---|---|---|---|---|---:|---:|---|
| [Sg. Buloh di Paya Jaras](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3115080_&lang=en) | 3115180 | 3.196527, 101.548777 | Verified | 10/11/2026 01:15 | 19.56 | 19.56 | Match |
| [Sg. Bakul di Kg. Budiman](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=26039&lang=en) | 0220291 | 3.155253, 101.472838 | Verified | 10/11/2026 01:30 | 5.56 | 5.56 | Match |
| [Sg. Kuyoh di Seri Kembangan](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3017107_&lang=en) | 3017445 | 3.0145, 101.718666 | Verified | 10/11/2026 01:45 | 0.00 | 36.52 | Different |
| [Sg. Penchala di Kg. Gandhi](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3016080_&lang=en) | 3016402 | 3.076444, 101.621388 | Verified | 10/11/2026 01:45 | 0.00 | 10.37 | Different |
| [Sg. Klang di Puchong Drop](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3015001_&lang=en) | 3015436 | 3.019527, 101.597416 | Verified | 10/11/2026 01:30 | 5.29 | 5.29 | Match |
| [Sg. Kayu Ara di Taman Mayang](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3115083_&lang=en) | 3115403 | 3.112277, 101.596444 | Verified | 10/11/2026 01:30 | 14.16 | 14.16 | Match |
| [Sg. Damansara di Kg. Melayu Subang](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3115084_&lang=en) | 3115404 | 3.150055, 101.540944 | Verified | 10/11/2026 01:30 | 14.68 | 14.68 | Match |
| [Sg. Damansara di TTDI Jaya](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3015083_&lang=en) | 3015490 | 3.096944, 101.554166 | Verified | 10/11/2026 01:30 | 4.14 | 4.14 | Match |

## Sabak Bernam (2)

| Station | Gauge ID | Latitude, longitude | Coordinate check | Observed MYT | CSV level (m) | Clean (m) | Comparison |
|---|---|---|---|---|---:|---:|---|
| [Sg. Bernam di Sg. Air Tawar](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=3808001_&lang=en) | 3808401 | 3.856555, 100.895833 | Verified | 10/11/2026 01:15 | -0.31 | -0.31 | Match |
| [Sg. Bernam di Rimba KDR](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=25943&lang=en) | 3711402 | 3.709434, 101.17493 | Verified | 10/11/2026 01:30 | 0.98 | 0.98 | Match |

## Sepang (6)

| Station | Gauge ID | Latitude, longitude | Coordinate check | Observed MYT | CSV level (m) | Clean (m) | Comparison |
|---|---|---|---|---|---:|---:|---|
| [Sg. Langat di Jenderam Hilir](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=JENDERAMHILIR&lang=en) | 2817403 | 2.896966, 101.72834 | Verified | 10/11/2026 01:30 | 4.23 | 4.23 | Match |
| [Sg. Jenderam di Jenderam Hulu](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=25945&lang=en) | 2817404 | 2.872754, 101.72026 | Verified | 10/11/2026 01:30 | 9.95 | 9.95 | Match |
| [Sg. Jijan di Taman Desa Merpati](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=TMNDESAMERPATI&lang=en) | 2717420 | 2.777833, 101.756611 | Verified | 10/11/2026 01:30 | 9.40 | 9.4 | Match |
| [Sg. Labu di Kg. Salak Tinggi](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=2717134_&lang=en) | 2717401 | 2.788667, 101.741972 | Verified | 10/11/2026 01:30 | 7.29 | 7.29 | Match |
| [Sg. Labu di Kg. Labu Lanjut (Masjid KLIA)](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=2816113_&lang=en) | 2816480 | 2.804861, 101.691805 | Verified | 10/11/2026 00:45 | 5.70 | 5.7 | Match |
| [Sg. Langat di Dengkil](https://publicinfobanjir.water.gov.my/wl-graph/?stationid=2816041_&lang=en) | 2816441 | 2.855777, 101.681416 | Verified | 10/11/2026 01:30 | 5.22 | 5.22 | Match |
