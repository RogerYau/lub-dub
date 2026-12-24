export type TeachingId =
  | "normal"
  | "as"
  | "mr"
  | "ar"
  | "sinus"
  | "mobitz"
  | "af"
  | "flutter"
  | "svt"
  | "complete"
  | "ms"
  | "brady"
  | "tachy"
  | "first"
  | "mobitz2"
  | "tr"
  | "ps"
  | "s3"
  | "s4"
  | "vt"
  | "vf"
  | "rbbb"
  | "lbbb"
  | "split"
  | "fixedsplit"
  | "mvp"
  | "pda"
  | "rub"
  | "anterior"
  | "inferior"
  | "pericarditis"
  | "hyperk"
  | "hypok"
  | "record";

export interface Teaching {
  overview: string;
  mechanism: string;
  features: { label: string; detail: string }[];
  exam: string;
  comparison?: { id: TeachingId; label: string; detail: string };
  sources: { title: string; url: string }[];
}

const merck =
  "https://www.msdmanuals.com/professional/cardiovascular-disorders/";
const auscultation = {
  title: "Merck Manual — Cardiac auscultation",
  url: merck + "approach-to-the-cardiac-patient/cardiac-auscultation",
};
const valve = (title: string, slug: string) => ({
  title: "Merck Manual — " + title,
  url: merck + "valvular-disorders/" + slug,
});
const rhythm = (title: string, slug: string) => ({
  title: "MSD Manual — " + title,
  url:
    "https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/" +
    slug,
});
const avBlock = rhythm("Atrioventricular block", "atrioventricular-block");
const ecg = {
  title: "LITFL — ECG rhythm evaluation",
  url: "https://litfl.com/ecg-rhythm-evaluation/",
};

