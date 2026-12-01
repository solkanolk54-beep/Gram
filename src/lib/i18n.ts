import type {
  Category,
  LanguageCode,
  PriorityTag,
  ShipmentStage,
  UserRole,
  VerificationStatus,
} from '../types';

export interface Translations {
  dir: 'ltr' | 'rtl';
  nav: {
    offers: string;
    quality: string;
    shipments: string;
    inquiries: string;
    howItWorks: string;
    knowledge: string;
    postOffer: string;
  };
  controls: {
    language: string;
    currency: string;
    ratesBtn: string;
    demoRole: string;
    verifyOrgs: string;
  };
  hero: {
    kicker: string;
    title: string;
    subtitle: string;
    browseSell: string;
    browseWanted: string;
    trackShipment: string;
  };
  filters: {
    allCategories: string;
    allTrade: string;
    forSale: string;
    wanted: string;
    allTags: string;
    searchPlaceholder: string;
    allOrigins: string;
    sortNewest: string;
    sortUrgency: string;
    sortPriceAsc: string;
    sortPriceDesc: string;
    priceAndVol: string;
  };
  categories: Record<Category, string>;
  tags: Record<PriorityTag, string>;
  verification: Record<VerificationStatus, string>;
  roles: Record<UserRole, { label: string; summary: string }>;
  card: {
    unitPrice: string;
    targetPrice: string;
    availableVol: string;
    requiredVol: string;
    minOrder: string;
    inspectLot: string;
  };
  stages: Record<ShipmentStage, string>;
  passport: {
    generateBtn: string;
    title: string;
    subtitle: string;
    printBtn: string;
    publicVerifyLink: string;
  };
  results: {
    heading: string;
    loading: string;
    showingPrefix: string;
    showingSuffix: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, Translations> = {
  en: {
    dir: 'ltr',
    nav: {
      offers: 'Offers',
      quality: 'Quality Verification',
      shipments: 'Shipment Tracker',
      inquiries: 'Trade Inquiries',
      howItWorks: 'How it works',
      knowledge: 'Knowledge & FAQ',
      postOffer: 'Post Offer / Wanted',
    },
    controls: {
      language: 'Language',
      currency: 'Display Currency',
      ratesBtn: 'FX Rates',
      demoRole: 'Active Role',
      verifyOrgs: 'Verify Orgs',
    },
    hero: {
      kicker: 'Algeria & Mediterranean Wholesale Exchange',
      title: 'The agricultural & agri-food market in one place.',
      subtitle:
        'Source farm-gate supply or publish commercial buy requests across fruits, vegetables, preserves, and olive oil — backed by structured quality verification and cold-chain corridor tracking.',
      browseSell: 'Browse Sell Offers',
      browseWanted: 'View Wanted Requests',
      trackShipment: 'Track Shipment',
    },
    filters: {
      allCategories: 'All Categories',
      allTrade: 'All Trade',
      forSale: 'For Sale',
      wanted: 'Wanted',
      allTags: 'All Tags',
      searchPlaceholder: 'Search variety, commodity, Incoterms, or organization...',
      allOrigins: 'All Origins & Corridors',
      sortNewest: 'Sort: Newest',
      sortUrgency: 'Sort: Urgency',
      sortPriceAsc: 'Sort: Unit Price Low',
      sortPriceDesc: 'Sort: Unit Price High',
      priceAndVol: 'Price & Vol',
    },
    categories: {
      fruit: 'Fruit',
      vegetables: 'Vegetables',
      preserves: 'Preserves',
      other: 'Other',
    },
    tags: {
      standard: 'Standard',
      urgent: 'Urgent',
      premium: 'Premium',
      featured: 'Featured',
    },
    verification: {
      verified: 'Verified',
      pending: 'Pending Inspection',
      unverified: 'Self-Declared',
    },
    roles: {
      seller_producer: {
        label: 'Seller / Producer',
        summary: 'Publish supply lots, log quality data & accept offers',
      },
      buyer_importer: {
        label: 'Buyer / Importer',
        summary: 'Post Wanted requests, submit inquiries & track freight',
      },
      quality_inspector: {
        label: 'Quality Inspector',
        summary: 'Audit lab parameters & approve Verified passports',
      },
      admin_logistics: {
        label: 'Admin & Logistics',
        summary: 'Verify organizations & update shipment checkpoints',
      },
    },
    card: {
      unitPrice: 'Unit Price',
      targetPrice: 'Target Price',
      availableVol: 'Available Vol.',
      requiredVol: 'Required Vol.',
      minOrder: 'Min',
      inspectLot: 'Inspect Lot',
    },
    stages: {
      'Order Confirmed': 'Order Confirmed',
      'Quality & Packing': 'Quality & Packing',
      Dispatched: 'Dispatched',
      'Customs / Transit Checkpoints': 'Customs / Transit Checkpoints',
      Delivered: 'Delivered',
    },
    passport: {
      generateBtn: 'Generate Quality Passport (PDF / Print)',
      title: 'Gram Official Lot Quality Passport',
      subtitle: 'Traceable Agricultural & Agri-Food Trade Certificate',
      printBtn: 'Print / Save PDF',
      publicVerifyLink: 'Open Public Verification Page',
    },
    results: {
      heading: 'Active Commercial Lots',
      loading: 'Loading verified agricultural supply and demand...',
      showingPrefix: 'Showing',
      showingSuffix: 'listings across verified growers, processors, and buyers',
    },
  },
  fr: {
    dir: 'ltr',
    nav: {
      offers: 'Offres',
      quality: 'Contrôle Qualité',
      shipments: 'Suivi Expéditions',
      inquiries: 'Demandes & Offres',
      howItWorks: 'Fonctionnement',
      knowledge: 'Guides & FAQ',
      postOffer: 'Publier Offre / Demande',
    },
    controls: {
      language: 'Langue',
      currency: 'Devise',
      ratesBtn: 'Taux FX',
      demoRole: 'Rôle Actif',
      verifyOrgs: 'Vérifier Orgs',
    },
    hero: {
      kicker: 'Bourse Agricole & Agroalimentaire Algérie – Méditerranée',
      title: 'Le marché agricole et agroalimentaire en un seul endroit.',
      subtitle:
        'Approvisionnez-vous directement auprès des producteurs ou publiez vos appels d’offres pour fruits, légumes, conserves et huile d’olive, avec passeport qualité et suivi logistique.',
      browseSell: 'Voir les Offres de Vente',
      browseWanted: 'Voir les Demandes d’Achat',
      trackShipment: 'Suivre une Expédition',
    },
    filters: {
      allCategories: 'Toutes Catégories',
      allTrade: 'Tout Type',
      forSale: 'À Vendre',
      wanted: 'Recherché',
      allTags: 'Tous Tags',
      searchPlaceholder: 'Rechercher variété, produit, Incoterms ou entreprise...',
      allOrigins: 'Toutes Origines & Corridors',
      sortNewest: 'Tri : Plus récent',
      sortUrgency: 'Tri : Urgence',
      sortPriceAsc: 'Tri : Prix croissant',
      sortPriceDesc: 'Tri : Prix décroissant',
      priceAndVol: 'Prix & Vol',
    },
    categories: {
      fruit: 'Fruits',
      vegetables: 'Légumes',
      preserves: 'Conserves',
      other: 'Autres',
    },
    tags: {
      standard: 'Standard',
      urgent: 'Urgent',
      premium: 'Premium',
      featured: 'En Vedette',
    },
    verification: {
      verified: 'Vérifié',
      pending: 'Inspection en attente',
      unverified: 'Déclaré par le vendeur',
    },
    roles: {
      seller_producer: {
        label: 'Producteur / Exportateur',
        summary: 'Publier des lots, saisir la qualité et accepter des offres',
      },
      buyer_importer: {
        label: 'Acheteur / Importateur',
        summary: 'Publier des demandes Wanted, négocier et suivre le fret',
      },
      quality_inspector: {
        label: 'Inspecteur Qualité',
        summary: 'Auditer les analyses et valider les passeports qualité',
      },
      admin_logistics: {
        label: 'Admin & Logistique',
        summary: 'Certifier les organisations et mettre à jour le transit',
      },
    },
    card: {
      unitPrice: 'Prix Unitaire',
      targetPrice: 'Prix Cible',
      availableVol: 'Vol. Disponible',
      requiredVol: 'Vol. Requis',
      minOrder: 'Min',
      inspectLot: 'Inspecter le Lot',
    },
    stages: {
      'Order Confirmed': 'Commande Confirmée',
      'Quality & Packing': 'Qualité & Conditionnement',
      Dispatched: 'Expédié',
      'Customs / Transit Checkpoints': 'Douanes / Points de Transit',
      Delivered: 'Livré',
    },
    passport: {
      generateBtn: 'Générer Passeport Qualité (PDF / Imprimer)',
      title: 'Passeport Qualité Officiel Gram',
      subtitle: 'Certificat de Traçabilité Agricole & Agroalimentaire',
      printBtn: 'Imprimer / Enregistrer PDF',
      publicVerifyLink: 'Ouvrir la Page de Vérification Publique',
    },
    results: {
      heading: 'Lots Commerciaux Actifs',
      loading: 'Chargement des offres et demandes agricoles vérifiées...',
      showingPrefix: 'Affichage de',
      showingSuffix: 'lots parmi des producteurs, transformateurs et acheteurs vérifiés',
    },
  },
  ar: {
    dir: 'rtl',
    nav: {
      offers: 'العروض',
      quality: 'فحص الجودة',
      shipments: 'تتبع الشحنات',
      inquiries: 'طلبات التوريد',
      howItWorks: 'كيف تعمل المنصة',
      knowledge: 'المعرفة والأسئلة',
      postOffer: 'نشر عرض / طلب',
    },
    controls: {
      language: 'اللغة',
      currency: 'العملة',
      ratesBtn: 'أسعار الصرف',
      demoRole: 'الدور النشط',
      verifyOrgs: 'توثيق الشركات',
    },
    hero: {
      kicker: 'سوق الجملة والتصدير الفلاحي — الجزائر والمتوسط',
      title: 'السوق الفلاحي والصناعات الغذائية في مكان واحد.',
      subtitle:
        'تواصل مباشرة مع المنتجين والمصدرين أو انشر طلبات الشراء التجارية للفواكه والخضروات والمصبرات وزيت الزيتون، مع توثيق مخبري وتتبع سلسلة التبريد.',
      browseSell: 'تصفح عروض البيع',
      browseWanted: 'تصفح طلبات الشراء',
      trackShipment: 'تتبع الشحنة',
    },
    filters: {
      allCategories: 'كل الفئات',
      allTrade: 'الكل',
      forSale: 'للبيع',
      wanted: 'مطلوب',
      allTags: 'كل التصنيفات',
      searchPlaceholder: 'ابحث عن الصنف أو المنتج أو شروط التسليم أو المؤسسة...',
      allOrigins: 'كل المناطق والممرات',
      sortNewest: 'الترتيب: الأحدث',
      sortUrgency: 'الترتيب: الأكثر استعجالاً',
      sortPriceAsc: 'الترتيب: السعر تصاعدياً',
      sortPriceDesc: 'الترتيب: السعر تنازلياً',
      priceAndVol: 'السعر والكمية',
    },
    categories: {
      fruit: 'فواكه وتمور',
      vegetables: 'خضروات',
      preserves: 'مصبرات',
      other: 'منتجات أخرى',
    },
    tags: {
      standard: 'قياسي',
      urgent: 'عاجل',
      premium: 'ممتاز',
      featured: 'مميز',
    },
    verification: {
      verified: 'موثق ومعتمد',
      pending: 'قيد الفحص',
      unverified: 'تصريح ذاتي',
    },
    roles: {
      seller_producer: {
        label: 'منتج / مصدر',
        summary: 'نشر عروض البيع وإدخال بيانات الجودة وقبول العروض',
      },
      buyer_importer: {
        label: 'مشتري / مستورد',
        summary: 'نشر طلبات الشراء وتقديم عروض الأسعار وتتبع الشحنات',
      },
      quality_inspector: {
        label: 'مفتش الجودة',
        summary: 'تدقيق التحاليل المخبرية واعتماد جوازات الجودة',
      },
      admin_logistics: {
        label: 'الإدارة واللوجستيك',
        summary: 'توثيق المؤسسات وتحديث مراحل العبور والجمارك',
      },
    },
    card: {
      unitPrice: 'سعر الوحدة',
      targetPrice: 'السعر المستهدف',
      availableVol: 'الكمية المتاحة',
      requiredVol: 'الكمية المطلوبة',
      minOrder: 'الحد الأدنى',
      inspectLot: 'معاينة الدفعة',
    },
    stages: {
      'Order Confirmed': 'تأكيد الطلب',
      'Quality & Packing': 'الجودة والتغليف',
      Dispatched: 'تم الشحن',
      'Customs / Transit Checkpoints': 'الجمارك ونقاط العبور',
      Delivered: 'تم التسليم',
    },
    passport: {
      generateBtn: 'إنشاء جواز الجودة (PDF / طباعة)',
      title: 'جواز الجودة الرسمي — منصة غرام',
      subtitle: 'شهادة تتبع وفحص المنتجات الفلاحية والغذائية',
      printBtn: 'طباعة / حفظ PDF',
      publicVerifyLink: 'فتح صفحة التحقق العامة',
    },
    results: {
      heading: 'العروض والطلبات التجارية النشطة',
      loading: 'جارٍ تحميل عروض وطلبات التوريد الفلاحية الموثقة...',
      showingPrefix: 'عرض',
      showingSuffix: 'عروض وطلبات عبر منتجين ومصنعين ومشترين موثقين',
    },
  },
};
