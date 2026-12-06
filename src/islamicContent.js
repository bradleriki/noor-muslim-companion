/* =============================================================
   Content for Noor's daily-practice tools: the 99 Names, adhkar,
   duas and the Shahada.

   - Quran passages: src/data/quranPassages.json (Uthmani text from
     The Noble Qur'an Encyclopedia via quran-json, CC BY-SA 4.0;
     see scripts/extract-quran.py).
   - Hadith supplications: standard wording of the narrations cited
     in each `ref`. English renderings are Noor's own.
   Please have changes here checked by someone with knowledge.
   ============================================================= */
import Q from './data/quranPassages.json';

const quran = (id, en, extra = {}) => ({ ar: Q[id].ar, en, ref: Q[id].ref, quran: true, ...extra });

/* ---------------- 99 Names (the list narrated by at-Tirmidhi) ---------------- */
export const NAMES_99 = [
  ['الرَّحْمَٰنُ', 'Ar-Rahman', 'The Entirely Merciful'],
  ['الرَّحِيمُ', 'Ar-Rahim', 'The Especially Merciful'],
  ['الْمَلِكُ', 'Al-Malik', 'The King, the Sovereign'],
  ['الْقُدُّوسُ', 'Al-Quddus', 'The Most Pure, the Holy'],
  ['السَّلَامُ', 'As-Salam', 'The Source of Peace'],
  ['الْمُؤْمِنُ', "Al-Mu'min", 'The Giver of Security and Faith'],
  ['الْمُهَيْمِنُ', 'Al-Muhaymin', 'The Guardian, the Overseer'],
  ['الْعَزِيزُ', "Al-'Aziz", 'The Almighty'],
  ['الْجَبَّارُ', 'Al-Jabbar', 'The Compeller, the Restorer'],
  ['الْمُتَكَبِّرُ', 'Al-Mutakabbir', 'The Supreme in Greatness'],
  ['الْخَالِقُ', 'Al-Khaliq', 'The Creator'],
  ['الْبَارِئُ', "Al-Bari'", 'The Maker, who brings into being'],
  ['الْمُصَوِّرُ', 'Al-Musawwir', 'The Fashioner of Forms'],
  ['الْغَفَّارُ', 'Al-Ghaffar', 'The Ever-Forgiving'],
  ['الْقَهَّارُ', 'Al-Qahhar', 'The All-Prevailing'],
  ['الْوَهَّابُ', 'Al-Wahhab', 'The Bestower'],
  ['الرَّزَّاقُ', 'Ar-Razzaq', 'The Provider'],
  ['الْفَتَّاحُ', 'Al-Fattah', 'The Opener, the Judge'],
  ['الْعَلِيمُ', "Al-'Alim", 'The All-Knowing'],
  ['الْقَابِضُ', 'Al-Qabid', 'The Withholder'],
  ['الْبَاسِطُ', 'Al-Basit', 'The Extender'],
  ['الْخَافِضُ', 'Al-Khafid', 'The Abaser'],
  ['الرَّافِعُ', "Ar-Rafi'", 'The Exalter'],
  ['الْمُعِزُّ', "Al-Mu'izz", 'The Giver of Honour'],
  ['الْمُذِلُّ', 'Al-Mudhill', 'The Giver of Dishonour'],
  ['السَّمِيعُ', "As-Sami'", 'The All-Hearing'],
  ['الْبَصِيرُ', 'Al-Basir', 'The All-Seeing'],
  ['الْحَكَمُ', 'Al-Hakam', 'The Judge'],
  ['الْعَدْلُ', "Al-'Adl", 'The Utterly Just'],
  ['اللَّطِيفُ', 'Al-Latif', 'The Subtle, the Kind'],
  ['الْخَبِيرُ', 'Al-Khabir', 'The All-Aware'],
  ['الْحَلِيمُ', 'Al-Halim', 'The Forbearing'],
  ['الْعَظِيمُ', "Al-'Azim", 'The Magnificent'],
  ['الْغَفُورُ', 'Al-Ghafur', 'The All-Forgiving'],
  ['الشَّكُورُ', 'Ash-Shakur', 'The Most Appreciative'],
  ['الْعَلِيُّ', "Al-'Aliyy", 'The Most High'],
  ['الْكَبِيرُ', 'Al-Kabir', 'The Most Great'],
  ['الْحَفِيظُ', 'Al-Hafiz', 'The Preserver'],
  ['الْمُقِيتُ', 'Al-Muqit', 'The Nourisher, the Sustainer'],
  ['الْحَسِيبُ', 'Al-Hasib', 'The Reckoner, the Sufficient'],
  ['الْجَلِيلُ', 'Al-Jalil', 'The Majestic'],
  ['الْكَرِيمُ', 'Al-Karim', 'The Most Generous'],
  ['الرَّقِيبُ', 'Ar-Raqib', 'The Watchful'],
  ['الْمُجِيبُ', 'Al-Mujib', 'The Responsive One'],
  ['الْوَاسِعُ', "Al-Wasi'", 'The All-Encompassing'],
  ['الْحَكِيمُ', 'Al-Hakim', 'The All-Wise'],
  ['الْوَدُودُ', 'Al-Wadud', 'The Most Loving'],
  ['الْمَجِيدُ', 'Al-Majid', 'The Most Glorious'],
  ['الْبَاعِثُ', "Al-Ba'ith", 'The Resurrector'],
  ['الشَّهِيدُ', 'Ash-Shahid', 'The Witness'],
  ['الْحَقُّ', 'Al-Haqq', 'The Truth'],
  ['الْوَكِيلُ', 'Al-Wakil', 'The Trustee, the Disposer of Affairs'],
  ['الْقَوِيُّ', 'Al-Qawiyy', 'The All-Strong'],
  ['الْمَتِينُ', 'Al-Matin', 'The Firm'],
  ['الْوَلِيُّ', 'Al-Waliyy', 'The Protecting Friend'],
  ['الْحَمِيدُ', 'Al-Hamid', 'The Praiseworthy'],
  ['الْمُحْصِي', 'Al-Muhsi', 'The One who counts all things'],
  ['الْمُبْدِئُ', "Al-Mubdi'", 'The Originator'],
  ['الْمُعِيدُ', "Al-Mu'id", 'The Restorer'],
  ['الْمُحْيِي', 'Al-Muhyi', 'The Giver of Life'],
  ['الْمُمِيتُ', 'Al-Mumit', 'The Bringer of Death'],
  ['الْحَيُّ', 'Al-Hayy', 'The Ever-Living'],
  ['الْقَيُّومُ', 'Al-Qayyum', 'The Sustainer of all existence'],
  ['الْوَاجِدُ', 'Al-Wajid', 'The Perceiver, who lacks nothing'],
  ['الْمَاجِدُ', 'Al-Majid', 'The Noble, the Illustrious'],
  ['الْوَاحِدُ', 'Al-Wahid', 'The One'],
  ['الْأَحَدُ', 'Al-Ahad', 'The Unique, the Only One'],
  ['الصَّمَدُ', 'As-Samad', 'The Eternal Refuge'],
  ['الْقَادِرُ', 'Al-Qadir', 'The All-Capable'],
  ['الْمُقْتَدِرُ', 'Al-Muqtadir', 'The All-Powerful'],
  ['الْمُقَدِّمُ', 'Al-Muqaddim', 'The One who brings forward'],
  ['الْمُؤَخِّرُ', "Al-Mu'akhkhir", 'The One who delays'],
  ['الْأَوَّلُ', 'Al-Awwal', 'The First'],
  ['الْآخِرُ', 'Al-Akhir', 'The Last'],
  ['الظَّاهِرُ', 'Az-Zahir', 'The Manifest, the Most High'],
  ['الْبَاطِنُ', 'Al-Batin', 'The Hidden, the Most Near'],
  ['الْوَالِي', 'Al-Wali', 'The Governor'],
  ['الْمُتَعَالِي', "Al-Muta'ali", 'The Supremely Exalted'],
  ['الْبَرُّ', 'Al-Barr', 'The Source of Goodness'],
  ['التَّوَّابُ', 'At-Tawwab', 'The Accepter of Repentance'],
  ['الْمُنْتَقِمُ', 'Al-Muntaqim', 'The Avenger'],
  ['الْعَفُوُّ', "Al-'Afuww", 'The Pardoner'],
  ['الرَّءُوفُ', "Ar-Ra'uf", 'The Most Kind'],
  ['مَالِكُ الْمُلْكِ', 'Malik al-Mulk', 'Owner of all Sovereignty'],
  ['ذُو الْجَلَالِ وَالْإِكْرَامِ', 'Dhul-Jalali wal-Ikram', 'Possessor of Majesty and Honour'],
  ['الْمُقْسِطُ', 'Al-Muqsit', 'The Equitable'],
  ['الْجَامِعُ', "Al-Jami'", 'The Gatherer'],
  ['الْغَنِيُّ', 'Al-Ghaniyy', 'The Self-Sufficient'],
  ['الْمُغْنِي', 'Al-Mughni', 'The Enricher'],
  ['الْمَانِعُ', "Al-Mani'", 'The Preventer'],
  ['الضَّارُّ', 'Ad-Darr', 'The One who allows harm'],
  ['النَّافِعُ', "An-Nafi'", 'The One who benefits'],
  ['النُّورُ', 'An-Nur', 'The Light'],
  ['الْهَادِي', 'Al-Hadi', 'The Guide'],
  ['الْبَدِيعُ', "Al-Badi'", 'The Incomparable Originator'],
  ['الْبَاقِي', 'Al-Baqi', 'The Everlasting'],
  ['الْوَارِثُ', 'Al-Warith', 'The Inheritor'],
  ['الرَّشِيدُ', 'Ar-Rashid', 'The Guide to the Right Path'],
  ['الصَّبُورُ', 'As-Sabur', 'The Most Patient']
].map(([ar, tr, en], i) => ({ n: i + 1, ar, tr, en }));

