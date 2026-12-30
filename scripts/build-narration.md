# תסריט הקלטת קריינות לסרטוני המגיש

כל שורה ברשימה היא משפט הקריינות של סצנה אחת בסרטון מגיש (הדובי ליד השקופית).
מקליטים כל שורה בקובץ נפרד ושומרים אותו בנתיב שרשום לידה:

`public/audio/<מזהה הסרטון>/<מזהה הסצנה>.mp3`

אחרי שמניחים את הקבצים בתיקיות, מריצים:

```text
npm run narration:manifest
```

הפקודה בונה את `src/data/narrationManifest.ts` עם הכתובת והמשך של כל קובץ,
והנגן משתמש בהקלטה במקום בקול המכשיר. בלי קבצים הסרטונים עדיין עובדים:
הנגן עובר לקול העברי של המכשיר, ואם אין כזה — הכיתוב בדובי ובשורת הכתוביות
מתקדם בקצב קריאה.

סך הכול 41 סרטוני מגיש.

## קוראים לאט את השאלה (read-carefully)

- `public/audio/read-carefully/read-carefully-sc01.mp3` — רוב הטעויות המיותרות נולדות מקריאה מהירה מדי.
- `public/audio/read-carefully/read-carefully-sc02.mp3` — כשקוראים לאט, מבחינים במילים קטנות שמשנות את המשמעות.
- `public/audio/read-carefully/read-carefully-sc03.mp3` — חשוב לזכור: קוראים את השאלה כולה לפני שמביטים באפשרויות.
- `public/audio/read-carefully/read-carefully-sc04.mp3` — חשוב לזכור: שמים לב למילים כמו לא, תמיד או מעולם לא.
- `public/audio/read-carefully/read-carefully-sc05.mp3` — חשוב לזכור: קוראים שוב רק את החלק המבלבל.
- `public/audio/read-carefully/read-carefully-sc06.mp3` — חשוב לזכור: רק אז משווים את האפשרויות אחת לאחת.
- `public/audio/read-carefully/read-carefully-sc07.mp3` — מחפשים את המילה שמשלימה את המשפט ומתאימה לרמזים שבו.
- `public/audio/read-carefully/read-carefully-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/read-carefully/read-carefully-sc09.mp3` — מחפשים במשפט מילות קישור ורמזים שמורים לאיזו מילה מתאימה.
- `public/audio/read-carefully/read-carefully-sc10.mp3` — בלי אור ומים הפרח נובל ולא מתפתח.
- `public/audio/read-carefully/read-carefully-sc11.mp3` — ב (להתחזק) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ג (לפרוח) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ד (לגדול) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו.
- `public/audio/read-carefully/read-carefully-sc12.mp3` — התשובה הנכונה היא א: לנבול.
- `public/audio/read-carefully/read-carefully-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. קוראים לאט ומבינים לפני שבוחרים
- `public/audio/read-carefully/read-carefully-sc14.mp3` — כל הכבוד שהקשבתם עד הסוף. עכשיו תורכם לנסות ולגלות לבד.

## שיטת ההדרה: מוחקים תשובות שלא יכולות להיות (elimination-method)

- `public/audio/elimination-method/elimination-method-sc01.mp3` — לפעמים קל יותר למצוא מה לא נכון מאשר מה נכון.
- `public/audio/elimination-method/elimination-method-sc02.mp3` — בכל שאלה אפשר למחוק אפשרויות שברור שאינן מתאימות, ואז קל יותר לבחור.
- `public/audio/elimination-method/elimination-method-sc03.mp3` — חשוב לזכור: מסמנים באיקס כל אפשרות שסותרת את השאלה.
- `public/audio/elimination-method/elimination-method-sc04.mp3` — חשוב לזכור: משאירים רק אפשרויות שעדיין אפשריות.
- `public/audio/elimination-method/elimination-method-sc05.mp3` — חשוב לזכור: כשנותרו שתיים, משווים ביניהן בעיון.
- `public/audio/elimination-method/elimination-method-sc06.mp3` — חשוב לזכור: אם נשארה אחת, זו התשובה.
- `public/audio/elimination-method/elimination-method-sc07.mp3` — מחפשים את הקשר בין המילים ומוצאים זוג המקיים בדיוק את אותו קשר.
- `public/audio/elimination-method/elimination-method-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/elimination-method/elimination-method-sc09.mp3` — קודם מנסחים במילים את הקשר בין שתי המילים הראשונות, ורק אז בודקים את האפשרויות.
- `public/audio/elimination-method/elimination-method-sc10.mp3` — הקשר הוא הפך: שמח קשור ל־עצוב באותו אופן שבו גבוה קשור ל־נמוך.
- `public/audio/elimination-method/elimination-method-sc11.mp3` — א (מצלמה : צלם) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ב (חלב : גבינה) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ג (חכם : נבון) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו.
- `public/audio/elimination-method/elimination-method-sc12.mp3` — התשובה הנכונה היא ד: גבוה : נמוך.
- `public/audio/elimination-method/elimination-method-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. קוראים לאט ומבינים לפני שבוחרים
- `public/audio/elimination-method/elimination-method-sc14.mp3` — כל הכבוד שהקשבתם עד הסוף. עכשיו תורכם לנסות ולגלות לבד.

## ניהול זמן: מה עושים כשנתקעים? (time-management)

- `public/audio/time-management/time-management-sc01.mp3` — נתקעתם על שאלה? הזמן ממשיך לרוץ גם בלי התשובה.
- `public/audio/time-management/time-management-sc02.mp3` — שאלה אחת לא שווה את הזמן של חמש שאלות אחרות. נלמד מתי לדלג.
- `public/audio/time-management/time-management-sc03.mp3` — חשוב לזכור: אם אין רעיון תוך זמן קצר, מסמנים וממשיכים.
- `public/audio/time-management/time-management-sc04.mp3` — חשוב לזכור: עוברים לשאלות שאפשר לפתור מיד.
- `public/audio/time-management/time-management-sc05.mp3` — חשוב לזכור: חוזרים בסוף רק לשאלות שסימנתם.
- `public/audio/time-management/time-management-sc06.mp3` — חשוב לזכור: משאירים זמן קצר לבדיקה אחרונה.
- `public/audio/time-management/time-management-sc07.mp3` — מחפשים מה משתנה בכל צעד: צורה, צבע, גודל, כיוון או כמות.
- `public/audio/time-management/time-management-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/time-management/time-management-sc09.mp3` — משווים צורה לצורה ובודקים מה מתחלף: צבע או מילוי, גודל, כיוון, מספר צלעות או מיקום הנקודה.
- `public/audio/time-management/time-management-sc10.mp3` — בכל שורה ובכל טור כל צורה מופיעה פעם אחת בדיוק.
- `public/audio/time-management/time-management-sc11.mp3` — בשורה השנייה כבר מופיעים משולש ומחומש, ובטור השלישי כבר מופיעים מחומש ומשולש. לכן במשבצת החסרה מופיע ריבוע — הצורה היחידה שעדיין לא הופיעה שם.
- `public/audio/time-management/time-management-sc12.mp3` — אפשר לפסול צורות אחרות כי הן אינן ממשיכות את החוקיות שמופיעה בכל הצעדים, כמו שמופיע בהסבר.
- `public/audio/time-management/time-management-sc13.mp3` — התשובה הנכונה היא א: ריבוע.
- `public/audio/time-management/time-management-sc14.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. קוראים לאט ומבינים לפני שבוחרים
- `public/audio/time-management/time-management-sc15.mp3` — כל הכבוד שהקשבתם עד הסוף. עכשיו תורכם לנסות ולגלות לבד.

## לנחש חכם (smart-guessing)

- `public/audio/smart-guessing/smart-guessing-sc01.mp3` — גם כשלא יודעים בוודאות, אפשר לבחור חכם יותר.
- `public/audio/smart-guessing/smart-guessing-sc02.mp3` — אם פסלתם שתי אפשרויות, הסיכוי שלכם כבר גדול בהרבה מניחוש עיוור.
- `public/audio/smart-guessing/smart-guessing-sc03.mp3` — חשוב לזכור: קודם כול מדיחים אפשרויות בלתי סבירות.
- `public/audio/smart-guessing/smart-guessing-sc04.mp3` — חשוב לזכור: בוחרים בין האפשרויות שנותרו על פי הוכחה חלקית.
- `public/audio/smart-guessing/smart-guessing-sc05.mp3` — חשוב לזכור: נמנעים מבחירה חוזרת באותה אפשרות מכל שאלה.
- `public/audio/smart-guessing/smart-guessing-sc06.mp3` — חשוב לזכור: מסמנים משהו בכל שאלה, אם זמן מאפשר.
- `public/audio/smart-guessing/smart-guessing-sc07.mp3` — מחפשים את הכלל שלפיו המספרים משתנים מצעד לצעד.
- `public/audio/smart-guessing/smart-guessing-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/smart-guessing/smart-guessing-sc09.mp3` — מסתכלים על ההפרש בין כל שני מספרים סמוכים: 5, 5, 5. ההפרש קבוע, ולכן החוק ברור.
- `public/audio/smart-guessing/smart-guessing-sc10.mp3` — הסדרה עולה ב־5 בכל צעד.
- `public/audio/smart-guessing/smart-guessing-sc11.mp3` — מחילים את הכלל על המקום החסר ומקבלים 40.
- `public/audio/smart-guessing/smart-guessing-sc12.mp3` — א (50) לא מתאימה, כי החישוב הנכון נותן 40. ב (140) לא מתאימה, כי החישוב הנכון נותן 40. ד (36) לא מתאימה, כי החישוב הנכון נותן 40.
- `public/audio/smart-guessing/smart-guessing-sc13.mp3` — התשובה הנכונה היא ג: 40.
- `public/audio/smart-guessing/smart-guessing-sc14.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. קוראים לאט ומבינים לפני שבוחרים
- `public/audio/smart-guessing/smart-guessing-sc15.mp3` — כל הכבוד שהקשבתם עד הסוף. עכשיו תורכם לנסות ולגלות לבד.

## חוזרים ובודקים (review-check)

