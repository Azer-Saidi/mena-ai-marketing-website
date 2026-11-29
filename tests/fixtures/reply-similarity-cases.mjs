/** Synthetic text pairs only; no customer or production business content. */
export const replySimilarityCases = [
  {
    id: 'en-near-copy-price', language: 'en', duplicate: true,
    left: 'Thanks for contacting our team about the product. We can help you with the price.',
    right: 'Thanks for contacting our team about this product. We can help with its price.',
  },
  {
    id: 'en-exact-after-punctuation-normalization', language: 'en', duplicate: true,
    left: 'Hello! We can help with your product question.',
    right: 'hello we can help with your product question',
  },
  {
    id: 'en-distinct-follow-up-vs-price', language: 'en', duplicate: false,
    left: 'Please share the product name so I can find the correct information.',
    right: 'The listed price is 20 TND. Would you like help placing an order?',
  },
  {
    id: 'en-distinct-welcome-vs-availability', language: 'en', duplicate: false,
    left: 'Welcome! Tell me what you are looking for and I will guide you.',
    right: 'Availability is not confirmed in the catalog, so please check with the owner.',
  },
  {
    id: 'en-opposite-availability', language: 'en', duplicate: false,
    left: 'The product is available today.',
    right: 'The product is not available today.',
  },
  {
    id: 'ar-tn-near-copy-price', language: 'ar-TN', duplicate: true,
    left: 'مرحبا، السعر 20 دينار حسب الكتالوج.',
    right: 'أهلا، السعر 20 دينار حسب الكتالوج.',
  },
  {
    id: 'ar-tn-exact-after-punctuation-normalization', language: 'ar-TN', duplicate: true,
    left: 'يعطيك الصحة! نجم نعاونك في اختيار المنتج المناسب.',
    right: 'يعطيك الصحة نجم نعاونك في اختيار المنتج المناسب',
  },
  {
    id: 'ar-tn-distinct-product-question-vs-price', language: 'ar-TN', duplicate: false,
    left: 'شنوة اسم المنتج اللي تحب تعرف عليه؟',
    right: 'السعر 20 دينار حسب الكتالوج، أما التوفر يلزمو تأكيد.',
  },
  {
    id: 'ar-tn-distinct-welcome-vs-delivery', language: 'ar-TN', duplicate: false,
    left: 'مرحبا بيك، ابعثلي التفاصيل اللي تحب تعرفها.',
    right: 'معلومات التوصيل موش موجودة في الكتالوج، يلزم تأكيدها.',
  },
  {
    id: 'ar-tn-opposite-availability', language: 'ar-TN', duplicate: false,
    left: 'المنتج متوفر اليوم.',
    right: 'المنتج موش متوفر اليوم.',
  },
  {
    id: 'fr-near-copy-price', language: 'fr', duplicate: true,
    left: 'Merci pour votre message au sujet du produit. Son prix est indiqué dans le catalogue.',
    right: 'Merci pour votre message concernant le produit. Son prix est indiqué dans le catalogue.',
  },
  {
    id: 'fr-exact-after-punctuation-normalization', language: 'fr', duplicate: true,
    left: 'Bonjour ! Je peux vous aider à choisir le produit adapté.',
    right: 'bonjour je peux vous aider à choisir le produit adapté',
  },
  {
    id: 'fr-distinct-product-question-vs-price', language: 'fr', duplicate: false,
    left: 'Quel produit recherchez-vous ? Je peux vérifier les informations du catalogue.',
    right: 'Le prix indiqué est de 20 TND. Le stock doit encore être confirmé.',
  },
  {
    id: 'fr-distinct-welcome-vs-delivery', language: 'fr', duplicate: false,
    left: 'Bienvenue ! Dites-moi ce que vous souhaitez savoir sur notre gamme.',
    right: 'Les informations de livraison ne figurent pas dans le catalogue.',
  },
  {
    id: 'fr-opposite-availability', language: 'fr', duplicate: false,
    left: 'Le stock est confirmé aujourd’hui.',
    right: 'Le stock n’est pas confirmé aujourd’hui.',
  },
]
