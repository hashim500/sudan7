import type { Category, SiteSettings, VideoItem } from '../types.ts';

export const INITIAL_SETTINGS: SiteSettings = {
  siteName: 'سودان تيوب',
  tagline: 'واجهة المحتوى السوداني المفيد والترفيهي',
  heroTitle: 'اكتشف روعة التراث والإبداع السوداني',
  heroSubtitle:
    'منصة رقمية سودانية تجمع أفضل الوثائقيات الثقافية، البرامج التعليمية، والمنوعات الهادفة في تجربة مشاهدة عصرية.',
  aboutText:
    'سودان تيوب هي منصة إلكترونية سودانية متكاملة تهدف إلى إبراز المحتوى السوداني الأصيل والمفيد، ودعم المعرفة والثقافة والترفيه الهادف في بيئة رقمية آمنة وسريعة.',
  copyrightText: '© 2026 سودان تيوب — جميع الحقوق محفوظة.',
  privacyPolicy:
    'نحن في منصة سودان تيوب نحترم خصوصية زوارنا الكرام. لا نقوم بجمع أي بيانات شخصية حساسة دون موافقتك. البيانات التي ترسلها عبر نموذج التواصل تُستخدم حصرياً للرد على استفساراتك وتحسين جودة المحتوى.',
  termsOfUse:
    'جميع الفيديوهات المعروضة في المنصة تخضع للمراجعة والاختيار من قبل إدارة المنصة لضمان الجودة والفائدة. يُمنع إعادة استخدام الهوية البصرية للمنصة دون إذن مسبق.',
  tickerEnabled: true,
  tickerText:
    'مرحباً بكم في منصة سودان تيوب — شاهدوا أحدث الوثائقيات وكل الفيديوهات السودانية المختارة بعناية ومباشرة داخل المنصة دون مغادرتها.',
  celebrationEnabled: false,
  celebrationOccasion: 'national',
  celebrationTitle: 'كل عام والسودان وأهله بخير وأمان',
  celebrationSubtitle:
    'تغطيات وبرامج خاصة بالمناسبات الوطنية والدينية على منصة سودان تيوب.',
  heroSliderMode: 'auto',
  heroSliderIds: [],
  flagCornerEnabled: true,
};

export const INITIAL_CATEGORIES: Category[] = [
  { id: 'cat-edu', name: 'التعليمي والثقافي', order: 1 },
  { id: 'cat-ent', name: 'الترفيه والمنوعات', order: 2 },
  { id: 'cat-fam', name: 'المجتمع والأسرة', order: 3 },
  { id: 'cat-news', name: 'الأخبار والمواضيع العامة', order: 4 },
];

export const INITIAL_VIDEOS: VideoItem[] = [
  {
    id: 'vid-kush-1',
    youtubeId: 'aqz-KE-bpKQ',
    youtubeUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    title: 'حضارة كوش وأهرامات مروي — تاريخ ملوك النوبة العظماء',
    description:
      'وثائقي شيق يستعرض أسرار مملكة كوش القديمة في السودان، وأهرامات البجراوية في مروي، والإرث الحضاري والمعماري الذي تركه ملوك النوبة على ضفاف النيل.',
    categoryId: 'cat-edu',
    keywords: 'السودان, حضارة كوش, مروي, أهرامات السودان, تاريخ النوبة, وثائقي',
    featured: true,
    visible: true,
    order: 1,
    views: 48200,
    publishedAt: '2026-11-15T10:00:00Z',
    customThumbnail: '',
  },
  {
    id: 'vid-nile-2',
    youtubeId: 'LXb3EKWsInQ',
    youtubeUrl: 'https://www.youtube.com/watch?v=LXb3EKWsInQ',
    title: 'مقرن النيلين في الخرطوم — حيث يلتقي النيل الأزرق بالنيل الأبيض',
    description:
      'جولة بصرية ساحرة توثق ظاهرة التقاء النيل الأزرق القادم من الهضبة الإثيوبية بالنيل الأبيض القادم من البحيرات الاستوائية في قلب العاصمة السودانية.',
    categoryId: 'cat-edu',
    keywords: 'مقرن النيلين, الخرطوم, نهر النيل, جغرافيا السودان, طبيعة',
    featured: true,
    visible: true,
    order: 2,
    views: 35900,
    publishedAt: '2026-11-20T14:30:00Z',
    customThumbnail: '',
  },
  {
    id: 'vid-music-3',
    youtubeId: 'ScMzIvxBSi4',
    youtubeUrl: 'https://www.youtube.com/watch?v=ScMzIvxBSi4',
    title: 'روائع الإيقاعات والمقامات الخماسية في التراث السوداني',
    description:
      'استكشاف جماليات السلم الخماسي السوداني وتنوع الإيقاعات الموسيقية من شرق السودان وغربه إلى الشمال والوسط، وكيف شكلت هوية فنية فريدة.',
    categoryId: 'cat-ent',
    keywords: 'موسيقى سودانية, السلم الخماسي, تراث سوداني, فنون, منوعات',
    featured: true,
    visible: true,
    order: 3,
    views: 29400,
    publishedAt: '2026-11-25T18:00:00Z',
    customThumbnail: '',
  },
  {
    id: 'vid-coffee-4',
    youtubeId: 'M7lc1UVf-VE',
    youtubeUrl: 'https://www.youtube.com/watch?v=M7lc1UVf-VE',
    title: 'الجبنة السودانية — طقوس الضيافة والكرم في البيت السوداني',
    description:
      'تقرير ثقافي واجتماعي يسلط الضوء على تقاليد إعداد وتقديم القهوة السودانية (الجبنة) ودورها في تعزيز الروابط الأسرية والاجتماعية.',
    categoryId: 'cat-fam',
    keywords: 'الجبنة السودانية, كرم الضيافة, المجتمع السوداني, عادات وتقاليد',
    featured: false,
    visible: true,
    order: 4,
    views: 19850,
    publishedAt: '2026-11-28T09:15:00Z',
    customThumbnail: '',
  },
  {
    id: 'vid-tech-5',
    youtubeId: 'jNQXAC9IVRw',
    youtubeUrl: 'https://www.youtube.com/watch?v=jNQXAC9IVRw',
    title: 'الشباب السوداني وريادة الأعمال الرقمية — قصص نجاح ملهمة',
    description:
      'نماذج مشرقة لمبرمجين ورواد أعمال سودانيين استطاعوا بناء مشاريع تقنية ناجحة تخدم المجتمع وتنافس إقليمياً وعالمياً.',
    categoryId: 'cat-news',
    keywords: 'ريادة الأعمال, الشباب السوداني, تقنية, قصص نجاح, أخبار',
    featured: false,
    visible: true,
    order: 5,
    views: 14600,
    publishedAt: '2026-12-02T16:45:00Z',
    customThumbnail: '',
  },
  {
    id: 'vid-redsea-6',
    youtubeId: 'dQw4w9WgXcQ',
    youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    title: 'كنوز البحر الأحمر وسواكن — جمال الشعب المرجانية والتاريخ العريق',
    description:
      'رحلة استكشافية إلى ساحل البحر الأحمر في بورتسودان وجزيرة سواكن التاريخية، مع مشاهد خلابة للحياة البحرية النادرة.',
    categoryId: 'cat-ent',
    keywords: 'بورتسودان, سواكن, البحر الأحمر, سياحة في السودان, طبيعة',
    featured: true,
    visible: true,
    order: 6,
    views: 41200,
    publishedAt: '2026-12-05T12:00:00Z',
    customThumbnail: '',
  },
];
