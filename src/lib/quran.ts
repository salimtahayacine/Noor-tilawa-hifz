export type RevelationPlace = "Mecque" | "Médine";

export type SurahMeta = {
  id: number;
  name: string;
  arabic: string;
  verses: number;
  revelation: RevelationPlace;
};

// Métadonnées de référence : ordre du mushaf, numérotation Hafs.
export const SURAHS: SurahMeta[] = [
  { id: 1, name: "Al-Fatiha", arabic: "الفاتحة", verses: 7, revelation: "Mecque" },
  { id: 2, name: "Al-Baqara", arabic: "البقرة", verses: 286, revelation: "Médine" },
  { id: 3, name: "Aal-e-Imran", arabic: "آل عمران", verses: 200, revelation: "Médine" },
  { id: 4, name: "An-Nisa", arabic: "النساء", verses: 176, revelation: "Médine" },
  { id: 5, name: "Al-Ma'idah", arabic: "المائدة", verses: 120, revelation: "Médine" },
  { id: 6, name: "Al-An'am", arabic: "الأنعام", verses: 165, revelation: "Mecque" },
  { id: 7, name: "Al-A'raf", arabic: "الأعراف", verses: 206, revelation: "Mecque" },
  { id: 8, name: "Al-Anfal", arabic: "الأنفال", verses: 75, revelation: "Médine" },
  { id: 9, name: "At-Tawba", arabic: "التوبة", verses: 129, revelation: "Médine" },
  { id: 10, name: "Yunus", arabic: "يونس", verses: 109, revelation: "Mecque" },
  { id: 11, name: "Hud", arabic: "هود", verses: 123, revelation: "Mecque" },
  { id: 12, name: "Yusuf", arabic: "يوسف", verses: 111, revelation: "Mecque" },
  { id: 13, name: "Ar-Ra'd", arabic: "الرعد", verses: 43, revelation: "Médine" },
  { id: 14, name: "Ibrahim", arabic: "إبراهيم", verses: 52, revelation: "Mecque" },
  { id: 15, name: "Al-Hijr", arabic: "الحجر", verses: 99, revelation: "Mecque" },
  { id: 16, name: "An-Nahl", arabic: "النحل", verses: 128, revelation: "Mecque" },
  { id: 17, name: "Al-Isra", arabic: "الإسراء", verses: 111, revelation: "Mecque" },
  { id: 18, name: "Al-Kahf", arabic: "الكهف", verses: 110, revelation: "Mecque" },
  { id: 19, name: "Maryam", arabic: "مريم", verses: 98, revelation: "Mecque" },
  { id: 20, name: "Ta-Ha", arabic: "طه", verses: 135, revelation: "Mecque" },
  { id: 21, name: "Al-Anbiya", arabic: "الأنبياء", verses: 112, revelation: "Mecque" },
  { id: 22, name: "Al-Hajj", arabic: "الحج", verses: 78, revelation: "Médine" },
  { id: 23, name: "Al-Mu'minun", arabic: "المؤمنون", verses: 118, revelation: "Mecque" },
  { id: 24, name: "An-Nur", arabic: "النور", verses: 64, revelation: "Médine" },
  { id: 25, name: "Al-Furqan", arabic: "الفرقان", verses: 77, revelation: "Mecque" },
  { id: 26, name: "Ash-Shu'ara", arabic: "الشعراء", verses: 227, revelation: "Mecque" },
  { id: 27, name: "An-Naml", arabic: "النمل", verses: 93, revelation: "Mecque" },
  { id: 28, name: "Al-Qasas", arabic: "القصص", verses: 88, revelation: "Mecque" },
  { id: 29, name: "Al-Ankabut", arabic: "العنكبوت", verses: 69, revelation: "Mecque" },
  { id: 30, name: "Ar-Rum", arabic: "الروم", verses: 60, revelation: "Mecque" },
  { id: 31, name: "Luqman", arabic: "لقمان", verses: 34, revelation: "Mecque" },
  { id: 32, name: "As-Sajda", arabic: "السجدة", verses: 30, revelation: "Mecque" },
  { id: 33, name: "Al-Ahzab", arabic: "الأحزاب", verses: 73, revelation: "Médine" },
  { id: 34, name: "Saba", arabic: "سبأ", verses: 54, revelation: "Mecque" },
  { id: 35, name: "Fatir", arabic: "فاطر", verses: 45, revelation: "Mecque" },
  { id: 36, name: "Ya-Sin", arabic: "يس", verses: 83, revelation: "Mecque" },
  { id: 37, name: "As-Saffat", arabic: "الصافات", verses: 182, revelation: "Mecque" },
  { id: 38, name: "Sad", arabic: "ص", verses: 88, revelation: "Mecque" },
  { id: 39, name: "Az-Zumar", arabic: "الزمر", verses: 75, revelation: "Mecque" },
  { id: 40, name: "Ghafir", arabic: "غافر", verses: 85, revelation: "Mecque" },
  { id: 41, name: "Fussilat", arabic: "فصلت", verses: 54, revelation: "Mecque" },
  { id: 42, name: "Ash-Shura", arabic: "الشورى", verses: 53, revelation: "Mecque" },
  { id: 43, name: "Az-Zukhruf", arabic: "الزخرف", verses: 89, revelation: "Mecque" },
  { id: 44, name: "Ad-Dukhan", arabic: "الدخان", verses: 59, revelation: "Mecque" },
  { id: 45, name: "Al-Jathiya", arabic: "الجاثية", verses: 37, revelation: "Mecque" },
  { id: 46, name: "Al-Ahqaf", arabic: "الأحقاف", verses: 35, revelation: "Mecque" },
  { id: 47, name: "Muhammad", arabic: "محمد", verses: 38, revelation: "Médine" },
  { id: 48, name: "Al-Fath", arabic: "الفتح", verses: 29, revelation: "Médine" },
  { id: 49, name: "Al-Hujurat", arabic: "الحجرات", verses: 18, revelation: "Médine" },
  { id: 50, name: "Qaf", arabic: "ق", verses: 45, revelation: "Mecque" },
  { id: 51, name: "Adh-Dhariyat", arabic: "الذاريات", verses: 60, revelation: "Mecque" },
  { id: 52, name: "At-Tur", arabic: "الطور", verses: 49, revelation: "Mecque" },
  { id: 53, name: "An-Najm", arabic: "النجم", verses: 62, revelation: "Mecque" },
  { id: 54, name: "Al-Qamar", arabic: "القمر", verses: 55, revelation: "Mecque" },
  { id: 55, name: "Ar-Rahman", arabic: "الرحمن", verses: 78, revelation: "Médine" },
  { id: 56, name: "Al-Waqi'a", arabic: "الواقعة", verses: 96, revelation: "Mecque" },
  { id: 57, name: "Al-Hadid", arabic: "الحديد", verses: 29, revelation: "Médine" },
  { id: 58, name: "Al-Mujadila", arabic: "المجادلة", verses: 22, revelation: "Médine" },
  { id: 59, name: "Al-Hashr", arabic: "الحشر", verses: 24, revelation: "Médine" },
  { id: 60, name: "Al-Mumtahina", arabic: "الممتحنة", verses: 13, revelation: "Médine" },
  { id: 61, name: "As-Saff", arabic: "الصف", verses: 14, revelation: "Médine" },
  { id: 62, name: "Al-Jumu'a", arabic: "الجمعة", verses: 11, revelation: "Médine" },
  { id: 63, name: "Al-Munafiqun", arabic: "المنافقون", verses: 11, revelation: "Médine" },
  { id: 64, name: "At-Taghabun", arabic: "التغابن", verses: 18, revelation: "Médine" },
  { id: 65, name: "At-Talaq", arabic: "الطلاق", verses: 12, revelation: "Médine" },
  { id: 66, name: "At-Tahrim", arabic: "التحريم", verses: 12, revelation: "Médine" },
  { id: 67, name: "Al-Mulk", arabic: "الملك", verses: 30, revelation: "Mecque" },
  { id: 68, name: "Al-Qalam", arabic: "القلم", verses: 52, revelation: "Mecque" },
  { id: 69, name: "Al-Haqqa", arabic: "الحاقة", verses: 52, revelation: "Mecque" },
  { id: 70, name: "Al-Ma'arij", arabic: "المعارج", verses: 44, revelation: "Mecque" },
  { id: 71, name: "Nuh", arabic: "نوح", verses: 28, revelation: "Mecque" },
  { id: 72, name: "Al-Jinn", arabic: "الجن", verses: 28, revelation: "Mecque" },
  { id: 73, name: "Al-Muzzammil", arabic: "المزمل", verses: 20, revelation: "Mecque" },
  { id: 74, name: "Al-Muddaththir", arabic: "المدثر", verses: 56, revelation: "Mecque" },
  { id: 75, name: "Al-Qiyama", arabic: "القيامة", verses: 40, revelation: "Mecque" },
  { id: 76, name: "Al-Insan", arabic: "الإنسان", verses: 31, revelation: "Médine" },
  { id: 77, name: "Al-Mursalat", arabic: "المرسلات", verses: 50, revelation: "Mecque" },
  { id: 78, name: "An-Naba", arabic: "النبأ", verses: 40, revelation: "Mecque" },
  { id: 79, name: "An-Nazi'at", arabic: "النازعات", verses: 46, revelation: "Mecque" },
  { id: 80, name: "Abasa", arabic: "عبس", verses: 42, revelation: "Mecque" },
  { id: 81, name: "At-Takwir", arabic: "التكوير", verses: 29, revelation: "Mecque" },
  { id: 82, name: "Al-Infitar", arabic: "الانفطار", verses: 19, revelation: "Mecque" },
  { id: 83, name: "Al-Mutaffifin", arabic: "المطففين", verses: 36, revelation: "Mecque" },
  { id: 84, name: "Al-Inshiqaq", arabic: "الانشقاق", verses: 25, revelation: "Mecque" },
  { id: 85, name: "Al-Buruj", arabic: "البروج", verses: 22, revelation: "Mecque" },
  { id: 86, name: "At-Tariq", arabic: "الطارق", verses: 17, revelation: "Mecque" },
  { id: 87, name: "Al-A'la", arabic: "الأعلى", verses: 19, revelation: "Mecque" },
  { id: 88, name: "Al-Ghashiya", arabic: "الغاشية", verses: 26, revelation: "Mecque" },
  { id: 89, name: "Al-Fajr", arabic: "الفجر", verses: 30, revelation: "Mecque" },
  { id: 90, name: "Al-Balad", arabic: "البلد", verses: 20, revelation: "Mecque" },
  { id: 91, name: "Ash-Shams", arabic: "الشمس", verses: 15, revelation: "Mecque" },
  { id: 92, name: "Al-Layl", arabic: "الليل", verses: 21, revelation: "Mecque" },
  { id: 93, name: "Ad-Duha", arabic: "الضحى", verses: 11, revelation: "Mecque" },
  { id: 94, name: "Ash-Sharh", arabic: "الشرح", verses: 8, revelation: "Mecque" },
  { id: 95, name: "At-Tin", arabic: "التين", verses: 8, revelation: "Mecque" },
  { id: 96, name: "Al-Alaq", arabic: "العلق", verses: 19, revelation: "Mecque" },
  { id: 97, name: "Al-Qadr", arabic: "القدر", verses: 5, revelation: "Mecque" },
  { id: 98, name: "Al-Bayyina", arabic: "البينة", verses: 8, revelation: "Médine" },
  { id: 99, name: "Az-Zalzala", arabic: "الزلزلة", verses: 8, revelation: "Médine" },
  { id: 100, name: "Al-Adiyat", arabic: "العاديات", verses: 11, revelation: "Mecque" },
  { id: 101, name: "Al-Qari'a", arabic: "القارعة", verses: 11, revelation: "Mecque" },
  { id: 102, name: "At-Takathur", arabic: "التكاثر", verses: 8, revelation: "Mecque" },
  { id: 103, name: "Al-Asr", arabic: "العصر", verses: 3, revelation: "Mecque" },
  { id: 104, name: "Al-Humaza", arabic: "الهمزة", verses: 9, revelation: "Mecque" },
  { id: 105, name: "Al-Fil", arabic: "الفيل", verses: 5, revelation: "Mecque" },
  { id: 106, name: "Quraysh", arabic: "قريش", verses: 4, revelation: "Mecque" },
  { id: 107, name: "Al-Ma'un", arabic: "الماعون", verses: 7, revelation: "Mecque" },
  { id: 108, name: "Al-Kawthar", arabic: "الكوثر", verses: 3, revelation: "Mecque" },
  { id: 109, name: "Al-Kafirun", arabic: "الكافرون", verses: 6, revelation: "Mecque" },
  { id: 110, name: "An-Nasr", arabic: "النصر", verses: 3, revelation: "Médine" },
  { id: 111, name: "Al-Masad", arabic: "المسد", verses: 5, revelation: "Mecque" },
  { id: 112, name: "Al-Ikhlas", arabic: "الإخلاص", verses: 4, revelation: "Mecque" },
  { id: 113, name: "Al-Falaq", arabic: "الفلق", verses: 5, revelation: "Mecque" },
  { id: 114, name: "An-Nas", arabic: "الناس", verses: 6, revelation: "Mecque" },
];

