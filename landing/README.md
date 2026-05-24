# Ilmmate — Landing Page

AI asosidagi ta'lim platformasi uchun to'liq landing page loyihasi.

---

## Fayl tarkibi

```
ilmmate4/
├── index.html              ← Bosh sahifa (landing)
├── css/
│   └── main.css            ← Barcha stillar (dark/light mode)
├── js/
│   └── main.js             ← Barcha interaktivlik va animatsiyalar
└── pages/
    ├── features.html       ← Imkoniyatlar sahifasi
    ├── pricing.html        ← Narxlar sahifasi
    ├── blog.html           ← Blog sahifasi
    └── about.html          ← Biz haqimizda sahifasi
```

Ochish uchun: `index.html` ni brauzerda oching. Internet faqat Google Fonts uchun kerak.

---

## Ranglar

| Token   | Hex       | Ishlatilish |
|---------|-----------|-------------|
| `--g1`  | `#468432` | Asosiy yashil, tugmalar, accent |
| `--g2`  | `#9AD872` | Yashil highlight, linklar |
| `--y1`  | `#FFEF91` | Sariq — gradient uchun |
| `--y2`  | `#FFA02E` | To'q sariq — Premium, streak |

---

## Mavjud funksiyalar (hozir ishlaydi)

### Navigatsiya
- Navbar scroll qilganda blur + border paydo bo'ladi
- Faol sahifa `nav-a-active` class bilan highlight bo'ladi
- Mobil uchun burger menu
- Dark/Light mode toggle (navbar ichida, `localStorage` da saqlanadi)
- Barcha 4 sahifaga ishlaydi: Imkoniyatlar, Narxlar, Blog, Biz haqimizda

### Hero seksiya
- Floating orb animatsiyalari (parallax — sichqoncha bilan harakatlanadi)
- Canvas particle system (4 ta rangda zarrachalar)
- Perspective grid overlay
- Badge dot pulslanadi
- Hero sarlavha gradient shimmer effekti
- Scroll cue animatsiyasi

### Mockup (interaktiv darcha)
- 3 ta tab: Bosh sahifa / Materiallar / Progress
- Sidebar nav bosib tab almashtirish mumkin
- Chat input ishlaydi — yozing, Enter bosing, AI javob beradi
- Materials tab: yuklangan fayllar ro'yxati
- Progress tab: progress bars va statistika
- Qizil tugma bosilganda darcha yopiladi/ochiladi (animatsiya)
- Yashil tugma kattalashtiradi

### Animatsiyalar
- Scroll reveal: elementlar pastdan 3D rotateX bilan chiqadi
- Magnetic buttons: kursor tugmani tortib oladi
- Spotlight cards: hover da nur effekti
- 3D tilt: feature kartalar sichqoncha bilan egiladi
- Counter: raqamlar scroll da jonlanadi
- Progress bar: scroll da to'ladi
- Sahifa tepasida scroll progress chiziq (yashil gradient)

### Seksiyalar
1. **Hero** — sarlavha + mockup
2. **Muammo → Yechim** — ikki ustunli
3. **Imkoniyatlar** — 6 ta karta (feat grid)
4. **Qanday ishlaydi** — 3 qadam
5. **Statistika** — 4 ta counter
6. **Testimoniallar** — 5 ta fikr
7. **FAQ** — accordion
8. **CTA** — yakuniy chaqiruv
9. **Footer** — linklar, ijtimoiy tarmoqlar

### Sahifalar
- **features.html** — barcha imkoniyatlar batafsil
- **pricing.html** — 3 plan (Free / Pro / Jamoaviy), oylik/yillik toggle
- **blog.html** — 6 ta maqola kartalari
- **about.html** — missiya, jamoa, qadriyatlar, raqamlar

---

## Rejalashtirilgan funksiyalar (keyingi versiyalar)

### Konversiya (foydalanuvchi ulash)

#### 1. Interaktiv live demo
Landing page dan chiqmay turib haqiqiy AI ni sinab ko'rish.
- Foydalanuvchi matn yoki havola kiritadi
- Real Ilmmate API ga so'rov ketadi
- Natija sahifada ko'rsatiladi
- Ro'yxatdan o'tishdan oldin "wow" effekti

#### 2. Exit-intent popup
Foydalanuvchi sahifadan chiqmoqchi bo'lganda:
- `mouseleave` event bilan aniqlanadi
- "Bir oy bepul sinab ko'r" taklifi
- Email kiritish yoki Google bilan

#### 3. Countdown / Early access banner
Sahifa tepasida yupqa banner:
- Chegirma tugashigacha timer
- "Birinchi 1000 foydalanuvchiga 50% chegirma" kabi

---

### UX yaxshilash

#### 4. Onboarding flow sahifasi
Ro'yxatdan o'tgandan keyin:
- Qadam 1: Maqsad tanlash (talaba / o'qituvchi / tadbirkor)
- Qadam 2: Birinchi material yuklash
- Qadam 3: Birinchi test ishlash

#### 5. Video demo sahifasi
- 60-90 soniyalik screen recording
- Autoplay muted, sound on hover
- "Qanday ishlashini ko'r" tugmasi hero dan ochadi

#### 6. Interaktiv pricing kalkulator
- Nechta foydalanuvchi? Qancha material/oy?
- Narx real vaqtda o'zgarib turadi

---

### SEO va marketing

#### 7. Blog tizimi
- Hozir statik HTML kartalar
- Keyingi bosqich: har bir maqola alohida sahifa
- O'zbek tilidagi kalit so'zlar: "PDF o'rganish", "AI ta'lim O'zbekiston"
- Sitemap.xml va meta tags

#### 8. Open Graph & Twitter Card
- Har sahifa uchun `og:image` (1200×630)
- Twitter card preview
- WhatsApp ulashish uchun to'g'ri preview

---

### Texnik

#### 9. Mobil ilova (PWA)
- `manifest.json` qo'shish
- Service worker
- "Ekranga qo'shish" imkoniyati
- Offline rejim

#### 10. Analytics
- Google Analytics 4 / Plausible integratsiya
- Funnelni kuzatish: kirish → hero → CTA → signup
- A/B test uchun flag tizimi

#### 11. Cookie consent
- GDPR uchun cookie banner
- Foydalanuvchi tanlovini saqlash

---

## Brauzer qo'llab-quvvatlash

| Brauzer | Holat |
|---------|-------|
| Chrome 100+ | ✅ To'liq |
| Firefox 100+ | ✅ To'liq |
| Safari 15+ | ✅ To'liq |
| Edge 100+ | ✅ To'liq |
| Mobil Chrome | ✅ |
| Mobil Safari | ✅ |

---

## Sozlash

### Ranglarni o'zgartirish
`css/main.css` ning boshidagi `:root` blokida:
```css
:root {
  --g1: #468432;  /* asosiy yashil */
  --g2: #9AD872;  /* highlight yashil */
  --y1: #FFEF91;  /* sariq */
  --y2: #FFA02E;  /* to'q sariq */
}
```

### Dark mode standart qilish
`index.html` ning `<html>` tagida:
```html
<html data-theme="dark">   <!-- yoki "light" -->
```

### Narxlarni yangilash
`pages/pricing.html` da JavaScript blokida oylik/yillik narxlarni o'zgartiring.

---

## Litsenziya

© 2025 Ilmmate. Barcha huquqlar himoyalangan.
