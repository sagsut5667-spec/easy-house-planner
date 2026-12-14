# Easy House Planner – Login Starter (पहिला टप्पा)

हा मोबाईल-फ्रेंडली Login/Registration नमुना आहे. हा पूर्ण Easy House Planner नाही; नकाशा editor, पेमेंट किंवा डाउनलोड अजून जोडलेले नाहीत.

## काय समाविष्ट आहे
- Email/Gmail + Password Sign Up आणि Login
- Email verification (Supabase Auth सेटिंगनुसार)
- Password reset
- Logout
- Supabase database मधील profiles आणि projects टेबल
- Row Level Security (RLS): प्रत्येक User ला स्वतःचेच projects

## सुरू करण्यासाठी
1. https://supabase.com वर प्रोजेक्ट तयार करा.
2. Supabase Dashboard → SQL Editor उघडा.
3. `supabase-setup.sql` मधील संपूर्ण SQL चालवा.
4. Project Settings → API मधून Project URL आणि Publishable/Anon key घ्या.
5. `src.js` मध्ये `SUPABASE_URL` आणि `SUPABASE_ANON_KEY` भरा.
6. Node.js 20.19+ किंवा 22.12+ असलेल्या संगणकावर या फोल्डरमध्ये:
   - `npm install`
   - `npm run dev`
7. दाखवलेली local URL ब्राउझरमध्ये उघडा.

## Supabase Auth सेटिंग
- Authentication → URL Configuration मध्ये Site URL आणि Redirect URLs सेट करा.
- Authentication → Providers → Email सक्षम ठेवा.
- Email confirmation सक्षम ठेवल्यास नवीन User ने inbox मधील लिंक उघडणे आवश्यक आहे.
- उत्पादनात स्वतःचा SMTP provider जोडण्याचा विचार करा; default email मर्यादित असू शकतो.

## अत्यंत महत्त्वाची सुरक्षा
- `service_role` key कधीही browser/frontend मध्ये ठेवू नका.
- फक्त Publishable/Anon key frontend मध्ये वापरा.
- RLS बंद करू नका.
- ₹49 पेमेंट, ₹299 subscription quota, premium export आणि signed download links हे client-side वर विश्वास ठेवून नियंत्रित करू नका. ते पुढे सुरक्षित server/backend मधूनच तपासले पाहिजेत.
- कोणतेही खरे ग्राहक खाते किंवा पेमेंट सुरू करण्यापूर्वी security review, privacy policy आणि terms पूर्ण करा.

## पुढील विकास
या Auth मॉड्यूलला Easy House Planner drawing editor सोबत जोडणे, project auto-save/load API तयार करणे, नंतर payment entitlement आणि 10-plan monthly quota server-side लागू करणे.