export const TOTAL_QURAN_VERSES = 6236;

export function getSurah(id: number) {
  return SURAHS[id - 1];
}

const offsets = SURAHS.reduce<number[]>((acc, surah, index) => {
  acc[index] = index === 0 ? 0 : acc[index - 1] + SURAHS[index - 1].verses;
  return acc;
}, []);

export function absoluteVerse(surah: number, ayah: number) {
  return (offsets[surah - 1] ?? 0) + ayah;
}

export function validateRange(startSurah: number, startAyah: number, endSurah: number, endAyah: number) {
  const start = getSurah(startSurah);
  const end = getSurah(endSurah);
  if (!start || !end) return "La sourate doit être comprise entre 1 et 114.";
  if (!Number.isInteger(startAyah) || startAyah < 1 || startAyah > start.verses) {
    return `Le verset de début doit être entre 1 et ${start.verses} pour ${start.name}.`;
  }
  if (!Number.isInteger(endAyah) || endAyah < 1 || endAyah > end.verses) {
    return `Le verset de fin doit être entre 1 et ${end.verses} pour ${end.name}.`;
  }
  if (absoluteVerse(startSurah, startAyah) > absoluteVerse(endSurah, endAyah)) {
    return "La fin de la plage doit venir après son début dans le mushaf.";
  }
  return null;
}

export function countVerses(startSurah: number, startAyah: number, endSurah: number, endAyah: number) {
  return absoluteVerse(endSurah, endAyah) - absoluteVerse(startSurah, startAyah) + 1;
}

export function formatRange(startSurah: number, startAyah: number, endSurah: number, endAyah: number) {
  const start = getSurah(startSurah);
  const end = getSurah(endSurah);
  if (!start || !end) return `${startSurah}:${startAyah} — ${endSurah}:${endAyah}`;
  if (startSurah === endSurah) {
    return startAyah === endAyah
      ? `${start.name} · ${startAyah}`
      : `${start.name} · ${startAyah}–${endAyah}`;
  }
  return `${start.name} ${startAyah} → ${end.name} ${endAyah}`;
}

export function normalizeSearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’'\-]/g, "")
    .toLowerCase()
    .trim();
}