export const teaching: Record<TeachingId, Teaching> = {
  normal: {
    overview:
      "The two familiar heart sounds mark transitions between filling and ejection. Listen for S1 (lub), then S2 (dub), followed by the quiet filling interval.",
    mechanism:
      "Ventricular contraction raises pressure and closes the mitral and tricuspid valves, producing S1. The pale cords (chordae tendineae) connect these valves to the red papillary muscles. As the muscles contract, the cords help keep the leaflets from bulging back into the atria. Ejection follows. As ventricular pressure declines, the aortic and pulmonary valves close and generate S2. Both sounds arise from vibrations associated with valve closure and changing blood flow.",
    features: [
      {
        label: "S1 — systole starts",
        detail:
          "Usually most prominent near the apex; follows ventricular electrical activation.",
      },
      {
        label: "S2 — diastole starts",
        detail:
          "Usually clearer at the upper sternal borders. Its aortic and pulmonary components can separate slightly during inspiration.",
      },
      {
        label: "Quiet intervals",
        detail:
          "At rest, diastolic filling usually lasts longer than systolic ejection.",
      },
    ],
    exam: "Identify the sounds first, then locate any extra sound between them. The carotid pulse rises during systole, helping distinguish S1 from S2.",
    comparison: {
      id: "as",
      label: "Aortic stenosis",
      detail:
        "A crescendo–decrescendo murmur fills part of the normally quiet systolic interval.",
    },
    sources: [auscultation],
  },
  as: {
    overview:
      "Aortic stenosis produces a systolic ejection murmur, often harsh and rising then falling in intensity. Its shape reflects the changing velocity of forward flow during ejection.",
    mechanism:
      "The narrowed aortic valve obstructs blood leaving the left ventricle. As flow accelerates through the restricted opening and then slows, turbulent vibrations become louder and quieter. The ventricle faces an increased pressure load.",
    features: [
      {
        label: "Timing",
        detail:
          "Starts after S1 and finishes before or near S2, during ventricular ejection.",
      },
      {
        label: "Shape",
        detail:
          "Crescendo–decrescendo; later peaking can suggest greater obstruction.",
      },
      {
        label: "Best heard",
        detail:
          "Right second intercostal space beside the sternum, with the diaphragm.",
      },
      {
        label: "Radiation",
        detail: "Classically travels towards the neck and carotid arteries.",
      },
    ],
    exam: "A harsh systolic murmur radiating to the carotids is the classic clue. A slow-rising, low-volume carotid pulse and reduced aortic component of S2 can accompany severe disease.",
    comparison: {
      id: "mr",
      label: "Mitral regurgitation",
      detail:
        "Usually extends through systole with less variation in loudness and is heard towards the apex and axilla.",
    },
    sources: [valve("Aortic stenosis", "aortic-stenosis")],
  },
  mr: {
    overview:
      "Mitral regurgitation often gives a blowing murmur that occupies the entire systolic interval, from S1 to S2. Listen for its sustained character.",
    mechanism:
      "The mitral valve fails to seal as the left ventricle contracts. Ventricular pressure exceeds left atrial pressure through systole, so blood leaks backwards into the atrium while forward ejection into the aorta also occurs.",
    features: [
      {
        label: "Timing",
        detail:
          "Classically pansystolic (holosystolic), beginning with S1 and persisting to S2.",
      },
      {
        label: "Shape",
        detail:
          "Often relatively even in intensity, with a higher-pitched blowing quality.",
      },
      {
        label: "Best heard",
        detail:
          "Over the apex, typically with the diaphragm and the patient in the left lateral position.",
      },
      {
        label: "Radiation",
        detail:
          "Commonly towards the left axilla; the direction can vary with the regurgitant jet.",
      },
    ],
    exam: "An apical pansystolic murmur radiating towards the axilla is characteristic. Some forms are late systolic or vary in shape, so the classic pattern is a starting point.",
    comparison: {
      id: "as",
      label: "Aortic stenosis",
      detail: "An ejection murmur swells and recedes between S1 and S2.",
    },
    sources: [valve("Mitral regurgitation", "mitral-regurgitation")],
  },
  ar: {
    overview:
      "Aortic regurgitation typically causes a soft, high-frequency blowing murmur immediately after S2. Listen to the falling intensity as diastole progresses.",
    mechanism:
      "The aortic valve leaks when it should be closed. During diastole, aortic pressure is greater than left ventricular pressure and blood flows back into the ventricle. The pressure difference generally decreases as the ventricle fills.",
    features: [
      {
        label: "Timing",
        detail: "Early diastole, beginning at the aortic component of S2.",
      },
      {
        label: "Shape",
        detail: "Decrescendo, usually high-pitched and blowing.",
      },
      {
        label: "Best heard",
        detail:
          "Often along the left sternal border, with the diaphragm, leaning forward at the end of expiration.",
      },
      {
        label: "Transmission",
        detail:
          "May extend down the sternal border. Aortic root disease may be louder on the right.",
      },
    ],
    exam: "An early diastolic fading murmur suggests regurgitation through a semilunar valve. A wide pulse pressure and bounding pulse can accompany chronic aortic regurgitation.",
    comparison: {
      id: "mr",
      label: "Mitral regurgitation",
      detail:
        "Both involve a leaking left-sided valve, but their characteristic murmurs occupy different phases of the cycle.",
    },
    sources: [valve("Aortic regurgitation", "aortic-regurgitation")],
  },
  sinus: {
    overview:
      "Sinus rhythm originates in the sinoatrial (SA) node and is conducted through the atria and ventricles in sequence. Follow each P wave to its QRS complex.",
    mechanism:
      "The SA node initiates atrial depolarisation. Conduction slows through the AV node before reaching the His–Purkinje system, which rapidly distributes the impulse through the ventricles.",
    features: [
      {
        label: "Rate and rhythm",
        detail:
          "Normal resting adult sinus rate is 60–100 beats per minute. RR spacing is usually fairly regular and may vary with respiration.",
      },
      {
        label: "P waves",
        detail:
          "A consistent sinus P wave precedes every QRS, normally upright in lead II.",
      },
      {
        label: "PR interval",
        detail: "Typically 120–200 ms, measured from P onset to QRS onset.",
      },
      {
        label: "QRS",
        detail:
          "Typically narrow, under 120 ms with normal ventricular conduction.",
      },
    ],
    exam: "Check atrial activity, ventricular spacing and their relationship. A normal rate alone cannot distinguish sinus rhythm from every other regular rhythm.",
    comparison: {
      id: "mobitz",
      label: "Mobitz I",
      detail:
        "The atrial rhythm continues, but the PR intervals change and a beat fails to conduct.",
    },
    sources: [
      ecg,
      {
        title: "Merck Manual — Overview of arrhythmias",
        url:
          merck +
          "overview-of-arrhythmias-and-conduction-disorders/overview-of-arrhythmias",
      },
    ],
  },
  mobitz: {
    overview:
      "Mobitz type I second-degree AV block, also called Wenckebach, produces groups of conducted beats separated by a pause. Track the changing delay before each QRS.",
    mechanism:
      "Conduction commonly becomes progressively slower through the AV node until one atrial impulse fails to pass. The conduction system recovers during the pause and the next impulse travels with a shorter delay, restarting the sequence.",
    features: [
      {
        label: "Rate and rhythm",
        detail:
          "Atrial rhythm remains regular; ventricular beats form repeating groups with pauses.",
      },
      {
        label: "P waves",
        detail:
          "P waves continue across the pause, including one without a following QRS.",
      },
      {
        label: "PR interval",
        detail:
          "Progressively lengthens before the missed beat, then resets to the shortest interval.",
      },
      {
        label: "QRS",
        detail:
          "Usually narrow in AV nodal block; occasionally wide if conduction disease is present.",
      },
    ],
    exam: "Find the P wave during the pause and compare PR intervals across the group. The changing PR is central to this classic pattern.",
    comparison: {
      id: "complete",
      label: "Complete heart block",
      detail:
        "The ventricular escape rhythm continues independently and has no recurring conducted PR sequence.",
    },
    sources: [avBlock],
  },
  af: {
    overview:
      "Atrial fibrillation produces irregular ventricular spacing with no discrete sinus P waves. Inspect multiple consecutive RR intervals to appreciate the unpredictability.",
    mechanism:
      "Rapid, disorganised electrical activity spreads through the atria. Atrial contraction becomes ineffective and the AV node allows impulses through at varying intervals. Conduction to the ventricles therefore varies from beat to beat.",
    features: [
      {
        label: "Rate and rhythm",
        detail:
          "Typically irregularly irregular RR intervals. Ventricular rate may be slow, normal or fast. The simulated sequence repeats when looped.",
      },
      {
        label: "Atrial activity",
        detail:
          "No reproducible P waves; the baseline may show fine or coarse fibrillatory activity.",
      },
      {
        label: "PR interval",
        detail: "Cannot be measured because distinct P waves are absent.",
      },
      {
        label: "QRS",
        detail: "Often narrow if ventricular conduction is normal.",
      },
    ],
    exam: "The combination of absent consistent P waves and unpredictable ventricular intervals is the classic recognition pattern. Examine a long enough strip to distinguish irregularity from isolated premature beats.",
    comparison: {
      id: "flutter",
      label: "Atrial flutter",
      detail:
        "Flutter has organised repeating atrial waves and may have regular ventricular spacing with a fixed conduction ratio.",
    },
    sources: [rhythm("Atrial fibrillation", "atrial-fibrillation")],
  },
  flutter: {
    overview:
      "Atrial flutter is an organised rapid atrial rhythm. In this example the ventricles respond to every fourth atrial cycle, so they beat at a much slower rate.",
    mechanism:
      "A large re-entry circuit repeatedly activates the atria. In typical flutter the circuit travels around the tricuspid valve region. The AV node filters the rapid atrial impulses and only some activate the ventricles.",
    features: [
      {
        label: "Rate and rhythm",
        detail:
          "Atrial rate commonly near 300 per minute. At 4:1 conduction the ventricular rate is approximately 75.",
      },
      {
        label: "Atrial activity",
        detail:
          "Repeating sawtooth flutter waves, often most obvious in the inferior leads.",
      },
      {
        label: "PR interval",
        detail:
          "Conventional sinus PR is unavailable; count flutter cycles for each QRS instead.",
      },
      {
        label: "QRS",
        detail:
          "Often narrow. Ventricular spacing is regular with a fixed conduction ratio.",
      },
    ],
    exam: "Flutter with 2:1 conduction often gives a regular ventricular rate near 150. Search for atrial waves hidden within QRS complexes or T waves.",
    comparison: {
      id: "af",
      label: "Atrial fibrillation",
      detail: "Fibrillation lacks the organised, repeating flutter pattern.",
    },
    sources: [
      rhythm("Atrial flutter", "atrial-flutter"),
      {
        title: "LITFL — Atrial flutter ECG",
        url: "https://litfl.com/atrial-flutter-ecg-library/",
      },
    ],
  },
  svt: {
    overview:
      "This regular narrow-complex supraventricular tachycardia (SVT) has rapid, evenly spaced ventricular beats. Separate P waves are difficult to identify.",
    mechanism:
      "A repeating electrical circuit involving the AV node is one common mechanism, as in AV nodal re-entry or AV re-entry via an accessory pathway. Other atrial mechanisms can give similar traces. Rapid conduction through the usual ventricular pathways preserves a narrow QRS.",
    features: [
      {
        label: "Rate and rhythm",
        detail:
          "Rapid and regular; re-entrant SVT commonly produces rates around 150–250 per minute.",
      },
      {
        label: "P waves",
        detail:
          "May be hidden in the QRS or appear immediately before or after it.",
      },
      {
        label: "PR interval",
        detail:
          "Often difficult to measure without a clear preceding atrial wave.",
      },
      {
        label: "QRS",
        detail: "Usually less than 120 ms with normal ventricular conduction.",
      },
    ],
    exam: "Describe the rate, regularity and narrow complexes first. An abrupt onset and offset would favour a re-entrant mechanism, although this strip alone cannot determine the exact circuit.",
    comparison: {
      id: "flutter",
      label: "Atrial flutter",
      detail:
        "A fixed 2:1 flutter conduction pattern can also appear as a regular narrow tachycardia.",
    },
    sources: [
      rhythm(
        "Re-entrant supraventricular tachycardias",
        "reentrant-paroxysmal-supraventricular-tachycardias-svt",
      ),
      ecg,
    ],
  },
  complete: {
    overview:
      "Complete heart block is third-degree AV block. Two rhythms coexist: atrial activation continues while a slower escape rhythm activates the ventricles independently.",
    mechanism:
      "No atrial impulse conducts to the ventricles through the AV conduction system. A subsidiary pacemaker below the block initiates ventricular activation. Without a fixed relationship between atrial and ventricular impulses, their electrical and mechanical timing drifts.",
    features: [
      {
        label: "Rate and rhythm",
        detail:
          "Atrial and ventricular rhythms may each be regular, with P waves generally faster than QRS complexes.",
      },
      {
        label: "P waves",
        detail:
          "March through the recording and may overlap QRS complexes or T waves.",
      },
      {
        label: "PR interval",
        detail:
          "Varies without a recurring relationship because P waves do not drive the escape beats.",
      },
      {
        label: "QRS",
        detail:
          "May be narrow with a junctional escape or wide with a ventricular escape.",
      },
    ],
    exam: "Track P–P and R–R intervals separately. Determine whether any stable atrial-to-ventricular conduction exists before identifying complete block.",
    comparison: {
      id: "mobitz",
      label: "Mobitz I",
      detail:
        "Several atrial impulses still conduct and exhibit a recognisable PR progression.",
    },
    sources: [avBlock],
  },
  ms: {
    overview:
      "The classic mitral stenosis pattern has a prominent S1, an opening snap after S2 and a low-pitched rumble during ventricular filling. This simulation illustrates their timing.",
    mechanism:
      "A narrowed mitral valve restricts forward flow from the left atrium to the left ventricle. The resulting atrial pressure load drives turbulent flow during diastole. When mobile valve leaflets abruptly tense during opening, they can produce a snap.",
    features: [
      {
        label: "Timing",
        detail:
          "The opening snap follows S2; the rumble occupies part of diastole.",
      },
      {
        label: "Shape",
        detail:
          "Low-frequency rumble, sometimes louder just before S1 with atrial contraction in sinus rhythm.",
      },
      {
        label: "Best heard",
        detail:
          "The diastolic rumble is best heard with the bell lightly applied at the apex, in the left lateral position. The opening snap is higher-pitched and may be clearer with the diaphragm at the lower left sternal border.",
      },
      {
        label: "Variation",
        detail:
          "A calcified immobile valve may lack a snap or loud S1. Presystolic accentuation can disappear in atrial fibrillation.",
      },
    ],
    exam: "Distinguish a brief opening snap followed by a low rumble from the higher-frequency early diastolic murmur of aortic regurgitation. Clinical recordings and echocardiography are needed for assessment; synthesised audio illustrates the pattern.",
    comparison: {
      id: "ar",
      label: "Aortic regurgitation",
      detail:
        "Aortic regurgitation typically begins at S2 and fades with a blowing quality.",
    },
    sources: [valve("Mitral stenosis", "mitral-stenosis"), auscultation],
  },
  brady: {
    overview:
      "Sinus bradycardia preserves normal atrial-to-ventricular activation at a slower adult resting rate.",
    mechanism:
      "The SA node initiates impulses less frequently. Each impulse still passes through the atria and AV conduction system to activate the ventricles.",
    features: [
      {
        label: "Rate and rhythm",
        detail:
          "Generally regular, below 60 beats per minute in an adult at rest. The teaching strip uses 48 bpm.",
      },
      {
        label: "P waves",
        detail: "Each QRS is preceded by a consistent sinus P wave.",
      },
      {
        label: "PR interval",
        detail: "Often normal and constant, 120–200 ms.",
      },
      {
        label: "QRS",
        detail: "Usually narrow with intact ventricular conduction.",
      },
    ],
    exam: "A slow rate may be physiological during sleep or athletic conditioning. Symptoms, medications and clinical circumstances guide interpretation. The illustrated strip demonstrates uncomplicated sinus bradycardia.",
    comparison: {
      id: "first",
      label: "First-degree AV block",
      detail:
        "First-degree AV block has a prolonged PR interval and may occur at any sinus rate.",
    },
    sources: [
      {
        title: "LITFL — Sinus bradycardia",
        url: "https://litfl.com/sinus-bradycardia-ecg-library/",
      },
      ecg,
    ],
  },
  tachy: {
    overview:
      "Sinus tachycardia retains the usual sinus P–QRS sequence at an increased adult resting rate.",
    mechanism:
      "Increased SA node automaticity shortens the interval between atrial impulses. Each impulse normally conducts through the AV node to the ventricles.",
    features: [
      {
        label: "Rate and rhythm",
        detail:
          "Generally regular, above 100 beats per minute in an adult at rest. The teaching strip uses 120 bpm.",
      },
      {
        label: "P waves",
        detail:
          "Sinus P waves precede QRS complexes and can overlap earlier T waves at higher rates.",
      },
      {
        label: "PR interval",
        detail: "Measurable and typically constant in this simulated example.",
      },
      {
        label: "QRS",
        detail: "Usually narrow with normal ventricular conduction.",
      },
    ],
    exam: "Look for sinus P waves and consider physiological or clinical drivers such as exertion, fever or pain. Gradual rate changes can help distinguish sinus tachycardia from re-entrant SVT.",
    comparison: {
      id: "svt",
      label: "Regular narrow-complex SVT",
      detail:
        "Re-entrant SVT may conceal the P waves and often begins and ends abruptly.",
    },
    sources: [
      {
        title: "LITFL — Normal sinus rhythm",
        url: "https://litfl.com/normal-sinus-rhythm-ecg-library/",
      },
      ecg,
    ],
  },
  first: {
    overview:
      "First-degree AV block produces a prolonged delay between atrial and ventricular activation. Every P wave still conducts.",
    mechanism:
      "Conduction from atria to ventricles is delayed, commonly within the AV node. The delay extends the PR interval without interrupting ventricular activation.",
    features: [
      {
        label: "Rate and rhythm",
        detail:
          "Atrial and ventricular rates match with one QRS per sinus impulse.",
      },
      { label: "P waves", detail: "Each P wave is followed by a QRS complex." },
      {
        label: "PR interval",
        detail:
          "Longer than 200 ms. The teaching strip uses a constant PR of 260 ms.",
      },
      {
        label: "QRS",
        detail:
          "May be narrow or wide depending on accompanying conduction abnormalities.",
      },
    ],
    exam: "Measure from the beginning of P to the beginning of QRS. At 25 mm/s, five small squares equal 200 ms. First-degree block alone does not reduce the ventricular rate.",
    comparison: {
      id: "mobitz",
      label: "Mobitz I",
      detail:
        "Mobitz I has changing PR intervals and intermittent nonconducted P waves.",
    },
    sources: [avBlock],
  },
  mobitz2: {
    overview:
      "Mobitz type II second-degree AV block produces intermittent nonconducted atrial impulses with unchanged PR intervals in conducted beats.",
    mechanism:
      "Intermittent failure of conduction, usually in the His–Purkinje system, prevents some atrial impulses from activating the ventricles. Other impulses conduct with a stable PR interval.",
    features: [
      {
        label: "Rate and rhythm",
        detail:
          "Regular atrial timing with intermittent ventricular pauses. The teaching strip uses an atrial rate of 72 bpm.",
      },
      {
        label: "P waves",
        detail:
          "Sinus P waves continue on time, including those without a subsequent QRS.",
      },
      {
        label: "PR interval",
        detail:
          "Conducted PR intervals remain unchanged before and after the pause in this example.",
      },
      {
        label: "QRS",
        detail:
          "Often wide from associated conduction disease, though narrow complexes can also occur.",
      },
    ],
    exam: "Compare conducted PR intervals on both sides of a dropped QRS. A 2:1 AV block alone cannot establish Mobitz subtype. True Mobitz II carries a risk of progression to complete block and warrants prompt clinical evaluation.",
    comparison: {
      id: "mobitz",
      label: "Mobitz I",
      detail:
        "Mobitz I classically shows progressive PR lengthening and a shorter PR following the pause.",
    },
    sources: [avBlock],
  },
  tr: {
    overview:
      "The classic pattern is a sustained systolic murmur at the lower left sternal edge.",
    mechanism:
      "During ventricular contraction, incomplete tricuspid valve closure permits backward flow from the right ventricle into the right atrium.",
    features: [
      { label: "Timing", detail: "Classically holosystolic, from S1 to S2." },
      { label: "Location", detail: "Lower left sternal edge or epigastrium." },
      {
        label: "Inspiration",
        detail: "Often becomes louder as right-sided venous return increases.",
      },
    ],
    exam: "Compare the clinical location and response to inspiration. Synthetic audio demonstrates timing; clinical examination and echocardiography establish the cause.",
    comparison: {
      id: "mr",
      label: "Mitral regurgitation",
      detail:
        "The classic mitral murmur is apical and may radiate to the axilla.",
    },
    sources: [valve("Tricuspid regurgitation", "tricuspid-regurgitation")],
  },
  ps: {
    overview:
      "A narrowed pulmonary valve produces a systolic ejection murmur that rises and falls.",
    mechanism:
      "Obstruction to forward flow from the right ventricle through the pulmonary valve increases ejection turbulence and right ventricular pressure.",
    features: [
      { label: "Timing", detail: "Occurs between S1 and S2 during ejection." },
      { label: "Location", detail: "Upper left sternal edge." },
      {
        label: "Inspiration",
        detail: "The murmur may become louder with inspiration.",
      },
      {
        label: "S2",
        detail: "Prolonged right ventricular ejection can delay P2.",
      },
    ],
    exam: "Location and respiratory response help distinguish this clinical murmur from aortic stenosis. The synthetic pattern illustrates ejection timing.",
    comparison: {
      id: "as",
      label: "Aortic stenosis",
      detail:
        "The classic aortic murmur is loudest at the upper right sternal edge and travels towards the carotids.",
    },
    sources: [valve("Pulmonary stenosis", "pulmonary-stenosis")],
  },
  s3: {
    overview:
      "S3 is an additional low-frequency heart sound shortly after S2 during early ventricular filling.",
    mechanism:
      "Rapid passive filling produces vibrations within the ventricle.",
    features: [
      { label: "Timing", detail: "Early diastole, after S2." },
      { label: "Quality", detail: "Low-pitched brief sound." },
      {
        label: "Clinical context",
        detail:
          "May be physiological in children, younger adults and during pregnancy; in older adults it can accompany ventricular dysfunction.",
      },
    ],
    exam: "Listen with the bell lightly applied at the apex for a left ventricular S3. The simulation demonstrates sound timing; an actual finding requires clinical interpretation.",
    comparison: {
      id: "s4",
      label: "Fourth heart sound",
      detail: "S4 occurs just before S1 during late filling.",
    },
    sources: [auscultation],
  },
  s4: {
    overview:
      "S4 is a low-frequency additional heart sound immediately preceding S1.",
    mechanism:
      "Atrial contraction drives blood into a relatively stiff ventricle, producing vibrations during late ventricular filling.",
    features: [
      { label: "Timing", detail: "Late diastole, before S1." },
      { label: "Quality", detail: "Brief and low-pitched." },
      {
        label: "Atrial activity",
        detail:
          "Depends on effective atrial contraction and is absent in atrial fibrillation.",
      },
    ],
    exam: "Listen with the bell lightly applied near the apex for a left ventricular S4. The simulated audio illustrates timing; the clinical cause depends on patient assessment.",
    comparison: {
      id: "s3",
      label: "Third heart sound",
      detail: "S3 follows S2 during early passive filling.",
    },
    sources: [auscultation],
  },
  vt: {
    overview:
      "The illustrated ventricular tachycardia has rapid, organised wide complexes with a repeated shape.",
    mechanism:
      "An abnormal ventricular rhythm, often driven by re-entry, activates the ventricles rapidly through an abnormal activation sequence.",
    features: [
      {
        label: "Rate and rhythm",
        detail: "Fast, usually fairly regular ventricular activity.",
      },
      {
        label: "QRS",
        detail: "Typically broad with similar morphology from beat to beat.",
      },
      {
        label: "Atrial activity",
        detail:
          "Independent atrial activity may be present but can be difficult to identify.",
      },
    ],
    exam: "A real broad-complex tachycardia requires urgent assessment. This illustration does not establish exact circuit or pulse status; supraventricular tachycardia with aberrant conduction can resemble VT.",
    comparison: {
      id: "svt",
      label: "Regular narrow-complex SVT",
      detail:
        "Normal routes of ventricular conduction usually produce a narrow QRS.",
    },
    sources: [rhythm("Ventricular tachycardia", "ventricular-tachycardia-vt")],
  },
  vf: {
    overview:
      "The illustrated trace is chaotic and lacks identifiable organised ventricular complexes.",
    mechanism:
      "Disorganised ventricular activation prevents coordinated contraction and effective circulation.",
    features: [
      {
        label: "Activity",
        detail: "Irregular waves of varying shape and amplitude.",
      },
      { label: "QRS", detail: "No discrete, recurring QRS complexes." },
      { label: "Intervals", detail: "No discrete P waves or QRS complexes for PR or RR measurement." },
      {
        label: "Circulation",
        detail: "True ventricular fibrillation causes cardiac arrest.",
      },
    ],
    exam: "In an actual collapse, immediate emergency assessment and resuscitation are essential. The synthetic trace illustrates VF; artefact can resemble it on a monitor.",
    comparison: {
      id: "vt",
      label: "Monomorphic ventricular tachycardia",
      detail: "Monomorphic VT has recurring organised wide complexes.",
    },
    sources: [
      rhythm("Ventricular fibrillation", "ventricular-fibrillation-vf"),
    ],
  },
  rbbb: {
    overview:
      "Right bundle branch block delays activation of the right ventricle. Sinus rhythm can continue with a widened QRS.",
    mechanism:
      "Activation travels promptly down the left bundle, then reaches the right ventricle by slower propagation through ventricular tissue.",
    features: [
      {
        label: "QRS duration",
        detail: "Complete RBBB has QRS duration of at least 120 ms in adults.",
      },
      {
        label: "Clinical V1 morphology",
        detail: "Often an rsR′ or rSR′ shape, with a prominent terminal R′.",
      },
      {
        label: "Clinical lateral leads",
        detail: "A broad terminal S wave is typical in leads I and V6.",
      },
    ],
    exam: "The illustrative strip shows prolonged ventricular activation. Clinical recognition of bundle branch side requires comparison of appropriate leads on a 12-lead ECG.",
    comparison: {
      id: "lbbb",
      label: "Left bundle branch block",
      detail:
        "LBBB delays activation of the left ventricle and produces different chest and lateral lead morphology.",
    },
    sources: [
      {
        title: "LITFL — Right bundle branch block",
        url: "https://litfl.com/right-bundle-branch-block-rbbb-ecg-library/",
      },
    ],
  },
  lbbb: {
    overview:
      "Left bundle branch block delays activation of the left ventricle and can occur with preserved sinus rhythm.",
    mechanism:
      "The impulse travels down the right bundle, with delayed spread into the left ventricle through ventricular myocardium.",
    features: [
      {
        label: "QRS duration",
        detail: "Complete LBBB has QRS duration of at least 120 ms in adults.",
      },
      {
        label: "Clinical V1 morphology",
        detail: "Typically a predominantly negative QS or rS complex.",
      },
      {
        label: "Clinical lateral leads",
        detail:
          "Broad, sometimes notched R waves in leads I, aVL and V5–V6 are characteristic.",
      },
    ],
    exam: "The illustrative strip shows delayed ventricular activation. Examine the lead-specific morphology on a real 12-lead ECG to distinguish bundle branch blocks and assess clinical significance.",
    comparison: {
      id: "rbbb",
      label: "Right bundle branch block",
      detail:
        "RBBB commonly produces a terminal R′ in V1 and broad terminal S in lateral leads.",
    },
    sources: [
      {
        title: "LITFL — Left bundle branch block",
        url: "https://litfl.com/left-bundle-branch-block-lbbb-ecg-library/",
      },
    ],
  },
  split: {
    overview:
      "This synthetic example illustrates two closely spaced components of S2 during inspiration.",
    mechanism:
      "Inspiration increases systemic venous return and delays pulmonary valve closure relative to aortic valve closure.",
    features: [
      { label: "Timing", detail: "A2 normally precedes P2." },
      {
        label: "Respiration",
        detail:
          "The gap widens with inspiration and narrows or disappears with expiration.",
      },
      {
        label: "Best heard",
        detail: "At the upper left sternal border, where P2 is more audible.",
      },
    ],
    exam: "Listen near the upper left sternal edge. Compare inspiration and expiration clinically; a simulated inspiratory sound cannot establish respiratory variation.",
    comparison: {
      id: "fixedsplit",
      label: "Fixed wide split S2",
      detail: "The separation persists throughout breathing.",
    },
    sources: [
      {
        title: "MSD Manual — Cardiac auscultation",
        url:
          merck + "approach-to-the-cardiac-patient/cardiac-auscultation",
      },
    ],
  },
  fixedsplit: {
    overview:
      "This synthetic example illustrates a distinctly separated A2 and P2.",
    mechanism:
      "An atrial septal defect can maintain increased right ventricular flow and reduce normal respiratory variation in the timing of pulmonary valve closure.",
    features: [
      { label: "Timing", detail: "The A2–P2 gap remains wide." },
      {
        label: "Association",
        detail: "A secundum atrial septal defect is the classic association.",
      },
      {
        label: "Model limitation",
        detail:
          "This is a fixed timing snapshot. The model does not depict a septal defect or a complete respiratory cycle.",
      },
    ],
    exam: "Assess the split during both phases of breathing. A single audio loop cannot demonstrate a fixed respiratory pattern or establish the underlying lesion.",
    comparison: {
      id: "split",
      label: "Physiological splitting",
      detail: "The gap changes with breathing.",
    },
    sources: [
      {
        title: "MSD Manual — Cardiac auscultation",
        url:
          merck + "approach-to-the-cardiac-patient/cardiac-auscultation",
      },
    ],
  },
  mvp: {
    overview:
      "The synthetic example illustrates a mid-systolic click followed by a late systolic murmur.",
    mechanism:
      "Prolapsing mitral leaflets and supporting structures can abruptly tense, producing a click. Subsequent mitral leakage may produce a murmur.",
    features: [
      {
        label: "Timing",
        detail: "A sharp click precedes the late systolic murmur.",
      },
      {
        label: "Variation",
        detail:
          "Standing can move the click earlier as ventricular filling decreases.",
      },
      {
        label: "Best heard",
        detail:
          "Listen at the apex. A blowing murmur extends from the click towards S2 in this example.",
      },
    ],
    exam: "Listen at the apex. A click and late systolic murmur are classic clues, but the sound alone cannot establish prolapse.",
    comparison: {
      id: "mr",
      label: "Mitral regurgitation",
      detail: "The classic regurgitation murmur can occupy all of systole.",
    },
    sources: [
      {
        title: "MSD Manual — Cardiac auscultation",
        url:
          merck + "approach-to-the-cardiac-patient/cardiac-auscultation",
      },
    ],
  },
  pda: {
    overview:
      "This synthetic example illustrates a continuous murmur around S2.",
    mechanism:
      "Persistent patency of the ductus can allow blood to flow from the aorta into the pulmonary artery across systole and diastole.",
    features: [
      { label: "Timing", detail: "The murmur continues across S2." },
      {
        label: "Location",
        detail: "Classically loudest in the left infraclavicular area.",
      },
      {
        label: "Shape",
        detail:
          "The classic machinery-like murmur builds towards S2 and continues into diastole.",
      },
    ],
    exam: "A machinery-like continuous murmur is a classic clue. Other communications and flow conditions can cause continuous murmurs.",
    comparison: {
      id: "as",
      label: "Aortic stenosis",
      detail: "The ejection murmur is confined to systole.",
    },
    sources: [
      {
        title: "MSD Manual — Cardiac auscultation",
        url:
          merck + "approach-to-the-cardiac-patient/cardiac-auscultation",
      },
    ],
  },
  rub: {
    overview:
      "This synthetic example illustrates a scratchy sound with multiple components through the cardiac cycle.",
    mechanism:
      "Inflamed pericardial surfaces can generate friction during cardiac movement.",
    features: [
      {
        label: "Timing",
        detail:
          "A rub can have one, two or three components in different phases of the cycle.",
      },
      {
        label: "Location",
        detail:
          "Often heard along the left sternal edge with the patient leaning forward.",
      },
      {
        label: "Character",
        detail:
          "A superficial scratching or grating sound can be heard in separated components.",
      },
    ],
    exam: "The number and intensity of components can vary. A scratchy sound alone cannot identify the cause of a clinical rub.",
    comparison: {
      id: "pda",
      label: "Patent ductus arteriosus",
      detail:
        "A continuous flow murmur typically has a sustained machinery-like quality.",
    },
    sources: [
      {
        title: "MSD Manual — Cardiac auscultation",
        url:
          merck + "approach-to-the-cardiac-patient/cardiac-auscultation",
      },
    ],
  },
  anterior: {
    overview:
      "The representative simulated strip illustrates ST elevation. Clinical localisation requires a full ECG.",
    mechanism:
      "Acute myocardial ischaemia can alter electrical currents in the affected myocardium, creating ST segment displacement.",
    features: [
      {
        label: "Lead distribution",
        detail:
          "Anterior infarction commonly produces ST elevation across contiguous anterior chest leads such as V2–V4.",
      },
      {
        label: "Reciprocal changes",
        detail:
          "Inferior reciprocal ST depression can occur but may be absent.",
      },
      {
        label: "Inspect the leads",
        detail:
          "Choose V2, V3 or V4 for the illustrated elevation, then II, III or aVF for the reciprocal view.",
      },
    ],
    exam: "Interpret regional ST changes with the full 12-lead ECG, symptoms and evolution. Other causes of ST elevation can resemble infarction.",
    comparison: {
      id: "inferior",
      label: "Inferior STEMI pattern",
      detail: "Inferior changes appear in II, III and aVF.",
    },
    sources: [
      {
        title: "LITFL — Anterior STEMI pattern",
        url: "https://litfl.com/anterior-myocardial-infarction-ecg-library/",
      },
    ],
  },
  inferior: {
    overview:
      "The representative simulated strip illustrates ST elevation. Clinical localisation requires a full ECG.",
    mechanism:
      "Acute ischaemia affecting inferior myocardium alters electrical currents, causing regional ST changes.",
    features: [
      {
        label: "Lead distribution",
        detail:
          "ST elevation in II, III and aVF is the classic inferior pattern.",
      },
      {
        label: "Reciprocal changes",
        detail:
          "ST depression in aVL and sometimes I can accompany the elevation.",
      },
      {
        label: "Inspect the leads",
        detail: "Compare II, III and aVF with the reciprocal view in aVL.",
      },
    ],
    exam: "Review the full ECG and clinical context. ST elevation and reciprocal changes support regional injury, but other conditions can overlap.",
    comparison: {
      id: "anterior",
      label: "Anterior STEMI pattern",
      detail: "Anterior changes appear predominantly in chest leads.",
    },
    sources: [
      {
        title: "LITFL — Inferior STEMI pattern",
        url: "https://litfl.com/inferior-stemi-ecg-library/",
      },
    ],
  },
  pericarditis: {
    overview:
      "The representative simulated morphology illustrates ST and PR segment changes that can accompany pericarditis.",
    mechanism:
      "Inflammation involving the epicardial surface and atria can alter repolarisation and baseline segments.",
    features: [
      {
        label: "Lead distribution",
        detail:
          "Widespread ST elevation and PR depression may occur; aVR often has opposite changes.",
      },
      {
        label: "Clinical setting",
        detail:
          "Pleuritic or positional chest pain and a friction rub can support the diagnosis.",
      },
      {
        label: "Inspect the leads",
        detail:
          "Compare the simulated depressed PR and raised ST segments in II with the opposing pattern in aVR.",
      },
    ],
    exam: "Clinical findings and the full ECG matter. Infarction and early repolarisation may also have ST elevation; PR changes are not exclusive to pericarditis.",
    comparison: {
      id: "anterior",
      label: "Anterior STEMI pattern",
      detail:
        "Infarction often produces regional rather than widespread ST changes.",
    },
    sources: [
      {
        title: "LITFL — Pericarditis ECG pattern",
        url: "https://litfl.com/pericarditis-ecg-library/",
      },
    ],
  },
  hyperk: {
    overview:
      "This representative simulated strip illustrates tall, pointed T waves.",
    mechanism:
      "Raised extracellular potassium alters membrane potential and conduction, affecting repolarisation and depolarisation.",
    features: [
      {
        label: "T waves",
        detail: "Tall, narrow-based T waves may appear in multiple leads.",
      },
      {
        label: "Conduction",
        detail:
          "P-wave attenuation, PR prolongation and QRS widening can occur.",
      },
      {
        label: "Model limitation",
        detail:
          "This example demonstrates peaked T waves with preserved QRS conduction. Potassium concentration and progression are not simulated.",
      },
    ],
    exam: "A normal ECG can occur despite hyperkalaemia. Peaked T waves overlap with other conditions, including early ischaemia. Clinical context and measured serum potassium are necessary.",
    comparison: {
      id: "hypok",
      label: "Hypokalaemia",
      detail: "Flattened T waves and conspicuous U waves can occur.",
    },
    sources: [
      {
        title: "LITFL — Hyperkalaemia ECG pattern",
        url: "https://litfl.com/hyperkalaemia-ecg-library/",
      },
    ],
  },
  hypok: {
    overview:
      "This representative simulated strip illustrates flattened T waves and a prominent U wave.",
    mechanism:
      "Reduced extracellular potassium alters cardiac repolarisation and can increase susceptibility to arrhythmias.",
    features: [
      {
        label: "T and U waves",
        detail:
          "T-wave flattening or inversion may accompany a prominent U wave, often seen in V2–V3.",
      },
      {
        label: "ST segment",
        detail:
          "ST depression may occur; merged T and U waves can appear to prolong repolarisation.",
      },
      {
        label: "Inspect the trace",
        detail:
          "Jump to T and then U to compare the flattened T wave with the later positive deflection.",
      },
    ],
    exam: "ECG changes are variable and overlap with other conditions. Interpret the full ECG alongside measured serum potassium and clinical findings.",
    comparison: {
      id: "hyperk",
      label: "Hyperkalaemia",
      detail: "Tall pointed T waves and conduction changes can occur.",
    },
    sources: [
      {
        title: "LITFL — Hypokalaemia ECG pattern",
        url: "https://litfl.com/hypokalaemia-ecg-library/",
      },
    ],
  },
  record: {
    overview:
      "This is a simultaneous twelve-lead ECG recording from the Lobachevsky University database. Each lead provides a different electrical view of the same heartbeat. The rhythm strip supports a systematic review.",
    mechanism:
      "Depolarisation and repolarisation generate potential differences measured at the body surface. Wave amplitude and polarity depend on the direction of electrical activity relative to each lead. The same events can therefore look different across the recording.",
    features: [
      {
        label: "Calibration",
        detail:
          "At 25 mm/s and 10 mm/mV, one small square equals 40 ms horizontally and 0.1 mV vertically.",
      },
      {
        label: "P and PR",
        detail:
          "Use lead II to inspect atrial activation and the delay from P onset to QRS onset.",
      },
      {
        label: "QRS and T",
        detail:
          "QRS marks ventricular depolarisation; T represents ventricular repolarisation.",
      },
      {
        label: "Lead groups",
        detail:
          "II, III and aVF view the inferior region; V1–V6 span the chest, while I and aVL view the lateral region.",
      },
    ],
    exam: "Review calibration, rate, rhythm, axis, intervals, QRS morphology and ST–T changes. Compare leads at the same instant using their available annotations.",
    comparison: {
      id: "sinus",
      label: "Illustrated sinus rhythm",
      detail:
        "Compare the idealised sequence with variation in shape and amplitude across recorded leads.",
    },
    sources: [
      {
        title: "PhysioNet — LUDB 1.0.1",
        url: "https://physionet.org/content/ludb/1.0.1/",
      },
      ecg,
      {
        title: "LITFL — ECG lead positioning",
        url: "https://litfl.com/ecg-lead-positioning/",
      },
    ],
  },
};
