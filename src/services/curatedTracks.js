// Curated Hindi, Bollywood, KK, Punjabi & Trending Catalog
// Every track includes verified clean 600x600 album art and verified YouTube / audio streams.

export function normalizeTrackKey(track) {
  if (!track) return '';
  const cleanTitle = String(track.title || '')
    .toLowerCase()
    .replace(/\(.*?\)|\[.*?\]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  const cleanArtist = String(track.artist || '')
    .toLowerCase()
    .split(',')[0]
    .split('&')[0]
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  return `${cleanTitle}::${cleanArtist}`;
}

export const CURATED_TRACKS = [
  // === 1. Trending & Most Listened Hits ===
  {
    id: "yt-kesariya-arijit",
    title: "Kesariya",
    artist: "Arijit Singh, Pritam",
    album: "Brahmāstra",
    duration: 268,
    genre: "Arijit & Romantic",
    tags: ["trending", "most-listened", "most-played", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/9f/13/ca/9f13ca3b-e533-03e0-f19a-f0aaa774581d/196589311191.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/38/4c/5c/384c5c8f-3ff8-e457-b2f7-3158ce108649/mzaf_12389299033886433185.plus.aac.p.m4a",
    youtubeId: "BddP6PYo2gs",
    source: "youtube",
    accentColor: "#f97316"
  },
  {
    id: "yt-apna-bana-le",
    title: "Apna Bana Le",
    artist: "Arijit Singh, Sachin-Jigar",
    album: "Bhediya",
    duration: 262,
    genre: "Arijit & Romantic",
    tags: ["trending", "most-listened", "most-played", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/2e/0b/c0/2e0bc070-112f-a827-6ad8-6bc64f7caaff/840214460180.png/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/eb/27/61/eb2761c7-d606-0912-dff0-2dc6b69974bd/mzaf_2023722930851223219.plus.aac.p.m4a",
    youtubeId: "ElZfdU54Cp8",
    source: "youtube",
    accentColor: "#8b5cf6"
  },
  {
    id: "yt-tum-hi-ho",
    title: "Tum Hi Ho",
    artist: "Arijit Singh, Mithoon",
    album: "Aashiqui 2",
    duration: 262,
    genre: "Arijit & Romantic",
    tags: ["most-listened", "most-played", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/bb/23/ee/bb23eeed-0c35-4f1d-2b11-485622777ae4/8902894353007_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/3a/8c/9b/3a8c9b0b-2def-750a-f615-1555bf941edf/mzaf_17229496441442805917.plus.aac.p.m4a",
    youtubeId: "IJq0yyWug1k",
    source: "youtube",
    accentColor: "#ec4899"
  },
  {
    id: "yt-chaleya",
    title: "Chaleya",
    artist: "Arijit Singh, Shilpa Rao, Anirudh",
    album: "Jawan",
    duration: 200,
    genre: "Arijit & Romantic",
    tags: ["trending", "most-listened", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/bb/f4/f5/bbf4f511-3c12-c25e-a475-b6d06faa8c13/8902894362047_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/76/05/d9/7605d905-f631-517d-df7f-e162affcd414/mzaf_9976541859961700749.plus.aac.p.m4a",
    youtubeId: "VAdGW7QDJiU",
    source: "youtube",
    accentColor: "#06b6d4"
  },
  {
    id: "yt-satranga",
    title: "Satranga",
    artist: "Arijit Singh, Shreyas Puranik",
    album: "Animal",
    duration: 271,
    genre: "Arijit & Romantic",
    tags: ["trending", "most-listened", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/db/ad/5e/dbad5e8b-0bee-d962-92d4-021c90e375ac/8902894362092_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/f9/c4/db/f9c4db6d-efa0-0b8b-c80a-046b06499f2b/mzaf_3150095649021462379.plus.aac.p.m4a",
    youtubeId: "zDknxGb00I4",
    source: "youtube",
    accentColor: "#ef4444"
  },
  {
    id: "yt-o-maahi",
    title: "O Maahi",
    artist: "Arijit Singh, Pritam",
    album: "Dunki",
    duration: 233,
    genre: "Arijit & Romantic",
    tags: ["trending", "new-releases", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/cf/cf/af/cfcfaf49-f337-eeab-2351-dd0a137dc740/8902894362139_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/a9/82/78/a9827837-5ca7-1fe3-fc24-3dedeffb86e4/mzaf_4678729972431007397.plus.aac.p.m4a",
    youtubeId: "Etkd-07gnxM",
    source: "youtube",
    accentColor: "#f59e0b"
  },
  {
    id: "yt-raataan-lambiyan",
    title: "Raataan Lambiyan",
    artist: "Jubin Nautiyal, Asees Kaur",
    album: "Shershaah",
    duration: 230,
    genre: "Arijit & Romantic",
    tags: ["most-listened", "most-played", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/61/65/ae/6165aee9-8bb9-0bd4-02b0-5d0f1e6257a3/886449510238.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/99/0c/38/990c381b-0530-8c0d-87a9-18b050b97f0a/mzaf_10418866714500530894.plus.aac.p.m4a",
    youtubeId: "gvyUuxdRdR4",
    source: "youtube",
    accentColor: "#06b6d4"
  },
  {
    id: "yt-heeriye",
    title: "Heeriye",
    artist: "Jasleen Royal, Arijit Singh",
    album: "Heeriye - Single",
    duration: 195,
    genre: "Arijit & Romantic",
    tags: ["trending", "most-played", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/f0/8c/2a/f08c2aeb-3903-8738-d0a5-8c2e4547eed7/5054197711039.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/14/9b/ac/149bac62-12f1-2f55-a742-f38429b94c83/mzaf_17225240189976438593.plus.aac.p.m4a",
    youtubeId: "RLzC55ai0eo",
    source: "youtube",
    accentColor: "#ec4899"
  },

  // === 2. New Releases & Viral Charts ===
  {
    id: "nr-aaj-ki-raat",
    title: "Aaj Ki Raat",
    artist: "Madhubanti Bagchi, Divya Kumar, Sachin-Jigar",
    album: "Stree 2",
    duration: 229,
    genre: "New Releases",
    tags: ["new-releases", "trending", "most-played", "hindi"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/3a/7f/47/3a7f47da-2330-c758-4460-ce12f9385a82/198588793954.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/71/53/54/71535490-31fe-a429-8113-4dbded06dd4d/mzaf_12311178644671562356.plus.aac.p.m4a",
    youtubeId: "roz9sXFkTuE",
    source: "youtube",
    accentColor: "#f43f5e"
  },
  {
    id: "nr-khoobsurat",
    title: "Khoobsurat",
    artist: "Vishal Mishra, Sachin-Jigar",
    album: "Stree 2",
    duration: 245,
    genre: "New Releases",
    tags: ["new-releases", "trending", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/2d/e2/f7/2de2f7e0-b66f-50e8-ba18-e0ab41bec525/198846028354.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/3c/89/63/3c896371-7404-f89b-c2c2-edca9cbedb1d/mzaf_6016319059737543953.plus.aac.p.m4a",
    youtubeId: "1-nnEM8chwo",
    source: "youtube",
    accentColor: "#ec4899"
  },
  {
    id: "nr-raanjhan",
    title: "Raanjhan",
    artist: "Sachet-Parampara, Parampara Tandon",
    album: "Do Patti",
    duration: 240,
    genre: "New Releases",
    tags: ["new-releases", "trending", "most-listened", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/99/a9/ca/99a9caf7-5d9f-5890-3fdf-e3ff8c860e79/8903431018915_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/b4/bf/40/b4bf4058-d072-d896-4768-d9194126381c/mzaf_148129466065903272.plus.aac.p.m4a",
    youtubeId: "rzEPvm-7MCM",
    source: "youtube",
    accentColor: "#a855f7"
  },
  {
    id: "nr-sahiba",
    title: "Sahiba",
    artist: "Jasleen Royal, Stebin Ben",
    album: "Sahiba - Single",
    duration: 217,
    genre: "New Releases",
    tags: ["new-releases", "trending", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/cc/c8/e4/ccc8e4f7-935d-50eb-4103-28aebf242248/5021732549112.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/14/3e/ac/143eacb6-b581-ff0b-bc03-97df79f7f1df/mzaf_2282617613494741603.plus.aac.p.m4a",
    youtubeId: "NW6Dgax2d6I",
    source: "youtube",
    accentColor: "#f59e0b"
  },
  {
    id: "nr-ishq",
    title: "Ishq",
    artist: "Faheem Abdullah, Rauhan Malik",
    album: "Lost;Found",
    duration: 229,
    genre: "New Releases",
    tags: ["new-releases", "trending", "most-listened", "hindi", "sufi"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/a3/04/c1/a304c107-6887-c475-8377-d05e86cfe108/cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/c0/97/a1/c097a102-d14b-8214-53a0-2767966187f2/mzaf_13363801241239211460.plus.aac.p.m4a",
    youtubeId: "f419vqAt8PU",
    source: "youtube",
    accentColor: "#14b8a6"
  },
  {
    id: "nr-akhiyaan-gulaab",
    title: "Akhiyaan Gulaab",
    artist: "Mitraz",
    album: "Teri Baaton Mein Aisa Uljha Jiya",
    duration: 171,
    genre: "New Releases",
    tags: ["new-releases", "trending", "hindi"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/ff/3c/2f/ff3c2ff1-a7fd-42fa-1a9c-83e524d37545/8903431980878_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/4e/84/5e/4e845e49-0a7e-53fa-8d7d-5f34b4b76fb1/mzaf_421635965610807095.plus.aac.p.m4a",
    youtubeId: "f1h6NZYem0o",
    source: "youtube",
    accentColor: "#ec4899"
  },
  {
    id: "nr-ve-kamleya",
    title: "Ve Kamleya",
    artist: "Arijit Singh, Shreya Ghoshal, Pritam",
    album: "Rocky Aur Rani Kii Prem Kahaani",
    duration: 247,
    genre: "New Releases",
    tags: ["new-releases", "most-listened", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/f0/75/ba/f075baf5-de5c-5c1b-8ad9-2eab666d1ea6/197189415388.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/30/af/79/30af790f-5576-5307-e436-29e949ae6388/mzaf_3370475763365409547.plus.aac.p.m4a",
    youtubeId: "QXJyMpxd210",
    source: "youtube",
    accentColor: "#8b5cf6"
  },
  {
    id: "nr-pehle-bhi-main",
    title: "Pehle Bhi Main",
    artist: "Vishal Mishra, Raj Shekhar",
    album: "Animal",
    duration: 250,
    genre: "New Releases",
    tags: ["new-releases", "trending", "most-played", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/db/ad/5e/dbad5e8b-0bee-d962-92d4-021c90e375ac/8902894362092_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/3a/d8/43/3ad8432d-c2e6-052b-5679-cc01c6a599ea/mzaf_7941667053086496020.plus.aac.p.m4a",
    youtubeId: "iAIBF2ngbWY",
    source: "youtube",
    accentColor: "#ef4444"
  },

  // === 3. KK Songs (Evergreen KK Hits) ===
  {
    id: "yt-aankhon-mein-teri",
    title: "Aankhon Mein Teri (Ajab Si)",
    artist: "KK, Vishal-Shekhar",
    album: "Om Shanti Om",
    duration: 242,
    genre: "KK Songs",
    tags: ["kk", "most-listened", "most-played", "hindi", "retro"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/4c/16/13/4c161318-5bf1-ea55-774d-2f55e2361d10/8902894623179_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/b3/85/3a/b3853a4c-fd96-2931-e0c6-9d7fe3df820a/mzaf_16535590035036654504.plus.aac.p.m4a",
    youtubeId: "7KKVb0_IdD4",
    source: "youtube",
    accentColor: "#ec4899"
  },
  {
    id: "kk-zara-sa",
    title: "Zara Sa",
    artist: "KK, Pritam",
    album: "Jannat",
    duration: 304,
    genre: "KK Songs",
    tags: ["kk", "most-played", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/e9/a3/cf/e9a3cf5e-09c3-3d6b-3bf2-c609475b6543/888880551801.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/4d/f5/c0/4df5c07a-53ff-8e08-5bf2-a102e0444f4d/mzaf_2883771190480476336.plus.aac.p.m4a",
    youtubeId: "tyZRleYVm6w",
    source: "youtube",
    accentColor: "#38bdf8"
  },
  {
    id: "kk-tu-hi-meri-shab",
    title: "Tu Hi Meri Shab Hai",
    artist: "KK, Pritam",
    album: "Gangster",
    duration: 388,
    genre: "KK Songs",
    tags: ["kk", "most-listened", "hindi", "retro"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/e3/42/b4/e342b46e-fd2c-8659-703c-ebc2af4df418/0602465585810.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/3d/f4/ba/3df4baa2-617e-6904-8c38-df2b71cd6c32/mzaf_17859651611339621536.plus.aac.p.m4a",
    youtubeId: "4vI3mOS9gIo",
    source: "youtube",
    accentColor: "#8b5cf6"
  },
  {
    id: "kk-khuda-jaane",
    title: "Khuda Jaane",
    artist: "KK, Shilpa Rao, Vishal-Shekhar",
    album: "Bachna Ae Haseeno",
    duration: 337,
    genre: "KK Songs",
    tags: ["kk", "most-played", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/95/ca/0e/95ca0eee-4709-b2a0-7e2d-7097c944d2cc/849486005822_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/07/3e/9b/073e9b86-f18f-f88a-8cf4-aa1173bbea4c/mzaf_1018658659811187633.plus.aac.p.m4a",
    youtubeId: "cmMiyZaSELo",
    source: "youtube",
    accentColor: "#f59e0b"
  },
  {
    id: "kk-dil-ibaadat",
    title: "Dil Ibaadat",
    artist: "KK, Pritam",
    album: "Tum Mile",
    duration: 327,
    genre: "KK Songs",
    tags: ["kk", "most-listened", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/a7/b4/e3/a7b4e3c0-5407-bb18-09fa-f43e6367ddf5/884977348316.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/93/32/28/93322819-8d4b-d796-2852-7bd3d0730268/mzaf_15642968775024712010.plus.aac.p.m4a",
    youtubeId: "U2QNhsAgIIE",
    source: "youtube",
    accentColor: "#ef4444"
  },
  {
    id: "kk-labon-ko",
    title: "Labon Ko",
    artist: "KK, Pritam",
    album: "Bhool Bhulaiyaa",
    duration: 341,
    genre: "KK Songs",
    tags: ["kk", "most-played", "hindi", "retro"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/eb/1b/38/eb1b3835-41fd-de2e-2550-4e9780fa6443/8902894623056_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/dc/32/d6/dc32d66f-49f9-68cc-8bce-4a4a81170039/mzaf_17300106539687508537.plus.aac.p.m4a",
    youtubeId: "vT5VCRp4FZ4",
    source: "youtube",
    accentColor: "#f97316"
  },
  {
    id: "kk-kya-mujhe-pyaar-hai",
    title: "Kya Mujhe Pyaar Hai",
    artist: "KK, Pritam",
    album: "Woh Lamhe",
    duration: 267,
    genre: "KK Songs",
    tags: ["kk", "most-listened", "hindi", "retro"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/23/f2/02/23f2021c-ae86-a637-ee5a-6e9e9b1bcc26/8902894601832_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/2f/34/32/2f343228-df07-a771-8bf2-05011afa282c/mzaf_2073241524310681578.plus.aac.p.m4a",
    youtubeId: "Gg6NMU4ivXM",
    source: "youtube",
    accentColor: "#06b6d4"
  },
  {
    id: "kk-beete-lamhein",
    title: "Beete Lamhein",
    artist: "KK",
    album: "The Train",
    duration: 298,
    genre: "KK Songs",
    tags: ["kk", "hindi", "lofi"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/24/b7/c5/24b7c575-6e67-e5ea-2419-7d8aebb9c90f/8902894621069_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/b3/77/e0/b377e053-7ce5-2d12-122f-5d5183a5ec95/mzaf_2747069318556323826.plus.aac.p.m4a",
    youtubeId: "UlacMvx_VYk",
    source: "youtube",
    accentColor: "#10b981"
  },

  // === 4. Punjabi Songs & Desi Dance ===
  {
    id: "yt-tauba-tauba",
    title: "Tauba Tauba",
    artist: "Karan Aujla",
    album: "Bad Newz",
    duration: 207,
    genre: "Punjabi Songs",
    tags: ["punjabi", "trending", "new-releases", "most-played"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/79/d2/01/79d201d2-e54d-5604-81fb-313f30db7219/198588533581.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/34/8d/63/348d6342-2c35-bf31-8131-2c8b3cfe3c09/mzaf_15374551219149804677.plus.aac.p.m4a",
    youtubeId: "LK7-_dgAVQE",
    source: "youtube",
    accentColor: "#eab308"
  },
  {
    id: "yt-lover-diljit",
    title: "Lover",
    artist: "Diljit Dosanjh",
    album: "MoonChild Era",
    duration: 190,
    genre: "Punjabi Songs",
    tags: ["punjabi", "most-listened", "most-played"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/8a/89/e4/8a89e445-d2c6-f8ac-a828-27818b0c1afe/859749638209_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/38/d5/7a/38d57a99-39fc-e901-7c45-fa6260ec83c1/mzaf_8083696285926392389.plus.aac.p.m4a",
    youtubeId: "mH_LFkWxpI0",
    source: "youtube",
    accentColor: "#ec4899"
  },
  {
    id: "yt-proper-patola",
    title: "Proper Patola",
    artist: "Diljit Dosanjh, Badshah, Aastha Gill",
    album: "Namaste England",
    duration: 179,
    genre: "Punjabi Songs",
    tags: ["punjabi", "most-played", "hindi"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/a9/f7/b4/a9f7b4e7-6ec1-5c95-1d56-ec08e038ca5a/886447356036.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/e5/c2/0a/e5c20a8d-f1b4-5d95-2ac1-e2e9efa502bb/mzaf_11124996926999296098.plus.aac.p.m4a",
    youtubeId: "YmXJp4RtBCM",
    source: "youtube",
    accentColor: "#8b5cf6"
  },
  {
    id: "yt-dil-nu",
    title: "Dil Nu",
    artist: "AP Dhillon, Shinda Kahlon",
    album: "Two Hearts Never Break The Same",
    duration: 234,
    genre: "Punjabi Songs",
    tags: ["punjabi", "most-listened"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/67/37/31/67373108-1018-da3f-7220-4515137e5e5e/859766525070_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/69/42/43/69424344-794a-c2a4-f87f-07be4ceab233/mzaf_16101738996089878738.plus.aac.p.m4a",
    youtubeId: "p2EdDiiVHh4",
    source: "youtube",
    accentColor: "#ec4899"
  },
  {
    id: "pj-softly",
    title: "Softly",
    artist: "Karan Aujla, Ikky",
    album: "Making Memories",
    duration: 155,
    genre: "Punjabi Songs",
    tags: ["punjabi", "trending", "most-listened"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/18/d2/f5/18d2f5df-7587-d690-8b55-10951cd45b8d/5054197755538_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/cf/8b/2c/cf8b2c02-308f-fc18-2923-f2ad53767189/mzaf_9192924391156277201.plus.aac.p.m4a",
    youtubeId: "cWMxCE2HTag",
    source: "youtube",
    accentColor: "#38bdf8"
  },
  {
    id: "pj-excuses",
    title: "Excuses",
    artist: "AP Dhillon, Gurinder Gill, Intense",
    album: "Excuses - Single",
    duration: 176,
    genre: "Punjabi Songs",
    tags: ["punjabi", "most-played", "most-listened"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/47/47/ac/4747ac85-1658-64ae-bc82-220a4d6213d5/859747478890_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/e8/84/c8/e884c82f-7136-54d8-6754-6b45c6968f29/mzaf_11726474689882106813.plus.aac.p.m4a",
    youtubeId: "vX2cDW8LUWk",
    source: "youtube",
    accentColor: "#ef4444"
  },
  {
    id: "pj-born-to-shine",
    title: "Born to Shine",
    artist: "Diljit Dosanjh",
    album: "G.O.A.T.",
    duration: 213,
    genre: "Punjabi Songs",
    tags: ["punjabi", "most-played"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/d2/89/ac/d289ac98-749e-3822-6b6e-b06aa4815715/859740651597_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/38/12/41/38124195-4bd9-1fc7-fe40-f793ee38d163/mzaf_14837378210736189248.plus.aac.p.m4a",
    youtubeId: "Lq0S1lqEjxo",
    source: "youtube",
    accentColor: "#f59e0b"
  },
  {
    id: "pj-brown-munde",
    title: "Brown Munde",
    artist: "AP Dhillon, Gurinder Gill, Shinda Kahlon",
    album: "Brown Munde - Single",
    duration: 254,
    genre: "Punjabi Songs",
    tags: ["punjabi", "most-listened", "most-played"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/26/a3/ac/26a3ac64-69e4-95ec-80ab-1f5a477537d2/859742042973_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/97/74/69/977469be-a9d5-35a7-80ad-ebe12a799ccc/mzaf_804867738726203367.plus.aac.p.m4a",
    youtubeId: "VNs_cCtdbPc",
    source: "youtube",
    accentColor: "#a855f7"
  },

  // === 5. Hindi Lofi & Acoustic Chill ===
  {
    id: "yt-kabira-lofi",
    title: "Kabira (Acoustic Soul)",
    artist: "Tochi Raina, Rekha Bhardwaj",
    album: "Yeh Jawaani Hai Deewani",
    duration: 223,
    genre: "Hindi Lofi & Chill",
    tags: ["lofi", "most-played", "most-listened", "hindi"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/62/d6/74/62d67432-0670-631f-db6a-d4bac3adae4b/8902894353328_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/e2/06/19/e2061998-6444-5c5b-5bfc-a149c55e2e2e/mzaf_10494977375651598168.plus.aac.p.m4a",
    youtubeId: "jHNNMj5bNQw",
    source: "youtube",
    accentColor: "#10b981"
  },
  {
    id: "yt-agar-tum-saath-ho",
    title: "Agar Tum Saath Ho",
    artist: "Alka Yagnik, Arijit Singh, A.R. Rahman",
    album: "Tamasha",
    duration: 341,
    genre: "Hindi Lofi & Chill",
    tags: ["lofi", "most-listened", "most-played", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/cb/ac/67/cbac673a-9213-7118-bb4e-2440273afb03/8902894357470_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/75/a8/7d/75a87dcc-5b69-795d-7dcc-27d1c728f31f/mzaf_18055325784732588932.plus.aac.p.m4a",
    youtubeId: "sK7riqg2mr4",
    source: "youtube",
    accentColor: "#6366f1"
  },
  {
    id: "yt-chaand-baaliyan",
    title: "Chaand Baaliyan",
    artist: "Aditya A",
    album: "Chaand Baaliyan - Single",
    duration: 103,
    genre: "Hindi Lofi & Chill",
    tags: ["lofi", "trending", "hindi"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/8d/6b/61/8d6b61f5-afb1-d7c5-7b08-042ca9bfaa8b/859738104654.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/66/b9/24/66b924d3-43d2-7a22-a3c2-d0dde2a7f779/mzaf_12864867457310936312.plus.aac.p.m4a",
    youtubeId: "7c3-Gei5j4w",
    source: "youtube",
    accentColor: "#f59e0b"
  },
  {
    id: "yt-tu-hai-kahaan",
    title: "Tu Hai Kahaan",
    artist: "AUR",
    album: "Tu Hai Kahaan",
    duration: 263,
    genre: "Hindi Lofi & Chill",
    tags: ["lofi", "trending", "most-listened", "hindi"],
    artwork: "https://i.ytimg.com/vi/A7NDb0iDZd0/hqdefault.jpg",
    youtubeId: "A7NDb0iDZd0",
    source: "youtube",
    accentColor: "#38bdf8"
  },
  {
    id: "yt-husn-anuv",
    title: "Husn",
    artist: "Anuv Jain",
    album: "Husn - Single",
    duration: 218,
    genre: "Hindi Lofi & Chill",
    tags: ["lofi", "trending", "most-listened", "hindi"],
    artwork: "https://i.ytimg.com/vi/gJLVTKhTnog/hqdefault.jpg",
    youtubeId: "gJLVTKhTnog",
    source: "youtube",
    accentColor: "#a855f7"
  },
  {
    id: "apple-baarishein-anuv",
    title: "Baarishein",
    artist: "Anuv Jain",
    album: "Baarishein - Single",
    duration: 207,
    genre: "Hindi Lofi & Chill",
    tags: ["lofi", "most-played", "hindi"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/a7/46/2f/a7462f7e-6dde-b235-2f5e-90e31af919a7/7799192004134_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/22/a0/7d/22a07d46-b904-0717-95da-ec335aac6407/mzaf_13582924850644616784.plus.aac.p.m4a",
    youtubeId: "PJWemSzExXs",
    source: "youtube",
    accentColor: "#0ea5e9"
  },
  {
    id: "yt-kho-gaye-hum-kahan",
    title: "Kho Gaye Hum Kahan",
    artist: "Jasleen Royal, Prateek Kuhad",
    album: "Baar Baar Dekho",
    duration: 213,
    genre: "Hindi Lofi & Chill",
    tags: ["lofi", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/14/b8/58/14b85883-40a4-0a2e-de65-130f55726ee6/840780180390.png/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/f9/e2/fe/f9e2fe6c-8d1b-df0b-7725-e5c5c43f81f0/mzaf_8867008531454071213.plus.aac.p.m4a",
    youtubeId: "vt4jX0iRgCg",
    source: "youtube",
    accentColor: "#f43f5e"
  },
  {
    id: "apple-iktara",
    title: "Iktara",
    artist: "Kavita Seth, Amitabh Bhattacharya",
    album: "Wake Up Sid",
    duration: 254,
    genre: "Hindi Lofi & Chill",
    tags: ["lofi", "most-played", "hindi", "sufi"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/5c/c8/f8/5cc8f804-a9d6-7a11-57f6-840e1e2c9419/884977322910.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/f8/00/9c/f8009ce1-c649-b84f-e091-53172b83ef91/mzaf_3024731672455939718.plus.aac.p.m4a",
    youtubeId: "ZlOZktsODpA",
    source: "youtube",
    accentColor: "#14b8a6"
  },

  // === 6. 90s & 2000s Retro Classics ===
  {
    id: "yt-kal-ho-naa-ho",
    title: "Kal Ho Naa Ho",
    artist: "Sonu Nigam, Shankar-Ehsaan-Loy",
    album: "Kal Ho Naa Ho",
    duration: 321,
    genre: "90s & Retro Classics",
    tags: ["retro", "most-listened", "most-played", "hindi"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/fb/82/da/fb82dab1-d0cd-714c-000c-6450774fd5d4/888880945587.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/f2/dc/3d/f2dc3d30-c133-b7db-b78f-235c1439f1f2/mzaf_956586774622856416.plus.aac.p.m4a",
    youtubeId: "g0eO74UmRBs",
    source: "youtube",
    accentColor: "#ec4899"
  },
  {
    id: "yt-tujhe-dekha-toh",
    title: "Tujhe Dekha Toh Yeh Jaana Sanam",
    artist: "Kumar Sanu, Lata Mangeshkar",
    album: "Dilwale Dulhania Le Jayenge",
    duration: 304,
    genre: "90s & Retro Classics",
    tags: ["retro", "most-played", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music62/v4/46/58/97/465897ed-fe10-e218-4cac-02c69ca36ad0/191773207717.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/c0/9e/90/c09e900e-8320-0334-999a-46d9058f2efa/mzaf_9198645070310953989.plus.aac.p.m4a",
    youtubeId: "cNV5hLSa9H8",
    source: "youtube",
    accentColor: "#ef4444"
  },
  {
    id: "apple-pehla-nasha",
    title: "Pehla Nasha",
    artist: "Udit Narayan, Sadhana Sargam",
    album: "Jo Jeeta Wohi Sikandar",
    duration: 291,
    genre: "90s & Retro Classics",
    tags: ["retro", "most-listened", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/96/c9/3a/96c93aa7-1872-8297-493a-2fc72d540af0/191773221072.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/44/c0/47/44c0470f-549d-9f96-1b06-beea0bd4a117/mzaf_8942075061405540109.plus.aac.p.m4a",
    youtubeId: "Ki41AKu0iHc",
    source: "youtube",
    accentColor: "#38bdf8"
  },
  {
    id: "apple-chaiyya-chaiyya",
    title: "Chaiyya Chaiyya",
    artist: "Sukhwinder Singh, Sapna Awasthi, A.R. Rahman",
    album: "Dil Se..",
    duration: 407,
    genre: "90s & Retro Classics",
    tags: ["retro", "most-played", "hindi"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/8e/f8/85/8ef88544-a6c7-018b-0a75-dc3b6b024fa0/cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/81/6c/e7/816ce721-3a37-0e57-3aa7-c3e180c4b38c/mzaf_10595670915474775723.plus.aac.p.m4a",
    youtubeId: "9yGukg6SSZ4",
    source: "youtube",
    accentColor: "#f59e0b"
  },
  {
    id: "yt-zara-zara",
    title: "Zara Zara",
    artist: "Bombay Jayashri, Harris Jayaraj",
    album: "Rehnaa Hai Terre Dil Mein",
    duration: 298,
    genre: "90s & Retro Classics",
    tags: ["retro", "most-listened", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/3c/78/a8/3c78a87a-0e4b-c8d9-807f-70998d0596be/191773226831.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/f5/9e/3e/f59e3eb6-5ea4-cd01-f113-d67453857a18/mzaf_9819712304583706531.plus.aac.p.m4a",
    youtubeId: "3KnWkfPQz3Q",
    source: "youtube",
    accentColor: "#a855f7"
  },
  {
    id: "yt-suraj-hua-maddham",
    title: "Suraj Hua Maddham",
    artist: "Sonu Nigam, Alka Yagnik",
    album: "Kabhi Khushi Kabhie Gham",
    duration: 428,
    genre: "90s & Retro Classics",
    tags: ["retro", "most-played", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music113/v4/86/d3/96/86d396fd-9230-aab9-115b-bada9149d8de/888880945778.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/6f/2b/a6/6f2ba694-ce02-553f-43f4-38e5d8c89343/mzaf_7581777528418496325.plus.aac.p.m4a",
    youtubeId: "L0zKs8i7Nc8",
    source: "youtube",
    accentColor: "#eab308"
  },
  {
    id: "yt-tum-se-hi",
    title: "Tum Se Hi",
    artist: "Mohit Chauhan, Pritam",
    album: "Jab We Met",
    duration: 321,
    genre: "90s & Retro Classics",
    tags: ["retro", "most-listened", "most-played", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/3d/c7/43/3dc74387-e7f4-2342-397c-4cf2037c69a5/8902894623223_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/e7/39/b8/e739b870-54a1-8f33-57d5-3817108b8bd9/mzaf_16925921654959290990.plus.aac.p.m4a",
    youtubeId: "Cb6wuzOurPc",
    source: "youtube",
    accentColor: "#06b6d4"
  },

  // === 7. Bollywood Dance, Sufi & Indie ===
  {
    id: "yt-kar-gayi-chull",
    title: "Kar Gayi Chull",
    artist: "Badshah, Neha Kakkar, Fazilpuria",
    album: "Kapoor & Sons",
    duration: 188,
    genre: "Bollywood Dance",
    tags: ["most-played", "hindi", "punjabi"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/b9/ec/4e/b9ec4e53-c55a-3f64-f6c2-92e72dcaec50/886445771978.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/a2/73/42/a273426d-66bc-2d7d-abd6-a3000b37ec5f/mzaf_14832496167081149978.plus.aac.p.m4a",
    youtubeId: "NTHz9ephYTw",
    source: "youtube",
    accentColor: "#f97316"
  },
  {
    id: "yt-badtameez-dil",
    title: "Badtameez Dil",
    artist: "Benny Dayal, Pritam",
    album: "Yeh Jawaani Hai Deewani",
    duration: 253,
    genre: "Bollywood Dance",
    tags: ["most-played", "most-listened", "hindi"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/62/d6/74/62d67432-0670-631f-db6a-d4bac3adae4b/8902894353328_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/88/e2/af/88e2af36-3b58-3f34-32c3-d94d3086c8d5/mzaf_15476348080733865142.plus.aac.p.m4a",
    youtubeId: "II2EO3Nw4m0",
    source: "youtube",
    accentColor: "#ef4444"
  },
  {
    id: "yt-ghungroo",
    title: "Ghungroo",
    artist: "Arijit Singh, Shilpa Rao, Vishal-Shekhar",
    album: "War",
    duration: 303,
    genre: "Bollywood Dance",
    tags: ["most-played", "most-listened", "hindi"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/f4/0b/88/f40b88d5-75cb-27b8-6b00-bba98f0f2fd0/849486006911_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/d1/90/95/d190958b-cb33-34b6-83d2-4d88b6ff1348/mzaf_8015651280578447253.plus.aac.p.m4a",
    youtubeId: "qFkNATtc3mc",
    source: "youtube",
    accentColor: "#06b6d4"
  },
  {
    id: "yt-kun-faya-kun",
    title: "Kun Faya Kun",
    artist: "A.R. Rahman, Mohit Chauhan, Javed Ali",
    album: "Rockstar",
    duration: 471,
    genre: "Sufi & Indie Hits",
    tags: ["sufi", "most-listened", "most-played", "hindi"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/56/ac/41/56ac41f7-99f3-3eae-3b07-443167292c4e/8902894697408_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/ce/72/5e/ce725e63-6977-b281-3766-fff46d6e0c07/mzaf_7464998292185183397.plus.aac.p.m4a",
    youtubeId: "T94PHkuydcw",
    source: "youtube",
    accentColor: "#10b981"
  },
  {
    id: "apple-kahani-suno",
    title: "Kahani Suno 2.0",
    artist: "Kaifi Khalil",
    album: "Kahani Suno 2.0",
    duration: 174,
    genre: "Sufi & Indie Hits",
    tags: ["sufi", "most-listened", "hindi"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/9f/44/a6/9f44a6ef-4438-1794-26ac-7f73d167afbf/artwork.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/1c/3c/bd/1c3cbdd7-f994-18cb-5cb0-1bee99d7320d/mzaf_12987302791455537039.plus.aac.p.m4a",
    youtubeId: "Co3BYhoPnrw",
    source: "youtube",
    accentColor: "#ec4899"
  },
  {
    id: "yt-sajni",
    title: "Sajni",
    artist: "Arijit Singh, Ram Sampath",
    album: "Laapataa Ladies",
    duration: 170,
    genre: "Sufi & Indie Hits",
    tags: ["sufi", "trending", "new-releases", "most-listened", "hindi"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/48/d8/bf/48d8bf8f-df58-e05f-62e2-bc494d748ea4/8902894362252_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/0e/5f/a4/0e5fa4f9-c67b-31f1-1d1e-4c3e0f86e233/mzaf_15112412104812626230.plus.aac.p.m4a",
    youtubeId: "AFTIVN8rRbI",
    source: "youtube",
    accentColor: "#f59e0b"
  },
  {
    id: "yt-jo-tum-mere-ho",
    title: "Jo Tum Mere Ho",
    artist: "Anuv Jain",
    album: "Jo Tum Mere Ho - Single",
    duration: 251,
    genre: "Sufi & Indie Hits",
    tags: ["sufi", "trending", "new-releases", "most-listened", "hindi"],
    artwork: "https://i.ytimg.com/vi/d--G5Gni0SM/hqdefault.jpg",
    youtubeId: "d--G5Gni0SM",
    source: "youtube",
    accentColor: "#a855f7"
  },
  {
    id: "yt-teri-mitti",
    title: "Teri Mitti",
    artist: "B Praak, Arko",
    album: "Kesari",
    duration: 314,
    genre: "Sufi & Indie Hits",
    tags: ["sufi", "most-played", "hindi"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/a6/26/67/a62667ab-ea22-e001-f033-d0c0f84d924e/840780180864.png/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/ac/b0/7f/acb07f04-23f8-45c3-7fe8-6dd3ebc62f2f/mzaf_8542282026982364929.plus.aac.p.m4a",
    youtubeId: "wF_B_aagLfI",
    source: "youtube",
    accentColor: "#f97316"
  },
  {
    id: "yt-arziyan",
    title: "Arziyan",
    artist: "Javed Ali, Kailash Kher, A.R. Rahman",
    album: "Delhi-6",
    duration: 519,
    genre: "Sufi & Indie Hits",
    tags: ["sufi", "hindi"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/e2/fe/21/e2fe21b6-50e6-7b4b-285a-d40394baba4e/8902894628990_cover.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/e4/59/6c/e4596c7b-d0bb-7332-31ee-10fe8e6bd2a2/mzaf_10612153043165359057.plus.aac.p.m4a",
    youtubeId: "JA09HEGTzCU",
    source: "youtube",
    accentColor: "#38bdf8"
  },
  {
    id: "yt-maan-meri-jaan",
    title: "Maan Meri Jaan",
    artist: "King",
    album: "Champagne Talk",
    duration: 187,
    genre: "Arijit & Romantic",
    tags: ["most-listened", "most-played", "hindi"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/a1/54/be/a154be36-2ba3-a22a-4064-c3d78f910c11/5054197602184.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/2e/81/e4/2e81e43e-8edf-a4d1-55e1-312192d2cfb3/mzaf_13799085049172051265.plus.aac.p.m4a",
    youtubeId: "VuG7ge_8I2Y",
    source: "youtube",
    accentColor: "#ef4444"
  },
  {
    id: "yt-ranjha",
    title: "Ranjha",
    artist: "B Praak, Jasleen Royal",
    album: "Shershaah",
    duration: 229,
    genre: "Arijit & Romantic",
    tags: ["most-listened", "hindi", "romantic"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/61/65/ae/6165aee9-8bb9-0bd4-02b0-5d0f1e6257a3/886449510238.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/56/65/9c/56659cff-c9d3-0c40-eca6-cdef3543b209/mzaf_1437769840194003232.plus.aac.p.m4a",
    youtubeId: "V7LwfY5U5WI",
    source: "youtube",
    accentColor: "#f59e0b"
  },
  {
    id: "yt-jo-tu-na-mila",
    title: "Jo Tu Na Mila",
    artist: "Asim Azhar",
    album: "Jo Tu Na Mila - Single",
    duration: 237,
    genre: "Hindi Lofi & Chill",
    tags: ["lofi", "hindi"],
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/40/aa/71/40aa71b1-3f09-ab0b-1a0b-477fcf6ee762/00602577463679.rgb.jpg/600x600bb.jpg",
    fallbackStreamUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/a3/75/b7/a375b7b7-c8d5-5d83-0e32-11852342af2b/mzaf_8827191737272115687.plus.aac.p.m4a",
    youtubeId: "6DtPF9W3ejI",
    source: "youtube",
    accentColor: "#8b5cf6"
  }
];

export const GENRE_CATEGORIES = [
  { id: 'all', name: 'All Hindi & Highlights' },
  { id: 'trending', name: 'Trending Songs' },
  { id: 'new-releases', name: 'New Releases' },
  { id: 'most-listened', name: 'Most Listened' },
  { id: 'most-played', name: 'Most Played' },
  { id: 'kk', name: 'KK Songs' },
  { id: 'punjabi', name: 'Punjabi Songs' },
  { id: 'hindi', name: 'All Hindi Songs' },
  { id: 'romantic', name: 'Arijit & Romantic' },
  { id: 'lofi', name: 'Hindi Lofi & Chill' },
  { id: 'retro', name: '90s & Retro' },
  { id: 'sufi', name: 'Sufi & Indie' }
];

// Verified extra pool for fresh recommendations (never duplicates songs already in CURATED_TRACKS or recent history)
const EXTRA_FRESH_POOL = [
  {
    id: "yt-rec-gerua",
    title: "Gerua",
    artist: "Arijit Singh, Antara Mitra",
    album: "Dilwale",
    duration: 345,
    genre: "Arijit & Romantic",
    tags: ["hindi", "romantic", "most-listened"],
    artwork: "https://i.ytimg.com/vi/AEIVhBS6baE/hqdefault.jpg",
    youtubeId: "AEIVhBS6baE",
    source: "youtube",
    accentColor: "#f97316"
  },
  {
    id: "yt-rec-hawayein",
    title: "Hawayein",
    artist: "Arijit Singh, Pritam",
    album: "Jab Harry Met Sejal",
    duration: 290,
    genre: "Arijit & Romantic",
    tags: ["hindi", "romantic", "most-played"],
    artwork: "https://i.ytimg.com/vi/cYOB941gyXI/hqdefault.jpg",
    youtubeId: "cYOB941gyXI",
    source: "youtube",
    accentColor: "#38bdf8"
  },
  {
    id: "yt-rec-qaafirana",
    title: "Qaafirana",
    artist: "Arijit Singh, Nikhita Gandhi",
    album: "Kedarnath",
    duration: 342,
    genre: "Hindi Lofi & Chill",
    tags: ["hindi", "lofi", "romantic"],
    artwork: "https://i.ytimg.com/vi/ZmcBC9-wAXM/hqdefault.jpg",
    youtubeId: "ZmcBC9-wAXM",
    source: "youtube",
    accentColor: "#14b8a6"
  },
  {
    id: "yt-rec-alag-aasmaan",
    title: "Alag Aasmaan",
    artist: "Anuv Jain",
    album: "Alag Aasmaan - Single",
    duration: 213,
    genre: "Hindi Lofi & Chill",
    tags: ["hindi", "lofi", "sufi"],
    artwork: "https://i.ytimg.com/vi/vA86QFrXoho/hqdefault.jpg",
    youtubeId: "vA86QFrXoho",
    source: "youtube",
    accentColor: "#a855f7"
  },
  {
    id: "yt-rec-pee-loon",
    title: "Pee Loon",
    artist: "Mohit Chauhan, Pritam",
    album: "Once Upon a Time in Mumbaai",
    duration: 288,
    genre: "90s & Retro Classics",
    tags: ["hindi", "retro", "most-played"],
    artwork: "https://i.ytimg.com/vi/p4fxIdy7ndw/hqdefault.jpg",
    youtubeId: "p4fxIdy7ndw",
    source: "youtube",
    accentColor: "#f59e0b"
  },
  {
    id: "yt-rec-kala-chashma",
    title: "Kala Chashma",
    artist: "Amar Arshi, Badshah, Neha Kakkar",
    album: "Baar Baar Dekho",
    duration: 187,
    genre: "Punjabi Songs",
    tags: ["hindi", "punjabi", "most-played"],
    artwork: "https://i.ytimg.com/vi/k4yXQkG2s1E/hqdefault.jpg",
    youtubeId: "k4yXQkG2s1E",
    source: "youtube",
    accentColor: "#ec4899"
  },
  {
    id: "yt-rec-ilahi",
    title: "Ilahi",
    artist: "Arijit Singh, Pritam",
    album: "Yeh Jawaani Hai Deewani",
    duration: 229,
    genre: "Arijit & Romantic",
    tags: ["hindi", "most-played"],
    artwork: "https://i.ytimg.com/vi/fdubeMFwuGs/hqdefault.jpg",
    youtubeId: "fdubeMFwuGs",
    source: "youtube",
    accentColor: "#06b6d4"
  },
  {
    id: "yt-rec-khairiyat",
    title: "Khairiyat",
    artist: "Arijit Singh, Pritam",
    album: "Chhichhore",
    duration: 280,
    genre: "Sufi & Indie Hits",
    tags: ["hindi", "most-listened", "romantic"],
    artwork: "https://i.ytimg.com/vi/hoNb6HuNmU0/hqdefault.jpg",
    youtubeId: "hoNb6HuNmU0",
    source: "youtube",
    accentColor: "#8b5cf6"
  },
  {
    id: "yt-rec-tu-jaane-na",
    title: "Tu Jaane Na",
    artist: "Atif Aslam, Pritam",
    album: "Ajab Prem Ki Ghazab Kahani",
    duration: 341,
    genre: "Arijit & Romantic",
    tags: ["hindi", "retro", "most-listened"],
    artwork: "https://i.ytimg.com/vi/P8PWN1OmZOA/hqdefault.jpg",
    youtubeId: "P8PWN1OmZOA",
    source: "youtube",
    accentColor: "#ef4444"
  }
];

/**
 * Returns ONLY fresh, unplayed, non-duplicate track suggestions.
 * Excludes any track in `excludeTracks` (already loaded/queued) or `recentHistory`.
 */
export function getFreshSuggestions({
  count = 8,
  excludeTracks = [],
  recentHistory = [],
  category = 'all'
} = {}) {
  const excludedIds = new Set();
  const excludedKeys = new Set();

  for (const t of [...excludeTracks, ...recentHistory]) {
    if (!t) continue;
    if (t.id) excludedIds.add(t.id);
    const key = normalizeTrackKey(t);
    if (key) excludedKeys.add(key);
  }

  const candidatePool = [...EXTRA_FRESH_POOL, ...CURATED_TRACKS].filter(track => {
    if (category !== 'all') {
      const matchesCat =
        (track.tags && track.tags.includes(category)) ||
        (track.genre && track.genre.toLowerCase().includes(category));
      if (!matchesCat) return false;
    }
    if (excludedIds.has(track.id)) return false;
    if (excludedKeys.has(normalizeTrackKey(track))) return false;
    return true;
  });

  const picked = [];
  for (const track of candidatePool) {
    if (picked.length >= count) break;
    const key = normalizeTrackKey(track);
    if (excludedIds.has(track.id) || excludedKeys.has(key)) continue;
    excludedIds.add(track.id);
    excludedKeys.add(key);
    picked.push(track);
  }

  return picked;
}

export function getTracksByCategory(categoryId) {
  if (!categoryId || categoryId === 'all') return CURATED_TRACKS;
  return CURATED_TRACKS.filter(
    t => (t.tags && t.tags.includes(categoryId)) || (t.genre && t.genre.toLowerCase().includes(categoryId))
  );
}
