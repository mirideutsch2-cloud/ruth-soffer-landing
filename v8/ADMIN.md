# פאנל הניהול של רות (Decap CMS על Cloudflare Pages)

הפאנל נמצא בכתובת `/admin`. כל שמירה בו נכנסת כ־commit למאגר בגיטהאב, ו־Cloudflare מעלה את האתר מחדש תוך כדקה.

## מה אפשר לערוך
- **תמונות לפני / אחרי**: הגלריה של גבות ושל שפתיים (`content/works.json`). התמונות שמעלים נשמרות ב־`assets/uploads`.
- **תוכן האתר** (`content/site.json`):
  - מספר הוואטסאפ, שמחבר את כל כפתורי הוואטסאפ באתר.
  - המחיר, שמתעדכן בכל המקומות בדף.
  - משפט הפתיחה.
  - השאלות הנפוצות.
  - צילומי המסך מוואטסאפ.

## הגדרה חד־פעמית (בערך 10 דקות)
1. שימו לב: המאגר ציבורי, ולכן גם קבצי הפונטים (ברישיון) גלויים בו.
2. המאגר הוא `mirideutsch2-cloud/ruth-soffer-landing` והאתר יושב בתיקייה `v8`. ב־Cloudflare: Workers & Pages ← ruth-soffer ← Settings ← Build ← Root directory = `v8`.
3. בגיטהאב: Settings ← Developer settings ← OAuth Apps ← New OAuth App
   - Homepage URL: `https://ruth-soffer.pages.dev`
   - Authorization callback URL: `https://ruth-soffer.pages.dev/api/callback`
   - אחרי השמירה העתיקו את ה־Client ID, וצרו Client secret.
4. ב־Cloudflare: Workers & Pages ← ruth-soffer ← Settings ← Variables and Secrets. הוסיפו (את הסוד כ־Secret):
   - `GITHUB_CLIENT_ID`
   - `GITHUB_CLIENT_SECRET`

   אחר כך: Deployments ← Retry deployment.
5. רות צריכה חשבון גיטהאב עם הרשאת כתיבה למאגר: Settings ← Collaborators ← Add people.
6. נכנסים ל־`https://<האתר>/admin` ← Login with GitHub.

## אם עוברים לדומיין משלכם
מעדכנים את שתי הכתובות ב־OAuth App של גיטהאב לדומיין החדש.


## Vercel
הכתובת `ruth-soffer-landing-v8.vercel.app` מגישה עותק מלא של האתר (מאותו ריפו, מתעדכן בכל דחיפה). הכתובת הראשית היא Cloudflare: ה-canonical מצביע עליה, ו־/admin ב-Vercel מפנה לפאנל ב-Cloudflare, כי הכניסה עם GitHub עובדת רק שם.
