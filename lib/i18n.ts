import { appDictionaries } from '@/lib/i18n-app'
import { errorDictionaries } from '@/lib/i18n-errors'
import { formDictionaries } from '@/lib/i18n-forms'

export type Lang = 'en' | 'ar' | 'fr'

export const LANG_STORAGE_KEY = 'mena-ai-lang'
export const LANG_COOKIE = 'mena-ai-lang'

export const LANGUAGES: { code: Lang; label: string; native: string; dir: 'ltr' | 'rtl' }[] = [
  { code: 'en', label: 'English', native: 'English', dir: 'ltr' },
  { code: 'ar', label: 'Arabic', native: 'العربية', dir: 'rtl' },
  { code: 'fr', label: 'French', native: 'Français', dir: 'ltr' },
]

export const dictionaries = {
  en: {
    'nav.features': 'Features',
    'nav.pricing': 'Pricing',
    'nav.customers': 'Customers',
    'nav.howItWorks': 'How it works',
    'nav.signin': 'Sign in',
    'nav.start': 'Start Free',
    'nav.dashboard': 'Dashboard',

    'hero.badge': 'Now supporting Khaleeji, Maghrebi & Egyptian dialects',
    'hero.title': 'Your AI-powered digital workforce for MENA businesses',
    'hero.subtitle':
      'Dialect-aware content, WhatsApp & Instagram automation, and zero-friction setup — built for small and medium businesses across the Middle East and North Africa.',
    'hero.ctaPrimary': 'Start Free',
    'hero.ctaSecondary': 'Watch Demo',
    'hero.note': 'No credit card required · 10 free AI posts every month',

    'trust.smes': 'SMEs onboarded',
    'trust.countries': 'MENA countries',
    'trust.languages': 'Languages supported',
    'trust.dialects': 'Arabic dialects',

    'problem.title': 'Three walls standing between MENA SMEs and growth',
    'problem.subtitle': 'Generic tools were not built for your market. MENA AI was.',
    'problem.ling.title': 'The Linguistic Wall',
    'problem.ling.desc':
      'Global AI tools flatten every Arabic dialect into stiff, formal text. Your customers speak Khaleeji, Maghrebi, and Egyptian — and they can tell the difference.',
    'problem.integ.title': 'The Integration Gap',
    'problem.integ.desc':
      'Juggling WhatsApp, Instagram, and Facebook in separate tabs wastes hours every day and lets warm leads slip through the cracks.',
    'problem.resource.title': 'The Resource Crunch',
    'problem.resource.desc':
      'Hiring a dedicated social media manager is out of reach for most SMEs. You need results without the headcount.',

    'features.title': 'Everything your business needs to grow online',
    'features.subtitle': 'One platform, purpose-built for the way MENA businesses actually work.',
    'features.f1.tag': 'Content Engine',
    'features.f1.title': 'AI Dialect-Aware Content Engine',
    'features.f1.desc':
      'Generate posts, captions, and replies in Egyptian, Khaleeji, or Maghrebi Arabic — plus French and English. Content that sounds like you, not a translation.',
    'features.f2.tag': 'Browser Extension',
    'features.f2.title': 'Smart Browser Extension',
    'features.f2.desc':
      'An "AI Reply" button injected directly into WhatsApp Web and Instagram DMs. Draft the perfect response in your dialect without leaving the chat.',
    'features.f3.tag': 'Visual Studio',
    'features.f3.title': 'Visual AI Studio',
    'features.f3.desc':
      'Generate on-brand visuals with correct Arabic typography and RTL text overlays. No more broken letters or backwards text.',
    'features.f4.tag': 'Growth Tools',
    'features.f4.title': 'WhatsApp Lead Magnet & Growth Tools',
    'features.f4.desc':
      'One-click WhatsApp link generator with analytics that show exactly which posts drive inquiries and revenue.',

    'how.title': 'Live in minutes, not months',
    'how.subtitle': 'Zero-friction onboarding designed for busy business owners.',
    'how.s1.title': 'Connect your channels',
    'how.s1.desc': 'Link WhatsApp, Instagram, and Facebook in a guided 3-step wizard.',
    'how.s2.title': 'AI generates localized content',
    'how.s2.desc': 'Pick a dialect and tone — MENA AI drafts posts and replies instantly.',
    'how.s3.title': 'Track growth in your dashboard',
    'how.s3.desc': 'Watch inquiries, engagement, and revenue climb from one clean view.',

    'pricing.title': 'Simple pricing that scales with you',
    'pricing.subtitle': 'Start free. Upgrade when you are ready to grow.',
    'pricing.month': '/month',
    'pricing.free.name': 'Free',
    'pricing.free.desc': 'For getting started',
    'pricing.growth.name': 'Growth',
    'pricing.growth.desc': 'For growing businesses',
    'pricing.growth.badge': 'Most Popular',
    'pricing.ent.name': 'Agency',
    'pricing.ent.desc': 'For multi-client teams',
    'pricing.cta.free': 'Start Free',
    'pricing.cta.growth': 'Start 14-day trial',
    'pricing.cta.ent': 'Contact Sales',

    'testimonials.title': 'Loved by businesses across the region',
    'testimonials.subtitle': 'From Cairo bakeries to Dubai boutiques.',

    'cta.title': 'Ready to put your marketing on autopilot?',
    'cta.subtitle': 'Join 500+ MENA businesses growing faster with dialect-aware AI.',
    'cta.button': 'Start Free Today',

    'footer.tagline': 'The AI-powered digital workforce for MENA businesses.',
    'footer.product': 'Product',
    'footer.company': 'Company',
    'footer.resources': 'Resources',
    'footer.rights': 'All rights reserved.',
    ...appDictionaries.en,
    ...errorDictionaries.en,
    ...formDictionaries.en,
  },
  ar: {
    'nav.features': 'المميزات',
    'nav.pricing': 'الأسعار',
    'nav.customers': 'العملاء',
    'nav.howItWorks': 'كيف يعمل',
    'nav.signin': 'تسجيل الدخول',
    'nav.start': 'ابدأ مجاناً',
    'nav.dashboard': 'لوحة التحكم',

    'hero.badge': 'ندعم الآن اللهجات الخليجية والمغاربية والمصرية',
    'hero.title': 'قوّتك الرقمية المدعومة بالذكاء الاصطناعي لأعمال منطقة الشرق الأوسط',
    'hero.subtitle':
      'محتوى يفهم لهجتك، وأتمتة للواتساب وإنستغرام، وإعداد بلا تعقيد — مصمم للشركات الصغيرة والمتوسطة في الشرق الأوسط وشمال أفريقيا.',
    'hero.ctaPrimary': 'ابدأ مجاناً',
    'hero.ctaSecondary': 'شاهد العرض',
    'hero.note': 'بدون بطاقة ائتمان · 10 منشورات مجانية بالذكاء الاصطناعي شهرياً',

    'trust.smes': 'شركة مسجّلة',
    'trust.countries': 'دولة عربية',
    'trust.languages': 'لغات مدعومة',
    'trust.dialects': 'لهجات عربية',

    'problem.title': 'ثلاثة حواجز تقف بين الشركات الصغيرة والنمو',
    'problem.subtitle': 'الأدوات العامة لم تُبنَ لسوقك. أما مينا AI فنعم.',
    'problem.ling.title': 'حاجز اللغة',
    'problem.ling.desc':
      'الأدوات العالمية تحوّل كل اللهجات العربية إلى نص رسمي جامد. عملاؤك يتحدثون الخليجية والمغاربية والمصرية — وهم يلاحظون الفرق.',
    'problem.integ.title': 'فجوة التكامل',
    'problem.integ.desc':
      'التنقل بين واتساب وإنستغرام وفيسبوك في نوافذ منفصلة يهدر ساعات يومياً ويُضيّع العملاء المحتملين.',
    'problem.resource.title': 'ضيق الموارد',
    'problem.resource.desc':
      'توظيف مختص بوسائل التواصل مكلف على معظم الشركات. أنت بحاجة إلى نتائج دون زيادة الموظفين.',

    'features.title': 'كل ما يحتاجه عملك للنمو عبر الإنترنت',
    'features.subtitle': 'منصة واحدة، مصممة لطريقة عمل شركات المنطقة فعلياً.',
    'features.f1.tag': 'محرك المحتوى',
    'features.f1.title': 'محرك محتوى يفهم اللهجات',
    'features.f1.desc':
      'أنشئ منشورات وتعليقات وردوداً باللهجة المصرية أو الخليجية أو المغاربية — بالإضافة إلى الفرنسية والإنجليزية.',
    'features.f2.tag': 'إضافة المتصفح',
    'features.f2.title': 'إضافة المتصفح الذكية',
    'features.f2.desc':
      'زر "رد بالذكاء الاصطناعي" مدمج مباشرة في واتساب ويب ورسائل إنستغرام. اكتب الرد المثالي بلهجتك دون مغادرة المحادثة.',
    'features.f3.tag': 'الاستوديو المرئي',
    'features.f3.title': 'استوديو الذكاء الاصطناعي المرئي',
    'features.f3.desc':
      'أنشئ تصاميم متوافقة مع علامتك التجارية بطباعة عربية صحيحة ونصوص من اليمين لليسار.',
    'features.f4.tag': 'أدوات النمو',
    'features.f4.title': 'أدوات جذب العملاء عبر واتساب',
    'features.f4.desc':
      'مولّد روابط واتساب بنقرة واحدة مع تحليلات توضح المنشورات التي تجلب الاستفسارات والإيرادات.',

    'how.title': 'ابدأ خلال دقائق، لا شهور',
    'how.subtitle': 'إعداد بلا تعقيد مصمم لأصحاب الأعمال المشغولين.',
    'how.s1.title': 'اربط قنواتك',
    'how.s1.desc': 'اربط واتساب وإنستغرام وفيسبوك عبر معالج من ثلاث خطوات.',
    'how.s2.title': 'الذكاء الاصطناعي ينشئ محتوى محلياً',
    'how.s2.desc': 'اختر اللهجة والأسلوب — ومينا AI يكتب المنشورات فوراً.',
    'how.s3.title': 'تابع النمو في لوحتك',
    'how.s3.desc': 'راقب الاستفسارات والتفاعل والإيرادات من مكان واحد.',

    'pricing.title': 'أسعار بسيطة تنمو معك',
    'pricing.subtitle': 'ابدأ مجاناً. طوّر عند استعدادك للنمو.',
    'pricing.month': '/شهرياً',
    'pricing.free.name': 'مجاني',
    'pricing.free.desc': 'للبداية',
    'pricing.growth.name': 'النمو',
    'pricing.growth.desc': 'للأعمال النامية',
    'pricing.growth.badge': 'الأكثر شيوعاً',
    'pricing.ent.name': 'الوكالات',
    'pricing.ent.desc': 'للفرق متعددة العملاء',
    'pricing.cta.free': 'ابدأ مجاناً',
    'pricing.cta.growth': 'ابدأ تجربة 14 يوماً',
    'pricing.cta.ent': 'تواصل مع المبيعات',

    'testimonials.title': 'محبوب من الشركات في كل المنطقة',
    'testimonials.subtitle': 'من مخابز القاهرة إلى بوتيكات دبي.',

    'cta.title': 'جاهز لجعل تسويقك يعمل تلقائياً؟',
    'cta.subtitle': 'انضم إلى أكثر من 500 شركة في المنطقة تنمو أسرع بالذكاء الاصطناعي.',
    'cta.button': 'ابدأ مجاناً اليوم',

    'footer.tagline': 'القوة الرقمية المدعومة بالذكاء الاصطناعي لأعمال المنطقة.',
    'footer.product': 'المنتج',
    'footer.company': 'الشركة',
    'footer.resources': 'الموارد',
    'footer.rights': 'جميع الحقوق محفوظة.',
    ...appDictionaries.ar,
    ...errorDictionaries.ar,
    ...formDictionaries.ar,
  },
  fr: {
    'nav.features': 'Fonctionnalités',
    'nav.pricing': 'Tarifs',
    'nav.customers': 'Clients',
    'nav.howItWorks': 'Comment ça marche',
    'nav.signin': 'Se connecter',
    'nav.start': 'Commencer',
    'nav.dashboard': 'Tableau de bord',

    'hero.badge': 'Désormais compatible avec les dialectes du Golfe, du Maghreb et égyptien',
    'hero.title': 'Votre main-d’œuvre numérique alimentée par l’IA pour les entreprises MENA',
    'hero.subtitle':
      'Contenu adapté au dialecte, automatisation WhatsApp et Instagram, et une configuration sans friction — conçu pour les PME du Moyen-Orient et d’Afrique du Nord.',
    'hero.ctaPrimary': 'Commencer',
    'hero.ctaSecondary': 'Voir la démo',
    'hero.note': 'Sans carte bancaire · 10 publications IA gratuites par mois',

    'trust.smes': 'PME intégrées',
    'trust.countries': 'pays MENA',
    'trust.languages': 'langues prises en charge',
    'trust.dialects': 'dialectes arabes',

    'problem.title': 'Trois murs entre les PME MENA et la croissance',
    'problem.subtitle': 'Les outils génériques n’ont pas été conçus pour votre marché. MENA AI si.',
    'problem.ling.title': 'Le mur linguistique',
    'problem.ling.desc':
      'Les outils IA mondiaux réduisent chaque dialecte arabe à un texte formel et rigide. Vos clients parlent le dialecte du Golfe, maghrébin et égyptien — et ils font la différence.',
    'problem.integ.title': 'Le fossé d’intégration',
    'problem.integ.desc':
      'Jongler entre WhatsApp, Instagram et Facebook dans des onglets séparés fait perdre des heures chaque jour.',
    'problem.resource.title': 'Le manque de ressources',
    'problem.resource.desc':
      'Recruter un community manager dédié est hors de portée pour la plupart des PME. Vous avez besoin de résultats sans embaucher.',

    'features.title': 'Tout ce dont votre entreprise a besoin pour grandir en ligne',
    'features.subtitle': 'Une plateforme, conçue pour la façon dont les entreprises MENA travaillent vraiment.',
    'features.f1.tag': 'Moteur de contenu',
    'features.f1.title': 'Moteur de contenu adapté au dialecte',
    'features.f1.desc':
      'Générez des publications, légendes et réponses en arabe égyptien, du Golfe ou maghrébin — ainsi qu’en français et en anglais.',
    'features.f2.tag': 'Extension navigateur',
    'features.f2.title': 'Extension de navigateur intelligente',
    'features.f2.desc':
      'Un bouton « Réponse IA » injecté directement dans WhatsApp Web et les DM Instagram. Rédigez la réponse parfaite dans votre dialecte.',
    'features.f3.tag': 'Studio visuel',
    'features.f3.title': 'Studio visuel IA',
    'features.f3.desc':
      'Générez des visuels de marque avec une typographie arabe correcte et des superpositions de texte RTL.',
    'features.f4.tag': 'Outils de croissance',
    'features.f4.title': 'Aimant à prospects WhatsApp',
    'features.f4.desc':
      'Générateur de liens WhatsApp en un clic avec des analyses montrant quelles publications génèrent des demandes.',

    'how.title': 'Opérationnel en minutes, pas en mois',
    'how.subtitle': 'Une intégration sans friction pensée pour les chefs d’entreprise occupés.',
    'how.s1.title': 'Connectez vos canaux',
    'how.s1.desc': 'Reliez WhatsApp, Instagram et Facebook via un assistant en 3 étapes.',
    'how.s2.title': 'L’IA génère du contenu localisé',
    'how.s2.desc': 'Choisissez un dialecte et un ton — MENA AI rédige instantanément.',
    'how.s3.title': 'Suivez la croissance sur votre tableau de bord',
    'how.s3.desc': 'Suivez demandes, engagement et revenus depuis une seule vue.',

    'pricing.title': 'Une tarification simple qui évolue avec vous',
    'pricing.subtitle': 'Commencez gratuitement. Évoluez quand vous êtes prêt.',
    'pricing.month': '/mois',
    'pricing.free.name': 'Gratuit',
    'pricing.free.desc': 'Pour démarrer',
    'pricing.growth.name': 'Croissance',
    'pricing.growth.desc': 'Pour les entreprises en croissance',
    'pricing.growth.badge': 'Le plus populaire',
    'pricing.ent.name': 'Agence',
    'pricing.ent.desc': 'Pour les équipes multi-clients',
    'pricing.cta.free': 'Commencer',
    'pricing.cta.growth': 'Essai de 14 jours',
    'pricing.cta.ent': 'Contacter les ventes',

    'testimonials.title': 'Adoré par les entreprises de toute la région',
    'testimonials.subtitle': 'Des boulangeries du Caire aux boutiques de Dubaï.',

    'cta.title': 'Prêt à mettre votre marketing en pilote automatique ?',
    'cta.subtitle': 'Rejoignez plus de 500 entreprises MENA qui grandissent plus vite grâce à l’IA.',
    'cta.button': 'Commencer gratuitement',

    'footer.tagline': 'La main-d’œuvre numérique alimentée par l’IA pour les entreprises MENA.',
    'footer.product': 'Produit',
    'footer.company': 'Entreprise',
    'footer.resources': 'Ressources',
    'footer.rights': 'Tous droits réservés.',
    ...appDictionaries.fr,
    ...errorDictionaries.fr,
    ...formDictionaries.fr,
  },
} as const

export type TranslationKey = keyof (typeof dictionaries)['en']
