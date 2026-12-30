/**
 * Hebrew is the source language and the default interface (§22). The
 * exported `he` is a live proxy over the Hebrew strings merged with the
 * selected interface language, so switching language re-renders every
 * label without a reload. Exam content stays Hebrew in every language.
 */
import arStrings, { reviewed as arReviewed } from './ar';
import enStrings, { reviewed as enReviewed } from './en';
import esStrings, { reviewed as esReviewed } from './es';
import frStrings, { reviewed as frReviewed } from './fr';
import ruStrings, { reviewed as ruReviewed } from './ru';
import { getStoredLanguage, setLanguageSetting } from '../lib/storage';

const heRaw = {
  brand: {
    name: 'מבחני המחוננים',
    short: 'מחוננים',
    tagline: 'תרגול מהנה, צעד אחר צעד',
  },
  nav: {
    home: 'דף הבית',
    exams: 'מבחנים',
    games: 'משחקים',
    review: 'דפי חזרה',
    videos: 'סרטונים',
    reports: 'תעודות',
    emptyState: 'התוכן יתווסף בקרוב.',
    parents: 'מידע להורים',
    settings: 'הגדרות',
    menu: 'תפריט',
    openMenu: 'פתיחת התפריט',
    closeMenu: 'סגירת התפריט',
    primary: 'ניווט ראשי',
  },
  common: {
    back: 'חזרה',
    backToList: 'חזרה לרשימה',
    close: 'סגירה',
    cancel: 'ביטול',
    save: 'שמירה',
    edit: 'עריכה',
    print: 'הדפסה',
    loading: 'טוען…',
    questions: 'שאלות',
    question: 'שאלה',
    minutes: 'דקות',
    minute: 'דקה',
    of: 'מתוך',
    score: 'ניקוד',
    best: 'שיא אישי',
    bestScore: 'הציון הטוב ביותר',
    lastScore: 'הציון האחרון',
    level: 'רמה',
    topic: 'נושא',
    difficulty: 'רמת קושי',
    track: 'מסלול',
    all: 'הכול',
    start: 'התחלה',
    continue: 'המשך',
    yes: 'כן',
    no: 'לא',
    notStarted: 'לא התחלת',
    completed: 'הושלם',
    inProgress: 'בתהליך',
    tryAgain: 'נסה שוב',
    playAgain: 'שחק שוב',
    backToGames: 'חזרה למשחקים',
    errorTitle: 'משהו השתבש',
    errorBody: 'לא הצלחנו לטעון את החלק הזה. נסו לרענן את הדף.',
    offlineNote: 'האתר עובד גם ללא חיבור לאינטרנט.',
    mascotAlt: 'דובי ידידותי, הקמע של האתר',
    skipToContent: 'דילוג לתוכן הראשי',
  },
  home: {
    greetingNoName: 'שלום וברוכים הבאים!',
    greeting: 'שלום, {name}!',
    // §55: home heading/box/process are Hebrew-only strings.
    // Middle heading (§55.2, both views, no "אתם").
    middleHeading: 'מתכוננים למבחני המחוננים',
    // Switch box texts (§55.1 general / §55.3 gifted view).
    switchBoxToGifted: 'אתם מתכוננים למבחן המחוננים? לחצו כאן',
    switchBoxToKarni: 'אתם מתכוננים למבחן קרני? לחצו כאן',
    switchButton: 'לחצו כאן',
    settingsViewTitle: 'תצוגת האתר',
    settingsViewKarni: 'מבחן קרני',
    settingsViewGifted: 'מבחני המחוננים',
    processTitle: 'איך מתקבלים?',
    processSteps: [
      'איסוף הנתונים: מבחן קרני, מבחן מחוננים ותעודות כיתה ה׳ וכיתה ו׳.',
      'בחירת הנבחרים לראיון: לפי הנתונים מהשלב הראשון.',
      'ראיון ותוצאה סופית: נבחרים שעברו את הראיון מקבלים החלטה סופית.',
    ],
    processNote: 'הכנה לא מבטיחה קבלה. זה תרגול בלבד.',
    resume: 'המשך מאיפה שעצרת',
    resumeEmpty: 'עדיין לא התחלתם. אפשר להתחיל מדף חזרה קצר או מסרטון הסבר.',
    continueWatching: 'המשך לצפות',
    progressTitle: 'סיכום ההתקדמות שלכם',
    sheetsDone: 'דפי חזרה שהושלמו',
    bestExam: 'הציון הטוב ביותר במבחן',
    gamesPlayed: 'משחקים ששוחקו',
    videosWatched: 'סרטונים שנצפו',
    noScore: 'אין עדיין',
    cards: {
      examsTitle: 'מבחנים',
      examsText: 'מבחני הדמיה מלאים עם 100 שאלות ברמת כיתה ו׳, שעון עצר ופירוק לפי פרקים.',
      examsCta: 'לתרגול מבחן מלא',
      gamesTitle: 'משחקים',
      gamesText: 'שמונה משחקי חשיבה מהנים שמפתחים מהירות, זיכרון ולוגיקה.',
      gamesCta: 'למשחקי החשיבה',
      reviewTitle: 'דפי חזרה',
      reviewText: 'מגוון דפי תרגול לפי נושא ורמה, לתרגול קצר או להדפסה.',
      reviewCta: 'לספריית דפי החזרה',
      videosTitle: 'סרטונים',
      videosText: 'סרטוני הסבר מונפשים בעברית על המבחן, על כל פרק ועל טכניקות פתרון.',
      videosCta: 'לספריית הסרטונים',
    },
  },
  // §54.3: the three Lev-track content areas.
  lev: {
    karni: 'מבחן קרני',
    gifted: 'מבחן מחוננים',
    reports: 'תעודות כיתה ה׳ וו׳',
    reportsGuideCta: 'למדריך התעודות',
    reportsPracticeCta: 'לתרגול קריאת תעודות',
  },
  reportsGuide: {
    title: 'תעודות כיתה ה׳ וו׳',
    intro:
      'מדריך קצר לקריאת תעודת בית הספר: היכן רואים כל דבר, ומה אפשר ללמוד ממנו.',
    sections: [
      {
        title: 'הפרטים בראש התעודה',
        body: 'בראש התעודה מופיעים שם התלמיד, הכיתה והשנה. בודקים שהפרטים נכונים ושהתעודה שייכת לכיתה הנכונה.',
      },
      {
        title: 'הציונים לפי מקצוע',
        body: 'לכל מקצוע יש ציון נפרד. כדאי להסתכל על המגמה לאורך השנה, ולא רק על ציון אחד, ולשים לב למקצועות שבהם יש שיפור או ירידה.',
      },
      {
        title: 'הערות המורים',
        body: 'ההערות מתארות את ההתנהלות בכיתה, את ההשתתפות ואת אופן הלמידה. קוראים את כולן, ומחפשים דפוסים שחוזרים בכמה מקצועות.',
      },
      {
        title: 'נוכחות והתנהגות',
        body: 'בסוף התעודה מופיעים נתונים על נוכחות והתנהגות. גם כאן בודקים את התמונה הכוללת לאורך השנה.',
      },
    ],
    practiceTitle: 'תרגול קצר',
    practiceBody: 'עונים על שאלות קצרות על הדרך לקרוא תעודה.',
  },
  sidebar: {
    hello: 'שלום',
    nameLabel: 'השם שלי',
    namePlaceholder: 'כתבו את השם',
    editName: 'עריכת השם',
  },
  settings: {
    title: 'הגדרות',
    intro: 'כאן מרוכזות כל הגדרות האתר. השינויים נשמרים מיד.',
    saved: 'נשמר',
    audioTitle: 'שמע וקול',
    narration: 'קריינות קולית',
    sound: 'צלילי משחק',
    speechRate: 'קצב דיבור',
    rateSlow: 'איטי',
    rateNormal: 'רגיל',
    rateFast: 'מהיר',
    volume: 'עוצמת קול',
    childTitle: 'הילד והתצוגה',
    language: 'שפה',
    languageNote: 'בתרגום, ייתנו שגיאות',
    languageSuggestion: 'נראה שהשפה שלך היא {name}. לעבור אליה?',
    childName: 'שם הילד',
    captions: 'הצג כתוביות בסרטונים',
    reducedMotion: 'הפחתת תנועה',
    dataTitle: 'נתונים',
    reset: 'איפוס התקדמות',
    resetNote: 'הפעולה הזו לא ניתנת לביטול.',
    resetTitle: 'לאפס את ההתקדמות?',
    resetBody:
      'יימחקו דפי החזרה שהושלמו, ציוני המבחנים, כוכבי המשחקים והסרטונים שנצפו. שם הילד יישמר, אלא אם תסמנו את התיבה המתאימה.',
    resetIncludeSettings: 'גם להחזיר את ההגדרות לברירת מחדל',
    resetIncludeName: 'גם למחוק את שם הילד',
    resetConfirm: 'כן, לאפס הכול',
    resetDone: 'ההתקדמות אופסה',
    aboutTitle: 'אודות',
    version: 'גרסה 1.0.0',
    parentsLink: 'מידע להורים',
  },
  domains: {
    quantitative: 'חשיבה כמותית',
    verbal: 'חשיבה מילולית',
    figural: 'חשיבה צורנית',
    breakdown: 'כמותי: {qCorrect}/{qTotal} | מילולי: {vCorrect}/{vTotal} | צורני: {fCorrect}/{fTotal}',
  },
  review: {
    title: 'דפי חזרה',
    subtitle: 'דפי תרגול משולבים בכל תחומי המבחן: כמותי, מילולי וצורני בכל דף.',
    searchLabel: 'חיפוש דף חזרה',
    searchPlaceholder: 'חיפוש לפי שם או נושא',
    filterTopic: 'סינון לפי נושא',
    filterLevel: 'רמת קושי',
    filterTrack: 'סינון לפי מסלול',
    noResults: 'לא נמצאו דפים שמתאימים לחיפוש.',
    clearFilters: 'ניקוי הסינון',
    sheetCount: '{n} דפי חזרה',
    combinedCount: '{n} שאלות משולבות',
    domainsPill: 'כמותי • מילולי • צורני',
    bestScoreFull: 'הציון הגבוה ביותר: {n}%',
    completed: 'הושלם',
    viewReview: 'צפייה בבדיקה',
    computerSolve: 'פתרון במחשב',
    statusLabel: 'סטטוס ביצוע',
    statusNotDone: 'טרם בוצעו',
    statusDone: 'הושלמו',
    chooseMode: 'איך תרצו לתרגל?',
    computer: 'גרסת מחשב',
    computerDesc: 'תרגול אינטראקטיבי עם בדיקה בסוף וקבלת ציון.',
    print: 'גרסת הדפסה',
    printDesc: 'דף מסודר להדפסה, למילוי בעיפרון.',
    estimated: 'זמן משוער',
    questionsCount: '{n} שאלות',
    startComputer: 'לתרגול במחשב',
    startPrint: 'לפתיחת גרסת ההדפסה',
    progressLabel: 'מצב התרגול',
  },
  exams: {
    title: 'מבחנים',
    subtitle: 'מבחני תרגול מלאים המדמים את חוויית המבחן.',
    stageA: 'מסלול קריאה ומתמטיקה',
    stageB: 'מסלול חשיבה מתקדמת',
    startTitle: 'מוכנים להתחיל?',
    start: 'התחלת מבחן',
    withClock: 'עם שעון',
    withoutClock: 'בלי שעון',
    chooseClock: 'בחירת שעון',
    clockHint: 'במצב עם שעון יופיע טיימר, וכשהזמן ייגמר תוכלו להחליט מה לעשות.',
    timeLimit: 'משך המבחן',
    estimatedTime: 'זמן משוער',
    questionsTotal: '{n} שאלות',
    printVersion: 'גרסת הדפסה',
    bestBadge: 'שיא: {n}%',
    lastBadge: 'אחרון: {n}%',
    notTried: 'טרם נוסה',
    composition: 'הרכב המבחן',
    stageADesc: 'הבנת הנקרא ברמה גבוהה ומתמטיקה של כיתות ה׳–ו׳.',
    stageBDesc: 'חמישה פרקי חשיבה עם עשרים שאלות בכל פרק, ברמת כיתה ו׳.',
    hebrewNote: 'השאלות במבחן הן בעברית, כמו במבחן האמיתי.',
  },
  quiz: {
    answeredOf: 'ענית על {answered} מתוך {total}',
    checkAnswers: 'בדיקה',
    unansweredTitle: 'יש שאלות ללא תשובה',
    unansweredBody: 'נשארו {n} שאלות ללא תשובה. אפשר לחזור ולהשלים, או לבדוק בכל זאת.',
    backToComplete: 'חזרה להשלמה',
    checkAnyway: 'לבדוק בכל זאת',
    results: 'התוצאות שלכם',
    correctOf: 'ענית נכון על {correct} מתוך {total}',
    percent: '{n}%',
    explanation: 'הסבר',
    correctAnswer: 'התשובה הנכונה',
    yourAnswer: 'התשובה שלך',
    practiceMistakes: 'תרגול רק את הטעויות',
    printResults: 'הדפסת הדף',
    lockedNotice: 'התשובות נעולות. אפשר לנסות שוב.',
    flagQuestion: 'סמן לבדיקה',
    unflagQuestion: 'בטל סימון',
    flagged: 'מסומן',
    answered: 'נענה',
    unanswered: 'לא נענה',
    navigator: 'מסך ניווט בין השאלות',
    pageOf: 'עמוד {page} מתוך {pages}',
    prevPage: 'העמוד הקודם',
    nextPage: 'העמוד הבא',
    flaggedSummary: 'מסומנות לבדיקה: {n}',
    unansweredSummary: 'ללא תשובה: {n}',
    allAnswered: 'כל השאלות נענו. אפשר לבדוק!',
    timeLeft: 'נשארו {time}',
    timeUpTitle: 'נגמר הזמן',
    timeUpBody: 'הזמן שהוקצה למבחן הסתיים. אפשר להמשיך לתרגל, או לבדוק את התשובות עכשיו.',
    continuePractice: 'המשך לתרגל',
    checkNow: 'לבדוק עכשיו',
    timeTaken: 'הזמן שלקח',
    pauseExam: 'השהה',
    resumeExam: 'המשך',
    endEarly: 'סיום מוקדם',
    pausedLine: 'ההבחינה מושהית. כשתהיה מוכן, לחץ על המשך.',
    pausedTimeTaken: 'זמן כולל בהשהיה',
    scratchToggle: 'מחשבון ומקום לחישובים',
    scratchTitle: 'מקום לחישובים',
    scratchClear: 'נקה',
    scratchClose: 'סגור',
    scratchTools: 'כלי ציור',
    scratchPen: 'עט',
    scratchEraser: 'מחק',
    scratchPenSize: 'גודל עט',
    scratchSizeSmall: 'קטן',
    scratchSizeMedium: 'בינוני',
    scratchSizeLarge: 'גדול',
    scratchDrawLabel: 'משטח ציור לחישובים',
    scratchNotesLabel: 'הערות כתובות',
    scratchNotesPlaceholder: 'כתבו כאן חישובים: + − × ÷ = < > ( ) /',
    breakdown: 'פירוק לפי נושאים',
    mistakesTitle: 'הטעויות שלך',
    noMistakes: 'מדהים! לא היו טעויות.',
    resumeNotice: 'שמרנו את התשובות שלך. אפשר להמשיך מהמקום שבו עצרת.',
    selectAnswer: 'בחירת תשובה',
    questionNumber: 'שאלה {n}',
    scoreBand: {
      high: 'מושלם! אתם אלופים!',
      good: 'עבודה מצוינת! עוד קצת תרגול ואתם שם.',
      ok: 'יפה מאוד! המשיכו לתרגל ונשתפר יחד.',
      low: 'כל ניסיון מלמד משהו. בואו נתרגל שוב!',
    },
  },
  printSheet: {
    nameLabel: 'שם',
    dateLabel: 'תאריך',
    scoreLabel: 'ציון',
    includeAnswers: 'כלול דף תשובות בסוף',
    printAnswersOnly: 'הדפס דף תשובות בלבד',
    answerKey: 'דף תשובות',
    answerKeyNote: 'לשימוש ההורה או המורה בלבד.',
    printButton: 'הדפסה',
    instructionsTitle: 'הוראות',
    instructions: 'קראו כל שאלה בעיון, והקיפו בעיפרון את התשובה הנכונה.',
    passageLabel: 'קטע קריאה',
    page: 'עמוד',
  },
  games: {
    title: 'משחקים',
    subtitle: 'משחקי חשיבה קצרים ומהנים. בחרו משחק והתחילו!',
    instructions: 'הוראות המשחק',
    difficulty: 'בחירת רמת קושי',
    easy: 'קל',
    medium: 'בינוני',
    hard: 'מאתגר',
    startGame: 'התחלת המשחק',
    pause: 'השהיה',
    resume: 'חזרה למשחק',
    paused: 'המשחק מושהה',
    mute: 'השתקת צליל',
    unmute: 'הפעלת צליל',
    sound: 'צליל',
    score: 'ניקוד',
    moves: 'מהלכים',
    time: 'זמן',
    lives: 'חיים',
    streak: 'רצף',
    level: 'שלב',
    best: 'שיא',
    yourResult: 'התוצאה שלך',
    stars: 'כוכבים',
    newBest: 'שיא חדש!',
    skill: 'מיומנות',
    endTitle: 'סיימת את המשחק!',
    correct: 'נכון!',
    wrong: 'לא נכון',
    timeUp: 'הזמן נגמר',
    roundOver: 'הסתיים הסיבוב',
    next: 'הבא',
    gotIt: 'הבנתי',
    tryAgain: 'לנסות שוב',
    chooseAnswer: 'בחרו תשובה',
    typeWord: 'בנו את המילה',
    clear: 'ניקוי',
    check: 'בדיקה',
    dragHint: 'אפשר לגרור או ללחוץ על המילה.',
    quitConfirm: 'לצאת מהמשחק? ההתקדמות במשחק הנוכחי תאבד.',
    quit: 'יציאה',
    keepPlaying: 'המשך לשחק',
    starsLabel: '{n} מתוך 3 כוכבים',
    answered: 'נענו',
    reviewTitle: 'סקירת התשובות',
    wrongOnly: 'הצג רק טעויות',
    showAllAnswers: 'הצג את הכול',
    yourAnswer: 'התשובה שלכם',
    correctAnswerLabel: 'התשובה הנכונה',
    correctMark: 'נכון',
    wrongMark: 'לא נכון',
    rightNow: 'צדקת!',
    fastFeedback: 'משוב מהיר',
    fastFeedbackHint: 'סימן התשובה נעלם מהר יותר וממשיכים מיד.',
    unanswered: 'לא נענתה',
    printSummary: 'הדפס סיכום',
    skipQuestion: 'דילוג',
    mapSubtitle: 'מסלול שלבים לפי נושאים. מרוויחים כוכב בשלב ופותחים את הבא!',
    levelWord: 'שלב',
    locked: 'נעול',
    lockedHint: 'מרוויחים לפחות כוכב אחד בשלב הקודם כדי לפתוח',
    startLevel: 'התחל שלב',
    // §69.2: short dynamic bear-guide greeting (instructions stay in-game).
    bearWelcome: 'מוכנים לאתגר? לחצו על שלב 1 והתחילו לשחק!',
    bearNext: 'כל הכבוד! השלב הבא מחכה לכם — לחצו על שלב {n}!',
    worlds: {
      math: 'חשבון',
      series: 'סדרות',
      verbal: 'אנלוגיות ומילים',
      figures: 'צורות',
      mixed: 'סולם משולב',
    },
    guideLines: {
      mathRace: 'במרוץ הזה מזיזים את הרץ שלכם קדימה עם כל תשובה נכונה. קדימה, מתחילים!',
      series: 'בכל סדרה מחפשים את החוקיות וממלאים את המספר החסר.',
      analogies: 'קודם מנסחים את הקשר בין המילים, ואז מוצאים את הזוג השני.',
      words: 'מרכיבים את המילה מהאותיות המפוזרות — המילה הנרדפת או ההפוכה.',
      memory: 'הופכים שני קלפים בכל תור וזוכרים היכן כל צורה הייתה.',
      oddOne: 'שלוש צורות זהות, ואחת שונה. מוצאים את היוצאת דופן!',
      shapes: 'בוחרים את הצורה המשלימה לפני שהזמן נגמר.',
      ladder: 'עונים נכון ומטפסים שלב אחרי שלב בסולם. אפשר עד הסוף!',
    },
    race: {
      track: 'מסלול המרוץ',
      childRunner: 'הרץ שלכם',
      computerRunner: 'הרץ של המחשב',
      finishLine: 'קו הסיום',
      youWin: 'ניצחתם במרוץ! הגעתם לקו הסיום לפני המחשב.',
      computerWins: 'המחשב הגיע לקו הסיום ראשון. בפעם הבאה מנצחים אותו!',
      position: 'מיקום על המסלול',
    },
    ladderClimber: 'המטפס',
    list: {
      memory: {
        name: 'זוגות זהים',
        desc: 'הופכים שני קלפים בכל תור ומוצאים זוגות זהים של צורות.',
        skill: 'זיכרון וצורות',
      },
      mathRace: {
        name: 'מירוץ החשבון',
        desc: 'עונים על תרגילי חשבון ומזיזים את הרץ שלכם קדימה לפני רץ המחשב.',
        skill: 'חשבון מהיר',
      },
      series: {
        name: 'השלמת סדרות',
        desc: 'בוחרים את המספר החסר בכל סדרה.',
        skill: 'זיהוי חוקיות',
      },
      oddOne: {
        name: 'מי לא שייך?',
        desc: 'מביטים בארבע צורות ובוחרים את היוצאת דופן.',
        skill: 'מיון וקטגוריות',
      },
      analogies: {
        name: 'אנלוגיות',
        desc: 'משלימים את הזוג השני לפי הקשר של הזוג הראשון.',
        skill: 'חשיבה מילולית',
      },
      ladder: {
        name: 'סולם הידע',
        desc: 'עונים נכון ומטפסים שלב אחרי שלב בסולם עם שאלות מעורבות.',
        skill: 'חשיבה מעורבת',
      },
      shapes: {
        name: 'צורות בזמן',
        desc: 'בוחרים את הצורה המשלימה את הסדרה או המטריצה לפני שהזמן נגמר.',
        skill: 'ראייה מרחבית',
      },
      words: {
        name: 'בונים מילים',
        desc: 'מרכיבים מהאותיות המפוזרות את המילה הנרדפת או ההפוכה הנכונה.',
        skill: 'אוצר מילים',
      },
    },
  },
  videos: {
    title: 'סרטונים',
    intro: 'סרטוני הסבר מונפשים בעברית על מבחן הכניסה לחטיבת תורה ומדע, על פרקי המבחן ועל דרכי פתרון. אפשר לצפות בכל סרטון, לעצור, לחזור אחורה ולהמשיך בדיוק מהנקודה שבה עצרתם.',
    continueWatching: 'המשך לצפות',
    watched: 'נצפה',
    markWatched: 'סמן כנצפה',
    watchedDone: 'סומן כנצפה ✓',
    audience: 'קהל יעד',
    allAudiences: 'הכול',
    kids: 'ילדים',
    teens: 'נעורים',
    parents: 'הורים',
    filterTrack: 'סינון לפי מסלול',
    allTracks: 'כל המסלולים',
    trackReadingMath: 'קריאה ומתמטיקה',
    trackThinking: 'חשיבה מתקדמת',
    trackGeneral: 'כללי',
    searchLabel: 'חיפוש סרטון',
    searchPlaceholder: 'חיפוש לפי כותרת או נושא',
    noResults: 'לא נמצאו סרטונים שמתאימים לחיפוש.',
    seriesLabel: 'סדרה',
    whatLearned: 'מה למדנו',
    transcript: 'תמלול מלא',
    practice: 'לתרגול',
    tryFirst: 'נסו לחשוב בראש לפני שמגלה את הפתרון',
    checkYourself: 'בדוק את עצמך',
    practiceLinked: 'דפי תרגול ומבחנים קשורים',
    printSummary: 'הדפס סיכום',
    summaryTitle: 'סיכום הסרטון',
    workedExample: 'דוגמה פתורה',
    prevVideo: 'הסרטון הקודם',
    nextVideo: 'הסרטון הבא',
    backToVideos: 'חזרה לסרטונים',
    notAvailable: 'הסרטון טרם הוכן. אפשר בינתיים לצפות בסרטונים המונפשים שבאתר.',
    externalNotice: 'סרטון זה נטען מיוטיוב ודורש חיבור לאינטרנט. הוא נטען רק בלחיצה על הנגן.',
    externalFallback: 'לא ניתן לטעון את הסרטון החיצוני כעת. אפשר לצפות בסרטונים המונפשים של האתר גם בלי אינטרנט.',
    hebrewCaptionsOnly: 'כתוביות בעברית בלבד',
    hebrewCaptionsNotice: 'הכתוביות והקריינות בסרטונים הן בעברית בלבד.',
    loadExternal: 'טעינת הסרטון החיצוני',
    doGood: 'כדאי לעשות',
    doBad: 'לא כדאי לעשות',
    player: {
      play: 'נגן',
      pause: 'השהה',
      restart: 'התחלה מחדש',
      back10: '10 שניות אחורה',
      forward10: '10 שניות קדימה',
      speed: 'מהירות',
      captions: 'כתוביות',
      narrationOff: 'הקריינות כבויה בהגדרות',
      fullscreen: 'מסך מלא',
      volume: 'עוצמת קול',
      seek: 'קו זמן',
      speedSlow: 'איטי',
      speedNormal: 'רגיל',
      speedFast: 'מהיר',
      speedVeryFast: 'מהיר מאוד',
      keyboardHint: 'קיצורי מקלדת: מקש הרווח להפעלה והשהיה, מקשי החצים לקפיצה של עשר שניות, מקש המסך המלא למעבר למסך מלא, ומקש הכתוביות להדלקה ולכיבוי של הכתוביות.',
      ended: 'הסרטון הסתיים',
      watchAgain: 'צפה שוב',
    },
    workExampleTitle: 'דוגמה פתרון',
  },
  daily: {
    title: 'תרגול יומי',
    subtitle: '10 שאלות משולבות בדיוק כמו בתוכנית ההכנה: 4 כמותיות, 4 מילוליות ו־2 צורניות. פתרו ללא מחשבון, ורצוי עם סטופר של 12 דקות.',
    bannerTitle: 'התרגול היומי של היום',
    bannerText: '10 שאלות משולבות, 4 כמותיות, 4 מילוליות ו־2 צורניות, עם סטופר של 12 דקות.',
    bannerCta: 'לתרגול היומי',
    dayLabel: 'יום',
    chooseDay: 'בחירת יום',
    withClock: 'עם סטופר (12 דקות)',
    withoutClock: 'בלי סטופר',
    quantHeading: 'חשיבה כמותית (שאלות 1–4)',
    verbalHeading: 'חשיבה מילולית (שאלות 5–8)',
    figuralHeading: 'חשיבה צורנית (שאלות 9–10)',
    noCalculator: 'פתרו בראש ועל נייר, בלי מחשבון.',
    bestDay: 'הציון הטוב ביותר ביום זה',
  },
  walkthrough: {
    showAnimated: 'הצג הסבר מונפש',
    hideAnimated: 'הסתר הסבר מונפש',
    howToPlay: 'איך משחקים? (הדגמה קצרה)',
    play: 'הפעל',
    pause: 'השהה',
    prevStep: 'הצעד הקודם',
    nextStep: 'הצעד הבא',
    restart: 'התחל מהתחלה',
    speed: 'מהירות ניגון',
    normal: 'רגיל',
    slow: 'איטי',
    sound: 'צליל',
    stepOf: 'שלב {current} מתוך {total}',
    goal: 'מה מחפשים?',
    stepsTitle: 'איך פותרים צעד אחר צעד?',
    eliminateTitle: 'למה התשובות האחרות לא מתאימות?',
    conclusionTitle: 'המסקנה',
    keyboardHint: 'מקש הרווח להפעלה והשהיה, מקשי החצים למעבר בין צעדים. הצגה ידנית מתאימה למי שמעוניין להתקדם בקצב שלו.',
  },
  narration: {
    title: 'קריינות קולית',
    on: 'פעיל',
    off: 'כבוי',
    rate: 'קצב דיבור',
    normal: 'רגיל',
    slow: 'איטי',
    readQuestion: 'הקרא שאלה',
    readPassage: 'הקרא קטע',
    stop: 'עצור הקראה',
    soundEffects: 'צלילי משחק',
    speaking: 'מקריא כעת',
    notSupported: 'קריינות קולית אינה נתמכת בדפדפן זה – ההסבר מוצג בטקסט ובאנימציה.',
  },
  presenter: {
    deviceVoiceNotice: 'ההקראה נעשית בקול של המכשיר',
    thinkPrompt: 'עצרו רגע וחשבו: מהי התשובה לדעתכם?',
    thinkContinue: 'המשך',
    thinkWaiting: 'חושבים...',
    mute: 'השתקה',
    unmute: 'הפעל קול',
  },
  parents: {
    title: 'מידע להורים',
    intro:
      'האתר מיועד לתלמידים שמתקבלים לחטיבה של מכון לב לכיתות ז׳–ח׳. כל השאלות מקוריות ונכתבו במיוחד עבור האתר, ואינן מועתקות ממבחנים רשמיים.',
    structureTitle: 'מבנה ההכנה',
    structureBody:
      'התרגול באתר מחולק לשני מסלולים. מסלול קריאה ומתמטיקה מתמקד בהבנת הנקרא ברמה גבוהה ובמתמטיקה של כיתות ה׳–ו׳. מסלול חשיבה מתקדמת כולל חמישה פרקים: אנלוגיות מילוליות, השלמת משפטים, בעיות מילוליות, סדרות חשבוניות וסדרות צורניות. מבחני ההדמיה מכילים 100 שאלות ומוגבלים ל־90 דקות במצב עם שעון.',
    tipsTitle: 'טיפים לתרגול',
    tips: [
      'עדיף לתרגל בקצרה ובקביעות, כמה פעמים בשבוע.',
      'סמנו יחד עם הילד מה היה קל ומה היה מאתגר, בלי לחץ.',
      'אפשר להדפיס דפי חזרה ולתרגל גם בלי מסך.',
      'הקריאו את השאלות בקול אם הילד מתקשה בקריאה.',
    ],
    linksTitle: 'מקורות רשמיים',
    linksBody: 'הקישורים מובילים לאתרים רשמיים של משרד החינוך. הם נפתחים בלשונית חדשה.',
    linkMinistry: 'אגף מחוננים ומצטיינים, משרד החינוך',
    linkStageA: 'חומרי ההכנה הרשמיים של משרד החינוך',
    linkStageB: 'תיאור המבחן הרשמי',
    privacyTitle: 'פרטיות',
    privacyBody:
      'האתר שומר את ההתקדמות רק במחשב שלכם, בדפדפן. אין שליחת מידע לשרת, אין התחברות ואין פרסומות.',
    disclaimer:
      'אתר עצמאי. אינו קשור רשמית למכון לב או למשרד החינוך. התוכן הוא תרגול מקורי.',
  },
  notFound: {
    title: 'אופס, הדף לא נמצא',
    body: 'נראה שהגענו למקום שלא קיים. אפשר לחזור לדף הבית ולהמשיך משם.',
    home: 'חזרה לדף הבית',
  },
  profile: {
    aria: 'פרופיל',
    signInTitle: 'התחברות או יצירת חשבון',
    emailSignIn: 'התחברות עם אימייל',
    emailSignUp: 'יצירת חשבון עם אימייל',
    ministry: 'התחברות או הרשמה דרך משרד החינוך',
    continueWithout: 'המשך בלי חשבון',
    continueWithoutBody: 'ההתקדמות תישמר בדפדפן בלבד, כפי שהאתר עובד היום.',
    email: 'אימייל',
    password: 'סיסמה',
    confirmPassword: 'אימות סיסמה',
    forgotPassword: 'שכחתי סיסמה',
    signIn: 'התחברות',
    signUp: 'יצירת חשבון',
    backToOptions: 'חזרה לאפשרויות',
    passwordTooShort: 'הסיסמה חייבת להכיל לפחות 8 תווים',
    passwordsMismatch: 'הסיסמאות אינן תואמות',
    emailInvalid: 'כתובת האימייל אינה תקינה',
    strengthWeak: 'חלשה',
    strengthGood: 'טובה',
    strengthStrong: 'חזקה',
    verifySent: 'שלחנו לך מייל לאישור. בדוק גם בספאם.',
    verifyDone: 'האימייל אושר בהצלחה. אפשר להתחבר.',
    verifyFailed: 'קישור האישור אינו תקף או שפג תוקפו.',
    resetSent: 'שלחנו מייל לאיפוס הסיסמה. בדוק גם בספאם.',
    resetDone: 'הסיסמה אופסה. אפשר להתחבר עם הסיסמה החדשה.',
    resetPasswordTitle: 'איפוס הסיסמה',
    setNewPassword: 'שמירת סיסמה חדשה',
    serverUnavailable: 'השרת אינו זמין כעת. אפשר להמשיך בלי חשבון וההתקדמות תישמר בדפדפן.',
    emailNotVerified: 'צריך לאשר את האימייל לפני ההתחברות. שלחנו לך מייל לאישור.',
    wrongCredentials: 'האימייל או הסיסמה שגויים',
    emailTaken: 'האימייל הזה כבר רשום. אפשר להתחבר.',
    tooManyAttempts: 'יותר מדי ניסיונות. נסו שוב בעוד כמה דקות.',
    privacyNote: 'ביצירת חשבון או בהתחברות אתם מסכימים למדיניות הפרטיות של האתר.',
    privacyLink: 'מדיניות פרטיות',
    setupTitle: 'השלמת הפרופיל',
    name: 'שם',
    nameHint: '2 עד 20 תווים, אותיות, רווחים ומקפים בלבד.',
    nameInvalid: 'השם חייב להכיל 2 עד 20 תווים, אותיות, רווחים ומקפים בלבד.',
    skipName: 'דלג על השם',
    picture: 'תמונה',
    uploadPicture: 'העלאת תמונה',
    pictureTooLarge: 'התמונה גדולה מדי. אפשר עד 2 מגה-בייט.',
    role: 'תפקיד',
    roleChild: 'ילד/ה',
    roleParent: 'הורה',
    ageGroup: 'קבוצת גיל',
    ageGroup78: '7–8',
    ageGroup9: '9',
    ageGroup10: 'גיל 10',
    ageGroup11: 'גיל 11',
    ageGroup12: 'גיל 12',
    ageGroup13: 'גיל 13',
    ageGroup14: 'גיל 14',
    saveProfile: 'שמירת הפרופיל',
    next: 'הבא',
    back: 'חזרה',
    edit: 'עריכה',
    save: 'שמירה',
    ministryProvider: 'מחובר דרך משרד החינוך',
    ministryFailed: 'לא הצלחנו להתחבר דרך משרד החינוך. אפשר לנסות שוב או להתחבר באימייל.',
    privacyMinistry:
      'בהתחברות דרך משרד החינוך ההתחברות נעשית בדף של משרד החינוך עצמו, והאתר מקבל רק את המזהה המינימלי הדרוש לקישור הפרופיל.',
    memberSince: 'חשבון מאז',
    changePassword: 'שינוי סיסמה',
    currentPassword: 'סיסמה נוכחית',
    newPassword: 'סיסמה חדשה',
    passwordChanged: 'הסיסמה שונתה בהצלחה.',
    tourWelcome: 'ברוכים הבאים! רוצים סיור קצר באתר?',
    tourStart: 'הפעל את הסיור',
    tourNotNow: 'לא עכשיו',
    tourShowAgain: 'הצג את סיור האתר שוב',
    twoFactor: 'אימות בשני שלבים',
    twoFactorNote: 'מומלץ להפעיל אימות בשני שלבים כדי להגן על החשבון והילדים שלך.',
    twoFactorCode: 'קוד אימות',
    twoFactorVerify: 'אימות',
    twoFactorPrompt: 'הזינו את הקוד בן 6 הספרות ששלחנו לאימייל שלכם.',
    twoFactorInvalid: 'הקוד אינו תקין או שפג תוקפו.',
    twoFactorOn: 'מופעל',
    twoFactorOff: 'כבוי',
    devicesTitle: 'מכשירים מחוברים',
    deviceDesktop: 'מחשב',
    deviceMobile: 'נייד',
    deviceTablet: 'טאבלט',
    deviceCurrent: 'מכשיר זה',
    lastSignIn: 'כניסה אחרונה',
    signOutAllDevices: 'התנתק מכל המכשירים',
    signOut: 'התנתקות',
    deleteAccount: 'מחיקת החשבון',
    deleteTitle: 'למחוק את החשבון?',
    deleteBody: 'החשבון, הפרופיל וההתקדמות של חשבון זה יימחקו מהשרת ומהדפדפן. לא ניתן לבטל את הפעולה.',
    deleteConfirm: 'כן, למחוק את החשבון',
    progressTitle: 'סיכום התקדמות',
    importPrompt: 'להעביר את ההתקדמות שלך לחשבון?',
    importYes: 'כן',
    importNo: 'לא',
    importDone: 'ההתקדמות הועברה לחשבון.',
    conflictNotice: 'ההתקדמות עודכנה מגרסה חדשה יותר בחשבון.',
    privacyPageTitle: 'מדיניות פרטיות',
    privacyPageIntro: 'כאן מרוכז מה האתר שומר, ולמה.',
    privacyStoredTitle: 'מה נשמר',
    privacyStored:
      'האתר שומר בדפדפן שלכם את ההתקדמות, ההגדרות והפרופיל. אם נרשמתם לחשבון, נשמרים בשרת גם השם, התמונה שנבחרה, התפקיד והאימייל של החשבון (חשבון הורה בלבד). אין איסוף שם מלא של הילד, בית ספר, כתובת, טלפון או תמונות של הילד.',
    privacyServerTitle: 'איפה נשמר המידע',
    privacyServer:
      'המידע נשמר בשרתים בישראל, או באזור שהבעלים מאשר ומתעד כאן. האתר אינו משתמש במעקבי פרסום או אנליטיקה של צדדים שלישיים.',
    privacyChildrenTitle: 'ילדים',
    privacyChildren:
      'חשבון ילד נוצר רק תחת חשבון הורה או אפוטרופוס, ולילד אין כתובת אימייל משלו. לא נשמר תאריך לידה; נשמרת רק קבוצת גיל כללית כשנבחרה.',
    privacyContactTitle: 'יצירת קשר',
    privacyContact: 'לשאלות על פרטיות אפשר לפנות דרך בית הספר או האתר.',
  },
  validation: {
    // used by in-app error boundaries only
    loadSection: 'לא הצלחנו לטעון את החלק הזה.',
    reload: 'רענון הדף',
  },
} as const;