- `public/audio/review-check/review-check-sc01.mp3` — בדיקה קצרה בסוף יכולה לתקן כמה טעויות גדולות.
- `public/audio/review-check/review-check-sc02.mp3` — אם נותר זמן, חזרו קודם לשאלות שסימנתם, ואחר כך בדקו סימונים חשודים.
- `public/audio/review-check/review-check-sc03.mp3` — חשוב לזכור: בודקים שכל שאלה סומנה בדיוק פעם אחת.
- `public/audio/review-check/review-check-sc04.mp3` — חשוב לזכור: חוזרים לשאלות שסומנו כמסופקות.
- `public/audio/review-check/review-check-sc05.mp3` — חשוב לזכור: מוודאים שמספרי השאלות תואמים בדף התשובות.
- `public/audio/review-check/review-check-sc06.mp3` — חשוב לזכור: לא משנים תשובה בלי סיבה ברורה.
- `public/audio/review-check/review-check-sc07.mp3` — מחפשים את התוצאה החשבונית הנכונה של השאלה.
- `public/audio/review-check/review-check-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/review-check/review-check-sc09.mp3` — כותבים את התרגיל מן הנתונים שבשאלה ומחשבים לאט, שלב אחר שלב.
- `public/audio/review-check/review-check-sc10.mp3` — הנחה של 10% מורידה את המחיר ל־27 שקלים לחולצה, ומחיר 4 חולצות הוא 27 × 4 = 108.
- `public/audio/review-check/review-check-sc11.mp3` — א (138) לא מתאימה, כי החישוב הנכון נותן 108. ג (81) לא מתאימה, כי החישוב הנכון נותן 108. ד (120) לא מתאימה, כי החישוב הנכון נותן 108.
- `public/audio/review-check/review-check-sc12.mp3` — התשובה הנכונה היא ב: 108.
- `public/audio/review-check/review-check-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. קוראים לאט ומבינים לפני שבוחרים
- `public/audio/review-check/review-check-sc14.mp3` — כל הכבוד שהקשבתם עד הסוף. עכשיו תורכם לנסות ולגלות לבד.

## להירגע לפני המבחן: נשימות (calm-breathing)

- `public/audio/calm-breathing/calm-breathing-sc01.mp3` — לחץ קטן לפני מבחן הוא טבעי, ואפשר להרגיע אותו.
- `public/audio/calm-breathing/calm-breathing-sc02.mp3` — היום נתרגל נשימה איטית שעוזרת לגוף להירגע לפני שמתחילים.
- `public/audio/calm-breathing/calm-breathing-sc03.mp3` — חשוב לזכור: יושבים עם גב ישר ורגליים על הרצפה.
- `public/audio/calm-breathing/calm-breathing-sc04.mp3` — חשוב לזכור: שואפים לאט דרך האף וסופרים עד ארבע.
- `public/audio/calm-breathing/calm-breathing-sc05.mp3` — חשוב לזכור: נושפים לאט דרך הפה וסופרים עד ארבע.
- `public/audio/calm-breathing/calm-breathing-sc06.mp3` — חשוב לזכור: חוזרים על כך חמש פעמים ומרפים את הכתפיים.
- `public/audio/calm-breathing/calm-breathing-sc07.mp3` — מחפשים בקטע את ההוכחה המדויקת לתשובה.
- `public/audio/calm-breathing/calm-breathing-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/calm-breathing/calm-breathing-sc09.mp3` — קוראים שוב רק את המשפטים הרלוונטיים בקטע ומחפשים בהם את הראיה המפורשת.
- `public/audio/calm-breathing/calm-breathing-sc10.mp3` — הניסוי בודק את השפעת הגורם הנחקר על הגובה.
- `public/audio/calm-breathing/calm-breathing-sc11.mp3` — ב (לבדוק איזה צמח טעים יותר) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ג (למדוד את גובה הבניין) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ד (לבדוק מי ינצח בתחרות ריצה) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו.
- `public/audio/calm-breathing/calm-breathing-sc12.mp3` — התשובה הנכונה היא א: לבדוק כיצד טמפרטורת הגידול משפיעה על גובה הנבטים.
- `public/audio/calm-breathing/calm-breathing-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. קוראים לאט ומבינים לפני שבוחרים
- `public/audio/calm-breathing/calm-breathing-sc14.mp3` — כל הכבוד שהקשבתם עד הסוף. עכשיו תורכם לנסות ולגלות לבד.

## הלילה שלפני והבוקר של המבחן (night-before)

- `public/audio/night-before/night-before-sc01.mp3` — הכנה טובה מתחילה כבר בלילה שלפני.
- `public/audio/night-before/night-before-sc02.mp3` — שינה טובה וארוחת בוקר מסודרת עושות פלאים ליכולת הריכוז.
- `public/audio/night-before/night-before-sc03.mp3` — חשוב לזכור: הולכים לישון בשעה סבירה ולא מאוחרת.
- `public/audio/night-before/night-before-sc04.mp3` — חשוב לזכור: אוכלים ארוחת בוקר מזינה בבוקר המבחן.
- `public/audio/night-before/night-before-sc05.mp3` — חשוב לזכור: מכינים תיק וכלי כתיבה כבר בערב.
- `public/audio/night-before/night-before-sc06.mp3` — חשוב לזכור: נמנעים מתרגול לחוץ ברגע האחרון.
- `public/audio/night-before/night-before-sc07.mp3` — מחפשים את המסקנה שנובעת בוודאות מן הנתונים.
- `public/audio/night-before/night-before-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/night-before/night-before-sc09.mp3` — לפי הסדר ניתן להסיק שנועם הגבוה מכולם.
- `public/audio/night-before/night-before-sc10.mp3` — ב (יוסי) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ג (רון) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ד (דני) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו.
- `public/audio/night-before/night-before-sc11.mp3` — התשובה הנכונה היא א: נועם.
- `public/audio/night-before/night-before-sc12.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. קוראים לאט ומבינים לפני שבוחרים
- `public/audio/night-before/night-before-sc13.mp3` — כל הכבוד שהקשבתם עד הסוף. עכשיו תורכם לנסות ולגלות לבד.

## איך קוראים קטע במבחן? (reading-how-to-read)

- `public/audio/reading-how-to-read/reading-how-to-read-sc01.mp3` — קטע ארוך במבחן לא צריך להפחיד. קוראים אותו בחלקים.
- `public/audio/reading-how-to-read/reading-how-to-read-sc02.mp3` — נלמד לקרוא קטע בצורה מסודרת: קודם את התמונה הכללית, אחר כך את הפרטים.
- `public/audio/reading-how-to-read/reading-how-to-read-sc03.mp3` — חשוב לזכור: קוראים את הקטע כולו פעם אחת ברצף.
- `public/audio/reading-how-to-read/reading-how-to-read-sc04.mp3` — חשוב לזכור: עוצרים לרגע וחושבים על מה היה הנושא.
- `public/audio/reading-how-to-read/reading-how-to-read-sc05.mp3` — חשוב לזכור: בשאלות ממוקדות חוזרים רק למשפטים הרלוונטיים.
- `public/audio/reading-how-to-read/reading-how-to-read-sc06.mp3` — חשוב לזכור: לא קוראים כל מילה פעמיים בלחץ.
- `public/audio/reading-how-to-read/reading-how-to-read-sc07.mp3` — מחפשים בקטע את ההוכחה המדויקת לתשובה.
- `public/audio/reading-how-to-read/reading-how-to-read-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/reading-how-to-read/reading-how-to-read-sc09.mp3` — קוראים שוב רק את המשפטים הרלוונטיים בקטע ומחפשים בהם את הראיה המפורשת.
- `public/audio/reading-how-to-read/reading-how-to-read-sc10.mp3` — הניסוי בודק את השפעת הגורם הנחקר על הגובה.
- `public/audio/reading-how-to-read/reading-how-to-read-sc11.mp3` — ב (לבדוק מי ינצח בתחרות ריצה) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ג (לבדוק איזה צמח טעים יותר) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ד (למדוד את גובה הבניין) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו.
- `public/audio/reading-how-to-read/reading-how-to-read-sc12.mp3` — התשובה הנכונה היא א: לבדוק כיצד תדירות ההשקיה משפיעה על גובה הנבטים.
- `public/audio/reading-how-to-read/reading-how-to-read-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. קוראים את הקטע כולו לפני שעונים
- `public/audio/reading-how-to-read/reading-how-to-read-sc14.mp3` — כל הכבוד שהקשבתם עד הסוף. עכשיו תורכם לנסות ולגלות לבד.

## מוצאים את הרעיון המרכזי (reading-main-idea)

- `public/audio/reading-main-idea/reading-main-idea-sc01.mp3` — הרעיון המרכזי הוא המשפט שכל הקטע מסתובב סביבו.
- `public/audio/reading-main-idea/reading-main-idea-sc02.mp3` — אפשרות טובה לרעיון מרכזי מכסה את הקטע כולו, ולא פרט קטן מתוכו.
- `public/audio/reading-main-idea/reading-main-idea-sc03.mp3` — חשוב לזכור: שואלים את עצמכם על מה הקטע כולו מדבר.
- `public/audio/reading-main-idea/reading-main-idea-sc04.mp3` — חשוב לזכור: פסלים אפשרויות על פרט צר מדי.
- `public/audio/reading-main-idea/reading-main-idea-sc05.mp3` — חשוב לזכור: פסלים אפשרויות רחבות מדי שאינן בקטע.
- `public/audio/reading-main-idea/reading-main-idea-sc06.mp3` — חשוב לזכור: בוחרים אפשרות שמתאימה לפתיחה ולסיום.
- `public/audio/reading-main-idea/reading-main-idea-sc07.mp3` — מחפשים בקטע את ההוכחה המדויקת לתשובה.
- `public/audio/reading-main-idea/reading-main-idea-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/reading-main-idea/reading-main-idea-sc09.mp3` — קוראים שוב רק את המשפטים הרלוונטיים בקטע ומחפשים בהם את הראיה המפורשת.
- `public/audio/reading-main-idea/reading-main-idea-sc10.mp3` — הקטע מתאר מדידה, שינויים וחיסכון במים.
- `public/audio/reading-main-idea/reading-main-idea-sc11.mp3` — א (תיאור של יום גשום במיוחד) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ג (סיפור על שחייה בבריכה) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ד (היסטוריה של בניית סכרים) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו.
- `public/audio/reading-main-idea/reading-main-idea-sc12.mp3` — התשובה הנכונה היא ב: פרויקט חיסכון במים בבית הספר בעקבות מדידה והשוואה.
- `public/audio/reading-main-idea/reading-main-idea-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. קוראים את הקטע כולו לפני שעונים
- `public/audio/reading-main-idea/reading-main-idea-sc14.mp3` — כל הכבוד שהקשבתם עד הסוף. עכשיו תורכם לנסות ולגלות לבד.

## שאלות על פרטים (reading-details)

- `public/audio/reading-details/reading-details-sc01.mp3` — שאלת פרטים דורשת משפט אחד מדויק מתוך הקטע.
- `public/audio/reading-details/reading-details-sc02.mp3` — בשאלות פרטים לא מנחשים מהזיכרון הכללי. חוזרים למשפט שבו כתוב הפרט.
- `public/audio/reading-details/reading-details-sc03.mp3` — חשוב לזכור: קוראים את השאלה ומחפשים את מילות המפתח שלה.
- `public/audio/reading-details/reading-details-sc04.mp3` — חשוב לזכור: מוצאים את המשפט בקטע שבו נמצא הפרט.
- `public/audio/reading-details/reading-details-sc05.mp3` — חשוב לזכור: משווים את האפשרויות רק לפרט שמצאתם.
- `public/audio/reading-details/reading-details-sc06.mp3` — חשוב לזכור: זהירים ממסיחים הדומים לפרטים אחרים בקטע.
- `public/audio/reading-details/reading-details-sc07.mp3` — מחפשים בקטע את ההוכחה המדויקת לתשובה.
- `public/audio/reading-details/reading-details-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/reading-details/reading-details-sc09.mp3` — קוראים שוב רק את המשפטים הרלוונטיים בקטע ומחפשים בהם את הראיה המפורשת.
- `public/audio/reading-details/reading-details-sc10.mp3` — הקטע מתאר כיצד חולק תקציב התערוכה בין סעיפיו.
- `public/audio/reading-details/reading-details-sc11.mp3` — א (בחירת נבחרת כדורגל) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ג (סיפור על חנות ספרים) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ד (תיאור של טיול שנתי) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו.
- `public/audio/reading-details/reading-details-sc12.mp3` — התשובה הנכונה היא ב: תכנון תקציב של תערוכת מדע כיתתית.
- `public/audio/reading-details/reading-details-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. קוראים את הקטע כולו לפני שעונים
- `public/audio/reading-details/reading-details-sc14.mp3` — כל הכבוד שהקשבתם עד הסוף. עכשיו תורכם לנסות ולגלות לבד.

