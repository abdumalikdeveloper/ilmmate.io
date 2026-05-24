/**
 * VARK questionnaire seed — 20 questions in Uzbek.
 *
 * Each question has 4 options, one per category (V/A/R/K).
 * Users can select multiple options per question (multi-select),
 * which is the standard VARK methodology.
 *
 * Scoring: each selected option adds 1 to its category.
 * Dominant style = highest category. If 2+ categories tie within 1 point,
 * result is 'multimodal'.
 *
 * Translation notes:
 *  - Questions are grounded in real Uzbek student life
 *    (lessons, social, family, hobbies)
 *  - Avoid culturally awkward scenarios from the original VARK
 *    (e.g. "cooking dinner" works better as "preparing a recipe")
 *  - Keep prompts under 100 chars where possible
 */

export const varkQuestions = [
  {
    id: 1,
    prompt: 'Yangi gadjet (telefon, kompyuter) sotib oldingiz. Birinchi navbatda nima qilasiz?',
    context: 'Gadjet bilan tanishish',
    sortOrder: 1,
    options: [
      { id: 'a', category: 'V' as const, label: "Quticha ichidagi rasmli qoʻllanmaga qaraman" },
      { id: 'b', category: 'A' as const, label: 'Doʻstdan tushuntirib berishini soʻrayman' },
      { id: 'c', category: 'R' as const, label: 'Onlayn yozma qoʻllanma oʻqib chiqaman' },
      { id: 'd', category: 'K' as const, label: 'Qoʻlim bilan tugmalarni bosib oʻrganaman' },
    ],
  },
  {
    id: 2,
    prompt: 'Notanish shaharga borishingiz kerak. Yoʻlni qanday oʻrganasiz?',
    context: 'Yoʻl topish',
    sortOrder: 2,
    options: [
      { id: 'a', category: 'V' as const, label: 'Xaritani ochib, marshrutni koʻzdan kechiraman' },
      { id: 'b', category: 'A' as const, label: 'Kimdandir yoʻl-yoʻriqni eshitaman' },
      { id: 'c', category: 'R' as const, label: 'Yoʻnalish boʻyicha yozma instruksiya oʻqiyman' },
      { id: 'd', category: 'K' as const, label: 'Bir marotaba boraman, keyin yodda qolar' },
    ],
  },
  {
    id: 3,
    prompt: 'Doʻstingiz sizga yangi taom retseptini berish kerak. Sizga qanday yetkazsa qulay?',
    context: 'Yangi taom retsepti',
    sortOrder: 3,
    options: [
      { id: 'a', category: 'V' as const, label: 'Pishirilgan taomning rasmini koʻrsatsa' },
      { id: 'b', category: 'A' as const, label: 'Telefon orqali ovozli tushuntirsa' },
      { id: 'c', category: 'R' as const, label: 'Retseptni yozib bersa' },
      { id: 'd', category: 'K' as const, label: 'Birga turib, koʻrsatib bersa' },
    ],
  },
  {
    id: 4,
    prompt: 'Murakkab matematika masalasini hal qilyapsiz. Qaysi usulda yengilroq tushunasiz?',
    context: 'Matematika',
    sortOrder: 4,
    options: [
      { id: 'a', category: 'V' as const, label: 'Diagramma yoki grafik bilan koʻrsatilsa' },
      { id: 'b', category: 'A' as const, label: 'Oʻqituvchi ovoz chiqarib tushuntirsa' },
      { id: 'c', category: 'R' as const, label: 'Yechim qadamlari yozma berilsa' },
      { id: 'd', category: 'K' as const, label: 'Oʻzim qogʻozda hisoblab koʻrsam' },
    ],
  },
  {
    id: 5,
    prompt: 'Kitob doʻkonidan bir kitob tanlayapsiz. Qaysi narsaga eʼtibor berasiz?',
    context: 'Kitob tanlash',
    sortOrder: 5,
    options: [
      { id: 'a', category: 'V' as const, label: "Muqovaning dizayni va rasmlariga" },
      { id: 'b', category: 'A' as const, label: 'Doʻstlar tavsiyasiga' },
      { id: 'c', category: 'R' as const, label: 'Annotatsiya va birinchi sahifalarni oʻqib koʻrishga' },
      { id: 'd', category: 'K' as const, label: "Kitobni qoʻlga olib, varaqlab koʻrishga" },
    ],
  },
  {
    id: 6,
    prompt: 'Tarixiy hodisani oʻrganyapsiz. Eng yaxshi qanday yodlaysiz?',
    context: 'Tarix',
    sortOrder: 6,
    options: [
      { id: 'a', category: 'V' as const, label: 'Voqealar xaritasi yoki vaqt chizigʻini koʻrib' },
      { id: 'b', category: 'A' as const, label: 'Audio darsni eshitib' },
      { id: 'c', category: 'R' as const, label: 'Maqola yoki kitobdan oʻqib' },
      { id: 'd', category: 'K' as const, label: 'Voqealar haqida hikoya yozib yoki rolda oʻynab' },
    ],
  },
  {
    id: 7,
    prompt: 'Sizdan biror narsani tushuntirishni soʻradilar. Qanday tushuntirasiz?',
    context: 'Tushuntirish',
    sortOrder: 7,
    options: [
      { id: 'a', category: 'V' as const, label: 'Doskaga rasm chizib koʻrsataman' },
      { id: 'b', category: 'A' as const, label: 'Tinch ohangda, batafsil aytib beraman' },
      { id: 'c', category: 'R' as const, label: 'Asosiy fikrlarni yozib chiqaman' },
      { id: 'd', category: 'K' as const, label: 'Birga ishlatib, amaliy koʻrsataman' },
    ],
  },
  {
    id: 8,
    prompt: 'Imtihonga tayyorlanyapsiz. Eng samarali usul qaysi?',
    context: 'Imtihon tayyorgarligi',
    sortOrder: 8,
    options: [
      { id: 'a', category: 'V' as const, label: 'Aqliy xarita yoki sxemalar tuzaman' },
      { id: 'b', category: 'A' as const, label: 'Ovoz chiqarib takrorlayman yoki podkast eshitaman' },
      { id: 'c', category: 'R' as const, label: 'Konspektni qayta oʻqiyman, javoblarni yozaman' },
      { id: 'd', category: 'K' as const, label: 'Amaliy test va mashqlarni ishlayman' },
    ],
  },
  {
    id: 9,
    prompt: 'Doʻstingiz qiziqarli xabar aytmoqda. Qachon eng yaxshi tushunasiz?',
    context: 'Suhbat',
    sortOrder: 9,
    options: [
      { id: 'a', category: 'V' as const, label: "Yuz ifodasi va imo-ishorasini koʻrganda" },
      { id: 'b', category: 'A' as const, label: 'Ovoz ohangi va soʻzlash uslubini eshitganda' },
      { id: 'c', category: 'R' as const, label: 'Keyin yozma habar koʻrinishida olganda' },
      { id: 'd', category: 'K' as const, label: 'Birga vaziyat ichida tursam' },
    ],
  },
  {
    id: 10,
    prompt: 'Yangi mavzu yodga tushishi uchun eng kuchli xotira qaysi?',
    context: 'Eslab qolish',
    sortOrder: 10,
    options: [
      { id: 'a', category: 'V' as const, label: 'Tegishli rasm yoki diagramma' },
      { id: 'b', category: 'A' as const, label: 'Oʻqituvchining tovushi yoki kuy' },
      { id: 'c', category: 'R' as const, label: 'Oʻqigan kitob yoki maqola jumlalari' },
      { id: 'd', category: 'K' as const, label: 'Amaliyot paytidagi tuyg\'u' },
    ],
  },
  {
    id: 11,
    prompt: "Ish boshlashdan oldin nima qilasiz?",
    context: 'Ishni boshlash',
    sortOrder: 11,
    options: [
      { id: 'a', category: 'V' as const, label: "Ishni ko'z oldimga keltirib, sxema chizaman" },
      { id: 'b', category: 'A' as const, label: 'Ovoz chiqarib reja gapiraman yoki muhokama qilaman' },
      { id: 'c', category: 'R' as const, label: 'To-do roʻyxat yozaman' },
      { id: 'd', category: 'K' as const, label: 'Darrov ishlay boshlayman, jarayonda yoʻnalish topaman' },
    ],
  },
  {
    id: 12,
    prompt: 'Mahalliy fotosurat koʻrgazmasiga bordingiz. Qaysi narsa sizni qiziqtiradi?',
    context: 'Koʻrgazma',
    sortOrder: 12,
    options: [
      { id: 'a', category: 'V' as const, label: 'Rasmning rangi, kompozitsiyasi va detallari' },
      { id: 'b', category: 'A' as const, label: 'Ekskursovod hikoyasi va audio gid' },
      { id: 'c', category: 'R' as const, label: 'Har rasm yonidagi yozuv va izohlar' },
      { id: 'd', category: 'K' as const, label: "Ko'rgazma davomida yurish va atrofni his qilish" },
    ],
  },
  {
    id: 13,
    prompt: 'Notiq sahnaga chiqdi. Sizning eʼtiboringizni nima ushlab turadi?',
    context: 'Maʼruza',
    sortOrder: 13,
    options: [
      { id: 'a', category: 'V' as const, label: 'Slaydlar, grafiklar, vizual misollar' },
      { id: 'b', category: 'A' as const, label: 'Notiqning ovozi, ohangi va so\'z tanlashi' },
      { id: 'c', category: 'R' as const, label: 'Tarqatma materialdagi yozuvlar' },
      { id: 'd', category: 'K' as const, label: 'Auditoriyaga jalb qiluvchi mashqlar' },
    ],
  },
  {
    id: 14,
    prompt: 'Yangi til oʻrganmoqdasiz. Eng samarali yondashuv qaysi?',
    context: 'Til oʻrganish',
    sortOrder: 14,
    options: [
      { id: 'a', category: 'V' as const, label: 'Subtitr bilan kino koʻrish' },
      { id: 'b', category: 'A' as const, label: 'Til ona tilida soʻzlovchilar suhbatini eshitish' },
      { id: 'c', category: 'R' as const, label: 'Grammatika kitoblari va dialog matnlarini oʻqish' },
      { id: 'd', category: 'K' as const, label: 'Soʻzlashish darslarida amaliy mashq' },
    ],
  },
  {
    id: 15,
    prompt: 'Sport oʻyini qoidalarini oʻrganyapsiz. Eng yaxshi qanday?',
    context: 'Sport qoidalari',
    sortOrder: 15,
    options: [
      { id: 'a', category: 'V' as const, label: 'Oʻyin sxemasi va maydon chizmasini koʻrish' },
      { id: 'b', category: 'A' as const, label: 'Murabbiy gaplarini eshitish' },
      { id: 'c', category: 'R' as const, label: 'Qoidalar kitobchasini oʻqish' },
      { id: 'd', category: 'K' as const, label: 'Maydonga tushib, oʻzim sinab koʻrish' },
    ],
  },
  {
    id: 16,
    prompt: "Tibbiyot xodimi yangi davo usulini tushuntiryapti. Qachon eng yaxshi tushunasiz?",
    context: 'Tibbiyot',
    sortOrder: 16,
    options: [
      { id: 'a', category: 'V' as const, label: 'Tana sxemasi yoki rasm orqali koʻrsatganda' },
      { id: 'b', category: 'A' as const, label: 'Ovoz bilan batafsil tushuntirganda' },
      { id: 'c', category: 'R' as const, label: 'Yozma reseptlar va koʻrsatmalar berganda' },
      { id: 'd', category: 'K' as const, label: 'Oʻzimga koʻrsatib, amaliy bajarganda' },
    ],
  },
  {
    id: 17,
    prompt: 'Mavhum tushunchani (masalan, gravitatsiya) oʻzlashtirayapsiz. Qaysi tushuntirish yaqinroq?',
    context: 'Mavhum tushuncha',
    sortOrder: 17,
    options: [
      { id: 'a', category: 'V' as const, label: 'Vizual modellar va animatsiyalar' },
      { id: 'b', category: 'A' as const, label: 'Ovozli tushuntirish, podkast' },
      { id: 'c', category: 'R' as const, label: 'Aniq taʼriflar va formulalar' },
      { id: 'd', category: 'K' as const, label: 'Real misol orqali tajriba qilish' },
    ],
  },
  {
    id: 18,
    prompt: "Sizga maʼlumotni eslatish kerak. Qanday eslatma qoldirasiz?",
    context: 'Eslatma',
    sortOrder: 18,
    options: [
      { id: 'a', category: 'V' as const, label: 'Rang-barang stikerlar yoki belgilar' },
      { id: 'b', category: 'A' as const, label: 'Ovozli xabar yoki signal' },
      { id: 'c', category: 'R' as const, label: 'Yozma yozuv (qogʻozda yoki telefon eslatmasida)' },
      { id: 'd', category: 'K' as const, label: 'Ish stoliga tegishli buyumni qoʻyish' },
    ],
  },
  {
    id: 19,
    prompt: "Diqqatingiz parchalanyapti, ish bajaraolmayapsiz. Nima yordam beradi?",
    context: 'Diqqat',
    sortOrder: 19,
    options: [
      { id: 'a', category: 'V' as const, label: 'Tartibli, toza ish stoli va vizual chalg\'iturmaslik' },
      { id: 'b', category: 'A' as const, label: 'Sokin musiqa yoki tabiat tovushlari' },
      { id: 'c', category: 'R' as const, label: 'Yozilgan reja boʻyicha kichik qadamlar' },
      { id: 'd', category: 'K' as const, label: 'Tana mashqi yoki yurish (5 daqiqa)' },
    ],
  },
  {
    id: 20,
    prompt: 'Mavzu boʻyicha tushuntirish berishingiz kerak. Tabiiy ravishda nimani tanlaysiz?',
    context: 'Bilim ulashish',
    sortOrder: 20,
    options: [
      { id: 'a', category: 'V' as const, label: 'Slayd, jadval, sxema tayyorlash' },
      { id: 'b', category: 'A' as const, label: 'Erkin gapirib chiqib berish' },
      { id: 'c', category: 'R' as const, label: 'Batafsil yozma maʼlumot tarqatish' },
      { id: 'd', category: 'K' as const, label: 'Auditoriya bilan mashq qilish' },
    ],
  },
] as const
