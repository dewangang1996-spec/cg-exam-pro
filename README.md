# CG Exam Pro — वास्तविक परीक्षा पर आधारित अभ्यास प्रश्न

React + Vite + Tailwind + Supabase. Vercel पर चलता है।

## एक बार की सेटिंग (लगभग 20 मिनट)

### 1. GitHub पर नया कोड डालें
1. GitHub पर अपनी `cg-exam-pro` रिपॉज़िटरी खोलें।
2. पुरानी सभी फ़ाइलें/फ़ोल्डर हटा दें (खासकर `src` — उसमें कई डुप्लिकेट फ़ोल्डर थे)।
3. इस ZIP की सारी फ़ाइलें **Add file → Upload files** से अपलोड करके Commit करें।
4. Vercel अपने-आप नई वेबसाइट बना देगा।

### 2. Supabase डेटाबेस
1. Supabase → आपका प्रोजेक्ट → **SQL Editor** → New query।
2. `supabase/schema.sql` की पूरी सामग्री पेस्ट करके **Run** दबाएँ।
   (यह पुरानी टेबल्स को नहीं छूता, सभी नई टेबल्स अलग नाम से बनाता है।)
3. वेबसाइट पर अपने Gmail से एक बार लॉगिन/रजिस्टर करें।
4. SQL Editor में चलाएँ (अपना ईमेल डालें) — अब आप Admin हैं:
   ```sql
   update members set role = 'admin' where email = 'aapka-email@gmail.com';
   ```

### 3. Vercel में Environment Variables
Vercel → Project → Settings → Environment Variables (पहले से हैं तो वैसे ही रहने दें):
- `VITE_SUPABASE_URL` = Supabase → Project Settings → API → Project URL
- `VITE_SUPABASE_ANON_KEY` = वहीं का `anon public` key

### 4. Gmail (Google) से लॉगिन चालू करें
1. Supabase → **Authentication → Sign In / Providers → Google** → Enable।
2. Google Cloud Console में OAuth Client बनाकर Client ID / Secret यहाँ डालें
   (Supabase उसी पेज पर Redirect URL दिखाता है, उसे Google में जोड़ें)।
3. Supabase → Authentication → **URL Configuration** → Site URL = `https://cg-exam-pro.vercel.app`
4. ईमेल-पासवर्ड वाला रजिस्ट्रेशन पहले से चालू है। मोबाइल/WhatsApp नंबर रजिस्ट्रेशन में ही लिया जाता है;
   Google से आए विद्यार्थी से पहली बार में नंबर अपने-आप पूछा जाता है।

### 5. ऑटोमैटिक भुगतान (Razorpay) — कमाई के लिए
1. razorpay.com पर अकाउंट बनाकर KYC पूरा करें → Settings → API Keys → Key ID व Secret लें।
2. Supabase → **Edge Functions** → Deploy new function → नाम `razorpay-order`,
   `supabase/functions/razorpay-order/index.ts` का कोड पेस्ट करें। फिर `razorpay-verify` भी इसी तरह।
3. Supabase → Edge Functions → **Secrets** में जोड़ें:
   - `RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET`
4. हो गया — विद्यार्थी "PRO पास" से भुगतान करेगा और पास तुरंत अपने-आप चालू हो जाएगा।
   Admin → "पास प्लान व कमाई" में कीमत बदलें और सारी कमाई देखें।

## Admin पैनल (केवल Admin को दिखता है)
| सेक्शन | काम |
|---|---|
| डैशबोर्ड | कमाई, विद्यार्थी, टेस्ट, जाँच बाकी |
| परीक्षा श्रेणियाँ | CG Vyapam, CGPSC… जोड़ें/छिपाएँ/हटाएँ |
| टेस्ट | मॉक, सेक्शनल, क्विज़, लाइव, सब्जेक्टिव, PYQ — श्रेणी चुनें, टेस्ट सिर्फ़ वहीं दिखेगा |
| प्रश्न जोड़ें | एक-एक करके या 100+ प्रश्न एक साथ पेस्ट |
| सब्जेक्टिव जाँच | लिखित उत्तरों को अंक दें |
| भर्ती / करेंट अफेयर्स / नोट्स | अपडेट्स डालें |
| विद्यार्थी | खोजें, CSV डाउनलोड, किसी को मुफ़्त पास दें |
| पास प्लान व कमाई | कीमतें व भुगतान सूची |
| साइट सेटिंग्स | नाम, टैगलाइन, चलती पट्टी, सेक्शन चालू/बंद, AdSense |

**नया Admin सेक्शन जोड़ना/हटाना:** `src/admin/AdminApp.tsx` में `SECTIONS` सूची में एक पंक्ति जोड़ें/हटाएँ।

## प्रश्न पेस्ट करने का फ़ॉर्मेट
```
खंड: इतिहास

1. छत्तीसगढ़ राज्य का गठन कब हुआ?
A) 1 नवंबर 2000
B) 15 नवंबर 2000
C) 1 नवंबर 2001
D) 26 जनवरी 2000
उत्तर: A
व्याख्या: 1 नवंबर 2000 को राज्य बना।

2. लोक-संस्कृति पर 150 शब्दों में टिप्पणी लिखिए।
अंक: 10
```
हर प्रश्न के बीच एक खाली लाइन। बिना विकल्प वाला प्रश्न अपने-आप सब्जेक्टिव बनता है।

## लोकल चलाना
```
npm install
cp .env.example .env   # अपनी keys डालें
npm run dev
```