## שאלות הסקה: מה אפשר להבין? (reading-inference)

- `public/audio/reading-inference/reading-inference-sc01.mp3` — הסקה טובה היא צעד אחד קטן מעבר למה שכתוב, לא קפיצה גדולה.
- `public/audio/reading-inference/reading-inference-sc02.mp3` — בשאלות הסקה בוחרים תשובה שנובעת מן הנתונים שבקטע, גם אם אינה כתובה במילים.
- `public/audio/reading-inference/reading-inference-sc03.mp3` — חשוב לזכור: אוספים את הנתונים שהקטע כן אומר.
- `public/audio/reading-inference/reading-inference-sc04.mp3` — חשוב לזכור: מחפשים אפשרות שנובעת מהם בהכרח או בהסתברות גבוהה.
- `public/audio/reading-inference/reading-inference-sc05.mp3` — חשוב לזכור: פסלים אפשרויות שמנוגדות לקטע.
- `public/audio/reading-inference/reading-inference-sc06.mp3` — חשוב לזכור: פסלים אפשרויות שאינן נובעות מכלום בקטע.
- `public/audio/reading-inference/reading-inference-sc07.mp3` — מחפשים בקטע את ההוכחה המדויקת לתשובה.
- `public/audio/reading-inference/reading-inference-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/reading-inference/reading-inference-sc09.mp3` — קוראים שוב רק את המשפטים הרלוונטיים בקטע ומחפשים בהם את הראיה המפורשת.
- `public/audio/reading-inference/reading-inference-sc10.mp3` — הקטע מתאר מדידה, שינויים וחיסכון במים.
- `public/audio/reading-inference/reading-inference-sc11.mp3` — א (היסטוריה של בניית סכרים) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ב (תיאור של יום גשום במיוחד) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ג (סיפור על שחייה בבריכה) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו.
- `public/audio/reading-inference/reading-inference-sc12.mp3` — התשובה הנכונה היא ד: פרויקט חיסכון במים בבית הספר בעקבות מדידה והשוואה.
- `public/audio/reading-inference/reading-inference-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. קוראים את הקטע כולו לפני שעונים
- `public/audio/reading-inference/reading-inference-sc14.mp3` — כל הכבוד שהקשבתם עד הסוף. עכשיו תורכם לנסות ולגלות לבד.

## מבינים מילים מההקשר ומטבלאות (reading-vocab-table)

- `public/audio/reading-vocab-table/reading-vocab-table-sc01.mp3` — מילה קשה נעשית קלה הרבה יותר בתוך המשפט שלה.
- `public/audio/reading-vocab-table/reading-vocab-table-sc02.mp3` — נלמד להשתמש בסביבת המילה כדי להבין אותה, ולקרוא נתונים מטבלה בצורה נכונה.
- `public/audio/reading-vocab-table/reading-vocab-table-sc03.mp3` — חשוב לזכור: קוראים את המשפט שבו נמצאת המילה הקשה.
- `public/audio/reading-vocab-table/reading-vocab-table-sc04.mp3` — חשוב לזכור: מחפשים מילים נרדפות או ניגודיות סביבתה.
- `public/audio/reading-vocab-table/reading-vocab-table-sc05.mp3` — חשוב לזכור: בטבלה קוראים קודם את כותרות השורות והעמודות.
- `public/audio/reading-vocab-table/reading-vocab-table-sc06.mp3` — חשוב לזכור: מחפשים את התא המדויק ולא מנחשים מן הזיכרון.
- `public/audio/reading-vocab-table/reading-vocab-table-sc07.mp3` — מחפשים בקטע את ההוכחה המדויקת לתשובה.
- `public/audio/reading-vocab-table/reading-vocab-table-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/reading-vocab-table/reading-vocab-table-sc09.mp3` — קוראים שוב רק את המשפטים הרלוונטיים בקטע ומחפשים בהם את הראיה המפורשת.
- `public/audio/reading-vocab-table/reading-vocab-table-sc10.mp3` — הקטע מתאר מדידות יומיומיות והסקת מסקנות מהגרף.
- `public/audio/reading-vocab-table/reading-vocab-table-sc11.mp3` — א (תיאור של סופה אחת בחוף הים) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ג (הוראות להפעלת תחנת רדיו) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ד (היסטוריה של המצאת המדחום) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו.
- `public/audio/reading-vocab-table/reading-vocab-table-sc12.mp3` — התשובה הנכונה היא ב: מדידות מזג אוויר שבועיות ומה שלומדים מהשוואתן.
- `public/audio/reading-vocab-table/reading-vocab-table-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. קוראים את הקטע כולו לפני שעונים
- `public/audio/reading-vocab-table/reading-vocab-table-sc14.mp3` — כל הכבוד שהקשבתם עד הסוף. עכשיו תורכם לנסות ולגלות לבד.

## חיבור וחיסור שברים (math-fractions-add)

- `public/audio/math-fractions-add/math-fractions-add-sc01.mp3` — לשברים עם אותו מכנה מחברים ומחסרים רק את המונים.
- `public/audio/math-fractions-add/math-fractions-add-sc02.mp3` — נראה איך מחברים שברים בעלי מכנה זהה, ומתי אפשר לפשט אותם.
- `public/audio/math-fractions-add/math-fractions-add-sc03.mp3` — חשוב לזכור: בודקים אם למכנים יש מכנה זהה.
- `public/audio/math-fractions-add/math-fractions-add-sc04.mp3` — חשוב לזכור: מחברים או מחסירים את המונים בלבד.
- `public/audio/math-fractions-add/math-fractions-add-sc05.mp3` — חשוב לזכור: משאירים את המכנה כפי שהוא.
- `public/audio/math-fractions-add/math-fractions-add-sc06.mp3` — חשוב לזכור: מפשטים אם המונה והמכנה מתחלקים בגורם משותף.
- `public/audio/math-fractions-add/math-fractions-add-sc07.mp3` — מחפשים את התוצאה החשבונית הנכונה של השאלה.
- `public/audio/math-fractions-add/math-fractions-add-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/math-fractions-add/math-fractions-add-sc09.mp3` — כותבים את התרגיל מן הנתונים שבשאלה ומחשבים לאט, שלב אחר שלב.
- `public/audio/math-fractions-add/math-fractions-add-sc10.mp3` — מחברים את כל המספרים ומחלקים במספרם, 4, ומקבלים 21.
- `public/audio/math-fractions-add/math-fractions-add-sc11.mp3` — ב (20) לא מתאימה, כי החישוב הנכון נותן 21. ג (61) לא מתאימה, כי החישוב הנכון נותן 21. ד (25) לא מתאימה, כי החישוב הנכון נותן 21.
- `public/audio/math-fractions-add/math-fractions-add-sc12.mp3` — התשובה הנכונה היא א: 21.
- `public/audio/math-fractions-add/math-fractions-add-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. פותרים שלב אחר שלב ובודקים בדרך
- `public/audio/math-fractions-add/math-fractions-add-sc14.mp3` — עכשיו תורכם לנסות ולגלות לבד.

## כפל וחילוק וסדר פעולות (math-mul-div-order)

- `public/audio/math-mul-div-order/math-mul-div-order-sc01.mp3` — סוגריים תמיד ראשונים, אחר כך כפל וחילוק, ורק אז חיבור וחיסור.
- `public/audio/math-mul-div-order/math-mul-div-order-sc02.mp3` — נלמד לפתור תרגיל מעורב בשלבים, בלי לדלג על סדר הפעולות.
- `public/audio/math-mul-div-order/math-mul-div-order-sc03.mp3` — חשוב לזכור: מחשבים קודם את תוכן הסוגריים.
- `public/audio/math-mul-div-order/math-mul-div-order-sc04.mp3` — חשוב לזכור: מבצעים כפל וחילוק לפני חיבור וחיסור.
- `public/audio/math-mul-div-order/math-mul-div-order-sc05.mp3` — חשוב לזכור: פועלים משמאל לימין בתוך אותה דרגה.
- `public/audio/math-mul-div-order/math-mul-div-order-sc06.mp3` — חשוב לזכור: בודקים אם התוצאה הגיונית לגודל התרגיל.
- `public/audio/math-mul-div-order/math-mul-div-order-sc07.mp3` — מחפשים את התוצאה החשבונית הנכונה של השאלה.
- `public/audio/math-mul-div-order/math-mul-div-order-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/math-mul-div-order/math-mul-div-order-sc09.mp3` — כותבים את התרגיל מן הנתונים שבשאלה ומחשבים לאט, שלב אחר שלב.
- `public/audio/math-mul-div-order/math-mul-div-order-sc10.mp3` — קודם כופלים: 26 × 6 = 156, ואז מוסיפים 44 ומקבלים 200.
- `public/audio/math-mul-div-order/math-mul-div-order-sc11.mp3` — ב (420) לא מתאימה, כי החישוב הנכון נותן 200. ג (201) לא מתאימה, כי החישוב הנכון נותן 200. ד (76) לא מתאימה, כי החישוב הנכון נותן 200.
- `public/audio/math-mul-div-order/math-mul-div-order-sc12.mp3` — התשובה הנכונה היא א: 200.
- `public/audio/math-mul-div-order/math-mul-div-order-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. פותרים שלב אחר שלב ובודקים בדרך
- `public/audio/math-mul-div-order/math-mul-div-order-sc14.mp3` — עכשיו תורכם לנסות ולגלות לבד.

## אחוזים בצורה פשוטה (math-percent)

