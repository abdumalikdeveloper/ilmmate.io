/**
 * Uzbek (Latin script) strings used by `@ilmmate/ui` components.
 *
 * Every component that displays text imports from this file — never inline
 * copy in JSX. This keeps translation surface single-source and lets us
 * pivot copy (e.g., free-tier limit messaging) by editing one file.
 *
 * NAMING CONVENTION:
 *   {component}.{state}.{element}
 *   e.g., button.loading.label, rate_limit.hidden.title
 */

export const uz = {
  // ─── Generic ───
  common: {
    loading: 'Yuklanmoqda',
    save: 'Saqlash',
    cancel: 'Bekor qilish',
    close: 'Yopish',
    delete: 'Oʻchirish',
    edit: 'Tahrirlash',
    submit: 'Yuborish',
    retry: 'Qayta urinib koʻrish',
    next: 'Davom etish',
    back: 'Orqaga',
    done: 'Tayyor',
    skip: 'Oʻtkazib yuborish',
    yes: 'Ha',
    no: 'Yoʻq',
    or: 'yoki',
  },

  // ─── Button ───
  button: {
    loading: 'Yuklanmoqda',
  },

  // ─── Input ───
  input: {
    required: 'Majburiy',
    optional: 'Ixtiyoriy',
    show_password: 'Parolni koʻrsatish',
    hide_password: 'Parolni yashirish',
  },

  // ─── Avatar ───
  avatar: {
    fallback: 'Foydalanuvchi',
  },

  // ─── Nur counter ───
  nur: {
    label: 'Nur',
    units: {
      // 123 → "123 nur"
      // 1.2k → "1.2 ming nur"
      thousand: 'ming',
      million: 'mln',
    },
    streak: {
      label: 'Kun',
      streak_active: '{days} kun ketma-ket',
      streak_at_risk: 'Bugun davom etmasangiz, ketma-ketlik buziladi',
      streak_broken: 'Ketma-ketlik buzildi. Bugundan qaytadan boshlang.',
    },
  },

  // ─── Sunrise progress ───
  sunrise: {
    starting: 'Boshlandi',
    in_progress: 'Davom etmoqda',
    almost_done: 'Yakunlanmoqda',
    complete: 'Tugatildi',
    aria_label: 'Jarayon: {percent}%',
  },

  // ─── Rate limit banner ───
  // Two variants — `hidden` is shown when NEXT_PUBLIC_LIMITS_VISIBLE=false,
  // `transparent` when premium launches and we acknowledge limits publicly.
  rate_limit: {
    hidden: {
      title: 'Bugun bu funksiyani koʻp ishlatdingiz',
      description: 'Ertaga yana urinib koʻring. Bu vaqt ichida boshqa funksiyalardan foydalanishingiz mumkin.',
      cta: 'Boshqa funksiyalarni koʻrish',
    },
    transparent: {
      title: 'Kunlik limitga yetdingiz',
      description: 'Bepul tarifda kuniga {limit} ta generatsiya mavjud. Ertaga yana boshlanadi.',
      premium_cta: 'Limitsiz ishlatish uchun ilmmate+',
      free_cta: 'Boshqa funksiyalarni koʻrish',
    },
  },

  // ─── Skeleton ───
  skeleton: {
    aria_label: 'Yuklanmoqda',
  },

  // ─── Tag/Badge variants — semantic labels ───
  status: {
    new: 'Yangi',
    beta: 'Beta',
    soon: 'Tez orada',
    premium: 'ilmmate+',
    free: 'Bepul',
    locked: 'Yopiq',
  },

  // ─── Form-level errors (validation) ───
  form: {
    error_required: 'Bu maydon majburiy',
    error_email: 'Toʻgʻri email manzilini kiriting',
    error_min_length: 'Kamida {min} ta belgi kerak',
    error_max_length: '{max} ta belgidan oshmasin',
    error_password_match: 'Parollar mos kelmadi',
    error_username_format: 'Faqat harf, raqam va pastki chiziq (_)',
    error_username_taken: 'Bu nom band',
    error_email_taken: 'Bu email allaqachon roʻyxatdan oʻtgan',
    error_invalid_credentials: 'Email yoki parol notoʻgʻri',
    error_generic: 'Xatolik yuz berdi. Qayta urinib koʻring.',
    error_network: 'Internet bilan aloqa yoʻq',
  },

  // ─── Password strength ───
  password: {
    strength_label: 'Parol kuchi',
    levels: {
      none: '',
      weak: 'Zaif',
      fair: 'Oʻrta',
      good: 'Yaxshi',
      strong: 'Kuchli',
    },
    hints: {
      length: 'Kamida 8 ta belgi',
      number: 'Kamida 1 ta raqam',
      letter: 'Kamida 1 ta harf',
      special: 'Maxsus belgi (tavsiya)',
    },
  },

  // ─── Auth UI ───
  auth: {
    signup: {
      title: 'Bepul boshlash',
      subtitle: 'ilmmate hisobini yaratish bir daqiqa oladi',
      email_label: 'Email',
      username_label: 'Foydalanuvchi nomi',
      username_hint: '3-20 belgi, faqat harf va raqam',
      password_label: 'Parol',
      password_hint: 'Kamida 8 ta belgi',
      submit: 'Hisob yaratish',
      already_have: 'Hisobingiz bormi?',
      login_link: 'Kirish',
      terms_prefix: 'Roʻyxatdan oʻtish orqali siz',
      terms_link: 'shartlar',
      terms_and: 'va',
      privacy_link: 'maxfiylik siyosati',
      terms_suffix: 'ga rozilik berasiz.',
    },
    login: {
      title: 'Xush kelibsiz',
      subtitle: 'Hisobingizga kiring',
      email_label: 'Email',
      password_label: 'Parol',
      forgot_password: 'Parolni unutdingizmi?',
      submit: 'Kirish',
      no_account: 'Hisobingiz yoʻqmi?',
      signup_link: 'Hisob yaratish',
      remember_me: 'Eslab qol',
    },
    forgot: {
      title: 'Parolni tiklash',
      subtitle: 'Email manzilingizni kiriting — sizga tiklash havolasini yuboramiz',
      email_label: 'Email',
      submit: 'Tiklash havolasini yuborish',
      back_to_login: 'Kirish sahifasiga qaytish',
      sent_title: 'Tekshiring',
      sent_body: 'Agar shu email roʻyxatdan oʻtgan boʻlsa, tiklash havolasi yuborildi.',
    },
    oauth: {
      continue_with: '{provider} orqali davom etish',
      or_divider: 'yoki',
    },
  },

  // ─── Stepper ───
  stepper: {
    step_of: '{current} / {total}',
    aria_label: 'Qadamlar',
  },

  // ─── VARK onboarding ───
  vark: {
    welcome: {
      title: 'Qanday oʻrganasiz?',
      subtitle:
        'Sizning fikrlash uslubingizni aniqlash uchun bir necha savol beramiz. 5 daqiqa atrofida.',
      start: 'Boshlash',
      skip: 'Hozircha oʻtkazib yuborish',
      skip_note: 'Dashboard\'da xohlagan vaqtda qaytib oʻtishingiz mumkin',
    },
    question: {
      multi_hint: 'Bir nechta javobni tanlashingiz mumkin',
      progress: '{current}-savol {total} dan',
    },
    nav: {
      back: 'Orqaga',
      next: 'Davom etish',
      finish: 'Yakunlash',
    },
    result: {
      title: 'Sizning uslubingiz',
      multimodal: 'Multimodal',
      multimodal_desc: 'Siz turli uslublarni teng darajada qoʻllaysiz — bu kuchli sifat',
      continue: 'Davom etish',
    },
  },

  // ─── Dialog ───
  dialog: {
    close: 'Yopish',
  },

  // ─── Toast ───
  toast: {
    success: 'Bajarildi',
    error: 'Xatolik',
    info: 'Maʼlumot',
    warning: 'Diqqat',
  },
} as const

export type UzStrings = typeof uz
