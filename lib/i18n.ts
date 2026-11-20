import { appDictionaries } from '@/lib/i18n-app'
import { errorDictionaries } from '@/lib/i18n-errors'
import { formDictionaries } from '@/lib/i18n-forms'
import { marketingReviewDictionaries } from '@/lib/i18n-marketing-review'

export type Lang = 'en' | 'ar' | 'fr'

export const LANG_STORAGE_KEY = 'mena-ai-lang'
export const LANG_COOKIE = 'mena-ai-lang'

export const LANGUAGES: { code: Lang; label: string; native: string; dir: 'ltr' | 'rtl' }[] = [
  { code: 'en', label: 'English', native: 'English', dir: 'ltr' },
  { code: 'ar', label: 'Arabic', native: 'العربية', dir: 'rtl' },
  { code: 'fr', label: 'French', native: 'Français', dir: 'ltr' },
]

export const dictionaries = {
  en: Object.assign({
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
      'Dialect-aware content tools, a guided business profile, and AI-assisted replies — built for small businesses across the Middle East and North Africa.',
    'hero.ctaPrimary': 'Start Free',
    'hero.ctaSecondary': 'Watch Demo',
    'hero.note': 'No credit card required · 10 free AI posts every month',

    'mockup.contact': 'Nadia — Customer',
    'mockup.status': 'online',
    'mockup.incoming': 'Hello! Is this cake available today? How much is it?',
    'mockup.badge': 'AI Reply · Egyptian',
    'mockup.suggested': 'Suggested',
    'mockup.reply': 'Welcome! Yes, the chocolate cake is available today for 250 EGP with free delivery over 500. Shall I reserve one for you? 🎂',
    'mockup.insertReply': 'Insert reply',
    'mockup.rephrase': 'Rephrase',
    'mockup.placeholder': 'Type a message…',
    'mockup.extensionActive': 'Extension helper active',

    'demo.modalTitle': 'Interactive Workflow Demo',
    'demo.modalSubtitle': 'See how MENA AI drafts product-aware replies grounded in verified business facts.',
    'demo.scenarioLabel': 'Select business scenario:',
    'demo.scenario1.name': 'Cairo Bakery (Egyptian)',
    'demo.scenario1.inquiry': 'Salam! Do you have the pistachio cheesecake ready today and how much is delivery to Maadi?',
    'demo.scenario1.reply': 'وعليكم السلام يا فندم! تشيز كيك الفستق طازة وجاهزة النهاردة بـ 320 جنيه، والتوصيل للمعادي 35 جنيه ويوصلك في خلال ساعتين. تحبي نأكد الأوردر؟ 🍰',
    'demo.scenario1.facts': 'Pistachio Cheesecake (320 EGP, In Stock) · Delivery to Maadi (35 EGP)',
    'demo.scenario2.name': 'Dubai Abaya Boutique (Khaleeji)',
    'demo.scenario2.inquiry': 'Marhaba! Is the silk embroidered abaya in size 54 available and can I pay on delivery?',
    'demo.scenario2.reply': 'مرحبتين اختي! عباية الحرير متوفرة بمقاس 54 بسعر 480 درهم، ونعم الدفع عند الاستلام متاح في كل الإمارات مع توصيل مجاني. حياج الله نجهز لج الطلب؟ ✨',
    'demo.scenario2.facts': 'Silk Abaya Size 54 (480 AED, In Stock) · Cash on Delivery available · Free UAE Shipping',
    'demo.scenario3.name': 'Casablanca Cosmetics (French / Darija)',
    'demo.scenario3.inquiry': 'Bonjour, est-ce que le sérum à l’argan pur est disponible et quel est le délai de livraison ?',
    'demo.scenario3.reply': 'Bonjour ! Oui, notre sérum d’argan pur bio est disponible à 190 MAD. La livraison sur Casablanca se fait en 24h ouvrées (25 MAD ou gratuite dès 300 MAD). Souhaitez-vous commander ? 🌿',
    'demo.scenario3.facts': 'Pure Argan Serum (190 MAD, In Stock) · Casablanca delivery 24h (25 MAD, free >300 MAD)',
    'demo.verifiedBadge': 'Verified against product catalog',
    'demo.copy': 'Copy reply',
    'demo.copied': 'Copied!',
    'demo.ctaPrompt': 'Ready to test this with your own business catalog?',
    'demo.ctaButton': 'Start Free Workspace',

    'trust.smes': 'SMEs onboarded',
    'trust.countries': 'MENA countries',
    'trust.languages': 'Languages supported',
    'trust.dialects': 'Arabic dialects',
    'trust.rtlSupport': 'Native RTL support',
    'trust.freeValue': 'Free',
    'trust.freeStart': 'Tier to get started',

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
      'A browser extension adds an AI Reply helper on WhatsApp Web (manual copy/paste workflow). Draft responses in your dialect without switching tools.',
    'features.f3.tag': 'Visual Studio',
    'features.f3.title': 'Visual AI Studio',
    'features.f3.desc':
      'Generate on-brand visuals with correct Arabic typography and RTL text overlays. No more broken letters or backwards text.',
    'features.f4.tag': 'Growth Tools',
    'features.f4.title': 'WhatsApp Lead Magnet & Growth Tools',
    'features.f4.desc':
      'Plan content in the dashboard calendar and keep product info ready for AI-assisted replies. Channel analytics are on the roadmap.',

    'how.title': 'Live in minutes, not months',
    'how.subtitle': 'Zero-friction onboarding designed for busy business owners.',
    'how.s1.title': 'Connect your channels',
    'how.s1.desc': 'Complete your business profile and optional product sheet in a guided wizard.',
    'how.s2.title': 'AI generates localized content',
    'how.s2.desc': 'Pick a dialect and tone — MENA AI drafts posts and reply suggestions from your profile.',
    'how.s3.title': 'Review and schedule in your dashboard',
    'how.s3.desc': 'Save drafts, log customer conversations, and plan posts in the content calendar.',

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

    'testimonials.title': 'Example workflows',
    'testimonials.subtitle':
      'Illustrative scenarios showing how MENA AI fits common seller workflows — not verified customer results.',
    'testimonials.example1.quote':
      'A home bakery could draft Egyptian-dialect WhatsApp replies and Instagram captions from one business profile.',
    'testimonials.example1.role': 'Example: home bakery',
    'testimonials.example1.location': 'Cairo, Egypt',
    'testimonials.example2.quote':
      'A boutique seller could use the browser extension to draft Khaleeji replies, then copy them into WhatsApp Web.',
    'testimonials.example2.role': 'Example: Instagram boutique',
    'testimonials.example2.location': 'Dubai, UAE',
    'testimonials.example3.quote':
      'A Maghreb-based shop could generate French and Arabic posts with RTL-friendly visuals from the same dashboard.',
    'testimonials.example3.role': 'Example: multi-language retailer',
    'testimonials.example3.location': 'Casablanca, Morocco',

    'cta.title': 'Ready to put your marketing on autopilot?',
    'cta.subtitle': 'Start with a free account and see how dialect-aware AI fits your business workflow.',
    'cta.button': 'Start Free Today',

    'footer.tagline': 'The AI-powered digital workforce for MENA businesses.',
    'footer.product': 'Product',
    'footer.company': 'Company',
    'footer.resources': 'Resources',
    'footer.rights': 'All rights reserved.',
    ...appDictionaries.en,
    ...errorDictionaries.en,
    ...formDictionaries.en,
  }, marketingReviewDictionaries.en),
  ar: Object.assign({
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
      'أدوات محتوى تفهم لهجتك، وملف نشاط موجّه، وردود بمساعدة الذكاء الاصطناعي — للشركات الصغيرة في الشرق الأوسط وشمال أفريقيا.',
    'hero.ctaPrimary': 'ابدأ مجاناً',
    'hero.ctaSecondary': 'شاهد العرض',
    'hero.note': 'بدون بطاقة ائتمان · 10 منشورات مجانية بالذكاء الاصطناعي شهرياً',

    'mockup.contact': 'نادية — عميلة',
    'mockup.status': 'متصل الآن',
    'mockup.incoming': 'السلام عليكم، عندكم الكيكة دي متوفرة النهاردة؟ وكام سعرها؟',
    'mockup.badge': 'رد ذكي · مصري',
    'mockup.suggested': 'مقترح',
    'mockup.reply': 'وعليكم السلام يا فندم! أيوه كيكة الشوكولاتة متوفرة النهاردة بـ 250 جنيه والتوصيل مجاني للطلبات فوق 500. تحبي أحجزلك واحدة؟ 🎂',
    'mockup.insertReply': 'إدراج الرد',
    'mockup.rephrase': 'إعادة صياغة',
    'mockup.placeholder': 'اكتب رسالة…',
    'mockup.extensionActive': 'مساعد الإضافة نشط',

    'demo.modalTitle': 'تجربة تفاعلية لطريقة العمل',
    'demo.modalSubtitle': 'شاهد كيف يقوم MENA AI بصياغة ردود ذكية معتمدة على معلومات منتجاتك الحقيقية.',
    'demo.scenarioLabel': 'اختر نموذج النشاط التجاري:',
    'demo.scenario1.name': 'مخبز بالقاهرة (لهجة مصرية)',
    'demo.scenario1.inquiry': 'سلام عليكم! هل تشيز كيك الفستق جاهزة النهاردة وتوصيل المعادي بكام؟',
    'demo.scenario1.reply': 'وعليكم السلام يا فندم! تشيز كيك الفستق طازة وجاهزة النهاردة بـ 320 جنيه، والتوصيل للمعادي 35 جنيه ويوصلك في خلال ساعتين. تحبي نأكد الأوردر؟ 🍰',
    'demo.scenario1.facts': 'تشيز كيك فستق (320 ج.م، متوفر) · توصيل المعادي (35 ج.م)',
    'demo.scenario2.name': 'متجر عبايات بدبي (لهجة خليجية)',
    'demo.scenario2.inquiry': 'مرحبا! عباية الحرير مقاس 54 متوفرة وهل متاح دفع عند الاستلام؟',
    'demo.scenario2.reply': 'مرحبتين اختي! عباية الحرير متوفرة بمقاس 54 بسعر 480 درهم، ونعم الدفع عند الاستلام متاح في كل الإمارات مع توصيل مجاني. حياج الله نجهز لج الطلب؟ ✨',
    'demo.scenario2.facts': 'عباية حرير مقاس 54 (480 د.إ، متوفر) · دفع عند الاستلام · شحن مجاني',
    'demo.scenario3.name': 'مستحضرات تجميل بالدار البيضاء (فرنسية / مغربية)',
    'demo.scenario3.inquiry': 'Bonjour, est-ce que le sérum à l’argan pur est disponible et quel est le délai de livraison ?',
    'demo.scenario3.reply': 'Bonjour ! Oui, notre sérum d’argan pur bio est disponible à 190 MAD. La livraison sur Casablanca se fait en 24h ouvrées (25 MAD ou gratuite dès 300 MAD). Souhaitez-vous commander ? 🌿',
    'demo.scenario3.facts': 'سيروم أركان نقي (190 د.م، متوفر) · توصيل الدار البيضاء 24 ساعة',
    'demo.verifiedBadge': 'مطابق لبيانات الكتالوج المؤكدة',
    'demo.copy': 'نسخ الرد',
    'demo.copied': 'تم النسخ!',
    'demo.ctaPrompt': 'هل تريد تجربة هذا مع كتالوج منتجاتك الخاصة؟',
    'demo.ctaButton': 'ابدأ مساحة عمل مجانية',

    'trust.smes': 'شركة مسجّلة',
    'trust.countries': 'دولة عربية',
    'trust.languages': 'لغات مدعومة',
    'trust.dialects': 'لهجات عربية',
    'trust.rtlSupport': 'دعم RTL أصلي',
    'trust.freeValue': 'مجاني',
    'trust.freeStart': 'ابدأ بدون تكلفة',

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
      'إضافة متصفح تضيف مساعد ردود على واتساب ويب (نسخ ولصق يدوي). صِغ ردوداً بلهجتك دون تبديل الأدوات.',
    'features.f3.tag': 'الاستوديو المرئي',
    'features.f3.title': 'استوديو الذكاء الاصطناعي المرئي',
    'features.f3.desc':
      'أنشئ تصاميم متوافقة مع علامتك التجارية بطباعة عربية صحيحة ونصوص من اليمين لليسار.',
    'features.f4.tag': 'أدوات النمو',
    'features.f4.title': 'أدوات جذب العملاء عبر واتساب',
    'features.f4.desc':
      'خطّط للمحتوى في التقويم واحتفظ بمعلومات المنتجات للردود بمساعدة الذكاء الاصطناعي. تحليلات القنوات على خارطة الطريق.',

    'how.title': 'ابدأ خلال دقائق، لا شهور',
    'how.subtitle': 'إعداد بلا تعقيد مصمم لأصحاب الأعمال المشغولين.',
    'how.s1.title': 'اربط قنواتك',
    'how.s1.desc': 'أكمل ملف نشاطك التجاري وورقة المنتجات الاختيارية في معالج موجّه.',
    'how.s2.title': 'الذكاء الاصطناعي ينشئ محتوى محلياً',
    'how.s2.desc': 'اختر اللهجة والأسلوب — MENA AI يصوغ منشورات واقتراحات رد من ملفك.',
    'how.s3.title': 'راجع وجدول من لوحتك',
    'how.s3.desc': 'احفظ المسودات، سجّل محادثات العملاء، وخطّط للمنشورات في التقويم.',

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

    'testimonials.title': 'أمثلة على سير العمل',
    'testimonials.subtitle':
      'سيناريوهات توضيحية لكيفية استخدام MENA AI — وليست نتائج عملاء موثّقة.',
    'testimonials.example1.quote':
      'مخبز منزلي يمكنه صياغة ردود واتساب ومنشورات إنستغرام بلهجة مصرية من ملف نشاط واحد.',
    'testimonials.example1.role': 'مثال: مخبز منزلي',
    'testimonials.example1.location': 'القاهرة، مصر',
    'testimonials.example2.quote':
      'بائع بوتيك يمكنه استخدام إضافة المتصفح لصياغة ردود خليجية ثم نسخها إلى واتساب ويب.',
    'testimonials.example2.role': 'مثال: بوتيك على إنستغرام',
    'testimonials.example2.location': 'دبي، الإمارات',
    'testimonials.example3.quote':
      'متجر في المغرب العربي يمكنه إنشاء منشورات بالفرنسية والعربية مع مرئيات متوافقة مع RTL.',
    'testimonials.example3.role': 'مثال: متجر متعدد اللغات',
    'testimonials.example3.location': 'الدار البيضاء، المغرب',

    'cta.title': 'جاهز لتجربة MENA AI؟',
    'cta.subtitle': 'ابدأ مجاناً وجرّب كيف يناسبك الذكاء الاصطناعي الذي يفهم لهجتك.',
    'cta.button': 'ابدأ مجاناً اليوم',

    'footer.tagline': 'القوة الرقمية المدعومة بالذكاء الاصطناعي لأعمال المنطقة.',
    'footer.product': 'المنتج',
    'footer.company': 'الشركة',
    'footer.resources': 'الموارد',
    'footer.rights': 'جميع الحقوق محفوظة.',
    ...appDictionaries.ar,
    ...errorDictionaries.ar,
    ...formDictionaries.ar,
  }, marketingReviewDictionaries.ar),
  fr: Object.assign({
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
      'Outils de contenu qui comprennent votre dialecte, un profil entreprise guidé et des réponses assistées par l’IA — pour les PME MENA.',
    'hero.ctaPrimary': 'Commencer',
    'hero.ctaSecondary': 'Voir la démo',
    'hero.note': 'Sans carte bancaire · 10 publications IA gratuites par mois',

    'mockup.contact': 'Nadia — Cliente',
    'mockup.status': 'en ligne',
    'mockup.incoming': 'Bonjour ! Ce gâteau est-il disponible aujourd’hui et quel est son prix ?',
    'mockup.badge': 'Réponse IA · Égyptien',
    'mockup.suggested': 'Suggéré',
    'mockup.reply': 'Bonjour ! Oui, le gâteau au chocolat est disponible aujourd’hui à 250 EGP, livraison gratuite dès 500. Voulez-vous que je vous en réserve un ? 🎂',
    'mockup.insertReply': 'Insérer la réponse',
    'mockup.rephrase': 'Reformuler',
    'mockup.placeholder': 'Écrivez un message…',
    'mockup.extensionActive': 'Assistant d’extension actif',

    'demo.modalTitle': 'Démonstration interactive du workflow',
    'demo.modalSubtitle': 'Découvrez comment MENA AI rédige des réponses fondées sur les données réelles de vos produits.',
    'demo.scenarioLabel': 'Sélectionnez un scénario d’entreprise :',
    'demo.scenario1.name': 'Pâtisserie au Caire (Égyptien)',
    'demo.scenario1.inquiry': 'Salam ! Avez-vous le cheesecake pistache aujourd’hui et combien coûte la livraison à Maadi ?',
    'demo.scenario1.reply': 'وعليكم السلام يا فندم! تشيز كيك الفستق طازة وجاهزة النهاردة بـ 320 جنيه، والتوصيل للمعادي 35 جنيه ويوصلك في خلال ساعتين. تحبي نأكد الأوردر؟ 🍰',
    'demo.scenario1.facts': 'Cheesecake pistache (320 EGP, en stock) · Livraison Maadi (35 EGP)',
    'demo.scenario2.name': 'Boutique d’abayas à Dubaï (Khaleeji)',
    'demo.scenario2.inquiry': 'Marhaba ! L’abaya en soie taille 54 est-elle disponible et puis-je payer à la livraison ?',
    'demo.scenario2.reply': 'مرحبتين اختي! عباية الحرير متوفرة بمقاس 54 بسعر 480 درهم، ونعم الدفع عند الاستلام متاح في كل الإمارات مع توصيل مجاني. حياج الله نجهز لج الطلب؟ ✨',
    'demo.scenario2.facts': 'Abaya soie taille 54 (480 AED, en stock) · Paiement à la livraison · Envoi gratuit',
    'demo.scenario3.name': 'Cosmétiques à Casablanca (Français / Darija)',
    'demo.scenario3.inquiry': 'Bonjour, est-ce que le sérum à l’argan pur est disponible et quel est le délai de livraison ?',
    'demo.scenario3.reply': 'Bonjour ! Oui, notre sérum d’argan pur bio est disponible à 190 MAD. La livraison sur Casablanca se fait en 24h ouvrées (25 MAD ou gratuite dès 300 MAD). Souhaitez-vous commander ? 🌿',
    'demo.scenario3.facts': 'Sérum argan pur (190 MAD, en stock) · Livraison Casablanca 24h (25 MAD, gratuit >300 MAD)',
    'demo.verifiedBadge': 'Vérifié par rapport au catalogue produit',
    'demo.copy': 'Copier la réponse',
    'demo.copied': 'Copié !',
    'demo.ctaPrompt': 'Prêt à tester avec votre propre catalogue ?',
    'demo.ctaButton': 'Créer votre espace gratuit',

    'trust.smes': 'PME intégrées',
    'trust.countries': 'pays MENA',
    'trust.languages': 'langues prises en charge',
    'trust.dialects': 'dialectes arabes',
    'trust.rtlSupport': 'Prise en charge RTL native',
    'trust.freeValue': 'Gratuit',
    'trust.freeStart': 'Offre pour démarrer',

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
      'Extension navigateur qui ajoute un assistant de réponses sur WhatsApp Web (copier-coller manuel). Rédigez dans votre dialecte sans changer d’outil.',
    'features.f3.tag': 'Studio visuel',
    'features.f3.title': 'Studio visuel IA',
    'features.f3.desc':
      'Générez des visuels de marque avec une typographie arabe correcte et des superpositions de texte RTL.',
    'features.f4.tag': 'Outils de croissance',
    'features.f4.title': 'Aimant à prospects WhatsApp',
    'features.f4.desc':
      'Planifiez le contenu dans le calendrier et gardez vos produits prêts pour les réponses IA. Analyses des canaux à venir.',

    'how.title': 'Opérationnel en minutes, pas en mois',
    'how.subtitle': 'Une intégration sans friction pensée pour les chefs d’entreprise occupés.',
    'how.s1.title': 'Configurez votre profil',
    'how.s1.desc': 'Complétez votre profil entreprise et votre catalogue produits optionnel.',
    'how.s2.title': 'L’IA génère du contenu localisé',
    'how.s2.desc': 'Choisissez un dialecte et un ton — MENA AI rédige à partir de votre profil.',
    'how.s3.title': 'Relisez et planifiez dans le tableau de bord',
    'how.s3.desc': 'Enregistrez des brouillons, des conversations clients et planifiez vos publications.',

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

    'testimonials.title': 'Exemples de workflows',
    'testimonials.subtitle':
      'Scénarios illustratifs — pas des résultats clients vérifiés.',
    'testimonials.example1.quote':
      'Une boulangerie pourrait rédiger des réponses WhatsApp et légendes Instagram en dialecte égyptien depuis un seul profil.',
    'testimonials.example1.role': 'Exemple : boulangerie artisanale',
    'testimonials.example1.location': 'Le Caire, Égypte',
    'testimonials.example2.quote':
      'Une boutique pourrait utiliser l’extension pour rédiger des réponses khaleeji, puis les copier dans WhatsApp Web.',
    'testimonials.example2.role': 'Exemple : boutique Instagram',
    'testimonials.example2.location': 'Dubaï, ÉAU',
    'testimonials.example3.quote':
      'Un commerce maghrébin pourrait générer des posts en français et arabe avec des visuels RTL.',
    'testimonials.example3.role': 'Exemple : commerce multilingue',
    'testimonials.example3.location': 'Casablanca, Maroc',

    'cta.title': 'Prêt à essayer MENA AI ?',
    'cta.subtitle': 'Commencez gratuitement et voyez si l’IA dialectale convient à votre activité.',
    'cta.button': 'Commencer gratuitement',

    'footer.tagline': 'La main-d’œuvre numérique alimentée par l’IA pour les entreprises MENA.',
    'footer.product': 'Produit',
    'footer.company': 'Entreprise',
    'footer.resources': 'Ressources',
    'footer.rights': 'Tous droits réservés.',
    ...appDictionaries.fr,
    ...errorDictionaries.fr,
    ...formDictionaries.fr,
  }, marketingReviewDictionaries.fr),
} as const

export type TranslationKey = keyof (typeof dictionaries)['en']