- `public/audio/math-percent/math-percent-sc01.mp3` — אחוז אחד הוא חלק אחד מתוך מאה חלקים שווים.
- `public/audio/math-percent/math-percent-sc02.mp3` — נלמד לחשב עשרה אחוזים, עשרים וחמישה אחוזים וחמישים אחוזים במהירות.
- `public/audio/math-percent/math-percent-sc03.mp3` — חשוב לזכור: חמישים אחוז הם חצי מן הכמות.
- `public/audio/math-percent/math-percent-sc04.mp3` — חשוב לזכור: עשרה אחוזים הם עשירית מן הכמות.
- `public/audio/math-percent/math-percent-sc05.mp3` — חשוב לזכור: עשרים וחמישה אחוזים הם רבע מן הכמות.
- `public/audio/math-percent/math-percent-sc06.mp3` — חשוב לזכור: כדי לחשב אחוז כללי מחלקים במאה וכופלים במספר האחוזים.
- `public/audio/math-percent/math-percent-sc07.mp3` — מחפשים את התוצאה החשבונית הנכונה של השאלה.
- `public/audio/math-percent/math-percent-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/math-percent/math-percent-sc09.mp3` — כותבים את התרגיל מן הנתונים שבשאלה ומחשבים לאט, שלב אחר שלב.
- `public/audio/math-percent/math-percent-sc10.mp3` — 11 × 4 = 44, ופחות 11 שווה 33.
- `public/audio/math-percent/math-percent-sc11.mp3` — א (44) לא מתאימה, כי החישוב הנכון נותן 33. ב (34) לא מתאימה, כי החישוב הנכון נותן 33. ד (55) לא מתאימה, כי החישוב הנכון נותן 33.
- `public/audio/math-percent/math-percent-sc12.mp3` — התשובה הנכונה היא ג: 33.
- `public/audio/math-percent/math-percent-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. פותרים שלב אחר שלב ובודקים בדרך
- `public/audio/math-percent/math-percent-sc14.mp3` — עכשיו תורכם לנסות ולגלות לבד.

## משוואות עם מספר חסר (math-equations-missing)

- `public/audio/math-equations-missing/math-equations-missing-sc01.mp3` — המספר החסר במשוואה נמצא בעזרת הפעולה ההפוכה.
- `public/audio/math-equations-missing/math-equations-missing-sc02.mp3` — נראה איך מוצאים את החסר במשוואה פשוטה, צעד אחר צעד.
- `public/audio/math-equations-missing/math-equations-missing-sc03.mp3` — חשוב לזכור: מזהים את הפעולה שהופעלה על המספר החסר.
- `public/audio/math-equations-missing/math-equations-missing-sc04.mp3` — חשוב לזכור: מבצעים על התוצאה את הפעולה ההפוכה.
- `public/audio/math-equations-missing/math-equations-missing-sc05.mp3` — חשוב לזכור: בודקים על ידי הצבת המספר במשוואה המקורית.
- `public/audio/math-equations-missing/math-equations-missing-sc06.mp3` — חשוב לזכור: במשוואה דו־שלבית הולכים אחורה שלב אחר שלב.
- `public/audio/math-equations-missing/math-equations-missing-sc07.mp3` — מחפשים את התוצאה החשבונית הנכונה של השאלה.
- `public/audio/math-equations-missing/math-equations-missing-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/math-equations-missing/math-equations-missing-sc09.mp3` — כותבים את התרגיל מן הנתונים שבשאלה ומחשבים לאט, שלב אחר שלב.
- `public/audio/math-equations-missing/math-equations-missing-sc10.mp3` — חצי מן המחיר כפול 2 חוזר למחיר המקורי בדיוק.
- `public/audio/math-equations-missing/math-equations-missing-sc11.mp3` — לכן בסוף המחיר נשאר זהה למקורי.
- `public/audio/math-equations-missing/math-equations-missing-sc12.mp3` — א (ירד ב־5%) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ב (ירד ב־4%) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ד (עלה ב־4%) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו.
- `public/audio/math-equations-missing/math-equations-missing-sc13.mp3` — התשובה הנכונה היא ג: נשאר זהה למקורי.
- `public/audio/math-equations-missing/math-equations-missing-sc14.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. פותרים שלב אחר שלב ובודקים בדרך
- `public/audio/math-equations-missing/math-equations-missing-sc15.mp3` — עכשיו תורכם לנסות ולגלות לבד.

## ממוצעים וגאומטרייה (math-average-geometry)

- `public/audio/math-average-geometry/math-average-geometry-sc01.mp3` — ממוצע אינו המספר האמצעי, אלא הסכום חלקי הכמות.
- `public/audio/math-average-geometry/math-average-geometry-sc02.mp3` — נלמד לחשב ממוצע, היקף מלבן ושטח מלבן ומשולש.
- `public/audio/math-average-geometry/math-average-geometry-sc03.mp3` — חשוב לזכור: ממוצע: מחברים את כל המספרים ומחלקים בכמותם.
- `public/audio/math-average-geometry/math-average-geometry-sc04.mp3` — חשוב לזכור: היקף מלבן: פעמיים אורך ועוד פעמיים רוחב.
- `public/audio/math-average-geometry/math-average-geometry-sc05.mp3` — חשוב לזכור: שטח מלבן: אורך כפול רוחב.
- `public/audio/math-average-geometry/math-average-geometry-sc06.mp3` — חשוב לזכור: שטח משולש: בסיס כפול גובה חלקי שתיים.
- `public/audio/math-average-geometry/math-average-geometry-sc07.mp3` — מחפשים את התוצאה החשבונית הנכונה של השאלה.
- `public/audio/math-average-geometry/math-average-geometry-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/math-average-geometry/math-average-geometry-sc09.mp3` — כותבים את התרגיל מן הנתונים שבשאלה ומחשבים לאט, שלב אחר שלב.
- `public/audio/math-average-geometry/math-average-geometry-sc10.mp3` — צלע הריבוע היא גם קוטר העיגול, ולכן הרדיוס הוא 4.
- `public/audio/math-average-geometry/math-average-geometry-sc11.mp3` — שטח העיגול הוא פאי כפול ריבוע הרדיוס, כלומר 16 פאי.
- `public/audio/math-average-geometry/math-average-geometry-sc12.mp3` — א (24 פאי) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ב (8 פאי) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ד (32 פאי) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו.
- `public/audio/math-average-geometry/math-average-geometry-sc13.mp3` — התשובה הנכונה היא ג: 16 פאי.
- `public/audio/math-average-geometry/math-average-geometry-sc14.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. פותרים שלב אחר שלב ובודקים בדרך
- `public/audio/math-average-geometry/math-average-geometry-sc15.mp3` — עכשיו תורכם לנסות ולגלות לבד.

## איך הופכים סיפור לתרגיל (math-story-to-exercise)

- `public/audio/math-story-to-exercise/math-story-to-exercise-sc01.mp3` — מאחורי כל סיפור חבוי תרגיל אחד או שניים.
- `public/audio/math-story-to-exercise/math-story-to-exercise-sc02.mp3` — נלמד לסמן בסיפור את הנתונים ואת מה שמבקשים, ולהפוך אותם לתרגיל.
- `public/audio/math-story-to-exercise/math-story-to-exercise-sc03.mp3` — חשוב לזכור: מסמנים את המספרים ואת יחידות המידה.
- `public/audio/math-story-to-exercise/math-story-to-exercise-sc04.mp3` — חשוב לזכור: קוראים את השאלה שבסוף הסיפור.
- `public/audio/math-story-to-exercise/math-story-to-exercise-sc05.mp3` — חשוב לזכור: מחליטים אילו פעולות נדרשות לפי הסדר.
- `public/audio/math-story-to-exercise/math-story-to-exercise-sc06.mp3` — חשוב לזכור: כותבים את התרגיל לפני שמחשבים.
- `public/audio/math-story-to-exercise/math-story-to-exercise-sc07.mp3` — מחפשים את התוצאה החשבונית הנכונה של השאלה.
- `public/audio/math-story-to-exercise/math-story-to-exercise-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/math-story-to-exercise/math-story-to-exercise-sc09.mp3` — כותבים את התרגיל מן הנתונים שבשאלה ומחשבים לאט, שלב אחר שלב.
- `public/audio/math-story-to-exercise/math-story-to-exercise-sc10.mp3` — בכל קופסה 4 בלונים, וב־7 קופסאות יש 4 × 7 = 28 בלונים.
- `public/audio/math-story-to-exercise/math-story-to-exercise-sc11.mp3` — ב (11) לא מתאימה, כי החישוב הנכון נותן 28. ג (32) לא מתאימה, כי החישוב הנכון נותן 28. ד (24) לא מתאימה, כי החישוב הנכון נותן 28.
- `public/audio/math-story-to-exercise/math-story-to-exercise-sc12.mp3` — התשובה הנכונה היא א: 28.
- `public/audio/math-story-to-exercise/math-story-to-exercise-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. פותרים שלב אחר שלב ובודקים בדרך
- `public/audio/math-story-to-exercise/math-story-to-exercise-sc14.mp3` — עכשיו תורכם לנסות ולגלות לבד.

## אנלוגיות: חלק ושלם (analogy-part-whole)

- `public/audio/analogy-part-whole/analogy-part-whole-sc01.mp3` — גלגל הוא חלק ממכונית. זו אנלוגיה של חלק ושלם.
- `public/audio/analogy-part-whole/analogy-part-whole-sc02.mp3` — בסרטון נלמד לזהות מתי הקשר בין שתי מילים הוא חלק ושלם.
- `public/audio/analogy-part-whole/analogy-part-whole-sc03.mp3` — חשוב לזכור: קוראים את הזוג הראשון ומנסחים את הקשר במילים.
- `public/audio/analogy-part-whole/analogy-part-whole-sc04.mp3` — חשוב לזכור: מחפשים בזוג השני את אותו קשר בדיוק.
- `public/audio/analogy-part-whole/analogy-part-whole-sc05.mp3` — חשוב לזכור: נזהרים מזוגות הדומים אך אינם חלק ושלם.
- `public/audio/analogy-part-whole/analogy-part-whole-sc06.mp3` — חשוב לזכור: אומרים את המשפט המלא לפני שבוחרים.
- `public/audio/analogy-part-whole/analogy-part-whole-sc07.mp3` — מחפשים את הקשר בין המילים ומוצאים זוג המקיים בדיוק את אותו קשר.
- `public/audio/analogy-part-whole/analogy-part-whole-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/analogy-part-whole/analogy-part-whole-sc09.mp3` — קודם מנסחים במילים את הקשר בין שתי המילים הראשונות, ורק אז בודקים את האפשרויות.
- `public/audio/analogy-part-whole/analogy-part-whole-sc10.mp3` — הקשר הוא פריט מתוך קטגוריה: כיסא ו־רהיט קשורים באותו אופן שבו ורד קשור ל־פרח.
- `public/audio/analogy-part-whole/analogy-part-whole-sc11.mp3` — א (רופא) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ג (גלגל) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ד (שינה) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו.
- `public/audio/analogy-part-whole/analogy-part-whole-sc12.mp3` — התשובה הנכונה היא ב: פרח.
- `public/audio/analogy-part-whole/analogy-part-whole-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. לכל שאלה יש חוקיות אחת שצריך למצוא
- `public/audio/analogy-part-whole/analogy-part-whole-sc14.mp3` — עכשיו תורכם לנסות ולגלות לבד.

## אנלוגיות: שימוש ותפקיד (analogy-use-role)

- `public/audio/analogy-use-role/analogy-use-role-sc01.mp3` — מספריים נועדו לגזירה. זהו קשר של שימוש.
- `public/audio/analogy-use-role/analogy-use-role-sc02.mp3` — נכיר קשרים שבהם דבר אחד משמש לעשות דבר אחר.
- `public/audio/analogy-use-role/analogy-use-role-sc03.mp3` — חשוב לזכור: שואלים למה משמש הדבר הראשון.
- `public/audio/analogy-use-role/analogy-use-role-sc04.mp3` — חשוב לזכור: מחפשים בזוג השני שימוש מקביל.
- `public/audio/analogy-use-role/analogy-use-role-sc05.mp3` — חשוב לזכור: מבחינים בין שימוש לבין מקום או חומר.
- `public/audio/analogy-use-role/analogy-use-role-sc06.mp3` — חשוב לזכור: מנסחים משפט קצר של הקשר לפני הבחירה.
- `public/audio/analogy-use-role/analogy-use-role-sc07.mp3` — מחפשים את המילה שאינה שייכת לקבוצה של האחרות.
- `public/audio/analogy-use-role/analogy-use-role-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/analogy-use-role/analogy-use-role-sc09.mp3` — שלוש מילים הן פירות, והמילה מטוס אינה שייכת להן.
- `public/audio/analogy-use-role/analogy-use-role-sc10.mp3` — ב (תפוז) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ג (אגס) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ד (תפוח) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו.
- `public/audio/analogy-use-role/analogy-use-role-sc11.mp3` — התשובה הנכונה היא א: מטוס.
- `public/audio/analogy-use-role/analogy-use-role-sc12.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. לכל שאלה יש חוקיות אחת שצריך למצוא
- `public/audio/analogy-use-role/analogy-use-role-sc13.mp3` — עכשיו תורכם לנסות ולגלות לבד.