export type He = typeof heRaw;

/** The raw Hebrew dictionary (source language, §22). */
export const heBase = heRaw;

export interface LanguageMeta {
  code: string;
  /** The language's own name in its own script. */
  name: string;
  dir: 'rtl' | 'ltr';
  reviewed: boolean;
}

export const LANGUAGES: LanguageMeta[] = [
  { code: 'he', name: 'עברית', dir: 'rtl', reviewed: true },
  { code: 'en', name: 'English', dir: 'ltr', reviewed: enReviewed },
  { code: 'ar', name: 'العربية', dir: 'rtl', reviewed: arReviewed },
  { code: 'ru', name: 'русский', dir: 'ltr', reviewed: ruReviewed },
  { code: 'fr', name: 'Français', dir: 'ltr', reviewed: frReviewed },
  { code: 'es', name: 'Español', dir: 'ltr', reviewed: esReviewed },
];

const TRANSLATIONS: Record<string, Record<string, unknown>> = {
  en: enStrings as Record<string, unknown>,
  ar: arStrings as Record<string, unknown>,
  ru: ruStrings as Record<string, unknown>,
  fr: frStrings as Record<string, unknown>,
  es: esStrings as Record<string, unknown>,
};

function initialLanguage(): string {
  try {
    const stored = getStoredLanguage();
    if (stored && (stored === 'he' || TRANSLATIONS[stored])) return stored;
  } catch {
    /* storage unavailable: default Hebrew */
  }
  return 'he';
}