/* ---------------- Adhkar ---------------- */
const IKHLAS_EN = 'Say: He is Allah, the One. Allah, the Eternal Refuge. He neither begets nor is born, and there is none comparable to Him.';
const FALAQ_EN = 'Say: I seek refuge in the Lord of daybreak, from the evil of what He created, from the evil of darkness when it settles, from the evil of those who blow on knots, and from the evil of an envier when he envies.';
const NAS_EN = 'Say: I seek refuge in the Lord of mankind, the King of mankind, the God of mankind, from the evil of the retreating whisperer, who whispers into the hearts of mankind, from among the jinn and mankind.';
const KURSI_EN = 'Allah, there is no god but Him, the Ever-Living, the Sustainer of all existence. Neither drowsiness nor sleep overtakes Him. To Him belongs whatever is in the heavens and the earth. Who can intercede with Him except by His permission? He knows what is before them and what is behind them, and they encompass nothing of His knowledge except what He wills. His Kursi extends over the heavens and the earth, and guarding them does not tire Him. He is the Most High, the Most Great.';

const quls = (count, ref) => [
  quran('ikhlas', IKHLAS_EN, { title: 'Surah Al-Ikhlas', count, note: ref }),
  quran('falaq', FALAQ_EN, { title: 'Surah Al-Falaq', count, note: ref }),
  quran('nas', NAS_EN, { title: 'Surah An-Nas', count, note: ref })
];