## אנלוגיות: קטגוריה והפכים (analogy-category-opposite)

- `public/audio/analogy-category-opposite/analogy-category-opposite-sc01.mp3` — תפוח הוא פרי, וחם הוא ההפך מקר. שני קשרים חשובים.
- `public/audio/analogy-category-opposite/analogy-category-opposite-sc02.mp3` — נלמד לזהות מתי המילה שייכת לקטגוריה, ומתי היא הפך של האחרת.
- `public/audio/analogy-category-opposite/analogy-category-opposite-sc03.mp3` — חשוב לזכור: מחפשים את הקטגוריה המשותפת בזוג הראשון.
- `public/audio/analogy-category-opposite/analogy-category-opposite-sc04.mp3` — חשוב לזכור: בודקים אם הזוג השני שייך לאותה קטגוריה.
- `public/audio/analogy-category-opposite/analogy-category-opposite-sc05.mp3` — חשוב לזכור: בהפכים בודקים שהמשמעות הפוכה בדיוק.
- `public/audio/analogy-category-opposite/analogy-category-opposite-sc06.mp3` — חשוב לזכור: לא מתבלבלים ממילים הקשורות לנושא בלבד.
- `public/audio/analogy-category-opposite/analogy-category-opposite-sc07.mp3` — מחפשים את המילה שאינה שייכת לקבוצה של האחרות.
- `public/audio/analogy-category-opposite/analogy-category-opposite-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/analogy-category-opposite/analogy-category-opposite-sc09.mp3` — שלוש מילים הן צבעים, והמילה ענבים אינה שייכת להן.
- `public/audio/analogy-category-opposite/analogy-category-opposite-sc10.mp3` — ב (סגול) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ג (כחול) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ד (צהוב) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו.
- `public/audio/analogy-category-opposite/analogy-category-opposite-sc11.mp3` — התשובה הנכונה היא א: ענבים.
- `public/audio/analogy-category-opposite/analogy-category-opposite-sc12.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. לכל שאלה יש חוקיות אחת שצריך למצוא
- `public/audio/analogy-category-opposite/analogy-category-opposite-sc13.mp3` — עכשיו תורכם לנסות ולגלות לבד.

## השלמת משפטים: רמזים במשפט (sentences-clues)

- `public/audio/sentences-clues/sentences-clues-sc01.mp3` — התשובה הנכונה כבר חבויה ברמזים שבמשפט עצמו.
- `public/audio/sentences-clues/sentences-clues-sc02.mp3` — נלמד לחפש במשפט רמזים של סיבה, ניגוד והמשכיות.
- `public/audio/sentences-clues/sentences-clues-sc03.mp3` — חשוב לזכור: קוראים את המשפט ומחפשים מילות קישור.
- `public/audio/sentences-clues/sentences-clues-sc04.mp3` — חשוב לזכור: שמים לב למה שקורה לפני הסימן החסר ומה שאחריו.
- `public/audio/sentences-clues/sentences-clues-sc05.mp3` — חשוב לזכור: בודקים שכל אפשרות מתאימה דקדוקית ומשמעותית.
- `public/audio/sentences-clues/sentences-clues-sc06.mp3` — חשוב לזכור: מחפשים אפשרות אחת בלבד המתאימה לרמזים.
- `public/audio/sentences-clues/sentences-clues-sc07.mp3` — מחפשים את המילה שמשלימה את המשפט ומתאימה לרמזים שבו.
- `public/audio/sentences-clues/sentences-clues-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/sentences-clues/sentences-clues-sc09.mp3` — מחפשים במשפט מילות קישור ורמזים שמורים לאיזו מילה מתאימה.
- `public/audio/sentences-clues/sentences-clues-sc10.mp3` — הולכים לבריכה כדי לשחות.
- `public/audio/sentences-clues/sentences-clues-sc11.mp3` — א (לכיתה) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ג (לגינה) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ד (לספרייה) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו.
- `public/audio/sentences-clues/sentences-clues-sc12.mp3` — התשובה הנכונה היא ב: לבריכה.
- `public/audio/sentences-clues/sentences-clues-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. לכל שאלה יש חוקיות אחת שצריך למצוא
- `public/audio/sentences-clues/sentences-clues-sc14.mp3` — עכשיו תורכם לנסות ולגלות לבד.

## השלמת משפטים: מילות קישור כמו „אבל״ ו„לכן״ (sentences-connectors)

- `public/audio/sentences-connectors/sentences-connectors-sc01.mp3` — מילת קישור אחת יכולה להפוך משפט שלם.
- `public/audio/sentences-connectors/sentences-connectors-sc02.mp3` — נתרגל משפטים עם אבל, לכן, אף על פי ועם זאת, ולמד כיצד הן מכוונות את התשובה.
- `public/audio/sentences-connectors/sentences-connectors-sc03.mp3` — חשוב לזכור: מילת לכן מכוונת לתוצאה מן הסיבה שבמשפט.
- `public/audio/sentences-connectors/sentences-connectors-sc04.mp3` — חשוב לזכור: מילת אבל מכוונת לניגוד בין שני חלקים.
- `public/audio/sentences-connectors/sentences-connectors-sc05.mp3` — חשוב לזכור: אף על פי מכוונת לוויתור על הציפייה הטבעית.
- `public/audio/sentences-connectors/sentences-connectors-sc06.mp3` — חשוב לזכור: בודקים שהאפשרות מתאימה לסוג היחס.
- `public/audio/sentences-connectors/sentences-connectors-sc07.mp3` — מחפשים את המילה שמשלימה את המשפט ומתאימה לרמזים שבו.
- `public/audio/sentences-connectors/sentences-connectors-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/sentences-connectors/sentences-connectors-sc09.mp3` — מחפשים במשפט מילות קישור ורמזים שמורים לאיזו מילה מתאימה.
- `public/audio/sentences-connectors/sentences-connectors-sc10.mp3` — הצעיר של הפרה הוא עגל.
- `public/audio/sentences-connectors/sentences-connectors-sc11.mp3` — א (חתלתול) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ג (סייח) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ד (טלה) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו.
- `public/audio/sentences-connectors/sentences-connectors-sc12.mp3` — התשובה הנכונה היא ב: עגל.
- `public/audio/sentences-connectors/sentences-connectors-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. לכל שאלה יש חוקיות אחת שצריך למצוא
- `public/audio/sentences-connectors/sentences-connectors-sc14.mp3` — עכשיו תורכם לנסות ולגלות לבד.

## בעיות מילוליות רב־שלביות (wordproblems-multistep)

- `public/audio/wordproblems-multistep/wordproblems-multistep-sc01.mp3` — בעיה רב־שלבית היא בעצם שתי בעיות קטנות רצופות.
- `public/audio/wordproblems-multistep/wordproblems-multistep-sc02.mp3` — נלמד לפרק בעיה ארוכה לצעדים קטנים ולפתור אותם לפי הסדר.
- `public/audio/wordproblems-multistep/wordproblems-multistep-sc03.mp3` — חשוב לזכור: מסמנים את הנתונים ואת השאלה.
- `public/audio/wordproblems-multistep/wordproblems-multistep-sc04.mp3` — חשוב לזכור: מחליטים מה מחשבים קודם ומה אחר כך.
- `public/audio/wordproblems-multistep/wordproblems-multistep-sc05.mp3` — חשוב לזכור: כותבים כל שלב בנפרד עם התשובה הביניים.
- `public/audio/wordproblems-multistep/wordproblems-multistep-sc06.mp3` — חשוב לזכור: בודקים שהיחידות של התשובה מתאימות לשאלה.
- `public/audio/wordproblems-multistep/wordproblems-multistep-sc07.mp3` — מחפשים את התוצאה החשבונית הנכונה של השאלה.
- `public/audio/wordproblems-multistep/wordproblems-multistep-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/wordproblems-multistep/wordproblems-multistep-sc09.mp3` — כותבים את התרגיל מן הנתונים שבשאלה ומחשבים לאט, שלב אחר שלב.
- `public/audio/wordproblems-multistep/wordproblems-multistep-sc10.mp3` — מוסיפים את הספרים החדשים: 395 + 114 = 509.
- `public/audio/wordproblems-multistep/wordproblems-multistep-sc11.mp3` — א (281) לא מתאימה, כי החישוב הנכון נותן 509. ב (511) לא מתאימה, כי החישוב הנכון נותן 509. ג (507) לא מתאימה, כי החישוב הנכון נותן 509.
- `public/audio/wordproblems-multistep/wordproblems-multistep-sc12.mp3` — התשובה הנכונה היא ד: 509.
- `public/audio/wordproblems-multistep/wordproblems-multistep-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. לכל שאלה יש חוקיות אחת שצריך למצוא
- `public/audio/wordproblems-multistep/wordproblems-multistep-sc14.mp3` — עכשיו תורכם לנסות ולגלות לבד.

## בעיות מילוליות: יחס, אחוזים ומהירות (wordproblems-conversion)

