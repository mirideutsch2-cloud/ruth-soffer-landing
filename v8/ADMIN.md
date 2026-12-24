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

## לקוחות: הפניות מהטופס בגוגל שיטס
כל פנייה מהטופס נכנסת כשורה בגיליון שבחשבון הגוגל של רות (לשונית "פניות"), רות מקבלת עליה מייל, והלקוחה עוברת לדף התודה. כפתור "לקוחות" בתפריט הפאנל פותח את הגיליון. במאגר לא נשמרים שמות, טלפונים או כתובת הגיליון.

1. בחשבון של רות: גיליון חדש ← תוספים (Extensions) ← Apps Script ← מדביקים את `google-sheet/leads.gs` ← שמירה ← הפעלה (Run) פעם אחת, כדי לאשר שליחת מייל. מגיע מייל בדיקה.
2. פריסה (Deploy) ← New deployment ← Web app. Execute as: Me. Who has access: Anyone. מאשרים ומעתיקים את הכתובת שמסתיימת ב־`/exec`.
3. ב־Cloudflare: Variables and Secrets ← Secret בשם `LEADS_SCRIPT_URL` עם הכתובת הזאת. אחר כך: Deployments ← Retry deployment.

כשמשנים את הקוד: מדביקים, שומרים, מריצים (Run) פעם אחת ומאשרים, ורק אז Deploy ← Manage deployments ← העיפרון ← Version: New version ← Deploy. כך הכתובת נשארת אותה כתובת ואין מה לעדכן ב־Cloudflare. בלי האישור לפני הפריסה, השמירה עלולה להיכשל. אם מייל לא נשלח, הפנייה בכל זאת נשמרת ומופיעה הערה על התאריך בשורה שלה.

הכתובת הזאת פרטית: מי שמחזיק בה יכול להוסיף שורות לגיליון. אם שמירה נכשלת, הלקוחה רואה הודעה עם קישור לוואטסאפ, השגיאה נרשמת בלוג של Cloudflare, ובלחיצה על "לקוחות" מופיעה הודעה שמסבירה מה חסר.

## אם עוברים לדומיין משלכם
מעדכנים את שתי הכתובות ב־OAuth App של גיטהאב לדומיין החדש.


## Vercel
הכתובת `ruth-soffer-landing-v8.vercel.app` מגישה עותק מלא של האתר (מאותו ריפו, מתעדכן בכל דחיפה). הכתובת הראשית היא Cloudflare: ה-canonical מצביע עליה, ו־/admin ב-Vercel מפנה לפאנל ב-Cloudflare, כי הכניסה עם GitHub עובדת רק שם.
