-- Trusted measured-station events. No source retrieval or external network call.
-- Requires only the explicitly reviewed app-notification migration 202612070001.
begin;

create table public.monitoring_towns (
  area text primary key,
  latitude double precision not null check(latitude between -90 and 90),
  longitude double precision not null check(longitude between -180 and 180)
);
create table public.monitoring_station_catalogue (
  station_id text primary key,
  kind text not null check(kind in ('water','rainfall')),
  station_name text not null,
  latitude double precision not null check(latitude between -90 and 90),
  longitude double precision not null check(longitude between -180 and 180)
);
-- Coordinates and identities copied from the existing approved catalogues:
-- supabase/functions/_shared/homeAreas.ts (92), selangorJpsStations.json (67), jpsRainfallStations.json (306).
insert into public.monitoring_towns(area,latitude,longitude) values
  ('Ampang',3.149418,101.760256),
  ('Antara Gapi',3.42134,101.629884),
  ('Bagan Nakhoda Omar',3.776115,100.881751),
  ('Bagan Terap',3.749507,101.056014),
  ('Bandar 16 Sierra',2.97053496,101.65363588),
  ('Bandar Baru Bangi',2.937729,101.766295),
  ('Bandar Baru Klang',3.06120851,101.46675584),
  ('Bandar Baru Kuala Selangor',3.32988917,101.25539666),
  ('Bandar Baru Lembah Selatan',2.90913226,101.75703737),
  ('Bandar Baru Salak Tinggi',2.81573641,101.73034193),
  ('Bandar Baru Sungai Buloh',3.212046,101.564094),
  ('Bandar Bernam Jaya',3.683257,101.516607),
  ('Bandar Bukit Puchong 2',2.97295946,101.62269028),
  ('Bandar Bukit Raja',3.07931101,101.42879018),
  ('Bandar Cyber South',2.87174986,101.65952172),
  ('Bandar Damai Perdana',3.047229,101.737495),
  ('Bandar Lembah Beringin',3.578229,101.534551),
  ('Bandar Mahkota Banting',2.826952,101.566662),
  ('Bandar Mahkota Cheras',3.054452,101.78944),
  ('Bandar Nusaputra',2.93115301,101.613483),
  ('Bandar Serenia',2.84503368,101.70064042),
  ('Bandar Seri Ehsan',2.772229,101.629995),
  ('Bandar Sri Damansara',3.188218,101.614709),
  ('Bandar Sungai Buaya',3.39104,101.500311),
  ('Bandar Sungai Long',3.048063,101.798051),
  ('Bandar Sunsuria',2.83743587,101.70178177),
  ('Bandar Tun Hussein Onn',3.051118,101.756662),
  ('Bandar Utama Damansara',3.124236,101.603962),
  ('Bangi',2.900077,101.784656),
  ('Banting',2.808779,101.49545),
  ('Batang Kali',3.458313,101.654106),
  ('Batu',3.264528,101.669605),
  ('Batu 18 Hulu Langat',3.16473512,101.84783254),
  ('Batu Arang',3.312393,101.474712),
  ('Batu Caves',3.235176,101.671044),
  ('Beranang',2.86842017,101.87106276),
  ('Bernam Jaya',3.65204905,101.53569245),
  ('Bestari Jaya',3.378026,101.404139),
  ('Bukit Beruntung',3.43223,101.560264),
  ('Bukit Sentosa',3.41592784,101.55303728),
  ('Cyberjaya',2.92275384,101.64244141),
  ('Dengkil',2.85884508,101.67905742),
  ('Gombak Setia',3.220384,101.713917),
  ('Hulu Bernam',3.673905,101.511156),
  ('Hulu Langat',3.113046,101.812709),
  ('Hulu Yam Bharu',3.431835,101.653303),
  ('Hulu Yam Lama',3.453353,101.636258),
  ('Ijok',3.31667,101.4),
  ('IOI Resort City',2.9686097,101.71540948),
  ('Jeram',3.22381,101.309744),
  ('Kajang',2.996115,101.782536),
  ('Kalumpang',3.636442,101.570732),
  ('Kapar',3.136906,101.37691),
  ('Kerling',3.59211628,101.60451946),
  ('Klang',3.041582,101.442338),
  ('Kota Warisan',2.82346253,101.69874551),
  ('Kuala Kubu Baharu',3.56397713,101.65922326),
  ('Kuala Lumpur',3.1412,101.68653),
  ('Kuala Selangor',3.35,101.25),
  ('Meru',3.13622,101.4394),
  ('Morib',2.751012,101.444113),
  ('Pasir Panjang',3.563922,101.076503),
  ('Pasir Penambang',3.350027,101.252678),
  ('Pekan Kuala Sungai Buluh',3.25706542,101.30715292),
  ('Pekan Sungai Buluh',3.266114,101.297793),
  ('Pelabuhan Klang',2.99807478,101.39828876),
  ('Petaling Jaya',3.10726,101.60671),
  ('Puchong',3.01902439,101.61346159),
  ('Pusat Bandar Klang Utara',3.05725537,101.44980099),
  ('Rasa',3.497272,101.629947),
  ('Rawang',3.3213,101.5767),
  ('Sabak Bernam',3.76804,100.98235),
  ('Salak',2.78198638,101.75052049),
  ('Saujana KLIA',2.818647,101.68738),
  ('Sekinchan',3.517584,101.095533),
  ('Selayang Baru',3.247555,101.666758),
  ('Selayang Baru Utara',3.26131,101.659247),
  ('Semenyih',2.949762,101.841809),
  ('Sepang',2.69085754,101.751321),
  ('Serendah',3.3646,101.6041),
  ('Seri Kembangan',3.03333,101.71667),
  ('Shah Alam',3.074311,101.512499),
  ('Sierramas',3.207756,101.590944),
  ('Subang Jaya',3.04384,101.58062),
  ('Subang Perdana',3.153483,101.540149),
  ('Sungai Besar',3.672851,100.986706),
  ('Sungai Buloh',3.206374,101.574077),
  ('Sungai Nibong',3.603572,101.061768),
  ('Sungai Pelek',2.64146878,101.71534966),
  ('Sungai Sepintas',3.780102,101.027087),
  ('Taman Melawati',3.22487,101.744822),
  ('Tanjung Karang',3.424077,101.183251);
