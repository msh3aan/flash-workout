/* =========================================================
   FLASH WORKOUT — Exercise Database, Plan, Warmups & Swaps
   Home Gym Optimized (Dumbbells + Adjustable Bench + Cable)
   ========================================================= */

(function () {
  const MUSCLE_LABELS = {
    chest: 'الصدر',
    upper_chest: 'الصدر العلوي',
    front_delts: 'الكتف الأمامي',
    side_delts: 'الكتف الجانبي',
    rear_delts: 'الكتف الخلفي',
    triceps: 'الترايسبس',
    lats: 'اللاتس (المجنص)',
    upper_back: 'أعلى ووسط الظهر',
    biceps: 'البايسبس',
    quads: 'أماميات الفخذ',
    hamstrings: 'خلفيات الفخذ',
    adductors: 'العضلات الضامة',
    calves: 'البطات',
    abs: 'البطن',
    obliques: 'جوانب البطن'
  };

  const DEFAULT_PLATES = [10, 5, 2.5, 1.25, 0.5];
  const DELOAD_WEEKS = [6, 12];

  const WARMUPS = {
    push: {
      summary: '5–7 دقائق تجهيز أكتاف ومرفقين وصدر',
      steps: [
        'دوران أكتاف للأمام والخلف (15 عدة لكل اتجاه)',
        'فتح وإغلاق الذراعين لتمديد الصدر (15 عدة)',
        'دوران خارجي للكتف بالكيبل الخفيف أو بدون وزن (12 عدة لكل ذراع)',
        'ضغط خفيف على الجدار أو الأرض لتنشيط الصدر والتراي (10 عدات)'
      ]
    },
    pull: {
      summary: '5–7 دقائق تجهيز لوح الكتف والظهر والبايسبس',
      steps: [
        'دوران أكتاف وتقريب لوحي الكتف للخلف (15 عدة)',
        'سحب كتف بالكيبل بوزن خفيف جداً لتنشيط اللاتس (15 عدة)',
        'تمديد القطة والبقرة للعمود الفقري (10 عدات)',
        'تدوير المعصمين والمرفقين قبل تمارين السحب والباي (30 ثانية)'
      ]
    },
    legs: {
      summary: '6–8 دقائق تجهيز الحوض والركبتين والكاحل',
      steps: [
        'مرجحة الساق للأمام والخلف وللجوانب (12 عدة لكل ساق)',
        'دوران الحوض ببطء (10 عدات لكل اتجاه)',
        'سكوات بوزن الجسم بنزول متحكم (15 عدة)',
        'رفع بطات سريع لتسخين الكاحل (20 عدة)'
      ]
    },
    upper: {
      summary: '6 دقائق تجهيز شامل للجزء العلوي والمفاصل',
      steps: [
        'دوران أكتاف واسع للأمام والخلف (15 عدة)',
        'سحب وجه (Face Pull) بوزن خفيف جداً لتجهيز الكتف (15 عدة)',
        'تمديد الصدر مع شد لوحي الكتف (12 عدة)',
        'جولتان إحماء خفيفتان في أول تمرين ضغط (50% ثم 75%)'
      ]
    },
    lower: {
      summary: '6–8 دقائق تجهيز الفخذين وأسفل الظهر والبطن',
      steps: [
        'سكوات بوزن الجسم مع ثبات ثانية بالأسفل (12 عدة)',
        'طعن أمامي خفيف بدون وزن (8 عدات لكل ساق)',
        'انحناء حوض (Hip Hinge) لتنشيط الخلفيات وأسفل الظهر (12 عدة)',
        'بلانك تنشيطي للبطن (30 ثانية)'
      ]
    },
    rest: {
      summary: 'يوم استشفاء — مشي خفيف وإطالات',
      steps: [
        'مشي مريح 20–30 دقيقة لتنشيط الدورة الدموية',
        'إطالة خفيفة للصدر والظهر والأرجل (5 دقائق)'
      ]
    }
  };

  const DEFAULT_PLAN = [
    {
      id: 'day-1',
      dayName: 'السبت',
      shortType: 'Push',
      title: 'Push — يوم الدفع',
      subtitle: 'صدر • أكتاف أمامي وجانبي • ترايسبس',
      warmupKey: 'push',
      isRest: false,
      primaryMuscles: ['chest', 'upper_chest', 'front_delts', 'side_delts', 'triceps'],
      secondaryMuscles: [],
      exercises: [
        {
          id: 'push_incline_db_press',
          name: 'ضغط صدر علوي دمبل (بنش مائل 30°)',
          sets: 4,
          reps: '8-10',
          rest: 120,
          tool: 'دمبل + بنش',
          muscle: 'upper_chest',
          secondary: ['front_delts', 'triceps'],
          cue: 'افتح كوعك بزاوية 45 درجة، انزل ببطء حتى تمدد الصدر وادفع بثبات.'
        },
        {
          id: 'push_flat_db_press',
          name: 'ضغط صدر مستوي دمبل',
          sets: 3,
          reps: '8-12',
          rest: 120,
          tool: 'دمبل + بنش',
          muscle: 'chest',
          secondary: ['front_delts', 'triceps'],
          cue: 'ثبّت لوحي الكتف على البنش ولا تصدم الدمبلين ببعض في الأعلى.'
        },
        {
          id: 'push_cable_fly',
          name: 'تفتيح صدر كيبل سنجل',
          sets: 3,
          reps: '12-15',
          rest: 75,
          tool: 'كيبل سنجل',
          muscle: 'chest',
          secondary: ['upper_chest'],
          cue: 'حافظ على ثنية خفيفة وثابتة في الكوع واعصر الصدر ثانية عند الالتقاء.'
        },
        {
          id: 'push_db_shoulder_press',
          name: 'ضغط أكتاف دمبل جالس',
          sets: 3,
          reps: '8-12',
          rest: 105,
          tool: 'دمبل + بنش',
          muscle: 'front_delts',
          secondary: ['side_delts', 'triceps'],
          cue: 'اضبط البنش على زاوية شبه قائمة وادفع للأعلى بدون تقويس مبالغ لأسفل الظهر.'
        },
        {
          id: 'push_cable_lat_raise',
          name: 'رفرفة كتف جانبي كيبل سنجل',
          sets: 4,
          reps: '12-15',
          rest: 60,
          tool: 'كيبل سنجل',
          muscle: 'side_delts',
          secondary: [],
          cue: 'اسحب للجانب بمستوى الكتف مع إبقاء المرفق أعلى قليلاً من المعصم.'
        },
        {
          id: 'push_rope_pushdown',
          name: 'ترايسبس دفع لأسفل بالحبل',
          sets: 3,
          reps: '10-14',
          rest: 75,
          tool: 'كيبل حبل',
          muscle: 'triceps',
          secondary: [],
          cue: 'ثبّت كوعيك بجانب جسمك وافتح طرفي الحبل عند نهاية الحركة.'
        },
        {
          id: 'push_overhead_tri_ext',
          name: 'ترايسبس خلف الرأس بالحبل',
          sets: 3,
          reps: '10-14',
          rest: 75,
          tool: 'كيبل حبل',
          muscle: 'triceps',
          secondary: [],
          cue: 'افرد الذراع بالكامل مع إحساس التمدد العميق في الرأس الطويل للتراي.'
        }
      ]
    },
    {
      id: 'day-2',
      dayName: 'الأحد',
      shortType: 'Pull',
      title: 'Pull — يوم السحب',
      subtitle: 'لاتس • أعلى الظهر • كتف خلفي • بايسبس',
      warmupKey: 'pull',
      isRest: false,
      primaryMuscles: ['lats', 'upper_back', 'rear_delts', 'biceps'],
      secondaryMuscles: [],
      exercises: [
        {
          id: 'pull_single_cable_pulldown',
          name: 'سحب عالي كيبل سنجل (لاتس)',
          sets: 4,
          reps: '8-12',
          rest: 105,
          tool: 'كيبل سنجل',
          muscle: 'lats',
          secondary: ['biceps'],
          cue: 'اسحب كوعك باتجاه الحوض مع إبقاء الصدر مرفوعاً وتجنب المرجحة.'
        },
        {
          id: 'pull_chest_supported_row',
          name: 'تجديف دمبل صدر مسنود على البنش',
          sets: 4,
          reps: '8-12',
          rest: 105,
          tool: 'دمبل + بنش',
          muscle: 'upper_back',
          secondary: ['lats', 'rear_delts', 'biceps'],
          cue: 'اعصر لوحي الكتف معاً في الأعلى وانزل ببطء لتمديد الظهر.'
        },
        {
          id: 'pull_one_arm_db_row',
          name: 'منشار دمبل فردي على البنش',
          sets: 3,
          reps: '10-12',
          rest: 90,
          tool: 'دمبل + بنش',
          muscle: 'lats',
          secondary: ['upper_back', 'biceps'],
          cue: 'اسحب الدمبل بقوس خفيف نحو الورك وليس عمودياً نحو الكتف.'
        },
        {
          id: 'pull_face_pull',
          name: 'سحب وجه بالحبل (Face Pull)',
          sets: 3,
          reps: '12-15',
          rest: 60,
          tool: 'كيبل حبل',
          muscle: 'rear_delts',
          secondary: ['upper_back'],
          cue: 'اسحب نحو الجبهة مع تدوير اليدين للخارج وتثبيت ثانية في النهاية.'
        },
        {
          id: 'pull_incline_db_curl',
          name: 'بايسبس دمبل على بنش مائل',
          sets: 3,
          reps: '10-12',
          rest: 75,
          tool: 'دمبل + بنش',
          muscle: 'biceps',
          secondary: [],
          cue: 'خلّ مرفقيك خلف مستوى الجذع طوال الحركة لأقصى تمدد للباي.'
        },
        {
          id: 'pull_rope_hammer_curl',
          name: 'بايسبس مطرقة بالحبل (Hammer)',
          sets: 3,
          reps: '10-14',
          rest: 75,
          tool: 'كيبل حبل',
          muscle: 'biceps',
          secondary: [],
          cue: 'حافظ على ثبات الكوعين بجانب جسمك وتحكم في النزول ببطء.'
        }
      ]
    },
    {
      id: 'day-3',
      dayName: 'الاثنين',
      shortType: 'Legs',
      title: 'Legs — يوم الأرجل والبطن',
      subtitle: 'أماميات • خلفيات • ضامة • بطات • بطن',
      warmupKey: 'legs',
      isRest: false,
      primaryMuscles: ['quads', 'hamstrings', 'adductors', 'calves', 'abs'],
      secondaryMuscles: ['obliques'],
      exercises: [
        {
          id: 'legs_goblet_squat',
          name: 'سكوات دمبل (Goblet / Heel Elevated)',
          sets: 4,
          reps: '8-12',
          rest: 120,
          tool: 'دمبل',
          muscle: 'quads',
          secondary: ['adductors'],
          cue: 'ارفع الكعبين قليلاً على طارة صغيرة، حافظ على استقامة الظهر وانزل بعمق مريح.'
        },
        {
          id: 'legs_db_rdl',
          name: 'رفعة ميتة رومانية بالدمبل (RDL)',
          sets: 4,
          reps: '8-12',
          rest: 120,
          tool: 'دمبل',
          muscle: 'hamstrings',
          secondary: [],
          cue: 'ادفع الحوض للخلف مع ركبة شبه ثابتة والدمبل قريب جداً من الساق.'
        },
        {
          id: 'legs_bulgarian_split',
          name: 'سكوات بلغاري بالدمبل على البنش',
          sets: 3,
          reps: '8-10',
          rest: 90,
          tool: 'دمبل + بنش',
          muscle: 'quads',
          secondary: ['hamstrings', 'adductors'],
          cue: 'انزل بشكل عمودي مع تحكم كامل واضغط من منتصف القدم الأمامية.'
        },
        {
          id: 'legs_sumo_db_squat',
          name: 'سكوات سومو بالدمبل (للضامة)',
          sets: 3,
          reps: '12-15',
          rest: 75,
          tool: 'دمبل',
          muscle: 'adductors',
          secondary: ['quads'],
          cue: 'وقفة واسعة مع فتح أمشاط القدم للخارج والتركيز على عصر الداخل.'
        },
        {
          id: 'legs_single_calf_raise',
          name: 'بطات واقف فردي بالدمبل',
          sets: 4,
          reps: '12-18',
          rest: 60,
          tool: 'دمبل',
          muscle: 'calves',
          secondary: [],
          cue: 'توقف ثانية في أقصى تمدد بالأسفل واصعد بقوة لأعلى نقطة.'
        },
        {
          id: 'legs_cable_crunch',
          name: 'طحن بطن بالكيبل (Cable Crunch)',
          sets: 3,
          reps: '12-15',
          rest: 60,
          tool: 'كيبل حبل',
          muscle: 'abs',
          secondary: ['obliques'],
          cue: 'قرّب القفص الصدري نحو الحوض بتقويس البطن وليس بثني الورك.'
        }
      ]
    },
    {
      id: 'day-4',
      dayName: 'الثلاثاء',
      shortType: 'راحة',
      title: 'Rest — يوم راحة واستشفاء',
      subtitle: 'إعادة شحن العضلات والجهاز العصبي',
      warmupKey: 'rest',
      isRest: true,
      primaryMuscles: [],
      secondaryMuscles: [],
      exercises: []
    },
    {
      id: 'day-5',
      dayName: 'الأربعاء',
      shortType: 'Upper',
      title: 'Upper — علوي شامل',
      subtitle: 'صدر • ظهر • أكتاف • ذراعين',
      warmupKey: 'upper',
      isRest: false,
      primaryMuscles: ['chest', 'upper_chest', 'lats', 'upper_back', 'side_delts', 'biceps', 'triceps'],
      secondaryMuscles: ['front_delts', 'rear_delts'],
      exercises: [
        {
          id: 'upper_flat_db_press',
          name: 'ضغط صدر مستوي دمبل',
          sets: 4,
          reps: '6-10',
          rest: 120,
          tool: 'دمبل + بنش',
          muscle: 'chest',
          secondary: ['front_delts', 'triceps'],
          cue: 'تركيز على القوة والتحكم، نزول ثانيتين ودفع انفجاري منظم.'
        },
        {
          id: 'upper_cable_row',
          name: 'تجديف كيبل جالس بالحبل/سنجل',
          sets: 4,
          reps: '8-12',
          rest: 105,
          tool: 'كيبل سنجل',
          muscle: 'upper_back',
          secondary: ['lats', 'rear_delts', 'biceps'],
          cue: 'اسحب نحو أسفل الصدر وأبقِ جذعك ثابتاً بدون انحناء مفرط.'
        },
        {
          id: 'upper_incline_cable_fly',
          name: 'تفتيح صدر علوي من الأسفل للأعلى كيبل',
          sets: 3,
          reps: '12-15',
          rest: 75,
          tool: 'كيبل سنجل',
          muscle: 'upper_chest',
          secondary: ['front_delts'],
          cue: 'ارفع القبضة بمسار مائل للأعلى والداخل مع عصر الصدر العلوي.'
        },
        {
          id: 'upper_straight_arm_pulldown',
          name: 'سحب ذراع مستقيمة بالحبل (لاتس)',
          sets: 3,
          reps: '12-15',
          rest: 75,
          tool: 'كيبل حبل',
          muscle: 'lats',
          secondary: ['triceps'],
          cue: 'ثبّت ميلاناً خفيفاً للجذع واسحب الحبل نحو الفخذين بقوة اللاتس.'
        },
        {
          id: 'upper_db_lateral_raise',
          name: 'رفرفة كتف جانبي دمبل',
          sets: 4,
          reps: '12-16',
          rest: 60,
          tool: 'دمبل',
          muscle: 'side_delts',
          secondary: [],
          cue: 'ارفع للأمام قليلاً بزاوية 30 درجة دون رفع الأكتاف للأذنين.'
        },
        {
          id: 'upper_cable_curl',
          name: 'بايسبس كيبل سنجل واقف',
          sets: 3,
          reps: '10-14',
          rest: 60,
          tool: 'كيبل سنجل',
          muscle: 'biceps',
          secondary: [],
          cue: 'حافظ على توتر مستمر في الباي من أسفل نقطة حتى أعلى انقباض.'
        },
        {
          id: 'upper_single_tri_pushdown',
          name: 'ترايسبس سنجل كروس كيبل',
          sets: 3,
          reps: '10-14',
          rest: 60,
          tool: 'كيبل سنجل',
          muscle: 'triceps',
          secondary: [],
          cue: 'اسحب بمحاذاة جسمك حتى استقامة الكوع بالكامل.'
        }
      ]
    },
    {
      id: 'day-6',
      dayName: 'الخميس',
      shortType: 'Lower',
      title: 'Lower + Core — سفلي وبطن',
      subtitle: 'خلفيات • أماميات • بطات • بطن وجوانب',
      warmupKey: 'lower',
      isRest: false,
      primaryMuscles: ['hamstrings', 'quads', 'calves', 'abs', 'obliques'],
      secondaryMuscles: ['adductors'],
      exercises: [
        {
          id: 'lower_db_rdl',
          name: 'رفعة ميتة رومانية بالدمبل (RDL)',
          sets: 4,
          reps: '8-10',
          rest: 120,
          tool: 'دمبل',
          muscle: 'hamstrings',
          secondary: [],
          cue: 'توقف بمجرد أن يتوقف الحوض عن الرجوع للخلف، ثم ادفع بقوة للأمام.'
        },
        {
          id: 'lower_walking_lunges',
          name: 'طعن ثابت أو متحرك بالدمبل (Lunges)',
          sets: 3,
          reps: '10-12',
          rest: 90,
          tool: 'دمبل',
          muscle: 'quads',
          secondary: ['hamstrings', 'adductors'],
          cue: 'خطوة متوسطة، حافظ على ثبات الركبة بمحاذاة مشط القدم.'
        },
        {
          id: 'lower_cable_pull_through',
          name: 'سحب خلفي بين الساقين بالحبل (Pull-Through)',
          sets: 3,
          reps: '12-15',
          rest: 75,
          tool: 'كيبل حبل',
          muscle: 'hamstrings',
          secondary: ['adductors'],
          cue: 'اثنِ من الحوض فقط وليس من الذراعين واعصر المؤخرة والخلفيات عند الوقوف.'
        },
        {
          id: 'lower_seated_calf_raise',
          name: 'بطات جالس بالدمبل على الركبتين',
          sets: 4,
          reps: '15-20',
          rest: 60,
          tool: 'دمبل + بنش',
          muscle: 'calves',
          secondary: [],
          cue: 'ضع الدمبل على الفخذين وارفع الكعب ببطء مع ثبات ثانية بالأعلى.'
        },
        {
          id: 'lower_cable_woodchop',
          name: 'لف الجوانب بالكيبل (Cable Woodchopper)',
          sets: 3,
          reps: '12-15',
          rest: 60,
          tool: 'كيبل سنجل',
          muscle: 'obliques',
          secondary: ['abs'],
          cue: 'حرّك القفص الصدري بذراعين شبه مستقيمتين مع ثبات الحوض.'
        },
        {
          id: 'lower_leg_raises',
          name: 'رفع أرجل للبطن على البنش',
          sets: 3,
          reps: '12-15',
          rest: 60,
          tool: 'وزن الجسم',
          muscle: 'abs',
          secondary: ['obliques'],
          cue: 'الزم أسفل الظهر بالبنش وارفع الحوض قليلاً في نهاية الحركة.'
        }
      ]
    },
    {
      id: 'day-7',
      dayName: 'الجمعة',
      shortType: 'راحة',
      title: 'Rest — يوم راحة واستشفاء',
      subtitle: 'راحة تامة وتحضير للأسبوع الجديد',
      warmupKey: 'rest',
      isRest: true,
      primaryMuscles: [],
      secondaryMuscles: [],
      exercises: []
    }
  ];

  const SWAP_LIBRARY = {
    chest: [
      { name: 'ضغط صدر مستوي دمبل', tool: 'دمبل + بنش', reps: '8-12', rest: 120, cue: 'ثبّت الأكتاف للخلف وانزل بتحكم.' },
      { name: 'تفتيح صدر دمبل مستوي', tool: 'دمبل + بنش', reps: '12-15', rest: 75, cue: 'افتح بذراعين شبه مثنيتين دون مبالغة بالنزول.' },
      { name: 'تفتيح صدر كيبل سنجل', tool: 'كيبل سنجل', reps: '12-15', rest: 75, cue: 'اعصر الصدر في المنتصف مع ثبات الجذع.' },
      { name: 'ضغط (Push-Up) بتحكم بطيء', tool: 'وزن الجسم', reps: '12-20', rest: 75, cue: 'جسم مستقيم كاللوح ونزول كامل.' }
    ],
    upper_chest: [
      { name: 'ضغط صدر علوي دمبل (بنش 30°)', tool: 'دمبل + بنش', reps: '8-10', rest: 120, cue: 'كوع بزاوية 45 درجة مع تمدد كامل.' },
      { name: 'تفتيح صدر علوي دمبل', tool: 'دمبل + بنش', reps: '12-15', rest: 75, cue: 'قوس لطيف بالذراعين مع التركيز على أعلى الصدر.' },
      { name: 'تفتيح كيبل من الأسفل للأعلى', tool: 'كيبل سنجل', reps: '12-15', rest: 75, cue: 'مسار مائل للأعلى والداخل.' },
      { name: 'ضغط صدر علوي قبضة متقاربة (Squeeze Press)', tool: 'دمبل + بنش', reps: '10-12', rest: 90, cue: 'اضغط الدمبلين ببعض طوال الصعود والنزول.' }
    ],
    front_delts: [
      { name: 'ضغط أكتاف دمبل جالس', tool: 'دمبل + بنش', reps: '8-12', rest: 105, cue: 'دفع عمودي ثابت بدون تقويس أسفل الظهر.' },
      { name: 'ضغط أرنولد دمبل', tool: 'دمبل + بنش', reps: '10-12', rest: 90, cue: 'لف اليدين بسلاسة أثناء الدفع للأعلى.' },
      { name: 'رفرفة أمامي بالحبل (كيبل)', tool: 'كيبل حبل', reps: '12-15', rest: 60, cue: 'ارفع لمستوى العينين دون مرجحة.' }
    ],
    side_delts: [
      { name: 'رفرفة كتف جانبي كيبل سنجل', tool: 'كيبل سنجل', reps: '12-15', rest: 60, cue: 'توتر مستمر من البداية للنهاية.' },
      { name: 'رفرفة كتف جانبي دمبل واقف', tool: 'دمبل', reps: '12-16', rest: 60, cue: 'ارفع بزاوية 30 درجة للأمام قليلاً.' },
      { name: 'رفرفة جانبي دمبل مائل على البنش', tool: 'دمبل + بنش', reps: '12-15', rest: 60, cue: 'عزل عالٍ للكتف الجانبي بدون أي مساعدة من الجسم.' }
    ],
    rear_delts: [
      { name: 'سحب وجه بالحبل (Face Pull)', tool: 'كيبل حبل', reps: '12-15', rest: 60, cue: 'اسحب نحو الجبهة مع تدوير خارجي.' },
      { name: 'رفرفة كتف خلفي دمبل صدر مسنود', tool: 'دمبل + بنش', reps: '12-15', rest: 60, cue: 'افتح للخارج بحركة واسعة ووزن متحكم.' },
      { name: 'رفرفة خلفي كيبل سنجل عكسي', tool: 'كيبل سنجل', reps: '12-15', rest: 60, cue: 'اسحب بمسار أفقي للخلف مع ثبات لوح الكتف.' }
    ],
    triceps: [
      { name: 'ترايسبس دفع لأسفل بالحبل', tool: 'كيبل حبل', reps: '10-14', rest: 75, cue: 'افتح الحبل بالأسفل مع تثبيت الكوع.' },
      { name: 'ترايسبس خلف الرأس بالحبل', tool: 'كيبل حبل', reps: '10-14', rest: 75, cue: 'تمدد عميق للرأس الطويل.' },
      { name: 'ترايسبس جمجمة بالدمبل (Skull Crushers)', tool: 'دمبل + بنش', reps: '10-12', rest: 75, cue: 'انزل بجانب الأذنين ببطء وافرد بالكامل.' },
      { name: 'ترايسبس سنجل كروس كيبل', tool: 'كيبل سنجل', reps: '10-14', rest: 60, cue: 'مسار مريح للمرفق وعزل ممتاز.' }
    ],
    lats: [
      { name: 'سحب عالي كيبل سنجل', tool: 'كيبل سنجل', reps: '8-12', rest: 105, cue: 'اسحب الكوع للورك.' },
      { name: 'منشار دمبل فردي على البنش', tool: 'دمبل + بنش', reps: '10-12', rest: 90, cue: 'سحب مقوس باتجاه الورك.' },
      { name: 'سحب ذراع مستقيمة بالحبل', tool: 'كيبل حبل', reps: '12-15', rest: 75, cue: 'عزل مباشر للمجنص بدون تدخل الباي.' },
      { name: 'بول أوفر دمبل على البنش (Pullover)', tool: 'دمبل + بنش', reps: '10-14', rest: 75, cue: 'تمدد عميق للقفص الصدري واللاتس.' }
    ],
    upper_back: [
      { name: 'تجديف دمبل صدر مسنود على البنش', tool: 'دمبل + بنش', reps: '8-12', rest: 105, cue: 'قرب لوحي الكتف بقوة في الأعلى.' },
      { name: 'تجديف كيبل جالس', tool: 'كيبل سنجل', reps: '8-12', rest: 105, cue: 'ثبّت الظهر واسحب لأسفل الصدر.' },
      { name: 'تجديف دمبل واقف منحني (Bent-Over Row)', tool: 'دمبل', reps: '8-12', rest: 105, cue: 'حافظ على استقامة أسفل الظهر.' }
    ],
    biceps: [
      { name: 'بايسبس دمبل على بنش مائل', tool: 'دمبل + بنش', reps: '10-12', rest: 75, cue: 'أقصى تمدد للبايسبس.' },
      { name: 'بايسبس مطرقة بالحبل', tool: 'كيبل حبل', reps: '10-14', rest: 75, cue: 'استهداف قوي للعضلة العضدية والساعد.' },
      { name: 'بايسبس كيبل سنجل واقف', tool: 'كيبل سنجل', reps: '10-14', rest: 60, cue: 'توتر ثابت طول المدى الحركي.' },
      { name: 'بايسبس تركيز دمبل جالس (Concentration)', tool: 'دمبل + بنش', reps: '10-12', rest: 60, cue: 'ثبّت الكوع على الفخذ الداخلي.' }
    ],
    quads: [
      { name: 'سكوات دمبل (Goblet Squat)', tool: 'دمبل', reps: '8-12', rest: 120, cue: 'صدر مرفوع ونزول عميق متحكم.' },
      { name: 'سكوات بلغاري بالدمبل', tool: 'دمبل + بنش', reps: '8-10', rest: 90, cue: 'تركيز هائل لكل ساق.' },
      { name: 'طعن أمامي بالدمبل (Lunges)', tool: 'دمبل', reps: '10-12', rest: 90, cue: 'تحكم بالتوازن ودفع من منتصف القدم.' },
      { name: 'صعود الصندوق/البنش بالدمبل (Step-Up)', tool: 'دمبل + بنش', reps: '10-12', rest: 90, cue: 'ادفع بالساق العلوية دون القفز بالسفلية.' }
    ],
    hamstrings: [
      { name: 'رفعة ميتة رومانية بالدمبل (RDL)', tool: 'دمبل', reps: '8-12', rest: 120, cue: 'دفع الحوض للخلف مع ظهر مستقيم.' },
      { name: 'سحب خلفي بين الساقين بالحبل', tool: 'كيبل حبل', reps: '12-15', rest: 75, cue: 'حركة من مفصل الحوض بالكامل.' },
      { name: 'ثني أرجل بالدمبل مستلقي على البنش', tool: 'دمبل + بنش', reps: '10-14', rest: 75, cue: 'امسك الدمبل بين القدمين واثنِ ببطء.' }
    ],
    adductors: [
      { name: 'سكوات سومو بالدمبل', tool: 'دمبل', reps: '12-15', rest: 75, cue: 'وقفة واسعة وعصر للداخل.' },
      { name: 'طعن جانبي بالدمبل (Side Lunges)', tool: 'دمبل', reps: '10-12', rest: 75, cue: 'انزل على ساق ومدد الساق الأخرى بالكامل.' },
      { name: 'سحب ضامة بالكيبل (حزام كاحل/مقبض)', tool: 'كيبل سنجل', reps: '12-15', rest: 60, cue: 'سحب جانبي للداخل بتحكم تام.' }
    ],
    calves: [
      { name: 'بطات واقف فردي بالدمبل', tool: 'دمبل', reps: '12-18', rest: 60, cue: 'توقف ثانية بالأسفل لمنع الارتداد.' },
      { name: 'بطات جالس بالدمبل على الركبتين', tool: 'دمبل + بنش', reps: '15-20', rest: 60, cue: 'انقباض كامل في الأعلى.' },
      { name: 'بطات واقف بكلتا القدمين على حافة', tool: 'دمبل', reps: '15-20', rest: 60, cue: 'مدى حركي كامل وببطء.' }
    ],
    abs: [
      { name: 'طحن بطن بالكيبل (Cable Crunch)', tool: 'كيبل حبل', reps: '12-15', rest: 60, cue: 'قوّس البطن للداخل ولا تنحنِ من الورك.' },
      { name: 'رفع أرجل للبطن على البنش', tool: 'وزن الجسم', reps: '12-15', rest: 60, cue: 'تحكم بالنزول بدون تقويس أسفل الظهر.' },
      { name: 'بلانك ثابت (Plank)', tool: 'وزن الجسم', reps: '45-60ث', rest: 60, cue: 'شد البطن والمؤخرة كخط مستقيم.' }
    ],
    obliques: [
      { name: 'لف الجوانب بالكيبل (Woodchopper)', tool: 'كيبل سنجل', reps: '12-15', rest: 60, cue: 'لف من الجذع مع ثبات الحوض.' },
      { name: 'بلانك جانبي (Side Plank)', tool: 'وزن الجسم', reps: '30-45ث', rest: 45, cue: 'ارفع الحوض بعيداً عن الأرض.' },
      { name: 'انحناء جانبي كيبل سنجل', tool: 'كيبل سنجل', reps: '12-15', rest: 60, cue: 'انحنِ للجانب فقط دون التفاف.' }
    ]
  };

  const FLASH_BADGES = [
    { id: 'first_spark', icon: '⚡', name: 'الشرارة الأولى', desc: 'إتمام أول حصة تدريبية', check: (s) => s.totalSessions >= 1 },
    { id: 'week_warrior', icon: '🔥', name: 'انطلاقة الأسبوع', desc: 'إتمام 5 حصص تدريبية', check: (s) => s.totalSessions >= 5 },
    { id: 'pr_hunter', icon: '🏆', name: 'صائد الأرقام', desc: 'تسجيل 5 أرقام قياسية', check: (s) => s.totalPRs >= 5 },
    { id: 'iron_ton', icon: '🏋️', name: 'رافع الأطنان', desc: 'رفع 25,000 كجم إجمالي', check: (s) => s.totalVolume >= 25000 },
    { id: 'streak_4', icon: '💎', name: 'التزام حديدي', desc: 'سلسلة التزام 4 أسابيع', check: (s) => s.streakWeeks >= 4 },
    { id: 'flash_legend', icon: '👑', name: 'أسطورة فلاش', desc: 'إتمام 30 حصة تدريبية', check: (s) => s.totalSessions >= 30 }
  ];

  function getDefaultPlanClone() {
    return JSON.parse(JSON.stringify(DEFAULT_PLAN));
  }

  function getWarmup(key) {
    return WARMUPS[key] || WARMUPS.push;
  }

  function getMuscleLabel(key) {
    return MUSCLE_LABELS[key] || key;
  }

  function getSwapsForMuscle(muscleKey, excludeName) {
    const list = SWAP_LIBRARY[muscleKey] || [];
    if (!excludeName) return list;
    return list.filter((item) => item.name !== excludeName);
  }

  window.FLASH_DATA = {
    MUSCLE_LABELS,
    DEFAULT_PLATES,
    DELOAD_WEEKS,
    WARMUPS,
    DEFAULT_PLAN,
    SWAP_LIBRARY,
    FLASH_BADGES,
    getDefaultPlanClone,
    getWarmup,
    getMuscleLabel,
    getSwapsForMuscle
  };
})();