- `public/audio/wordproblems-conversion/wordproblems-conversion-sc01.mp3` — יחס, אחוז ומהירות הם שלושת סוגי הבעיות החוזרים ביותר.
- `public/audio/wordproblems-conversion/wordproblems-conversion-sc02.mp3` — נכיר את שלושת סוגי הבעיות ואת הנוסחאות הידידותיות שלהן.
- `public/audio/wordproblems-conversion/wordproblems-conversion-sc03.mp3` — חשוב לזכור: ביחס מחלקים את הסכום לסך החלקים.
- `public/audio/wordproblems-conversion/wordproblems-conversion-sc04.mp3` — חשוב לזכור: באחוזים מחשבים את החלק מן הכול.
- `public/audio/wordproblems-conversion/wordproblems-conversion-sc05.mp3` — חשוב לזכור: במהירות כופלים מהירות בזמן לקבלת מרחק.
- `public/audio/wordproblems-conversion/wordproblems-conversion-sc06.mp3` — חשוב לזכור: מוודאים את היחידות בכל שלב.
- `public/audio/wordproblems-conversion/wordproblems-conversion-sc07.mp3` — מחפשים את התוצאה החשבונית הנכונה של השאלה.
- `public/audio/wordproblems-conversion/wordproblems-conversion-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/wordproblems-conversion/wordproblems-conversion-sc09.mp3` — כותבים את התרגיל מן הנתונים שבשאלה ומחשבים לאט, שלב אחר שלב.
- `public/audio/wordproblems-conversion/wordproblems-conversion-sc10.mp3` — הסכום הדרוש בחמשת המבחנים הוא 88 × 5 = 440.
- `public/audio/wordproblems-conversion/wordproblems-conversion-sc11.mp3` — סכום ארבעת המבחנים הקיימים הוא 343, ולכן נדרש עוד 97.
- `public/audio/wordproblems-conversion/wordproblems-conversion-sc12.mp3` — ב (92) לא מתאימה, כי החישוב הנכון נותן 97. ג (88) לא מתאימה, כי החישוב הנכון נותן 97. ד (102) לא מתאימה, כי החישוב הנכון נותן 97.
- `public/audio/wordproblems-conversion/wordproblems-conversion-sc13.mp3` — התשובה הנכונה היא א: 97.
- `public/audio/wordproblems-conversion/wordproblems-conversion-sc14.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. לכל שאלה יש חוקיות אחת שצריך למצוא
- `public/audio/wordproblems-conversion/wordproblems-conversion-sc15.mp3` — עכשיו תורכם לנסות ולגלות לבד.

## סדרות חשבוניות: הפרשים קבועים (series-constant-difference)

- `public/audio/series-constant-difference/series-constant-difference-sc01.mp3` — בסדרה פשוטה ההפרש בין מספר למספר חוזר על עצמו.
- `public/audio/series-constant-difference/series-constant-difference-sc02.mp3` — נלמד למצוא את ההפרש הקבוע ולהשתמש בו למציאת המספר החסר.
- `public/audio/series-constant-difference/series-constant-difference-sc03.mp3` — חשוב לזכור: מחסירים כל מספר מן שקדם לו.
- `public/audio/series-constant-difference/series-constant-difference-sc04.mp3` — חשוב לזכור: בודקים אם כל ההפרשים זהים.
- `public/audio/series-constant-difference/series-constant-difference-sc05.mp3` — חשוב לזכור: מוסיפים או מחסירים את ההפרש למציאת החסר.
- `public/audio/series-constant-difference/series-constant-difference-sc06.mp3` — חשוב לזכור: בודקים גם אחורה אם החסר באמצע.
- `public/audio/series-constant-difference/series-constant-difference-sc07.mp3` — מחפשים את הכלל שלפיו המספרים משתנים מצעד לצעד.
- `public/audio/series-constant-difference/series-constant-difference-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/series-constant-difference/series-constant-difference-sc09.mp3` — משווים כל איבר לקודם לו ומחפשים מה השתנה בכל צעד.
- `public/audio/series-constant-difference/series-constant-difference-sc10.mp3` — כל מספר הוא כפל ב־2 של הקודם ועוד 3.
- `public/audio/series-constant-difference/series-constant-difference-sc11.mp3` — מחילים את הכלל על המקום החסר ומקבלים 173.
- `public/audio/series-constant-difference/series-constant-difference-sc12.mp3` — א (130) לא מתאימה, כי החישוב הנכון נותן 173. ב (168) לא מתאימה, כי החישוב הנכון נותן 173. ד (163) לא מתאימה, כי החישוב הנכון נותן 173.
- `public/audio/series-constant-difference/series-constant-difference-sc13.mp3` — התשובה הנכונה היא ג: 173.
- `public/audio/series-constant-difference/series-constant-difference-sc14.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. לכל שאלה יש חוקיות אחת שצריך למצוא
- `public/audio/series-constant-difference/series-constant-difference-sc15.mp3` — עכשיו תורכם לנסות ולגלות לבד.

## סדרות חשבוניות: חוקים מורכבים (series-complex)

- `public/audio/series-complex/series-complex-sc01.mp3` — כשאין הפרש קבוע, החוק עלול להיות כפל או שני חוקים לסירוגין.
- `public/audio/series-complex/series-complex-sc02.mp3` — נכיר חוקים מתקדמים: כפל קבוע, עלייה וירידה לסירוגין, ומספרים ראשוניים.
- `public/audio/series-complex/series-complex-sc03.mp3` — חשוב לזכור: מחלקים כל מספר בקודם לו כדי לבדוק כפל קבוע.
- `public/audio/series-complex/series-complex-sc04.mp3` — חשוב לזכור: בודקים חוקיות לסירוגין של שני צעדים.
- `public/audio/series-complex/series-complex-sc05.mp3` — חשוב לזכור: מכירים מספרים ראשוניים וריבועים כחוקים אפשריים.
- `public/audio/series-complex/series-complex-sc06.mp3` — חשוב לזכור: מוודאים שהחוק מסביר את כל האיברים הנתונים.
- `public/audio/series-complex/series-complex-sc07.mp3` — מחפשים את הכלל שלפיו המספרים משתנים מצעד לצעד.
- `public/audio/series-complex/series-complex-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/series-complex/series-complex-sc09.mp3` — משווים כל איבר לקודם לו ומחפשים מה השתנה בכל צעד.
- `public/audio/series-complex/series-complex-sc10.mp3` — כל מספר גדול פי 3 מהקודם.
- `public/audio/series-complex/series-complex-sc11.mp3` — מחילים את הכלל על המקום החסר ומקבלים 324.
- `public/audio/series-complex/series-complex-sc12.mp3` — א (320) לא מתאימה, כי החישוב הנכון נותן 324. ב (326) לא מתאימה, כי החישוב הנכון נותן 324. ג (314) לא מתאימה, כי החישוב הנכון נותן 324.
- `public/audio/series-complex/series-complex-sc13.mp3` — התשובה הנכונה היא ד: 324.
- `public/audio/series-complex/series-complex-sc14.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. לכל שאלה יש חוקיות אחת שצריך למצוא
- `public/audio/series-complex/series-complex-sc15.mp3` — עכשיו תורכם לנסות ולגלות לבד.

## סדרות צורניות: מה משתנה בצבע ובגודל? (figures-what-changes)

- `public/audio/figures-what-changes/figures-what-changes-sc01.mp3` — בסדרה צורנית שואלים תמיד: מה משתנה כאן?
- `public/audio/figures-what-changes/figures-what-changes-sc02.mp3` — נלמד לעקוב אחר צבע, גודל וכמות בסדרה ולחזות את הצורה הבאה.
- `public/audio/figures-what-changes/figures-what-changes-sc03.mp3` — חשוב לזכור: משווים צורה לצורה ומסמנים מה השתנה.
- `public/audio/figures-what-changes/figures-what-changes-sc04.mp3` — חשוב לזכור: בודקים אם השינוי חוזר בכל צעד.
- `public/audio/figures-what-changes/figures-what-changes-sc05.mp3` — חשוב לזכור: מחפשים מחזוריות של צבעים או גדלים.
- `public/audio/figures-what-changes/figures-what-changes-sc06.mp3` — חשוב לזכור: בוחרים אפשרות הממשיכה את אותו שינוי.
- `public/audio/figures-what-changes/figures-what-changes-sc07.mp3` — מחפשים מה משתנה בכל צעד: צורה, צבע, גודל, כיוון או כמות.
- `public/audio/figures-what-changes/figures-what-changes-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/figures-what-changes/figures-what-changes-sc09.mp3` — משווים צורה לצורה ובודקים מה מתחלף: צבע או מילוי, גודל, כיוון, מספר צלעות או מיקום הנקודה.
- `public/audio/figures-what-changes/figures-what-changes-sc10.mp3` — ספרו את כל הכוכבים בציור: יש 5.
- `public/audio/figures-what-changes/figures-what-changes-sc11.mp3` — אפשר לפסול צורות אחרות כי הן אינן ממשיכות את החוקיות שמופיעה בכל הצעדים, כמו שמופיע בהסבר.
- `public/audio/figures-what-changes/figures-what-changes-sc12.mp3` — התשובה הנכונה היא ב: 5.
- `public/audio/figures-what-changes/figures-what-changes-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. לכל שאלה יש חוקיות אחת שצריך למצוא
- `public/audio/figures-what-changes/figures-what-changes-sc14.mp3` — עכשיו תורכם לנסות ולגלות לבד.

## סדרות צורניות: סיבוב ושיקוף (figures-rotation-reflection)

- `public/audio/figures-rotation-reflection/figures-rotation-reflection-sc01.mp3` — צורה המסתובבת רבע סיבוב בכל צעד ניתנת לחיזוי.
- `public/audio/figures-rotation-reflection/figures-rotation-reflection-sc02.mp3` — נדגים סיבוב של רבע סיבוב ושיקוף במראה, ונלמד לזהות אותם.
- `public/audio/figures-rotation-reflection/figures-rotation-reflection-sc03.mp3` — חשוב לזכור: מסמנים נקודת עוגן בצורה, כמו נקודה בפינה.
- `public/audio/figures-rotation-reflection/figures-rotation-reflection-sc04.mp3` — חשוב לזכור: עוקבים אחר תנועתה לכל צעד.
- `public/audio/figures-rotation-reflection/figures-rotation-reflection-sc05.mp3` — חשוב לזכור: בסיבוב שומרים על כיוון השעון או נגדו.
- `public/audio/figures-rotation-reflection/figures-rotation-reflection-sc06.mp3` — חשוב לזכור: בשיקוף זוכרים שימין ושמאל מתחלפים.
- `public/audio/figures-rotation-reflection/figures-rotation-reflection-sc07.mp3` — מחפשים מה משתנה בכל צעד: צורה, צבע, גודל, כיוון או כמות.
- `public/audio/figures-rotation-reflection/figures-rotation-reflection-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/figures-rotation-reflection/figures-rotation-reflection-sc09.mp3` — משווים צורה לצורה ובודקים מה מתחלף: צבע או מילוי, גודל, כיוון, מספר צלעות או מיקום הנקודה.
- `public/audio/figures-rotation-reflection/figures-rotation-reflection-sc10.mp3` — בפתיחה משתקף החור שיקוף מראה בכל קיפול: פעם אחת אופקית ופעם אחת אנכית, ולכן מתקבלים ארבעה חורים סימטריים.
- `public/audio/figures-rotation-reflection/figures-rotation-reflection-sc11.mp3` — אפשר לפסול צורות אחרות כי הן אינן ממשיכות את החוקיות שמופיעה בכל הצעדים, כמו שמופיע בהסבר.
- `public/audio/figures-rotation-reflection/figures-rotation-reflection-sc12.mp3` — התשובה הנכונה היא ד.
- `public/audio/figures-rotation-reflection/figures-rotation-reflection-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. לכל שאלה יש חוקיות אחת שצריך למצוא
- `public/audio/figures-rotation-reflection/figures-rotation-reflection-sc14.mp3` — עכשיו תורכם לנסות ולגלות לבד.

## איך מתרגלים בבית בלי לחץ? (parents-practice-calm)

- `public/audio/parents-practice-calm/parents-practice-calm-sc01.mp3` — תרגול טוב בבית הוא קצר, קבוע ונטול מאבקים.
- `public/audio/parents-practice-calm/parents-practice-calm-sc02.mp3` — סרטון זה מיועד להורים. נדבר על הדרך לעודד תרגול בלי להעמיס.
- `public/audio/parents-practice-calm/parents-practice-calm-sc03.mp3` — חשוב לזכור: שומרים על מפגשים קצרים וקבועים.
- `public/audio/parents-practice-calm/parents-practice-calm-sc04.mp3` — חשוב לזכור: משבחים מאמץ והתמדה, לא רק תוצאה.
- `public/audio/parents-practice-calm/parents-practice-calm-sc05.mp3` — חשוב לזכור: מאפשרים לילד לבחור חלק מן התרגול.
- `public/audio/parents-practice-calm/parents-practice-calm-sc06.mp3` — חשוב לזכור: עוצרים בזמן כאשר המתח עולה.
- `public/audio/parents-practice-calm/parents-practice-calm-sc07.mp3` — מחפשים בקטע את ההוכחה המדויקת לתשובה.
- `public/audio/parents-practice-calm/parents-practice-calm-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/parents-practice-calm/parents-practice-calm-sc09.mp3` — קוראים שוב רק את המשפטים הרלוונטיים בקטע ומחפשים בהם את הראיה המפורשת.
- `public/audio/parents-practice-calm/parents-practice-calm-sc10.mp3` — הקטע מתאר מדידות יומיומיות והסקת מסקנות מהגרף.
- `public/audio/parents-practice-calm/parents-practice-calm-sc11.mp3` — א (הוראות להפעלת תחנת רדיו) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ג (היסטוריה של המצאת המדחום) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ד (תיאור של סופה אחת בחוף הים) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו.
- `public/audio/parents-practice-calm/parents-practice-calm-sc12.mp3` — התשובה הנכונה היא ב: מדידות מזג אוויר שבועיות ומה שלומדים מהשוואתן.
- `public/audio/parents-practice-calm/parents-practice-calm-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. תרגול קצר וקבוע עדיף על לחץ מתמשך
- `public/audio/parents-practice-calm/parents-practice-calm-sc14.mp3` — תודה שהקשבתם עד הסוף. כדאי לצפות שוב יחד עם ילדכם ולתרגל בקצב נעים.