insert into public.monitoring_station_catalogue(station_id,kind,station_name,latitude,longitude) values
  ('jps-3315042_','water','Sg. Rawang di Taman Tun Teja',3.304694,101.591944),
  ('jps-RAWANGTIN','water','Sg. Rawang di Rawang Tin',3.31749,101.571222),
  ('jps-3315038_','water','Sg. Gong di Country Homes Rawang',3.322972,101.525666),
  ('jps-3215080_','water','Sg. Kuang di Kg. Melayu Seri Kundang',3.261111,101.526888),
  ('jps-3216067_','water','Sg. Batu di Batu Caves',3.236266,101.680223),
  ('jps-BT10GOMBAK','water','Sg. Gombak di Batu 10',3.267279,101.726657),
  ('jps-26557','water','Sg. Kemensah di Kg. Kemensah',3.214139,101.767611),
  ('jps-3117482_','water','Sg. Ampang di Kg. Lembah Jaya Utara',3.148075,101.79086),
  ('jps-3118103_','water','Sg. Lui di Kg. Sg. Lui',3.173611,101.872222),
  ('jps-3218101_','water','Sg. Langat di TNB Pangsun',3.209638,101.875861),
  ('jps-3118104_','water','Sg. Langat di Batu 20',3.194027,101.85525),
  ('jps-3018104_','water','Sg. Langat di Batu 15',3.136888,101.834722),
  ('jps-3017082_','water','Sg. Langat di Batu 12',3.093388,101.797777),
  ('jps-KGBARUBALAKONG','water','Sg. Balak di Kg. Baru Balakong',3.027667,101.748778),
  ('jps-TMNTTDIGROVEKAJANG','water','Sg. Jelok di Taman TTDI Grove',2.997946,101.809367),
  ('jps-SGKANTANKAJANG','water','Sg. Kantan',3.003463,101.788466),
  ('jps-TMNWESTCOUNTRYKAJANG','water','Sg. Langat di Taman West Country Kajang',2.964028,101.784194),
  ('jps-3018103_','water','Sg. Semenyih di Kg. Pasir',3.013444,101.866055),
  ('jps-2918080_','water','Sg. Semenyih di Jalan Seri Tanjung',2.958777,101.849472),
  ('jps-2817180_','water','Sg. Semenyih di Pekan Bangi Lama',2.896389,101.775),
  ('jps-26556','water','Sg. Beranang di Kg. Sesapan Batu Rembau',2.878951,101.871569),
  ('jps-3516026_','water','Sg. Kerling di Kerling',3.588361,101.606333),
  ('jps-3516025_','water','Sg. Selangor di Ampang Pecah',3.541416,101.662333),
  ('jps-3416027_','water','Sg. Batang Kali di Batang Kali',3.469917,101.639805),
  ('jps-3316029_','water','Sg. Serendah di Serendah',3.363889,101.606806),
  ('jps-3415001_','water','Sg. Selangor di Kg. Timah',3.248472,101.536948),
  ('jps-3615003_','water','Sg. Bernam di Tanjung Malim',3.677916,101.520666),
  ('jps-3714080_','water','Sg. Bernam di Kg. Sg. Selisek',3.738611,101.445833),
  ('jps-3813001_','water','Sg. Bernam di Jambatan SKC',3.804416,101.361611),
  ('jps-27233','water','Sg. Klang di Kg. Lombong',2.977138,101.560105),
  ('jps-3015084_','water','Sg. Klang di Taman Sri Muda',3.037722,101.5345),
  ('jps-DESAKEMUNING','water','Sg. Rasau di Taman Desa Kemuning',3.021509,101.524216),
  ('jps-3015089_','water','Sg. Rasau di Tugu Keris',3.059166,101.480111),
  ('jps-3014080_','water','Sg. Klang di Bandar Klang',3.048056,101.444806),
  ('jps-PEKANMERU','water','Sg. Binjai di Pekan Meru',3.136456,101.438946),
  ('jps-26558','water','Sg. Kapar Kechil di Kg. Perepat, Kapar',3.107821,101.355571),
  ('jps-PANDAMARAN','water','P/A Pandamaran',3.000872,101.420448),
  ('jps-2816138_','water','Sg. Langat di Bukit Changgang',2.813472,101.641916),
  ('jps-2815180_','water','Sg. Langat di JPS Sg. Manggis',2.825278,101.542778),
  ('jps-KGTELUKPULAI','water','P/A Kg. Teluk Pulai',2.863142,101.445427),
  ('jps-25939','water','RS Batu 8',2.939051,101.422061),
  ('jps-2615180_','water','Sg. Kundang di Kg. Kundang',2.685,101.536111),
  ('jps-PATGKARANG','water','P/A Pekan Tg. Karang',3.428279,101.176409),
  ('jps-27237','water','Sg. Kajang di Tg. Karang',3.411906,101.166955),
  ('jps-3414032_','water','Sg. Selangor di Rantau Panjang',3.402777,101.443055),
  ('jps-KGASAHAN','water','Sg. Selangor di Kg. Asahan',3.363861,101.361944),
  ('jps-27235','water','Sg. Selangor di Kg. Lubuk Jaya',3.385003,101.299811),
  ('jps-25942','water','Sg. Selangor di Teluk Penyamun (Jeti)',3.333427,101.258929),
  ('jps-PASGYU1','water','P/A Sg. Yu 1',3.363235,101.239092),
  ('jps-3313070_','water','Sg. Buloh di Parit Mahang',3.306722,101.386444),
  ('jps-27236','water','Sg. Sembilang di Kg. Bukit Kerayong',3.197979,101.400665),
  ('jps-3115080_','water','Sg. Buloh di Paya Jaras',3.196527,101.548777),
  ('jps-26039','water','Sg. Bakul di Kg. Budiman',3.155253,101.472838),
  ('jps-3017107_','water','Sg. Kuyoh di Seri Kembangan',3.0145,101.718666),
  ('jps-3016080_','water','Sg. Penchala di Kg. Gandhi',3.076444,101.621388),
  ('jps-3015001_','water','Sg. Klang di Puchong Drop',3.019527,101.597416),
  ('jps-3115083_','water','Sg. Kayu Ara di Taman Mayang',3.112277,101.596444),
  ('jps-3115084_','water','Sg. Damansara di Kg. Melayu Subang',3.150055,101.540944),
  ('jps-3015083_','water','Sg. Damansara di TTDI Jaya',3.096944,101.554166),
  ('jps-3808001_','water','Sg. Bernam di Sg. Air Tawar',3.856555,100.895833),
  ('jps-25943','water','Sg. Bernam di Rimba KDR',3.709434,101.17493),
  ('jps-JENDERAMHILIR','water','Sg. Langat di Jenderam Hilir',2.896966,101.72834),
  ('jps-25945','water','Sg. Jenderam di Jenderam Hulu',2.872754,101.72026),
  ('jps-TMNDESAMERPATI','water','Sg. Jijan di Taman Desa Merpati',2.777833,101.756611),
  ('jps-2717134_','water','Sg. Labu di Kg. Salak Tinggi',2.788667,101.741972),
  ('jps-2816113_','water','Sg. Labu di Kg. Labu Lanjut (Masjid KLIA)',2.804861,101.691805),
  ('jps-2816041_','water','Sg. Langat di Dengkil',2.855777,101.681416),
  ('jps-rain-SEL-BTP','rainfall','Bandar Tasik Puteri',3.298731,101.489461),
  ('jps-rain-SEL-BT10GOMBAK','rainfall','Batu 10 Gombak',3.267279,101.726657),
  ('jps-rain-SEL-28323','rainfall','Batu 10, Gombak (F2)',3.267279,101.726657),
  ('jps-rain-SEL-BATUARANG','rainfall','Batu Arang',3.298843,101.484795),
  ('jps-rain-SEL-27907','rainfall','Batu Arang (F2)',3.304389,101.475722),
  ('jps-rain-SEL-3216067_','rainfall','Batu Caves',3.236266,101.680223),
  ('jps-rain-SEL-27918','rainfall','Batu Caves (F2)',3.236278,101.680278),
  ('jps-rain-SEL-3117080_','rainfall','Bukit Antarabangsa',3.183694,101.772694),
  ('jps-rain-SEL-28341','rainfall','Country Homes (F2)',3.322972,101.525666),
  ('jps-rain-SEL-3315038_','rainfall','Country Homes Rawang',3.322972,101.525666),
  ('jps-rain-SEL-28334','rainfall','Hospital JHEOA (F2)',3.293728,101.730764),
  ('jps-rain-SEL-JLN27','rainfall','Jln. B27 Country Homes',3.314328,101.534729),
  ('jps-rain-SEL-28335','rainfall','Kg Tanguit (F2)',3.236039,101.711892),
  ('jps-rain-SEL-26557','rainfall','Kg. Kemensah',3.214139,101.767611),
  ('jps-rain-SEL-28340','rainfall','Kg. Melayu Seri Kundang (F2)',3.261111,101.526888),
  ('jps-rain-SEL-KMSB','rainfall','Kg. Melayu Sg. Buloh',3.215117,101.577097),
  ('jps-rain-SEL-KGSETIA','rainfall','Kg. Setia Kuang',3.250492,101.530136),
  ('jps-rain-SEL-3117081_','rainfall','Puncak Atheneum',3.182472,101.765805),
  ('jps-rain-SEL-27454','rainfall','Puncak Atheneum (F2)',3.182472,101.765806),
  ('jps-rain-SEL-RAWANGTIN','rainfall','Rawang Tin',3.31749,101.571222),
  ('jps-rain-SEL-28329','rainfall','S.M.K Ideal Heights (F2)',3.247667,101.641417),
  ('jps-rain-SEL-28330','rainfall','S.M.K Sri Aman Puri (F2)',3.217269,101.614969),
  ('jps-rain-SEL-28328','rainfall','Saluran Masuk Empangan Batu (F2)',3.298367,101.695339),
  ('jps-rain-SEL-3216066_','rainfall','Selayang Baru',3.250222,101.66625),
  ('jps-rain-SEL-28331','rainfall','Taman Bukit Permata (F2)',3.257647,101.699081),
  ('jps-rain-SEL-BRAWANG','rainfall','Taman Bukit Rawang',3.330897,101.585531),
  ('jps-rain-SEL-TMNDESAKUNDANG','rainfall','Taman Desa Kundang',3.30477,101.522645),
  ('jps-rain-SEL-28327','rainfall','Taman Desa Kundang (F2)',3.305002,101.520912),
  ('jps-rain-SEL-TGARINGU','rainfall','Taman Garing Utama',3.338706,101.559781),
  ('jps-rain-SEL-28326','rainfall','Taman Templer (F2)',3.291463,101.632751),
  ('jps-rain-SEL-3315042_','rainfall','Taman Tun Teja',3.304694,101.591944),
  ('jps-rain-SEL-27851','rainfall','Tmn. Tun Teja (F2)',3.304639,101.591944),
  ('jps-rain-SEL-BANDARRINCHING','rainfall','Bandar Rinching',2.918202,101.86252),
  ('jps-rain-SEL-3017082_','rainfall','Batu 12',3.093388,101.797777),
  ('jps-rain-SEL-28028','rainfall','Batu 15 (F2)',3.136889,101.834722),
  ('jps-rain-SEL-3118104_','rainfall','Batu 20',3.194027,101.85525),
  ('jps-rain-SEL-28372','rainfall','Batu 20, Hulu Langat (F2)',3.194012,101.855255),
  ('jps-rain-SEL-28371','rainfall','Batu 9, Hulu Langat (F2)',3.067899,101.772108),
  ('jps-rain-SEL-28373','rainfall','Empangan Langat U/S (F2)',3.211182,101.88702),
  ('jps-rain-SEL-28032','rainfall','Empangan Semenyih U/S (F2)',3.07844,101.87909),
  ('jps-rain-SEL-3119104_','rainfall','Genting Peres',3.14025,101.923166),
  ('jps-rain-SEL-27440','rainfall','Genting Peres (F2)',3.140139,101.921528),
  ('jps-rain-SEL-2918080_','rainfall','Jalan Seri Tanjung',2.958777,101.849472),
  ('jps-rain-SEL-JPSHLGT','rainfall','JPS Hulu Langat',2.936064,101.763671),
  ('jps-rain-SEL-27445','rainfall','JPS Hulu Langat (F2)',2.936064,101.763671),
  ('jps-rain-SEL-KGBARUBALAKONG','rainfall','Kg. Baru Balakong',3.027667,101.748778),
  ('jps-rain-SEL-27572','rainfall','Kg. Baru Balakong (F2)',3.027667,101.748778),
  ('jps-rain-SEL-3117482_','rainfall','Kg. Lembah Jaya Utara',3.148075,101.79086),
  ('jps-rain-SEL-28378','rainfall','Kg. Lembah Jaya Utara, Ampang (F2)',3.147313,101.789671),
  ('jps-rain-SEL-27446','rainfall','Kg. Melayu Ampang (F2)',3.153376,101.761421),
  ('jps-rain-SEL-3018103_','rainfall','Kg. Pasir',3.013444,101.866055),
  ('jps-rain-SEL-28029','rainfall','Kg. Pasir (F2)',3.013444,101.866056),
  ('jps-rain-SEL-28364','rainfall','Kg. Rinching Tengah (F2)',2.918205,101.845908),
  ('jps-rain-SEL-26556','rainfall','Kg. Sesapan Batu Rembau',2.878951,101.871569),
  ('jps-rain-SEL-28375','rainfall','Kg. Sg. Kantan (F2)',3.003417,101.788444),
  ('jps-rain-SEL-3118103_','rainfall','Kg. Sg. Lui',3.173611,101.872222),
  ('jps-rain-SEL-27443','rainfall','Kg. Sg. Ramal Dalam (F2)',2.973344,101.76221),
  ('jps-rain-SEL-27568','rainfall','Kg. Sg. Rinching (F2)',2.915111,101.821639),
  ('jps-rain-SEL-2817180_','rainfall','Pekan Bangi Lama',2.896389,101.775),
  ('jps-rain-SEL-27570','rainfall','Pekan Bangi Lama (F2)',2.896052,101.77484),
  ('jps-rain-SEL-2917112_','rainfall','Pekan Kajang',2.992694,101.786111),
  ('jps-rain-SEL-27563','rainfall','Pekan Kajang (F2)',2.992694,101.785528),
  ('jps-rain-SEL-2918106_','rainfall','Rinching',2.915194,101.821916),
  ('jps-rain-SEL-SGKANTANKAJANG','rainfall','Sg. Kantan',3.003463,101.788466),
  ('jps-rain-SEL-27569','rainfall','SMK Bandar Tasek Kesuma (F2)',2.898742,101.870361),
  ('jps-rain-SEL-27448','rainfall','Taman Bukit Permai (F2)',3.111688,101.759764),
  ('jps-rain-SEL-TMNTTDIGROVEKAJANG','rainfall','Taman TTDI Grove',2.997946,101.809367),
  ('jps-rain-SEL-TMNWESTCOUNTRYKAJANG','rainfall','Taman West Country Kajang',2.964028,101.784194),
  ('jps-rain-SEL-3218101_','rainfall','TNB Pangsun',3.209638,101.875861),
  ('jps-rain-SEL-28026','rainfall','TNB Pangsun (F2)',3.209667,101.875833),
  ('jps-rain-SEL-27575','rainfall','West Country, Jln. Reko Kajang (F2)',2.965205,101.785347),
  ('jps-rain-SEL-3516025_','rainfall','Ampang Pecah',3.541416,101.662333),
  ('jps-rain-SEL-3416027_','rainfall','Batang Kali',3.469917,101.639805),
  ('jps-rain-SEL-3717101_','rainfall','Bukit Fraser',3.707111,101.736391),
  ('jps-rain-SEL-27926','rainfall','Bukit Fraser (F2)',3.707111,101.736391),
  ('jps-rain-SEL-28387','rainfall','Empangan Sg. Selangor U/S (F2)',3.570113,101.705551),
  ('jps-rain-SEL-FELDAGEDANGSA','rainfall','Felda Gedangsa',3.737441,101.383859),
  ('jps-rain-SEL-25551','rainfall','Ibu Bekalan Sg. Bernam U/S',3.692222,101.343333),
  ('jps-rain-SEL-27808','rainfall','Jam. Sempadan (F2)',3.800506,100.995961),
  ('jps-rain-SEL-3813001_','rainfall','Jambatan SKC',3.804416,101.361611),
  ('jps-rain-SEL-28006','rainfall','Jambatan SKC (F2)',3.803891,101.361769),
  ('jps-rain-SEL-3516026_','rainfall','Kerling',3.588361,101.606333),
  ('jps-rain-SEL-3517022_','rainfall','Kg. Pertak',3.580861,101.729222),
  ('jps-rain-SEL-28386','rainfall','Kg. Pertak (F2)',3.580861,101.729222),
  ('jps-rain-SEL-27861','rainfall','Kg. Sg. Buaya (F2)',3.39275,101.533611),
  ('jps-rain-SEL-3714080_','rainfall','Kg. Sg. Selisek',3.738611,101.445833),
  ('jps-rain-SEL-3315040_','rainfall','Kg. Sungai Buaya',3.39275,101.533638),
  ('jps-rain-SEL-3415001_','rainfall','Kg. Timah',3.248472,101.536948),
  ('jps-rain-SEL-28024','rainfall','Kg. Timah (F2)',3.48472,101.536809),
  ('jps-rain-SEL-KOMPLEKSPEGHULUULUBERNAM','rainfall','Kompleks Penghulu Hulu Bernam',3.674389,101.529594),
  ('jps-rain-SEL-28389','rainfall','Kompleks Penghulu, Hulu Bernam (F2)',3.674389,101.529594),
  ('jps-rain-SEL-3516022_','rainfall','Loji Air KKB',3.575833,101.665555),
  ('jps-rain-SEL-28385','rainfall','Loji Air KKB (F2)',3.575833,101.665555),
  ('jps-rain-SEL-3316029_','rainfall','Serendah',3.363889,101.606806),
  ('jps-rain-SEL-3615003_','rainfall','Tanjung Malim',3.677916,101.520666),
  ('jps-rain-SEL-27920','rainfall','Tanjung Malim (F2)',2.97153,101.67813),
  ('jps-rain-SEL-3416001_','rainfall','Ulu Yam',3.460666,101.637333),
  ('jps-rain-SEL-3014080_','rainfall','Bandar Klang',3.048056,101.444806),
  ('jps-rain-SEL-27928','rainfall','Bandar Klang (F2)',3.048111,101.444972),
  ('jps-rain-SEL-JLNBENTENGKAPAR','rainfall','Jln. Benteng Kapar',3.131329,101.356582),
  ('jps-rain-SEL-KGDELEK','rainfall','Kg. Delek',3.024814,101.411081),
  ('jps-rain-SEL-27946','rainfall','Kg. Delek (F2)',3.024814,101.411081),
  ('jps-rain-SEL-27233','rainfall','Kg. Lombong',2.977138,101.560105),
  ('jps-rain-SEL-26558','rainfall','Kg. Perepat, Kapar',3.107821,101.355571),
  ('jps-rain-SEL-KGRANTAUPANJANG','rainfall','Kg. Rantau Panjang',3.049139,101.41316),
  ('jps-rain-SEL-27234','rainfall','P/A Kg. Sg. Kandis',3.044161,101.493762),
  ('jps-rain-SEL-PANDAMARAN','rainfall','P/A Pandamaran',3.000872,101.420448),
  ('jps-rain-SEL-28397','rainfall','Pandamar (F2)',2.979283,101.439818),
  ('jps-rain-SEL-PEKANMERU','rainfall','Pekan Meru',3.136456,101.438946),
  ('jps-rain-SEL-SELATMUARA','rainfall','Selat Muara',3.019277,101.376362),
  ('jps-rain-SEL-28043','rainfall','Sg. Rasau AJ (F2)',3.049377,101.471075),
  ('jps-rain-SEL-27948','rainfall','SK Bukit Kemuning (F2)',2.996281,101.548044),
  ('jps-rain-SEL-2414401_','rainfall','SMK Jalan Kebun',2.981333,101.506222),
  ('jps-rain-SEL-SMKRAJALUMU','rainfall','SMK Raja Lumu',3.014031,101.415352),
  ('jps-rain-SEL-DESAKEMUNING','rainfall','Taman Desa Kemuning',3.021509,101.524216),
  ('jps-rain-SEL-26038','rainfall','Taman Sentosa',3.001619,101.470091),
  ('jps-rain-SEL-3015084_','rainfall','Taman Sri Muda',3.037722,101.5345),
  ('jps-rain-SEL-TELOKGONG','rainfall','Telok Gong',2.955108,101.367882),
  ('jps-rain-SEL-3015089_','rainfall','Tugu Keris',3.059166,101.480111),
  ('jps-rain-SEL-27453','rainfall','Batu 7 Sijangkang (F2)',2.953861,101.433861),
  ('jps-rain-SEL-2813401_','rainfall','Bt. 7 Sijangkang',2.953861,101.433861),
  ('jps-rain-SEL-2816138_','rainfall','Bukit Changgang',2.813472,101.641916),
  ('jps-rain-SEL-27916','rainfall','Giat Mara Banting (F2)',2.817083,101.514806),
  ('jps-rain-SEL-28407','rainfall','JPS Kuala Langat, Sg. Manggis (F2)',2.826924,101.543898),
  ('jps-rain-SEL-2815180_','rainfall','JPS Sg. Manggis',2.825278,101.542778),
  ('jps-rain-SEL-27914','rainfall','Kg. Klanang, Jeti LKIM (F2)',2.812167,101.414694),
  ('jps-rain-SEL-2615180_','rainfall','Kg. Kundang',2.685,101.536111),
  ('jps-rain-SEL-28409','rainfall','Kg. Kundang (F2)',2.685,101.536111),
  ('jps-rain-SEL-27452','rainfall','Kg. Tali Air Morib (F2)',2.744306,101.450611),
  ('jps-rain-SEL-LDGWEST','rainfall','Ladang West Pulau Carey',2.856097,101.361008),
  ('jps-rain-SEL-KGTELUKPULAI','rainfall','P/A Kg. Teluk Pulai',2.863142,101.445427),
  ('jps-rain-SEL-PEKANBANTING','rainfall','Pekan Banting',2.810653,101.508457),
  ('jps-rain-SEL-27444','rainfall','Pekan Banting (F2)',2.810653,101.508457),
  ('jps-rain-SEL-KELANANG','rainfall','Pintu Air Kelanang',2.812306,101.418294),
  ('jps-rain-SEL-25939','rainfall','RS Batu 8',2.939051,101.422061),
  ('jps-rain-SEL-27917','rainfall','Sg. Langat di Bkt. Changgang (F2)',2.813389,101.641556),
  ('jps-rain-SEL-28410','rainfall','Taman Mas Sepang (F2)',2.973847,101.577286),
  ('jps-rain-SEL-SGKELAMBU','rainfall','TKPM Sg. Kelambu',2.77,101.5775),
  ('jps-rain-SEL-IBUBKLSGTENGI','rainfall','Ibu Bekalan Sg. Tengi',3.482524,101.218658),
  ('jps-rain-SEL-28417','rainfall','Ibu Bekalan Sg. Tengi (F2)',3.482524,101.218658),
  ('jps-rain-SEL-28418','rainfall','Jln. Kilang Padi Sg. Tengi (F2)',3.461475,101.187043),
  ('jps-rain-SEL-KGASAHAN','rainfall','Kg. Asahan',3.363861,101.361944),
  ('jps-rain-SEL-27904','rainfall','Kg. Asahan (F2)',3.366109,101.34672),
  ('jps-rain-SEL-27236','rainfall','Kg. Bukit Kerayong',3.197979,101.400665),
  ('jps-rain-SEL-27235','rainfall','Kg. Lubuk Jaya',3.385003,101.299811),
  ('jps-rain-SEL-28419','rainfall','Kg. Tok Adam (F2)',3.405546,101.17163),
  ('jps-rain-SEL-LDGBRAUNSTON','rainfall','Ladang Braunston Jeram',3.24891,101.315949),
  ('jps-rain-SEL-LDGELMINA','rainfall','Ladang Elmina',3.23215,101.518867),
  ('jps-rain-SEL-LDGSGBULOH','rainfall','Ladang Sg. Buloh',3.308964,101.31875),
  ('jps-rain-SEL-PATGKARANG','rainfall','P/A Pekan Tg. Karang',3.428279,101.176409),
  ('jps-rain-SEL-PASGYU1','rainfall','P/A Sg. Yu 1',3.363235,101.239092),
  ('jps-rain-SEL-PRT1SB','rainfall','Parit 1 Sg. Burong',3.455814,101.146),
  ('jps-rain-SEL-28412','rainfall','Parit 4, Sg. Burong (F2)',3.503995,101.14067),
  ('jps-rain-SEL-3313070_','rainfall','Parit Mahang',3.306722,101.386444),
  ('jps-rain-SEL-28041','rainfall','Parit Mahang (F2)',3.29725,101.378472),
  ('jps-rain-SEL-28415','rainfall','Pintu Air Sg. Yu 1 (F2)',3.363235,101.239092),
  ('jps-rain-SEL-28414','rainfall','Pintu Air Tanjong Karang (F2)',3.428279,101.176409),
  ('jps-rain-SEL-28038','rainfall','Puncak Alam Bkt. Hijau (F2)',3.243168,101.391618),
  ('jps-rain-SEL-3414032_','rainfall','Rantau Panjang',3.402777,101.443055),
  ('jps-rain-SEL-RPJS','rainfall','Rumah Pam Jaya Setia',3.369056,101.410889),
  ('jps-rain-SEL-28416','rainfall','Stor JPS Tanjong Karang (F2)',3.423624,101.171665),
  ('jps-rain-SEL-STORJPSTGKARANG','rainfall','Stor JPS Tg. Karang',3.423624,101.171665),
  ('jps-rain-SEL-27903','rainfall','Teluk Penyamun (F2)',3.333174,101.258998),
  ('jps-rain-SEL-3312046_','rainfall','Teluk Penyamun (Pintu Air)',3.342527,101.269111),
  ('jps-rain-SEL-2915118_','rainfall','Ayer Hitam Puchong',2.979611,101.580416),
  ('jps-rain-SEL-27400','rainfall','Ayer Hitam Puchong (F2)',2.979611,101.580416),
  ('jps-rain-SEL-3015087_','rainfall','Batu 3',3.075611,101.553888),
  ('jps-rain-SEL-28044','rainfall','Batu 3 (F2)',3.075639,101.553833),
  ('jps-rain-SEL-28425','rainfall','Bukit Jelutong (F2)',3.117043,101.526693),
  ('jps-rain-SEL-28428','rainfall','Bukit Lancong FAZ (F2)',2.996667,101.553619),
  ('jps-rain-SEL-27859','rainfall','Emp. Tasik Subang Meru (F2)',3.166972,101.479444),
  ('jps-rain-SEL-3114087_','rainfall','Empangan Tasik Subang Meru',3.166972,101.479444),
  ('jps-rain-SEL-3015440_','rainfall','IOI Puchong Jaya',3.04275,101.621416),
  ('jps-rain-SEL-3016077_','rainfall','Jalan 222',3.096527,101.634388),
  ('jps-rain-SEL-27901','rainfall','Jalan 222 (F2)',3.096889,101.634583),
  ('jps-rain-SEL-27879','rainfall','Jalan SS 2/24 (F2)',3.119153,101.627133),
  ('jps-rain-SEL-27399','rainfall','Jave Setia (F2)',3.103947,101.469004),
  ('jps-rain-SEL-27397','rainfall','KDR Sandaran Permai (F2)',3.1339,101.489769),
  ('jps-rain-SEL-26039','rainfall','Kg. Budiman',3.155253,101.472838),
  ('jps-rain-SEL-3016080_','rainfall','Kg. Gandhi',3.076444,101.621388),
  ('jps-rain-SEL-27900','rainfall','Kg. Gandhi (F2)',3.076444,101.621361),
  ('jps-rain-SEL-3115084_','rainfall','Kg. Melayu Subang',3.150055,101.540944),
  ('jps-rain-SEL-28427','rainfall','Kg. Merbau Sempak (F2)',3.21287,101.504946),
  ('jps-rain-SEL-KOTADAMANSARA','rainfall','Kota Damansara',3.156392,101.577987),
  ('jps-rain-SEL-3115080_','rainfall','Paya Jaras',3.196527,101.548777),
  ('jps-rain-SEL-3015001_','rainfall','Puchong Drop',3.019527,101.597416),
  ('jps-rain-SEL-27880','rainfall','Rem KTM Sungai Buloh  (F2)',3.205328,101.580198),
  ('jps-rain-SEL-3017107_','rainfall','Seri Kembangan',3.0145,101.718666),
  ('jps-rain-SEL-27865','rainfall','SG. DAMANSARA di KG MELAYU KEBUN BUNGA (F2)',3.064644,101.553414),
  ('jps-rain-SEL-28426','rainfall','Sg. Renggam Bung Hurris (F2)',3.061156,101.521433),
  ('jps-rain-SEL-27395','rainfall','SMK SS 17 (F2)',3.077656,101.583761),
  ('jps-rain-SEL-27232','rainfall','Sri Manja',3.071861,101.646556),
  ('jps-rain-SEL-SURAUALSYAKIRIN','rainfall','Surau Al-Syakirin',3.147225,101.611589),
  ('jps-rain-SEL-27401','rainfall','Surau Al-Syakirin (F2)',3.147225,101.611589),
  ('jps-rain-SEL-TAMANBOTANI','rainfall','Taman Botani',3.093046,101.497646),
  ('jps-rain-SEL-27874','rainfall','Taman Kayu Ara Indah (F2)',3.142108,101.617611),
  ('jps-rain-SEL-3115083_','rainfall','Taman Mayang',3.112277,101.596444),
  ('jps-rain-SEL-27896','rainfall','Taman Mayang (F2)',3.112222,101.596444),
  ('jps-rain-SEL-28431','rainfall','Taman Sri Manja (F2)',3.072835,101.62572),
  ('jps-rain-SEL-3015083_','rainfall','TTDI Jaya',3.096944,101.554166),
  ('jps-rain-SEL-USJ1','rainfall','USJ 1',3.042766,101.603832),
  ('jps-rain-SEL-27877','rainfall','USJ 1 (F2)',3.050118,101.608569),
  ('jps-rain-SEL-BGNNKOMAR','rainfall','Bagan Nakhoda Omar',3.775075,100.879787),
  ('jps-rain-SEL-FDCSEKINCHAN','rainfall','FDC Sekinchan',3.517665,101.096858),
  ('jps-rain-SEL-ILDASSGAIRTAWAR','rainfall','ILDAS Sg. Air Tawar',3.818487,100.822937),
  ('jps-rain-SEL-28017','rainfall','Jeti Parit Baru Baroh (F2)',3.844724,100.831303),
  ('jps-rain-SEL-KGBELIA2SGPANJANG','rainfall','Kg. Belia Sg. Panjang',3.710275,101.179405),
  ('jps-rain-SEL-28022','rainfall','P/A Parit 16, Jln. Sg. Panjang (F2)',3.731079,101.104119),
  ('jps-rain-SEL-PASGNIPAH','rainfall','P/A Sg. Nipah',3.620958,101.040056),
  ('jps-rain-SEL-28433','rainfall','Parit 1, Sg. Besar (F2)',3.681388,100.990686),
  ('jps-rain-SEL-PARIT1SGBESAR','rainfall','Parit Satu Sg. Besar',3.681388,100.990686),
  ('jps-rain-SEL-PEKANSABAKBERNAM','rainfall','Pekan Sabak Bernam',3.774803,100.986544),
  ('jps-rain-SEL-28020','rainfall','Pekan Sabak Bernam (F2)',3.774803,100.986544),
  ('jps-rain-SEL-28012','rainfall','Pintu Air Sg. Burung (F2)',3.696041,100.939302),
  ('jps-rain-SEL-25943','rainfall','Rimba KDR',3.709434,101.17493),
  ('jps-rain-SEL-28014','rainfall','S.K. Parit 4, Sg. Haji Dorani (F2)',3.660444,101.052306),
  ('jps-rain-SEL-3808001_','rainfall','Sg. Air Tawar',3.856555,100.895833),
  ('jps-rain-SEL-28432','rainfall','Sg. Air Tawar (F2)',3.847018,100.895446),
  ('jps-rain-SEL-SGBURUNGSGBESAR','rainfall','Sg. Burung',3.696041,100.939302),
  ('jps-rain-SEL-TALIAIR9','rainfall','Tali Air 9 Sg. Panjang',3.573819,101.116255),
  ('jps-rain-SEL-28015','rainfall','Tali Air 9, Pasir Panjang (F2)',3.573819,101.116255),
  ('jps-rain-SEL-BLALANG','rainfall','Bagan Lalang',2.608767,101.702439),
  ('jps-rain-SEL-2816041_','rainfall','Dengkil',2.855777,101.681416),
  ('jps-rain-SEL-27778','rainfall','Desa Pinggiran Putra (F2)',2.89675,101.720861),
  ('jps-rain-SEL-28463','rainfall','Jalan Meranti KDR (F2)',2.952425,101.626297),
  ('jps-rain-SEL-JENDERAMHILIR','rainfall','Jenderam Hilir',2.896966,101.72834),
  ('jps-rain-SEL-25945','rainfall','Jenderam Hulu',2.872754,101.72026),
  ('jps-rain-SEL-28031','rainfall','Kg. Labu Lanjut (F2)',2.804722,101.691806),
  ('jps-rain-SEL-2816113_','rainfall','Kg. Labu Lanjut (Masjid KLIA)',2.804861,101.691805),
  ('jps-rain-SEL-2717134_','rainfall','Kg. Salak Tinggi',2.788667,101.741972),
  ('jps-rain-SEL-28467','rainfall','Kg. Salak Tinggi (F2)',2.788667,101.741972),
  ('jps-rain-SEL-KTSGMERAB','rainfall','Kolam Takungan Sg. Merab',2.945278,101.75),
  ('jps-rain-SEL-27441','rainfall','Kolam Takungan Sg. Merab (F2)',2.940608,101.743394),
  ('jps-rain-SEL-28468','rainfall','Kunci Air Murni (F2)',2.682715,101.747843),
  ('jps-rain-SEL-LDGBUTE','rainfall','Ladang Bute',2.75341,101.747297),
  ('jps-rain-SEL-28461','rainfall','Ladang Bute (F2)',2.75341,101.747297),
  ('jps-rain-SEL-PASGPELEK','rainfall','Pintu Air Sg. Pelek',2.635917,101.721944),
  ('jps-rain-SEL-28462','rainfall','Pintu Air Sg. Pelek (F2)',2.635917,101.721944),
  ('jps-rain-SEL-TGRHU','rainfall','Pintu Air Tanjung Rhu',2.632781,101.623781),
  ('jps-rain-SEL-PULAUMERANTI','rainfall','Pulau Meranti',2.969105,101.639443),
  ('jps-rain-SEL-PUNCAKNIAGA','rainfall','Puncak Niaga Putrajaya',2.905248,101.689378),
  ('jps-rain-SEL-27777','rainfall','Taman Tasik Cyberjaya (F2)',2.935533,101.639942),
  ('jps-rain-SEL-28464','rainfall','Ulu Chucoh (F2)',2.675551,101.682062),
  ('jps-rain-WLH-3317004_','rainfall','Genting Sempah',3.37576,101.77462),
  ('jps-rain-WLH-3217002_','rainfall','Empangan Klang Gates',3.235451,101.750373),
  ('jps-rain-WLH-27370','rainfall','Gombak Barrage (F2)',3.22577,101.70884),
  ('jps-rain-WLH-27371','rainfall','Gombak Km11 (F2)',3.23863,101.71207),
  ('jps-rain-WLH-3117180_','rainfall','Gombak Simpang 3',3.24517,101.71384),
  ('jps-rain-WLH-3216001_','rainfall','Kg. Sg. Tua (Empangan Batu)',3.275939,101.684242),
  ('jps-rain-WLH-3217117_','rainfall','Lembah Jaya',3.14485,101.78825),
  ('jps-rain-WLH-3117003_','rainfall','Pandan Indah',3.12721,101.75117),
  ('jps-rain-WLH-26416','rainfall','Bangunan Bahagian Teknologi Pendidikan (F2)',3.147497,101.646169),
  ('jps-rain-WLH-26413','rainfall','Bukit Putra (F2)',3.113333,101.67586),
  ('jps-rain-WLH-26507','rainfall','Empangan Batu (F2)',3.27245,101.687767),
  ('jps-rain-WLH-26511','rainfall','Empangan Klang (F2)',3.235451,101.750373),
  ('jps-rain-WLH-26521','rainfall','Genting Sempah (F2)',3.368056,101.770833),
  ('jps-rain-WLH-26524','rainfall','Gombak Km16 (F2)',3.26707,101.72702),
  ('jps-rain-WLH-26526','rainfall','Gombak Simpang 3 (F2)',3.24517,101.71384),
  ('jps-rain-WLH-26350','rainfall','Jalan Ang Seng (F2)',3.121864,101.678657),
  ('jps-rain-WLH-26410','rainfall','Jalan Pasir Rendah (F2)',3.087186,101.67071),
  ('jps-rain-WLH-26532','rainfall','Jalan Tun Razak (F2)',3.16952,101.711692),
  ('jps-rain-WLH-3016002_','rainfall','Jambatan Petaling',3.080844,101.66376),
  ('jps-rain-WLH-26519','rainfall','Jambatan Petaling (F2)',3.080844,101.663764),
  ('jps-rain-WLH-26523','rainfall','Jambatan Sulaiman (F2)',3.138589,101.69455),
  ('jps-rain-WLH-26528','rainfall','Jinjang (F2)',3.234556,101.660444),
  ('jps-rain-WLH-3117403_','rainfall','Jln. Tun Razak (Sg. Bunus)',3.16952,101.71169),
  ('jps-rain-WLH-3117070_','rainfall','JPS Ampang',3.15489,101.74867),
  ('jps-rain-WLH-26531','rainfall','JPS Ampang (F2)',3.154892,101.748636),
  ('jps-rain-WLH-3116004_','rainfall','JPS Wilayah',3.155556,101.681944),
  ('jps-rain-WLH-26502','rainfall','JPS Wilayah (F2)',3.155614,101.68215),
  ('jps-rain-WLH-3117005_','rainfall','Kg. Air Panas',3.189,101.72117),
  ('jps-rain-WLH-BTU10_','rainfall','Kg. Batu Muda (F2)',3.216288,101.682072),
  ('jps-rain-WLH-26497','rainfall','Kg. Berembang (SMART)',3.165903,101.739969),
  ('jps-rain-WLH-26529','rainfall','Kg. Berembang, SMART (F2)',3.165903,101.739969),
  ('jps-rain-WLH-26506','rainfall','Kg. Cheras Baru (F2)',3.109931,101.745966),
  ('jps-rain-WLH-26403','rainfall','Kg. Padang Balang (F2)',3.208017,101.701061),
  ('jps-rain-WLH-26509','rainfall','Kg. Sg. Tua Empangan Batu (F2)',3.275939,101.684242),
  ('jps-rain-WLH-26414','rainfall','Kolam Takungan Banjir Sg. Midah (F2)',3.078328,101.708231),
  ('jps-rain-WLH-3117006_','rainfall','Kolam Takungan Batu',3.2185,101.68189),
  ('jps-rain-WLH-26424','rainfall','Komuter Segambut (F2)',3.18701,101.66437),
  ('jps-rain-WLH-3116006_','rainfall','Ladang Edinburgh',3.184444,101.63289),
  ('jps-rain-WLH-26512','rainfall','Ladang Edinburgh (F2)',3.184444,101.632889),
  ('jps-rain-WLH-3116074_','rainfall','Leboh Pasar',3.147096,101.69541),
  ('jps-rain-WLH-26508','rainfall','Leboh Pasar (F2)',3.147096,101.69541),
  ('jps-rain-WLH-26415','rainfall','Lebuhraya KL-Seremban (F2)',3.058724,101.704073),
  ('jps-rain-WLH-26514','rainfall','Lembah Jaya (F2)',3.14485,101.78825),
  ('jps-rain-WLH-3114005_','rainfall','Lembah Keramat',3.1838,101.76048),
  ('jps-rain-WLH-26517','rainfall','Lembah Keramat (F2)',3.1838,101.76048),
  ('jps-rain-WLH-26353','rainfall','LRT Bukit Jalil (F2)',3.059044,101.692143),
  ('jps-rain-WLH-26522','rainfall','Pulau Kuala Seleh (F2)',3.247667,101.768167),
  ('jps-rain-WLH-26382','rainfall','Razak Mansion (F2)',3.107113,101.70393),
  ('jps-rain-WLH-26393','rainfall','Segambut Bahagia TNB (F2)',3.187722,101.658833),
  ('jps-rain-WLH-26396','rainfall','Segambut Dalam (F2)',3.179205,101.652116),
  ('jps-rain-WLH-26425','rainfall','Sek. Men. Agama Kuala Lumpur Bandar Manjalara (F2)',3.197753,101.624544),
  ('jps-rain-WLH-26371','rainfall','Sek. Men. Aminuddin Baki (F2)',3.140244,101.72773),
  ('jps-rain-WLH-26385','rainfall','Sek. Men. Keb. Wangsa Maju Seksyen 2 (F2)',3.208308,101.735214),
  ('jps-rain-WLH-26513','rainfall','Sentul (F2)',3.177806,101.683128),
  ('jps-rain-WLH-26352','rainfall','Sri Rampai (F2)',3.197278,101.726972),
  ('jps-rain-WLH-26516','rainfall','Taman Cuepacs (F2)',3.193306,101.657972),
  ('jps-rain-WLH-26405','rainfall','Taman Damai Murni (F2)',3.06443,101.7364),
  ('jps-rain-WLH-26525','rainfall','Taman Desa, SMART (F2)',3.096472,101.688694),
  ('jps-rain-WLH-3216007_','rainfall','Taman Ehsan',3.21828,101.63134),
  ('jps-rain-WLH-26527','rainfall','Taman Ehsan (F2)',3.21828,101.63134),
  ('jps-rain-WLH-26388','rainfall','Taman Shamelin Perkasa (F2)',3.128997,101.738106),
  ('jps-rain-WLH-26421','rainfall','Taman Sri Kuching (F2)',3.195561,101.678597),
  ('jps-rain-WLH-26384','rainfall','Universiti Malaya (F2)',3.127447,101.650307);

