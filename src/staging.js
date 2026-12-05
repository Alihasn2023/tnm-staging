/*
 * قواعد تحديد المرحلة (Stage grouping rules)
 *
 * هذا الملف هو المصدر الوحيد للمنطق الطبي في التطبيق.
 * كل نوع سرطان يحمل: رقم الطبعة، المراجع، تاريخ آخر مراجعة، قوائم T/N/M، ودالة stage().
 * أي تحديث لجداول AJCC يتم هنا فقط، ويجب أن يرافقه تحديث test/staging.test.js
 * (انظر docs/UPDATING.md).
 *
 * stage(t, n, m, extra) => [stageOrNull, messageOrUndefined]
 */
(function (root) {
  'use strict';

  const GROUP = {
    '0': 0, IA: 1, IA1: 1, IA2: 1, IA3: 1, IB: 1, I: 1,
    IIA: 2, IIB: 2, IIC: 2, II: 2,
    IIIA: 3, IIIB: 3, IIIC: 3,
    IV: 4, IVA: 4, IVB: 4, IVC: 4
  };
  const group = (s) => (s == null || !(s in GROUP) ? 'x' : String(GROUP[s]));

  const AJCC8 = 'Amin MB, et al. AJCC Cancer Staging Manual, 8th ed. Springer; 2017.';

  const GRADE_GROUPS = [
    [1, 'Gleason ≤ 6'], [2, '3+4=7'], [3, '4+3=7'], [4, 'Gleason 8'], [5, 'Gleason 9–10']
  ];

  const CANCERS = {
    breast: {
      name: 'الثدي',
      title: 'سرطان الثدي — المرحلة التشريحية',
      edition: 'AJCC 8th',
      reviewed: '2026-12-03',
      refs: [AJCC8, 'Giuliano AE, et al. Breast cancer—major changes in the AJCC 8th edition. CA Cancer J Clin. 2017;67:290-303.'],
      scope: 'المرحلة التشريحية (Anatomic Stage). المرحلة الإنذارية تحتاج Grade وER وPR وHER2 وغير مضمّنة.',
      T: [['T0', 'لا دليل على ورم أولي'], ['Tis', 'ورم موضعي (DCIS)'], ['T1mi', 'غزو مجهري ≤ 1 مم'], ['T1', '≤ 2 سم'], ['T2', '> 2 سم و ≤ 5 سم'], ['T3', '> 5 سم'], ['T4', 'امتداد لجدار الصدر أو الجلد، أو ورم التهابي']],
      N: [['N0', 'لا عقد مصابة'], ['N1mi', 'نقائل مجهرية (0.2–2 مم)'], ['N1', '1–3 عقد إبطية / عقد إبطية متحركة'], ['N2', '4–9 عقد إبطية / عقد ثابتة / عقد الثدي الداخلية بدون إبطية'], ['N3', '≥ 10 عقد إبطية / تحت أو فوق الترقوة']],
      M: [['M0', 'لا انتشار بعيد'], ['M1', 'انتشار بعيد']],
      stage(t, n, m) {
        if (m === 'M1') return ['IV'];
        if (t === 'Tis') return n === 'N0' ? ['0'] : [null, 'Tis لا يتوافق مع وجود عقد مصابة؛ راجع التصنيف.'];
        if (n === 'N3') return ['IIIC'];
        if (t === 'T4') return ['IIIB'];
        if (n === 'N2') return ['IIIA'];
        if (t === 'T3') return [n === 'N0' ? 'IIB' : 'IIIA'];
        if (t === 'T2') return [n === 'N0' ? 'IIA' : 'IIB'];
        if (t === 'T0' && n === 'N0') return [null, 'T0 N0 M0: لا يوجد ورم قابل للتصنيف.'];
        if (n === 'N0') return ['IA'];
        if (n === 'N1mi') return ['IB'];
        return ['IIA'];
      }
    },

    crc: {
      name: 'القولون والمستقيم',
      title: 'سرطان القولون والمستقيم',
      edition: 'AJCC 8th',
      reviewed: '2026-12-03',
      refs: [AJCC8, 'Weiser MR. AJCC 8th Edition: Colorectal Cancer. Ann Surg Oncol. 2018;25:1454-1455.'],
      scope: 'سرطانات القولون والمستقيم (لا يشمل الزائدة الدودية والقناة الشرجية).',
      T: [['Tis', 'داخل الغشاء المخاطي (lamina propria)'], ['T1', 'يغزو تحت المخاطية'], ['T2', 'يغزو الطبقة العضلية'], ['T3', 'يتجاوز العضلية إلى الأنسجة حول القولون'], ['T4a', 'يخترق البريتوان الحشوي'], ['T4b', 'يغزو أو يلتصق بأعضاء مجاورة']],
      N: [['N0', 'لا عقد مصابة'], ['N1a', 'عقدة واحدة'], ['N1b', '2–3 عقد'], ['N1c', 'رواسب ورمية بدون عقد مصابة'], ['N2a', '4–6 عقد'], ['N2b', '≥ 7 عقد']],
      M: [['M0', 'لا انتشار بعيد'], ['M1a', 'عضو واحد بدون البريتوان'], ['M1b', 'عضوان أو أكثر بدون البريتوان'], ['M1c', 'انتشار للبريتوان']],
      stage(t, n, m) {
        if (m !== 'M0') return [{ M1a: 'IVA', M1b: 'IVB', M1c: 'IVC' }[m]];
        if (t === 'Tis') return n === 'N0' ? ['0'] : [null, 'Tis لا يتوافق مع وجود عقد مصابة.'];
        const N = n.startsWith('N1') ? 'N1' : n;
        const table = {
          N0: { T1: 'I', T2: 'I', T3: 'IIA', T4a: 'IIB', T4b: 'IIC' },
          N1: { T1: 'IIIA', T2: 'IIIA', T3: 'IIIB', T4a: 'IIIB', T4b: 'IIIC' },
          N2a: { T1: 'IIIA', T2: 'IIIB', T3: 'IIIB', T4a: 'IIIC', T4b: 'IIIC' },
          N2b: { T1: 'IIIB', T2: 'IIIB', T3: 'IIIC', T4a: 'IIIC', T4b: 'IIIC' }
        };
        return [table[N][t]];
      }
    },

    lung: {
      family: 'lung',
      name: 'الرئة',
      title: 'سرطان الرئة',
      edition: 'AJCC Version 9',
      reviewed: '2026-12-05',
      refs: [
        'AJCC Cancer Staging System: Lung, Version 9 (2025).',
        'Rami-Porta R, et al. The IASLC Lung Cancer Staging Project: proposals for revision of the TNM stage groups in the forthcoming (ninth) edition of the TNM classification for lung cancer. J Thorac Oncol. 2024;19:1007-1027.'
      ],
      scope: 'سرطان الرئة غير صغير الخلايا وصغير الخلايا، للحالات المشخّصة من 2025. الجديد: تقسيم N2 إلى N2a/N2b وM1c إلى M1c1/M1c2.',
      T: [['Tis', 'ورم موضعي'], ['T1mi', 'سرطان غدي قليل الغزو (غزو ≤ 5 مم)'], ['T1a', '≤ 1 سم'], ['T1b', '> 1 و ≤ 2 سم'], ['T1c', '> 2 و ≤ 3 سم'], ['T2a', '> 3 و ≤ 4 سم، أو قصبة رئيسية بدون الجؤجؤ، أو الجنبة الحشوية، أو غزو فص مجاور، أو انخماص/التهاب انسدادي حتى النقير'], ['T2b', '> 4 و ≤ 5 سم'], ['T3', '> 5 و ≤ 7 سم، أو الجنبة الجدارية/جدار الصدر/التامور/العصب الحجابي/الوريد الفرد/جذور الأعصاب الصدرية T1–T2/العقدة النجمية، أو عقيدة منفصلة بنفس الفص'], ['T4', '> 7 سم، أو المنصف/التوتة/الرغامى/الجؤجؤ/العصب الراجع/العصب المبهم/المريء/الحجاب الحاجز/القلب/الأوعية الكبيرة/الأوعية تحت الترقوة/جسم الفقرة/القناة الشوكية/الضفيرة العضدية، أو عقيدة بفص آخر بنفس الجهة']],
      N: [['N0', 'لا عقد مصابة'], ['N1', 'عقد حول القصبات أو النقير أو داخل الرئة بنفس الجهة'], ['N2a', 'محطة واحدة من عقد المنصف بنفس الجهة أو تحت الجؤجؤ'], ['N2b', 'أكثر من محطة من عقد المنصف بنفس الجهة أو تحت الجؤجؤ'], ['N3', 'عقد المنصف أو النقير بالجهة المقابلة، أو العقد الأخمعية أو فوق الترقوة']],
      M: [['M0', 'لا انتشار بعيد'], ['M1a', 'عقيدات أو انصباب خبيث جنبي أو تاموري، أو عقيدة بالرئة المقابلة'], ['M1b', 'نقيلة واحدة خارج الصدر بعضو واحد'], ['M1c1', 'نقائل متعددة خارج الصدر بجهاز عضوي واحد'], ['M1c2', 'نقائل متعددة خارج الصدر بأكثر من جهاز عضوي']],
      stage(t, n, m) {
        if (m === 'M1c1' || m === 'M1c2') return ['IVB'];
        if (m !== 'M0') return ['IVA'];
        if (t === 'Tis') return n === 'N0' ? ['0'] : [null, 'Tis لا يتوافق مع وجود عقد مصابة.'];
        const T = ['T1mi', 'T1a', 'T1b', 'T1c'].includes(t) ? 'T1' : t === 'T2a' || t === 'T2b' ? 'T2' : t;
        if (n === 'N0') return [{ T1mi: 'IA1', T1a: 'IA1', T1b: 'IA2', T1c: 'IA3', T2a: 'IB', T2b: 'IIA', T3: 'IIB', T4: 'IIIA' }[t]];
        const table = {
          N1: { T1: 'IIA', T2: 'IIB', T3: 'IIIA', T4: 'IIIA' },
          N2a: { T1: 'IIB', T2: 'IIIA', T3: 'IIIA', T4: 'IIIB' },
          N2b: { T1: 'IIIA', T2: 'IIIB', T3: 'IIIB', T4: 'IIIB' },
          N3: { T1: 'IIIB', T2: 'IIIB', T3: 'IIIC', T4: 'IIIC' }
        };
        return [table[n][T]];
      }
    },

    lung8: {
      family: 'lung',
      hidden: true,
      name: 'الرئة',
      title: 'سرطان الرئة',
      edition: 'AJCC 8th',
      reviewed: '2026-12-03',
      refs: [AJCC8, 'Goldstraw P, et al. The IASLC Lung Cancer Staging Project: proposals for revision of the TNM stage groupings in the forthcoming (eighth) edition. J Thorac Oncol. 2016;11:39-51.'],
      scope: 'الطبعة الثامنة، للحالات المشخّصة قبل 2025. الطبعة السارية حالياً هي Version 9.',
      T: [['Tis', 'ورم موضعي'], ['T1mi', 'سرطان غدي قليل الغزو (غزو ≤ 5 مم)'], ['T1a', '≤ 1 سم'], ['T1b', '> 1 و ≤ 2 سم'], ['T1c', '> 2 و ≤ 3 سم'], ['T2a', '> 3 و ≤ 4 سم، أو قصبة رئيسية/الجنبة الحشوية/انخماص'], ['T2b', '> 4 و ≤ 5 سم'], ['T3', '> 5 و ≤ 7 سم، أو جدار الصدر/العصب الحجابي/التامور الجداري، أو عقيدة منفصلة بنفس الفص'], ['T4', '> 7 سم، أو الحجاب الحاجز/المنصف/القلب/الأوعية الكبيرة/الرغامى/المريء/الفقرات، أو عقيدة بفص آخر بنفس الجهة']],
      N: [['N0', 'لا عقد مصابة'], ['N1', 'عقد حول القصبات أو النقير بنفس الجهة'], ['N2', 'عقد المنصف بنفس الجهة أو تحت الجؤجؤ'], ['N3', 'عقد بالجهة المقابلة أو فوق الترقوة']],
      M: [['M0', 'لا انتشار بعيد'], ['M1a', 'عقيدة بالرئة المقابلة، أو انصباب/عقيدات جنبية أو تامورية'], ['M1b', 'نقيلة واحدة خارج الصدر'], ['M1c', 'نقائل متعددة خارج الصدر']],
      stage(t, n, m) {
        if (m === 'M1c') return ['IVB'];
        if (m !== 'M0') return ['IVA'];
        if (t === 'Tis') return n === 'N0' ? ['0'] : [null, 'Tis لا يتوافق مع وجود عقد مصابة.'];
        const t1 = ['T1mi', 'T1a', 'T1b', 'T1c'].includes(t);
        const t2 = t === 'T2a' || t === 'T2b';
        if (n === 'N0') return [{ T1mi: 'IA1', T1a: 'IA1', T1b: 'IA2', T1c: 'IA3', T2a: 'IB', T2b: 'IIA', T3: 'IIB', T4: 'IIIA' }[t]];
        if (n === 'N1') return [t1 || t2 ? 'IIB' : 'IIIA'];
        if (n === 'N2') return [t1 ? 'IIIA' : 'IIIB'];
        return [t1 || t2 ? 'IIIB' : 'IIIC'];
      }
    },

    prostate: {
      name: 'البروستات',
      title: 'سرطان البروستات',
      edition: 'AJCC 8th',
      reviewed: '2026-12-03',
      refs: [AJCC8, 'Buyyounouski MK, et al. Prostate cancer—major changes in the AJCC 8th edition. CA Cancer J Clin. 2017;67:245-253.'],
      scope: 'السرطان الغدي للبروستات (Adenocarcinoma). يحتاج PSA وGrade Group.',
      extra: true,
      T: [['T1', 'غير محسوس بالفحص (T1a–c)'], ['T2a', '≤ نصف فص واحد'], ['T2b', '> نصف فص واحد'], ['T2c', 'الفصين'], ['pT2', 'مرضي: محصور بالبروستات'], ['T3a', 'امتداد خارج المحفظة'], ['T3b', 'غزو الحويصلات المنوية'], ['T4', 'ثابت أو يغزو أعضاء مجاورة']],
      N: [['N0', 'لا عقد مصابة'], ['N1', 'عقد إقليمية مصابة']],
      M: [['M0', 'لا انتشار بعيد'], ['M1a', 'عقد غير إقليمية'], ['M1b', 'العظم'], ['M1c', 'مواقع أخرى']],
      stage(t, n, m, x) {
        x = x || {};
        if (m !== 'M0') return ['IVB'];
        if (n === 'N1') return ['IVA'];
        const g = x.gg, p = x.psa;
        if (!g) return [null, 'اختر Grade Group.'];
        if (g === 5) return ['IIIC'];
        if (t.startsWith('T3') || t === 'T4') return ['IIIB'];
        if (p == null) return [null, 'أدخل قيمة PSA.'];
        if (p >= 20) return ['IIIA'];
        if (g >= 3) return ['IIC'];
        if (g === 2) return ['IIB'];
        if (t === 'T2b' || t === 'T2c' || p >= 10) return ['IIA'];
        return ['I'];
      }
    }
  };

  const api = { CANCERS, GRADE_GROUPS, group };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TNM = api;
})(typeof self !== 'undefined' ? self : this);