## איך מסבירים לילד על המבחן? (parents-explain-exam)

- `public/audio/parents-explain-exam/parents-explain-exam-sc01.mp3` — הסבר פשוט ורגוע מקטין את החששות של הילד.
- `public/audio/parents-explain-exam/parents-explain-exam-sc02.mp3` — נציע דרכים לדבר עם הילד על המבחן בשפה ברורה ומכילה.
- `public/audio/parents-explain-exam/parents-explain-exam-sc03.mp3` — חשוב לזכור: מסבירים שהמבחן בודק דרכי חשיבה.
- `public/audio/parents-explain-exam/parents-explain-exam-sc04.mp3` — חשוב לזכור: מדגישים שהתוצאה אינה מגדירה את הילד.
- `public/audio/parents-explain-exam/parents-explain-exam-sc05.mp3` — חשוב לזכור: מתארים את יום המבחן בפרטים מעשיים.
- `public/audio/parents-explain-exam/parents-explain-exam-sc06.mp3` — חשוב לזכור: משאירים מקום לשאלות ולחששות.
- `public/audio/parents-explain-exam/parents-explain-exam-sc07.mp3` — מחפשים בקטע את ההוכחה המדויקת לתשובה.
- `public/audio/parents-explain-exam/parents-explain-exam-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/parents-explain-exam/parents-explain-exam-sc09.mp3` — קוראים שוב רק את המשפטים הרלוונטיים בקטע ומחפשים בהם את הראיה המפורשת.
- `public/audio/parents-explain-exam/parents-explain-exam-sc10.mp3` — נמצא מצלמת מועדון האסטרונומיה.
- `public/audio/parents-explain-exam/parents-explain-exam-sc11.mp3` — א (מחברת תצפיות) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ב (אחרת) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ג (מפתח לארון המכשירים) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו.
- `public/audio/parents-explain-exam/parents-explain-exam-sc12.mp3` — התשובה הנכונה היא ד: מצלמת מועדון האסטרונומיה.
- `public/audio/parents-explain-exam/parents-explain-exam-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. תרגול קצר וקבוע עדיף על לחץ מתמשך
- `public/audio/parents-explain-exam/parents-explain-exam-sc14.mp3` — תודה שהקשבתם עד הסוף. כדאי לצפות שוב יחד עם ילדכם ולתרגל בקצב נעים.

## מיתוסים ועובדות על מבחני מחוננים (parents-myths)

- `public/audio/parents-myths/parents-myths-sc01.mp3` — הרבה מיתוסים על המבחן יוצרים לחץ מיותר.
- `public/audio/parents-myths/parents-myths-sc02.mp3` — נפריד בין העובדות לבין המיתוסים, כדי שתרגלו במקום הנכון.
- `public/audio/parents-myths/parents-myths-sc03.mp3` — חשוב לזכור: הכנה אינה יוצרת כישרון, אלא היכרות עם הפורמט.
- `public/audio/parents-myths/parents-myths-sc04.mp3` — חשוב לזכור: המבחן הוא כלי מיון אחד, לא מדד כולל של הילד.
- `public/audio/parents-myths/parents-myths-sc05.mp3` — חשוב לזכור: תרגול יתר בלחץ עלול להזיק יותר מלהועיל.
- `public/audio/parents-myths/parents-myths-sc06.mp3` — חשוב לזכור: אין תשובה אחת נכונה לדרך התרגול של כל ילד.
- `public/audio/parents-myths/parents-myths-sc07.mp3` — מחפשים את הקשר בין המילים ומוצאים זוג המקיים בדיוק את אותו קשר.
- `public/audio/parents-myths/parents-myths-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/parents-myths/parents-myths-sc09.mp3` — קודם מנסחים במילים את הקשר בין שתי המילים הראשונות, ורק אז בודקים את האפשרויות.
- `public/audio/parents-myths/parents-myths-sc10.mp3` — הקשר הוא כלי של בעל מקצוע: מחבט קשור ל־טניסאי באותו אופן שבו סרגל קשור ל־שרטט.
- `public/audio/parents-myths/parents-myths-sc11.mp3` — א (דבורה : כוורת) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ג (חולצה : בגד) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ד (יובש : מים) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו.
- `public/audio/parents-myths/parents-myths-sc12.mp3` — התשובה הנכונה היא ב: סרגל : שרטט.
- `public/audio/parents-myths/parents-myths-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. תרגול קצר וקבוע עדיף על לחץ מתמשך
- `public/audio/parents-myths/parents-myths-sc14.mp3` — תודה שהקשבתם עד הסוף. כדאי לצפות שוב יחד עם ילדכם ולתרגל בקצב נעים.

## איך משתמשים בגרסת ההדפסה? (parents-print-mode)

- `public/audio/parents-print-mode/parents-print-mode-sc01.mp3` — פתרון בעיפרון על דף מלמד הרגלי עבודה טובים למבחן.
- `public/audio/parents-print-mode/parents-print-mode-sc02.mp3` — נראה כיצד להדפיס דף תרגול, לעבוד עליו בעיפרון ולבדוק יחד.
- `public/audio/parents-print-mode/parents-print-mode-sc03.mp3` — חשוב לזכור: מדפיסים גליון נקי מטאב ההדפסה של כל דף.
- `public/audio/parents-print-mode/parents-print-mode-sc04.mp3` — חשוב לזכור: הילד פותר בעיפרון ומסמן בעיגול את תשובותיו.
- `public/audio/parents-print-mode/parents-print-mode-sc05.mp3` — חשוב לזכור: בודקים באמצעות דף התשובות שבסוף, אם נבחר להדפיסו.
- `public/audio/parents-print-mode/parents-print-mode-sc06.mp3` — חשוב לזכור: שומרים דפים פתורים כדי לראות התקדמות.
- `public/audio/parents-print-mode/parents-print-mode-sc07.mp3` — מחפשים את התוצאה החשבונית הנכונה של השאלה.
- `public/audio/parents-print-mode/parents-print-mode-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/parents-print-mode/parents-print-mode-sc09.mp3` — כותבים את התרגיל מן הנתונים שבשאלה ומחשבים לאט, שלב אחר שלב.
- `public/audio/parents-print-mode/parents-print-mode-sc10.mp3` — 1135 פחות 726 שווה 409.
- `public/audio/parents-print-mode/parents-print-mode-sc11.mp3` — ב (410) לא מתאימה, כי החישוב הנכון נותן 409. ג (408) לא מתאימה, כי החישוב הנכון נותן 409. ד (1135) לא מתאימה, כי החישוב הנכון נותן 409.
- `public/audio/parents-print-mode/parents-print-mode-sc12.mp3` — התשובה הנכונה היא א: 409.
- `public/audio/parents-print-mode/parents-print-mode-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. תרגול קצר וקבוע עדיף על לחץ מתמשך
- `public/audio/parents-print-mode/parents-print-mode-sc14.mp3` — תודה שהקשבתם עד הסוף. כדאי לצפות שוב יחד עם ילדכם ולתרגל בקצב נעים.

## אחרי התוצאות: מה עושים? (parents-after-results)

- `public/audio/parents-after-results/parents-after-results-sc01.mp3` — כל תוצאה היא מידע, ולא פסק דין על הילד.
- `public/audio/parents-after-results/parents-after-results-sc02.mp3` — נדבר על האפשרויות לאחר פרסום התוצאות ועל שיחה תומכת עם הילד.
- `public/audio/parents-after-results/parents-after-results-sc03.mp3` — חשוב לזכור: משוחחים על התוצאה בקור רוח ובגובה העיניים.
- `public/audio/parents-after-results/parents-after-results-sc04.mp3` — חשוב לזכור: מדגישים מאמץ ולמידה, לא ערך אישי.
- `public/audio/parents-after-results/parents-after-results-sc05.mp3` — חשוב לזכור: בודקים אפשרויות המשך מול בית הספר והמשרד.
- `public/audio/parents-after-results/parents-after-results-sc06.mp3` — חשוב לזכור: שומרים על שגרה רגועה ותומכת.
- `public/audio/parents-after-results/parents-after-results-sc07.mp3` — מחפשים בקטע את ההוכחה המדויקת לתשובה.
- `public/audio/parents-after-results/parents-after-results-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/parents-after-results/parents-after-results-sc09.mp3` — קוראים שוב רק את המשפטים הרלוונטיים בקטע ומחפשים בהם את הראיה המפורשת.
- `public/audio/parents-after-results/parents-after-results-sc10.mp3` — נמצא מצלמת מועדון האסטרונומיה.
- `public/audio/parents-after-results/parents-after-results-sc11.mp3` — ב (מחברת תצפיות) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ג (אחרת) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ד (מפתח לארון המכשירים) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו.
- `public/audio/parents-after-results/parents-after-results-sc12.mp3` — התשובה הנכונה היא א: מצלמת מועדון האסטרונומיה.
- `public/audio/parents-after-results/parents-after-results-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. תרגול קצר וקבוע עדיף על לחץ מתמשך
- `public/audio/parents-after-results/parents-after-results-sc14.mp3` — תודה שהקשבתם עד הסוף. כדאי לצפות שוב יחד עם ילדכם ולתרגל בקצב נעים.

## איך לבנות שגרת תרגול שבועית? (parents-weekly-routine)