create table public.monitoring_station_observations (
  station_id text primary key references public.monitoring_station_catalogue(station_id),
  value double precision not null check(value > '-Infinity'::double precision and value < 'Infinity'::double precision),
  observed_at timestamptz not null,
  thresholds jsonb,
  severity text check(severity in ('warning','danger')),
  episode_id uuid,
  source_snapshot text not null,
  updated_at timestamptz not null default now(),
  check((severity is null) = (episode_id is null))
);
create table public.monitoring_snapshot_ingestions (
  snapshot_id text primary key check(char_length(snapshot_id) between 1 and 200),
  payload_hash text not null,
  ingested_at timestamptz not null default now(),
  result jsonb not null
);
alter table public.monitoring_towns enable row level security;
alter table public.monitoring_station_catalogue enable row level security;
alter table public.monitoring_station_observations enable row level security;
alter table public.monitoring_snapshot_ingestions enable row level security;
revoke all on public.monitoring_towns,public.monitoring_station_catalogue,public.monitoring_station_observations,public.monitoring_snapshot_ingestions from public,anon,authenticated;
grant select on public.monitoring_towns,public.monitoring_station_catalogue,public.monitoring_station_observations,public.monitoring_snapshot_ingestions to service_role;

create function public.monitoring_distance_km(p_lat1 double precision,p_lng1 double precision,p_lat2 double precision,p_lng2 double precision)
returns double precision language sql immutable strict set search_path='' as $$
 select 6371.0088*2*asin(sqrt(least(1::double precision,greatest(0::double precision,
   power(sin(radians(p_lat2-p_lat1)/2),2)+cos(radians(p_lat1))*cos(radians(p_lat2))*power(sin(radians(p_lng2-p_lng1)/2),2)))));