const tahlil = {
  ar: 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
  tr: 'Lā ilāha illā-llāhu waḥdahu lā sharīka lah, lahul-mulku wa lahul-ḥamd, wa huwa ʿalā kulli shayʾin qadīr',
  en: 'None has the right to be worshipped but Allah alone, without partner. His is the dominion and His is the praise, and He is over all things capable.'
};

function morningEvening(evening) {
  const day = evening ? 'night' : 'day';
  return [
    quran('kursi', KURSI_EN, { title: 'Ayat al-Kursi', count: 1, note: 'Whoever recites it is protected until the ' + (evening ? 'morning' : 'evening') + '. (an-Nasa’i, al-Hakim)' }),
    ...quls(3, 'Three times each, morning and evening, suffices you against everything. (Abu Dawud, at-Tirmidhi)'),
    {
      ar: evening
        ? 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَٰذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَٰذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ'
        : 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَٰذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَٰذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ',
      en: `We have reached the ${evening ? 'evening' : 'morning'} and the dominion belongs to Allah, and all praise is for Allah. None has the right to be worshipped but Allah alone, without partner. His is the dominion and His is the praise, and He is over all things capable. My Lord, I ask You for the good of this ${day} and the good of what follows it, and I seek refuge in You from the evil of this ${day} and the evil of what follows it. My Lord, I seek refuge in You from laziness and the misery of old age. My Lord, I seek refuge in You from punishment in the Fire and punishment in the grave.`,
      count: 1, ref: 'Muslim'
    },
    {
      ar: evening
        ? 'اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ'
        : 'اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ',
      en: evening
        ? 'O Allah, by You we reach the evening and by You we reach the morning, by You we live and by You we die, and to You is the final return.'
        : 'O Allah, by You we reach the morning and by You we reach the evening, by You we live and by You we die, and to You is the resurrection.',
      count: 1, ref: 'at-Tirmidhi'
    },
    {
      title: 'Sayyid al-Istighfar (the best way to seek forgiveness)',
      ar: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَىٰ عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ لَكَ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
      en: 'O Allah, You are my Lord, there is no god but You. You created me and I am Your servant, and I keep Your covenant and promise as best I can. I seek refuge in You from the evil of what I have done. I acknowledge Your favour upon me and I acknowledge my sin, so forgive me, for none forgives sins but You.',
      count: 1, ref: 'al-Bukhari'
    },
    {
      ar: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
      tr: 'Bismillāhil-ladhī lā yaḍurru maʿasmihi shayʾun fil-arḍi wa lā fis-samāʾ, wa huwas-samīʿul-ʿalīm',
      en: 'In the name of Allah, with whose name nothing on earth or in the heavens can cause harm, and He is the All-Hearing, the All-Knowing.',
      count: 3, ref: 'Abu Dawud, at-Tirmidhi'
    },
    {
      ar: 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا',
      tr: 'Raḍītu billāhi rabbā, wa bil-islāmi dīnā, wa bi-Muḥammadin ṣallallāhu ʿalayhi wa sallama nabiyyā',
      en: 'I am pleased with Allah as my Lord, with Islam as my religion, and with Muhammad (peace be upon him) as my Prophet.',
      count: 3, ref: 'Abu Dawud, at-Tirmidhi'
    },
    {
      ar: 'اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَٰهَ إِلَّا أَنْتَ',
      en: 'O Allah, grant me well-being in my body. O Allah, grant me well-being in my hearing. O Allah, grant me well-being in my sight. There is no god but You.',
      count: 3, ref: 'Abu Dawud'
    },
    {
      ar: 'حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ، عَلَيْهِ تَوَكَّلْتُ، وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ',
      tr: 'Ḥasbiyallāhu lā ilāha illā huw, ʿalayhi tawakkaltu wa huwa rabbul-ʿarshil-ʿaẓīm',
      en: 'Allah is sufficient for me. There is no god but Him. In Him I put my trust, and He is the Lord of the Mighty Throne.',
      count: 7, ref: 'Abu Dawud'
    },
    {
      ar: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ، وَلَا تَكِلْنِي إِلَىٰ نَفْسِي طَرْفَةَ عَيْنٍ',
      en: 'O Ever-Living, O Sustainer, by Your mercy I seek help. Set right all my affairs and do not leave me to myself even for the blink of an eye.',
      count: 1, ref: 'an-Nasa’i, al-Hakim'
    },
    ...(evening ? [{
      ar: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
      tr: 'Aʿūdhu bikalimātillāhit-tāmmāti min sharri mā khalaq',
      en: 'I seek refuge in the perfect words of Allah from the evil of what He has created.',
      count: 3, ref: 'Muslim'
    }] : [{
      ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ',
      en: 'Glory and praise be to Allah, as many times as the number of His creation, as much as pleases Him, as much as the weight of His Throne, and as much as the ink of His words.',
      count: 3, ref: 'Muslim'
    }, {
      ar: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا',
      en: 'O Allah, I ask You for beneficial knowledge, good and pure provision, and deeds that are accepted.',
      count: 1, ref: 'Ibn Majah', note: 'After the Fajr prayer.'
    }]),
    { ...tahlil, count: 10, ref: 'an-Nasa’i', note: evening ? undefined : 'Saying it 100 times a day has a great reward. (al-Bukhari, Muslim)' },
    {
      ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
      tr: 'Subḥānallāhi wa biḥamdih',
      en: 'Glory be to Allah and all praise is His.',
      count: 100, ref: 'Muslim'
    }
  ];
}

