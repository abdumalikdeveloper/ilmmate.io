/**
 * Marketing copy for ilmmate.io
 *
 * Single source of truth for site-level prose. Component-level chrome
 * (button labels, error messages) lives in packages/ui/i18n/uz.ts.
 *
 * Tone: grounded, supportive, precise. Avoid superlatives and marketing
 * fluff. Prefer concrete value statements.
 *
 * Anchor phrase: "Ilm yo'lidagi hamrohingiz" — used in tag, footer, meta.
 * Vocabulary: "dastgoh" not "asbob" (per product owner direction).
 */

export const content = {
  // ─── Site metadata ───
  meta: {
    title: 'ilmmate — Ilm yo\u2018lidagi hamrohingiz',
    description:
      'PDF, video, audio yoki yozma material yuklang — sun\u2019iy intellekt sizning fikrlash uslubingizga moslashtirib, flashkartalar, testlar va aqliy xaritalar yaratadi. O\u2018zbek tilida.',
    locale: 'uz_UZ',
    url: 'https://ilmmate.io',
  },

  // ─── Navigation ───
  nav: {
    links: [
      { label: 'Imkoniyatlar', href: '#features' },
      { label: 'Sun\u2019iy intellekt', href: '#ai' },
      { label: 'Hamjamiyat', href: '#social' },
      { label: 'Qanday ishlaydi', href: '#journey' },
    ],
    ctaLogin: 'Kirish',
    ctaSignup: 'Bepul boshlash',
  },

  // ─── Hero ───
  hero: {
    tag: 'Ilm yo\u2018lidagi hamrohingiz',
    headline: {
      line1: 'Chuqurroq',
      line1Suffix: 'o\u2018qing.',
      line2: 'Aniqroq',
      line2Suffix: 'fikrlang.',
      line3: 'Tezroq o\u2018sing.',
    },
    description:
      'ilmmate yuklagan har bir materialingizdan — PDF, video, audio yoki qo\u2018lyozma bo\u2018lsin — sizning fikrlash uslubingizga moslashgan o\u2018rganish tajribasi yaratadi.',
    primaryCta: 'Bepul boshlash',
    secondaryCta: 'O\u2018rganish uslubini aniqlash',
    credibility: [
      'Sun\u2019iy intellekt asosida',
      'O\u2018zbek tilida',
      '15\u2019dan ortiq format',
    ],
  },

  // ─── Ticker (infinite scroll) ───
  ticker: {
    items: [
      'AI Yo\u2018l xaritasi',
      'Aqlli flashkartalar',
      'Aqliy xaritalar',
      'ELI5 rejimi',
      'Zaiflik aniqlash',
      'O\u2018qish do\u2018stlari',
      'Oflayn rejim',
      '15\u2019dan ortiq format',
      'O\u2018rganish uslubini aniqlash',
      'Reyting jadvali',
      'Bulutli sinxronizatsiya',
      'Fokus rejimi',
    ],
  },

  // ─── Shift section (passive → active) ───
  shift: {
    tag: 'ilmmate farqi',
    title: {
      part1: 'Passiv o\u2018qishdan',
      emphasis: 'faol',
      part2: 'tushunishga',
    },
    description:
      'Ko\u2018pchilik ilovalar materialni saqlaydi, xolos. ilmmate uni tahlil qiladi, fikrlash uslubingizni aniqlaydi, zaif joylaringizni topadi va miyangizga mos formatda bilim yetkazib beradi.',
    cards: {
      passive: {
        label: 'An\u2019anaviy o\u2018rganish ilovalari',
        body: 'Material yuklang, o\u2018qing, esda qolishiga umid qiling. Shaxsiylashtirish yo\u2018q. Qaytaracha javob yo\u2018q. Sizning o\u2018rganish uslubingizni hisobga olmaydi.',
      },
      active: {
        label: 'ilmmate yondashuvi',
        body: 'Material yuklang. AI fikrlash uslubingizni aniqlaydi. Material miyangizga moslashadi. Faol test, xarita va konspektlar tayyorlanadi. Zaifliklar oldindan topiladi. Haqiqiy taraqqiyot kuzatiladi.',
      },
    },
  },

  // ─── AI section — yangi, alohida urg'u ───
  ai: {
    tag: 'Sun\u2019iy intellekt qatlami',
    title: {
      part1: 'Aql',
      emphasis: 'sizning yoningizda',
    },
    description:
      'ilmmate\u2019ning markazida sun\u2019iy intellekt yotadi — u faqat material yaratmaydi, balki sizning qanday o\u2018rganishingizni o\u2018rganadi. Har bir o\u2018qish seansi modelni aniqroq qiladi.',
    capabilities: [
      {
        prefix: '01',
        title: 'Fikrlash uslubingizni aniqlaydi',
        body: 'Vizual, auditoriy, kinestetik yoki mantiqiy — VARK metodikasi va sizning real javoblaringiz orqali kognitiv profilingizni quradi.',
        stat: { value: '94%', label: 'aniqlik darajasi' },
      },
      {
        prefix: '02',
        title: 'Zaifliklarni oldindan topadi',
        body: 'Xato qilmasingizdan oldin qaysi mavzularni qiyinroq deb topishingizni bashorat qiladi va takrorlash rejasiga kiritadi.',
        stat: { value: '\u2248 3x', label: 'tez esda qolish' },
      },
      {
        prefix: '03',
        title: 'Materialni miyangizga moslashtiradi',
        body: 'Bir xil mavzu — bir foydalanuvchi uchun jadval, ikkinchisi uchun hikoya, uchinchisi uchun aqliy xarita sifatida taqdim etiladi.',
        stat: { value: '6+', label: 'taqdim etish formati' },
      },
      {
        prefix: '04',
        title: 'O\u2018zbek tilini chuqur biladi',
        body: 'Modelimiz o\u2018zbek tilidagi akademik atamalar, qo\u2018lyozma uslubi va imloga maxsus tayyorlangan.',
        stat: { value: '100%', label: 'o\u2018zbek qo\u2018llab-quvvatlash' },
      },
    ],
  },

  // ─── Features (4 pillars) ───
  features: {
    tag: 'Funksional arxitektura',
    title: {
      part1: 'Jiddiy o\u2018quvchi uchun',
      emphasis: 'hammasi mavjud',
    },
    description:
      'Aqlli o\u2018rganishning to\u2018rt ustuni — tushuncha, material qayta ishlash, dastgohlar va maxsus rejimlar.',
    pillars: [
      {
        id: 'insight',
        prefix: 'A',
        label: 'Intellektual tushuncha',
        title: 'AI yordamida o\u2018rganish tahlili',
        body: 'ilmmate qanday fikrlashingizni o\u2018rganadi — o\u2018rganish uslubingizni aniqlaydi, materialdagi qiyinchiliklarni topadi va bilim bo\u2018shliqlaringizning aniq xaritasini quradi.',
        chips: ['O\u2018rganish uslubini aniqlash', 'Sentiment tahlili', 'Aqlli zaiflik tahlili'],
        // Mini-misol — hover yoki tap qilganda ochiladi
        example: {
          before: 'Sizning javobingiz',
          beforeText: '"Lekin grafiklarga qaraganda formulalar oson tushunaman..."',
          after: 'AI tahlili',
          afterText: 'Profil: mantiqiy-tahliliy. Material: ko\u2018proq tenglamalar, kamroq vizual.',
        },
      },
      {
        id: 'processor',
        prefix: 'B',
        label: 'Material qayta ishlash',
        title: 'Har qanday material. Hammasini o\u2018rganing.',
        body: 'PDF tashlang, YouTube havola joylang, qo\u2018lyozmani suratga oling, ma\u2019ruzani yozib oling — ilmmate hammasini qabul qiladi.',
        chips: [
          'PDF',
          'DOCX',
          'PPT',
          'Audio',
          'Video',
          'Rasm',
          'YouTube',
          'Vebsayt',
          'Qo\u2018lyozma',
        ],
        example: {
          before: 'Material',
          beforeText: 'biologiya_4-bob.mp4 (24 daq)',
          after: 'Natija',
          afterText: 'Transkripsiya, 18 ta flashkarta, aqliy xarita, qisqacha xulosa.',
        },
      },
      {
        id: 'instruments',
        prefix: 'C',
        label: 'O\u2018rganish dastgohlari',
        title: 'Faqat eslatma emas — aqlli dastgohlar',
        body: 'Avtomatik flashkartalar, AI yo\u2018l xaritalari, aqliy xaritalar, hayotiy misollar, aqlli xulosalar — har bir dastgoh fikrlash uslubingizga moslashadi.',
        chips: [
          'Yo\u2018l xaritasi',
          'Aqliy xarita',
          'Flashkarta',
          'Aqlli konspekt',
          'Test',
          'Hayotiy misol',
        ],
        example: {
          before: 'Aqliy xarita',
          beforeText: 'Fotosintez \u2192 yorug\u2018lik \u2192 xlorofill \u2192 ATP',
          after: 'Hayotiy misol',
          afterText: 'O\u2018simlik quyoshdan elektr stansiyaday energiya oladi.',
        },
      },
      {
        id: 'modes',
        prefix: 'D',
        label: 'Maxsus rejimlar',
        title: 'Har bir holatga mos rejim',
        body: 'Bir tugma bilan o\u2018rganish holatini o\u2018zgartiring — imtihon oldidan tez takrorlash, erkin o\u2018rganish yoki chuqur fokus.',
        modes: [
          { name: 'ELI5', desc: 'Eng oddiy tarzda tushuntirish' },
          { name: 'Takrorlash', desc: 'Oraliqli takror' },
          { name: 'Tez mashq', desc: '10 daqiqalik mashg\u2018ulot' },
          { name: 'Mikro o\u2018qish', desc: 'Kunlik kichik qism' },
          { name: 'Fokus', desc: 'Diqqatni jamlash' },
          { name: 'Oflayn', desc: 'Internetsiz ishlash' },
        ],
      },
    ],
  },

  // ─── Journey (how it works) ───
  journey: {
    tag: 'Qanday ishlaydi',
    title: {
      part1: 'Sizning',
      emphasis: 'o\u2018rganish yo\u2018lingiz',
    },
    description: 'Materialdan mukammallikgacha — besh aqlli qadam.',
    steps: [
      {
        title: 'Materialingizni yuklang',
        body: 'Istalgan fayl, havola yoki ovozli yozuv. ilmmate 15\u2019dan ortiq formatni qabul qiladi — PDF, prezentatsiya, audio, video, rasm va hatto qo\u2018lyozma.',
      },
      {
        title: 'AI fikrlash uslubingizni aniqlaydi',
        body: 'Sahna ortida ilmmate o\u2018rganish uslubingizni aniqlaydi — vizual, auditoriy, kinestetik yoki mantiqiy — va barcha natijalarni unga moslashtiradi.',
      },
      {
        title: 'Dastgohlar avtomatik yaratiladi',
        body: 'Flashkarta, aqliy xarita, xulosa, test va hayotiy misollar — hammasi sizning kognitiv profilingizga mos ravishda paydo bo\u2018ladi.',
      },
      {
        title: 'Mashq qiling va izoh oling',
        body: 'O\u2018rganganingiz sayin ilmmate taraqqiyotingizni kuzatadi, zaif joylarni topadi va yo\u2018l xaritasini moslashtiradi. Xatolar daftarchasi har bir bo\u2018shliqni qayd qiladi.',
      },
      {
        title: 'Bog\u2018laning, raqobatlashing, o\u2018sing',
        body: 'O\u2018quv xonalariga qo\u2018shiling, reyting jadvalida ko\u2018taring, nishonlar to\u2018plang va o\u2018qish do\u2018stlari bilan birga o\u2018rganing.',
      },
    ],
  },

  // ─── Social — kengaytirilgan, ko'proq jonli ───
  social: {
    tag: 'Hamjamiyat va motivatsiya',
    title: {
      part1: 'Yaxshiroq o\u2018rganing',
      emphasis: 'birgalikda',
    },
    description:
      'O\u2018qish do\u2018stlari, raqobat va birgalikda o\u2018qish xonalari — chunki birgalikdagi mas\u2019uliyat va aloqa o\u2018rganishni tezlashtiradi.',
    cards: [
      {
        title: 'O\u2018qish do\u2018stlari',
        sub: 'Fan va uslub bo\u2018yicha moslashtirilgan',
        body: 'Bir xil mavzularda o\u2018qiyotgan do\u2018st topadi. Konspekt almashing, bir-biringizni sinab ko\u2018ring va birga rivojlaning.',
      },
      {
        title: 'Reyting va nishonlar',
        sub: 'Haftalik faollik bo\u2018yicha',
        body: 'Har bir mashg\u2018ulot uchun ball oling, nishonlar oching, haftalik reytingda yuqoriga ko\u2018taring. Sog\u2018lom raqobat ketma-ketligingizni saqlaydi.',
      },
      {
        title: 'Birgalikdagi o\u2018qish xonalari',
        sub: 'Real vaqtda guruh bilan',
        body: 'Virtual xona oching yoki qo\u2018shiling. Ekran ulashing, umumiy material bo\u2018yicha bir-biringizni sinang va aqliy xaritani birga quring.',
      },
      {
        title: 'Profil va aloqa',
        sub: 'O\u2018zingizning o\u2018qish identitetingiz',
        body: 'O\u2018quvchi profilingizni shakllantiring va turli fan yo\u2018nalishlaridagi o\u2018quvchilar tarmog\u2018iga qo\u2018shiling.',
      },
    ],
    // Live activity feed mockup — jonli his
    liveActivity: [
      { user: 'Alisher K.', action: 'IELTS xonasiga qo\u2018shildi', aura: 'lang' as const, time: 'hozir' },
      { user: 'Madina R.', action: '12 kunlik ketma-ketlik', aura: 'sci' as const, time: '2 daq' },
      { user: 'Sardor T.', action: '500 nur to\u2018pladi', aura: 'math' as const, time: '5 daq' },
      { user: 'Zarina M.', action: 'Kimyo do\u2018sti topdi', aura: 'sci' as const, time: '8 daq' },
      { user: 'Otabek Yu.', action: 'Yo\u2018l xaritasini tugatdi', aura: 'it' as const, time: '12 daq' },
    ],
  },

  // ─── Sync (data management) ───
  sync: {
    tag: 'Ma\u2019lumotlar boshqaruvi',
    title: {
      part1: 'Bilimingiz,',
      emphasis: 'hamma joyda',
    },
    description:
      'Saqlangan har bir formula, qayd etilgan har bir xato, sinxronlangan har bir qurilma. Intellektual javoningiz siz bilan birga.',
    cards: [
      {
        title: 'Xatolar daftarchasi',
        body: 'Har bir noto\u2018g\u2018ri javob kategoriyalanadi va aqlli takrorlash uchun rejalashtiriladi. Har bir xatodan bir marta emas, takror-takror foydalaning.',
      },
      {
        title: 'Formula va ta\u2019rif saqlovchi',
        body: 'Materialdagi istalgan formulani yoki ta\u2019rifni belgilang — darhol saqlanadi, teglanadi va butun javoningiz bo\u2018ylab qidirilishi mumkin.',
      },
      {
        title: 'Bulutli sinxronizatsiya',
        body: 'Taraqqiyot, konspekt va materiallar har bir qurilmada sinxronlanadi — telefon, planshet, kompyuter. Qaerda to\u2018xtaganingizdan davom etasiz.',
      },
      {
        title: 'Platformalar integratsiyasi',
        body: 'Notion, Google Drive, Anki va boshqalar bilan ulanish. ilmmate javoningiz allaqachon ishlatadigan dastgohlaringizga qo\u2018shiladi.',
      },
    ],
    devices: ['iOS', 'Android', 'Veb', 'Desktop', 'Oflayn'],
  },

  // ─── Final CTA ───
  cta: {
    title: {
      part1: 'Aqliyatingizni',
      emphasis: 'o\u2018tkirlashga tayyormisiz?',
    },
    body: 'ilmmate bilan aqlliroq o\u2018rganishni boshlang. To\u2018liq bepul, karta kerak emas.',
    primary: 'Bepul boshlash',
    secondary: 'O\u2018rganish uslubini aniqlash',
  },

  // ─── Footer ───
  footer: {
    tagline:
      'Sizning ilm yo\u2018lingizdagi hamrohingiz. Yuklagan har bir materialingizni shaxsiy, faol bilimga aylantiradi.',
    columns: [
      {
        title: 'Mahsulot',
        links: [
          { label: 'Imkoniyatlar', href: '#features' },
          { label: 'Sun\u2019iy intellekt', href: '#ai' },
          { label: 'Qanday ishlaydi', href: '#journey' },
          { label: 'Narxlar', href: '/pricing' },
        ],
      },
      {
        title: 'Hamjamiyat',
        links: [
          { label: 'O\u2018quv xonalari', href: 'https://app.ilmmate.io/rooms' },
          { label: 'Reyting', href: 'https://app.ilmmate.io/leaderboard' },
          { label: 'Blog', href: '/blog' },
          { label: 'Telegram', href: 'https://t.me/ilmmate' },
        ],
      },
      {
        title: 'Kompaniya',
        links: [
          { label: 'Biz haqimizda', href: '/about' },
          { label: 'Maxfiylik', href: '/privacy' },
          { label: 'Shartlar', href: '/terms' },
          { label: 'Aloqa', href: 'mailto:salom@ilmmate.io' },
        ],
      },
    ],
    copyright: '© 2026 ilmmate · Toshkent, O\u2018zbekiston',
    version: 'v0.1',
  },
} as const

export type MarketingContent = typeof content