let currentLanguage: string = initialLanguage();

export function getCurrentLanguageCode(): string {
  return currentLanguage;
}

export function getLanguageMeta(code: string): LanguageMeta {
  return LANGUAGES.find((lang) => lang.code === code) ?? LANGUAGES[0];
}

export function mergeTranslations<T extends Record<string, unknown>>(
  base: T,
  override: Record<string, unknown> | undefined,
): T {
  if (!override) return base;
  const merged: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [key, value] of Object.entries(override)) {
    const baseValue = merged[key];
    if (
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      baseValue !== null &&
      typeof baseValue === 'object' &&
      !Array.isArray(baseValue)
    ) {
      merged[key] = mergeTranslations(
        baseValue as Record<string, unknown>,
        value as Record<string, unknown>,
      );
    } else {
      merged[key] = value;
    }
  }
  return merged as T;
}

function activeStrings(): typeof heRaw {
  if (currentLanguage === 'he') return heRaw;
  return mergeTranslations(heRaw, TRANSLATIONS[currentLanguage]);
}

/** Apply the current language to the document (lang/dir/title/meta). */
export function applyDocumentLanguage(): void {
  if (typeof document === 'undefined') return;
  const meta = getLanguageMeta(currentLanguage);
  document.documentElement.lang = currentLanguage;
  document.documentElement.dir = meta.dir;
  try {
    const strings = activeStrings() as unknown as {
      brand: { name: string };
      home: { subtitle: string };
    };
    document.title = strings.brand.name;
    const description = document.querySelector('meta[name="description"]');
    description?.setAttribute('content', strings.home.subtitle);
  } catch {
    /* title/meta are best-effort */
  }
}

/** Switch the interface language immediately (no reload), and persist it. */
export function setInterfaceLanguage(code: string): void {
  if (!LANGUAGES.some((lang) => lang.code === code)) return;
  currentLanguage = code;
  setLanguageSetting(code);
  applyDocumentLanguage();
}

/**
 * Live interface strings: reads always resolve through the selected
 * language merged over Hebrew (missing keys fall back to Hebrew).
 */
export const he: typeof heRaw = new Proxy(heRaw, {
  get(_target, prop) {
    const merged = activeStrings() as unknown as Record<string, unknown>;
    return merged[prop as string];
  },
}) as typeof heRaw;

const tokenPattern = /\{(\w+)\}/g;

/** Replace {token} placeholders in a Hebrew template. */
export function format(template: string, vars: Record<string, string | number>): string {
  return template.replace(tokenPattern, (match, key: string) => {
    const value = vars[key];
    return value === undefined ? match : String(value);
  });
}