const AFTER_PRAYER = [
  {
    ar: 'أَسْتَغْفِرُ اللَّهَ، أَسْتَغْفِرُ اللَّهَ، أَسْتَغْفِرُ اللَّهَ. اللَّهُمَّ أَنْتَ السَّلَامُ، وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
    tr: 'Astaghfirullāh (×3). Allāhumma antas-salām, wa minkas-salām, tabārakta yā dhal-jalāli wal-ikrām',
    en: 'I seek Allah’s forgiveness (three times). O Allah, You are Peace and from You is peace. Blessed are You, O Possessor of Majesty and Honour.',
    count: 1, ref: 'Muslim'
  },
  {
    ar: tahlil.ar + '، اللَّهُمَّ لَا مَانِعَ لِمَا أَعْطَيْتَ، وَلَا مُعْطِيَ لِمَا مَنَعْتَ، وَلَا يَنْفَعُ ذَا الْجَدِّ مِنْكَ الْجَدُّ',
    en: tahlil.en + ' O Allah, none can withhold what You give, and none can give what You withhold, and the wealth of the wealthy cannot benefit him against You.',
    count: 1, ref: 'al-Bukhari, Muslim'
  },
  { ar: 'سُبْحَانَ اللَّهِ', tr: 'Subḥānallāh', en: 'Glory be to Allah.', count: 33, ref: 'Muslim' },
  { ar: 'الْحَمْدُ لِلَّهِ', tr: 'Alḥamdulillāh', en: 'All praise is for Allah.', count: 33, ref: 'Muslim' },
  { ar: 'اللَّهُ أَكْبَرُ', tr: 'Allāhu akbar', en: 'Allah is the Greatest.', count: 33, ref: 'Muslim' },
  { ...tahlil, count: 1, ref: 'Muslim', note: 'Completes the hundred; whoever says these after every prayer has his sins forgiven, even if like the foam of the sea.' },
  quran('kursi', KURSI_EN, { title: 'Ayat al-Kursi', count: 1, note: 'After every obligatory prayer. (an-Nasa’i)' }),
  ...quls(1, 'After every prayer (Abu Dawud); three times each after Fajr and Maghrib.'),
  {
    ar: 'اللَّهُمَّ أَعِنِّي عَلَىٰ ذِكْرِكَ، وَشُكْرِكَ، وَحُسْنِ عِبَادَتِكَ',
    tr: 'Allāhumma aʿinnī ʿalā dhikrika wa shukrika wa ḥusni ʿibādatik',
    en: 'O Allah, help me to remember You, to thank You, and to worship You well.',
    count: 1, ref: 'Abu Dawud, an-Nasa’i'
  }
];

const BEFORE_SLEEP = [
  quran('kursi', KURSI_EN, { title: 'Ayat al-Kursi', count: 1, note: 'A guardian from Allah stays with you and no devil comes near until morning. (al-Bukhari)' }),
  ...quls(3, 'Blow into your cupped hands, recite, then wipe over as much of your body as you can, three times. (al-Bukhari)'),
  quran('baqarah_end', 'The Messenger believes in what was sent down to him from his Lord, and so do the believers. All believe in Allah, His angels, His books and His messengers: "We make no distinction between any of His messengers." And they say, "We hear and we obey. Grant us Your forgiveness, our Lord, and to You is the return." Allah does not burden a soul beyond its capacity. It gains what good it has earned and bears what evil it has earned. "Our Lord, do not take us to task if we forget or err. Our Lord, do not lay on us a burden like the one You laid on those before us. Our Lord, do not burden us with what we cannot bear. Pardon us, forgive us and have mercy on us. You are our Protector, so help us against the disbelieving people."',
    { title: 'The last two verses of Al-Baqarah', count: 1, note: 'Whoever recites them at night, they suffice him. (al-Bukhari, Muslim)' }),
  { ar: 'سُبْحَانَ اللَّهِ', tr: 'Subḥānallāh', en: 'Glory be to Allah.', count: 33, ref: 'al-Bukhari, Muslim' },
  { ar: 'الْحَمْدُ لِلَّهِ', tr: 'Alḥamdulillāh', en: 'All praise is for Allah.', count: 33, ref: 'al-Bukhari, Muslim' },
  { ar: 'اللَّهُ أَكْبَرُ', tr: 'Allāhu akbar', en: 'Allah is the Greatest.', count: 34, ref: 'al-Bukhari, Muslim' },
  {
    ar: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
    tr: 'Bismika-llāhumma amūtu wa aḥyā',
    en: 'In Your name, O Allah, I die and I live.',
    count: 1, ref: 'al-Bukhari'
  }
];

