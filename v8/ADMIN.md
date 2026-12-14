# פאנל הניהול של רות (Decap CMS על Vercel)

הפאנל נמצא בכתובת `/admin`. כל שמירה בו נכנסת כ־commit למאגר בגיטהאב, ו־Vercel מעלה את האתר מחדש תוך כדקה.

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
2. המאגר הוא `mirideutsch2-cloud/ruth-soffer-landing` והאתר יושב בתיקייה `v8`. ב־Vercel: Project ← Settings ← General ← Root Directory = `v8`.
3. בגיטהאב: Settings ← Developer settings ← OAuth Apps ← New OAuth App
   - Homepage URL: הכתובת של האתר ב־Vercel, למשל `https://ruth-soffer.vercel.app`
   - Authorization callback URL: אותה כתובת עם `/api/callback`, למשל `https://ruth-soffer.vercel.app/api/callback`
   - אחרי השמירה העתיקו את ה־Client ID, וצרו Client secret.
4. ב־Vercel: Project ← Settings ← Environment Variables. הוסיפו:
   - `GITHUB_CLIENT_ID`
   - `GITHUB_CLIENT_SECRET`

   אחר כך עשו Redeploy.
5. רות צריכה חשבון גיטהאב עם הרשאת כתיבה למאגר: Settings ← Collaborators ← Add people.
6. נכנסים ל־`https://<האתר>/admin` ← Login with GitHub.

## אם עוברים לדומיין משלכם
מעדכנים את שתי הכתובות ב־OAuth App של גיטהאב לדומיין החדש.
