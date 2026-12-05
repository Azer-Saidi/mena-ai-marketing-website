/** API error and warning message keys (merged into lib/i18n.ts). */
export const errorDictionaries = {
  en: {
    'api.error.authRequired': 'You must sign in first.',
    'api.error.topicRequired': 'Topic is required.',
    'api.error.customerMessageRequired': 'Customer message is required.',
    'api.error.aiContextTooLong': 'Reply Bot context cannot exceed {limit} characters.',
    'api.error.promptRequired': 'Prompt is required.',
    'api.error.postIdScheduleRequired': 'Post ID and schedule time are required.',
    'api.error.syncTokenRequired': 'Sync token is required.',
    'api.error.invalidJson': 'Invalid JSON body.',
    'api.error.invalidSyncToken': 'Invalid sync token.',
    'api.error.supabaseNotConfigured': 'Supabase is not configured yet.',
    'api.error.rateLimit': 'Too many requests, please wait a moment and try again.',
    'api.error.freePlanPostLimit': 'Free plan limit reached: {limit} AI posts this month.',
    'api.error.freePlanReplyLimit': 'Free plan limit reached: {limit} AI replies this month.',
    'api.error.aiMalformed': 'AI provider returned a malformed or invalid response. Please try again.',
    'api.error.aiUnavailable': 'AI generation is temporarily unavailable. Please try again.',
    'api.error.aiProviderRateLimit': 'The AI provider is limiting requests. Wait a moment and try again.',
    'api.error.aiNotConfigured': 'AI provider is not configured. Contact support or try again later.',
    'api.error.generateImageFailed': 'Image generation failed. Please try again.',
    'api.error.fetchConversationsFailed': 'Failed to fetch conversations.',
    'api.error.saveConversationFailed': 'Failed to save conversation.',
    'api.error.deleteConversationFailed': 'Failed to delete conversation.',
    'api.error.updateConversationFailed': 'Failed to update conversation.',
    'api.error.fetchCalendarFailed': 'Failed to fetch calendar items.',
    'api.error.saveCalendarFailed': 'Failed to save calendar item.',
    'api.error.updateCalendarFailed': 'Failed to update calendar item.',
    'api.error.deleteCalendarFailed': 'Failed to delete calendar item.',
    'api.error.productSyncFailed': 'Product sync failed.',
    'api.error.authSyncTokenFailed': 'Failed to authenticate sync token.',
    'api.error.generatePostFailed': 'Unable to generate a post.',
    'api.error.generateReplyFailed': 'Unable to generate replies.',
    'api.error.updatePostFailed': 'Failed to update post.',
    'api.error.generic': 'Something went wrong. Please try again.',

    'api.warning.demoSupabasePost':
      'Supabase is not configured. Showing a demo draft so you can test the workflow.',
    'api.warning.demoSupabaseReply':
      'Supabase is not configured. Showing demo replies so you can test the workflow.',
    'api.warning.demoConversations': 'Supabase is not configured. Displaying demo logs.',
    'api.warning.demoCalendar': 'Supabase is not configured. Displaying demo calendar items.',
    'api.warning.demoConversationSave': 'Saved in demo session memory only.',
    'api.warning.demoCalendarSave': 'Saved in demo session only.',
    'api.warning.demoCalendarUpdate': 'Updated in demo session only.',
    'api.warning.demoExtensionConnect':
      'Supabase is not configured. Extension connect ping is running in demo mode.',
    'api.warning.postSaveFailed':
      'The draft was generated, but it could not be saved. Run supabase/schema.sql if tables are missing.',
    'api.warning.dbTablesMissingConversations':
      'Database tables missing. Run supabase/schema.sql in Supabase. Displaying demo logs.',
    'api.warning.dbTablesMissingCalendar':
      'Database tables missing. Run supabase/schema.sql in Supabase. Displaying demo items.',
  },
  ar: {
    'api.error.authRequired': 'يجب تسجيل الدخول أولاً.',
    'api.error.topicRequired': 'الموضوع مطلوب.',
    'api.error.customerMessageRequired': 'رسالة العميل مطلوبة.',
    'api.error.aiContextTooLong': 'يجب ألا يتجاوز سياق روبوت الردود {limit} حرفًا.',
    'api.error.promptRequired': 'الوصف مطلوب.',
    'api.error.postIdScheduleRequired': 'معرّف المنشور ووقت الجدولة مطلوبان.',
    'api.error.syncTokenRequired': 'رمز المزامنة مطلوب.',
    'api.error.invalidJson': 'محتوى JSON غير صالح.',
    'api.error.invalidSyncToken': 'رمز مزامنة غير صالح.',
    'api.error.supabaseNotConfigured': 'Supabase غير مُعد بعد.',
    'api.error.rateLimit': 'طلبات كثيرة — يرجى الانتظار لحظة والمحاولة مجدداً.',
    'api.error.freePlanPostLimit': 'تم بلوغ حد الخطة المجانية: {limit} منشور بالذكاء الاصطناعي هذا الشهر.',
    'api.error.freePlanReplyLimit': 'تم بلوغ حد الخطة المجانية: {limit} رد بالذكاء الاصطناعي هذا الشهر.',
    'api.error.aiMalformed': 'أعاد مزود الذكاء الاصطناعي استجابة غير صالحة. حاول مجدداً.',
    'api.error.aiUnavailable': 'توليد المحتوى بالذكاء الاصطناعي غير متاح مؤقتًا. يرجى المحاولة مرة أخرى.',
    'api.error.aiProviderRateLimit': 'مزود الذكاء الاصطناعي يحد من الطلبات. انتظر قليلاً ثم حاول مجدداً.',
    'api.error.aiNotConfigured': 'مزود الذكاء الاصطناعي غير مُعد. تواصل مع الدعم أو حاول لاحقاً.',
    'api.error.generateImageFailed': 'فشل إنشاء الصورة. يرجى المحاولة مرة أخرى.',
    'api.error.fetchConversationsFailed': 'تعذّر جلب المحادثات.',
    'api.error.saveConversationFailed': 'تعذّر حفظ المحادثة.',
    'api.error.deleteConversationFailed': 'تعذّر حذف المحادثة.',
    'api.error.updateConversationFailed': 'تعذّر تحديث المحادثة.',
    'api.error.fetchCalendarFailed': 'تعذّر جلب عناصر التقويم.',
    'api.error.saveCalendarFailed': 'تعذّر حفظ عنصر التقويم.',
    'api.error.updateCalendarFailed': 'تعذّر تحديث عنصر التقويم.',
    'api.error.deleteCalendarFailed': 'تعذّر حذف عنصر التقويم.',
    'api.error.productSyncFailed': 'فشلت مزامنة المنتجات.',
    'api.error.authSyncTokenFailed': 'تعذّر التحقق من رمز المزامنة.',
    'api.error.generatePostFailed': 'تعذّر إنشاء المنشور.',
    'api.error.generateReplyFailed': 'تعذّر إنشاء الردود.',
    'api.error.updatePostFailed': 'تعذّر تحديث المنشور.',
    'api.error.generic': 'حدث خطأ. يرجى المحاولة مجدداً.',

    'api.warning.demoSupabasePost':
      'Supabase غير مُعد. يُعرض مسودة تجريبية لاختبار سير العمل.',
    'api.warning.demoSupabaseReply':
      'Supabase غير مُعد. تُعرض ردود تجريبية لاختبار سير العمل.',
    'api.warning.demoConversations': 'Supabase غير مُعد. تُعرض سجلات تجريبية.',
    'api.warning.demoCalendar': 'Supabase غير مُعد. تُعرض عناصر تقويم تجريبية.',
    'api.warning.demoConversationSave': 'تم الحفظ في ذاكرة الجلسة التجريبية فقط.',
    'api.warning.demoCalendarSave': 'تم الحفظ في الجلسة التجريبية فقط.',
    'api.warning.demoCalendarUpdate': 'تم التحديث في الجلسة التجريبية فقط.',
    'api.warning.demoExtensionConnect':
      'Supabase غير مُعد. اتصال الإضافة يعمل في وضع تجريبي.',
    'api.warning.postSaveFailed':
      'تم إنشاء المسودة لكن تعذّر حفظها. نفّذ supabase/schema.sql إذا كانت الجداول مفقودة.',
    'api.warning.dbTablesMissingConversations':
      'جداول قاعدة البيانات مفقودة. نفّذ supabase/schema.sql. تُعرض سجلات تجريبية.',
    'api.warning.dbTablesMissingCalendar':
      'جداول قاعدة البيانات مفقودة. نفّذ supabase/schema.sql. تُعرض عناصر تجريبية.',
  },
  fr: {
    'api.error.authRequired': 'Vous devez d’abord vous connecter.',
    'api.error.topicRequired': 'Le sujet est requis.',
    'api.error.customerMessageRequired': 'Le message client est requis.',
    'api.error.aiContextTooLong': 'Le contexte du bot de réponse ne peut pas dépasser {limit} caractères.',
    'api.error.promptRequired': 'La description est requise.',
    'api.error.postIdScheduleRequired': 'L’identifiant du post et l’heure planifiée sont requis.',
    'api.error.syncTokenRequired': 'Le jeton de synchronisation est requis.',
    'api.error.invalidJson': 'Corps JSON invalide.',
    'api.error.invalidSyncToken': 'Jeton de synchronisation invalide.',
    'api.error.supabaseNotConfigured': 'Supabase n’est pas encore configuré.',
    'api.error.rateLimit': 'Trop de requêtes — veuillez patienter un instant.',
    'api.error.freePlanPostLimit':
      'Limite de l’offre gratuite atteinte : {limit} posts IA ce mois-ci.',
    'api.error.freePlanReplyLimit':
      'Limite de l’offre gratuite atteinte : {limit} réponses IA ce mois-ci.',
    'api.error.aiMalformed':
      'Le fournisseur IA a renvoyé une réponse invalide. Veuillez réessayer.',
    'api.error.aiUnavailable':
      'La génération IA est temporairement indisponible. Veuillez réessayer.',
    'api.error.aiProviderRateLimit': 'Le fournisseur IA limite les requêtes. Attendez un instant puis réessayez.',
    'api.error.aiNotConfigured':
      'Le fournisseur IA n’est pas configuré. Contactez le support ou réessayez plus tard.',
    'api.error.generateImageFailed': 'Échec de la génération d’image. Veuillez réessayer.',
    'api.error.fetchConversationsFailed': 'Impossible de récupérer les conversations.',
    'api.error.saveConversationFailed': 'Impossible d’enregistrer la conversation.',
    'api.error.deleteConversationFailed': 'Impossible de supprimer la conversation.',
    'api.error.updateConversationFailed': 'Impossible de mettre à jour la conversation.',
    'api.error.fetchCalendarFailed': 'Impossible de récupérer le calendrier.',
    'api.error.saveCalendarFailed': 'Impossible d’enregistrer l’élément du calendrier.',
    'api.error.updateCalendarFailed': 'Impossible de mettre à jour l’élément du calendrier.',
    'api.error.deleteCalendarFailed': 'Impossible de supprimer l’élément du calendrier.',
    'api.error.productSyncFailed': 'Échec de la synchronisation des produits.',
    'api.error.authSyncTokenFailed': 'Échec de l’authentification du jeton de sync.',
    'api.error.generatePostFailed': 'Impossible de générer le post.',
    'api.error.generateReplyFailed': 'Impossible de générer les réponses.',
    'api.error.updatePostFailed': 'Impossible de mettre à jour le post.',
    'api.error.generic': 'Une erreur s’est produite. Veuillez réessayer.',

    'api.warning.demoSupabasePost':
      'Supabase n’est pas configuré. Brouillon de démonstration affiché.',
    'api.warning.demoSupabaseReply':
      'Supabase n’est pas configuré. Réponses de démonstration affichées.',
    'api.warning.demoConversations': 'Supabase n’est pas configuré. Journaux de démo affichés.',
    'api.warning.demoCalendar': 'Supabase n’est pas configuré. Éléments de démo affichés.',
    'api.warning.demoConversationSave': 'Enregistré en mémoire de session de démo uniquement.',
    'api.warning.demoCalendarSave': 'Enregistré en session de démo uniquement.',
    'api.warning.demoCalendarUpdate': 'Mis à jour en session de démo uniquement.',
    'api.warning.demoExtensionConnect':
      'Supabase n’est pas configuré. Connexion extension en mode démo.',
    'api.warning.postSaveFailed':
      'Le brouillon a été généré mais n’a pas pu être enregistré. Exécutez supabase/schema.sql si les tables manquent.',
    'api.warning.dbTablesMissingConversations':
      'Tables manquantes. Exécutez supabase/schema.sql. Journaux de démo affichés.',
    'api.warning.dbTablesMissingCalendar':
      'Tables manquantes. Exécutez supabase/schema.sql. Éléments de démo affichés.',
  },
} as const