const WAKING_UP = [
  { ar: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ', tr: 'Alḥamdu lillāhil-ladhī aḥyānā baʿda mā amātanā wa ilayhin-nushūr', en: 'All praise is for Allah, who gave us life after causing us to die, and to Him is the resurrection.', count: 1, ref: 'al-Bukhari' },
  { ar: 'الْحَمْدُ لِلَّهِ الَّذِي عَافَانِي فِي جَسَدِي، وَرَدَّ عَلَيَّ رُوحِي، وَأَذِنَ لِي بِذِكْرِهِ', tr: 'Alḥamdu lillāhil-ladhī ʿāfānī fī jasadī, wa radda ʿalayya rūḥī, wa adhina lī bidhikrih', en: 'All praise is for Allah, who restored my body to health, returned my soul to me and allowed me to remember Him.', count: 1, ref: 'at-Tirmidhi' },
  { title: 'If you wake during the night', ar: 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ، سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَٰهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', en: 'None has the right to be worshipped but Allah alone, without partner. His is the dominion and His is the praise, and He is able to do all things. Glory be to Allah, all praise is for Allah, none has the right to be worshipped but Allah, Allah is the Greatest, and there is no might nor power except with Allah.', count: 1, ref: 'al-Bukhari', note: 'Then say “Allāhummaghfir lī” (O Allah, forgive me) or make any dua: it is answered, and if you make wudu and pray, your prayer is accepted.' }
];

const OPENING_TAKBEER = [
  { ar: 'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، وَتَبَارَكَ اسْمُكَ، وَتَعَالَىٰ جَدُّكَ، وَلَا إِلَٰهَ غَيْرُكَ', tr: 'Subḥānakallāhumma wa biḥamdik, wa tabārakasmuk, wa taʿālā jadduk, wa lā ilāha ghayruk', en: 'Glory be to You, O Allah, and praise. Blessed is Your name, exalted is Your majesty, and none has the right to be worshipped but You.', count: 1, ref: 'Abu Dawud, at-Tirmidhi' },
  { ar: 'اللَّهُمَّ بَاعِدْ بَيْنِي وَبَيْنَ خَطَايَايَ كَمَا بَاعَدْتَ بَيْنَ الْمَشْرِقِ وَالْمَغْرِبِ، اللَّهُمَّ نَقِّنِي مِنْ خَطَايَايَ كَمَا يُنَقَّى الثَّوْبُ الْأَبْيَضُ مِنَ الدَّنَسِ، اللَّهُمَّ اغْسِلْ خَطَايَايَ بِالْمَاءِ وَالثَّلْجِ وَالْبَرَدِ', en: 'O Allah, distance me from my sins as You have distanced the east from the west. O Allah, cleanse me of my sins as a white garment is cleansed of dirt. O Allah, wash away my sins with water, snow and hail.', count: 1, ref: 'al-Bukhari, Muslim' },
  { ar: 'اللَّهُ أَكْبَرُ كَبِيرًا، وَالْحَمْدُ لِلَّهِ كَثِيرًا، وَسُبْحَانَ اللَّهِ بُكْرَةً وَأَصِيلًا', tr: 'Allāhu akbaru kabīrā, wal-ḥamdu lillāhi kathīrā, wa subḥānallāhi bukratan wa aṣīlā', en: 'Allah is the Greatest, truly great. Abundant praise is for Allah. Glory be to Allah, morning and evening.', count: 1, ref: 'Muslim' }
];

const RUKU = [
  { ar: 'سُبْحَانَ رَبِّيَ الْعَظِيمِ', tr: 'Subḥāna rabbiyal-ʿaẓīm', en: 'Glory be to my Lord, the Magnificent.', count: 3, ref: 'Muslim; three times: Abu Dawud' },
  { ar: 'سُبْحَانَكَ اللَّهُمَّ رَبَّنَا وَبِحَمْدِكَ، اللَّهُمَّ اغْفِرْ لِي', tr: 'Subḥānakallāhumma rabbanā wa biḥamdik, Allāhummaghfir lī', en: 'Glory be to You, O Allah, our Lord, and praise. O Allah, forgive me.', count: 1, ref: 'al-Bukhari, Muslim' },
  { ar: 'سُبُّوحٌ قُدُّوسٌ، رَبُّ الْمَلَائِكَةِ وَالرُّوحِ', tr: 'Subbūḥun quddūs, rabbul-malāʾikati war-rūḥ', en: 'Perfect and Holy, Lord of the angels and the Spirit.', count: 1, ref: 'Muslim' },
  { title: 'Rising from ruku', ar: 'سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ، رَبَّنَا وَلَكَ الْحَمْدُ، حَمْدًا كَثِيرًا طَيِّبًا مُبَارَكًا فِيهِ', tr: 'Samiʿallāhu liman ḥamidah. Rabbanā wa lakal-ḥamd, ḥamdan kathīran ṭayyiban mubārakan fīh', en: 'Allah hears the one who praises Him. Our Lord, and to You is the praise: abundant, good and blessed praise.', count: 1, ref: 'al-Bukhari' }
];

const SUJOOD = [
  { ar: 'سُبْحَانَ رَبِّيَ الْأَعْلَىٰ', tr: 'Subḥāna rabbiyal-aʿlā', en: 'Glory be to my Lord, the Most High.', count: 3, ref: 'Muslim; three times: Abu Dawud' },
  { ar: 'سُبْحَانَكَ اللَّهُمَّ رَبَّنَا وَبِحَمْدِكَ، اللَّهُمَّ اغْفِرْ لِي', tr: 'Subḥānakallāhumma rabbanā wa biḥamdik, Allāhummaghfir lī', en: 'Glory be to You, O Allah, our Lord, and praise. O Allah, forgive me.', count: 1, ref: 'al-Bukhari, Muslim' },
  { ar: 'سُبُّوحٌ قُدُّوسٌ، رَبُّ الْمَلَائِكَةِ وَالرُّوحِ', tr: 'Subbūḥun quddūs, rabbul-malāʾikati war-rūḥ', en: 'Perfect and Holy, Lord of the angels and the Spirit.', count: 1, ref: 'Muslim' },
  { ar: 'اللَّهُمَّ اغْفِرْ لِي ذَنْبِي كُلَّهُ، دِقَّهُ وَجِلَّهُ، وَأَوَّلَهُ وَآخِرَهُ، وَعَلَانِيَتَهُ وَسِرَّهُ', en: 'O Allah, forgive me all my sins: the small and the great, the first and the last, the open and the secret.', count: 1, ref: 'Muslim', note: 'The servant is closest to his Lord while in prostration, so make plenty of dua. (Muslim)' },
  { title: 'Between the two prostrations', ar: 'رَبِّ اغْفِرْ لِي، رَبِّ اغْفِرْ لِي', tr: 'Rabbighfir lī, rabbighfir lī', en: 'My Lord, forgive me. My Lord, forgive me.', count: 1, ref: 'Abu Dawud, Ibn Majah' }
];

const TASHAHHUD = [
  { title: 'The tashahhud', ar: 'التَّحِيَّاتُ لِلَّهِ وَالصَّلَوَاتُ وَالطَّيِّبَاتُ، السَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ، السَّلَامُ عَلَيْنَا وَعَلَىٰ عِبَادِ اللَّهِ الصَّالِحِينَ، أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ', en: 'All greetings, prayers and good things are for Allah. Peace be upon you, O Prophet, and the mercy of Allah and His blessings. Peace be upon us and upon the righteous servants of Allah. I bear witness that none has the right to be worshipped but Allah, and I bear witness that Muhammad is His servant and Messenger.', count: 1, ref: 'al-Bukhari, Muslim' },
  { title: 'Blessings on the Prophet', ar: 'اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَعَلَىٰ آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَىٰ إِبْرَاهِيمَ وَعَلَىٰ آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ، اللَّهُمَّ بَارِكْ عَلَىٰ مُحَمَّدٍ وَعَلَىٰ آلِ مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَىٰ إِبْرَاهِيمَ وَعَلَىٰ آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ', en: 'O Allah, send prayers upon Muhammad and the family of Muhammad, as You sent prayers upon Ibrahim and the family of Ibrahim; You are Praiseworthy, Glorious. O Allah, bless Muhammad and the family of Muhammad, as You blessed Ibrahim and the family of Ibrahim; You are Praiseworthy, Glorious.', count: 1, ref: 'al-Bukhari' },
  { ar: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ عَذَابِ جَهَنَّمَ، وَمِنْ عَذَابِ الْقَبْرِ، وَمِنْ فِتْنَةِ الْمَحْيَا وَالْمَمَاتِ، وَمِنْ شَرِّ فِتْنَةِ الْمَسِيحِ الدَّجَّالِ', en: 'O Allah, I seek refuge in You from the punishment of Hell, from the punishment of the grave, from the trials of life and death, and from the evil of the trial of the False Messiah.', count: 1, ref: 'Muslim', note: 'Seek refuge from these four after the final tashahhud. (Muslim)' },
  { ar: 'اللَّهُمَّ إِنِّي ظَلَمْتُ نَفْسِي ظُلْمًا كَثِيرًا، وَلَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ، فَاغْفِرْ لِي مَغْفِرَةً مِنْ عِنْدِكَ، وَارْحَمْنِي، إِنَّكَ أَنْتَ الْغَفُورُ الرَّحِيمُ', en: 'O Allah, I have wronged myself greatly, and none forgives sins but You. So grant me forgiveness from You and have mercy on me. You are the Forgiving, the Merciful.', count: 1, ref: 'al-Bukhari, Muslim', note: 'Taught by the Prophet (peace be upon him) to Abu Bakr for his prayer.' }
];

export const AZKAR = [
  { id: 'morning', title: 'Morning', sub: 'After Fajr until sunrise', section: 'daily', items: morningEvening(false) },
  { id: 'evening', title: 'Evening', sub: 'After Asr until Maghrib', section: 'daily', items: morningEvening(true) },
  { id: 'prayer', title: 'After prayer', sub: 'After each obligatory prayer', section: 'daily', items: AFTER_PRAYER },
  { id: 'sleep', title: 'Before sleep', sub: 'When going to bed', section: 'daily', items: BEFORE_SLEEP },
  { id: 'waking', title: 'Waking up', sub: 'When you wake from sleep', section: 'daily', items: WAKING_UP },
  { id: 'opening', title: 'Opening takbeer', sub: 'After the first Allahu akbar: say one of these', section: 'salah', items: OPENING_TAKBEER },
  { id: 'ruku', title: 'In ruku', sub: 'While bowing, and rising from it', section: 'salah', items: RUKU },
  { id: 'sujood', title: 'In sujood', sub: 'While prostrating, and between prostrations', section: 'salah', items: SUJOOD },
  { id: 'tashahhud', title: 'Tashahhud', sub: 'While sitting, before the salam', section: 'salah', items: TASHAHHUD }
];

/* ---------------- Duas ---------------- */
export const DUAS = [
  {
    id: 'daily', title: 'Daily life', items: [
      { title: 'On waking up', ar: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ', tr: 'Alḥamdu lillāhil-ladhī aḥyānā baʿda mā amātanā wa ilayhin-nushūr', en: 'All praise is for Allah, who gave us life after causing us to die, and to Him is the resurrection.', ref: 'al-Bukhari' },
      { title: 'Before eating', ar: 'بِسْمِ اللَّهِ', tr: 'Bismillāh', en: 'In the name of Allah. If you forget at the start, say: Bismillāhi fī awwalihi wa ākhirih (In the name of Allah, at its beginning and its end).', ref: 'Abu Dawud, at-Tirmidhi' },
      { title: 'After eating', ar: 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَٰذَا، وَرَزَقَنِيهِ، مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ', en: 'All praise is for Allah, who fed me this and provided it for me, without any might or power on my part.', ref: 'Abu Dawud, at-Tirmidhi' },
      { title: 'Getting dressed', ar: 'الْحَمْدُ لِلَّهِ الَّذِي كَسَانِي هَٰذَا، وَرَزَقَنِيهِ، مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ', en: 'All praise is for Allah, who clothed me with this and provided it for me, without any might or power on my part.', ref: 'Abu Dawud' },
      { title: 'Leaving home', ar: 'بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', tr: 'Bismillāh, tawakkaltu ʿalallāh, wa lā ḥawla wa lā quwwata illā billāh', en: 'In the name of Allah, I place my trust in Allah, and there is no might nor power except with Allah.', ref: 'Abu Dawud, at-Tirmidhi' },
      { title: 'Entering home', ar: 'بِسْمِ اللَّهِ وَلَجْنَا، وَبِسْمِ اللَّهِ خَرَجْنَا، وَعَلَى اللَّهِ رَبِّنَا تَوَكَّلْنَا', en: 'In the name of Allah we enter, in the name of Allah we leave, and upon Allah our Lord we rely. Then greet your household.', ref: 'Abu Dawud' },
      { title: 'Entering the toilet', ar: 'بِسْمِ اللَّهِ، اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْخُبُثِ وَالْخَبَائِثِ', en: 'In the name of Allah. O Allah, I seek refuge in You from the male and female devils.', ref: 'al-Bukhari, Muslim' },
      { title: 'Leaving the toilet', ar: 'غُفْرَانَكَ', tr: 'Ghufrānak', en: 'I ask for Your forgiveness.', ref: 'Abu Dawud, at-Tirmidhi' },
      { title: 'Before sleeping', ar: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا', tr: 'Bismika-llāhumma amūtu wa aḥyā', en: 'In Your name, O Allah, I die and I live.', ref: 'al-Bukhari' }
    ]
  },
  {
    id: 'prayer', title: 'Prayer & mosque', items: [
      { title: 'After wudu', ar: 'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ', en: 'I bear witness that none has the right to be worshipped but Allah alone, without partner, and I bear witness that Muhammad is His servant and Messenger.', ref: 'Muslim' },
      { title: 'After the adhan', ar: 'اللَّهُمَّ رَبَّ هَٰذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ', en: 'O Allah, Lord of this perfect call and the prayer about to be established, grant Muhammad the intercession and the favour, and raise him to the praised station You have promised him.', ref: 'al-Bukhari' },
      { title: 'Entering the mosque', ar: 'اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ', tr: 'Allāhummaf-taḥ lī abwāba raḥmatik', en: 'O Allah, open for me the gates of Your mercy.', ref: 'Muslim' },
      { title: 'Leaving the mosque', ar: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ', tr: 'Allāhumma innī asʾaluka min faḍlik', en: 'O Allah, I ask You of Your bounty.', ref: 'Muslim' }
    ]
  },
  {
    id: 'quran', title: 'From the Quran', items: [
      quran('dunya_akhirah', 'Our Lord, give us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.', { title: 'Good in both worlds' }),
      quran('hearts', 'Our Lord, do not let our hearts deviate after You have guided us, and grant us mercy from Yourself. Indeed, You are the Bestower.', { title: 'Steadfastness' }),
      quran('accept', 'Our Lord, accept this from us. Indeed, You are the All-Hearing, the All-Knowing.', { title: 'Acceptance of deeds' }),
      quran('ilm', 'My Lord, increase me in knowledge.', { title: 'For knowledge' }),
      quran('parents', 'My Lord, have mercy on them as they raised me when I was small.', { title: 'For parents' }),
      quran('parents_believers', 'Our Lord, forgive me, my parents and the believers on the Day the reckoning takes place.', { title: 'Forgiveness for family' }),
      quran('family', 'Our Lord, grant us from our spouses and children the coolness of our eyes, and make us leaders of the righteous.', { title: 'For spouse and children' }),
      quran('wronged', 'Our Lord, we have wronged ourselves. If You do not forgive us and have mercy on us, we will surely be among the losers.', { title: 'Repentance (dua of Adam)' })
    ]
  },
  {
    id: 'hardship', title: 'Hardship & forgiveness', items: [
      quran('yunus', 'There is no god but You, glory be to You. Indeed, I have been among the wrongdoers.', { title: 'In distress (dua of Yunus)', note: 'No Muslim calls upon Allah with it for anything except that He answers him. (at-Tirmidhi)' }),
      quran('hasbuna', 'Allah is sufficient for us, and He is the best Disposer of affairs.', { title: 'When afraid' }),
      { title: 'Anxiety and sorrow', ar: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ، وَغَلَبَةِ الرِّجَالِ', en: 'O Allah, I seek refuge in You from worry and grief, from weakness and laziness, from miserliness and cowardice, and from the burden of debt and being overpowered by men.', ref: 'al-Bukhari' },
      { title: 'Seeking forgiveness', ar: 'رَبِّ اغْفِرْ لِي، وَتُبْ عَلَيَّ، إِنَّكَ أَنْتَ التَّوَّابُ الرَّحِيمُ', tr: 'Rabbigh-fir lī wa tub ʿalayy, innaka antat-tawwābur-raḥīm', en: 'My Lord, forgive me and accept my repentance. Indeed, You are the Accepter of Repentance, the Most Merciful.', ref: 'Abu Dawud, at-Tirmidhi' },
      { title: 'For pardon (Laylat al-Qadr)', ar: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي', tr: 'Allāhumma innaka ʿafuwwun tuḥibbul-ʿafwa faʿfu ʿannī', en: 'O Allah, You are the Pardoner and You love to pardon, so pardon me.', ref: 'at-Tirmidhi, Ibn Majah' }
    ]
  },
  {
    id: 'travel', title: 'Travel', items: [
      quran('travel', 'Glory be to Him who has subjected this to us, and we could never have done it ourselves. And to our Lord we will surely return.', { title: 'When setting off', note: 'Said on mounting a means of transport. (Muslim)' })
    ]
  }
];

/* ---------------- Shahada ---------------- */
export const SHAHADA = {
  ar: 'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ',
  tr: 'Ash-hadu an lā ilāha illā-llāh, wa ash-hadu anna Muḥammadan rasūlu-llāh',
  en: 'I bear witness that there is no god worthy of worship except Allah, and I bear witness that Muhammad is the Messenger of Allah.',
  parts: [
    {
      ar: 'لَا إِلَٰهَ إِلَّا اللَّهُ', title: 'Lā ilāha illā-llāh',
      text: 'The first half denies the right of anything to be worshipped and affirms it for Allah alone. It is the foundation of tawhid: Allah is One, without partner, and all worship is for Him.'
    },
    {
      ar: 'مُحَمَّدٌ رَسُولُ اللَّهِ', title: 'Muḥammadun rasūlu-llāh',
      text: 'The second half affirms that Muhammad (peace be upon him) is the servant and final Messenger of Allah: believing what he told us, following what he commanded, avoiding what he forbade, and worshipping Allah as he taught.'
    }
  ],
  conditions: [
    ['Knowledge', 'Understanding what it affirms and what it denies.'],
    ['Certainty', 'Believing it without doubt.'],
    ['Acceptance', 'Accepting all that it requires, in heart and speech.'],
    ['Submission', 'Acting upon it.'],
    ['Truthfulness', 'Saying it sincerely, not in pretence.'],
    ['Sincerity', 'Saying it for Allah alone.'],
    ['Love', 'Loving it, what it calls to, and those who live by it.']
  ],
  pillars: [
    ['Shahada', 'Declaring faith'],
    ['Salah', 'The five daily prayers'],
    ['Zakah', 'Obligatory charity'],
    ['Sawm', 'Fasting in Ramadan'],
    ['Hajj', 'Pilgrimage to Makkah, for those able']
  ]
};

/* ---------------- Hijri calendar helpers ---------------- */
export const HIJRI_MONTHS = [
  ['Muharram', 'مُحَرَّم'], ['Safar', 'صَفَر'], ["Rabi' al-Awwal", 'رَبِيع الأَوَّل'], ["Rabi' al-Thani", 'رَبِيع الآخِر'],
  ['Jumada al-Ula', 'جُمَادَى الأُولَى'], ['Jumada al-Akhirah', 'جُمَادَى الآخِرَة'], ['Rajab', 'رَجَب'], ["Sha'ban", 'شَعْبَان'],
  ['Ramadan', 'رَمَضَان'], ['Shawwal', 'شَوَّال'], ["Dhu al-Qa'dah", 'ذُو القَعْدَة'], ['Dhu al-Hijjah', 'ذُو الحِجَّة']
];

// Key dates by Hijri [month, day]. `fast` marks days it is recommended to fast; `noFast` days it is not allowed.
export const ISLAMIC_EVENTS = [
  { m: 1, d: 1, name: 'Islamic New Year', desc: 'The start of the Hijri year.' },
  { m: 1, d: 9, name: "Tasu'a", desc: 'Recommended to fast together with Ashura.', fast: true },
  { m: 1, d: 10, name: 'Ashura', desc: 'Fasting it expiates the sins of the previous year. (Muslim)', fast: true },
  { m: 9, d: 1, name: 'Ramadan begins', desc: 'The month of fasting.' },
  { m: 9, d: 21, name: 'Last ten nights', desc: "Seek Laylat al-Qadr in the odd nights of the last ten." },
  { m: 10, d: 1, name: 'Eid al-Fitr', desc: 'Fasting on the day of Eid is not allowed.', noFast: true },
  { m: 12, d: 1, name: 'First ten days of Dhu al-Hijjah', desc: 'The best days of the year for good deeds.' },
  { m: 12, d: 8, name: 'Hajj begins', desc: 'Day of Tarwiyah.' },
  { m: 12, d: 9, name: 'Day of Arafah', desc: 'Fasting it expiates the sins of the previous and coming year, for those not on Hajj. (Muslim)', fast: true },
  { m: 12, d: 10, name: 'Eid al-Adha', desc: 'Fasting on the day of Eid is not allowed.', noFast: true },
  { m: 12, d: 11, name: 'Days of Tashreeq', desc: '11th–13th Dhu al-Hijjah: days of eating, drinking and remembering Allah; not for fasting.', noFast: true }
];

const hijriFmt = (() => {
  try { return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' }); }
  catch { return null; }
})();

/** Hijri date for a JS Date using the Umm al-Qura calendar: { y, m, d } (m is 1-12). */
export function toHijri(date) {
  if (!hijriFmt) return null;
  const parts = hijriFmt.formatToParts(date);
  const get = t => parseInt((parts.find(p => p.type === t) || {}).value, 10);
  return { y: get('year'), m: get('month'), d: get('day') };
}