$$;
revoke all on function public.monitoring_distance_km(double precision,double precision,double precision,double precision) from public,anon,authenticated;

create or replace function public.monitoring_app_notification_is_current(p_notification_id uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(
   select 1 from public.app_notification_events e
   join public.monitoring_station_observations o on o.station_id=e.details->>'stationId'
   join public.monitoring_station_catalogue c on c.station_id=o.station_id
   join public.monitoring_towns t on t.area=e.area
   where e.id=p_notification_id
     and e.kind=case c.kind when 'water' then 'monitoring_water' else 'monitoring_rainfall' end
     and e.details->>'episodeId'=o.episode_id::text and e.severity=o.severity
     and o.observed_at<=now() and o.observed_at>now()-interval '30 minutes'
     and e.expires_at>now()
     and public.monitoring_distance_km(t.latitude,t.longitude,c.latitude,c.longitude)<=30
     and exists(select 1 from public.citizen_weather_push_preferences p
       join public.citizen_push_devices d on d.id=p.device_id
       where d.uid=e.recipient_uid and p.area=e.area and public.app_push_role_allowed(d.uid,d.app_role))
 );
$$;
revoke all on function public.monitoring_app_notification_is_current(uuid) from public,anon,authenticated;
grant execute on function public.monitoring_app_notification_is_current(uuid) to service_role;

-- One event per recipient, active episode and town. Existing same-episode events
-- show the latest actual measurement without sending again to delivered devices.
create function public.queue_monitoring_station_events(p_station_id text)
returns integer language plpgsql security definer set search_path='' as $$
declare
  observation public.monitoring_station_observations%rowtype;
  station public.monitoring_station_catalogue%rowtype;
  recipient record;
  v_notification_id uuid;
  v_event_key text;
  v_event_title text;
  v_event_body text;
  v_facts jsonb;
  v_distance_km double precision;
  v_created_count integer:=0;
  v_existed boolean;
begin
  select * into observation from public.monitoring_station_observations where station_id=p_station_id;
  if not found or observation.severity is null or observation.episode_id is null or observation.observed_at>now()
    or observation.observed_at<=now()-interval '30 minutes' then return 0; end if;
  select * into strict station from public.monitoring_station_catalogue where station_id=p_station_id;
  for recipient in
    select distinct d.uid,p.area,t.latitude,t.longitude
    from public.citizen_weather_push_preferences p
    join public.citizen_push_devices d on d.id=p.device_id
    join public.monitoring_towns t on t.area=p.area
    where public.app_push_role_allowed(d.uid,d.app_role)
  loop
    v_distance_km:=public.monitoring_distance_km(recipient.latitude,recipient.longitude,station.latitude,station.longitude);
    if v_distance_km>30 then continue; end if;
    v_event_key:='monitoring:'||station.station_id||':'||observation.episode_id::text||':'||recipient.area;
    v_event_title:=(case station.kind when 'water' then 'Water level' else 'Rainfall' end)||' · '||initcap(observation.severity);
    v_event_body:=initcap(observation.severity)||' · approximately '||round(v_distance_km::numeric,1)::text||' km from '||recipient.area||'. Open RescuFlow for station details.';
    v_facts:=jsonb_build_object('stationId',station.station_id,'stationName',station.station_name,'kind',station.kind,
      'value',observation.value,'observedAt',observation.observed_at,'distanceKm',v_distance_km,'area',recipient.area,'episodeId',observation.episode_id);
    select exists(select 1 from public.app_notification_events e where e.recipient_uid=recipient.uid and e.event_key=v_event_key) into v_existed;
    v_notification_id:=public.enqueue_app_notification(recipient.uid,v_event_key,
      case station.kind when 'water' then 'monitoring_water' else 'monitoring_rainfall' end,
      v_event_title,v_event_body,null,recipient.area,observation.severity,v_facts,observation.observed_at+interval '30 minutes');
    if v_notification_id is not null then
      update public.app_notification_events set details=v_facts,title=v_event_title,body=v_event_body,
        expires_at=observation.observed_at+interval '30 minutes' where id=v_notification_id;
      if not v_existed then v_created_count:=v_created_count+1; end if;
    end if;
  end loop;
  return v_created_count;
end;
$$;
revoke all on function public.queue_monitoring_station_events(text) from public,anon,authenticated;

create function public.queue_monitoring_preference_events() returns trigger
language plpgsql security definer set search_path='' as $$
declare station_id text;
begin
  if TG_OP='UPDATE' then
    if new.area is not distinct from old.area then return new; end if;
  end if;
  -- Cancel only this installation's old-town monitoring deliveries. Other
  -- installations of the same UID retain their independently selected towns.
  update public.app_notification_deliveries d set cancelled=true
    from public.app_notification_events e where d.notification_id=e.id and d.device_id=new.device_id
      and e.kind in ('monitoring_water','monitoring_rainfall') and e.area is distinct from new.area and d.delivered_at is null;
  for station_id in select o.station_id from public.monitoring_station_observations o
    where o.severity is not null and o.observed_at<=now() and o.observed_at>now()-interval '30 minutes'
  loop perform public.queue_monitoring_station_events(station_id); end loop;
  -- An explicit return to this town resumes its still-current undelivered row.
  -- Delivered episodes stay deduplicated; attempts and lease are never reset.
  update public.app_notification_deliveries q set cancelled=false
    from public.app_notification_events e,public.citizen_push_devices d
    where q.notification_id=e.id and q.device_id=new.device_id and d.id=q.device_id
      and e.recipient_uid=d.uid and q.cancelled and q.delivered_at is null
      and e.kind in ('monitoring_water','monitoring_rainfall') and e.area=new.area
      and public.app_push_role_allowed(d.uid,d.app_role)
      and public.app_notification_device_role_matches(e.id,d.app_role)
      and public.monitoring_app_notification_is_current(e.id);
  return new;
end;
$$;
revoke all on function public.queue_monitoring_preference_events() from public,anon,authenticated;
create trigger monitoring_preference_events after insert or update of area on public.citizen_weather_push_preferences
for each row execute function public.queue_monitoring_preference_events();

create function public.ingest_monitoring_snapshot(p_snapshot_id text,p_readings jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
<<ingest>>
declare
  item jsonb;
  station public.monitoring_station_catalogue%rowtype;
  previous public.monitoring_station_observations%rowtype;
  prior_snapshot public.monitoring_snapshot_ingestions%rowtype;
  observed_at timestamptz;
  measured double precision;
  thresholds jsonb;
  alert_m double precision; warning_m double precision; danger_m double precision;
  severity text; episode_id uuid;
  accepted integer:=0; ignored integer:=0; notifications integer:=0;
  payload_hash text;
  result jsonb;
begin
  if p_snapshot_id is null or p_snapshot_id<>btrim(p_snapshot_id) or char_length(p_snapshot_id) not between 1 and 200
    or jsonb_typeof(p_readings) is distinct from 'array' or jsonb_array_length(p_readings)>400
    or octet_length(p_readings::text)>262144 then
    raise exception 'Invalid monitoring snapshot.' using errcode='22023';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('rescuflow:monitoring-ingestion',0));
  payload_hash:=md5(p_readings::text);
  select * into prior_snapshot from public.monitoring_snapshot_ingestions where snapshot_id=p_snapshot_id;
  if found then
    if prior_snapshot.payload_hash is distinct from payload_hash then
      raise exception 'Snapshot ID already has different observations.' using errcode='PT409';
    end if;
    return prior_snapshot.result;
  end if;
  if exists(select 1 from jsonb_array_elements(p_readings) v group by v->>'stationId' having count(*)>1) then
    raise exception 'Duplicate station in monitoring snapshot.' using errcode='22023';
  end if;
  for item in select v from jsonb_array_elements(p_readings) v order by v->>'stationId'
  loop
    if jsonb_typeof(item) is distinct from 'object' or jsonb_typeof(item->'stationId') is distinct from 'string'
      or jsonb_typeof(item->'kind') is distinct from 'string' or jsonb_typeof(item->'stationName') is distinct from 'string'
      or jsonb_typeof(item->'lat') is distinct from 'number' or jsonb_typeof(item->'lng') is distinct from 'number'
      or exists(select 1 from jsonb_object_keys(item) k where k not in ('stationId','kind','stationName','lat','lng','value','observedAt','thresholds')) then
      raise exception 'Invalid monitoring record.' using errcode='22023';
    end if;
    select * into station from public.monitoring_station_catalogue where station_id=item->>'stationId';
    if not found or station.kind<>item->>'kind' or station.station_name<>item->>'stationName'
      or abs(station.latitude-(item->>'lat')::double precision)>0.000001
      or abs(station.longitude-(item->>'lng')::double precision)>0.000001 then
      raise exception 'Monitoring station identity mismatch.' using errcode='22023';
    end if;
    if jsonb_typeof(item->'value') is distinct from 'number' or jsonb_typeof(item->'observedAt') is distinct from 'string'
      or item->>'observedAt'!~'^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]{1,6})?(Z|[+-][0-9]{2}(:[0-9]{2})?)$' then
      ignored:=ignored+1; continue;
    end if;
    begin
      observed_at:=(item->>'observedAt')::timestamptz;
      measured:=(item->>'value')::double precision;
    exception when datetime_field_overflow or invalid_datetime_format or numeric_value_out_of_range then
      ignored:=ignored+1; continue;
    end;
    if observed_at>now() or measured=-9999 or not (measured>'-Infinity'::double precision and measured<'Infinity'::double precision)
      or (station.kind='rainfall' and measured<0) then ignored:=ignored+1; continue; end if;
    thresholds:=null;
    if station.kind='water' then
      if jsonb_typeof(item->'thresholds') is distinct from 'object'
        or jsonb_typeof(item->'thresholds'->'alertM') is distinct from 'number'
        or jsonb_typeof(item->'thresholds'->'warningM') is distinct from 'number'
        or jsonb_typeof(item->'thresholds'->'dangerM') is distinct from 'number' then ignored:=ignored+1; continue; end if;
      begin
        alert_m:=(item->'thresholds'->>'alertM')::double precision;
        warning_m:=(item->'thresholds'->>'warningM')::double precision;
        danger_m:=(item->'thresholds'->>'dangerM')::double precision;
      exception when numeric_value_out_of_range then ignored:=ignored+1; continue; end;
      if not ('-Infinity'::double precision<alert_m and alert_m<warning_m and warning_m<danger_m and danger_m<'Infinity'::double precision) then
        ignored:=ignored+1; continue;
      end if;
      thresholds:=jsonb_build_object('alertM',alert_m,'warningM',warning_m,'dangerM',danger_m);
    end if;
    select * into previous from public.monitoring_station_observations o where o.station_id=station.station_id for update;
    if found then
      if observed_at<previous.observed_at then ignored:=ignored+1; continue; end if;
      if observed_at=previous.observed_at then
        if measured is distinct from previous.value or thresholds is distinct from previous.thresholds then
          raise exception 'Conflicting observations for the same station time.' using errcode='PT409';
        end if;
        notifications:=notifications+public.queue_monitoring_station_events(station.station_id);
        accepted:=accepted+1; continue;
      end if;
    end if;
    severity:=null;
    if observed_at>now()-interval '30 minutes' then
      if station.kind='water' then
        if measured>=danger_m then severity:='danger'; elsif measured>=warning_m then severity:='warning'; end if;
      else
        if measured>30 then severity:='danger'; elsif measured>=11 then severity:='warning'; end if;
      end if;
    end if;
    episode_id:=null;
    if severity is not null then
      episode_id:=case when previous.severity=severity and previous.episode_id is not null and previous.observed_at>now()-interval '30 minutes'
        then previous.episode_id else gen_random_uuid() end;
    end if;
    insert into public.monitoring_station_observations(station_id,value,observed_at,thresholds,severity,episode_id,source_snapshot)
      values(station.station_id,measured,ingest.observed_at,ingest.thresholds,ingest.severity,ingest.episode_id,p_snapshot_id)
      on conflict on constraint monitoring_station_observations_pkey do update set value=excluded.value,observed_at=excluded.observed_at,thresholds=excluded.thresholds,
        severity=excluded.severity,episode_id=excluded.episode_id,source_snapshot=excluded.source_snapshot,updated_at=now();
    update public.app_notification_deliveries d set cancelled=true from public.app_notification_events e
      where d.notification_id=e.id and d.delivered_at is null and e.kind in ('monitoring_water','monitoring_rainfall')
        and e.details->>'stationId'=station.station_id and (episode_id is null or e.details->>'episodeId' is distinct from episode_id::text);
    notifications:=notifications+public.queue_monitoring_station_events(station.station_id);
    accepted:=accepted+1;
  end loop;
  result:=jsonb_build_object('snapshotId',p_snapshot_id,'accepted',accepted,'ignored',ignored,'notifications',notifications);
  insert into public.monitoring_snapshot_ingestions(snapshot_id,payload_hash,result) values(p_snapshot_id,ingest.payload_hash,ingest.result);
  return result;
end;
$$;
revoke all on function public.ingest_monitoring_snapshot(text,jsonb) from public,anon,authenticated;
grant execute on function public.ingest_monitoring_snapshot(text,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