- `public/audio/parents-weekly-routine/parents-weekly-routine-sc01.mp3` — שגרה קטנה וקבועה מנצחת שבוע לחוץ ומרוכז.
- `public/audio/parents-weekly-routine/parents-weekly-routine-sc02.mp3` — נראה כיצד בונים לוח תרגול שבועי מאוזן המתאים לרמת כיתה ו׳.
- `public/audio/parents-weekly-routine/parents-weekly-routine-sc03.mp3` — חשוב לזכור: שלושה עד ארבעה מפגשים קצרים בשבוע.
- `public/audio/parents-weekly-routine/parents-weekly-routine-sc04.mp3` — חשוב לזכור: משלבים קריאה, מתמטיקה וחשיבה לסירוגין.
- `public/audio/parents-weekly-routine/parents-weekly-routine-sc05.mp3` — חשוב לזכור: כוללים סרטון קצר לפני כל נושא חדש.
- `public/audio/parents-weekly-routine/parents-weekly-routine-sc06.mp3` — חשוב לזכור: השאירו יום חופשי לגמרי בכל שבוע.
- `public/audio/parents-weekly-routine/parents-weekly-routine-sc07.mp3` — מחפשים את המסקנה שנובעת בוודאות מן הנתונים.
- `public/audio/parents-weekly-routine/parents-weekly-routine-sc08.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/parents-weekly-routine/parents-weekly-routine-sc09.mp3` — המשולשים הם צורות, אך לפי הנתון השני הם אינם ריבועים.
- `public/audio/parents-weekly-routine/parents-weekly-routine-sc10.mp3` — לכן יש צורות שאינן ריבועים.
- `public/audio/parents-weekly-routine/parents-weekly-routine-sc11.mp3` — ב (חלק מהמשולשים הם ריבועים) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ג (כל הריבועים הם צורות) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ד (כל הצורות הן משולשים) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו.
- `public/audio/parents-weekly-routine/parents-weekly-routine-sc12.mp3` — התשובה הנכונה היא א: חלק מהצורות אינן ריבועים.
- `public/audio/parents-weekly-routine/parents-weekly-routine-sc13.mp3` — בואו נסכם במילים אחרות את מה שלמדנו היום. תרגול קצר וקבוע עדיף על לחץ מתמשך
- `public/audio/parents-weekly-routine/parents-weekly-routine-sc14.mp3` — תודה שהקשבתם עד הסוף. כדאי לצפות שוב יחד עם ילדכם ולתרגל בקצב נעים.

## אנלוגיות עם קשר מוגדר (gifted-analogy)

- `public/audio/gifted-analogy/gifted-analogy-sc01.mp3` — מחפשים את הקשר בין המילים ומוצאים זוג המקיים בדיוק את אותו קשר.
- `public/audio/gifted-analogy/gifted-analogy-sc02.mp3` — מחפשים את הקשר בין המילים ומוצאים זוג המקיים בדיוק את אותו קשר.
- `public/audio/gifted-analogy/gifted-analogy-sc03.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/gifted-analogy/gifted-analogy-sc04.mp3` — קודם מנסחים במילים את הקשר בין שתי המילים הראשונות, ורק אז בודקים את האפשרויות.
- `public/audio/gifted-analogy/gifted-analogy-sc05.mp3` — הקשר הוא חלק של: גלגל ו־מכונית קשורים באותו אופן שבו ענף קשור ל־עץ.
- `public/audio/gifted-analogy/gifted-analogy-sc06.mp3` — א (עייפות) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ב (גדול) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו. ג (גבינה) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו.
- `public/audio/gifted-analogy/gifted-analogy-sc07.mp3` — התשובה הנכונה היא ד: עץ.
- `public/audio/gifted-analogy/gifted-analogy-sc08.mp3` — התשובה הנכונה היא ד: עץ.
- `public/audio/gifted-analogy/gifted-analogy-sc09.mp3` — נסו עכשיו שאלה דומה בעצמכם.

## סדרות מספרים (gifted-number-series)

- `public/audio/gifted-number-series/gifted-number-series-sc01.mp3` — מחפשים את הכלל שלפיו המספרים משתנים מצעד לצעד.
- `public/audio/gifted-number-series/gifted-number-series-sc02.mp3` — מחפשים את הכלל שלפיו המספרים משתנים מצעד לצעד.
- `public/audio/gifted-number-series/gifted-number-series-sc03.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/gifted-number-series/gifted-number-series-sc04.mp3` — משווים כל איבר לקודם לו ומחפשים מה השתנה בכל צעד.
- `public/audio/gifted-number-series/gifted-number-series-sc05.mp3` — הסדרה עולה ב־13 ואז יורדת ב־11, וחוזר חלילה.
- `public/audio/gifted-number-series/gifted-number-series-sc06.mp3` — מחילים את הכלל על המקום החסר ומקבלים 55.
- `public/audio/gifted-number-series/gifted-number-series-sc07.mp3` — א (155) לא מתאימה, כי החישוב הנכון נותן 55. ג (41) לא מתאימה, כי החישוב הנכון נותן 55. ד (54) לא מתאימה, כי החישוב הנכון נותן 55.
- `public/audio/gifted-number-series/gifted-number-series-sc08.mp3` — התשובה הנכונה היא ב: 55.
- `public/audio/gifted-number-series/gifted-number-series-sc09.mp3` — התשובה הנכונה היא ב: 55.
- `public/audio/gifted-number-series/gifted-number-series-sc10.mp3` — נסו עכשיו שאלה דומה בעצמכם.

## אחוזים: הנחה ועלייה (gifted-percentages)

- `public/audio/gifted-percentages/gifted-percentages-sc01.mp3` — מחפשים את התוצאה החשבונית הנכונה של השאלה.
- `public/audio/gifted-percentages/gifted-percentages-sc02.mp3` — מחפשים את התוצאה החשבונית הנכונה של השאלה.
- `public/audio/gifted-percentages/gifted-percentages-sc03.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/gifted-percentages/gifted-percentages-sc04.mp3` — כותבים את התרגיל מן הנתונים שבשאלה ומחשבים לאט, שלב אחר שלב.
- `public/audio/gifted-percentages/gifted-percentages-sc05.mp3` — 4 × 6 = 24, ופחות 4 שווה 20.
- `public/audio/gifted-percentages/gifted-percentages-sc06.mp3` — ב (28) לא מתאימה, כי החישוב הנכון נותן 20. ג (24) לא מתאימה, כי החישוב הנכון נותן 20. ד (21) לא מתאימה, כי החישוב הנכון נותן 20.
- `public/audio/gifted-percentages/gifted-percentages-sc07.mp3` — התשובה הנכונה היא א: 20.
- `public/audio/gifted-percentages/gifted-percentages-sc08.mp3` — התשובה הנכונה היא א: 20.
- `public/audio/gifted-percentages/gifted-percentages-sc09.mp3` — נסו עכשיו שאלה דומה בעצמכם.

## משוואה בנעלם אחד (gifted-equation)

- `public/audio/gifted-equation/gifted-equation-sc01.mp3` — מחפשים את התוצאה החשבונית הנכונה של השאלה.
- `public/audio/gifted-equation/gifted-equation-sc02.mp3` — מחפשים את התוצאה החשבונית הנכונה של השאלה.
- `public/audio/gifted-equation/gifted-equation-sc03.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/gifted-equation/gifted-equation-sc04.mp3` — כותבים את התרגיל מן הנתונים שבשאלה ומחשבים לאט, שלב אחר שלב.
- `public/audio/gifted-equation/gifted-equation-sc05.mp3` — מחסירים את מה שנמכר: 29 − 27 = 2.
- `public/audio/gifted-equation/gifted-equation-sc06.mp3` — א (3) לא מתאימה, כי החישוב הנכון נותן 2. ב (56) לא מתאימה, כי החישוב הנכון נותן 2. ד (1) לא מתאימה, כי החישוב הנכון נותן 2.
- `public/audio/gifted-equation/gifted-equation-sc07.mp3` — התשובה הנכונה היא ג: 2.
- `public/audio/gifted-equation/gifted-equation-sc08.mp3` — התשובה הנכונה היא ג: 2.
- `public/audio/gifted-equation/gifted-equation-sc09.mp3` — נסו עכשיו שאלה דומה בעצמכם.

## מטריצת 3×3 (gifted-matrix)

- `public/audio/gifted-matrix/gifted-matrix-sc01.mp3` — מחפשים מה משתנה בכל צעד: צורה, צבע, גודל, כיוון או כמות.
- `public/audio/gifted-matrix/gifted-matrix-sc02.mp3` — מחפשים מה משתנה בכל צעד: צורה, צבע, גודל, כיוון או כמות.
- `public/audio/gifted-matrix/gifted-matrix-sc03.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/gifted-matrix/gifted-matrix-sc04.mp3` — משווים צורה לצורה ובודקים מה מתחלף: צבע או מילוי, גודל, כיוון, מספר צלעות או מיקום הנקודה.
- `public/audio/gifted-matrix/gifted-matrix-sc05.mp3` — בכל שורה ובכל טור כל צורה מופיעה פעם אחת בדיוק.
- `public/audio/gifted-matrix/gifted-matrix-sc06.mp3` — בשורה הראשונה כבר מופיעים עיגול ומחומש, ובטור הראשון כבר מופיעים עיגול ומחומש. לכן במשבצת החסרה מופיע מעוין — הצורה היחידה שעדיין לא הופיעה שם.
- `public/audio/gifted-matrix/gifted-matrix-sc07.mp3` — אפשר לפסול צורות אחרות כי הן אינן ממשיכות את החוקיות שמופיעה בכל הצעדים, כמו שמופיע בהסבר.
- `public/audio/gifted-matrix/gifted-matrix-sc08.mp3` — התשובה הנכונה היא א: מעוין.
- `public/audio/gifted-matrix/gifted-matrix-sc09.mp3` — התשובה הנכונה היא א: מעוין.
- `public/audio/gifted-matrix/gifted-matrix-sc10.mp3` — נסו עכשיו שאלה דומה בעצמכם.

## פעולה מוגדרת על מספרים (gifted-defined-operation)

- `public/audio/gifted-defined-operation/gifted-defined-operation-sc01.mp3` — מחפשים את התוצאה החשבונית הנכונה של השאלה.
- `public/audio/gifted-defined-operation/gifted-defined-operation-sc02.mp3` — מחפשים את התוצאה החשבונית הנכונה של השאלה.
- `public/audio/gifted-defined-operation/gifted-defined-operation-sc03.mp3` — עצרו רגע וחשבו: מהי התשובה לדעתכם?
- `public/audio/gifted-defined-operation/gifted-defined-operation-sc04.mp3` — כותבים את התרגיל מן הנתונים שבשאלה ומחשבים לאט, שלב אחר שלב.
- `public/audio/gifted-defined-operation/gifted-defined-operation-sc05.mp3` — מציבים את המספרים: 2 × 11 + 9 = 22 + 9 = 31.
- `public/audio/gifted-defined-operation/gifted-defined-operation-sc06.mp3` — ב (51) לא מתאימה, כי החישוב הנכון נותן 31. ג (30) לא מתאימה, כי החישוב הנכון נותן 31. ד (35) לא מתאימה, כי החישוב הנכון נותן 31.
- `public/audio/gifted-defined-operation/gifted-defined-operation-sc07.mp3` — התשובה הנכונה היא א: 31.
- `public/audio/gifted-defined-operation/gifted-defined-operation-sc08.mp3` — התשובה הנכונה היא א: 31.
- `public/audio/gifted-defined-operation/gifted-defined-operation-sc09.mp3` — נסו עכשיו שאלה דומה בעצמכם.
